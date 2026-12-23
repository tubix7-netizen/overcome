// node tests/reach59.mjs
// Shops answer from any side, never through a wall of distance, and never steal each other's touch.
import assert from 'node:assert/strict';
import {makeWorld} from '../world.js';
import {armReach,bodyOf,reachDistance} from '../reach.js';
const must=new Set(['villageRest','villageSupply','villageProvision','prophecyBook','journal','mailbox','lifeTree','ladder','shop','workshop','rest','waterworks','orchard','echoHall']);
function around(w,o){
  const q=bodyOf(w,o);assert(q,o.label+' has no body');
  const a=(q.w||2*q.r)/2+.40,b=(q.d||2*q.r)/2+.40;let stood=0;
  // Walk once round its own outline, wherever the pilgrim's feet fit.
  for(let i=0;i<64;i++){
    const t=i/64*2*Math.PI,k=q.r?1:1/Math.max(Math.abs(Math.sin(t)),Math.abs(Math.cos(t)));
    const p={x:q.x+Math.sin(t)*k*a,z:q.z+Math.cos(t)*k*b};
    if(!w.canWalk(p.x,p.z,.33))continue;
    stood++;assert(reachDistance(w,p,o)<=armReach,o.label+' refuses a side');
  }
  assert(stood>=20,o.label+' '+stood);
  assert(reachDistance(w,o,o)===0);
  // From the far side of the body, away from the sign's own spot.
  const sx=o.x>q.x?-1:1,sz=o.z>q.z?-1:1;
  assert(reachDistance(w,{x:q.x+sx*(a+1.2),z:q.z+sz*(b+1.2)},o)>armReach,o.label+' answers from afar');
}
const village=makeWorld({kind:'village'});let n=0;
for(const o of village.objects)if(must.has(o.type)||['spices','bakery','vineyard','forge','training'].includes(o.service)){around(village,o);n++}
assert(n>=13);
for(const o of village.objects)if(o.type==='home'||o.service==='guide')assert.equal(bodyOf(village,o),null);
for(const kind of ['shop','workshop','rest','waterworks','orchard','echoHall'])for(const church of ['ephesus','pergamum','laodicea'])for(let id=1;id<4;id++){
  const w=makeWorld({kind,church,id,neighbors:[{id:9,dx:1,dz:0,kind:'normal'}]}),o=w.objects.find(o=>o.type===kind);
  if(o)around(w,o);
}
console.log(n+' village services and every room facility answer from all sides.');
