import assert from 'node:assert/strict';
import {antipasExit,availableRooms,clearRoom,clearedTravel,discoverAntipas,newGame,normalizeState,startChurch,visitRoom} from '../journey.js';
import {makeWorld} from '../world.js';
import {antipasEvacuation,antipasEvacuationGoal} from '../pergamum-trial.js';

function route(map,target){
  const rooms=new Map(map.rooms.map(room=>[room.id,room]));
  const frontier=[[0]],seen=new Set([0]);
  for(const path of frontier){
    const id=path.at(-1);
    if(id===target)return path;
    for(const next of rooms.get(id).neighbors){
      if(next===15||seen.has(next))continue;
      seen.add(next);frontier.push([...path,next]);
    }
  }
}

function makeRoom(map,id){
  const room=map.rooms.find(room=>room.id===id);
  const neighbors=room.neighbors.map(neighborId=>{
    const other=map.rooms.find(candidate=>candidate.id===neighborId);
    return {id:other.id,kind:other.kind,...(antipasExit(map,id,other.id)||{dx:other.x-room.x,dz:room.y-other.y})};
  });
  return makeWorld({church:'pergamum',...room,neighbors,
    hiddenPassage:map.antipas?.host===id&&!map.antipas.discovered?map.antipas:null});
}

const snapshot=state=>JSON.parse(JSON.stringify(state));
for(let i=0;i<192;i++){
  const state=newGame();
  assert(startChurch(state,'pergamum',()=>i/192));
  const {map}=state.run,passage=map.antipas;
  assert(passage&&!passage.discovered);
  assert.equal(map.rooms.some(room=>room.kind==='antipasTrial'),false);
  assert.equal(discoverAntipas(state),null);
  assert(route(map,map.sealRoomId));

  const before=makeRoom(map,passage.host),clue=before.objects.find(o=>o.type==='antipasClue');
  assert(clue&&before.canWalk(clue.x,clue.z));
  assert(before.findPath(before.spawn.x,before.spawn.z,clue.x,clue.z).length);
  assert(!before.doors.some(door=>door.dx===passage.dx&&door.dz===passage.dz));

  for(const id of route(map,passage.host).slice(1)){
    assert(visitRoom(state,id));
    if(state.run.phase==='combat')assert(clearRoom(state,80));
  }
  const witness=discoverAntipas(state);
  assert.equal(witness.kind,'antipasTrial');
  assert.equal(discoverAntipas(state),null);
  assert.equal(map.rooms.filter(room=>room.kind==='antipasTrial').length,1);
  assert.deepEqual(antipasExit(map,passage.host,witness.id),{dx:passage.dx,dz:passage.dz});

  const open=makeRoom(map,passage.host);
  const entrance=open.doors.find(door=>door.target===witness.id&&door.antipas);
  assert(entrance&&open.findPath(open.spawn.x,open.spawn.z,entrance.x-entrance.dx,entrance.z-entrance.dz).length);
  assert(!open.objects.some(o=>o.type==='antipasClue'));
  const arena=makeRoom(map,witness.id),[exit]=arena.doors;
  assert(arena.enemySpawns.length>=4);
  assert.equal(arena.doors.length,1);
  assert.equal(exit.target,passage.host);
  assert(arena.findPath(arena.spawn.x,arena.spawn.z,exit.x-exit.dx,exit.z-exit.dz).length);
  for(const side of [-1,1])for(let x=antipasEvacuation.start.x-1.90;x<=antipasEvacuation.exit.x;x+=.20){
    assert(arena.canWalk(x,antipasEvacuation.start.z+side*.41,.24),'the evacuation lanes remain open in the rendered court');
  }
  assert(arena.canWalk(antipasEvacuation.exit.x,antipasEvacuation.exit.z,.55));

  assert(visitRoom(state,witness.id));
  assert.equal(state.run.phase,'combat');
  const resumed=normalizeState(snapshot(state));
  assert.equal(resumed.run.map.current,passage.host);
  assert(availableRooms(resumed).some(room=>room.kind==='antipasTrial'));
  assert.deepEqual(resumed.run.map.rooms.at(-1),witness);

  assert(clearRoom(state,80,{rescuedGroups:antipasEvacuationGoal}));
  assert(normalizeState(snapshot(state)).run.map.antipas);
  assert.deepEqual(availableRooms(state).map(room=>room.id),[passage.host]);
  assert(!clearedTravel(state,15));
  if(i%2)assert(clearedTravel(state,passage.host));
  else assert(visitRoom(state,passage.host));
  assert.equal(map.antipas,undefined);
  assert(!map.rooms.some(room=>room.kind==='antipasTrial'));
  assert(!availableRooms(state).some(room=>room.kind==='antipasTrial'));
  assert.equal(normalizeState(snapshot(state)).run.map.antipas,undefined);
}
const old=newGame();
assert(startChurch(old,'pergamum',()=>.62));
const expected=old.run.map.antipas;
delete old.run.map.antipas;
assert.deepEqual(normalizeState(snapshot(old)).run.map.antipas,expected);

const next=newGame();next.pergamumWitnessWon=true;
assert(startChurch(next,'pergamum',()=>.62));
assert.equal(next.run.map.antipas,undefined);
const anotherSlot=newGame();assert(startChurch(anotherSlot,'pergamum',()=>.62));
assert(anotherSlot.run.map.antipas);
console.log('192 Pergamum seeds: optional reachable tablets, hidden door discovery, safe resume, and one trial per save slot.');
