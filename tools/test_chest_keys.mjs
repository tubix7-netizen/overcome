import assert from 'node:assert/strict';
import {chestOffer,chestSpawnIn,grantCombatChestKeys,keyWallet,openKeyChest,roomChestOffers} from '../chest-keys.js';
import {claimTreasureRoom} from '../equipment.js';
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

function seedRoomFor(run,room,id){
  const candidate={...room,cleared:true,offeringAvailable:true};
  for(let seed=0;seed<4096;seed++){
    candidate.layoutSeed=seed;
    if(chestSpawnIn(run,candidate)===id){room.layoutSeed=seed;return}
  }
  assert.fail(`Missing ${id} allocation for ${room.kind}`);
}

function startTreasury(state){
  for(let seed=1;seed<100;seed++){
    assert(startChurch(state,'ephesus',()=>seed/100));
    const room=state.run.map.rooms.find(q=>q.kind==='treasure');
    if(room)return room;
    assert(abandonChurch(state));
  }
  assert.fail('Missing a generated treasury');
}

function checkRegularPayment(state,room,cost){
  const fixture=wallet=>{
    const copy=structuredClone(state);
    Object.assign(copy.chestKeys,wallet);
    return copy;
  };
  const paid=fixture({david:cost,shining:1});
  assert.deepEqual(chestOffer(paid,at(paid),'regular').payments,[
    {key:'david',cost,owned:cost,affordable:true},
    {key:'shining',cost:1,owned:1,affordable:true},
  ]);
  const reward=openKeyChest(paid,at(paid),'regular','shining');
  assert(reward?.gear.length>0);
  assert.deepEqual(reward.payment,{key:'shining',cost:1,owned:1,affordable:true});
  assert.deepEqual(keyWallet(paid),{david:cost,shining:0});
  assert(!openKeyChest(paid,at(paid),'regular','david'),'Paying with either key claims the same chest');

  const short=fixture({david:cost-1,shining:1}),before=structuredClone(short);
  assert.deepEqual(chestOffer(short,at(short),'regular').payments,[
    {key:'david',cost,owned:cost-1,affordable:false},
    {key:'shining',cost:1,owned:1,affordable:true},
  ]);
  assert(!openKeyChest(short,at(short),'regular'),'Default payment never switches to a shining key');
  assert(!openKeyChest(short,at(short),'regular','david'));
  assert(!openKeyChest(short,at(short),'regular',['david','shining']),'Partial keys cannot be mixed');
  assert.deepEqual(short,before);
  assert(openKeyChest(short,at(short),'regular','shining'));
  assert.deepEqual(keyWallet(short),{david:cost-1,shining:0});

  const ordinary=fixture({david:cost,shining:0}),withoutShining=structuredClone(ordinary);
  assert(!openKeyChest(ordinary,at(ordinary),'regular','shining'));
  assert.deepEqual(ordinary,withoutShining);
  assert(openKeyChest(ordinary,at(ordinary),'regular','david'));
  assert.deepEqual(keyWallet(ordinary),{david:0,shining:0});
  assert.equal(chestOffer(state,room,'regular').payments[0].cost,cost);
}

let state=newGame();
assert.deepEqual(keyWallet(state),{david:3,shining:0});
assert(startChurch(state,'ephesus',()=>.023));
const hidden=clearFirstNormal(state);
assert.deepEqual(hidden.keyAward,{david:1,shining:0});
hidden.surveyedCache=true;
assert(stockRelicChest(state.run,hidden,()=>0));
checkRegularPayment(state,hidden,1);
assert(!openKeyChest(state,structuredClone(hidden)),'Only the current physical chest can be claimed');
const beforeHidden=writeProphecy(state,'봉인 상자 열기 전');
const first=openKeyChest(state,hidden);
assert.deepEqual(first.payment,{key:'david',cost:1,owned:4,affordable:true});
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

const elite=state.run.map.rooms.find(q=>q.id===state.run.map.sealRoomId);
seedRoomFor(state.run,elite,'regular');
travel(state,elite.id);
assert.deepEqual(elite.keyAward,{david:2,shining:0});
assert(stockRelicChest(state.run,elite,()=>0));
checkRegularPayment(state,elite,2);
const second=openKeyChest(state,elite);
assert.equal(second.offer.payments[0].cost,2);
assert.equal(second.item.rar,'epic');
assert.equal(second.gold,65);
assert.equal(second.dust,1);

travel(state,15);
assert(keyWallet(state).shining<=1,'The first boss can drop at most one shining key');
assert(stockRelicChest(state.run,at(state),()=>0));
delete state.run.map.chestSpawnVersion;
state=normalizeState(state);
assert.deepEqual(roomChestOffers(state,at(state)).map(({id,payments})=>[id,payments.map(p=>p.cost)]),[['regular',[3,1]],['gold',[1]]]);
checkRegularPayment(state,at(state),3);
const third=openKeyChest(state,at(state));
assert.equal(third.gold,100);
assert.equal(third.dust,3);
assert(['epic','legend'].includes(third.item.rar)&&third.item.unique);
assert(chestOffer(state,at(state),'gold'),'The regular chest consumes only its own offer');
const beforeBlessing=keyWallet(state).shining;
assert(claimPromise(state,rewardOptions(state)[0]?.id??null));
assert.equal(keyWallet(state).shining,beforeBlessing,'Blessings no longer grant a shining key');

assert(startChurch(state,'smyrna',()=>.17));
const secondBoss=state.run.map.rooms.find(q=>q.kind==='boss');
seedRoomFor(state.run,secondBoss,'gold');
travel(state,state.run.map.sealRoomId);
travel(state,15);
assert.deepEqual(roomChestOffers(state,at(state)).map(offer=>offer.id),['gold'],'A natural gold roll is exclusive');
assert(keyWallet(state).shining<=3,'Only a middle or end boss may grant one shining key');
const unpaid=structuredClone(state);
Object.assign(unpaid.chestKeys,{david:40,shining:0});
const beforeUnpaid=structuredClone(unpaid);
assert.deepEqual(chestOffer(unpaid,at(unpaid),'gold').payments,[{key:'shining',cost:1,owned:0,affordable:false}]);
assert(!openKeyChest(unpaid,at(unpaid),'gold'));
assert(!openKeyChest(unpaid,at(unpaid),'gold','david'));
assert.deepEqual(unpaid,beforeUnpaid);

const preWallet=structuredClone(state);
delete preWallet.chestKeys;
const restoredWallet=normalizeState(preWallet),restoredBalance=keyWallet(restoredWallet);
assert.equal(restoredBalance.shining,0,'Pre-wallet history never invents random shining-key drops');
assert(restoredBalance.david>3,'Pre-wallet history still credits settled ordinary key milestones');
assert(!grantCombatChestKeys(restoredWallet,at(restoredWallet)),'A migrated past boss is already credited');
assert.deepEqual(keyWallet(restoredWallet),restoredBalance);

state.chestKeys.shining=10;
const migrated=normalizeState(structuredClone(state));
assert.equal(keyWallet(migrated).shining,10,'Saved shining keys preserve their value under the new rules');
assert.deepEqual(keyWallet(normalizeState(migrated)),keyWallet(migrated));

const beforeGold={wallet:keyWallet(state),heal:state.run.potions,ward:state.run.wardPotions||0,dust:state.run.goldDust};
const beforeWrongKey=structuredClone(state);
assert(!openKeyChest(state,at(state),'gold','david'),'Gold chest rejects ordinary keys even when the right key is available');
assert.deepEqual(state,beforeWrongKey);
const golden=openKeyChest(state,at(state),'gold');
assert.deepEqual(golden.offer.payments,[{key:'shining',cost:1,owned:10,affordable:true}]);
assert.deepEqual(golden.payment,golden.offer.payments[0]);
assert.equal(golden.gear.length,2);
assert.equal(golden.gear[0].rar,'legend');
assert.equal(golden.gear[1].rar,'epic');
assert(golden.gear.every(item=>item.unique));
assert(golden.gear[0].greater);
assert.equal(golden.gold,180);
assert.equal(state.run.potions,beforeGold.heal+1);
assert.equal(state.run.wardPotions,beforeGold.ward+1);
assert.equal(state.run.goldDust,beforeGold.dust+6);
assert.deepEqual(keyWallet(state),{...beforeGold.wallet,shining:9});
assert.equal(state.run.map.chestKeySpend.shining,1);
const oldSpend=structuredClone(state);
oldSpend.run.map.chestKeySpend.shining=11;
const oldVisit=normalizeState(oldSpend);
assert.equal(oldVisit.run.map.chestKeySpend.shining,11,'An older 10-key chest spend and another replacement stay in escrow');
assert(abandonChurch(oldVisit));
assert.equal(keyWallet(oldVisit).shining,20,'Abandon restores the entire existing shining-key spend');
assert(!abandonChurch(oldVisit));
assert.equal(keyWallet(oldVisit).shining,20);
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

function keyRollFixture(kind,seed){
  const room={id:kind==='boss'?15:5,kind,cleared:true,layoutSeed:seed};
  const state={chestKeys:{david:0,shining:0,areas:{}},run:{church:'ephesus',map:{seed,rooms:[room]}}};
  return {state,room};
}

{
  const samples=4096;
  for(const [kind,expected] of [['normal',0],['elite',0],['antipasTrial',0],['mid',.06],['boss',.20]]){
    let shining=0,winningSeed,missingSeed;
    for(let seed=0;seed<samples;seed++){
      const {state,room}=keyRollFixture(kind,seed);
      const {shining:award}=grantCombatChestKeys(state,room);
      assert(award===0||award===1);
      shining+=award;
      if(award)winningSeed??=seed;
      else missingSeed??=seed;
      assert.equal(keyWallet(state).shining,award);
    }
    if(!expected){assert.equal(shining,0,kind);continue}
    assert(Math.abs(shining/samples-expected)<.025,`${kind}: ${shining}/${samples}`);
    const first=keyRollFixture(kind,missingSeed),rerolled=keyRollFixture(kind,winningSeed);
    assert.equal(grantCombatChestKeys(first.state,first.room).shining,0);
    first.state.run.map=rerolled.state.run.map;
    assert(!grantCombatChestKeys(first.state,rerolled.room),'A seed change cannot reroll a credited boss');
    assert.equal(keyWallet(first.state).shining,0);
    assert.equal(grantCombatChestKeys(rerolled.state,rerolled.room).shining,1);
    assert(!grantCombatChestKeys(rerolled.state,rerolled.room),'The same boss cannot award a second shining key');
    assert.equal(keyWallet(rerolled.state).shining,1);
  }
}

const treasury=newGame(),treasuryRoom=startTreasury(treasury);
seedRoomFor(treasury.run,treasuryRoom,'regular');
travel(treasury,treasuryRoom.id);
treasury.run.items=Object.keys(relics);
const shelf=openKeyChest(treasury,at(treasury));
assert.equal(shelf.offer.payments[0].cost,3);
assert.equal(shelf.gold,160,'A complete relic collection adds 40 gold and the pearl adds 20 in the treasury');
assert.equal(shelf.relic,null);
assert(!at(treasury).offeringAvailable);
assert(!openKeyChest(treasury,at(treasury)));

{
  const visit=newGame();
  assert(startChurch(visit,'ephesus',()=>.19));
  assert.equal(visit.run.map.chestSpawnVersion,1);
  const rolls=4096;
  for(const [kind,id,flags,expected] of [
    ['normal',3,{}, {supply:.32}],
    ['normal',6,{hiddenCache:true},{supply:.60,regular:.40}],
    ['normal',7,{surveyedCache:true},{regular:1}],
    ['elite',8,{}, {supply:.26,regular:.10}],
    ['mid',11,{}, {supply:.28,regular:.12}],
    ['boss',15,{}, {regular:.13,gold:.14}],
    ['treasure',12,{}, {supply:.76,regular:.24}],
    ['rest',4,{}, {}],
  ]){
    const room={kind,id,cleared:true,offeringAvailable:true,layoutSeed:0,...flags};
    const allocations={supply:0,regular:0,gold:0};
    for(let seed=0;seed<rolls;seed++){
      room.layoutSeed=seed;
      const spawn=chestSpawnIn(visit.run,room);
      assert(spawn===null||Object.hasOwn(allocations,spawn),`${kind}: invalid allocation ${spawn}`);
      if(spawn)allocations[spawn]++;
    }
    for(const [id,count] of Object.entries(allocations)){
      const rate=expected[id]??0;
      if(rate===0||rate===1)assert.equal(count,rate*rolls,`${kind} ${id}`);
      else assert(Math.abs(count/rolls-rate)<.03,`${kind} ${id}: ${count}/${rolls}`);
    }
    const before=structuredClone({run:visit.run,room});
    assert.equal(chestSpawnIn(visit.run,room),chestSpawnIn(visit.run,room));
    assert.deepEqual({run:visit.run,room},before,'Reading an allocation never mutates the visit');
  }
}

for(const [kind,pearl] of [['normal',false],['treasure',false],['treasure',true]]){
  const supplies=newGame();
  let room;
  if(kind==='treasure')room=startTreasury(supplies);
  else{
    assert(startChurch(supplies,'ephesus',()=>.023));
    room=supplies.run.map.rooms.find(q=>at(supplies).neighbors.includes(q.id)&&q.kind==='normal');
  }
  seedRoomFor(supplies.run,room,'supply');
  travel(supplies,room.id);
  Object.assign(supplies.chestKeys,{david:0,shining:0});
  if(pearl)supplies.run.items=['pearl'];
  const offer=chestOffer(supplies,room,'supply');
  assert(offer?.name==='보급 상자');
  assert.deepEqual(offer.payments,[]);
  assert.equal(offer.package.some(item=>item.includes('값진 진주')),pearl);
  assert.deepEqual(roomChestOffers(supplies,room).map(entry=>entry.id),['supply']);
  assert(!openKeyChest(supplies,structuredClone(room),'supply'));
  assert(!openKeyChest(supplies,room,'supply','david'));
  assert(!openKeyChest(supplies,room,'regular'));
  assert(!openKeyChest(supplies,room,'gold'));
  const run=supplies.run,gold=(kind==='treasure'?50:30)+(pearl?20:0),ward=Number(kind==='treasure');
  const before=writeProphecy(supplies,'보급품 획득 전');
  const balance=()=>({gold:supplies.run.gold,heal:supplies.run.potions,ward:supplies.run.wardPotions||0,
    dust:supplies.run.goldDust||0,inventory:(supplies.run.inventory||[]).length});
  const start=balance();
  const reward=openKeyChest(supplies,room,'supply');
  assert.equal(reward.payment,null);
  assert.equal(reward.gear.length,kind==='treasure'?2:1);
  assert.equal(reward.spoils.length,kind==='treasure'?3:2,'supply chests carry spoils to sell');
  assert(reward.gear.every(item=>item.rar==='common'&&!item.unique));
  assert.equal(reward.gold,gold);
  assert.equal(reward.relic,null);
  assert.equal(reward.dust,0);
  assert.equal(reward.potions.heal,1);
  assert.equal(reward.potions.ward||0,ward);
  assert.deepEqual(balance(),{...start,gold:start.gold+gold,heal:start.heal+1,ward:start.ward+ward,
    inventory:start.inventory+reward.gear.length});
  assert.deepEqual(keyWallet(supplies),{david:0,shining:0});
  assert(!run.map.chestKeySpend,'Basic supplies never create a key spend');
  const received=balance();
  assert(!openKeyChest(supplies,room,'supply'));
  if(kind==='treasure')assert(!claimTreasureRoom(supplies,room),'The former treasury path cannot grant another reward');
  assert.deepEqual(balance(),received);
  const resumed=normalizeState(structuredClone(supplies));
  assert.deepEqual(roomChestOffers(resumed,at(resumed)),[]);
  assert(!openKeyChest(resumed,at(resumed),'supply'));
  assert.equal(resumed.run.inventory.filter(item=>reward.gear.some(gear=>gear.id===item.id)).length,reward.gear.length);
  assert(restoreProphecy(supplies,before.id));
  assert.deepEqual(balance(),start);
  assert.deepEqual(openKeyChest(supplies,at(supplies),'supply'),reward);
  assert(!openKeyChest(supplies,at(supplies),'supply'));
}

{
  const previous=newGame(),room=startTreasury(previous);
  seedRoomFor(previous.run,room,'supply');
  travel(previous,room.id);
  delete previous.run.map.chestSpawnVersion;
  const resumed=normalizeState(previous);
  assert.deepEqual(roomChestOffers(resumed,at(resumed)).map(({id,payments})=>[id,payments[0].cost]),[['regular',3]],
    'An already visited legacy treasury retains its locked offer');
}

{
  const previous=newGame();
  assert(startChurch(previous,'ephesus',()=>.03));
  const boss=previous.run.map.rooms.find(q=>q.kind==='boss');
  seedRoomFor(previous.run,boss,null);
  delete previous.run.map.chestSpawnVersion;
  const resumed=normalizeState(previous);
  travel(resumed,boss.id);
  assert.deepEqual(roomChestOffers(resumed,at(resumed)),[],'An unvisited legacy boss still uses the new rarity rules');
}

console.log('Seeded chest rarity, free supplies, chest tiers, key progression, prophecy, migration, abandon and defeat OK');
