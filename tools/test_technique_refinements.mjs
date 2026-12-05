import assert from 'node:assert/strict';
import {test} from 'node:test';
import {weaponDeck} from '../arts.js';
import {createFight} from '../fight.js';
import {chooseGrace,graceOptions} from '../growth.js';
import {chooseClass,newGame,normalizeState} from '../journey.js';
import {equipTechniqueForm,learnTechniqueForm,selectedTechniqueForm,techniqueFormRefinementMax,techniqueFormRefinementRank,
  techniqueForms,techniqueRefinementCard} from '../technique-forms.js';

test('only the equipped form is offered its refinement and each form keeps its own ranks',()=>{
  const state=newGame(),{run}=state;
  run.artUnlocks={first:true,second:true};
  assert(learnTechniqueForm(run,0,'fan-blades'));
  assert(learnTechniqueForm(run,0,'echo-blade'));
  const echoPath=techniqueRefinementCard(run,0).path;
  assert(equipTechniqueForm(run,0,'fan-blades'));
  const fanPath=techniqueRefinementCard(run,0).path;
  assert.notEqual(fanPath,echoPath);
  assert.deepEqual(weaponDeck(run).filter(card=>card.formRefinement).map(card=>card.path),[fanPath]);

  for(const expected of [1,2]){
    run.gracePending=1;
    let reward;
    for(let seed=0;seed<250&&!reward;seed++){
      run.graceSeed=`refinement:${seed}`;
      reward=graceOptions(state).find(card=>card.art?.path===fanPath);
    }
    assert.equal(reward?.art.rank,expected);
    assert(chooseGrace(state,reward.id));
  }
  assert.equal(techniqueRefinementCard(run,0),null);
  assert(equipTechniqueForm(run,0,'echo-blade'));
  assert.equal(techniqueRefinementCard(run,0).rank,1);
  const loaded=normalizeState(structuredClone(state));
  assert.equal(techniqueFormRefinementRank(loaded.run,selectedTechniqueForm(loaded.run,0)),0);
  assert(equipTechniqueForm(loaded.run,0,'fan-blades'));
  assert.equal(techniqueFormRefinementRank(loaded.run,selectedTechniqueForm(loaded.run,0)),2);

  loaded.run.phase='class';
  assert(chooseClass(loaded,'bow'));
  assert.equal(loaded.run.trainingRefundPending,2);
  assert.equal(loaded.run.artTraining[fanPath],undefined);
});

test('each supported technique has two legacy and two new independent refinement paths',()=>{
  const profiles=[
    ['sword',0,'origin',['fan-blades','echo-blade']],
    ['sword',1,'origin',['kindled-wave','kindled-cross']],
    ['sword',0,'crosscut',['reverse-cross','reaching-cross']],
    ['sword',0,'dawn-reprisal',['forked-dawn','standing-dawn']],
    ['sword',1,'watchful-step',['retreating-step','crossing-reply']],
    ['greatsword',0,'fault-hammer',['running-fault','split-fault']],
    ['greatsword',1,'gathering-standard',['ground-standard','repelling-standard']],
    ['bow',0,'crosswind-volley',['fan-crosswind','staggered-crosswind']],
    ['bow',1,'trail-mark',['backstep-mark','rolling-mark']],
    ['scales',0,'forked-verdict',['twin-verdict','bridge-verdict']],
    ['scales',1,'weighing-field',['repulsion-field','wake-field']],
    ['wand',0,'echo-seal',['echo-relay','echo-nova']],
    ['wand',1,'spirit-lantern',['walking-lantern','lance-lantern']],
  ];
  const allPaths=new Set();
  for(const [weapon,slot,id,previousIds] of profiles){
    const forms=techniqueForms({weapon},slot,id);
    assert.equal(forms.length,4,`${weapon} ${id}`);
    assert(forms.every(form=>form.description&&form.artTechnique===id&&form.techniqueSlot===slot));
    for(const previous of previousIds){
      const form=forms.find(choice=>choice.id===previous);
      const path=`refine:${weapon}:${slot}:${id}:${previous}`;
      assert.equal(techniqueFormRefinementRank({artTraining:{[path]:2}},form),2,previous);
    }
    const added=forms.filter(form=>!previousIds.includes(form.id));
    assert.deepEqual(added.map(techniqueFormRefinementMax),[3,3],`${weapon} ${id}`);
    forms.forEach(form=>allPaths.add(form.path));
  }
  assert.equal(allPaths.size,52);
});

test('a new form learns three real draft ranks, persists alongside a legacy form and refunds paid training',()=>{
  const state=newGame(),{run}=state;
  run.artUnlocks={first:true,second:true};
  assert(learnTechniqueForm(run,0,'fan-blades'));
  const legacyPath=techniqueRefinementCard(run,0).path;
  run.artTraining[legacyPath]=2;
  run.artTraining.tempo=1;
  const form=techniqueForms(run,0).find(choice=>!['fan-blades','echo-blade'].includes(choice.id));
  assert(form);

  function claimDraft(match){
    run.gracePending=1;
    let reward;
    for(let seed=0;seed<500&&!reward;seed++){
      run.graceSeed=`new-form-${seed}`;
      reward=graceOptions(state).find(match);
    }
    assert(reward&&chooseGrace(state,reward.id));
    return reward.art;
  }

  const transformation=claimDraft(card=>card.art?.transformation&&card.art.path===form.path);
  assert.equal(transformation.combo,form.combo);
  assert.equal(selectedTechniqueForm(run,0)?.id,form.id);
  const path=techniqueRefinementCard(run,0).path;
  const descriptions=new Set();
  for(const rank of [1,2,3]){
    const card=claimDraft(choice=>choice.art?.path===path);
    assert.equal(card.rank,rank);
    assert.equal(card.maxRank,3);
    assert.equal(card.combo,form.combo);
    assert(card.description);
    descriptions.add(card.description);
    assert.equal(techniqueFormRefinementRank(run,form),rank);
  }
  assert.equal(descriptions.size,3);
  assert.equal(techniqueRefinementCard(run,0),null);
  assert.equal(techniqueFormRefinementRank({artTraining:{[path]:99}},form),3);

  const loaded=normalizeState(JSON.parse(JSON.stringify(state))),reloaded=loaded.run;
  assert.equal(selectedTechniqueForm(reloaded,0)?.id,form.id);
  assert.equal(techniqueFormRefinementRank(reloaded,form),3);
  assert(equipTechniqueForm(reloaded,0,'fan-blades'));
  assert.equal(techniqueFormRefinementRank(reloaded,selectedTechniqueForm(reloaded,0)),2);
  assert.notEqual(techniqueRefinementCard(reloaded,0)?.path,path);
  assert(equipTechniqueForm(reloaded,0,form.id));
  assert.equal(techniqueFormRefinementRank(reloaded,selectedTechniqueForm(reloaded,0)),3);

  reloaded.phase='class';
  assert(chooseClass(loaded,'bow'));
  assert.equal(reloaded.trainingRefundPending,4);
  assert.equal(reloaded.artTraining[form.path],undefined);
  assert.equal(reloaded.artTraining[path],undefined);
  assert.equal(reloaded.artTraining.tempo,1);
});

function fightWithForm(slot,id,rank){
  const hero={x:0,z:0,angle:0,weapon:'sword',hp:200,maxHp:200,maxMana:160,mana:160};
  assert(learnTechniqueForm(hero,slot,id));
  hero.artTraining[techniqueRefinementCard(hero,slot).path]=rank;
  const room={canWalk:()=>true,enemySpawns:[{x:0,z:2}]};
  const fight=createFight({hero,room,kind:'normal'});
  const tick=frames=>{for(let i=0;i<frames;i++)fight.update(1/60)};
  tick(24);
  const enemy=fight.actors.find(actor=>actor!==hero);
  Object.assign(enemy,{x:0,z:slot?1.45:3,hp:900,maxHp:900,anchor:true,ward:false,recover:60,windLeft:0});
  return {hero,fight,tick};
}

test('fan refinement opens the side blades while keeping the center blade on target',()=>{
  const shots=[];
  for(const rank of [0,2]){
    const {fight,tick}=fightWithForm(0,'fan-blades',rank);
    assert(fight.useSkill(0));
    let volley=[];
    for(let frame=0;frame<27&&!volley.length;frame++){
      tick(1);
      volley=fight.fx.filter(effect=>effect.shot&&effect.variant==='fan-blades').sort((a,b)=>a.angle-b.angle);
    }
    assert.equal(volley.length,3);
    shots.push(volley);
  }
  const opening=volley=>volley[2].angle-volley[0].angle;
  assert(Math.abs(opening(shots[1])-opening(shots[0])-.26)<.001);
  assert.equal(shots[0][1].angle,shots[1][1].angle);
});

test('a refined frost wave completes projectile contact without breaking combat',()=>{
  const {hero,fight,tick}=fightWithForm(1,'kindled-wave',2);
  hero.artTraining['second-frost']=1;
  const target=fight.actors.find(actor=>actor!==hero);
  target.z=7.8;
  fight.actors.filter(actor=>actor!==hero&&actor!==target).forEach((actor,index)=>
    Object.assign(actor,{x:20+index,z:22,anchor:true,recover:60,windLeft:0}));
  assert(fight.useSkill(1));
  tick(25);
  assert(fight.restoreAttackCharge({weapon:'sword',strike:3,progress:1}));
  fight.attackUp();
  tick(28);
  assert(fight.fx.some(effect=>effect.shot&&effect.variant==='kindled-wave'));
  tick(50);
  assert(target.hp<900&&target.chill>0,'the following wave contacts and chills beyond the main sweep');
});
