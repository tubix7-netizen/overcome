import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

// Keep targets still while the normal combat clock resolves casts, missiles
// and delayed strikes. Each target has its own x coordinate in the hit log.
function encounter(loadout,positions=[0],controls){
  const hits=[],hero={x:0,z:0,angle:0,weapon:'wand',hp:20,maxHp:100,critChance:0,
    artUnlocks:{first:true,second:true},...loadout};
  const sim=createFight({hero,controls,kind:'normal',room:{canWalk:()=>true},
    onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  function tick(frames){while(frames-->0)sim.update(1/60)}
  tick(36);
  const foes=sim.actors.filter(e=>e!==hero&&!e.ally);
  assert(foes.length>=positions.length);
  foes.forEach((e,i)=>Object.assign(e,{x:positions[i]??15+i,z:1.85,vx:0,vz:0,
    hp:5000,maxHp:5000,anchor:true,kitStunUntil:999}));
  return {sim,hero,hits,tick};
}

{
  // Only a manual call can rebuild an absent swarm in pairs.
  for(const id of ['soul-swarm','plague-field']){
    const active={learnedTechniques:[id,'spirit-burst'],techniques:{first:id,second:'spirit-burst'}};
    const {sim,tick}=encounter(active);
    assert(sim.useSkill(0));tick(120);
    assert.deepEqual(sim.summonHost().map(a=>a.id),[id,id]);
    assert(sim.useSkill(0));tick(24);
    assert.equal(sim.summonHost().length,3);
    const free=encounter(active);
    assert(free.sim.useSkill(1));free.tick(24);
    assert.equal(free.sim.summonHost().length,1);
  }
}
{
  const positions=[0,.45,.9];
  const {sim,tick,hits}=encounter({learnedTechniques:['archangel'],techniques:{first:'archangel'}},positions);
  assert(sim.useSkill(0));
  // All three targets stand inside all three marks. Sword swings use slash.
  for(const frames of [180,420]){
    tick(frames);
    const marks=sim.fx.filter(f=>f.kit==='thunder');
    assert.equal(marks.length,3,'each judgment still lands all three marks');
    const victims=hits.splice(0).filter(h=>h.impactForm==='spirit').map(h=>h.x);
    assert.deepEqual(victims.sort((a,b)=>a-b),positions,'one hit per foe per judgment');
  }
}

{
  // With cooldown training, the second cast fits inside the first lamp's
  // eight seconds. Both positions cover the hero and the same enemy.
  const {sim,hero,tick}=encounter({learnedTechniques:['healing-lantern'],techniques:{second:'healing-lantern'},
    artTraining:{'mastery:wand:1':4,tempo:3},cooldownReduction:.5});
  const lamps=()=>sim.fx.filter(f=>f.kit==='lantern');
  const bursts=()=>sim.fx.filter(f=>f.kit==='nova');
  assert(sim.useSkill(1));
  tick(330);
  assert.equal(lamps().length,1);
  const first=lamps()[0];
  const priorHp=hero.hp;
  assert(priorHp>20);
  hero.x=1;
  assert(sim.useSkill(1));
  tick(15);
  assert.equal(lamps().length,1,'recasting replaces the active lamp');
  assert.notEqual(lamps()[0].x,first.x);
  assert.equal(bursts().length,0,'replacing a lamp cannot trigger an early explosion');
  tick(150);
  assert.equal(bursts().length,0,'the retired lamp cannot explode on its old timer');
  assert.equal(hero.hp-priorHp,6,'only the new lamp heals for two ticks');
  tick(330);
  assert.equal(lamps().length,0);
  assert.equal(bursts().length,1,'the replacement still explodes on natural expiry');
  assert.equal(hero.hp-priorHp,24,'eight healing ticks from the replacement');
}

{
  const {sim,tick,hits}=encounter({evolved:true,critChance:1});
  assert(sim.attackDown()&&sim.attackUp());
  tick(35);
  assert.equal(hits.length,2);
  const [staff,wave]=hits;
  assert(staff.critical&&!staff.passive);
  assert(wave.passive&&!wave.critical&&wave.damage>0,'the evolved wave cannot roll another critical hit');
}

// Test a real charged release with creatures carried from an earlier room.
for(const [id,ward,far,guard] of [['flock-sheep',false,false,true],['flock-sheep',true,false,false],
  ['flock-sheep',false,true,false],['origin',false,false,false],['plague-field',false,false,true]]){
  const {sim,tick,hero}=encounter({summonHost:[{id,hp:50}]},[0],{attackMode:'draw'});
  const pet=sim.actors.find(a=>a.summonId);
  const foe=sim.actors.find(e=>e!==hero&&!e.ally);
  pet.ready=20;
  tick(30);
  function release(){
    assert(sim.attackDown());
    for(let i=0;i<90&&sim.hud().charge<2;i++)tick(1);
    assert.equal(sim.hud().charge,2);
    Object.assign(pet,{x:far?12:hero.x,z:hero.z});
    Object.assign(foe,{x:hero.x,z:hero.z+2,ward});
    assert(sim.attackUp());
    tick(10);
  }
  release();
  assert.equal(hero.aegisUntil>sim.elapsed,guard,id);
  if(guard){
    tick(28);
    assert(!(hero.aegisUntil>sim.elapsed));
    release();
    assert(!(hero.aegisUntil>sim.elapsed),'lash guard has a shared cooldown');
  }
}
// The choir grants a single heal for the group. Sheep take priority,
// but neither mixed groups nor additional sheep can multiply that heal.
for(const [ids,far,amount] of [[['origin'],false,0],[['flock-sheep'],true,0],
  [['plague-field'],false,3],[['hail-cloud','flock-sheep','flock-sheep'],false,5]]){
  const {sim,tick,hero}=encounter({learnedTechniques:['answering-choir'],techniques:{second:'answering-choir'},
    summonHost:ids.map(id=>({id,hp:50}))});
  assert.equal(sim.summonHost().length,ids.length);
  if(far)sim.actors.find(a=>a.summonId).x=12;
  const start=hero.hp;
  assert(sim.useSkill(1));tick(12);
  assert.equal(hero.hp-start,amount);
}
console.log('Summoner judgment, lantern replacement, staff wave, lash guard and choir passed.');
