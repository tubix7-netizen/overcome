import assert from 'node:assert/strict';
import {gearWeaponShape} from '../biblical-loot.js';
import {buyOffer,claimLoot,earnLoot,ensureGear,equipItem,equipmentLook,gearStats,inventoryItems,
  rollFieldGear,sellItem,shopOffers} from '../equipment.js';
import {chooseClass,newGame,normalizeState,startChurch} from '../journey.js';
import {claimGroundLoot,spawnEnemyLoot} from '../loot.js';
import {roomRandom} from '../pilgrimage-economy.js';

const weapons=['bow','greatsword','scales','wand'];
const swordId='owned-sword';
const originalSword={id:swordId,slot:'weapon',rar:'rare',name:'에훗의 양날 칼',
  aff:[{k:'atk',v:.65},{k:'hp',v:22}]};
const armor={id:'owned-armor',slot:'armor',rar:'common',name:'순례자의 외투',aff:[{k:'hp',v:18}]};
const position={x:0,z:0};

function shop(state){
  assert(startChurch(state,'pergamum',()=>.21));
  const run=state.run,room=run.map.rooms.find(q=>q.kind==='shop');
  run.map.current=run.map.checkpoint=room.id;
  room.cleared=true;
  run.gold=2000;
  return room;
}

for(const weapon of weapons){
  const state=newGame(),run=state.run;
  run.phase='class';
  run.clearedChurches=['ephesus','smyrna','sardis'];
  run.inventory=[structuredClone(originalSword),structuredClone(armor)];
  run.equipment={weapon:swordId,armor:armor.id};
  const baseHp=run.maxHp;
  ensureGear(state);
  run.hp=run.maxHp;
  assert.equal(run.maxHp,baseHp+40);
  assert.equal(gearStats(state).attackBonus,13);

  assert(chooseClass(state,weapon));
  assert.equal(run.equipment.weapon,undefined);
  assert.equal(run.equipment.armor,armor.id);
  assert.equal(run.maxHp,baseHp+18);
  assert.equal(run.hp,run.maxHp);
  assert.equal(gearStats(state).attackBonus,0);
  assert.equal(inventoryItems(state).find(item=>item.id===swordId).equippable,false);
  assert.equal(equipItem(state,swordId),false);

  const oldSave=structuredClone(state);
  delete oldSave.run.inventory[0].motifWeapon;
  oldSave.run.equipment.weapon=swordId;
  oldSave.run.gearHealth=40;
  oldSave.run.hp=oldSave.run.maxHp=baseHp+40;
  const restored=normalizeState(oldSave);
  ensureGear(restored);
  const [legacySword]=inventoryItems(restored);
  assert.equal(legacySword.motifWeapon,'sword');
  assert.equal(legacySword.equipped,false);
  assert.equal(legacySword.equippable,false);
  assert.equal(restored.run.hp,baseHp+18);

  for(const quality of ['rare','epic','legend','set']){
    const reward=rollFieldGear(state,()=>.097,{slot:'weapon',quality,uniqueChance:1});
    assert.equal(reward.motifWeapon,weapon);
    assert.equal(gearWeaponShape(reward,weapon),weapon);
    if(quality==='epic'||quality==='legend')assert(reward.unique);
  }
  const room={kind:'elite'};
  const deferred=earnLoot(state,room,{deferItem:true,random:()=>0}).item;
  assert.equal(deferred.rar,'set');
  assert.equal(claimLoot(state,room).motifWeapon,weapon);
  assert.equal(claimLoot(state,room),null);
  assert(equipItem(state,deferred.id));
  assert.equal(equipmentLook(state).weapon.motifWeapon,weapon);

  // The old item still belongs to the pilgrim when it is claimed from a save.
  const oldDrop={id:'enemy:1/1',type:'fieldGear',...position,
    gear:{...structuredClone(originalSword),id:'deferred-sword',motifWeapon:'sword'}};
  const staleGround={fieldLoot:[oldDrop]};
  const claimed=claimGroundLoot(state,staleGround,oldDrop.id).item;
  assert.equal(claimed.equippable,false);
  assert.equal(equipItem(state,claimed.id),false);
  assert.equal(claimGroundLoot(state,staleGround,oldDrop.id),null);

  const merchant=shop(state),key=run.church+'/'+merchant.id;
  const active=rollFieldGear(state,()=>.097,{slot:'weapon',quality:'rare'});
  run.gearVendors[key]=[{...structuredClone(originalSword),id:'cached-sword',motifWeapon:'sword'},active];
  const stock=()=>shopOffers(state).filter(offer=>offer.kind==='gear');
  const current=stock();
  assert.equal(current.length,2);
  assert(current.every(offer=>offer.item.motifWeapon===weapon));
  assert(current.some(offer=>offer.id===active.id));
  assert.deepEqual(stock().map(offer=>offer.id),current.map(offer=>offer.id));
  assert.equal(buyOffer(state,'cached-sword'),false);

  // Force a rare sealed set through the real purchase path.
  let seed=run.gearSerial;
  while(roomRandom(seed,'sealed weapon')()>=.0003)seed++;
  merchant.layoutSeed=seed-run.gearSerial;
  assert(buyOffer(state,'sealed:weapon'));
  const sealed=run.inventory.find(item=>item.id===merchant.lastSealed);
  assert.equal(sealed.rar,'set');
  assert.equal(gearWeaponShape(sealed,weapon),weapon);

  const gold=run.gold;
  assert(sellItem(state,swordId));
  const buyback=shopOffers(state).find(offer=>offer.id==='buyback:'+swordId);
  assert.equal(buyback.item.motifWeapon,'sword');
  assert.equal(run.gold,gold+buyback.cost);
  assert(buyOffer(state,buyback.id));
  assert.equal(run.gold,gold);
  assert.equal(equipItem(state,swordId),false);

  run.phase='combat';
  state.trophyPity={sin:9};
  const [trophy]=spawnEnemyLoot(state,{kind:'boss',id:5,layoutSeed:98},
    {role:'sin',boss:true,rewardKey:'1/1'},position);
  assert.equal(trophy.gear.trophy,'sin');
  assert.equal(gearWeaponShape(trophy.gear,weapon),weapon);
}

console.log('OK class weapon restrictions, legacy and deferred gear, class-shaped reward drops and merchant history');
