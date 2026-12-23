// node tests/moments56.mjs
// The last blow, the raised weapon, idle looks and the climb between rungs.
import assert from 'node:assert/strict';
import {climbPath,createMoments,finaleLength,momentGuard} from '../hero-moments.js';
import {stairHeight} from '../ladder-world.js';
import {makeWorld} from '../world.js';
import {createFight} from '../fight.js';
import {beginClimb,ladderFoes} from '../ladder.js';
import {newGame} from '../journey.js';

const hero=o=>({hp:100,maxHp:100,move:0,...o});
const run=(m,h,from,seconds,step=1/60)=>{let t=from;for(;t<from+seconds;t+=step)m.step(step,h,t);return t};
{ // Slow only right after the last blow, only when hit stops are wanted.
  const feel={stop:90,shake:75},m=createMoments(feel),sim={closing:null,locked:true};
  m.watch(sim,'boss',5);assert.equal(m.pace(5),1);assert.equal(m.shot(5),null);
  sim.closing={x:2,z:-1};m.watch(sim,'boss',5);
  assert(m.pace(5.1)<.3);assert.equal(m.pace(5.1,true),1);assert.equal(m.pace(5+finaleLength.boss),1);
  const shot=m.shot(5.6);assert(shot.amount>.4&&shot.x===2&&shot.close>.2);assert.equal(m.shot(5.6,true),null);
  m.watch(sim,'boss',9);assert.equal(m.pace(9),1,'one finale per room');
  feel.stop=0;feel.shake=0;assert.equal(m.pace(5.1),1);assert.equal(m.shot(5.6),null);
  // The whole beat costs the player less than a second.
  feel.stop=90;let lost=0;for(let t=5;t<7;t+=.01)lost+=.01*(1-m.pace(t));assert(lost<1);
}
for(const kind of ['normal','elite']){ // Any other room never slows or pulls the camera.
  const m=createMoments({stop:90,shake:75}),sim={closing:null,locked:true};
  m.watch(sim,kind,5);sim.closing={x:1,z:1};m.watch(sim,kind,5);
  for(let t=5;t<7;t+=.05){assert.equal(m.pace(t),1);assert.equal(m.shot(t),null)}
}
{ // Victory: waits for the swing to end, and yields to the first step.
  const m=createMoments({}),sim={closing:null,locked:true},h=hero({attack:.5});
  m.watch(sim,'normal',0);sim.locked=false;m.watch(sim,'normal',0);
  let t=run(m,h,0,.4);assert.equal(m.pose.raise,0);
  h.attack=0;t=run(m,h,t,.6);assert(m.pose.raise>.95);
  h.move=.8;t=run(m,h,t,.3);assert(m.pose.raise<.02);h.move=0;t=run(m,h,t,1);assert.equal(m.pose.raise,0,'it does not start again');
}
{ // Idle looks after a while, a tired stance when life is low, nothing in a fight or with reduced motion.
  const m=createMoments({}),h=hero();let t=run(m,h,0,3);assert.equal(m.pose.look,0);
  t=run(m,h,t,2.6);assert(m.pose.look>.4);t=run(m,h,t,2.3);assert(m.pose.look<-.4);t=run(m,h,t,5);assert(m.pose.inspect>.9);
  h.hp=15;t=run(m,h,t,3);assert(m.pose.weary>.9);h.hp=90;t=run(m,h,t,4);assert.equal(m.pose.weary,0);
  m.step(.016,h,t,true);assert(Object.values(m.pose).every(v=>v===0));
  assert.equal(momentGuard(m.pose,'sword',0),null);
  assert(momentGuard({raise:1},'sword',0).elevation>1.1&&momentGuard({inspect:.6},'greatsword',0).weight===.6);
}
{ // Stairs: level on the floor, up to the north, down to the south, never a jump.
  const s=newGame('sword');s.run.clearedChurches=['ephesus'];beginClimb(s,{rung:1,seed:3});
  const foes=ladderFoes(s.ladder.climb),w=makeWorld({kind:foes.kind,church:foes.church,id:foes.rung,layoutSeed:foes.layoutSeed,neighbors:[],ladder:foes}),{court}=w;
  for(let z=-court.halfZ+.1;z<court.halfZ-.1;z+=.1)assert.equal(stairHeight(court,z),0);
  assert(stairHeight(court,-court.halfZ-4)>2&&stairHeight(court,court.halfZ+2)<-.9);
  let last=0;for(let z=-court.halfZ;z>-court.halfZ-5;z-=.01){const y=stairHeight(court,z);assert(y>=last-1e-9&&y-last<.06);last=y}
  const path=climbPath([{x:2,z:0},{x:0,z:-court.halfZ+.5},{x:0,z:-court.halfZ-3.9}],7.4>0?z=>stairHeight(court,z):null,7.4);
  assert(path.time<2.6);assert.equal(path.at(0).x,2);assert(path.at(path.time).done&&path.at(path.time).y>2&&Math.abs(path.at(9).z+court.halfZ+3.9)<1e-9);
  // The fight tells where the last blow fell, and only then.
  const h={role:'hero',x:w.spawn.x,z:w.spawn.z,angle:Math.PI,hp:500,maxHp:500,weapon:'sword',items:[],level:1};
  const sim=createFight({hero:h,room:w,kind:foes.kind,church:foes.church,training:true});
  assert.equal(sim.closing,null);
}
console.log('moments56 ok');
