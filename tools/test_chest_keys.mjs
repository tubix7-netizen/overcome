import assert from 'node:assert/strict';
import {chestOffer,keyWallet,openKeyChest,roomChestOffers} from '../chest-keys.js';
import {abandonChurch,claimPromise,clearRoom,die,newGame,newRun,normalizeState,rewardOptions,startChurch,visitRoom} from '../journey.js';
import {restoreProphecy,writeProphecy} from '../prophecy.js';
import {relics,stockRelicChest} from '../treasures.js';

const at=state=>state.run.map.rooms.find(room=>room.id===state.run.map.current);

function travel(state,id){
  const byId=new Map(state.run.map.rooms.map(room=>[room.id,room]));
  const routes=[[at(state).id]],seen=new Set(routes[0]);
  for(const route of routes){
    if(route.at(-1)===id){
      for(const next of route.slice(1)){
        assert(visitRoom(state,next));
        if(state.run.phase==='combat')assert(clearRoom(state,state.run.hp));
      }
      return;
    }
    for(const next of byId.get(route.at(-1)).neighbors){
      if(seen.has(next)||(next!==id&&byId.get(next).kind==='boss'))continue;
      seen.add(next);
      routes.push([...route,next]);
    }
  }
  assert.fail('Missing route to '+id);
}

function clearFirstNormal(state){
  const room=state.run.map.rooms.find(q=>at(state).neighbors.includes(q.id)&&q.kind==='normal');
  travel(state,room.id);
  return room;
}

const state=newGame();
assert.deepEqual(keyWallet(state),{david:3,shining:0});
assert(startChurch(state,'ephesus',()=>.023));
const hidden=clearFirstNormal(state);
assert.deepEqual(hidden.keyAward,{david:1,shining:0});
assert(stockRelicChest(state.run,hidden,()=>0));
assert(!openKeyChest(state,structuredClone(hidden)),'Only the current physical chest can be claimed');
const beforeHidden=writeProphecy(state,'봉인 상자 열기 전');
const first=openKeyChest(state,hidden);
assert.equal(first.offer.cost,1);
assert.equal(first.item.rar,'rare');
assert.equal(first.gold,35);
assert.equal(keyWallet(state).david,3);
assert(!openKeyChest(state,hidden));
const afterHidden=writeProphecy(state,'봉인 상자 연 뒤');
assert(restoreProphecy(state,beforeHidden.id));
assert.equal(keyWallet(state).david,4);
assert.deepEqual(openKeyChest(state,at(state)),first);
assert(restoreProphecy(state,afterHidden.id));
assert.equal(keyWallet(state).david,3);
assert(!openKeyChest(state,at(state)));

travel(state,state.run.map.sealRoomId);
const elite=at(state);
assert.deepEqual(elite.keyAward,{david:2,shining:1});
assert(stockRelicChest(state.run,elite,()=>0));
const second=openKeyChest(state,elite);
assert.equal(second.offer.cost,2);
assert.equal(second.item.rar,'epic');
assert.equal(second.gold,65);
assert.equal(second.dust,1);

travel(state,15);
assert.equal(keyWallet(state).shining,4);
assert(stockRelicChest(state.run,at(state),()=>0));
assert.deepEqual(roomChestOffers(state,at(state)).map(({id,cost})=>[id,cost]),[['regular',3],['gold',10]]);
const unpaid=structuredClone(state);
assert(!openKeyChest(state,at(state),'gold'));
assert.deepEqual(state,unpaid);
const third=openKeyChest(state,at(state));
assert.equal(third.gold,100);
assert.equal(third.dust,3);
assert(['epic','legend'].includes(third.item.rar)&&third.item.unique);
assert(chestOffer(state,at(state),'gold'),'The regular chest consumes only its own offer');
assert(claimPromise(state,rewardOptions(state)[0].id));
assert.equal(keyWallet(state).shining,5);

assert(startChurch(state,'smyrna',()=>.17));
travel(state,state.run.map.sealRoomId);
travel(state,15);
assert.equal(keyWallet(state).shining,10,'The second boss can fund its own gold chest');
const legacy=structuredClone(state);
delete legacy.chestKeys;
const migrated=normalizeState(legacy);
assert.equal(keyWallet(migrated).shining,10);
assert.deepEqual(keyWallet(normalizeState(migrated)),keyWallet(migrated));

const beforeGold={wallet:keyWallet(state),heal:state.run.potions,ward:state.run.wardPotions||0,dust:state.run.goldDust};
const golden=openKeyChest(state,at(state),'gold');
assert.equal(golden.offer.key,'shining');
assert.equal(golden.offer.cost,10);
assert.equal(golden.gear.length,2);
assert.equal(golden.gear[0].rar,'legend');
assert.equal(golden.gear[1].rar,'epic');
assert(golden.gear.every(item=>item.unique));
assert(golden.gear[0].greater);
assert.equal(golden.gold,180);
assert.equal(state.run.potions,beforeGold.heal+1);
assert.equal(state.run.wardPotions,beforeGold.ward+1);
assert.equal(state.run.goldDust,beforeGold.dust+6);
assert.deepEqual(keyWallet(state),{...beforeGold.wallet,shining:0});
const saved=normalizeState(structuredClone(state));
assert(!openKeyChest(saved,at(saved),'gold'));
assert.equal(saved.run.inventory.filter(item=>golden.gear.some(gear=>gear.id===item.id)).length,2);
assert(abandonChurch(saved));
assert.equal(keyWallet(saved).shining,10,'Abandon refunds keys when it rolls back chest loot');
assert(!saved.run.inventory.some(item=>golden.gear.some(gear=>gear.id===item.id)));
assert(startChurch(saved,'smyrna',()=>.71));
travel(saved,saved.run.map.sealRoomId);
travel(saved,15);
assert.equal(keyWallet(saved).shining,10,'Retaking a reseeded area cannot farm its earlier key awards');

const retry=newGame();
assert(startChurch(retry,'ephesus',()=>.13));
clearFirstNormal(retry);
assert.equal(keyWallet(retry).david,4);
assert(die(retry)>0);
assert(newRun(retry));
assert.equal(keyWallet(retry).david,4,'Unspent keys stay in the slot on defeat');
assert(startChurch(retry,'ephesus',()=>.93));
assert.equal(clearFirstNormal(retry).keyAward,undefined);
assert.equal(keyWallet(retry).david,4);

const treasury=newGame();
let treasuryId;
for(let seed=1;seed<100;seed++){
  assert(startChurch(treasury,'ephesus',()=>seed/100));
  treasuryId=treasury.run.map.rooms.find(room=>room.kind==='treasure')?.id;
  if(treasuryId!==undefined)break;
  assert(abandonChurch(treasury));
}
assert(treasuryId!==undefined);
travel(treasury,treasuryId);
treasury.run.items=Object.keys(relics);
const shelf=openKeyChest(treasury,at(treasury));
assert.equal(shelf.offer.cost,3);
assert.equal(shelf.gold,160,'A complete relic collection adds 40 gold and the pearl adds 20 in the treasury');
assert.equal(shelf.relic,null);
assert(!at(treasury).offeringAvailable);
assert(!openKeyChest(treasury,at(treasury)));

console.log('Chest tiers, two-key progression, prophecy, migration, abandon and defeat OK');
