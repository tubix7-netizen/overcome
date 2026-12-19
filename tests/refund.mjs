import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function refund({training=false,legacyTraining,dash=true,swings=1}={}){
  const hero={x:0,z:0,weapon:'sword',legacyTraining,artUnlocks:{first:true}};
  let evades=0;
  const sim=createFight({hero,room:{canWalk:()=>true},kind:'normal',training,
    onCue:c=>{if(c.kind==='evade')evades++}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(24);
  const enemies=sim.actors.slice(1),shades=enemies.filter(a=>a.role==='shade');
  enemies.forEach((a,i)=>Object.assign(a,{x:3*i,z:-20,kitStunUntil:10}));
  assert(sim.useSkill(0));tick(39);
  const before=sim.hud().skillCooldowns[0],start=sim.elapsed,hp=hero.hp;
  assert(before>2);

  // Resolve the same melee wind-up with and without dash invulnerability.
  for(let i=0;i<swings;i++)Object.assign(shades[i],{
    x:hero.x,z:hero.z+1.7+i,kitStunUntil:0,windDuration:.45,windLeft:3.5/60,
    pattern:'swing',projectiles:[],swingReach:6,aim:Math.PI
  });
  if(dash){sim.move(0,-1);assert(sim.mobilityDown());sim.mobilityUp()}
  tick(6);
  assert.equal(evades,dash&&swings?1:0);
  assert.equal(hero.hp<hp,!dash&&swings>0);
  const extra=before-sim.hud().skillCooldowns[0]-(sim.elapsed-start);
  return Math.round(extra*1000);
}

assert.equal(refund(),850);
assert.equal(refund({swings:2}),850,'overlapping hits refund only once');
assert.equal(refund({legacyTraining:'opening'}),1850,'the lesson stacks');
assert.equal(refund({dash:false}),0);
assert.equal(refund({swings:0}),0);
assert.equal(refund({training:true}),0);
console.log('Perfect dodge cooldown refunds passed.');
