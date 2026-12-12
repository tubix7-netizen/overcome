import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newGame,normalizeState} from '../journey.js';
import {compareGear,earnLoot,gearStats,inventoryItems,equipItem,rollFieldGear,sellItem,upgradeItem} from '../equipment.js';
import {createGearSigils,gearSigils} from '../gear-sigils.js';
import {createFight} from '../fight.js';

test('all ten slots and weapon types rotate unique names before repeating',()=>{
  const names=new Set();
  for(const key of ['sword','greatsword','bow','scales','wand','armor','shield','helm','belt','boots']){
    const s=newGame(),isWeapon=['sword','greatsword','bow','scales','wand'].includes(key);
    s.run.weapon=isWeapon?key:'sword';
    const slot=isWeapon?'weapon':key;
    const offered=new Set();
    for(let i=0;i<16;i++){
      const item=rollFieldGear(s,()=>.42,{slot,quality:i>=10?'common':i%2?'epic':'rare'});
      assert(item.name&&!names.has(item.name),item.name);
      names.add(item.name);
      if(i<10)offered.add(item.sigil);
      else assert.equal(item.sigil,undefined);
    }
    assert.deepEqual(offered,new Set(Object.keys(gearSigils)));
  }
  assert.equal(names.size,160);
});

test('wear, forge, compare three spells, load, unequip and sell',()=>{
  const s=newGame(),r=s.run;
  r.weapon='scales';r.spells=['fire','ice','storm'].map(element=>({element,rank:1,form:'attack'}));
  const item=rollFieldGear(s,()=>.2,{quality:'rare',family:'cantor',slot:'weapon'});
  r.inventory.push(item);
  const changes=compareGear(s,item);
  assert.equal(changes.filter(row=>row.key.startsWith('cooldown')).length,3);
  assert(changes.some(row=>row.key==='sigil-'+item.sigil&&row.up));
  assert(equipItem(s,item.id));
  assert.deepEqual(gearStats(s).gearSigils,[item.sigil]);
  const orig=inventoryItems(s)[0];
  assert.equal(orig.saleValue,96);assert(orig.sigilLine.includes(gearSigils[item.sigil][1]));
  r.gold=500;assert(upgradeItem(s,item.id));
  const restored=normalizeState(structuredClone(s));
  const [shown]=inventoryItems(restored);
  assert.equal(shown.name,item.name);assert.equal(shown.sigil,item.sigil);
  assert.equal(shown.saleValue,119);
  assert(!sellItem(restored,item.id));assert(equipItem(restored,item.id));
  assert.deepEqual(gearStats(restored).gearSigils,[]);
  assert(sellItem(restored,item.id));assert.equal(restored.run.gold,500-45+119);
  assert(!earnLoot(restored,'normal',()=>0).item);
  assert.equal(earnLoot(restored,'elite',()=>.999).item.rar,'rare');
});

test('ten triggers, timer boundaries, non-recursive pulses and stored summon cooldowns',()=>{
  let time=2;
  const zones=[],cold=[],guard=[],shots=[],enemy={x:0,z:2};
  const hero={gearSigils:Object.keys(gearSigils),hp:32,maxHp:100,mana:18,x:0,z:0};
  const skillReady=[5,6,7],summons={lion:8};
  const kit=createGearSigils({hero,skillReady,now:()=>time,summonClocks:()=>summons,maxMana:()=>100,
    recoverMana:n=>hero.mana+=n,protect:s=>guard.push(s),ring(){},frost:(_,r)=>cold.push(r),
    zone:(...args)=>zones.push(args),flourish(){},nearestFoe:()=>enemy,shoot(){const p={};shots.push(p);return p},power:()=>40});
  const hit=(move={},e=enemy)=>kit.hit(e,'weapon',move,true,1,hero.mana);
  hit({level:2});hit({level:3});
  assert.deepEqual(zones.map(z=>z[5]),['fire','shock']);
  assert.equal(enemy.exposedUntil,4);assert.equal(enemy.kitStunUntil,3);
  assert.deepEqual(skillReady,[4,5,6]);assert.equal(summons.lion,7);
  for(const zone of zones)hit(zone[8]);
  hit();hit();assert.equal(zones.length,2,'gear hits cannot fill the bell');
  hit();assert.equal(zones.length,3);
  kit.kill();kit.kill();assert.equal(hero.hp,34);assert.equal(hero.mana,24);
  kit.evade();kit.evade();kit.hurt(true);kit.hurt(true);
  assert.deepEqual(cold,[3,2.5]);assert.deepEqual(guard,[1.8]);
  assert.equal(shots.length,1);assert(shots[0].gearEffect);
  time=6;
  const boss={boss:true};kit.hit(boss,'weapon',{},false,5,hero.mana);
  assert.equal(boss.kitSlow,.35);assert.equal(boss.kitSlowUntil,8);
  kit.kill();assert.equal(hero.hp,36);
  hero.gearSigils=[];time=60;kit.evade();kit.hurt(true);kit.kill();
  assert.equal(shots.length,1);assert.equal(hero.hp,36);
});

test('charged bow triggers an ember without moving, third mage spell triggers exposure',()=>{
  for(const weapon of ['bow','scales']){
    const hero={x:0,z:0,hp:500,maxHp:500,weapon,gearSigils:['ember','sun'],
      spells:['ice','storm','fire'].map(element=>({element,form:'attack',rank:1}))};
    const fight=createFight({hero,kind:'normal',room:{canWalk:()=>true}});
    const tick=n=>{for(let i=0;i<n;i++)fight.update(1/60)};
    tick(30);
    const foes=fight.actors.slice(1);
    foes.forEach((e,i)=>Object.assign(e,{x:i?25+i:0,z:i?25:1.7,anchor:true,ward:false,hp:4000,maxHp:4000,recover:90,windLeft:0}));
    if(weapon==='bow'){
      assert(fight.attackDown());tick(70);assert(fight.attackUp());tick(30);
      assert.deepEqual([hero.x,hero.z],[0,0]);
      assert(foes[0].scorchedUntil>fight.elapsed);
    }else{
      assert(fight.useSkill(2));tick(52);
    }
    assert(foes[0].exposedUntil>fight.elapsed);
  }
});
