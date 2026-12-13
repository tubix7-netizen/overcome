// node tests/lantern-cat.mjs
import assert from 'node:assert/strict';
import {drawCat,greetCat,makeCat,stepCat,villageCatMode} from '../lantern-cat.js';
import {makeWorld} from '../world.js';
import {makeHome} from '../hearth.js';
import {townGoal} from '../village-streets.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const town=makeWorld(),house=makeHome({}),cat=makeCat();
const hero={...town.spawn,angle:Math.PI};
let visits=0;
function stroll(w,route,fps=60){
  stepCat(cat,w,hero,1/fps);
  for(const target of route){
    const start={...hero},length=distance(hero,target);
    const n=Math.ceil(length*fps/7);
    for(let j=1;j<=n;j++){
      const prev={x:cat.x,z:cat.z};
      hero.x=start.x+(target.x-start.x)*j/n;
      hero.z=start.z+(target.z-start.z)*j/n;
      stepCat(cat,w,hero,1/fps);
      assert(w.canWalk(cat.x,cat.z,.21)&&!w.isPit?.(cat.x,cat.z,.19),'invalid footing');
      assert(distance(cat,prev)<15.01/fps,'no jumping through walls');
      assert(Number.isFinite(cat.angle));
    }
  }
  for(let j=0;j<fps*3;j++)stepCat(cat,w,hero,1/fps);
  assert(distance(hero,cat)<1.42,`stranded at ${cat.x}, ${cat.z}`);
  visits++;
}
// The same path crosses the two canal bridges in either direction.
for(const fps of [30,60,120])for(const key of ['journey','home','bakery','vineyard','spices','forge']){
  const p=townGoal(town,key);
  const path=town.findPath(hero.x,hero.z,p.x,p.z);
  assert(path.length);
  stroll(town,path,fps);
}
Object.assign(hero,house.spawn);
stroll(house,[{x:0,z:0},{x:3.1,z:.05}]);
for(let i=0;i<50;i++)stepCat(cat,house,hero,1/60,{rest:true});
assert(cat.sit>.96);
greetCat(cat);
stepCat(cat,house,hero,.04);
assert(cat.greet>.9);
stepCat(cat,house,hero,.04,{reduced:true});
assert.equal(cat.greet,0);

// A closed doorway cannot be crossed even if the pilgrim comes within sight.
const barrier={canWalk:(x,z,r)=>Math.abs(x)>.2+r||Math.abs(z)>2+r};
Object.assign(hero,{x:-2,z:0,angle:0});
stroll(barrier,[{x:-.7,z:0},{x:-.7,z:3},{x:.7,z:3},{x:.7,z:0}]);
hero.x=-22;
stepCat(cat,barrier,hero,1/60);
assert(distance(cat,hero)<1.2,'recover after fast travel');

// Validate the shape data at the draw boundary, including the animated tube.
function pose(coat,time,reduced=false){
  let depth=0,vertices=0;
  const frame=[];
  const g=new Proxy({
    push(){depth++},pop(){assert(depth>0);depth--},
    inView(){return true},illustrated(draw){draw()},
    mesh(p,n,i,color){
      assert.equal(p.length,n.length);
      assert(p.every(Number.isFinite)&&n.every(Number.isFinite));
      assert(i.every(k=>k>=0&&k<p.length/3));
      vertices+=i.length;
      frame.push(color,p[0],p[1],p[2]);
    }
  },{get(obj,key){return obj[key]||((...args)=>{
    assert(args.every(a=>typeof a!=='number'||Number.isFinite(a)));
    frame.push(key,...args);
  })}});
  drawCat(g,cat,time,reduced,coat);
  assert(!depth&&vertices>900);
  return frame;
}
const coats=['ginger','snow','night'];
for(let i=0;i<55;i++){
  cat.sit=i/54;cat.move=1-cat.sit;cat.phase=i/13;cat.run=Math.cos(i)**2;cat.greet=Math.sin(i)**2;
  pose(coats[i%3],i/20);
}
for(const coat of coats){
  assert.deepEqual(pose(coat,1,true),pose(coat,3,true));
  assert.notDeepEqual(pose(coat,1),pose(coat,3));
}
assert.notDeepEqual(pose('ginger',1),pose('snow',1));
assert.deepEqual(pose('ginger',1),pose('missing',1));
console.log(`Companion passed ${visits} routes, rest, greeting, fast travel, three coats and reduced motion.`);
const bag={claimed:[],follow:true};
assert.equal(villageCatMode(town,bag),'porch');
assert.equal(villageCatMode(house,bag),null);
bag.claimed.push('loaf');
assert.equal(villageCatMode(town,bag),'walk');
assert.equal(villageCatMode(house,bag),'walk');
for(const kind of ['normal','hidden','boss','training']){
  assert.equal(villageCatMode({kind,cleared:true,tideShell:{}},bag),null);
}
bag.follow=false;
assert.equal(villageCatMode(town,bag),null);
assert.equal(villageCatMode(house,bag),'rest');
const frame=pose('ginger',0),scale=frame.indexOf('scale');
assert.deepEqual(frame.slice(scale+1,scale+4),[.74,.74,.74]);
assert.equal(frame[frame.indexOf('contactShadow')+3],.337*.74);
