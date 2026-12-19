import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './vitals-fixture.mjs';

const css=readFileSync(new URL('../vitals-glass.css',import.meta.url),'utf8');
assert.match(css,/contain:\s*strict/);
assert.match(css,/animation:\s*none/);

// Count JS work after each transition, excluding the initial one-off DOM
// changes. Sound continues while the browser runs the opacity animation.
for(const fps of [15,60,120]){
  const hud=fixture();
  hud.warm();
  assert.equal(hud.work.canvases,5);
  assert.ok(hud.layer.hidden&&hud.label.hidden);
  const {draws}=hud.work;
  for(const hp of [100,25,15,8,31,8]){
    hud.env.hero.hp=hp;
    hud.update(1/fps);
    assert.equal(hud.work.draws,draws);
    const before={...hud.work},beats=hud.beats;
    for(let i=0;i<10*fps;i++)hud.update(1/fps);
    assert.deepEqual(hud.work,before,hp+'% HP at '+fps+' Hz');
    assert.equal(!!hud.danger.animation,hp<=20);
    if(hp<=20)assert.ok(hud.beats-beats>=9&&hud.beats-beats<=12);
    else assert.equal(hud.beats,beats);
  }
}

// Cold-start at critical HP. A second hit supersedes a fading first hit.
// A completion queued by a cancelled animation can't hide newer feedback.
const hud=fixture({hp:8,maxHp:100});
const {env,update,layer}=hud;
env.damageFlash=.75;
update(1/60);
assert.equal(env.damageFlash,0);
const first=hud.flash.animation,lateFinish=first.onfinish;
assert.ok(hud.danger.animation&&hud.glass.chips.length===10);
env.damageFlash=.7;
env.hero.hp=60;
update(1/60);
const second=hud.flash.animation;
assert.ok(first!==second&&second&&!hud.danger.animation);
lateFinish();
assert.ok(!layer.hidden);
second.onfinish();
assert.ok(layer.hidden);

env.hero.hp=8;
update(1/60);
env.reducedMotion.matches=true;
update(1/60);
assert.ok(!hud.danger.animation&&!layer.hidden);
env.reducedMotion.matches=false;
update(1/60);
assert.ok(hud.danger.animation);
// Heavy scenes suppress only the visual pulse. The same bitmap and
// heartbeat survive, and the pulse returns when rendering recovers.
const pane=hud.glass;
env.renderLevel=2;
env.damageFlash=.75;
update(1/30);
assert.equal(hud.flash.animation.frames[0].opacity,.75);
hud.flash.animation.onfinish();
const steady={...hud.work},soundCount=hud.beats;
for(let i=0;i<100;i++)update(1/20);
assert.deepEqual(hud.work,steady);
assert.ok(!hud.danger.animation&&!layer.hidden&&hud.beats>soundCount);
env.renderLevel=1;
update(1/60);
assert.ok(hud.danger.animation&&hud.glass===pane);
env.document.hidden=true;
update(1/60);
assert.ok(layer.hidden&&hud.label.hidden&&!hud.danger.animation);
env.document.hidden=false;
update(1/60);
assert.ok(hud.danger.animation&&!layer.hidden);
hud.vitals.reset();
assert.ok(layer.hidden&&hud.label.hidden&&!hud.danger.animation);
console.log('Prewarmed warnings at 15/60/120 Hz, zero steady writes, redraws or animation restarts in 10s, and hit cancellation passed.');
