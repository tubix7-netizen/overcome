import assert from 'node:assert/strict';
import {clearRoom,newGame,startChurch,visitRoom} from '../journey.js';
import {potionCount} from '../potions.js';
import {prepareInVillage,villagePrayer,villageServiceOptions} from '../village-care.js';

const state=newGame(),run=state.run;
const resources={mana:12,maxMana:65};
run.hp=30;run.gold=20;
assert(prepareInVillage(run,'rest','refresh',resources));
assert.equal(run.hp,run.maxHp);
assert.equal(run.mana,65);
assert.equal(prepareInVillage(run,'rest','refresh',{mana:65,maxMana:65}),'');

const oils=potionCount(run,'heal'),wards=potionCount(run,'ward');
assert(prepareInVillage(run,'supplies','relief',resources));
assert.equal(prepareInVillage(run,'supplies','relief',resources),'');
assert.equal(run.gold,20);
assert.equal(potionCount(run,'heal'),oils+1);
assert(prepareInVillage(run,'supplies','ward',resources));
assert.equal(run.gold,0);
assert.equal(potionCount(run,'ward'),wards+1);
assert.equal(prepareInVillage(run,'supplies','heal',resources),'');
assert.equal(potionCount(run,'heal'),oils+1);

run.clearedChurches.push('ephesus');run.gold=30;run.vows={fasting:true};
assert(villageServiceOptions(run,'supplies',resources).every(offer=>offer.disabled));
assert.equal(prepareInVillage(run,'supplies','relief',resources),'');
delete run.vows;
assert(prepareInVillage(run,'supplies','relief',resources));
assert.equal(potionCount(run,'heal'),oils+2);

assert(prepareInVillage(run,'provisions','courage',resources));
assert.equal(villagePrayer(run).damageMultiplier,1.10);
assert(prepareInVillage(run,'provisions','shelter',resources));
assert.equal(villagePrayer(run).incomingDamageMultiplier,.88);
assert.equal(villagePrayer(run).damageMultiplier,undefined);
assert(startChurch(state,'smyrna',()=>.8));
assert(villagePrayer(run));
const entry=run.map.rooms.find(room=>room.id===run.map.current);
const next=run.map.rooms.find(room=>entry.neighbors.includes(room.id)&&['normal','elite','mid'].includes(room.kind));
assert(next);
assert(visitRoom(state,next.id));
assert.equal(run.phase,'combat');
assert.equal(prepareInVillage(run,'provisions','courage',resources),'');
assert.equal(clearRoom(state,run.hp),true);
assert.equal(villagePrayer(run),null);
