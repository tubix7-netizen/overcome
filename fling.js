// 날아가는 적: a foe that falls to a blow leaves the ground along it. The body
// strikes whoever stands in its way, breaks what it lands on, and only then
// turns to light. A heavier blow throws farther; a heavier foe flies less.
// 64차: the body goes up more than away, so the blow reads where it landed.
export const flight=Object.freeze({gravity:21,chain:2,reach:.16});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function throwOf({heavy=false,charge=0,critical=false,weight=.4}={},mass=1){
  const force=clamp((heavy?.95:charge?.62+.16*charge:.36)+(critical?.16:0)+.18*weight,.3,1.25)/Math.sqrt(clamp(mass||1,.6,3.5));
  return {speed:3.5+5.0*force,lift:2.5+3.4*force,spin:force>.8?1:force>.5?.62:.38,force};
}
// Foes still standing only hop: their steps, casts and hit boxes stay on the floor.
export const hopHeight=(e,time)=>{
  const t=time-(e.hopAt??-9);
  return t<0||t>=.26?0:4*(e.hopTop||0)*(t/.26)*(1-t/.26);
};
export function createFling({hero,enemies,now,walkable,slide,strike,slam,breakNear}){
  return {
    throws(e,angle,hit,depth=0){
      const {speed,lift,spin,force}=throwOf(hit,e.mass),t=now();
      const go=Math.max(speed,Math.min(7.5,Math.hypot(e.vx,e.vz)));
      e.vx=Math.sin(angle)*go;e.vz=Math.cos(angle)*go;
      const air=2*lift/flight.gravity;
      e.flight={at:t,lift,spin,force,air,depth,angle,met:new Set([e]),amount:hit.amount||0,down:false};
      e.purifyHold=air*.82;e.purifyUntil=Math.max(e.purifyUntil,t+air+.44);
    },
    hop(e,weight){
      if(e.boss||e.anchor||e.cast||e.windLeft||e.rushTime||now()-(e.hopAt??-9)<.3)return;
      e.hopAt=now();e.hopTop=clamp((.16+.30*weight)/Math.sqrt(clamp(e.mass||1,.6,3)),.1,.46);
    },
    step(e,dt){
      const f=e.flight,age=now()-f.at;
      const p=clamp(age/f.air,0,1);
      e.y=Math.max(0,f.lift*age-flight.gravity*.5*age*age);
      e.tumble=(1-(1-p)**1.7)*f.spin*Math.PI*1.5;e.tumbleAngle=f.angle;
      if(age<f.air+.10){
        const dx=e.vx*dt,dz=e.vz*dt,moved=slide(e,dx,dz,Math.min(.34,e.radius),walkable);
        const speed=Math.hypot(e.vx,e.vz);
        if(speed>2.6&&Math.hypot(dx-moved.x,dz-moved.z)>.012){
          slam({x:e.x+Math.sin(f.angle)*e.radius,z:e.z+Math.cos(f.angle)*e.radius},f.angle,clamp(speed/7.5,.4,1));
          e.vx*=-.22;e.vz*=-.22;
        }else if(speed>2.2){
          breakNear(e.x,e.z,e.radius+.2,f.angle,1.3);
          for(const foe of enemies){
            if(foe.hp<=0||foe.anchor||f.met.has(foe))continue;
            if(Math.hypot(foe.x-e.x,foe.z-e.z)>e.radius+foe.radius+flight.reach)continue;
            f.met.add(foe);
            strike(foe,f,Math.atan2(foe.x-e.x,foe.z-e.z));
            e.vx*=.62;e.vz*=.62;
          }
        }
      }
      const drag=Math.exp(-dt*(age<f.air?2.2:13));e.vx*=drag;e.vz*=drag;
      if(!f.down&&age>=f.air){f.down=true;return true}
      return false;
    }
  };
}
