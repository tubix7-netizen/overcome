// node tests/rare-interiors.mjs
import assert from 'node:assert/strict';
import {makeWorld} from '../world.js';
import {rareSites} from '../rare-sites.js';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';
const exits=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz],id)=>({dx,dz,id,kind:'unknown'}));
const trace=run=>{
  let depth=0,marked=false;
  const records=[];
  const g=new Proxy({inView:()=>true},{get:(target,key)=>target[key]||((...args)=>{
    if(key==='push')depth++;
    if(key==='pop')assert(--depth>=0);
    if(key==='markCombatOccluder')marked=args[0];
    if(key==='mesh'){
      const [p,n,indices]=args;
      assert.equal(p.length,n.length);
      assert(indices.every(i=>i>=0&&i*3<p.length));
    }
    for(const x of args.flat(2))if(typeof x==='number')assert(Number.isFinite(x));
    records.push([key,...args]);
  })});
  run(g);assert.equal(depth,0);assert.equal(marked,false);return records;
};
const kinds=['observatory','orchard','echoHall','vault'];
let routes=0;
const shapes=new Set();
for(const kind of kinds){
  for(const church of [...CHURCH_IDS,...FINAL_IDS]){
    const w=makeWorld({kind,church,id:5,neighbors:exits,layoutSeed:145,cleared:true});
    assert.equal(w.court?.name,rareSites[kind].title);
    assert.equal(w.props.length,0);
    const goals=w.objects.filter(o=>o.type===kind);
    assert.equal(goals.length,1);
    const obj=goals[0];
    assert(obj.label&&obj.signHeight>0);
    assert(w.canWalk(obj.x,obj.z,.52)&&w.isReachable(obj.x,obj.z));
    assert(!w.canWalk(0,-.65,.35),'walked inside a monument');
    const starts=[w.spawn,...w.doors.map(d=>({x:d.x-2.05*d.dx,z:d.z-2.05*d.dz}))];
    for(const start of starts){
      const path=w.findPath(start.x,start.z,obj.x,obj.z);
      assert(path.length);
      assert.deepEqual(path.at(-1),{x:obj.x,z:obj.z});
      let prev=start;
      for(const p of path){
        const steps=Math.ceil(Math.hypot(p.x-prev.x,p.z-prev.z)*10);
        for(let i=0;i<=steps;i++){
          const f=i/steps;
          assert(w.canWalk(prev.x+f*(p.x-prev.x),prev.z+f*(p.z-prev.z),.35),church+' '+kind);
        }
        prev=p;
      }
      routes++;
    }
    if(church!==CHURCH_IDS[0])continue;
    shapes.add(JSON.stringify(w.court.sections||w.court.strips));
    trace(g=>w.draw(g));
    const frame=(t,reduced=false)=>trace(g=>w.drawDynamic(g,t,false,t,reduced));
    assert.deepEqual(frame(0,true),frame(6,true));
    assert.notDeepEqual(frame(0),frame(1.89));
    const active=frame(1.89);
    obj.spent=true;
    assert.notDeepEqual(frame(1.89),active);
    assert.deepEqual(frame(1.89),frame(5));
  }
}
assert.equal(shapes.size,kinds.length);
console.log('Four rare chambers, spent and reduced animations, '+routes+' walkable approaches passed.');
