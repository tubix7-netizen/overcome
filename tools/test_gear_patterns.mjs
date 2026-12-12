import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newGame,normalizeState} from '../journey.js';
import {fieldWaves} from '../field-enemies.js';
import {spawnEnemyLoot,claimGroundLoot,sanitizeFieldLoot} from '../loot.js';
import {gearPattern,gearPatterns} from '../unique-gear.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {compareGear,equipItem,gearStats,inventoryItems,rollFieldGear,sellItem} from '../equipment.js';
import {createFight} from '../fight.js';

const at={x:1,z:1};
test('every captain drops one item, independent of saddle, other captains, or reload',()=>{
  const state=newGame();
  state.run.phase='combat';
  let saddles=0;
  for(let seed=1;seed<=500;seed++){
    const room={id:3,layoutSeed:seed,kind:'normal'};
    for(const rewardKey of ['0/2','1/1']){
      const enemy={title:'분열 파수꾼',role:'warden',rewardKey};
      const drops=spawnEnemyLoot(state,room,enemy,at);
      saddles+=drops.filter(drop=>drop.type==='fieldSaddle').length;
      assert.equal(drops.filter(drop=>drop.type==='fieldGear').length,1);
      assert.notEqual(drops[0].gear.rar,'common');
      assert.deepEqual(spawnEnemyLoot(state,room,enemy,at),[]);
    }
    const saved=structuredClone(room),first=saved.fieldLoot[0];
    assert(claimGroundLoot(state,saved,first.id)?.item);
    assert.deepEqual(spawnEnemyLoot(state,saved,{title:'분열 파수꾼',role:'warden',rewardKey:'0/2'},at),[]);
  }
  assert(saddles>0,'captains can also leave saddles');
  const crowded={fieldLoot:Array.from({length:56},(_,i)=>({type:'fieldGold',amount:2,id:'prop:'+i,...at}))};
  const [gear]=spawnEnemyLoot(state,crowded,{title:'정예',rewardKey:'1/1'},at);
  sanitizeFieldLoot(crowded);
  assert(claimGroundLoot(state,crowded,gear.id)?.item,'a pile of loose spoils must not crowd out equipment');
});
test('a gear mark belongs to the final champion, never the first ordinary foe',()=>{
  const state=newGame();
  state.run.phase='combat';state.run.weapon='bow';
  for(let seed=1;seed<=240;seed++){
    const room={id:3,layoutSeed:seed,kind:'normal',doorReward:'gear'};
    const plans=fieldWaves(room,'ephesus','normal',1,'hard',false,6);
    assert(plans.at(-1).champion);
    const mob={role:'shade',rewardKey:'0/3'};
    const unmarked={...room,doorReward:'potion'};
    assert.deepEqual(spawnEnemyLoot(state,room,mob,at).map(d=>d.type),spawnEnemyLoot(state,unmarked,mob,at).map(d=>d.type));
    const captain={title:'결속 정예',role:plans.at(-1)[0],rewardKey:(plans.length-1)+'/1'};
    assert.equal(spawnEnemyLoot(state,room,captain,at)[0].gear.family,'scout');
  }
  for(const key of ['door:gear','elite:captain']){
    const room={kind:'normal',doorReward:'gear',fieldLootClaims:[key]};
    assert.deepEqual(spawnEnemyLoot(state,room,{title:'정예',rewardKey:'1/1'},at),[],'respect earlier versions of this checkpoint');
  }
});
test('motifs survive serialization, respect slots, display their triggers and sell at the quoted price',()=>{
  const state=newGame(),random=roomRandom(71,'equipment');
  const found=new Set(),names=new Set();
  for(let i=0;i<300;i++){
    const gear=rollFieldGear(state,random,{quality:i%2?'rare':'epic'});
    const pattern=gearPattern(gear);
    assert.equal(gear.slot,pattern.slot);
    assert.equal(gearPattern({...gear,slot:gear.slot==='helm'?'belt':'helm'}),null);
    names.add(gear.name);
    if(!found.has(gear.pattern)){
      state.run.inventory.push(gear);
      found.add(gear.pattern);
    }
  }
  assert.deepEqual(found,new Set(Object.keys(gearPatterns)));
  assert(names.size>85);
  const restored=normalizeState(structuredClone(state));
  for(const item of inventoryItems(restored)){
    assert(names.has(item.name));
    assert(item.patternLine.includes(gearPatterns[item.pattern].effect));
    assert(compareGear(restored,item).some(row=>row.key==='pattern-'+item.pattern&&row.up));
    assert(equipItem(restored,item.id));
    assert.deepEqual(gearStats(restored).gearPatterns,[item.pattern]);
    assert(equipItem(restored,item.id));
    const before=restored.run.gold;
    assert.equal(item.saleValue,item.rar==='rare'?125:320);
    assert(sellItem(restored,item.id));
    assert.equal(restored.run.gold,before+item.saleValue);
  }
});

const tick=(fight,n)=>{for(let frame=0;frame<n;frame++)fight.update(1/60)};
function arena(gearPatterns,stats={},settings={}){
  const hero={x:0,z:0,hp:90,maxHp:100,weapon:'sword',gearPatterns,...stats},hits=[];
  const room={canWalk:()=>true,enemySpawns:[{x:0,z:2}],...settings};
  const fight=createFight({hero,room,kind:'normal',onHit:event=>hits.push(event)});
  tick(fight,24);
  const foes=fight.actors.filter(a=>a!==hero);
  for(const [i,e] of foes.entries())Object.assign(e,{x:i?18+i:0,z:i?18:1.7,anchor:true,recover:90,windLeft:0,
    speed:0,hp:1000,maxHp:1000,traits:[],ward:false});
  return {hero,fight,hits,foe:foes[0],foes};
}
function attack(fight,n=24){
  assert(fight.attackDown());assert(fight.attackUp());tick(fight,n);
}
test('four hits summon one bolt, low mana restores once and a fresh enemy exposes once',()=>{
  const {hero,fight,hits,foe}=arena(['chime','spring'],{mana:0});
  attack(fight,48);assert(hero.mana>15&&hero.mana<23);
  attack(fight,48);attack(fight,48);
  assert(!hits.some(h=>h.kind==='skill'));
  attack(fight,26);
  assert.equal(hits.filter(h=>h.kind==='skill').length,1);
  assert(fight.fx.some(fx=>fx.kit==='thunder'));
  const first=arena(['breach']);
  attack(first.fight);
  const until=first.foe.exposedUntil;
  assert(until>first.fight.elapsed);
  attack(first.fight);
  assert.equal(first.foe.exposedUntil,until);
});
test('a third kill heals, and alternating skill with weapon primes one stronger strike',()=>{
  const {hero,foes,fight}=arena(['glean']);
  for(const [i,e] of foes.slice(0,3).entries())Object.assign(e,{x:(i-1)*.8,z:1.6,anchor:false,hp:1});
  attack(fight);assert.equal(hero.hp,95);
  function followUp(patterns){
    const {fight,hits}=arena(patterns);
    assert(fight.useSkill(0));tick(fight,44);
    attack(fight);attack(fight);
    return hits.filter(h=>h.kind==='weapon').map(h=>h.damage);
  }
  const base=followUp([]),strong=followUp(['weave']);
  assert(strong[0]>base[0]*1.35);
  assert.equal(strong[1],base[1]);
});
test('dash leaves fire, sets up a weapon opening, and full charge pays a dash back',()=>{
  const {fight,hero,foe}=arena(['embers','draw']);
  fight.mobilityDown();fight.mobilityUp();tick(fight,16);
  assert.equal(foe.hp,1000);
  Object.assign(hero,{x:0,z:0,vx:0,vz:0});
  assert(fight.restoreAttackCharge({weapon:'sword',strike:3,progress:1}));fight.attackUp();
  tick(fight,20);
  assert(foe.scorchedUntil>fight.elapsed);
  assert.equal(fight.hud().dashCharges,1);
  const rush=arena(['dawn']);
  rush.fight.mobilityDown();rush.fight.mobilityUp();tick(rush.fight,16);
  Object.assign(rush.hero,{x:0,z:0,vx:0,vz:0});
  attack(rush.fight);
  assert(rush.foe.exposedUntil>rush.fight.elapsed);
});
test('reactive patterns distinguish damage sources and respect their cooldowns',()=>{
  const {hero,foe,fight}=arena(['rime','recoil']);
  Object.assign(foe,{recover:0,anchor:false,z:1.2,wind:.1});
  for(let n=0;n<120&&hero.hp===90;n++)tick(fight,1);
  assert(hero.hp<90&&foe.chill>0);
  tick(fight,15);assert(foe.hp<1000);
  const shield=arena(['shelter'],{hp:30},{hazards:[{type:'embers',x:0,z:0,r:3}]});
  tick(shield.fight,24);assert.equal(shield.hero.hp,30);
  tick(shield.fight,120);assert(shield.hero.hp<30);
  function shot(gear){
    const {hero,foes,fight}=arena(gear,{mana:0},{openingDrill:true,id:1});
    const shooter=foes.find(e=>e.role==='opening_archer');
    Object.assign(shooter,{z:4,x:0,recover:0,wind:.1,damage:30,anchor:false});
    for(let n=0;n<128&&hero.hp===90;n++)tick(fight,1);
    return {damage:90-hero.hp,mana:hero.mana};
  }
  const plain=shot([]),guarded=shot(['dew']);
  assert(plain.damage>0&&Math.abs(plain.damage*.5-guarded.damage)<=.5);
  assert(Math.abs(guarded.mana-plain.mana-10)<1e-8);
});
