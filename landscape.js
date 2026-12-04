// Pointer coordinates arrive in the physical viewport, including when the game
// is drawn a quarter turn clockwise inside a portrait web view.
export function scenePoint(bounds, clientX, clientY, turned) {
  if (turned) return {x:clientY - bounds.top, y:bounds.right - clientX};
  return {x:clientX - bounds.left, y:clientY - bounds.top};
}

export function stickMotion(anchor, point, radius) {
  const dx=point.x-anchor.x, dy=point.y-anchor.y;
  const distance=Math.hypot(dx,dy);
  const deadZone=4;
  if (distance<=deadZone) return [0,0];
  const strength=Math.min(1,(distance-deadZone)/Math.max(1,radius-deadZone));
  return [dx/distance*strength,dy/distance*strength];
}

// Each control owns its initiating pointer until release, cancellation or a scene reset.
export function bindPointerControl(element, held, {enabled, start, move, end}) {
  const id=element.id;
  // iOS can start its text loupe on touchstart even when pointerdown is canceled.
  // Pointer-handled controls do not need the native touch-to-click action.
  element.addEventListener('touchstart',event=>{
    if(event.cancelable)event.preventDefault();
  },{passive:false});
  element.onpointerdown=event=>{
    if(event.button!==0||element.disabled||!enabled())return;
    // A release the browser never reported must not lock the control: a new touch takes over.
    if(held.has(id)){
      if(held.get(id)===event.pointerId)return;
      const stale=held.get(id);held.delete(id);element.classList.remove('pressed');
      end?.({pointerId:stale,clientX:event.clientX,clientY:event.clientY},false);
    }
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    held.set(id,event.pointerId);
    element.classList.add('pressed');
    // Restart the tap ring so every press shows, even rapid repeats.
    element.classList.remove('tapped');void element.offsetWidth;element.classList.add('tapped');
    start?.(event);
  };
  if(move)element.onpointermove=event=>{
    if(held.get(id)===event.pointerId)move(event);
  };
  const finish=(event,completed)=>{
    if(held.get(id)!==event.pointerId)return;
    held.delete(id);
    element.classList.remove('pressed');
    end?.(event,completed);
  };
  element.onpointerup=event=>finish(event,true);
  element.onpointercancel=element.onlostpointercapture=event=>finish(event,false);
}

// An iOS home-screen app draws beneath the status bar but reports a viewport
// without it, so a portrait-locked stage would stop one status bar short of the
// far edge and slide under the notch. Measure the gap and let the stage cover it.
export function fitStage(root = document.documentElement) {
  let gap = 0;
  if (navigator.standalone === true && innerHeight > innerWidth) {
    const missing = Math.max(screen.width, screen.height) - innerHeight;
    if (missing > 0 && missing <= 80) gap = missing;
  }
  root.style.setProperty('--stage-gap', gap + 'px');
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
