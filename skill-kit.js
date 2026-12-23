import {techniqueRank} from './technique-training.js';
import {selectedTechnique} from './techniques.js';
import {artUnlocked,trainingRank} from './arts.js';
import {createSpellcasting} from './spellcasting.js';
import {createSecretEngine} from './secrets.js';
import {createAugmentEngine} from './augment-kit.js';
import {createSongEngine} from './song-fight.js';
import {createLinkedArts} from './linked-arts.js';
import {skillBalance,wingSpread} from './skill-balance.js';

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
    eagleUntil:-1,eagleAmount:0,speed:[],guardScale:null,motion:null,parry:null,shield:null,stance:null,
    eden:null,pillar:null,field:null,cloudHeal:null
  };

  const rankOf=slot=>techniqueRank(hero,slot);
  const color=w=>({sword:GOLD,greatsword:FIRE,bow:TEAL,scales:VIOLET,wand:SPIRIT}[w]||GOLD);
  function visual(kind,props){
    const f={kit:kind,id:nextFx++,x:hero.x,z:hero.z,radius:1,color:GOLD,progress:0,side:'hero',...props};
    fx.push(f);return f;
  }
  const drop=f=>{const i=fx.indexOf(f);if(i>=0)fx.splice(i,1)};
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
    const at=foe?{x:foe.x,z:foe.z}:ahead(hero,hero.angle,3.2);
    const radius=1.15+.25*(r-2),power=amount*echoPower[Math.min(4,r)],group=new Set();
    spawn({at:now()+.3,step(){
      if(now()<this.at)return true;
      burst(r>=4?'thunder':r>=3?'fusion':'nova',at.x,at.z,radius,.45,tint,{small:true,second:WHITE});
      area(at,radius,power,{group,id:'mastery-echo',slot:0,tint,impact:r>=4?'shock':'slash',push:.2});
      return false;
    }});
  }

  // Damage ------------------------------------------------------------------
  function hit(e,amount,angle,push,options={}){
    const {id,slot,tint,element=null,impact,impactVariant,poise=0,stun=0,tick=false,heavy=false,
      chargeLevel,charged=false,strikeTier,strikeSkill,strikeLead}=options;
    if(!(e.hp>0))return false;
    const before=e.hp-(e.heldDamage||0);
    // Charged weapon releases built here still count as the weapon's 모아치기.
    if(charged)api.damageEnemy(e,amount,angle,push,true,'weapon',true,
      {level:chargeLevel,kit:'charge',color:tint,element,impactStyle:impact,poiseBonus:poise,kitHeavy:heavy});
    else api.damageEnemy(e,amount,angle,push,id!=='aug','skill',false,
      {kit:id,kitSlot:slot,aug:id==='aug',color:tint,element,impactVariant,impactStyle:impact,poiseBonus:poise+(e.boss?stun*10:0),kitTick:tick,kitHeavy:heavy,kitChargeLevel:chargeLevel,strikeTier,strikeSkill,strikeLead});
    const landed=e.hp-(e.heldDamage||0)<before;
    // Repeated arts share one pulse descriptor for this cast. Consume the
    // visual accent on the first landed hit, keeping every hit's tick rules.
    if(landed&&strikeLead)options.strikeLead=false;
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
    // Each learned flame keeps its own ticks and kill effect. Reapplying
    // that same flame refreshes it without multiplying its damage.
    const t=now(),burns=e.kitBurn??={until:t,sources:new Map()};
    const current=burns.sources.get(source);
    if(current?.until>t){
      current.dps=Math.max(current.dps,dps);
      current.until=Math.max(current.until,t+seconds);
    }else burns.sources.set(source,{dps,until:t+seconds,tick:t+.5});
    burns.until=Math.max(burns.until,t+seconds);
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
  // Follow-up blades use fixed origins. A dodge after release cannot pull a
  // delayed strike through a wall or move a crossing cut away from its arc.
  // Practice cuts and stored blades share these helpers with active skills.
  // Only an actual skill carries its slot and can trigger its awakenings.
  function bladeWave(from,angle,damage,range,radius,element,id,slot){
    const tint=element?FIRE:GOLD;
    const s=shot(angle,19,damage,range,tint,'crescent',radius,{id,slot,from,element,pierce:12});
    s.art='sword';s.charged=false;s.charge=0;s.followUp=true;
    return s;
  }
  function quickCut(from,angle,radius,sweep,amount,{tint=GOLD,element,id,direction=-1,heavy=false,...extra}){
    api.effect('slash',from.x,from.z,radius,heavy?.31:.21,tint,{angle,sweep,direction,weapon:hero.weapon,
      skill:1,combo:direction<0?2:3,modelScale:1,weight:heavy?1:.65,side:'hero',imbueElement:element,contactInstant:true});
    return area(from,radius,amount,{id,tint,element,impact:'slash',heavy,push:heavy?.56:.13,
      filter:e=>Math.abs(delta(facing(from,e),angle))<=sweep/2,...extra});
  }
  function swordPractice(angle,level,amount){
    const r=artUnlocked(hero,0)?rankOf(0):0;
    const element=edenAttackElement(),tint=element?FIRE:GOLD;
    if(hero.strikeDash&&element&&buff.eden.kitRank>=1){
      burst('flameRing',hero.x,hero.z,2.2,.35,FIRE);
      area(hero,2.2,buff.eden.kitAmount*.35,{id:'origin',slot:1,tint:FIRE,element,push:.1});
    }
    if(!r)return;
    const from={x:hero.x,z:hero.z},id=selectedTechnique(hero,0).id;
    if(hero.strikeDash){
      if(r<3)return;
      const to=api.step(from,angle,4.6,.15,true);
      burst('thrust',from.x,from.z,1,.32,tint,{angle,toX:to.x,toZ:to.z});
      line(from,to,.54,amount*.66,{id,tint,element,impact:'slash',push:.22});
    }else if(!level&&hero.combo===2&&r>=2){
      spawn({at:now()+.15,step(){
        if(now()<this.at)return true;
        quickCut(from,angle,2.75,2.4,amount*.46,{tint,element,id,direction:1});
        return false;
      }});
    }else if((!level&&hero.combo===3)||(level===3&&r>=4)){
      const full=level===3;
      if(id==='flash-thrust'){
        const to=api.step(from,angle,full?7.5:5,.2,true);
        burst('thrust',from.x,from.z,1,.4,tint,{angle,toX:to.x,toZ:to.z});
        line(from,to,full?1.3:.7,amount*.62,{id,tint,element,impact:'slash',stun:full?.8:.2,push:.18});
      }else if(id==='host-blades'){
        const goal=api.step(from,angle,2.4,.15,true);
        for(const side of [-1,1]){
          const flank=api.step(from,angle+side*TAU/4,full?2.3:1.5,.18,true);
          bladeWave(flank,facing(flank,goal),amount*.31,full?8:5,.42,element,id);
        }
        if(full)quickCut(from,angle,3.6,TAU,amount*.31,{tint,element,id,heavy:true});
      }else{
        for(const off of full?[-.38,0,.38]:[0])
          bladeWave(from,angle+off,amount*(full?.33:.55),full?9:6,.5,element,id);
      }
    }
  }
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
    for(let i=entities.length-1;i>=0;i--)if(entities[i].hostBlades)entities[i].finish();
    const view=visual('orbit',{radius,color:tint,count,spin:0});
    const pulse={id:'host-blades',slot:0,tint,element,impact:'slash',tick:true,strikeLead:true};
    const blades=Array.from({length:count},(_,i)=>({offset:i*TAU/count,ready:new Map()}));
    const until=now()+duration;
    const entity=spawn({hostBlades:true,spin:0,step(dt){
      this.spin+=dt*4.4;
      view.x=hero.x;view.z=hero.z;view.spin=this.spin;view.progress=1-(until-now())/duration;
      for(const blade of blades){
        // The larger mastered orbit still cuts through the old inner edge.
        const a=this.spin+blade.offset,p=ahead(hero,a,radius),inner=r>=3?ahead(hero,a,1.95):p;
        for(const e of enemies){
          if(!(e.hp>0)||segmentGap(e,inner,p).gap>.72+(e.hurtRadius??e.radius??.4)||!api.freeLine(hero,e))continue;
          if((blade.ready.get(e.id)||0)>now())continue;
          blade.ready.set(e.id,now()+.42);
          if(hit(e,power,a+Math.PI/2,.18,pulse)&&r>=4)api.recoverMana(1);
        }
      }
      if(now()>=until){this.finish();return false}
      return true;
    },finish(){
      drop(view);
      const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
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
    burst('parryFlash',hero.x,hero.z,2.9,.5,GOLD,{angle});
    api.slashFx(2.9,.3,GOLD,{sweep:TAU,weight:1,charge:3});
    area(hero,3,power,{id:'parry',slot:1,tint:GOLD,impact:'counter',push:.75,stun:p.r>=3?1:0,heavy:true});
    if(p.r>=1)api.dash.add();
    if(p.r>=2)bladeWave({x:hero.x,z:hero.z},angle,power*.45,8,.66,edenAttackElement(),'parry',1);
    if(p.r>=4)hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.04));
    api.cue('parry',1,hero,angle);
    api.effect('text',hero.x,hero.z,1,.7,GOLD,{text:'반격!'});
    return true;
  }
  // 빛의 분신: a light double fights beside the pilgrim and copies every basic
  // strike at its own position. It never moves the pilgrim (that is 섬광 돌파).
  function afterimage(A,r){
    for(let i=entities.length-1;i>=0;i--)if(entities[i].mirror)entities[i].finish();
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
      if(now()>=until){this.finish();return false}
      return true;
    },strike(level,opening=false){
      const foe=nearest(pos,4.2);
      if(!opening&&r>=2&&hero.combo===2&&foe){
        const flank=api.step(foe,facing(hero,foe),1.25,.3,true);
        if(api.freeLine(pos,flank)&&api.freeLine(hero,flank)){
          burst('thrust',pos.x,pos.z,.75,.25,WHITE,{angle:facing(pos,flank),toX:flank.x,toZ:flank.z});
          pos.x=flank.x;pos.z=flank.z;
        }
      }
      const angle=foe?facing(pos,foe):hero.angle;
      const ghost=visual('mirror',{x:pos.x,z:pos.z,color:WHITE,ghostLife:.38,
        ghost:{...hero,x:pos.x,z:pos.z,angle,attackStage:'strike',attackPhase:.55,attack:.75,skillPose:0,strikeCharge:level,utility:null}});
      spawn({at:now()+.3,step(){if(now()<this.at)return true;drop(ghost);return false}});
      const spin=level>=2,radius=spin?3.0:2.5;
      api.effect('slash',pos.x,pos.z,radius,.28,WHITE,{angle,combo:1,charge:level,weight:spin?.9:.6,modelScale:1,direction:1,
        dash:false,mounted:false,weapon:'sword',skill:2,side:'hero',sweep:spin?Math.PI*2:2.4});
      area(pos,radius,power*(spin?1.5:1),{id:'afterimage',slot:1,tint:WHITE,impact:'slash',push:spin?.7:.3,
        stun:spin&&r>=3?1.2:0,heavy:spin,filter:spin?null:e=>Math.abs(delta(facing(pos,e),angle))<=1.25});
    },finish(){
      drop(view);
      const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
      burst('nova',pos.x,pos.z,1.4,.4,WHITE);
      if(r<4)return;
      const foe=nearest(pos,8);
      const to=foe?{x:foe.x,z:foe.z}:pos;
      burst('thrust',pos.x,pos.z,1,.4,WHITE,{toX:to.x,toZ:to.z,angle:facing(pos,to)});
      burst('nova',to.x,to.z,2.6,.45,WHITE);
      area(to,2.6,A*1.2,{id:'afterimage',slot:1,tint:WHITE,impact:'force',push:.7,heavy:true});
      api.cue('impact',.8,to);
    }});
    if(r>=1)entity.strike(0,true);
    return entity;
  }

  // ---------------------------------------------------------------------
  // Greatsword
  let stock=0,stockView=null,lastSweep;
  function bankEdge(count=1){
    if(stock>=3||hero.mounted)return;
    stock=Math.min(3,stock+count);
    stockView??=visual('edgeStock',{color:FIRE,angle:hero.angle});
    stockView.count=stock;
    if(stock===3)burst('snap',hero.x,hero.z,1.3,.3,GOLD);
  }
  function releaseEdges(angle,level,amount){
    if(!stock)return;
    const count=stock;
    if(count===3)api.protect(.65);
    stock=0;drop(stockView);stockView=null;
    const from={x:hero.x,z:hero.z},range=level===3?12:8;
    const focus=api.step(from,angle,4,.15,true);
    for(let i=0;i<count;i++){
      const side=i-(count-1)/2;
      const point=api.step(from,angle+Math.sign(side)*TAU/4,Math.abs(side)*1.2,.18,true);
      const aim=dist(from,focus)>1?facing(point,focus):angle;
      const s=bladeWave(point,aim,amount*(count===3?.42:.27),range,.52,'fire','edge-release');
      s.evolved=count===3;s.maneuver.kitChargeLevel=level;
    }
    burst('fan',from.x,from.z,2.4,.28,GOLD,{angle,spread:1});
    api.noteTechnique('검기 방출 · '+count+'연참',.75);
  }
  function bladeLink(id,A,final){
    const r=rankOf(0),leap=id==='skyfall-leap',angle=aimAngle(8);
    hero.angle=angle;
    const from={x:hero.x,z:hero.z};
    const opts={id,slot:0,tint:FIRE,element:'fire'};
    if(!final){
      // The rising cut draws enemies into the landing. The reverse cut
      // reaches ahead and sets up the lane of the finishing wave.
      const radius=leap?3.5:4,sweep=leap?TAU:3.4;
      const hits=quickCut(from,angle,radius,sweep,A*.46,{...opts,push:0,stun:leap?.45:.14,
        onHit:e=>{if(leap&&low(e)&&!e.anchor)api.impulse(e,facing(e,from),2.2)}});
      if(hits)bankEdge();
      if(r>=1)bladeWave(from,angle,A*.28,7,.54,'fire',id,0);
      if(r>=2)spawn({at:now()+.11,step(){
        if(now()<this.at)return true;
        quickCut(from,angle,radius,sweep,A*.32,{...opts,tint:WHITE,direction:1});
        return false;
      }});
      api.cue('slash',.67,hero,angle);
      return;
    }
    if(leap){
      const at=api.step(from,angle,1,.2,true);
      burst('slam',at.x,at.z,3.4,.46,FIRE);
      quickCut(at,angle,3.4,TAU,A*.85,{...opts,heavy:true,direction:1,poise:r>=4?18:9,strikeTier:3});
      if(r>=4)bankEdge();
    }else{
      api.slashFx(3.6,.28,GOLD,{sweep:3.1,weight:1,charge:3,finisher:true,direction:1});
      for(const off of r>=4?[-.42,0,.42]:[0]){
        const wave=bladeWave(from,angle+off,A*(off?.4:1.4),11,.86,'fire',id,0);
        if(!off)wave.strikeTier=3;
      }
    }
    api.cue('slash',1,hero,angle,'finisher');
  }
  function fissure(A,r,evolved){
    const count=4+(r>=1?2:0)+(evolved?1:0),radius=1.25+(evolved?.25:0),power=A*.62*(r>=2?1.2:1);
    const base=aimAngle(10);
    hero.angle=base;
    const lines=r>=4?[0,-.38,.38]:[0];
    api.cue('impact',.85,hero,base);
    for(const offset of lines){
      const angle=base+offset,group=new Set(),finishers=new Set(),scale=offset?.7:1;
      for(let i=0;i<(offset?count-1:count);i++){
        const at=now()+.06+i*.075,spot=api.step(hero,angle,1.2+i*1.3,.2,true);
        const last=i===(offset?count-2:count-1);
        // Extending the fissure keeps its old eruption. Both peaks share a
        // hit list so a wall cannot stack the two finishers on one enemy.
        const peak=last||(!offset&&r>=1&&i===count-3);
        spawn({at,step(){
          if(now()<this.at)return true;
          if(!offset||last)api.effect('eruption',spot.x,spot.z,radius*(peak?1.25:.9),.55,FIRE,{side:'hero'});
          burst('crack',spot.x,spot.z,radius*1.2,.9,FIRE,{angle,lesser:!!offset});
          const landed=area(spot,radius*(peak?1.25:1),power*scale*(peak?1.6:1),{id:'origin',slot:0,tint:FIRE,element:'fire',
            group:peak?finishers:group,push:peak?.75:.5,poise:peak?14:4,impact:'fire'});
          // Only the first, close fracture can cover the follow-up.
          if(!offset&&i===0&&landed)api.protect(.5);
          if(last){
            api.cue('impact',.7,spot,angle);
            if(r>=3&&!offset)lavaPool(spot,A*.14,3,0);
          }
          return false;
        }});
      }
    }
  }
  // Only fissure's lava is part of an attack cast. Fire awakenings can
  // leave the same pool after a charge, utility skill or elemental reaction.
  function lavaPool(at,dps,seconds,slot){
    const view=api.effect('fire',at.x,at.z,1.4,seconds,FIRE,{persistent:true,side:'hero'});
    let tick=now()+.5;const until=now()+seconds;
    spawn({step(){
      if(now()>=tick){tick+=.5;area(at,1.5,dps*.5,{id:slot===0?'origin':'aug',slot,tint:FIRE,element:'fire',push:0,impact:'fire',tick:true})}
      return now()<until&&view.life>0;
    }});
  }
  function cyclone(A,r){
    const duration=1.8+(r>=1?.5:0),radius=2.4+(r>=2?.4:0),power=A*.30*(r>=2?1.12:1);
    const until=now()+duration,view=visual('cyclone',{radius,color:FIRE});
    let tick=now(),swing=0;
    const pulse={id:'cyclone',slot:0,tint:FIRE,push:.12,impact:'slash',tick:true,strikeLead:true};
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
        const hits=area(hero,radius,power,pulse);
        if(hits&&(swing-1)%4===0)bankEdge();
        if(r>=2&&swing%4===0){
          const foe=nearest(hero,8);
          if(foe)bladeWave({x:hero.x,z:hero.z},facing(hero,foe),A*.25,8,.56,'fire','cyclone',0);
        }
      }
      if(now()<until)return true;
      drop(view);buff.cyclone=null;
      if(r>=1)api.dash.add();
      if(r>=4)api.readyFinisher();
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
  function pillarRush(A,r,evolved){
    const heading=api.heading(),foe=heading===null?nearest(hero,6):null;
    const angle=foe?facing(hero,foe):heading??hero.angle;
    const length=heading!==null?4.8:foe?clamp(dist(hero,foe)-1,0,4.8):0;
    const to=api.step(hero,angle,length,.35,true),travel=dist(hero,to);
    const arrive=()=>{
      pillar(A,r,evolved);
      bankEdge();
      if(r>=2)quickCut(hero,angle,3.2,TAU,A*.58,{tint:FIRE,element:'fire',slot:1,id:'origin'});
      if(r>=3)api.dash.add();
    };
    if(travel<.1){arrive();return}
    const group=new Set();
    burst('thrust',hero.x,hero.z,1,.35,FIRE,{toX:to.x,toZ:to.z,angle});
    api.cue('dash',.85,hero,angle);
    startMotion({angle,length:travel,duration:.21,ease:true,dash:true,grace:.13,
      onStep(a,b){
        if(r>=1)line(a,b,.86,A*.55,{id:'origin',slot:1,tint:FIRE,element:'fire',group,impact:'fire',push:.22});
      },onEnd:arrive});
  }
  function pillar(A,r,evolved){
    if(buff.pillar)buff.pillar.end();
    const duration=6+(r>=1?2:0)+(evolved?2:0),radius=2.6+(r>=2?.6:0);
    const at={x:hero.x,z:hero.z},until=now()+duration;
    const view=visual('pillar',{x:at.x,z:at.z,radius,color:FIRE});
    const pulse={id:'origin',slot:1,tint:FIRE,element:'fire',push:.05,impact:'fire',tick:true,strikeLead:true};
    let tick=now()+.25;
    const entity={x:at.x,z:at.z,radius,until,r,
      covers:p=>dist(p,at)<=radius,
      end(){
        drop(view);if(buff.pillar===this)buff.pillar=null;
        const index=entities.indexOf(this);if(index>=0)entities.splice(index,1);
        if(r>=4){
          burst('nova',at.x,at.z,radius*1.25,.55,FIRE);
          api.effect('eruption',at.x,at.z,radius,.6,FIRE,{side:'hero'});
          area(at,radius*1.25,A*1.5,{id:'origin',slot:1,tint:FIRE,element:'fire',push:.9,impact:'fire'});
          api.cue('impact',.9,at);
        }
      },
      step(){
        view.progress=1-(until-now())/duration;view.covered=this.covers(hero);
        if(now()>=tick){tick+=.5;area(at,radius,A*.2,pulse)}
        if(now()<until)return true;
        this.end();return false;
      }};
    buff.pillar=spawn(entity);
    api.effect('eruption',at.x,at.z,1.6,.5,FIRE,{side:'hero'});
    api.cue('fire',.8,at);
  }
  function ironStance(A,r){
    const duration=1.2+(r>=1?.3:0);
    const view=visual('stance',{radius:1.3,color:FIRE});
    buff.stance={until:now()+duration,absorbed:0,r,A,view};
    const angle=moveAngle(hero.angle+Math.PI);
    const retreat=api.step(hero,angle,2.2,.35,true);
    startMotion({angle,face:hero.angle,length:dist(hero,retreat),duration:.21,dash:true,grace:-.09});
    api.lockActions(duration+.05);
    spawn({step(){
      view.x=hero.x;view.z=hero.z;view.progress=1-(buff.stance?.until-now())/duration;
      if(buff.stance&&now()<buff.stance.until)return true;
      const stance=buff.stance;buff.stance=null;drop(view);
      if(!stance)return false;
      const angle=aimAngle(5);hero.angle=angle;
      // A retreat needs enough reach to hit the attacker we stepped away from.
      const reach=stance.absorbed?4.9:4.2;
      const power=Math.min(A*2.4,A*(r>=2?1.3:1)+stance.absorbed*1.6);
      api.slashFx(reach,.32,FIRE,{sweep:3.3,weight:1,charge:3,finisher:true});
      let landed=0;
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,hero)>reach+(e.hurtRadius??e.radius??.4))continue;
        if(Math.abs(delta(facing(hero,e),angle))>1.65||!api.freeLine(hero,e))continue;
        if(hit(e,power,angle,e.boss?.2:.85,{id:'iron-stance',slot:1,tint:FIRE,impact:'slash',poise:18,heavy:true}))landed++;
      }
      if(r>=3){const s=shot(angle,16,power*.6,9,FIRE,'crescent',.7,{id:'iron-stance',slot:1,pierce:20});s.art='sword';s.imbueElement='fire'}
      burst('slam',hero.x,hero.z,2.2,.4,FIRE);
      api.cue('impact',landed?1:.7,hero,angle,'heavy');
      if(stance.absorbed>0){
        bankEdge(r>=4?3:1);
        if(r>=1)api.dash.add();
        if(r>=2)api.readyFinisher();
        api.effect('text',hero.x,hero.z,1,.7,FIRE,{text:'철벽 반격!'});
      }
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
    addSpeed(.25,duration);
    api.dash.add(r>=1?2:1);
    if(!buff.rage)buff.rage=visual('rage',{radius:1,color:'#ff6a4a'});
    api.cue('impact',.9,hero,hero.angle);api.cue('horn',.6,hero);
  }

  // ---------------------------------------------------------------------
  // Bow
  // Marks are attached to foes, not the current aim. A dash or a
  // close-range discharge sets up a follow-up even after repositioning.
  const feathers=e=>e.featherUntil>now()?e.feathers:0;
  function primeFeather(e,count){
    if(e.hp<=0)return;
    e.feathers=Math.max(count,feathers(e));
    e.featherUntil=now()+3;
    if(e.featherView)return;
    const view=e.featherView=visual('pinions',{x:e.x,z:e.z,count:e.feathers,color:TEAL});
    spawn({step(){
      if(e.hp<=0||!feathers(e)){drop(view);e.featherView=null;return false}
      Object.assign(view,{x:e.x,z:e.z,count:e.feathers,fade:Math.min(1,(e.featherUntil-now())*3)});
      return true;
    }});
  }
  function featherHit(e,maneuver){
    const arrow=maneuver?.shot,counts=arrow?.featherCount;
    if(!counts&&!(maneuver?.kit==='sky-piercer'&&feathers(e)))return;
    const stacks=feathers(e)+(counts||3);
    if(stacks<3){primeFeather(e,stacks);return}
    e.featherUntil=0;
    if(counts)api.resonate(e,arrow.damage);
    // A normal shot cashing in the third feather fans out to nearby foes.
    // The primary target, reflected arrows and skill volleys cannot double-dip.
    if(counts&&!arrow.charged&&!arrow.skill&&!arrow.followUp&&arrow.bowFlight!=='ricochet'){
      const side=enemies.filter(o=>o!==e&&o.hp>0&&dist(e,o)<=2.65&&api.freeLine(e,o))
        .sort((a,b)=>dist(e,a)-dist(e,b)).slice(0,2);
      for(const o of side){
        const a=facing(e,o);
        burst('fan',e.x,e.z,dist(e,o),.26,TEAL,{angle:a,spread:.32});
        hit(o,arrow.damage*1.6,a,.03,{id:'feather-break',tint:TEAL,impact:'pierce',tick:true});
      }
    }
    burst('snap',e.x,e.z,1.1,.33,WHITE);
    api.recoverMana(2);
    buff.galeUntil=now()+1.3;
    buff.featherGuardUntil=now()+1.3;
    api.noteTechnique('깃 파열 · 속사 가속 · 피해 감소',1.3);
    if(buff.mark?.target===e&&buff.mark.r>=2&&hero.utility?.target===e)
      buff.mark.until=hero.utility.until=Math.min(now()+11,buff.mark.until+.5);
    if((counts&&trainingRank(hero,'calling:bow')>=2)||arrow?.relay){
      const next=nearest(e,6,{exclude:new Set([e])});
      if(!next)return;
      const from={x:e.x,z:e.z},power=arrow.damage*.7;
      spawn({at:now()+.05,step(){
        if(now()<this.at)return true;
        if(next.hp>0&&api.freeLine(from,next)){
          const s=api.shoot(from,facing(from,next),'hero',22,power,7,TEAL,'arrow',.29);
          Object.assign(s,{hitIds:new Set([e.id]),evolved:true,followUp:true});
        }
        return false;
      }});
    }
  }
  function scatter(A,r,evolved){
    const angle=aimAngle(10);hero.angle=angle;
    const count=7+(r>=1?2:0)+(evolved?2:0),spread=.95,power=A*.42*(r>=2?1.2:1);
    const volleyHits=new Map(),falloff=[1,.8,.62,.48,.38,.3,.24,.2,.16,.14,.12];
    for(let i=0;i<count;i++){
      const off=(i/(count-1)-.5)*spread;
      // Center arrows lead the fan. Random speeds made the third feather land
      // on a different damage tier even when firing at a stationary target.
      const speed=24-4*Math.abs(off)/spread;
      const s=shot(angle+off,speed,power,12.5,i===(count-1)/2?WHITE:TEAL,'arrow',.3,{id:'origin',slot:0,pierce:r>=4?1:0});
      // Only the central pair and spine can stack, never all eleven pellets.
      Object.assign(s,{art:'bow',volleyHits,volleyFalloff:falloff,featherCount:Math.abs(off)<.16?1:0,relay:r>=2});
    }
    burst('fan',hero.x,hero.z,2.4,.3,TEAL,{angle,spread});
    startMotion({angle:angle+Math.PI,face:angle,length:2.1,duration:.16,ease:true,recover:.04,grace:.04});
    if(r>=3){addSpeed(.4,1.2);buff.galeUntil=now()+1.5}
    api.cue('skill',.85,hero,angle);
  }
  function skyPiercer(A,r){
    const target=buff.mark?.target;
    const angle=target?.hp>0&&dist(hero,target)<=18&&api.freeLine(hero,target)?facing(hero,target):aimAngle(18);
    hero.angle=angle;
    const draw=visual('draw',{radius:1,color:WHITE,angle});
    const drawTime=r>=1&&buff.galeUntil>now()?.1:.32;
    api.lockActions(drawTime+.18);
    spawn({at:now()+drawTime,step(){
      draw.x=hero.x;draw.z=hero.z;draw.progress=clamp(1-(this.at-now())/drawTime,0,1);
      if(now()<this.at)return true;
      drop(draw);
      const from={x:hero.x,z:hero.z},end=api.step(hero,angle,18,.12,false);
      const width=(r>=4?.95:.72),power=A*1.6*(r>=1?1.15:1);
      burst('beam',from.x,from.z,width,.5,WHITE,{toX:end.x,toZ:end.z,angle,arrowLine:true});
      let kills=0,farthest=null;
      line(from,end,width,power,{id:'sky-piercer',slot:0,tint:WHITE,impact:'pierce',push:.4,
        scale:along=>1+.8*clamp(along/14,0,1),
        onHit(e){
          if(e.hp<=0)kills++;
          if(!farthest||dist(from,e)>dist(from,farthest))farthest=e;
        }});
      if(r>=3&&kills)api.skillReady[0]=Math.max(now(),api.skillReady[0]-kills);
      if(r>=2){
        const trail=visual('lane',{x:from.x,z:from.z,toX:end.x,toZ:end.z,radius:width,color:WHITE});
        const until=now()+1.5;
        spawn({step(){
          for(const e of enemies)if(e.hp>0&&segmentGap(e,from,end).gap<width+.4)slow(e,.45,.3);
          trail.progress=1-(until-now())/1.5;
          if(now()<until)return true;
          drop(trail);return false;
        }});
      }
      if(r>=4){
        const impact=farthest||end;
        burst('nova',impact.x,impact.z,2.2,.4,WHITE);
        area(impact,2.2,A*.7,{id:'sky-burst',slot:0,tint:WHITE,push:.6});
      }
      startMotion({angle:angle+Math.PI,face:angle,length:.7,duration:.12,ease:true,recover:.05,grace:0});
      api.cue('impact',.95,hero,angle,'heavy');
      return false;
    }});
  }
  function arrowRain(A,r,evolved){
    const prey=buff.mark?.target;
    const target=prey?.hp>0&&dist(hero,prey)<=12&&api.freeLine(hero,prey)?prey:groundTarget(12,5);
    const at={x:target.x,z:target.z};
    const radius=2.6+(r>=1?.6:0),duration=2+(r>=2?1:0),power=A*.13;
    const until=now()+duration;let tick=now()+.2;
    api.effect('arrowfall',at.x,at.z,radius,duration,TEAL,{side:'hero',evolved:true});
    const view=visual('zone',{x:at.x,z:at.z,radius,color:TEAL});
    const field={at,radius,amp:r>=4?.15:0,until};
    const pulse={id:'arrow-rain',slot:0,tint:TEAL,impact:'pierce',push:0,tick:true,strikeLead:true,
      onHit(e){primeFeather(e,r>=2?2:1)}};
    buff.rain=field;
    spawn({step(){
      view.progress=1-(until-now())/duration;
      for(const e of enemies)if(e.hp>0&&dist(e,at)<=radius)slow(e,.35,.3);
      if(now()>=tick){tick+=.25;area(at,radius,power,pulse)}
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
    startMotion({angle,length:dist(from,to),duration:.42,arc:1.7,ease:true,recover:.04,grace:.30,
      onEnd(){
        buff.eagleUntil=now()+duration;buff.eagleAmount=A;
        const enemy=r>=1&&nearest(hero,12);
        if(enemy){
          hero.angle=facing(hero,enemy);
          const s=shot(hero.angle,24,A*.65,13,WHITE,'arrow',.32,{id:'wing-shot',slot:1,pierce:1});
          Object.assign(s,{art:'bow',featherCount:r>=2?2:1,evolved:true});
        }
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
      const trigger=enemies.find(e=>e.hp>0&&dist(e,at)<.95+(e.radius??.4));
      if(!trigger)return true;
      drop(view);
      burst('snap',at.x,at.z,radius,.5,TEAL);
      area(at,radius,A*.9,{id:'snare',slot:1,tint:TEAL,push:0,impact:'pierce',onHit(e){
        primeFeather(e,r>=2?2:1);
        if(low(e))e.kitRootUntil=Math.max(e.kitRootUntil||0,now()+hold);
        if(r>=4)e.kitExposeUntil=Math.max(e.kitExposeUntil||0,now()+hold);
      }});
      if(r>=1)api.dash.add(1);
      api.cue('impact',.7,at);
      return false;
    }});
    api.cue('skill',.5,hero);
  }
  function markTarget(e,seconds,r){
    primeFeather(e,r>=1?2:1);
    if(buff.mark)drop(buff.mark.view);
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
    const pulse={id:'ball-lightning',slot:0,tint:STORM,element:'shock',impact:'shock',tick:true,strikeLead:true};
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
          hit(e,power,facing(orb,e),.06,pulse);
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
      const pulse={id:'origin',slot:1,tint:VIOLET,element:'shock',impact:'shock',tick:true,strikeLead:true};
      spawn({step(){
        if(buff.field!==field||now()>=field.until)return false;
        if(now()<tick)return true;
        tick+=1;
        const inside=enemies.filter(e=>e.hp>0&&dist(e,field)<=field.radius);
        const e=inside[Math.floor(Math.random()*inside.length)];
        if(e){burst('thunder',e.x,e.z,.9,.4,VIOLET,{small:true});hit(e,A*.25,0,.05,pulse)}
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
    if(buff.shield)breakShield(false);
    const pulse={id:'static-shield',slot:1,tint:STORM,element:'shock',impact:'shock',tick:true,strikeLead:true};
    buff.shield={pulse,left:capacity,capacity,until:now()+5,r,A,tick:now()+.2,view:visual('shield',{radius:1.15,color:STORM})};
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
  const callKind=id=>()=>{api.summonCreatures(id);api.cue('skill',.7,hero)};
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
      defense:.22,projectileDefense:.22,haste:.5,lifeScale:.5,color:SPIRIT};
    if(r>=3)api.summonCreatures(undefined,{single:true,kitSlot:1});
    buff.cloudHeal=r>=4?{until:now()+duration,tick:now()+1}:null;
    api.protect(.25);
  }
  function spiritBurst(A,r){
    // The sheep never charges into a foe; only fighting creatures burst.
    const spirits=allies.filter(a=>a.role==='familiar'&&a.kind!=='sheep');
    const radius=1.8+(r>=2?.5:0),base=A*.95*(r>=1?1.25:1);
    if(!spirits.length){
      api.summonCreatures(undefined,{single:true,kitSlot:1});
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
        api.cue('impact',.75,p);
        return false;
      }});
    }
    if(r>=3)spawn({at:now()+.45,step(){if(now()<this.at)return true;api.summonCreatures(undefined,{single:true,kitSlot:1});return false}});
    api.cue('skill',.8,hero);
  }
  function lantern(A,r){
    const at=api.step(hero,hero.angle,.7,.25,true),duration=6+(r>=1?2:0),until=now()+duration;
    const view=visual('lantern',{x:at.x,z:at.z,radius:3,color:'#ffe9a8'});
    // Recasting moves the light. Retire the old lamp without a free expiry burst.
    buff.lantern=view;
    let heal=now()+1,shotAt=now()+.3;
    spawn({step(dt){
      if(buff.lantern!==view){drop(view);return false}
      view.progress=1-(until-now())/duration;view.covered=dist(hero,at)<=3;
      // Creatures resting by the lamp stay and strike faster.
      for(const a of allies)if(a.role==='familiar'&&dist(a,at)<=3){
        a.life+=dt;a.ready-=dt*.3;
        if(a.summonId&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*(r>=2?.1:.07)*dt);
      }
      if(now()>=heal){
        heal+=1;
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
          const s=shot(facing(at,foe),15,A*.25*(r>=2?1.3:1),8,'#ffe9a8','bolt',.3,{id:'healing-lantern',slot:1,from:{x:at.x,z:at.z}});
          s.familiar=false;
        }
      }
      if(now()<until)return true;
      buff.lantern=null;drop(view);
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
    const at=foe?.hp>0&&dist(hero,foe)<=13&&api.freeLine(hero,foe)?{x:foe.x,z:foe.z}:api.step(hero,angle,4.6,.2,true);
    // Snapshot on release. Casting again before impact primes the next drop.
    const echo=buff.weightEcho?.until>now()?buff.weightEcho:null;
    buff.weightEcho=null;
    const tint=echo?.color||VIOLET;
    const pull=full?3.6:2.8,land=now()+(full?.5:.38);
    const view=visual('target',{x:at.x,z:at.z,radius,color:tint});
    burst('nova',hero.x,hero.z,1,.3,VIOLET);
    api.cue('skill',.7,hero,angle);
    spawn({step(dt){
      view.progress=1-(land-now())/(full?.5:.38);
      for(const e of enemies){
        if(!(e.hp>0)||e.anchor)continue;
        const d=dist(e,at);
        if(d>pull||d<.45||!api.freeLine(at,e))continue;
        const k=Math.min(d-.4,dt*(e.boss?.8:4.2));
        api.shift(e,(at.x-e.x)/d*k,(at.z-e.z)/d*k,e.radius??.4);
      }
      if(now()<land)return true;
      drop(view);
      burst('slam',at.x,at.z,radius,.5,VIOLET);
      burst('nova',at.x,at.z,radius*1.3,.45,tint);
      let contact=null;
      area(at,radius,amount*(full?1.40:1.12),{id:'charge',tint,impact:'force',push:.3,heavy:full,chargeLevel:level,charged:true,poise:full?16:8,
        onHit:e=>{
          if(e.hp<=0)return;
          if(!contact||e===foe)contact=e;
          echo?.apply(e,at);
          if(full)e.kitExposeUntil=Math.max(e.kitExposeUntil||0,now()+3);
        }});
      if(contact)api.weightContact(contact,level,amount);
      if(full)api.effect('text',at.x,at.z,1,.6,VIOLET,{text:'달아 보니 부족하다'});
      api.cue('impact',full?1:.75,at,angle,'heavy');
      return false;
    }});
  }

  const secret=createSecretEngine({api,hero,enemies,allies,now,burst,visual,drop,spawn,burn,slow,nearest,addSpeed});
  const augment=createAugmentEngine({api,hero,enemies,allies,now,burst,visual,drop,spawn,buff,
    burn,lavaPool,launchWisp,addSpeed,startMotion});

  const songs=createSongEngine({api,hero,enemies,now,burn,slow,addSpeed});

  const castSpell=createSpellcasting({api,now,spawn,burst,visual,drop,area,line,hit,nearest,burn,slow,groundTarget,
    primeWeight:echo=>{buff.weightEcho=echo}});
  const linked=createLinkedArts({api,now,spawn,burst,visual,drop,area,line,nearest,slow,shot,quickCut,
    groundTarget,bankEdge,lavaPool,edenAttackElement});
  const casts={
    sword:{
      first:{origin:(A,r,ev)=>lightCrescent(A,r,ev),'flash-thrust':flashThrust,'host-blades':hostBlades},
      second:{origin:edenBlade,parry,afterimage}
    },
    greatsword:{
      first:{origin:fissure,cyclone,'skyfall-leap':leap},
      second:{origin:pillarRush,'iron-stance':ironStance,'war-cry':warCry}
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
    fx,songs,
    primeFeather,
    onDash(angle){secret.onDash(angle);if(!hero.mounted)linked.dash()},
    bladeLink,
    get bladeStock(){return stock},
    canCast(slot,technique){
      if(hero.weapon==='bow'&&slot===1&&technique?.id==='hunter-mark'&&!strongest(14)){
        api.noteTechnique('표식 · 조준할 적 없음',1.3);return false;
      }
      return true;
    },
    cast(slot,technique,{amount,evolved,onUtilityArrive}){
      if(hero.weapon==='scales'&&technique?.element){
        if(slot<2)augment.onCast(slot,amount,{x:hero.x,z:hero.z});
        castSpell(slot,technique,amount*skillBalance(hero.weapon,slot,technique.id),rankOf(slot));
        secret.onCast(slot,amount,{x:hero.x,z:hero.z},technique);
        if(trainingRank(hero,'surge'))buff.surgeUntil=now()+3;
        if(slot===1){augment.onArrive(amount,{x:hero.x,z:hero.z});onUtilityArrive?.()}
        return true;
      }
      const group=casts[hero.weapon]?.[slot?'second':'first'];
      const run=linked.casts[technique?.id]||group?.[technique?.id||'origin']||group?.origin;
      if(!run)return false;
      const r=rankOf(slot),from={x:hero.x,z:hero.z},motion=buff.motion;
      const scaled=amount*skillBalance(hero.weapon,slot,technique?.id||'origin');
      // Instant hits and delayed follow-ups share one fusion and mana budget.
      if(slot===0)augment.onCast(slot,amount,from);
      run(scaled,r,evolved);
      secret.onCast(slot,amount,from,technique);
      masteryMark(slot,r,scaled);
      if(trainingRank(hero,'surge'))buff.surgeUntil=now()+3;
      if(slot===1){
        augment.onCast(slot,amount,from);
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
      if(stockView)Object.assign(stockView,{x:hero.x,z:hero.z,angle:hero.angle,count:hero.mounted?0:stock});
      for(let i=entities.length-1;i>=0;i--){
        const entity=entities[i];
        if(entity.step(dt)===false){const index=entities.indexOf(entity);if(index>=0)entities.splice(index,1)}
      }
      buff.speed=buff.speed.filter(s=>s.until>t);
      stepWard(dt);
      augment.step();
      secret.step(dt);
      songs.step(dt);
      if(buff.parry&&t>buff.parry.until){drop(buff.parry.view);buff.parry=null}
      if(buff.parry)Object.assign(buff.parry.view,{x:hero.x,z:hero.z,angle:hero.angle});
      if(buff.shield){
        const s=buff.shield;Object.assign(s.view,{x:hero.x,z:hero.z,progress:1-s.left/s.capacity});
        if(t>=s.tick){
          s.tick=t+(s.r>=2?.33:.5);
          const e=nearest(hero,3.5);
          if(e){api.effect('shock',hero.x,hero.z,.5,.22,STORM,{side:'hero',toX:e.x,toZ:e.z,link:0});hit(e,s.A*.2,facing(hero,e),.05,s.pulse)}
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
        const burns=e.kitBurn;
        if(!burns||!(e.hp>0))continue;
        for(const [source,b] of burns.sources){
          if(t>=b.tick&&b.tick<=b.until+1e-6){
            b.tick+=.5;
            api.damageEnemy(e,b.dps*.5,0,0,false,'fire',false,{kit:'burn',kitSlot:source,color:FIRE,impactStyle:'fire',kitTick:true});
            if(e.hp<=0)break;
          }
          if(t>=b.until)burns.sources.delete(source);
        }
        if(!burns.sources.size)e.kitBurn=null;
      }
    },
    stepMotion,
    motionActive:()=>!!buff.motion||!!buff.stance,
    dashPose:()=>buff.motion?.dash?1:0,
    spinning:()=>!!buff.cyclone,
    attackHaste(){
      let haste=0;
      if(hero.weapon==='bow'&&!hero.mounted&&buff.galeUntil>now())haste+=.33;
      if(buff.surgeUntil>now())haste+=.12*Math.min(3,trainingRank(hero,'surge'));
      if(buff.cryUntil>now())haste+=.25;
      return haste+augment.attackHaste();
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
    forceCrit:(kind,maneuver)=>kind==='weapon'&&(buff.critUntil>now()||augment.forceCrit(kind,maneuver)),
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
      if(hero.weapon==='bow'&&!hero.mounted){
        const arrow=maneuver?.shot,stacks=feathers(e);
        if(arrow?.featherCount&&stacks+arrow.featherCount>=3)
          scale*=1.7+Math.min(.55,arrow.travel*.05);
        if(maneuver?.kit==='sky-piercer')scale*=1+.3*stacks;
      }
      const shock=maneuver?.element==='shock'||kind==='shock';
      if(shock&&e.kitShockUntil>now())scale*=1.2;
      if(shock&&buff.field&&now()<buff.field.until&&dist(e,buff.field)<=buff.field.radius)scale*=1.2;
      if(e.kitBurn&&buff.eden&&buff.eden.kitRank>=2)scale*=1.1;
      if(e.kitExposeUntil>now())scale*=1.25;
      if(buff.rain?.amp&&now()<buff.rain.until&&dist(e,buff.rain.at)<=buff.rain.radius)scale*=1+buff.rain.amp;
      return scale*augment.damageScale(e,kind,maneuver)*songs.damageScale(e,maneuver);
    },
    onHit(e,kind,maneuver,landed,points){
      if(!landed)return;
      if(hero.weapon==='bow'&&!hero.mounted)featherHit(e,maneuver);
      if(hero.weapon==='greatsword'&&kind==='weapon'&&maneuver?.blade&&!maneuver.level&&maneuver.blade.sweepId!==lastSweep){
        lastSweep=maneuver.blade.sweepId;
        bankEdge();
      }
      secret.onHit(e,kind,maneuver,points);
      if(!hero.mounted)augment.onHit(e,kind,maneuver,points);
      if(kind==='weapon'&&maneuver?.blade?.imbueElement==='fire'&&buff.eden)burn(e,buff.eden.kitAmount*.12,3,1);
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
      if(buff.eden?.kitRank>=2&&e.kitBurn?.until>now()){
        const at={x:e.x,z:e.z},power=buff.eden.kitAmount*.32;
        spawn({at:now()+.09,step(){
          if(now()<this.at)return true;
          burst('flameRing',at.x,at.z,1.7,.33,FIRE);
          area(at,1.7,power,{id:'origin',slot:1,tint:FIRE,element:'fire',push:.1});
          return false;
        }});
      }
      augment.onKill(e,kind,maneuver);
      const slot=maneuver?.kitSlot;
      const glow=Math.min(2,trainingRank(hero,'afterglow'));
      if(glow&&Number.isInteger(slot))for(let i=0;i<api.skillReady.length;i++)if(i!==slot)api.skillReady[i]=Math.max(now(),api.skillReady[i]-glow);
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
      points=songs.incoming(augment.incoming(guarded.points));
      if(points<=0)return {absorbed:true,points:0};
      if(buff.stance&&now()<buff.stance.until){
        buff.stance.absorbed+=points*.8;points*=.2;steady=true;
        if(buff.stance.r>=4)api.recoverMana(5);
        burst('nova',hero.x,hero.z,1.2,.2,FIRE);
      }
      if(hero.weapon==='bow'&&!hero.mounted&&buff.featherGuardUntil>now())points*=.82;
      if(buff.cyclone?.guard<1)points*=buff.cyclone.guard;
      if(buff.pillar&&buff.pillar.covers(hero))points*=.60;
      if(points>0&&augment.blockWithWings())return {points:0,steady:true,absorbed:true};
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
      if(!hero.mounted&&hero.weapon==='sword')swordPractice(angle,level,amount);
      if(!hero.mounted&&hero.weapon==='greatsword'&&hero.strikeDash&&buff.cryUntil>now()){
        quickCut(hero,angle,3.4,TAU,amount*.66,{tint:FIRE,id:'war-cry',slot:1});
        if(buff.cryRank>=3)bankEdge();
      }
      if(!hero.mounted)linked.strike(level,angle);
      secret.onStrike({angle,amount,level,foe});
      if(!hero.mounted)augment.onStrike({angle,amount,level,foe});
      if(!hero.mounted)for(const entity of entities)if(entity.mirror)entity.strike(level);
      if(hero.weapon==='bow'&&!level&&buff.eagleUntil>now()){
        const spread=wingSpread(hero,foe);
        for(const off of [-spread,spread]){
          const s=api.shoot(hero,angle+off,'hero',17,amount*.55,14,WHITE,'arrow',.26);
          s.art='bow';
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
        releaseEdges(angle,level,amount);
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
      linked.reset();songs.reset();buff.weightEcho=null;entities.length=0;fx.length=0;buff.motion=null;buff.stance=null;buff.parry=null;buff.shield=null;hero.y=0;
    }
  };
}
