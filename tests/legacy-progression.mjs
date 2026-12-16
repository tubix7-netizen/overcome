import assert from 'node:assert/strict';
import {newGame,newRun,die,normalizeState,startChurch,visitRoom,clearRoom,abandonChurch,
  claimPromise,chooseClass,rewardOptions} from '../journey.js';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {pathToObjective} from '../service-route.js';
import {journeyTotals,selectTrait,traitOptions,facilityOptions,upgradeFacility,hasDeparted} from '../pilgrimage-legacy.js';
import {grantShards} from '../growth.js';
import {trainingFor,selectTraining} from '../legacy-training.js';
import {legacyReport} from '../legacy-panel.js';
import {craftOptions} from '../legacy-crafts.js';

const reload=state=>normalizeState(JSON.parse(JSON.stringify(state)));
let state=newGame();
assert.deepEqual(journeyTotals(state),{kills:0,bosses:0});
assert(!traitOptions(state).some(o=>o.unlocked));
assert(!selectTrait(state,'merchant'));
assert(!upgradeFacility(state,'forge'));
assert(!startChurch(state,'missing'));
assert(!hasDeparted(state.run));
assert(startChurch(state,'ephesus'));
assert(!selectTrait(state,'merchant'));
const kills=(n,seed)=>Array.from({length:n},(_,i)=>({key:seed+i,value:1}));
let room=state.run.map.rooms[0];
assert.equal(grantShards(state,room,kills(25,'a')),25);
assert.equal(grantShards(state,room,kills(25,'a')),0);
assert.equal(journeyTotals(state).kills,25);
assert(die(state));
assert.equal(journeyTotals(state).kills,25);
assert.match(legacyReport(state),/순풍/);
assert.match(legacyReport(state),/행상의 밑천/);
state=reload(state);
assert(!selectTrait(state,'merchant'));
assert(newRun(state));
assert(selectTraining(state,'tailwind'));
assert(selectTrait(state,'merchant'));
assert(!selectTrait(state,'scribe'));
assert(!startChurch(state,'missing'));
assert.equal(state.run.gold,0);
assert(startChurch(state,'ephesus'));
assert.equal(state.run.gold,70);
assert(!upgradeFacility(state,'well'));
assert(!selectTrait(state,'merchant'));
room=state.run.map.rooms[0];
grantShards(state,room,kills(51,'b'));
state=reload(state);
assert.equal(journeyTotals(state).kills,76);
assert(abandonChurch(state));
assert.equal(journeyTotals(state).kills,76);
assert.equal(state.run.gold,70);
assert(hasDeparted(state.run));
assert(selectTrait(state,'scribe'));
const oldRolls=state.run.rerolls;
assert(startChurch(state,'ephesus'));
assert.equal(state.run.rerolls,oldRolls);
assert.equal(state.run.gold,70);
assert(abandonChurch(state));
assert(startChurch(state,'ephesus'));
assert.equal(state.run.gold,70);
assert(die(state));
assert.equal(journeyTotals(state).kills,76);
assert(newRun(state));
assert.equal(trainingFor(state),'tailwind');
assert(startChurch(state,'ephesus'));
assert.equal(state.run.gold,0);
assert.equal(state.run.rerolls,oldRolls+1);
assert(abandonChurch(state));
assert.equal(state.run.rerolls,oldRolls+1);

state=newGame();
state.talents=78;
for(const {id} of facilityOptions(state)){
  for(const price of [3,8,15]){
    const before=state.talents;
    assert(upgradeFacility(state,id));
    assert.equal(state.talents,before-price);
  }
  assert(!upgradeFacility(state,id));
}
assert.equal(state.talents,0);
assert(!upgradeFacility(state,'unknown'));

function beat(zone){
  const before=journeyTotals(state);
  assert(startChurch(state,zone,()=>1/2**32));
  for(let i=0;state.run.phase!=='reward';i++){
    assert(i<55);
    assert(visitRoom(state,pathToObjective(state.run.map).path[1]));
    if(state.run.phase==='combat')assert(clearRoom(state,state.run.hp));
  }
  assert.equal(state.bossKills,before.bosses+1);
  assert(!clearRoom(state,state.run.hp));
  state=reload(state);
  assert.equal(state.bossKills,before.bosses+1);
}
function settle(expected){
  const id=rewardOptions(state)[0]?.id??null;
  const amounts=()=>[state.run.potions,state.run.rerolls,state.run.goldDust||0];
  const before=amounts();
  assert(claimPromise(state,id));
  assert(!claimPromise(state,id));
  const delta=amounts().map((v,i)=>v-before[i]);
  assert.deepEqual(delta,expected?[1,1,2]:[0,0,0]);
  assert.equal(state.run.villageSupplies.length,expected?3:0);
  if(state.run.phase==='class')assert(chooseClass(state,'bow'));
}
beat('ephesus');
const pending=structuredClone(state);
delete pending.bossKills;
assert.equal(reload(pending).bossKills,1);
assert(abandonChurch(state));
assert.equal(state.bossKills,1);
assert(craftOptions(state)[0].unlocked);
beat('ephesus');settle(true);
beat('ephesus');settle(false);
assert.equal(state.bossKills,3);
for(const [i,id] of CHURCH_IDS.entries())if(i>0){beat(id);settle([2,4].includes(i))}
for(const id of FINAL_IDS){beat(id);settle(false)}
assert.equal(state.run.phase,'complete');
assert.equal(state.bossKills,12);
assert.equal(journeyTotals(state).kills,state.totalKills);
const oldWin=structuredClone(state);
delete oldWin.bossKills;
assert.equal(reload(oldWin).bossKills,10);
assert(newRun(state));
state=reload(state);
assert.equal(state.run.weapon,'sword');
assert.equal(state.run.gold,0);
assert.equal(state.run.goldDust||0,0);
assert(!state.run.evolved&&!state.run.celestialSaddle);
assert.equal(state.bossKills,12);
assert.deepEqual(state.facilities,{well:3,archive:3,forge:3});
assert(selectTrait(state,'artisan'));
beat('ephesus');
assert.equal(state.run.entryLoadout.goldDust,2);
settle(true);
const old=structuredClone(state);
delete old.bossKills;
old.runRecords.unshift({weapon:'sword',outcome:'rest',churches:2,finals:0});
old.letters=10;
assert.equal(reload(old).bossKills,13);
assert.equal(reload(reload(old)).bossKills,13);
old.letters=17;
assert.equal(reload(old).bossKills,20);
const invalid=reload({...old,bossKills:-1,totalKills:'10000',deaths:-1,training:'opening',startTrait:'artisan',
  facilities:{well:12345,archive:-5,hacked:2,forge:1.5}});
assert.equal(invalid.training,null);
assert.equal(invalid.startTrait,null);
assert.deepEqual(invalid.facilities,{well:3,archive:0,forge:0});
console.log('Legacy journey progression, old saves, rollback, classes, first departures and village deliveries passed.');
