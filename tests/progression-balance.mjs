// node tests/progression-balance.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {newGame,startChurch,visitRoom,clearRoom,claimPromise,rewardOptions,die,newRun,abandonChurch,
  normalizeState} from '../journey.js';
import {createFight} from '../fight.js';
import {growthHero,useRevive} from '../growth.js';
import {gearQuality,shopOffers,buyOffer,sellItem} from '../equipment.js';
import {spawnEnemyLoot,trophyCatalog} from '../loot.js';
import {pathToObjective} from '../service-route.js';

const reload=s=>normalizeState(JSON.parse(JSON.stringify(s)));
const enter=(s,id,seed)=>assert(startChurch(s,id,()=>seed/2**32));
function toBoss(s){
  for(let i=0;i<40;i++){
    const run=s.run;
    assert(visitRoom(s,pathToObjective(run.map).path[1]));
    if(run.map.current===15){assert.equal(run.phase,'combat');return}
    if(run.phase==='combat')assert(clearRoom(s,run.hp));
  }
  assert.fail('Unreachable boss');
}

// Compare both outcomes from the exact same final battlefield. Neither
// repeated settlements nor vows can duplicate a talent-cache reward.
for(const cycle of [0,1,10,25])for(const vows of [{},{endurance:true},{endurance:true,fasting:true}]){
  const s=newGame();
  s.cycle=cycle;
  Object.assign(s.run,{weapon:'bow',clearedChurches:[...CHURCH_IDS],clearedFinals:FINAL_IDS.slice(0,2),
    battleWins:68,talentCache:2,vows});
  enter(s,'spirit',319);
  toBoss(s);
  const fallen=structuredClone(s);
  const loss=die(fallen);
  assert(!abandonChurch(fallen));
  assert.equal(die(fallen),0);
  assert.equal(fallen.talents,loss);
  assert(clearRoom(s,60));
  const run=s.run;
  assert(claimPromise(s,'last_victory'));
  assert(!claimPromise(s,'last_victory'));
  const multiplier=1+.25*Object.keys(vows).length;
  const merit=run.battleWins+14;
  assert.equal(loss,Math.ceil((merit-1)*multiplier)+run.talentCache);
  assert.equal(s.talents,Math.ceil(Math.round((merit+10)*(1+.15*Math.min(cycle,20)))*multiplier)+run.talentCache);
  assert(s.talents>=loss+11);
}

// The live character and the immediate save must agree even at odd maximum HP.
{
  const s=newGame();
  s.upgrades.hope=1;s.run.maxHp=103;
  const hero={x:0,z:0,weapon:'sword',maxHp:103,hp:1,...growthHero(s)};
  const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
  let lives=0;
  const sim=createFight({hero,room,training:true,kind:'normal',onRevive({hp}){
    assert(useRevive(s));lives++;assert.equal(hp,s.run.hp);
  }});
  for(let i=0;i<60;i++)sim.update(1/60);
  room.hazards.push({x:hero.x,z:hero.z,r:3,type:'thorns'});
  sim.update(1/60);
  assert.equal(lives,1);
  assert.equal(hero.hp,83);
  assert.equal(hero.reviveAvailable,false);
  assert.equal(growthHero(s).reviveAvailable,false);
}

// Hope does not refresh by retreating. A new pilgrimage grants it again.
for(const restore of [false,true]){
  let s=newGame();
  s.upgrades.hope=1;
  enter(s,'ephesus',11);
  assert(visitRoom(s,s.run.map.rooms.find(r=>r.id===0).neighbors[0]));
  assert.equal(s.run.phase,'combat');
  assert(useRevive(s));
  assert.equal(s.run.hp,Math.ceil(s.run.maxHp*.8));
  if(restore)s=reload(s);
  assert(abandonChurch(s));
  enter(s,'smyrna',12);
  assert(!growthHero(s).reviveAvailable);
  assert(!useRevive(s));
  assert(die(s));
  assert(newRun(s));
  assert(growthHero(s).reviveAvailable);
}

// Two routes have the same shop id but different stock. Reopening a save in
// a shop preserves purchases. Clearing and replaying generates fresh goods.
function reachShop(s,seed){
  enter(s,'ephesus',seed);
  const map=s.run.map,byId=new Map(map.rooms.map(room=>[room.id,room]));
  const pending=[[0]],seen=new Set([0]);
  for(const path of pending){
    const room=byId.get(path.at(-1));
    if(room.kind==='shop'){
      for(const id of path.slice(1)){
        assert(visitRoom(s,id));
        if(s.run.phase==='combat')assert(clearRoom(s,s.run.hp));
      }
      return room.id;
    }
    for(const id of room.neighbors)if(id!==15&&!seen.has(id)){
      pending.push([...path,id]);seen.add(id);
    }
  }
  assert.fail('Unreachable merchant');
}
{
  let s=newGame();
  s.run.gold=50000;
  const shop=reachShop(s,2);
  const stock=shopOffers(s).filter(item=>item.kind==='gear');
  assert.equal(stock.length,3);
  for(const item of stock)assert(buyOffer(s,item.id));
  for(const slot of ['weapon','armor','helm']){
    const id='sealed:'+slot,offer=shopOffers(s).find(o=>o.id===id);
    assert.match(offer.description,/42%.*10%/);
    const gold=s.run.gold;
    assert(buyOffer(s,id));
    assert(!buyOffer(s,id));
    assert.equal(s.run.gold,gold-320);
    const item=s.run.inventory.at(-1);
    assert.equal(item.slot,slot);
    assert(sellItem(s,item.id));
    assert(buyOffer(s,'buyback:'+item.id));
    assert(!buyOffer(s,id));
    assert.equal(s.run.gold,gold-320);
  }
  s=reload(s);
  assert(!shopOffers(s).some(o=>o.kind==='gear'||o.kind==='sealed'&&o.remaining));
  toBoss(s);
  assert(clearRoom(s,s.run.hp));
  assert(claimPromise(s,rewardOptions(s)[0]?.id??null));
  assert.equal(reachShop(s,3),shop);
  const fresh=shopOffers(s);
  assert.equal(fresh.filter(o=>o.kind==='gear').length,3);
  assert(fresh.filter(o=>o.kind==='gear').every(o=>!s.run.inventory.some(i=>i.id===o.id)));
  assert.equal(fresh.filter(o=>o.kind==='sealed'&&o.remaining).length,3);
  s.run.tribulation=10;
  assert.match(shopOffers(s).find(o=>o.kind==='sealed').description,/92.4%.*22%/);
}

// Check every 0.01% interval, including the tribulation cap. Ordinary
// treasure rolls and their resale economics are independent of bundles.
function counts(source,tier){
  const totals={};
  for(let i=0;i<10000;i++){
    const grade=gearQuality(source,(i+.5)/10000,tier);
    totals[grade]=(totals[grade]||0)+1;
  }
  return totals;
}
assert.deepEqual(counts('treasure',0),{common:9000,rare:880,epic:112,legend:2,set:6});
assert.deepEqual(counts('sealed',0),{common:5800,rare:3200,epic:900,legend:90,set:10});
assert.deepEqual(counts('sealed',10),{common:760,rare:7040,epic:1980,legend:198,set:22});
assert.deepEqual(counts('sealed',8),counts('sealed',10));

// A boss can roll a named trophy outside its direct pity roll. These seeds
// exercise both the ordinary legendary roll and truth-mode ascension.
for(const [difficulty,cycle,seed] of [['normal',0,3308],['truth',10,314]]){
  const s=newGame();s.difficulty=difficulty;s.cycle=cycle;
  Object.assign(s.run,{church:'ephesus',phase:'combat'});
  const room={kind:'boss',layoutSeed:seed};
  const drop=()=>spawnEnemyLoot(s,room,{role:'nicolas',boss:true,rewardKey:'1/1'},{x:0,z:0});
  assert.equal(drop()[0].gear.trophy,'nicolas');
  assert.equal(drop().length,0);
  assert.deepEqual(s.trophies,['nicolas']);
  const record=trophyCatalog(s).find(entry=>entry.id==='nicolas');
  assert(record.found);
  assert.equal(record.pity,0);
}
// Recover qualifying old drops without erasing misses on a later attempt.
for(const storage of ['inventory','ground','sold','ark']){
  const s=newGame();
  enter(s,'ephesus',19);
  toBoss(s);
  const room=s.run.map.rooms.find(r=>r.id===15);
  room.layoutSeed=3308;
  const [drop]=spawnEnemyLoot(s,room,{role:'nicolas',boss:true,rewardKey:'1/1'},{x:0,z:0});
  const item=drop.gear;
  if(storage!=='ground')room.fieldLoot=[];
  if(storage==='inventory')s.run.inventory.push(item);
  if(storage==='sold')room.merchantBuyback=[{item,cost:800}];
  if(storage==='ark')s.covenant=[{item,key:'covenant-1'}];
  s.run.inventory.push({...item,id:'gear-99',trophy:'sin'}); // wrong slot
  s.trophies=['dragon'];
  s.trophyPity.nicolas=2;
  const restored=reload(reload(s));
  assert.deepEqual(restored.trophies,['dragon','nicolas']);
  assert.equal(restored.trophyPity.nicolas,2);
}
// Only gear that actually makes it to the floor counts as a drop.
{
  const s=newGame();
  Object.assign(s.run,{church:'ephesus',phase:'combat'});
  s.trophyPity={nicolas:5};
  const room={kind:'boss',layoutSeed:1,fieldLootClaims:Array.from({length:140},(_,i)=>'prop:'+i)};
  const drop=()=>spawnEnemyLoot(s,room,{role:'nicolas',boss:true,rewardKey:'1/1'},{x:0,z:0});
  assert.deepEqual(drop(),[]);
  assert.equal(s.trophyPity.nicolas,5);
  assert(!s.trophies?.includes('nicolas'));
  room.fieldLootClaims=[];
  assert.equal(drop()[0].gear.trophy,'nicolas');
  assert.equal(s.trophyPity.nicolas,0);
  assert.deepEqual(s.trophies,['nicolas']);
}
console.log('Victory, revive, replayed merchants, sealed rates and boss collection passed.');
