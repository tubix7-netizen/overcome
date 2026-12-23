// The beats around a fight: the last blow, the raised weapon, a tired breath,
// a look around, and the climb to the next rung. Presentation only. Nothing
// here is read by the simulation; reduced motion switches all of it off.
const sat=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
const ease=u=>{u=sat(u);return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u;
const hold=(t,from,to,soft=.45)=>ease((t-from)/soft)*ease((to-t)/soft);

export const finaleLength={boss:1.30};
const cheerLength={normal:1.15,elite:1.7,boss:2.4};
const idleStart=4.2,idleCycle=15;

export function createMoments(options={}){
  const pose={raise:0,inspect:0,look:0,weary:0,pant:0};
  let last=null,closing=false,locked=false,cheerAt=Infinity,cheerFor=0,cheerEnd=0,still=0;
  const calm=h=>h.hp>0&&!(h.move>.04)&&!h.attack&&!h.attackStage&&!h.dash&&!h.windup&&!h.charge&&!h.mounted&&
    !h.pickupPose&&!h.skillPose&&!h.hit&&!h.kickPose;
  const reset=()=>{
    last=null;closing=locked=false;cheerAt=Infinity;cheerFor=cheerEnd=still=0;
    Object.assign(pose,{raise:0,inspect:0,look:0,weary:0,pant:0});
  };
  return {
    reset,pose,
    get finale(){return last},
    // `sim.closing` is the place of the last blow while the room settles.
    watch(sim,kind,now){
      const end=sim.closing,rank=cheerLength[kind]?kind:'normal';
      // Only a fallen church lord slows the room; any other fight runs straight on.
      if(end&&!closing&&rank==='boss')last={x:end.x,z:end.z,rank,at:now};
      closing=!!end;
      if(locked&&!sim.locked){cheerAt=now+(rank==='boss'?.22:.06);cheerFor=cheerLength[rank];cheerEnd=0}
      locked=sim.locked;
    },
    // How fast the fight runs just after the last blow.
    pace(now,reduced=false){
      if(!last||reduced||options.stop===0)return 1;
      const u=(now-last.at)/finaleLength[last.rank];
      if(u<0||u>=1)return 1;
      return mix(.22,1,ease((u-.60)/.40));
    },
    // The camera leans toward the fallen foe and comes home by itself.
    shot(now,reduced=false){
      if(!last||reduced||options.shake===0)return null;
      const u=(now-last.at)/(finaleLength[last.rank]*1.15);
      if(u<0||u>=1)return null;
      const amount=ease(u/.20)*ease((1-u)/.34);
      return {x:last.x,z:last.z,amount:amount*.52,close:amount*.27};
    },
    step(dt,hero,now,reduced=false){
      if(reduced){reset();return pose}
      const free=calm(hero);
      // The swing that won the room may finish first. Any later step or blow
      // belongs to the player and ends the gesture at once.
      if(now>=cheerAt){
        if(free&&!cheerEnd)cheerEnd=now+cheerFor;
        if(cheerEnd?!free||now>=cheerEnd:now>cheerAt+1.1)cheerAt=Infinity;
      }
      still=free&&!locked?still+dt:0;
      const cheer=free&&now>=cheerAt?1:0;
      const t=still-idleStart,c=t<0||cheer?-1:t%idleCycle;
      const go=(key,to,rate)=>{pose[key]+=(to-pose[key])*(1-Math.exp(-dt*rate))};
      go('raise',cheer,cheer?9:free?6:20);
      go('look',c<0?0:.62*hold(c,0,1.8)-.70*hold(c,2.0,4.2),free?7:18);
      go('inspect',c<0?0:hold(c,7.4,10.6),free?6:20);
      const ratio=hero.hp/Math.max(1,hero.maxHp);
      go('weary',hero.hp>0?ease((.36-ratio)/.16):0,2.4);
      pose.pant=(pose.pant+dt*(2.4+2.9*pose.weary))%(Math.PI*2);
      for(const key of ['raise','look','inspect','weary'])if(Math.abs(pose[key])<.002)pose[key]=0;
      return pose;
    }
  };
}

// Where a raised or inspected blade points. The blade solver then places both
// hands on the hilt, so the grip never opens.
export function momentGuard(moment,weapon,angle){
  const {raise=0,inspect=0}=moment||{};
  if(raise<=0&&inspect<=0)return null;
  const heavy=weapon==='greatsword';
  if(raise>=inspect)return {
    weight:raise,lead:-1,rotation:.06,heading:angle+1.05,elevation:heavy?1.18:1.27,lift:heavy?.24:.47,
    pitch:-2.40,elbow:-.24,yaw:-.05,spread:.22,
    offPitch:heavy?-2.1:.10,offElbow:heavy?-.6:-1.30,offYaw:heavy?.4:.30,offSpread:heavy?.12:-.46,shoulder:[.004,.026,.012]
  };
  return {
    weight:inspect,lead:-1,rotation:.10,heading:angle-1.20,elevation:heavy?.62:.46,lift:.05,
    pitch:-1.02,elbow:-1.02,yaw:-.30,spread:.12,
    offPitch:-.92,offElbow:-1.18,offYaw:.35,offSpread:-.05,shoulder:[-.006,.010,.016]
  };
}

// Up the flight of a ladder court, or from the lower steps onto it.
export function climbPath(points,height,speed){
  const legs=[];let total=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z);
    if(length>.001){legs.push({a,b,length,from:total});total+=length}
  }
  const time=total/speed;
  return {time,at(elapsed){
    const s=Math.min(total,Math.max(0,elapsed)*speed);
    const leg=legs.find(l=>s<=l.from+l.length)||legs.at(-1);
    if(!leg)return {x:points[0].x,z:points[0].z,y:height(points[0].z),angle:Math.PI,travel:0,done:true};
    const u=sat((s-leg.from)/leg.length),x=mix(leg.a.x,leg.b.x,u),z=mix(leg.a.z,leg.b.z,u);
    return {x,z,y:height(z),angle:Math.atan2(leg.b.x-leg.a.x,leg.b.z-leg.a.z),travel:s,done:s>=total-1e-6};
  }};
}
