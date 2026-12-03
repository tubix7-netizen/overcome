import {hexColor,packColor} from './sprite-batch.js';

export const playerGroundColor='#3789ff';
export const dangerGroundColor='#f04d56';

// A single blue stroke marks friendly attacks. Break the red stroke into dashes
// so both owners stay visible even where their ranges have the same radius.
const turn=Math.PI*2;
const directions=(from,to,steps)=>Array.from({length:steps+1},(_,i)=>{
  const angle=from+(to-from)*i/steps;
  return [Math.sin(angle),Math.cos(angle)];
});
const circles=[24,32,48].map(steps=>[directions(0,turn,steps)]);
const dashes=[2,3,4].map(steps=>Array.from({length:8},(_,i)=>directions(i*turn/8,(i+2/3)*turn/8,steps)));
function drawRim(sb,x,z,r,strength,y,color,dashed,thin,paths){
  const alpha=Math.min(1,Math.max(0,strength));
  if(!(r>0&&alpha>0))return;
  const fireHalfWidth=dashed?.021:.028;
  const half=thin?Math.min(r*.19,fireHalfWidth):Math.max(.058,Math.min(.105,r*.073));
  const detail=r<=.9?0:r<=2.1?1:2;
  const [red,green,blue]=hexColor(color);
  const tint=packColor(red*alpha,green*alpha,blue*alpha,alpha*.92);
  for(const path of paths??(dashed?dashes:circles)[detail]){
    const outer=path.map(([dx,dz])=>[x+dx*(r+half),y,z+dz*(r+half)]);
    const inner=path.map(([dx,dz])=>[x+dx*(r-half),y,z+dz*(r-half)]);
    sb.band(outer,inner,tint,'groundStroke');
  }
}
export function drawDangerRim(sb,x,z,r,strength=1,y=.205,thin=false){
  drawRim(sb,x,z,r,strength,y,dangerGroundColor,true,thin);
}
export function drawPlayerRim(sb,x,z,r,strength=1,y=.18,thin=false){
  drawRim(sb,x,z,r,strength,y,playerGroundColor,false,thin);
}

// The edge of a Cinder trail is the union of the active fire patches. Hide
// circle arcs covered by neighboring patches so only the outside edge glows.
export function drawCinderTrail(sb,patches){
  for(const patch of patches){
    const {x,z,radius:r}=patch,covered=[];
    let hidden=false;
    for(const other of patches){
      if(other===patch)continue;
      const dx=other.x-x,dz=other.z-z,rr=other.radius,distance=Math.hypot(dx,dz);
      if(distance+r<=rr){hidden=true;break}
      if(distance>=r+rr||distance+rr<=r)continue;
      const middle=Math.atan2(dx,dz),half=Math.acos(Math.max(-1,Math.min(1,(r*r+distance*distance-rr*rr)/(2*r*distance))));
      const start=(middle-half+turn)%turn,end=start+half*2;
      covered.push([start,Math.min(end,turn)]);
      if(end>turn)covered.push([0,end-turn]);
    }
    if(hidden)continue;
    if(!covered.length){drawRim(sb,x,z,r,.65,.18,'#dbb17e',false,true);continue}
    const paths=[];
    const append=(start,end)=>{
      if(end-start>.0001)paths.push(directions(start,end,Math.ceil((end-start)*24/turn)));
    };
    let angle=0;
    for(const [start,end] of covered.sort((a,b)=>a[0]-b[0])){
      append(angle,start);angle=Math.max(angle,end);
    }
    append(angle,turn);
    drawRim(sb,x,z,r,.65,.18,'#dbb17e',false,true,paths);
  }
}
