// node tests/keepsake-display.mjs
import assert from 'node:assert/strict';
import {makeHome,textiles} from '../hearth.js';
import {keepsakeShelf} from '../keepsake-display.js';

const ids=['loaf','flask','vine','bell','shell','quill','star'];
const base=makeHome({}),finished=makeHome({postbag:{claimed:ids}});
assert.deepEqual(base.objects,finished.objects);
for(let x=-5;x<5;x+=.15)for(let z=-4;z<4;z+=.15)
  assert.equal(base.canWalk(x,z),finished.canWalk(x,z));
assert.deepEqual(base.lights,makeHome({postbag:{claimed:'star'}}).lights);
assert.deepEqual(base.lights,makeHome({postbag:{claimed:['unknown']}}).lights);

function render(shelf){
  let depth=0;
  const calls=[];
  const geometry=new Proxy({}, {get:(_,op)=>(...args)=>{
    if(op==='push')depth++;
    if(op==='pop')assert(--depth>=0);
    assert(args.flat(Infinity).every(value=>Number.isFinite(value)||/^#[0-9a-f]{6}$/i.test(value)));
    calls.push([op,...args]);
  }});
  shelf.draw(geometry);
  assert.equal(depth,0);
  return calls;
}
const signatures=new Set();
for(let mask=1;mask<128;mask++){
  const claimed=Object.freeze(ids.filter((id,i)=>mask&(1<<i)));
  const shelf=keepsakeShelf(claimed,textiles[1]);
  const room=makeHome({postbag:{claimed},homeDecor:{fabric:textiles[1].id}});
  assert.deepEqual(room.lights,[...base.lights,...shelf.lights]);
  assert(room.lights.length<=8);
  const scene=render(shelf);
  assert.deepEqual(scene,render(keepsakeShelf([...claimed].reverse().concat('bad',...claimed),textiles[1])));
  signatures.add(JSON.stringify(scene));
}
assert.equal(signatures.size,127);
console.log('Keepsakes passed all 127 displays, empty house, station access and lighting budget.');
