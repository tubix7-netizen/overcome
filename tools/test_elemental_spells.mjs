import assert from 'node:assert/strict';
import {test} from 'node:test';
import {schools,spellForms,spellInfo,resonancePairs} from '../elemental-spells.js';
import {chooseClass,newGame,normalizeState} from '../journey.js';
import {chooseGrace,graceOptions,growthHero} from '../growth.js';
import {createFight} from '../fight.js';
import {skillCooldownSeconds} from '../gear-builds.js';
import {artReference} from '../arts.js';

const restore=state=>normalizeState(JSON.parse(JSON.stringify(state)));
const skill=(element,form='attack',rank=1)=>({element,form,rank});
const step=(fight,n=30)=>{for(let i=0;i<n;i++)fight.update(1/60)};
function arena(spells,extra={}){
  const hero={weapon:'scales',x:0,z:0,maxHp:1000,hp:800,maxMana:100,mana:100,spells,skillRefund:.5,...extra};
  const hits=[],fight=createFight({hero,room:{canWalk:()=>true},kind:'normal',onHit:h=>hits.push(h)});
  step(fight);
  fight.actors.filter(e=>e!==hero).forEach((e,i)=>Object.assign(e,{x:0,z:2.5+i*.4,hp:10000,maxHp:10000,vx:0,vz:0,windLeft:0,recover:90,ward:false}));
  return {fight,hero,hits};
}
test('three deterministic hands, independent forms and ranks, full save roundtrip',()=>{
  let state=newGame();
  Object.assign(state.run,{phase:'class',graceSeed:'mage',clearedChurches:['smyrna','ephesus']});
  assert(chooseClass(state,'scales'));
  for(const form of Object.keys(spellForms)){
    const choices=graceOptions(state);
    assert.equal(new Set(choices.map(c=>c.art.spell.element)).size,3);
    assert.deepEqual(graceOptions(restore(state)),choices);
    assert(!chooseGrace(state,choices[0].id,'invalid'));
    assert(chooseGrace(state,choices[0].id,form));
    state=restore(state);
  }
  assert.equal(new Set(state.run.spells.map(s=>s.element)).size,3);
  assert.deepEqual(state.run.spells.map(s=>s.form),Object.keys(spellForms));
  assert.equal(state.run.gracePending,0);
  state.run.gracePending=25;
  for(let i=0;i<25;i++){
    const hand=graceOptions(state);
    assert.equal(hand.length,3);
    assert(!hand.some(c=>c.art?.technique||c.art?.mastery||['first','second'].includes(c.art?.augmentSlot)));
    if(i<6)assert(hand[0].art?.spell);
    assert(chooseGrace(state,hand[0].id));
    state=restore(state);
  }
  assert.deepEqual(growthHero(state).spells.map(s=>s.rank),[3,3,3]);
  assert.deepEqual(artReference(state.run).skills.map(s=>s.name),state.run.spells.map(s=>spellInfo(s).name));
});
test('a damaged save opens drafts only for missing or duplicate slots',()=>{
  const state=newGame();
  Object.assign(state.run,{weapon:'scales',spells:[skill('water','ward',3),skill('water','field'),skill('unknown'),null]});
  const resumed=restore(restore(state));
  assert.deepEqual(resumed.run.spells,[skill('water','ward',3)]);
  assert.equal(resumed.run.gracePending,2);
  assert(graceOptions(resumed).every(c=>c.art.slot===1&&c.art.spell.element!=='water'));
});
test('legacy mage gets old active skill cards back only once',()=>{
  const state=newGame();
  Object.assign(state.run,{weapon:'scales',artUnlocks:{first:true,second:true},
    artTraining:{'aug:storm-art':2,'aug:ember-edge':1,'mastery:scales:0':2},
    graces:['art-aug:ember-edge','art-aug:storm-art','art-aug:storm-art','art-mastery:scales:0','art-mastery:scales:0','technique-1-storm-step']});
  const resumed=restore(restore(state));
  assert.equal(resumed.run.gracePending,5);
  assert.deepEqual(resumed.run.graces,['art-aug:ember-edge']);
  assert.deepEqual(resumed.run.artTraining,{'aug:ember-edge':1});
});
test('all 72 spell forms and ranks cast through a real fight, including slot 3',()=>{
  for(const element of Object.keys(schools))for(const form of Object.keys(spellForms))for(const rank of [1,2,3]){
    const spell=skill(element,form,rank),other=Object.keys(schools).filter(s=>s!==element);
    const {fight,hero,hits}=arena([skill(other[0]),skill(other[1]),spell]);
    assert.equal(fight.hud().skillNames[2],spellInfo(spell).name);
    assert(fight.useSkill(2));step(fight,10);
    assert(fight.hud().skillCooldowns[2]>0);
    assert(!fight.useSkill(2));
    if(form==='ward')assert(hero.aegisUntil>fight.elapsed);
    step(fight,250);
    if(form==='attack'||rank===3)assert(hits.some(h=>h.who==='enemy'&&h.damage>0),JSON.stringify(spell));
    assert(Number.isFinite(hero.mana)&&hero.mana<=100);
    assert(fight.hud().skillCooldowns.every(Number.isFinite));
    assert.equal(skillCooldownSeconds(hero,2),spellForms[form].cooldown);
  }
});
test('pair reactions, three-slot resonance and evolution repeat only once',()=>{
  for(const [a,b,name] of resonancePairs){
    const other=Object.keys(schools).find(e=>e!==a&&e!==b);
    for(const evolved of [true,false]){
      const {fight}=arena([skill(a),skill(b),skill(other)],{evolved});
      assert(fight.useSkill(0));step(fight);
      assert(fight.useSkill(1));step(fight);
      assert(fight.hud().linkHint.includes(name),fight.hud().linkHint);
      assert(fight.useSkill(2));step(fight);
      assert(fight.hud().linkHint.includes(evolved?'새벽 별':'세 빛의 합일'));
      assert(fight.hud().mana>=61);
      step(fight,13);
      assert.equal(fight.fx.some(f=>f.kit==='mastery'&&f.rank===4),evolved);
    }
  }
});
test('mounted abilities, empty slots, mana gates and the third cooldown',()=>{
  const blank=arena([]);
  assert(!blank.fight.useSkill(2));
  const {fight,hero}=arena([skill('light'),skill('water'),skill('storm')],{mountUnlocked:true,mountCharge:100});
  assert(fight.activateMount());
  assert(!fight.useSkill(2));assert.equal(fight.hud().skillNames.length,2);
  step(fight,500);assert.equal(fight.hud().skillNames.length,3);
  hero.mana=0;assert(!fight.useSkill(2));
  hero.mana=60;assert(fight.useSkill(2));step(fight,20);
  assert(fight.hud().skillCooldowns[2]>0);assert(!fight.useSkill(3));assert(!fight.useSkill(-1));
});
