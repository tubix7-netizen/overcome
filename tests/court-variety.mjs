// node tests/court-variety.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
import {churchCourt} from '../church-geometry.js';
import {makeWorld} from '../world.js';

// Compare normalized collision silhouettes rather than room names or colors.
// This preserves aspect ratio but discards uniform size and furnishings.
function mask(court){
  const step=Math.max(court.halfX,court.halfZ)/16;
  let bits='';
  for(let row=-15.5;row<16;row++)for(let col=-15.5;col<16;col++)
    bits+=court.contains(col*step,row*step)?'1':'0';
  return bits;
}
const neighbors=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz],id)=>({dx,dz,id,kind:'normal'}));
const seen=new Map(),regions=[...CHURCH_IDS,...FINAL_IDS];
let aisles=0;
for(const church of regions){
  let channels=0,benches=0;
  for(const kind of ['normal','elite','mid'])for(let id=1;id<=14;id++){
    const label=church+'/'+id+'/'+kind;
    const w=makeWorld({church,id,kind,neighbors,shapeIndex:0,decorVariant:0});
    const c=w.court,silhouette=mask(c);
    assert(!seen.has(silhouette),label+' shares the outline of '+seen.get(silhouette));
    seen.set(silhouette,label);
    const replay=churchCourt({id:church},kind,4,2,id);
    assert.equal(silhouette,mask(replay),label+' changed on re-entry');
    if(!c.aisles)continue;
    const [a,b]=c.aisles;
    assert.equal(a.x,-b.x);
    assert.equal(a.z,c.plan.motif==='turn'?-b.z:b.z);
    for(const {x,z,w:width,d:depth} of c.aisles){
      assert(!w.canWalk(x,z),label+' missing collision');
      assert(c.fits(x,z,width+3.4,depth+3.4),label+' blocked bypass');
      if(w.isPit(x,z))channels++;
      else benches++;
      for(const {dx,dz} of neighbors){
        const u=x+dx*(width/2+.78),v=z+dz*(depth/2+.78);
        assert(w.canWalk(u,v,.38)&&w.isReachable(u,v),label+' unreachable side lane');
      }
    }
    aisles++;
  }
  assert(channels+benches>0,church+' has no paired side lanes');
}
assert.equal(seen.size,regions.length*14*3);
console.log(seen.size+' distinct battle floors, '+aisles+' paired side lanes');
