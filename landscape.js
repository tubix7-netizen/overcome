// Pointer coordinates arrive in the physical viewport, including when the game
// is drawn a quarter turn clockwise inside a portrait web view.
export function scenePoint(bounds, clientX, clientY, turned) {
  if (turned) return {x:clientY - bounds.top, y:bounds.right - clientX};
  return {x:clientX - bounds.left, y:clientY - bounds.top};
}

// Invert the field camera's ground projection, then restore the original
// stick pressure. On a diagonal the screen path follows the thumb exactly.
const axisLength=Math.hypot(1,.58);
const flatten=1.06/Math.hypot(1,.58,1.06);
export function screenMovement(x,y){
  const amount=Math.min(1,Math.hypot(x,y));
  if(!amount)return [0,0];
  const forward=y/flatten;
  const scale=amount/(axisLength*Math.hypot(x,forward));
  return [(x+.58*forward)*scale,(forward-.58*x)*scale];
}

export function stickMotion(anchor, point, radius) {
  const dx=point.x-anchor.x, dy=point.y-anchor.y;
  const distance=Math.hypot(dx,dy);
  const deadZone=Math.min(4.4,Math.max(2,radius*.085));
  if (distance<=deadZone) return [0,0];
  // Full speed arrives a little before the ring edge, and a gentle ease keeps
  // small nudges precise without making the walk feel sluggish.
  const t=Math.min(1,(distance-deadZone)/Math.max(1,radius*.76-deadZone));
  const strength=Math.min(1,.08+.92*Math.pow(t,.87));
  return [dx/distance*strength,dy/distance*strength];
}

// Drags the anchor behind the thumb once it passes the ring. Returns true when moved.
export function followStick(anchor, point, radius) {
  const dx=point.x-anchor.x, dy=point.y-anchor.y, distance=Math.hypot(dx,dy);
  const leash=radius*.86;
  if (distance<=leash) return false;
  const pull=(distance-leash)/distance;
  anchor.x+=dx*pull; anchor.y+=dy*pull;
  return true;
}

// Pointers the screen currently reports as down, with their last activity.
// iOS sometimes drops a pointerup when several thumbs lift together; a
// control still holding such a lost pointer would refuse every later tap.
const livePointers=new Map();
const controls=new Map();
const rememberPointer=event=>livePointers.set(event.pointerId,{
  at:performance.now(),x:event.clientX,y:event.clientY
});
let trackingPointers=false;
function trackPointers(view){
  if(trackingPointers)return;
  trackingPointers=true;
  // Only touch pointers are counted against the touch list.
  const mice=new Set();
  const mark=event=>{
    if(event.pointerType&&event.pointerType!=='touch')mice.add(event.pointerId);
    rememberPointer(event);
  };
  view.addEventListener('pointerdown',mark,{capture:true,passive:true});
  view.addEventListener('pointermove',event=>{if(livePointers.has(event.pointerId))mark(event)},{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])
    view.addEventListener(type,event=>{livePointers.delete(event.pointerId);mice.delete(event.pointerId)},{capture:true,passive:true});
  // A motionless thumb is often the one still holding the stick. On a
  // missing pointerup, match touches by position instead of dropping the
  // oldest contact. Touch identifiers and pointer IDs need not agree.
  const settle=event=>{
    if(!event.touches)return;
    const candidates=[...livePointers].filter(([id])=>!mice.has(id));
    if(candidates.length<=event.touches.length)return;
    const points=Array.from(event.touches);
    while(points.length&&candidates.length){
      let best=Infinity,a=-1,b=-1;
      for(const [i,touch] of points.entries()){
        for(const [j,[,p]] of candidates.entries()){
          const d=(p.x-touch.clientX)**2+(p.y-touch.clientY)**2;
          if(d<best){best=d;a=i;b=j}
        }
      }
      if(a<0)break;
      candidates.splice(b,1);points.splice(a,1);
    }
    // Some WebViews only expose the contact count.
    candidates.sort((a,b)=>a[1].at-b[1].at);
    for(const [pointer] of candidates.slice(0,candidates.length-points.length)){
      livePointers.delete(pointer);
      for(const control of controls.values())control.drop(pointer,event.type!=='touchcancel');
    }
  };
  view.addEventListener('touchend',settle,{capture:true,passive:true});
  view.addEventListener('touchcancel',settle,{capture:true,passive:true});
}
// A thumb that lands just beside a button still presses it.
export function nearestControl(x, y, slack=26) {
  let best=null,bestGap=slack;
  for(const control of controls.values()){
    const element=control.element;
    if(control.id==='joystickZone'||element.disabled||element.closest('[hidden]')||!control.enabled())continue;
    const box=element.getBoundingClientRect();
    if(!box.width||!box.height)continue;
    const gap=Math.hypot(Math.max(box.left-x,0,x-box.right),Math.max(box.top-y,0,y-box.bottom));
    if(gap<bestGap){best=control;bestGap=gap}
  }
  return best;
}
export function pressNearestControl(event, slack) {
  const control=nearestControl(event.clientX,event.clientY,slack);
  if(!control)return false;
  control.begin(event);
  return true;
}

// Each control owns its initiating pointer until release, cancellation or a scene reset.
export function bindPointerControl(element, held, {enabled, start, move, end}) {
  const id=element.id,view=element.ownerDocument.defaultView;
  trackPointers(view);
  let feedbackTimer;
  function feedback(accepted){
    if(element.tagName!=='BUTTON')return;
    clearTimeout(feedbackTimer);
    element.classList.toggle('tapped',accepted);
    element.classList.toggle('rejected',!accepted);
    feedbackTimer=setTimeout(()=>element.classList.remove('tapped','rejected'),150);
  }
  // iOS can start its text loupe on touchstart even when pointerdown is canceled.
  // Pointer-handled controls do not need the native touch-to-click action.
  element.addEventListener('touchstart',event=>{
    if(event.cancelable)event.preventDefault();
  },{passive:false});
  function begin(event){
    if(event.cancelable)event.preventDefault();
    // A hold whose pointer the screen no longer reports was lost: let it go.
    if(held.has(id)&&(!livePointers.has(held.get(id))||held.get(id)===event.pointerId))finish({pointerId:held.get(id)},false);
    if(held.has(id))return;
    rememberPointer(event);
    held.set(id,event.pointerId);
    // Capture can fail as the viewport turns. Window handlers still route this pointer.
    try{element.setPointerCapture?.(event.pointerId)}catch{}
    element.classList.add('pressed');
    const accepted=start?.(event)!==false;
    if(held.get(id)===event.pointerId)feedback(accepted);
  }
  element.addEventListener('pointerdown',event=>{
    if((event.pointerType!=='touch'&&event.button!==0)||element.disabled||!enabled())return;
    begin(event);
  });
  if(move)view.addEventListener('pointermove',event=>{
    if(held.get(id)===event.pointerId)move(event);
  },{capture:true,passive:true});
  const finish=(event,completed)=>{
    if(held.get(id)!==event.pointerId)return;
    held.delete(id);
    element.classList.remove('pressed');
    const accepted=end?.(event,completed);
    if(!completed)element.classList.remove('tapped','rejected');
    else if(typeof accepted==='boolean'&&!element.closest('[hidden]'))feedback(accepted);
  };
  controls.set(id,{id,element,enabled,begin,drop:(pointer,ok)=>finish({pointerId:pointer},ok)});
  view.addEventListener('pointerup',event=>finish(event,true),true);
  view.addEventListener('pointercancel',event=>finish(event,false),true);
  element.addEventListener('lostpointercapture',event=>finish(event,false));
}

// Size the stage from the box the browser actually paints fixed content into.
// Viewport units disagree with that box on iOS (toolbars, home-screen status bar),
// which pushed the far edge of the turned stage, and its buttons, off screen.
let stageProbe;
export function fitStage(root = document.documentElement) {
  if (!stageProbe) {
    stageProbe = document.createElement('div');
    stageProbe.setAttribute('aria-hidden', 'true');
    stageProbe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1';
    document.body.append(stageProbe);
  }
  const box = stageProbe.getBoundingClientRect();
  let width = Math.round(box.width) || innerWidth, height = Math.round(box.height) || innerHeight;
  const vv = window.visualViewport;
  if (vv && Math.abs(vv.scale - 1) < .01) {
    width = Math.min(width, Math.round(vv.width));
    height = Math.min(height, Math.round(vv.height));
  }
  root.style.setProperty('--view-w', width + 'px');
  root.style.setProperty('--view-h', height + 'px');
  if (scrollX || scrollY) scrollTo(0, 0);
}

// WebKit can select text under a rotated game surface unless the gesture is
// stopped before it reaches the stage. Keep form editing and scroll gestures native.
export function guardStageSelection(stage){
  const editable='input,textarea,[contenteditable="true"]';
  const clickTarget='button,a,[role="button"],summary,#joystickZone';
  const location=node=>node?.nodeType===1?node:node?.parentElement;
  function protectedNode(node){
    const target=location(node);
    return target&&stage.contains(target)&&!target.closest(editable);
  }
  function cancelCallout(event){
    if(protectedNode(event.target)&&event.cancelable)event.preventDefault();
  }
  for(const name of ['selectstart','contextmenu','gesturestart','gesturechange','dblclick']){
    stage.addEventListener(name,cancelCallout,{capture:true,passive:false});
  }
  stage.addEventListener('dragstart',event=>{
    if(!location(event.target)?.closest('.kit-cell[draggable="true"]'))cancelCallout(event);
  },{capture:true,passive:false});
  stage.addEventListener('touchstart',event=>{
    const target=location(event.target);
    if(!target?.closest('#panel,#title,'+clickTarget))cancelCallout(event);
  },{capture:true,passive:false});
  stage.ownerDocument.addEventListener('selectionchange',()=>{
    const selection=stage.ownerDocument.getSelection();
    if(selection&&!selection.isCollapsed&&(protectedNode(selection.anchorNode)||protectedNode(selection.focusNode)))selection.removeAllRanges();
  });
}

export async function requestLandscape(fullscreen) {
  if (fullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    try {
      await document.documentElement.requestFullscreen({navigationUI:'hide'});
    } catch {
      // Embedded browsers can reject fullscreen while permitting rotation.
    }
  }
  try {
    await screen.orientation?.lock?.('landscape');
  } catch {
    // The CSS landscape stage remains playable if the OS retains portrait.
  }
}
