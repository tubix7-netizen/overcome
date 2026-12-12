import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newGame,newRun,remainingBlessings,startChurch,clearRoom,rewardOptions,claimPromise,availableAreas,normalizeState,chooseClass,blessingChance,PROMISES} from '../journey.js';
import {CHURCH_IDS} from '../campaign.js';

function beat(state,id,seed){
  assert(startChurch(state,id,()=>seed));
  const {run}=state;
  run.map.current=run.map.rooms.find(q=>q.kind==='boss').id;
  run.phase='combat';
  assert(clearRoom(state,75));
  const gifts=rewardOptions(state);
  assert(gifts.length<=1);
  assert.deepEqual(rewardOptions(normalizeState(structuredClone(state))),gifts);
  assert.deepEqual(rewardOptions(state),gifts);
  return gifts[0]?.id??null;
}

test('Missing a blessing still records a clear, opens class selection, and improves that church only',()=>{
  const state=newGame();
  for(const id of ['ephesus','sardis','pergamum']){
    assert.equal(blessingChance(state,id),45);
    assert.equal(beat(state,id,.21),null);
    assert(!claimPromise(state,PROMISES[id][0].id));
    assert(claimPromise(state,null));
    assert(!claimPromise(state,null));
    assert.equal(blessingChance(state,id),60);
  }
  assert.deepEqual(state.promises,[]);
  assert.equal(state.run.phase,'class');
  delete state.run.thirdBellPending;
  assert(chooseClass(state,'bow'));
  assert(availableAreas(state).includes('ephesus'));
  for(const chance of [75,90,90]){
    assert.equal(beat(state,'ephesus',.99),null);
    assert(claimPromise(state,null));
    assert.equal(blessingChance(state,'ephesus'),chance);
  }
  assert.equal(beat(state,'ephesus',.01),'fruit');
  assert(!claimPromise(state,null));
  assert(claimPromise(state,'fruit'));
  assert.equal(blessingChance(state,'ephesus'),0);
  assert.equal(blessingChance(state,'sardis'),60);
  assert(!availableAreas(state).includes('ephesus'));
  assert.equal(state.letters,3);
});

test('Sardis drops either gift and excludes it on the next successful visit',()=>{
  for(const [seed,first,second] of [[.01,'white_robe','life_book'],[.04,'life_book','white_robe']]){
    const state=newGame();
    state.run.weapon='wand';
    assert.equal(beat(state,'sardis',seed),first);
    assert(!claimPromise(state,second));
    assert(claimPromise(state,first));
    assert.equal(beat(state,'sardis',seed),second);
    assert(claimPromise(state,second));
    assert(!state.run.evolved);
    assert(!availableAreas(state).includes('sardis'));
    assert.deepEqual(state.promises,[first,second]);
  }
});

test('All churches can roll zero or one of their own gifts, including on a new run with a full collection',()=>{
  for(const church of CHURCH_IDS){
    const state=newGame();
    assert(startChurch(state,church));
    state.run.phase='reward';
    const drops=new Set();
    for(let i=0;i<150;i++){
      state.run.map.seed=i;
      const result=rewardOptions(state);
      assert(result.length<=1);
      drops.add(result[0]?.id??null);
    }
    assert.deepEqual(drops,new Set([null,...PROMISES[church].map(g=>g.id)]));
    state.promises=PROMISES[church].map(g=>g.id);
    assert.deepEqual(rewardOptions(state),[]);
    assert(claimPromise(state,null));
  }
});

for(const church of CHURCH_IDS){
  test(church+' excludes each owned blessing regardless of seed, reload or new run',()=>{
    const pool=PROMISES[church];
    for(const first of pool){
      let state=newGame();
      state.run.weapon='bow';
      const seed=first===pool[0] ? .01 : .04;
      assert.equal(beat(state,church,seed),first.id);
      assert(claimPromise(state,first.id));
      const remaining=pool.filter(g=>g!==first);
      assert.deepEqual(remainingBlessings(state,church),remaining);
      state.run.phase='defeat';
      assert(newRun(state));
      state=normalizeState(structuredClone(state));
      assert.deepEqual(remainingBlessings(state,church),remaining);
      assert.equal(beat(state,church,seed),remaining[0]?.id??null);
      for(let i=0;i<100;i++){
        state.run.map.seed=i;
        assert(rewardOptions(state).every(gift=>remaining.includes(gift)));
        assert(!claimPromise(state,first.id));
      }
      assert(claimPromise(state,rewardOptions(state)[0]?.id??null));
      assert.equal(state.promises.filter(id=>id===first.id).length,1);
    }
  });
}
