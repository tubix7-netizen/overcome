import assert from 'node:assert/strict';
import {celestialSaddleName,claimGroundLoot,groundLootObjects,queueBrokenPropLoot,queueDoorGear,queueScriptureDrop,restoreGroundPositions,sanitizeFieldLoot,spawnEnemyLoot} from '../loot.js';
import {claimTreasureRoom,compareGear,equipItem,gearQuality,gearStats,inventoryItems,reforgeGear,rollFieldGear} from '../equipment.js';
import {gearFamilies} from '../gear-builds.js';
import {abandonChurch,loadSlot,newGame,normalizeState,saveSlot,startChurch} from '../journey.js';
import {createFight} from '../fight.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {pullFieldGold} from '../collection.js';
import {restoreProphecy,writeProphecy} from '../prophecy.js';
import {availableScriptures,claimRelicChest,claimScriptureChapter,collectableScriptureIds,preferredScriptures,relics,scriptureChapters,scriptureBonuses,stockRelicChest} from '../treasures.js';

const point={x:3.14,z:-5.6};
const changedFloor={
  spawn:{x:0,z:3.85},
  canWalk:(x,z)=>Math.abs(x)<9&&Math.abs(z)<9&&!(x>2&&z<0),
  isReachable:(_x,z)=>z<7
};
const oldDrops={dropAnchor:{x:8,z:-8},fieldLoot:[
  {id:'boss:legacy',x:5,z:-2,gear:{rar:'legend'}},
  {id:'clear:scripture',x:0,z:7.25,scripture:'john1'},
  {id:'prop:1',x:0,z:0,amount:8}
]};
restoreGroundPositions(oldDrops,changedFloor);
assert.deepEqual(oldDrops.dropAnchor,changedFloor.spawn);
for(const drop of oldDrops.fieldLoot){
  assert(changedFloor.canWalk(drop.x,drop.z)&&changedFloor.isReachable(drop.x,drop.z));
}
assert.deepEqual(oldDrops.fieldLoot.map(({x,z,...drop})=>drop),[
  {id:'boss:legacy',gear:{rar:'legend'}},{id:'clear:scripture',scripture:'john1'},{id:'prop:1',amount:8}
]);
assert.deepEqual(oldDrops.fieldLoot[2],{id:'prop:1',x:0,z:0,amount:8});

const nicolas={role:'nicolas',boss:true,rewardKey:'0/1'};
const incarnation={role:'sin',boss:true,falseIncarnation:true,rewardKey:'1/1'};
const combat=(state,room)=>{
  state.run.map.current=room.id;
  state.run.phase='combat';
  return room;
};
function game(church='ephesus'){
  const state=newGame();
  state.run.weapon='greatsword';
  assert(startChurch(state,church,()=>.13));
  return state;
}

const state=game(),r=state.run,room=combat(state,r.map.rooms.find(r=>r.kind==='boss'));
assert(!r.celestialSaddle);
const [nicolasDrop]=spawnEnemyLoot(state,room,nicolas,point);
assert.equal(nicolasDrop.gear.slot,'belt');
assert.equal(nicolasDrop.gear.family,'kindler');
{
  // Named trophies: the first roll answers the pity chance (22% with no misses), otherwise the boss table rolls.
  const random=roomRandom(room.layoutSeed,'boss:nicolas'),named=random()<.22;
  assert.equal(nicolasDrop.gear.rar,named?'legend':gearQuality('boss',random()));
  assert.equal(state.trophies?.includes('nicolas')??false,named);
  assert.equal(state.trophyPity.nicolas,named?0:1,'a miss raises the next chance');
}
assert.deepEqual([nicolasDrop.x,nicolasDrop.z],[point.x,point.z]);
assert.deepEqual(spawnEnemyLoot(state,room,nicolas,point),[]);
const [saddle]=spawnEnemyLoot(state,room,incarnation,point);
assert.equal(saddle.type,'fieldSaddle');
assert.equal(r.celestialSaddle,true,'the fifth-stage kill unlocks the horse at once');

saveSlot(1,state);
const resumed=loadSlot(1),reloaded=combat(resumed,resumed.run.map.rooms.find(r=>r.id===room.id));
assert.equal(resumed.run.celestialSaddle,true);
assert.deepEqual(spawnEnemyLoot(resumed,reloaded,incarnation,point),[]);
const objects=groundLootObjects(resumed,reloaded);
assert.equal(objects.filter(drop=>drop.type!=='fieldSpoil').length,2);
assert.equal(objects.filter(drop=>drop.type==='fieldSpoil').length,3,'a boss scatters spoils to sell');
for(const spoil of objects.filter(drop=>drop.type==='fieldSpoil')){
  const before=resumed.run.spoils?.[spoil.spoil]||0;
  assert.equal(claimGroundLoot(resumed,reloaded,spoil.id).type,'fieldSpoil');
  assert.equal(resumed.run.spoils[spoil.spoil],before+1);
}
assert(objects.find(drop=>drop.type==='fieldSaddle').label.includes(celestialSaddleName));
assert.equal(claimGroundLoot(resumed,reloaded,nicolasDrop.id).item.id,nicolasDrop.gear.id);
assert.equal(claimGroundLoot(resumed,reloaded,nicolasDrop.id),null);
assert.equal(claimGroundLoot(resumed,reloaded,saddle.id).type,'fieldSaddle');
saveSlot(2,resumed);
const looted=loadSlot(2),again=combat(looted,looted.run.map.rooms.find(r=>r.id===room.id));
assert.equal(groundLootObjects(looted,again).length,0);
assert.deepEqual(spawnEnemyLoot(looted,again,nicolas,point),[]);
assert.equal(looted.run.inventory.filter(i=>i.id===nicolasDrop.gear.id).length,1);

const equipped=game(),spare=combat(equipped,equipped.run.map.rooms.find(r=>r.kind==='boss'));
equipped.run.celestialSaddle=true;
const [alternate]=spawnEnemyLoot(equipped,spare,incarnation,point);
assert.equal(alternate.type,'fieldGear');
assert.equal(alternate.gear.rar,gearQuality('mid',roomRandom(spare.layoutSeed,'boss:false-incarnation')()));
assert.deepEqual(spawnEnemyLoot(equipped,spare,incarnation,point),[]);

const groupA={role:'fallen_angel',boss:true,groupDefeated:false,rewardKey:'0/1'};
const groupB={...groupA,groupDefeated:true,rewardKey:'0/4'};
assert(spawnEnemyLoot(equipped,spare,groupA,point).every(d=>d.id!=='boss:fallen_angel'));
const [groupTrophy]=spawnEnemyLoot(equipped,spare,groupB,point);
assert.equal(groupTrophy.gear.slot,'belt');
assert.equal(groupTrophy.gear.family,'wayfarer');
assert.deepEqual(spawnEnemyLoot(equipped,spare,groupB,point),[]);

const trophy=game(),trophyRoom=combat(trophy,trophy.run.map.rooms.find(r=>r.kind==='boss'));
let seed=1;
while(gearQuality('boss',roomRandom(seed,'boss:nicolas')())!=='legend')seed++;
trophyRoom.layoutSeed=seed;
const [signature]=spawnEnemyLoot(trophy,trophyRoom,nicolas,point);
assert.equal(signature.gear.rar,'legend');
assert.equal(signature.gear.legend,'brazier');
assert.equal(signature.gear.name,'제사장의 수놓은 띠');
assert.equal(claimGroundLoot(trophy,trophyRoom,signature.id).item.source,'성경 본문 · 출 28:39');
{
  const miss=game(),target=combat(miss,miss.run.map.rooms.find(q=>q.kind==='boss'));
  for(let i=1;i<10000;i++){
    const r=roomRandom(i,'boss:nicolas');
    if(r()>=.22&&gearQuality('boss',r())==='legend'){target.layoutSeed=i;break}
  }
  const [prize]=spawnEnemyLoot(miss,target,nicolas,point);
  assert.equal(prize.gear.rar,'legend');
  assert.equal(prize.gear.trophy,undefined,'an ordinary legendary roll is not a trophy');
  assert.equal(miss.trophyPity.nicolas,1);
}

const ancient=newGame();
ancient.run.inventory=[{...signature.gear,trophy:undefined,name:'니골라의 식어가는 등잔'}];
const restoredTrophy=inventoryItems(ancient)[0];
assert.equal(restoredTrophy.id,signature.gear.id);
assert.equal(restoredTrophy.legend,'brazier');
assert.equal(restoredTrophy.name,'제사장의 수놓은 띠');
assert.equal(restoredTrophy.inscriptionSource,'성경 본문 · 민 16:46–48');

const forager=game(),ordinary={role:'shade',rewardKey:'0/3'};
let gearDrops=0,goldDrops=0,potions=0,spoilDrops=0;
for(let seed=1;seed<=40000;seed++){
  const q={id:2,kind:'normal',layoutSeed:seed};
  forager.run.phase='combat';
  const [drop]=spawnEnemyLoot(forager,q,ordinary,point);
  if(drop?.type==='fieldGear')gearDrops++;
  if(drop?.type==='fieldGold')goldDrops++;
  if(drop?.type==='fieldSpoil')spoilDrops++;
  if(seed<=120){
    const props=[{x:2,z:-2,id:2,material:'wood'}];
    const [reward]=queueBrokenPropLoot(forager,q,props,[2]);
    assert.equal(reward.x,2);
    assert.equal(reward.z,-2);
    assert.deepEqual(queueBrokenPropLoot(forager,q,props,[2]),[]);
    if(reward.type==='fieldPotion')potions++;
    const before=forager.run.gold||0;
    assert.equal(claimGroundLoot(forager,q,reward.id).type,reward.type);
    if(reward.type==='fieldGold')assert.equal(forager.run.gold,before+reward.amount);
    assert.equal(claimGroundLoot(forager,q,reward.id),null);
  }
}
assert.equal(gearDrops,0,'ordinary enemies do not drop gear');
{
  const drops={rare:0,epic:0,legend:0,set:0},count=5000;
  let weapons=0,saddles=0;
  for(let seed=1;seed<=count;seed++){
    const q={id:2,kind:'normal',layoutSeed:seed,doorReward:'gear'};
    const champion={role:'warden',title:'정예',rewardKey:'1/1'};
    assert(!spawnEnemyLoot(forager,q,ordinary,point).some(d=>d.gear),'a marked door does not alter normal kills');
    const prizes=spawnEnemyLoot(forager,q,champion,point);
    assert.equal(prizes.filter(drop=>drop.gear).length,1);
    assert.deepEqual(spawnEnemyLoot(forager,q,champion,point),[]);
    const item=prizes[0].gear;
    assert(Object.hasOwn(drops,item.rar));
    drops[item.rar]++;
    if(item.slot==='weapon')weapons++;
    if(prizes.some(drop=>drop.type==='fieldSaddle'))saddles++;
    if(seed>10)continue;
    const second=spawnEnemyLoot(forager,q,{...champion,rewardKey:'2/1'},point);
    assert(second[0].gear,'a second champion has a separate claim');
    assert.deepEqual(queueDoorGear(forager,q,point),[]);
    q.cleared=true;
    const [reward]=queueDoorGear(forager,q,point);
    assert.equal(reward.gear.family,'watchman');
    assert.equal(claimGroundLoot(forager,q,reward.id).item.id,reward.gear.id);
    assert.deepEqual(queueDoorGear(forager,q,point),[]);
    assert.deepEqual(spawnEnemyLoot(forager,structuredClone(q),champion,point),[]);
  }
  assert(weapons>0&&weapons<count*.12,'weapons remain hard to find');
  assert(saddles>0,'saddles are extra, never a replacement for gear');
  assert(drops.rare>drops.epic&&drops.epic>drops.legend&&drops.legend&&drops.set);
}
assert(spoilDrops>7000&&spoilDrops<9500,'most of what foes leave is spoils to sell');
assert(goldDrops>100&&potions>0);
const rareRoom={id:2,kind:'normal',layoutSeed:15839};
const [loneSaddle]=spawnEnemyLoot(forager,rareRoom,ordinary,point);
assert.equal(loneSaddle.type,'fieldSaddle','ordinary enemies can rarely drop a saddle');
assert.equal(forager.run.celestialSaddle,false,'a chance saddle must be picked up');
claimGroundLoot(forager,rareRoom,loneSaddle.id);
assert.equal(forager.run.celestialSaddle,true);

const old=newGame();delete old.run.celestialSaddle;
old.run.clearedChurches=['ephesus','smyrna','pergamum','thyatira','sardis'];
assert.equal(normalizeState(old).run.celestialSaddle,true);
assert.equal(normalizeState({...old,run:{...old.run,celestialSaddle:false}}).run.celestialSaddle,false);

const fifth=newGame();
fifth.run.weapon='scales';
fifth.run.clearedChurches=['laodicea','smyrna','sardis','philadelphia'];
assert(startChurch(fifth,'ephesus',()=>.4));
const fifthRoom=combat(fifth,fifth.run.map.rooms.find(r=>r.kind==='boss'));
const pilgrim={x:0,z:0,weapon:'scales',hp:10000,maxHp:10000,attackBonus:100000};
const arena={canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:3.5},{x:3,z:4}]};
let killedIncarnation;
const fight=createFight({hero:pilgrim,room:arena,kind:'boss',church:'ephesus',clearedChurches:fifth.run.clearedChurches,
  onKill(enemy,p){
    const drops=spawnEnemyLoot(fifth,fifthRoom,enemy,p);
    if(enemy.falseIncarnation)killedIncarnation={p,drops};
  }});
for(let frame=0;frame<60*100&&fight.locked;frame++){
  const target=fight.actors.find(e=>e!==pilgrim&&e.hp>0);
  if(target){
    const x=target.x-pilgrim.x,z=target.z-pilgrim.z;
    pilgrim.angle=Math.atan2(x,z);
    fight.move(...(Math.hypot(x,z)>4?[x,z]:[0,0]));
    if(frame%16===0)fight.useSkill(0);
    if(frame%27===0){fight.attackDown();fight.attackUp()}
  }
  fight.update(1/60);
}
assert(killedIncarnation,'fifth church spawns and defeats the actual false incarnation');
assert.equal(killedIncarnation.drops[0].type,'fieldSaddle');
assert.deepEqual([killedIncarnation.drops[0].x,killedIncarnation.drops[0].z],[killedIncarnation.p.x,killedIncarnation.p.z]);
assert(fifth.run.celestialSaddle);

const build=game();
for(const [family,slot] of [['kindler','helm'],['kindler','weapon'],['warder','armor'],['wayfarer','boots']]){
  const item=rollFieldGear(build,()=>.37,{quality:'epic',family,slot});
  build.run.inventory.push(item);
  for(const row of compareGear(build,item)){
    assert.equal(typeof row.label,'string');
    assert.equal(typeof row.beforeText,'string');
    assert.equal(typeof row.afterText,'string');
    assert(row.text.includes('→'));
    if(row.key==='manaCapacity')assert(row.before>=70);
  }
  assert(equipItem(build,item.id));
}
const stats=gearStats(build);
assert.equal(stats.familyCounts.kindler,2);
assert(stats.manaRegen>=gearFamilies.kindler.base*2+gearFamilies.kindler.pairBonus);
assert(stats.manaCapacity>0&&stats.poisePower>0&&stats.evadeSkill>0);

const archer=game();archer.run.weapon='bow';
const coatedBow=rollFieldGear(archer,()=>.37,{quality:'epic',family:'watchman',slot:'weapon'});
const bowComparison=compareGear(archer,coatedBow);
assert(bowComparison.length);
assert(bowComparison.every(row=>row.key!=='bladeReach'&&row.key!=='watchman'));
archer.run.weapon='greatsword';
assert.deepEqual(compareGear(archer,coatedBow),[]);
const coatedBlade=rollFieldGear(archer,()=>.37,{quality:'epic',family:'watchman',slot:'weapon'});
assert(compareGear(archer,coatedBlade).some(row=>row.key==='bladeReach'));
const standard=rollFieldGear(archer,()=>.999,{quality:'rare',family:'watchman',slot:'helm'});
const greater=rollFieldGear(archer,()=>.999,{quality:'rare',family:'watchman',slot:'helm',greater:true});
const greaterIndex=greater.aff.findIndex(affix=>affix.greater);
assert(greaterIndex>=0&&greater.aff[greaterIndex].v>standard.aff[greaterIndex].v*1.45);
archer.run.inventory.push(greater);
archer.run.goldDust=5;
assert(!reforgeGear(archer,greater.id,greaterIndex));
assert.equal(archer.run.goldDust,5);
console.log('Verified location, boss/formation trophies, pickup/rollback idempotence, saddle paths, prop drops, and gear differences.');
{
  // Missing a trophy again and again guarantees it within six kills.
  const farm=game();
  let won=false;
  for(let attempt=0;attempt<6&&!won;attempt++){
    const target=combat(farm,farm.run.map.rooms.find(q=>q.kind==='boss'));
    target.layoutSeed=1000+attempt;delete target.fieldLootClaims;delete target.fieldLoot;
    const [drop]=spawnEnemyLoot(farm,target,{...nicolas,rewardKey:'0/'+(attempt+1)},point);
    won=drop.gear.trophy==='nicolas';
  }
  assert(won,'pity carries the trophy home');
  assert(farm.trophies.includes('nicolas'));
}



{
  const hero={x:0,z:0},outOfRange={x:3.6,z:0},drop={x:3.1,z:0};
  assert.equal(pullFieldGold(outOfRange,hero,1/60),null);
  let flight=pullFieldGold(drop,hero,1/60);
  assert(flight.x<drop.x&&!flight.caught);
  for(let i=0;i<50&&!flight.caught;i++)flight=pullFieldGold(flight,hero,1/60);
  assert(flight.caught);
  assert.equal(drop.x,3.1,'saved drop does not move before its single claim');
}
for(const allOwned of [false,true]){
  const state=newGame();
  for(let seed=1;seed<100;seed++){
    assert(startChurch(state,'ephesus',()=>seed/100));
    if(state.run.map.rooms.some(room=>room.kind==='treasure'))break;
    assert(abandonChurch(state));
  }
  const room=state.run.map.rooms.find(room=>room.kind==='treasure');
  room.offeringAvailable=true;
  room.cleared=true;
  state.run.map.current=state.run.map.checkpoint=room.id;
  state.run.items=allOwned?Object.keys(relics):[];
  const before=writeProphecy(state,'보물 열기 전');
  assert(before);
  const preGold=state.run.gold,reward=claimTreasureRoom(state,room);
  assert(['epic','legend'].includes(reward.item.rar));
  assert.equal(state.run.gold-preGold,reward.gold);
  assert.equal(reward.gold,allOwned?135:75);
  assert.equal(Boolean(reward.relic),!allOwned);
  assert(!Object.hasOwn(reward,'chapter'));
  assert.deepEqual(state.scriptureChapters,[],'treasure does not add to the village reading archive');
  assert.equal(claimTreasureRoom(state,room),null);
  const after=writeProphecy(state,'보물 연 뒤');
  assert(after);
  saveSlot(1,state);
  const resumed=loadSlot(1),savedRoom=resumed.run.map.rooms.find(r=>r.id===room.id);
  assert.equal(claimTreasureRoom(resumed,savedRoom),null);
  assert.equal(resumed.run.inventory.filter(i=>i.id===reward.item.id).length,1);
  assert.deepEqual(resumed.scriptureChapters,state.scriptureChapters);
  assert(restoreProphecy(resumed,before.id));
  assert.deepEqual(resumed.scriptureChapters,[]);
  const rewindRoom=resumed.run.map.rooms.find(entry=>entry.id===room.id);
  assert.deepEqual(claimTreasureRoom(resumed,rewindRoom),reward);
  assert(restoreProphecy(resumed,after.id));
  assert.deepEqual(resumed.scriptureChapters,state.scriptureChapters);
  assert.equal(claimTreasureRoom(resumed,resumed.run.map.rooms.find(entry=>entry.id===room.id)),null);
}

{
  const state=game();
  const sealed={layoutSeed:945};
  assert(stockRelicChest(state.run,sealed,()=>0));
  assert.deepEqual(claimRelicChest(state.run,sealed),{id:'echo'});
  assert.equal(claimRelicChest(state.run,sealed),null);
  assert.deepEqual(state.scriptureChapters,[]);
  assert(abandonChurch(state));
  const before=writeProphecy(state,'말씀을 발견하기 전');
  assert(before);
  const formerStarters=['john1','samuel17','psalm23'];
  assert(formerStarters.every(id=>collectableScriptureIds.includes(id)));
  assert.deepEqual(availableScriptures(state),[]);
  assert.deepEqual(preferredScriptures({...state,scripturePreference:formerStarters}),[]);
  assert.equal(claimScriptureChapter(state,'__proto__'),null);
  const starters=['proverbs24','matthew24'];
  assert(starters.every(id=>!collectableScriptureIds.includes(id)));
  const earned=[...collectableScriptureIds,...starters];
  for(const id of earned){
    assert.equal(claimScriptureChapter(state,id),scriptureChapters[id]);
    assert.equal(claimScriptureChapter(state,id),null);
  }
  assert.deepEqual(state.scriptureChapters,earned);
  assert.deepEqual(new Set(availableScriptures(state)),new Set(Object.keys(scriptureChapters)));
  assert(Object.values(scriptureBonuses(state)).every(value=>value===0));
  const legacy=['matthew24','matthew25','deuteronomy28'];
  const checkBonuses=(saved,expected)=>{
    const {speedBonus,attackBonus,skillDamage}=scriptureBonuses(saved);
    assert.deepEqual([speedBonus,attackBonus,skillDamage],expected);
  };
  const legacyBonuses=[.08,4,.12];
  assert(startChurch(state,'ephesus',()=>.86,legacy));
  checkBonuses(state,legacyBonuses);
  const after=writeProphecy(state,'말씀을 고르고 교회에 도착한 뒤');
  assert(after);
  assert(abandonChurch(state));
  assert.deepEqual(state.scriptureChapters,earned);
  assert(Object.values(scriptureBonuses(state)).every(value=>value===0));
  saveSlot(1,state);
  const resumed=loadSlot(1);
  assert.deepEqual(resumed.scriptureChapters,earned);
  assert(Object.values(scriptureBonuses(resumed)).every(value=>value===0));
  assert(restoreProphecy(resumed,before.id));
  assert.deepEqual(resumed.scriptureChapters,[]);
  assert.deepEqual(availableScriptures(resumed),[]);
  assert(Object.values(scriptureBonuses(resumed)).every(value=>value===0));
  assert(restoreProphecy(resumed,after.id));
  assert.deepEqual(resumed.scriptureChapters,state.scriptureChapters);
  checkBonuses(resumed,legacyBonuses);
  assert.equal(claimScriptureChapter(resumed,'matthew25'),null);
  assert.deepEqual(normalizeState({...state,scriptureChapters:undefined}).scriptureChapters,[]);
  const restored=normalizeState({...resumed,scriptureChapters:['matthew25','matthew25','__proto__','unknown',{}],
    run:{...resumed.run,scriptureLoadout:undefined}});
  assert.deepEqual(restored.scriptureChapters,['matthew25']);
  checkBonuses(restored,[0,4,0]);
}

{
  const state=newGame();
  state.run.inventory=[
    {id:'gear-1',slot:'shield',name:'질그릇 깨뜨리는 철장•방패',rar:'legend',legend:'kiln',aff:[]},
    {id:'gear-2',slot:'helm',name:'솔로몬의 투구',rar:'rare',aff:[]}
  ];
  const [shield,helm]=inventoryItems(state);
  assert.equal(shield.name,'갈멜산의 제단 불 · 방패');
  assert.equal(shield.legend,'kiln');
  assert.equal(helm.name,'놋 투구');
}

{
  const state=game();
  const [first,second]=state.run.map.rooms.filter(room=>room.kind==='normal');
  const boss=state.run.map.rooms.find(room=>room.kind==='boss');
  const pickSeed=(room,low,high)=>{
    for(let seed=0;seed<4096;seed++){
      const roll=roomRandom(seed,'scripture:room:'+room.id)();
      if(roll>=low&&roll<high){room.layoutSeed=seed;return}
    }
    assert.fail('No matching scripture seed');
  };
  state.scriptureChapters=collectableScriptureIds.filter(id=>!['john1','joshua6'].includes(id));
  assert.deepEqual(queueScriptureDrop(state,first,point),[],'uncleared rooms cannot roll');
  assert.equal(first.scriptureDropRolled,undefined);
  first.cleared=second.cleared=boss.cleared=true;
  pickSeed(first,.009,.025);
  assert.deepEqual(queueScriptureDrop(state,first,point),[],'ordinary fights use the lower rate');
  const initial=normalizeState(JSON.parse(JSON.stringify(state)));
  const missed=initial.run.map.rooms.find(room=>room.id===first.id);
  pickSeed(missed,0,.009);
  assert.equal(missed.scriptureDropRolled,true);
  assert.deepEqual(queueScriptureDrop(initial,missed,point),[],'a saved miss is not retried');

  pickSeed(second,0,.009);
  const [ordinary]=queueScriptureDrop(state,second,point);
  assert.equal(ordinary.type,'fieldScripture');
  assert(['john1','joshua6'].includes(ordinary.scripture));
  assert.deepEqual(queueScriptureDrop(state,second,point),[]);
  pickSeed(boss,.052,.11);
  const [reward]=queueScriptureDrop(state,boss,point);
  assert.equal(reward.type,'fieldScripture');
  assert.notEqual(reward.scripture,ordinary.scripture,'pending scriptures are reserved across the map');
  assert.deepEqual([reward.x,reward.z],[point.x,point.z]);
  assert.deepEqual(queueScriptureDrop(state,boss,point),[]);

  const restored=normalizeState(JSON.parse(JSON.stringify(state)));
  const restoredBoss=restored.run.map.rooms.find(room=>room.id===boss.id);
  assert.equal(restoredBoss.scriptureDropRolled,true);
  assert(groundLootObjects(restored,restoredBoss)[0].label.startsWith('태초 말씀 · '));
  assert.equal(claimGroundLoot(restored,restoredBoss,reward.id).chapter,scriptureChapters[reward.scripture]);
  assert(restored.scriptureChapters.includes(reward.scripture));
  assert.equal(claimGroundLoot(restored,restoredBoss,reward.id),null);
  assert.deepEqual(queueScriptureDrop(restored,restoredBoss,point),[],'collecting a drop never opens another roll');

  const legacyDrop={...reward,id:'legacy-chapter',scripture:'matthew24'};
  const invalid={scriptureDropRolled:'yes',fieldLoot:[null,
    {...reward,id:'invalid-chapter',scripture:'__proto__'},
    {...reward,id:'invalid-position',x:Infinity},legacyDrop,reward,reward]};
  assert.equal(claimGroundLoot(restored,invalid,'invalid-chapter'),null);
  sanitizeFieldLoot(invalid);
  assert.equal(invalid.scriptureDropRolled,undefined);
  assert.deepEqual(invalid.fieldLoot,[legacyDrop,reward]);
  assert.equal(claimGroundLoot(restored,invalid,legacyDrop.id).chapter,scriptureChapters.matthew24,'a pending old reward stays claimable');
  assert.equal(claimGroundLoot(restored,invalid,reward.id).chapter,null,'a legacy duplicate cannot grant the same scripture');

  for(const [kind,low,rate,high] of [['elite',.009,.024,.052],['mid',.024,.052,.11],['antipasTrial',.024,.052,.11],['boss',.052,.11,.20]]){
    const room={id:31,kind,cleared:true};
    pickSeed(room,rate,high);
    assert.deepEqual(queueScriptureDrop(newGame(),room,point),[],kind+' uses its upper drop threshold');
    const next={id:32,kind,cleared:true};
    pickSeed(next,low,rate);
    assert.equal(queueScriptureDrop(newGame(),next,point)[0].type,'fieldScripture',kind+' rolls at its higher rate');
  }
}
