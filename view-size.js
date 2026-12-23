// Asking an element for its size makes the browser lay the page out on the spot.
// Doing that every frame cost a third of the script time, so remember the answer.
export function watchSize(element){
  const read=()=>{size.width=element.clientWidth;size.height=element.clientHeight};
  const size={width:0,height:0,read};
  read();
  if(typeof ResizeObserver==='function')new ResizeObserver(read).observe(element);
  else size.live=true;
  return size;
}
export function sizeOf(size){
  if(size.live||!size.width||!size.height)size.read();
  return size;
}
