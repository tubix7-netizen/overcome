import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {bowSecrets} from '../bow-secrets.js';

function practice(secret,training={},extra={},kind='normal'){
  const hero={x:0,z:0,hp:999,maxHp:999,mana:100,maxMana:100,weapon:'bow',secret,critChance:0,
    artUnlocks:{first:true,second:true},artTraining:training,...extra};
  let wall=false;
  const fight=createFight({hero,room:{canWalk:(x,z)=>!wall||z<2||z>3},kind});
  function step(n){for(let i=0;i<n;i++)fight.update(1/60)}
  const tap=()=>{assert(fight.attackDown());assert(fight.attackUp());step(24)};
  const charge=()=>{assert(fight.attackDown());step(70);assert(fight.attackUp());step(26)};
  const fx=kind=>fight.fx.filter(f=>f.kit===kind);
  step(30);
  const foes=fight.actors.filter(e=>e!==hero&&!e.ally);
  foes.forEach((e,i)=>Object.assign(e,{x:i?30:0,z:5,hp:5000,maxHp:5000,anchor:true,ward:false,recover:90,windLeft:0}));
  return {fight,hero,step,tap,charge,fx,target:foes[0],other:foes[1],block:()=>{wall=true}};
}

test('bow has three independent styles using all six branches',()=>{
  assert.equal(new Set(bowSecrets.bow.map(s=>s.id)).size,3);
  assert.deepEqual(bowSecrets.bow.flatMap(s=>s.nodes.map(([id])=>id)).sort(),['fire','frost','light','spirit','storm','wind']);
});

test('sunwheel banks only one plume per piercing shot and fires from the dash path',()=>{
  for(const fire of [0,1])for(const wind of [0,1]){
    const {fight,target,other,step,tap,fx}=practice('bow-sunwheel',{'aug:flare-step':fire,'aug:haste-step':wind},{familyCounts:{scout:2}});
    other.x=0;other.z=6;
    tap();assert(other.hp<5000);assert.equal(fx('ward')[0].count,1);
    tap();tap();
    assert.equal(fx('ward')[0].count,3);
    const hp=target.hp+other.hp,charges=fight.hud().dashCharges;
    fight.move(1,0);fight.mobilityDown();step(12);fight.mobilityUp();fight.move(0,0);step(8);
    assert.equal(fx('ward').length,0);
    assert(target.hp+other.hp<hp);
    assert.equal(fight.hud().dashCharges,charges-1+wind);
    assert.equal(!!target.kitBurn,!!fire);
    assert(fx('beam').some(b=>Math.abs(b.x)>.95));
  }
});

test('sunwheel accepts partial releases on utility without entering an infinite hit loop',()=>{
  const {fight,fx,tap,step,target}=practice('bow-sunwheel');
  tap();const before=target.hp;
  assert(fight.useSkill(1));step(40);
  assert.equal(fx('ward').length,0);assert(target.hp<before);
});

test('polaris stays stationary, stores two penetrating beams and combines frost and storm',()=>{
  for(const frost of [0,1])for(const storm of [0,1]){
    const {hero,target,other,tap,charge,fx}=practice('bow-polaris',{'aug:ward-art':frost,'aug:storm-art':storm});
    other.x=1.45;
    charge();
    assert.equal(hero.z,0);assert.equal(hero.x,0);assert.equal(target.hp,5000);
    tap();assert.equal(fx('brand').length,1);assert.equal(!!target.chill,!!frost);
    tap();assert.equal(fx('brand').length,0);
    assert.equal(!!other.chill,!!frost);
    assert.equal(!!other.shockedUntil,!!storm);
    assert.equal(other.hp<5000,!!(frost||storm));
    tap();assert.equal(fx('brand').length,0);
  }
});

test('polaris can switch targets but cannot detonate through a wall or after expiration',()=>{
  for(const mode of ['retarget','wall','expire']){
    const {target,other,tap,charge,fx,block,step}=practice('bow-polaris');
    charge();tap();
    target.x=4;other.x=0;other.z=1.6;
    if(mode==='wall')block();
    if(mode==='expire')step(370);
    const before=target.hp;
    tap();assert.equal(target.hp<before,mode==='retarget');
    assert.equal(fx('brand').length,0);
  }
});

test('twin moons needs movement, echoes the first shot and relocates after the second',()=>{
  for(const spirit of [0,1])for(const light of [0,1]){
    const {fight,hero,target,step,tap,fx}=practice('bow-twin-moons',{'aug:echo-art':spirit,'aug:siphon-art':light});
    tap();tap();
    assert.equal(fx('decoy').length,1);assert.equal(fx('decoy')[0].x,0);
    fight.move(1,0);step(42);fight.move(0,0);step(12);
    assert(hero.x>2);
    assert(fight.attackDown());fight.attackUp();step(16);
    assert.equal(fx('beam').length,1+spirit);
    step(10);
    tap();
    assert.equal(!!target.exposedUntil,!!light);
    assert.equal(fx('decoy').length,1);
    assert(fx('decoy')[0].x>2);
    step(370);assert.equal(fx('decoy').length,0);
  }
});

test('each unaugmented style can finish its full loop against one boss',()=>{
  for(const {id} of bowSecrets.bow){
    function landed(secret){
      const {target,fight,charge,tap,step}=practice(secret,{},{},'boss');
      assert.equal(target.boss,true);
      if(id==='bow-polaris'){charge();tap();tap()}
      if(id==='bow-sunwheel'){
        tap();tap();tap();
        fight.move(1,0);fight.mobilityDown();step(18);fight.mobilityUp();step(10);
      }
      if(id==='bow-twin-moons'){
        tap();fight.move(1,0);step(42);fight.move(0,0);step(12);tap();tap();
      }
      return 5000-target.hp+(target.heldDamage||0);
    }
    assert(landed(id)>landed(null),id+' needs no secondary enemy');
  }
});

test('changing style clears the last moon and its attack window',()=>{
  const {hero,tap,fx,step}=practice('bow-twin-moons');
  tap();assert.equal(fx('decoy').length,1);
  hero.secret='bow-sunwheel';step(3);
  assert.equal(fx('decoy').length,0);
  tap();assert.equal(fx('ward')[0].count,1);
});

test('a pending sunwheel follow-up stays visible when the ordinary feather counter changes',()=>{
  const {fight,tap}=practice('bow-sunwheel');
  tap();
  const hud=fight.hud();
  assert.match(hud.linkHint,/해의 깃 1\/3/);
  assert.equal(hud.secretTint,bowSecrets.bow[0].color);
});
