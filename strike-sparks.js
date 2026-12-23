import {spawn} from './particles.js';
import {TAU,clamp} from './fx-shape.js';
import {impactColors,impactPoint,swingFrame} from './hit-vfx.js';
// What a blow throws off: thin sparks that leave along the weapon's own path,
// a little of the element that struck, and light that rises from a last blow.
// Everything here is bright and gone within half a second. Nothing is ever
// left on the floor, and a running chain of defeats warms each new strike.
const rand=(a,b)=>a+Math.random()*(b-a);
const blades=new Set(['slash','cleave','counter']),heatHold=2.6;
let heat=0,heatAt=-Infinity,frameAt=-1,frameCount=0,met=new WeakSet(),clock=null;

export function clearSparks(){heat=0;heatAt=-Infinity;frameAt=-1;met=new WeakSet();clock=null}
export const strikeHeat=now=>heat*(1-clamp((now-heatAt-heatHold)/1.2));
// `chain` is the present run of defeats: it warms up from the third.
export function warmStrike(chain,now){
  const next=clamp((chain-2)/10);
  if(next>=heat||now-heatAt>heatHold){heat=next;heatAt=now}
  else if(next>0)heatAt=now;
}
const loose={
  fire:{sprite:'flame',gravity:2.4,up:[.8,2.4],size:[.20,.34],life:[.24,.42]},
  frost:{sprite:'shard',gravity:-9,up:[1,3.2],size:[.12,.2],life:[.26,.42]},
  water:{sprite:'drop',gravity:-11,up:[1.6,3.8],size:[.12,.2],life:[.26,.42]},
  spirit:{sprite:'petal',gravity:1.2,up:[.4,1.6],size:[.14,.22],life:[.30,.5]},
  light:{sprite:'mote',gravity:1.6,up:[.6,2],size:[.14,.22],life:[.28,.46]}
};
loose.familiar=loose.spirit;

export function sparkStrike(f,now,quality=1,reduced=false){
  if(f.type!=='impact'||!f.impactStyle||f.side!=='hero'||f.heroHit||f.allyHit||f.periodicHit||f.tick&&!f.strikeLead)return 0;
  if(now!==frameAt){frameAt=now;frameCount=0}
  // A sweep through a crowd speaks two or three times, not eight.
  if(++frameCount>(quality<.75?2:3)||reduced)return 0;
  const p=impactPoint(f,reduced,true),form=f.impactForm||f.impactStyle,blade=blades.has(form);
  const [,edge]=impactColors(f),warm=strikeHeat(now),heavy=f.heavyHit||f.finisher||f.charge>=2||f.critical;
  const force=(heavy?1.25:.9)*(1+.25*warm),share=quality/(1+.6*(frameCount-1));
  // A blade's sparks follow the edge out of the body; a shot's follow the shot.
  const {along,out,slope}=swingFrame(f),a=f.angle||0;
  const dir=blade?[along[0]*.86+out[0]*.5,slope,along[2]*.86+out[2]*.5]:[Math.sin(a),0,Math.cos(a)];
  const spread=blade?.34:form==='pierce'?.18:.8;
  const n=Math.round((5+3*force+(f.killed?4:0))*share);
  for(let i=0;i<n;i++){
    const v=rand(4.5,13)*force;
    spawn({x:p.x,y:p.y+rand(-.1,.14),z:p.z,vx:(dir[0]+rand(-spread,spread))*v,vy:dir[1]*v+rand(-.3,2.2),vz:(dir[2]+rand(-spread,spread))*v,
      gravity:-9,drag:5.2,floor:.1,life:rand(.18,.36),size:rand(.10,.17),end:.03,sprite:'streak',mode:'s',stretch:.085,color:'#fffdf0',to:edge,k:1.15,fadeIn:.02});
  }
  const bit=loose[f.impactElement==='storm'?'':f.impactElement]||loose[form];
  if(bit)for(let i=0;i<(heavy?6:4)*share;i++){
    const b=a+rand(-1.2,1.2),v=rand(.8,3)*force;
    spawn({x:p.x,y:p.y+rand(-.2,.2),z:p.z,vx:Math.sin(b)*v,vy:rand(...bit.up),vz:Math.cos(b)*v,gravity:bit.gravity,drag:1.8,floor:.1,
      life:rand(...bit.life),size:rand(...bit.size),end:.03,sprite:bit.sprite,color:'#ffffff',to:edge,k:1,spin:rand(-4,4)});
  }
  if(f.killed)for(let i=0;i<(7+7*warm)*share;i++){
    const b=Math.random()*TAU,d=rand(.05,.4);
    spawn({x:p.x+Math.sin(b)*d,y:p.y+rand(-.6,.2),z:p.z+Math.cos(b)*d,vx:Math.sin(b)*rand(.2,1),vy:rand(1.6,3.8),vz:Math.cos(b)*rand(.2,1),
      gravity:1.2,drag:1.5,life:rand(.34,.6),size:rand(.12,.22),end:.03,sprite:i%3?'mote':'feather',color:'#fffbe2',to:edge,k:.9,spin:rand(-2,2)});
  }
  return n;
}

// Once for each blow, after the shared clock of the other effects.
export function stepSparks(events,now,quality=1,reduced=false){
  if(clock!==null&&(now<clock-1e-6||now-clock>2))clearSparks();
  clock=now;
  for(const f of events||[])if(f.type==='impact'&&f.impactStyle&&!met.has(f)){met.add(f);sparkStrike(f,now,quality,reduced)}
}
