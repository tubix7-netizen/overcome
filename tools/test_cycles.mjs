// Repeat journeys: cycle tiers, per-cycle scaling, gear engraving, grand rarities and talents.
import assert from 'node:assert/strict';
import {newGame,newRun,die,startChurch,recordCycleClear,cycleInfo,saveSlot,loadSlot} from '../journey.js';
import {engraveItem,engraveCapacity,engraveOptions,releaseEngraving,inventoryItems,rollFieldGear,ascendQuality,gearStats,equipItem,sellItem} from '../equipment.js';
import {buyUpgrade,growthHero,upgradeOptions} from '../growth.js';
import {fieldWaves} from '../field-enemies.js';
import {createFight} from '../fight.js';
import {makeWorld} from '../world.js';

const memory=new Map();
globalThis.localStorage={setItem:(k,v)=>memory.set(k,String(v)),getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k)};
const seq=values=>{let i=0;return ()=>values[i++%values.length];};

// Tiers: three normal clears open hard, five hard clears open truth.
{
  const s=newGame();
  assert.equal(cycleInfo(s).round,1);
  assert.equal(recordCycleClear(s),null);assert.equal(recordCycleClear(s),null);
  assert.equal(recordCycleClear(s),'hard');
  assert.equal(s.difficulty,'hard');assert.equal(cycleInfo(s).round,4);
  for(let i=0;i<4;i++)assert.equal(recordCycleClear(s),null);
  assert.equal(recordCycleClear(s),'truth');
  assert.equal(s.difficulty,'truth');
  assert.equal(recordCycleClear(s),null);assert.equal(s.difficulty,'truth');
  assert.equal(cycleInfo(s).cycle,9);
  saveSlot(1,s);const back=loadSlot(1);
  assert.equal(back.cycle,9);assert.equal(back.difficulty,'truth');assert.deepEqual(back.clears,{normal:3,hard:5,truth:1});
}

// Each cycle brings more foes and other districts' captains.
{
  const room={id:3,layoutSeed:4242};
  const count=cycle=>fieldWaves(room,'ephesus','normal',0,'normal',false,cycle).flat().length;
  assert.deepEqual(fieldWaves(room,'ephesus','normal',0,'normal',false,0),fieldWaves(room,'ephesus','normal',0,'normal'));
  assert(count(4)>count(0)+4);
  const foreign=fieldWaves(room,'ephesus','normal',0,'normal',false,6).flat();
  assert(foreign.some(id=>['chain_hound','spring_archer','furnace_keeper','bell_keeper','gate_lancer','steam_oracle','mirror_echo','gilded_guard','abyss_lantern'].includes(id)));
}

// Foes hit harder and last longer each cycle; bosses open with later-stage moves.
{
  const arena={canWalk:()=>true,enemySpawns:[{x:0,z:5},{x:3,z:5},{x:-3,z:5}]};
  const firstFoe=cycle=>{
    const sim=createFight({hero:{weapon:'sword',x:0,z:0,maxHp:100,cycle},room:arena,kind:'boss',church:'ephesus'});
    for(let i=0;i<60;i++)sim.update(1/60);
    return sim.actors.find(a=>a.boss);
  };
  const base=firstFoe(0),later=firstFoe(4);
  assert(later.maxHp>base.maxHp*1.5,'cycle 4 boss is much sturdier');
  assert(later.damage>base.damage*1.2);
  assert(later.rotation.length>=base.rotation.length);
}

// Talents: bigger steps and a new guard rank.
{
  const s=newGame();s.talents=100;
  assert(upgradeOptions(s).find(u=>u.id==='hp').description.includes('+0 → +20'));
  const before=s.run.maxHp;assert(buyUpgrade(s,'hp'));assert.equal(s.run.maxHp,before+20);
  assert(buyUpgrade(s,'guard'));assert(Math.abs(growthHero(s).talentDefense-.03)<1e-9);
  assert.equal(engraveCapacity(s),2);assert(buyUpgrade(s,'covenant'));assert.equal(engraveCapacity(s),3);
}

// Gear engraving: the piece returns after a fall, with its forge ranks.
{
  const s=newGame();s.talents=50;
  const legend=rollFieldGear(s,()=>.31,{quality:'legend',slot:'armor'});legend.level=3;
  s.run.inventory.push(legend);equipItem(s,legend.id);
  assert(engraveItem(s,legend.id));assert.equal(s.talents,50-12);
  assert(!sellItem(s,legend.id),'engraved gear is not sold');
  assert(inventoryItems(s).find(i=>i.id===legend.id).engraved);
  assert(startChurch(s,'ephesus',()=>.2));
  assert(!engraveOptions(s).some(o=>o.canEngrave||o.canRelease),'engraving happens in the village');
  die(s);assert(newRun(s));
  const back=s.run.inventory.find(i=>i.covenant===legend.covenant);
  assert(back&&back.level===3&&back.rar==='legend');
  assert.equal(s.run.equipment.armor,back.id,'returned piece is worn again');
  assert(gearStats(s).defense>0);
  assert(releaseEngraving(s,back.id));
  die(s);s.run.phase='defeat';assert(newRun(s));
  assert(!s.run.inventory.some(i=>i.covenant===legend.covenant));
}

// Legends are stronger; transcendent and primordial appear only on hard and truth.
{
  const s=newGame();
  const legend=rollFieldGear(s,()=>.5,{quality:'legend',slot:'helm'});
  assert(legend.aff.filter(a=>!a.implicit).length>=5,'legends roll five options');
  assert.equal(ascendQuality(s,'legend',()=>0),'legend','normal never ascends');
  s.difficulty='hard';
  assert.equal(ascendQuality(s,'legend',()=>0),'transcend');
  assert.equal(ascendQuality(s,'transcend',()=>0),'transcend','primordial needs truth');
  s.difficulty='truth';
  assert.equal(ascendQuality(s,'legend',()=>0),'origin');
  const origin=rollFieldGear(s,seq([0,0,.4,.7,.2,.9,.1,.6,.3]),{quality:'legend',slot:'boots'});
  assert.equal(origin.rar,'origin');assert(origin.name.startsWith('태초의 '));
  assert(origin.imprint&&origin.imprint!==origin.legend,'primordial gear holds two powers');
  assert(origin.aff.filter(a=>a.greater).length>=2);
  const shown=inventoryItems({...s,run:{...s.run,inventory:[origin]}})[0];
  assert.equal(shown.rarity,'태초');
}

// Corrupted districts on hard and truth: tinted stone and hurting pools.
{
  const plain=makeWorld({kind:'normal',church:'smyrna',id:5,layoutSeed:7});
  const truth=makeWorld({kind:'normal',church:'smyrna',id:5,layoutSeed:7,corruption:2});
  assert.equal(truth.corruption,2);
  assert(truth.hazards.filter(h=>h.corrupt).length>=1);
  assert.equal(plain.hazards.filter(h=>h.corrupt).length,0);
  assert.equal(makeWorld({kind:'village',corruption:2}).corruption,0);
}
console.log('Cycles passed: tiers, scaling, talents, engraving, grand gear and corrupted maps.');
