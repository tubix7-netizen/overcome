import {createFollow} from './weave-paths.js';
import {createFollowActions} from './weave-actions.js';
import {createWeave,weaveEffects} from './weave.js';

const point=({x,z})=>({x,z});
const passive={gearEffect:true,slotPower:'weave'};
export function createCombatWeave(context){
  const {hero,active,now,skillReady,enemies,ring,flourish,blast,shoot,protect,rapid,
    recoverMana,refundDash,nearestFoe,freeLine,drawToImpact,frost,later,gracePower}=context;
  const state=createWeave(hero,rapid);
  const follow=createFollow(state.slots,rapid);
  const actions=createFollowActions({...context,schedule});
  const score=context.score;
  if(score)score.links={opened:0,finish:0,fusion:0};
  let shield=null,wake=null;
  // Delayed hits use the original position and power. Do not carry an
  // aftershock, a refund or a held charge through a door.
  function schedule(delay,fn){later(delay,()=>{if(active())fn()})}
  function prepare(event,entry,level){
    if(active()&&!follow.live(now())&&state.prepare(now(),event,entry,level)){
      ring(hero,1.12,'#ffdf9b',.36,'hero');
      flourish('kit',hero,.95,'#ffe08a',.4,{kit:'mastery',rank:2});
    }
  }
  function cast(slot,foe,spentMana){
    if(!active()||hero.mounted)return;
    const fusion=follow.cast(now(),slot);
    if(fusion){
      if(score)score.links.fusion++;
      actions.play(fusion,foe);
      return;
    }
    const link=state.spend(now(),slot);
    if(!link)return;
    follow.open(now(),slot);
    if(score)score.links.opened++;
    const {id,paired,refund}=link, {color}=weaveEffects[id];
    const power=gracePower(),from=point(hero),angle=hero.angle;
    if(refund)skillReady.forEach((value,i)=>{
      if((i===slot)===(refund==='self'))skillReady[i]=Math.max(now(),value-1);
    });
    ring(from,1.22,color,.38,'hero');
    if(id==='basic'){
      hero.mana+=Math.min(8,spentMana);
      return;
    }
    if(id==='watchman'){
      const duration=paired?1.2:.8;
      shield={power,color,paired,until:now()+duration};protect(duration);
      flourish('summonSeal',from,1.58,color,duration);
      return;
    }
    if(id==='wayfarer'){
      refundDash();wake={power,color,paired,until:now()+3};return;
    }
    const target=foe?.hp>0&&freeLine(from,foe)?foe:nearestFoe(null,14);
    const at=point(target||hero);
    if(id==='scout'){
      for(let n=0;n<(paired?3:2);n++)schedule(.06+n*.16,()=>{
        const aim=target?.hp>0?target:nearestFoe(null,14);
        const heading=aim?Math.atan2(aim.x-from.x,aim.z-from.z):angle;
        const shaft=shoot(from,heading,'hero',20,power*.42,18,n===2?'#9fe6ff':color,'arrow',.25,1);
        Object.assign(shaft,{skill:true,gearEffect:true,split:true,fragment:true,chillOnHit:n===2?1:0,
          maneuver:{...passive,impactForm:'pierce'}});
      });
      return;
    }
    // Apply cold before the actual spell impact. Fire, shock, and other
    // existing on-hit interactions still decide how to spend it.
    if(id==='cantor'){
      const gather=()=>{
        for(const enemy of enemies)drawToImpact(enemy,at,4,9);
        frost(at,3.8,2);
        ring(at,3.8,color,.5,'hero');
      };
      gather();
      if(paired)schedule(.65,gather);
      return;
    }
    if(id==='warder'){
      const strike=second=>{
        flourish('kit',at,2.3,color,.48,{kit:'slam'});
        blast(at,2.3,power*(second?.32:.68),color,.16,null,true,null,{
          ...passive,impactForm:'force',poiseBonus:second?12:24,
          onContact:e=>{
            if(e.hp>0&&!e.boss&&!e.anchor&&!e.cast&&!e.rushTime)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+.56);
          }
        });
      };
      flourish('starfall',at,2.3,color,.42,{strikeAt:.25});
      schedule(.25,()=>strike(false));
      if(paired)schedule(.8,()=>strike(true));
      return;
    }
    if(id==='kindler'){
      ring(at,2.35,color,1.6,'hero');
      for(let n=0;n<3;n++)schedule(.1+.75*n,()=>{
        let refills=0;
        flourish('kit',at,2.35,color,.52,{kit:'flameRing',palette:'fire'});
        blast(at,2.35,power*.44,color,0,'fire',true,null,{
          ...passive,impactForm:'fire',terrainLineOfSight:true,exposeTerrain:n===0,
          onContact:()=>{if(paired&&n===0&&refills++<3)recoverMana(3)}
        });
      });
    }
  }
  function contact(foe,level,entry){
    if(!active()||hero.mounted)return;
    const reward=follow.contact(now(),level,entry);
    // Finish the weapon hit and the boss phase checks before resolving
    // follow-up damage. The position of a dead foe remains its impact site.
    if(reward){
      if(score)score.links.finish++;
      schedule(.001,()=>actions.play(reward,foe,true));
    }
  }
  function block(){
    if(active()&&!hero.mounted)actions.block();
    if(!shield||now()>=shield.until||!active()||hero.mounted)return;
    const {power,color,paired}=shield;shield=null;
    if(paired)refundDash();
    const at=point(hero);
    // Resolve after the incoming attack finishes iterating its hit list.
    schedule(.02,()=>{
      ring(at,3.35,color,.41,'hero');
      blast(at,3.35,power*1.14,color,.64,null,false,null,{...passive,impactForm:'counter'});
    });
  }
  function dash(){
    if(active()&&!hero.mounted)actions.dash();
    if(!wake||now()>=wake.until||!active()||hero.mounted)return;
    const {power,color,paired}=wake;wake=null;
    const start=point(hero);
    function burst(at){
      ring(at,2.55,color,.42,'hero');
      blast(at,2.55,power*.68,color,0,null,false,null,{...passive,impactForm:'wind'});
    }
    schedule(.02,()=>burst(start));
    schedule(.18,()=>{
      const end=point(hero);
      if(paired){frost(end,2.55,1);for(const e of enemies)drawToImpact(e,end,2.55,8)}
      burst(end);
    });
  }
  function hud(){
    if(!active())return null;
    const t=now(),status=state.hud(t);
    if(status&&wake?.until>t)status.dash=wake.until-t;
    if(status&&shield?.until>t)status.shield=shield.until-t;
    if(status){
      Object.assign(status,follow.hud(t));
      if(actions.dashTime)status.followDash=actions.dashTime;
      if(actions.guardTime)status.followGuard=actions.guardTime;
    }
    return status;
  }
  return {prepare,cast,dash,block,hud,contact,mount(){follow.clear();actions.clear();wake=shield=null}};
}
