// node tests/bow-rework.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';

function arena({targets=1,mounted=false,evolved=false,canWalk=()=>true,range=7}={}){
  const hero={weapon:'bow',x:0,z:0,hp:100,maxHp:100,mana:100,maxMana:100,critChance:0,
    evolved,mountUnlocked:mounted,mountTime:mounted?7:0};
  const labMeter=createLabMeter(targets,'bow'),hits=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{lab:true,labMeter,spawn:{x:0,z:0},canWalk},
    onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  function tick(n){for(let i=0;i<n;i++)sim.update(1/60)}
  tick(1);
  const foes=sim.actors.slice(1);
  for(const e of foes)Object.assign(e,{z:range,speed:0,recover:100});
  function fire(level=0){
    assert(sim.attackDown());
    for(let i=0;sim.hud().charge<level&&i<120;i++)tick(1);
    assert.equal(sim.hud().charge,level);
    assert(sim.attackUp());
  }
  const arrows=()=>sim.fx.filter(f=>f.shot&&f.type==='arrow');
  return {sim,hero,foes,hits,fire,tick,arrows};
}
function drawn(range,level,roll,options={}){
  const {foes:[e],hits,fire,tick}=arena({range});
  Object.assign(e,{anchor:false,...options});
  const saved=Math.random;
  try{
    Math.random=()=>roll;
    fire(level);tick(60);
  }finally{Math.random=saved}
  assert(!e.kitStunUntil,'the wave must not stun');
  return {e,hits,displacement:e.z-range};
}

// Check both sides of each probability boundary at point-blank range and
// downrange. A failed roll must leave no generic projectile impulse behind.
for(const [range,oldDamage] of [[1.65,69],[7,41]]){
  for(const [level,chance] of [[1,.35],[2,.55],[3,.75]]){
    const success=drawn(range,level,chance-.001);
    const miss=drawn(range,level,chance);
    assert.equal(success.hits.length,1);
    assert.equal(success.e.feathers,level===3?2:1);
    assert.equal(success.hits[0].damage,miss.hits[0].damage);
    assert(success.displacement>1);
    assert.equal(miss.displacement,0);
  }
  assert.equal(drawn(range,3,0,{boss:true,rotation:['swing'],rotationOffset:0}).displacement,0);
  assert.equal(drawn(range,3,0,{anchor:true}).displacement,0);
  const guarded=drawn(range,3,0,{ward:true});
  assert.equal(guarded.hits.length,0);assert.equal(guarded.displacement,0);
  // Compare the same unmodified archer's full draw against the last release.
  assert(drawn(range,3,.99).hits[0].damage<oldDamage*.5);
}
{
  // All five mounted arrows share a single resistance roll on this target.
  const {foes:[e],fire,tick,hits}=arena({mounted:true});
  Object.assign(e,{anchor:false});
  fire(3);
  const saved=Math.random;
  let rolls=0;
  try{
    Math.random=()=>++rolls===1?.9:0;
    tick(56);
  }finally{Math.random=saved}
  assert.equal(hits.length,5);assert.equal(rolls,1);assert.equal(e.z,7);
}

// Redirect the same evolved arrow only once, to a visible second target.
for(const evolved of [false,true]){
  const {foes:[a,b,c],tick,fire,arrows,hits}=arena({targets:3,evolved,range:4});
  b.x=3;c.x=5;
  fire();tick(6);
  const first=arrows()[0];
  assert.equal(first.bowFlight,evolved?'stone':undefined);
  tick(10);
  if(evolved){
    assert.equal(arrows()[0].id,first.id);
    assert.equal(arrows()[0].bowFlight,'ricochet');
  }
  tick(45);
  assert.equal(hits.length,evolved?2:1);
  assert.equal(a.feathers,1);
  assert.equal(b.feathers,evolved?1:undefined);
  assert.equal(c.hp,c.maxHp);
}
{
  const {foes:[,b,c],tick,fire,hits}=arena({targets:3,evolved:true,range:4,canWalk:x=>x<1.5});
  b.x=3;c.x=5;fire();tick(60);
  assert.equal(hits.length,1,'a bank shot must respect walls');
}

// Mounted attacks ignore the movement heading. Move the target well off
// the original path and verify the actual hits, not just a tracking flag.
for(const skill of [false,true]){
  const {sim,foes:[e],arrows,tick,fire,hits}=arena({mounted:true,range:8});
  sim.move(0,-1);assert.equal(sim.aimTarget,e);
  if(skill)assert(sim.useSkill(0));else fire();
  tick(9);
  const volley=arrows();
  assert.equal(volley.length,skill?10:3);
  assert(volley.every(p=>p.bowFlight==='homing'&&p.z>0));
  e.x=4;tick(50);
  assert.equal(hits.length,volley.length);
  tick(370);assert.equal(sim.hud().mountTime,0);
  assert.equal(sim.aimTarget,null);
}
{
  const {sim,hero,fire,tick,arrows}=arena({mounted:true,canWalk:(_,z)=>z<2});
  assert.equal(sim.aimTarget,null);
  assert.equal(sim.useSkill(0),false);
  fire();tick(10);
  assert.equal(arrows().length,0);
  assert.equal(hero.mana,hero.maxMana);
  assert.equal(sim.hud().skillCooldowns[0],0);
  assert(sim.useSkill(1),'defense works without a target');
}
{
  // Losing line of sight during the wind-up should not spend mana.
  let blocked=false;
  const {sim,hero,tick,arrows}=arena({mounted:true,canWalk:(_,z)=>!blocked||z<2});
  assert(sim.useSkill(0));blocked=true;tick(24);
  assert.equal(arrows().length,0);
  assert.equal(hero.mana,hero.maxMana);
  assert.equal(sim.hud().skillCooldowns[0],0);
}
{
  const {foes:[a,b,c],tick,fire,arrows}=arena({targets:3,mounted:true});
  b.x=-5;c.x=5;fire();tick(7);
  const angles=arrows().map(p=>p.angle);
  assert(Math.min(...angles)<-.5&&Math.max(...angles)>.5);
  tick(32);
  for(const foe of [a,b,c])assert(foe.hp<foe.maxHp);
}
{
  const {foes:[a,b,c],tick,fire,hits}=arena({targets:3,mounted:true});
  b.z=c.z=30;fire();tick(7);
  a.hp=0;b.x=-4;b.z=8;tick(42);
  assert.equal(hits.length,3,'all three arrows reacquire after target death');
}
console.log('Bow damage, knockback thresholds, white-stone ricochet, mounted homing and blocked shots passed.');
