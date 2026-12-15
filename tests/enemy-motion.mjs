// node tests/enemy-motion.mjs
import assert from 'node:assert/strict';
import {fieldEnemies} from '../field-enemies.js';
import {midBosses} from '../mid-bosses.js';
import {bossScore} from '../boss-moves.js';
import {posedEnemy,stepEnemyPose,impactPose} from '../enemy-motion.js';
import {drawModel} from '../models.js';
import {Rig,distance} from './motion-rig.mjs';

class Body extends Rig{
  points=[];
  point(x,y,z){
    const point=this.worldPoint(x,y,z);
    assert(point.every(Number.isFinite));
    this.points.push(point);
  }
  mesh(v){super.mesh(v);this.point(v[0],v[1],v[2])}
  ball(x,y,z){this.point(x,y,z)}
  beam(...p){super.beam(...p);this.point(...p)}
  taper(...p){this.point(...p)}
  box(...p){this.point(...p)}
}
function pose(actor){
  const g=new Body();
  drawModel(g,actor,.62);
  assert(g.points.length>=8,actor.role);
  assert.equal(g.stack.length,0);
  return g;
}
function delta(a,b){
  return Math.max(...a.points.slice(0,b.points.length).map((p,i)=>distance(p,b.points[i])));
}
const bosses=['nicolas','balak','balaam','congregation','jezebel','old_self','harlot','ten_kings',
  'eighth_king','fallen_angel','dragon','serpent','sin','false_sin',...Object.keys(midBosses)];
const roles=[...Object.keys(fieldEnemies),'warden','shade','wisp','seer',...bosses];
const dummy={x:0,z:0,angle:0,hp:10,move:0,windDuration:.84,windup:0,hit:0,phase:.12};
let beatCount=0;
for(const role of roles){
  const profile=fieldEnemies[role]||midBosses[role],boss=bosses.includes(role);
  const actor={...dummy,role:role==='false_sin'?'sin':role,weapon:role==='old_self'?'sword':profile?.weapon,
    falseIncarnation:role==='false_sin',maxHp:25,visualRole:profile?.visual,boss,detail:boss?'portrait':'field'};
  const rest=pose(actor);
  const fromLeft=pose({...actor,hitAngle:1.57,hitWeight:1,hitTime:.125});
  const fromRight=pose({...actor,hitAngle:-1.57,hitWeight:1,hitTime:.125});
  assert(delta(fromLeft,fromRight)>.05,role+' recoil has a bearing');
  pose({...actor,reducedMotion:true,move:.73,dash:.61,stagger:1});
  pose({...actor,hp:0,fall:.8,pitFall:true,recoilAngle:-.2});
  if(profile?.flee)continue;
  const scores=boss?bossScore(role,'ephesus',actor.weapon):null;
  const kinds=scores?new Set(Object.values(scores).flatMap(move=>move.beats.map(beat=>beat.kind))):
    profile?.moves||['swing'];
  for(const kind of kinds){
    const ready={...actor,pattern:kind,windup:.70};
    const release={...actor,pattern:kind,swingTime:.26};
    assert(delta(rest,pose(ready))>.045,role+' '+kind+' anticipation');
    assert(delta(rest,pose(release))>.045,role+' '+kind+' release');
    assert(delta(rest,pose({...actor,pattern:kind,swingTime:0}))<1e-5);
    // The pose is at contact on the release tick, independent of frame rate.
    const end=posedEnemy({...ready,windup:1}).opponent;
    const hit=posedEnemy(release).opponent;
    for(const key of ['strike','turn','gather','reach','dip'])assert(Math.abs(end[key]-hit[key])<1e-5,key);
    assert.equal(hit.strike,1);
    assert(impactPose({...release,hitTime:.13}).weight<impactPose({...actor,hitTime:.13}).weight);
    beatCount++;
  }
}
for(const role of ['spring_archer','opening_archer']){
  const g=pose({...dummy,role,windup:.79,pattern:'bolt'});
  assert(g.arrow);
  assert(distance(g.arrow,g.wrists[1])<.068,role+' misses string');
  const fired=pose({...dummy,role,pattern:'bolt',swingTime:.26});
  assert(!fired.arrow);
}
for(const hz of [30,60,120]){
  const dt=1/hz;
  const a={...dummy,boss:true,role:'balak',move:.8,pattern:'swing'};
  for(let i=0;i<hz*.5;i++){a.z+=dt*2;stepEnemyPose(a,dt)}
  assert(a.bodyPose.move>.8);
  for(let i=0;i<hz*.7;i++)stepEnemyPose(a,dt);
  assert(a.bodyPose.move<.01,'blocked feet keep cycling');
  const {phase}=a.bodyPose;
  a.x+=15;stepEnemyPose(a,dt);
  assert(Math.abs(a.bodyPose.phase-phase)<.0001,'blink counted as a stride');
  Object.assign(a,{windup:.67,windLeft:.18});stepEnemyPose(a,dt);
  Object.assign(a,{windup:0,windLeft:0,stunned:true});
  stepEnemyPose(a,dt);
  assert(posedEnemy(a).opponent.gather>.1);
  for(let i=0;i<hz*.24;i++)stepEnemyPose(a,dt);
  assert(posedEnemy(a).opponent.gather===0);
  assert(posedEnemy(a).opponent.sag>.93);
  // Retargeting queues the next tell without reversing the releasing shoulder.
  Object.assign(a,{stunned:false,angle:Math.PI,swingTime:.26,releasedCombo:2,releasedAim:0,
    releasedBeat:'swing',cast:{beat:{kind:'rain'}}});
  stepEnemyPose(a,dt);
  assert.equal(posedEnemy(a).opponent.kind,'swing');
  assert(Math.abs(posedEnemy(a).angle)<.01);
  assert.equal(a.angle,Math.PI);
  const beat={kind:'turningBlade',turnArc:-3.6};
  const b={...dummy,role:'nicolas',angle:1,boss:true,cast:{beat},windDuration:1,weapon:'sword'};
  for(let i=1;i<hz;i++){
    b.windup=i/hz;b.windLeft=1-b.windup;stepEnemyPose(b,dt);
  }
  const before=posedEnemy(b);
  for(let i=0;i<hz;i++){
    b.angle=1+beat.turnArc*(i/hz-.5);b.windLeft=b.windup=0;
    b.cast.motion={elapsed:i/hz};b.swingTime=.14;
    b.releasedBeat='turningBlade';
    stepEnemyPose(b,dt);
    const through=posedEnemy(b);
    if(!i)assert(Math.abs(before.angle-through.angle)<.01,'rotation starts on telegraphed edge');
    assert(Math.abs(through.angle-b.angle)<.001);
    assert.equal(through.opponent.strike,1);
    assert.equal(through.opponent.trail,0);
  }
}
const blow={...dummy,hitTime:.12,hitWeight:1};
assert(impactPose(blow).weight>impactPose({...blow,reducedMotion:true}).weight);
assert(impactPose(blow).weight>impactPose({...blow,boss:true}).weight);
assert(impactPose(blow).weight>impactPose({...blow,hitWeight:.25}).weight);
assert.equal(impactPose({...blow,fall:1}).weight,0);
// The first frozen frame must show the hit at the correct bearing, even
// before the next simulation tick. Light damage does not reverse the flinch.
const full={...dummy,role:'shade',hitTime:.17,hitAngle:Math.PI/2,hitWeight:1,squash:1};
const first=impactPose(full),tick=impactPose({...full,squash:.45});
assert(first.side>.6&&tick.side>0&&tick.side<.25);
assert(first.compression>1);
assert(impactPose({...full,hitTime:.145,squash:.92}).side>first.side);
assert(impactPose({...full,hitTime:0,squash:.33}).side<0);
// A turning foe still travels along the incoming world-space bearing. The
// effect is derived entirely from combat clocks, including during hit stop.
for(const angle of [0,Math.PI/3,-Math.PI+.01,Math.PI+.01]){
  const hit=impactPose({...full,angle});
  const dx=hit.side*Math.cos(angle)+hit.depth*Math.sin(angle);
  const dz=hit.depth*Math.cos(angle)-hit.side*Math.sin(angle);
  assert(Math.abs(dx-first.side)<1e-6&&Math.abs(dz)<1e-6);
}
const tell=pattern=>posedEnemy({...dummy,role:'warden',pattern,windup:.64,windLeft:.3}).opponent;
const rush=tell('rush'),swing=tell('swing'),spell=tell('rain');
assert(rush.dip>spell.dip+.14&&rush.reach<swing.reach);
assert(Math.abs(swing.turn)>Math.abs(rush.turn)+.4);
assert.equal(rush.strike,0);
assert.equal(spell.strike,0);
const releasing=posedEnemy({...full,windup:.995,windLeft:.004});
assert(releasing.reaction.weight<first.weight*.75,'the last tell frame must stay legible');
for(const hz of [30,60,120]){
  const contact=(time,options={})=>impactPose({...full,hitTime:Math.max(0,.17-time),
    squash:Math.max(0,1-3.3*time),...options});
  let fast=0,slow=0;
  for(let frame=0;frame<=hz*.34;frame++){
    const t=frame/hz;
    const light=contact(t),heavy=contact(t,{role:'warden'});
    const dot=contact(t,{squash:Math.max(0,.45-3.3*t)});
    if(light.weight>contact(fast).weight)fast=t;
    if(heavy.weight>contact(slow,{role:'warden'}).weight)slow=t;
    assert(dot.weight<=light.weight*.3,'tick turned into a full flinch');
    assert(contact(t,{reducedMotion:true}).side>=0,'reduced motion must not bounce back');
    assert(light.side<=1&&light.side>=-.3,'unbounded recoil');
  }
  assert(fast<slow&&slow<=.07,'heavy bodies should take longer to reach maximum deflection');
  assert(contact(.067).compression<0,'squash must release into a stretch');
  assert.deepEqual(contact(.34),impactPose(dummy));
  const dt=1/hz,foe={...dummy,role:'warden',move:1};
  stepEnemyPose(foe,dt);
  for(let i=0;i<hz/10;i++){foe.z+=dt*2;stepEnemyPose(foe,dt)}
  assert(posedEnemy(foe).opponent.lean>.8);
  for(let i=0;i<hz/10;i++){foe.z-=dt*2;stepEnemyPose(foe,dt)}
  assert(posedEnemy(foe).opponent.lean<-.7);
  Object.assign(foe,{windup:.99,windLeft:.01});stepEnemyPose(foe,dt);
  assert(posedEnemy(foe).opponent.strike>.9);
  Object.assign(foe,{windup:0,windLeft:0,stunned:true});stepEnemyPose(foe,dt);
  assert.equal(posedEnemy(foe).opponent.strike,0);
  assert(posedEnemy(foe).opponent.gather<.1);
}
console.log('Enemy animation passed',roles.length,'roles,',beatCount,'attack variants, 30 / 60 / 120 Hz.');
