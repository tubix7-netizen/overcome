import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createImpactResponse} from '../battle-feel.js';
import {createClash} from '../clash.js';

const equal=(x,y)=>assert(Math.abs(x-y)<1e-6,`${x} != ${y}`);
const frame=1/60;
function encounter(weapon,foe={},options={}){
  const hero={x:0,z:0,weapon,critChance:0,...options.hero};
  const role=options.role||'shade';
  const hits=[],cues=[],kills=[];
  const room={canWalk:()=>true,bellStage:{waves:[[role]]},...options.room};
  const sim=createFight({hero,room,training:true,kind:'normal',onHit:h=>hits.push(h),
    onCue:q=>cues.push(q),onKill:e=>kills.push(e)});
  function tick(n=1){for(let i=0;i<n;i++)sim.update(frame)}
  tick(25);
  const enemy=sim.actors[1];
  function place(){
    Object.assign(enemy,{x:0,z:2.1,angle:Math.PI,hp:1200,maxHp:1200,recover:12,vx:0,vz:0,speed:.42},foe);
  }
  place();
  function tap(){
    const count=hits.length;
    assert(sim.attackDown());assert(sim.attackUp());
    for(let i=0;i<32&&hits.length===count;i++)tick();
    assert.equal(hits.length,count+1);
    return hits.at(-1);
  }
  return {sim,tick,tap,place,enemy,hits,cues,kills};
}

// Check a moving foe, without stun or dummy flags. Feet catch before the
// shove. A mobile target resumes steering at the end of that weapon's beat.
for(const [weapon,steps] of [['bow',2],['sword',3],['greatsword',4],['scales',3],['wand',3]]){
  const {enemy:e,tap,tick,cues}=encounter(weapon);
  const hit=tap();
  const cue=cues.find(c=>c.hitKind==='weapon');
  assert.equal(cue.hitForm,hit.impactForm);
  equal(cue.x,hit.edgeX);equal(cue.z,hit.edgeZ);
  equal(hit.x,e.x);equal(hit.z,e.z);
  assert.equal(e.move,0);
  tick(steps);assert.equal(e.move,0);
  assert(e.z>hit.z+.06);
  tick();assert(e.move>0);
}

// A sword carries the target towards the finishing side of each stroke.
// Momentum retains the original magnitude, including slam thresholds.
{
  const {tap,tick,place,enemy:e}=encounter('sword');
  const a=tap(),x=e.vx;
  const speed=(.10+.35*.22)*12.6/e.mass;
  equal(Math.hypot(e.vx,e.vz),speed);
  assert(x*a.direction>.6);
  tick(16);place();
  const b=tap();
  assert(e.vx*b.direction>.6&&x*e.vx<0);
  equal(Math.hypot(e.vx,e.vz),speed);
}
{
  const {tap,tick,enemy:e}=encounter('sword',{speed:0},{room:{canWalk:(x,z)=>x<.01&&z<2.15}});
  tap();tick(14);
  assert(e.x<.01&&e.z<2.15,'wall sliding kept its collision boundaries');
}

// No interruption during a committed windup, no steering freeze for a
// guardian and no repeated plant on a burst of simultaneous projectiles.
{
  const {tap,tick,enemy:e}=encounter('sword',{windLeft:.5,windDuration:.5,pattern:'swing',swingReach:2.1,aim:Math.PI});
  tap();
  assert(e.windLeft>0&&e.plantUntil==null);
  equal(e.vx,0);
  const deadline=e.windLeft;
  tick(2);equal(e.windLeft,deadline-2*frame);
}
{
  const {tap,enemy:e}=encounter('sword',{}, {role:'nicolas'});
  const hit=tap();
  assert(e.boss&&hit.boss);
  assert.equal(e.plantUntil,undefined);
  assert.equal(hit.sweepPull,0);
}
{
  const {sim,tick,hits,enemy:e}=encounter('bow',{z:1.06,speed:0},{hero:{artUnlocks:{first:true}}});
  assert(sim.useSkill(0));
  tick(24);
  assert(hits.length>=2);
  equal(e.plantedAt,hits[0].contactAt);
}

// A kill should score immediately and preserve the actual contact pose
// before starting the slide and collapse. No duplicate kill on wall contact.
{
  const {tap,tick,sim,enemy:e,kills}=encounter('greatsword',{hp:1});
  const hit=tap();
  assert(hit.killed);assert.equal(kills.length,1);
  assert(sim.actors.includes(e));equal(e.fall,0);
  equal(e.x,hit.x);equal(e.z,hit.z);
  tick();equal(e.z,hit.z);equal(e.fall,0);
  tick(3);assert(e.z>hit.z&&e.fall>0);
  tick(38);assert.equal(kills.length,1);assert(!sim.actors.includes(e));
}
{
  const hit={who:'enemy',kind:'weapon',sweepId:73,impactForm:'slash',x:0,z:0,height:.62,edgeX:.28,edgeZ:.69,weight:.55,angle:0};
  const hold=(form,sweepPull=0)=>{
    const feel=createImpactResponse({shake:100,stop:100});
    feel.hit({...hit,impactForm:form,sweepPull},.2);
    return feel;
  };
  assert(hold('pierce').pause<hold('shock').pause&&hold('shock').pause<hold('slash').pause);
  assert(hold('slash').pause<hold('cleave').pause);
  assert(hold('slash',.34).offset(.2).x>0&&hold('slash',-.34).offset(.2).x<0);
  const feel=hold('cleave');
  const paused=feel.pause;
  feel.hit(hit,.21);assert.equal(feel.pause,paused);
  assert.equal(feel.consume(frame,frame,true),frame);
  assert.equal(feel.pause,0);
  for(const option of ['tick','passive'])feel.hit({...hit,[option]:true},1.5);
  assert.equal(feel.pause,0);
  const clash=createClash(),points=[];
  clash.hit({...hit,critical:true},.4,'sword');
  clash.draw({n:0,limit:1024,right:[1,0,0],up:[0,1,0],billboard:(x,y,z)=>points.push([x,y,z])},.4,()=>true);
  const mean=i=>points.reduce((n,p)=>n+p[i],0)/points.length;
  equal(mean(0),hit.edgeX);equal(mean(1),hit.height);equal(mean(2),hit.edgeZ);
}
console.log('Moving targets, directional momentum, cast and boss immunity, lethal contact, hold and cue alignment passed.');
