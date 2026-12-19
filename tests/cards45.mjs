import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS,promotionWeapons} from '../campaign.js';
import {abandonChurch,availableRooms,awaitingPromotion,canEvolve,chooseClass,claimPromise,clearRoom,
  deleteSlot,die,evolveAtAltar,loadSlot,newGame,newRun,normalizeState,rewardOptions,saveSlot,
  setPilgrim,startChurch,upgrade,visitRoom} from '../journey.js';
import {buyUpgrade,chooseGrace,grantBossGrace,grantExperience,grantRoomGrowth,recordDefeat,
  graceOptions,growthHero,promotionTalents,roomExperience,upgradeOptions} from '../growth.js';
import {baseMana,maxMana,mountCooldown,mountDuration} from '../combat-builds.js';
import {claimFieldGear,rollFieldGear,equipItem,gearStats} from '../equipment.js';
import {chooseStarterUtility,starterUtilityChoices} from '../starter-utility.js';
import {chooseSpell,draftElements,hasSpells} from '../spellbook.js';
import {currentSecret,secretChoices,selectSecret} from '../secrets.js';

function choose(state,preference){
  const choices=graceOptions(state);
  assert.equal(choices.length,3);
  assert.equal(new Set(choices.map(c=>c.id)).size,3);
  const card=preference?choices.find(preference):choices[0];
  assert.ok(card,'expected a matching card in '+choices.map(c=>c.id));
  assert.ok(chooseGrace(state,card.id));
  assert.equal(state.run.awaitingSecret,undefined);
  return card;
}

{
  const state=newGame(),run=state.run;
  state.upgrades={hp:7,atk:7,dash:1,wisdom:4,hope:1,guard:5};
  state.talents=999;
  state.promises=['fruit','throne','manna'];
  assert.deepEqual(upgradeOptions(state),[]);
  assert.equal(upgrade(state),false);
  assert.equal(buyUpgrade(state,'atk'),false);
  assert.equal(canEvolve(state),false);
  assert.equal(evolveAtAltar(state),false);
  assert.deepEqual(secretChoices('sword'),[]);
  assert.equal(selectSecret(run,'fourth-bell'),false);
  assert.equal(currentSecret({...run,secret:'fourth-bell'}),undefined);
  assert.equal(baseMana(1),baseMana(100));
  assert.equal(mountDuration(run),30);
  assert.equal(mountCooldown(run),200);
  const before=growthHero(state);
  assert.equal(before.damageMultiplier,1);
  assert.equal(before.maxDashes,1);
  assert.equal(before.reviveAvailable,false);
  assert.equal(before.talentDefense,0);
  grantExperience(state,500);
  assert.equal(run.gracePending,5);
  assert.deepEqual(growthHero(state),before,'levels cannot increase stats');
  assert.equal(maxMana({...before,artTraining:{wellspring:1}}),baseMana()+12);
  assert.equal(run.maxHp,100);
  state.totalKills=5000;
  run.phase='defeat';
  assert.ok(newRun(state));
  assert.equal(state.run.maxHp,100);
  assert.equal(state.run.attackBonus,0);
  assert.deepEqual(state.run.artTraining,{});
  assert.equal(state.run.gold,0);
  assert.equal(state.run.gracePending,0);
}

{
  const state=newGame(),run=state.run;
  state.promises=['manna'];
  assert.ok(startChurch(state,'ephesus',()=>.42));
  const first=availableRooms(state)[0];
  first.omen=null;
  first.doorReward='card';
  assert.ok(visitRoom(state,first.id));
  assert.equal(recordDefeat(state,first,'enemy'),true);
  assert.equal(recordDefeat(state,first,'enemy'),false);
  assert.equal(run.kills,1);
  assert.equal(run.xp,0);
  assert.equal(graceOptions(state).length,0);
  assert.ok(clearRoom(state,37));
  assert.equal(run.hp,37,'story rewards do not heal');
  assert.equal(run.firstRoomGracePending,true);
  assert.equal(run.gracePending,0);
  assert.equal(run.xp,50);
  choose(state,c=>c.openingTechnique);
  assert.equal(run.artUnlocks.first,true);
  assert.equal(grantRoomGrowth(state,first),0);
  assert.equal(run.xp,50);
  assert.equal(roomExperience(state,{kind:'elite'}),70);
  assert.equal(grantRoomGrowth(state,{kind:'normal'}),50);
  assert.equal(run.gracePending,1);
  assert.equal(run.xp,0);
  assert.equal(chooseGrace(state,'art-evolution-sword'),false);
  choose(state);
  for(const room of [{kind:'mid'},{kind:'elite',id:run.map.sealRoomId},{kind:'boss'}]){
    assert.equal(grantRoomGrowth(state,room),100);
    assert.equal(run.gracePending,1);
    assert.equal(run.bossGracePending,1);
    assert.equal(grantRoomGrowth(state,room),0);
    assert.equal(run.evolved,false);
    assert.equal(run.wings,false);
    choose(state,c=>room.kind==='boss'?c.art?.evolution:!c.art?.evolution&&c.id!=='art-wings');
  }
  assert.ok(growthHero(state).evolved);
  assert.equal(chooseGrace(state,'art-evolution-sword'),false);
  const loaded=normalizeState(structuredClone(state));
  assert.ok(loaded.run.evolved);
  assert.ok(abandonChurch(loaded));
  assert.equal(loaded.run.evolved,false,'retreat restores the card state from entry');
  assert.equal(loaded.run.graces.length,0);
}

{
  const state=newGame(),run=state.run;
  assert.ok(startChurch(state,'ephesus',()=>.4));
  for(const actor of [run,run.entryLoadout]){
    Object.assign(actor,{artTraining:{focus:1},fruitPower:{faith:2},secret:'fourth-bell',awaitingSecret:true,lamp:{rank:4},maxHp:700,
      attackBonus:88,wings:true,evolved:true,items:['mannaJar'],scriptureLoadout:['matthew24']});
  }
  const loaded=normalizeState(state);
  for(const actor of [loaded.run,loaded.run.entryLoadout]){
    assert.deepEqual(actor.artTraining,{});
    assert.deepEqual(actor.fruitPower,{});
    assert.equal(actor.secret,undefined);
    assert.equal(actor.awaitingSecret,undefined);
    assert.equal(actor.lamp,undefined);
    assert.equal(actor.attackBonus,0);
    assert.equal(actor.maxHp,100);
    assert.equal(actor.wings,false);
    assert.equal(actor.evolved,false);
    assert.deepEqual(actor.items,[]);
    assert.deepEqual(actor.scriptureLoadout,[]);
  }
}

{
  const state=newGame();
  state.run.artUnlocks.first=true;
  state.run.graceSeed='test5';
  grantBossGrace(state.run);
  assert.equal(state.run.wings,false);
  choose(state,c=>c.id==='art-wings');
  assert.ok(growthHero(state).wings);
  assert.equal(state.run.evolved,false);
  const helm=rollFieldGear(state,()=>.44,{quality:'common',slot:'helm'});
  assert.ok(claimFieldGear(state,helm));
  assert.ok(equipItem(state,helm.id));
  const bonus=gearStats(state).maxHpBonus;
  assert.ok(bonus>0);
  state.run.graces.push('vigor','strength','art-focus');
  state.run.artTraining.focus=2;
  const loaded=normalizeState(state);
  assert.ok(loaded.run.wings);
  assert.equal(gearStats(loaded).maxHpBonus,bonus);
  assert.equal(loaded.run.maxHp,108+bonus);
  assert.equal(loaded.run.artTraining.focus,1,'only one paid rank');
  assert.equal(growthHero(loaded).damageMultiplier,1.04);
  assert.ok(equipItem(loaded,helm.id));
  assert.equal(loaded.run.maxHp,108);
}

// Replay complete campaigns with each promotion, including the third boss
// whose draft is held until after class selection. No hidden picks are needed.
function route(map,goal){
  const queue=[[map.current]];
  const seen=new Set([map.current]);
  for(const trail of queue){
    const here=map.rooms.find(q=>q.id===trail.at(-1));
    if(here.id===goal)return trail.slice(1);
    for(const next of here.neighbors){
      if(seen.has(next)||next===15&&goal!==15)continue;
      seen.add(next);queue.push([...trail,next]);
    }
  }
  assert.fail('missing path to '+goal);
}

const store=new Map([['wao.pilgrimage.slot.1','original'],['wao.classic41.wao.pilgrimage.slot.1','archive']]);
const checkKey=key=>assert.match(key,/^wao\.cards45\./);
globalThis.localStorage={
  getItem(key){checkKey(key);return store.get(key)??null},
  setItem(key,value){checkKey(key);store.set(key,String(value))},
  removeItem(key){checkKey(key);store.delete(key)}
};
assert.equal(promotionWeapons.length,4);
{
  const state=newGame(),run=state.run;
  const helm=rollFieldGear(state,()=>.44,{quality:'common',slot:'helm'});
  assert.ok(claimFieldGear(state,helm));
  assert.ok(equipItem(state,helm.id));
  const gear=gearStats(state);
  const cards=['opening-origin','art-evolution-sword','vigor','vigor','strength','radiance',
    'art-wings','art-wellspring','art-saddle','art-focus','art-focus','love','love','love','provision'];
  Object.assign(run,{
    phase:'class',clearedChurches:CHURCH_IDS.slice(0,3),graces:cards,cardNames:['강건함','담대함','사랑'],
    artTraining:{focus:2,wellspring:1,saddle:1},fruitPower:{love:3},wings:true,evolved:true,
    maxHp:128+gear.maxHpBonus,hp:128+gear.maxHpBonus,mana:baseMana()+gear.manaCapacity+12,
    celestialSaddle:true,mountCharge:67,level:14,xp:33,gold:45,potions:4,wardPotions:2,rerolls:3
  });
  state.talents=12;
  assert.ok(saveSlot(2,state));
  const loaded=loadSlot(2);
  assert.equal(promotionTalents(loaded.run),cards.length);
  assert.equal(growthHero(loaded).mountTier,1);
  assert.ok(growthHero(loaded).damageMultiplier>1);
  assert.ok(chooseClass(loaded,'bow'));
  const promoted=loaded.run;
  assert.equal(loaded.talents,12+cards.length);
  assert.equal(promotionTalents(promoted),0);
  assert.deepEqual(promoted.graces,[]);
  assert.deepEqual(promoted.cardNames,[]);
  assert.deepEqual(promoted.artTraining,{});
  assert.deepEqual(promoted.fruitPower,{});
  assert.equal(promoted.evolved,false);
  assert.equal(promoted.wings,false);
  assert.equal(growthHero(loaded).mountTier,0);
  assert.equal(growthHero(loaded).damageMultiplier,1);
  assert.equal(promoted.attackBonus,0);
  assert.equal(promoted.maxHp,100+gear.maxHpBonus);
  assert.equal(promoted.hp,promoted.maxHp);
  assert.equal(promoted.mana,baseMana()+gear.manaCapacity);
  assert.equal(promoted.equipment.helm,helm.id);
  assert.equal(promoted.celestialSaddle,true);
  assert.equal(promoted.mountCharge,67);
  assert.deepEqual([promoted.gold,promoted.potions,promoted.wardPotions,promoted.rerolls],[45,4,2,3]);
  assert.deepEqual([promoted.level,promoted.xp,promoted.gracePending],[14,33,0]);
  assert.ok(startChurch(loaded,CHURCH_IDS[3],()=>.42));
  grantRoomGrowth(loaded,{kind:'normal'});
  assert.equal(promoted.xp,83);
  assert.equal(promoted.gracePending,0);
  assert.ok(saveSlot(2,loaded));
  const restored=loadSlot(2);
  assert.ok(abandonChurch(restored));
  assert.equal(restored.run.xp,33);
  assert.equal(restored.run.maxHp,100+gear.maxHpBonus);
  assert.deepEqual(restored.run.graces,[]);
  assert.equal(chooseClass(restored,'bow'),false);
  assert.equal(restored.talents,12+cards.length);
  assert.ok(deleteSlot(2));
}
for(const weapon of promotionWeapons){
  let state=newGame();
  setPilgrim(state,{name:'빛',gender:'female'});
  state.run.graceSeed='cards45-'+weapon;
  const draft=()=>{
    const run=state.run;
    while(run.firstRoomGracePending||run.gracePending){
      assert.equal(run.trainingRefundPending,0);
      const offered=graceOptions(state);
      const evolution=offered.find(c=>c.art?.evolution);
      const wing=offered.find(c=>c.id==='art-wings');
      choose(state,evolution?c=>c.id===evolution.id:wing?c=>c.id===wing.id:undefined);
    }
  };
  for(const [index,area] of [...CHURCH_IDS,...FINAL_IDS].entries()){
    assert.ok(startChurch(state,area,()=>.09+.079*index));
    const {run}=state,{map}=run;
    if(index===1)assert.ok(chooseStarterUtility(run,starterUtilityChoices(run)[0].id));
    for(const room of map.rooms)if(room.doorReward)assert.ok(['card','gear','potion','gold'].includes(room.doorReward));
    for(const goal of [map.sealRoomId,15])for(const id of route(map,goal)){
      assert.ok(visitRoom(state,id));
      if(run.phase==='combat'){
        const room=map.rooms.find(q=>q.id===id);
        const expectedCards=run.gracePending+Math.floor((run.xp+roomExperience(state,room))/run.nextXp);
        assert.ok(clearRoom(state,run.hp));
        assert.equal(run.trainingRefundPending,0);
        assert.equal(run.gracePending,expectedCards,'room clears only award earned cards');
        if(!awaitingPromotion(run))draft();
      }
    }
    assert.equal(run.phase,'reward');
    const max=run.maxHp,attack=run.attackBonus;
    assert.ok(claimPromise(state,rewardOptions(state)[0]?.id??null));
    assert.equal(run.maxHp,max);
    assert.equal(run.attackBonus,attack);
    if(index===2){
      assert.equal(run.phase,'class');
      assert.ok(run.evolved);
      const expected=promotionTalents(run);
      assert.ok(expected>=2,'opening and evolution both pay talents');
      const talents=state.talents,cardCount=run.graces.length,pending=run.gracePending;
      assert.equal(chooseClass(state,'sword'),false);
      assert.equal(state.talents,talents);
      const beforeHp=run.hp=39;
      assert.ok(chooseClass(state,weapon));
      assert.equal(run.hp,beforeHp,'promotion never replenishes missing health');
      assert.equal(expected,cardCount);
      assert.deepEqual(run.graces,[]);
      assert.deepEqual(run.cardNames,[]);
      assert.deepEqual(run.fruitPower,{});
      assert.deepEqual(run.artTraining,{});
      assert.equal(run.wings,false);
      assert.equal(state.talents,talents+expected,'one talent per selected card immediately');
      assert.equal(chooseClass(state,weapon),false);
      assert.equal(state.talents,talents+expected,'no repeat payout');
      assert.equal(run.gracePending,pending,'keep the third guardian card');
      assert.equal(run.trainingRefundPending,0);
      assert.equal(run.evolved,false);
      assert.equal(run.awaitingSecret,undefined);
      if(weapon==='scales'){
        for(let slot=0;slot<3;slot++)assert.ok(chooseSpell(run,draftElements(run,()=>.1)[0],slot));
        assert.ok(hasSpells(run));
      }
      draft();
      assert.ok(run.evolved);
    }
    const savedTalents=state.talents;
    assert.ok(saveSlot(1,state));
    state=loadSlot(1);
    assert.ok(state);
    assert.equal(state.talents,savedTalents);
    assert.equal(state.run.evolved,run.evolved);
    assert.equal(state.run.wings,run.wings);
    assert.equal(state.run.maxHp,run.maxHp);
    assert.deepEqual(state.run.artTraining,run.artTraining);
    assert.deepEqual(state.run.fruitPower,run.fruitPower||{});
    assert.equal(state.run.gracePending,0);
  }
  assert.equal(state.run.phase,'complete');
  assert.ok(newRun(state));
  assert.equal(state.run.maxHp,94);
  assert.equal(state.run.evolved,false);
  assert.equal(state.run.wings,false);
  assert.equal(state.run.graces.length,0);
  assert.ok(startChurch(state,'ephesus',()=>.58));
  die(state);
  assert.ok(newRun(state));
  assert.equal(state.run.maxHp,94);
  assert.deepEqual(state.run.artTraining,{});
  assert.ok(deleteSlot(1));
  assert.equal(loadSlot(1),null);
}
assert.equal(store.get('wao.pilgrimage.slot.1'),'original');
assert.equal(store.get('wao.classic41.wao.pilgrimage.slot.1'),'archive');
console.log('Cards 45 passed: progression, rollback, all four immediate talent payouts, isolated saves and four campaign clears.');
