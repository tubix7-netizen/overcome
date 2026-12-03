import assert from 'node:assert/strict';
import {encounterDetails} from '../encounters.js';
import {claimLoot} from '../equipment.js';
import {commissionHunt,huntOptions,huntTarget} from '../hunt.js';
import {clearRoom,eventOptions,loadSlot,newGame,resolveEvent,saveSlot,startChurch} from '../journey.js';

const slots=new Map();
globalThis.localStorage={setItem:(key,value)=>slots.set(key,value),getItem:key=>slots.get(key)??null};

function fixture(kind,eventId){
  const state=newGame();
  assert(startChurch(state,'ephesus',()=>.215));
  const run=state.run,map=run.map;
  const room=map.rooms.find(q=>q.kind===kind)||map.rooms.find(q=>q.kind==='normal');
  room.kind=kind;
  room.cleared=true;
  map.current=map.checkpoint=room.id;
  if(eventId)room.event={id:eventId,status:'ready'};
  run.gold=120;
  run.goldDust=10;
  return {state,run,map,room};
}

const {state,run,map}=fixture('workshop');
assert.equal(huntOptions(state).status,'ready');
assert(!commissionHunt(state,'bad-family','boots'));
assert(commissionHunt(state,'kindler','boots'));
assert.equal(huntOptions(state).status,'active');
assert.equal(run.gold,88);
assert(!commissionHunt(state,'watchman','weapon'));
const [trailId,captainId]=map.hunt.targets;
const captain=map.rooms.find(q=>q.id===captainId);
assert.equal(huntTarget(map,captain),'captain');
assert.equal(huntTarget(map,map.rooms.find(q=>q.id===trailId)),'trail');
map.current=captainId;
run.phase='combat';
assert(clearRoom(state,90));
assert.equal(captain.lootGear,undefined);
assert(saveSlot(1,state));
const resumed=loadSlot(1);
const trail=resumed.run.map.rooms.find(q=>q.id===trailId);
assert.equal(huntTarget(resumed.run.map,trail),'trail');
resumed.run.map.current=trailId;
resumed.run.phase='combat';
assert(clearRoom(resumed,90));
assert(!clearRoom(resumed,90));
assert.equal(huntTarget(resumed.run.map,trail),null);
assert.equal(resumed.run.goldDust,13);
assert.equal(trail.lootGear.family,'kindler');
assert.equal(trail.lootGear.slot,'boots');
assert.equal(claimLoot(resumed,trail).family,'kindler');
assert.equal(claimLoot(resumed,trail),null);

const exchange=fixture('event','reliquary');
exchange.run.items=['linen'];
const exchangeOptions=eventOptions(exchange.state);
assert.equal(exchangeOptions.choices.length,3);
assert(exchangeOptions.choices[0].description.includes('바울의 손수건'));
const chosen=exchangeOptions.choices[0].id;
assert(resolveEvent(exchange.state,chosen));
assert.deepEqual(exchange.run.items,[chosen]);
assert.equal(resolveEvent(exchange.state,chosen),null);

const chart=fixture('event','lostSurvey');
assert(eventOptions(chart.state).choices.some(choice=>choice.id==='mark'&&choice.available));
assert(resolveEvent(chart.state,'mark'));
assert.equal(chart.run.gold,102);
assert.equal(chart.map.rooms.filter(q=>q.surveyedCache&&q.hiddenCache&&!q.cleared).length,1);
assert(saveSlot(2,chart.state));
assert.equal(loadSlot(2).run.map.rooms.filter(q=>q.surveyedCache).length,1);

const trial=fixture('event','crackedMint');
assert.equal(encounterDetails('crackedMint').ambush.omen,'quake');
trial.run.wardPotions=0;
assert.equal(resolveEvent(trial.state,'quench'),null);
trial.run.wardPotions=1;
assert(resolveEvent(trial.state,'quench').battle);
assert.equal(trial.run.wardPotions,0);
assert(saveSlot(3,trial.state));
const retried=loadSlot(3);
assert(eventOptions(retried).choices.find(choice=>choice.id==='quench').available);
assert(!eventOptions(retried).choices.find(choice=>choice.id==='scavenge').available);
assert(resolveEvent(retried,'quench').battle);
assert(clearRoom(retried,90));
assert.equal(retried.run.goldDust,17);
assert.equal(retried.run.wardPotions,0);
assert.equal(resolveEvent(retried,'quench'),null);

console.log('Farming routes passed: targeted hunt completion, paid cache discovery, relic exchange, and one-time ambush payment after resume.');
