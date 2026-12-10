import assert from 'node:assert/strict';
import {test} from 'node:test';
import {augments,augmentCard,augmentOffers,augmentRank,heldAugment,learnAugment,resonances} from '../augments.js';
import {createFight} from '../fight.js';

test('each of the four tools has eight shared awakenings, plus one per calling for mage and summoner', ()=>{
  for(const slot of ['basic','charge','first','second']){
    const list=augments.filter(entry=>entry.slot===slot);
    assert.equal(list.filter(entry=>!entry.weapon).length,8,slot);
    assert.deepEqual(list.filter(entry=>entry.weapon).map(entry=>entry.weapon).sort(),['scales','wand'],slot);
    for(const entry of list)assert.equal(entry.ranks.length,2,`${entry.id} lists ranks 2 and 3`);
  }
});

test('a tool holds two awakenings that fuse; a third replaces the weakest', ()=>{
  const run={artUnlocks:{first:true,second:true},artTraining:{}};
  learnAugment(run,'ember-edge');learnAugment(run,'ember-edge');
  assert.equal(augmentRank(run,'ember-edge'),2);
  const card=augmentCard(run,augments.find(entry=>entry.id==='frost-edge'));
  assert.equal(card.fusion.partner,'불씨 타격');
  learnAugment(run,'frost-edge');
  assert.equal(augmentRank(run,'ember-edge'),2);
  learnAugment(run,'static-edge');
  assert.equal(augmentRank(run,'frost-edge'),0);
  assert.equal(heldAugment(run,'basic').id,'ember-edge');
});

test('awakenings never fire unrelated sword beams, sky strikes or summons', async ()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../augment-kit.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/kit:'meteor'/);
  assert.doesNotMatch(source,/'crescent'/);
  assert.doesNotMatch(source,/api\.summon/);
  for(const entry of augments)assert.doesNotMatch(entry.name,/칼날/,entry.id);
});

test('two awakenings of one element on different tools resonate', ()=>{
  const run={artTraining:{'aug:ember-edge':1,'aug:blast-charge':1}};
  assert.deepEqual(resonances(run),['fire']);
});

test('drafts favour different tools and skip maxed awakenings', ()=>{
  const run={artUnlocks:{first:true,second:true},artTraining:{'aug:ember-edge':3}};
  let n=1;const random=()=>((n=(n*16807)%2147483647)/2147483647);
  const offers=augmentOffers(run,random,2);
  assert.equal(offers.length,2);
  assert.notEqual(offers[0].augmentSlot,offers[1].augmentSlot);
  assert.ok(offers.every(card=>card.augmentId!=='ember-edge'));
});

test('every awakening runs through a fight without errors', ()=>{
  for(const entry of augments)for(const weapon of ['sword','bow','wand']){
    const hero={weapon,x:0,z:0,hp:300,maxHp:300,maxMana:300,mana:300,artUnlocks:{first:true,second:true},
      artTraining:{['aug:'+entry.id]:3}};
    const sim=createFight({hero,room:{canWalk:()=>true},kind:'normal'});
    const step=frames=>{for(let i=0;i<frames;i++){sim.update(1/60);hero.mana=300}};
    step(30);
    if(entry.slot==='basic')for(let k=0;k<6;k++){sim.attackDown();sim.attackUp();step(20)}
    else if(entry.slot==='charge'){sim.attackDown();step(120);sim.attackUp();step(120)}
    else{sim.useSkill(entry.slot==='first'?0:1);step(160)}
  }
});
