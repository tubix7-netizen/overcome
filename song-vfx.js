import {packColor,hexColor} from './sprite-batch.js';
import {spawn} from './particles.js';
import {TAU,clamp} from './fx-shape.js';
import {SPRITES as sprite} from './vfx-atlas.js';
// The look of a sung verse. song-fight.js decides every contact; this module
// reads the views it leaves behind. A song grows in layers as it is sung:
// one voice, a second colour, a trailing refrain, and a crown of light.
const light=(hex,k)=>{const [r,g,b]=hexColor(hex);return packColor(r*k,g*k,b*k)};
const paint=(hex,a,k=1)=>{const [r,g,b]=hexColor(hex);return packColor(r*k*a,g*k*a,b*k*a,a)};
const rand=(a,b)=>a+Math.random()*(b-a);
const ahead=(p,angle,forward,right=0)=>({x:p.x+Math.sin(angle)*forward+Math.cos(angle)*right,z:p.z+Math.cos(angle)*forward-Math.sin(angle)*right});
const ease=p=>1-(1-p)*(1-p);
// core: hottest line, body: the element itself, deep: its shadow side, ink: a
// dark backing that keeps light readable on a bright floor.
export const songPalettes={
  fire:{core:'#fff3c4',body:'#ff9a3c',deep:'#e8401c',ink:'#2a0a10',mote:'flame',spark:'spark4'},
  frost:{core:'#f2fdff',body:'#7fd8ff',deep:'#3f7dff',ink:'#0a1734',mote:'snow',spark:'shard'},
  storm:{core:'#fdf4ff',body:'#c08bff',deep:'#5f58ff',ink:'#150a32',mote:'spark4',spark:'streak'},
  light:{core:'#fffbe6',body:'#ffd86a',deep:'#ff9e3d',ink:'#2b1a0c',mote:'spark8',spark:'spark4'},
  spirit:{core:'#eefff2',body:'#74f0a6',deep:'#1fb59a',ink:'#062119',mote:'wisp',spark:'mote'},
  wind:{core:'#f6fffd',body:'#9df3e4',deep:'#4aa6d8',ink:'#08222b',mote:'petal',spark:'crescent'}
};
const pal=f=>songPalettes[f.hue]||songPalettes.light;
const lit=f=>f.grand?1.25:1;

// A written note: head, stem and flag. Built from three sprites.
export function drawNote(sb,x,y,z,size,color,flags=1){
  const R=sb.right,U=sb.up,h=size*.34,s=size*1.05;
  sb.billboard(x,y,z,size*.86,'dot',color,.42,.74);
  const bx=x+R[0]*h,by=y+R[1]*h,bz=z+R[2]*h;
  sb.axial(bx+U[0]*s*.5,by+U[1]*s*.5,bz+U[2]*s*.5,...U,s*.55,size*.09,'bolt',color);
  for(let i=0;i<flags;i++){
    const q=s*(1-.26*i),tx=bx+U[0]*q,ty=by+U[1]*q,tz=bz+U[2]*q;
    sb.axial(tx+(R[0]-U[0]*.7)*size*.22,ty+(R[1]-U[1]*.7)*size*.22,tz+(R[2]-U[2]*.7)*size*.22,R[0]-U[0]*.8,R[1]-U[1]*.8,R[2]-U[2]*.8,size*.33,size*.17,'lens',color);
  }
}
// An upright wall that follows a circle or an arc on the floor.
function rim(sb,c,r,from,to,n,low,high,name,color,upper=color){
  const outer=[],inner=[];
  for(let i=0;i<=n;i++){
    const a=from+(to-from)*i/n,x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r;
    outer.push([x+Math.sin(a)*high*.22,low+high,z+Math.cos(a)*high*.22]);inner.push([x,low,z]);
  }
  sb.band(outer,inner,upper,name,color);
}
// A flat arc with soft ends, lying on the floor.
function sweep(sb,c,r,width,from,to,n,y,name,hex,k){
  const outer=[],inner=[],tone=[];
  for(let i=0;i<=n;i++){
    const u=i/n,a=from+(to-from)*u,s=Math.sin(a),z=Math.cos(a);
    outer.push([c.x+s*(r+width),y,c.z+z*(r+width)]);inner.push([c.x+s*(r-width),y,c.z+z*(r-width)]);
    tone.push(light(hex,k*Math.sin(Math.PI*clamp(u*1.04-.02))));
  }
  sb.band(outer,inner,tone,name);
}

const draw={
  lance(sb,f,t,now,P){
    const wait=clamp((f.held-now)/.35),fly=now>=f.held,k=lit(f)*(fly?1:.55+.45*(1-wait)),long=(fly?1.28:.85)*f.size,dx=Math.sin(f.angle),dz=Math.cos(f.angle);
    sb.decal(f.x,.12,f.z,.8*f.size,'dot',paint('#07040d',.34),0);
    if(!fly){
      // Each spear is called out of a small upright seal.
      sb.plane(f.x-dx*.2,f.y,f.z-dz*.2,dz*.52,0,-dx*.52,0,.52,0,'rune',light(P.body,.85*(1-wait)));
    }else{
      sb.axial(f.x-dx*1.15,f.y,f.z-dz*1.15,dx,0,dz,1.9*f.size,.62*f.size,'comet',light(P.body,1.05*k),light(P.deep,0));
      if(f.stage>=2)for(const s of [-1,1])sb.axial(f.x-dx*1.2+dz*s*.17,f.y,f.z-dz*1.2-dx*s*.17,dx,0,dz,1.3,.17,'streak',light(P.deep,.95*k),light(P.deep,0));
    }
    sb.axial(f.x,f.y,f.z,dx,0,dz,long,.46*f.size,'lens',paint(P.ink,.62));
    sb.axial(f.x,f.y,f.z,dx,0,dz,long*.96,.38*f.size,'lens',light(P.body,1.35*k));
    sb.axial(f.x+dx*long*.55,f.y,f.z+dz*long*.55,dx,0,dz,long*.50,.24*f.size,'comet',light(P.core,1.4*k),light(P.body,.2));
    sb.billboard(f.x+dx*long*.72,f.y,f.z+dz*long*.72,(.5+.12*Math.sin(t*23+f.id))*f.size*(f.grand?1.5:1),P.spark==='streak'?'spark4':P.spark,light(P.core,.9*k),t*5+f.id);
  },
  ring(sb,f,t,now,P){
    const u=clamp((now-f.from)/(f.span||.4)),r=f.size*ease(u),out=1-clamp((now-f.from-(f.span||.4)*.72)/.34),k=lit(f)*out;
    if(r<.05||k<=0)return;
    sb.decal(f.x,.121,f.z,r*2.06,'dot',paint(P.ink,.40*out),0);
    sb.decal(f.x,.126,f.z,r*2.22,'shock',light(P.body,.95*k),t);
    rim(sb,f,r,0,TAU,30,.05,.78+.5*(1-u)+(f.grand?.55:0),'trail',light(P.body,.95*k),light(P.deep,0));
    rim(sb,f,r*1.01,0,TAU,30,.05,.26,'trail',light(P.core,1.0*k),light(P.body,.2*k));
    if(f.stage>=1)sb.decal(f.x,.130,f.z,r*1.5,'ring',light(P.deep,.8*k),-t);
    if(f.stage>=2)sweepRays(sb,f,r,t,P,k);
    const n=f.stage>=2?14:9;
    for(let i=0;i<n;i++){const a=i*TAU/n+t*.8;sb.billboard(f.x+Math.sin(a)*r,.42+.25*Math.sin(i*2.4+t*9),f.z+Math.cos(a)*r,.62*f.size/3.4,P.mote,light(i%3?P.body:P.core,.85*k),P.mote==='flame'||P.mote==='wisp'?0:a+t*3,P.mote==='flame'||P.mote==='wisp'?1.5:1)}
  },
  pillar(sb,f,t,now,P){
    const up=clamp((now-f.from)/.2),left=clamp((f.until-now)/.22),k=lit(f)*Math.min(up,left),beat=1-clamp(((now-f.from-.2)%.3)/.3),tall=(4.2+(f.grand?1.6:0))*ease(up),r=f.size;
    if(now<f.from)return;
    sb.decal(f.x,.121,f.z,r*2.2,'dot',paint(P.ink,.5*left),0);
    sb.decal(f.x,.127,f.z,r*(2.1+.5*(1-up)),'seal',light(P.body,(.55+.6*beat)*k),t*.9);
    if(f.stage>=1)sb.decal(f.x,.131,f.z,r*2.75,'halo',light(P.deep,.75*k),-t*.7);
    if(now-f.from<.2)return;
    sb.decal(f.x,.134,f.z,r*(1.1+1.5*(1-beat)),'shock',light(P.core,.9*beat*k),0);
    sb.axial(f.x,tall*.5,f.z,0,1,0,tall*.5,r*.62,'ray',paint(P.ink,0),paint(P.ink,.55*left));
    for(const [w,hex,g] of [[1.9,P.deep,.95],[1.3,P.body,1.35],[.62,P.core,1.55]])
      sb.axial(f.x,tall*.5,f.z,0,1,0,tall*.5,r*w*(.62+.24*beat)*.62,'ray',light(hex,g*.34*k),light(hex,g*k));
    for(let i=0;i<3;i++){const u=((now-f.from)*1.7+i/3)%1;sb.decal(f.x,.2+tall*.8*u,f.z,r*(1.05-.3*u),'ring',light(P.core,.95*k*(1-u)),0)}
    if(f.stage>=2)for(let i=0;i<4;i++){const a=i*TAU/4+t*2.2;sb.axial(f.x+Math.sin(a)*r*.62,tall*.31,f.z+Math.cos(a)*r*.62,0,1,0,tall*.31,.13*r,'ray',light(P.body,0),light(P.core,.8*k))}
    for(let i=0;i<5;i++){const q=(t*1.4+i*.2)%1,a=i*2.4+t*2;sb.billboard(f.x+Math.sin(a)*r*.52,.2+q*tall*.7,f.z+Math.cos(a)*r*.52,.44*(1-q*.5),P.mote,light(P.core,.8*(1-q)*k),0,1.25)}
  },
  blade(sb,f,t,now,P){
    const left=clamp((f.until-now)/.35),inn=clamp((now-(f.until-4.5))/.25),k=lit(f)*left*inn,r=f.size*.72;
    sb.decal(f.x,.121,f.z,f.size*1.9,'dot',paint(P.ink,.34*left),0);
    sb.decal(f.x,.124,f.z,f.size*2.05,'ring',light(P.deep,.55*k),0);
    if(f.stage>=1)sb.decal(f.x,.126,f.z,f.size*1.46,'halo',light(P.body,.30*k),-f.spin*.3);
    for(let i=0;i<f.count;i++){
      const a=f.spin+i*TAU/f.count,pts=[],wide=[],tone=[],n=9,arc=Math.min(1.5,TAU/f.count*.82);
      for(let j=0;j<=n;j++){const u=j/n,b=a-arc*(1-u);pts.push([f.x+Math.sin(b)*r,.86+.10*Math.sin(b*2+i),f.z+Math.cos(b)*r]);wide.push(.10+.78*u);tone.push(light(P.body,1.05*k*u**1.6))}
      sb.ribbon(pts,wide,tone,'trail','flat');
      const x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r,out=a+.55,dx=Math.sin(out),dz=Math.cos(out);
      sb.axial(x,.9,z,dx,.10,dz,.86*f.size/1.95,.44,'lens',paint(P.ink,.7*left));
      sb.axial(x,.9,z,dx,.10,dz,.82*f.size/1.95,.36,'lens',light(P.body,1.35*k));
      sb.axial(x+dx*.1,.92,z+dz*.1,dx,.10,dz,.70*f.size/1.95,.13,'lens',light(P.core,1.5*k),light(P.core,.4*k));
      sb.billboard(x+dx*.5,.98,z+dz*.5,.40+(f.grand?.25:0),'spark4',light(P.core,.75*k),t*4+i);
    }
  },
  star(sb,f,t,now,P){
    const p=clamp(1-(f.land-now)/.36),done=clamp((now-f.land)/.42),r=f.size,big=f.grand?1.35:1;
    if(now<f.land){
      const drop=1-p,y=.3+8*drop,x=f.x+3.0*drop,z=f.z-1.6*drop,dir=[-3/8.6,-8/8.6,1.6/8.6],long=(1.3+1.6*p)*big;
      sb.decal(f.x,.123,f.z,r*(1.9-.5*p),'ring',light(P.body,.35+.5*p),0);
      sb.axial(x-dir[0]*long*.8,y-dir[1]*long*.8,z-dir[2]*long*.8,...dir,long,.36*big,'comet',light(P.body,1.05),light(P.deep,0));
      sb.axial(x-dir[0]*long*.5,y-dir[1]*long*.5,z-dir[2]*long*.5,...dir,long*.6,.13*big,'comet',light(P.core,1.3),light(P.core,0));
      sb.billboard(x,y,z,.95*big,'spark8',light(P.core,1.15),t*6+f.id);
      return;
    }
    const k=(1-done)*lit(f);
    sb.decal(f.x,.122,f.z,r*2.1,'dot',paint(P.ink,.46*(1-done)),0);
    sb.decal(f.x,.128,f.z,r*(1.0+1.5*ease(done)),'shock',light(P.body,1.05*k),f.id);
    sb.decal(f.x,.131,f.z,r*(1.7+.6*done),f.stage>=2?'sun':'burst',light(P.core,.7*k),f.id);
    sb.axial(f.x,1.05*big,f.z,0,1,0,1.05*big*(1+done),.30*(1-done*.6),'ray',light(P.body,0),light(P.core,1.05*k));
    sb.billboard(f.x,.6,f.z,1.5*(1-done*.4)*big,'spark8',light(P.core,.95*k),f.id+t);
  },
  wave(sb,f,t,now,P){
    const left=clamp((f.until-now)/.25),k=lit(f)*left,half=f.size*.5,dx=Math.sin(f.angle),dz=Math.cos(f.angle),n=12;
    const row=(back,h,low=0)=>Array.from({length:n+1},(_,i)=>{const u=i/n*2-1,bend=back+.85*u*u*half*.55,q=ahead(f,f.angle,-bend,u*half);return [q.x,low+h*(1-.62*u*u)*(1+.10*Math.sin(t*15+i*1.7)),q.z]});
    sb.decal(f.x-dx*.7,.122,f.z-dz*.7,f.size*1.05,'dot',paint(P.ink,.42*left),f.angle,2.6);
    for(let i=1;i<=3;i++)sb.decal(f.x-dx*.62*i,.125,f.z-dz*.62*i,f.size*(1-.13*i),'fan',light(i%2?P.deep:P.body,.55*k*(1-.24*i)),f.angle,1.1);
    const high=1.45+(f.grand?.7:0),foot=row(.35,0,.06),mid=row(.12,high*.62),crest=row(-.30,high);
    sb.band(mid,foot,light(P.body,.9*k),'zone',light(P.deep,.72*k));
    sb.band(crest,mid,light(P.core,.95*k),'zone',light(P.body,.9*k));
    sb.ribbon(crest,.30,light(P.core,1.2*k),'trail');
    if(f.stage>=2)sb.ribbon(row(.62,high*.55),.24,light(P.deep,.9*k),'trail');
    for(let i=0;i<=8;i++){const c=crest[Math.round(i*n/8)];sb.billboard(c[0],c[1]+.06*Math.sin(t*19+i*2),c[2],.44+.16*Math.sin(i*3.1+t*11),P.mote,light(P.core,.8*k),P.mote==='flame'||P.mote==='wisp'?0:i+t*4,1.2)}
  },
  arc(sb,f,t,now,P){
    const span=f.thick?.34:.22,left=clamp((f.until-now)/span),k=left*lit(f)*(f.thick?1:.8),dx=f.toX-f.x,dz=f.toZ-f.z,l=Math.hypot(dx,dz)||1,n=7;
    const seed=f.id*7+Math.floor(t*24),jag=(q,w)=>Array.from({length:n+1},(_,i)=>{const u=i/n,s=i&&i<n?(Math.sin((seed+i*3.7+q)*12.99)*43758.5%1)*w:0;return [f.x+dx*u-dz/l*s,.95+.42*Math.sin(u*Math.PI)+s*.5,f.z+dz*u+dx/l*s]});
    sb.ribbon(jag(1,.42),f.thick?.40:.26,light(P.deep,.8*k),'trail');
    sb.ribbon(jag(1,.42),f.thick?.17:.12,light(P.body,1.15*k),'bolt');
    const inner=jag(2,.24);sb.ribbon(inner,.08,light(P.core,1.35*k),'bolt');
    sb.billboard(f.toX,1,f.toZ,(f.thick?1.25:.8)*(1.2-.4*left)*(f.grand?1.3:1),'spark8',light(P.core,.95*k),seed);
    if(f.thick)sb.decal(f.toX,.127,f.toZ,1.7*(1.3-.5*left),'shock',light(P.body,.75*k),0);
  },
  dove(sb,f,t,now,P){
    if(now<f.held)return;
    const flap=Math.sin(t*17+f.phase),dx=Math.sin(f.angle),dz=Math.cos(f.angle),k=lit(f)*clamp((f.until-now)/.2)*(f.back?.72:1),s=.66*f.size*(f.grand?1.3:1),wingTone=paint(P.core,.92*clamp(k)),tipTone=paint(P.body,.85*clamp(k));
    const past=f.path||(f.path=[]);
    if(f.pathAt!==now){f.pathAt=now;past.push([f.x,f.y,f.z]);if(past.length>9)past.shift()}
    if(past.length>2){const n=past.length-1;sb.ribbon(past,past.map((_,i)=>.04+.26*i/n),past.map((_,i)=>light(P.body,.7*k*(i/n)**1.5)),'trail');}
    // Two wings beat on either side of a small body of light.
    for(const side of [-1,1]){
      const tip=.55+.55*flap,ux=dz*side*s,uz=-dx*side*s;
      sb.quad(f.x+dx*s*.55,f.y,f.z+dz*s*.55,f.x+ux*1.5+dx*s*.25,f.y+s*tip,f.z+uz*1.5+dz*s*.25,
        f.x+ux*1.5-dx*s*.55,f.y+s*tip,f.z+uz*1.5-dz*s*.55,f.x-dx*s*.4,f.y,f.z-dz*s*.4,sprite.eagleWing,wingTone,tipTone);
    }
    sb.axial(f.x,f.y,f.z,dx,0,dz,s*.78,s*.30,'drop',wingTone);
    sb.axial(f.x,f.y+.02,f.z,dx,0,dz,s*.95,s*.26,'comet',light(P.core,1.1*k),light(P.body,.3*k));
    sb.billboard(f.x,f.y,f.z,s*1.9,'glow',light(P.body,.42*k));
  },
  gale(sb,f,t,now,P){
    const left=clamp((f.until-now)/.3),inn=clamp((now-(f.until-2.4))/.3),k=lit(f)*Math.min(left,inn),r=f.size,high=2.5+(f.grand?.9:0),arms=f.stage>=2?4:3;
    sb.decal(f.x,.122,f.z,r*2.1,'dot',paint(P.ink,.46*left),0);
    sb.decal(f.x,.127,f.z,r*2.35,'swirl',light(P.body,.8*k),-t*6);
    if(f.stage>=1)sb.decal(f.x,.131,f.z,r*1.6,'swirl',light(P.deep,.8*k),-t*8.5+2);
    for(let i=0;i<arms;i++){
      const pts=[],wide=[],tone=[],n=15;
      for(let j=0;j<=n;j++){const u=j/n,a=i*TAU/arms+t*8.5+u*4.4,q=r*(.26+.66*u);pts.push([f.x+Math.sin(a)*q,.12+high*u,f.z+Math.cos(a)*q]);wide.push(.22+.42*u);tone.push(light(i%2?P.deep:P.body,1.0*k*Math.sin(Math.PI*(.08+.86*u))))}
      sb.ribbon(pts,wide,tone,'trail');
      sb.ribbon(pts,wide.map(w=>w*.26),tone.map((_,j)=>light(P.core,1.05*k*Math.sin(Math.PI*(.08+.86*j/n)))),'bolt');
    }
    for(let i=0;i<7;i++){const u=(t*.9+i/7)%1,a=t*9+i*2.2,q=r*(.3+.7*u);sb.billboard(f.x+Math.sin(a)*q,.2+high*u,f.z+Math.cos(a)*q,.36,P.mote,light(P.core,.85*k*(1-u*.6)),a,1.1)}
  },
  horn(sb,f,t,now,P){
    const age=clamp(1-(f.until-now)/.55),k=lit(f);
    sb.decal(f.x+Math.sin(f.angle)*f.size*.5,.122,f.z+Math.cos(f.angle)*f.size*.5,f.size*1.7,'fan',paint(P.ink,.36*(1-age)),f.angle,f.size*1.1);
    const n=f.stage>=2?5:4;
    for(let i=0;i<n;i++){
      const u=clamp(age*1.5-i*.13);if(u<=0||u>=1)continue;
      const r=.5+f.size*ease(u)*.98,g=k*(1-u)**.8,hex=i%2?P.deep:P.body;
      rim(sb,f,r,f.angle-1,f.angle+1,12,.08,1.25*(1-.45*u)+(f.grand?.5:0),'trail',light(hex,1.1*g),light(hex,0));
      sweep(sb,f,r,.24,f.angle-1,f.angle+1,14,.128,'trail',P.core,1.1*g);
    }
    const m=ahead(f,f.angle,.75);
    sb.billboard(m.x,1.15,m.z,1.9*(1-age*.5)*(f.grand?1.3:1),'flare',light(P.core,1.0*(1-age)*k));
    for(let i=0;i<3;i++){const u=clamp(age*1.25-i*.10),q=ahead(f,f.angle+(i-1)*.55,.8+f.size*.8*u);if(u>0&&u<1)drawNote(sb,q.x,1.2+.5*Math.sin(u*Math.PI),q.z,.42,light(P.core,1.1*(1-u)*k),i%2+1)}
  },
  wing(sb,f,t,now,P){
    const left=clamp((f.until-now)/.22),inn=clamp((now-(f.until-2.5))/.28),open=ease(inn)*(.94+.06*Math.sin(t*5)),k=lit(f)*Math.min(inn,left),a=f.angle||0,back=ahead(f,a,-.24);
    sb.decal(f.x,.124,f.z,2.5,'halo',light(P.body,.62*k),t*.6);
    if(f.stage>=1)sb.decal(f.x,.128,f.z,3.3,'ring',light(P.deep,.5*k),0);
    const rows=f.stage>=2?3:2,n=6,scale=f.grand?1.3:1;
    for(const side of [-1,1])for(let r=rows-1;r>=0;r--)for(let i=0;i<n;i++){
      const u=i/(n-1),raise=(1.18-1.42*u)*open+.08*Math.sin(t*4+i*.5),long=(1.28-.34*r)*(1-.36*Math.abs(u-.3))*scale*open;
      const sx=Math.cos(a)*side,sz=-Math.sin(a)*side,dx=sx*Math.cos(raise)-Math.sin(a)*.34,dy=Math.sin(raise),dz=sz*Math.cos(raise)-Math.cos(a)*.34;
      sb.axial(back.x+dx*(.24+long*.5),1.12+dy*(.24+long*.5)-.07*r,back.z+dz*(.24+long*.5),dx,dy,dz,long*.62,.15*scale,'lens',light(r?P.body:P.core,(r?.78:.72)*k),light(P.deep,.45*k));
    }
    sb.billboard(back.x,1.2,back.z,1.5*scale,'glow',light(P.body,.40*k));
  },
  vine(sb,f,t,now,P){
    const g=clamp(1-(f.grown-now)/.26),left=clamp((f.until-now)/.35),k=lit(f)*left,dx=f.toX-f.x,dz=f.toZ-f.z,l=Math.hypot(dx,dz)||1,n=14,pts=[];
    for(let i=0;i<=n;i++){const u=i/n*g,s=Math.sin(u*9+f.phase)*.34*Math.sin(Math.PI*u);pts.push([f.x+dx*u-dz/l*s,.15+.16*Math.abs(Math.sin(u*12)),f.z+dz*u+dx/l*s])}
    sb.ribbon(pts,.36,paint(P.ink,.72*left),'trail','flat');
    sb.ribbon(pts,.24,light(P.deep,.95*k),'trail','flat');
    sb.ribbon(pts,.10,light(P.core,1.0*k),'bolt','flat');
    for(let i=2;i<n;i+=2){const q=pts[i],s=i%4?1:-1;sb.decal(q[0]-dz/l*s*.22,.2,q[2]+dx/l*s*.22,.44,'petal',light(P.body,.95*k),i*1.3+f.phase)}
    if(g<1)return;
    // The vine climbs the foe it has reached.
    const climb=[],up=clamp((now-f.grown)/.2);
    for(let i=0;i<=12;i++){const u=i/12*up,a=u*9+f.phase,r=.62-.16*u;climb.push([f.toX+Math.sin(a)*r,.12+1.5*u,f.toZ+Math.cos(a)*r])}
    sb.ribbon(climb,.24,light(P.deep,.95*k),'trail');sb.ribbon(climb,.09,light(P.core,1.05*k),'bolt');
    for(let i=3;i<=12;i+=3)sb.billboard(...climb[i],f.stage>=2?.5:.34,'petal',light(i%2?P.core:P.body,.9*k),i+t);
    sb.decal(f.toX,.128,f.toZ,1.8,'ring',light(P.body,.65*k),0);
  },
  // Small answers -------------------------------------------------------------
  pierce(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.3),k=(1-p)*lit(f),dx=Math.sin(f.angle),dz=Math.cos(f.angle);
    sb.axial(f.x+dx*.6*p,1,f.z+dz*.6*p,dx,0,dz,1.35*f.size*(.6+.6*p),.34*(1-p),'lens',light(P.core,1.3*k),light(P.body,.4*k));
    sb.plane(f.x,1,f.z,dz*(.4+.9*p),0,-dx*(.4+.9*p),0,.4+.9*p,0,'ring',light(P.body,.95*k));
    sb.billboard(f.x,1,f.z,(1.1+.5*p)*(f.grand?1.35:1),'strikeBurst',light(P.core,.85*k),-f.angle+Math.PI/2);
  },
  spark(sb,f,t,now,P){const p=1-clamp((f.until-now)/.26);sb.billboard(f.x,1,f.z,f.size*(1+p),P.spark==='streak'?'spark8':'spark4',light(P.core,1.1*(1-p)),f.id)},
  nick(sb,f,t,now,P){const p=1-clamp((f.until-now)/.2);sb.axial(f.x,1,f.z,Math.sin(f.angle),.25,Math.cos(f.angle),.75+.3*p,.16*(1-p),'lens',light(P.core,1.2*(1-p)))},
  sharp(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.3),k=1-p;
    for(const s of [-1,1])sb.axial(f.x,1.05,f.z,sb.right[0]+sb.up[0]*s,sb.right[1]+sb.up[1]*s,sb.right[2]+sb.up[2]*s,1.15+.5*p,.15*k,'lens',light('#ffffff',1.25*k),light(P.body,.7*k));
  },
  bloom(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.5),k=1-p;
    sb.decal(f.x,.128,f.z,f.size*2*ease(p),'shock',light(P.body,.95*k),0);
    for(let i=0;i<8;i++){const a=i*TAU/8+f.id,r=f.size*.8*ease(p);sb.billboard(f.x+Math.sin(a)*r,.4+.7*Math.sin(p*Math.PI),f.z+Math.cos(a)*r,.62*k,'petal',light(i%2?P.body:P.core,1.0*k),a)}
  },
  echo(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.4),k=1-p;
    for(let i=0;i<2;i++)sb.decal(f.x,.127+.003*i,f.z,f.size*(1+1.4*p)*(1-.32*i),'ring',light(i?P.core:P.body,.9*k),0);
    sb.billboard(f.x,1+.6*p,f.z,1.1*(1+.5*p),'wisp',light(P.body,.9*k),0,1.5);
  },
  field(sb,f,t,now,P){
    const k=clamp((f.until-now)/.4);
    sb.decal(f.x,.121,f.z,f.size*2,'dot',paint(P.ink,.34*k),0);
    sb.decal(f.x,.125,f.z,f.size*2.05,'rune',light(P.body,.55*k),t*.5);
    for(let i=0;i<5;i++){const u=(t*.8+i*.2)%1,a=i*2.5+f.id;sb.billboard(f.x+Math.sin(a)*f.size*.62,.15+.9*u,f.z+Math.cos(a)*f.size*.62,.46*(1-u*.5),P.mote,light(P.body,.85*k*(1-u)),0,1.3)}
  },
  pull(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.32);
    for(let i=0;i<10;i++){const a=i*TAU/10+f.id,r=f.size*(1-p)*(.75+.25*Math.sin(i*4.1));sb.axial(f.x+Math.sin(a)*r,.5,f.z+Math.cos(a)*r,-Math.sin(a),0,-Math.cos(a),.62,.10,'streak',light(P.body,.95*Math.sin(Math.PI*clamp(p+.1))),0)}
    sb.decal(f.x,.126,f.z,f.size*2*(1-p*.8),'ring',light(P.body,.6*p),0);
  },
  // The verse itself: a short staff turning around the singer's feet.
  staff(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.5),k=Math.sin(Math.PI*clamp(p*1.05)),from=t*3.4+f.id;
    const lines=f.stage>=1?5:3;
    for(let i=0;i<lines;i++)sweep(sb,f,.98+.115*i+.3*p,.030,from,from+2.7,14,.13,'bolt',i%2?P.body:P.core,.95*k);
    const notes=1+f.stage;
    for(let i=0;i<notes;i++){const a=from+.6+i*.62,r=1.2+.3*p;drawNote(sb,f.x+Math.sin(a)*r,.55+.9*p+.14*i,f.z+Math.cos(a)*r,.40,light(P.core,1.15*k),1+i%2)}
  },
  // A refrain: the whole floor becomes the page, and every line is sung.
  chorus(sb,f,t,now,P){
    const p=1-clamp((f.until-now)/.95),k=clamp(p*8)*(1-clamp((p-.22)/.78))**1.5,r=f.size*(.42+.58*ease(clamp(p*2.4)));
    sb.decal(f.x,.119,f.z,r*2.2,'dot',paint(P.ink,.42*k),0);
    sb.decal(f.x,.124,f.z,r*1.35,'seal',light(P.body,.95*k),t*1.1);
    sb.decal(f.x,.127,f.z,r*2.3,'halo',light(P.deep,.85*k),-t*.8);
    for(let i=0;i<5;i++)sweep(sb,f,r*(.72+.075*i),.036,t*1.6,t*1.6+TAU*.93,34,.132,'bolt',i%2?P.body:P.core,.95*k);
    for(let i=0;i<9;i++){const a=t*1.6+i*TAU/9,q=r*(.72+.075*((i*2)%5));drawNote(sb,f.x+Math.sin(a)*q,.30+1.7*p*(.6+.4*Math.sin(i*2.1)**2),f.z+Math.cos(a)*q,.50,light(i%3?P.core:P.body,1.2*k),1+i%2)}
    for(let i=0;i<(f.stage>=3?10:6);i++){const a=i*TAU/(f.stage>=3?10:6)-t*.4,h=(2.1+.8*Math.sin(i*1.9))*clamp(p*4);sb.axial(f.x+Math.sin(a)*r,h*.5,f.z+Math.cos(a)*r,0,1,0,h*.5,.20,'ray',light(P.body,0),light(P.core,.85*k))}
    if(f.stage>=3){sb.billboard(f.x,2.25+.2*p,f.z,1.5,'spark8',light(P.core,.95*k),t);sb.decal(f.x,2.0,f.z,1.35,'halo',light('#ffe9a6',1.05*k),t*1.4)}
  }
};
function sweepRays(sb,f,r,t,P,k){
  for(let i=0;i<8;i++){const a=i*TAU/8+t*1.2;sb.axial(f.x+Math.sin(a)*r*.72,.22,f.z+Math.cos(a)*r*.72,Math.sin(a),0,Math.cos(a),r*.30,.12,'streak',light(P.core,.75*k),light(P.body,0))}
}

// Longer or wider views need a larger margin before they leave the screen.
const margin={lance:1.5,ring:4.5,pillar:2.5,blade:3,star:3,wave:3,arc:3,dove:1,gale:3,horn:4.5,wing:2,vine:4,chorus:4.5};
export function drawSongs(sb,songs,now,t,inView,quality=1,reduced=false){
  const list=songs?.fx;if(!list?.length)return;
  let budget=quality<.75?22:48;
  // Newest first, so a crowded floor drops the oldest light.
  for(let i=list.length-1;i>=0&&budget>0;i--){
    const f=list[i];
    if(sb.limit-sb.n<320)return;
    if(reduced&&(f.kind==='staff'||f.kind==='sharp'||f.kind==='pull'))continue;
    if(now>=f.until||inView&&!inView(f.x,f.z,margin[f.kind]||2,2))continue;
    draw[f.kind]?.(sb,f,t,now,pal(f));budget--;
  }
}

// Particles: one burst when a view opens or lands, a thin trail while it moves.
const seen=new WeakSet(),landed=new WeakSet(),trailAt=new WeakMap();
const every={lance:.028,wave:.03,gale:.05,blade:.07,pillar:.06,wing:.12,field:.16};
function shed(f,P,n,q){
  for(let i=0;i<n;i++){
    const o={x:f.x,y:f.y??.8,z:f.z,life:rand(.28,.55),size:rand(.14,.28),end:.03,sprite:P.mote,color:P.core,to:P.deep,k:.95,spin:rand(-4,4),drag:1.6};
    if(f.kind==='wave'){const p=ahead(f,f.angle,-.2,rand(-.5,.5)*f.size);Object.assign(o,{x:p.x,z:p.z,y:rand(.3,1.4),vy:rand(1,3),gravity:-6})}
    else if(f.kind==='gale'){const a=rand(0,TAU),r=f.size*rand(.3,1);Object.assign(o,{x:f.x+Math.sin(a)*r,z:f.z+Math.cos(a)*r,y:rand(.1,2),vx:Math.cos(a)*5,vz:-Math.sin(a)*5,vy:rand(1,2.6)})}
    else if(f.kind==='blade'){const a=f.spin+Math.floor(rand(0,f.count))*TAU/f.count;Object.assign(o,{x:f.x+Math.sin(a)*f.size*.8,z:f.z+Math.cos(a)*f.size*.8,y:.9,vx:Math.cos(a)*2,vz:-Math.sin(a)*2})}
    else if(f.kind==='pillar'||f.kind==='field'){const a=rand(0,TAU),r=f.size*rand(.1,.8);Object.assign(o,{x:f.x+Math.sin(a)*r,z:f.z+Math.cos(a)*r,y:.1,vy:rand(2,5)*(f.kind==='field'?.4:1),drag:.6,life:rand(.4,.8)})}
    else if(f.kind==='wing')Object.assign(o,{sprite:'feather',x:f.x+rand(-1,1),z:f.z+rand(-1,1),y:rand(1,2),vy:-.5,vx:rand(-.6,.6),life:.9,size:.3,end:.22});
    else Object.assign(o,{vx:rand(-.7,.7),vy:rand(-.3,.8),vz:rand(-.7,.7)});
    if(q>=1||Math.random()<q)spawn(o);
  }
}
function burst(f,P,n,speed,{y=.7,up=1}={}){
  for(let i=0;i<n;i++){
    const a=Math.random()*TAU,v=speed*rand(.45,1);
    spawn({x:f.x,y,z:f.z,vx:Math.sin(a)*v,vy:rand(.5,3.4)*up,vz:Math.cos(a)*v,gravity:-6,drag:2.2,life:rand(.3,.62),size:rand(.13,.30),end:.03,
      sprite:i%3?P.spark:P.mote,mode:P.spark==='streak'&&i%3?'s':'b',color:P.core,to:i%2?P.body:P.deep,k:1.05,spin:rand(-8,8),floor:.12});
  }
}
export function stepSongs(songs,now,quality=1,reduced=false){
  const list=songs?.fx;if(!list?.length||reduced)return;
  let left=quality<.75?16:42;
  for(const f of list){
    if(left<=0)return;
    const P=pal(f),big=f.grand?1.6:1;
    if(!seen.has(f)){
      seen.add(f);
      const n=({pierce:9,spark:6,sharp:5,bloom:14,echo:5,arc:f.thick?6:3,horn:12,chorus:26,wing:10,ring:12}[f.kind]||0)*quality*big;
      if(n){burst(f.kind==='arc'?{x:f.toX,z:f.toZ}:f,P,Math.round(n),f.kind==='chorus'||f.kind==='ring'?7:4.2,{up:f.kind==='chorus'?1.7:1,y:f.kind==='pierce'?1:.6});left-=n}
    }
    if(f.kind==='star'&&now>=f.land&&!landed.has(f)){landed.add(f);const n=Math.round(9*quality*big);burst(f,P,n,4.6,{y:.25,up:1.5});left-=n}
    const gap=every[f.kind];
    if(gap&&now>=(trailAt.get(f)||0)&&!(f.held>now)&&!(f.from>now)){trailAt.set(f,now+gap);shed(f,P,f.stage>=2||f.grand?2:1,quality);left-=2}
  }
}

// 영광에서 영광으로 (고후 3:18). The songs a pilgrim has raised are worn as
// light: a halo, one streamer, two, and at last a crown over a lit floor.
const wakes=new WeakMap();
export function drawGlory(sb,hero,glory,now,t,quality=1,reduced=false){
  const level=glory?.level||0;
  if(!level||!(hero.hp>0)||hero.vanish)return;
  const P=songPalettes[glory.hue]||songPalettes.light,mount=hero.mounted?.95:0,lift=(hero.y||0)+mount,head=1.62+lift,calm=hero.dash?.55:1;
  const back={x:hero.x-Math.sin(hero.angle)*.16,z:hero.z-Math.cos(hero.angle)*.16},beat=.5+.5*Math.sin(t*2.6);
  if(level>=4){sb.decal(hero.x,.119,hero.z,2.5,'halo',light(P.body,(.26+.08*beat)*calm),t*.35);sb.decal(hero.x,.121,hero.z,1.5,'sun',light(P.deep,.24*calm),-t*.2)}
  // The halo tilts a little with the head, so it reads as a ring from above.
  sb.decal(back.x,head+.03*beat,back.z,.60+.05*level,'ring',light(P.body,(.62+.08*level)*calm),t);
  sb.decal(back.x,head+.03*beat,back.z,.60+.05*level,'ring',light(P.core,(.34+.09*level)*calm),t);
  if(level>=4)for(let i=0;i<7;i++){const a=i*TAU/7+t*.5,r=.34;sb.axial(back.x+Math.sin(a)*r,head+.10,back.z+Math.cos(a)*r,Math.sin(a)*.25,1,Math.cos(a)*.25,i%2?.15:.25,.075,'lens',light(P.core,1.5*calm),light(P.body,.9))}
  if(level<2||reduced)return;
  let wake=wakes.get(hero);
  if(!wake)wakes.set(hero,wake={points:[],at:-1});
  if(now<wake.at||wake.points.length&&Math.hypot(hero.x-wake.points[0][0],hero.z-wake.points[0][2])>4)wake.points.length=0;
  if(now-wake.at>=.028||now<wake.at){wake.at=now;wake.points.unshift([back.x,1.04+lift,back.z,hero.angle]);if(wake.points.length>(level>=4?17:13))wake.points.pop()}
  const points=wake.points;if(points.length<4)return;
  for(const side of level>=3?[-1,1]:[1]){
    const path=points.map(([x,y,z,a],i)=>{const u=i/points.length,sway=side*(.15+.26*u)+.30*u*Math.sin(t*9-i*.85+side*1.4);return [x+Math.cos(a)*sway-Math.sin(a)*.32*u,y-.30*u+.20*u*Math.sin(t*8-i*.8+side*2),z-Math.sin(a)*sway-Math.cos(a)*.32*u]});
    const wide=points.map((_,i)=>.30*Math.sin(Math.PI*Math.min(1,.18+.82*(1-i/points.length)))**.7+.02),fade=k=>points.map((_,i)=>light(i<points.length*.45?P.body:P.deep,k*(1-i/(points.length-1))));
    sb.ribbon(path,wide,fade(.92*calm),'trail');sb.ribbon(path,wide.map(w=>w*.22),fade(.8),'trail');
    if(level>=3&&quality>=.75){const q=path[Math.floor(points.length*.72)];drawNote(sb,q[0],q[1]+.24+.08*Math.sin(t*3+side),q[2],.22,light(P.core,.75*calm),1)}
  }
}
