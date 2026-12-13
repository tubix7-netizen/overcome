// node tests/pulse.mjs
// Exercise the in-game HUD bindings with synthetic thumb positions. No
// browser globals, renderer or progress slot are needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {scenePoint,followStick,stickMotion,bindPointerControl} from '../landscape.js';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const app=read('app.js'),css=read('pulse.css');
const chunk=(start,end)=>{
  const a=app.indexOf('function '+start+'('),b=app.indexOf('function '+end+'(',a);
  assert(a>=0&&b>a,start);
  return app.slice(a,b);
};
const view=new EventTarget(),held=new Map();
function control(id){
  const classes=new Set(),el=new EventTarget();
  const classList={
    contains:k=>classes.has(k),add:k=>classes.add(k),
    remove:(...keys)=>keys.forEach(k=>classes.delete(k)),
    toggle:(k,on)=>on?classes.add(k):classes.delete(k)
  };
  return Object.assign(el,{id,classList,ownerDocument:{defaultView:view},dataset:{},
    tagName:id==='joystickZone'?'DIV':'BUTTON',closest:()=>null,
    style:{setProperty(k,v){this[k]=String(v)}}});
}
const controls=Object.fromEntries(['joystickZone','joystick','stick','attack','mobility','skill1','skill2','skill3'].map(id=>[id,control(id)]));
const $=id=>controls[id],screenShape={matches:false},bounds={left:8,top:5,right:398};
const ctx={$,screenShape,feel:{sensitivity:100},game:{getBoundingClientRect:()=>bounds},scenePoint,stickMotion,followStick,joyWidth:0,joyAnchor:null,joy:[0,0]};
runInNewContext(chunk('resetStick','resetInput')+chunk('inputPoint','press'),ctx);
bindPointerControl($('joystickZone'),held,{enabled:()=>true,start:ctx.beginStick,move:ctx.moveStick,end:ctx.resetStick});
function dispatch(el,type,pointerId,x=0,y=0){
  const point=screenShape.matches?{clientX:bounds.right-y,clientY:bounds.top+x}:{clientX:bounds.left+x,clientY:bounds.top+y};
  el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),point,{pointerId,pointerType:'touch'}));
}
const dial=$('joystick');
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
let readings=0;
for(const sensitivity of [65,100,145])for(const portrait of [false,true])for(const width of [75,85,98,139]){
  ctx.feel.sensitivity=sensitivity;screenShape.matches=portrait;dial.offsetWidth=width;
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    dispatch($('joystickZone'),'pointerdown',1,130,115);
    assert(!dial.hidden);
    let last=0;
    for(const portion of [0,.12,.32,.58,.80,1.2,2]){
      const radius=portion*width*.39;
      dispatch(view,'pointermove',1,130+Math.cos(angle)*radius,115+Math.sin(angle)*radius);
      const travel=Math.hypot(...ctx.joy);
      close(+dial.style['--pull'],travel);
      assert(travel>=last-1e-6&&travel<1.000001);
      if(travel){
        const bearing=parseFloat(dial.style['--bearing']);
        close(Math.cos(bearing),Math.cos(angle));close(Math.sin(bearing),Math.sin(angle));
      }
      last=travel;readings++;
    }
    close(last,1);
    dispatch(view,i%2?'pointerup':'pointercancel',1);
    assert(dial.hidden&&!held.size);assert.equal(dial.style['--pull'],'0');
  }
}
// Healthy, denied and interrupted taps cannot leave a stuck visual or
// clear the feedback of a second finger held on a different button.
for(const id of ['attack','skill1']){
  bindPointerControl($(id),held,{enabled:()=>true,start:()=>id==='attack'});
}
dispatch($('attack'),'pointerdown',2);
dispatch($('skill1'),'pointerdown',3);
assert($('attack').classList.contains('tapped'));
assert($('skill1').classList.contains('rejected'));
dispatch(view,'pointercancel',3);
assert(!$('skill1').classList.contains('rejected')&&$('attack').classList.contains('pressed'));
dispatch($('attack'),'lostpointercapture',2);
assert(!held.size&&!$('attack').classList.contains('pressed')&&!$('attack').classList.contains('tapped'));
// Bits can arrive and leave together. The HUD clears each previous
// command, even when a different command becomes queued on the same frame.
runInNewContext(app.slice(app.indexOf('const commandIds='),app.indexOf('function updateDashMeter(')),ctx);
const buttons=['attack','mobility','skill1','skill2','skill3'];
for(const mask of [1,3,5,9,17,31,30,8,2,0]){
  ctx.readCommands(mask);
  buttons.forEach((id,i)=>assert.equal($(id).dataset.queued==='true',!!(mask&(1<<i)),id));
}
for(const [,src] of css.matchAll(/url\("([^"]+)"\)/g))assert(read(src).startsWith('<svg'));
// The right-side control pseudo-elements already form a larger target.
assert.doesNotMatch(css,/#(?:attack|mobility)::after/);
assert(css.includes('[data-queued=true]'));
assert.match(css,/var\(--bearing,/);assert.match(css,/var\(--pull,/);
console.log('Combat HUD passed '+readings+' stick readings, cancellation, overlap of two touches and local art references.');
