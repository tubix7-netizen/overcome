import {techniqueRank} from './technique-training.js';
import {trainingRank} from './arts.js';
import {createAugmentEngine} from './augment-kit.js';
import {isMage} from './elemental-spells.js';
import {createSpellCasting} from './spell-casting.js';
import {skillBalance} from './skill-balance.js';
import {createArchery} from './archery.js';
import {createBladeArts} from './blade-arts.js';

// Runtime for every attack and utility skill. The fight hands over its
// primitives (damage, shots, movement, effects); skills keep their own state
// here as short-lived entities that step with the fight and draw as light.
const TAU=Math.PI*2;
const GOLD='#ffdc8f',TEAL='#9ce8e5',VIOLET='#bc9cff',FIRE='#ff9e60',WHITE='#fff3d2',SPIRIT='#a5f4c8',PLAGUE='#9fe07a',STORM='#d9c2ff';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const ahead=(p,angle,d)=>({x:p.x+Math.sin(angle)*d,z:p.z+Math.cos(angle)*d});
const low=e=>!e.boss;

export function createSkillKit(api){
  const {hero,enemies,allies}=api;
  const now=()=>api.time();
  const entities=[];
  const fx=[];
  let nextFx=1;
  // Buffs and windows that other fight systems read through the hooks below.
  const buff={
    surgeUntil:-1,cryUntil:-1,cryRank:0,critUntil:-1,chainUntil:-1,chainAmount:0,
    eagleUntil:-1,eagleEcho:null,speed:[],guardScale:null,motion:null,parry:null,shield:null,stance:null,
    eden:null,pillar:null,field:null,cloudHeal:null
  };

  const rankOf=slot=>techniqueRank(hero,slot);
  const color=w=>({sword:GOLD,greatsword:FIRE,bow:TEAL,scales:VIOLET,wand:SPIRIT}[w]||GOLD);
  function visual(kind,props){
    const f={kit:kind,id:nextFx++,x:hero.x,z:hero.z,radius:1,color:GOLD,progress:0,side:'hero',...props};
    fx.push(f);return f;
  }
  const drop=f=>{const i=fx.indexOf(f);if(i>=0)fx.splice(i,1)};
  const blades=createBladeArts(api,{rankOf,shot,area,line,burst,visual,drop,spawn,startMotion,aimAngle,nearest,buff});
  function burst(kind,x,z,radius,duration,tint,options={}){
    return api.effect('kit',x,z,radius,duration,tint,{kit:kind,side:'hero',...options});
  }
  function spawn(entity){entities.push(entity);return entity}
  // Every mastery rank shows on the cast itself: a rune ring at rank 1, a
  // rising spiral at 2, a turning sigil at 3 and a crowned pillar at 4. From
  // rank 2 an attack skill also leaves an echo where it lands, which grows
  // from a ring into a two-colored burst and finally a falling bolt.
  // 보호의 영: guardian spirits circle the pilgrim from the moment the card is
  // taken. Each rank adds a spirit and lowers the damage taken; from rank 2 a
  // spirit catches a projectile, and at rank 3 their touch throws foes back.
  let ward=null;
  const wardRank=()=>Math.min(3,trainingRank(hero,'guardian'));
  const wardRadius=r=>1.2+.12*r;
  function wardPoint(i,count){return ahead(hero,ward.spin+i*TAU/count,wardRadius(count))}
  function stepWard(dt){
    const r=wardRank();
    if(!r){if(ward){drop(ward.view);ward=null}return}
    if(!ward)ward={spin:0,spirits:[],view:visual('ward',{radius:wardRadius(r),color:WHITE,count:r,spin:0,dim:[]})};
    while(ward.spirits.length<r)ward.spirits.push({ready:0,hits:new Map()});
    ward.spirits.length=r;
    ward.spin+=dt*(2.1+.35*r);
    const t=now(),power=(5+(+hero.attackBonus||0)*.3)*(hero.damageMultiplier||1)*(.8+.2*r);
    Object.assign(ward.view,{x:hero.x,z:hero.z,spin:ward.spin,count:r,radius:wardRadius(r),dim:ward.spirits.map(s=>s.ready>t)});
    ward.spirits.forEach((spirit,i)=>{
      const p=wardPoint(i,r);
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,p)>.55+(e.hurtRadius??e.radius??.4)||(spirit.hits.get(e.id)||0)>t)continue;
        spirit.hits.set(e.id,t+.6);
        hit(e,power,facing(hero,e),r>=3?.35:.08,{id:'guardian',tint:WHITE,impact:'spirit',tick:true});
        if(r>=3)burst('snap',p.x,p.z,.6,.2,WHITE);
      }
    });
  }
  function wardIncoming(points,projectile){
    const r=wardRank();
    if(!r||!ward)return {points};
    if(projectile&&r>=2){
      const t=now(),i=ward.spirits.findIndex(s=>s.ready<=t);
      if(i>=0){
        ward.spirits[i].ready=t+3.2;
        const p=wardPoint(i,r);
        burst('nova',p.x,p.z,.8,.25,WHITE);
        return {points:0,absorbed:true};
      }
    }
    return {points:points*(1-.06*r)};
  }
  const echoPower=[0,0,.10,.16,.24];
  function masteryMark(slot,r,amount){
    if(r<1)return;
    const tint=color(hero.weapon);
    burst('mastery',hero.x,hero.z,.9+.12*r,.55+.08*r,tint,{rank:r});
    if(slot!==0||r<2||hero.weapon==='wand')return;
    const foe=api.nearestFoe(null,7.5);
    const at=foe?{x:foe.x,z:foe.z}:api.step(hero,hero.angle,3.2,.15,true);
    const radius=1.15+.25*(r-2),power=amount*echoPower[Math.min(4,r)],group=new Set();
    spawn({at:now()+.3,step(){
      if(now()<this.at)return true;
      if(blades)api.effect('slash',at.x,at.z,radius,.27,tint,{weapon:hero.weapon,side:'hero',skill:1,
        combo:2,angle:hero.angle,direction:-1,sweep:TAU,weight:.7,imbueElement:hero.weapon==='greatsword'?'fire':null});
      else if(archery)burst('fan',at.x,at.z,radius,.3,tint,{angle:facing(hero,at),spread:.32*r});
      else burst(r>=4?'thunder':r>=3?'fusion':'nova',at.x,at.z,radius,.45,tint,{small:true,second:WHITE});
      area(at,radius,power,{group,id:'mastery-echo',slot:0,tint,impact:archery?'pierce':r>=4?'shock':'slash',push:.2});
      return false;
    }});
  }

  // Damage ------------------------------------------------------------------
  function hit(e,amount,angle,push,{id,slot,tint,element=null,impact,poise=0,stun=0,tick=false,heavy=false,chargeLevel,charged=false}={}){
    if(!(e.hp>0))return false;
    const before=e.hp-(e.heldDamage||0);
    // Charged weapon releases built here still count as the weapon's 모아치기.
    if(charged)api.damageEnemy(e,amount,angle,push,true,'weapon',true,
      {level:chargeLevel,kit:'charge',color:tint,element,impactStyle:impact,poiseBonus:poise,kitHeavy:heavy});
    else api.damageEnemy(e,amount,angle,push,true,'skill',false,
      {kit:id,kitSlot:slot,color:tint,element,impactStyle:impact,poiseBonus:poise+(e.boss?stun*10:0),kitTick:tick,kitHeavy:heavy,kitChargeLevel:chargeLevel});
    const landed=e.hp-(e.heldDamage||0)<before;
    if(landed&&stun>0&&e.hp>0&&low(e))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+stun);
    return landed;
  }
  function area(center,radius,amount,options={}){
    const {group,filter,push=.42,onHit}=options;
    api.breakNear(center.x,center.z,radius);
    let count=0;
    for(const e of enemies){
      if(!(e.hp>0)||group?.has(e.id)||filter&&!filter(e))continue;
      if(dist(e,center)>radius+(e.hurtRadius??e.radius??.4)||!api.freeLine(center,e))continue;
      group?.add(e.id);
      const landed=hit(e,amount,dist(e,center)>.05?facing(center,e):hero.angle,e.boss?push*.25:push,options);
      if(landed){count++;onHit?.(e)}
    }
    return count;
  }
  function segmentGap(e,from,to){
    const vx=to.x-from.x,vz=to.z-from.z,len=Math.hypot(vx,vz)||1e-6;
    const u=clamp(((e.x-from.x)*vx+(e.z-from.z)*vz)/(len*len),0,1);
    return {gap:Math.hypot(from.x+vx*u-e.x,from.z+vz*u-e.z),along:u*len};
  }
  function line(from,to,width,amount,options={}){
    const {group,onHit,scale}=options;
    let count=0;
    for(const e of enemies){
      if(!(e.hp>0)||group?.has(e.id))continue;
      const {gap,along}=segmentGap(e,from,to);
      if(gap>width+(e.hurtRadius??e.radius??.4)||!api.freeLine(from,e))continue;
      group?.add(e.id);
      const value=amount*(scale?scale(along):1);
      if(hit(e,value,Math.atan2(to.x-from.x,to.z-from.z),e.boss?.05:options.push??.32,options)){count++;onHit?.(e,value)}
    }
    return count;
  }
  function nearest(from,range,{exclude,filter}={}){
    let best=null,gap=range;
    for(const e of enemies){
      if(!(e.hp>0)||exclude?.has(e)||filter&&!filter(e))continue;
      const d=dist(from,e);
      if(d<gap&&api.freeLine(from,e)){best=e;gap=d}
    }
    return best;
  }
  function burn(e,dps,seconds,source){
    if(!(e.hp>0))return;
    e.kitBurn={dps:Math.max(e.kitBurn?.until>now()?e.kitBurn.dps:0,dps),until:now()+seconds,tick:e.kitBurn?.tick??now()+.5,source};
  }
  function slow(e,amount,seconds){
    e.kitSlow=Math.max(e.kitSlowUntil>now()?e.kitSlow||0:0,amount);
    e.kitSlowUntil=Math.max(e.kitSlowUntil||0,now()+seconds);
  }
  function aimAngle(range=12){
    const heading=api.heading();
    const foe=api.nearestFoe(heading,range)||(heading===null?null:api.nearestFoe(null,range));
    return foe?facing(hero,foe):heading??hero.angle;
  }
  function moveAngle(fallback=hero.angle){
    const heading=api.heading();
    return heading??fallback;
  }
  function groundTarget(range,fallback=4.5){
    const heading=api.heading();
    const foe=api.nearestFoe(heading,range)||api.nearestFoe(null,range);
    if(foe)return {x:foe.x,z:foe.z,foe};
    return api.step(hero,heading??hero.angle,fallback,.22,true);
  }
  function addSpeed(amount,seconds){buff.speed.push({amount,until:now()+seconds})}
  function shot(angle,speed,damage,range,tint,type,radius,{id,slot,pierce=0,from=hero,element}={}){
    const s=api.shoot(from,angle,'hero',speed,damage,range,tint,type,radius,pierce);
    s.skill=true;s.maneuver={...s.maneuver,kit:id,kitSlot:slot,level:0};
    if(element){s.maneuver.element=element;s.imbueElement=element}
    return s;
  }

  // Motion: dashes, leaps and recoil move the pilgrim for a short beat.
  function startMotion(motion){
    buff.motion={...motion,start:now(),from:{x:hero.x,z:hero.z},travelled:0};
    api.invulnerable(motion.duration+(motion.grace??.08));
    api.lockActions(motion.duration+(motion.recover??.06));
  }
  function stepMotion(dt){
    const m=buff.motion;
    if(!m)return false;
    const p=clamp((now()-m.start)/m.duration,0,1);
    const want=m.length*(m.ease?1-(1-p)*(1-p):p);
    const step=want-m.travelled;
    if(step>0){
      const before={x:hero.x,z:hero.z};
      api.shift(hero,Math.sin(m.angle)*step,Math.cos(m.angle)*step,.35);
      m.travelled+=Math.max(dist(before,hero),step*.15);
      m.onStep?.(before,{x:hero.x,z:hero.z});
    }
    hero.y=m.arc?m.arc*Math.sin(Math.PI*p):0;
    if(m.spin)hero.angle+=m.spin*dt;
    else hero.angle=m.face??m.angle;
    if(p>=1){
      hero.y=0;buff.motion=null;m.onEnd?.();
    }
    return true;
  }

  // ---------------------------------------------------------------------
  // Sword
  const edenAttackElement=()=>buff.eden&&hero.utility===buff.eden?'fire':null;
  function lightCrescent(A,r,evolved,angle=hero.angle,delay=0){
    const element=edenAttackElement();
    const range=7+(r>=1?2:0),radius=.8*(r>=2?1.22:1)*(evolved?1.12:1),power=A*1.5*(r>=2?1.15:1);
    const fire=(origin,scale,tint)=>{
      const color=element?FIRE:tint;
      const s=shot(angle,15,power*scale,range,color,'crescent',radius*(scale<1?.8:1),{id:'origin',slot:0,pierce:30,from:origin,element});
      s.art='sword';s.evolved=evolved;
      if(r>=4)s.kitOnHit=e=>{
        const wound=visual('wound',{x:e.x,z:e.z,radius:.9,color,angle});
        spawn({until:now()+.6,step(){
          if(now()<this.until)return true;
          drop(wound);
          if(e.hp>0)hit(e,power*.35,angle,.2,{id:'origin',slot:0,tint:color,element,impact:'slash'});
          burst('nova',e.x,e.z,1.2,.35,color);
          return false;
        }});
      };
      return s;
    };
    fire(hero,1,GOLD);
    api.slashFx(1.8,.2,element?FIRE:GOLD,{sweep:2.6,weight:.8,imbueElement:element});
    if(r>=3){
      const origin={x:hero.x,z:hero.z};
      spawn({at:now()+.25,step(){if(now()<this.at)return true;fire(origin,.5,WHITE);return false}});
    }
  }
  function flashThrust(A,r){
    const angle=(()=>{
      const heading=api.heading();
      if(heading!==null)return heading;
      const foe=api.nearestFoe(null,8);
      return foe?facing(hero,foe):hero.angle;
    })();
    const element=edenAttackElement(),tint=element?FIRE:WHITE;
    const reach=5.4+(r>=1?1.2:0),power=A*1.3*(r>=2?1.2:1);
    const group=new Set(),from={x:hero.x,z:hero.z},planned=api.step(hero,angle,reach,.35,true);
    let kills=0,count=0;
    api.cue('dash',.9,hero,angle);
    burst('thrust',from.x,from.z,1,.5,tint,{toX:planned.x,toZ:planned.z,angle});
    hero.angle=angle;
    startMotion({angle,length:dist(from,planned),duration:.17,ease:true,recover:.12,grace:.14,dash:true,
      onStep(a,b){
        for(const e of enemies){
          if(!(e.hp>0)||group.has(e.id))continue;
          if(segmentGap(e,a,b).gap>.95+(e.hurtRadius??e.radius??.4)||!api.freeLine(b,e))continue;
          group.add(e.id);
          if(hit(e,power,angle,e.boss?.05:.55,{id:'flash-thrust',slot:0,tint,element,impact:'slash',heavy:true})){
            count++;
            if(e.hp<=0)kills++;
          }
        }
      },
      onEnd(){
        const to={x:hero.x,z:hero.z};
        burst('nova',to.x,to.z,1,.3,WHITE);
        api.slashFx(2.3,.24,tint,{sweep:2.4,weight:.9,dash:true,imbueElement:element});
        if(kills>0){api.skillReady[0]=now()+.25;api.noteTechnique('섬광 돌파 · 즉시 재사용',1.1);burst('nova',to.x,to.z,1.4,.4,WHITE)}
        else if(r>=4&&count>=2)api.skillReady[0]=now()+(api.skillReady[0]-now())*.5;
        if(r>=3){
          const trace=visual('trace',{x:from.x,z:from.z,toX:to.x,toZ:to.z,color:element?FIRE:GOLD,angle});
          spawn({at:now()+.45,step(){
            if(now()<this.at)return true;
            drop(trace);
            burst('thrust',from.x,from.z,1,.3,trace.color,{toX:to.x,toZ:to.z,angle,echo:true});
            line(from,to,1,power*.55,{id:'flash-thrust',slot:0,tint:trace.color,element,impact:'slash',push:.2});
            api.cue('slash',.6,hero,angle);
            return false;
          }});
        }
      }});
  }
  function hostBlades(A,r){
    const element=edenAttackElement(),tint=element?FIRE:GOLD;
    const count=4+(r>=1?1:0),duration=6+(r>=2?2:0),radius=1.95*(r>=3?1.2:1),power=A*.3*(r>=3?1.2:1);
    for(let i=entities.length-1;i>=0;i--)if(entities[i].hostBlades)entities[i].finish(false);
    const view=visual('orbit',{radius,color:tint,count,spin:0});
    const blades=Array.from({length:count},(_,i)=>({offset:i*TAU/count,ready:new Map()}));
    const until=now()+duration;
    const entity=spawn({hostBlades:true,spin:0,step(dt){
      this.spin+=dt*4.4;
      view.x=hero.x;view.z=hero.z;view.spin=this.spin;view.progress=1-(until-now())/duration;
      for(const blade of blades){
        const a=this.spin+blade.offset,p=ahead(hero,a,radius);
        for(const e of enemies){
          if(!(e.hp>0)||dist(e,p)>.72+(e.hurtRadius??e.radius??.4)||!api.freeLine(hero,e))continue;
          if((blade.ready.get(e.id)||0)>now())continue;
          blade.ready.set(e.id,now()+.42);
          if(hit(e,power,a+Math.PI/2,.18,{id:'host-blades',slot:0,tint,element,impact:'slash',tick:true})&&r>=4)api.recoverMana(1);
        }
      }
      if(now()>=until){this.finish(true);return false}
      return true;
    },finish(launch){
      drop(view);
      const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
      if(!launch)return;
      const used=new Set();
      blades.forEach((blade,i)=>{
        const a=this.spin+blade.offset,p=api.step(hero,a,radius,.12,true);
        const foe=nearest(p,9,{exclude:used})||nearest(p,9);
        if(foe)used.add(foe);
        const s=shot(foe?facing(p,foe):a,19,A*.6,10,tint,'crescent',.32,{id:'host-blades',slot:0,from:p,element});
        s.art='sword';
      });
      api.cue('slash',.7,hero,hero.angle);
    }});
    api.ring(hero,radius,GOLD,.35);
    return entity;
  }
  function edenBlade(A,r,evolved){
    const duration=8+(r>=1?2:0)+(evolved?1:0);
    buff.eden={kind:'sword',technique:'kit:origin',start:now(),until:now()+duration,color:FIRE,frost:false,
      bladeReachScale:1.3,basicPower:1.06,finisherPower:1.96,kitAmount:A,kitRank:r};
    hero.utility=buff.eden;
    if(r>=1)buff.eden.spark=true;
    burst('flameRing',hero.x,hero.z,2.2,.5,FIRE);
    if(r>=3){area(hero,2.7,A*.8,{id:'origin',slot:1,tint:FIRE,element:'fire',push:.6});api.cue('fire',.8,hero)}
  }
  function parry(A,r){
    const window=.7+(r>=1?.2:0);
    buff.parry={until:now()+window,A,r,view:visual('parry',{color:GOLD,radius:1.1,angle:hero.angle})};
    api.lockActions(window*.75);
  }
  function triggerParry(angle){
    const p=buff.parry;
    if(!p||now()>p.until)return false;
    buff.parry=null;drop(p.view);
    const power=p.A*1.45*(p.r>=2?1.3:1);
    api.invulnerable(Math.max(.55,p.until-now()));
    api.skillReady[0]=Math.min(api.skillReady[0],now());
    if(p.r>=1)addSpeed(.32,1.5);
    if(p.r>=2){
      const s=shot(angle,18,power*.35,7,GOLD,'crescent',.66,{id:'parry',slot:1,pierce:5});
      s.art='sword';
    }
    burst('parryFlash',hero.x,hero.z,2.9,.5,GOLD,{angle});
    api.slashFx(2.9,.3,GOLD,{sweep:TAU,weight:1,charge:3});
    area(hero,3,power,{id:'parry',slot:1,tint:GOLD,impact:'counter',push:.75,stun:p.r>=3?1:0,heavy:true});
    if(p.r>=4){hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.04));api.dash.add()}
    api.cue('parry',1,hero,angle);
    api.effect('text',hero.x,hero.z,1,.7,GOLD,{text:'반격!'});
    return true;
  }
  // 빛의 분신: a light double fights beside the pilgrim and copies every basic
  // strike at its own position. It never moves the pilgrim (that is 섬광 돌파).
  function afterimage(A,r){
    for(let i=entities.length-1;i>=0;i--)if(entities[i].mirror)entities[i].finish(false);
    const duration=6+(r>=1?2:0),power=A*.62*(r>=2?1.35:1);
    const offset=()=>hero.angle+Math.PI*.72;
    const start=api.step(hero,offset(),1.35,.3,true),pos={x:start.x,z:start.z};
    const view=visual('mirror',{x:pos.x,z:pos.z,radius:1.2,color:WHITE,angle:hero.angle});
    const until=now()+duration;
    burst('nova',pos.x,pos.z,1.2,.35,WHITE);
    api.cue('skill',.6,hero);
    if(r>=4)api.noteTechnique('빛의 분신 · 끝나면 돌격',1.2);
    const entity=spawn({mirror:true,pos,step(dt){
      const want=api.step(hero,offset(),1.35,.3,true),gap=dist(want,pos);
      if(gap>.05){const k=Math.min(1,dt*7/gap);pos.x+=(want.x-pos.x)*k;pos.z+=(want.z-pos.z)*k}
      if(gap>6){pos.x=want.x;pos.z=want.z}
      view.x=pos.x;view.z=pos.z;view.progress=1-(until-now())/duration;
      if(now()>=until){this.finish(r>=4);return false}
      return true;
    },strike(level){
      const foe=nearest(pos,4.2);
      const angle=foe?facing(pos,foe):hero.angle;
      const ghost=visual('mirror',{x:pos.x,z:pos.z,color:WHITE,ghostLife:.38,
        ghost:{...hero,x:pos.x,z:pos.z,angle,attackStage:'strike',attackPhase:.55,attack:.75,skillPose:0,strikeCharge:level,utility:null}});
      spawn({at:now()+.3,step(){if(now()<this.at)return true;drop(ghost);return false}});
      const spin=level>=2,radius=spin?3.0:2.5;
      if(r>=1&&hero.strikeDash){
        const to=api.step(pos,angle,4.6,.15,true);
        burst('thrust',pos.x,pos.z,.6,.3,WHITE,{angle,toX:to.x,toZ:to.z});
        line(pos,to,.44,power*.45,{id:'afterimage',slot:1,tint:WHITE,push:.16,impact:'slash'});
      }
      if(r>=2&&hero.attackFinisher){
        const s=shot(angle,14,power*.42,6,WHITE,'crescent',.51,{id:'afterimage',slot:1,from:pos,pierce:4});
        s.art='sword';
      }
      api.effect('slash',pos.x,pos.z,radius,.28,WHITE,{angle,combo:1,charge:level,weight:spin?.9:.6,modelScale:1,direction:1,
        dash:false,mounted:false,weapon:'sword',skill:2,side:'hero',sweep:spin?Math.PI*2:2.4});
      area(pos,radius,power*(spin?1.5:1),{id:'afterimage',slot:1,tint:WHITE,impact:'slash',push:spin?.7:.3,
        stun:spin&&r>=3?1.2:0,heavy:spin,filter:spin?null:e=>Math.abs(delta(facing(pos,e),angle))<=1.25});
    },finish(charge){
      drop(view);
      const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
      burst('nova',pos.x,pos.z,1.4,.4,WHITE);
      if(!charge)return;
      const foe=nearest(pos,8);
      const to=foe?{x:foe.x,z:foe.z}:pos;
      burst('thrust',pos.x,pos.z,1,.4,WHITE,{toX:to.x,toZ:to.z,angle:facing(pos,to)});
      burst('nova',to.x,to.z,2.6,.45,WHITE);
      area(to,2.6,A*1.2,{id:'afterimage',slot:1,tint:WHITE,impact:'force',push:.7,heavy:true});
      api.cue('impact',.8,to);
    }});
    return entity;
  }

  // ---------------------------------------------------------------------
  // Greatsword
  function fissure(A,r,evolved){
    const count=4+(r>=1?2:0)+(evolved?1:0),radius=1.25+(evolved?.25:0),power=A*.62*(r>=2?1.2:1);
    const base=aimAngle(10);
    hero.angle=base;
    const lines=r>=4?[0,-.38,.38]:[0];
    api.cue('impact',.85,hero,base);
    for(const offset of lines){
      const angle=base+offset,group=new Set(),scale=offset?.7:1;
      for(let i=0;i<(offset?count-1:count);i++){
        const at=now()+.06+i*.075,spot=api.step(hero,angle,1.2+i*1.3,.2,true);
        const last=i===(offset?count-2:count-1);
        spawn({at,step(){
          if(now()<this.at)return true;
          if(!offset||last)api.effect('eruption',spot.x,spot.z,radius*(last?1.25:.9),.55,FIRE,{side:'hero'});
          burst('crack',spot.x,spot.z,radius*1.2,.9,FIRE,{angle,lesser:!!offset});
          area(spot,radius*(last?1.25:1),power*scale*(last?1.6:1),{id:'origin',slot:0,tint:FIRE,element:'fire',
            group:last?undefined:group,push:last?.75:.5,poise:last?14:4,impact:'fire'});
          if(last){
            api.cue('impact',.7,spot,angle);
            if(r>=3&&!offset)lavaPool(spot,A*.14,3);
          }
          return false;
        }});
      }
    }
  }
  function lavaPool(at,dps,seconds){
    const view=api.effect('fire',at.x,at.z,1.4,seconds,FIRE,{persistent:true,side:'hero'});
    let tick=now()+.5;const until=now()+seconds;
    spawn({step(){
      if(now()>=tick){tick+=.5;area(at,1.5,dps*.5,{id:'origin',slot:0,tint:FIRE,element:'fire',push:0,impact:'fire',tick:true})}
      return now()<until&&view.life>0;
    }});
  }
  function cyclone(A,r){
    const duration=1.8+(r>=1?.5:0),radius=2.4+(r>=2?.4:0),power=A*.25*(r>=2?1.12:1);
    const until=now()+duration,view=visual('cyclone',{radius,color:FIRE});
    let tick=now(),swing=0;
    buff.cyclone={until,guard:r>=4?.6:1};
    api.lockActions(duration+.05);
    api.cue('slash',.9,hero,hero.angle);
    spawn({step(dt){
      hero.angle+=dt*15;
      view.x=hero.x;view.z=hero.z;view.progress=1-(until-now())/duration;
      for(const e of enemies){
        if(!(e.hp>0)||!low(e)||e.anchor)continue;
        const d=dist(e,hero);
        if(d<.9||d>radius+1.6)continue;
        const pull=Math.min(d-.85,dt*2.2);
        api.shift(e,(hero.x-e.x)/d*pull,(hero.z-e.z)/d*pull,e.radius??.4);
      }
      if(now()>=tick){
        tick+=.2;
        api.slashFx(radius,.2,FIRE,{sweep:3.4,weight:.7,direction:(swing++%2)?-1:1});
        area(hero,radius,power,{id:'cyclone',slot:0,tint:FIRE,push:.12,impact:'slash',tick:true});
      }
      if(now()<until)return true;
      drop(view);buff.cyclone=null;
      if(r>=3){
        burst('nova',hero.x,hero.z,3.3,.5,FIRE);
        api.effect('eruption',hero.x,hero.z,2.2,.5,FIRE,{side:'hero'});
        area(hero,3.3,A*1,{id:'cyclone',slot:0,tint:FIRE,element:'fire',push:.85,impact:'fire',heavy:true});
        api.cue('impact',.85,hero);
      }
      return false;
    }});
  }
  function leap(A,r){
    const range=6.5+(r>=1?1.5:0);
    const heading=api.heading();
    const foe=api.nearestFoe(heading,range)||api.nearestFoe(null,range);
    const angle=foe?facing(hero,foe):heading??hero.angle;
    const goal=foe?Math.max(0,dist(hero,foe)-.4):range*.6;
    const landing=api.step(hero,angle,goal,.35,true);
    const length=dist(hero,landing),radius=2.6+(r>=2?.6:0);
    const marker=visual('target',{x:landing.x,z:landing.z,radius,color:FIRE});
    api.cue('dash',.8,hero,angle);
    startMotion({angle,length,duration:.5,arc:2.6,recover:.2,grace:.12,
      onEnd(){
        drop(marker);
        burst('slam',hero.x,hero.z,radius,.6,FIRE);
        api.effect('eruption',hero.x,hero.z,radius*.75,.5,FIRE,{side:'hero'});
        area(hero,radius,A*1.55,{id:'skyfall-leap',slot:0,tint:FIRE,push:.9,stun:1,poise:r>=4?40:20,impact:'force',heavy:true});
        api.cue('impact',1,hero,angle,'heavy');
        if(r>=3){
          const at={x:hero.x,z:hero.z};
          spawn({at:now()+.5,step(){
            if(now()<this.at)return true;
            burst('slam',at.x,at.z,radius*1.25,.5,FIRE,{echo:true});
            area(at,radius*1.25,A*.6,{id:'skyfall-leap',slot:0,tint:FIRE,push:.5,impact:'force'});
            api.cue('impact',.6,at);
            return false;
          }});
        }
      }});
  }
  function pillar(A,r,evolved){
    // A held direction commits to a full dash. With no input, stop short
    // of the nearest foe so that both the blade and the field can reach it.
    const move=api.heading(),foe=move===null?nearest(hero,6):null;
    const angle=move??(foe?facing(hero,foe):hero.angle);
    const length=foe?clamp(dist(hero,foe)-1.1,0,4.4):4.4;
    const from={x:hero.x,z:hero.z},to=api.step(hero,angle,length,.35,true),travel=dist(from,to);
    const group=new Set();
    api.cue('dash',.86,hero,angle);
    if(travel>.08)burst('thrust',from.x,from.z,.9,.43,FIRE,{angle,toX:to.x,toZ:to.z});
    startMotion({angle,length:travel,duration:.185,dash:true,ease:true,grace:.12,recover:.03,
      onStep(a,b){
        line(a,b,.85,A*.48,{id:'origin',slot:1,group,tint:FIRE,element:'fire',push:.12,impact:'slash'});
      },
      onEnd(){
        const at={x:hero.x,z:hero.z};
        if(r>=1&&dist(from,at)>1){
          const trace=visual('trace',{...from,angle,toX:at.x,toZ:at.z,color:FIRE});
          spawn({at:now()+.36,step(){
            if(now()<this.at)return true;
            drop(trace);
            burst('thrust',at.x,at.z,.9,.38,FIRE,{angle:angle+Math.PI,toX:from.x,toZ:from.z});
            line(from,at,1,A*.46,{id:'origin',slot:1,tint:FIRE,element:'fire',push:.3,impact:'fire'});
            return false;
          }});
        }
        raisePillar(A,r,evolved,at,evolved&&dist(from,at)>1?from:null);
      }});
  }
  function raisePillar(A,r,evolved,at,twin){
    if(buff.pillar)buff.pillar.end(false);
    const duration=6+(r>=1?2:0)+(evolved?2:0),radius=2.6+(r>=2?.6:0);
    const points=twin?[at,twin]:[at],until=now()+duration;
    const views=points.map(p=>visual('pillar',{...p,radius,color:FIRE}));
    let tick=now()+.25;
    if(r>=2)for(const e of enemies){
      if(!(e.hp>0)||e.anchor||e.boss||dist(e,at)>radius+1||!api.freeLine(e,at))continue;
      api.impulse(e,facing(e,at),5);
    }
    const entity={x:at.x,z:at.z,radius,until,r,
      covers:p=>points.some(center=>dist(p,center)<=radius&&api.freeLine(center,p)),
      end(explode){
        views.forEach(drop);if(buff.pillar===this)buff.pillar=null;
        const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
        if(explode&&r>=4){
          const group=new Set();
          for(const p of points){
            burst('nova',p.x,p.z,radius*1.25,.55,FIRE);
            api.effect('eruption',p.x,p.z,radius,.6,FIRE,{side:'hero'});
            area(p,radius*1.25,A*1.5,{group,id:'origin',slot:1,tint:FIRE,element:'fire',push:.9,impact:'fire'});
          }
          api.cue('impact',.9,at);
        }
      },
      step(){
        for(const view of views){
          const d=dist(hero,view);
          view.progress=1-(until-now())/duration;
          view.covered=d<=radius&&api.freeLine(view,hero);
          view.near=d<1.35;
        }
        if(now()>=tick){
          tick+=.5;
          const group=new Set();
          for(const p of points)area(p,radius,A*.2,{group,id:'origin',slot:1,tint:FIRE,element:'fire',push:.05,impact:'fire',tick:true});
        }
        if(now()<until)return true;
        this.end(true);return false;
      }};
    buff.pillar=spawn(entity);
    burst('flameRing',at.x,at.z,radius,.43,FIRE);
    api.cue('fire',.8,at);
  }
  function ironStance(A,r){
    const duration=1.2+(r>=1?.3:0);
    const view=visual('stance',{radius:1.3,color:FIRE});
    buff.stance={until:now()+duration,absorbed:0,r,A,view};
    const heading=api.heading(),angle=heading??hero.angle;
    const length=heading===null?0:dist(hero,api.step(hero,angle,r>=1?3.6:2.5,.35,true));
    startMotion({angle,face:hero.angle,length,duration,ease:true,recover:.05,grace:-duration+.12});
    spawn({step(){
      view.x=hero.x;view.z=hero.z;view.progress=1-(buff.stance?.until-now())/duration;
      if(buff.stance&&now()<buff.stance.until)return true;
      const stance=buff.stance;buff.stance=null;drop(view);
      if(!stance)return false;
      const angle=aimAngle(4);hero.angle=angle;
      const power=Math.min(A*2.4,A*(r>=2?1.3:1)+stance.absorbed*1.6);
      if(r>=2&&stance.absorbed>0)api.dash.add();
      api.slashFx(3.3,.32,FIRE,{sweep:3.3,weight:1,charge:3,finisher:true});
      let landed=0;
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,hero)>3.3+(e.hurtRadius??e.radius??.4))continue;
        if(Math.abs(delta(facing(hero,e),angle))>1.65||!api.freeLine(hero,e))continue;
        if(hit(e,power,angle,e.boss?.2:.85,{id:'iron-stance',slot:1,tint:FIRE,impact:'slash',poise:18,heavy:true}))landed++;
      }
      if(r>=3){const s=shot(angle,16,power*.6,9,FIRE,'crescent',.7,{id:'iron-stance',slot:1,pierce:20});s.art='sword';s.imbueElement='fire'}
      burst('slam',hero.x,hero.z,2.2,.4,FIRE);
      api.cue('impact',landed?1:.7,hero,angle,'heavy');
      if(stance.absorbed>0)api.effect('text',hero.x,hero.z,1,.7,FIRE,{text:'철벽 반격!'});
      return false;
    }});
  }
  function warCry(A,r){
    const radius=4.5+(r>=2?1:0),stun=1.2+(r>=2?.4:0),duration=6+(r>=1?2:0);
    burst('roar',hero.x,hero.z,radius,.7,'#ff6a4a');
    for(const e of enemies){
      if(!(e.hp>0)||dist(e,hero)>radius||!api.freeLine(hero,e))continue;
      if(low(e)){e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+stun);api.impulse(e,facing(hero,e),2.4)}
      else e.poise=(e.poise||0)+15;
    }
    buff.cryUntil=now()+duration;buff.cryRank=r;
    api.dash.add();
    if(r>=1)api.invulnerable(.32);
    if(r>=2)burst('flameRing',hero.x,hero.z,radius,.38,FIRE);
    addSpeed(.25,duration);
    if(!buff.rage)buff.rage=visual('rage',{radius:1,color:'#ff6a4a'});
    api.cue('impact',.9,hero,hero.angle);api.cue('horn',.6,hero);
  }

  // ---------------------------------------------------------------------
  // Bow
  const archery=hero.weapon==='bow'?createArchery({api,visual,drop,spawn,burst,addSpeed,shot,area,hit,buff,nearest}):null;
  function scatter(A,r,evolved){
    const angle=aimAngle(10);hero.angle=angle;
    const count=7+(r>=1?2:0)+(evolved?2:0),spread=.95,power=A*.42;
    const volleyHits=new Map(),falloff=[1,.8,.62,.48,.38,.3,.24,.2,.16,.14,.12];
    for(let i=0;i<count;i++){
      const off=(i/(count-1)-.5)*spread;
      const s=shot(angle+off,22+Math.random()*2,power,12.5,i===(count-1)/2?WHITE:TEAL,'arrow',.3,{id:'origin',slot:0,pierce:r>=4?1:0});
      Object.assign(s,{art:'bow',volleyHits,volleyFalloff:falloff});
      if(r>=4)s.kitOnHit=e=>archery.prime(e,2);
    }
    burst('fan',hero.x,hero.z,2.4,.3,TEAL,{angle,spread});
    startMotion({angle:angle+Math.PI,face:angle,length:2.1,duration:.16,ease:true,recover:.04,grace:.04,
      onEnd(){
        if(r>=2){
          const target=api.nearestFoe(angle,14),aim=target?facing(hero,target):angle;
          for(const off of [-.04,.04]){
            const s=shot(aim+off,26,A*.16,14,WHITE,'arrow',.24,{id:'origin',slot:0,pierce:r>=4?1:0});
            Object.assign(s,{art:'bow',followUp:true});
          }
          burst('fan',hero.x,hero.z,1.3,.24,WHITE,{angle:aim,spread:.35});
        }
        if(r>=3){addSpeed(.4,1);buff.scatterUntil=now()+1}
      }});
    api.cue('skill',.85,hero,angle);
  }
  function skyPiercer(A,r){
    const mark=buff.mark?.target;
    const angle=mark?.hp>0&&dist(hero,mark)<18&&api.freeLine(hero,mark)?facing(hero,mark):aimAngle(18);
    hero.angle=angle;
    const draw=visual('draw',{radius:1,color:WHITE,angle});
    api.lockActions(.5);
    spawn({at:now()+.32,step(){
      draw.x=hero.x;draw.z=hero.z;draw.progress=clamp(1-(this.at-now())/.32,0,1);
      if(now()<this.at)return true;
      drop(draw);
      const from={x:hero.x,z:hero.z},end=api.step(hero,angle,18,.12,false);
      const width=(r>=4?.95:.72),power=A*1.6*(r>=1?1.15:1);
      burst('beam',from.x,from.z,width,.5,WHITE,{toX:end.x,toZ:end.z,angle});
      let kills=0,furthest=from,lastKill;
      line(from,end,width,power,{id:'sky-piercer',slot:0,tint:WHITE,impact:'pierce',push:.4,
        scale:along=>1+.8*clamp(along/14,0,1),
        onHit(e){
          if(e.hp<=0){kills++;lastKill=e}
          if(dist(from,e)>dist(from,furthest))furthest=e;
          if(r>=1)archery.prime(e);
        }});
      if(r>=3&&kills){
        api.skillReady[0]=Math.max(now(),api.skillReady[0]-kills);
        const side=nearest(lastKill,5);
        if(side){
          const arrow=shot(facing(lastKill,side),23,A*.35,6,TEAL,'arrow',.31,{id:'sky-piercer',slot:0,from:lastKill});
          Object.assign(arrow,{art:'bow',followUp:true});
        }
      }
      if(r>=2){
        const trail=visual('lane',{x:from.x,z:from.z,toX:end.x,toZ:end.z,radius:width,color:WHITE});
        const until=now()+1.5;
        spawn({step(){
          for(const e of enemies)if(e.hp>0&&segmentGap(e,from,end).gap<width+.4&&api.freeLine(from,e))slow(e,.45,.3);
          trail.progress=1-(until-now())/1.5;
          if(now()<until)return true;
          drop(trail);return false;
        }});
      }
      if(r>=4){
        // Anchor the detonation on the actual last contact, even in long rooms.
        const at=furthest===from?end:{x:furthest.x,z:furthest.z};
        burst('nova',at.x,at.z,2.2,.4,WHITE);
        area(at,2.2,A*.55,{id:'sky-piercer',slot:0,tint:WHITE,push:.6,impact:'pierce'});
      }
      startMotion({angle:angle+Math.PI,face:angle,length:.7,duration:.12,ease:true,recover:.05,grace:0});
      api.cue('impact',.95,hero,angle,'heavy');
      return false;
    }});
  }
  function arrowRain(A,r,evolved){
    const target=groundTarget(12,5),at={x:target.x,z:target.z};
    const radius=2.6+(r>=1?.6:0),duration=2+(r>=2?1:0),power=A*.13;
    const until=now()+duration,painted=new Set();let tick=now()+.2;
    api.effect('arrowfall',at.x,at.z,radius,duration,TEAL,{side:'hero',evolved:true});
    const view=visual('zone',{x:at.x,z:at.z,radius,color:TEAL});
    const field={at,radius,amp:r>=4?.15:0,until,echo:r>=4?A*.32:0};
    buff.rain=field;
    spawn({step(){
      view.progress=1-(until-now())/duration;
      for(const e of enemies)if(e.hp>0&&dist(e,at)<=radius&&api.freeLine(at,e))slow(e,.35,.3);
      if(now()>=tick){
        tick+=.25;
        area(at,radius,power,{id:'arrow-rain',slot:0,tint:TEAL,impact:'pierce',push:0,tick:true,
          onHit(e){
            if(r>=1&&!painted.has(e)){painted.add(e);archery.prime(e,e.kitRootUntil>now()?2:1)}
            if(r>=2&&until-now()<=1&&low(e))e.kitRootUntil=Math.max(e.kitRootUntil||0,now()+.3);
          }});
      }
      if(now()<until)return true;
      drop(view);if(buff.rain===field)buff.rain=null;
      if(r>=3){
        burst('slam',at.x,at.z,1.9,.5,TEAL);
        area(at,1.9,A*1,{id:'arrow-rain',slot:0,tint:TEAL,push:.6,impact:'pierce',heavy:true});
        api.cue('impact',.8,at);
      }
      return false;
    }});
    api.cue('skill',.7,hero);
  }
  function eagleWing(A,r,evolved){
    const from={x:hero.x,z:hero.z};
    const angle=moveAngle(hero.angle+Math.PI);
    const reach=4.2+(r>=1?1:0);
    const to=api.step(hero,angle,reach,.35,true);
    burst('feathers',from.x,from.z,2.2,.6,WHITE);
    if(r>=3)area(from,2.4,A*.7,{id:'origin',slot:1,tint:WHITE,push:.9,impact:'force'});
    api.dash.add(1);
    const duration=3+(r>=2?1.5:0)+(evolved?1:0);
    startMotion({angle,length:dist(from,to),duration:.42,arc:1.7,ease:true,recover:.04,
      onEnd(){
        if(r>=1)for(const e of enemies)if(e.hp>0&&segmentGap(e,from,hero).gap<1.1+(e.hurtRadius??.4)&&api.freeLine(from,e))archery.prime(e);
        buff.eagleUntil=now()+duration;buff.eagleRank=r;
        buff.eagleEcho=r>=4?from:null;
        hero.utility={kind:'bow',technique:'kit:origin',start:now(),until:now()+duration,color:WHITE,speed:r>=4?.3:0};
        burst('feathers',hero.x,hero.z,1.4,.45,WHITE,{soft:true});
      }});
  }
  function snare(A,r){
    const limit=r>=3?3:2;
    const traps=entities.filter(e=>e.trap);
    while(traps.length>=limit){traps.shift().remove()}
    const at=api.step(hero,hero.angle,.6,.25,true);
    const radius=2.2+(r>=2?.5:0),hold=2+(r>=1?.6:0);
    const view=visual('trap',{x:at.x,z:at.z,radius:.9,color:TEAL,armed:false});
    const armAt=now()+.35,until=now()+16;
    spawn({trap:true,remove(){drop(view);const i=entities.indexOf(this);if(i>=0)entities.splice(i,1)},step(){
      view.armed=now()>=armAt;
      if(now()>=until){drop(view);return false}
      if(!view.armed)return true;
      const trigger=enemies.find(e=>e.hp>0&&dist(e,at)<.95+(e.radius??.4)&&api.freeLine(at,e));
      if(!trigger)return true;
      drop(view);
      burst('snap',at.x,at.z,radius,.5,TEAL);
      area(at,radius,A*.9,{id:'snare',slot:1,tint:TEAL,push:0,impact:'pierce',onHit(e){
        if(r>=1)archery.prime(e,r>=4?2:1);
        if(r>=2&&low(e)&&!e.anchor&&dist(e,at)>.4)api.impulse(e,facing(e,at),Math.min(7,dist(e,at)*4));
        if(low(e))e.kitRootUntil=Math.max(e.kitRootUntil||0,now()+hold);
        else slow(e,.4,hold);
        if(r>=4)e.kitExposeUntil=Math.max(e.kitExposeUntil||0,now()+hold);
      }});
      if(r>=3){
        const echo=visual('trap',{x:at.x,z:at.z,radius:.9,color:WHITE,armed:true});
        spawn({at:now()+.65,step(){
          if(now()<this.at)return true;
          drop(echo);
          burst('snap',at.x,at.z,radius,.4,WHITE);
          area(at,radius,A*.45,{id:'snare',slot:1,tint:WHITE,push:0,impact:'pierce',stun:.45});
          return false;
        }});
      }
      api.cue('impact',.7,at);
      return false;
    }});
    api.cue('skill',.5,hero);
  }
  function markTarget(e,seconds,r){
    if(buff.mark)drop(buff.mark.view);
    if(r>=1)archery.prime(e,2);
    buff.mark={target:e,until:now()+seconds,r,view:visual('mark',{x:e.x,z:e.z,color:'#ffe08a',radius:1})};
    hero.utility={kind:'bow',technique:'hunter-mark',start:now(),until:now()+seconds,target:e,mark:.3+(r>=1?.1:0),color:'#ffe08a'};
  }
  function hunterMark(A,r,target){
    const foe=target?.hp>0?target:strongest(14);
    if(!foe)return false;
    markTarget(foe,8+(r>=2?3:0),r);
    burst('nova',foe.x,foe.z,1.4,.4,'#ffe08a');
    api.cue('skill',.6,foe);
    return true;
  }
  function strongest(range){
    let best=null;
    for(const e of enemies){
      if(!(e.hp>0)||dist(e,hero)>range||!api.freeLine(hero,e))continue;
      if(!best||(e.boss?1e6:0)+e.maxHp>(best.boss?1e6:0)+best.maxHp)best=e;
    }
    return best;
  }

  // ---------------------------------------------------------------------
  // Scales
  function chain(A,r,evolved){
    const links=5+(r>=1?2:0)+(evolved?2:0),power=A*1.05*(r>=2?1.2:1);
    const touched=new Set();
    let from=hero,last=null;
    for(let j=0;j<links;j++){
      const e=nearest(from,j?6.5:9,{exclude:touched});
      if(!e)break;
      if(j===0)hero.angle=facing(hero,e);
      api.effect('shock',from.x,from.z,.58,.42,VIOLET,{side:'hero',toX:e.x,toZ:e.z,link:j});
      hit(e,power*Math.max(.6,1-j*.06),facing(from,e),.2,{id:'origin',slot:0,tint:VIOLET,element:'shock',impact:'shock'});
      if(r>=3)e.kitShockUntil=now()+2;
      touched.add(e);from=e;last=e;
    }
    if(!last){
      const s=shot(hero.angle,13,power,9,VIOLET,'bolt',.4,{id:'origin',slot:0});
      s.maneuver.element='shock';
    }else if(r>=4){
      burst('nova',last.x,last.z,2.2,.4,VIOLET);
      area(last,2.2,A*.8,{id:'origin',slot:0,tint:VIOLET,element:'shock',push:.5,impact:'shock'});
    }
    api.cue('shock',.8,hero);
  }
  function ballLightning(A,r){
    let angle=aimAngle(12);
    const start=api.step(hero,angle,.8,.25,false);
    const duration=3.5+(r>=1?1:0),reach=3.2+(r>=2?.8:0),targets=r>=3?3:2,power=A*.2;
    const orb={x:start.x,z:start.z};
    const view=visual('orb',{x:orb.x,z:orb.z,radius:.55,color:STORM});
    const until=now()+duration;let tick=now()+.1;
    spawn({step(dt){
      const speed=3.3,nx=orb.x+Math.sin(angle)*speed*dt,nz=orb.z+Math.cos(angle)*speed*dt;
      if(api.walkable(nx,nz,.3)){orb.x=nx;orb.z=nz}
      else{
        const flipX=api.walkable(orb.x-Math.sin(angle)*speed*dt,nz,.3);
        angle=flipX?-angle:Math.PI-angle;
        burst('nova',orb.x,orb.z,.8,.2,STORM);
      }
      view.x=orb.x;view.z=orb.z;view.progress=1-(until-now())/duration;
      if(now()>=tick){
        tick+=.25;
        const picked=[...enemies].filter(e=>e.hp>0&&dist(e,orb)<=reach&&api.freeLine(orb,e))
          .sort((a,b)=>dist(a,orb)-dist(b,orb)).slice(0,targets);
        for(const e of picked){
          api.effect('shock',orb.x,orb.z,.5,.24,STORM,{side:'hero',toX:e.x,toZ:e.z,link:0});
          hit(e,power,facing(orb,e),.06,{id:'ball-lightning',slot:0,tint:STORM,element:'shock',impact:'shock',tick:true});
        }
        if(picked.length)api.cue('shock',.35,orb);
      }
      if(now()<until)return true;
      drop(view);
      if(r>=4){
        burst('nova',orb.x,orb.z,2.8,.5,STORM);
        area(orb,2.8,A*1.4,{id:'ball-lightning',slot:0,tint:STORM,element:'shock',push:.7,impact:'shock'});
        api.cue('impact',.85,orb);
      }else burst('nova',orb.x,orb.z,1.2,.3,STORM);
      return false;
    }});
    api.cue('shock',.7,hero);
  }
  function thunderfall(A,r){
    const target=groundTarget(11,5),at={x:target.x,z:target.z};
    if(target.foe)hero.angle=facing(hero,target.foe);
    const radius=2+(r>=2?.5:0),power=A*(r>=1?1.2:1);
    const view=visual('thunderMark',{x:at.x,z:at.z,radius,color:STORM});
    const fall=(spot,size,value,heavy)=>{
      burst('thunder',spot.x,spot.z,size,.55,STORM,{heavy});
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,spot)>size+(e.hurtRadius??e.radius??.4)||!api.freeLine(spot,e))continue;
        const center=dist(e,spot)<=size*.45;
        hit(e,value*(center?1.7:1)*(e.boss&&r>=4?1.35:1),facing(spot,e),.45,
          {id:'thunderfall',slot:0,tint:STORM,element:'shock',impact:'shock',stun:heavy?1.2:0,poise:heavy?25:0,heavy});
      }
      api.breakNear(spot.x,spot.z,size);
      api.cue('impact',heavy?1:.6,spot,0,heavy?'heavy':undefined);
      api.cue('shock',heavy?1:.6,spot);
    };
    spawn({at:now()+.6,step(){
      view.progress=clamp(1-(this.at-now())/.6,0,1);
      if(now()<this.at)return true;
      drop(view);
      fall(at,radius,power*1.3,true);
      if(r>=3)for(const side of [-1,1]){
        const spot={x:at.x+side*1.2,z:at.z+(Math.random()-.5)*1.6};
        spawn({at:now()+.9+(side>0?.18:0),step(){if(now()<this.at)return true;fall(spot,1.2,power*.4,false);return false}});
      }
      return false;
    }});
  }
  function plumbField(A,r,evolved){
    const radius=3.2+(r>=1?.6:0)+(evolved?.6:0),duration=8+(r>=2?3:0);
    const at={x:hero.x,z:hero.z};
    buff.field={...at,radius,until:now()+duration,r,A};
    hero.utility={kind:'scales',technique:'kit:origin',x:at.x,z:at.z,radius,slow:.4,start:now(),until:now()+duration,color:VIOLET};
    if(r>=3){
      let tick=now()+1;const field=buff.field;
      spawn({step(){
        if(buff.field!==field||now()>=field.until)return false;
        if(now()<tick)return true;
        tick+=1;
        const inside=enemies.filter(e=>e.hp>0&&dist(e,field)<=field.radius);
        const e=inside[Math.floor(Math.random()*inside.length)];
        if(e){burst('thunder',e.x,e.z,.9,.4,VIOLET,{small:true});hit(e,A*.25,0,.05,{id:'origin',slot:1,tint:VIOLET,element:'shock',impact:'shock',tick:true})}
        return true;
      }});
    }
  }
  function stormStep(A,r){
    const from={x:hero.x,z:hero.z};
    const angle=moveAngle(hero.angle);
    const to=api.step(hero,angle,6+(r>=1?1.5:0),.35,true);
    const power=A*.75*(r>=2?1.3:1);
    burst('bolt',from.x,from.z,1,.4,STORM,{toX:to.x,toZ:to.z});
    api.effect('vanish',from.x,from.z,1,.3,STORM);
    hero.x=to.x;hero.z=to.z;hero.angle=angle;
    api.effect('arrival',to.x,to.z,1.1,.35,STORM);
    api.invulnerable(.25);
    const group=new Set();
    line(from,to,.9,A*.45,{id:'storm-step',slot:1,tint:STORM,element:'shock',impact:'shock',group,onHit(e){e.kitShockUntil=now()+2}});
    for(const spot of [from,to]){
      burst('nova',spot.x,spot.z,1.8,.35,STORM);
      area(spot,1.8,power,{id:'storm-step',slot:1,tint:STORM,element:'shock',push:.5,impact:'shock'});
    }
    if(r>=3){buff.chainUntil=now()+2;buff.chainAmount=A*.25}
    if(r>=4)api.dash.add(1);
    api.cue('shock',.9,hero);
  }
  function staticShield(A,r){
    const capacity=hero.maxHp*(.3+(r>=1?.1:0));
    if(buff.shield)drop(buff.shield.view);
    buff.shield={left:capacity,capacity,until:now()+5,r,A,tick:now()+.2,view:visual('shield',{radius:1.15,color:STORM})};
    api.cue('shock',.7,hero);
  }
  function breakShield(broken){
    const s=buff.shield;if(!s)return;
    buff.shield=null;drop(s.view);
    const radius=3+(s.r>=3?1:0);
    burst('nova',hero.x,hero.z,radius,.5,STORM);
    area(hero,radius,s.A*(s.r>=3?1.5:1),{id:'static-shield',slot:1,tint:STORM,element:'shock',push:.8,impact:'shock'});
    if(broken&&s.r>=4)addSpeed(.4,2);
    api.cue('impact',.8,hero);api.cue('shock',.8,hero);
  }

  // ---------------------------------------------------------------------
  // Wand
  // The wand's attack slot calls the chosen creature (see summons.js).
  const callKind=id=>opener=>{api.summonCreatures(id,{single:!opener});api.cue('skill',.7,hero)};
  function launchWisp(from,angle,power,r,index=0,generation=0,{aug=false}={}){
    const w={x:from.x,z:from.z,angle,speed:6.5,age:0,life:3.2,target:null,generation};
    const view=visual('wisp',{x:w.x,z:w.z,radius:.32,color:SPIRIT,angle});
    spawn({step(dt){
      w.age+=dt;
      if(!(w.target?.hp>0)||w.age<.18){
        if(w.age>=.18)w.target=nearest(w,11,{filter:e=>!e.kitWispClaim||e.kitWispClaim<now()})||nearest(w,11);
        if(w.target)w.target.kitWispClaim=now()+.15+index*.01;
      }
      if(w.target){
        const turn=delta(facing(w,w.target),w.angle);
        w.angle+=clamp(turn,-9*dt,9*dt);
        w.speed=Math.min(14,w.speed+dt*16);
      }else w.speed=Math.max(4,w.speed-dt*4);
      const nx=w.x+Math.sin(w.angle)*w.speed*dt,nz=w.z+Math.cos(w.angle)*w.speed*dt;
      if(!api.walkable(nx,nz,.1)){drop(view);burst('nova',w.x,w.z,.6,.25,SPIRIT);return false}
      w.x=nx;w.z=nz;view.x=w.x;view.z=w.z;view.angle=w.angle;
      const e=enemies.find(foe=>foe.hp>0&&dist(foe,w)<(foe.hurtRadius??foe.radius??.4)+.32);
      if(e){
        drop(view);
        const alive=e.hp>0;
        if(aug)api.damageEnemy(e,power,w.angle,.18,false,'skill',false,{aug:true,kit:'aug',color:SPIRIT,impactStyle:'spirit'});
        else hit(e,power,w.angle,.18,{id:'soul-swarm',slot:0,tint:SPIRIT,impact:'spirit'});
        burst('nova',w.x,w.z,.9,.3,SPIRIT);
        if(r>=3)area(w,1.2,power*.4,{id:aug?'aug':'soul-swarm',slot:aug?undefined:0,tint:SPIRIT,push:.1,filter:other=>other!==e,impact:'spirit'});
        if(r>=4&&alive&&e.hp<=0&&generation<2)launchWisp(w,w.angle+Math.PI*.6,power,r,index,generation+1);
        return false;
      }
      if(w.age>=w.life){drop(view);burst('nova',w.x,w.z,.6,.25,SPIRIT);return false}
      return true;
    }});
  }
  function cloudPillar(A,r,evolved){
    const radius=3+(r>=1?.6:0)+(evolved?.6:0),duration=7+(r>=2?2:0);
    hero.utility={kind:'wand',technique:'kit:origin',x:hero.x,z:hero.z,radius,start:now(),until:now()+duration,
      defense:.35,projectileDefense:.35,haste:.5,lifeScale:.5,color:SPIRIT};
    const veil=hero.utility;
    if(r>=1){
      burst('nova',veil.x,veil.z,radius,.42,SPIRIT);
      area(veil,radius,A*.42,{id:'origin',slot:1,tint:SPIRIT,push:1.1,impact:'spirit'});
    }
    if(r>=2)spawn({pulse:now(),step(){
      if(hero.utility!==veil||now()>=veil.until)return false;
      if(now()<this.pulse)return true;
      this.pulse+=3;
      for(const a of allies)if(a.summonId&&dist(a,veil)<=radius){
        a.guardUntil=Math.max(a.guardUntil||0,now()+1.5);
        a.guardScale=Math.min(a.guardScale??1,.5);
        burst('feathers',a.x,a.z,.75,.42,SPIRIT,{soft:true});
      }
      return true;
    }});
    if(r>=3)api.summonCreatures(undefined,{single:true});
    buff.cloudHeal=r>=4?{until:now()+duration,tick:now()+1}:null;
    api.protect(.25);
  }
  function spiritBurst(A,r){
    // The sheep never charges into a foe; only fighting creatures burst.
    const spirits=allies.filter(a=>a.role==='familiar'&&a.kind!=='sheep');
    const radius=1.8+(r>=2?.5:0),base=A*.95*(r>=1?1.25:1);
    if(!spirits.length){
      api.summonCreatures(undefined,{single:true});
      return;
    }
    for(const a of spirits){
      const power=base*Math.max(.45,Math.min(2.2,a.power||1));
      // Lasting creatures pour out part of their strength and stay; brief
      // spirits from other blessings are spent whole.
      if(a.summonId&&a.maxHp)a.hp=Math.max(1,a.hp-a.maxHp*.3);
      else{const index=allies.indexOf(a);if(index>=0)allies.splice(index,1)}
      const target=nearest(a,12)||nearest(hero,12);
      const p={x:a.x,z:a.z};
      const view=visual('wisp',{x:p.x,z:p.z,radius:.5,color:SPIRIT,angle:0,big:true});
      spawn({step(dt){
        const goal=target?.hp>0?target:null;
        const d=goal?dist(p,goal):0;
        if(goal&&d>.5){
          const step=Math.min(d,dt*15),a2=facing(p,goal);
          p.x+=Math.sin(a2)*step;p.z+=Math.cos(a2)*step;view.x=p.x;view.z=p.z;view.angle=a2;
          return true;
        }
        drop(view);
        burst('nova',p.x,p.z,radius,.45,SPIRIT);
        area(p,radius,power,{id:'spirit-burst',slot:1,tint:SPIRIT,push:.7,stun:r>=4?1:0,impact:'spirit'});
        if(r>=1&&a.summonId&&allies.includes(a)){
          burst('beam',p.x,p.z,.10,.32,SPIRIT,{toX:a.x,toZ:a.z});
          a.ready=0;
        }
        if(r>=2)for(const foe of enemies)if(foe.hp>0&&dist(foe,p)<=radius&&api.freeLine(p,foe))slow(foe,.35,1.5);
        api.cue('impact',.75,p);
        return false;
      }});
    }
    if(r>=3)spawn({at:now()+.45,step(){if(now()<this.at)return true;api.summonCreatures(undefined,{single:true});return false}});
    api.cue('skill',.8,hero);
  }
  function lantern(A,r){
    const at=api.step(hero,hero.angle,.7,.25,true),duration=6+(r>=1?2:0),until=now()+duration;
    const view=visual('lantern',{x:at.x,z:at.z,radius:3,color:'#ffe9a8'});
    let heal=now()+1,shotAt=now()+.3,beats=0;
    if(r>=1){
      burst('feathers',at.x,at.z,2,.5,'#ffe9a8');
      for(const a of allies)if(a.summonId&&dist(a,at)<=3)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.2);
    }
    spawn({step(dt){
      view.progress=1-(until-now())/duration;view.covered=dist(hero,at)<=3;
      // Creatures resting by the lamp stay and strike faster.
      for(const a of allies)if(a.role==='familiar'&&dist(a,at)<=3){
        a.life+=dt;a.ready-=dt*.3;
        if(a.summonId&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*(r>=2?.1:.07)*dt);
      }
      if(now()>=heal){
        heal+=1;
        if(r>=3&&++beats%3===0){
          const wounded=allies.filter(a=>a.summonId&&a.hp<a.maxHp&&dist(a,at)>3&&dist(a,at)<12)
            .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
          if(wounded){
            wounded.hp=Math.min(wounded.maxHp,wounded.hp+wounded.maxHp*.25);
            burst('beam',at.x,at.z,.12,.44,'#ffe9a8',{toX:wounded.x,toZ:wounded.z});
          }
        }
        if(dist(hero,at)<=3&&hero.hp<hero.maxHp){
          const amount=Math.max(1,Math.round(hero.maxHp*(r>=3?.03:.02)));
          hero.hp=Math.min(hero.maxHp,hero.hp+amount);
          api.effect('text',hero.x,hero.z,1,.6,'#9cffb6',{text:'+'+amount});
        }
      }
      if(now()>=shotAt){
        shotAt+=.8;
        const foe=nearest(at,7);
        if(foe){
          const s=shot(facing(at,foe),15,A*.35*(r>=2?1.3:1),8,'#ffe9a8','bolt',.3,{id:'healing-lantern',slot:1,from:{x:at.x,z:at.z},pierce:r>=2?1:0});
          s.familiar=false;
        }
      }
      if(now()<until)return true;
      drop(view);
      if(r>=4){burst('nova',at.x,at.z,3,.5,'#ffe9a8');area(at,3,A,{id:'healing-lantern',slot:1,tint:'#ffe9a8',push:1})}
      return false;
    }});
    api.cue('skill',.6,hero);
  }

  // The summoner's charged release: a slow orb of spirits that tears
  // through everything it passes and scatters into familiars at the end.
  function spiritOrb(level,angle,amount){
    const big=level>=3,radius=big?1.35:1.05,speed=big?5.2:6.2,life=big?1.7:1.25;
    const start=api.step(hero,angle,.7,.2,false),orb={x:start.x,z:start.z};
    const view=visual('orb',{x:orb.x,z:orb.z,radius:big?.75:.55,color:SPIRIT,palette:'spirit'});
    const until=now()+life,ticks=new Map();
    spawn({step(dt){
      const nx=orb.x+Math.sin(angle)*speed*dt,nz=orb.z+Math.cos(angle)*speed*dt;
      const blocked=!api.walkable(nx,nz,.25);
      if(!blocked){orb.x=nx;orb.z=nz}
      view.x=orb.x;view.z=orb.z;view.progress=1-(until-now())/life;
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,orb)>radius+(e.hurtRadius??e.radius??.4)||!api.freeLine(orb,e))continue;
        if((ticks.get(e.id)||0)>now())continue;
        ticks.set(e.id,now()+.28);
        api.damageEnemy(e,amount*(big?.42:.36),angle,.15,true,'weapon',true,{level,kit:'charge',color:SPIRIT,impactStyle:'spirit',kitTick:true});
      }
      if(!blocked&&now()<until)return true;
      drop(view);
      burst('nova',orb.x,orb.z,radius*1.8,.45,SPIRIT);
      area(orb,radius*1.8,amount*(big?.9:.6),{id:'charge',tint:SPIRIT,push:.55,impact:'spirit',chargeLevel:level});
      if(big)api.summon(2,1,0,{familiarArt:true,at:{x:orb.x,z:orb.z},ready:.15,limit:5});
      api.cue('impact',big?.85:.6,orb);
      return false;
    }});
  }

  // 저울의 추: a weight falls where the scales point, draws enemies in,
  // then lands. At full charge the weighed enemies are found wanting
  // (단 5:27) and take more damage for three seconds.
  function balanceWeight(level,angle,amount,foe){
    const full=level>=3,radius=full?2.1:1.65;
    const at=foe?.hp>0&&dist(hero,foe)<9?{x:foe.x,z:foe.z}:api.step(hero,angle,4.6,.2,true);
    const pull=full?3.6:2.8,land=now()+(full?.5:.38);
    const view=visual('target',{x:at.x,z:at.z,radius,color:VIOLET});
    burst('nova',hero.x,hero.z,1,.3,VIOLET);
    api.cue('skill',.7,hero,angle);
    spawn({step(dt){
      view.progress=1-(land-now())/(full?.5:.38);
      for(const e of enemies){
        if(!(e.hp>0)||e.anchor)continue;
        const d=dist(e,at);
        if(d>pull||d<.45)continue;
        const k=Math.min(d-.4,dt*(e.boss?.8:4.2));
        api.shift(e,(at.x-e.x)/d*k,(at.z-e.z)/d*k,e.radius??.4);
      }
      if(now()<land)return true;
      drop(view);
      burst('slam',at.x,at.z,radius,.5,VIOLET);
      burst('nova',at.x,at.z,radius*1.3,.45,VIOLET);
      area(at,radius,amount*(full?1.55:1.15),{id:'charge',tint:VIOLET,impact:'force',push:.3,heavy:full,chargeLevel:level,charged:true,poise:full?16:8,
        onHit:e=>{if(full)e.kitExposeUntil=Math.max(e.kitExposeUntil||0,now()+3)}});
      if(full)api.effect('text',at.x,at.z,1,.6,VIOLET,{text:'달아 보니 부족하다'});
      api.cue('impact',full?1:.75,at,angle,'heavy');
      return false;
    }});
  }

  const augment=createAugmentEngine({api,hero,enemies,allies,now,burst,visual,drop,spawn,buff,
    burn,lavaPool,launchWisp,addSpeed,startMotion});

  const castSpell=isMage(hero)&&createSpellCasting({api,burst,visual,drop,spawn,area,hit,line,nearest,burn,slow,groundTarget,addSpeed});
  const casts={
    sword:{
      first:{origin:(A,r,ev)=>lightCrescent(A,r,ev),'flash-thrust':flashThrust,'host-blades':hostBlades},
      second:{origin:edenBlade,parry,afterimage}
    },
    greatsword:{
      first:{origin:fissure,cyclone,'skyfall-leap':leap},
      second:{origin:pillar,'iron-stance':ironStance,'war-cry':warCry}
    },
    bow:{
      first:{origin:scatter,'sky-piercer':skyPiercer,'arrow-rain':arrowRain},
      second:{origin:eagleWing,snare,'hunter-mark':(A,r)=>hunterMark(A,r)}
    },
    scales:{
      first:{origin:chain,'ball-lightning':ballLightning,thunderfall},
      second:{origin:plumbField,'storm-step':stormStep,'static-shield':staticShield}
    },
    wand:{
      first:{origin:callKind('origin'),'soul-swarm':callKind('soul-swarm'),'plague-field':callKind('plague-field'),
        'flock-sheep':callKind('flock-sheep'),'hail-cloud':callKind('hail-cloud'),archangel:callKind('archangel')},
      second:{origin:cloudPillar,'spirit-burst':spiritBurst,'healing-lantern':lantern}
    }
  };

  return {
    fx,archery,
    blades,
    canCast(slot,technique){
      if(hero.weapon==='bow'&&slot===1&&technique?.id==='hunter-mark'&&!strongest(14)){
        api.noteTechnique('표식 · 조준할 적 없음',1.3);return false;
      }
      return true;
    },
    cast(slot,technique,{amount,evolved,onUtilityArrive,opener=false}){
      if(castSpell){
        if(!castSpell(slot,amount,!opener))return false;
        if(trainingRank(hero,'surge'))buff.surgeUntil=now()+3;
        if(slot===0)augment.onCast(0,amount,{x:hero.x,z:hero.z});
        onUtilityArrive?.();
        return true;
      }
      const group=casts[hero.weapon]?.[slot?'second':'first'];
      const run=group?.[technique?.id||'origin']||group?.origin;
      if(!run)return false;
      const r=rankOf(slot),from={x:hero.x,z:hero.z},motion=buff.motion;
      const scaled=amount*skillBalance(hero.weapon,slot,technique?.id||'origin');
      if(hero.weapon==='wand'&&slot===0)run(opener);
      else run(scaled,r,evolved);
      if(opener&&slot===0&&hero.weapon==='greatsword')blades.arm(technique.id,scaled);
      masteryMark(slot,r,scaled);
      if(trainingRank(hero,'surge'))buff.surgeUntil=now()+3;
      augment.onCast(slot,amount,from);
      if(slot===1){
        // Moving utilities land later; awakenings that fire on arrival wait for it.
        const travel=buff.motion&&buff.motion!==motion?buff.motion:null;
        if(!travel||travel.length<=.01)onUtilityArrive?.();
        if(travel){
          const end=travel.onEnd;
          travel.onEnd=()=>{end?.();augment.onArrive(amount,from);if(travel.length>.01)onUtilityArrive?.();};
        }
        else augment.onArrive(amount,from);
      }
      return true;
    },
    // Called every fixed step after the hero moves.
    step(dt){
      const t=now();
      for(let i=entities.length-1;i>=0;i--){
        const entity=entities[i];
        if(entity.step(dt)===false){const index=entities.indexOf(entity);if(index>=0)entities.splice(index,1)}
      }
      buff.speed=buff.speed.filter(s=>s.until>t);
      archery?.step();
      stepWard(dt);
      blades?.step();
      augment.step();
      if(buff.parry&&t>buff.parry.until){drop(buff.parry.view);buff.parry=null}
      if(buff.parry)Object.assign(buff.parry.view,{x:hero.x,z:hero.z,angle:hero.angle});
      if(buff.shield){
        const s=buff.shield;Object.assign(s.view,{x:hero.x,z:hero.z,progress:1-s.left/s.capacity});
        if(t>=s.tick){
          s.tick=t+(s.r>=2?.33:.5);
          const e=nearest(hero,3.5);
          if(e){api.effect('shock',hero.x,hero.z,.5,.22,STORM,{side:'hero',toX:e.x,toZ:e.z,link:0});hit(e,s.A*.2,facing(hero,e),.05,{id:'static-shield',slot:1,tint:STORM,element:'shock',impact:'shock',tick:true})}
        }
        if(t>=s.until)breakShield(false);
      }
      if(buff.mark){
        const m=buff.mark;
        if(m.target.hp>0&&t<m.until){m.view.x=m.target.x;m.view.z=m.target.z;m.view.height=m.target.boss?3.6:m.target.role==='wisp'?1.4:2.4}
        else{
          drop(m.view);buff.mark=null;
          if(hero.utility?.technique==='hunter-mark')hero.utility=null;
        }
      }
      if(buff.rage){
        if(t<buff.cryUntil){buff.rage.x=hero.x;buff.rage.z=hero.z;buff.rage.progress=1-(buff.cryUntil-t)/6}
        else{drop(buff.rage);buff.rage=null}
      }
      if(buff.cloudHeal&&t<buff.cloudHeal.until&&t>=buff.cloudHeal.tick){
        buff.cloudHeal.tick+=1;
        const cloud=hero.utility?.kind==='wand'?hero.utility:null;
        if(cloud&&dist(hero,cloud)<=cloud.radius&&hero.hp<hero.maxHp)hero.hp=Math.min(hero.maxHp,hero.hp+1);
      }
      if(buff.eden&&hero.utility!==buff.eden)buff.eden=null;
      if(buff.field&&t>=buff.field.until)buff.field=null;
      for(const e of enemies){
        const b=e.kitBurn;
        if(!b||!(e.hp>0))continue;
        if(t>=b.until){e.kitBurn=null;continue}
        if(t>=b.tick){
          b.tick=t+.5;
          api.damageEnemy(e,b.dps*.5,0,0,false,'fire',false,{kit:'burn',kitSlot:b.source,color:FIRE,impactStyle:'fire',kitTick:true});
        }
      }
    },
    stepMotion,
    motionActive:()=>!!buff.motion||!!buff.stance,
    dashPose:()=>buff.motion?.dash?1:0,
    spinning:()=>!!buff.cyclone,
    attackHaste(){
      let haste=0;
      if(buff.surgeUntil>now())haste+=.12*Math.min(3,trainingRank(hero,'surge'));
      if(buff.cryUntil>now())haste+=.25;
      return haste+augment.attackHaste()+(archery?.haste()||0);
    },
    moveBonus(){
      let bonus=0;for(const s of buff.speed)bonus=Math.max(bonus,s.amount);
      if(buff.cyclone)bonus-=.2;
      return bonus+augment.moveBonus();
    },
    basicPower(){
      let power=1;
      if(buff.cryUntil>now()&&buff.cryRank>=3)power*=1.2;
      if(buff.pillar&&buff.pillar.r>=3&&buff.pillar.covers(hero))power*=1.2;
      return power;
    },
    forceCrit:kind=>kind==='weapon'&&(buff.critUntil>now()||augment.forceCrit(kind)),
    surgeBolts:()=>augment.surgeBolts(),
    chargeScale:()=>augment.chargeScale(),
    dashScale:()=>augment.dashScale(),
    manaRegen(){
      const f=buff.field;
      return f&&f.r>=4&&now()<f.until&&dist(hero,f)<=f.radius?1:0;
    },
    // Hooks the fight calls on contact.
    damageScale(e,kind,maneuver){
      let scale=1;
      if(maneuver?.shot?.centreArrow&&archery?.ready(e))scale*=1.75;
      const shock=maneuver?.element==='shock'||kind==='shock';
      if(shock&&e.kitShockUntil>now())scale*=1.2;
      if(shock&&buff.field&&now()<buff.field.until&&dist(e,buff.field)<=buff.field.radius)scale*=1.2;
      if(e.kitBurn&&buff.eden&&buff.eden.kitRank>=2)scale*=1.1;
      if(e.kitExposeUntil>now())scale*=1.25;
      if(buff.rain?.amp&&now()<buff.rain.until&&dist(e,buff.rain.at)<=buff.rain.radius&&api.freeLine(buff.rain.at,e))scale*=1+buff.rain.amp;
      return scale*augment.damageScale(e,kind,maneuver);
    },
    onHit(e,kind,maneuver,landed,points){
      if(!landed)return;
      if(maneuver?.shot?.centreArrow)archery?.contact(e,maneuver.shot);
      if(kind==='weapon'&&maneuver?.blade)blades?.contact(maneuver.blade);
      if(!hero.mounted)augment.onHit(e,kind,maneuver,points);
      if(kind==='weapon'&&maneuver?.blade?.imbueElement==='fire'&&buff.eden){
        burn(e,buff.eden.kitAmount*.12,3,1);
        if(buff.eden.kitRank>=2&&maneuver.blade.finisher){
          const next=nearest(e,2.9,{exclude:new Set([e])});
          if(next){
            burst('thrust',e.x,e.z,.62,.24,FIRE,{toX:next.x,toZ:next.z,angle:facing(e,next)});
            burn(next,buff.eden.kitAmount*.12,3,1);
          }
        }
      }
      if(buff.mark?.target===e&&buff.mark.r>=3&&(kind==='weapon'||kind==='skill'))api.recoverMana(2);
      if(kind==='weapon'&&buff.chainUntil>now()&&!maneuver?.kitChain){
        const other=nearest(e,4,{exclude:new Set([e])});
        if(other){
          api.effect('shock',e.x,e.z,.4,.2,STORM,{side:'hero',toX:other.x,toZ:other.z,link:0});
          api.damageEnemy(other,buff.chainAmount,facing(e,other),.05,false,'skill',false,{kit:'storm-step',kitChain:true,element:'shock',color:STORM});
        }
      }
    },
    onKill(e,kind,maneuver){
      augment.onKill(e,kind,maneuver);
      const slot=maneuver?.kitSlot;
      const glow=Math.min(2,trainingRank(hero,'afterglow'));
      if(glow&&Number.isInteger(slot)&&slot>=0&&slot<api.skillReady.length)
        for(let i=0;i<api.skillReady.length;i++)if(i!==slot)api.skillReady[i]=Math.max(now(),api.skillReady[i]-glow);
      if(buff.cryUntil>now()&&buff.cryRank>=4)hero.hp=Math.min(hero.maxHp,hero.hp+2);
      if(buff.mark?.target===e){
        const m=buff.mark;
        api.skillReady[0]=Math.min(api.skillReady[0],now());api.skillReady[1]=Math.min(api.skillReady[1],now());
        api.noteTechnique('사냥 성공 · 고유기 초기화',1.4);
        drop(m.view);buff.mark=null;
        if(m.r>=4){
          const next=nearest(e,8,{exclude:new Set([e])});
          if(next){markTarget(next,Math.max(2,m.until-now()),m.r);api.ring(next,1.2,'#ffe08a',.4);return}
        }
        if(hero.utility?.technique==='hunter-mark')hero.utility=null;
      }
      if(buff.plagues?.length){
        const field=buff.plagues.find(p=>p.until>now()&&dist(e,p)<=p.radius);
        if(field&&!e.boss){
          api.summon(1,field.r>=4?1.5:1,0,{familiarArt:true,at:{x:e.x,z:e.z},lifeScale:.8,ready:.2,limit:5});
          burst('nova',e.x,e.z,1,.4,PLAGUE);
        }
      }
    },
    // Returns true when a parry swallows the hit completely.
    parry(projectile,angle){
      return triggerParry(angle+Math.PI);
    },
    parryActive:()=>!!buff.parry&&now()<=buff.parry.until,
    // Shields and stances trim incoming damage; returns {points,steady}.
    incoming(points,projectile){
      let steady=false;
      const guarded=wardIncoming(points,projectile);
      if(guarded.absorbed)return guarded;
      points=augment.incoming(guarded.points);
      if(points<=0)return {absorbed:true,points:0};
      if(buff.stance&&now()<buff.stance.until){
        buff.stance.absorbed+=points*.8;points*=.2;steady=true;
        if(buff.stance.r>=4){api.recoverMana(5);api.dash.add()}
        burst('nova',hero.x,hero.z,1.2,.2,FIRE);
      }
      if(buff.cyclone?.guard<1)points*=buff.cyclone.guard;
      if(buff.pillar&&buff.pillar.covers(hero))points*=.7;
      if(buff.shield&&points>0){
        const s=buff.shield,taken=Math.min(s.left,points);
        s.left-=taken;points-=taken;
        burst('nova',hero.x,hero.z,1.3,.18,STORM);
        if(s.left<=.5)breakShield(true);
        if(points<=0)return {points:0,steady:true,absorbed:true};
      }
      return {points,steady};
    },
    // Bow arrows bend toward a marked target; eagle wing adds side arrows.
    steer(shot,dt){
      const m=buff.mark;
      if(!m||shot.side!=='hero'||shot.type!=='arrow'||!(m.target.hp>0))return;
      const turn=delta(facing(shot,m.target),shot.angle);
      if(Math.abs(turn)<.9)shot.angle+=clamp(turn,-4.5*dt,4.5*dt);
    },
    basicStrike({angle,amount,level=0,foe}){
      blades?.strike({angle,amount,level});
      if(!hero.mounted&&buff.eden?.spark){
        buff.eden.spark=false;
        const s=shot(angle,15,amount*.55,6,FIRE,'crescent',.56,{id:'origin',slot:1,element:'fire',pierce:5});
        s.art='sword';
      }
      if(!hero.mounted&&buff.cryRank>=3&&buff.cryUntil>now()&&hero.attackFinisher){
        burst('roar',hero.x,hero.z,2.9,.4,FIRE);
        area(hero,2.9,amount*.6,{id:'war-cry',slot:1,tint:FIRE,push:.2,stun:.35,impact:'force'});
      }
      if(!hero.mounted)augment.onStrike({angle,amount,level,foe});
      if(!hero.mounted)for(const entity of entities)if(entity.mirror)entity.strike(level);
      if(archery&&!hero.mounted&&!level&&buff.scatterUntil>now()){
        buff.scatterUntil=-1;
        const from={x:hero.x,z:hero.z};
        spawn({at:now()+.08,step(){
          if(now()<this.at)return true;
          const s=shot(angle,23,amount*.7,16,TEAL,'arrow',.26,{id:'origin',slot:0,from,pierce:1});
          Object.assign(s,{art:'bow',followUp:true});
          return false;
        }});
      }
      if(hero.weapon==='bow'&&!level&&!hero.mounted&&buff.eagleUntil>now()){
        const spread=buff.eagleRank>=2?.065:.16;
        for(const off of [-spread,spread]){
          const s=api.shoot(hero,angle+off,'hero',20,amount*.55,14,WHITE,'arrow',.26);
          s.art='bow';
        }
        if(buff.eagleEcho&&foe?.hp>0&&dist(buff.eagleEcho,foe)<17&&api.freeLine(buff.eagleEcho,foe)){
          const from=buff.eagleEcho,aim=facing(from,foe);
          buff.eagleEcho=null;
          burst('stringLight',from.x,from.z,1,.36,WHITE,{angle:aim});
          const s=shot(aim,25,amount,18,WHITE,'arrow',.31,{from,id:'origin',slot:1,pierce:2});
          Object.assign(s,{art:'bow',followUp:true});
        }
      }
    },
    imbueFinale(angle,amount){
      if(!buff.eden||buff.eden.kitRank<4)return;
      for(const off of [-.18,0,.18]){
        const s=shot(angle+off,15,amount*.55,8,FIRE,'crescent',.55,{id:'origin',slot:1,pierce:10,element:'fire'});
        s.art='sword';
      }
    },
    allyExpired(a){a.onExpire?.(a)},
    // Charged finishers that give every calling its own release.
    chargeFinisher(weapon,level,angle,amount,foe){
      if(weapon==='greatsword'&&level>=2){
        const reach=level>=3?3.2:2.4,radius=level>=3?2.1:1.5;
        const spot=api.step(hero,angle,reach,.2,true);
        spawn({at:now()+.06,step(){
          if(now()<this.at)return true;
          burst('slam',spot.x,spot.z,radius,.5,FIRE,{echo:level<3});
          burst('crack',spot.x,spot.z,radius*1.3,.9,FIRE,{angle});
          area(spot,radius,amount*(level>=3?.7:.45),{id:'charge',tint:FIRE,push:.7,poise:level>=3?16:8,impact:'force',chargeLevel:level});
          api.cue('impact',level>=3?1:.7,spot,angle,'heavy');
          return false;
        }});
      }
      if(weapon==='scales'&&level>=2)balanceWeight(level,angle,amount,foe);
    },
    chainFrom(e,amount,links){
      let from=e;const touched=new Set([e]);
      for(let j=0;j<links;j++){
        const next=nearest(from,5,{exclude:touched});
        if(!next)break;
        api.effect('shock',from.x,from.z,.5,.3,VIOLET,{side:'hero',toX:next.x,toZ:next.z,link:j});
        api.damageEnemy(next,amount,facing(from,next),.1,false,'shock',false,{kit:'charge',element:'shock',color:VIOLET});
        touched.add(next);from=next;
      }
    },
    reset(){
      entities.length=0;fx.length=0;buff.motion=null;buff.stance=null;buff.parry=null;buff.shield=null;hero.y=0;
    }
  };
}
