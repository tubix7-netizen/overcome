// node tests/gleaning57.mjs
// 이삭줍기: the meter, the sheaves, forge work that follows the hand, and honest advice.
import assert from 'node:assert/strict';
import {chainEars,earsFrom,gleanFoe,gleaned,nextRichSheaf,normalizeGleaning,sheafGrade,sheafSize} from '../gleaning.js';
import {ensureGear,gearQuality,gearUpgrades,gearVerdict,claimFieldGear,rollFieldGear,equipItem} from '../equipment.js';
import {spawnSheaf} from '../loot.js';
import {newGame,normalizeState} from '../journey.js';

{ // The count survives rooms and saves, and a broken save starts clean.
  const run={map:{}};let sheaves=0;
  for(let i=0;i<sheafSize*3;i++)if(gleanFoe(run,{role:'hound'},'normal'))sheaves++;
  assert.equal(sheaves,3);assert.equal(run.map.sheaves,3);assert.equal(gleaned(run).ears,0);
  for(const bad of [null,5,'x',[],{ears:-4,total:NaN},{ears:1e9,total:1e99}]){
    const r={glean:bad,map:{sheaves:'many'}};normalizeGleaning(r);
    assert(r.glean.ears>=0&&r.glean.ears<sheafSize&&Number.isInteger(r.glean.total));assert.equal(r.map.sheaves,0);
  }
  assert(earsFrom({elite:true},'elite')>earsFrom({},'normal'));assert(chainEars(5)>0&&!chainEars(4)&&!chainEars(0));
}
assert.deepEqual([1,2,3,4,5,6].map(sheafGrade),['','','rare','','','epic']);
assert.deepEqual(nextRichSheaf(0),{in:3,grade:'rare'});assert.deepEqual(nextRichSheaf(3),{in:3,grade:'epic'});
{ // The odds are a proper ladder.
  for(const r of [0,.0007,.004,.05,.3,.9]){const q=['legend','set','epic','rare','common'].indexOf(gearQuality('sheaf',r,0));assert(q>=0)}
  assert.equal(gearQuality('sheaf',.999,0),'common');
}
{ // One sheaf pays once.
  const s=normalizeState(newGame('sword'));ensureGear(s);
  const room={id:4,layoutSeed:9,kind:'normal'};
  const first=spawnSheaf(s,room,{x:0,z:0},1,'epic');
  if(first.length){
    const piece=first.find(d=>d.type==='fieldGear');assert(piece);
    assert(['epic','set','legend'].includes(piece.gear?.rar||piece.item?.rar||piece.rar));
    assert.equal(spawnSheaf(s,room,{x:0,z:0},1,'epic').length,0,'one sheaf pays once');
  }
  assert.deepEqual(spawnSheaf(s,room,{x:NaN,z:0},2),[]);assert.deepEqual(spawnSheaf(s,room,{x:0,z:0},0),[]);
}
{ // Forge work follows the hand; advice never talks a pilgrim out of a treasure.
  let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const s=normalizeState(newGame('sword')),run=ensureGear(s),bag=[];
  for(let i=0;i<60;i++){const item=rollFieldGear(s,random,{});if(!item)continue;claimFieldGear(s,item);bag.push(item.id)}
  const total=()=>run.inventory.reduce((n,i)=>n+(i.level||0),0);
  const armor=run.inventory.filter(i=>i.slot==='armor');assert(armor.length>=2);
  if(run.equipment.armor!==armor[0].id)equipItem(s,armor[0].id);
  armor[0].temperedFrom=armor[0].level||0;armor[0].level=(armor[0].level||0)+3;
  const before=total(),next=armor.find(i=>i.id!==armor[0].id&&(i.level||0)<3);
  if(next&&equipItem(s,next.id)){assert.equal(total(),before,'ranks move, none are made or lost');assert.equal(run.equipment.armor,next.id)}
  for(let round=0;round<6;round++){
    const up=gearUpgrades(s);if(!up.items.length)break;
    assert(new Set(up.items.map(i=>i.slot)).size===up.items.length);
    for(const i of up.items)assert(gearVerdict(s,run.inventory.find(q=>q.id===i.id)),'advice is about wearable gear');
    for(const i of up.items)if(run.equipment[i.slot]!==i.id)equipItem(s,i.id);
    if(round===5)assert.fail('advice must settle');
  }
  assert(Number.isFinite(run.maxHp));normalizeState(JSON.parse(JSON.stringify(s)));
}
console.log('Gleaning counts, pays once and survives a broken save.');
{ // The quick sweep melts only plain, unworn, unneeded pieces.
  const {sweepPlan,sweepGear}=await import('../equipment.js');
  let seed=11;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const s=normalizeState(newGame('bow')),run=ensureGear(s);run.phase='map';
  for(let i=0;i<80;i++){const item=rollFieldGear(s,random,{});if(item)claimFieldGear(s,item)}
  for(const i of gearUpgrades(s).items)if(run.equipment[i.slot]!==i.id)equipItem(s,i.id);
  const worn=JSON.stringify(run.equipment),fine=run.inventory.filter(i=>!['common','rare'].includes(i.rar)).length,dust=run.goldDust||0,plan=sweepPlan(s);
  assert(plan.ids.length>5&&plan.ids.every(id=>!Object.values(run.equipment).includes(id)));
  const done=sweepGear(s);assert.equal(done.count,plan.ids.length);assert.equal(run.goldDust-dust,plan.dust);assert.equal(done.dust,plan.dust);
  assert.equal(JSON.stringify(run.equipment),worn);assert.equal(run.inventory.filter(i=>!['common','rare'].includes(i.rar)).length,fine);
  assert.equal(sweepGear(s).count,0);run.phase='reward';assert.equal(sweepPlan(s).ids.length,0);
}
