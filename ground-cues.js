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
function drawRim(sb,x,z,r,strength,y,color,dashed,thin){
  const alpha=Math.min(1,Math.max(0,strength));
  if(!(r>0&&alpha>0))return;
  const fireHalfWidth=dashed?.021:.028;
  const half=thin?Math.min(r*.19,fireHalfWidth):Math.max(.058,Math.min(.105,r*.073));
  const detail=r<=.9?0:r<=2.1?1:2;
  const [red,green,blue]=hexColor(color);
  const tint=packColor(red*alpha,green*alpha,blue*alpha,alpha*.92);
  for(const path of (dashed?dashes:circles)[detail]){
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
