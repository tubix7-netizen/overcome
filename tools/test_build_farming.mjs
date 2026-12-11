import assert from 'node:assert/strict';
import {ensureGear,gearStats,imprintGear,imprintOptions,imprintCost,inventoryItems,rollFieldGear,salvageGear,shopOffers,buyOffer,equipItem,gearQuality} from '../equipment.js';
import {spawnEnemyLoot,trophyCatalog} from '../loot.js';
import {fieldWaves} from '../field-enemies.js';
import {createFight} from '../fight.js';
import {newGame,startChurch,normalizeState,newRun,runRecord} from '../journey.js';
import {encounterOptions,chooseEncounter} from '../encounters.js';

function game(church='ephesus'){
  const state=newGame();
  state.run.weapon='sword';
  assert(startChurch(state,church,()=>.21));
  return state;
}
const seq=values=>{let i=0;return ()=>values[i++%values.length]};

// Bezalel's imprint: salvage a legend, engrave its power on a heroic piece, and wear it.
{
  const state=game(),run=ensureGear(state);
  const legend=rollFieldGear(state,seq([.4,.1,.6,.3,.7,.2,.5]),{quality:'legend',slot:'belt'});
  const plain=rollFieldGear(state,seq([.3,.5,.2,.8,.4]),{quality:'epic',slot:'helm'});
  run.inventory.push(legend,plain);
  assert(salvageGear(state,legend.id));
  const [power]=imprintOptions(state);
  assert.equal(power.id,legend.legend,'salvage records the power');
  run.goldDust=imprintCost-1;
  assert(!imprintGear(state,plain.id,power.id),'imprint costs gold dust');
  run.goldDust=imprintCost;
  assert(imprintGear(state,plain.id,power.id));
  assert.equal(run.goldDust,0);
  assert(!gearStats(state).legendPowers.includes(power.id),'unworn imprint does nothing');
  equipItem(state,plain.id);
  assert(gearStats(state).legendPowers.includes(power.id),'worn imprint grants the power');
  assert.match(inventoryItems(state).find(i=>i.id===plain.id).imprintLine,/^각인 · /);
  // A bad imprint id from an old or edited save is dropped on load.
  const copy=JSON.parse(JSON.stringify(state));copy.run.inventory.find(i=>i.id===plain.id).imprint='nonsense';
  const loaded=normalizeState(copy);ensureGear(loaded);
  assert.equal(loaded.run.inventory.find(i=>i.id===plain.id).imprint,undefined);
}

// Sealed bundles: the slot is chosen, the quality is hidden until bought.
{
  const state=game(),run=ensureGear(state);
  const shop=run.map.rooms.find(q=>q.kind==='shop');
  run.map.current=shop.id;run.gold=500;
  const sealed=shopOffers(state).filter(o=>o.kind==='sealed');
  assert.deepEqual(sealed.map(o=>o.slot),['weapon','armor','helm']);
  const before=run.inventory.length;
  assert(buyOffer(state,'sealed:armor'));
  assert.equal(run.inventory.length,before+1);
  assert.equal(run.inventory.at(-1).slot,'armor');
  assert.equal(shopOffers(state).find(o=>o.id==='sealed:armor').remaining,0,'one bundle per slot');
  assert(!buyOffer(state,'sealed:armor'));
}

// Tribulation makes rare results likelier.
{
  const roll=.005;
  assert.equal(gearQuality('boss',roll,0),'epic');
  assert.equal(gearQuality('boss',roll,6),'legend');
}

// Rare foes: the tax collector and surprise elites appear in a few normal rooms only.
{
  let publicans=0,champions=0;
  for(let seed=1;seed<=600;seed++){
    const waves=fieldWaves({layoutSeed:seed*7919},'ephesus','normal',1,'hard');
    publicans+=waves.flat().filter(role=>role==='publican').length;
    champions+=waves.some(w=>w.champion)?1:0;
  }
  assert(publicans>6&&publicans<70,'tax collectors are rare: '+publicans);
  assert(champions>10&&champions<90,'surprise elites are rare: '+champions);
  assert(!fieldWaves({layoutSeed:5},'ephesus','elite',1,'hard').flat().includes('publican'));
}
{
  // Caught: a ring of gold and one piece of gear.
  const state=game(),room=state.run.map.rooms.find(q=>q.kind==='normal');
  state.run.map.current=room.id;state.run.phase='combat';
  const drops=spawnEnemyLoot(state,room,{role:'publican',rewardKey:'0/3'},{x:1,z:1});
  assert.equal(drops.filter(d=>d.type==='fieldGold').length,4);
  assert.equal(drops.filter(d=>d.type==='fieldGear').length,1);
  assert.deepEqual(spawnEnemyLoot(state,room,{role:'publican',rewardKey:'0/3'},{x:1,z:1}),[]);
}
{
  // Uncaught: he runs and slips away, leaving the room to finish.
  const hero={weapon:'sword',x:0,z:0,hp:300,maxHp:300};
  let room=null,seed=1;
  for(;seed<4000;seed++){
    const waves=fieldWaves({layoutSeed:seed},'ephesus','normal',0,'normal');
    if(waves[0].includes('publican')){room={layoutSeed:seed,id:3};break}
  }
  assert(room,'a seed with a tax collector exists');
  const fight=createFight({hero,room:{...room,canWalk:()=>true,enemySpawns:[{x:0,z:5}]},kind:'normal',church:'ephesus'});
  const find=()=>fight.actors.find(e=>e.role==='publican');
  for(let i=0;i<30;i++)fight.update(1/60);
  const publican=find();
  assert(publican,'the tax collector takes the field');
  {
    const start=Math.hypot(publican.x-hero.x,publican.z-hero.z);
    for(let i=0;i<60;i++)fight.update(1/60);
    assert(Math.hypot(publican.x-hero.x,publican.z-hero.z)>start,'he runs from the pilgrim');
    for(let i=0;i<60*12;i++)fight.update(1/60);
    assert(publican.escaped,'he slips away in time');
  }
}

// The wilderness: turning away is answered with more than kneeling gives.
{
  const state=game(),run=state.run;
  const event={id:'wilderness',status:'ready'};
  const options=encounterOptions(run,event,7);
  assert.equal(options.rare,true);
  assert.deepEqual(options.choices.map(c=>c.id),['kneel','refuse']);
  const max=run.maxHp;
  const kneel=chooseEncounter(structuredClone(run),{...event},'kneel',7);
  assert.equal(kneel.gear.quality,'legend');
  const refused=chooseEncounter(run,event,'refuse',7);
  assert.equal(run.maxHp,max+10);assert.equal(run.hp,run.maxHp);
  assert.equal(refused.gear.greater,true);
}

// Trophy shelf and run cards.
{
  const catalog=trophyCatalog({trophies:['nicolas'],trophyPity:{balak:2}});
  assert.equal(catalog.length,16);
  assert(catalog.find(t=>t.id==='nicolas').found);
  assert.equal(catalog.find(t=>t.id==='balak').pity,2);
  assert.match(catalog.find(t=>t.id==='balak').source,/버가모/);
  const state=game();state.run.phase='defeat';state.run.level=4;
  assert(newRun(state));
  assert.equal(state.runRecords.length,1);
  assert.equal(state.runRecords[0].outcome,'rest');
  assert.equal(state.runRecords[0].level,4);
  assert.equal(runRecord({weapon:'bow',phase:'complete'}).outcome,'complete');
}
console.log('Imprints, sealed bundles, tribulation odds, tax collector, surprise elites, wilderness, trophies and run cards passed.');
