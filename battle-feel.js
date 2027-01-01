import {packColor} from './sprite-batch.js';

export const defaultFeel=Object.freeze({sensitivity:100,shake:75,stop:90,attackMode:'chain',instant:true,buffer:true,marker:true,aim:'direction'});
export function readFeel(raw){
  const settings={...defaultFeel};
  let data;
  try{data=JSON.parse(raw)}catch{return settings}
  if(!data||typeof data!=='object')return settings;
  for(const key of ['sensitivity','shake','stop']){
    if(Number.isFinite(data[key]))settings[key]=Math.max(key==='sensitivity'?65:0,Math.min(key==='sensitivity'?145:100,Math.round(data[key]/5)*5));
  }
  for(const key of ['instant','buffer','marker'])if(typeof data[key]==='boolean')settings[key]=data[key];
  if(['rapid','draw'].includes(data.attackMode))settings.attackMode=data.attackMode;
  if(data.aim==='near')settings.aim=data.aim;
  return settings;
}

// A pulse belongs to a single contact. Wall time drives the camera spring,
// simulation time drives the blade. A crowded hit never adds ten pauses.
export function createImpactResponse(options){
  let last=-Infinity,stopAt=-Infinity,sweep,remaining=0,strong=false;
  let power=0,zoom=0,axis=0,side=0,available=.18,lastRefill=-Infinity;
  let hurtAt=-Infinity,hurtAxis=0,hurtPower=0;
  function reset(){
    last=stopAt=lastRefill=-Infinity;sweep=undefined;remaining=power=zoom=axis=side=0;
    hurtAt=-Infinity;
    available=.18;strong=false;
  }
  const pulse=(now,angle,force,close,hold=0,heavy=false,hand=0)=>{
    if(now-last>.072||force>power+.003||(heavy&&!strong)){
      last=now;power=force;zoom=close;strong=heavy;
      axis=Number.isFinite(angle)?angle:0;side=hand;
    }
    if(hold<=0||options.stop===0)return;
    if(now!==stopAt&&now-stopAt<(heavy?.095:.148))return;
    // Limit long streams of projectiles and repeated skill impacts. A short
    // gap restores the full accent on the next committed blow.
    available=Math.min(.18,available+Math.max(0,now-lastRefill)*.24);lastRefill=now;
    const chosen=Math.min(available+remaining,hold*options.stop/100);
    if(chosen<=remaining)return;
    available=Math.max(0,available+remaining-chosen);remaining=chosen;stopAt=now;
  };
  return {
    reset,
    get pause(){return remaining},
    interrupt(){remaining=0},
    consume(dt,frame,reduced=false){
      if(reduced){reset();return dt}
      if(!remaining||!(frame>0))return dt;
      const take=Math.min(frame,remaining);remaining-=take;
      return dt*(1-take/frame);
    },
    cue(c,now){
      if(c.tick)return;
      const f=c.strength||0;
      if(c.kind==='dash'&&c.self){remaining=0;pulse(now,c.angle,.029,-.105);return}
      if(c.kind==='skill'&&c.self)pulse(now,c.angle,.024,.058+.04*f);
      if(c.kind==='parry'||c.kind==='evade')pulse(now,c.angle,.13,.22,.049,true);
      if(c.kind==='shatter')pulse(now,c.angle,.21,.31,.074,true);
      if(c.kind==='loot')pulse(now,c.angle,.124,.17);
      if(c.kind==='block'&&f>.35)pulse(now,c.angle,.064,.072);
      if(c.kind==='impact'&&c.hurt){
        // Damage gets its own spring. A simultaneous finisher or parry
        // cannot swallow it. Keep the original, short hit-stop budget.
        hurtAt=now;hurtAxis=Number.isFinite(c.angle)?c.angle:0;
        hurtPower=.22+.21*Math.max(0,Math.min(1,f));
        pulse(now,hurtAxis,.11+.076*f,.12,.018);
      }
      if(c.kind==='impact'&&!c.hitKind&&!c.hurt&&f>.66)pulse(now,c.angle,.082,.093);
    },
    hit(h,now){
      if(h.who!=='enemy'||h.tick||h.passive||!['weapon','skill','deflect'].includes(h.kind))return;
      if(h.sweepId!==undefined){
        if(sweep===h.sweepId&&now!==stopAt)return;
        sweep=h.sweepId;
      }
      const kill=h.killed,big=h.chargeLevel===3||h.finisher||h.heavy;
      const strong=!!(big||h.critical||kill||h.kind==='deflect');
      const f=Math.min(1,Math.max(.2,h.weight||0));
      // Hold a cutting edge in the compressed pose. Arrows keep travelling
      // after the shorter entry beat, even when they pierce a full pack.
      const form=h.impactForm,arrow=form==='pierce';
      const contact=arrow?.020:form==='cleave'?.078:form==='slash'?.058:
        form==='fire'||form==='force'||form==='spirit'?.049:form==='shock'?.040:.035;
      const hold=kill&&h.boss?.160:kill&&big?.140:big?.117:h.critical?.086:kill?.080:
        h.kind==='deflect'?.072:h.charged?Math.max(.068,contact):contact;
      const amount=(.049+f*.074)*(arrow?.69:1)+(big?.128:0)+(h.critical?.049:0)+(kill?.065:0);
      // The initial camera step follows the same short diagonal as the
      // planted target. Successive shots have no extra sideways kick.
      const direction=(h.sweepAngle??h.angle??0)+(h.sweepPull||0);
      // The kick grew in 64차; the lean toward the blow keeps its earlier size.
      pulse(now,direction,Math.min(.365,amount),Math.min(.55,amount*1.13+(big?.14:0)),hold,strong,h.direction||0);
    },
    offset(now,reduced=false){
      const age=now-last;
      if(reduced||options.shake===0||age>.33||age<0)return {x:0,z:0,zoom:0};
      const k=options.shake/100;
      const falloff=Math.exp(-(strong?13:20)*age)*k*Math.min(1,(.33-age)/.06);
      const thrust=power*falloff*Math.cos(age*(strong?39:50));
      const cross=side*power*falloff*.36*Math.sin(age*31);
      const a=Math.sin(axis),b=Math.cos(axis);
      const offset={x:a*thrust+b*cross,z:b*thrust-a*cross,zoom:zoom*falloff*(1+age*6)};
      const t=now-hurtAt;
      if(t>=0&&t<.25){
        // Two diminishing reversals along the incoming blow, with a
        // smaller sideways tremor. Blend into ordinary attack movement
        // instead of summing camera amplitudes when the player trades hits.
        // A traded blow keeps the hurt legible: the attack kick is held to
        // its earlier ceiling for as long as the wound is speaking.
        const calm=Math.min(1,.27/Math.max(power,1e-6));
        offset.x*=calm;offset.z*=calm;
        const mix=(1-t/.25)**2;
        const kick=k*hurtPower*Math.cos(t*52);
        const sway=k*hurtPower*.44*Math.sin(t*74);
        const dx=Math.sin(hurtAxis),dz=Math.cos(hurtAxis);
        // Weighted form: at full mix the attack term vanishes exactly.
        offset.x=offset.x*(1-mix)+(dx*kick+dz*sway)*mix;
        offset.z=offset.z*(1-mix)+(dz*kick-dx*sway)*mix;
        offset.zoom=offset.zoom*(1-mix)+.48*k*hurtPower*mix;
      }
      return offset;
    }
  };
}

// Inward gold brackets below the selected enemy leave the red and blue
// full-circle danger telegraphs, health, damage and actor silhouette clear.
const cornerPaths=Array.from({length:4},(_,i)=>Array.from({length:7},(_,j)=>{
  const a=.524+i*Math.PI/2+(j-3)*.098;
  return [Math.sin(a),Math.cos(a)];
}));
const rim=packColor(.035,.054,.077,.82),gold=packColor(1,.80,.39,.85),ivory=packColor(1.18,1.15,.9,.88);
export function drawFocus(b,target,hero,inView){
  if(!target||target.hp<=0||!inView(target.x,target.z,2))return;
  const {x,z}=target;
  const committed=hero.attackStage==='gather'||hero.charge>.25;
  const radius=Math.max(.52,Math.min(1.64,(target.hurtRadius??target.radius??.55)+.19));
  const reach=radius*(committed?.95:1);
  const y=.124;
  for(const path of cornerPaths){
    const band=(half,color,h)=>{
      const outer=[],inner=[];
      for(const [dx,dz] of path){
        outer.push([x+(reach+half)*dx,h,z+(reach+half)*dz]);
        inner.push([x+(reach-half)*dx,h,z+(reach-half)*dz]);
      }
      b.band(outer,inner,color,'groundStroke');
    };
    band(.040,rim,y);
    band(.021,committed?ivory:gold,y+.008);
  }
}
