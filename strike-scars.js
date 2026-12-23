import {packColor,hexColor} from './sprite-batch.js';
import {spawn} from './particles.js';
import {TAU,clamp} from './fx-shape.js';
import {impactColors,impactPoint} from './hit-vfx.js';
// What a blow leaves behind. Splinters leave along the line of the blow, the
// floor keeps a hot cut, a crack or a burn for a few seconds, and a running
// chain of defeats warms every strike that follows it.
const rand=(a,b)=>a+Math.random()*(b-a);
const paint=(hex,a,k=1)=>{const [r,g,b]=hexColor(hex);return packColor(r*k*a,g*k*a,b*k*a,a)};
const light=(hex,k)=>{const [r,g,b]=hexColor(hex);return packColor(r*k,g*k,b*k)};
const blades=new Set(['slash','cleave','counter']);
const scarLimit=20,heatHold=2.6;
let scars=[],heat=0,heatAt=-Infinity,frameAt=-1,frameCount=0,met=new WeakSet(),clock=null;

export function clearScars(){scars=[];heat=0;heatAt=-Infinity;frameAt=-1;met=new WeakSet();clock=null}
export const strikeHeat=now=>heat*(1-clamp((now-heatAt-heatHold)/1.2));
// `chain` is the present run of defeats: it warms up from the third.
export function warmStrike(chain,now){
  const next=clamp((chain-2)/10);
  if(next>=heat||now-heatAt>heatHold){heat=next;heatAt=now}
  else if(next>0)heatAt=now;
}
const scarKind=form=>blades.has(form)?'cut':form==='pierce'?'line':'burn';

export function scarStrike(f,now,quality=1,reduced=false){
  if(f.type!=='impact'||!f.impactStyle||f.side!=='hero'||f.heroHit||f.allyHit||f.periodicHit||f.tick&&!f.strikeLead)return false;
  if(now!==frameAt){frameAt=now;frameCount=0}
  // A sweep through a crowd speaks once or twice, not eight times.
  if(++frameCount>(quality<.75?2:4))return false;
  const p=impactPoint(f,reduced,true),angle=f.angle||0,form=f.impactForm||f.impactStyle;
  const [hot,edge,deep]=impactColors(f),warm=strikeHeat(now);
  const heavy=f.heavyHit||f.finisher||f.charge>=2||f.critical,force=(heavy?1.34:.88)*(1+.28*warm)*(f.targetBoss?1.18:1);
  if((f.impactBaseY||0)<.3){
    scars.push({x:p.x+Math.sin(angle)*.28,z:p.z+Math.cos(angle)*.28,angle,kind:scarKind(form),size:force*(f.killed?1.3:1),
      turn:(f.direction||1)*(form==='cleave'?.18:.52),edge,deep,hot,at:now,life:heavy||f.killed?4.2:2.5,seed:f.impactSeed??Math.random()});
    const limit=quality<.75?9:scarLimit;
    if(scars.length>limit)scars=scars.slice(-limit);
  }
  if(reduced)return true;
  const share=quality/(1+.55*(frameCount-1)),blade=blades.has(form),pierce=form==='pierce';
  // Splinters: heavy, dark, lit on one edge, thrown where the blow points.
  const n=(4+5*force+(f.killed?7:0))*share;
  for(let i=0;i<n;i++){
    const a=angle+rand(-1,1)*(pierce?.28:blade?.72:1.3),v=rand(3.4,8.4)*force;
    spawn({x:p.x,y:p.y+rand(-.2,.25),z:p.z,vx:Math.sin(a)*v,vy:rand(1.4,4.8),vz:Math.cos(a)*v,gravity:-15,drag:.7,floor:.14,
      life:rand(.5,.9),fade:.45,size:rand(.15,.30)*(heavy?1.2:1),end:.08,sprite:i%3?'shard':'debris',color:i%3?hot:edge,to:i%3?edge:deep,cover:i%3?0:.92,k:1,spin:rand(-10,10)});
  }
  // The straight sparks that tell the direction at a glance.
  const lines=(pierce?6:blade?5:4)*share*(heavy?1.4:1);
  for(let i=0;i<lines;i++){
    const a=angle+rand(-1,1)*(pierce?.10:.42),v=rand(9,17)*force;
    spawn({x:p.x,y:p.y+rand(-.12,.18),z:p.z,vx:Math.sin(a)*v,vy:rand(-.4,1.7),vz:Math.cos(a)*v,drag:6.4,life:rand(.16,.30),
      size:rand(.13,.22),end:.04,sprite:'streak',mode:'s',stretch:.095,color:'#ffffff',to:edge,k:1.2,fadeIn:.02});
  }
  if(warm>.12)for(let i=0;i<(2+5*warm)*share;i++){
    const a=Math.random()*TAU;
    spawn({x:p.x+Math.sin(a)*.25,y:p.y,z:p.z+Math.cos(a)*.25,vx:Math.sin(a)*rand(.4,1.6),vy:rand(1.8,4.2),vz:Math.cos(a)*rand(.4,1.6),gravity:-1.6,drag:1.6,
      life:rand(.45,.8),size:rand(.16,.27),end:.05,sprite:'feather',color:'#fffbe2',to:'#ffb640',k:.92,spin:rand(-3,3)});
  }
  if(f.killed){
    // The last blow goes through: two long lights cross the place it stood.
    const across=blade?angle+Math.PI/2+(f.direction||1)*.35:angle;
    for(const [turn,k] of blade?[[across,1],[angle,.55]]:[[angle,1]])for(const sign of [-1,1])
      spawn({x:p.x,y:p.y,z:p.z,vx:Math.sin(turn)*sign*11*force,vy:0,vz:Math.cos(turn)*sign*11*force,drag:9,life:.27,size:.24*k,end:.05,
        sprite:'streak',mode:'s',stretch:.17,color:'#ffffff',to:edge,k:1.3,fadeIn:.01,fade:1.3});
    spawn({x:p.x,y:.14,z:p.z,size:.4,end:2.7*force,sprite:'shock',mode:'d',color:'#ffffff',to:edge,k:.8,life:.30,fadeIn:.02,fade:1.35});
  }
  return true;
}

// A pass of its own, after the contact effects: once for each blow.
export function stepScars(events,now,quality=1,reduced=false){
  if(clock!==null&&(now<clock-1e-6||now-clock>2))clearScars();
  clock=now;
  for(const f of events||[])if(f.type==='impact'&&f.impactStyle&&!met.has(f)){met.add(f);scarStrike(f,now,quality,reduced)}
}

export function drawScars(sb,now,inView){
  if(!scars.length)return;
  scars=scars.filter(s=>now>=s.at&&now-s.at<s.life);
  for(const s of scars){
    if(inView&&!inView(s.x,s.z,1.8*s.size,.1))continue;
    const age=now-s.at,open=1-(1-clamp(age/.09))**3,fade=clamp((s.life-age)/1.1),glow=(1-clamp(age/1.35))**1.5;
    const y=.092+(s.seed*.004),a=s.kind==='cut'?s.angle+Math.PI/2+s.turn:s.angle;
    const dx=Math.sin(a),dz=Math.cos(a),ink=paint('#07040c',.80*fade);
    if(s.kind==='burn'){
      sb.decal(s.x,y,s.z,1.75*s.size*open,'scorch',paint('#07040c',.66*fade),s.seed*TAU);
      if(glow>.02)sb.decal(s.x,y+.004,s.z,1.15*s.size*open,'glow',light(s.edge,.42*glow),0);
      for(let i=0;i<4;i++){
        const b=s.seed*TAU+i*TAU/4+.3*Math.sin(i*9+s.seed*20),r=s.size*open*(.52+.26*Math.sin(i*5+s.seed*11));
        const k=[[s.x+Math.sin(b)*.12,y,s.z+Math.cos(b)*.12],[s.x+Math.sin(b+.16)*r*.6,y,s.z+Math.cos(b+.16)*r*.6],[s.x+Math.sin(b)*r,y,s.z+Math.cos(b)*r]];
        sb.ribbon(k,[.07,.055,.008],ink,'groundStroke','flat');
        if(glow>.02)sb.ribbon(k,[.03,.026,.004],light(s.edge,.9*glow),'trail','flat');
      }
      continue;
    }
    const half=(s.kind==='line'?1.12:1.18)*s.size*open,bow=s.kind==='cut'?.26*s.size:0,path=[];
    for(let i=0;i<5;i++){
      const u=i/4*2-1,push=s.kind==='line'?half*.55:0,b=bow*(1-u*u);
      path.push([s.x+dx*(u*half+push)+dz*b,y,s.z+dz*(u*half+push)-dx*b]);
    }
    const w=s.kind==='line'?.13:.25*s.size;
    sb.ribbon(path,[.01,w,w*1.25,w*.8,.01],ink,'groundStroke','flat');
    if(glow>.02){
      sb.ribbon(path,[.01,w*.7,w*.9,w*.55,.005],light(s.edge,1.5*glow),'trail','flat');
      sb.ribbon(path,[.005,w*.30,w*.42,w*.26,.003],light(s.hot,1.7*glow*glow),'trail','flat');
    }
  }
}
export const scarCount=()=>scars.length;
