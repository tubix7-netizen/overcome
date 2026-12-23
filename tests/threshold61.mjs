// node tests/threshold61.mjs
// Walking into a room, winning it and coming home must not rebuild what already stands.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRenderer} from '../renderer.js';
import {makeWorld} from '../world.js';
import {drawScenery} from '../scenery.js';
globalThis.window={devicePixelRatio:1};globalThis.Image=class{};
const uploads=[];let live=0,shadows=0,fb=null;
const gl=new Proxy({FRAMEBUFFER_COMPLETE:36053,getExtension:()=>null,getProgramParameter:()=>true,getShaderParameter:()=>true,
  getUniformLocation:(_,n)=>n,getAttribLocation:(_,n)=>['aPos','aColor','aNormal','aGrain'].indexOf(n),checkFramebufferStatus:()=>36053,
  bindFramebuffer:(_,p)=>fb=p,drawArrays(){if(fb)shadows++},createBuffer(){live++;return {}},deleteBuffer(){live--},
  bufferData(t,data,use){if(use==='STATIC_DRAW'&&data.slice)uploads.push(data.slice())}},
  {get(o,k){if(k in o)return o[k];if(/^[A-Z]/.test(k))return k;if(k.startsWith('create'))return ()=>({});return ()=>{}}});
const engine=createRenderer({getContext:()=>gl,clientWidth:640,clientHeight:360});
const cam={x:0,y:.95,z:0,setting:2,size:13,reducedMotion:true};let painted=0;
const show=(key,w,{locked=false,keep=false}={})=>{const before=[painted,uploads.length,shadows];
  engine.render(cam,key,g=>{painted++;w.drawStone(g);drawScenery(g,w)},()=>{},null,null,{keep,tail:{key:String(locked),draw:g=>w.drawGates(g,locked)}});
  return [painted-before[0],uploads.length-before[1],shadows-before[2]]};
const room=(id,church='ephesus')=>makeWorld({kind:'normal',church,id,layoutEdition:1,neighbors:[{id:9,dx:0,dz:-1,kind:'elite'},{id:8,dx:1,dz:0,kind:'boss',sealed:true}]});
const home=makeWorld(),a=room(4),b=room(5,'sardis');
assert.equal(show('home',home,{keep:true})[0],1);
assert.equal(show('a',a,{locked:true})[0],1);
{ // The last foe falls: only the bars leave, and the shadows follow.
  const before=uploads.length,[built,sent,cast]=show('a',a,{locked:false});
  assert.equal(built,0);assert.equal(sent,1);assert(cast>=1);assert(uploads[before].length<20000,'only the doors: '+uploads[before].length);
  assert.deepEqual(show('a',a),[0,0,0],'a quiet frame rebuilds nothing');
}
{ // A room raised in pieces is the same room, byte for byte.
  show('b',b);const whole=uploads.at(-2);show('a',a);
  engine.prepare('b',[0,1,2].map(i=>g=>b.drawStone(g,i,3)).concat(g=>drawScenery(g,b)));
  let steps=1;while(!engine.advance())steps++;assert.equal(steps,5);
  assert.deepEqual(uploads.at(-1),whole);
  assert.equal(show('b',b)[0],0,'the room was ready');
  // Arriving early finishes the rest at once instead of starting over.
  engine.prepare('a',[g=>a.drawStone(g),g=>drawScenery(g,a)]);engine.advance();assert.equal(show('a',a)[0],0);
  // A room that was never entered does not linger.
  engine.prepare('b',[g=>b.drawStone(g)]);while(!engine.advance());show('c',room(6));const held=live;show('a',a);assert.equal(live,held);
}
assert.equal(show('home',home,{keep:true})[0],0,'the village still stands');
const again=makeWorld();const held=live;assert.equal(show('new home',again,{keep:true})[0],1);assert(live<=held,'another record releases the old village');
{ // draw() is still the whole room for everyone else.
  const log=paint=>{const out=[];paint(new Proxy({},{get:(_,k)=>(...x)=>out.push([k,...x.map(v=>typeof v==='object'?0:v)])}));return out};
  assert.deepEqual(log(g=>a.draw(g,0,true)),log(g=>{a.drawStone(g);a.drawGates(g,true)}));
}
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const enter=app.match(/^function enterRoom\(id\)\{[^]*?^\}/m)[0];
assert(enter.indexOf('visitRoom(')<enter.indexOf('prepareRoom(')&&enter.indexOf('prepareRoom(')<enter.indexOf('fade('),'the room is raised from its final plan');
console.log('Threshold: rooms rise behind the fade, opened doors keep the walls, the village stands.');
