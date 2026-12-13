// node tests/discovery.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {rareId,rareSites} from '../rare-sites.js';
import {makeWorld} from '../world.js';
import {newGame,startChurch,visitRoom,clearRoom,saveSlot,loadSlot,normalizeState,clearedTravel,discoverAntipas,antipasExit,bossSealStatus} from '../journey.js';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {doorKind,chartedRooms,pathToObjective,pathToService,explored} from '../service-route.js';
import {paintMap,mapDestination} from '../effects.js';

const byId=(map,id)=>map.rooms.find(room=>room.id===id);
const special=['observatory','orchard','echoHall','vault','shop','workshop','rest','treasure','waterworks','event','ordeal'];
const facilities=['shop','workshop','rest'];
const begin=(church,n)=>{
  const state=newGame();
  if(FINAL_IDS.includes(church)){
    state.run.clearedChurches=[...CHURCH_IDS];
    state.run.clearedFinals=FINAL_IDS.slice(0,FINAL_IDS.indexOf(church));
    state.run.weapon='bow';
  }else if(n%2)state.run.clearedChurches=[CHURCH_IDS.find(id=>id!==church)];
  assert(startChurch(state,church,()=>((Math.imul(n+1,2654435761)>>>0)/4294967296)));
  return state;
};
const enter=(state,id)=>{
  assert(visitRoom(state,id),'must be able to cross the marked door');
  if(state.run.phase==='combat')assert(clearRoom(state,state.run.hp));
};

const seen=new Set();
for(const church of [...CHURCH_IDS,...FINAL_IDS])for(let seed=0;seed<384;seed++){
  const state=begin(church,seed),map=state.run.map;
  assert.deepEqual(chartedRooms(map),new Set([map.current,...byId(map,map.current).neighbors]));
  for(const room of map.rooms){
    if(!special.includes(room.kind))continue;
    seen.add(room.kind);
    assert.equal(doorKind(map,room),'unknown');
  }
  for(const kind of facilities)assert.equal(pathToService(map,kind),null);
  // The gold path is usable, yet cannot expose corridors beyond the frontier.
  for(let steps=0;state.run.phase!=='reward';steps++){
    assert(steps<40,'gold guidance looped');
    const route=pathToObjective(map);
    assert(route.path.length>=2);
    assert.equal(route.path[0],map.current);
    assert(route.path.slice(0,-1).every(id=>explored(map,byId(map,id))));
    assert(route.path.every(id=>chartedRooms(map).has(id)));
    enter(state,route.path[1]);
  }
  assert.equal(pathToObjective(map),null);
  assert.equal(map.current,15);
  assert(byId(map,map.sealRoomId).cleared);
}
assert.deepEqual(seen,new Set(special));

// Find and revisit every kind of optional room. Discovery is independent of
// looting or using a service, and survives the original checkpoint format.
seen.clear();
for(let n=0;n<640&&seen.size<special.length;n++){
  const state=begin('ephesus',n),map=state.run.map;
  for(let steps=0;steps<map.rooms.length;steps++){
    const at=map.rooms.find(room=>room.cleared&&room.neighbors.some(id=>id!==15&&!byId(map,id).cleared));
    if(!at)break;
    if(map.current!==at.id)assert(clearedTravel(state,at.id));
    const id=at.neighbors.find(id=>id!==15&&!byId(map,id).cleared),next=byId(map,id);
    if(special.includes(next.kind)){
      assert(chartedRooms(map).has(id));
      assert.equal(doorKind(map,next),'unknown');
    }
    enter(state,id);
    if(!special.includes(next.kind))continue;
    seen.add(next.kind);
    assert(clearedTravel(state,at.id));
    const saved=JSON.parse(JSON.stringify(state));
    // Simulate old saves which have cleared flags but no visited field.
    for(const room of saved.run.map.rooms)delete room.visited;
    const restored=normalizeState(saved).run.map;
    assert.equal(doorKind(restored,byId(restored,id)),next.kind);
    if(facilities.includes(next.kind)){
      const route=pathToService(restored,next.kind);
      assert.equal(route.id,id);
      assert(route.path.every(i=>byId(restored,i).cleared));
      if(next.kind==='rest'){
        byId(restored,id).offeringAvailable=false;
        assert.equal(pathToService(restored,'rest'),null);
      }
    }
  }
}
assert.deepEqual(seen,new Set(special));

{
  const state=begin('ephesus',2),map=state.run.map;
  map.routeService='shop';
  assert.equal(normalizeState(structuredClone(state)).run.map.routeService,undefined);
  const id=byId(map,0).neighbors[0];
  assert(visitRoom(state,id));
  assert.equal(state.run.phase,'combat');
  saveSlot(1,state);
  const restored=loadSlot(1);
  assert.equal(restored.run.map.current,0);
  assert.equal(byId(restored.run.map,id).visited,true);
  assert(!clearedTravel(restored,id),'discovering a fight does not clear it');
}
{
  const state=begin('pergamum',4),map=state.run.map;
  assert(!chartedRooms(map).has(16));
  map.current=map.antipas.host;
  byId(map,map.current).cleared=true;
  const passage=discoverAntipas(state);
  assert(passage&&chartedRooms(map).has(passage.id));
  assert.equal(doorKind(map,passage),'antipasTrial');
  const clue=map.rooms.find(room=>room.kind==='normal'&&!room.cleared);
  clue.surveyedCache=true;
  assert(chartedRooms(map).has(clue.id));
  assert.equal(doorKind(map,clue),'normal');
  delete clue.surveyedCache;
  map.hunt={targets:[clue.id]};
  assert(chartedRooms(map).has(clue.id));
  assert.equal(doorKind(map,clue),'normal');
}

// Check the real world builder and contextual signs, including the reward
// preview that appears only when the pilgrim walks up to a door.
{
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  const fn=(name,end)=>app.slice(app.indexOf('function '+name+'('),app.indexOf('function '+end+'('));
  const state=begin('ephesus',2),map=state.run.map,entry=byId(map,0);
  const exit=byId(map,entry.neighbors[0]);
  let world;
  const handlers={rareSites,rareId,s:state,r:()=>state.run,here:()=>entry,doorKind,pathToService,antipasExit,bossSealStatus,makeWorld,
    warmRegionPortraits(){},fieldTip:{},huntTarget:()=>null,legendArrivals:new Set(),restoreGroundPositions(){},
    prepareHiddenMission:()=>null,scene:w=>{world=w},showStarterUtility:()=>true};
  runInNewContext(fn('loadRoom','bossIntroduction')+fn('doorPreview','specialRoomObjective'),handlers);
  for(const kind of ['normal',...special]){
    exit.kind=kind;
    handlers.loadRoom();
    const door=world.doors.find(d=>d.target===exit.id);
    assert.equal(door.label,'미지의 길');
    assert.equal(handlers.doorPreview(exit),'문을 지나 탐험하기');
  }
  exit.cleared=true;
  handlers.loadRoom();
  assert.equal(world.doors.find(d=>d.target===exit.id).label,'파수의 시험');
}

// Both canvas modes must emit identical colors, shapes and labels for a
// concealed optional room and a concealed normal room, even if a legacy
// world object still carries the real door name.
function render(kind,compact,known){
  const calls=[];
  const ctx=new Proxy({},{
    get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop:(...args)=>calls.push(['stop',...args])}):
      k==='measureText'?()=>({width:30}):k==='drawImage'?()=>{}:(...args)=>calls.push([k,...args]),
    set(_,k,v){calls.push([k,typeof v==='object'?'gradient':v]);return true}
  });
  const canvas={clientWidth:640,clientHeight:300,getContext:()=>ctx,
    ownerDocument:{createElement:()=>({getContext:()=>ctx})}};
  const map={current:0,rooms:[
    {id:0,x:0,y:0,kind:'entry',cleared:true,neighbors:[1]},
    {id:1,x:1,y:0,kind,cleared:known,neighbors:[0,2]},
    {id:2,x:2,y:0,kind:'treasure',cleared:false,neighbors:[1]}
  ]};
  const world={kind:'entry',bounds:{halfX:3,halfZ:3},doors:[{target:1,x:3,z:0,dx:1,dz:0,label:kind}]};
  paintMap(canvas,{map},world,{x:0,z:0},undefined,{compact});
  const cell=(248/4.35);
  const dest=mapDestination(canvas,map,515-cell/2,150+1.5*cell);
  assert.equal(dest?.id,known?1:undefined);
  return calls;
}
for(const compact of [true,false]){
  const ordinary=render('normal',compact,false);
  for(const kind of special){
    assert.deepEqual(render(kind,compact,false),ordinary,kind+' preview leaked');
    assert.notDeepEqual(render(kind,compact,true),ordinary);
  }
}
console.log('Exploration passed across 3,840 maps, eleven optional room types, saved checkpoints, clues and both map sizes.');
