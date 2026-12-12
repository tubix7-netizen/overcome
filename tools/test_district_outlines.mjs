import assert from 'node:assert/strict';
import {test} from 'node:test';
import {churchCourt,paveCourt} from '../church-geometry.js';
import {churchDesigns} from '../church-environment.js';
import {bossCourtDesigns} from '../boss-courts.js';
import {makeWorld} from '../world.js';

const neighbors=[[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dz],id)=>({dx,dz,id,kind:'normal'}));
const districts=Object.keys(churchDesigns);

test('district signatures change playable space and the exact area of the paving',()=>{
  for(const kind of ['entry','normal','boss']){
    const courts=Object.fromEntries(districts.map(id=>[id,churchCourt(
      kind==='boss'?bossCourtDesigns[id]:churchDesigns[id],kind,0,0
    )]));
    const masks=new Set();
    for(const [id,court] of Object.entries(courts)){
      const {contains,halfX,halfZ,edges}=court;
      let mask='';
      for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++)mask+=Number(contains(i*halfX/10,j*halfZ/10));
      masks.add(mask);
      // Compare the rendered triangles with the signed area of the rim.
      const area=Math.abs(edges.reduce((sum,{x,z,u,v})=>sum+x*v-z*u,0)/2);
      let paved=0;
      paveCourt({tri([[x,,z],[u,,v],[a,,b]]){
        paved+=Math.abs((u-x)*(b-z)-(a-x)*(v-z))/2;
      }},court,[{x:0,z:0,w:2,d:1}]);
      assert(Math.abs(area-paved-2)<1e-6,kind+'/'+id+' floor mismatch');
    }
    assert.equal(masks.size,districts.length);
    const {smyrna,thyatira,pergamum,philadelphia,laodicea}=courts;
    assert(smyrna.halfZ>smyrna.halfX*1.35);
    assert(thyatira.halfX>thyatira.halfZ*1.4);
    const inside=(court,x,z)=>court.contains(court.halfX*x,court.halfZ*z);
    for(const s of [-1,1]){
      assert(inside(pergamum,.48,s*.48)&&!inside(pergamum,.76,s*.76));
      assert(inside(philadelphia,.87,0)&&inside(philadelphia,0,s*.87)&&!inside(philadelphia,.56,s*.56));
      assert(inside(laodicea,.79,s*.66)&&!inside(laodicea,.79,s*.27));
    }
  }
});

test('varied arm lengths keep four approaches, pools and spawn positions on the playable floor',()=>{
  for(const church of districts)for(const kind of ['entry','normal','elite','mid','boss'])for(let shapeIndex=0;shapeIndex<6;shapeIndex++){
    const options={id:4,church,kind,neighbors,layoutSeed:394+3373*shapeIndex,
      shapeIndex,decorVariant:shapeIndex%4,archetype:[1,7,3,6,4,2][shapeIndex]};
    const w=makeWorld(options);
    const key=church+'/'+kind+'/'+shapeIndex;
    assert(w.canWalk(w.spawn.x,w.spawn.z,.47),key+' spawn');
    if(kind!=='entry'){
      assert(w.enemySpawns.length>=4,key+' sparse spawn list');
      for(const p of w.enemySpawns)assert(w.isReachable(p.x,p.z)&&w.canWalk(p.x,p.z,.58),key+' enemy');
    }
    for(const q of w.waterBasins)assert(w.court.fits(q.x,q.z,q.w,q.d),key+' clipped pool');
    for(const {x,z,dx,dz} of w.doors){
      for(let t=0;t<=2.5;t+=.25)assert(w.canWalk(x-dx*t,z-dz*t,.51),key+' obstructed threshold');
      assert(w.findPath(w.spawn.x,w.spawn.z,x-dx*.35,z-dz*.35).length,key+' disconnected threshold');
    }
  }
});
