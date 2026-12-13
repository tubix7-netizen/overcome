// node tests/rare-journey.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {validGrid,gridPoint} from '../dungeon-layout.js';
import {newGame,normalizeState,startChurch,visitRoom} from '../journey.js';
import {encounterDetails} from '../encounters.js';
import {rareId,detourAt,detourOdds} from '../rare-sites.js';
import {takeGift,turnSite,activeSite,vaultChoices,resonance} from '../rare-gifts.js';
import {lanternLegends,uniqueGear} from '../unique-gear.js';
import {doorKind} from '../service-route.js';
const tables=new Map([...detourOdds,[null,68]]);
assert.deepEqual(Object.fromEntries(detourOdds),{observatory:2,orchard:2,echoHall:2,vault:1,
  rareEvent:2,ordeal:3,waterworks:3,treasure:3,rest:8,event:6});
const bins=new Map();
for(let i=0;i<10000;i++){
  const kind=detourAt((i+.5)/10000);
  bins.set(kind,(bins.get(kind)||0)+1);
}
for(const [kind,pct] of tables)assert.equal(bins.get(kind),pct*100,kind);
const areas=[...CHURCH_IDS,...FINAL_IDS];
const counts=new Map(),samples=new Map(),plans=new Map(),doors=new Set(),distinct=new Set();
const draws=10000;
for(let i=0;i<draws;i++){
  const church=areas[i%areas.length];
  const s=newGame(),run=s.run;
  if(FINAL_IDS.includes(church)){
    run.clearedChurches=[...CHURCH_IDS];run.weapon='wand';
    run.clearedFinals=FINAL_IDS.slice(0,FINAL_IDS.indexOf(church));
  }
  assert(startChurch(s,church,()=>((Math.imul(i+1,2654435761)>>>0)/4294967296)));
  const m=run.map;
  assert(validGrid(m));
  if(!plans.has(church))plans.set(church,new Set());
  plans.get(church).add(m.grid.template);
  const r=new Map(m.rooms.map(q=>[q.id,q]));
  assert(r.size>=12&&r.size<=16);
  assert.equal(r.size,m.rooms.length);
  doors.add(r.get(0).neighbors.length);
  assert(r.get(0).neighbors.every(id=>r.get(id).kind==='normal'));
  assert.equal(r.get(15).neighbors.length,1);
  assert.equal(r.get(m.sealRoomId).kind,'elite');
  for(const service of ['shop','workshop'])assert.equal(m.rooms.filter(q=>q.kind===service).length,1);
  const visited=new Set([0]);
  for(const id of visited){
    const p=r.get(id);
    for(const other of p.neighbors){
      const q=r.get(other);
      assert(q.neighbors.includes(id));
      assert.equal(Math.abs(p.x-q.x)+Math.abs(p.y-q.y),1);
      visited.add(other);
    }
  }
  assert.equal(visited.size,r.size);
  const extra=m.rooms.filter(q=>tables.has(q.kind));
  assert(extra.length<=1);
  if(m.sideStory){
    assert(['ephesus','smyrna','thyatira'].includes(church));
    assert.equal(extra.length,0);
  }
  const room=extra[0];
  const kind=room?.kind==='event'&&encounterDetails(room.event.id).rare?'rareEvent':room?.kind??null;
  counts.set(kind,(counts.get(kind)||0)+1);
  if(!rareId(kind))continue;
  assert.equal(doorKind(m,room),'unknown');
  if(kind==='vault'){
    const [a,b]=vaultChoices(room);
    assert.equal(uniqueGear[a].slot,'weapon');assert.notEqual(uniqueGear[b].slot,'weapon');
    distinct.add(a);distinct.add(b);
  }
  if(!samples.has(kind))samples.set(kind,s);
}
for(const [kind,pct] of tables){
  const actual=counts.get(kind);
  assert(Math.abs(actual-draws*pct/100)<5*Math.sqrt(draws*pct/100*(1-pct/100)),kind+' frequency '+actual);
}
assert.equal(new Set([...plans.values()].flatMap(x=>[...x])).size,12);
assert([...plans.values()].every(v=>v.size===3));
assert.deepEqual(doors,new Set([1,2,3]));
assert.deepEqual(distinct,new Set(lanternLegends));
assert.equal(samples.size,4);
const reload=s=>normalizeState(JSON.parse(JSON.stringify(s)));
for(const [kind,s] of samples){
  const m=s.run.map,q=m.rooms.find(x=>x.kind===kind);
  const parent=m.rooms.find(x=>x.id===q.neighbors[0]);
  assert.equal(takeGift(s,q),null);
  parent.cleared=true;m.current=m.checkpoint=parent.id;
  assert(visitRoom(s,q.id));assert(activeSite(s,q));
  assert(!activeSite(s,{...q}));
  assert.equal(takeGift(s,q,'invalid'),null);
  s.run.visitingVillage=true;assert(!activeSite(s,q));delete s.run.visitingVillage;
  if(['observatory','echoHall'].includes(kind)){
    assert(!turnSite(s,q,-1));assert(!turnSite(s,q,5));
    const a=turnSite(s,q,0);
    assert.deepEqual(resonance(reload(s).run.map.rooms.find(x=>x.id===q.id)),a);
    const broken=JSON.parse(JSON.stringify(s));
    broken.run.map.rooms.find(x=>x.id===q.id).tones=[812];
    assert(!reload(broken).run.map.rooms.find(x=>x.id===q.id).tones);
    for(const [i,goal] of a.target.entries()){
      for(let n=0;resonance(q).values[i]!==goal;n++){assert(n<a.base);assert(turnSite(s,q,i))}
    }
    assert(resonance(q).solved);assert.equal(turnSite(s,q,0),null);
  }
  const choice=kind==='vault'?vaultChoices(q)[0]:kind==='orchard'?'pearl':undefined;
  const {run}=s,{maxHp,gracePending,rerolls,goldDust}=run;
  const reward=takeGift(s,q,choice);assert(reward);
  if(kind==='vault')assert.equal(reward.item.unique,choice);
  if(kind==='orchard')assert.equal(run.maxHp,maxHp+24);
  if(kind==='observatory'){
    assert.equal(run.gracePending,(gracePending||0)+1);
    assert.equal(run.rerolls,(rerolls||0)+2);
  }
  if(kind==='echoHall')assert.equal(run.goldDust,(goldDust||0)+8);
  assert.equal(takeGift(s,q,choice),null);
  const restored=reload(s),rest=restored.run.map.rooms.find(x=>x.id===q.id);
  assert.equal(rest.siteReceipt,reward.message);assert.equal(takeGift(restored,rest,choice),null);
  assert(visitRoom(restored,parent.id));assert(visitRoom(restored,q.id));assert(!activeSite(restored,rest));
  const bad=JSON.parse(JSON.stringify(s));
  bad.run.map.grid.template={toString:0};assert(!normalizeState(bad));
}
// Before route templates, 4-by-4 saves used their numeric id as the grid address.
assert.deepEqual(gridPoint({},{id:13,x:0,y:0}),{x:1,y:3});
console.log('Checked '+draws+' journeys across ten districts, rare room persistence and rewards.',Object.fromEntries(counts));
