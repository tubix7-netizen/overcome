import assert from 'node:assert/strict';
import {test} from 'node:test';
import {artName,isWeaponTraining,weaponDeck} from '../arts.js';
import {createFight} from '../fight.js';
import {chooseGrace,graceOptions,grantBossGrace} from '../growth.js';
import {chooseClass,newGame,normalizeState} from '../journey.js';
import {learnTechniqueForm} from '../technique-forms.js';
import {equipTechnique,unlockTechnique} from '../techniques.js';
import {utilityMechanicInfo,utilityMechanicRank} from '../utility-mechanics.js';

const pathFor=weapon=>'utility-mechanic:'+weapon;
const mechanicCards=run=>weaponDeck(run).filter(card=>card.utilityMechanic);
const sources={sword:'pilgrim-guard',greatsword:'iron-stance',bow:'feather-step',scales:'grounding',wand:'attendant'};

test('only the equipped, unlocked original utility offers its weapon mechanic ranks',()=>{
  for(const [weapon,alternate] of Object.entries(sources)){
    const {run}=newGame(),path=pathFor(weapon);
    run.weapon=weapon;
    run.artUnlocks={first:true,second:false};
    assert.equal(utilityMechanicRank(run),0);
    assert.deepEqual(mechanicCards(run),[]);
    run.artUnlocks.second=true;
    const [first]=mechanicCards(run);
    assert(first&&first.description&&first.before&&first.after);
    assert.deepEqual([first.path,first.target,first.techniqueSlot,first.artTechnique,first.rank,first.maxRank],
      [path,'second',1,'origin',1,2]);
    assert.equal(first.targetLabel,artName(run,1));
    assert(isWeaponTraining(path));
    run.artTraining={[path]:1};
    const [second,...remaining]=mechanicCards(run);
    assert.deepEqual(remaining,[]);
    assert.equal(utilityMechanicRank(run),1);
    assert.equal(second.rank,2);
    assert.equal(second.before,first.after);
    assert(unlockTechnique(run,1,alternate)&&equipTechnique(run,1,alternate));
    assert.equal(utilityMechanicInfo(run),null);
    assert.equal(utilityMechanicInfo(run,alternate),null);
    assert.equal(utilityMechanicInfo(run,'origin').ranks[1].name,second.name);
    assert.deepEqual(mechanicCards(run),[]);
    assert(equipTechnique(run,1,'origin'));
    assert.equal(mechanicCards(run)[0].rank,2);
    run.artTraining[path]=2;
    assert.equal(utilityMechanicRank(run),2);
    assert.deepEqual(mechanicCards(run),[]);
  }
});

test('regular and boss drafts award the two utility ranks, separately from form refinements',()=>{
  const state=newGame(),{run}=state,path=pathFor('sword');
  run.artUnlocks={first:true,second:true};
  assert(learnTechniqueForm(run,1,'kindled-wave'));
  const deck=weaponDeck(run);
  assert(deck.some(card=>card.formRefinement&&card.path!==path));
  assert(deck.some(card=>card.utilityMechanic&&card.path===path));
  // Boss drafts reserve their third slot for undiscovered linked techniques first.
  assert(unlockTechnique(run,0,'dawn-reprisal')&&unlockTechnique(run,1,'watchful-step'));
  run.gracePending=1;
  for(const [source,rank] of [['regular',1],['boss',2]]){
    if(source==='boss')grantBossGrace(run);
    let choice;
    for(let seed=0;seed<500&&!choice;seed++){
      run.graceSeed=source+seed;
      choice=graceOptions(state).find(card=>card.art?.path===path);
    }
    assert.equal(choice?.art.rank,rank,source+' grace draft');
    assert(chooseGrace(state,choice.id));
    assert.equal(utilityMechanicRank(run),rank);
    assert(!run.bossGracePending&&!run.gracePending);
  }
  assert.equal(run.graces.filter(id=>id==='art-'+path).length,2);
  assert.deepEqual(mechanicCards(run),[]);

  run.artTraining.tempo=2;
  run.artTraining[pathFor('wand')]=1;
  run.phase='class';
  const loaded=normalizeState(JSON.parse(JSON.stringify(state)));
  assert(loaded);
  assert.equal(utilityMechanicRank(loaded.run),2,'The paid sword ranks survive reload');
  assert(chooseClass(loaded,'wand'));
  assert.equal(loaded.run.trainingRefundPending,2);
  assert.equal(loaded.run.gracePending,2);
  assert.equal(loaded.run.artTraining[path],undefined);
  assert.equal(loaded.run.artTraining.tempo,2);
  assert.equal(utilityMechanicRank(loaded.run),1,'Other weapon progress does not get refunded');
  assert(loaded.run.artUnlocks.first&&loaded.run.artUnlocks.second);
  assert(!loaded.run.graces.includes('art-'+path));

  const legacy=newGame();
  legacy.run.artTraining={second:3,tempo:1};
  legacy.run.artUnlocks={first:true,second:true};
  const {run:old}=normalizeState(JSON.parse(JSON.stringify(legacy)));
  assert.equal(utilityMechanicRank(old),0);
  assert.deepEqual(old.artTraining,{second:3,tempo:1});
  assert.equal(mechanicCards(old)[0].rank,1);
});

function scalesFight(rank,alternate){
  const hero={x:0,z:0,angle:0,weapon:'scales',hp:140,maxHp:140,mana:140,maxMana:140,
    artUnlocks:{first:true,second:true},artTraining:{[pathFor('scales')]:rank}};
  if(alternate)assert(unlockTechnique(hero,1,alternate)&&equipTechnique(hero,1,alternate));
  const room={canWalk:()=>true,enemySpawns:[{x:0,z:6},{x:6,z:0}]};
  const fight=createFight({hero,room,kind:'normal'});
  const tick=count=>{for(let i=0;i<count;i++)fight.update(1/60)};
  tick(25);
  const enemies=fight.actors.filter(actor=>actor!==hero&&!actor.ally);
  enemies.forEach((enemy,index)=>Object.assign(enemy,{x:20+index,z:24,hp:600,maxHp:600,anchor:true,
    speed:0,ward:false,recover:60,windLeft:0,vx:0,vz:0,hurtRadius:.24}));
  assert(fight.useSkill(1));
  tick(28);
  assert(fight.hud().utilityTime>0);
  const [front,right]=enemies;
  Object.assign(front,{x:0,z:1.95});
  Object.assign(right,{x:1.95,z:0});
  function fireAt(x,z,tier=0){
    fight.move(x,z);
    if(tier)assert(fight.restoreAttackCharge({weapon:'scales',strike:1,progress:.66}));
    else assert(fight.attackDown());
    assert.equal(fight.hud().charge,tier);
    assert(fight.attackUp());
    fight.move(0,0);
    tick(28);
  }
  const lightning=()=>fight.fx.filter(effect=>effect.type==='shock'&&effect.technique==='plumb-line');
  return {hero,fight,tick,front,right,fireAt,lightning};
}

test('Plumb Line tracks only real hits and branches at the learned rank',()=>{
  for(const rank of [0,1,2]){
    const {hero,fight,tick,front,right,fireAt,lightning}=scalesFight(rank);
    const field=hero.utility;
    fireAt(0,1);
    assert(front.hp<600&&field.plumbMarks.has(front));
    assert(!lightning().length);
    fireAt(1,0);
    assert(right.hp<600);
    assert.equal(field.plumbMarks.has(right),rank===2);
    const sideHp=right.hp;
    fireAt(0,1,2);
    assert.equal(field.plumbSpent,rank>0);
    if(rank===0){
      Object.assign(right,{x:20,z:24});
      assert(fight.useSkill(0));
      tick(9);
      assert(field.plumbSpent,'An attack art spends the basic mark');
    }
    assert.equal(lightning().length,rank===2?2:1);
    assert.equal(right.hp<sideHp,rank===2,'Only the trained dual mark damages the side target');
    assert.equal(field.plumbMarks.size,0);
    tick(25);
    fireAt(0,1);
    assert.equal(field.plumbMarks.size,0,'A spent field cannot mark again');
  }
});

test('outside hits and alternate Scales utilities do not produce Plumb Line marks',()=>{
  const base=scalesFight(2);
  base.front.z=4.5;
  base.fireAt(0,1);
  assert(base.front.hp<600);
  assert.equal(base.hero.utility.plumbMarks.size,0);
  const alternate=scalesFight(2,'grounding');
  alternate.fireAt(0,1);
  assert(alternate.front.hp<600);
  assert.equal(alternate.hero.utility.plumbMarks,undefined);
  assert.equal(alternate.lightning().length,0);
});
