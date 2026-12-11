// Item overhaul: base pieces, named green sets, spoils sold for gold and steep merchant prices.
import assert from 'node:assert/strict';
import {newGame,startChurch,visitRoom,clearRoom,saveSlot,loadSlot} from '../journey.js';
import {buyOffer,equipItem,gearStats,inventoryItems,marketSpoils,rollFieldGear,sellSpoils,setSummaries,shopOffers,compareGear} from '../equipment.js';
import {gearSets,weaponBases,armorBases} from '../gear-catalog.js';
import {grantSpoil,rollSpoil,spoils} from '../spoils.js';
import {pathToService} from '../service-route.js';

const memory=new Map();
globalThis.localStorage={setItem:(k,v)=>memory.set(k,String(v)),getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k)};
function randomSeed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);}

// Every slot offers several bases, and every weapon class has its own.
for(const [slot,bases] of Object.entries(armorBases))assert(bases.length>=5,slot);
for(const [weapon,bases] of Object.entries(weaponBases))assert(bases.length>=4,weapon);

// Bases bring a fixed option and their own name; sturdier ones need cleared churches.
{
  const fresh=newGame(),deep=newGame();
  deep.run.clearedChurches=['ephesus','smyrna','pergamum'];
  const names=new Set(),deepNames=new Set(),random=randomSeed(9);
  for(let i=0;i<300;i++){
    const a=rollFieldGear(fresh,random,{quality:'common',slot:'armor'});
    const b=rollFieldGear(deep,random,{quality:'common',slot:'armor'});
    assert(a.base&&a.aff.some(affix=>affix.implicit),'every piece has a base option');
    names.add(a.name.split(' · ')[1]);deepNames.add(b.name.split(' · ')[1]);
  }
  assert(!names.has('철 흉갑'),'tier-three bases wait for the third church');
  assert(deepNames.has('철 흉갑'));
  assert(deepNames.size>names.size);
  const shown=inventoryItems({...fresh,run:{...fresh.run,inventory:[rollFieldGear(fresh,random,{quality:'rare',slot:'helm'})]}})[0];
  assert(shown.affixLines.some(line=>line.startsWith('기본 · ')));
}

// Named sets: two and three pieces open their bonuses, and compare rows name them.
{
  const s=newGame(),r=()=>.4;
  const piece=slot=>{const item=rollFieldGear(s,r,{quality:'set',slot,set:'david'});s.run.inventory.push(item);return item;};
  const weapon=piece('weapon'),belt=piece('belt'),boots=piece('boots');
  assert.equal(weapon.set,'david');assert.equal(belt.name,'물맷돌 주머니 띠');
  assert.equal(inventoryItems(s).find(item=>item.id===belt.id).rarity,'목동 다윗 세트');
  const none=gearStats(s);
  assert(equipItem(s,weapon.id));
  const changes=compareGear(s,belt);
  assert(changes.some(change=>change.key==='set-david-2'&&change.up&&change.effect));
  assert(equipItem(s,belt.id));
  const two=gearStats(s);
  assert.equal(two.setCounts.david,2);
  const piecesCrit=[weapon,belt].flatMap(item=>item.aff).filter(a=>a.k==='crit').reduce((n,a)=>n+a.v,0);
  assert(Math.abs(two.critChance-none.critChance-piecesCrit-.06)<1e-8,'two-piece bonus adds crit');
  assert(equipItem(s,boots.id));
  const three=gearStats(s);
  assert(three.attackBonus>two.attackBonus);
  const [summary]=setSummaries(three);
  assert.equal(summary.count,3);assert(summary.text.includes('목동 다윗 3 / 3'));
  // A legacy Armor of God piece with no set id still counts toward that set.
  const legacy=rollFieldGear(s,r,{quality:'set',slot:'helm',set:'armorOfGod'});delete legacy.set;
  s.run.inventory.push(legacy);assert(equipItem(s,legacy.id));
  assert.equal(gearStats(s).setCount,1);
  for(const set of Object.values(gearSets))assert(set.bonuses.length>=2);
}

// Spoils: rolled by worth, carried in the sack, sold only at a merchant.
{
  const random=randomSeed(3),grades={common:0,rare:0,epic:0,legend:0};
  for(let i=0;i<20000;i++)grades[spoils[rollSpoil(random,0)].grade]++;
  assert(grades.common>grades.rare&&grades.rare>grades.epic&&grades.epic>grades.legend&&grades.legend>0);

  const s=newGame();
  assert(startChurch(s,'ephesus',()=>.21));
  grantSpoil(s.run,'ophir');grantSpoil(s.run,'hide',3);
  assert.equal(sellSpoils(s,'hide'),null,'no merchant, no sale');
  const route=pathToService(s.run.map,'shop');
  for(const id of route.path.slice(1)){
    assert(visitRoom(s,id));
    if(s.run.phase==='combat')assert(clearRoom(s,s.run.hp));
  }
  const listed=marketSpoils(s);
  assert.deepEqual(listed.map(entry=>entry.spoil),['ophir','hide'],'treasure first');
  const before=s.run.gold;
  assert.deepEqual(sellSpoils(s,'hide'),{gold:15,count:3});
  assert.equal(s.run.gold,before+15);
  assert(saveSlot(1,s));
  const back=loadSlot(1);
  assert.equal(back.run.spoils.ophir,1);
  assert.deepEqual(sellSpoils(back),{gold:260,count:1});
  assert.deepEqual(back.run.spoils,{});

  // Merchants charge many times what they pay.
  const offers=shopOffers(back);
  for(const offer of offers.filter(o=>o.kind==='gear'))assert(offer.cost>=140,offer.name);
  assert(offers.find(o=>o.id==='potion').cost>=90);
  assert(offers.find(o=>o.kind==='sealed').cost>=300);
  back.run.gold=60;
  assert(!buyOffer(back,'potion'),'a potion is no longer pocket change');
}
console.log('Item economy passed: bases, named sets, spoils and merchant prices.');
