import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createImpactResponse,defaultFeel} from '../battle-feel.js';
import {createFight} from '../fight.js';
import {dangerStage,showFractures} from '../vitals-glass.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
const idle={x:0,z:0,zoom:0};
const length=o=>Math.hypot(o.x,o.z);

// A real unguarded swing generates one damage pulse. The second, within
// the grace period, must not retrigger the kick or change the warning.
const hero={x:0,z:0,weapon:'sword',hp:32,maxHp:100};
const wounds=[];
const sim=createFight({hero,room:{canWalk:()=>true,bellStage:{waves:[['shade']]}},training:true,
  kind:'normal',onCue(c){if(c.hurt)wounds.push(c)}});
function tick(n){while(n--)sim.update(1/60)}
tick(55);
for(let i=0;i<2;i++){
  Object.assign(sim.actors[1],{x:0,z:1.8,angle:Math.PI,windLeft:.05,windDuration:.5,
    pattern:'swing',swingReach:2.1,aim:Math.PI,projectiles:[],damage:12});
  tick(6);
  assert.equal(hero.hp,20);
  assert.equal(wounds.length,1);
}
const hit=wounds[0];
assert.equal(dangerStage(hero.hp/hero.maxHp),2);
for(const fps of [15,30,60,120]){
  const response=createImpactResponse(defaultFeel);
  response.cue({kind:'shatter',angle:Math.PI/2},1);
  response.cue(hit,1);
  const first=response.offset(1);
  assert.ok(length(first)>.25&&length(first)<.33);
  near(first.z/length(first),Math.cos(hit.angle));
  near(first.x/length(first),Math.sin(hit.angle));
  // Trading a hit with a finishing blow cannot replace the hurt response.
  response.hit({who:'enemy',kind:'weapon',weight:1,heavy:true,killed:true,critical:true,angle:1.2},1);
  assert.deepEqual(response.offset(1),first);
  const frames=Array.from({length:Math.ceil(.25*fps)},(_,i)=>response.offset(1+i/fps));
  const axial=o=>(o.x*first.x+o.z*first.z)/length(first);
  const cross=o=>(o.x*first.z-o.z*first.x)/length(first);
  const reverse=frames.findIndex(o=>axial(o)<-.075);
  assert.ok(reverse>0&&frames.slice(reverse+1).some(o=>axial(o)>.035));
  assert.ok(frames.some(o=>Math.abs(cross(o))>.03));
  assert.ok(frames.every(o=>length(o)<.36&&o.zoom<.2));
  assert.deepEqual(response.offset(1.01,true),idle);
  assert.deepEqual(response.offset(1.36),idle);
  response.reset();
  assert.deepEqual(response.offset(1.01),idle);
}
const kick=(strength,shake)=>{
  const response=createImpactResponse({stop:0,shake});
  response.cue({...hit,strength},.3);
  assert.equal(response.pause,0);
  return length(response.offset(.3));
};
assert.equal(kick(1,0),0);
near(kick(1,100),kick(1,50)*2);
assert.ok(kick(1,100)>kick(.42,100));

// Exercise the live HUD callback, including threshold crossings, healing
// under a damage flash, entering menus, hidden tabs and reduced motion.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const callback=app.match(/^function updateDamageFeedback\(dt\)\{[^]*?^\}/m)[0];
const props={},label={hidden:true,textContent:'위험'};
let mounts=0,beats=0;
const layer={hidden:true,style:{setProperty(k,v){props[k]=Number(v)}},
  set innerHTML(html){
    mounts++;
    assert.ok(html.includes('pointer-events:none')&&html.includes('aria-hidden="true"'));
    // In the 1600 × 900 viewBox every branch stays entirely within one
    // of the four edge strips. A diagonal cannot cut across the player.
    for(const [,path] of html.matchAll(/ d="([^"]+)"/g)){
      for(const stroke of path.split('M').slice(1)){
        const points=[...stroke.matchAll(/(\d+) (\d+)/g)].map(([,x,y])=>[+x,+y]);
        assert.ok(points.length>=2);
        assert.ok(points.every(([x])=>x<320)||points.every(([x])=>x>1280)||
          points.every(([,y])=>y<170)||points.every(([,y])=>y>740));
      }
    }
    const children=Array.from(html.matchAll(/<g /g),()=>({style:{}}));
    this.firstElementChild={style:{},dataset:{},children};
  }};
const env={hero,mode:'world',document:{hidden:false},reducedMotion:{matches:false},damageFlash:0,
  heartbeatAge:Infinity,dangerStage,showFractures,$:id=>({vitalsFx:layer,criticalHp:label})[id],
  sound(key){assert.equal(key,'heartbeat');beats++}};
const update=runInNewContext(callback+'\nupdateDamageFeedback',env);
function check(hp,stage){
  hero.hp=hp;
  update(1/60);
  const active=layer.firstElementChild?.children.filter(c=>c.style.display!=='none').length||0;
  assert.equal(active,stage);
  assert.equal(label.hidden,!stage);
  assert.equal(layer.hidden,!stage&&!env.damageFlash);
  if(stage)assert.equal(label.textContent,stage===3?'위급':'위험');
  return props['--danger-opacity'];
}
check(31,0);
assert.equal(mounts,0);
const warning=check(30,1);
assert.ok(check(21,1)>warning&&beats===0);
check(20,2);assert.equal(beats,1);
check(10,3);
assert.ok(check(1,3)>.8);
env.reducedMotion.matches=true;
const steady=check(1,3);
for(let i=0;i<60;i++)near(steady,check(1,3));
assert.ok(beats>1);
check(11,2);
check(22,1);
env.damageFlash=.8;
assert.equal(check(31,0),0);
assert.ok(props['--hit-opacity']>0&&props['--hit-opacity']<.45);
env.mode='panel';check(4,0);
env.mode='world';check(4,3);
env.document.hidden=true;check(4,0);
env.document.hidden=false;check(4,3);check(0,0);
assert.equal(mounts,1);
console.log('Hero damage, camera reversals at 15–120 Hz, 30/20/10% warning, healing and reduced motion passed.');
