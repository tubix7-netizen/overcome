// node tests/skill-growth.mjs
import assert from 'node:assert/strict';
import {newGame,chooseClass,normalizeState} from '../journey.js';
import {CHURCH_IDS} from '../campaign.js';
import {chooseGrace,graceOptions,growthHero,promotionTalents,retireMageTechniques} from '../growth.js';
import {applyTrainingCard,artReference,deepenTraining,trainingUpgrades,weaponDeck} from '../arts.js';
import {techniqueRank} from '../technique-training.js';
import {equipTechnique,techniqueChoices,unlockTechnique} from '../techniques.js';
import {chooseSpell,draftElements,hasSpells} from '../spellbook.js';
import {augmentRank,fusionFor,learnAugment} from '../augments.js';
import {missingElements,secretChoices,selectSecret} from '../secrets.js';
import {summonHost,summonMight} from '../summons.js';

const classes=['greatsword','bow','scales','wand'];
const reload=state=>normalizeState(JSON.parse(JSON.stringify(state)));
function finishThird(){
  const state=newGame();
  Object.assign(state.run,{
    phase:'class',clearedChurches:CHURCH_IDS.slice(0,3),artUnlocks:{first:true,second:true},
    hp:78,maxHp:108,gracePending:5,bossGracePending:2,trainingRefundPending:1,level:9,xp:32,
    graces:['opening-flash-thrust','technique-0-host-blades','vigor','strength','love','love','love',
      'art-mastery:sword:0','art-mastery:sword:0','art-mastery:sword:0','art-mastery:sword:1','art-calling:sword',
      'art-aug:ember-edge','art-aug:frost-edge','art-focus','art-major-stars','art-major-rift','art-link-orbit'],
    fruitPower:{love:4.2},learnedTechniques:['flash-thrust','host-blades'],techniques:{first:'flash-thrust'},
    secret:'fourth-bell',swordAttackOrigin:false,
    artTraining:{'mastery:sword:0':3,'mastery:sword:1':1,'calling:sword':1,'aug:ember-edge':1,'aug:frost-edge':1,
      focus:1,'major-stars':1,'major-rift':1,'link-orbit':1}
  });
  return state;
}
function draftSpells(run){
  retireMageTechniques(run);
  for(let role=0;role<3;role++)assert(chooseSpell(run,draftElements(run,()=>0)[0],role));
  assert(hasSpells(run));
}

for(const weapon of classes){
  const state=finishThird(),run=state.run;
  const total=run.graces.length+run.gracePending;
  const before=growthHero(state),fusion=fusionFor(run,'basic');
  assert.equal(promotionTalents(run),9);
  assert(chooseClass(state,weapon));
  assert.equal(state.talents,9);
  assert(!chooseClass(state,weapon));
  assert.equal(promotionTalents(run),0);
  assert.equal(run.secret,undefined);
  assert(run.awaitingSecret);
  assert(!run.learnedTechniques);
  assert.equal(run.hp,78);
  assert.equal(run.maxHp,108);
  assert.equal(growthHero(state).damageMultiplier,before.damageMultiplier);
  assert.deepEqual(run.fruitPower,{love:4.2});
  assert.deepEqual([run.gracePending,run.bossGracePending,run.trainingRefundPending],[5,2,1]);
  assert.equal(run.artTraining['calling:'+weapon]??0,0);
  assert.equal(run.artTraining['link-orbit'],1);
  assert.equal(run.artTraining.focus,1);
  assert(fusion);assert.equal(fusionFor(run,'basic'),null);
  assert(!Object.keys(run.artTraining).some(k=>k.startsWith('aug:')));
  assert(!Object.keys(run.artTraining).some(k=>k.includes('sword')&&!k.includes('greatsword')));
  if(weapon==='scales')draftSpells(run);
  assert.equal(run.graces.length+run.gracePending+state.talents,total);
  assert.equal(techniqueRank(run,0),0);
  assert.equal(techniqueRank(run,1),0);
  assert.equal(techniqueRank(run,2),0);
  assert(selectSecret(run,secretChoices(weapon)[0].id));
  if(weapon==='wand'){
    assert.equal(summonHost(run)+summonMight(run),0);
    const [host,might]=weaponDeck(run).filter(c=>c.summonFocus);
    assert(applyTrainingCard(run,might));
    for(let i=1;i<4;i++)assert(applyTrainingCard(run,weaponDeck(run).find(c=>c.summonFocus)));
    assert(!applyTrainingCard(run,host));
    assert.equal(techniqueRank(run,0),4);
    assert.equal(weaponDeck(run).filter(c=>c.summonFocus).length,0);
  }
  // Changing a technique or a spell role changes the action, keeping all
  // earned steps in that slot and leaving the other slots alone.
  const ranks=artReference(run).skills.map(skill=>skill.rank);
  if(weapon==='scales'){
    for(const spell of run.spells)spell.role=(spell.role+1)%3;
  }else for(const slot of [0,1])for(const {id} of techniqueChoices(weapon,slot)){
    if(id!=='origin')assert(unlockTechnique(run,slot,id));
    assert(equipTechnique(run,slot,id));
    assert.deepEqual(artReference(run).skills.map(skill=>skill.rank),ranks);
  }
  const again=reload(reload(state));
  assert.deepEqual(artReference(again.run).skills.map(skill=>skill.rank),ranks);
  assert.deepEqual(again.run.artTraining,run.artTraining);
  assert.deepEqual(again.run.graces,run.graces);
  assert.equal(again.talents,9);
  assert.equal(again.run.gracePending,5);
}

// Purchased ranks count individually. A free awakening and automatic
// unlocks must never generate currency or open a replacement draft.
{
  const state=finishThird(),run=state.run;
  state.talents=17;
  run.graces=['art-aug:ember-edge','art-aug:ember-edge','art-aug:ember-edge','love'];
  run.artTraining={'aug:ember-edge':3,'aug:frost-edge':1};
  run.gracePending=run.trainingRefundPending=run.bossGracePending=0;
  assert.equal(promotionTalents(run),3);
  assert(chooseClass(state,'bow'));
  const saved=reload(reload(state));
  assert.equal(saved.talents,20);
  assert.equal(saved.run.gracePending,0);
  assert.equal(saved.run.trainingRefundPending,0);
  assert.deepEqual(saved.run.graces,['love']);
  assert(!chooseClass(saved,'wand'));
  assert.equal(saved.talents,20);
}

// A formerly independent technique and its replacement share all paid
// ranks, with one redraw for each purchase over the cap, exactly once.
for(const old of [true,false]){
  const state=newGame(),run=state.run;
  if(old)delete run.skillReworkVersion;
  run.artTraining=old?{'mastery:sword:0:origin':3,'mastery:sword:0:crosscut':2}:{'mastery:sword:0':3};
  run.graces=Array.from({length:5},(_,i)=>'art-mastery:sword:0'+(old?(i<3?':origin':':crosscut'):''));
  const once=reload(state),twice=reload(once);
  for(const saved of [once,twice]){
    assert.equal(techniqueRank(saved.run,0),4);
    assert.equal(saved.run.graces.length,4);
    assert.equal(saved.run.gracePending,1);
    assert.equal(saved.run.trainingRefundPending,1);
  }
}

// Oil can improve recently added tracks, observes each card cap and
// never discards an awakening to make space for an unrelated third one.
for(const [path,cap] of [['guardian',3],['resonance',3],['wake',3],['afterglow',2],['calling:sword',3],['aug:ember-edge',3]]){
  const run={weapon:'sword',artTraining:{[path]:1}};
  for(let rank=2;rank<=cap;rank++){
    const stale=trainingUpgrades(run)[0];
    assert.equal(deepenTraining(run),path);
    assert.equal(run.artTraining[path],rank);
    assert(!applyTrainingCard(run,stale));
  }
  assert.equal(deepenTraining(run),null);
}
{
  const run={weapon:'wand',artTraining:{'mastery:wand:0':2,'summon:host':2}};
  assert.equal(deepenTraining(run),'summon:host');
  assert.equal(deepenTraining(run),'summon:host');
  assert.equal(deepenTraining(run),null);
  assert.equal(techniqueRank(run,0),4);
  assert(learnAugment(run,'ember-edge'));
  assert(learnAugment(run,'frost-edge'));
  assert(!learnAugment(run,'static-edge'));
  assert.equal(augmentRank(run,'ember-edge'),1);
  assert.equal(augmentRank(run,'frost-edge'),1);
}

// Ordinary offers give a real upgrade when available and still include
// a missing vision element when possible. Redrawing cannot spend a pick.
for(const weapon of ['sword',...classes]){
  const state=newGame(),run=state.run;
  Object.assign(run,{weapon,artUnlocks:{first:true,second:true},gracePending:65,graceSeed:'growth-'+weapon,
    artTraining:{guardian:1},secret:secretChoices(weapon)[0].id});
  if(weapon==='scales')draftSpells(run);
  for(let i=0;i<65;i++){
    const choices=graceOptions(state),before={...run.artTraining};
    assert.equal(new Set(choices.map(c=>c.id)).size,3,weapon+' '+i);
    assert.deepEqual(graceOptions(state),choices);
    if(trainingUpgrades(run).length)assert(choices.some(c=>c.art?.rank>1));
    if(i===0)assert(choices.some(c=>missingElements(run).includes(c.art?.element)));
    const choice=choices[i%choices.length];
    assert(chooseGrace(state,choice.id),choice.id);
    assert.equal(run.gracePending,64-i);
    for(const [path,rank] of Object.entries(before))assert(run.artTraining[path]>=rank,path);
    if(choice.art?.rank&&!choice.art.technique)assert.equal(run.artTraining[choice.art.path],choice.art.rank,choice.id);
  }
}
console.log('Skill growth passed: 4 promotions, save migrations, slot changes, oil and 325 draft selections.');
