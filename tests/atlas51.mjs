import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CAMPAIGN,CHURCH_IDS} from '../campaign.js';
import {newGame,availableAreas,blessingChance,PROMISES,startChurch} from '../journey.js';
import {gearStats,ensureGear} from '../equipment.js';
import {forgeStatus} from '../church-balance.js';
import {makeWorld} from '../world.js';
import {travelMap} from '../travel.js';
import {townGoal,townSelector} from '../village-streets.js';
import {suggestedGate} from '../passages.js';

// Use the real waypoint, village and campaign handlers. Only the canvas,
// thumbnails and panel container need a browser substitute.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const handlers=['bridgeAtlas','churchGuide','guideTown','controlsAvailable','villageMapTarget',
  'villageBridgePath','largeMap','showAreaMap'].map(name=>
  app.match(new RegExp('^function '+name+'\\([^]*?^\\}','m'))[0]).join('\n');
assert.match(app,/if\(bridgeAtlas\(fromX,fromZ\)\)return;\s*walkThroughDoor\(v,fromX,fromZ\)/);
assert.match(app,/bridgeGuideSeen=false;\s*if\(firstArrival\)/);
assert.match(app,/mapMini:largeMap,churchAtlas:churchGuide/);
const village=makeWorld({kind:'village'}),noop=()=>{};
const {west,east,bridgeZ:z,footbridgeZ}=village.canal,mid=(west+east)/2;
const all=node=>[node,...node.children.filter(c=>typeof c==='object').flatMap(all)];
const pins=node=>all(node).filter(el=>el.className==='travel-pin');
const selected=node=>pins(node).find(el=>el.attrs['aria-pressed']==='true');
let focused;
function element(tag){
  return {tag,children:[],attrs:{},dataset:{},style:{},classList:{add:noop},
    append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},
    replaceChildren(...a){this.children=a},setAttribute(k,v){this.attrs[k]=v},
    querySelector(){return selected(this)},focus(){focused=this},
    getContext(){return this.width===100?{translate:noop,beginPath:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop,fillRect:noop}:null}
  };
}
function visit(){
  const s=newGame(),body=element('main'),actions=new Map();
  ensureGear(s);
  const ctx={s,r:()=>s.run,document,village,world:village,place:'village',mode:'world',practice:false,
    sim:{locked:false},transition:0,bossShot:0,pendingPickup:null,transitionAction:null,doorGrace:0,
    hero:{x:mid,z},townRoute:null,bridgeGuideSeen:false,villageTrail:null,clock:0,
    CHURCH_IDS,CAMPAIGN,PROMISES,gearStats,forgeStatus,blessingChance,availableAreas,travelMap,townGoal,
    townSelector,suggestedGate,destinationName:id=>CAMPAIGN[id].name,postActions:noop,paintMap:noop,
    dist:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),sound:noop,toast:noop,$:()=>body,panel(_,title,text,back,tone){
      ctx.mode='panel';ctx.back=back;ctx.tone=tone;actions.clear();body.replaceChildren();
    },action:(label,fn)=>actions.set(label,fn),returnWorld(){ctx.mode='world'}
  };
  runInNewContext(handlers,ctx);
  return {ctx,body,actions};
}
globalThis.document={createElement:element,createElementNS:(_,tag)=>element(tag)};
try{
  const {ctx,body,actions}=visit();
  const before=structuredClone(ctx.s.run);
  assert.ok(!ctx.bridgeAtlas(mid,z),'stationary');
  assert.ok(!ctx.bridgeAtlas(east,z),'going back');
  ctx.hero.z=footbridgeZ;
  assert.ok(!ctx.bridgeAtlas(west,footbridgeZ),'other crossing');
  ctx.hero.z=z;
  assert.ok(ctx.bridgeAtlas(mid-.01,z));
  assert.equal(ctx.tone,'travel');
  assert.equal(pins(body).length,7);
  assert.equal(focused,selected(body));
  ctx.back();
  assert.equal(ctx.mode,'world');
  assert.ok(!ctx.bridgeAtlas(west,z),'closing and coming back');
  ctx.largeMap();
  assert.equal(ctx.tone,'atlas');
  actions.get('일곱 교회 지도')();
  assert.equal(ctx.tone,'travel');
  ctx.back();
  assert.equal(ctx.tone,'atlas','closing a nested panel must restore the village map');
  ctx.back();assert.equal(ctx.mode,'world');
  assert.deepEqual(ctx.s.run,before);

  // Selecting a cleared church marks its actual gate and survives a manual
  // reopen. No fast travel even when a dash straddles the chart trigger.
  const replay=visit(),r=replay.ctx;
  r.s.run.clearedChurches.push('ephesus');
  r.hero.x=east+.5;r.townRoute='journey';
  assert.ok(r.bridgeAtlas(west-.5,z));
  pins(replay.body)[0].onclick();
  all(replay.body).find(el=>el.className==='atlas-enter primary').onclick();
  assert.deepEqual(r.hero,{x:east+.5,z});
  assert.equal(r.townRoute,'ephesus');assert.equal(r.s.run.map,null);
  r.churchGuide();
  assert.equal(selected(replay.body),pins(replay.body)[0]);
  assert.equal(selected(replay.body).dataset.status,'revisit');

  for(const route of ['smyrna','bakery','finale']){
    const {ctx}=visit();ctx.townRoute=route;
    assert.ok(!ctx.bridgeAtlas(west,z));
  }
  const active=visit();
  assert.ok(startChurch(active.ctx.s,'smyrna',()=>.42));
  active.ctx.s.run.visitingVillage=true;
  assert.ok(!active.ctx.bridgeAtlas(west,z));
  active.ctx.churchGuide();
  assert.equal(selected(active.body).dataset.status,'active');
  const home=visit().ctx;
  home.world={interior:'home'};
  home.churchGuide();assert.equal(home.mode,'world');
  assert.ok(!home.bridgeAtlas(west,z));
}finally{delete globalThis.document}
console.log('Eastbound village bridge, one chart per visit, manual reopen, walk-only replay and nested map close passed.');
