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
  'villageBridgePath','travelTo','largeMap','showAreaMap'].map(name=>
  app.match(new RegExp('^function '+name+'\\([^]*?^\\}','m'))[0]).join('\n');
assert.match(app,/if\(bridgeAtlas\(fromX,fromZ\)\)return;\s*walkThroughDoor\(v,fromX,fromZ\)/);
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
    hero:{x:mid,z},townRoute:null,villageTrail:null,clock:0,
    CHURCH_IDS,CAMPAIGN,PROMISES,gearStats,forgeStatus,blessingChance,availableAreas,travelMap,finalTarget:()=>availableAreas(s).find(id=>!CHURCH_IDS.includes(id))||null,townGoal,
    townSelector,suggestedGate,destinationName:id=>CAMPAIGN[id]?.name||id,churchNames:{},hasDeparted:()=>true,rememberCombatResources:noop,save:noop,loadRoom:(from,first)=>ctx.entered=[ctx.s.run.church,first],fade:fn=>fn(),startChurch:(s,id)=>startChurch(s,id,()=>.42),postActions:noop,paintMap:noop,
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
  assert.equal(ctx.back,null,'no way to cancel the chart at the bridge');
  ctx.returnWorld();
  assert.ok(ctx.bridgeAtlas(west,z),'every crossing unfolds it');
  ctx.returnWorld();
  ctx.largeMap();
  assert.equal(ctx.tone,'atlas');
  actions.get('일곱 교회 지도')();
  assert.equal(ctx.tone,'travel');
  ctx.back();
  assert.equal(ctx.tone,'atlas','closing a nested panel must restore the village map');
  ctx.back();assert.equal(ctx.mode,'world');
  assert.deepEqual(ctx.s.run,before);

  // One touch on a church leaves at once: open, cleared or in progress.
  for(const id of CHURCH_IDS)for(const cleared of [false,true]){
    const v=visit(),c=v.ctx;if(cleared)c.s.run.clearedChurches.push(id);
    assert.ok(c.bridgeAtlas(west-.5,z));
    all(v.body).find(el=>el.className==='travel-pin'&&el.attrs['aria-label'].startsWith(CAMPAIGN[id].name)).onclick();
    assert.deepEqual(c.entered,[id,true]);assert.equal(c.s.run.church,id);assert.equal(c.mode,'world');
  }
  // From the square the chart informs first and enters by its button.
  const look=visit(),l=look.ctx;l.churchGuide();
  assert.equal(typeof l.back,'function');
  pins(look.body)[1].onclick();assert.equal(l.entered,undefined);
  all(look.body).find(el=>el.className==='atlas-enter primary').onclick();
  assert.equal(l.entered[0],pins(look.body)[1].attrs['aria-label'].startsWith(CAMPAIGN.smyrna.name)?'smyrna':l.s.run.church);
  // A pilgrimage under way can only be resumed.
  const active=visit(),c=active.ctx;
  assert.ok(startChurch(c.s,'smyrna',()=>.42));c.s.run.visitingVillage=true;
  assert.ok(c.bridgeAtlas(west,z));
  assert.equal(selected(active.body).dataset.status,'active');
  const pin=id=>pins(active.body).find(el=>el.attrs['aria-label'].startsWith(CAMPAIGN[id].name));
  pin('ephesus').onclick();assert.equal(c.entered,undefined,'another church is closed meanwhile');
  assert.ok(!c.travelTo('ephesus'));
  pin('smyrna').onclick();assert.deepEqual(c.entered,['smyrna',false]);
  // When all seven are cleansed the last gate is on the chart too.
  const last=visit(),e=last.ctx;e.s.run.clearedChurches=[...CHURCH_IDS];
  assert.ok(e.bridgeAtlas(west,z));
  all(last.body).find(el=>el.className==='atlas-finale').onclick();
  assert.deepEqual(e.entered,[e.s.run.church,true]);assert.ok(!CHURCH_IDS.includes(e.s.run.church));
  const home=visit().ctx;
  home.world={interior:'home'};
  home.churchGuide();assert.equal(home.mode,'world');
  assert.ok(!home.bridgeAtlas(west,z));
}finally{delete globalThis.document}
console.log('Eastbound village bridge, chart without cancel, one-touch entry, resume, last gate and nested map close passed.');
