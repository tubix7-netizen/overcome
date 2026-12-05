// Run with node tools/test_pilgrimage.mjs. Encounters use the same fixed-step combat as the game.
import assert from 'node:assert/strict';
import {churchBlessings,availableAreas,setPilgrim,newGame,startChurch,visitRoom,claimPromise,chooseClass,rewardOptions,normalizeState,abandonChurch,saveSlot,loadSlot,clearRoom,setVow,setTribulation,die} from '../journey.js';
import {createFight} from '../fight.js';
import {fieldWaves} from '../field-enemies.js';
import {makeWorld} from '../world.js';
import {restoreProphecy,writeProphecy} from '../prophecy.js';
import {grantBossGrace,grantShards,graceOptions,chooseGrace,prepareGraceLot,rerollGrace,consumePotion,growthHero,swordTrainingRefund} from '../growth.js';
import {artReference,weaponDeck,weaponAspects,chooseAspect,artUnlocked,elementalTraining,isWeaponTraining} from '../arts.js';
import {availableTechniqueChoices,discoverableTechniques,equipTechnique,openingTechniques,selectedTechnique,techniqueChoices,
  techniqueOwned,techniquePair} from '../techniques.js';
import {techniqueTraining,techniqueTrainingEffects} from '../technique-training.js';
import {earnLoot,claimLoot,compareGear,equipItem,salvageGear,reforgeGear} from '../equipment.js';
import {relics,legends,hasRelicChest,stockRelicChest,claimRelicChest,claimScriptureChapter,preferredScriptures,scriptureBonuses} from '../treasures.js';
const arena={canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:4},{x:3,z:4}]};
const tick=(sim,frames)=>{for(let i=0;i<frames;i++)sim.update(1/60)};
const pilgrim=(extra={})=>({x:0,z:0,weapon:'sword',...extra});
// One base charge; the upgrade and eagle wings each add one.
for(const [upgrade,wings,total] of [[false,false,1],[false,true,2],[true,false,2],[true,true,3]]){
  const game=newGame();
  if(upgrade)game.upgrades.dash=1;
  const hero=pilgrim({...growthHero(game),wings}),sim=createFight({hero,room:arena});
  assert.equal(sim.hud().dashCharges,total);
  for(let i=0;i<total;i++){sim.mobilityDown();tick(sim,8);sim.mobilityUp()}
  assert.equal(sim.hud().dashCharges,0);tick(sim,48);assert(sim.hud().dashCharges>0);
}
const s=newGame();
startChurch(s,'ephesus',()=>.3);
const room=s.run.map.rooms.find(q=>q.kind==='normal');
s.run.map.current=room.id;s.run.phase='combat';
const hero=pilgrim({hp:10000,maxHp:10000,attackBonus:120,weapon:'scales'});
const drops=[],hit=[],sim=createFight({hero,room:arena,kind:'normal',onKill:e=>drops.push({key:e.rewardKey,value:e.role==='wisp'?1:3}),onHit:e=>hit.push(e)});
let cap=0;
for(let i=0;i<60*110&&sim.locked;i++){
  const targets=sim.actors.filter(a=>a!==hero&&a.hp>0);cap=Math.max(cap,targets.length);
  if(targets.length){
    if(i%15===0){sim.attackDown();sim.attackUp()}
    sim.useSkill(0);sim.useSkill(1);
  }
  tick(sim,1);
}
assert(!sim.locked);assert.equal(sim.hud().waves,3);assert(cap<=18);
assert.equal(drops.length,30);assert.equal(new Set(drops.map(d=>d.key)).size,30);
grantShards(s,room,drops);const level=s.run.level,xp=s.run.xp;
grantShards(s,room,drops);assert.equal(s.run.level,level);assert.equal(s.run.xp,xp);
saveSlot(1,s);const resumed=loadSlot(1);
grantShards(resumed,resumed.run.map.rooms.find(q=>q.id===room.id),drops);
assert.equal(resumed.run.kills,30);
assert(abandonChurch(resumed));assert.equal(resumed.run.kills||0,0);
assert(startChurch(resumed,'ephesus',()=>.3));assert.notEqual(resumed.run.map.seed,s.run.map.seed);
assert(hit.some(h=>h.who==='enemy'));
const included=new Set();
let fruitDrafts=0;
for(let i=0;i<150;i++){
  const draft=newGame();draft.run.gracePending=1;draft.run.graceRoll=i;
  draft.run.artUnlocks={first:true,second:true};
  const options=graceOptions(draft);
  assert.equal(new Set(options.map(c=>c.id)).size,3);
  if(options.some(o=>o.fruit))fruitDrafts++;
  const skill=options.find(o=>o.art?.mastery);
  assert(skill&&chooseGrace(draft,skill.id));
  assert.equal(draft.run.artTraining[skill.art.path],1);
  included.add(skill.art.path);
}
assert.deepEqual(included,new Set(['mastery:sword:0','mastery:sword:1']));
assert(fruitDrafts>0);
assert(!weaponDeck({weapon:'sword',artTraining:{first:4,rune0:5}}).some(c=>['first','rune0'].includes(c.path)));
const sealed=newGame();
sealed.run.gracePending=1;sealed.run.level=2;
assert(!artUnlocked(sealed.run,0)&&!artUnlocked(sealed.run,1));
assert(weaponDeck(sealed.run).every(card=>!['first','second'].includes(card.target)));
const lockedFight=createFight({hero:pilgrim(growthHero(sealed)),room:arena});
assert(!lockedFight.useSkill(0)&&!lockedFight.useSkill(1));
for(let seed=0;seed<60;seed++){
  sealed.run.graceSeed='sealed-'+seed;
  assert(!graceOptions(sealed).some(card=>card.target==='first'||card.target==='second'));
}
const unlock=graceOptions(sealed);
assert.equal(unlock.length,3);
assert.equal(unlock[0].id,'art-unlock-first');
assert(chooseGrace(sealed,unlock[0].id));
assert(artUnlocked(sealed.run,0)&&!artUnlocked(sealed.run,1));
assert(!weaponDeck(sealed.run).some(card=>card.target==='second'));
sealed.run.gracePending=1;
assert(!graceOptions(sealed).some(card=>card.art?.path==='unlock-second'));
sealed.run.level=3;
assert(!graceOptions(sealed).some(card=>card.art?.path==='unlock-second'));
assert(!chooseGrace(sealed,'art-unlock-second')&&!artUnlocked(sealed.run,1));
const legacySeal=JSON.parse(JSON.stringify(sealed));
delete legacySeal.run.artUnlocks;
assert(artUnlocked(normalizeState(legacySeal).run,0)&&artUnlocked(normalizeState(legacySeal).run,1));

for(const technique of openingTechniques()){
  const id='opening-'+technique.id;
  let opening=newGame();
  assert(startChurch(opening,'ephesus',()=>.3));
  const firstRoom=opening.run.map.rooms.find(room=>room.id===0).neighbors[0];
  assert(visitRoom(opening,firstRoom));
  assert.deepEqual(graceOptions(opening),[]);
  assert(clearRoom(opening,80));
  assert.equal(opening.run.level,1);
  assert.equal(opening.run.gracePending,0);
  assert(!clearRoom(opening,80));
  saveSlot(2,opening);
  opening=loadSlot(2);
  assert.deepEqual(graceOptions(opening).map(card=>card.id),['opening-origin','opening-crosscut']);
  opening.run.gracePending=3;
  opening.run.bossGracePending=1;
  opening.run.trainingRefundPending=1;
  opening.run.rerolls=1;
  const pending=writeProphecy(opening);
  assert(pending);
  assert(!rerollGrace(opening));
  assert(chooseGrace(opening,id));
  assert.equal(opening.run.gracePending,3,'the first room reward is independent of other drafts');
  assert.equal(opening.run.bossGracePending,1);
  assert.equal(opening.run.trainingRefundPending,1);
  assert.equal(opening.run.rerolls,1);
  assert(!chooseGrace(opening,id));
  const chosen=writeProphecy(opening);
  assert(chosen&&restoreProphecy(opening,pending.id));
  assert(graceOptions(opening).some(card=>card.id===id));
  assert(restoreProphecy(opening,chosen.id));
  assert(!chooseGrace(opening,id));
  assert(artUnlocked(opening.run,0),'either opening choice unlocks the attack art');
  assert(!artUnlocked(opening.run,1));
  assert.equal(selectedTechnique(opening.run,0).id,technique.id);
  assert(techniqueOwned(opening.run,0,technique.id));
  const alternative=techniqueChoices('sword',0).find(entry=>entry!==technique);
  assert(!techniqueOwned(opening.run,0,alternative.id));
  assert(!equipTechnique(opening.run,0,alternative.id));
  const fight=createFight({hero:pilgrim(growthHero(opening)),room:arena});
  assert(fight.useSkill(0));
  assert(!fight.useSkill(1));
  tick(fight,24);
  assert(fight.hud().skillCooldowns[0]>0);
  opening.run.map.current=opening.run.map.rooms.find(room=>room.kind==='normal'&&!room.cleared).id;
  opening.run.phase='combat';
  assert(clearRoom(opening,80));
  assert(graceOptions(opening).every(card=>!card.openingTechnique));
  assert(!artUnlocked(opening.run,1));
  opening.run.map.current=opening.run.map.sealRoomId;
  opening.run.phase='combat';
  assert(clearRoom(opening,80));
  assert(artUnlocked(opening.run,0)&&!artUnlocked(opening.run,1));
  assert(graceOptions(opening).every(card=>!card.openingTechnique));
}

const acquired=newGame();
acquired.run.rerolls=0;
Object.assign(acquired.run,{phase:'class',gracePending:9,firstRoomGracePending:true,artUnlocks:{first:true,second:true}});
assert(chooseClass(acquired,'bow'));
assert(!acquired.run.firstRoomGracePending);
assert.equal(techniqueChoices('bow',0).length,4);
assert.equal(techniqueChoices('bow',1).length,5);
assert.deepEqual([0,1].map(slot=>availableTechniqueChoices(acquired.run,slot).length),[3,3]);
assert.deepEqual([0,1].map(slot=>selectedTechnique(acquired.run,slot).id),['origin','origin']);
assert(!equipTechnique(acquired.run,0,'needle'));
assert(prepareGraceLot(acquired.run));
assert.equal(acquired.run.rerolls,1);
assert(rerollGrace(acquired));
assert(!prepareGraceLot(acquired.run));
assert(!rerollGrace(acquired));
saveSlot(2,acquired);
const resumedArt=loadSlot(2);
assert(!prepareGraceLot(resumedArt.run),'reloading the same choices does not award another lot');
const bowDiscoveries=discoverableTechniques(resumedArt.run,0).length+discoverableTechniques(resumedArt.run,1).length-2;
for(let i=0;i<bowDiscoveries;i++){
  const reward=graceOptions(resumedArt).find(choice=>choice.art?.technique);
  assert(reward&&chooseGrace(resumedArt,reward.id));
  assert(techniqueOwned(resumedArt.run,reward.art.techniqueSlot,reward.art.technique.id));
  assert.equal(selectedTechnique(resumedArt.run,reward.art.techniqueSlot).id,'origin','learning an alternative keeps the equipped technique');
  assert(prepareGraceLot(resumedArt.run));
  assert.equal(resumedArt.run.rerolls,1,'an unused lot does not accumulate');
}
assert(!graceOptions(resumedArt).some(choice=>choice.art?.technique));
assert(equipTechnique(resumedArt.run,0,'needle'));
saveSlot(2,resumedArt);
assert.equal(selectedTechnique(loadSlot(2).run,0).id,'needle');
const legacyBow=normalizeState({...resumedArt,run:{...resumedArt.run,techniques:{first:'skyfall'},learnedTechniques:['skyfall']}});
assert.equal(selectedTechnique(legacyBow.run,0).id,'skyfall');
assert(availableTechniqueChoices(legacyBow.run,0).some(({id})=>id==='skyfall'));
assert(!discoverableTechniques(legacyBow.run,0).some(({id})=>id==='skyfall'));

for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const study=newGame(),run=study.run;
  Object.assign(run,{weapon,artUnlocks:{first:true,second:true},bossGracePending:2,gracePending:2});
  const pair=techniquePair(weapon);
  let firstSlot;
  for(let i=0;i<2;i++){
    const options=graceOptions(study),card=options.find(({art})=>art?.technique)?.art;
    assert.equal(options.length,3);
    assert(options.some(({art})=>art?.major));
    assert(card&&card.technique.id===pair[card.techniqueSlot]);
    if(i===0)firstSlot=card.techniqueSlot;
    else assert(card.techniqueSlot!==firstSlot&&card.completesPair);
    assert(chooseGrace(study,card.path));
    assert(equipTechnique(run,card.techniqueSlot,card.technique.id));
  }
  assert.deepEqual([0,1].map(slot=>selectedTechnique(run,slot).id),pair);
}

const returning=newGame();
assert(startChurch(returning,'ephesus',()=>.3));
returning.run.battleWins=1; // Prior optional combat without a normal-room clear.
returning.run.artUnlocks.first=true;
assert(visitRoom(returning,returning.run.map.rooms.find(room=>room.id===0).neighbors[0]));
assert(clearRoom(returning,80));
assert(chooseGrace(returning,'opening-crosscut'));
assert(techniqueOwned(returning.run,0,'origin')&&techniqueOwned(returning.run,0,'crosscut'));
assert(!artUnlocked(returning.run,1));

const legacyOpening=newGame();
assert(startChurch(legacyOpening,'ephesus',()=>.3));
const clearedBeforePatch=legacyOpening.run.map.rooms.find(room=>room.kind==='normal');
clearedBeforePatch.cleared=clearedBeforePatch.growthClaimed=true;
legacyOpening.run.battleWins=1;
legacyOpening.run.map.current=legacyOpening.run.map.rooms.find(room=>room.kind==='normal'&&!room.cleared).id;
legacyOpening.run.phase='combat';
assert(clearRoom(legacyOpening,80));
assert(chooseGrace(legacyOpening,'opening-origin'));
assert(artUnlocked(legacyOpening.run,0));

const legacyAtSeal=newGame();
assert(startChurch(legacyAtSeal,'ephesus',()=>.3));
legacyAtSeal.run.map.current=legacyAtSeal.run.map.sealRoomId;
legacyAtSeal.run.phase='combat';
assert(clearRoom(legacyAtSeal,80));
assert(artUnlocked(legacyAtSeal.run,0)&&!artUnlocked(legacyAtSeal.run,1));

// Only the first Basic combat teaches deflection. Its smaller formation has
// stable reward keys when a player closes the game in the middle of the room.
{
  const enterFirst=(difficulty='normal',progress=false)=>{
    const state=newGame();state.difficulty=difficulty;
    assert(startChurch(state,'ephesus',()=>.3));
    const map=state.run.map,id=map.rooms.find(q=>q.kind==='entry').neighbors[0];
    const room=map.rooms.find(q=>q.id===id);
    if(progress)room.shardClaims=['0/1'];
    assert(visitRoom(state,id));
    return {state,room};
  };
  const {state,room}=enterFirst();
  assert.equal(room.openingDrill,true);
  saveSlot(3,state);
  const resumed=loadSlot(3);
  assert(visitRoom(resumed,room.id));
  const replay=resumed.run.map.rooms.find(q=>q.id===room.id);
  assert.equal(replay.openingDrill,true);
  assert.equal(enterFirst('hard').room.openingDrill,undefined);
  assert.equal(enterFirst('truth').room.openingDrill,undefined);
  assert.equal(enterFirst('normal',true).room.openingDrill,undefined,'existing fight keeps its reward keys');
  assert(clearRoom(state,80));
  assert(visitRoom(state,0));
  const second=state.run.map.rooms.find(q=>q.kind==='entry').neighbors.find(id=>id!==room.id);
  assert(visitRoom(state,second));
  assert.equal(state.run.map.rooms.find(q=>q.id===second).openingDrill,undefined);

  const withoutPublican=plan=>plan.filter(role=>role!=='publican');
  for(let seed=0;seed<200;seed++){
    const room={id:1,layoutSeed:seed},drill={...room,openingDrill:true};
    const normal=fieldWaves(room,'ephesus','normal',0,'normal'),opening=fieldWaves(drill,'ephesus','normal',0,'normal');
    assert.deepEqual(opening[0],['opening_archer','shade','shade']);
    assert.deepEqual(opening.slice(1).map(withoutPublican),normal.slice(1).map(withoutPublican));
    assert.equal(opening.at(-1).champion,normal.at(-1).champion);
    assert.equal(opening.flat().includes('publican'),normal.flat().includes('publican'));
    assert.deepEqual(fieldWaves(drill,'ephesus','normal',0,'hard'),fieldWaves(room,'ephesus','normal',0,'hard'));
  }

  const hero=pilgrim(),cues=[],hits=[];
  const fight=createFight({hero,room:{...arena,id:1,openingDrill:true,enemySpawns:[{x:0,z:7.8},{x:-6,z:3},{x:6,z:3}]},
    kind:'normal',onCue:event=>cues.push(event),onHit:event=>hits.push(event)});
  tick(fight,23);
  assert.deepEqual(fight.actors.filter(a=>a!==hero).map(a=>a.role),['opening_archer','shade','shade']);
  // Keep the melee actors out of the return lane so the entire bolt trip can be measured.
  for(const a of fight.actors.filter(a=>a.role==='shade'))a.anchor=true;
  let previous,reflected=false;
  for(let frame=0;frame<320&&!reflected;frame++){
    const shots=fight.fx.filter(effect=>effect.shot&&effect.side==='enemy');
    assert(shots.length<=1);
    const bolt=shots[0];
    if(bolt){
      if(previous)assert(Math.hypot(previous.x-bolt.x,previous.z-bolt.z)*60<4.2);
      previous=bolt;
      if(Math.hypot(bolt.x-hero.x,bolt.z-hero.z)<2.30){
        fight.move(bolt.x-hero.x,bolt.z-hero.z);fight.mobilityDown();fight.mobilityUp();fight.move(0,0);
        tick(fight,72);reflected=cues.some(cue=>cue.kind==='parry');break;
      }
    }
    tick(fight,1);
  }
  assert(reflected&&hits.some(event=>event.kind==='deflect'&&event.killed));
  assert.equal(hero.hp,hero.maxHp);
}

const elements=newGame();
delete elements.run.artUnlocks;
elements.run.artTraining={first:1,'first-fire':2,'second-light':4};
elements.run.gracePending=1;
const offer=(key)=>{
  for(let i=0;i<250;i++){
    elements.run.graceRoll=i;
    const card=graceOptions(elements).find(card=>card.id==='art-'+key);
    if(card)return card;
  }
  assert.fail('Missing element: '+key);
};
let frostCard=offer('first-frost');
assert.equal(frostCard.art.rank,3);
assert(frostCard.art.switchLabel.includes('2단계 승계'));
assert.equal(frostCard.art.after,'2.86m · 2.4초');
assert(chooseGrace(elements,frostCard.id));
assert.equal(elements.run.artTraining['first-fire'],undefined);
assert.deepEqual(elementalTraining(elements.run,0),{element:'frost',rank:3});
assert.deepEqual(elementalTraining(elements.run,1),{element:'light',rank:4});
elements.run.artTraining['first-frost']=5;
elements.run.gracePending=1;
assert(!weaponDeck(elements.run).some(card=>card.path==='first-frost'));
const lightCard=offer('first-light');
assert.equal(lightCard.art.rank,5);
assert.equal(lightCard.art.after,'7명');
assert(chooseGrace(elements,lightCard.id));
assert.deepEqual(elementalTraining(normalizeState(JSON.parse(JSON.stringify(elements))).run,0),{element:'light',rank:5});

// Attack and utility retain independent ranks, and each paid choice returns on promotion.
let horseChoice=newGame();
horseChoice.run.artUnlocks={first:true,second:true};
for(const [slot,rank] of [[0,1],[1,1],[0,2]]){
  const path='mastery:sword:'+slot;
  horseChoice.run.gracePending=1;
  let selected=null;
  for(let roll=0;roll<250&&!selected;roll++){
    horseChoice.run.graceRoll=roll;
    selected=graceOptions(horseChoice).find(choice=>choice.art?.path===path);
  }
  assert.equal(selected?.art.rank,rank);
  assert(chooseGrace(horseChoice,selected.id));
}
assert.deepEqual([0,1].map(slot=>techniqueTraining(horseChoice.run,slot).rank),[2,1]);
assert.equal(techniqueTrainingEffects(horseChoice.run,0,'origin').range,1.7);
assert.equal(techniqueTrainingEffects(horseChoice.run,0,'crosscut').radius,.34);
assert.equal(techniqueTrainingEffects(horseChoice.run,1,'origin').duration,.45);
assert.deepEqual(artReference(horseChoice.run).skills.map(skill=>skill.training.rank),[2,1]);
horseChoice.run.phase='class';
horseChoice.run.clearedChurches=['ephesus','smyrna'];
grantBossGrace(horseChoice.run);
assert.equal(swordTrainingRefund(horseChoice.run),3);
assert(!chooseClass(horseChoice,'sword'));
assert(chooseClass(horseChoice,'wand'));
assert(!chooseClass(horseChoice,'bow'));
assert.deepEqual(horseChoice.run.artTraining,{});
assert(artUnlocked(horseChoice.run,0)&&artUnlocked(horseChoice.run,1));
assert.equal(horseChoice.run.gracePending,4);
assert.equal(horseChoice.run.trainingRefundPending,3);
for(let remaining=3;remaining>0;remaining--){
  const options=graceOptions(horseChoice);
  assert.equal(options.length,3);
  assert(options.every(choice=>isWeaponTraining(choice.art.path)));
  assert(options.some(choice=>choice.art.target==='first')&&options.some(choice=>choice.art.target==='second'));
  assert(chooseGrace(horseChoice,options[0].id));
  saveSlot(3,horseChoice);
  horseChoice=loadSlot(3);
  assert.equal(horseChoice.run.trainingRefundPending,remaining-1);
  assert.equal(horseChoice.run.bossGracePending,1);
  assert.equal(horseChoice.run.gracePending,remaining);
}
assert.equal(Object.values(horseChoice.run.artTraining).reduce((sum,rank)=>sum+rank,0),3);

// Repeated element switches count even at the rank cap. An oil rank and common cards carry over.
const pastSword=newGame();
Object.assign(pastSword.run,{phase:'class',artTraining:{'second-light':5,rune1:3,haven:1,tempo:2,focus:1},
  graces:[...Array(5).fill('art-second-fire'),'art-second-frost','art-second-light','art-rune1','art-rune1',
    'art-haven','art-tempo','art-tempo','art-focus','art-unlock-first','art-unlock-second','faith']});
assert.equal(swordTrainingRefund(pastSword.run),10);
assert(chooseClass(pastSword,'bow'));
assert.equal(pastSword.run.trainingRefundPending,10);
assert.deepEqual(pastSword.run.artTraining,{rune1:1,tempo:2,focus:1});
assert.deepEqual(pastSword.run.graces,['art-tempo','art-tempo','art-focus','art-unlock-first','art-unlock-second','faith']);

let levels=[];
const specialCounts=[0,0,0,0],specialKinds=new Map();
const detours=['rest','treasure','event','waterworks','ordeal'];
for(let i=1;i<=250;i++){
  const game=newGame();startChurch(game,'ephesus',()=>i/251);
  const r=game.run,m=r.map,by=new Map(m.rooms.map(q=>[q.id,q]));
  for(const kind of ['shop','workshop'])assert.equal(m.rooms.filter(q=>q.kind===kind).length,1);
  const special=m.rooms.filter(q=>detours.includes(q.kind));
  assert(special.length>=1&&special.length<=3);
  specialCounts[special.length]++;
  for(const {kind} of special)specialKinds.set(kind,(specialKinds.get(kind)||0)+1);
  const path=(start,goal,blocked=[])=>{
    const queue=[[start]],seen=new Set([start,...blocked]);
    for(const trail of queue){
      if(trail.at(-1)===goal)return trail;
      for(const id of by.get(trail.at(-1)).neighbors)if(!seen.has(id)){seen.add(id);queue.push([...trail,id])}
    }
  };
  for(const q of m.rooms)assert(q.neighbors.every(id=>by.get(id).shapeIndex!==q.shapeIndex));
  const opening=by.get(0).neighbors;
  assert.equal(opening.length,2);
  assert.notEqual(by.get(opening[0]).doorReward,by.get(opening[1]).doorReward);
  for(const first of opening)assert(path(first,m.sealRoomId,[0,15]));
  const route=new Set([...path(0,m.sealRoomId),...path(m.sealRoomId,15)]);
  for(const id of route){
    const q=by.get(id);if(!['normal','elite','boss'].includes(q.kind))continue;
    r.phase='combat';m.current=id;
    grantShards(game,q,q.kind==='boss'?[{key:'0/1',value:9},{key:'0/2',value:3}]:drops);
    clearRoom(game,80);
  }
  levels.push(r.level-1);
}
const average=levels.reduce((n,v)=>n+v,0)/levels.length;
assert(average>=.75&&average<=1.25,'shortest-route mean levels '+average);
assert(specialCounts[1]>specialCounts[2]&&specialCounts[2]>specialCounts[3]&&specialCounts[3]>0);
for(const kind of detours)assert(specialKinds.get(kind)>0&&specialKinds.get(kind)<180,kind);
const comparison=newGame();
const mantle={id:'gear-1',name:'엘리야의 겉옷',slot:'helm',aff:[{k:'hp',v:12}],rar:'legend',legend:'mantle',level:0};
const silver={...mantle,id:'gear-2',name:'은 투구',rar:'rare',legend:undefined};
comparison.run.inventory=[mantle,silver];
assert(compareGear(comparison,mantle).some(change=>change.up&&change.text.includes('추가 충격파')));
equipItem(comparison,mantle.id);
assert.deepEqual(compareGear(comparison,silver).map(({up})=>up),[false]);
const duplicate={...mantle,id:'gear-3',slot:'belt'};
comparison.run.inventory.push(duplicate);
equipItem(comparison,duplicate.id);
assert.deepEqual(compareGear(comparison,silver),[]);
const qualityState=newGame(),bag=qualityState.run;
let serial=0;
for(const kind of ['elite','boss']){
  if(kind==='boss')bag.clearedChurches=['sardis'];
  const q={kind},loot=earnLoot(qualityState,q,{deferItem:true,random:()=>kind==='elite'?.0007:.003});
  assert.equal(loot.item.rar,'legend');assert(legends[loot.item.legend]);
  const item=claimLoot(qualityState,q);assert.equal(claimLoot(qualityState,q),null);
  assert(compareGear(qualityState,item).length);assert(equipItem(qualityState,item.id));serial++;
}
assert.equal(bag.inventory.length,serial);
bag.phase='map';const spare=bag.inventory.find(i=>!Object.values(bag.equipment).includes(i.id));
assert(salvageGear(qualityState,spare.id));assert(bag.goldDust>=2);
const equipped=bag.inventory[0],oldKey=equipped.aff[0].k;
assert(reforgeGear(qualityState,equipped.id,0,()=>.31));assert.notEqual(equipped.aff[0].k,oldKey);
const vow=newGame();assert(setVow(vow,'fasting'));vow.run.potions=2;assert.equal(consumePotion(vow,21),0);
assert(!setTribulation(vow,1));vow.promises.push('last_victory');assert(setTribulation(vow,10));
startChurch(vow,'sardis',()=>.1);assert(!setVow(vow,'fasting'));vow.run.battleWins=4;die(vow);assert.equal(vow.talents,5);
assert.equal(Object.keys(relics).length,20);assert.equal(Object.keys(legends).length,12);
const chestRun={items:['echo'],gold:0};
const oldChest={relicDrop:'echo',relicChoices:['echo','prism','cinder']};
assert(hasRelicChest(oldChest));
assert.deepEqual(claimRelicChest(chestRun,oldChest),{id:'prism'});
assert.deepEqual(chestRun.items,['echo','prism']);
assert.equal(claimRelicChest(chestRun,JSON.parse(JSON.stringify(oldChest))),null);
assert(!stockRelicChest(chestRun,oldChest,()=>0));
const sealedChest={};
assert(stockRelicChest(chestRun,sealedChest,()=>0));
const sealedRelic=sealedChest.relicDrop;
assert.equal(sealedChest.relicChoices,undefined);
assert(stockRelicChest(chestRun,sealedChest,()=>.9));
assert.equal(sealedChest.relicDrop,sealedRelic);
assert.deepEqual(claimRelicChest(chestRun,sealedChest),{id:sealedRelic});
const fullRelics={items:Object.keys(relics),gold:0},goldChest={};
assert(!stockRelicChest(fullRelics,goldChest,()=>0,false));
assert(stockRelicChest(fullRelics,goldChest,()=>0));
assert.deepEqual(claimRelicChest(fullRelics,goldChest),{gold:40});assert.equal(fullRelics.gold,40);
assert.equal(claimRelicChest(fullRelics,goldChest),null);assert.equal(fullRelics.gold,40);
console.log({normalRoomKills:drops.length,peakEnemies:cap,meanFirstChurchLevelUps:average,min:Math.min(...levels),max:Math.max(...levels),testedSeeds:levels.length});

const forms=newGame();
assert.equal(weaponAspects(forms).filter(form=>form.unlocked).length,1);
assert(!chooseAspect(forms,'split'));
forms.promises=['fruit','new_person','fall_of_babylon','last_victory'];
assert.equal(weaponAspects(forms).filter(form=>form.unlocked).length,1,'finale rewards are recorded separately from church blessings');
forms.promises=['fruit','crown','manna','white_stone'];
for(const weapon of ['sword','wand','bow','greatsword','scales']){
  forms.run.weapon=weapon;
  assert.equal(weaponAspects(forms).filter(form=>form.unlocked).length,3);
  assert(chooseAspect(forms,'split'));
  const pilgrimWithForm=pilgrim({weapon,aspect:'split'});
  const f=createFight({hero:pilgrimWithForm,room:arena});
  assert(f.useSkill(0));tick(f,8);
  assert(f.hud().skillCooldowns[0]>4);
  assert(chooseAspect(forms,'bastion'));
  const guarded=pilgrim({weapon,aspect:'bastion'}),g=createFight({hero:guarded,room:arena});
  assert(g.useSkill(1));tick(g,9);assert(guarded.aegisUntil>g.elapsed);
}
startChurch(forms,'ephesus',()=>.2);assert(!chooseAspect(forms,'origin'));


const village=makeWorld({kind:'village'});
for(const service of ['guide','forge','training']){
  const resident=village.objects.find(object=>object.service===service);
  assert(village.folk.includes(resident),service+' interaction needs a visible resident');
  assert(village.findPath(village.spawn.x,village.spawn.z,resident.x,resident.z).length,
    service+' must be reachable from spawn');
}

// An overpowered opening cannot skip either principal's phase signatures.
const burstHero=pilgrim({weapon:'scales',hp:10000,maxHp:10000,attackBonus:100000});
const defeated=[];
const duel=createFight({hero:burstHero,room:arena,kind:'boss',church:'pergamum',onKill:boss=>defeated.push(boss.role)});
tick(duel,22);
const principals=duel.actors.filter(actor=>actor.boss);
assert.equal(principals.length,2);
assert(duel.useSkill(0));tick(duel,14);
for(const boss of principals){
  assert.equal(boss.hp,Math.floor(boss.maxHp*2/3));
  assert.equal(boss.hp,boss.heldDamage);
}
const observed=new Map(principals.map(boss=>[boss,{phases:new Map(),patterns:new Map()}]));
for(let frame=0;frame<60*45&&duel.locked;frame++){
  assert(principals.filter(boss=>boss.hp>0&&boss.cast).length<=1,'the principals must take turns attacking');
  for(const [boss,{phases,patterns}] of observed){
    if(!phases.has(boss.stage))phases.set(boss.stage,boss.hp);
    if(boss.cast?.signature)patterns.set(boss.cast.stage,boss.pattern);
  }
  tick(duel,1);
}
assert(!duel.locked,'stored damage must settle without requiring another attack');
assert.deepEqual(defeated.sort(),['balaam','balak']);
for(const [boss,{phases,patterns}] of observed){
  const expected=boss.role==='balak'?['rush','swing','finale']:['bolt','rain','finale'];
  assert.deepEqual([...patterns],expected.map((pattern,i)=>[i+1,pattern]),boss.role+' phase signatures');
  assert.deepEqual([...phases.values()],[Math.floor(boss.maxHp*2/3),Math.floor(boss.maxHp/3),1],boss.role+' phase health floors');
  assert.equal(boss.heldDamage,0);
}


// Church milestones use the itinerary chosen by the player.
const itinerary=newGame();
for(const [index,area] of ['thyatira','laodicea','smyrna','pergamum'].entries()){
  assert(startChurch(itinerary,area));
  itinerary.run.phase='reward';
  assert(claimPromise(itinerary,rewardOptions(itinerary)[0].id));
  if(itinerary.run.phase==='class')assert(chooseClass(itinerary,'wand'));
  const resumed=normalizeState(JSON.parse(JSON.stringify(itinerary)));
  assert.equal(!!resumed.run.thirdBellPending,index===2);
  delete itinerary.run.thirdBellPending;
}

for(const difficulty of ['normal','hard','truth']){
  const state=newGame();state.difficulty=difficulty;
  const churches=availableAreas(state);
  const clear=id=>{
    assert(startChurch(state,id));state.run.phase='reward';
    assert(claimPromise(state,rewardOptions(state)[0].id));
    if(state.run.phase==='class')assert(chooseClass(state,'wand'));
  };
  churches.slice(0,6).forEach(clear);
  assert(!startChurch(state,'inner'));
  clear(churches[6]);
  assert.equal(churchBlessings(state).length,7);
  assert(churchBlessings(state).every(gift=>gift.rar==='epic'));
  const remaining=availableAreas(state).filter(area=>area!=='inner');
  assert.equal(remaining.length,5);
  assert(startChurch(state,'inner'));
  assert(abandonChurch(state));
  assert(startChurch(state,'inner'));
  state.run.phase='reward';
  assert.equal(rewardOptions(state)[0].rar,undefined);
  assert(claimPromise(state,rewardOptions(state)[0].id));
  assert(availableAreas(state).includes('babylon'));
  remaining.forEach(clear);
  assert.equal(churchBlessings(state).length,12);
  assert.equal(state.letters,7);
  assert.equal(state.run.clearedChurches.length,7);
  assert.deepEqual(availableAreas(state),['babylon']);
}
for(const [gender,delta] of [['female',-6],['male',10]]){
  const state=newGame(),hp=state.run.maxHp;
  setPilgrim(state,{name:'빛',gender});
  assert.equal(state.run.maxHp,hp+delta);
  assert.equal(normalizeState(state).run.maxHp,hp+delta);
  assert(startChurch(state,'ephesus'));
  const legacy=structuredClone(state);
  for(const run of [legacy.run,legacy.run.entryLoadout]){
    delete run.pilgrimBuild;run.maxHp-=delta;run.hp-=delta;
  }
  const recovered=normalizeState(legacy);
  assert.equal(recovered.run.maxHp,hp+delta);
  assert(abandonChurch(recovered));
  assert.equal(recovered.run.maxHp,hp+delta);
}

{
  const state=newGame(),maxHp=state.run.maxHp;
  const earned=['john1','samuel17','psalm23'];
  const fresh=newGame();
  assert(startChurch(fresh,'ephesus',()=>.3,earned));
  assert.deepEqual(fresh.run.scriptureLoadout,[],'the former starter chapters require a drop');
  for(const id of earned)assert(claimScriptureChapter(state,id));
  state.run.mana=24;
  const selection=['john1','john1','unknown','ephesians6','samuel17','psalm23'];
  assert(startChurch(state,'ephesus',()=>.3,selection));
  assert.deepEqual(state.run.scriptureLoadout,earned);
  assert.equal(state.run.maxHp,maxHp+9);
  assert.equal(state.run.hp,maxHp+9);
  assert.equal(state.run.mana,30);
  assert.equal(scriptureBonuses(state).bossDamage,.22);
  const checkpoint=writeProphecy(state);
  assert(checkpoint);
  assert(claimScriptureChapter(state,'ephesians6'));
  assert.equal(scriptureBonuses(state).projectileDefense,0,'new chapters wait for the next departure');
  const room=state.run.map.rooms.find(room=>room.kind==='normal');
  state.run.map.current=room.id;
  state.run.phase='combat';
  assert(clearRoom(state,40));
  assert.equal(state.run.hp,47);
  const resumed=normalizeState(structuredClone(state));
  assert.equal(resumed.run.maxHp,maxHp+9);
  assert.equal(resumed.run.hp,47);
  assert.equal(resumed.run.mana,30);
  assert(restoreProphecy(state,checkpoint.id));
  assert.deepEqual(state.scriptureChapters,earned);
  assert.equal(state.run.maxHp,maxHp+9);
  assert.equal(state.run.mana,30);
  const oldResources=structuredClone(state);
  Object.assign(oldResources.run,{scriptureHealth:6,scriptureMana:4,maxHp:maxHp+6,hp:maxHp+6,mana:28});
  const upgraded=normalizeState(oldResources);
  assert.equal(upgraded.run.maxHp,maxHp+9);
  assert.equal(upgraded.run.hp,maxHp+9);
  assert.equal(upgraded.run.mana,30);
  assert(abandonChurch(state));
  assert.equal(state.run.maxHp,maxHp);
  assert.equal(state.run.mana,24);
  assert(startChurch(state,'ephesus',()=>.3,[]));
  assert.deepEqual(preferredScriptures(normalizeState(state)),[]);
  assert.equal(state.run.maxHp,maxHp);
  assert(abandonChurch(state));
  assert(startChurch(state,'ephesus',()=>.3,['john1']));
  die(state);
  assert.equal(state.run.hp,0);
  assert.equal(state.run.maxHp,maxHp);
  assert.equal(state.run.mana,24);
}
