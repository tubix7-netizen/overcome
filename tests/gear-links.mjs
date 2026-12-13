// node tests/gear-links.mjs
import assert from 'node:assert/strict';
import {gearPower,gearLink} from '../gear-powers.js';
import {createFight} from '../fight.js';
import {augmentPath,augmentSlots,fusionFor} from '../augments.js';

const pairs={
  basic:['echo-edge','gale-edge'],charge:['frost-charge','thunder-charge'],
  first:['brand-art','mark-art'],second:['mirror-step','haste-step']
};
const targets={weapon:'charge',helm:'first',armor:'basic',belt:'second',boots:'basic',shield:'charge'};
function actorFor(target,count){
  return {weapon:'sword',artTraining:Object.fromEntries(pairs[target].slice(0,count).map(id=>[augmentPath(id),1]))};
}
for(const [slot,target] of Object.entries(targets)){
  for(const rar of ['common','rare','set'])assert.equal(gearLink({slot,rar},actorFor(target,2)),null);
  for(const rar of ['epic','legend','transcend','origin'])for(const count of [0,1,2]){
    const item={slot,rar},actor=actorFor(target,count);
    if(count===1)actor.artTraining[augmentPath(pairs[target][0])]=3; // One maxed card still counts as one.
    const link=gearLink(item,actor);
    assert.equal(link.target,target);
    assert.equal(link.label,augmentSlots[target].label);
    assert.equal(link.progress,count);
    assert.equal(link.active,!!fusionFor(actor,target));
    assert.deepEqual(gearLink(gearPower(item),actor),link);
  }
}
const mage={weapon:'scales',artTraining:{'aug:overload-charge':1,'aug:thunder-charge':1}};
const blade={rar:'epic',slot:'weapon'};
assert.equal(gearLink(blade,mage).active,true);
mage.spells=['fire','frost','storm'].map((element,role)=>({element,role}));
assert.match(gearLink({rar:'legend',slot:'shield'},mage).effect,/첫째와 둘째 주문/);
mage.weapon='sword';
assert.equal(gearLink(blade,mage).progress,1); // Inactive calling-specific cards cannot open links.

function duel(slot,count,rar){
  const power=gearPower({rar,slot});
  const hero={...actorFor(targets[slot],count),x:0,z:0,hp:50,maxHp:100,secret:'fourth-bell',powers:{[slot]:power}};
  const room={practiceDrill:true,canWalk:()=>true,hazards:[]},effects=new Set(),hits=[];
  const sim=createFight({hero,room,kind:'normal',training:true,onHit:h=>hits.push(h)});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const f of sim.fx)if(f.type==='ring'||f.gearPower)effects.add(f);
    }
  }
  tick(27);
  const foe=sim.actors[1];
  Object.assign(foe,{hp:10000,maxHp:10000,x:0,z:1.75,anchor:true,kitStunUntil:60});
  if(slot==='weapon'){assert(sim.attackDown());tick(160);sim.attackUp();tick(20)}
  if(['helm','belt','shield'].includes(slot)){
    assert(sim.useSkill(0));tick(32);
    if(slot!=='helm'){assert(sim.useSkill(1));tick(32)}
  }
  if(slot==='boots'){
    assert(sim.mobilityDown());sim.mobilityUp();tick(16);
    foe.kitStunUntil=0;tick(10);
  }
  if(slot==='armor'||slot==='shield'){
    if(slot==='shield')hero.hp=40;
    tick(22);room.hazards.push({x:0,z:0,type:'thorns',r:8});tick(1);
    room.hazards.length=0;
    if(slot==='armor')tick(40);
  }
  const timer=hero.gearTimers[slot];
  assert.equal(timer.linked,count===2);
  assert.equal(timer.name,power.name);
  assert.equal(timer.readyAt,timer.at+power.cooldown);
  assert.equal([...effects].filter(f=>f.gearPower===slot).length,1);
  return {hero,foe,sim,effects,hits};
}
for(const rar of ['epic','legend']){
  for(const count of [1,2]){
    const linked=count===2,run=slot=>duel(slot,count,rar);
    const sword=run('weapon'),helm=run('helm'),boots=run('boots'),armor=run('armor');
    assert.deepEqual(sword.hits.filter(h=>h.kind==='weapon').map(h=>h.chargeLevel),[0,0,0,3]);
    assert.equal([...sword.effects].filter(f=>f.type==='ring'&&f.radius===1.9).length,Number(linked));
    assert.equal(helm.foe.exposedUntil>helm.sim.elapsed,linked);
    assert.equal(boots.foe.kitStunUntil>boots.sim.elapsed,linked);
    assert.equal(boots.sim.hud().dashCharges,rar==='legend'?1:0);
    assert.equal(armor.hero.aegisUntil>armor.sim.elapsed,linked);
    assert.equal(run('belt').hero.hp,linked?53:50);
  }
  const before=duel('shield',1,rar),after=duel('shield',2,rar);
  assert.equal(after.hero.hp,40);
  for(const index of [0,1]){
    const reduction=before.sim.hud().skillCooldowns[index]-after.sim.hud().skillCooldowns[index];
    assert(Math.abs(reduction-2)<1e-6);
  }
}
