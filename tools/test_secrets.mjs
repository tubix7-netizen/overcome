import assert from 'node:assert/strict';
import {test} from 'node:test';
import {abandonChurch,availableRooms,chooseClass,clearRoom,die,loadSlot,newGame,newRun,
  normalizeState,saveSlot,startChurch,visitRoom} from '../journey.js';
import {chooseGrace,graceOptions,grantBossGrace,grantExperience,growthHero,prepareGraceLot,rerollGrace} from '../growth.js';
import {augmentOffers,augmentPath,elements,fusionFor,heldInSlot,learnAugment} from '../augments.js';
import {currentSecret,missingElements,secretChoices,secretElements,selectSecret} from '../secrets.js';
import {commandFor,labPreset,secretProgress} from '../secret-menu.js';

const weapons=['sword','greatsword','bow','scales','wand'];
const branches=choice=>choice.nodes.map(([element])=>element);
function reload(state){
  saveSlot(1,state);
  const loaded=loadSlot(1);
  assert(loaded);
  return loaded;
}
function openFirstDraft(){
  const state=newGame();
  state.run.graceSeed='first-secret';
  assert(startChurch(state,'ephesus',()=>.3));
  const first=availableRooms(state).find(room=>room.kind==='normal');
  assert(visitRoom(state,first.id));
  assert(clearRoom(state,state.run.hp));
  assert(state.run.firstRoomGracePending);
  return state;
}

test('each weapon offers three distinct secrets with two compatible lab awakenings each',()=>{
  const ids=new Set();
  for(const weapon of weapons){
    const choices=secretChoices(weapon);
    assert.equal(choices.length,3);
    assert.deepEqual(choices.flatMap(branches).sort(),Object.keys(elements).sort());
    for(const choice of choices){
      ids.add(choice.id);
      assert.equal(choice.nodes.length,2);
      const run={weapon,awaitingSecret:true,artTraining:{}};
      assert(selectSecret(run,choice.id));
      assert(!run.awaitingSecret);
      assert.equal(currentSecret(run),choice);
      assert(commandFor(run).length>0,choice.id);
      assert.equal(secretProgress(run),choice.name+'  0/2');
      const preset=labPreset(choice);
      assert.deepEqual(Object.values(preset),[1,1]);
      for(const id of Object.keys(preset))assert(learnAugment(run,id));
      assert.equal(heldInSlot(run,'basic').length,2);
      assert.deepEqual(new Set(fusionFor(run,'basic').elements),new Set(branches(choice)));
      assert.equal(secretProgress(run),choice.name+'  2/2');
      assert.deepEqual(missingElements(run),[]);
    }
  }
  assert.equal(ids.size,15);
});

test('choosing the opening technique queues exactly one free secret, even across a reload',()=>{
  for(const opening of ['origin','flash-thrust','host-blades']){
    let state=openFirstDraft();
    grantBossGrace(state.run);
    assert(!state.run.awaitingSecret);
    assert(!chooseGrace(state,'opening-invalid'));
    assert(!state.run.awaitingSecret);
    const id='opening-'+opening;
    assert(chooseGrace(state,id));
    assert(!chooseGrace(state,id));
    state=reload(state);
    const run=state.run;
    assert(run.awaitingSecret&&run.artUnlocks.first);
    assert(!run.firstRoomGracePending);
    assert(!selectSecret(run,'bow-polaris'));
    assert(run.awaitingSecret);
    assert(selectSecret(run,'thorn-wreath'));
    const saved=reload(state);
    assert(!saved.run.awaitingSecret);
    assert.equal(growthHero(saved).secret,'thorn-wreath');
    assert.deepEqual(saved.run.graces,[id]);
    assert.equal(saved.run.gracePending,1);
    assert.equal(saved.run.bossGracePending,1);
  }
});

test('every secret recommends missing branches on level and boss drafts, including after rerolls',()=>{
  for(const weapon of weapons)for(const choice of secretChoices(weapon)){
    let state=newGame();
    Object.assign(state.run,{weapon,artUnlocks:{first:true,second:true},graceSeed:choice.id});
    assert(selectSecret(state.run,choice.id));
    grantExperience(state,state.run.nextXp);
    for(let count=0;count<2;count++){
      const run=state.run,missing=missingElements(run);
      assert.equal(missing.length,2-count,choice.id);
      if(count)grantBossGrace(run);
      assert(prepareGraceLot(run));
      const pick=()=>{
        const offers=graceOptions(state);
        assert.equal(offers.length,3);
        if(count)assert(offers.some(o=>o.art?.major));
        const card=offers.find(o=>o.art?.augment);
        assert(missing.includes(card?.art.element),choice.id);
        return card;
      };
      pick();
      assert(rerollGrace(state));
      const offer=pick();
      state=reload(state);
      assert.equal(pick().id,offer.id);
      assert(chooseGrace(state,offer.id));
      assert.equal(state.run.gracePending,0);
      assert.equal(secretProgress(state.run),choice.name+'  '+(count+1)+'/2');
    }
    const saved=reload(state);
    assert.deepEqual(secretElements(saved.run),new Set(branches(choice)));
    assert.deepEqual(missingElements({...growthHero(saved),weapon}),[]);
  }
});

test('branch progress follows elements on any slot and re-evaluates when switching secrets',()=>{
  const run={weapon:'sword',artTraining:{},artUnlocks:{first:true,second:true}};
  assert(selectSecret(run,'thorn-wreath'));
  for(const id of ['brand-art','brand-art','blast-charge'])assert(learnAugment(run,id));
  assert.deepEqual(missingElements(run),['light']);
  assert(learnAugment(run,'sanctuary-step'));
  assert.deepEqual(missingElements(run),[]);
  const training=structuredClone(run.artTraining);
  assert(selectSecret(run,'fourth-bell'));
  assert.equal(missingElements(run).length,2);
  assert(selectSecret(run,'thorn-wreath'));
  assert.deepEqual(run.artTraining,training);
  assert.deepEqual(missingElements(run),[]);
});

test('recommendations respect locked tools and never evict an awakening from a full tool',()=>{
  const run={weapon:'sword',artUnlocks:{first:false,second:false},artTraining:{}};
  assert(selectSecret(run,'thorn-wreath'));
  for(const id of ['frost-edge','static-edge','frost-charge','thunder-charge'])assert(learnAugment(run,id));
  const offers=()=>augmentOffers(run,()=>.5,2,new Set(),missingElements(run));
  assert.deepEqual(offers().map(c=>c.rank),[2,2]);
  run.artUnlocks.second=true;
  const [match]=offers();
  assert.equal(match.target,'second');
  assert(missingElements(run).includes(match.element));
  assert.equal(match.rank,1);
});

test('promotion resets the previous secret and branches and saves a fresh choice for each class',()=>{
  for(const weapon of weapons.slice(1)){
    const state=newGame();
    Object.assign(state.run,{phase:'class',clearedChurches:['ephesus','smyrna','sardis'],
      artUnlocks:{first:true,second:true},graces:['opening-origin','art-aug:ember-edge']});
    assert(selectSecret(state.run,'thorn-wreath'));
    assert(learnAugment(state.run,'ember-edge'));
    assert(chooseClass(state,weapon));
    const promoted=reload(state);
    assert.equal(promoted.talents,2);
    assert.equal(promoted.run.secret,undefined);
    assert(promoted.run.awaitingSecret);
    assert.equal(secretElements(promoted.run).size,0);
    assert(!selectSecret(promoted.run,'thorn-wreath'));
    const next=secretChoices(weapon)[0];
    assert(selectSecret(promoted.run,next.id));
    const saved=reload(promoted);
    assert.equal(currentSecret(saved.run),next);
    assert(!saved.run.awaitingSecret);
    assert.deepEqual(saved.run.graces,[]);
    assert.equal(saved.run.gracePending,0);
    assert.equal(saved.talents,2);
  }
});

test('retreat restores the previous build and a new pilgrimage starts without a secret',()=>{
  const state=newGame();
  state.run.artUnlocks.first=true;
  assert(selectSecret(state.run,'jordan-crossing'));
  assert(startChurch(state,'smyrna',()=>.2));
  assert(selectSecret(state.run,'fourth-bell'));
  const saved=reload(state);
  assert.equal(saved.run.secret,'fourth-bell');
  assert(abandonChurch(saved));
  assert.equal(saved.run.secret,'jordan-crossing');
  assert(startChurch(saved,'ephesus',()=>.4));
  die(saved);
  assert(newRun(saved));
  assert(!saved.run.awaitingSecret);
  assert.equal(saved.run.secret,undefined);
});

test('invalid or foreign secrets and invalid awakening ranks cannot activate branches',()=>{
  assert.deepEqual(secretChoices('__proto__'),[]);
  assert.deepEqual(labPreset(null),{});
  for(const invalid of ['bow-polaris','unknown','constructor',false,{},null]){
    const state=newGame();
    Object.assign(state.run,{artUnlocks:{first:true,second:true},secret:invalid,awaitingSecret:'true'});
    const run=normalizeState(state).run;
    assert.equal(run.secret,undefined);
    assert(!run.awaitingSecret);
    assert.equal(commandFor(run),'');
    assert.deepEqual(missingElements(run),[]);
    assert(selectSecret(run,'fourth-bell'));
    assert(!selectSecret(run,invalid));
    assert.equal(run.secret,'fourth-bell');
    run.artTraining={[augmentPath('arcane-edge')]:1,[augmentPath('static-edge')]:-2,[augmentPath('frost-edge')]:'1'};
    assert.equal(secretElements(run).size,0);
  }
});

test('loading a locked first skill clears both a premature choice and a pending prompt',()=>{
  for(const secret of [undefined,'thorn-wreath']){
    const state=newGame();
    Object.assign(state.run,{secret,awaitingSecret:true});
    const saved=reload(state);
    assert.equal(saved.run.artUnlocks.first,false);
    assert.equal(saved.run.secret,undefined);
    assert.equal(saved.run.awaitingSecret,undefined);
  }
});

test('the entry snapshot receives the same secret validation as the active church',()=>{
  const state=newGame();
  state.run.artUnlocks.first=true;
  assert(startChurch(state,'smyrna',()=>.2));
  Object.assign(state.run,{secret:'thorn-wreath',awaitingSecret:true});
  Object.assign(state.run.entryLoadout,{secret:'bow-polaris',awaitingSecret:'true'});
  const saved=reload(state);
  assert.equal(saved.run.secret,'thorn-wreath');
  assert.equal(saved.run.awaitingSecret,undefined);
  assert(abandonChurch(saved));
  assert.equal(saved.run.secret,undefined);
  assert.equal(saved.run.awaitingSecret,undefined);
});
