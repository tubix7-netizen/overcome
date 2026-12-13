import * as workshop from './wao-character-meshes.js';
import {workshopHeadId} from './wao-character-cast.js';

const {characterGeometry,characterMeshData,characterPaint}=workshop;
const hiddenNone=[];
const geometryCache=new Map(),paintCache=new Map(),lodCache=new WeakMap(),hemCache=new WeakMap();
const coordinatesPerUnit=10000;
const hairCache=new WeakMap(),scarfCache=new WeakMap();

function bytes(base64){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(base64);
  const binary=atob(base64),result=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)result[i]=binary.charCodeAt(i);
  return result;
}

function decodeShorts(base64,signed){
  const source=bytes(base64),view=new DataView(source.buffer);
  const values=signed?new Int16Array(source.length/2):new Uint16Array(source.length/2);
  for(let i=0;i<values.length;i++)values[i]=signed?view.getInt16(i*2,true):view.getUint16(i*2,true);
  return values;
}

function smoothNormals(points,positions,indices){
  // Painted/material seams may duplicate vertices. Use the quantized position
  // to accumulate one normal at each shared point within this mesh piece.
  const roots=new Uint32Array(points.length/3),shared=new Map();
  const sums=new Float32Array(points.length);
  for(let i=0,j=0;i<points.length;i+=3,j++){
    const key=points[i]*4294967296+(points[i+1]&65535)*65536+(points[i+2]&65535);
    let root=shared.get(key);
    if(root===undefined){root=i;shared.set(key,root)}
    roots[j]=root;
  }
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
    const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    for(let corner=j;corner<j+3;corner++){
      const i=roots[indices[corner]];
      sums[i]+=nx;sums[i+1]+=ny;sums[i+2]+=nz;
    }
  }
  const directions=new Float32Array(points.length);
  for(let i=0,j=0;i<points.length;i+=3,j++){
    const root=roots[j],x=sums[root],y=sums[root+1],z=sums[root+2];
    const length=Math.hypot(x,y,z);
    if(length){directions[i]=x/length;directions[i+1]=y/length;directions[i+2]=z/length}
    else directions[i+2]=1;
  }
  return directions;
}

function geometry(id){
  if(geometryCache.has(id))return geometryCache.get(id);
  const {vertices,normals,indices}=characterGeometry[id];
  const points=typeof vertices==='string'?decodeShorts(vertices,true):vertices;
  const faces=typeof indices==='string'?decodeShorts(indices,false):indices;
  const positions=new Float32Array(points.length);
  let lowY=Infinity,highY=-Infinity;
  for(let i=0;i<positions.length;i++){
    const position=points[i]/coordinatesPerUnit;
    positions[i]=position;
    if(i%3===1){lowY=Math.min(lowY,position);highY=Math.max(highY,position)}
  }
  const signedNormals=typeof normals==='string'?new Int8Array(bytes(normals).buffer):normals;
  const directions=signedNormals?Float32Array.from(signedNormals,value=>value/127):smoothNormals(points,positions,faces);
  const data={positions,normals:directions,indices:faces,eyePivot:(lowY+highY)*.5,top:highY};
  geometryCache.set(id,data);
  return data;
}

function paint(id){
  if(paintCache.has(id))return paintCache.get(id);
  const code=characterPaint[id];
  if(typeof code==='string'&&code.startsWith('#'))return code;
  const delta=Array.isArray(code)&&code.length===2&&typeof code[1]==='string';
  const parent=delta?paint(code[0]):null;
  const channels=delta?bytes(code[1]):typeof code==='string'?bytes(code):code;
  const colors=new Uint32Array(channels.length/3);
  for(let i=0,j=0;i<colors.length;i++,j+=3){
    const ref=parent?parent[i]:0;
    const r=(channels[j]+ref)&255,g=(channels[j+1]+(ref>>8))&255,b=(channels[j+2]+(ref>>16))&255;
    colors[i]=r|g<<8|b<<16;
  }
  paintCache.set(id,colors);
  return colors;
}

function parts(scan){
  if(lodCache.has(scan))return lodCache.get(scan);
  const decoded=scan.map(([finish,meshId,paintId,layer='face'])=>({
    finish,layer,geometry:geometry(meshId),color:paint(paintId),
  }));
  lodCache.set(scan,decoded);
  return decoded;
}

function actorAsset(actor,role){
  return characterMeshData[workshopHeadId(actor,role)];
}

function lod(asset,detail){
  if(Array.isArray(asset))return asset;
  const preferred=detail==='field'?asset?.field:asset?.portrait;
  return preferred?.length?preferred:asset?.field?.length?asset.field:asset?.portrait;
}

export function hasWorkshopHead(actor,role=actor.role,detail=actor.modelDetail??actor.detail){
  return Boolean(lod(actorAsset(actor,role),detail)?.length);
}

export function workshopSkin(actor,role=actor.role){
  return actorAsset(actor,role)?.skin;
}

// The caller owns the costume attachment and animated head pivot. Blender's
// face center is the mesh origin, so the in-game pivot reaches the same eyes
// and chin as the original head while allowing different authored silhouettes.
export function drawWorkshopHead(g,actor,{role=actor.role,detail=actor.modelDetail??actor.detail,
  hide=hiddenNone,blink=1,sway=0,x=0,y=.310,z=-.010,scale=1.47}={}){
  const scan=lod(actorAsset(actor,role),detail);
  // Keep the workshop helm sockets at their authored size, giving the
  // uncovered face a little more space in the isometric silhouette.
  if(role==='hero'&&!actor.look?.helm&&scale===1.47)scale=1.545;
  const drift=actor.reducedMotion?0:Math.min(1,Math.max(-1,actor.turn||0));
  return drawParts(g,scan,x,y,z,scale,hide,blink,sway,0,null,drift);
}

export function drawWorkshopOutfit(g,actor,layer,{role=actor.role,detail=actor.detail,
  x=0,y=0,z=0,scale=1,hemSpread=0,tint=null,flutter=null}={}){
  const outfit=workshop.characterOutfits?.[workshopHeadId(actor,role)]?.[layer];
  return drawParts(g,lod(outfit,detail),x,y,z,scale,hiddenNone,1,0,hemSpread,tint,0,flutter);
}
// Re-dye painted cloth in another color while keeping its folds and shading.
const dyeCache=new Map();
function dyed(color,tint){
  if(!tint)return color;
  const key=tint;
  let byTint=dyeCache.get(color);
  if(!byTint){byTint=new Map();dyeCache.set(color,byTint)}
  if(byTint.has(key))return byTint.get(key);
  const h=tint.replace('#',''),tr=parseInt(h.slice(0,2),16),tg=parseInt(h.slice(2,4),16),tb=parseInt(h.slice(4,6),16);
  const shade=(r,g,b)=>{
    const lum=Math.min(1.35,(r*.3+g*.59+b*.11)/150);
    const c=v=>Math.max(0,Math.min(255,Math.round(v*lum)));
    return [c(tr),c(tg),c(tb)];
  };
  let out;
  if(color instanceof Uint32Array){
    out=new Uint32Array(color.length);
    for(let i=0;i<color.length;i++){
      const v=color[i],[r,g,b]=shade(v&255,v>>8&255,v>>16&255);
      out[i]=r|g<<8|b<<16;
    }
  }else{
    const hh=String(color).replace('#','');
    const [r,g,b]=shade(parseInt(hh.slice(0,2),16),parseInt(hh.slice(2,4),16),parseInt(hh.slice(4,6),16));
    out='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  byTint.set(key,out);
  return out;
}

function spreadHem(g,geometry,color,finish,spread,flutter){
  const {positions,normals,indices}=geometry;
  let mesh=hemCache.get(geometry);
  if(!mesh){
    const weights=new Float32Array(positions.length/3),slopes=new Float32Array(weights.length);
    for(let i=0;i<weights.length;i++){
      const y=positions[i*3+1],t=Math.min(1,Math.max(0,(-.007-y)/.476));
      weights[i]=t*t*(3-2*t);
      slopes[i]=-6*t*(1-t)/.476;
    }
    mesh={positions:new Float32Array(positions),normals:new Float32Array(normals),weights,slopes};
    hemCache.set(geometry,mesh);
  }
  // Lower fabric follows the stride without widening the waist. Derive the
  // normals from the same deformation so the painted folds still catch light.
  const width=spread*.235;
  const {side=0,drag=0,lift=0,bank=0,rake=0}=flutter||{};
  for(let i=0,j=0;i<positions.length;i+=3,j++){
    const w=mesh.weights[j],slope=mesh.slopes[j],x=positions[i],z=positions[i+2];
    const dx=width*x+side,dz=spread*z+drag,dy=lift+x*bank+z*rake;
    mesh.positions[i]=x+w*dx;
    mesh.positions[i+1]=positions[i+1]+w*dy;
    mesh.positions[i+2]=z+w*dz;
    // Solve Jᵀn' = n. Braking shifts the hem even with a fixed waistband.
    const sx=1+w*width,sz=1+w*spread;
    const fx=dx*slope/sx,fz=dz*slope/sz;
    const ny=(normals[i+1]-fx*normals[i]-fz*normals[i+2])/
      (1+dy*slope-w*(bank*fx+rake*fz));
    mesh.normals[i]=(normals[i]-w*bank*ny)/sx;
    mesh.normals[i+1]=ny;
    mesh.normals[i+2]=(normals[i+2]-w*rake*ny)/sz;
  }
  g.mesh(mesh.positions,mesh.normals,indices,color,finish,positions);
}

// Bend only the free ends. Rigidly rotating a whole lock also moves the
// hairline off the skull. Correct normals with the inverse transpose of
// this shear so painted filaments and their specular response move together.
function bendHair(g,shape,color,sway,drift){
  let bundle=hairCache.get(shape);
  const {positions,normals,indices}=shape;
  if(!bundle){
    const offsets=new Float32Array(positions.length/3),slopes=new Float32Array(offsets.length);
    for(let j=0;j<offsets.length;j++){
      const depth=Math.max(0,.055-positions[j*3+1]);
      const bend=1+.36*Math.min(1,Math.abs(positions[j*3])*7);
      offsets[j]=depth*depth*bend*3.4;
      slopes[j]=-depth*bend*6.8;
    }
    bundle={p:new Float32Array(positions),n:new Float32Array(normals),offsets,slopes};
    hairCache.set(shape,bundle);
  }
  const {p,n,offsets,slopes}=bundle;
  const side=-drift*.118+sway*.22,back=-sway*1.7;
  for(let i=0,j=0;i<p.length;i+=3,j++){
    p[i]=positions[i]+side*offsets[j];
    p[i+2]=positions[i+2]+back*offsets[j];
    n[i+1]=normals[i+1]-slopes[j]*(side*normals[i]+back*normals[i+2]);
  }
  g.mesh(p,n,indices,color,'hair',positions);
}

// Only the loose tips of the two scarf tails move. Bake a sparse mask so
// the fixed collar, clasp and shoulder seam incur no per-vertex work.
// The normal follows the inverse transpose of the horizontal shear.
function streamScarf(g,shape,color,flutter){
  const {positions,normals,indices}=shape;
  let bundle=scarfCache.get(shape);
  if(!bundle){
    const free=[];
    for(let i=0;i<positions.length;i+=3){
      const rear=positions[i+2]<-.125,front=positions[i+2]>.122;
      if(!rear&&!front)continue;
      const depth=(rear?.398:.352)-positions[i+1];
      if(depth<=0)continue;
      const rate=rear?4.65:3.28;
      free.push(i,rate*depth*depth,-2*rate*depth,rear?-1:1);
    }
    bundle={p:new Float32Array(positions),n:new Float32Array(normals),free:new Float32Array(free)};
    scarfCache.set(shape,bundle);
  }
  const {p,n,free}=bundle;
  const {side,back}=flutter;
  for(let j=0;j<free.length;j+=4){
    const i=free[j],dir=free[j+3],drift=dir<0?back:.27*back;
    p[i]=positions[i]+side*free[j+1];
    p[i+2]=positions[i+2]+dir*drift*free[j+1];
    n[i+1]=normals[i+1]-free[j+2]*(side*normals[i]+dir*drift*normals[i+2]);
  }
  g.mesh(p,n,indices,color,'cloth',positions);
}

function drawParts(g,scan,x,y,z,scale,hide,blink,sway,hemSpread=0,tint=null,drift=0,flutter=null){
  if(!scan?.length)return false;
  g.push();
  try{
    g.translate(x,y,z);
    if(Array.isArray(scale))g.scale(...scale);else g.scale(scale,scale,scale);
    const closure=Math.max(.11,Math.min(1.08,blink));
    for(const part of parts(scan)){
      const {layer,finish,geometry}=part,color=dyed(part.color,tint);
      const {positions,normals,indices,eyePivot}=geometry;
      if(hide.includes(layer))continue;
      if(hemSpread){spreadHem(g,geometry,color,finish,hemSpread,flutter);continue}
      if(flutter?.back&&finish==='cloth'){streamScarf(g,geometry,color,flutter);continue}
      const draw=()=>g.mesh(positions,normals,indices,color,finish);
      if(layer==='long'&&(sway||drift)){bendHair(g,geometry,color,sway,drift);continue}
      const blinkEye=layer==='eye'&&closure<.99;
      const posed=blinkEye||layer==='neck';
      if(posed)g.push();
      try{
        if(blinkEye){
          g.translate(0,eyePivot*(1-closure),0);
          g.scale(1,closure,1);
        }else if(layer==='neck'){
          g.scale(.88,1,.91);
        }
        if((blinkEye||finish==='faceDetail')&&g.unink)g.unink(draw);else draw();
      }finally{if(posed)g.pop()}
    }
  }finally{g.pop()}
  return true;
}
