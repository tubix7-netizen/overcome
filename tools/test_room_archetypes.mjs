// Every church room gets its own floor plan, and no plan may cut off a doorway.
import assert from 'node:assert';
import {makeWorld} from '../world.js';
import {roomArchetypes,chooseArchetype} from '../room-archetypes.js';
import {newGame,startChurch} from '../journey.js';

const churches=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea','inner','babylon','spirit'];
const sides=[{dx:-1,dz:0},{dx:1,dz:0},{dx:0,dz:-1},{dx:0,dz:1}];
const seen=new Set();
for(const church of churches)for(let a=0;a<roomArchetypes.length;a++)for(const shape of [0,2,4,5])for(const kind of ['normal','elite','mid']){
  const neighbors=sides.filter((_,i)=>(a+shape+i)%3!==0).map((s,i)=>({...s,id:i+1,kind:'normal'}));
  const w=makeWorld({kind,church,id:5,neighbors,layoutSeed:shape*977+a,shapeIndex:shape,archetype:a});
  assert(w.roomPlan,'combat rooms carry a plan');
  seen.add(w.roomPlan.name);
  if(a)assert(w.roomPlan.placed>=1,church+' '+roomArchetypes[a]+' placed nothing');
  assert(w.enemySpawns.length>=4,church+' '+w.roomPlan.name+' keeps spawn points');
  for(const d of w.doors)assert([2,2.5,3,3.5].some(k=>w.isReachable(d.x-d.dx*k,d.z-d.dz*k)),
    church+' '+kind+' '+w.roomPlan.name+' shape '+shape+' cut off a door');
}
assert(seen.size>=roomArchetypes.length-1,'nearly every plan appears');
assert.equal(makeWorld({kind:'boss',church:'ephesus',id:9,neighbors:[]}).roomPlan,null,'boss courts keep their design');

// Generated maps give adjacent rooms different plans and vary within a church.
for(let i=0;i<40;i++){
  const state=newGame();
  assert(startChurch(state,churches[i%7],()=>((i*37)%97)/97));
  const rooms=state.run.map.rooms,byId=new Map(rooms.map(r=>[r.id,r]));
  const fights=rooms.filter(r=>['normal','elite','mid'].includes(r.kind));
  assert(fights.every(r=>Number.isInteger(r.archetype)));
  assert(new Set(fights.map(r=>r.archetype)).size>=Math.min(4,fights.length),'a church mixes several plans');
  for(const r of fights)for(const n of r.neighbors){
    const other=byId.get(n);
    if(Number.isInteger(other.archetype))assert.notEqual(other.archetype,r.archetype,'adjacent rooms differ');
  }
}
let x=0;const random=()=>(x=(x*16807+11)%2147483647)/2147483647;
for(let i=0;i<200;i++)assert(!['serpent','thornfield','divide'].includes(roomArchetypes[chooseArchetype(random,[],'mid')]));
console.log('Room archetypes: '+seen.size+' plans, open doorways, varied church maps.');
