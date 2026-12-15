import {createCovenantPowers} from './covenant-gear.js';
import {createVoyagePowers} from './voyage-gear.js';
import {augmentSlots,heldInSlot,slotCapacity} from './augments.js';
import {hasSpells,spellLabel} from './spellbook.js';

// Slot powers are derived, never rolled into the save or copied by imprinting.
// Each entry has a base cooldown, a heroic form and its legendary upgrade.
export const grandRarities=['legend','transcend','origin'];
const powers={
  weapon:[5,['초승달','2단계 이상 모아치기 시 관통 검기 1회'],['쌍월','2단계 이상 모아치기 시 관통 검기 2회']],
  helm:[7,['길잡이별','첫째 고유기 사용 시 가까운 적에게 별빛 1발'],['삼태성','첫째 고유기 사용 시 가까운 적에게 별빛 3발']],
  armor:[8,['서리 장막','피격 시 주변 적 2회 냉각'],['한겨울 장막','피격 시 주변 적 2회 냉각 후 얼음 폭발']],
  belt:[7,['샘의 매듭','둘째 고유기 사용 시 마나 10 회복'],['시간의 매듭','둘째 고유기 사용 시 마나 10 회복 및 첫째 재사용 시간 1.2초 단축']],
  boots:[6,['메아리 걸음','대시 도착 지점에 충격파'],['폭풍 걸음','대시 도착 지점에 충격파 · 적중 시 대시 1회 회복']],
  shield:[20,['피난성','생명 40% 이하에서 피격 시 1.2초간 피해 무효'],['반석 성채','생명 40% 이하에서 피격 시 1.2초간 피해 무효 및 반격 파동']]
};
export function gearPower(item){
  const grand=grandRarities.includes(item?.rar);
  if((!grand&&item?.rar!=='epic')||!Object.hasOwn(powers,item.slot))return null;
  const {slot,level}=item,[seconds,heroic,legendary]=powers[slot];
  const [name,effect]=grand?legendary:heroic;
  const rank=level>=5?3:level>=3?2:1,cooldown=seconds-rank+1;
  const line=name+' · '+effect+' · 재발동 '+cooldown+'초';
  const next=rank===3?'':'+'+(rank===1?3:5)+' 강화 시 재발동 '+(cooldown-1)+'초';
  return {slot,name,effect,cooldown,rank,grand,line,next};
}

const links={
  weapon:['charge','달무리','관통 검기가 처음 적중한 자리에 폭발 1회'],
  helm:['first','별의 표식','별빛에 맞은 적의 약점을 1.5초간 노출'],
  armor:['basic','얼음 성벽','두 번째 냉각 파동이 0.8초간 피해 차단'],
  belt:['second','생명의 샘','마나와 함께 최대 생명의 3% 회복'],
  boots:['basic','땅울림','충격파에 맞은 일반 적을 0.8초간 기절시킴'],
  shield:['charge','반전','방패로 막을 때 첫째와 둘째 고유기의 남은 재사용 시간 2초 단축']
};
// Both loot previews and equipped powers derive links from the current calling.
// Two distinct awakenings are enough, regardless of either awakening's rank.
export function gearLink(item,actor){
  if(!item||!Object.hasOwn(links,item.slot))return null;
  if(item.rar!=='epic'&&!grandRarities.includes(item.rar)&&!(item.rar==null&&typeof item.grand==='boolean'))return null;
  const {slot}=item,[target,name,effect]=links[slot];
  const progress=Math.min(slotCapacity,heldInSlot(actor,target).length);
  const spells=actor&&hasSpells(actor),label=augmentSlots[target].label;
  return {slot,target,label:spells?spellLabel(label):label,name,effect:spells?spellLabel(effect):effect,
    active:progress===slotCapacity,progress};
}

// Only the player's own actions can start a power. Equipping a different piece
// in the same slot mid-fight does not reset that slot's timer.
export function createGearPowers({hero,now,active,skillReady,gracePower,recoverMana,refundDash,
    protect,nearestFoe,ring,effect,zone,shoot,frost,later}){
  const timers=hero.gearTimers={};
  let labelReady=0;
  const tint=power=>power.grand?'#ffda86':'#cfbaff';
  function trigger(slot){
    const power=hero.powers?.[slot];
    if(!power||!active()||now()<(timers[slot]?.readyAt??0))return null;
    const linked=gearLink(power,hero)?.active===true;
    timers[slot]={name:power.name,at:now(),readyAt:now()+power.cooldown,linked};
    if(now()>=labelReady&&now()>=(hero.reactionShown??0)){
      labelReady=now()+.65;
      effect('text',hero.x,hero.z+.35,1,.7,tint(power),{text:power.name,reaction:true,gearPower:slot});
    }
    return {...power,linked};
  }
  function launch(power,origin,angle,amount,onHit){
    const blade=power.slot==='weapon';
    const shot=shoot(origin,angle,'hero',blade?17:21,amount,blade?9:12,tint(power),
      blade?'crescent':'bolt',blade?.46:.29,blade?5:0);
    Object.assign(shot,{skill:true,gearEffect:true,maneuver:{gearEffect:true,slotPower:power.slot}});
    if(onHit)shot.kitOnHit=onHit;
  }
  function pulse(power,radius,scale,onContact,origin=hero){
    zone(origin,radius,gracePower()*scale,.14,tint(power),null,false,undefined,
      {gearEffect:true,slotPower:power.slot,onContact});
  }
  return {
    strike(level,angle){
      if(level<2)return;
      const power=trigger('weapon');
      if(!power)return;
      const origin={x:hero.x,z:hero.z},amount=gracePower()*.44;
      // Both waves and all pierced foes share a single burst.
      let burst=power.linked;
      const contact=foe=>{
        if(!burst)return;
        burst=false;
        pulse(power,1.9,.36,undefined,foe);
      };
      launch(power,origin,angle,amount,contact);
      if(power.grand)later(.17,()=>{if(active())launch(power,origin,angle,amount,contact)});
    },
    skill(index){
      if(index===0&&hero.powers?.helm&&nearestFoe(null,11)){
        const power=trigger('helm');
        if(!power)return;
        const amount=gracePower()*.32;
        const expose=power.linked?foe=>{
          foe.exposedUntil=Math.max(foe.exposedUntil||0,now()+1.5);
        }:undefined;
        const star=()=>{
          if(!active())return;
          const foe=nearestFoe(null,11);
          if(foe)launch(power,{x:hero.x,z:hero.z},Math.atan2(foe.x-hero.x,foe.z-hero.z),amount,expose);
        };
        star();
        if(power.grand){later(.13,star);later(.26,star)}
      }else if(index===1){
        const power=trigger('belt');
        if(!power)return;
        recoverMana(10);
        if(power.grand)skillReady[0]=Math.max(now(),skillReady[0]-1.2);
        if(power.linked)hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.03));
        ring(hero,1.15,tint(power),.32,'hero');
      }
    },
    dash(){
      const power=trigger('boots');
      if(!power)return;
      let refunded=false;
      pulse(power,2.35,.45,foe=>{
        if(power.linked&&!foe.boss)foe.kitStunUntil=Math.max(foe.kitStunUntil||0,now()+.8);
        if(power.grand&&!refunded){refunded=true;refundDash()}
      });
    },
    incoming(){
      const shield=hero.hp<=hero.maxHp*.4&&trigger('shield');
      if(shield){
        protect(1.2);
        ring(hero,1.65,tint(shield),.55,'hero');
        if(shield.grand)pulse(shield,3,.75);
        if(shield.linked)for(let i=0;i<2;i++)skillReady[i]=Math.max(now(),skillReady[i]-2);
        return true;
      }
      const armor=trigger('armor');
      if(armor){
        frost(hero,2.6,1);
        later(.6,()=>{
          if(!active())return;
          frost(hero,3.6,1);
          if(armor.linked)protect(.8);
          if(armor.grand)pulse(armor,3.6,.55);
        });
      }
      return false;
    }
  };
}

// The ten festival designs add a personal effect on top of the normal slot
// power. Count player actions, never emitted projectiles or individual victims.
// The clocks belong to this encounter so swapping equipment cannot reset them.
export function createLanternPowers({hero,now,active,skillReady,gracePower,recoverMana,
  nearestFoe,ring,flourish,zone,shoot,frost,later,techniqueStep,protect}){
  const ready={};
  let dawnCount=0;
  const wears=id=>hero.uniquePowers?.includes(id);
  function trigger(id,seconds,at,color,kit){
    if(!wears(id)||!active()||now()<(ready[id]||0))return false;
    ready[id]=now()+seconds;
    flourish('kit',at,1.18,color,.46,{kit,small:true,gearUnique:id});
    return true;
  }
  const angleTo=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
  const offset=(angle,radius)=>techniqueStep(hero,angle,radius,.14,true);
  const passive=slot=>({gearEffect:true,slotPower:slot});
  function dart(from,target,amount,tint,type,pierce=0){
    const shot=shoot(from,angleTo(from,target),'hero',18,amount,11,tint,type,.31,pierce);
    return Object.assign(shot,{skill:true,gearEffect:true,maneuver:passive('weapon')});
  }
  function heal(fraction,tint){
    if(hero.hp<=0||hero.hp>=hero.maxHp)return;
    hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*fraction));
    ring(hero,1.16,tint,.46,'hero');
  }
  const voyage=createVoyagePowers({hero,now,active,skillReady,gracePower,recoverMana,
    nearestFoe,ring,zone,frost,later,offset,dart,heal,wears,trigger});
  const covenant=createCovenantPowers({hero,now,ready,active,skillReady,gracePower,recoverMana,protect,
    nearestFoe,ring,zone,frost,later,offset,dart,heal,trigger,linked:d=>d.rar==='legend'&&gearLink(d,hero)?.active===true});
  return {
    weaponRelease(angle){covenant.event('attack',angle)},
    strike(level,angle){
      voyage.strike(level,angle);
      if(!active())return;
      if(wears('twinDawn')&&++dawnCount===3){
        dawnCount=0;
        const aim=nearestFoe(angle,9)||offset(angle,3.5);
        for(const side of [-1,1]){
          const from=offset(angle+Math.PI*.5*side,1.08);
          dart(from,aim,gracePower()*.39,side===1?'#ffafab':'#ffedb0','crescent',3);
        }
        flourish('kit',hero,1.15,'#ffc79e',.4,{kit:'fusion',small:true,gearUnique:'twinDawn'});
      }
      if(level<2||!trigger('quakingSun',0,hero,'#ffb44d','slam'))return;
      // All three rings share a hit list, even up against a wall.
      const victims=new Set(),power=gracePower()*.94;
      for(const i of [0,1,2]){
        const point=offset(angle,1.4+1.8*i),delay=.13+i*.14;
        flourish('starfall',point,1.15,'#ffb44d',delay+.12,{strikeAt:delay});
        zone(point,1.42,power,delay,'#ffa64c',null,false,victims,{
          ...passive('weapon'),onContact:e=>{e.exposedUntil=Math.max(e.exposedUntil||0,now()+2)}
        });
      }
    },
    skill(index){
      if(index===0||index===1)covenant.event(index===0?'first':'second');
      voyage.skill(index);
      if(!active())return;
      if(index===0){
        if(trigger('wellCrown',4,hero,'#66f2ed','nova')){
          for(let n=1;n<=4;n++)later(n*.5,()=>{
            if(!active()||!wears('wellCrown'))return;
            recoverMana(4);ring(hero,.6+n*.094,'#8ef3ff',.29,'hero');
          });
        }
        if(!wears('almondBough'))return;
        const aim=nearestFoe(null,10);
        if(!aim||!trigger('almondBough',5,aim,'#bdffad','fusion'))return;
        let bloomed=false;
        flourish('summonSeal',aim,2.24,'#c0ffae',.5);
        zone(aim,2.24,gracePower()*.74,.36,'#b2e995',null,false,undefined,{
          ...passive('weapon'),onContact:()=>{
            if(!bloomed)heal(.04,'#c0ffae');
            bloomed=true;
          }
        });
      }else if(index===1&&trigger('violetOrbit',4,hero,'#d9b0ff','nova')){
        const power=gracePower()*.42;
        for(const i of [0,1,2])later(.1+i*.27,()=>{
          if(!active()||!wears('violetOrbit'))return;
          const foe=nearestFoe(null,9);
          if(!foe)return;
          const from=offset(angleTo(hero,foe)+(i+1)*Math.PI*.5,.85);
          ring(from,.45,'#d4a2ff',.27,'hero');
          dart(from,foe,power,'#d4a2ff','bolt');
        });
      }
    },
    chargedHit(){
      covenant.event('charge');
      voyage.chargedHit();
      if(!trigger('ribbonOath',3,hero,'#ff8990','fusion'))return;
      skillReady[1]=Math.max(now(),skillReady[1]-1.5);
      recoverMana(6);
    },
    dashStart(){
      covenant.dashStart();
      voyage.dashStart();
      if(!trigger('mistSteps',3,hero,'#8ae1ff','nova'))return;
      frost(hero,2.45,1,{trail:'frostDash'});
      zone(hero,2.45,gracePower()*.64,.5,'#8ae1ff',null,false,undefined,passive('boots'));
    },
    dashEnd(){
      covenant.event('dash');
      voyage.dashEnd();
      if(!wears('seaWing')||!active())return;
      const foe=nearestFoe(null,9);
      if(!foe||!trigger('seaWing',2,hero,'#72e9dc','fusion'))return;
      const wing=dart({x:hero.x,z:hero.z},foe,gracePower()*.82,'#72e9dc','crescent',2);
      wing.chillOnHit=1;
    },
    brace(){
      if(hero.hp<hero.maxHp*.50||!trigger('cedarMail',5,hero,'#ffc374','slam'))return false;
      ring(hero,1.48,'#ffc374',.4,'hero');
      return true;
    },
    wounded(grace){
      covenant.wounded(grace);
      voyage.wound();
      if(hero.hp<=0||!trigger('pearlWall',9,hero,'#e7dfff','nova'))return;
      const amount=gracePower()*.76;
      flourish('summonSeal',hero,1.24,'#e7dfff',1);
      later(.90,()=>{
        if(!active()||!wears('pearlWall'))return;
        zone(hero,2.85,amount,.1,'#e7dfff',null,false,undefined,passive('shield'));
      });
      later(1,()=>{if(active()&&wears('pearlWall'))heal(.06,'#e7dfff')});
    }
  };
}
