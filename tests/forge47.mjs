import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHURCH_IDS} from '../campaign.js';
import {forgeStatus,churchPressure} from '../church-balance.js';
import {cardStorage,importPreviousSlots} from '../card-storage.js';
import {createFight} from '../fight.js';
import {newGame,loadSlot,saveSlot,deleteSlot,normalizeState,startChurch,claimPromise,rewardOptions} from '../journey.js';
import {rollFieldGear,claimFieldGear,gearStats,equipItem,upgradeItem,upgradePreview,reforgeGear,salvageGear,imprintGear} from '../equipment.js';

function spawn(rank,kind='normal',difficulty='normal',options={}){
  const hero={weapon:'sword',x:0,z:0};
  const sim=createFight({hero,kind,rank,wrath:rank>=3,difficulty,room:{canWalk:()=>true},...options});
  for(let i=0;i<28;i++)sim.update(1/60);
  return sim.actors[1];
}
for(const difficulty of ['normal','hard','truth']){
  for(const kind of ['normal','elite','mid','boss']){
    let before=spawn(0,kind,difficulty);
    if(kind==='normal'&&difficulty==='normal')assert.equal(before.maxHp,66);
    for(let rank=1;rank<=7;rank++){
      const e=spawn(rank,kind,difficulty);
      assert.equal(e.role,before.role);
      assert.ok(e.maxHp>before.maxHp*1.24);
      assert.ok(e.damage>before.damage*1.20);
      assert.equal(e.wind,before.wind,'attack warning is preserved');
      before=e;
    }
  }
}
assert.deepEqual(churchPressure(7),churchPressure(999));
assert.deepEqual(churchPressure(-1),{field:1,boss:1,damage:1});
assert.equal(spawn(6,'normal','normal',{training:true}).maxHp,251);
const first=spawn(0,'normal','normal',{room:{id:1,layoutSeed:911,openingDrill:true,canWalk:()=>true}});
assert.equal(first.role,'opening_archer');
assert.equal(first.maxHp,15);

const state=newGame(),run=state.run;
const grant=(slot,quality='rare')=>{
  const gear=rollFieldGear(state,()=>.62,{quality,slot});
  assert.ok(claimFieldGear(state,gear));
  return gear;
};
const armor=grant('armor'),boots=grant('boots'),spare=grant('helm');
run.gold=10000;
for(const i of [armor,boots])assert.ok(equipItem(state,i.id));
const base=gearStats(state);
assert.ok(upgradeItem(state,spare.id));
assert.deepEqual(gearStats(state),base,'bag ranks do not apply');
for(const i of [armor,boots]){
  const old=gearStats(state),offer=upgradePreview(state,i),gold=run.gold;
  assert.ok(upgradeItem(state,i.id));
  const next=gearStats(state);
  assert.equal(gold-run.gold,offer.cost);
  assert.equal(next.attackBonus-old.attackBonus,i===armor?2:3);
  assert.ok(next.defense>old.defense);
  assert.equal(next.forgeLevels,old.forgeLevels+1);
  assert.equal(offer.changes.find(c=>c.key==='defense').after,next.defense);
  assert.equal(offer.changes.find(c=>c.key==='openingBonus').after,next.openingBonus);
}
const before=gearStats(state);
assert.equal(before.openingBonus,.04);
assert.ok(equipItem(state,boots.id));
assert.equal(gearStats(state).forgeLevels,1);
assert.ok(equipItem(state,boots.id));
assert.deepEqual(gearStats(state),before);
for(let i=1;i<5;i++)assert.ok(upgradeItem(state,armor.id));
assert.equal(upgradeItem(state,armor.id),false);
const after=gearStats(state);
assert.deepEqual(gearStats(normalizeState(structuredClone(state))),after);
run.gold=0;
assert.equal(upgradeItem(state,boots.id),false);
assert.equal(gearStats(state).forgeLevels,6);

assert.equal(run.phase,'hub');
const legendary=grant('weapon','legend');
assert.ok(legendary.legend);
assert.ok(salvageGear(state,legendary.id));
assert.equal(salvageGear(state,legendary.id),false);
assert.equal(salvageGear(state,armor.id),false);
assert.ok(salvageGear(state,spare.id));
assert.ok(reforgeGear(state,armor.id,0,()=>.15));
assert.ok(imprintGear(state,armor.id,legendary.legend));
assert.equal(run.goldDust,1);
assert.equal(gearStats(state).forgeLevels,6);
const bag=grant('shield');
run.phase='combat';run.goldDust=20;
assert.equal(salvageGear(state,bag.id),false);
assert.equal(reforgeGear(state,armor.id,0),false);
assert.equal(imprintGear(state,boots.id,legendary.legend),false);
run.phase='hub';

// A replay must never advance difficulty, even if it awards a missing blessing.
run.clearedChurches=CHURCH_IDS.slice(0,2);
const status=forgeStatus(run,6);
assert.equal(status.target,5);
assert.ok(startChurch(state,CHURCH_IDS[0],()=>.37));
run.map.current=15;run.phase='reward';
assert.ok(claimPromise(state,rewardOptions(state)[0]?.id??null));
assert.deepEqual(forgeStatus(run,6),status);
assert.deepEqual(run.clearedChurches,CHURCH_IDS.slice(0,2));

function sword(openingBonus,exposed,skill){
  const hits=[],hero={x:0,z:0,weapon:'sword',openingBonus,artUnlocks:{first:true}};
  const sim=createFight({hero,kind:'normal',room:{canWalk:()=>true},onHit:h=>hits.push(h)});
  for(let i=0;i<28;i++)sim.update(1/60);
  const foes=sim.actors.slice(1);
  foes.forEach((e,i)=>Object.assign(e,{x:i*7,z:1.8,kitStunUntil:10,hp:2000,maxHp:2000,exposedUntil:exposed?10:0}));
  if(skill)assert.ok(sim.useSkill(0));
  else {assert.ok(sim.attackDown());assert.ok(sim.attackUp())}
  for(let i=0;i<60&&!hits.length;i++)sim.update(1/60);
  assert.equal(hits[0].who,'enemy');
  return hits[0].damage;
}
assert.equal(sword(.3,true,false),sword(0,true,false));
assert.equal(sword(.3,false,true),sword(0,false,true));
assert.ok(sword(.3,true,true)>sword(0,true,true));

// Preserve original, malformed, deleted and separately saved records.
const original=newGame();
original.run.lamp={id:'star'};
original.run.lampTrials=4;
assert.ok(startChurch(original,'smyrna',()=>.6));
const key='wao.pilgrimage.slot.',data=JSON.stringify(original);
const store=new Map([[key+1,data],[key+2,data],[key+3,'invalid']]);
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
assert.ok(saveSlot(2,state));
const paid=cardStorage.getItem(key+2);
assert.equal(importPreviousSlots(normalizeState),1);
const restored=loadSlot(1);
assert.equal(restored.run.church,'smyrna');
assert.equal(restored.run.lamp,undefined);
assert.equal(restored.run.entryLoadout.lamp,undefined);
assert.equal(cardStorage.getItem(key+2),paid);
assert.equal(loadSlot(3),null);
assert.ok(deleteSlot(1));
assert.equal(importPreviousSlots(normalizeState),0);
assert.equal(store.get(key+1),data);
assert.equal(store.get(key+2),data);
assert.equal(store.get(key+3),'invalid');
delete globalThis.localStorage;
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
assert.doesNotMatch(app,/lampDraft|lampInstruments|forkButtons|길을 밝힐 등불|지도에서 지나온 방으로 이동/);
console.log('47: all ranks and difficulties, forge, openings, revisits and isolated 42 saves passed.');
