// Run with node tests/court-routes.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {encounterIds,ordealEncounterId} from '../encounters.js';
import {antipasEvacuation} from '../pergamum-trial.js';
import {makeWorld} from '../world.js';

const exits=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz],id)=>({id,dx,dz,kind:'normal'}));
const regions=[...CHURCH_IDS,...FINAL_IDS],entries=new Set(),bosses=new Set();
let checked=0;

// Sample the actual floor, ignoring uniform scale, stonework and prop placement.
function silhouette({halfX,halfZ,contains}){
  const unit=Math.max(halfX,halfZ)/16;
  let mask='';
  for(let row=-15.5;row<16;row++)for(let col=-15.5;col<16;col++)
    mask+=contains(col*unit,row*unit)?'1':'0';
  return mask;
}

// Independently check hero movement at a finer resolution than the enemy flow field.
function survey(w,label){
  const {halfX,halfZ}=w.bounds,step=.32;
  const cx=Math.ceil(halfX/step),cz=Math.ceil(halfZ/step),width=2*cx+1;
  const grid=new Uint8Array(width*(2*cz+1));
  const index=(x,z)=>cx+Math.round(x/step)+width*(cz+Math.round(z/step));
  const xAt=i=>(i%width-cx)*step,zAt=i=>(Math.floor(i/width)-cz)*step;
  for(let i=0;i<grid.length;i++)if(w.canWalk(xAt(i),zAt(i),.35))grid[i]=1;
  const queue=[index(w.spawn.x,w.spawn.z)];
  assert.equal(grid[queue[0]],1,label+' blocked spawn');
  grid[queue[0]]=2;
  for(const i of queue)for(const n of [i-1,i+1,i-width,i+width]){
    if(grid[n]!==1)continue;
    grid[n]=2;
    queue.push(n);
  }
  // A thin strip beside an edge can be a sampling artifact. Check roomy pockets.
  for(let i=0;i<grid.length;i++)if(grid[i]===1&&w.canWalk(xAt(i),zAt(i),.65))
    assert.fail(label+' isolated floor at '+[xAt(i),zAt(i)]);
  return (x,z)=>grid[index(x,z)]===2;
}

function check(church,kind,id,options={}){
  const w=makeWorld({church,kind,id,neighbors:exits,...options});
  const label=[church,options.event?.id||kind,id].join('/');
  const combat=['normal','elite','mid'].includes(kind);
  const connected=survey(w,label);
  function safe(x,z,r=.4){
    assert(w.canWalk(x,z,r)&&!w.isPit(x,z,r)&&w.isReachable(x,z)&&connected(x,z),
      label+' unreachable at '+[x,z]);
  }
  safe(w.spawn.x,w.spawn.z,.47);
  if(kind==='village')safe(w.approach.x,w.approach.z);
  if(kind==='antipasTrial'){
    const {start,exit}=antipasEvacuation;
    for(let x=start.x;x<=exit.x;x+=.2)safe(x,start.z);
  }
  assert.equal(w.doors.length,kind==='village'?2:(options.neighbors||exits).length,label);
  for(const {x,z,dx,dz} of w.doors){
    // loadRoom starts the hero 2.05 units inside the gate.
    safe(x,z);
    safe(x-dx*2.05,z-dz*2.05);
  }
  if(combat||kind==='boss'||kind==='antipasTrial'){
    assert(w.enemySpawns.length>=6,label+' too few spawns');
    for(const {x,z} of w.enemySpawns)safe(x,z,.5);
  }
  if(combat){
    const {plan:{motif},landmarks=[]}=w.court;
    assert.equal(landmarks.length,motif==='quiet'?0:motif==='relic'?1:2,label+' landmark count');
    for(const {x,z,scale,w:width,d:depth} of landmarks){
      assert(w.court.fits(x,z,width,depth),label+' overhanging landmark');
      const reflectedZ=motif==='turn'?-z:z;
      assert(landmarks.some(q=>q.x===-x&&q.z===reflectedZ&&q.scale===scale),label+' landmark symmetry');
    }
    for(const basin of w.waterBasins){
      const {x,z}=basin;
      assert(w.court.fits(x,z,basin.w,basin.d)&&w.isPit(x,z)&&!w.canWalk(x,z),label+' invalid basin');
    }
  }
  if(options.event)assert(w.objects.some(o=>o.type==='event'),label+' missing event');
  for(const {x,z,type} of w.objects){
    // A chest can be solid. The hero only needs to get within interaction range.
    assert(exits.some(({dx,dz})=>w.canWalk(x+dx,z+dz,.4)&&w.isReachable(x+dx,z+dz)),
      label+' inaccessible '+type);
  }
  if(options.hiddenPassage){
    const clue=w.objects.find(q=>q.type==='antipasClue');
    assert(clue,label+' missing tablet');
    safe(clue.x,clue.z);
  }
  checked++;
  return w.court;
}

const plansByCell=Array.from({length:15},()=>new Set());
for(const church of regions){
  const entry=silhouette(check(church,'entry',0)),boss=silhouette(check(church,'boss',15));
  entries.add(entry);
  bosses.add(boss);
  const rooms=new Set([entry,boss]);
  for(let id=1;id<=14;id++){
    // Hold legacy choices constant so a random variation cannot mask repetition.
    const court=check(church,'normal',id,{shapeIndex:0,decorVariant:0,archetype:0});
    rooms.add(silhouette(court));
    assert(!plansByCell[id].has(court.plan.shape),church+' reused contour at cell '+id);
    plansByCell[id].add(court.plan.shape);
    for(const kind of ['mid','elite'])check(church,kind,id,{wrath:true,corruption:2});
    if(church==='pergamum')for(const hiddenPassage of exits)
      check(church,'normal',id,{hiddenPassage,neighbors:exits.filter(n=>n!==hiddenPassage)});
  }
  for(const kind of ['rest','treasure','shop','workshop','waterworks'])
    rooms.add(silhouette(check(church,kind,6)));
  for(const id of encounterIds)rooms.add(silhouette(check(church,'event',6,{event:{id}})));
  rooms.add(silhouette(check(church,'ordeal',6,{event:{id:ordealEncounterId}})));
  // Entry, 14 map cells, boss, and seven kinds of service or discovery room.
  assert.equal(rooms.size,23,church+' repeated floor plan');
}
check('pergamum','antipasTrial',16);
check('village','village',0);
for(const church of CHURCH_IDS)check(church,'normal',4,{neighbors:[]});
for(let floor=1;floor<=10;floor++)
  check(CHURCH_IDS[(floor-1)%7],floor===10?'boss':floor%3===0?'elite':'normal',floor,{neighbors:[]});
assert.equal(entries.size,regions.length,'repeated church entry');
assert.equal(bosses.size,regions.length,'repeated boss chamber');
console.log(checked+' court routes passed');
