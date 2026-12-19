import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CAMPAIGN,CHURCH_IDS} from '../campaign.js';
import {newGame,availableAreas,blessingChance,PROMISES,startChurch} from '../journey.js';
import {hasDeparted} from '../pilgrimage-legacy.js';
import {gearStats} from '../equipment.js';
import {forgeStatus} from '../church-balance.js';
import {makeWorld} from '../world.js';
import {travelMap} from '../travel.js';
import {townGoal} from '../village-streets.js';
import {walkedDoor,suggestedGate} from '../passages.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const app=read('app.js');
// Exercise the actual event callbacks without starting the WebGL renderer.
// The map is drawn by travel.js. Only its graphics and the panel shell are stubs.
const noop=()=>{};
function element(tag){
  const children=[],attrs={};
  return {tag,children,attrs,dataset:{},style:{},classList:{add:noop},
    append(...items){children.push(...items)},
    prepend(...items){children.unshift(...items)},
    replaceChildren(...items){children.splice(0,children.length,...items)},
    setAttribute(key,value){attrs[key]=value},
    click(){if(!this.disabled)this.onclick()},
    getContext(){return this.width===100?{translate:noop,beginPath:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop,fillRect:noop}:null}
  };
}
function descendants(node){return [node,...node.children.flatMap(descendants)]}
const names=['churchGuide','guideTown','villageMapTarget','villageBridgePath',
  'controlsAvailable','walkThroughDoor','through','enterTravel'];
const functions=names.map(name=>{
  const match=app.match(new RegExp('^function '+name+'\\([^]*?^\\}','m'));
  assert.ok(match,'Missing handler '+name);
  return match[0];
}).join('\n');
// Guard the call graph as well as the runtime checks below. No HUD, map,
// or title shortcut may pass a destination ID to an entry function.
const code=app.replace(/\/\/[^\n]*/g,'');
for(const name of ['walkThroughDoor','through','enterTravel','startChurch']){
  assert.equal((code.match(new RegExp('\\b'+name+'\\b','g'))||[]).length,2,
    name+' should have one declaration/import and one caller');
}
const village=makeWorld({kind:'village'});
const gates=village.doors.filter(d=>d.churchGate);
assert.equal(gates.length,7);
function fixture(s=newGame()){
  const body=element('div'),starts=[],loads=[];
  const ctx={s,r:()=>s.run,world:village,village,hero:{...village.spawn},place:'village',mode:'world',
    sim:{locked:false},bossShot:0,transition:0,transitionAction:null,practice:false,pendingPickup:null,
    townRoute:null,villageTrail:null,clock:0,doorGrace:0,CHURCH_IDS,CAMPAIGN,PROMISES,
    gearStats,forgeStatus,blessingChance,availableAreas,hasDeparted,travelMap,townGoal,walkedDoor,suggestedGate,
    destinationName:id=>CAMPAIGN[id].name,dist:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),
    $:()=>body,panel:()=>body.replaceChildren(),largeMap:noop,sound:noop,toast:noop,
    resetInput:noop,returnWorld:noop,save:noop,rememberCombatResources:noop,collectGold:noop,
    fade:fn=>fn(),loadRoom:(from,first)=>loads.push(first),showEphesusEntrance:noop,
    startChurch(state,target){starts.push(target);return startChurch(state,target,()=>.42)}
  };
  runInNewContext(functions,ctx);
  ctx.churchGuide();
  const nodes=descendants(body);
  const pins=nodes.filter(n=>n.className==='travel-pin');
  const guide=nodes.find(n=>n.className?.split(' ').includes('atlas-enter'));
  assert.equal(pins.length,7);
  assert.equal(nodes.filter(n=>n.tag==='button').length,8);
  return {ctx,pins,guide,starts,loads};
}

globalThis.document={createElement:element,createElementNS:(_,tag)=>element(tag)};
try{
  for(const [i,id] of CHURCH_IDS.entries()){
    const {ctx,pins,guide,starts,loads}=fixture();
    const gate=gates.find(g=>g.target===id);
    const before=structuredClone(ctx.s.run);
    pins[i].click();
    assert.equal(pins[i].attrs['aria-pressed'],'true');
    assert.equal(ctx.townRoute,null);
    assert.equal(guide.textContent,'지도에 길 표시');
    assert.equal(guide.attrs['aria-label'],CAMPAIGN[id].name+' 문까지 길 표시');
    guide.click();
    assert.equal(ctx.townRoute,id);
    const path=ctx.villageBridgePath();
    assert.deepEqual(path.at(-1),{x:gate.x,z:gate.z});
    assert.deepEqual(ctx.hero,village.spawn);
    assert.deepEqual(ctx.s.run,before);
    assert.deepEqual(starts,[]);
    assert.deepEqual(loads,[]);
    assert(ctx.doorGrace>0);
    ctx.doorGrace=0;
    ctx.enterTravel(id);
    ctx.enterTravel({...gate});
    ctx.enterTravel(village.doors.find(d=>d.waypoint));
    // A stationary click, a push without movement input, and a sealed
    // threshold must all be inert, even at the selected destination.
    ctx.hero={x:gate.x-.1*gate.dx,z:gate.z-.1*gate.dz};
    const input=[gate.dx,gate.dz],from=[gate.x-gate.dx,gate.z-gate.dz];
    ctx.walkThroughDoor(input,ctx.hero.x,ctx.hero.z);
    ctx.walkThroughDoor([0,0],...from);
    gate.sealed=true;
    ctx.walkThroughDoor(input,...from);
    delete gate.sealed;
    assert.deepEqual(starts,[]);
    assert.deepEqual(loads,[]);
    ctx.walkThroughDoor(input,...from);
    assert.deepEqual(starts,[id]);
    assert.deepEqual(loads,[true]);
    assert.equal(ctx.s.run.church,id);
    assert.equal(ctx.s.run.map.current,0);
    assert.equal(ctx.s.run.lamp,undefined);
  }
  const revisit=newGame();
  revisit.run.clearedChurches.push('ephesus');
  const replay=fixture(revisit);
  replay.pins[0].click();replay.guide.click();
  assert.equal(replay.ctx.townRoute,'ephesus');
  assert.equal(revisit.run.map,null);
  assert.deepEqual(replay.ctx.hero,village.spawn);
  assert.deepEqual(replay.starts,[]);
  assert.deepEqual(replay.loads,[]);

  const state=newGame();
  assert(startChurch(state,'ephesus',()=>.42));
  state.run.visitingVillage=true;
  const {ctx,pins,guide,starts,loads}=fixture(state);
  pins[1].click();assert.equal(guide.disabled,true);guide.click();
  assert.equal(ctx.townRoute,null);
  pins[0].click();guide.click();
  assert.equal(ctx.townRoute,'ephesus');
  assert.equal(state.run.visitingVillage,true);
  assert.deepEqual(ctx.hero,village.spawn);
  assert.deepEqual(starts,[]);
  assert.deepEqual(loads,[]);
  const active=gates.find(g=>g.target==='ephesus'),map=state.run.map;
  Object.assign(ctx.hero,{x:active.x,z:active.z});
  ctx.doorGrace=0;
  ctx.walkThroughDoor([active.dx,active.dz],active.x-active.dx,active.z-active.dz);
  assert.deepEqual(starts,[]);
  assert.deepEqual(loads,[false]);
  assert.equal(state.run.visitingVillage,false);
  assert.equal(state.run.map,map);
}finally{
  delete globalThis.document;
}

// Check the actual entry bundle. Story lamps, weapon names and other
// unrelated uses of 등불 remain valid.
const html=read('index.html');
const entry=html.match(/type="module" src="([^"?]+)/)[1];
const bundle=read(entry);
assert(bundle.includes('지도에 길 표시')&&bundle.includes('문까지 길 표시'),'Stale guide bundle');
for(const source of [html,bundle,read('wao-web.css')]){
  const old=source.match(/일곱\s*교회로?\s*출발|길을\s*밝(?:힐|히는)\s*등불|등불\s*(?:선택|고르기)|lamp-(?:draft|choice|folio)|lampDraft|forkButtons/);
  assert.equal(old?.[0],undefined,'Retired travel action or lamp picker found');
}
console.log('Seven map pins guide only. Entry requires crossing a village gate. The startup bundle has no lamp picker.');
