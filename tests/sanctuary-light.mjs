import assert from 'node:assert/strict';
import {CHURCH_IDS} from '../campaign.js';
import {makeWorld} from '../world.js';
import {dressSanctuary,lightSanctuary} from '../sanctuary-light.js';
import {SpriteBatch,packColor} from '../sprite-batch.js';

const neighbors=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz],id)=>({dx,dz,id,kind:'normal'}));
const batch=new SpriteBatch(256);
const ink=(_,strength)=>packColor(strength,strength,strength);
const floors=new Set();
let rooms=0;
for(const church of CHURCH_IDS){
  for(const kind of ['entry','normal','mid','elite']){
    const editions=kind==='entry'?[0]:[0,1,2];
    for(const layoutEdition of editions){
      const w=makeWorld({church,kind,layoutEdition,id:kind==='entry'?0:1,neighbors});
      const label=church+'/'+kind+'/'+layoutEdition;
      if(church==='ephesus'&&kind==='entry')assert.equal(w.court.pendantLights.length,7);
      if(church==='ephesus'&&kind==='normal'&&!layoutEdition)assert(w.court.columns.length>1);
      const tiles=[];
      dressSanctuary({tri(vertices,color){
        for(const [x,y,z] of vertices){
          assert(Number.isFinite(x+z)&&y<.07,label);
          assert(w.court.contains(x,z)&&!w.isPit(x,z),label+' inlay above water or outside court');
        }
        tiles.push(color);
      },taper(){},markCombatOccluder(){}},w);
      assert(tiles.length>60&&tiles.length<750,label);
      if(kind==='entry')floors.add(tiles.join(','));
      batch.reset();
      lightSanctuary(batch,w,0,{quality:1},ink);
      assert(batch.n>0&&batch.n<80,label+' sprite budget '+batch.n);
      const full=batch.n;
      batch.reset();
      lightSanctuary(batch,w,0,{quality:.5},ink);
      assert(batch.n<=full,label);
      batch.reset();
      lightSanctuary(batch,w,0,{inView:()=>false},ink);
      assert.equal(batch.n,0,label+' offscreen');
      rooms++;
    }
  }
}
assert.equal(floors.size,CHURCH_IDS.length);
console.log(rooms,'court illuminations, seven distinct inlays, water clearance, reduced effects and culling passed.');
