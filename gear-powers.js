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
