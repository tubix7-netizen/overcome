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
  element.onpointerdown=event=>{
    if(event.button!==0||element.disabled||held.has(id)||!enabled())return;
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    held.set(id,event.pointerId);
    element.classList.add('pressed');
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
