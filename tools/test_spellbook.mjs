import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseClass,newGame,normalizeState} from '../journey.js';
import {spellKeys,spellRoles,elementIds,hasSpells,spellAt,draftElements,chooseSpell} from '../spellbook.js';
import {graceOptions,chooseGrace,retireMageTechniques,growthHero} from '../growth.js';
import {weaponDeck,artReference,applyTrainingCard} from '../arts.js';
import {combatLoadout} from '../combat-builds.js';
import {createFight} from '../fight.js';
import {castSkill} from './skill-harness.js';

function promoted(){
  const state=newGame();
  state.run.phase='class';
  state.run.clearedChurches=['ephesus','smyrna','sardis'];
  assert(chooseClass(state,'scales'));
  return state;
}
const spells=[{element:'light',role:0},{element:'water',role:1},{element:'poison',role:2}];
test('mage draft survives reloads, excludes owned elements and grants three independent spell tracks',()=>{
  const state=promoted(),run=state.run;
  retireMageTechniques(run);
  for(const [i,key] of spellKeys.entries()){
    const hand=draftElements(run,()=>0);
    assert.equal(hand.length,3);
    assert.equal(new Set(hand).size,3);
    assert.deepEqual(draftElements(normalizeState(structuredClone(state)).run,()=>.9),hand);
    assert(!run.spells.some(pick=>hand.includes(pick.element)));
    assert(!chooseSpell(run,hand[0],3));
    assert(chooseSpell(run,hand[0],i));
    assert.equal(spellAt(run,i).style,spellRoles[i],key);
  }
  assert(!chooseSpell(run,'fire',0));
  assert(hasSpells(run));
  assert.deepEqual(growthHero(state).spells,run.spells);
  const cards=weaponDeck(run).filter(c=>c.mastery);
  assert.equal(cards.length,3);
  for(const card of cards)applyTrainingCard(run,card);
  assert.deepEqual(artReference(normalizeState(structuredClone(state)).run).skills.map(s=>s.rank),[1,1,1]);
  run.gracePending=1;
  let trained=false;
  for(let i=0;i<100;i++){
    run.graceRoll=i;
    const offers=graceOptions(state);
    assert(!offers.some(c=>c.art?.technique));
    const card=offers.find(c=>c.art?.path==='mastery:scales:2');
    if(card&&!trained){
      assert(chooseGrace(state,card.id));trained=true;run.gracePending=1;
    }
  }
  assert(trained);
  assert.equal(run.artTraining['mastery:scales:2'],2);
});

test('a returning mage keeps mastery and trades retired discoveries for one draft each',()=>{
  const {run}=promoted();
  run.graces=['technique-0-thunderfall','art-mastery:scales:0'];
  run.artTraining={'mastery:scales:0':1};
  retireMageTechniques(run);
  draftElements(run);
  retireMageTechniques(run);
  assert.equal(run.trainingRefundPending,1);
  assert.equal(run.artTraining['mastery:scales:0'],1);
  assert.deepEqual(run.graces,['art-mastery:scales:0']);
});

test('all nine elements × three roles work in the new slot at every mastery stage',()=>{
  for(const element of elementIds)for(const [role] of spellRoles.entries()){
    const picks=elementIds.filter(id=>id!==element).slice(0,2).map(id=>({element:id,role}));
    picks.push({element,role});
    for(let rank=0;rank<=4;rank++){
      const result=castSkill('scales',2,'origin',{rank,frames:110,foes:[[0,2],[1,3]],extra:{spells:picks}});
      assert(result.cast&&result.dealt>0&&result.cooldown>0,element+' '+role+' '+rank);
      assert.equal(combatLoadout(result.hero).artNames.length,3);
      assert(Number.isFinite(result.hero.mana));
    }
  }
});

test('three spells link in arbitrary order, with separate cooldowns and no third mount art',()=>{
  const hero={weapon:'scales',x:0,z:0,hp:500,maxHp:500,mana:150,maxMana:150,spells,skillRefund:.25,mountUnlocked:true,mountCharge:100};
  const fight=createFight({hero,room:{canWalk:()=>true},kind:'normal'});
  const step=n=>{for(let i=0;i<n;i++)fight.update(1/60)};
  step(30);
  for(const slot of [2,0,1]){
    assert(fight.useSkill(slot));
    step(26);
    assert(!fight.useSkill(slot));
  }
  const hud=fight.hud();
  assert(hud.skillCooldowns.every(n=>n>0));
  assert.match(hud.linkHint,/삼중주 · 독 › 빛 › 물/);
  assert(fight.activateMount());
  assert.equal(fight.hud().skillNames.length,2);
  assert(!fight.useSkill(2));
});
