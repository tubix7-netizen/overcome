import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newGame,normalizeState} from '../journey.js';
import {makeWorld} from '../world.js';
import {townGoal} from '../village-streets.js';
import {deliver} from '../village-post.js';
import {catGreeting} from '../post-view.js';
import {canVisitCat,drawCat,makeCat,stepCat,stepYardCat,villageCatMode,playWithCat,greetCat,greetPose} from '../lantern-cat.js';
import {softwareDisplay} from '../flow-display.js';

const world=makeWorld({kind:'village'}),home=townGoal(world,'home'),indoor={kind:'village',interior:'home'};
const s=newGame(),bag=s.postbag,hero={x:home.x,z:home.z},cat=makeCat();
assert.equal(villageCatMode(world,bag),'porch');
assert.equal(villageCatMode(indoor,bag),null);
assert.ok(deliver(s,'loaf','bakery'));
assert.ok(deliver(s,'loaf','home',{coat:'night',name:'별빛',follow:false}));
assert.equal(villageCatMode(world,bag),'yard');assert.equal(villageCatMode(indoor,bag),'rest');
assert.equal(villageCatMode({kind:'normal'},bag),null);
stepYardCat(cat,world,hero,home,0);
assert.ok(world.canWalk(cat.x,cat.z,.21));assert.ok(canVisitCat(cat,world,hero,bag));
assert.ok(!canVisitCat(cat,world,world.spawn,bag),'no remote care from town square');
assert.ok(!canVisitCat(cat,world,hero,{claimed:[]}));
assert.ok(!playWithCat(cat,world,hero,bag,'rename'));
assert.ok(canVisitCat(cat,world,{...hero,skillPose:2},bag));
const obstacle={kind:'village',canWalk:x=>Math.abs(x-5.9)>.12};
assert.ok(!canVisitCat({...cat,world:obstacle},obstacle,hero,bag),'wall between player and cat');
for(const status of [{dash:.12},{charge:.2},{mounted:true},{attackStage:'gather'},{move:.27}]){
  assert.ok(!canVisitCat(cat,world,{...hero,...status},bag));
}

// Use the real village event handlers, including stale button checks. The
// regular interaction button must stay on the door or merchant throughout.
const src=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const methods=['controlsAvailable','nearCat','visitCat','contextualAction','nearestWithin'].map(name=>
  src.match(new RegExp('^function '+name+'\\([^]*?^\\}','m'))[0]).join('\n');
const noop=()=>{};
const ctx={world,village:world,hero,s,companion:cat,sim:{locked:false},mode:'world',place:'village',
  guestLab:false,practice:false,bossShot:0,pendingPickup:null,transitionAction:null,transition:0,
  stage:{hidden:false},ctxObj:[],here:noop,doorGrace:0,visibleObject:()=>true,isChest:()=>false,
  reachDistance:(w,a,b)=>Math.hypot(a.x-b.x,a.z-b.z),armReach:1.4,dist:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),canVisitCat,playWithCat,greetCat,toast:noop,sound:noop,
  unlockSound:noop,purr:noop,save(){ctx.saved++},saved:0};
runInNewContext(methods,ctx);
function element(tag){
  return {tag,style:{},attrs:{},dataset:{},children:[],hidden:false,
    append(...children){this.children.push(...children)},
    setAttribute(k,v){this.attrs[k]=v},click(){this.onclick()}};
}
globalThis.document={createElement:element};
const menu=ctx.catTag=catGreeting(ctx.visitCat);
delete globalThis.document;
const [tag,actions]=menu.root.children;
const show=()=>menu.show(bag,{x:306,y:162});
const initial=structuredClone(bag);
assert.equal(ctx.contextualAction(),home);
assert.ok(!menu.key('KeyC'));
show();assert.equal(tag.attrs['aria-label'],'별빛 · 고양이와 놀기');
assert.ok(menu.key('KeyC'));assert.ok(!actions.hidden);
assert.ok(menu.key('Escape'));assert.ok(actions.hidden);
for(const toggle of ['practice','guestLab','transition','transitionAction','pendingPickup','bossShot']){
  ctx[toggle]=true;ctx.visitCat('stroke');assert.equal(cat.play,null);ctx[toggle]=false;
}
tag.click();hero.x+=3;actions.children[3].click();assert.ok(!bag.follow);
hero.x=home.x;
tag.click();actions.children[0].click();
assert.equal(cat.play.id,'stroke');assert.ok(menu.root.hidden);
assert.equal(ctx.contextualAction(),home);
assert.ok(!playWithCat(cat,world,hero,bag,'wool'),'one gesture at a time');
for(let i=0;i<160;i++)stepYardCat(cat,world,hero,home,1/60);
assert.equal(cat.play,null);assert.deepEqual(bag,initial);
show();menu.key('KeyC');assert.ok(menu.key('Digit4'));assert.ok(bag.follow);
assert.equal(normalizeState(s).postbag.follow,true);assert.equal(ctx.saved,1);
assert.equal(villageCatMode(world,bag),'walk');assert.equal(s.talents,1);
const bakery=townGoal(world,'bakery');
Object.assign(hero,{x:bakery.x,z:bakery.z});
for(let i=0;i<120;i++)stepCat(cat,world,hero,1/60);
assert.ok(ctx.nearCat());assert.equal(ctx.contextualAction(),bakery);
show();menu.key('KeyC');assert.ok(!menu.key('Digit4'));
menu.key('Digit2');assert.equal(cat.play.id,'leaf');assert.equal(ctx.contextualAction(),bakery);
stepCat(cat,world,{...hero,move:.5},.02);assert.equal(cat.play,null,'moving cancels a gesture');
assert.deepEqual(bag,{...initial,follow:true});assert.equal(ctx.saved,1);

// Verify all three poses in the live renderer. Reduced motion keeps props
// and distinct poses but avoids the camera and paw movement.
let pixels;
const canvas={clientWidth:158,clientHeight:138,style:{},getContext(){
  return {canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)}),
    putImageData(image){pixels=image.data}};
}};
const screen=softwareDisplay(canvas);
function frame(reduced){
  screen.render({x:cat.x,y:.5,z:cat.z,size:2.6},1,g=>g.box(cat.x,-.1,cat.z,6,.2,6,'#747773'),
    g=>drawCat(g,cat,cat.play.time,reduced,bag.coat));
  return Buffer.from(pixels);
}
const poses=[];
for(const [idx,id] of ['stroke','leaf','wool'].entries()){
  show();tag.click();actions.children[idx].click();assert.equal(cat.play.id,id);
  for(let i=0;i<12;i++)stepCat(cat,world,hero,.05);
  const pose=greetPose({...hero,angle:0},cat);
  assert.ok(pose.peaceful&&pose.pickupPose>.4&&Number.isFinite(pose.angle));
  assert.equal(hero.peaceful,undefined);
  const still=frame(true),first=frame(false);
  for(let i=0;i<12;i++)stepCat(cat,world,hero,.05);
  assert.deepEqual(still,frame(true));assert.notDeepEqual(first,frame(false));
  for(const previous of poses)assert.notDeepEqual(still,previous);
  poses.push(still);
  for(let i=0;i<40;i++)stepCat(cat,world,hero,.05);
  assert.equal(cat.play,null);
}
console.log('Cat visits: courtyard, follow, blocked paths, controls, three rendered gestures and reduced motion passed.');
