import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function practice(weapon,z=1.8,extra={},rate=60){
  const hero={weapon,hp:800,maxHp:800,mana:200,maxMana:200,x:0,z:0,...extra},hits=[],cues=[];
  const sim=createFight({hero,room:{practiceDrill:true,canWalk:()=>true},kind:'normal',training:true,onCue:c=>cues.push(c),onHit:h=>hits.push(h)});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/rate)};
  tick(rate/2);
  const enemy=sim.actors[1];
  Object.assign(enemy,{anchor:true,x:0,z,hp:1e6,maxHp:1e6,kitStunUntil:90});
  function hold(level){
    assert(sim.attackDown());
    let n=0;
    while(sim.hud().charge<level&&n<rate*3){tick(1);n++}
    assert.equal(sim.hud().charge,level,weapon);
    assert(sim.attackUp());tick(rate);
    return n/rate;
  }
  const charges=()=>hits.filter(h=>h.kind==='weapon'&&h.who==='enemy').map(h=>h.chargeLevel);
  return {hero,sim,enemy,cues,hits,tick,hold,charges};
}

for(const rate of [30,60,120]){
  for(const level of [1,2,3]){
    const {sim,hero,hold,charges}=practice('sword',1.7,{},rate);
    assert(sim.useSkill(1));
    hold(level);
    assert.deepEqual(charges(),[0,0,level]);
    assert.equal(!!hero.utility,level<3);
  }
  for(const distance of [1.5,8]){
    const {sim,enemy,tick,hold,charges}=practice('bow',distance,{},rate);
    hold(3);
    if(distance===8){assert.deepEqual(charges(),[]);assert(!enemy.feathers);continue}
    assert.deepEqual(charges(),[3]);
    assert.equal(enemy.feathers,2);
    assert(sim.attackDown());tick(1);assert(sim.attackUp());tick(rate);
    assert.equal(enemy.featherUntil,0);
  }
  for(const weapon of ['sword','greatsword','wand','bow','scales']){
    const a=practice(weapon,1.7,{},rate),b=practice(weapon,1.7,{},rate);
    assert(b.sim.useSkill(0));b.tick(rate);
    assert.equal(b.sim.hud().chargePrimed,true);
    assert(b.hold(3)+.15<a.hold(3),weapon);
    assert.equal(b.sim.hud().chargePrimed,false);
  }
}
{
  const {sim,tick,hold,charges}=practice('greatsword');
  assert(sim.useSkill(0));tick(2);assert(sim.useSkill(0));
  hold(3);
  assert.deepEqual(charges(),[3]);
  assert.equal(sim.hud().bladeStep,null);
}
{
  const {sim,tick,enemy,hold,charges}=practice('scales',10.6,{spells:[
    {element:'storm',role:1},{element:'water',role:0},{element:'wind',role:2}
  ]});
  assert(sim.useSkill(0));tick(30);
  assert(!enemy.kitShockUntil);
  hold(2);
  assert.deepEqual(charges(),[2]);
  assert(enemy.kitShockUntil>sim.elapsed);
  const end=enemy.kitShockUntil;
  hold(2);
  assert.equal(enemy.kitShockUntil,end);
  assert(sim.useSkill(1));tick(20);assert(sim.useSkill(2));tick(8);
  assert.match(sim.hud().linkHint,/삼중주/);
}
{
  const {sim,tick}=practice('bow',8);
  assert(sim.useSkill(0));tick(30);
  assert(sim.attackDown());tick(2);assert(sim.attackUp());tick(18);
  assert(sim.hud().chargePrimed);
  tick(240);
  assert(!sim.hud().chargePrimed);
}
console.log('Five charge paths, skill handoffs, sword infusion tiers, bow wave range, and spell traits passed.');
