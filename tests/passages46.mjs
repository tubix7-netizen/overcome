import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import * as journey from '../journey.js';
import {walkedDoor,suggestedGate,terraceGates} from '../passages.js';
import {makeWorld} from '../world.js';
import {makeRaster} from '../flow-raster.js';

// Positions are in gate-local coordinates, negative distances are inside the room.
function point(d,distance,lateral=0){
  return {x:d.x+d.dx*distance-d.dz*lateral,z:d.z+d.dz*distance+d.dx*lateral};
}
function cross(d,from,to,vector=[d.dx,d.dz]){
  return walkedDoor([d],from.x,from.z,to,vector);
}
function checkCrossing(d){
  const start=point(d,-1.1),end=point(d,-.16);
  assert.equal(cross(d,start,end),d);
  assert.equal(cross(d,end,end),null,'holding an input while stationary');
  assert.equal(cross(d,start,end,[0,0]),null,'involuntary push');
  assert.equal(cross(d,end,start),null,'moving away despite forward input');
  assert.equal(cross(d,start,end,[-d.dx,-d.dz]),null,'retreating');
  assert.equal(cross(d,end,point(d,-.16,.8),[-d.dz,d.dx]),null,'parallel walk');
  assert.equal(cross(d,point(d,-1.5,1.5),point(d,.1,1.5)),null,'outside the jambs');
  assert.equal(cross({...d,sealed:true},start,end),null,'sealed entrance');
  // A dash can end beyond the threshold. Its lateral position at the sill
  // matters, even if the end of the step is inside another gate's lane.
  assert.equal(cross(d,point(d,-3,-2),point(d,2,2)),d);
  assert.equal(cross(d,point(d,-1,2),point(d,3,0)),null);
}

const village=makeWorld({kind:'village'});
const gates=terraceGates(village.canal),arches=village.doors.filter(d=>d.churchGate);
assert.equal(arches.length,7);
assert.deepEqual(gates.map(g=>g.target),CHURCH_IDS);
assert.equal(gates[0].z,village.canal.bridgeZ);
const bridge=village.doors.find(d=>d.target==='journey');
assert.equal(cross(bridge,point(bridge,-1),point(bridge,.8)),null);
const finale=village.doors.find(d=>d.target==='finale');
checkCrossing(finale);
assert.equal(cross(finale,point(finale,-1),point(finale,-.7)),finale);
for(const {target,x,z,number} of gates){
  const door=arches.find(d=>d.target===target);
  assert.deepEqual([door.x,door.z,door.number],[x,z,number]);
  checkCrossing(door);
  const route=village.findPath(village.spawn.x,village.spawn.z,x,z);
  assert.deepEqual(route.at(-1),{x,z});
  let previous=village.spawn;
  const entries=[];
  for(const next of route){
    const dx=next.x-previous.x,dz=next.z-previous.z,length=Math.hypot(dx,dz);
    if(!length)continue;
    for(let n=0;n<=length;n+=.09){
      assert.ok(village.canWalk(previous.x+n*dx/length,previous.z+n*dz/length,.35),target+' path clearance');
    }
    const crossed=walkedDoor(village.doors,previous.x,previous.z,next,[dx/length,dz/length]);
    if(crossed)entries.push(crossed.target);
    previous=next;
  }
  assert.deepEqual(entries,[target],target+' must be reachable without crossing another gate');

  const state=journey.newGame(),run=state.run;
  assert.ok(journey.startChurch(state,entries[0],()=>.42));
  assert.equal(suggestedGate(run),target);
  assert.equal(journey.startChurch(state,CHURCH_IDS[0]),false);
  const map=run.map,entry=map.rooms.find(r=>r.id===map.current);
  const distant=map.rooms.find(q=>q.id!==entry.id&&!entry.neighbors.includes(q.id)&&q.kind==='normal');
  distant.cleared=true;
  assert.equal(journey.visitRoom(state,distant.id),false,'cannot jump to previously cleared rooms');
  assert.equal(map.current,entry.id);
  const next=journey.availableRooms(state)[0];
  const approach=makeWorld({kind:'entry',church:target,neighbors:[
    {id:next.id,dx:next.x-entry.x,dz:entry.y-next.y,kind:next.kind}
  ]});
  const gate=approach.doors.find(d=>d.target===next.id);
  const step=cross(gate,point(gate,-.8),point(gate,-.24));
  assert.ok(journey.visitRoom(state,step.target));
  assert.equal(run.phase,'combat');
  assert.equal(journey.visitRoom(state,entry.id),false,'combat locks exits');
  assert.ok(journey.clearRoom(state,run.hp));
  assert.ok(journey.visitRoom(state,entry.id));
  assert.equal(map.current,entry.id);
}

const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz],id)=>({id,dx,dz,kind:'normal'}));
const room=makeWorld({kind:'normal',church:'ephesus',neighbors});
assert.equal(room.doors.length,4);
for(const d of room.doors)checkCrossing(d);
for(let i=0;i<=7;i++){
  assert.equal(suggestedGate({phase:'hub',clearedChurches:CHURCH_IDS.slice(0,i)}),CHURCH_IDS[i]??'finale');
}
for(const church of FINAL_IDS)assert.equal(suggestedGate({phase:'map',map:{},church}),'finale');
assert.equal(suggestedGate({phase:'complete'}),null);
assert.ok(!('clearedTravel' in journey));
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
assert.doesNotMatch(app,/\b(?:clearedTravel|mapDestination|forkButtons)\b|map\.onclick\s*=/);
console.log('Seven walkable village routes, bridge, final seal, four gate directions, dashes and adjacent-only travel passed.');

// A stone arch in front of the pilgrim should show a single cool silhouette,
// without allowing a rear NPC or repeated overdraw to shine through as well.
const raster=makeRaster(),ctx={canvas:{width:141,height:101},
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})};
const wall=g=>g.box(1.74,3.18,3,3,3,3,'#484849');
function hidden(actor,copies=1){
  const image=raster(ctx,{size:9,outdoors:true},'arch',wall,g=>{
    if(actor!==null)for(let i=0;i<copies;i++)
      g.silhouette(actor,()=>g.box(0,0,0,1,1,1,'#ff0000'));
  });
  return image.data.slice();
}
const stone=hidden(null),player=hidden(true);
assert.deepEqual(hidden(false),stone);
assert.deepEqual(hidden(true,2),player);
const center=(50*141+70)*4;
assert.ok(player[center+2]>stone[center+2]+35&&player[center+2]>player[center]);
