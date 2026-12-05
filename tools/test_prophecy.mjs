import assert from 'node:assert/strict';
import {newGame,setPilgrim,startChurch,visitRoom,clearRoom,die,saveSlot,loadSlot,normalizeState} from '../journey.js';
import {exportBackup,importBackup} from '../legacy.js';
import {canWriteProphecy,deleteProphecy,maxProphecies,prophecyEntries,prophecyResources,restoreProphecy,writeProphecy} from '../prophecy.js';

const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)};
const clone=value=>JSON.parse(JSON.stringify(value));

const state=newGame();
state.prologueRead=true;
state.firstGuidesSeen=['combat'];
assert(setPilgrim(state,{name:'하은',gender:'female'}));
const hub=writeProphecy(state,'첫 쉼터',1000);
assert.equal(hub.phase,'hub');
assert.equal(hub.clearedRooms,0);
assert.equal(hub.church,null);

assert(startChurch(state,'ephesus',()=>.3));
const map=state.run.map,route=map.rooms.find(q=>q.id===0).neighbors;
const combat=route.map(id=>map.rooms.find(q=>q.id===id)).find(q=>q.kind==='normal'||q.kind==='elite');
assert(combat&&visitRoom(state,combat.id));
assert(!canWriteProphecy(state));
assert.equal(writeProphecy(state,'전투 중',1100),null);
assert(clearRoom(state,75));
state.run.gold=64;
state.run.level=3;
state.run.potions=2;
state.run.wardPotions=3;
state.run.gearSerial=1;
state.run.inventory=[{id:'gear-1',slot:'armor',rar:'rare',name:'순례 갑옷',aff:[{k:'hp',v:5}]}];
state.run.equipment={armor:'gear-1'};
state.run.artTraining={first:2};
state.run.villagePrayer='guard';
state.talents=14;
state.bestiary=['그림자'];
state.letters=1;
state.totalKills=26;
state.deaths=2;
state.promises=['fruit'];
const checkpoint=writeProphecy(state,'  에베소  순례  ',2000);
assert.equal(checkpoint.name,'에베소 순례');
assert.equal(checkpoint.level,3);
assert.equal(checkpoint.church,'ephesus');
assert.equal(checkpoint.roomKind,combat.kind);
assert.equal(checkpoint.clearedRooms,2);
assert.equal(checkpoint.churches,0);
assert.deepEqual(checkpoint.resources,{hp:75,heal:2,ward:3,gold:64});
assert.deepEqual(prophecyResources(state.run,30.2),{hp:31,heal:2,ward:3,gold:64});
assert.deepEqual(prophecyResources({hp:90,potions:1}),{hp:90,heal:1,ward:0,gold:0});
assert.deepEqual(prophecyEntries(state).map(entry=>entry.id),[checkpoint.id,hub.id]);
assert(state.prophecies.every(entry=>!Object.hasOwn(entry.snapshot,'prophecies')));
const recorded=clone(state.prophecies[0].snapshot);

state.run.phase='reward';
assert(!canWriteProphecy(state));
state.run.phase='map';
map.checkpoint=0;
assert(!canWriteProphecy(state));
map.checkpoint=combat.id;
combat.event={id:'lamp',status:'active'};
assert(!canWriteProphecy(state));
delete combat.event;
assert(canWriteProphecy(state));

// A subsequent automatic write and an actual defeat cannot overwrite the book.
state.run.gold=6;state.run.potions=0;state.run.kills=30;
state.run.inventory[0].name='나중 장비';
state.run.artTraining.first=4;
state.run.villagePrayer='haste';
state.bestiary.push('새 파수꾼');
state.letters=4;
state.promises.push('crown');
state.firstGuidesSeen.push('fieldLoot');
state.unlockedDifficulty='truth';
state.difficulty='hard';
state.run.phase='combat';
state.run.map.current=0;
assert(saveSlot(1,state));
assert.equal(state.run.phase,'combat');
assert.equal(state.run.map.current,0);
assert.equal(loadSlot(1).run.map.current,combat.id);
assert.equal(loadSlot(1).prophecies[0].snapshot.run.gold,64);
assert.deepEqual(prophecyEntries(loadSlot(1))[0].resources,checkpoint.resources);
assert(die(state)>0);
assert(state.talents>recorded.talents&&state.deaths>recorded.deaths&&state.totalKills>recorded.totalKills);
assert(!canWriteProphecy(state));
assert.equal(restoreProphecy(state,'no-entry'),false);
assert(restoreProphecy(state,checkpoint.id));
assert.equal(state.unlockedDifficulty,'truth');
assert.equal(state.prologueRead,true);
assert.deepEqual(state.firstGuidesSeen,['combat','fieldLoot']);
assert.deepEqual({...clone(state),firstGuidesSeen:undefined,prologueRead:undefined,prophecies:undefined,unlockedDifficulty:undefined},
  {...recorded,firstGuidesSeen:undefined,prologueRead:undefined,prophecies:undefined,unlockedDifficulty:undefined});
assert(!restoreProphecy(state,'no-entry'));
state.run.inventory[0].name='또 다른 미래';
assert(restoreProphecy(state,checkpoint.id));
assert.equal(state.run.inventory[0].name,'순례 갑옷');
assert.equal(state.run.map.current,combat.id);
assert(saveSlot(1,state));

const sibling=newGame();sibling.talents=37;
assert(saveSlot(2,sibling));
assert.deepEqual(prophecyEntries(loadSlot(2)),[]);
const backup=exportBackup();memory.clear();
assert.equal(importBackup(backup),2);
const restored=loadSlot(1);
assert.equal(loadSlot(2).talents,37);
assert.deepEqual(prophecyEntries(restored).map(entry=>entry.id),[checkpoint.id,hub.id]);
restored.villageBridgeReached=true;
assert(restoreProphecy(restored,hub.id));
assert.equal(restored.run.phase,'hub');
assert.equal(restored.run.map,null);
assert.equal(restored.talents,0);
assert.equal(restored.unlockedDifficulty,'truth');
assert.equal(restored.villageBridgeReached,true);
assert(!Object.hasOwn(restored.prophecies[0].snapshot,'villageBridgeReached'));

// Same-timestamp entries remain distinct. Reaching capacity requires explicit deletion.
while(prophecyEntries(restored).length<maxProphecies)assert(writeProphecy(restored,'동시 저장',2000));
const full=prophecyEntries(restored).map(entry=>entry.id);
assert.equal(new Set(full).size,maxProphecies);
assert.equal(writeProphecy(restored,'지워지면 안 되는 기록',2000),null);
assert.deepEqual(prophecyEntries(restored).map(entry=>entry.id),full);
assert(deleteProphecy(restored,hub.id));
assert(!deleteProphecy(restored,hub.id));
assert(writeProphecy(restored,'새 기록',2000));

// Malformed saved entries cannot break an otherwise valid slot. Strip any
// embedded book and reject unreachable maps, combat states and duplicate IDs.
const importable=clone(restored),valid=importable.prophecies[0];
valid.snapshot.prophecies=clone(importable.prophecies.slice(1));
const malformed=clone(importable.prophecies.find(entry=>entry.id===checkpoint.id));
malformed.id='bad-map';malformed.snapshot.run.map.rooms.pop();
const suspended=clone(valid);suspended.id='bad-phase';suspended.snapshot.run.phase='combat';
importable.prophecies=[malformed,suspended,valid,clone(valid)];
const checked=normalizeState(importable);
assert.deepEqual(prophecyEntries(checked).map(entry=>entry.id),[valid.id]);
assert(!Object.hasOwn(checked.prophecies[0].snapshot,'prophecies'));

console.log('Manual checkpoints, room resume, reward rollback, bounded history, backup restore and old slots passed.');
