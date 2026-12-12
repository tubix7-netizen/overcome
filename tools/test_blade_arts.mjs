import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {drawSkillFx} from '../skill-fx.js';
import {techniqueChoices} from '../techniques.js';
import {chooseGrace,graceOptions} from '../growth.js';
import {newGame} from '../journey.js';

function arena(weapon='greatsword',{rank=0,utility=0,id='origin',evolved=false,mana=80,wall=Infinity,targets=1}={}){
  const hero={x:0,z:0,angle:0,weapon,hp:300,maxHp:300,mana,maxMana:mana,evolved,critChance:0,
    artUnlocks:{first:true,second:true},learnedTechniques:[id],techniques:{first:id},
    artTraining:{[`mastery:${weapon}:0`]:rank,[`mastery:${weapon}:1`]:utility}};
  const cues=[],hits=[],shots=new Map();
  const sim=createFight({hero,kind:'normal',room:{canWalk:(x,z,r=0)=>z+r<wall},
    onCue:c=>cues.push(c),onHit:h=>hits.push(h)});
  function tick(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const f of sim.fx)if(f.shot&&f.side==='hero')shots.set(f.id,f.technique);
    }
  }
  tick(28);
  const foes=sim.actors.slice(1);
  foes.forEach((e,i)=>Object.assign(e,{x:i<targets?i*.64:30+i,z:1.65,hp:8000,maxHp:8000,anchor:true,
    ward:false,windLeft:0,recover:99,vx:0,vz:0}));
  return {sim,hero,cues,hits,foes,tick,
    count:id=>[...shots.values()].filter(t=>t===id).length,
    tap:()=>assert(sim.attackDown()&&sim.attackUp()),
    charge:()=>{assert(sim.restoreAttackCharge({weapon,strike:3,progress:1}));assert(sim.attackUp());tick(34)}};
}

test('the greatsword accepts even early taps, charges mana once and keeps the real cooldown',()=>{
  const {sim,hero,tick,tap,cues,count}=arena('greatsword',{mana:24});
  tap();
  assert(sim.useSkill(0));assert(sim.useSkill(0));assert(sim.useSkill(0));
  assert(!sim.useSkill(0));
  tick(34);
  assert.equal(sim.hud().blade.beat,2);
  assert.equal(sim.hud().skillCosts[0],0);
  assert.match(sim.hud().linkHint,/교차 베기/);
  tick(14);
  assert.equal(sim.hud().blade.beat,3);
  assert.match(sim.hud().linkHint,/홍월참/);
  tick(25);
  assert.equal(count('red-moon'),1);
  assert.equal(sim.hud().blade.beat,0);
  assert.equal(sim.hud().skillCosts[0],24);
  assert(sim.hud().skillCooldowns[0]>4);
  assert(hero.mana<4);
  assert.equal(cues.filter(c=>c.kind==='skill'&&c.self).length,1);
});

test('storage depends on landed sweeps, never crowd size, and stays banked after a missed input window',()=>{
  const {sim,tick,tap,charge,hero,count}=arena('greatsword',{targets:3});
  tap();tick(26);assert.equal(sim.hud().blade.stock,0);
  tap();tick(28);assert.equal(sim.hud().blade.stock,1);
  charge();assert.equal(sim.hud().blade.stock,3);
  const stock=sim.fx.find(f=>f.kit==='bladeStock');
  assert(stock?.full);
  let ribbons=0;
  drawSkillFx({ribbon(points){assert(points.flat().every(Number.isFinite));ribbons++},billboard(){}},stock,1);
  assert.equal(ribbons,6);
  assert(sim.useSkill(0));tick(98);
  assert(!sim.useSkill(0));
  assert.equal(sim.hud().blade.stock,3);
  assert.equal(sim.hud().blade.beat,0);
  tick(220);
  assert(sim.useSkill(0));tick(20);assert(sim.useSkill(0));tick(20);assert(sim.useSkill(0));tick(55);
  assert.equal(sim.hud().blade.stock,0);
  assert.equal(count('red-moon'),4);
  assert(!sim.fx.some(f=>f.kit==='bladeStock'));
  assert(hero.hp>0);
  const missed=arena('greatsword',{targets:0});
  missed.charge();assert.equal(missed.sim.hud().blade.stock,0);
});

test('other greatsword openers buffer a finishing tap after the spin or landing',()=>{
  for(const id of ['cyclone','skyfall-leap']){
    const {sim,tick,count}=arena('greatsword',{id,rank:4});
    assert(sim.useSkill(0));assert(sim.useSkill(0));assert(!sim.useSkill(0));
    tick(18);assert.equal(count('red-moon'),0);
    tick(160);assert.equal(count('red-moon'),1);
  }
});

test('mastery adds bank slots and evolved blades cross on both charge and final tap',()=>{
  for(const evolved of [false,true]){
    const {sim,tick,charge,count}=arena('greatsword',{rank:4,evolved});
    charge();charge();charge();
    assert.equal(sim.hud().blade.stock,5);
    assert.equal(count('crossed-edge'),evolved?6:0);
    assert(sim.useSkill(0));assert(sim.useSkill(0));assert(sim.useSkill(0));tick(80);
    assert.equal(count('red-moon'),6);
    assert.equal(count('crossed-edge'),evolved?8:0);
    assert(sim.fx.some(f=>f.kit==='thrust'&&f.toZ<f.z));
  }
});

test('the moving utility respects walls and only the evolved variant leaves both pillars',()=>{
  for(const wall of [Infinity,2.6])for(const evolved of [false,true]){
    const {sim,tick,hero}=arena('greatsword',{utility:2,evolved,wall,targets:0});
    sim.move(0,1);assert(sim.useSkill(1));tick(4);sim.move(0,0);tick(38);
    assert(hero.z>1.5&&hero.z+.35<wall);
    assert.equal(sim.fx.filter(f=>f.kit==='pillar').length,evolved?2:1);
    assert(sim.fx.some(f=>f.kit==='pillar'&&f.covered));
    tick(650);assert(!sim.fx.some(f=>f.kit==='pillar'));
  }
});

test('each sword mastery changes a different input and every attack build describes it',()=>{
  for(const entry of techniqueChoices('sword',0)){
    for(const [i,key] of ['기본 3타','대시 공격','기본 2타','최대 모아치기'].entries())assert(entry.ranks[i].includes(key));
  }
  for(let rank=0;rank<=4;rank++){
    const {sim,tick,tap,count,charge}=arena('sword',{rank});
    tap();tick(22);tap();tick(16);
    assert.equal(sim.fx.some(f=>f.type==='slash'&&f.skill===1),rank>=3);
    tick(8);tap();tick(46);
    assert.equal(count('dawn-edge'),rank>=1?1:0);
    charge();
    assert.equal(count('crossed-edge'),rank>=4?2:0);
    sim.mobilityDown();sim.mobilityUp();tick(14);tap();tick(7);
    assert.equal(sim.fx.some(f=>f.kit==='thrust'),rank>=2);
  }
});

test('a starter can opt into a real follow-through and later draws remain varied',()=>{
  const game=newGame(),run=game.run;
  run.firstRoomGracePending=true;
  assert(chooseGrace(game,'opening-flash-thrust'));
  run.gracePending=4;
  const first=graceOptions(game);
  assert.equal(first.length,3);
  assert.equal(first[0].id,'art-mastery:sword:0');
  assert.match(first[0].art.description,/기본 3타/);
  assert(chooseGrace(game,first[0].id));
  let offered=0;
  for(let i=0;i<50;i++){
    run.graceRoll=i;
    const options=graceOptions(game);
    assert.equal(new Set(options.map(c=>c.id)).size,3);
    offered+=Number(options.some(c=>c.id==='art-mastery:sword:0'));
  }
  assert(offered>0&&offered<50);
});
