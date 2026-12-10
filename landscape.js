// Pointer coordinates arrive in the physical viewport, including when the game
// is drawn a quarter turn clockwise inside a portrait web view.
export function scenePoint(bounds, clientX, clientY, turned) {
  if (turned) return {x:clientY - bounds.top, y:bounds.right - clientX};
  return {x:clientX - bounds.left, y:clientY - bounds.top};
}

export function stickMotion(anchor, point, radius) {
  const dx=point.x-anchor.x, dy=point.y-anchor.y;
  const distance=Math.hypot(dx,dy);
  const deadZone=Math.min(6,radius*.12);
  if (distance<=deadZone) return [0,0];
  // Full speed arrives a little before the ring edge, and a gentle ease keeps
  // small nudges precise without making the walk feel sluggish.
  const t=Math.min(1,(distance-deadZone)/Math.max(1,radius*.82-deadZone));
  const strength=Math.min(1,.18+.82*Math.pow(t,.85));
  return [dx/distance*strength,dy/distance*strength];
}

// Drags the anchor behind the thumb once it passes the ring. Returns true when moved.
export function followStick(anchor, point, radius) {
  const dx=point.x-anchor.x, dy=point.y-anchor.y, distance=Math.hypot(dx,dy);
  const leash=radius*1.15;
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
let trackingPointers=false;
function trackPointers(view){
  if(trackingPointers)return;
  trackingPointers=true;
  // Only touch pointers are counted against the touch list.
  const mice=new Set();
  const mark=event=>{
    if(event.pointerType&&event.pointerType!=='touch')mice.add(event.pointerId);
    livePointers.set(event.pointerId,performance.now());
  };
  view.addEventListener('pointerdown',mark,{capture:true,passive:true});
  view.addEventListener('pointermove',event=>{if(livePointers.has(event.pointerId))mark(event)},{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])
    view.addEventListener(type,event=>livePointers.delete(event.pointerId),{capture:true,passive:true});
  // The touch list is the ground truth: when fewer fingers remain than the
  // pointers we still track, the quietest ones were lifted without an event.
  const settle=event=>{
    const remaining=(event.touches?.length??0)+[...livePointers.keys()].filter(id=>mice.has(id)).length;
    if(livePointers.size<=remaining)return;
    const quiet=[...livePointers].filter(([id])=>!mice.has(id)).sort((a,b)=>a[1]-b[1]).slice(0,livePointers.size-remaining);
    for(const [pointer] of quiet){
      livePointers.delete(pointer);
      for(const control of controls.values())control.drop(pointer);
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
    if(held.has(id)&&!livePointers.has(held.get(id)))finish({pointerId:held.get(id)},true);
    if(held.has(id))return;
    livePointers.set(event.pointerId,performance.now());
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
  controls.set(id,{id,element,enabled,begin,drop:pointer=>finish({pointerId:pointer},true)});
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
