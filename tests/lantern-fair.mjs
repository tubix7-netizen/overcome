// node tests/lantern-fair.mjs
import assert from 'node:assert/strict';
import {makeWorld} from '../world.js';
import {mailPoint,drawFair,animateFair,setFairLights} from '../lantern-fair.js';

const village=makeWorld({kind:'village'});
const post=mailPoint(village),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
assert(post&&post.signHeight>2&&distance(post,village.spawn)<4);
assert(village.canWalk(post.x,post.z,.5)&&village.isReachable(post.x,post.z));
// Both the first arrival lane and a return from any existing vendor have
// to lead to a walkable position at the normal player's collision radius.
let links=0;
for(const place of [village.spawn,village.approach,...village.objects,...village.doors]){
  if(distance(place,post)===0)continue;
  assert(distance(place,post)>2.8,'another service competes for the mailbox action');
  for(const [from,to] of [[place,post],[post,place]]){
    let a=from;
    const route=village.findPath(from.x,from.z,to.x,to.z);
    assert(route.length);
    for(const b of route){
      const steps=Math.max(1,Math.ceil(10*distance(a,b)));
      for(let i=0;i<=steps;i++){
        const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps;
        assert(village.canWalk(x,z,.35));
      }
      a=b;
    }
    assert.equal(distance(a,to),0);
    links++;
  }
}
const paint=(scene,draw,visible=true)=>{
  let depth=0,occludes=false;
  const calls=[];
  const g=new Proxy({inView:()=>visible},{get(target,key){
    return target[key]||((...values)=>{
      if(key==='push')depth++;
      if(key==='pop')assert(--depth>=0);
      if(key==='markCombatOccluder')occludes=values[0];
      for(const v of values.flat(2))if(typeof v==='number')assert(Number.isFinite(v));
      calls.push([key,...values]);
    });
  }});
  draw(g,scene);
  assert.equal(depth,0);
  assert.equal(occludes,false);
  return calls;
};

const base=village.lights.slice();
let details=0;
for(let count=0;count<=7;count++){
  const render=(g,w)=>drawFair(g,w,count);
  const animate=(t,reduced)=>(g,w)=>animateFair(g,w,count,t,reduced);
  setFairLights(village,count);
  const lightSet=village.lights.slice();
  assert.equal(lightSet.length,base.length+(count>=1?2:0)+(count>=2?1:0)+(count>=7?1:0));
  setFairLights(village,count);
  assert.deepEqual(village.lights,lightSet);
  const commands=paint(village,render);
  assert(commands.length>details,'new decoration at each stage');
  details=commands.length;
  assert.deepEqual(commands,paint(village,render));
  assert.deepEqual(paint(village,animate(1,true)),paint(village,animate(3.1,true)));
  assert.notDeepEqual(paint(village,animate(1,false)),paint(village,animate(3.1,false)));
  assert.deepEqual(paint(village,animate(1,false),false),[]);
}
setFairLights(village,0);
assert.deepEqual(village.lights,base);
for(const scene of [{kind:'village',interior:'home'},{kind:'entry'},null]){
  assert.equal(mailPoint(scene),null);
  setFairLights(scene,7);
  assert.deepEqual(paint(scene,(g,w)=>{drawFair(g,w,7);animateFair(g,w,7,3,false)}),[]);
}
console.log('Mailbox reachable on '+links+' routes, seven fair stages, lighting reset, visibility and reduced motion passed.');
