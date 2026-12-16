// node tests/loot-economy.mjs
import assert from 'node:assert/strict';
import {newGame,startChurch,abandonChurch,clearRoom,visitRoom,normalizeState,newRun} from '../journey.js';
import {pathToObjective} from '../service-route.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {keyWallet,davidKeyCount,normalizeChestKeys,chestSpawnIn,chestSpawnVersion,grantCombatChestKeys,openKeyChest} from '../chest-keys.js';
import {spawnEnemyLoot,queueBrokenPropLoot,trophyCatalog} from '../loot.js';
import {gearQuality} from '../equipment.js';
import {preferredFamily} from '../gear-builds.js';

const reload=s=>normalizeState(JSON.parse(JSON.stringify(s)));
const start=(s,seed)=>assert(startChurch(s,'ephesus',()=>seed/2**32));
const point={x:1,z:0};
function complete(s){
  const run=s.run;
  for(let i=0;i<40;i++){
    assert(visitRoom(s,pathToObjective(run.map).path[1]));
    if(run.phase==='combat'){
      const before=keyWallet(s).david;
      assert(clearRoom(s,run.hp));
      if(run.phase==='reward')return;
      assert.equal(keyWallet(s).david,before);
    }
  }
  assert.fail('No boss room');
}

// Save, retreat and replay are not new regional milestones. A new cycle is.
{
  let s=newGame();
  assert.deepEqual(keyWallet(s),{david:1,shining:0});
  start(s,45);complete(s);
  const paid=keyWallet(s);
  assert.equal(paid.david,2);
  s=reload(s);
  assert(abandonChurch(s));
  start(s,46);complete(s);
  assert.deepEqual(keyWallet(s),paid);
  s.run.phase='complete';assert(newRun(s));
  start(s,47);complete(s);
  assert.equal(keyWallet(s).david,3);
}

// Existing stock is never clamped. Spending and retreating must refund
// exactly one key, even above the soft limit or across a save.
for(const count of [5,61]){
  let s=newGame();
  s.chestKeys.david=count;
  s.chestKeys.areas.ephesus={normal:9,elite:1};
  start(s,88);
  s=reload(s);
  const map=s.run.map;
  const cache=map.rooms.find(q=>q.kind==='normal');
  cache.cleared=true;cache.surveyedCache=true;
  map.current=cache.id;
  assert.equal(keyWallet(s).david,count);
  assert.equal(openKeyChest(s,cache).payment.cost,1);
  assert(!openKeyChest(s,cache));
  assert.equal(keyWallet(s).david,count-1);
  s=reload(s);
  assert(abandonChurch(s));
  assert.equal(keyWallet(s).david,count);
  start(s,82);complete(s);
  assert.equal(keyWallet(s).david,count);
  s.chestKeys.david=0;
  assert(abandonChurch(s));
  start(s,88);complete(s);
  assert.equal(keyWallet(s).david,0);
}

// A first boss clear pays one temporary gold award when the ordinary key
// wallet is full. Retreat rolls back that gold but cannot farm it again.
for(const stock of [5,61]){
  let s=newGame();
  s.chestKeys.david=stock;
  assert.equal(davidKeyCount(keyWallet(s)),stock===5?'5/5':'61개 보유');
  start(s,88);complete(s);
  assert.equal(s.run.gold,20);
  assert.equal(s.run.map.rooms.find(q=>q.kind==='boss').keyAward.gold,20);
  s=reload(s);
  assert.equal(s.run.gold,20);
  assert(abandonChurch(s));
  assert.equal(s.run.gold,0);
  start(s,89);complete(s);
  assert.equal(s.run.gold,0);
  assert.equal(keyWallet(s).david,stock);
}

// Spend before the boss, refill the vacant slot and retreat. Refunding
// must preserve the old balance without pushing it above its original cap.
for(const [stock,purchases,refunded] of [[4,1,5],[5,1,5],[5,2,5],[6,2,6]]){
  let s=newGame();
  s.chestKeys.david=stock;
  start(s,88);
  const map=s.run.map;
  const rooms=map.rooms.filter(q=>q.kind==='normal').slice(0,purchases);
  assert.equal(rooms.length,purchases);
  for(const cache of rooms){
    cache.cleared=true;cache.surveyedCache=true;
    map.current=cache.id;
    assert.equal(openKeyChest(s,cache).payment.cost,1);
  }
  map.current=0;
  complete(s);
  assert.equal(keyWallet(s).david,stock-purchases+1);
  s=reload(s);
  assert(abandonChurch(s));
  assert.equal(keyWallet(s).david,refunded);
}

// Reconstructing pre-wallet saves grants no retroactive overflow gold.
{
  const s=newGame();
  delete s.chestKeys;
  s.run.clearedChurches=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia'];
  s.run.gold=13;
  normalizeChestKeys(s);
  assert.equal(keyWallet(s).david,5);
  assert.equal(s.run.gold,13);
}

// The master key remains available with a full ordinary wallet. Neither a
// loss nor a win can be rerolled. All other room types are ineligible.
for(const kind of ['elite','antipasTrial','normal','mid','boss']){
  const s=newGame();
  s.chestKeys.david=61;
  start(s,87);
  let hits=0;
  for(let layoutSeed=1;layoutSeed<=2000;layoutSeed++){
    s.chestKeys.areas={};s.chestKeys.shining=0;
    const r={id:15,kind,layoutSeed};
    const expected=Number(roomRandom(layoutSeed,'shining key award 15')()<({mid:.06,boss:.20}[kind]||0));
    const award=grantCombatChestKeys(s,r);
    assert.equal(award?.gold||0,kind==='boss'?20:0);
    assert.equal(award?.shining||0,expected);
    assert.equal(s.chestKeys.shining,expected);
    assert.equal(s.chestKeys.david,61);
    assert.equal(grantCombatChestKeys(s,{...r,layoutSeed:7}),null);
    hits+=expected;
  }
  if(kind==='mid'||kind==='boss')assert(hits>0&&hits<1000);
}

// Existing active maps retain the former supply chest rate. New ones use
// the leaner distribution without touching surveys or locked chest rolls.
{
  const old=newGame();start(old,159);
  old.run.map.chestSpawnVersion=1;
  const loaded=reload(old);
  const fresh=newGame();start(fresh,159);
  assert.equal(fresh.run.map.chestSpawnVersion,chestSpawnVersion);
  for(const [kind,rate,was,locked] of [['normal',.12,.32,0],['elite',.22,.36,.10],['mid',.26,.40,.12]]){
    let fewer=0;
    for(let layoutSeed=0;layoutSeed<1000;layoutSeed++){
      const r={kind,id:2,layoutSeed};
      const roll=roomRandom(layoutSeed,'chest presence 2')();
      const oldDrop=chestSpawnIn(loaded.run,r),drop=chestSpawnIn(fresh.run,r);
      assert.equal(oldDrop,roll<locked?'regular':roll<was?'supply':null);
      assert.equal(drop,roll<locked?'regular':roll<rate?'supply':null);
      if(oldDrop&&!drop)fewer++;
    }
    assert(fewer>70);
  }
}

// Exercise rewards with the real, independent RNG streams. A missing
// gear roll cannot swallow the captain's other loot or duplicate a flask.
{
  const s=newGame();
  Object.assign(s.run,{church:'ephesus',phase:'combat'});
  const captain={title:'정예',role:'chain_hound',rewardKey:'1/1'};
  const has=(drops,type)=>drops.some(d=>d.type===type);
  let awarded=0,spoils=0,wisps=0;
  for(let layoutSeed=0;layoutSeed<2000;layoutSeed++){
    const room={kind:'normal',layoutSeed};
    const drops=spawnEnemyLoot(s,room,captain,point);
    assert.equal(has(drops,'fieldGear'),roomRandom(layoutSeed,'elite:1/1 equipment')()<.40);
    assert.equal(has(drops,'fieldPotion'),roomRandom(layoutSeed,'elite:1/1 draught')()<.12);
    assert(has(drops,'fieldSpoil'));
    assert.deepEqual(spawnEnemyLoot(s,room,captain,point),[]);
    awarded+=Number(has(drops,'fieldGear'));
    for(const kind of ['normal','elite','mid']){
      const q={kind,layoutSeed,doorReward:kind==='normal'?'gear':null};
      const rewards=spawnEnemyLoot(s,q,{...captain,midBoss:kind!=='normal'},point);
      assert(rewards[0].gear&&rewards[0].gear.rar!=='common');
      if(kind==='normal')assert.equal(rewards[0].gear.family,preferredFamily(s.run.weapon));
      else assert.equal(has(rewards,'fieldPotion'),roomRandom(layoutSeed,'elite:1/1 draught')()<.35);
    }
    for(const role of ['shade','wisp']){
      const field=spawnEnemyLoot(s,{kind:'normal',layoutSeed},{role,rewardKey:'1/1'},point);
      if(has(field,'fieldSpoil'))role==='shade'?spoils++:wisps++;
    }
    const propRoom={layoutSeed},prop={id:10,...point,material:'wood'};
    const loot=queueBrokenPropLoot(s,propRoom,[prop],[10]);
    const roll=roomRandom(layoutSeed,'prop:10')();
    assert.equal(loot[0]?.type,roll<.05?'fieldPotion':roll<.38?'fieldGold':undefined);
    assert.deepEqual(propRoom.brokenProps,[10]);
    assert.deepEqual(queueBrokenPropLoot(s,propRoom,[prop],[10]),[]);
  }
  assert(awarded>700&&awarded<900);
  assert(spoils>100&&spoils<220&&wisps>40&&wisps<120);
  const boss={boss:true,role:'nicolas',rewardKey:'0/1'};
  for(let misses=0;misses<=5;misses++){
    s.trophyPity={nicolas:misses};
    const chance=trophyCatalog(s).find(t=>t.id==='nicolas').chance;
    assert.equal(chance,misses<5?10+misses*10:100);
  }
  const rewards=spawnEnemyLoot(s,{kind:'boss',layoutSeed:1},boss,point);
  assert.equal(rewards[0].gear.trophy,'nicolas');
  assert.equal(rewards.filter(d=>d.spoil).length,1);
  assert.equal(s.trophyPity.nicolas,0);
  const saddle=spawnEnemyLoot(s,{kind:'boss',layoutSeed:2},{...boss,falseIncarnation:true},point);
  assert(has(saddle,'fieldSaddle')&&s.run.celestialSaddle);
}
for(const [table,threshold] of Object.entries({field:.09,marked:.055,elite:.055,mid:.09,boss:.13})){
  assert.equal(gearQuality(table,threshold),'rare');
  assert.equal(gearQuality(table,threshold-.00001),'epic');
}
console.log('Key wallet, chest migration, guaranteed rewards, loot and trophy odds passed.');
