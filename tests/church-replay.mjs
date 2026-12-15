// node tests/church-replay.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {newGame,newRun,availableAreas,startChurch,visitRoom,clearRoom,abandonChurch,normalizeState,
  blessingChance,rewardOptions,claimPromise,awaitingPromotion,chooseClass} from '../journey.js';
import {pathToObjective} from '../service-route.js';

// Use the actual seal and boss route. The blessing roll for seed 11 misses
// at 45%, while seed 1 succeeds and picks the first remaining blessing.
let state=newGame();
function beatBoss(id,seed=1){
  assert(startChurch(state,id,()=>seed/2**32),id);
  assert.deepEqual(availableAreas(state),[]);
  assert(!startChurch(state,'smyrna'),'cannot replace an active map');
  for(let steps=0;state.run.phase!=='reward';steps++){
    assert(steps<40);
    assert(visitRoom(state,pathToObjective(state.run.map).path[1]));
    if(state.run.phase==='combat')assert(clearRoom(state,state.run.hp));
  }
  assert(!startChurch(state,id),'finish the current reward first');
}
function claim(gift){
  assert.deepEqual(rewardOptions(state).map(item=>item.id),gift?[gift]:[]);
  assert(claimPromise(state,gift));
  assert(!claimPromise(state,gift),'cannot claim the same boss twice');
}

beatBoss('ephesus',11);
claim(null);
assert.equal(state.letters,1);
assert.equal(blessingChance(state,'ephesus'),60);
assert.deepEqual(availableAreas(state),[...CHURCH_IDS.slice(1),'ephesus']);
assert(startChurch(state,'ephesus',()=>2/2**32));
// Backtrack inside the replay. A room that has already paid out stays
// clear after a reload, unlike the new church run started above.
for(let i=0;i<40&&state.run.phase==='map';i++){
  const from=state.run.map.current;
  const to=pathToObjective(state.run.map).path[1];
  assert(visitRoom(state,to));
  if(state.run.phase!=='combat')continue;
  assert(clearRoom(state,state.run.hp));
  assert(visitRoom(state,from));
  state=normalizeState(structuredClone(state));
  const run=state.run, wins=run.battleWins;
  const room=run.map.rooms.find(q=>q.id===to), cleared=structuredClone(room);
  assert(room.cleared);
  assert(visitRoom(state,to));
  assert.equal(run.phase,'map');
  assert(!clearRoom(state,run.hp));
  assert.equal(run.battleWins,wins);
  assert.deepEqual(room,cleared);
  break;
}
assert(state.run.battleWins>state.run.entryLoadout.battleWins);
assert(abandonChurch(state));
assert.equal(blessingChance(state,'ephesus'),60);
assert.equal(state.letters,1);
beatBoss('ephesus');
state=normalizeState(structuredClone(state));
claim('fruit');
assert(state.scriptureChapters.includes('ephesians6'));
assert.equal(blessingChance(state,'ephesus'),0);
assert.equal(state.letters,1);

beatBoss('smyrna');
claim('crown');
assert.equal(blessingChance(state,'smyrna'),45);
beatBoss('smyrna');
assert(!awaitingPromotion(state.run));
assert(!claimPromise(state,'crown'));
claim('second_life');
assert.equal(blessingChance(state,'smyrna'),0);
assert(!state.scriptureChapters.includes('samuel17'),'three blessings from two churches');

// A completed church still grants a fresh boss fight but no repeat blessing,
// first-clear letter, third bell or promotion.
beatBoss('ephesus');
assert(!awaitingPromotion(state.run));
assert(!claimPromise(state,'fruit'));
const maxHp=state.run.maxHp;
claim(null);
assert.equal(state.run.maxHp,maxHp);
assert.deepEqual(state.promises,['fruit','crown','second_life']);
assert.deepEqual(state.run.clearedChurches,['ephesus','smyrna']);
assert.equal(state.letters,2);
assert.equal(state.run.phase,'hub');
assert.equal(state.run.weapon,'sword');
assert(!state.run.thirdBellPending);
assert(!startChurch(state,'inner'));

beatBoss('pergamum');
assert(awaitingPromotion(state.run));
claim('manna');
assert(state.scriptureChapters.includes('samuel17'));
assert.equal(state.letters,3);
assert.equal(state.run.phase,'class');
assert(state.run.thirdBellPending);
assert(!startChurch(state,'ephesus'));
delete state.run.thirdBellPending;
assert(chooseClass(state,'bow'));
beatBoss('pergamum');
claim('white_stone');
assert.equal(state.letters,3);
assert.equal(state.run.weapon,'bow');
assert(!state.run.thirdBellPending);

for(const church of CHURCH_IDS.slice(3)){
  assert(!availableAreas(state).includes('inner'));
  beatBoss(church,11);
  claim(null);
}
assert.deepEqual(availableAreas(state),['inner',...CHURCH_IDS]);
assert(!startChurch(state,'babylon'));
beatBoss('inner');
claim('new_person');
beatBoss('smyrna');
claim(null);
assert.deepEqual(state.run.clearedChurches,CHURCH_IDS);
assert.deepEqual(state.run.clearedFinals,['inner']);
assert.equal(state.letters,7);
assert.deepEqual(availableAreas(state).filter(id=>FINAL_IDS.includes(id)),['babylon']);
beatBoss('babylon');
claim('fall_of_babylon');
beatBoss('spirit');
claim('last_victory');
assert.equal(state.run.phase,'complete');
assert.deepEqual(availableAreas(state),[]);
// A prior pilgrimage's permanent gift doesn't consume this run's first clear.
assert(newRun(state));
assert.equal(blessingChance(state,'ephesus'),0);
for(let visit=0;visit<2;visit++){
  beatBoss('ephesus');
  claim(null);
  assert.equal(state.letters,8);
  assert.deepEqual(state.run.clearedChurches,['ephesus']);
}
console.log('Church replays passed before and after promotion, through save, retreat and final chapters.');
