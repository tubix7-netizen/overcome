// Heavy, slanted display numerals. Each closed path is drawn on a 76 x 100
// grid. Counters in 0, 4, 6, 8 and 9 remain open at phone scale.
const paths=[
  [[15,0, 0,15, 0,85, 15,100, 61,100, 76,85, 76,15, 61,0],
   [31,22, 45,22, 49,27, 49,73, 45,78, 31,78, 27,73, 27,27]],
  [[7,0, 7,21, 27,21, 27,69, 8,59, 8,84, 31,100, 55,100, 55,21, 72,21, 72,0]],
  [[0,0, 0,23, 49,62, 49,73, 44,78, 31,78, 26,73, 26,63, 0,63, 0,86, 14,100, 62,100, 76,86, 76,54, 36,23, 76,23, 76,0]],
  [[0,14, 0,31, 26,31, 26,26, 31,21, 45,21, 50,26, 50,35, 45,40, 24,40, 24,60, 45,60, 49,65, 49,74, 44,79, 30,79, 25,74, 25,69, 0,69, 0,86, 14,100, 62,100, 76,86, 76,60, 65,50, 76,40, 76,14, 62,0, 14,0]],
  [[39,0, 39,17, -1,17, -1,39, 32,100, 65,100, 65,39, 78,39, 78,17, 65,17, 65,0],
   [20,39, 40,39, 40,77]],
  [[0,14, 0,32, 26,32, 26,26, 31,21, 45,21, 50,26, 50,42, 45,47, 27,47, 23,43, 1,43, 1,100, 73,100, 73,78, 26,78, 26,66, 62,66, 76,52, 76,14, 62,0, 14,0]],
  [[14,0, 0,14, 0,75, 25,100, 67,100, 67,79, 38,79, 26,67, 26,60, 33,65, 63,65, 76,52, 76,14, 62,0],
   [31,21, 45,21, 50,26, 50,41, 46,45, 30,45, 26,41, 26,26]],
  [[10,0, 46,76, 25,76, 25,64, 0,64, 0,100, 76,100, 76,76, 41,0]],
  [[14,0, 0,14, 0,41, 11,51, 1,61, 1,86, 15,100, 61,100, 75,86, 75,61, 65,51, 76,41, 76,14, 62,0],
   [31,20, 45,20, 50,25, 50,37, 45,42, 31,42, 26,37, 26,25],
   [31,60, 45,60, 49,64, 49,76, 45,80, 31,80, 27,76, 27,64]],
  [[9,0, 9,21, 38,21, 50,33, 50,40, 43,35, 13,35, 0,48, 0,86, 14,100, 62,100, 76,86, 76,25, 51,0],
   [31,55, 45,55, 50,60, 50,74, 45,79, 31,79, 26,74, 26,60]]
];

// One dark silhouette behind each face also fills its counters. The low
// edge is deeper, like the side of an extruded sign.
const backs=[
  [-7,9,-7,92,10,107,66,107,83,92,83,9,66,-9,10,-9],
  [0,-9,0,28,19,28,19,55,1,46,1,89,28,107,62,107,62,28,79,28,79,-9],
  [-7,-9,-7,27,21,54,-7,54,-7,91,10,107,66,107,83,91,83,49,63,30,83,30,83,-9],
  [-7,9,-7,38,14,38,14,62,-7,62,-7,91,10,107,66,107,83,91,83,57,76,50,83,43,83,9,66,-9,10,-9],
  [-8,9,-8,41,27,107,72,107,72,46,85,46,85,9,72,9,72,-9,32,-9,32,9],
  [-7,9,-7,107,80,107,80,72,72,72,83,59,83,9,66,-9,10,-9],
  [-7,9,-7,79,21,107,74,107,74,67,83,57,83,9,66,-9,10,-9],
  [-7,55,-7,107,83,107,83,74,46,-9,-1,-9,27,55],
  [-7,9,-7,45,0,51,-6,57,-6,91,10,107,66,107,82,91,82,57,76,51,83,45,83,9,66,-9,10,-9],
  [-7,43,-7,91,10,107,66,107,83,91,83,21,55,-9,2,-9,2,33]
];
function makeGlyph(paths,digit){
  const points=[],indices=[];
  const quad=(a,b,c,d)=>{
    const i=points.length;
    points.push(a,b,c,d);
    if(a[0]!==b[0])indices.push(i,i+1,i+2);
    if(c[0]!==d[0])indices.push(i+2,i+3,i);
  };
  for(const fill of [0,1]){
    const edges=[],levels=new Set();
    for(const path of fill?paths:[backs[digit]]){
      for(let i=0;i<path.length;i+=2){
        const j=(i+2)%path.length,x=path[i],y=path[i+1],u=path[j],v=path[j+1];
        levels.add(y);
        if(y!==v)edges.push({lo:Math.min(y,v),hi:Math.max(y,v),at:t=>x+(u-x)*(t-y)/(v-y)});
      }
    }
    // Splitting at each corner yields trapezoids even around the counters.
    const heights=[...levels].sort((a,b)=>a-b);
    for(let i=1;i<heights.length;i++){
      const lo=heights[i-1],hi=heights[i],mid=(lo+hi)/2;
      const spans=edges.filter(e=>e.lo<mid&&e.hi>mid).sort((a,b)=>a.at(mid)-b.at(mid));
      for(let j=0;j<spans.length;j+=2){
        const l=spans[j],r=spans[j+1];
        quad([l.at(lo),lo,fill],[r.at(lo),lo,fill],[r.at(hi),hi,fill],[l.at(hi),hi,fill]);
      }
    }
  }
  return {points,indices:Uint16Array.from(indices)};
}
const geometry=paths.map(makeGlyph);
const styles={
  basic:[.09,0x100d21,0xe49450,0xffe4a9,0xfffcf3,0xffffff],
  heavy:[.14,0x100d21,0xda481b,0xffac50,0xffde7b,0xfff9dd],
  critical:[.18,0x100d21,0xf24b19,0xffc033,0xfff282,0xffffff],
  reflected:[.11,0x100d21,0x1b9ca9,0xa1fff0,0xcefffa,0xffffff]
};
const glyphCache=new Map();
const pack=color=>((color&255)<<16)|(color&0xff00)|(color>>16);
function bake(style,digit){
  const [slant,ink,base,lower,high,top]=styles[style];
  const {points,indices}=geometry[digit];
  const positions=new Float32Array(points.length*3),normals=new Float32Array(positions.length);
  const colors=new Uint32Array(points.length);
  for(const [i,[x,y,fill]] of points.entries()){
    positions[i*3]=(x+slant*y)*.01;
    positions[i*3+1]=y*.01;
    positions[i*3+2]=fill*.01;
    normals[i*3+2]=1;
    colors[i]=pack(!fill?ink:y<=0?base:y<=58?lower:y<=91?high:top);
  }
  return {positions,normals,indices,colors};
}
export function drawNumeral(g,style,digit){
  const key=style+digit;
  let m=glyphCache.get(key);
  if(!m){m=bake(style,digit);glyphCache.set(key,m)}
  g.mesh(m.positions,m.normals,m.indices,m.colors,'plain');
}
export const digitStep=.925;

const unit=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
// Fast compression, vertical snap, horizontal recoil, then a quiet hold.
// Use seconds for the impact and normalized lifetime for the final drift.
const keys=[
  [0,1.11,.76,0],[.050,1.20,1.40,.16],[.113,1.12,.88,.16],
  [.183,.98,1.10,.27],[.282,1,1,.25]
];
export function damagePose(age,p,bold,reduced,side){
  if(reduced)return {x:1,y:1,tilt:0,dx:0,dy:0};
  let k=1;
  while(k<keys.length-1&&age>keys[k][0])k++;
  const a=keys[k-1],b=keys[k],u=ease(unit((age-a[0])/(b[0]-a[0])));
  const value=i=>a[i]+u*(b[i]-a[i]);
  const kick=bold?1.12:.88,exit=ease(unit((p-.80)/.20));
  const tail=ease(unit((age-.14)/.23));
  return {
    x:(1+(value(1)-1)*kick)*(1-.32*exit),
    y:(1+(value(2)-1)*kick)*(1-.38*exit),
    tilt:side*kick*.114*Math.sin(age*27)*Math.max(0,1-age/.21),
    dx:side*(.16*tail+.08*exit),
    dy:value(3)*kick+.31*(1-(1-p)**3)+.16*exit
  };
}
