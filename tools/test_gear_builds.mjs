// node tools/test_gear_builds.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {newGame,startChurch,abandonChurch,saveSlot,loadSlot,visitRoom,clearRoom} from '../journey.js';
import {convertLegacySlot,importBackup,exportBackup} from '../legacy.js';
import {buyOffer,claimLoot,compareGear,earnLoot,ensureGear,equipItem,gearStats,inventoryItems,sellItem,shopOffers,upgradeItem,upgradePreview,workshopOffers} from '../equipment.js';
import {bladeReach,fullChargeSeconds,skillCooldownSeconds,gearFamilies,preferredFamily} from '../gear-builds.js';
import {growthHero,upgradeOptions,buyUpgrade} from '../growth.js';
import {pathToService} from '../service-route.js';

const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const arena={canWalk:()=>true,hazards:[],enemySpawns:[]};
const tick=(sim,n)=>{for(let i=0;i<n;i++)sim.update(1/60)};
const piece=(id,slot,family,k='hp',v=14)=>({id,slot,family,name:id,rar:'rare',level:0,aff:[{k,v}]});
function build(weapon,family,count=2){
  const s=newGame();
  s.run.weapon=weapon;
  s.run.inventory=['helm','boots'].map((slot,i)=>piece('gear-'+(i+1),slot,family));
  for(const i of s.run.inventory.slice(0,count))assert(equipItem(s,i.id));
  return s;
}
function fight(s,kind='safe',extra={}){
  const stats=gearStats(s),hero={...growthHero(s),...stats,artUnlocks:{first:true,second:true},x:0,z:0,weapon:s.run.weapon,
    maxHp:s.run.maxHp,hp:s.run.hp,attackBonus:s.run.attackBonus+stats.attackBonus,...extra};
  const sim=createFight({hero,kind,room:arena});
  return {sim,hero};
}
// Keep ordinary enemies still and place them at known distances. Real swings,
// projectile contacts, guard timers and cooldowns continue to run at 60 Hz.
function targets(sim,hero,distances){
  tick(sim,24);
  const foes=sim.actors.filter(a=>a!==hero);
  assert(foes.length>=distances.length);
  foes.forEach((a,i)=>Object.assign(a,{x:i<distances.length?0:30+i*2,z:distances[i]??25,
    speed:0,recover:60,hp:500,maxHp:500,vx:0,vz:0,windLeft:0}));
  return foes.slice(0,distances.length);
}
function randomSeed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);}
function visitMerchant(s){
  assert(startChurch(s,'ephesus',()=>.21));
  assert.deepEqual(shopOffers(s),[]);
  const route=pathToService(s.run.map,'shop');
  assert(route);
  for(const id of route.path.slice(1)){
    assert(visitRoom(s,id));
    if(s.run.phase==='combat')assert(clearRoom(s,s.run.hp));
  }
  const room=s.run.map.rooms.find(room=>room.id===s.run.map.current);
  assert.equal(room.kind,'shop');
  return room;
}

for(const weapon of ['sword','greatsword','bow','wand','scales']){
  const s=newGame();s.run.weapon=weapon;
  const rng=randomSeed(12345),found=new Set();
  for(let i=0;i<75;i++){
    const room={kind:'elite'},drop=earnLoot(s,room,{random:rng,deferItem:true}).item;
    const item=claimLoot(s,room);assert.equal(claimLoot(s,room),null);assert.equal(item.id,drop.id);
    if(item.rar!=='set'){
      found.add(item.family);
      assert(item.familyLine.includes(gearFamilies[item.family].effect));
      assert.equal(new Set(item.aff.map(a=>a.k)).size,item.aff.length);
    }
  }
  assert.deepEqual([...found].sort(),Object.keys(gearFamilies).sort());
  const market=visitMerchant(s);
  const stock=shopOffers(s).find(offer=>offer.kind==='gear');
  assert.equal(s.run.gearVendors['ephesus/'+market.id][0].family,preferredFamily(weapon));
  assert(stock.changes.some(change=>change.includes('→')));
  s.run.gold=stock.cost;
  assert(buyOffer(s,stock.id));assert.equal(s.run.gold,0);
  assert(!buyOffer(s,stock.id));assert(equipItem(s,stock.id));
  assert(!sellItem(s,stock.id));assert(equipItem(s,stock.id));
  const item=inventoryItems(s).find(i=>i.id===stock.id);
  assert(item.saleValue<stock.cost);assert(sellItem(s,stock.id));
  assert.equal(s.run.gold,item.saleValue);assert(!sellItem(s,stock.id));
}
{
  for(const [rank,count] of [[1,3],[5,7]]){
    const {sim,hero}=fight(build('sword','watchman',0),'normal',{artTraining:{'first-light':rank}});
    const lane=targets(sim,hero,[2,3.7,5.4,7.1,8.8,10.5,12.2]);
    assert(sim.useSkill(0));tick(sim,65);
    assert.equal(lane.filter(foe=>foe.hp<500).length,count,'light mastery changes real projectile pierce');
  }
  for(const rank of [1,3]){
    const {sim,hero}=fight(build('sword','watchman',0),'normal',{artTraining:{'first-fire':rank}});
    const [foe]=targets(sim,hero,[3]);
    assert(sim.useSkill(0));tick(sim,35);const afterFirst=foe.hp;
    tick(sim,28);
    assert(afterFirst<500);
    assert.equal(foe.hp<afterFirst,rank===3,'follow-up explosion starts at fire rank 3');
  }
  for(const rank of [1,5]){
    const {sim,hero}=fight(build('sword','watchman',0),'normal',{artTraining:{'first-frost':rank,'first-fire':1}});
    const [foe,edge]=targets(sim,hero,[3,3]);edge.x=3.39;
    assert(sim.useSkill(0));tick(sim,7);
    const ring=sim.fx.find(effect=>effect.type==='frost');
    close(ring.radius,2.3+.28*(rank-1));
    assert(foe.chill>0);assert.equal(edge.chill>0,rank===5);
  }
}

const s=build('sword','watchman',1),boot=s.run.inventory[1];
const changes=compareGear(s,boot);
assert(changes.find(c=>c.key==='watchman').text.includes('성벽 활성'));
assert(changes.find(c=>c.key==='bladeReach').text.includes('2.82m → 3.14m'));
assert(changes.find(c=>c.key==='maxHpBonus').text.includes('114 → 128'));
assert(equipItem(s,boot.id));assert.equal(s.run.maxHp,128);assert.equal(s.run.hp,100);
const swap=piece('spare','boots','scout','crit',.04);
s.run.inventory.push(swap);
const mix=compareGear(s,swap);
assert(mix.some(c=>c.key==='watchman'&&!c.up));assert(mix.some(c=>c.key==='drawReduction'&&c.up));
assert(equipItem(s,swap.id));assert.equal(gearStats(s).familyCounts.watchman,1);
assert.equal(s.run.maxHp,114);assert(equipItem(s,boot.id));

s.run.gold=210;
for(const cost of [18,30,42,54,66]){
  const oldGold=s.run.gold,oldHp=s.run.maxHp,oldReach=gearStats(s).bladeReach;
  const offer=workshopOffers(s).find(o=>o.id===boot.id);
  assert.equal(offer.cost,cost);assert(offer.description.includes('→'));
  assert(upgradeItem(s,boot.id));assert.equal(oldGold-s.run.gold,cost);
  assert.equal(s.run.maxHp-oldHp,4);close(gearStats(s).bladeReach-oldReach,.06);
  close(offer.changes.find(c=>c.key==='bladeReach').after,bladeReach('sword',gearStats(s)));
}
assert.equal(s.run.gold,0);assert.equal(s.run.hp,100);
assert(!upgradeItem(s,boot.id));assert(!workshopOffers(s).some(o=>o.id===boot.id));
assert(!upgradeItem(s,swap.id));
assert.equal(gearStats(s).attackBonus,0);

for(const weapon of ['sword','greatsword']){
  // Start beyond the approach assist's 4m limit.
  function charged(count){
    const {sim,hero}=fight(build(weapon,'watchman',count),'normal');
    const [target]=targets(sim,hero,[weapon==='sword'?4.55:5.15]);
    assert(sim.restoreAttackCharge({weapon,strike:3,progress:0}));tick(sim,68);sim.attackUp();tick(sim,20);
    return {target,hero,sim};
  }
  assert.equal(charged(0).target.hp,500);
  const {hero,target,sim}=charged(2);
  assert(target.hp<500,weapon+' extended hit');assert(hero.aegisUntil>sim.elapsed);
  const firstWard=hero.aegisUntil;
  Object.assign(target,{x:hero.x,z:hero.z+2,vx:0,vz:0});
  assert(sim.restoreAttackCharge({weapon,strike:3,progress:0}));tick(sim,21);sim.attackUp();tick(sim,20);
  assert.equal(hero.aegisUntil,firstWard,'ward has a 3s lockout');
}

for(const weapon of ['bow','scales']){
  for(const count of [0,1,2]){
    const b=build(weapon,'scout',count),{sim,hero}=fight(b,'normal');
    const lane=targets(sim,hero,[2,4,6]);
    sim.attackDown();sim.attackUp();tick(sim,43);
    assert(lane[0].hp<500);assert.equal(lane[1].hp<500,count===2);
    assert.equal(lane[2].hp,500);
    const draw=fullChargeSeconds(gearStats(b));
    sim.attackDown();tick(sim,Math.ceil(draw*60)-1);assert.equal(sim.hud().charge,2);
    tick(sim,1);assert.equal(sim.hud().charge,3);
    sim.attackUp();assert.equal(hero.strikeCharge,3);
  }
}
for(const weapon of ['sword','bow','wand','scales']){
  const b=build(weapon,'cantor'),{sim,hero}=fight(b,'normal',{aspect:'split',artTraining:{tempo:2}});
  const [near,far]=targets(sim,hero,[1.8,5.1]);
  assert(sim.useSkill(0));tick(sim,7);
  close(sim.hud().skillCooldowns[0],skillCooldownSeconds(hero,0));
  assert(!sim.useSkill(0));
  tick(sim,20);const prior=sim.hud().skillCooldowns[0];
  Object.assign(near,{x:hero.x,z:hero.z+1.75,vx:0,vz:0});
  assert(sim.useSkill(1));tick(sim,8);
  close(sim.hud().skillCooldowns[1],skillCooldownSeconds(hero,1));
  close(prior-sim.hud().skillCooldowns[0]-8/60,gearStats(b).skillRefund);
  assert(sim.fx.some(f=>f.type==='frost'));assert(near.chill>0);assert(!(far.chill>0));
  if(weapon==='wand')assert(sim.actors.some(a=>a.ally));
  const base=fight(build(weapon,'cantor',0));
  assert(base.sim.useSkill(1));tick(base.sim,9);assert(!base.sim.fx.some(f=>f.type==='frost'));
}

// The second art changes the battlefield or how the pilgrim acts. No starter
// utility deals damage on cast, even with an enemy inside its visible radius.
for(const weapon of ['sword','greatsword','bow','wand','scales']){
  const {sim,hero}=fight(build(weapon,'watchman',0),'normal');
  const [target]=targets(sim,hero,[1.8]);
  assert(sim.useSkill(1));tick(sim,35);
  assert.equal(target.hp,500,weapon+' utility cast');
  assert.equal(hero.utility.kind,weapon);
  assert(sim.hud().utilityTime>0);
  if(weapon==='greatsword')assert(hero.aegisUntil>sim.elapsed);
  if(weapon==='wand')assert(hero.utility.defense>0&&hero.utility.radius>0);
  if(weapon==='scales')assert(hero.utility.slow>0&&Math.hypot(hero.utility.x-target.x,hero.utility.z-target.z)<.1);
  tick(sim,weapon==='sword'?600:300);
  assert.equal(sim.hud().utilityTime,0,weapon+' utility expires');
}
{
  const damage=[];
  for(const form of [null,'fire','frost']){
    const artTraining=form==='frost'?{'second-frost':1}:{};
    const {sim,hero}=fight(build('sword','watchman',0),'normal',{artTraining});
    const [target]=targets(sim,hero,[2.2]);
    if(form){assert(sim.useSkill(1));tick(sim,18);assert.equal(hero.utility.frost,form==='frost')}
    sim.attackDown();sim.attackUp();tick(sim,18);
    damage.push(500-target.hp);
    assert.equal(target.chill>0,form==='frost');
  }
  assert(damage[1]<damage[0]&&damage[2]<damage[0],'the long sword trades basic hit damage for reach');
}
{
  const {sim}=fight(build('bow','scout',0));
  const full=sim.hud().dashCharges;
  sim.mobilityDown();sim.mobilityUp();assert.equal(sim.hud().dashCharges,full-1);
  assert(sim.useSkill(1));tick(sim,8);assert.equal(sim.hud().dashCharges,full);
}
{
  const hit=[];
  for(const ward of [false,true]){
    const hero={x:0,z:0,maxHp:100};
    const sim=createFight({hero,room:{...arena,hazards:[{x:0,z:0,r:9,period:1,offset:.95}]},onHit:event=>hit.push(event.damage)});
    if(ward){sim.onPotion('ward');close(sim.hud().potionWard,5)}
    for(let i=0;i<250&&hit.length<(ward?2:1);i++)tick(sim,1);
    if(ward){tick(sim,301);assert.equal(sim.hud().potionWard,0)}
  }
  assert.deepEqual(hit.slice(0,2),[9,6]);
}
for(const family of Object.keys(gearFamilies)){
  const f=gearFamilies[family],b=newGame();
  b.run.inventory=['weapon','armor','helm','boots','belt','shield'].map((slot,i)=>({...piece('g'+i,slot,family),level:5,temperedFrom:0}));
  for(const item of b.run.inventory)assert(equipItem(b,item.id));
  close(gearStats(b)[f.stat],f.cap);
}

const memory=new Map();
globalThis.localStorage={setItem:(k,v)=>memory.set(k,String(v)),getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k)};
visitMerchant(s);
const room=s.run.map.rooms.find(q=>q.kind==='normal');room.doorReward='gear';
const deferred=earnLoot(s,room,{deferItem:true,random:randomSeed(6)}).item;
assert.equal(deferred.family,preferredFamily(s.run.weapon));
assert.equal(deferred.rar,'common');
s.run.items=['mannaJar','echo'];room.relicDrop='pitcher';
s.run.gold=70;
assert(buyOffer(s,'potion'));
const unsold=inventoryItems(s).find(item=>!item.equipped);
assert(sellItem(s,unsold.id));
const beforeBuyback=s.run.gold;
const shop=shopOffers(s).map(o=>[o.id,o.remaining]);
assert(saveSlot(1,s));const backup=exportBackup();memory.clear();assert.equal(importBackup(backup),1);
const restored=loadSlot(1);
assert.deepEqual(restored.run.items,s.run.items);
assert.deepEqual(gearStats(restored),gearStats(s));assert.equal(restored.run.maxHp,s.run.maxHp);
assert.deepEqual(shopOffers(restored).map(o=>[o.id,o.remaining]),shop);
assert.equal(shop.find(([id])=>id==='potion')[1],1);
assert(buyOffer(restored,'buyback:'+unsold.id));
assert.equal(restored.run.gold,beforeBuyback-unsold.saleValue);
assert(!buyOffer(restored,'buyback:'+unsold.id));
assert.deepEqual(inventoryItems(restored).find(item=>item.id===unsold.id).aff,unsold.aff);
assert(buyOffer(restored,'potion'));assert(!buyOffer(restored,'potion'));
const restoredRoom=restored.run.map.rooms.find(q=>q.id===room.id);
assert.equal(restoredRoom.relicDrop,'pitcher');
assert.equal(claimLoot(restored,restoredRoom).id,deferred.id);assert.equal(claimLoot(restored,restoredRoom),null);
assert(abandonChurch(restored));assert.deepEqual(gearStats(restored),gearStats(s));assert(!restored.run.inventory.some(i=>i.id===deferred.id));

// This old item bought two ranks under the all-affix multiplier. Keep both
// credits when buying a new rank and when normalizing a second time.
const legacyItem={uid:7,slot:'helm',name:'구 투구',rar:'legend',legend:'watch',level:2,aff:[{k:'hp',v:20},{k:'dr',v:.05}]};
const source={meta:{},run:{cleared:[],build:{equip:{helm:legacyItem},bag:[legacyItem],gold:60,hp:119}}};
const old=convertLegacySlot(source);
ensureGear(old);
assert.equal(old.run.inventory.length,1);const oldId=old.run.equipment.helm;
assert.equal(old.run.maxHp,128);assert.equal(old.run.hp,119);close(gearStats(old).defense,.07);
assert.equal(gearStats(old).familyCounts.watchman,0);assert.deepEqual(gearStats(old).legendPowers,['watch']);
const preview=upgradePreview(old,old.run.inventory[0]);
assert(preview.lines.includes('최대 생명 28 → 32'));assert(upgradeItem(old,oldId));
assert.equal(old.run.maxHp,132);close(gearStats(old).defense,.07);
assert(saveSlot(2,old));const oldAgain=loadSlot(2);
assert.deepEqual(gearStats(oldAgain),gearStats(old));assert.equal(inventoryItems(oldAgain).length,1);
assert.equal(oldAgain.run.maxHp,132);
const tiles=Array.from({length:4},()=>Array(4).fill('fight'));
tiles[0][0]='start';tiles[3][3]='boss';
const activeLegacy=convertLegacySlot({...source,run:{...source.run,at:{stage:'ephesus'},lat:{stage:'ephesus',T:tiles,cur:[0,0]}}});
assert.equal(inventoryItems(activeLegacy).length,1);
assert(upgradeItem(activeLegacy,activeLegacy.run.equipment.helm));
assert(abandonChurch(activeLegacy));assert.equal(inventoryItems(activeLegacy).length,1);
assert.equal(inventoryItems(activeLegacy)[0].level,2);assert.equal(activeLegacy.run.maxHp,128);assert.equal(activeLegacy.run.hp,119);

const past=newGame();past.run.inventory=[{...legacyItem,id:'gear-2'}];past.run.equipment={helm:'gear-2'};
past.run.gearHealth=28;past.run.maxHp=128;past.run.gold=60;
assert.equal(gearStats(past).maxHpBonus,28);assert.equal(past.run.maxHp,128);assert(upgradeItem(past,'gear-2'));
assert.equal(past.run.maxHp,132);close(gearStats(past).defense,.07);
const temple=newGame();temple.talents=5;
assert(upgradeOptions(temple).find(u=>u.id==='atk').description.includes('+0% → +5%'));
assert(buyUpgrade(temple,'atk'));close(growthHero(temple).damageMultiplier,1.05);
console.log('Gear builds passed: loot, merchants, swaps, five forge ranks, caps, physical hits, charge timing, skill refunds, cold rings, backup and legacy saves.');

// Clear an entire ordinary room with starter health, two unupgraded pieces
// and zero bonus damage. Exercise each weapon's real skills and charge cycle.
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const family=preferredFamily(weapon),b=newGame(),rng=randomSeed(741);
  b.run.weapon=weapon;
  for(let i=0;i<500&&gearStats(b).familyCounts[family]<2;i++){
    const item=earnLoot(b,{kind:'normal',doorReward:'gear'},{random:rng}).item;
    if(item.family===family&&['helm','boots'].includes(item.slot)&&item.rar==='rare'&&!b.run.equipment[item.slot])
      assert(equipItem(b,item.id));
  }
  assert.equal(gearStats(b).familyCounts[family],2);
  assert.equal(gearStats(b).attackBonus,0);
  const {hero,sim}=fight(b,'normal');
  let kills=0;
  const seen=new Set();
  for(let frame=0;sim.locked&&frame<60*90;frame++){
    const range=a=>Math.hypot(a.x-hero.x,a.z-hero.z);
    const actors=sim.actors.filter(a=>a!==hero&&!a.ally);
    for(const a of actors)if(a.hp<=0&&!seen.has(a.id)){seen.add(a.id);kills++}
    const nearest=actors.filter(a=>a.hp>0).sort((a,b)=>range(a)-range(b))[0];
    if(nearest){
      const distance=range(nearest)||1,melee=family==='watchman';
      const direction=distance>(melee?2.7:6)?1:!melee&&distance<4?-1:0;
      sim.move((nearest.x-hero.x)*direction/distance,(nearest.z-hero.z)*direction/distance);
    }
    if(frame%30===0)sim.attackDown();
    if(frame%30===22)sim.attackUp();
    if(frame%12===0){sim.useSkill(0);sim.useSkill(1)}
    tick(sim,1);
  }
  assert(!sim.locked&&hero.hp>0&&kills===30,weapon+' must clear all three waves');
}
console.log('All five weapons cleared 30-enemy rooms with two +0 pieces and no attack bonus.');
