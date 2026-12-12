import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EVOLUTION} from '../campaign.js';
import {shrine,requiredGift} from '../consecration.js';
import {newGame,chooseClass,claimPromise,rewardOptions,consecrateWeapon,evolutionReady,normalizeState,startChurch,abandonChurch} from '../journey.js';
import {makeWorld} from '../world.js';

const reload=state=>normalizeState(structuredClone(state));
test('village altar can be reached and used without entering another service',()=>{
  const w=makeWorld({kind:'village'});
  const target=w.objects.find(o=>o.type===shrine.type);
  assert(target&&w.canWalk(target.x,target.z,.50));
  assert(w.findPath(w.spawn.x,w.spawn.z,target.x,target.z).length>0);
  assert(w.objects.every(o=>o===target||Math.hypot(o.x-target.x,o.z-target.z)>1.4));
  assert(!consecrateWeapon(newGame()));
});
for(const [weapon,gift] of Object.entries(EVOLUTION)){
  test(weapon+' requires an explicit ritual, before and after reload',()=>{
    let state=newGame();
    state.run.phase='class';
    state.run.clearedChurches=['smyrna','pergamum'];
    assert.equal(requiredGift(weapon).id,gift);
    state.promises=[gift];
    assert(!consecrateWeapon(state));
    assert(chooseClass(state,weapon));
    assert.equal(state.run.evolved,false);
    state=reload(state);
    assert(evolutionReady(state));
    assert(startChurch(state,'ephesus'));
    assert(!consecrateWeapon(state));
    assert(abandonChurch(state));
    assert(consecrateWeapon(state));
    assert(!consecrateWeapon(state));
    assert.deepEqual(state.promises,[gift]);
    assert(startChurch(state,'ephesus'));
    state=reload(state);
    assert(abandonChurch(state));
    assert(reload(state).run.evolved);
    state.promises=[];
    assert(!reload(state).run.evolved);
  });
}
test('earning the matching blessing later in the journey does not auto-evolve',()=>{
  const state=newGame();
  state.run.phase='class';
  assert(chooseClass(state,'bow'));
  assert(!consecrateWeapon(state));
  assert(startChurch(state,'smyrna'));
  state.run.phase='reward';
  let seed=0;
  while(seed<1000&&rewardOptions(state)[0].id!=='white_stone')state.run.map.seed=++seed;
  assert(claimPromise(state,'white_stone'));
  assert(!state.run.evolved&&evolutionReady(state));
  assert(evolutionReady(reload(state)));
});
