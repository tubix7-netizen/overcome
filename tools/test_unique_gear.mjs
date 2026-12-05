import assert from 'node:assert/strict';
import {claimTreasureRoom,compareGear,equipItem,equipmentLook,gearStats,inventoryItems,rollFieldGear,salvageGear} from '../equipment.js';
import {createFight} from '../fight.js';
import {newGame,normalizeState} from '../journey.js';
import {uniqueGear} from '../unique-gear.js';

const treasure=newGame(),found=new Set();
for(let seed=1;seed<=240&&found.size<12;seed++){
  const room={kind:'treasure',offeringAvailable:true,layoutSeed:seed};
  const {item}=claimTreasureRoom(treasure,room);
  assert.equal(item.uniquePower,uniqueGear[item.unique].effect);
  found.add(item.unique);
  assert.equal(claimTreasureRoom(treasure,room),null);
}
assert.deepEqual([...found].sort(),Object.keys(uniqueGear).sort());
const lamp=inventoryItems(treasure).find(item=>item.unique==='lampblade');
assert(equipItem(treasure,lamp.id));
const loaded=normalizeState(structuredClone(treasure));
assert.deepEqual(gearStats(loaded).uniquePowers,['lampblade']);
assert.equal(equipmentLook(loaded).weapon.unique,'lampblade');
assert.equal(inventoryItems(loaded).find(item=>item.id===lamp.id).legend,undefined);
assert(equipItem(loaded,lamp.id));
assert.deepEqual(gearStats(loaded).uniquePowers,[]);

const named=rollFieldGear(treasure,()=>.48,{quality:'legend',slot:'helm',trophy:'sardis',legend:'watch',uniqueChance:1});
assert.equal(named.trophy,'sardis');
assert.equal(named.legend,'watch');
assert.equal(named.unique,undefined);

{
  const state=newGame();
  const first=rollFieldGear(state,()=>0,{quality:'legend',uniqueChance:1});
  state.run.map={rooms:[{fieldLoot:[{gear:first}]}]};
  const next=rollFieldGear(state,()=>0,{quality:'legend',uniqueChance:1});
  assert.notEqual(next.unique,first.unique,'a reserved drop already counts toward the current collection');
  state.run.phase='map';
  state.run.inventory.push(first);
  assert(salvageGear(state,first.id));
  assert.equal(state.run.goldDust,7);
  assert.deepEqual(state.run.extracted,[],'a unique power does not become an ordinary inscription');
}

{
  const copied=structuredClone(treasure);
  const item=copied.run.inventory.find(item=>item.id===lamp.id);
  item.legend='reed';
  copied.run.inventory.push({...item});
  const restored=normalizeState(copied);
  assert.deepEqual(gearStats(restored).uniquePowers,['lampblade']);
  assert.deepEqual(gearStats(restored).legendPowers,[]);
  assert.equal(inventoryItems(restored).filter(item=>item.id===lamp.id).length,1);
}

const mixed=newGame();
function add(options){
  const item=rollFieldGear(mixed,()=>.23,options);
  mixed.run.inventory.push(item);
  return item;
}
for(const slot of ['weapon','armor'])assert(equipItem(mixed,add({quality:'set',slot}).id));
for(const [slot,family] of [['helm','cantor'],['shield','warder']])assert(equipItem(mixed,add({quality:'common',slot,family}).id));
const two=gearStats(mixed),belt=add({quality:'common',slot:'belt',family:'scout'});
assert.equal(two.setCount,2);
assert.equal(two.mixCount,2);
assert(compareGear(mixed,belt).some(change=>change.key==='mix3'&&change.up&&change.effect));
assert(equipItem(mixed,belt.id));
const three=gearStats(mixed),boots=add({quality:'common',slot:'boots',family:'wayfarer'});
assert.equal(three.maxHpBonus-two.maxHpBonus,18);
assert.equal(three.manaCapacity-two.manaCapacity,6);
assert(equipItem(mixed,boots.id));
const four=gearStats(mixed);
assert.equal(four.mixCount,4);
assert.equal(four.setCount,2);
assert(Math.abs(four.attackSpeed-three.attackSpeed-.08)<1e-8);
assert(Math.abs(four.speedBonus-three.speedBonus-boots.aff[0].v-.06)<1e-8);
assert(equipItem(mixed,belt.id));
assert(equipItem(mixed,boots.id));
assert.equal(gearStats(mixed).maxHpBonus,two.maxHpBonus);

function mobility(uniquePowers=[]){
  const hero={weapon:'sword',x:0,z:0,hp:100,maxHp:100,mana:10,uniquePowers};
  const fight=createFight({hero,room:{canWalk:()=>true},kind:'safe',church:'ephesus'});
  // Spend both default charges so the first refill is measurable.
  fight.mobilityDown();fight.mobilityUp();
  for(let frame=0;frame<8;frame++)fight.update(1/60);
  fight.mobilityDown();fight.mobilityUp();
  const startMana=hero.mana;
  let firstRefill=0;
  for(let frame=1;frame<=60;frame++){
    fight.update(1/60);
    if(!firstRefill&&fight.hud().dashCharges>0)firstRefill=frame;
  }
  return {mana:10+hero.mana-startMana,firstRefill};
}
const plain=mobility(),enhanced=mobility(['dewHood','swiftSoles']);
assert(Math.abs(enhanced.mana-plain.mana-1.4)<1e-8);
assert(enhanced.firstRefill>0&&enhanced.firstRefill<plain.firstRefill);

const tick=(fight,frames)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
function duel(weapon,uniquePowers=[],heroStats={}){
  const hero={weapon,x:0,z:0,hp:100,maxHp:100,uniquePowers,...heroStats},hits=[];
  const room={canWalk:()=>true,enemySpawns:[{x:0,z:1.65}]};
  const fight=createFight({hero,room,kind:'normal',onHit:hit=>hits.push(hit)});
  tick(fight,24);
  const foes=fight.actors.slice(1);
  foes.forEach((foe,i)=>Object.assign(foe,{x:i*25,z:i?30:1.65,anchor:true,speed:0,recover:90,ward:false,traits:[],hp:1000,maxHp:1000}));
  return {hero,fight,foe:foes[0],hits};
}

{
  const {fight,hits}=duel('wand',['lampblade']);
  assert(fight.useSkill(0));
  tick(fight,65);
  assert(hits.some(hit=>hit.kind==='weapon'),'invoked spirits have already hit');
  assert(!hits.some(hit=>hit.kind==='skill'),'spirits cannot consume a direct weapon proc');
  fight.attackDown();fight.attackUp();tick(fight,26);
  assert.equal(hits.filter(hit=>hit.kind==='skill').length,1,'the next weapon hit procs one flame wave');
  fight.attackDown();fight.attackUp();tick(fight,26);
  assert.equal(hits.filter(hit=>hit.kind==='skill').length,1,'the flame wave spends its trigger');
}

{
  const {fight,hits}=duel('wand',['lampblade']);
  assert(fight.useSkill(0));
  tick(fight,280);
  fight.attackDown();fight.attackUp();tick(fight,26);
  assert(!hits.some(hit=>hit.kind==='skill'),'an unused flame proc expires after four seconds');
}

{
  function wandDamage(gear,art){
    const {fight,foe,hits}=duel('wand',gear);
    foe.scorchedUntil=3;
    if(art)assert(fight.useSkill(0));
    else {fight.attackDown();fight.attackUp()}
    tick(fight,68);
    return hits.reduce((sum,hit)=>sum+hit.damage,0);
  }
  assert(wandDamage(['cinderKnot'],true)>wandDamage([],true),'art summons deal bonus damage to burning enemies');
  assert.equal(wandDamage(['cinderKnot'],false),wandDamage([],false),'weapon summons do not inherit an art-only bonus');
}

{
  function slash(gear,exposed){
    const {fight,foe,hits}=duel('sword',gear);
    if(exposed)foe.exposedUntil=3;
    fight.attackDown();fight.attackUp();tick(fight,20);
    return hits[0].damage;
  }
  assert.equal(slash(['splitEdge'],false),slash([],false));
  assert(Math.abs(slash(['splitEdge'],true)-slash([],true)*1.18)<=1,'exposed attacks gain the stated bonus before damage rounding');
}

{
  function chargedCooldown(gear,charge){
    const {fight}=duel('sword',gear);
    assert(fight.useSkill(0));tick(fight,18);
    assert(fight.restoreAttackCharge({weapon:'sword',strike:3,progress:0}));tick(fight,charge);
    assert.equal(fight.hud().charge,charge===68?3:2);
    fight.attackUp();tick(fight,18);
    return fight.hud().skillCooldowns[0];
  }
  assert.equal(chargedCooldown(['patientGirdle'],45),chargedCooldown([],45));
  assert(Math.abs(chargedCooldown([],68)-chargedCooldown(['patientGirdle'],68)-1.8)<1e-8);
}

{
  const {fight,hero}=duel('sword',['pilgrimCoat'],{hp:87,cooldownReduction:.65});
  assert(fight.useSkill(1));tick(fight,24);
  assert.equal(hero.hp,92);
  tick(fight,Math.ceil(fight.hud().skillCooldowns[1]*60)+1);
  assert(fight.useSkill(1));tick(fight,24);
  assert.equal(hero.hp,92,'rapid utility reuse respects the coat cooldown');
  tick(fight,480);
  assert(fight.useSkill(1));tick(fight,24);
  assert.equal(hero.hp,97);
}

function archerFight(uniquePowers=[],hp=400,stats={}){
  const hero={weapon:'bow',x:0,z:0,maxHp:400,hp,mana:10,mountUnlocked:true,mountCharge:0,uniquePowers,...stats};
  const hits=[],blocks=[];
  const room={id:1,canWalk:()=>true,openingDrill:true,enemySpawns:[{x:0,z:6},{x:-5,z:4},{x:5,z:4}]};
  const fight=createFight({hero,room,kind:'normal',onHit:hit=>hits.push(hit),onCue:cue=>{
    if(cue.kind==='block')blocks.push(fight.elapsed);
  }});
  tick(fight,24);
  const archer=fight.actors.find(foe=>foe.role==='opening_archer');
  Object.assign(archer,{x:0,z:4,speed:0,recover:0,recovery:.8,wind:.10,damage:36});
  for(const foe of fight.actors.filter(foe=>foe.role==='shade')){
    Object.assign(foe,{x:2,z:0,anchor:true,speed:0,recover:90});
  }
  return {fight,hero,hits,blocks};
}

{
  const {fight,hero,hits,blocks}=archerFight(['dawnMirror']);
  for(let n=0;n<650&&blocks.length<2;n++){
    Object.assign(hero,{x:0,z:0,vx:0,vz:0});
    tick(fight,1);
  }
  assert.equal(blocks.length,2);
  assert(blocks[1]-blocks[0]>=8,'projectile immunity may only proc once per eight seconds');
  assert(hits.some(hit=>hit.who==='enemy'),'the shield retaliates against nearby enemies');
  assert(hits.some(hit=>hit.who==='hero'),'ordinary subsequent shots still hurt');
}

{
  function firstHit(gear,hp,stats){
    const {fight,hits}=archerFight(gear,hp,stats);
    for(let n=0;n<140&&!hits.length;n++)tick(fight,1);
    return hits.find(hit=>hit.who==='hero').damage;
  }
  const baseline=firstHit([],240);
  assert.equal(firstHit(['reedMail'],241),baseline,'health reduction uses the current pre-hit threshold');
  assert.equal(firstHit(['reedMail','stoneGate'],240),Math.round(baseline*.90*.84));
  assert.equal(firstHit([],240,{scriptureProjectileDefense:.10}),Math.round(baseline*.90));
  assert.equal(firstHit(['stoneGate'],240,{scriptureProjectileDefense:.10}),Math.round(baseline*.84*.90));
}

{
  function hazardDamage(scriptureProjectileDefense){
    const hero={x:0,z:0,weapon:'sword',maxHp:100,hp:100,scriptureProjectileDefense};
    const room={canWalk:()=>true,hazards:[{x:0,z:0,r:2,type:'embers'}]};
    const fight=createFight({hero,room,kind:'normal'});
    tick(fight,60);
    return hero.maxHp-hero.hp;
  }
  const baseline=hazardDamage(0);
  assert(baseline>0);
  assert.equal(hazardDamage(.10),baseline,'floor hazards are not hostile projectiles');
}

{
  function deflect(gear,stats){
    const {fight,hero}=archerFight(gear,400,stats);
    for(let n=0;n<120;n++){
      const bolt=fight.fx.find(fx=>fx.shot&&fx.side==='enemy');
      if(bolt&&Math.hypot(bolt.x-hero.x,bolt.z-hero.z)<2.2){
        fight.move(bolt.x-hero.x,bolt.z-hero.z);fight.mobilityDown();fight.mobilityUp();fight.move(0,0);
        tick(fight,14);
        assert(fight.fx.some(fx=>fx.type==='block'));
        return {mana:hero.mana,mount:hero.mountCharge,dashes:fight.hud().dashCharges,hp:hero.hp};
      }
      tick(fight,1);
    }
    assert.fail('opening archer did not produce a reflectable bolt');
  }
  const baseline=deflect([]),enhanced=deflect(['thunderCrown','stormSandals']);
  assert.deepEqual(deflect([],{scriptureProjectileDefense:.10}),baseline,'reflected projectiles consume no defense and award the same resources');
  assert(Math.abs(enhanced.mana-baseline.mana-8)<1e-8);
  assert.equal(enhanced.mount-baseline.mount,8);
  assert.equal(enhanced.dashes-baseline.dashes,1);
}
console.log('Twelve designs, save/load, trophy and salvage rules, mixed sets, and combat triggers passed.');
