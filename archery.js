// The two white notches belong to the target, not the shooter. Only a direct
// hit with the centre arrow can cash them in. Scatter, wing and evolution
// arrows never feed back into their own procs.
import {trainingRank} from './arts.js';

const WHITE='#fff3d2',TEAL='#9ce8e5',GOLD='#ffdc8f';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

export function createArchery({api,visual,drop,spawn,burst,addSpeed,shot,area,hit,buff,nearest}){
  const {hero,time:now,enemies}=api;
  const focus=new Map();
  const calling=Math.min(3,trainingRank(hero,'calling:bow'));
  let rapidUntil=-1;
  function clear(e){
    const record=focus.get(e);
    if(record){drop(record.view);focus.delete(e)}
  }
  function prime(e,count=1){
    if(!(e.hp>0))return;
    let record=focus.get(e);
    if(!record){
      record={view:visual('nock',{x:e.x,z:e.z,color:TEAL,count:0,radius:Math.max(.75,(e.radius||.4)+.35)})};
      focus.set(e,record);
    }
    record.view.count=Math.max(count,record.view.count);
    record.view.color=record.view.count===2?GOLD:TEAL;
    record.until=now()+3;
  }
  function step(){
    for(const [e,record] of focus){
      if(record.until<=now()||!(e.hp>0)||hero.mounted){clear(e);continue}
      Object.assign(record.view,{x:e.x,z:e.z,progress:1-(record.until-now())/3});
    }
  }
  function hint(){
    if(hero.mounted)return '';
    for(const record of focus.values())if(record.view.count===2)return '약점 2/3 · 기본 사격으로 관통';
    if(rapidUntil>now())return '속사 · 공격 버튼 연타';
    return focus.size?'약점 1/3 · 같은 적에게 연속 사격':'';
  }
  // Delay spawning until the next simulation step. The triggering arrow may
  // still be iterating the projectile list or entering a second target.
  function crossfire(e,angle,power){
    const middle={x:hero.x,z:hero.z},aim={x:e.x,z:e.z};
    const axis=dist(middle,aim)>.1?facing(middle,aim):angle;
    const sides=[-1,1].map(side=>api.step(middle,axis+side*Math.PI/2,2.1,.14,true));
    for(const side of sides)burst('stringLight',side.x,side.z,1,.38,WHITE,{angle:facing(side,aim)});
    spawn({at:now()+.10,step(){
      if(now()<this.at)return true;
      for(const side of sides){
        const target=e.hp>0&&api.freeLine(side,e)?e:aim;
        const arrow=shot(facing(side,target),29,power,dist(side,target)+3.5,WHITE,'arrow',.34,
          {id:'white-stone',pierce:2,from:side});
        Object.assign(arrow,{art:'bow',evolved:true,followUp:true,technique:'white-stone'});
      }
      api.cue('swing',.52,middle,axis);
      return false;
    }});
  }
  const ready=e=>focus.get(e)?.view.count===2;
  function contact(e,arrow){
    if(hero.mounted)return;
    if(!ready(e)){
      prime(e,focus.has(e)||arrow.maneuver.dash&&calling>=2?2:1);
      return;
    }
    clear(e);
    rapidUntil=now()+1.8;
    addSpeed(.15,1.8);
    arrow.pierce=(arrow.pierce||0)+1;
    arrow.color=WHITE;arrow.needle=true;
    burst('fan',e.x,e.z,.85,.3,TEAL,{angle:arrow.angle,spread:.62});
    if(hero.evolved)crossfire(e,arrow.angle,arrow.damage*.7);
    if(buff.mark?.target===e&&buff.mark.r>=2){
      api.skillReady[0]=Math.max(now(),api.skillReady[0]-1);
      if(buff.mark.r>=3){
        const from={x:e.x,z:e.z};
        spawn({step(){
          const next=nearest(from,5,{exclude:new Set([e])});
          if(next){
            const echo=shot(facing(from,next),24,arrow.damage*.8,6,GOLD,'arrow',.29,{id:'hunter-mark',slot:1,from});
            Object.assign(echo,{art:'bow',followUp:true,hitIds:new Set([e.id]),kitOnHit:target=>prime(target)});
          }
          return false;
        }});
      }
    }
    const rain=buff.rain;
    if(rain?.echo&&rain.until>now()&&dist(rain.at,e)<=rain.radius&&api.freeLine(rain.at,e)){
      const at={x:e.x,z:e.z};
      api.effect('arrowfall',at.x,at.z,1.55,.42,WHITE,{side:'hero',evolved:true});
      spawn({due:now()+.16,step(){
        if(now()<this.due)return true;
        area(at,1.55,rain.echo,{id:'arrow-rain',slot:0,tint:WHITE,impact:'pierce',push:.15});
        return false;
      }});
    }
    if(calling>=3)api.dash.add(1);
    // The bow has no melee combo counter. Its third confirmed hit is the
    // finisher for the shared resonance card, centred on the actual target.
    const rank=Math.min(3,trainingRank(hero,'resonance'));
    if(rank){
      const spot={x:e.x,z:e.z},radius=1.3+.25*rank;
      spawn({at:now()+.12,step(){
        if(now()<this.at)return true;
        burst(rank===3?'thunder':rank===2?'fusion':'nova',spot.x,spot.z,radius,.45,TEAL,{small:true,second:GOLD});
        area(spot,radius,arrow.damage*[0,.30,.45,.65][rank],{id:'bow-resonance',tint:TEAL,element:rank===3?'shock':null,push:.2});
        return false;
      }});
    }
  }
  function charge(level,angle,amount){
    // The player remains free to steer. Neither a target nor a missed kick
    // gives the archer any forward velocity or displacement.
    const full=level===3,radius=[0,2.05,2.45,2.8][level],half=level===1?1.1:Math.PI;
    const tint=full?WHITE:TEAL,power=amount*[0,1.42,1.53,1.85][level];
    hero.kickUntil=now()+.36;
    api.invulnerable(full?.36:.24);
    api.slashFx(radius,.26,tint,{skill:0,weight:.7+level*.1,charge:level,sweep:half*2,direction:1});
    burst(level===1?'fan':'feathers',hero.x,hero.z,radius,.45,tint,{angle,spread:half*2});
    if(full)burst('wingbeat',hero.x,hero.z,radius,.46,TEAL,{angle});
    api.breakNear(hero.x,hero.z,radius,angle,half);
    let landed=false;
    for(const e of enemies){
      if(!(e.hp>0)||e.ally||dist(hero,e)>radius+(e.hurtRadius??.4)||!api.freeLine(hero,e))continue;
      const direction=facing(hero,e);
      if(gap(direction,angle)>half+.15)continue;
      if(!hit(e,power,direction,e.boss?.2:1.1+level*.25,{charged:true,chargeLevel:level,
        impact:'force',tint,stun:full?1:0,heavy:full,poise:level*6}))continue;
      landed=true;
      prime(e,2);
    }
    api.cue('impact',landed?.7+level*.1:.4,hero,angle,'heavy');
  }
  return {step,prime,hint,charge,contact,ready,haste:()=>!hero.mounted&&rapidUntil>now()?.25:0};
}
