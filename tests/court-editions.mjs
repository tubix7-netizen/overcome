// node tests/court-editions.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {makeWorld} from '../world.js';
import {churchCourt} from '../church-geometry.js';
import {chooseCourtEdition,pilgrimagePlan} from '../room-archetypes.js';
import {shellSite} from '../tidal-shell.js';

const regions=[...CHURCH_IDS,...FINAL_IDS];
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz],id)=>({id,dx,dz,kind:'unknown'}));
const floorMasks=new Map();
function mask(court){
  const step=Math.max(court.halfX,court.halfZ)/16;
  let bits='';
  for(let z=-15.5;z<16;z++)for(let x=-15.5;x<16;x++)bits+=court.contains(x*step,z*step)?'1':'0';
  return bits;
}
// A new cut must change playable space, even after removing scale and colour.
function difference(a,b){
  let union=0,different=0;
  for(let i=0;i<a.length;i++){
    if(a[i]==='1'||b[i]==='1')union++;
    if(a[i]!==b[i])different++;
  }
  return different/union;
}
let pairs=0,halls=0;
for(const church of regions){
  const profiles=[new Set(),new Set(),new Set()];
  // Every mixed itinerary must retain 14 distinct primary profiles. Rotate
  // the selection and order, including the most constrained last room.
  for(let offset=0;offset<14;offset++){
    const selected=new Set(),actual=new Set();
    for(let step=0;step<14;step++){
      const id=1+(offset+step)%14;
      const edition=chooseCourtEdition(church,id,()=>((step+offset)%5+.5)/5,selected);
      const plan=pilgrimagePlan(church,'normal',id,edition);
      actual.add(plan.shape);
      if(edition)assert.equal(plan.originalShape,pilgrimagePlan(church,'normal',id).shape);
    }
    assert.equal(actual.size,14);
    assert.deepEqual(selected,actual);
  }
  for(const kind of ['normal','elite','mid'])for(let id=1;id<=14;id++){
    const earlier=[];
    for(const layoutEdition of [0,1,2]){
      const name=church+'/'+id+'/'+kind+'/'+layoutEdition;
      const c=churchCourt({id:church},kind,5,1,id,layoutEdition);
      const footprint=mask(c);
      assert(!floorMasks.has(footprint),name+' repeats '+floorMasks.get(footprint));
      floorMasks.set(footprint,name);
      for(const old of earlier)assert(difference(old,footprint)>.18,name+' insufficient change');
      earlier.push(footprint);
      if(layoutEdition===0)continue; // Legacy gameplay is covered by court-routes.mjs.
      profiles[layoutEdition].add(c.plan.shape);
      const w=makeWorld({church,id,kind,neighbors,layoutEdition,layoutSeed:89623*id,shapeIndex:1,decorVariant:2,
        omen:['fire_rain','quake','locust'][id%3],corruption:id%3,wrath:true});
      assert.equal(mask(w.court),footprint,name+' preview differs from battlefield');
      const safe=(x,z,r=.38)=>{
        const label=name+' at '+x+','+z;
        assert(w.canWalk(x,z,r)&&!w.isPit(x,z,r),label+' blocked');
        assert(w.isReachable(x,z),label+' unreachable');
      };
      safe(w.spawn.x,w.spawn.z,.47);
      assert.equal(w.doors.length,4);
      for(const {dx,dz,x,z} of w.doors)for(const distance of [0,1,2.05])safe(x-dx*distance,z-dz*distance);
      assert(w.enemySpawns.length>=6,name+' needs more spawns');
      for(const p of w.enemySpawns)safe(p.x,p.z,.5);
      if(kind==='normal')assert(shellSite(w),name+' missing shell');
      const {landmarks,plan:{motif}}=w.court;
      assert.equal(landmarks.length,motif==='relic'?1:2,name+' missing landmark');
      for(const {x,z,w:width,d,scale} of landmarks){
        assert(c.fits(x,z,width,d),name+' overhanging landmark');
        assert(landmarks.some(o=>o.x===-x&&o.z===(motif==='turn'?-z:z)&&o.scale===scale),name+' asymmetric landmark');
      }
      halls++;
      if(!w.court.aisles)continue;
      pairs++;
      const [a,b]=w.court.aisles;
      assert(a.x===-b.x&&a.z===(motif==='turn'?-b.z:b.z),name+' asymmetric bypass');
      for(const {x,z,w:width,d} of w.court.aisles){
        assert(!w.canWalk(x,z)&&c.fits(x,z,width+3.4,d+3.4),name+' missing cover or outer lane');
        for(const {dx,dz} of neighbors)safe(x+dx*(width/2+.78),z+dz*(d/2+.78));
      }
    }
  }
  for(const layoutEdition of [1,2])assert.equal(profiles[layoutEdition].size,14,church+' repeated profile');
  for(const kind of ['entry','rest','workshop','shop','treasure','event','waterworks','ordeal']){
    const base=churchCourt({id:church},kind,0,0,4);
    const bonus=churchCourt({id:church},kind,0,0,4,2);
    assert.deepEqual(base.plan,bonus.plan,'Non-combat plan must not change');
  }
}
// Pergamum can place its hidden tablet at any unused threshold.
for(const layoutEdition of [1,2])for(let id=1;id<=14;id++)for(const hiddenPassage of neighbors){
  const w=makeWorld({kind:'normal',church:'pergamum',id,layoutEdition,hiddenPassage,
    neighbors:neighbors.filter(d=>d!==hiddenPassage)});
  const clue=w.objects.find(o=>o.type==='antipasClue');
  assert(clue&&w.canWalk(clue.x,clue.z,.38)&&w.isReachable(clue.x,clue.z),
    'missing tablet at '+[layoutEdition,id,hiddenPassage.dx,hiddenPassage.dz]);
}
assert.equal(floorMasks.size,1260);
assert(pairs>halls*.7);
console.log(floorMasks.size+' distinct combat silhouettes, '+halls+' additional layouts, '+pairs+' paired bypasses.');
