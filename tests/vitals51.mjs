import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './vitals-fixture.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const template=read('index.source.html');
assert.ok(template.indexOf('href="vitals-glass.css"')>template.indexOf('href="style.css"'));
assert.match(template,/id="vitalsFx" aria-hidden="true" hidden/);
const css=read('vitals-glass.css');
assert.match(css,/pointer-events:\s*none/);
assert.doesNotMatch(css,/backdrop-filter|animation:\s*(?!none)\w|pointer-events:\s*auto/);

const hud=fixture();
hud.env.reducedMotion.matches=true;
function sample(hp){
  hud.env.hero.hp=hp;
  hud.update(1/60);
  const chips=hud.glass?.chips??[];
  assert.equal(chips.length,hp>30||hp<=0?0:hp>20?3:hp>10?6:10);
  for(const [x,y,radius] of chips){
    assert.ok(x+radius<320||x-radius>1280||y+radius<170||y-radius>740);
  }
  return +hud.danger?.style.opacity||0;
}
let last=0;
for(let hp=31;hp>0;hp--){
  const opacity=sample(hp);
  if(hp<=30)assert.ok(opacity>last&&opacity>=.4&&opacity<1);
  last=opacity;
}
for(let hp=1;hp<=31;hp++){
  const opacity=sample(hp);
  assert.ok(opacity<=last);
  last=opacity;
}
assert.equal(last,0);
const {axes}=hud.danger;
assert.ok(axes.some(([a,b,x,y])=>a!==x&&b===y));
assert.ok(axes.some(([a,b,x,y])=>a===x&&b!==y));
hud.env.reducedMotion.matches=false;
for(const hp of [20,10,1,.001]){
  const base=sample(hp);
  const {frames}=hud.danger.animation;
  const peak=frames[0].opacity;
  assert.ok(peak>base&&peak<=1);
  for(const {opacity} of frames)assert.ok(opacity>=base&&opacity<=peak);
}
assert.equal(sample(0),0);
assert.equal(hud.work.canvases,5);
console.log('Red vignette, 3/6/10 edge chips, healing, safe center and heartbeat opacity passed.');
