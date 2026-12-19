// Software path for the short combat preview. Keep the same indexed rig,
// geometry, actor transforms and projection as the world renderer.
import {Builder} from './renderer.js';
import {hexColor} from './sprite-batch.js';

const stride=6;
const byte=x=>Math.min(255,Math.max(0,x))|0;
function rgb(r,g,b){return byte(r)|byte(g)<<8|byte(b)<<16|0xff000000}
function dim(c,k){return rgb((c&255)*k,((c>>8)&255)*k,((c>>16)&255)*k)}
export function rasterView(cam){
  const [x,y,z]=cam.direction||[.58,1.06,1],length=Math.hypot(x,y,z)||1,flat=Math.hypot(x,z);
  const fx=x/length,fy=y/length,fz=z/length,rx=flat?z/flat:1,rz=flat?-x/flat:0;
  const ux=fy*rz,uy=flat/length,uz=-fy*rx;
  const a=cam.x||0,b=cam.y||0,c=cam.z||0;
  return {fx,fy,fz,rx,rz,ux,uy,uz,cx:a*rx+c*rz,cy:a*ux+b*uy+c*uz};
}

// Only the color and position are needed once lighting is baked. Reuse
// Builder's arrays, which it overwrites from scratch at the next reset.
function project(g,v,frame,live){
  const {fx,fy,fz,rx,rz,ux,uy,uz,cx,cy}=v;
  const {width,height,scale}=frame;
  const left=width*.5-scale*cx-.5,top=height*.5+scale*cy-.5;
  const a=g.a,words=g.bytes;
  for(let i=0;i<g.n;i+=stride){
    const x=a[i],y=a[i+1],z=a[i+2];
    a[i]=left+(x*rx+z*rz)*scale;
    a[i+1]=top-(x*ux+y*uy+z*uz)*scale;
    a[i+2]=x*fx+y*fy+z*fz;
    const c=words[i+3],normal=words[i+4],kind=(normal>>>24)&15;
    const nx=(normal<<24>>24)/127,ny=(normal<<16>>24)/127,nz=(normal<<8>>24)/127;
    const sun=Math.max(0,-.49*nx+.79*ny+.37*nz);
    const rim=1-Math.min(1,Math.abs(nx*fx+ny*fy+nz*fz));
    const gloss=kind===2||kind===10;
    const spec=gloss?Math.max(0,ny*.77+nz*.64-.07*nx):0;
    const glint=spec*spec*spec*spec;
    const edge=live?rim*rim*(gloss?56:19)+glint*glint*96:0;
    const ambient=live?.67+.11*ny:.54+.09*ny;
    const light=live?.58*sun:.46*sun;
    const key=ambient+light;
    words[i+3]=rgb((c&255)*(key+.08*light)+edge+3,
      (c>>8&255)*key+edge+4,(c>>16&255)*(key+.14*ambient-.15*light)+edge*1.09+7);
  }
}

function triangles(g,frame,live,silhouette=null){
  const {depth,pixels,width,height,mask}=frame;
  const a=g.a,words=g.bytes,indices=g.indices;
  const start=silhouette?.start??0,end=silhouette?start+silhouette.n:g.indexCount;
  for(let i=start;i<end;i+=3){
    const p=indices[i]*stride,q=indices[i+1]*stride,r=indices[i+2]*stride;
    const ax=a[p],ay=a[p+1],bx=a[q],by=a[q+1],cx=a[r],cy=a[r+1];
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));
    const x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
    if(x1<x0)continue;
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)));
    const y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
    if(y1<y0)continue;
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay;
    const area=ux*vy-uy*vx;
    if(Math.abs(area)<.00001)continue;
    const du=vy/area,dv=-uy/area,su=-vx/area,sv=ux/area;
    const z=a[p+2],zu=a[q+2]-z,zv=a[r+2]-z;
    const c=words[p+3],d=words[q+3],e=words[r+3];
    for(let y=y0;y<=y1;y++){
      let u=(x0-ax)*du+(y-ay)*su,v=(x0-ax)*dv+(y-ay)*sv;
      let index=y*width+x0;
      for(let x=x0;x<=x1;x++,u+=du,v+=dv,index++){
        const w=1-u-v;
        if(u<-.000001||v<-.000001||w<-.000001)continue;
        const h=z+u*zu+v*zv;
        if(silhouette){
          // Tint each covered pixel once without raising the scenery depth.
          // The usual live pass replaces this tint wherever the hero is visible.
          if(!mask[index]&&h<depth[index]-.07){
            const base=pixels[index];
            pixels[index]=rgb((base&255)*.42+69,(base>>8&255)*.42+122,(base>>16&255)*.42+133);
            mask[index]=1;
          }
          continue;
        }
        if(h<depth[index]-.00001)continue;
        depth[index]=h;
        pixels[index]=c===d&&d===e?c:rgb(
          w*(c&255)+u*(d&255)+v*(e&255),
          w*(c>>8&255)+u*(d>>8&255)+v*(e>>8&255),
          w*(c>>16&255)+u*(d>>16&255)+v*(e>>16&255));
        if(live)mask[index]=words[p+4]>>>28&1;
      }
    }
  }
}

// Recover the world point once, while baking, to keep the joints in the
// floor and the architectural shadows fixed when the player moves.
function lightStone(layer,region){
  const {width,height,depth,pixels,scale,v}=layer;
  const cast=new Uint8Array(width*height);
  const sx=(v.rx*.62-v.rz*.47)*scale,sy=(v.uy-v.ux*.62+v.uz*.47)*scale;
  const harbor=region==='smyrna',diagonal=region==='pergamum';
  for(let row=0,i=0;row<height;row++){
    const up=v.cy+(height*.5-row-.5)/scale;
    for(let col=0;col<width;col++,i++){
      const z=depth[i],h=up*v.uy+z*v.fy;
      if(h>.105){
        const x=col+Math.round(sx*h),y=row+Math.round(sy*h);
        if(x>=0&&x<width&&y>=0&&y<height)cast[x+y*width]=1;
      }
      if(h<-.12||h>.015)continue;
      const right=v.cx+(col+.5-width*.5)/scale;
      const x=right*v.rx+up*v.ux+z*v.fx,t=right*v.rz+up*v.uz+z*v.fz;
      const u=diagonal?(x+t)*.54:harbor?x/.64:x/1.84+.5*(Math.floor(t/1.16)&1);
      const w=diagonal?(t-x)*.54:harbor?t/3.7+.5*(Math.floor(x/.64)&1):t/1.16;
      const a=Math.floor(u),b=Math.floor(w),du=u-a,dv=w-b;
      const joint=Math.min(du,dv,1-du,1-dv);
      const tint=((a*131^b*83)&15)*.006;
      const k=.94+tint+Math.min(0,joint*6-.16)+(dv>.025&&dv<.058?.055:0);
      pixels[i]=dim(pixels[i],k);
    }
  }
  for(let row=1,i=width;row<height-1;row++){
    const up=v.cy+(height*.5-row-.5)/scale;
    for(let col=0;col<width;col++,i++){
      if(up*v.uy+depth[i]*v.fy>.07)continue;
      const shadow=cast[i]+cast[i-1]+cast[i+1]+cast[i-width]+cast[i+width];
      if(shadow)pixels[i]=dim(pixels[i],1-.058*shadow);
    }
  }
}

function bake(g,v,frame,staticScene,key,region){
  const width=frame.width*2,height=frame.height*3,n=width*height;
  const pixels=new Uint32Array(n),depth=new Float32Array(n);
  const layer={width,height,pixels,depth,scale:frame.scale,key,v};
  pixels.fill(0xff231912);
  depth.fill(-Infinity);
  g.reset(true);
  g.inView=()=>true;
  staticScene?.(g);
  project(g,v,layer,false);
  triangles(g,layer,false);
  lightStone(layer,region);

  // Small contact darkening around the bases of walls and scenery.
  const radius=Math.max(2,Math.round(.12*layer.scale)),row=radius*width;
  for(let i=row+radius;i<n-row-radius;i++){
    const z=depth[i]+.39;
    const cover=(depth[i-radius]>z)+(depth[i+radius]>z)+(depth[i-row]>z)+(depth[i+row]>z);
    if(cover)pixels[i]=dim(pixels[i],1-cover*.09);
  }
  return layer;
}

// Both depth buffers use world-space dot(position,eye), so panning or
// zooming a cached screen-space backdrop never changes depth ordering.
function backdrop(frame,layer,v){
  const {width,height,pixels,depth}=frame;
  const step=layer.scale/frame.scale;
  const left=layer.width*.5+(v.cx-layer.v.cx)*layer.scale-(width-1)*.5*step;
  const top=layer.height*.5-(v.cy-layer.v.cy)*layer.scale-(height-1)*.5*step;
  for(let y=0,i=0;y<height;y++){
    const row=Math.floor(top+y*step)*layer.width;
    for(let x=0,offset=left;x<width;x++,i++,offset+=step){
      const index=row+Math.floor(offset);
      pixels[i]=layer.pixels[index];
      depth[i]=layer.depth[index];
    }
  }
  frame.mask.fill(0);
}

function shadows(frame,v,blobs){
  const {width,height,pixels,depth,scale}=frame;
  for(const {x,z,rx,rz,strength} of blobs){
    const px=width*.5+(x*v.rx+z*v.rz-v.cx)*scale;
    const py=height*.5-(x*v.ux+z*v.uz-v.cy)*scale;
    const r=Math.max(rx,rz)*scale*1.55;
    if(r<=0)continue;
    const h=r*v.fy;
    const x0=Math.max(0,Math.floor(px-r)),x1=Math.min(width-1,Math.ceil(px+r*1.45));
    const y0=Math.max(0,Math.floor(py-h)),y1=Math.min(height-1,Math.ceil(py+h));
    const limit=x*v.fx+z*v.fz+.36;
    for(let y=y0;y<=y1;y++){
      const dy=(y-py)/h;
      for(let x=x0;x<=x1;x++){
        const dx=(x-px)/r,index=y*width+x;
        if(depth[index]>limit+dy*r*v.uy)continue;
        const core=Math.max(0,1-1.65*(dx*dx+dy*dy));
        const soft=Math.max(0,1-(dx-.34)**2-dy*dy);
        if(core||soft)pixels[index]=dim(pixels[index],1-strength*(.77*core+.41*soft));
      }
    }
  }
}

function outlines(frame){
  const {pixels,mask,width}=frame;
  for(let i=width+1;i<pixels.length-width-1;i++){
    if(!mask[i]&&(mask[i-1]||mask[i+1]||mask[i-width]||mask[i+width])){
      pixels[i]=dim(pixels[i],.31);
    }
  }
}

// The motion system already freezes poses at the actual dash samples.
// Rasterize each once into a small local depth patch. Reposition the patch
// in camera space as it fades, keeping nearer walls and fighters opaque.
function ghostLayer(){
  const meshes=new WeakMap(),builder=new Builder();
  builder.noInk=true;
  function capture(draw,frame,v){
    builder.reset(true);draw(builder);
    if(!builder.n)return null;
    const scale=Math.min(frame.scale,32),points=builder.a;
    project(builder,v,{width:0,height:0,scale},false);
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let i=0;i<builder.n;i+=stride){
      left=Math.min(left,points[i]);right=Math.max(right,points[i]);
      top=Math.min(top,points[i+1]);bottom=Math.max(bottom,points[i+1]);
    }
    left=Math.floor(left)-1;top=Math.floor(top)-1;
    const width=Math.ceil(right)-left+2,height=Math.ceil(bottom)-top+2;
    if(!(width*height>0&&width*height<260000))return null;
    for(let i=0;i<builder.n;i+=stride){points[i]-=left;points[i+1]-=top}
    const depth=new Float32Array(width*height).fill(-Infinity);
    triangles(builder,{width,height,depth,pixels:new Uint32Array(depth.length)},false);
    const edge=new Uint8Array(depth.length);
    for(let i=width+1;i<depth.length-width-1;i++){
      const h=depth[i];
      if(h===-Infinity)continue;
      const rim=h-Math.min(depth[i-1],depth[i+1],depth[i-width],depth[i+width]);
      edge[i]=48+207*Math.min(1,Math.max(0,rim*6));
    }
    return {width,height,depth,edge,scale,x:v.cx+left/scale,y:v.cy-top/scale};
  }
  return (frame,v,inView,paint)=>{
    const {width,height,scale,depth,image}=frame,data=image.data;
    paint({inView,ghost(key,tint,alpha,draw){
      if(!meshes.has(key))meshes.set(key,capture(draw,frame,v));
      const s=meshes.get(key);
      if(!s)return;
      const step=s.scale/scale,x0=width*.5+(s.x-v.cx)*scale,y0=height*.5+(v.cy-s.y)*scale;
      const x1=Math.max(0,Math.ceil(x0)),x2=Math.min(width,Math.ceil(x0+s.width/step));
      const y1=Math.max(0,Math.ceil(y0)),y2=Math.min(height,Math.ceil(y0+s.height/step));
      const [r,g,b]=hexColor(tint);
      for(let y=y1;y<y2;y++){
        const row=Math.floor((y-y0)*step)*s.width;
        for(let x=x1,i=y*width+x1;x<x2;x++,i++){
          const p=row+Math.floor((x-x0)*step);
          if(!s.edge[p]||s.depth[p]<depth[i]-.025)continue;
          const amount=s.edge[p]*alpha*1.55,o=i*4;
          data[o]+=r*amount;data[o+1]+=g*amount;data[o+2]+=b*amount;
        }
      }
    }});
  };
}

// A moving close-up sees little of a large village. Consecutive triangle
// groups usually belong to the same house, so reject whole invisible blocks.
function shotBlocks(g){
  const groups=[],points=g.a;
  for(let start=0;start<g.indexCount;start+=384){
    const end=Math.min(start+384,g.indexCount);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
    let lo=Infinity,hi=0;
    for(let i=start;i<end;i++){
      const n=g.indices[i],k=n*stride;
      lo=Math.min(lo,n);hi=Math.max(hi,n);
      x0=Math.min(x0,points[k]);x1=Math.max(x1,points[k]);
      y0=Math.min(y0,points[k+1]);y1=Math.max(y1,points[k+1]);
      z0=Math.min(z0,points[k+2]);z1=Math.max(z1,points[k+2]);
    }
    groups.push({start,end,lo,hi,x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,
      w:(x1-x0)/2,h:(y1-y0)/2,d:(z1-z0)/2});
  }
  return groups;
}
function visibleShot(g,v,frame,layer){
  const left=frame.width/(2*frame.scale)+.015,top=frame.height/(2*frame.scale)+.015;
  g.reset(true);
  for(const {start,end,lo,hi,x,y,z,w,h,d} of layer.groups){
    if(Math.abs(x*v.rx+z*v.rz-v.cx)>left+w*Math.abs(v.rx)+d*Math.abs(v.rz)||
      Math.abs(x*v.ux+y*v.uy+z*v.uz-v.cy)>top+w*Math.abs(v.ux)+h*Math.abs(v.uy)+d*Math.abs(v.uz))continue;
    const chunk=layer.bytes.subarray(lo*stride,(hi+1)*stride);
    const shift=g.n/stride-lo;
    g.reserve(g.n+chunk.length);
    g.bytes.set(chunk,g.n);g.n+=chunk.length;
    for(let i=start;i<end;i++)g.indices[g.indexCount++]=layer.indices[i]+shift;
  }
}

// Camera cuts have a moving projection, so a pre-rendered background cannot
// be panned like a battle map. Keep the original vertices for the duration
// of the shot and re-project them directly into the visible rectangle.
function shotFrame(g,v,frame,cam,key,stage,layer){
  if(!layer?.shot||layer.key!==key){
    g.reset(true);g.inView=()=>true;stage?.(g);
    layer={shot:true,key,bytes:g.bytes.slice(0,g.n),indices:g.indices?.slice(0,g.indexCount),groups:shotBlocks(g)};
  }
  visibleShot(g,v,frame,layer);
  const clear=cam.clear;
  frame.pixels.fill(clear?rgb(clear[0]*255,clear[1]*255,clear[2]*255):0xff231912);
  frame.depth.fill(-Infinity);frame.mask.fill(0);
  project(g,v,frame,false);triangles(g,frame,false);
  return layer;
}

export function makeRaster(){
  const g=new Builder(),ghosts=ghostLayer();
  let frame,layer;
  return function draw(ctx,cam,stageKey,staticScene,actors,illuminate,paintGhosts){
    const {width,height}=ctx.canvas,v=rasterView(cam);
    if(!frame||frame.width!==width||frame.height!==height){
      const image=ctx.createImageData(width,height);
      frame={width,height,image,pixels:new Uint32Array(image.data.buffer),
        depth:new Float32Array(width*height),mask:new Uint8Array(width*height)};
      layer=null;
    }
    const scale=frame.scale=height/(cam.size||13);
    const halfWidth=width*.5/scale,halfHeight=height*.5/scale;
    if(cam.direction){
      layer=shotFrame(g,v,frame,cam,stageKey,staticScene,layer);
    }else{
      if(!layer||layer.shot||stageKey!==layer.key||v.fx!==layer.v.fx||v.fy!==layer.v.fy||v.fz!==layer.v.fz||
          scale/layer.scale>1.42||scale/layer.scale<.72||
          Math.abs(v.cx-layer.v.cx)+halfWidth>layer.width*.5/layer.scale||
          Math.abs(v.cy-layer.v.cy)+halfHeight>layer.height*.5/layer.scale){
        layer=bake(g,v,frame,staticScene,stageKey,cam.region);
      }
      backdrop(frame,layer,v);
    }
    g.reset(true);
    g.inView=(x,z,r=2,y=1)=>Math.abs(x*v.rx+z*v.rz-v.cx)<=halfWidth+r&&
      Math.abs(x*v.ux+y*v.uy+z*v.uz-v.cy)<=halfHeight+r;
    actors?.(g);
    shadows(frame,v,g.shadows);
    project(g,v,frame,true);
    // Match the WebGL silhouette at the village gates on software displays.
    if(cam.outdoors&&!cam.direction){
      for(const range of g.silhouettes)if(range.player)triangles(g,frame,false,range);
    }
    triangles(g,frame,true);
    illuminate?.(frame);
    outlines(frame);
    if(paintGhosts)ghosts(frame,v,g.inView,paintGhosts);
    return frame.image;
  };
}
