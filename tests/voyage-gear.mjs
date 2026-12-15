import assert from 'node:assert/strict';
import {voyageGear} from '../voyage-gear.js';
import {createFight} from '../fight.js';
import {newGame,normalizeState} from '../journey.js';
import {equipmentWeapons} from '../gear-appearance.js';
import {rollFieldGear,claimFieldGear,gearStats,inventoryItems,equipItem,upgradeItem,equipmentLook} from '../equipment.js';
import {roomRandom} from '../pilgrimage-economy.js';

const ids=Object.keys(voyageGear);
assert.equal(ids.length,20);
for(const rar of ['epic','legend']){
  const rng=roomRandom(423,'voyage '+rar),state=newGame(),pool=ids.filter(id=>voyageGear[id].rar===rar);
  assert.equal(pool.length,10);
  const rolled=new Set();
  for(let n=0;n<1000;n++)rolled.add(rollFieldGear(state,rng,{quality:rar,uniqueChance:1}).unique);
  assert(pool.every(id=>rolled.has(id)));
}
for(const weapon of equipmentWeapons){
  const state=newGame();state.run.weapon=weapon;state.run.gold=1e6;
  const rng=roomRandom(816,weapon);
  for(const id of ids){
    const d=voyageGear[id];
    const item=claimFieldGear(state,rollFieldGear(state,rng,{quality:d.rar,unique:id}));
    assert.equal(item.unique,id);
    assert(item.description.includes(d.effect));
    assert(equipItem(state,item.id));
    assert(upgradeItem(state,item.id));
    assert(gearStats(state).uniquePowers.includes(id));
    assert.equal(equipmentLook(state)[d.slot].accent,d.finish[2]);
    if(d.slot==='weapon')assert.equal(item.motifWeapon,weapon);
  }
  const inventory=inventoryItems(normalizeState(JSON.parse(JSON.stringify(state))));
  assert.deepEqual(inventory.map(i=>i.unique),ids);
  assert(inventory.every(i=>i.equippable&&i.level===1));
}

function duel(id){
  const hero={x:0,z:0,hp:42,maxHp:100,weapon:'sword',secret:'fourth-bell',uniquePowers:id?[id]:[],mana:84,maxMana:200};
  const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
  const marks=new Set(),shots=new Set(),hits=[];
  const sim=createFight({hero,room,kind:'normal',training:true,onHit:h=>hits.push(h)});
  function tick(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const fx of sim.fx){
        if(fx.gearUnique===id)marks.add(fx);
        if(fx.shot)shots.add(fx.id);
      }
    }
  }
  tick(28);
  const foe=sim.actors[1];
  Object.assign(foe,{hp:10000,maxHp:10000,x:0,z:1.75,anchor:true,kitStunUntil:0});
  function act(a){
    if(a==='C'){assert(sim.attackDown());tick(108);assert.equal(sim.hud().charge,3);assert(sim.attackUp());tick(31)}
    if(a==='A'){assert(sim.attackDown());tick(1);assert(sim.attackUp());tick(27)}
    if(a==='D'){sim.move(0,1);assert(sim.mobilityDown());sim.mobilityUp();sim.move(0,0);tick(61)}
    if(a==='1'||a==='2'){assert(sim.useSkill(Number(a)-1));tick(38)}
    if(a==='H'){tick(22);room.hazards.push({x:0,z:0,type:'thorns',r:2});tick(18);room.hazards.length=0}
  }
  return {hero,foe,sim,marks,shots,hits,tick,act};
}
const actions={
  tideBell:'C1',kilnTooth:'CD',starNet:'21',oliveStaff:'CD',sundial:'1C',
  beacon:'D1',reefMail:'HA',compass:'21C',cloudRunner:'D',harbor:'H2',
  foamBlade:'DA',anchor:'C',gull:'CA',rainReed:'1A',ebbScale:'1C',
  chartHood:'1DD',sail:'D',rope:'C',embersoles:'1D',breakwater:'HD'
};
for(const id of ids){
  const run=key=>{
    const d=duel(key);
    for(const a of actions[id])d.act(a);
    d.tick(25);return d;
  };
  const a=run(null),b=run(id);
  assert.equal(b.marks.size,1,id);
  if(['harbor','reefMail','oliveStaff','sail'].includes(id))assert(b.hero.hp>a.hero.hp,id);
  if(['chartHood','sundial','compass'].includes(id))assert(b.sim.hud().skillCooldowns[0]<a.sim.hud().skillCooldowns[0],id);
  if(['rope','compass','rainReed','oliveStaff'].includes(id))assert(b.hero.mana>a.hero.mana,id);
  if(['tideBell','kilnTooth','starNet','beacon','reefMail','cloudRunner','foamBlade','anchor','gull','rainReed','ebbScale','embersoles','breakwater'].includes(id)){
    assert(b.foe.hp<a.foe.hp,id);
    assert(b.hits.some(h=>h.who==='enemy'&&h.passive),id);
  }
  if(id==='cloudRunner')assert.equal(b.hits.filter(h=>h.passive).length,1);
  if(id==='starNet')assert.equal(b.shots.size-a.shots.size,3);
}
const late=duel('foamBlade');late.act('D');late.tick(99);late.act('A');
assert.equal(late.marks.size,0);
console.log('All 20 voyage designs rolled, equipped, persisted and triggered. Timed links and passive contact limits passed.');
