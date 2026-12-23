import assert from 'node:assert/strict';
import {newGame,startChurch,resolveEvent,normalizeState} from '../journey.js';
import {buyOffer,claimFieldGear,ensureGear,rollFieldGear,shopOffers,upgradeItem,workshopOffers} from '../equipment.js';
import {openKeyChest,chestOffer} from '../chest-keys.js';
import {groundLootObjects,claimGroundLoot,queueScriptureDrop,sanitizeFieldLoot,spawnEnemyLoot} from '../loot.js';
import {claimScriptureChapter,preferredScriptures,scriptureBonuses} from '../treasures.js';
import {normalizeOil,oilHealing} from '../potions.js';
import {villagePrayer,villageServiceOptions,prepareInVillage} from '../village-care.js';
import {takeGift,resonance} from '../rare-gifts.js';
import {encounterIds,encounterOptions} from '../encounters.js';

const state=newGame();
const resources={mana:30,maxMana:70};
Object.assign(state.run,{oilRank:5,oilInherited:5,villagePrayer:'courage',items:['pitcher']});
assert.equal(oilHealing(state.run),35);
normalizeOil(state.run);
assert.equal(state.run.oilRank,0);
assert.equal(villagePrayer(state.run),null);
assert.deepEqual(villageServiceOptions(state.run,'provisions',resources),[]);
assert.ok(villageServiceOptions(state.run,'supplies',resources).every(o=>!o.oil));
assert.equal(prepareInVillage(state.run,'supplies','oilUpgrade/0/0',resources),'');
const bottles=state.run.potions;
assert.ok(prepareInVillage(state.run,'supplies','relief',resources));
assert.equal(state.run.potions,bottles+1);
state.run.items=[];
assert.ok(claimScriptureChapter(state,'john1'));
state.scripturePreference=state.run.scriptureLoadout=['john1'];
assert.deepEqual(preferredScriptures(state),[]);
assert.ok(Object.values(scriptureBonuses(state)).every(v=>v===0));

assert.ok(startChurch(state,'ephesus',()=>.2));
const run=ensureGear(state),{attackBonus,maxHp}=run;
const prior=structuredClone(state);
Object.assign(prior.run,{items:['pearl'],oilRank:5,villagePrayer:'courage',attackBonus:12,maxHp:222,scriptureLoadout:['john1']});
prior.run.map.rooms[0].fieldLoot=[{id:'pearl',type:'fieldRelic',relic:'pearl',x:0,z:0}];
const restored=normalizeState(prior).run;
assert.deepEqual(restored.items,[]);
assert.deepEqual(restored.scriptureLoadout,[]);
assert.equal(restored.oilRank,0);
assert.equal(restored.attackBonus,attackBonus);
assert.equal(restored.maxHp,maxHp);
assert.equal(restored.map.rooms[0].fieldLoot[0].type,'fieldGold');

function enter(kind,props={}){
  const room={kind,id:1,layoutSeed:12,cleared:true,offeringAvailable:true,neighbors:[],...props};
  run.map={seed:1,current:room.id,rooms:[room]};
  return room;
}

// An old in-flight drop stays claimable exactly once, as gold.
const old=enter('normal',{fieldLoot:[
  {id:'relic',type:'fieldRelic',relic:'pearl',x:0,z:0},
  {id:'scripture',type:'fieldScripture',scripture:'psalm23',x:0,z:1}
]});
const initialGold=run.gold;
assert.deepEqual(groundLootObjects(state,old).map(d=>d.type),['fieldGold','fieldGold']);
sanitizeFieldLoot(old);
for(const id of ['relic','scripture']){
  assert.equal(claimGroundLoot(state,old,id).type,'fieldGold');
  assert.equal(claimGroundLoot(state,old,id),null);
}
assert.equal(run.gold,initialGold+36);
assert.deepEqual(queueScriptureDrop(state,old,{x:0,z:0}),[]);
run.phase='combat';
// This seed used to drop a relic for enemy 1/1.
const normal=enter('normal',{cleared:false,layoutSeed:323});
const enemy={rewardKey:'1/1'};
assert.equal(spawnEnemyLoot(state,normal,enemy,{x:0,z:0})[0].type,'fieldGold');
assert.deepEqual(spawnEnemyLoot(state,normal,enemy,{x:0,z:0}),[]);
const boss=enter('boss',{cleared:false});
const [drop]=spawnEnemyLoot(state,boss,{rewardKey:'1/2',boss:true,role:'nicolas'},{x:0,z:0});
assert.equal(drop.type,'fieldGear');
assert.equal(claimGroundLoot(state,boss,drop.id).item.id,drop.gear.id);
run.phase='map';

state.chestKeys={david:6,shining:1,areas:{}};
for(const [kind,id,gold,cost] of [['normal','regular',75,1],['elite','regular',105,2],['treasure','regular',140,3],['boss','gold',220,1]]){
  const room=enter(kind,{legacyChest:true,...(id==='regular'?{relicDrop:'pearl'}:{})});
  const offer=chestOffer(state,room,id),before=run.gold,keys=state.chestKeys[offer.key];
  assert.doesNotMatch(offer.package.join(' '),/유물/);
  const reward=openKeyChest(state,room,id);
  assert.ok(reward.gear.every(g=>g?.id));
  assert.equal(reward.gold,gold);
  assert.equal(run.gold,before+gold);
  assert.equal(state.chestKeys[offer.key],keys-cost);
  assert.equal(openKeyChest(state,room,id),null);
}
enter('shop',{merchantRelics:['pearl']});
const offers=shopOffers(state);
assert.ok(offers.every(o=>o.kind!=='relic'));
assert.equal(buyOffer(state,'relic:pearl'),false);
// Gear is found and tempered, never bought.
assert.ok(offers.every(o=>o.kind==='supply'));
const dust=run.goldDust||0;assert.ok(buyOffer(state,'dust'));assert.equal(run.goldDust,dust+3);
for(let i=0;i<2;i++)assert.ok(buyOffer(state,'lot'));assert.equal(buyOffer(state,'lot'),false);assert.equal(run.mastery.due,2);run.mastery.due=0;
const gear=claimFieldGear(state,rollFieldGear(state,()=>.5,{quality:'rare'}));
const upgrade=workshopOffers(state).find(o=>o.id===gear.id);
assert.ok(upgradeItem(state,upgrade.id));
assert.equal(run.inventory.find(i=>i.id===gear.id).level,upgrade.nextLevel);

const cards=run.gracePending;
for(const [kind,choice] of [['orchard','ruby'],['echoHall'],['observatory']]){
  const room=enter(kind);
  if(!choice)room.tones=resonance(room).target;
  assert.ok(takeGift(state,room,choice));
  assert.equal(takeGift(state,room,choice),null);
}
assert.equal(run.gracePending,cards+3);
assert.ok(takeGift(state,enter('orchard'),'iris').item);
run.hp=1;
takeGift(state,enter('orchard'),'pearl');
assert.equal(run.hp,49);

// Even rare events cannot directly change permanent combat stats.
for(const id of encounterIds){
  const event=()=>({id,status:'ready'});
  for(const choice of encounterOptions(run,event(),12).choices){
    enter('event',{event:event()});
    Object.assign(run,{hp:maxHp,gold:1000,potions:5,wardPotions:5,goldDust:10,phase:'map'});
    const result=resolveEvent(state,choice.id);
    assert.ok(result,id+' '+choice.id);
    if(result.gear)assert.ok(result.item?.id);
    assert.equal(run.attackBonus,attackBonus);
    assert.equal(run.maxHp,maxHp);
    assert.deepEqual(run.items,[]);
  }
}
console.log('Verified equipment, card rewards, legacy pickups, village and encounter choices.');

// Clearing Ephesus records the chapter without requiring a lamp route.
{
  const {hiddenMissionFor}=await import('../hidden-missions.js');
  const {scriptureMilestoneList,awardScriptureMilestones}=await import('../scripture-milestones.js');
  const progress=newGame(),room={id:1,kind:'normal'};
  assert.equal(hiddenMissionFor('ephesus',{rooms:[room],grid:true,sideStory:true,seed:42},room),null);
  progress.run.clearedChurches=['ephesus'];
  awardScriptureMilestones(progress);
  assert.ok(scriptureMilestoneList(progress).find(s=>s.id==='john1').acquired);
}
