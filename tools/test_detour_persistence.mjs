import assert from 'node:assert/strict';
import {claimWaterworksRoom,clearRoom,eventOptions,loadSlot,newGame,resolveEvent,saveSlot,startChurch,
  turnWaterworksRoom,visitRoom} from '../journey.js';
import {potionCount} from '../potions.js';
import {waterworksProgress} from '../waterworks.js';

const storage=new Map();
globalThis.localStorage={setItem:(key,value)=>storage.set(key,value),getItem:key=>storage.get(key)??null};
const room=(state,kind)=>state.run.map.rooms.find(item=>item.kind===kind);
function reload(state){
  assert(saveSlot(1,state));
  const saved=loadSlot(1);
  assert(saved);
  return saved;
}
function enter(kind,seed){
  const state=newGame();
  assert(startChurch(state,'ephesus',()=>seed/2**32));
  const target=room(state,kind);
  assert(target);
  const byId=new Map(state.run.map.rooms.map(item=>[item.id,item]));
  const paths=[[0]],seen=new Set([0]);
  for(const path of paths){
    const id=path.at(-1);
    if(id===target.id){
      for(const step of path.slice(1)){
        assert(visitRoom(state,step));
        if(state.run.phase==='combat')assert(clearRoom(state,state.run.hp));
      }
      return state;
    }
    for(const neighbor of byId.get(id).neighbors){
      if(neighbor===15||seen.has(neighbor))continue;
      seen.add(neighbor);paths.push([...path,neighbor]);
    }
  }
  assert.fail('The special room should be reachable without crossing the boss room');
}

const initial=enter('waterworks',3132574715);
assert.equal(claimWaterworksRoom(initial,'supply'),null);
assert(turnWaterworksRoom(initial,0));
const rolled=room(initial,'waterworks').waterworksTurns;
const puzzle=reload(initial);
assert.deepEqual(room(puzzle,'waterworks').waterworksTurns,rolled);
for(let i=0;i<3;i++){
  for(let turn=0;turn<4;turn++){
    if(waterworksProgress(room(puzzle,'waterworks')).gates[i].connected)break;
    assert(turnWaterworksRoom(puzzle,i));
  }
}
const ready=reload(puzzle);
assert(waterworksProgress(room(ready,'waterworks')).complete);
const wards=potionCount(ready.run,'ward'),dust=ready.run.goldDust||0;
assert(claimWaterworksRoom(ready,'supply'));
const spent=reload(ready);
assert.equal(potionCount(spent.run,'ward'),wards+2);
assert.equal(spent.run.goldDust,dust+3);
assert.equal(room(spent,'waterworks').waterworksTurns,undefined);
assert.equal(claimWaterworksRoom(spent,'replenish'),null);

function committedTrial(choice){
  const state=enter('ordeal',1554108428);
  const gold=state.run.gold,wards=potionCount(state.run,'ward'),dust=state.run.goldDust||0;
  assert(resolveEvent(state,choice)?.battle);
  const retry=reload(state),here=room(retry,'ordeal');
  assert.equal(retry.run.map.current,here.id);
  assert.deepEqual(here.event,{id:'watchTrial',status:'ready',committed:choice});
  assert.deepEqual(eventOptions(retry).choices.filter(item=>item.available).map(item=>item.id),[choice,'leave']);
  assert.equal(retry.run.gold,gold);
  assert.equal(potionCount(retry.run,'ward'),wards);
  return {retry,here,dust};
}
const {retry,here,dust:trialDust}=committedTrial('stand');
assert.equal(resolveEvent(retry,'sweep'),null);
assert(resolveEvent(retry,'stand')?.battle);
assert(clearRoom(retry,retry.run.hp));
assert.equal(here.lootGear.rar,'epic');
const cleared=reload(retry);
assert.equal(cleared.run.goldDust,trialDust+4);
assert.equal(resolveEvent(cleared,'stand'),null);

const skip=committedTrial('sweep').retry;
assert(resolveEvent(skip,'leave')?.skipped);
const passed=room(reload(skip),'ordeal');
assert.equal(passed.event.status,'spent');
assert.equal(passed.lootGear,undefined);
console.log('Waterworks turns and single reward, committed Ordeal retry, and permanent optional skip survive save/reload.');
