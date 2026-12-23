import {sizeOf,watchSize} from './view-size.js';
// Y-up, lit triangle meshes. Static level geometry lives in its own GPU buffer.
// Combat light is drawn as textured sprites, bloomed through a small blurred
// target and composited over the frame; afterimages reuse actor meshes.
import {createBackdrop} from './backdrop.js';
import {paintAtlas,ATLAS_SIZE} from './vfx-atlas.js';
import {createLegendLight} from './legend-light.js';
import {SpriteBatch} from './sprite-batch.js';
const identity=[1,0,0,0,1,0,0,0,1,0,0,0];
const palette=new Map(), primitives=new Map();
const studioAir={fill:[.63,.68,.78],haze:[.027,.049,.087]};
const villageAir={fill:[.74,.78,.69],haze:[.245,.326,.257],clear:[.108,.159,.124]};
// The district grade is separate from the tile pattern used in the floor shader.
const courtAir={
  neutral:{fill:[.425,.455,.525],haze:[.037,.052,.083]},
  ephesus:{fill:[.461,.489,.536],haze:[.056,.079,.112]},
  smyrna:{fill:[.412,.518,.541],haze:[.046,.092,.103]},
  pergamum:{fill:[.502,.470,.478],haze:[.094,.068,.084]},
  thyatira:{fill:[.495,.425,.479],haze:[.101,.059,.094]},
  sardis:{fill:[.450,.506,.459],haze:[.078,.099,.077]},
  philadelphia:{fill:[.507,.486,.440],haze:[.096,.082,.062]},
  laodicea:{fill:[.434,.523,.520],haze:[.046,.095,.091]},
  inner:{fill:[.425,.458,.534],haze:[.050,.065,.122]},
  babylon:{fill:[.509,.432,.448],haze:[.123,.072,.075]},
  spirit:{fill:[.487,.520,.579],haze:[.082,.104,.149]},
  ladder:{fill:[.545,.575,.66],haze:[.070,.088,.145]}
};
// Corrupted districts on hard and truth: a blood haze, then a violet one.
const corruptAir=[null,{fill:[.53,.37,.37],haze:[.17,.035,.045],clear:[.07,.018,.022]},
  {fill:[.42,.37,.56],haze:[.10,.045,.17],clear:[.035,.016,.06]}];
const pavementRegions=['neutral','ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'];
const chamberKey=[-.49,.79,.37],villageKey=[-.62,.706,.345];
const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function rgb(hex){
  if(!palette.has(hex)){let s=String(hex||'#ffffff').replace('#','');if(s.length===3)s=s.split('').map(c=>c+c).join('');const n=parseInt(s,16);palette.set(hex,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255])}return palette.get(hex)
}
function cuboid(){
  const p=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
  return [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]].flatMap(([a,b,c,d])=>[p[a],p[b],p[c],p[a],p[c],p[d]])
}
const cube=cuboid();
const shadowCorners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
function sphere() {
  const vertices=[],indices=[];
  const rings=6,sides=10;
  for(let j=0;j<=rings;j++)for(let k=0;k<sides;k++){
    const latitude=j*Math.PI/rings-Math.PI/2,longitude=k*2*Math.PI/sides;
    vertices.push(Math.cos(latitude)*Math.sin(longitude),Math.sin(latitude),Math.cos(latitude)*Math.cos(longitude));
  }
  for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){
    const a=j*sides+k,b=j*sides+(k+1)%sides;
    if(j>0)indices.push(a,b,b+sides);
    if(j<rings-1)indices.push(a,b+sides,a+sides);
  }
  return {vertices,indices};
}
const globe=sphere();
function frustum(bottom,top,sides){
  const key=[bottom,top,sides].join('/');if(primitives.has(key))return primitives.get(key);
  let v=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides,p=[Math.sin(a)*bottom,-.5,Math.cos(a)*bottom],q=[Math.sin(b)*bottom,-.5,Math.cos(b)*bottom],r=[Math.sin(b)*top,.5,Math.cos(b)*top],s=[Math.sin(a)*top,.5,Math.cos(a)*top];v.push(p,q,r,p,r,s,[0,.5,0],s,r,[0,-.5,0],q,p)}
  if(primitives.size<512)primitives.set(key,v);return v
}
// Turned actor parts use a smooth side wall with hard cap edges. The two
// radii determine the slope at unit height. Builder.mesh transforms that
// normal with the same inverse transpose used by articulated parts.
const turnedProfiles=new Map();
function turnedProfile(bottom,top,sides){
  const key=bottom+'/'+top+'/'+sides;
  const cached=turnedProfiles.get(key);
  if(cached)return cached;
  const positions=[],normals=[],indices=[];
  const low=4*sides,high=low+1;
  for(let i=0;i<sides;i++){
    const angle=i*2*Math.PI/sides,dx=Math.sin(angle),dz=Math.cos(angle),slope=bottom-top;
    const x=bottom*dx,z=bottom*dz,u=top*dx,v=top*dz;
    positions.push(x,-.5,z,u,.5,v,x,-.5,z,u,.5,v);
    normals.push(dx,slope,dz,dx,slope,dz,0,-1,0,0,1,0);
    const a=i*4,b=(i+1)%sides*4;
    indices.push(a,b,b+1,a,b+1,a+1,high,a+3,b+3,low,b+2,a+2);
  }
  positions.push(0,-.5,0,0,.5,0);
  normals.push(0,-1,0,0,1,0);
  const profile={positions,normals,indices};
  if(turnedProfiles.size<256)turnedProfiles.set(key,profile);
  return profile;
}
// Each vertex uploads position, packed RGB + actor transition, packed normal + finish and
// a pair of signed short coordinates in undeformed mesh space.
const stride=6;
const surfaces={plain:0,cloth:1,metal:2,leather:3,skin:4,stone:5,hair:6,faceDetail:7,earth:8,satin:9,jewel:10};
const illustrationFlag=16,combatOccluderFlag=32;
const texturedCoordinates=new WeakMap();
function packedColor(r,g,b){
  return Math.round(r*255)|Math.round(g*255)<<8|Math.round(b*255)<<16;
}
// Lifts a packed RGB toward a warm white for the brief contact flash on struck foes.
// The target can be tinted by the element that struck (fire, frost, lightning).
let flashTarget=[255,250,236];
function flashedColor(packed,k){
  const r=packed&255,g=packed>>8&255,b=packed>>16&255,[tr,tg,tb]=flashTarget;
  return Math.round(r+(tr-r)*k)|Math.round(g+(tg-g)*k)<<8|Math.round(b+(tb-b)*k)<<16;
}
export function setFlashTint(rgb){flashTarget=rgb||[255,250,236]}
function packedCoordinates(rest){
  const existing=texturedCoordinates.get(rest);
  if(existing)return existing;
  const values=new Uint32Array(rest.length/3);
  const quantize=x=>Math.max(-32768,Math.min(32767,Math.round(x*4096)));
  // An oblique projection avoids seam splits and covers the sides of the
  // costume using only two coordinates per vertex.
  for(let i=0;i<rest.length;i+=3){
    const u=quantize(rest[i]+rest[i+2]*.52),v=quantize(rest[i+1]-rest[i+2]*.39);
    values[i/3]=(u&0xffff)|(v&0xffff)<<16;
  }
  texturedCoordinates.set(rest,values);
  return values;
}
function packedNormal(x,y,z,surface){
  const scale=127/(Math.sqrt(x*x+y*y+z*z)||1);
  return (Math.round(x*scale)&255) | (Math.round(y*scale)&255)<<8 |
    (Math.round(z*scale)&255)<<16 | surface<<24;
}
// Adjacent actor meshes often share the same pass. Preserve any gaps left by
// uninked details, transitions, or a different silhouette material.
function addRange(ranges,start,n,player){
  if(!n)return;
  const last=ranges[ranges.length-1];
  if(last&&last.start+last.n===start&&last.player===player)last.n+=n;
  else ranges.push({start,n,player});
}

// Geometry is authored in mostly local groups. Bound consecutive triangles
// once at bake time so coplanar decals keep their original draw order. Keep
// the full buffer for the fixed sun pass: offscreen walls still cast shadows.
const blockVertices=64*3;
function staticBlocks(build){
  const count=build.drawCount;
  if(count<blockVertices*16)return null;
  const length=Math.ceil(count/blockVertices),bounds=new Float32Array(length*6);
  const a=build.a;
  for(let block=0;block<length;block++){
    const start=block*blockVertices*stride,end=Math.min(build.n,start+blockVertices*stride);
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(let i=start;i<end;i+=stride){
      const x=a[i],y=a[i+1],z=a[i+2];
      if(x<x0)x0=x;if(y<y0)y0=y;if(z<z0)z0=z;
      if(x>x1)x1=x;if(y>y1)y1=y;if(z>z1)z1=z;
    }
    const k=block*6;
    bounds[k]=(x0+x1)*.5;bounds[k+1]=(y0+y1)*.5;bounds[k+2]=(z0+z1)*.5;
    bounds[k+3]=(x1-x0)*.5;bounds[k+4]=(y1-y0)*.5;bounds[k+5]=(z1-z0)*.5;
  }
  return {bounds,count,first:new Int32Array(length),sizes:new Int32Array(length)};
}

function visibleBlocks({bounds,count,first,sizes},m,mergeGap){
  // Project each box onto the two orthographic screen axes. A small margin
  // covers floating-point roundoff at the edge of the viewport.
  const ax=Math.abs(m[0]),ay=Math.abs(m[4]),az=Math.abs(m[8]);
  const bx=Math.abs(m[1]),by=Math.abs(m[5]),bz=Math.abs(m[9]);
  let runs=0,end=0;
  for(let i=0;i<bounds.length;i+=6){
    const x=bounds[i],y=bounds[i+1],z=bounds[i+2],w=bounds[i+3],h=bounds[i+4],d=bounds[i+5];
    if(Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])>1.001+ax*w+ay*h+az*d||
       Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])>1.001+bx*w+by*h+bz*d)continue;
    const start=i/6*blockVertices;
    if(!runs||start-end>mergeGap)first[runs++]=start;
    end=Math.min(start+blockVertices,count);
    sizes[runs-1]=end-first[runs-1];
  }
  return runs;
}

export class Builder{
  constructor(){
    this.m=new Float64Array(identity);this.stack=[this.m];this.depth=0;this.n=0;
    this.a=new Float32Array(16384);this.bytes=new Uint32Array(this.a.buffer);
    this.castRanges=[];this.shadows=[];this.silhouettes=[];this.inkRanges=[];this.inkStart=null;this.illustration=0;
    this.indexing=false;this.indexCount=0;this.indices=null;this.combatOccluder=0;this.actorFade=0;
  }
  reserve(need){
    if(need<=this.a.length)return;
    const next=new Float32Array(Math.max(this.a.length*2,need));
    // Copy the packed bytes without decoding them as floats.
    const bytes=new Uint32Array(next.buffer);bytes.set(this.bytes);
    this.a=next;this.bytes=bytes;
  }
  reserveIndices(need){
    if(this.indices?.length>=need)return;
    const next=new Uint32Array(Math.max((this.indices?.length||8192)*2,need));
    if(this.indices)next.set(this.indices);
    this.indices=next;
  }
  get drawCount(){return this.indexing?this.indexCount:this.n/stride}
  reset(indexing=false){
    this.n=0;this.depth=0;this.m=this.stack[0];this.m.set(identity);this.castRanges.length=0;this.shadows.length=0;
    this.inkRanges.length=0;this.inkStart=null;this.silhouettes.length=0;this.illustration=0;this.combatOccluder=0;this.actorFade=0;this.flash=0;
    this.indexing=indexing;this.indexCount=0;
  }
  markCombatOccluder(active){this.combatOccluder=active?combatOccluderFlag:0;}
  // The separate label batch reuses the high byte for uniform glyph
  // coverage. Actor transitions only run in the world pass.
  labelOpacity(alpha){this.actorFade=Math.round(255*alpha)<<24;}
  actorTransition(kind,progress,draw){
    const previous=this.actorFade,p=Math.max(0,Math.min(1,progress));
    this.actorFade=(kind==='purify'?128+Math.round(127*p):1+Math.round(126*p))<<24;
    try{return draw()}finally{this.actorFade=previous;}
  }
  silhouette(player,draw){
    const start=this.drawCount;draw();
    addRange(this.silhouettes,start,this.drawCount-start,player);
  }
  finishInkRange(){
    addRange(this.inkRanges,this.inkStart,this.drawCount-this.inkStart);
  }
  ink(draw){
    if(this.noInk||this.inkStart!==null)return draw();
    const start=this.inkStart=this.drawCount;
    try{return draw()}finally{
      if(!this.actorFade)addRange(this.castRanges,start,this.drawCount-start);
      this.finishInkRange();
      this.inkStart=null;
    }
  }
  unink(draw){
    if(this.noInk||this.inkStart===null)return draw();
    this.finishInkRange();this.inkStart=null;
    try{return draw()}finally{this.inkStart=this.drawCount}
  }
  illustrated(draw){
    const previous=this.illustration;
    this.illustration=illustrationFlag;
    try{return draw()}finally{this.illustration=previous}
  }
  contactShadow(x,z,rx,rz,angle=0,strength=.48){
    this.shadows.push({x,z,rx,rz,angle,strength});
  }
  shadowPatch(x,z,rx,rz,angle,strength){
    this.reserve(this.n+shadowCorners.length*stride);
    const cosine=Math.cos(angle),sine=Math.sin(angle),out=this.a;
    let k=this.n;
    // The shadow pass uses the color channels for local ellipse coordinates.
    for(const [u,v] of shadowCorners){
      out[k++]=x+u*rx*cosine+v*rz*sine;
      out[k++]=.104;
      out[k++]=z+v*rz*cosine-u*rx*sine;
      this.bytes[k++]=packedColor(u*.5+.5,v*.5+.5,strength);
      this.bytes[k++]=0;
      this.bytes[k++]=0;
    }
    this.n=k;
  }
  push(){
    const next=this.stack[++this.depth]??(this.stack[this.depth]=new Float64Array(12));
    next.set(this.m);this.m=next;
  }
  pop(){if(this.depth)this.m=this.stack[--this.depth];else this.m.set(identity)}
  translate(x,y,z){const m=this.m;for(let i=0;i<3;i++)m[9+i]+=m[i]*x+m[i+3]*y+m[i+6]*z}
  scale(x,y,z){for(let i=0;i<3;i++){this.m[i]*=x;this.m[i+3]*=y;this.m[i+6]*=z}}
  rotate(a,b,t){const m=this.m,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<3;j++){const x=m[a+j],y=m[b+j];m[a+j]=x*c+y*s;m[b+j]=y*c-x*s}}
  rotateX(t){this.rotate(3,6,t)}rotateY(t){this.rotate(6,0,t)}rotateZ(t){this.rotate(0,3,t)}
  worldPoint(x,y,z){
    const m=this.m;
    return [m[0]*x+m[3]*y+m[6]*z+m[9],m[1]*x+m[4]*y+m[7]*z+m[10],m[2]*x+m[5]*y+m[8]*z+m[11]];
  }
  emit(p,x,y,z,sx,sy,sz,color){
    this.reserve(this.n+p.length*stride);
    const m=this.m,base=packedColor(...rgb(color)),col=(this.flash>0?flashedColor(base,this.flash):base)|this.actorFade,a=this.a;
    if(this.indexing){
      const first=this.n/stride;
      const end=this.indexCount+p.length;
      this.reserveIndices(end);
      for(let i=0;i<p.length;i++)this.indices[this.indexCount++]=first+i;
    }
    let k=this.n;
    for(let i=0;i<p.length;i+=3){
      const first=k;
      for(let j=0;j<3;j++){
        const v=p[i+j],u=x+v[0]*sx,w=y+v[1]*sy,t=z+v[2]*sz;
        a[k]=m[0]*u+m[3]*w+m[6]*t+m[9];
        a[k+1]=m[1]*u+m[4]*w+m[7]*t+m[10];
        a[k+2]=m[2]*u+m[5]*w+m[8]*t+m[11];
        this.bytes[k+3]=col;this.bytes[k+5]=0;
        k+=stride;
      }
      const u=first+stride,v=u+stride;
      const ux=a[u]-a[first],uy=a[u+1]-a[first+1],uz=a[u+2]-a[first+2];
      const vx=a[v]-a[first],vy=a[v+1]-a[first+1],vz=a[v+2]-a[first+2];
      const normal=packedNormal(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx,this.illustration|this.combatOccluder);
      this.bytes[first+4]=normal;this.bytes[u+4]=normal;this.bytes[v+4]=normal;
    }
    this.n=k;
  }
  mesh(positions,normals,indices,color,material='cloth',restPositions=positions){
    this.reserve(this.n+(this.indexing?positions.length/3:indices.length)*stride);
    const m=this.m,vertexPaint=color instanceof Uint32Array;
    const flash=this.flash,solid=vertexPaint?0:packedColor(...rgb(color)),col=flash>0&&!vertexPaint?flashedColor(solid,flash):solid,surface=surfaces[material]??surfaces.cloth,fade=this.actorFade;
    const textured=(surface>=surfaces.cloth&&surface<=surfaces.leather)||surface===surfaces.hair||surface===surfaces.satin;
    const coordinates=textured?packedCoordinates(restPositions):null;
    const finish=surface|this.illustration|this.combatOccluder;
    // Cofactor columns transform perpendiculars correctly through nested
    // rotations and nonuniform scales, including the articulated limbs.
    const cx=cross([m[3],m[4],m[5]],[m[6],m[7],m[8]]);
    const cy=cross([m[6],m[7],m[8]],[m[0],m[1],m[2]]);
    const cz=cross([m[0],m[1],m[2]],[m[3],m[4],m[5]]);
    const sign=m[0]*cx[0]+m[1]*cx[1]+m[2]*cx[2]<0?-1:1;
    const count=positions.length/3,need=count*stride;
    if(!this.indexing&&(!this.meshScratch||this.meshScratch.length<need)){
      this.meshScratch=new Float32Array(need);
      this.meshBytes=new Uint32Array(this.meshScratch.buffer);
    }
    const vertices=this.indexing?this.a:this.meshScratch,bytes=this.indexing?this.bytes:this.meshBytes;
    // The hottest loop of a frame: every figure passes through it, so read the
    // matrix once and write whole vertices without helper calls.
    const m0=m[0],m1=m[1],m2=m[2],m3=m[3],m4=m[4],m5=m[5],m6=m[6],m7=m[7],m8=m[8],m9=m[9],m10=m[10],m11=m[11];
    const ax=sign*cx[0],ay=sign*cx[1],az=sign*cx[2],bx=sign*cy[0],by=sign*cy[1],bz=sign*cy[2],dx=sign*cz[0],dy=sign*cz[1],dz=sign*cz[2];
    const high=finish<<24,plain=(col|fade)>>>0,values=positions.length;
    for(let i=0,j=0,start=this.indexing?this.n:0;i<values;i+=3,j++,start+=stride){
      const x=positions[i],y=positions[i+1],z=positions[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2];
      vertices[start]=m0*x+m3*y+m6*z+m9;
      vertices[start+1]=m1*x+m4*y+m7*z+m10;
      vertices[start+2]=m2*x+m5*y+m8*z+m11;
      const px=ax*nx+bx*ny+dx*nz,py=ay*nx+by*ny+dy*nz,pz=az*nx+bz*ny+dz*nz;
      const scale=127/(Math.sqrt(px*px+py*py+pz*pz)||1);
      bytes[start+3]=vertexPaint?(flash>0?flashedColor(color[j],flash):color[j])|fade:plain;
      bytes[start+4]=(Math.round(px*scale)&255)|(Math.round(py*scale)&255)<<8|(Math.round(pz*scale)&255)<<16|high;
      bytes[start+5]=coordinates===null?0:coordinates[j];
    }
    if(this.indexing){
      const first=this.n/stride;
      this.reserveIndices(this.indexCount+indices.length);
      const out=this.indices,length=indices.length;
      for(let i=0,k=this.indexCount;i<length;i++,k++)out[k]=first+indices[i];
      this.indexCount+=length;
      this.n+=need;
      return;
    }
    let cursor=this.n;
    for(const vertex of indices){
      const start=vertex*stride;
      for(let field=0;field<stride;field++)this.bytes[cursor++]=bytes[start+field];
    }
    this.n=cursor;
  }
  box(x,y,z,w,h,d,c){this.emit(cube,x,y,z,w,h,d,c)}
  ball(x,y,z,rx,ry,rz,c){
    this.push();this.translate(x,y,z);this.scale(rx,ry,rz);
    this.mesh(globe.vertices,globe.vertices,globe.indices,c);
    this.pop();
  }
  taper(x,y,z,b,t,h,c,n=8){
    if(!this.illustration||n<8||b<=0||t<=0)return this.emit(frustum(b,t,n),x,y,z,1,h,1,c);
    const shape=turnedProfile(b,t,n);
    this.push();this.translate(x,y,z);this.scale(1,h,1);
    this.mesh(shape.positions,shape.normals,shape.indices,c,'plain');
    this.pop();
  }
  tri(p,c){const v=Array.isArray(p[0])?p:[[p[0],p[1],p[2]],[p[3],p[4],p[5]],[p[6],p[7],p[8]]];this.emit(v,0,0,0,1,1,1,c)}
  beam(x,y,z,a,b,c,r,col){const dx=a-x,dy=b-y,dz=c-z,l=Math.hypot(dx,dy,dz);if(!l)return;this.push();this.translate((x+a)/2,(y+b)/2,(z+c)/2);this.rotateY(Math.atan2(dx,dz));this.rotateX(Math.atan2(Math.hypot(dx,dz),dy));this.taper(0,0,0,r,r,l,col,6);this.pop()}
}
const shockLightLimit=5;
function projectShadows(builder,blobs){
  for(const {x,z,rx,rz,angle,strength} of blobs){
    // A wide penumbra trails away from the key light. An inner shadow holds
    // the feet to the floor when the camera zooms in.
    const reach=Math.max(rx,rz);
    builder.shadowPatch(x+reach*.31,z-reach*.17,rx*1.50,rz*1.32,angle,strength*.34);
    builder.shadowPatch(x,z,rx*.89,rz*.86,angle,strength);
  }
}
function compile(gl,vertex,fragment,attributes){
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  attributes.forEach((name,i)=>gl.bindAttribLocation(program,i,name));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  return program;
}
// Sprites, the bloom chain and the full-screen composite. Everything here
// draws after the opaque frame and never writes depth.
function createFxPipeline(gl){
  let enabledAttributes=4;
  function attributes(n){
    for(let i=enabledAttributes;i<n;i++)gl.enableVertexAttribArray(i);
    for(let i=n;i<enabledAttributes;i++)gl.disableVertexAttribArray(i);
    enabledAttributes=n;
  }
  const spriteProgram=compile(gl,`attribute vec3 aPos;attribute vec2 aUv;attribute vec4 aCol;
uniform mat4 view;varying vec2 uv;varying vec4 col;
void main(){gl_Position=view*vec4(aPos,1.);uv=aUv;col=aCol;}`,`precision mediump float;
uniform sampler2D atlas;uniform float glowPass,overlap;varying vec2 uv;varying vec4 col;
void main(){
  vec4 t=texture2D(atlas,uv);
  vec3 c=col.rgb*2.;
  float peak=max(c.r,max(c.g,c.b));
  vec3 rgb=c*t.r+t.g*peak*vec3(.8,.76,.69);
  float a=col.a*t.b;
  // Painted sprites (smoke, debris) darken the frame but add nothing to the glow.
  if(glowPass>.5){rgb*=.5*(1.-step(.002,col.a));a=0.;}
  else if(overlap>0. && col.a<.002){
    // Only combat light uses soft coverage. Several simultaneous hits
    // keep their hue instead of adding up to an opaque white disc.
    float intensity=max(rgb.r,max(rgb.g,rgb.b));
    rgb/=1.+overlap*(.3+.6*intensity);
    a=overlap*.88*max(rgb.r,max(rgb.g,rgb.b));
  }
  gl_FragColor=vec4(rgb,a);
}`,['aPos','aUv','aCol']);
  const spriteView=gl.getUniformLocation(spriteProgram,'view'),glowPass=gl.getUniformLocation(spriteProgram,'glowPass');
  const coverage=gl.getUniformLocation(spriteProgram,'overlap');
  const atlasUniform=gl.getUniformLocation(spriteProgram,'atlas');
  const quadVertex=`attribute vec2 aPos;varying vec2 uv;void main(){uv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;
  const blurProgram=compile(gl,quadVertex,`precision mediump float;
uniform sampler2D src;uniform vec2 dir;varying vec2 uv;
void main(){
  vec4 c=texture2D(src,uv)*.227027;
  c+=(texture2D(src,uv+dir*1.384615)+texture2D(src,uv-dir*1.384615))*.316216;
  c+=(texture2D(src,uv+dir*3.230769)+texture2D(src,uv-dir*3.230769))*.070270;
  gl_FragColor=c;
}`,['aPos']);
  const blurSource=gl.getUniformLocation(blurProgram,'src'),blurDir=gl.getUniformLocation(blurProgram,'dir');
  const compositeProgram=compile(gl,quadVertex,`precision mediump float;
uniform sampler2D near,far;uniform vec2 gain;uniform vec4 flash;varying vec2 uv;
void main(){
  vec3 c=texture2D(near,uv).rgb*gain.x+texture2D(far,uv).rgb*gain.y;
  vec2 q=uv-.5;float edge=smoothstep(.12,.62,dot(q,q)*2.2);
  c+=flash.rgb*flash.a*(.35+.65*edge);
  gl_FragColor=vec4(c,1.);
}`,['aPos']);
  const nearUniform=gl.getUniformLocation(compositeProgram,'near'),farUniform=gl.getUniformLocation(compositeProgram,'far');
  const gainUniform=gl.getUniformLocation(compositeProgram,'gain'),flashUniform=gl.getUniformLocation(compositeProgram,'flash');

  const atlas=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,atlas);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,ATLAS_SIZE,ATLAS_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,paintAtlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);

  const batch=new SpriteBatch(7000);
  const spriteBuf=gl.createBuffer(),indexBuf=gl.createBuffer();
  const indices=new Uint16Array(batch.limit*6);
  for(let i=0;i<batch.limit;i++){const v=i*4,k=i*6;indices.set([v,v+1,v+2,v,v+2,v+3],k)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const screen=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);

  function bindSprites(){
    gl.bindBuffer(gl.ARRAY_BUFFER,spriteBuf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuf);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12);
    gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,20);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(atlasUniform,0);
  }
  function sprites(view,right,up,forward,paintSprites,overlap=0){
    batch.reset();batch.setCamera(right,up,forward);paintSprites(batch);
    if(!batch.n)return 0;
    gl.useProgram(spriteProgram);attributes(3);
    gl.bindBuffer(gl.ARRAY_BUFFER,spriteBuf);
    gl.bufferData(gl.ARRAY_BUFFER,batch.data.subarray(0,batch.n*24),gl.DYNAMIC_DRAW);
    bindSprites();gl.uniformMatrix4fv(spriteView,false,view);gl.uniform1f(glowPass,0);gl.uniform1f(coverage,overlap);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    gl.drawElements(gl.TRIANGLES,batch.n*6,gl.UNSIGNED_SHORT,0);
    gl.depthMask(true);gl.disable(gl.BLEND);
    return batch.n;
  }
  function glowSprites(n){
    gl.useProgram(spriteProgram);attributes(3);bindSprites();gl.uniform1f(glowPass,1);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);
  }
  let targets=null;
  function target(w,h){
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    return {tex,fb,w,h};
  }
  function ensureTargets(cw,ch){
    const w=Math.max(8,Math.ceil(cw/4)),h=Math.max(8,Math.ceil(ch/4));
    if(targets&&targets.key===w+'x'+h)return targets;
    if(targets)for(const t of targets.list){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb)}
    const fw=Math.max(4,Math.ceil(w/2)),fh=Math.max(4,Math.ceil(h/2));
    const list=[target(w,h),target(w,h),target(fw,fh),target(fw,fh)];
    targets={key:w+'x'+h,list,near:list[0],nearSwap:list[1],far:list[2],farSwap:list[3]};
    return targets;
  }
  function beginGlow(cw,ch){
    const t=ensureTargets(cw,ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER,t.near.fb);gl.viewport(0,0,t.near.w,t.near.h);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  }
  function pass(to,from,dx,dy){
    gl.bindFramebuffer(gl.FRAMEBUFFER,to.fb);gl.viewport(0,0,to.w,to.h);
    gl.bindTexture(gl.TEXTURE_2D,from.tex);gl.uniform2f(blurDir,dx/from.w,dy/from.h);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function finishGlow(cw,ch,strength,flash,overlap){
    const t=targets;
    gl.disable(gl.BLEND);
    gl.useProgram(blurProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER,screen);attributes(1);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(blurSource,0);
    pass(t.nearSwap,t.near,1,0);pass(t.near,t.nearSwap,0,1);
    pass(t.far,t.near,1.6,0);pass(t.farSwap,t.far,0,1.4);pass(t.far,t.farSwap,1.4,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);
    gl.useProgram(compositeProgram);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t.far.tex);gl.uniform1i(farUniform,1);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.near.tex);gl.uniform1i(nearUniform,0);
    const k=typeof strength==='number'?strength:1;
    gl.uniform2f(gainUniform,(.7-.06*overlap)*k,(.62-.07*overlap)*k);
    const f=flash||[0,0,0,0];gl.uniform4f(flashUniform,f[0]||0,f[1]||0,f[2]||0,f[3]||0);
    gl.enable(gl.BLEND);gl.blendFunc(overlap>0?gl.ONE_MINUS_DST_COLOR:gl.ONE,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
  }
  return {attributes,sprites,glowSprites,beginGlow,finishGlow};
}
function createCostumeSurface(gl){
  const size=64,tau=2*Math.PI;
  const pixels=new Uint8Array(size*size*4);
  for(let row=0;row<size;row++)for(let column=0;column<size;column++){
    const u=(column+.5)/size,v=(row+.5)/size;
    const warp=u*19+.154*Math.sin((u+v*2)*tau);
    const weft=v*23+.166*Math.sin((v-u*3)*tau);
    const ribA=Math.cos(warp*tau),ribB=Math.cos(weft*tau);
    const alternate=(Math.floor(warp)+Math.floor(weft))%2===0;
    const thread=alternate?ribA*.132+ribB*.061:ribA*.065+ribB*.115;
    const dye=Math.sin((u*2+v)*tau)*Math.cos((v*3-u)*tau);
    const pore=Math.sin((u*9+v*11)*tau)*Math.sin((v*17-u*13)*tau);
    const brushing=Math.sin((v*21+.18*Math.sin(u*tau))*tau);
    const i=(row*size+column)*4;
    pixels[i]=Math.round(255*(.5+thread+.085*dye));
    pixels[i+1]=Math.round(255*(.5+.16*dye+.115*pore));
    pixels[i+2]=Math.round(255*(.5+.17*brushing+.08*dye));
    // Fine strand grain in the unused channel of the same mipmapped tile.
    const wave=Math.sin((v+.07*Math.sin(u*tau))*tau);
    const fibre=Math.sin((u*15+wave*.59)*tau)+.54*Math.cos((u*9+v+wave*.37)*tau);
    pixels[i+3]=Math.round(255*(.5+.246*fibre+.076*dye));
  }
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
}

let stoneSurfaceImage;
function createStoneSurface(gl){
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  if(!stoneSurfaceImage){
    stoneSurfaceImage=new Image();
    stoneSurfaceImage.src=globalThis.WAO_MATERIALS?.stone||new URL('./assets/materials/stone-surface.webp',import.meta.url).href;
  }
  let ready=false;
  return ()=>{
    if(!ready&&stoneSurfaceImage.naturalWidth){
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stoneSurfaceImage);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);ready=true;
    }
    return ready;
  };
}

// Heights along the sunlight ray. The unchanging architecture is captured
// just once per room, with a smaller tile following the fight on fast devices.
// Two 16-bit moments in RGBA8 keep the edges filterable on WebGL 1 without
// relying on depth-texture, floating point or texture-LOD extensions.
function createSunAtlas(gl,main,fx){
  const cast=compile(gl,`attribute vec3 aPos;
uniform vec3 sunlight;
uniform vec4 tile;
varying highp float height;
void main(){
  vec2 base=aPos.xz-aPos.y*sunlight.xz/sunlight.y;
  height=clamp(aPos.y/16.,0.,1.);
  gl_Position=vec4((base-tile.xy)*tile.z*2.,.96-height*1.92,1.);
}`,`precision highp float;
varying float height;
void main(){
  vec2 x=vec2(height,height*height)*255.;
  gl_FragColor=vec4(floor(x)/255.,fract(x));
}`,['aPos']);
  const light=gl.getUniformLocation(cast,'sunlight'),box=gl.getUniformLocation(cast,'tile');
  function page(name,unit,index,size){
    const map=gl.getUniformLocation(main,name+'Sun'),area=gl.getUniformLocation(main,name+'Box');
    // All samplers need complete textures even if their branch is skipped.
    gl.uniform1i(map,3);
    return {map,area,unit,index,size,active:false,ready:false};
  }
  const fixed=page('fixed',gl.TEXTURE4,4,1024),moving=page('moving',gl.TEXTURE5,5,512);
  function allocate(p){
    // No atlas is allocated by UI thumbnails, the workshop or portrait views.
    if(p.tried)return p.ready;
    p.tried=true;
    if(typeof gl.createRenderbuffer!=='function'||!gl.checkFramebufferStatus)return false;
    const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),tex=gl.createTexture(),s=p.size;
    if(!fb||!depth||!tex){
      if(fb)gl.deleteFramebuffer(fb);
      if(depth)gl.deleteRenderbuffer(depth);
      if(tex)gl.deleteTexture(tex);
      return false;
    }
    gl.activeTexture(p.unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,s,s,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,s,s);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!ok){
      gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.deleteTexture(tex);return false;
    }
    p.fb=fb;p.ready=true;gl.uniform1i(p.map,p.index);
    return true;
  }
  function capture(p,sun,x,z,extent,buf,paint){
    const tile=extent/p.size;
    x=Math.round(x/tile)*tile;z=Math.round(z/tile)*tile;
    gl.uniform4f(p.area,x,z,1/extent,1/p.size);
    gl.useProgram(cast);fx.attributes(1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,p.fb);gl.viewport(0,0,p.size,p.size);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(light,...sun);gl.uniform4f(box,x,z,1/extent,1/p.size);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride*4,0);
    paint();
    p.active=true;
  }
  function pause(p){
    if(!p.active)return;
    gl.uniform4f(p.area,0,0,0,0);p.active=false;
  }
  return function prepare(cam,sun,changed,staticBuf,staticCount,liveBuf,actors,drawLive,cw,ch,castTail){
    const outdoors=cam.outdoors,scene=cam.setting>.5;
    const quality=cam.pixelScale??1;
    const walls=scene&&staticCount&&allocate(fixed);
    // During a crowd burst or on a reduced pixel budget, only priority figures
    // cast long shadows. Every actor still gets its soft foot contact patch.
    const ranges=actors.drawCount<=160000&&quality>.95?actors.castRanges:actors.silhouettes;
    const figures=walls&&quality>=.86&&ranges.length&&allocate(moving);
    if(!walls)pause(fixed);
    if(!figures)pause(moving);
    let rendered=false;
    if(walls&&(changed||!fixed.active||fixed.sun!==sun)){
      capture(fixed,sun,0,0,outdoors?60:44,staticBuf,()=>{gl.drawArrays(gl.TRIANGLES,0,staticCount);castTail?.()});
      fixed.sun=sun;rendered=true;
      gl.useProgram(main);
    }
    if(figures){
      const extent=Math.max(16,Math.ceil((cam.size||13)*Math.max(2,1.43*cw/ch)));
      capture(moving,sun,cam.x||0,cam.z||0,extent,liveBuf,()=>{
        for(const {start,n} of ranges)if(n)drawLive(start,n);
      });
      rendered=true;
    }
    if(rendered){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);
      gl.useProgram(main);fx.attributes(4);
    }
  };
}

// A small seamless transmission plate for the overhead glass and orchard.
// R is the lattice of a three-light window, G its glass colour, B leaf gaps
// and A diffuse cloud cover. Mip maps soften the shafts on distant planes.
let glassPixels;
function glassPlate(){
  if(glassPixels)return glassPixels;
  const n=256,data=glassPixels=new Uint8Array(n*n*4),fog=new Float32Array(n*n);
  const soft=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  let seed=2357;
  for(let k=4;k<=128;k*=2){
    const a=new Float32Array(k*k);
    for(let i=0;i<a.length;i++)a[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5;
    for(let j=0;j<n;j++){
      const v=j*k/n,y=Math.floor(v),fy=soft(v-y),t=y*k,b=((y+1)%k)*k,w=Math.sqrt(4/k);
      for(let i=0;i<n;i++){
        const u=i*k/n,x=Math.floor(u),fx=soft(u-x),r=(x+1)%k;
        fog[i+j*n]+=w*((1-fy)*(a[t+x]*(1-fx)+a[t+r]*fx)+fy*(a[b+x]*(1-fx)+a[b+r]*fx));
      }
    }
    if(k===8)for(let i=0;i<fog.length;i++)data[i*4+3]=Math.round(255*soft(.5+fog[i]));
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=i+j*n,u=(i+.5)/n-.5,v=(j+.5)/n-.5,x=Math.abs(u),y=v+.06;
    const lane=Math.round(6*x),z=Math.abs(x-lane/6),h=y-lane*.091;
    const crown=soft((.16-Math.hypot(.086+z,Math.min(0,h)))*51);
    const bar=soft((.071-z)*63);
    const lozenge=Math.abs((z*6+h*8+12)%1-.5),cross=Math.abs((z*6-h*8+12)%1-.5);
    const opening=lane<=1?crown*bar*soft((.435-v)*16):0;
    const arch=Math.hypot(x,y+.254),petals=Math.hypot(Math.abs(x-Math.abs(y+.254))-.046,Math.min(x,Math.abs(y+.254))-.014);
    const disk=soft((.108-arch)*82)*(.53+.47*soft((.03-petals)*122));
    const lead=.67+.33*soft((Math.min(lozenge,cross)-.007)*16);
    const row=Math.floor(h*8),tint=(row+lane*2+18)%3;
    data[p*4]=Math.round(255*Math.max(opening*lead,disk));
    data[p*4+1]=Math.round(255*(disk>.03?.18:tint===0?.29:tint===1?.87:.62));
    data[p*4+2]=Math.round(255*soft(.45+fog[p]*1.85));
  }
  return data;
}
const glassTints={
  village:[1.,.88,.58,.11],neutral:[1.,.87,.62,.03],ephesus:[1.,.78,.47,.08],
  smyrna:[1.,.90,.66,-.12],pergamum:[1.,.66,.45,.14],thyatira:[1.,.72,.62,-.09],
  sardis:[1.,.95,.56,.10],philadelphia:[1.,.81,.43,-.19],laodicea:[.96,1.,.74,.15],
  inner:[.90,.90,.98,-.03],babylon:[1.,.52,.30,.16],spirit:[1.,.95,.86,.04]
};
function createDaylight(gl,program){
  const plate=gl.getUniformLocation(program,'daylight');
  const tint=gl.getUniformLocation(program,'skylightTint');
  const detail=gl.getUniformLocation(program,'fullLight');
  let loaded=false;
  gl.uniform1i(plate,3);
  return (cam,region)=>{
    if(!(cam.setting>.5))return;
    gl.uniform1i(detail,(cam.pixelScale??1)>.84?1:0);
    if(!loaded){
      const texture=gl.createTexture();
      if(!texture)return;
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,glassPlate());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(plate,6);loaded=true;
    }
    const glass=cam.outdoors?glassTints.village:cam.corruption===1?glassTints.babylon:cam.corruption===2?[.74,.48,1.,-.16]:
      Object.hasOwn(glassTints,region)?glassTints[region]:glassTints.neutral;
    gl.uniform4f(tint,...glass);
  };
}

export function createRenderer(canvas){
  const viewSize=watchSize(canvas);
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('3D 그래픽을 시작하지 못했습니다. WebGL을 지원하는 브라우저에서 열어 주세요.');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,`attribute vec3 aPos;
attribute vec4 aColor,aNormal;
attribute vec2 aGrain;
uniform mat4 view;
uniform float inkWidth;
varying vec3 color,world;
varying vec4 surface;
varying vec2 ndc,grainUV;
varying float actorFade;
void main(){
  float packedFinish=mod(floor(aNormal.w*127.+.5),${combatOccluderFlag}.);
  bool paintedActor=packedFinish>${illustrationFlag-.5};
  bool paintedSkin=abs(packedFinish-${illustrationFlag+surfaces.skin}.)<.5;
  float outline=inkWidth*(paintedSkin?.49:paintedActor?.72:1.);
  gl_Position=view*vec4(aPos+aNormal.xyz*outline,1.);
  ndc=gl_Position.xy;color=aColor.rgb;actorFade=aColor.a;world=aPos;surface=aNormal;grainUV=aGrain/4096.;
}`],[gl.FRAGMENT_SHADER,`precision highp float;
varying vec3 color,world; varying vec4 surface; varying vec2 ndc,grainUV;
varying float actorFade;
uniform float material,setting,seconds,pavement,outdoor,airy;
uniform sampler2D stoneSurface,costumeSurface;
uniform bool stoneReady;
uniform vec2 follow;
uniform vec3 eye,specDirection,keyDirection,sceneFill,sceneHaze;
uniform vec4 effectLamp[${shockLightLimit}];
uniform vec4 effectColor[${shockLightLimit}];
uniform int effectCount;
uniform vec3 ghostTint;
uniform float ghostAlpha,glowScale;
uniform vec4 lamps[8];
uniform float lampPower[8];
uniform int lampCount;
uniform vec3 coverActor[4];
uniform int coverCount;
uniform sampler2D fixedSun,movingSun;
uniform vec4 fixedBox,movingBox;
uniform vec4 skylightTint;
uniform sampler2D daylight;
uniform bool fullLight;
// Variance near edges acts as fractional coverage. Bias increases on faces
// nearly parallel to the light. A shadow below a raised bridge stays below it.
float occluded(vec4 texel,float receiver){
  vec2 moment=texel.xy+texel.zw/255.;
  float gap=max(0.,moment.x-receiver);
  float variance=max(0.,moment.y-moment.x*moment.x);
  return gap*gap/(gap*gap+variance+.000018);
}
float staticShade(vec2 q,float y,float facing){
  vec2 uv=(q-fixedBox.xy)*fixedBox.z+.5;
  float bias=.008+.009*(1.-facing);
  float height=max(0.,y)*.0625+bias;
  if(!fullLight)return occluded(texture2D(fixedSun,uv),height);
  vec2 d=vec2(.55,.27)*fixedBox.w;
  vec4 s=texture2D(fixedSun,uv+d)+texture2D(fixedSun,uv-d)
    +texture2D(fixedSun,uv+vec2(d.y,-d.x))+texture2D(fixedSun,uv+vec2(-d.y,d.x));
  return occluded(s*.25,height);
}
float actorShade(vec2 q,float y){
  vec2 uv=(q-movingBox.xy)*movingBox.z+.5;
  vec2 rim=abs(uv-.5);
  vec2 off=vec2(.42,.27)*movingBox.w;
  vec4 s=texture2D(movingSun,uv+off)+texture2D(movingSun,uv-off);
  return occluded(s*.5,max(0.,y)*.0625+.0025)*(1.-smoothstep(.43,.49,max(rim.x,rim.y)));
}

float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// A continuous wash through warm key light, cool half-tones and reflected
// sky. The edges retain their local pigment even in the darker districts.
vec3 illustratedLight(vec3 n,float facing,float grazing,float finish,vec4 grain){
  float sky=.5+.5*n.y;
  float front=clamp(dot(n,eye),0.,1.);
  float tone=facing*.83+n.y*.14+front*.12;
  vec3 shade=color*vec3(.46,.485,.625)+vec3(.014,.014,.026);
  vec3 middle=color*vec3(.79,.794,.836);
  vec3 light=color*vec3(1.129,1.077,1.005)+vec3(.017,.012,.008);
  vec3 paint=mix(shade,middle,smoothstep(-.85,.22,tone));
  paint=mix(paint,light,smoothstep(-.07,1.05,tone));
  float shine=max(0.,dot(n,specDirection));
  float lobe=shine*shine;
  lobe*=lobe;
  float peak=lobe*lobe;
  peak*=peak;
  float edge=grazing*(.18+.82*max(0.,dot(n,vec3(.73,.48,-.48))));
  vec3 skylight=vec3(.109,.165,.204)*edge;
  paint+=skylight+color*vec3(.050,.032,.023)*(1.-sky);
  if(finish==${surfaces.metal}.){
    // The soft horizon rolls across curved plates as the actor turns.
    float reflectedY=2.*front*n.y-eye.y;
    float band=1.-smoothstep(.02,.24,abs(reflectedY-.19));
    float skyBand=smoothstep(-.13,.49,reflectedY);
    vec3 tint=.19+.81*sqrt(color);
    paint*=.73+.27*skyBand+.082*grain.b;
    paint+=tint*(vec3(.104,.13,.159)*skyBand+vec3(.18,.14,.095)*band);
    // A flat blade must not light up all at once: brushed grain breaks the glare.
    paint+=tint*((.075*lobe+.20*peak+.17*peak*peak)*clamp(1.+1.9*grain.b,.35,1.7)+.22*edge);
  }else if(finish==${surfaces.hair}.){
    // A broken ribbon of light on the locks, anchored to the rest mesh.
    float flow=grain.a;
    float band=1.-smoothstep(.012,.205,abs(n.y-.71*specDirection.y-.07+flow*.12));
    vec3 tint=vec3(.99,.778,.65)*(.55+.45*color);
    paint*=.97+.154*flow;
    paint+=tint*((.052+.14*band)*lobe+.038*peak)*(.94+.56*flow)+skylight*.46;
  }else if(finish==${surfaces.leather}.){
    paint*=1.+grain.g*.28;
    paint+=vec3(.94,.76,.6)*((.044*lobe+.068*peak)*(1.-grain.g)+.046*edge);
  }else if(finish==${surfaces.satin}.){
    paint*=1.+grain.r*.105;
    paint+=(.38+.62*color)*(.104*lobe+.157*peak+.148*grazing)*(.97+.36*grain.b);
  }else if(finish==${surfaces.cloth}.){
    paint*=1.+grain.r*.164;
    paint+=color*(.022*lobe+.091*grazing)*(.55+.45*sky);
  }
  return paint;
}
vec3 complexionLight(vec3 n,float facing,float grazing){
  // Soft wrap for the cheeks, warm scattering at the terminator and a
  // small, diffuse catchlight. Keep the painted lips and eyes separate.
  float front=clamp(dot(n,eye),0.,1.);
  float tone=smoothstep(-.75,.98,.76*facing+.23*front+.085*n.y);
  vec3 shade=color*vec3(.665,.561,.641)+vec3(.028,.021,.039);
  vec3 light=color*vec3(1.092,1.055,.993)+vec3(.024,.016,.013);
  float glow=1.-smoothstep(.01,.56,abs(facing+.075));
  float reflection=max(0.,dot(n,specDirection));
  reflection*=reflection;
  reflection*=reflection;
  reflection*=reflection;
  vec3 paint=mix(shade,light,tone)+color*vec3(.069,.022,.014)*glow;
  paint+=vec3(.060,.048,.039)*reflection*reflection;
  return paint+grazing*mix(vec3(.067,.067,.111),vec3(.13,.082,.045),tone);
}
void main(){
  if(material>8.5){gl_FragColor=vec4(color,actorFade);return;}
  if(material>7.5){
    vec3 gn=surface.xyz*inversesqrt(max(.0001,dot(surface.xyz,surface.xyz)));
    float rim=1.-clamp(dot(gn,eye),0.,1.);
    gl_FragColor=vec4(ghostTint*ghostAlpha*glowScale*(.07+.16*rim+.72*rim*rim*rim),1.);return;
  }
  float phaseByte=floor(actorFade*255.+.5), phase=0., edge=0.;
  bool purifying=phaseByte>=128.;
  if(phaseByte>0.){
    // The break-up stays on the world geometry. A little screen dither keeps
    // the edge legible even when a whole costume is only a handful of pixels.
    phase=purifying?(phaseByte-128.)/127.:(phaseByte-1.)/126.;
    float grit=.76*noise(world.xz*8.+vec2(world.y*7.9,-world.y*4.3))+.24*hash(floor(gl_FragCoord.xy));
    float height=clamp(world.y*.15,0.,.24);
    float veil=purifying?1.10-phase*1.43+height:phase*1.37-height;
    if(grit>veil)discard;
    edge=1.-smoothstep(.012,.133,veil-grit);
  }
  if(airy>.5&&world.y<-1.15){
    // The hill under a court sinks into the mist of the lower town. The sky
    // pass then fills whatever was let go here.
    float sunk=1.-smoothstep(-2.75,-1.15,world.y);
    float bank=.94*noise(world.xz*.42+vec2(seconds*.035,-seconds*.021))+.06*hash(floor(gl_FragCoord.xy));
    if(bank<sunk*1.12-.06)discard;
  }
  if(material>6.5){gl_FragColor=vec4(.93,.61,.41,.22);return;}
  if(material>5.5){gl_FragColor=vec4(.48,.80,.86,.26);return;}
  if(material>4.5){gl_FragColor=vec4(color,.23);return;}
  float packedFinish=floor(surface.w*127.+.5);
  if(packedFinish>=${combatOccluderFlag}.){
    float cover=0.;
    for(int i=0;i<4;i++){
      if(i>=coverCount)break;
      vec3 offset=world-coverActor[i];
      float forward=dot(offset,eye);
      float distanceSquared=dot(offset,offset)-forward*forward;
      cover=max(cover,smoothstep(.15,.43,forward)*(1.-smoothstep(.38,1.24,distanceSquared)));
    }
    if(cover>0.&&hash(floor(gl_FragCoord.xy))<.86*cover)discard;
    packedFinish-=${combatOccluderFlag}.;
  }
  bool paintedActor=packedFinish>${illustrationFlag-.5};
  float finish=packedFinish-(paintedActor?${illustrationFlag}.:0.);
  bool paintedSkin=paintedActor && finish==${surfaces.skin}.;
  if(material>3.5){
    gl_FragColor=paintedSkin
      ?vec4(vec3(.090,.059,.066)+color*vec3(.26,.20,.20),.41)
      :paintedActor
      ?vec4(vec3(.046,.044,.066)+color*vec3(.20,.16,.19),.57)
      :vec4(vec3(.062,.080,.122)+color*.055,.56);
    return;
  }
  if(material>2.5){
    vec2 shadowPosition=color.xy*2.-1.;
    float radiusSquared=dot(shadowPosition,shadowPosition);
    float alpha=color.b*(1.-smoothstep(.01,1.,radiusSquared));
    gl_FragColor=vec4(0.,0.,0.,alpha);
    return;
  }
  if(material>1.5){gl_FragColor=vec4(color*glowScale,1.);return;}
  vec3 n=surface.xyz*inversesqrt(max(.0001,dot(surface.xyz,surface.xyz)));
  float cloth=step(.5,finish)*(1.-step(1.5,finish));
  float metal=step(1.5,finish)*(1.-step(2.5,finish));
  float leather=step(2.5,finish)*(1.-step(3.5,finish));
  float skin=step(3.5,finish)*(1.-step(4.5,finish));
  float stone=step(4.5,finish)*(1.-step(5.5,finish));
  float hair=step(5.5,finish)*(1.-step(6.5,finish));
  bool faceDetail=finish==${surfaces.faceDetail}.;
  bool earth=finish==${surfaces.earth}.;
  vec4 fabricGrain=vec4(0.);
  if(material<.5 && ((finish>.5 && finish<3.5) || (paintedActor && (hair>.5 || finish==${surfaces.satin}.)))){
    fabricGrain=texture2D(costumeSurface,grainUV*vec2(3.45,3.1))-.5;
  }
  float mineralColor=.5;
  if(stoneReady && material>.5 && setting>.5 && !earth){
    if(n.y>.62 && world.y>-.15 && world.y<.115){
      vec3 detail=texture2D(stoneSurface,world.xz*.72).rgb;
      float relief=mix(.72,.52,outdoor);
      n=normalize(n+vec3(detail.r-.5,0.,detail.g-.5)*relief);
      mineralColor=detail.b;
    }else if(stone>.5){
      vec2 projection=abs(n.x)>abs(n.z)?world.zy:world.xy;
      mineralColor=texture2D(stoneSurface,projection*.88).b;
    }
  }
  float facing=dot(n,keyDirection);
  float key=max(0.,facing);
  float sky=.5+.5*n.y;
  vec3 bounce=mix(vec3(.48,.41,.36),vec3(.49,.52,.427),outdoor);
  vec3 indirect=mix(bounce,mix(vec3(.57,.67,.77),vec3(.59,.675,.73),outdoor),sky);
  vec3 sunlight=mix(vec3(.54,.47,.39),vec3(.59,.493,.337),outdoor);
  // Key light and cool sky fill recover volume on cheeks and cloth folds.
  float textileLight=dot(fabricGrain.rgb,vec3(cloth*.37,leather*.34,metal*.19));
  vec3 c=color*(indirect+sunlight*key)*(1.+mix(.64,.49,outdoor)*(mineralColor-.5)+textileLight);
  float angleToView=1.-clamp(dot(n,eye),0.,1.);
  float grazing=angleToView*angleToView;
  if(faceDetail)c=color*(.94+.07*key);
  else if(paintedSkin)c=complexionLight(n,facing,grazing);
  else if(paintedActor)c=illustratedLight(n,facing,grazing,finish,fabricGrain);
  else if(finish>.5){
    float highlight=max(0.,dot(n,specDirection));
    float softLobe=highlight*highlight*highlight;
    float sharpLobe=softLobe*softLobe*softLobe;
    float rim=grazing*max(0.,dot(n,vec3(.65,.35,-.67)));
    vec3 metalTint=.28+.72*sqrt(color);
    c*=1.-.19*metal;
    c+=metalTint*metal*((.221+.208*fabricGrain.b)*sharpLobe+.070*softLobe+.12*rim);
    c+=vec3(.94,.78,.63)*leather*((.042-.070*fabricGrain.g)*softLobe+.016*rim);
    c+=color*cloth*vec3(.13,.10,.072)*grazing*(.35+.65*key);
    c+=vec3(.16,.12,.09)*hair*(.24*softLobe+.09*rim);
    c+=color*vec3(.24,.35,.49)*(1.-metal)*(1.-skin)*(1.-.28*(cloth+leather))*rim;
    // Warm broad scatter along the shadow terminator on skin.
    float scatter=(1.-smoothstep(.03,.51,abs(facing-.13)))*skin;
    c+=color*vec3(.21,.068,.041)*scatter+vec3(.021,.017,.014)*softLobe*skin;
    if(stone>.5){
      float mineral=noise(world.xz*13.3+vec2(world.y*9.7,world.y*-6.1));
      c*=.94+.12*mineral;
    }
  }
  if(material>.5){
    float grain=noise(world.xz*4.7+world.y*1.5), cloud=noise(world.xz*.39);
    float fibre=hash(floor(vec2(world.x*34.+world.y*12.,world.z*21.+world.y*38.)));
    float ridge=max(0.,.5-abs(.5-grain)*2.);
    c*=.885+.135*cloud+.083*grain+.02*fibre;
    c=mix(c,c*vec3(1.085,1.026,.982),ridge*.5);
    if(earth){
      float dust=smoothstep(.35,.69,cloud*.63+noise(world.xz*.87)*.37);
      c=mix(c*vec3(.86,1.00,.91),c*vec3(1.19,1.075,.82),dust);
    }else if(setting>.5 && world.y>-.15 && world.y<.115){
      float row=floor(world.z/1.16);vec2 uv=vec2(world.x/1.84+mod(row,2.)*.5,world.z/1.16);
      if(pavement>.5 && abs(world.y)<.025){
        vec2 pos=world.xz;
        if(pavement<1.5){
          // Radial cuts converge on the orchestra in the theatre.
          float r=length(pos);
          uv=vec2(atan(pos.y,pos.x+.0001)*3.81972+mod(floor(r/.9),2.)*.5,r/.9);
        }else if(pavement<2.5){
          // Long, salt-worn harbour flags lie across the quay.
          uv=vec2(pos.x/.64,pos.y/3.7+.5*mod(floor(pos.x/.64),2.));
        }else if(pavement<3.5){
          uv=vec2(pos.x+pos.y,pos.y-pos.x)*.54;
          c*=.93+.11*mod(floor(uv.x)+floor(uv.y),2.);
        }else if(pavement<4.5){
          // Woven herringbone paving marks the dyers' yard.
          float lane=floor(pos.x/1.3);
          uv=vec2(pos.x/1.3,(pos.y+mix(-pos.x,pos.x,mod(lane,2.)))/.68);
        }else if(pavement<5.5){
          uv=vec2(pos.x/2.85+.5*mod(floor(pos.y/1.7),2.),pos.y/1.7);
        }else if(pavement<6.5){
          uv=vec2(pos.x/1.35,pos.y/2.4);
          float border=1.-smoothstep(.035,.09,abs(abs(pos.x)-2.7));
          c=mix(c,vec3(.57,.47,.32),border*.65);
        }else{
          uv=vec2(pos.x+pos.y,pos.y-pos.x)*1.24;
          float stripe=1.-smoothstep(.14,.29,abs(mod(pos.x+.48*sin(pos.y*1.24),3.)-1.5));
          c=mix(c,c*vec3(.66,1.18,1.21),stripe*.68);
        }
      }
      uv+=.018*vec2(noise(world.xz*2.3),noise(world.zx*2.1));
      vec2 f=fract(uv);float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      float grout=smoothstep(.008,.032,edge);
      float north=smoothstep(.012,.027,f.y)*(1.-smoothstep(.027,.066,f.y));
      float west=smoothstep(.015,.03,f.x)*(1.-smoothstep(.03,.058,f.x));
      float erosion=smoothstep(.32,.70,noise(world.xz*1.38));
      float outside=min(1.-f.x,1.-f.y);
      float relief=smoothstep(.014,.034,outside)*(1.-smoothstep(.038,.094,outside));
      float wornEdge=1.-smoothstep(.016,.096,edge);
      float pitting=wornEdge*smoothstep(.62,.85,grain);
      c*=.82+.156*grout+.102*hash(floor(uv))+.083*north+.035*west-.046*erosion-.054*relief-.047*pitting;
      c=mix(c,c*vec3(1.14,1.04,.91),north*.26);
      c=mix(c,c*vec3(.89,.94,.96),erosion*.24);
      c=mix(c,vec3(.029,.048,.082)+c*.55,(1.-grout)*.36);
    }
    if(setting<.5 && world.y< -1.4){
      float wave=sin(world.x*1.9+world.z*.6+seconds*.86+noise(world.xz*.46)*3.);
      c=mix(c,vec3(.27,.54,.64),.34*pow(max(0.,wave),8.));
    }
  } else {c*=1.065;}
  if(setting>.5){
    vec2 shaft=world.xz-world.y*keyDirection.xz/keyDirection.y;
    float shade=fixedBox.z>0.?staticShade(shaft,world.y,key):0.;
    if(material>.5&&movingBox.z>0.&&world.y<6.)shade=max(shade,actorShade(shaft,world.y)*.97);
    c*=mix(vec3(1.),vec3(.54,.64,.76),shade*(material>.5?1.:.49));
    float warmth=0.,incandescent=0.,reflection=0.;
    for(int i=0;i<8;i++){
      if(i>=lampCount)break;
      vec4 lamp=lamps[i];
      vec3 offset=world-lamp.xyz;
      float reach=(dot(offset.xz,offset.xz)+offset.y*offset.y*.69)*lamp.w;
      // Local fire pools lose intensity faster out toward their edge, so
      // cold regional color remains visible in the spaces between braziers.
      float coverage=1.-smoothstep(.27,1.,reach);
      float power=lampPower[i]*coverage/(1.+5.3*reach);
      if(power>.003){
        vec3 fromLamp=-offset*inversesqrt(dot(offset,offset)+.04);
        float litSide=max(0.,dot(n,fromLamp));
        warmth+=power*(.35+.65*litSide);
        if((metal+leather)>.5){
          vec3 midway=fromLamp+eye;
          float sheen=max(0.,dot(n,midway)*inversesqrt(dot(midway,midway)+.01));
          sheen*=sheen;
          reflection+=power*litSide*sheen*sheen*mix(.10,.37*sheen*sheen,metal);
        }
      }
      float hot=1.-smoothstep(.0081,.0529,dot(offset.xz,offset.xz));
      incandescent=max(incandescent,hot*(1.-smoothstep(.055,.33,abs(offset.y)))*lampPower[i]);
    }
    vec2 relative=world.xz-follow;
    float haze=min(mix(.35,.52,outdoor),mix(.0025,.0018,outdoor)*dot(relative,relative));
    haze*=1.-smoothstep(-.8,mix(3.3,7.4,outdoor),world.y);
    float dungeon=step(1.5,setting);
    vec3 ambient=sceneFill;
    if(material<.5){
      ambient+=mix(vec3(.12,.12,.13),vec3(.31,.29,.27),dungeon);
      // The surrounding colors reach the actors without swallowing faces
      // or letting valleys between pools hide an enemy winding up.
      ambient=mix(ambient,max(ambient,vec3(.78,.75,.77)),paintedActor?.80:.40);
    }
    float localLight=warmth/(1.+warmth*.48);
    c*=ambient+localLight*vec3(1.04,.681,.346)*(paintedSkin?.59:paintedActor?.78:1.);
    c+=localLight*vec3(.112,.057,.020)+vec3(1.,.67,.38)*reflection/(1.+reflection);
    c=mix(c,sceneHaze,haze*(material>.5?.80:.29)*(1.-min(.85,warmth)));
    c+=incandescent*vec3(.24,.148,.073);
    // Project one continuous piece of sky onto floors, ledges and walls.
    // Integrate a short distance toward the eye: a column can split the
    // sunlight and still show a veil of lit air on its shadowed side.
    vec2 plate=vec2(dot(shaft,vec2(.075,.033)),dot(shaft,vec2(-.022,.053)))
      +vec2(.5+skylightTint.w,.44+skylightTint.w*.38);
    vec2 wind=vec2(sin(seconds*.06135923),cos(seconds*.07363108))*.036;
    vec4 glass=texture2D(daylight,plate+.09*wind*outdoor);
    vec4 flecks=texture2D(daylight,shaft*.125+wind);
    float pool=mix(glass.r,.46*glass.b+.54*flecks.b,outdoor);
    float focus=1.-smoothstep(.0,52.,dot(relative,relative));
    float sun=pool*(1.-shade);
    float beam=(.3+.7*key)*(1.-.44*warmth/(1.+warmth));
    vec3 pane=skylightTint.rgb;
    if(outdoor<.5)pane=mix(mix(pane,vec3(.56,.76,1.),.36),pane,glass.g);
    float scatter=0.;
    if(outdoor<.5&&fullLight){
      vec2 ray=eye.xz/max(.36,eye.y)-keyDirection.xz/keyDirection.y;
      vec2 drift=vec2(dot(ray,vec2(.075,.033)),dot(ray,vec2(-.022,.053)));
      float glow=texture2D(daylight,plate+drift*.81,2.6).r;
      float farGlow=texture2D(daylight,plate+drift*1.77,3.8).r;
      scatter=.039*glow+.032*farGlow;
    }
    if(material>.5){
      vec3 deep=mix(vec3(.90,.945,1.0),vec3(.84,.93,.99),outdoor);
      c*=deep+mix(.18,.12,outdoor)*focus-.105*(1.-glass.a);
      c*=1.+pane*(.80-.35*outdoor)*sun*beam;
      c+=pane*(.055-.025*outdoor)*sun*beam+skylightTint.rgb*scatter;
      // Glancing skylight off the polished high spots of the flagstones.
      if(!earth&&world.y>-.08&&world.y<.12&&n.y>.75){
        float glint=smoothstep(.48,.76,mineralColor+(.5-flecks.b)*.17);
        c+=pane*glint*(sun*.045+localLight*.067+focus*.011);
      }
    }else if(!faceDetail){
      c*=1.085+mix(.14,.09,outdoor)*pane*sun*beam;
      c+=pane*scatter*.43;
    }

    if(setting>2.5 && material>.5){
      // Peripheral masonry takes a cold plum shadow, with ember light at lamps.
      float distanceFade=smoothstep(2.5,11.,length(relative));
      c*=mix(vec3(1.,.92,.97),vec3(.88,.71,.89),distanceFade);
      c+=vec3(.048,.006,.018)*distanceFade+vec3(.038,.002,.0)*localLight;
    }
  }
  if(effectCount>0){
    vec3 impact=vec3(0.);
    for(int i=0;i<${shockLightLimit};i++){
      if(i>=effectCount)break;
      vec3 delta=effectLamp[i].xyz-world;
      float distanceSq=dot(delta,delta);
      float fall=1.-smoothstep(.025,1.,distanceSq*effectLamp[i].w);
      float front=.37+.63*max(0.,dot(n,delta)*inversesqrt(distanceSq+.03));
      impact+=effectColor[i].rgb*effectColor[i].a*fall*fall*front;
    }
    // Multiple hits can coincide. Limit their combined energy before adding
    // it to the shaded surface so face and costume colors remain legible.
    impact/=1.+.5*max(impact.r,max(impact.g,impact.b));
    c+=impact*(.25+.68*color);
  }
  // A second, cooler source grazes the silhouettes from behind. Hair catches
  // the key in a softer ribbon; the broken specular edge stays on metal.
  if(material<.5 && !faceDetail && (paintedActor || finish>.5 || world.y>.28)){
    float violet=max(0.,dot(n,vec3(.641,.452,-.626)));
    float glint=max(0.,dot(n,vec3(-.496,.723,-.48)));
    float rim=1.-clamp(abs(dot(n,eye)),0.,1.);
    float silk=rim*rim;
    vec3 skyEdge=vec3(.26,.56,.81)*violet+vec3(1.,.713,.389)*glint;
    c+=skyEdge*(.51+.32*metal+.19*hair)*silk*(1.-skin*.54);
    c*=mix(vec3(.77,.83,.96),vec3(1.06,1.028,1.),smoothstep(-.49,.65,facing));
    float reflected=2.*max(0.,dot(n,eye))*n.y-eye.y;
    float horizon=1.-smoothstep(.015,.13,abs(reflected-.08));
    c+=metal*(.33+.67*sqrt(color))*vec3(.31,.23,.13)*horizon;
    c+=hair*vec3(.128,.084,.051)*smoothstep(.76,.97,dot(n,specDirection));
  }
  // The inlay is self-lit, even on the shaded side of the weapon.
  if(finish==${surfaces.jewel}.)c=max(c,color*(.89+.21*abs(dot(n,eye))));
  float intensity=dot(c,vec3(.252,.65,.098));
  c=mix(vec3(intensity),c,1.09);
  c=max(vec3(0.),c);
  float falloff=dot(ndc*vec2(.77,.9),ndc*vec2(.77,.9));
  c*=1.-mix(.19,.10,outdoor)*smoothstep(.19,1.14,falloff);
  c+=vec3(.011,.013,.021);
  if(phaseByte>0.){
    if(purifying){
      float light=smoothstep(.015,.37,phase);
      c=mix(c,vec3(.96,.78,.49),light*.86)+vec3(.54,.44,.23)*edge;
    }else{
      float emerging=smoothstep(.08,.86,phase);
      c=mix(vec3(.036,.026,.060)+color*.13,c,emerging)+vec3(.145,.084,.253)*edge*(1.-emerging);
    }
  }
  if(airy>.5)c=mix(c,sceneHaze*1.15,.88*(1.-smoothstep(-2.3,-.95,world.y)));
  // Retain color in the brightest areas instead of clipping whole channels.
  vec3 excess=max(vec3(0.),c-.86);
  c=min(c,.86)+.14*excess/(.14+excess);
  gl_FragColor=vec4(c,1.);
}`]]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)
  }
  gl.bindAttribLocation(program,0,'aPos');gl.bindAttribLocation(program,1,'aColor');gl.bindAttribLocation(program,2,'aNormal');
  gl.bindAttribLocation(program,3,'aGrain');
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,'aPos'),col=gl.getAttribLocation(program,'aColor'),normal=gl.getAttribLocation(program,'aNormal'),grain=gl.getAttribLocation(program,'aGrain'),view=gl.getUniformLocation(program,'view');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.enableVertexAttribArray(normal);gl.enableVertexAttribArray(grain);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const material=gl.getUniformLocation(program,'material'),setting=gl.getUniformLocation(program,'setting'),seconds=gl.getUniformLocation(program,'seconds');
  const pavement=gl.getUniformLocation(program,'pavement');
  const outdoors=gl.getUniformLocation(program,'outdoor'),airy=gl.getUniformLocation(program,'airy'),sceneFill=gl.getUniformLocation(program,'sceneFill'),sceneHaze=gl.getUniformLocation(program,'sceneHaze');
  const stoneReady=gl.getUniformLocation(program,'stoneReady');
  gl.uniform1i(gl.getUniformLocation(program,'stoneSurface'),2);
  const prepareStoneSurface=createStoneSurface(gl);
  gl.uniform1i(gl.getUniformLocation(program,'costumeSurface'),3);
  createCostumeSurface(gl);
  const follow=gl.getUniformLocation(program,'follow'),lamps=gl.getUniformLocation(program,'lamps[0]');
  const lampPower=gl.getUniformLocation(program,'lampPower[0]'),lampCount=gl.getUniformLocation(program,'lampCount'),eyeUniform=gl.getUniformLocation(program,'eye');
  const specUniform=gl.getUniformLocation(program,'specDirection'),inkWidth=gl.getUniformLocation(program,'inkWidth');
  const keyUniform=gl.getUniformLocation(program,'keyDirection');
  const coverCount=gl.getUniformLocation(program,'coverCount'),coverActor=gl.getUniformLocation(program,'coverActor[0]');
  const coverData=new Float32Array(12);
  const effectLamp=gl.getUniformLocation(program,'effectLamp[0]'),effectColor=gl.getUniformLocation(program,'effectColor[0]');
  const effectCount=gl.getUniformLocation(program,'effectCount');
  const ghostTint=gl.getUniformLocation(program,'ghostTint'),ghostAlpha=gl.getUniformLocation(program,'ghostAlpha');
  const glowScale=gl.getUniformLocation(program,'glowScale');gl.uniform1f(glowScale,1);
  const fx=createFxPipeline(gl);
  const sunlightAtlas=createSunAtlas(gl,program,fx);
  const skylight=createDaylight(gl,program);
  const backdrop=createBackdrop(gl);
  const effectData=new Float32Array(shockLightLimit*4),effectTints=new Float32Array(shockLightLimit*4);
  function uploadEffects(input,center){
    if(!input?.length){gl.uniform1i(effectCount,0);return}
    effectData.fill(0);effectTints.fill(0);
    const near=input.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.intensity>0&&p.radius>0)
      .map(p=>({p,weight:p.intensity/(1+((p.x-center[0])**2+(p.z-center[2])**2)*.035)}))
      .sort((a,b)=>b.weight-a.weight).slice(0,shockLightLimit);
    near.forEach(({p},i)=>{
      const k=i*4,tint=rgb(p.color);
      effectData[k]=p.x;effectData[k+1]=p.y??.9;effectData[k+2]=p.z;effectData[k+3]=1/p.radius**2;
      effectTints[k]=tint[0];effectTints[k+1]=tint[1];effectTints[k+2]=tint[2];
      effectTints[k+3]=Math.min(2,p.intensity);
    });
    gl.uniform4fv(effectLamp,effectData);gl.uniform4fv(effectColor,effectTints);gl.uniform1i(effectCount,near.length);
  }
  const lightData=new Float32Array(32),lightPower=new Float32Array(8);
  const b=new Builder(),shadowBuild=new Builder(),ghostBuild=new Builder();ghostBuild.noInk=true;
  const totals=new Builder();
  b.damageLabels=totals;
  const legend=createLegendLight();
  const tailBuf=gl.createBuffer(),liveBuf=gl.createBuffer(),lightBuf=gl.createBuffer(),shadowBuf=gl.createBuffer();
  // Large encounters can exceed 65,535 vertices. Keep the existing stream
  // on older WebGL contexts that cannot address the full indexed batch.
  const liveIndices=gl.getExtension('OES_element_index_uint')?gl.createBuffer():null;
  const ghostMeshes=new Map(),freeGhostBuffers=[],visibleGhosts=[];
  let ghostFrame=0;
  const multi=gl.getExtension('WEBGL_multi_draw');
  // Finished masonry, by room. A room can be built a piece at a time while the
  // last one fades, and the village stays ready for every return.
  const slots=new Map(),stoneBuild=new Builder();
  let slot=null,job=null,tailId=null,tailCount=0;
  let viewWidth=1,viewHeight=1;
  const mat=new Float32Array(16);
  function buffer(buf,build,usage){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,build.bytes.subarray(0,build.n),usage);
    return build.drawCount;
  }
  function store(key,build,keep=false){
    const buf=gl.createBuffer(),made={key,buf,keep,blocks:staticBlocks(build),count:buffer(buf,build,gl.STATIC_DRAW)};
    slots.set(key,made);return made;
  }
  // Queue a room; every advance() does one piece and tells when nothing is left.
  function prepare(key,pieces){job=slots.has(key)?null:{key,pieces:[...pieces]};stoneBuild.reset()}
  function advance(){
    if(!job)return true;
    const piece=job.pieces.shift();
    if(piece){piece(stoneBuild);return false}
    store(job.key,stoneBuild);job=null;return true;
  }
  function activate(key,paint,keep){
    if(slot?.key===key)return false;
    if(job?.key===key)while(!advance());
    job=null;
    let next=slots.get(key);
    if(!next){b.reset();paint(b);next=store(key,b,keep)}
    for(const [id,old] of slots)if(old!==next&&(!old.keep||keep)){gl.deleteBuffer(old.buf);slots.delete(id)}
    slot=next;return true;
  }
  function castTail(){
    if(!tailCount)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,tailBuf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride*4,0);
    gl.drawArrays(gl.TRIANGLES,0,tailCount);
  }
  function bind(buf){
    const bytes=stride*4;
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,bytes,0);
    gl.vertexAttribPointer(col,4,gl.UNSIGNED_BYTE,true,bytes,12);
    gl.vertexAttribPointer(normal,4,gl.BYTE,true,bytes,16);
    gl.vertexAttribPointer(grain,2,gl.SHORT,false,bytes,20);
  }
  function draw(buf,n){
    if(!n)return;
    bind(buf);gl.drawArrays(gl.TRIANGLES,0,n);
  }
  function drawStatic(){drawStone();draw(tailBuf,tailCount)}
  function drawStone(){
    const {blocks,buf,count}=slot;
    if(!blocks)return draw(buf,count);
    // On older browsers submit small gaps with their neighbors to limit
    // draw-call overhead. Multi-draw can send all ranges in one call.
    const runs=visibleBlocks(blocks,mat,multi?0:4*blockVertices);
    if(!runs)return;
    bind(buf);
    const {first,sizes}=blocks;
    if(multi&&runs>1)multi.multiDrawArraysWEBGL(gl.TRIANGLES,first,0,sizes,0,runs);
    else for(let i=0;i<runs;i++)gl.drawArrays(gl.TRIANGLES,first[i],sizes[i]);
  }
  function drawLive(start,n){
    if(liveIndices)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,start*4);
    else gl.drawArrays(gl.TRIANGLES,start,n);
  }
  function drawInk(ranges,width){
    if(!ranges.length)return;
    gl.uniform1f(inkWidth,width);gl.uniform1f(material,4);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.depthMask(false);
    // The live vertex buffer remains bound after the ordinary actor pass.
    for(const range of ranges)drawLive(range.start,range.n);
    gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.uniform1f(inkWidth,0);
  }
  function drawShadows(blobs){
    if(!blobs.length)return;
    shadowBuild.reset();projectShadows(shadowBuild,blobs);
    gl.uniform1f(material,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    draw(shadowBuf,buffer(shadowBuf,shadowBuild,gl.DYNAMIC_DRAW));
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // A ghost's pose stays frozen while its alpha fades. Keep its mesh resident
  // through that fade, and reuse its buffer after it leaves the scene.
  const ghostPainter={ghost(key,tint,alpha,draw){
    let mesh=ghostMeshes.get(key);
    if(!mesh){
      ghostBuild.reset();draw(ghostBuild);
      if(!ghostBuild.n)return;
      const buf=freeGhostBuffers.pop()??gl.createBuffer();
      mesh={buf,n:buffer(buf,ghostBuild,gl.STATIC_DRAW),tint:rgb(tint)};
      ghostMeshes.set(key,mesh);
    }
    mesh.alpha=alpha;mesh.frame=ghostFrame;visibleGhosts.push(mesh);
  }};
  function prepareGhosts(paint){
    ghostFrame++;visibleGhosts.length=0;
    ghostPainter.inView=b.inView;
    paint?.(ghostPainter);
    for(const [key,mesh] of ghostMeshes){
      if(mesh.frame===ghostFrame)continue;
      ghostMeshes.delete(key);
      if(freeGhostBuffers.length<8)freeGhostBuffers.push(mesh.buf);else gl.deleteBuffer(mesh.buf);
    }
  }
  function drawGhosts(){
    gl.uniform1f(material,8);
    for(const mesh of visibleGhosts){
      gl.uniform3f(ghostTint,...mesh.tint);gl.uniform1f(ghostAlpha,mesh.alpha);
      draw(mesh.buf,mesh.n);
    }
  }
  function render(cam,key,staticScene,actors,lightScene,warningScene,extra={}){
    gl.useProgram(program);fx.attributes(4);
    const {width:seenWidth,height:seenHeight}=sizeOf(viewSize),w=Math.max(1,seenWidth),h=Math.max(1,seenHeight);
    const dpr=Math.min(1.35,window.devicePixelRatio||1,1360/w)*(cam.pixelScale??1);
    viewWidth=w;viewHeight=h;
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    const region=cam.region??pavementRegions[cam.pavement];
    const district=Object.hasOwn(courtAir,region)?courtAir[region]:courtAir.neutral;
    const atmosphere=cam.outdoors?villageAir:cam.setting>1.5?(corruptAir[cam.corruption]||district):studioAir;
    gl.viewport(0,0,cw,ch);const clear=cam.clear||atmosphere.clear||[.043,.058,.079];gl.clearColor(clear[0],clear[1],clear[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const eye=cam.direction||[.58,1.06,1],forward=norm(...eye),right=norm(...cross([0,1,0],forward)),up=cross(forward,right);
    const center=[cam.x||0,cam.y||0,cam.z||0],sy=2/(cam.size||13),sx=sy*h/w;
    const now=cam.reducedMotion?0:performance.now()/1000;
    const sun=cam.outdoors?villageKey:chamberKey;
    skylight(cam,region);
    gl.uniform1f(outdoors,cam.outdoors?1:0);gl.uniform3f(sceneFill,...atmosphere.fill);gl.uniform3f(sceneHaze,...atmosphere.haze);
    gl.uniform3f(keyUniform,...sun);
    gl.uniform1i(stoneReady,prepareStoneSurface()?1:0);
    gl.uniform1f(pavement,cam.pavement||0);gl.uniform2f(follow,center[0],center[2]);gl.uniform3f(eyeUniform,...forward);
    gl.uniform3f(specUniform,...norm(forward[0]+sun[0],forward[1]+sun[1],forward[2]+sun[2]));
    uploadEffects(cam.effectLights,center);
    let coverLength=0;
    for(const actor of extra.coverActors||[]){
      if(coverLength===4)break;
      if(!Number.isFinite(actor?.x)||!Number.isFinite(actor.z))continue;
      const i=coverLength++*3;
      coverData[i]=actor.x;
      coverData[i+1]=(actor.y||0)+(actor.mounted?1.40:.93);
      coverData[i+2]=actor.z;
    }
    gl.uniform1i(coverCount,coverLength);
    if(coverLength)gl.uniform3fv(coverActor,coverData);
    lightData.fill(0);
    lightPower.fill(0);
    let visibleLampCount=0;
    if(cam.lights?.length){
      const near=cam.lights.filter(l=>!l.extinguished).map(p=>({p,d:(p.x-center[0])**2+(p.z-center[2])**2})).sort((a,b)=>a.d-b.d).slice(0,8);
      visibleLampCount=near.length;
      near.forEach(({p},i)=>{
        lightData[i*4]=p.x;
        lightData[i*4+1]=p.y??.95;
        lightData[i*4+2]=p.z;
        lightData[i*4+3]=1/(p.radius??6.2)**2;
        lightPower[i]=(cam.outdoors?.63:.89)+.043*Math.sin(now*13+p.x*3)+.024*Math.sin(now*29+p.z);
      });
    }
    gl.uniform1i(lampCount,visibleLampCount);
    gl.uniform4fv(lamps,lightData);
    gl.uniform1fv(lampPower,lightPower);
    mat.set([right[0]*sx,up[0]*sy,-forward[0]/90,0, right[1]*sx,up[1]*sy,-forward[1]/90,0, right[2]*sx,up[2]*sy,-forward[2]/90,0, -dot(right,center)*sx,-dot(up,center)*sy,dot(forward,center)/90,1]);gl.uniformMatrix4fv(view,false,mat);
    // Test conservative world-space spheres before building animated geometry.
    b.inView=(x,z,radius=2,y=1)=>{
      const dx=x-center[0],dy=y-center[1],dz=z-center[2];
      return Math.abs(dx*right[0]+dz*right[2])<=1/sx+radius &&
        Math.abs(dx*up[0]+dy*up[1]+dz*up[2])<=1/sy+radius;
    };
    let changed=activate(key,staticScene,!!extra.keep);
    const tail=extra.tail,wanted=tail?key+'/'+tail.key:null;
    if(tailId!==wanted){
      b.reset();tail?.draw(b);
      tailCount=b.n?buffer(tailBuf,b,gl.STATIC_DRAW):0;tailId=wanted;changed=true;
    }
    totals.reset();
    totals.viewport={x:dot(right,center),y:dot(up,center),halfWidth:1/sx,halfHeight:1/sy,pixel:2/(sy*h)};
    legend.begin();
    b.reset(!!liveIndices);b.legendSocket=legend.capture;
    actors(b);
    b.legendSocket=null;
    if(!legend.active)legend.clear();
    const count=b.drawCount;
    if(count){
      buffer(liveBuf,b,gl.DYNAMIC_DRAW);
      if(liveIndices){
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,liveIndices);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.indices.subarray(0,count),gl.DYNAMIC_DRAW);
      }
    }
    sunlightAtlas(cam,sun,changed,slot.buf,slot.count,liveBuf,b,drawLive,cw,ch,castTail);
    gl.uniform1f(setting,cam.setting??0);gl.uniform1f(seconds,now%512);
    gl.uniform1f(airy,cam.air?1:0);gl.uniform1f(material,1);drawStatic();gl.uniform1f(airy,0);
    if(cam.air){
      // The open air fills only the pixels no stone has covered.
      backdrop(cam.air,{right,up,forward,center,sx,sy,time:now,attributes:fx.attributes});
      gl.useProgram(program);fx.attributes(4);
    }
    if(warningScene){
      shadowBuild.reset();warningScene(shadowBuild);
      if(shadowBuild.n){
        gl.uniform1f(material,5);
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
        draw(lightBuf,buffer(lightBuf,shadowBuild,gl.DYNAMIC_DRAW));
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    drawShadows(b.shadows);
    if(count)bind(liveBuf);
    if(b.silhouettes.length){
      gl.depthFunc(gl.GREATER);gl.depthMask(false);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
      for(const range of b.silhouettes){
        if(!range.n)continue;
        gl.uniform1f(material,range.player?6:7);drawLive(range.start,range.n);
      }
      gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
    }
    gl.uniform1f(material,0);if(count)drawLive(0,count);
    drawInk(b.inkRanges,Math.min(.024,.73*(cam.size||13)/h));
    let lightCount=0;
    prepareGhosts(extra.ghosts);
    if(visibleGhosts.length){
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
      drawGhosts();
      gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(lightScene){
      b.reset();lightScene(b);
      if(b.n){
        gl.uniform1f(material,2);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        lightCount=buffer(lightBuf,b,gl.DYNAMIC_DRAW);draw(lightBuf,lightCount);
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    const sprites=legend.active?batch=>{
      legend.draw(batch,extra.legendTime??now,extra.scene??key,extra.quality);
      extra.sprites?.(batch);
    }:extra.sprites;
    const overlap=extra.contactLight||0;
    const spriteCount=sprites?fx.sprites(mat,right,up,forward,sprites,overlap):0;
    if(extra.bloom&&(spriteCount||visibleGhosts.length||lightCount)){
      // Glow layer: the same light, stored at half strength for headroom.
      fx.beginGlow(cw,ch);
      gl.useProgram(program);fx.attributes(4);gl.uniform1f(glowScale,.5);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);
      if(lightCount){gl.uniform1f(material,2);draw(lightBuf,lightCount)}
      if(visibleGhosts.length)drawGhosts();
      gl.uniform1f(glowScale,1);
      if(spriteCount)fx.glowSprites(spriteCount);
      fx.finishGlow(cw,ch,extra.bloom,extra.flash,overlap);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(program);fx.attributes(4);
    }
    // Keep impact boundaries legible even when the light buffer blooms over the floor.
    if(extra.prioritySprites)fx.sprites(mat,right,up,forward,extra.prioritySprites);
    // The small damage batch uses the unlit material without additive blending.
    // Drawing it after bloom keeps the dark keyline intact even in a bright spell.
    if(totals.n){
      gl.useProgram(program);fx.attributes(4);gl.uniform1f(material,9);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      draw(lightBuf,buffer(lightBuf,totals,gl.DYNAMIC_DRAW));
      gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
    }
  }
  return {render,prepare,advance,warm(){backdrop.warm()},frameSize(){return [canvas.width,canvas.height]},project(x,y,z){return {x:(1+mat[0]*x+mat[4]*y+mat[8]*z+mat[12])*viewWidth/2,y:(1-mat[1]*x-mat[5]*y-mat[9]*z-mat[13])*viewHeight/2}}}
}
