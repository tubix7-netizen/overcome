// node tests/sword-riding.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';
import {mountDuration} from '../combat-builds.js';

function ride({hz=60,room={},range=5,secret}={}){
  const hero={x:0,z:0,angle:0,weapon:'sword',secret,hp:180,maxHp:180,mountCharge:100,mountUnlocked:true};
  const events=new Set(),hits=[];
  const meter=createLabMeter(1,'sword');
  meter.score.seconds=60; // Keep the dummy active through dismount.
  const sim=createFight({hero,training:true,kind:'normal',onHit:h=>hits.push(h),
    room:{canWalk:()=>true,practiceDrill:true,lab:true,spawn:{x:0,z:0},labMeter:meter,...room}});
  function step(seconds){
    for(let i=0;i<Math.round(seconds*hz);i++){
      sim.update(1/hz);
      for(const f of sim.fx)if(f.type==='blinkCut')events.add(f);
    }
  }
  step(.1);
  const foe=sim.actors[1];
  Object.assign(foe,{x:0,z:range});
  assert(sim.activateMount());assert.equal(hero.mountTime,mountDuration(hero));
  assert.deepEqual(sim.hud().skillNames,['섬광 연참','귀환의 빛']);
  step(.25);
  function tap(){assert(sim.attackDown());assert(sim.attackUp());step(.36)}
  return {hero,foe,sim,step,tap,hits,events};
}
for(const hz of [30,60,120]){
  // Heading away should still acquire the enemy. On arrival the blade
  // points back across the target. A single swing resolves only once.
  {
    const {hero,foe,sim,tap,hits,events}=ride({hz,secret:'fourth-bell'});
    sim.move(0,-1);
    assert.equal(sim.aimTarget,foe);
    tap();
    const [blink]=events;
    assert.equal(events.size,1);
    assert(blink.toZ>foe.z&&blink.z<=0);
    assert.equal(hits.length,1);assert(hits[0].damage>0&&hits[0].kind==='weapon');
    assert(foe.hp<foe.maxHp&&hero.mounted);
  }
  {
    const {hero,foe,sim,tap,step,hits,events}=ride({hz,range:9});
    tap();assert.equal(events.size,0);assert.equal(hits.length,0);
    assert(sim.useSkill(0));step(.4);
    assert.equal(events.size,1);assert(hero.z>foe.z);
    assert.equal(hits.length,3);assert(hits.every(h=>h.kind==='skill'&&h.damage>0));
    assert(sim.useSkill(1));step(.4);
    assert.equal(events.size,2);
    assert(Math.hypot(hero.x,hero.z)<.01&&hero.aegisUntil>sim.elapsed);
    step(mountDuration(hero));
    assert(!hero.mounted&&hero.aegisUntil<sim.elapsed);
    assert.notEqual(sim.hud().skillNames[0],'섬광 연참');
    foe.z=5;tap();assert.equal(events.size,2);assert.equal(hits.length,3);
  }
}
// Solid walls and pits on the path invalidate both aim and the jump.
for(const room of [
  {canWalk:(x,z,r)=>Math.abs(z-2)>r+.2},
  {isPit:(x,z,r)=>Math.abs(z-2)<r+.2}
]){
  const {hero,sim,tap,step,hits,events}=ride({room});
  assert(!sim.aimTarget);
  tap();assert(sim.useSkill(0));step(.4);
  assert.equal(hero.z,0);assert.equal(events.size,0);assert.equal(hits.length,0);
}
// A hazard or a wall behind an otherwise hittable target forces a flank.
// A wall that closes after landing must also block the return trip.
{
  let gate=false;
  const room={canWalk:(x,z,r)=>!gate||Math.abs(z-2)>r+.25,hazards:[{x:0,z:6.35,r:.68}]};
  const {hero,sim,tap,step,hits}=ride({room});
  tap();assert(Math.abs(hero.x)>1&&hero.z>4);
  assert.equal(hits.length,1);gate=true;
  assert(sim.useSkill(1));step(.4);
  assert(hero.z>2.5&&hero.aegisUntil>sim.elapsed);
}
{
  const {hero,foe,tap,hits}=ride({room:{canWalk:(_,z,r)=>z+r<5.45}});
  tap();assert(hero.z<foe.z&&hero.z>2);
  assert.equal(hits.length,1);
}
console.log('Silver rider targeting, blink contacts, cross slashes, return, barriers and dismount passed.');
