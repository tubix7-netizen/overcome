// Run with node tests/village-layout.mjs
import assert from 'node:assert/strict';
import {makeWorld} from '../world.js';
import {drawScenery} from '../scenery.js';
import {animateNeighborhoods,villageMarkets} from '../village-life.js';

const village=makeWorld({kind:'village'});
const {objects,doors,folk,spawn,approach,canal}=village;
const place=(type)=>objects.find(o=>o.type===type||o.service===type);
for(const id of ['guide','forge','training','prophecyBook','journal','villageSupply','villageProvision','villageRest','home']){
  assert(place(id),'missing village service '+id);
}
assert.deepEqual(doors.map(d=>d.target).sort(),['finale','journey']);
const stores=['spices','bakery','vineyard'].map(place);
for(const store of stores){
  assert(store?.type==='lore'&&store.message&&store.label);
  const stall=villageMarkets.find(m=>m.service===store.service);
  assert(!village.canWalk(stall.x,stall.z,.35),'stall must be solid');
  assert(folk.some(o=>o.stall===store.service&&Math.hypot(o.x-store.x,o.z-store.z)<1.8),'missing merchant');
}
const counters=[...stores,place('villageSupply'),place('forge')];
for(let i=0;i<counters.length;i++)for(const b of counters.slice(i+1)){
  const a=counters[i];
  assert(Math.hypot(a.x-b.x,a.z-b.z)>8,'merchants crowd each other');
}
const home=place('home');
assert(!village.canWalk(home.x,home.z-2.3),'wall is solid behind home entrance');
for(const {x,z} of folk)assert(village.canWalk(x,z,.40)&&village.isReachable(x,z),'resident trapped by furniture');

// Check the actual guide line at the collision radius used by moveHero,
// including the approach to each bridge and the unobstructed opening shot.
const destinations=[...objects,...doors,spawn,approach,
  ...[canal.footbridgeZ,canal.bridgeZ].map(z=>({x:(canal.west+canal.east)/2,z}))];
function verifySegment(a,b){
  const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.10));
  for(let i=0;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    assert(village.canWalk(x,z,.35),'blocked at '+x+', '+z);
  }
}
verifySegment(approach,spawn);
let routes=0;
for(const start of destinations){
  assert(village.isReachable(start.x,start.z),'inaccessible '+start.label);
  for(const end of destinations){
    if(start===end)continue;
    const path=village.findPath(start.x,start.z,end.x,end.z);
    assert(path.length,'no path to '+end.label);
    assert.deepEqual(path.at(-1),{x:end.x,z:end.z});
    let previous=start;
    for(const p of path){verifySegment(previous,p);previous=p}
    routes++;
  }
}

// All draw commands balance their transforms. Reduced motion fixes each
// banner, bird and water stream in place even when the world clock runs.
let depth=0,vertices=0;
const recorder=store=>new Proxy({},{
  get(_,key){
    if(key==='inView')return undefined;
    return (...args)=>{
      if(key==='push')depth++;
      if(key==='pop')assert(--depth>=0);
      if(key==='mesh'){
        vertices+=args[2].length;
      }else{
        for(const arg of args.flat(2))if(typeof arg==='number')assert(Number.isFinite(arg));
      }
      store?.push([key,...args]);
    };
  }
});
const g=recorder();
village.draw(g);
drawScenery(g,village);
assert(vertices>100&&depth===0);
function playback(t,reduced){
  const commands=[];
  animateNeighborhoods(recorder(commands),t,reduced);
  assert.equal(depth,0);
  return commands;
}
assert.deepEqual(playback(0,true),playback(3.67,true));
assert.notDeepEqual(playback(0,false),playback(3.67,false));
console.log('Village service points, buildings, animations and '+routes+' walking routes passed.');
