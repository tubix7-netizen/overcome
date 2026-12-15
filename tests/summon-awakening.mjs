// node tests/summon-awakening.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {summonOrder,summonFor} from '../summons.js';
import {sample} from './motion-rig.mjs';

function village(id,options={}){
  const hero={weapon:'wand',x:0,z:0,mountUnlocked:true,mountCharge:100,
    hp:200,maxHp:200,summonHost:[{id,hp:8,kitSlot:1}],...options};
  const sim=createFight({hero,room:{canWalk:()=>true}});
  const pet=sim.actors.find(a=>a.summonId);
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  return {hero,sim,pet,tick};
}

// Evolution in a village affects the existing party. Mounting is an
// overlay even if the host already has maximum mastery.
for(const id of summonOrder)for(const rank of [0,4]){
  const {hero,sim,pet,tick}=village(id,{artTraining:{'mastery:wand:0':rank}});
  const base=sample(pet,.5).vertices;
  assert.equal(pet.hostStage,0);
  hero.evolved=true;tick(1);
  assert.equal(pet.hostStage,1);
  const evolved=sample(pet,.5).vertices;
  assert(evolved>base,id);
  const roster=sim.summonHost(),capacity=sim.summonCapacity;
  const before=[pet.rank,pet.power,pet.maxHp,pet.modelScale,pet.formName,pet.upgraded];
  assert(sim.activateMount());
  assert.equal(pet.hostStage,2);
  assert.equal(pet.formName,summonFor(id).upgraded,id);
  assert(pet.upgraded);
  assert.deepEqual(sim.summonHost(),roster,'no permanent unlock or HP reset');
  assert.deepEqual(sim.summonCapacity,capacity);
  const mounted=sample(pet,.5).vertices;
  assert(mounted>evolved&&mounted<2300,id);
  assert.equal(sample({...pet,reducedMotion:true},.8).vertices,mounted);
  hero.mountTime=.01;tick(1);
  assert.equal(pet.hostStage,1);
  assert.deepEqual([pet.rank,pet.power,pet.maxHp,pet.modelScale,pet.formName,pet.upgraded],before);
  assert.equal(sample(pet,.5).vertices,evolved);
  assert.deepEqual(sim.summonCapacity,capacity);
  const carried=village(id,{mountTime:.04});
  assert.equal(carried.pet.hostStage,2);
  carried.tick(4);
  assert.equal(carried.pet.hostStage,0);
  assert.equal(carried.pet.upgraded,false);
}

function battle(evolved,id='origin'){
  const hero={weapon:'wand',x:0,z:0,angle:0,hp:500,maxHp:500,maxMana:100,evolved,
    mountUnlocked:true,mountCharge:100,critChance:1,gearPatterns:['chime'],
    techniques:{first:id,second:'origin'},learnedTechniques:[id]};
  const hits=[],room={canWalk:()=>true,practiceDrill:true};
  const sim=createFight({hero,room,training:true,kind:'normal',onHit:h=>{if(h.passive)hits.push(h)}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(30);
  const foe=sim.actors[1];
  Object.assign(foe,{x:0,z:4,anchor:true,hp:1e6,maxHp:1e6,kitStunUntil:60});
  assert(sim.summonPress());tick(24);sim.summonRelease();tick(30);
  const pet=sim.actors.find(a=>a.summonId);
  Object.assign(pet,{x:0,z:1,ready:60});
  hits.length=0;
  const tap=()=>{assert(sim.attackDown()&&sim.attackUp());tick(5)};
  const volley=()=>sim.fx.filter(f=>f.shot&&f.hostVolley);
  return {hero,pet,foe,sim,room,tick,tap,volley,hits};
}
for(const evolved of [false,true]){
  const {pet,tap,tick,volley,hits}=battle(evolved);
  tap();assert.equal(volley().length,0);
  tick(17);tap();
  assert.equal(volley().length,Number(evolved));
  tick(20);
  assert.equal(hits.length,Number(evolved));
  if(evolved)assert(hits[0].passive&&!hits[0].critical&&hits[0].damage>0);
  assert(pet.ready>59,'the volley must not reset a regular attack');
}
{
  const {sim,pet,hero,tick,tap,volley}=battle(false);
  assert(sim.activateMount());
  assert.equal(pet.hostStage,2);
  tap();assert.equal(volley().length,1);
  tick(18);tap();assert.equal(volley().length,0);
  tick(40);tap();assert.equal(volley().length,1);
  tick(20);assert(sim.useSkill(0));tick(20);
  const spirits=sim.actors.filter(a=>a.kind==='spirit');
  assert(spirits.length&&spirits.every(a=>a.hostStage===2));
  hero.mountTime=.01;tick(1);
  assert.equal(pet.hostStage,0);
  assert(spirits.every(a=>a.hostStage===0));
}
{
  const {pet,tap,tick,volley}=battle(true,'flock-sheep');
  pet.hp=pet.maxHp*.5;pet.hurtAt=0;
  tap();tick(17);tap();
  assert.equal(volley().length,0);
  assert(Math.abs(pet.hp-pet.maxHp*.525)<1e-6);
}
{
  const {room,tap,tick,volley}=battle(true);
  tap();tick(17);room.canWalk=(x,z)=>z<2||z>2.8;tap();
  assert.equal(volley().length,0);
}
console.log('All six summon forms, passive volleys, sheep healing and temporary mounted upgrades passed.');
