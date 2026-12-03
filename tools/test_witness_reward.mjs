import assert from 'node:assert/strict';
import {antipasComplete} from '../antipas-record.js';
import {newGame,newRun,startChurch,discoverAntipas,visitRoom,clearRoom,abandonChurch,die,saveSlot,loadSlot} from '../journey.js';
import {inventoryItems} from '../equipment.js';

function reachEntrance(state){
  assert(startChurch(state,'pergamum',()=>.34));
  const map=state.run.map;
  const host=map.rooms.find(room=>room.id===map.antipas.host);
  host.cleared=true;
  map.current=map.checkpoint=host.id;
  return discoverAntipas(state);
}

const state=newGame(),trial=reachEntrance(state),host=state.run.map.current;
assert(visitRoom(state,trial.id));
assert.equal(clearRoom(state,0),false);
assert.equal(antipasComplete(state),false);
saveSlot(1,state);
const interrupted=loadSlot(1);
assert(!antipasComplete(interrupted));
assert.equal(interrupted.run.map.current,host);
assert(visitRoom(interrupted,trial.id));
assert(clearRoom(interrupted,27));
const gifts=inventoryItems(interrupted).filter(item=>item.rar==='legend');
assert.equal(gifts.length,1);
assert(gifts[0].legend);
assert.equal(clearRoom(interrupted,27),false);
saveSlot(1,interrupted);
const won=loadSlot(1);
assert(antipasComplete(won));
assert(inventoryItems(won).some(item=>item.id===gifts[0].id));
assert(visitRoom(won,host));
assert(!won.run.map.rooms.some(room=>room.kind==='antipasTrial'));
assert(abandonChurch(won));
assert(inventoryItems(won).some(item=>item.id===gifts[0].id));
assert(startChurch(won,'pergamum',()=>.68));
assert(!won.run.map.antipas);
die(won);
assert(newRun(won));
assert(antipasComplete(won));
assert(startChurch(won,'pergamum',()=>.75));
assert(!won.run.map.antipas);
const second=newGame();
assert(reachEntrance(second));
saveSlot(2,second);
assert(!antipasComplete(loadSlot(2)));
console.log('Witness trial is replayable after interruption, retires after one victory per save and grants one persistent legendary on victory.');
