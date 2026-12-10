import assert from 'node:assert/strict';
import {bindPointerControl,scenePoint,stickMotion} from '../landscape.js';

const view=new EventTarget(),held=new Map(),log=[];
function control(id,tagName='BUTTON',captureFails=false){
  const element=new EventTarget(),classes=new Set();
  Object.assign(element,{id,tagName,ownerDocument:{defaultView:view},closest:()=>null,
    classList:{add:name=>classes.add(name),remove:(...names)=>names.forEach(name=>classes.delete(name)),
      toggle:(name,present)=>present?classes.add(name):classes.delete(name)},
    setPointerCapture(){if(captureFails)throw new DOMException('Pointer is gone','NotFoundError')}});
  Object.defineProperty(element,'offsetWidth',{get(){throw new Error('Pointer start forced layout')}});
  bindPointerControl(element,held,{
    enabled:()=>true,start:event=>log.push([id,'down',event.pointerId]),
    move:id==='joystickZone'?event=>log.push([id,'move',event.pointerId]):undefined,
    end:(event,completed)=>{log.push([id,'end',event.pointerId,completed]);return completed}
  });
  return {element,classes};
}
function pointer(target,type,id){
  const event=new Event(type,{cancelable:true});
  Object.assign(event,{pointerId:id,button:type==='pointerdown'?0:-1,pointerType:'touch'});
  target.dispatchEvent(event);
}

const stick=control('joystickZone','DIV'),attack=control('attack','BUTTON',true);
pointer(stick.element,'pointerdown',1);
pointer(attack.element,'pointerdown',2);
pointer(attack.element,'pointerdown',3);
assert.deepEqual([...held],[['joystickZone',1],['attack',2]]);
assert(attack.classes.has('pressed'));
assert.deepEqual(log,[['joystickZone','down',1],['attack','down',2]]);
pointer(view,'pointerup',3);
pointer(view,'pointermove',1);
pointer(view,'pointerup',2);
pointer(attack.element,'lostpointercapture',2);
assert.deepEqual(log.slice(2),[['joystickZone','move',1],['attack','end',2,true]]);
assert.deepEqual([...held],[['joystickZone',1]]);
assert(!attack.classes.has('pressed')&&attack.classes.has('tapped'));

pointer(attack.element,'pointerdown',4);
pointer(view,'pointercancel',4);
pointer(view,'pointerup',4);
assert.deepEqual(log.slice(-2),[['attack','down',4],['attack','end',4,false]]);
assert(!attack.classes.has('pressed')&&!attack.classes.has('tapped'));
pointer(view,'pointercancel',1);
assert.equal(held.size,0);

const bounds={left:0,top:0,right:320};
const anchor=scenePoint(bounds,240,100,true),east=scenePoint(bounds,240,140,true);
assert.deepEqual(stickMotion(anchor,east,35),[1,0]);

// A hold whose pointerup was lost is released by the next tap on that control.
{
  const lost=control('mobility','BUTTON');
  pointer(lost.element,'pointerdown',7);
  view.dispatchEvent(Object.assign(new Event('touchend'),{touches:[]}));
  assert(!held.has('mobility'),'no finger left on the screen releases the lost hold');
  pointer(lost.element,'pointerdown',8);
  assert.equal(held.get('mobility'),8,'the next thumb takes the control');
  pointer(view,'pointerup',8);
}
