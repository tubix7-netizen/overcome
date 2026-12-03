import {hexColor,packColor} from './sprite-batch.js';

export const playerGroundColor='#3789ff';
export const dangerGroundColor='#f04d56';

// A single blue stroke marks friendly attacks. Break the red stroke into dashes
// so both owners stay visible even where their ranges have the same radius.
const divisions=48;
const circle=Array.from({length:divisions+1},(_,i)=>{
  const angle=i*Math.PI*2/divisions;
  return [Math.sin(angle),Math.cos(angle)];
});
function drawRim(sb,x,z,r,strength,y,color,dashed,thin){
  const alpha=Math.min(1,Math.max(0,strength));
  if(!(r>0&&alpha>0))return;
  const fireHalfWidth=dashed?.027:.036;
  const half=thin?Math.min(r*.19,fireHalfWidth):Math.max(.058,Math.min(.105,r*.073));
  const outer=circle.map(([dx,dz])=>[x+dx*(r+half),y,z+dz*(r+half)]);
  const inner=circle.map(([dx,dz])=>[x+dx*(r-half),y,z+dz*(r-half)]);
  const [red,green,blue]=hexColor(color);
  const tint=packColor(red*alpha,green*alpha,blue*alpha,alpha*.92);
  if(dashed){
    for(let i=0;i<divisions;i+=6)sb.band(outer.slice(i,i+5),inner.slice(i,i+5),tint,'groundStroke');
  }else sb.band(outer,inner,tint,'groundStroke');
}
export function drawDangerRim(sb,x,z,r,strength=1,y=.205,thin=false){
  drawRim(sb,x,z,r,strength,y,dangerGroundColor,true,thin);
}
export function drawPlayerRim(sb,x,z,r,strength=1,y=.18,thin=false){
  drawRim(sb,x,z,r,strength,y,playerGroundColor,false,thin);
}
