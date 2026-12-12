// node tests/gear-powers.mjs
import assert from 'node:assert/strict';
import {gearPower} from '../gear-powers.js';
import {gearStats,gearSlotNames,rollFieldGear,claimFieldGear,equipItem,compareGear,inventoryItems,
  upgradePreview,upgradeItem} from '../equipment.js';
import {createFight} from '../fight.js';

const state={run:{hp:100,maxHp:100,weapon:'sword',gold:100000,level:1},promises:[]};
for(const slot of Object.keys(gearSlotNames)){
  for(const rar of ['common','rare','set'])assert.equal(gearPower({slot,rar}),null);
  const epic=gearPower({slot,rar:'epic'}),legend=gearPower({slot,rar:'legend'});
  assert.notEqual(epic.name,legend.name);
  for(const rar of ['transcend','origin'])assert.deepEqual(gearPower({slot,rar}),legend);
  const piece=rollFieldGear(state,()=>.5,{slot,quality:'epic',uniqueChance:1});
  const shown=claimFieldGear(state,piece);
  assert(shown.uniquePower&&shown.description.includes(epic.line));
  assert(equipItem(state,piece.id));
  assert(gearStats(state).uniquePowers.includes(piece.unique));
  const change=rows=>rows.find(c=>c.key==='power-'+slot);
  for(let level=1;level<=5;level++){
    const preview=upgradePreview(state,piece),milestone=level===3||level===5;
    assert.equal(!!change(preview.changes),milestone);
    assert.equal(preview.lines.some(line=>line.includes('재발동')),milestone);
    assert(upgradeItem(state,piece.id));
    const power=gearStats(state).powers[slot];
    assert.equal(power.cooldown,epic.cooldown-(level>=3)-(level>=5));
    assert.equal(power.next.length===0,level===5);
  }
  assert.equal(upgradePreview(state,piece),null);
  const replacement=rollFieldGear(state,()=>.5,{slot,quality:'legend'});
  claimFieldGear(state,replacement);
  assert.equal(change(compareGear(state,replacement)).up,true);
  assert(equipItem(state,replacement.id));
  assert.equal(change(compareGear(state,piece)).up,false);
  assert(gearStats(state).legendPowers.includes(replacement.legend));
}
// A run saved before slot powers existed needs no migration or fresh drops.
assert(state.run.inventory.every(piece=>!Object.hasOwn(piece,'power')));
const restored=JSON.parse(JSON.stringify(state));
assert.deepEqual(gearStats(restored).powers,gearStats(state).powers);
assert(inventoryItems(restored).filter(item=>item.equipped).every(item=>item.power.grand));

function duel(rar,slot,hp=80){
  const power=gearPower({rar,slot});
  const hero={x:0,z:0,hp,maxHp:100,weapon:'sword',secret:'fourth-bell',powers:{[slot]:power}};
  const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
  const effects=new Set(),shots=new Map(),hits=[];
  const sim=createFight({hero,room,kind:'normal',training:true,onHit:hit=>hits.push(hit)});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx){
        if(fx.gearPower===slot)effects.add(fx);
        if(fx.shot)shots.set(fx.id,fx.type);
      }
    }
  }
  tick(27);
  const foe=sim.actors[1];
  Object.assign(foe,{hp:10000,maxHp:10000,x:0,z:1.75,anchor:true,kitStunUntil:60});
  function hazard(){
    tick(18); // Let entry protection expire.
    room.hazards.push({x:0,z:0,type:'thorns',r:2});
    tick(22);
  }
  function dash(){assert(sim.mobilityDown());sim.mobilityUp();tick(28)}
  function cast(){assert(sim.useSkill(0));tick(48);assert(sim.useSkill(1));tick(28)}
  return {hero,foe,sim,room,tick,hazard,dash,cast,effects,shots,hits};
}

const control=duel('rare','belt');
control.cast();
for(const rar of ['epic','legend']){
  const grand=rar==='legend';
  const sword=duel(rar,'weapon');
  sword.sim.attackDown();sword.tick(155);sword.sim.attackUp();sword.tick(20);
  assert.deepEqual(sword.hits.filter(h=>h.kind==='weapon').map(h=>h.chargeLevel),[0,0,0,3]);
  assert.equal(sword.shots.size,grand?2:1);
  const helm=duel(rar,'helm');
  helm.cast();
  assert.equal([...helm.shots.values()].filter(type=>type==='bolt').length,grand?3:1);
  const belt=duel(rar,'belt');
  belt.cast();
  assert(Math.abs(belt.hero.mana-control.hero.mana-10)<1e-6);
  const reduction=control.sim.hud().skillCooldowns[0]-belt.sim.hud().skillCooldowns[0];
  assert(Math.abs(reduction-(grand?1.2:0))<1e-6);
  const boots=duel(rar,'boots');
  boots.dash();
  assert(boots.foe.hp<10000);
  assert.equal(boots.sim.hud().dashCharges,grand?1:0);
  if(grand){
    boots.dash();
    assert.equal(boots.sim.hud().dashCharges,0); // No recursive refund.
  }
  const armor=duel(rar,'armor'),shield=duel(rar,'shield',40);
  armor.hazard();shield.hazard();
  assert(armor.hero.hp<80&&armor.foe.chill>0);
  armor.room.hazards.length=0;
  armor.tick(30);
  assert(armor.foe.frostBuild>0); // Second pulse builds toward a freeze.
  assert.equal(shield.hero.hp,40);
  assert.equal(armor.foe.hp<10000,grand);
  assert.equal(shield.foe.hp<10000,grand);
  shield.tick(84);
  assert(shield.hero.hp<40); // Protection ended and the slot is on cooldown.
  for(const d of [sword,helm,belt,boots,armor,shield])assert.equal(d.effects.size,1);
}

// A missed shockwave does not refund a charge. A connecting one cannot echo.
const miss=duel('legend','boots');
miss.foe.z=10;miss.dash();
assert.equal(miss.sim.hud().dashCharges,0);
for(const level of [0,3,5]){
  const d=duel('legend','boots');
  d.hero.powers.boots=gearPower({slot:'boots',rar:'legend',level});
  d.hero.items=['echo'];
  d.dash();
  d.tick(226); // 4.23 seconds between landings. Only +5 is ready again.
  d.foe.z=d.hero.z+1.5;
  d.dash();d.tick(30);
  assert.equal(d.hits.length,level===5?2:1);
}
