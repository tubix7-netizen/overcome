// node tests/legend-craft.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {uniqueGear,lanternLegends} from '../unique-gear.js';
import {weaponLabels} from '../campaign.js';
import {newGame,newRun,chooseClass,normalizeState} from '../journey.js';
import {rollFieldGear,claimFieldGear,grantEventGear,inventoryItems,equipItem,gearStats,gearSlotNames,
  compareGear,equipmentLook,upgradeItem,engraveItem,refreshEngravings} from '../equipment.js';
import {roomRandom} from '../pilgrimage-economy.js';

const weapons=Object.keys(weaponLabels),slots=Object.keys(gearSlotNames);
const vault={kind:'vault',layoutSeed:538};
const designs=lanternLegends.map(id=>uniqueGear[id]);
assert.equal(designs.length,10);
assert.deepEqual(new Set(designs.slice(0,5).map(d=>d.shape)),new Set(weapons));
assert.deepEqual(new Set(designs.map(d=>d.slot)),new Set(slots));
assert.equal(new Set(designs.map(d=>d.name)).size,10);
// A rare vault guarantees the exact name offered, including on higher
// difficulties where ordinary legend rolls can reach other rarity tiers.
for(const difficulty of ['normal','hard','truth'])for(const weapon of weapons){
  let s=newGame();s.difficulty=difficulty;s.run.weapon=weapon;s.run.gold=1000000;
  const ids=[];
  for(const id of lanternLegends){
    const item=grantEventGear(s,vault,'legend',{unique:id});
    const d=uniqueGear[id],expected=d.name+(d.slot==='weapon'?' · '+weaponLabels[weapon]:'');
    assert.equal(item.name,expected);assert.equal(item.unique,id);assert.equal(item.rar,'legend');
    assert.equal(item.uniquePower,d.effect);
    assert(item.description.includes(d.effect)&&item.power?.grand);
    assert(compareGear(s,item).some(c=>c.key===id&&c.up));
    assert(equipItem(s,item.id));
    assert(gearStats(s).uniquePowers.includes(id));
    assert.equal(equipmentLook(s)[d.slot].accent,d.finish[2]);
    for(let i=0;i<5;i++)assert(upgradeItem(s,item.id));
    assert.equal(gearStats(s).powers[d.slot].rank,3);
    ids.push(item.id);
  }
  assert(!grantEventGear(s,vault,'legend',{unique:'__proto__'}));
  assert(!grantEventGear(s,vault,'legend',{unique:'twinDawn',slot:'shield'}));
  assert(!grantEventGear(s,vault,'epic',{unique:'twinDawn'}));
  s=normalizeState(JSON.parse(JSON.stringify(s)));
  const saved=inventoryItems(s);
  assert.deepEqual(saved.map(i=>i.id),ids);
  assert.equal(saved.filter(i=>i.equipped).length,6);
  for(const item of saved){
    assert(item.level===5&&item.equippable&&!item.name.includes('undefined')&&!item.legend);
    assert.equal(item.family,uniqueGear[item.unique].family);
  }
}
// A named weapon follows the chosen calling without changing its id, forge
// rank or permanent ark record. The former weapon restriction still applies
// to old ordinary sword drops.
for(const weapon of weapons.slice(1))for(const id of lanternLegends.slice(0,5)){
  const s=newGame();s.talents=100;s.run.gold=12000;
  const legacy=grantEventGear(s,vault,'legend',{unique:'lampblade'});
  const piece=grantEventGear(s,vault,'legend',{unique:id});
  assert(engraveItem(s,piece.id));assert(equipItem(s,piece.id));assert(upgradeItem(s,piece.id));
  s.run.phase='class';s.run.clearedChurches=['ephesus','smyrna','pergamum'];
  assert(chooseClass(s,weapon));assert.equal(s.run.equipment.weapon,piece.id);
  const worn=inventoryItems(s).find(i=>i.equipped);
  assert(worn.name.endsWith(weaponLabels[weapon]));assert.equal(worn.motifWeapon,weapon);
  assert(!equipItem(s,legacy.id));
  refreshEngravings(s);s.run.phase='defeat';assert(newRun(s));
  const next=inventoryItems(s).find(i=>i.equipped);
  assert.equal(next.unique,id);assert.equal(next.level,1);assert.equal(next.motifWeapon,'sword');
}
// Respect the existing equal odds by slot. Expanding the weapon catalogue
// must not crowd every other design out of the roll.
{
  const s=newGame(),rng=roomRandom(1548,'slot test');
  const counts=Object.fromEntries(slots.map(slot=>[slot,0]));
  const seen=new Set();
  for(let i=0;i<6000;i++){
    const item=rollFieldGear(s,rng,{quality:'legend',uniqueChance:1});
    counts[item.slot]++;seen.add(item.unique);
  }
  assert(Object.values(counts).every(n=>n>850&&n<1150));
  assert( lanternLegends.every(id=>seen.has(id)) );
  const owned=new Set();
  for(let i=0;i<seen.size;i++){
    const item=rollFieldGear(s,rng,{quality:'legend',uniqueChance:1});
    assert(!owned.has(item.unique));owned.add(item.unique);
    assert(claimFieldGear(s,item));
  }
}
function duel(id,weapon='sword'){
  const hero={x:0,z:0,hp:80,maxHp:100,weapon,secret:'fourth-bell',uniquePowers:id?[id]:[],mana:50};
  const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
  const marks=new Set(),shots=new Map(),hits=[];
  const sim=createFight({hero,room,kind:'normal',training:true,onHit:hit=>hits.push(hit)});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx){
        if(fx.gearUnique)marks.add(fx);
        if(fx.shot)shots.set(fx.id,fx.type);
      }
    }
  }
  tick(28);
  const foe=sim.actors[1];
  Object.assign(foe,{hp:10000,maxHp:10000,x:0,z:1.75,anchor:true,kitStunUntil:60});
  function hazard(){
    tick(18);
    room.hazards.push({x:0,z:0,type:'thorns',r:2});
    tick(22);room.hazards.length=0;tick(66);
  }
  function dash(){assert(sim.mobilityDown());sim.mobilityUp();tick(49)}
  function cast(i){assert(sim.useSkill(i));tick(63)}
  function strike(){sim.attackDown();tick(155);sim.attackUp();tick(31)}
  return {hero,foe,sim,room,tick,hazard,dash,cast,strike,marks,shots,hits};
}
const actions={
 twinDawn:d=>d.strike(),quakingSun:d=>d.strike(),seaWing:d=>d.dash(),almondBough:d=>d.cast(0),
 violetOrbit:d=>d.cast(1),wellCrown:d=>{d.cast(0);d.tick(115)},cedarMail:d=>d.hazard(),
 ribbonOath:d=>{d.cast(1);d.strike()},mistSteps:d=>d.dash(),pearlWall:d=>d.hazard()
};
// Compare the exact same controlled combat without the named clause. Slot
// abilities, affixes and random critical chance are isolated on purpose.
for(const id of lanternLegends){
  const a=duel(null),b=duel(id);
  actions[id](a);actions[id](b);
  assert.equal(b.marks.size,1,id);
  const enemy=d=>d.hits.filter(hit=>hit.who==='enemy');
  const cooling=d=>d.sim.hud().skillCooldowns[1];
  switch(id){
    case 'twinDawn':
      assert.equal(b.shots.size-a.shots.size,2);assert(b.foe.hp<a.foe.hp);break;
    case 'quakingSun':
      assert(b.foe.exposedUntil>b.sim.elapsed);
      assert.equal(enemy(b).length-enemy(a).length,1);
      assert(b.foe.hp<a.foe.hp);break;
    case 'seaWing':
      assert.equal(b.shots.size-a.shots.size,1);assert(b.foe.chill>0&&b.foe.hp<a.foe.hp);break;
    case 'almondBough':
      assert.equal(b.hero.hp-a.hero.hp,4);assert(b.foe.hp<a.foe.hp);break;
    case 'violetOrbit':
      assert.equal(b.shots.size-a.shots.size,3);assert(b.foe.hp<a.foe.hp);break;
    case 'wellCrown':assert(Math.abs(b.hero.mana-a.hero.mana-16)<1e-6);break;
    case 'cedarMail':assert.equal(80-b.hero.hp,Math.round((80-a.hero.hp)*.65));break;
    case 'ribbonOath':
      assert(Math.abs(cooling(a)-cooling(b)-1.5)<1e-6);
      assert(Math.abs(b.hero.mana-a.hero.mana-6)<1e-6);break;
    case 'mistSteps':assert(b.foe.chill>0&&b.foe.hp<a.foe.hp);break;
    case 'pearlWall':assert.equal(b.hero.hp-a.hero.hp,6);assert(b.foe.hp<a.foe.hp);break;
  }
}
for(const weapon of weapons)for(const id of lanternLegends){
  const d=duel(id,weapon);
  if(id==='twinDawn'){
    for(let i=0;i<3;i++){d.sim.attackDown();d.tick(2);d.sim.attackUp();d.tick(36)}
  }else if(id==='ribbonOath'){
    d.strike();d.tick(70); // Allow for the delayed impact of the scales.
  }else actions[id](d);
  assert(d.marks.size>0,weapon+' / '+id);
  assert(Number.isFinite(d.foe.hp)&&Number.isFinite(d.hero.hp)&&Number.isFinite(d.hero.mana));
}
console.log('10 lantern legends passed 50 calling triggers, paired damage and recovery checks, 3 difficulties, forge, ark, promotion, save and 6,000 loot rolls.');
