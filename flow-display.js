// Software display for browsers without WebGL. Use the same live geometry,
// projection, damage glyphs and particle atlas as the accelerated renderer.
import {Builder} from './renderer.js';
import {SpriteBatch,hexColor} from './sprite-batch.js';
import {ATLAS_SIZE,paintAtlas} from './vfx-atlas.js';
import {makeRaster,rasterView} from './flow-raster.js';

const dot=(u,x,y,z)=>u[0]*x+u[1]*y+u[2]*z;
const channel=(n,k)=>(n>>>k)&255;
const clamp=v=>Math.max(0,Math.min(ATLAS_SIZE-1,v|0));

const response=Float32Array.from({length:256},(_,c)=>(255-c)*(.45+c*.0023));

// The software camera is orthographic. The third component of a projected
// point is the dot product with the view direction stored in the z-buffer.
// This keeps a burst behind a pillar from painting the pillar's front face.
function lightSurfaces(frame,cam,cx,cy,{right,up,forward:eye}){
  const {width,height,scale,depth,image}=frame,pixels=image.data;
  const gain=cam.reducedMotion ? .36 : 1;
  function illuminate(p,intensity,radius,color){
    if(!(radius>0&&intensity>0)||p.extinguished)return;
    const y=p.y??.95;
    const x0=cx+scale*dot(right,p.x,y,p.z)-.5,y0=cy-scale*dot(up,p.x,y,p.z)-.5;
    const z=dot(eye,p.x,y,p.z),r=radius*scale;
    const x1=Math.max(0,Math.ceil(x0-r)),x2=Math.min(width-1,Math.floor(x0+r));
    const y1=Math.max(0,Math.ceil(y0-r)),y2=Math.min(height-1,Math.floor(y0+r));
    if(x1>x2||y1>y2)return;
    const [red,green,blue]=hexColor(color),inv=1/(radius*radius),ir=1/(r*r);
    for(let row=y1;row<=y2;row++){
      const dy=(row-y0)*(row-y0)*ir;
      for(let col=x1,i=row*width+x1;col<=x2;col++,i++){
        const dz=depth[i]-z;
        const fade=1-dy-(col-x0)*(col-x0)*ir-dz*dz*inv;
        if(fade<=0)continue;
        const f=intensity*fade*fade/(2.6-1.6*fade);
        const o=i*4;
        // Preserve texture in the brightest parts of the spell.
        pixels[o]+=f*red*response[pixels[o]];
        pixels[o+1]+=f*green*response[pixels[o+1]];
        pixels[o+2]+=f*blue*response[pixels[o+2]];
      }
    }
  }
  for(const p of cam.lights||[])illuminate(p,.34,Math.min(3.6,p.radius||3.6),'#ffad56');
  for(const p of cam.effectLights||[])illuminate(p,gain*Math.min(1.3,p.intensity),p.radius,p.color);
}

// Quarter resolution emission, gathered directly from the luminous atlas
// fragments. Smoke, warning outlines, the HUD and bright stone never bloom.
function lightBuffer(width,height){
  const w=Math.ceil(width/4)+2,h=Math.ceil(height/4)+2;
  const n=3*w*h;
  return {width,height,w,h,emission:new Float32Array(n),blur:new Float32Array(n),temp:new Float32Array(n)};
}
function bloom(img,buffer,strength){
  const {w,h,emission,blur,temp}=buffer,pixel=img.data,stride=3*w;
  // Compress bright overlaps before spreading light. Preserve the color of
  // each hit even when a volley and a skill land on the same frame.
  for(let i=stride;i<emission.length-stride;i+=3){
    const peak=Math.max(emission[i],emission[i+1],emission[i+2]);
    const k=1/(16+.055*peak);
    emission[i]*=k;emission[i+1]*=k;emission[i+2]*=k;
  }
  function spread(src,dst,step){
    for(let y=1;y<h-1;y++){
      const start=y*stride+3,end=start+stride-6;
      for(let i=start;i<end;i++){
        const a=i-3*step<start?i:i-3*step,b=i+3*step>=end?i:i+3*step;
        temp[i]=(.5*src[i]+.25*(src[a]+src[b]));
      }
    }
    for(let y=1;y<h-1;y++){
      const start=y*stride+3,end=start+stride-6;
      const prev=y<=step?0:stride*step,next=y+step>=h-1?0:stride*step;
      for(let i=start;i<end;i++)dst[i]=.5*temp[i]+.25*(temp[i-prev]+temp[i+next]);
    }
  }
  spread(emission,blur,1);
  spread(blur,emission,2);
  for(let i=stride;i<emission.length-stride;i++)emission[i]=strength*(.69*blur[i]+.68*emission[i]);
  // Bilinear expansion. Skip empty strips, so the work tracks spark size.
  for(let y=0;y<img.height;y++){
    const v=(y+2.5)*.25,row=(v|0)*stride,fy=v-(v|0);
    for(let x=-2,i=row;x<img.width;x+=4,i+=3){
      const r=emission[i]*(1-fy)+emission[i+stride]*fy;
      const g=emission[i+1]*(1-fy)+emission[i+stride+1]*fy;
      const b=emission[i+2]*(1-fy)+emission[i+stride+2]*fy;
      const R=emission[i+3]*(1-fy)+emission[i+stride+3]*fy;
      const G=emission[i+4]*(1-fy)+emission[i+stride+4]*fy;
      const B=emission[i+5]*(1-fy)+emission[i+stride+5]*fy;
      if(r+g+b+R+G+B<1)continue;
      for(let j=Math.max(0,-x);j<4&&x+j<img.width;j++){
        const t=(j+.5)*.25,o=(y*img.width+x+j)*4;
        pixel[o]+=(r+(R-r)*t)*(1-pixel[o]/255);
        pixel[o+1]+=(g+(G-g)*t)*(1-pixel[o+1]/255);
        pixel[o+2]+=(b+(B-b)*t)*(1-pixel[o+2]/255);
      }
    }
  }
}

function composite(img,atlas,batch,scale,cx,cy,overlap,glow){
  const {right,up}=batch;
  const light=glow?.emission;
  if(light)light.fill(0);
  const src=batch.data,words=batch.words,w=img.width,h=img.height,pix=img.data;
  const sx=i=>cx+scale*(right[0]*src[i]+right[2]*src[i+2]);
  const sy=i=>cy-scale*(up[0]*src[i]+up[1]*src[i+1]+up[2]*src[i+2]);
  function triangle(i,j,k){
    const x=sx(i),y=sy(i),bx=sx(j),by=sy(j),cx=sx(k),cy=sy(k);
    const x0=Math.max(0,Math.ceil(Math.min(x,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(x,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(y,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(y,by,cy)-.5));
    if(x1<x0||y1<y0)return;
    const det=(bx-x)*(cy-y)-(cx-x)*(by-y);
    if(Math.abs(det)<.01)return;
    const bs=(cy-y)/det,bt=(x-cx)/det,cs=(y-by)/det,ct=(bx-x)/det;
    const u=src[i+3]*ATLAS_SIZE,v=src[i+4]*ATLAS_SIZE;
    const bu=src[j+3]*ATLAS_SIZE-u,bv=src[j+4]*ATLAS_SIZE-v,cu=src[k+3]*ATLAS_SIZE-u,cv=src[k+4]*ATLAS_SIZE-v;
    const p=words[i+5],q=words[j+5],r=words[k+5];
    const red=channel(p,0),green=channel(p,8),blue=channel(p,16),alpha=channel(p,24);
    const br=channel(q,0)-red,bg=channel(q,8)-green,bb=channel(q,16)-blue,ba=channel(q,24)-alpha;
    const cr=channel(r,0)-red,cg=channel(r,8)-green,cb=channel(r,16)-blue,ca=channel(r,24)-alpha;
    for(let py=y0;py<=y1;py++){
      let b=(x0+.5-x)*bs+(py+.5-y)*bt,c=(x0+.5-x)*cs+(py+.5-y)*ct;
      for(let px=x0,o=(w*py+x0)*4;px<=x1;px++,o+=4,b+=bs,c+=cs){
        if(b<0||c<0||b+c>1)continue;
        const t=(clamp(v+b*bv+c*cv)*ATLAS_SIZE+clamp(u+b*bu+c*cu))*4;
        const body=atlas[t]/127.5,core=atlas[t+1]/127.5;
        const a=alpha+b*ba+c*ca;
        if(!body&&!core&&!a)continue;
        const rr=red+b*br+c*cr,gg=green+b*bg+c*cg,bl=blue+b*bb+c*cb;
        const peak=core*Math.max(rr,gg,bl);
        let R=body*rr+.8*peak,G=body*gg+.76*peak,B=body*bl+.69*peak;
        let left=1-a*atlas[t+2]/65025;
        if(light&&a<.5&&Math.max(R,G,B)>20){
          const index=(((py>>2)+1)*glow.w+(px>>2)+1)*3;
          light[index]+=R;light[index+1]+=G;light[index+2]+=B;
        }
        if(overlap&&a<.5){
          const power=Math.max(R,G,B),gain=1/(1.3+.6*power/255);
          R*=gain;G*=gain;B*=gain;left=1-.88*power*gain/255;
        }
        pix[o]=pix[o]*left+R;pix[o+1]=pix[o+1]*left+G;pix[o+2]=pix[o+2]*left+B;
      }
    }
  }
  for(let i=0;i<batch.n*24;i+=24){
    triangle(i,i+6,i+12);triangle(i,i+12,i+18);
  }
}
function paintLabels(ctx,b,scale,cx,cy,{right,up}){
  const src=b.a;
  const x=i=>cx+scale*(right[0]*src[i]+right[2]*src[i+2]);
  const y=i=>cy-scale*(up[0]*src[i]+up[1]*src[i+1]+up[2]*src[i+2]);
  let prev=null;
  for(let i=0;i<b.n;i+=18){
    const color=b.bytes[i+3];
    if(prev!==color){
      if(prev!==null)ctx.fill();
      ctx.fillStyle='rgba('+[channel(color,0),channel(color,8),channel(color,16),channel(color,24)/255].join(',')+')';
      ctx.beginPath();prev=color;
    }
    ctx.moveTo(x(i),y(i));ctx.lineTo(x(i+6),y(i+6));ctx.lineTo(x(i+12),y(i+12));ctx.closePath();
  }
  if(prev!==null)ctx.fill();
}
export function softwareDisplay(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('화면을 열 수 없습니다.');
  canvas.style.imageRendering='pixelated';
  const raster=makeRaster(),batch=new SpriteBatch(),labels=new Builder(),atlas=paintAtlas();
  let scale=1,cx=0,cy=0,glow;
  function render(cam={},key,stage,actors,lights,warning,extra={}){
    extra??={};
    const v=rasterView(cam);
    batch.setCamera([v.rx,0,v.rz],[v.ux,v.uy,v.uz],[v.fx,v.fy,v.fz]);
    const vw=Math.max(1,canvas.clientWidth||canvas.width||1),vh=Math.max(1,canvas.clientHeight||canvas.height||1);
    const quality=cam.outdoors&&cam.direction ? .72 : cam.pixelScale<=.75 ? .81 : 1;
    const ratio=Math.min(1,680*quality/vw,410*quality/vh);
    const width=Math.max(1,Math.round(vw*ratio)),height=Math.max(1,Math.round(vh*ratio));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    scale=height/(cam.size||13);
    const dx=v.cx,dy=v.cy;
    cx=width*.5-scale*dx;cy=height*.5+scale*dy;
    labels.reset();
    labels.viewport={x:dx,y:dy,halfWidth:width/(scale*2),halfHeight:height/(scale*2),pixel:1/scale};
    const img=raster(ctx,cam,key,stage,g=>{
      g.damageLabels=labels;actors?.(g);warning?.(g);lights?.(g);
    },frame=>lightSurfaces(frame,cam,cx,cy,batch),cam.reducedMotion?null:extra.ghosts);
    if(!glow||glow.width!==width||glow.height!==height)glow=lightBuffer(width,height);
    batch.reset();
    extra.sprites?.(batch);
    const active=extra.bloom&&batch.n>0;
    composite(img,atlas,batch,scale,cx,cy,extra.contactLight,active?glow:null);
    if(active)bloom(img,glow,(cam.reducedMotion ? .24 : 1)*(typeof extra.bloom==='number'?extra.bloom:1));
    batch.reset();
    extra.prioritySprites?.(batch);
    composite(img,atlas,batch,scale,cx,cy,0);
    ctx.putImageData(img,0,0);
    paintLabels(ctx,labels,scale,cx,cy,batch);
  }
  function project(x,y,z){
    const {right,up}=batch;
    return {x:(cx+scale*dot(right,x,y,z))*(canvas.clientWidth||canvas.width)/canvas.width,
      y:(cy-scale*dot(up,x,y,z))*(canvas.clientHeight||canvas.height)/canvas.height};
  }
  return {render,project,software:true,frameSize:()=>[canvas.width,canvas.height]};
}
