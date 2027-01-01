// 스킬 카드 in combat. A pilgrim without a single card passes every hook unchanged.
import {burdenCost,perkValue} from './mastery.js';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const GOLD='#ffd98a',EMBER='#ff9a5c',VIOLET='#c9a4ff',MINT='#8fe3c8',SKY='#8fd6ff',WHITE='#fff6df';
const gear={gearEffect:true};
export function createMasteryPowers({hero,enemies,skillReady,now,active,gracePower,recoverMana,refundDash,nearestFoe,
    ring,flourish,effect,cue,zone,shoot,cut,later,techniqueStep,impulse}){
  const rank=id=>hero.mastery?.ranks[id]||0,has=id=>!!hero.mastery?.perks[id],bound=id=>!!hero.mastery?.bonds?.[id];
  const value=id=>perkValue(id,hero.mastery?.perks[id]||1);
  const ready={};
  const due=(id,seconds)=>{if(now()<(ready[id]??0))return false;ready[id]=now()+seconds;return true};
  const familiar=m=>!!(m?.familiarArt||m?.shot?.familiar||m?.familiarOrigin);
  const secondary=m=>!!(m?.gearEffect||m?.shot?.gearEffect||m?.slotPower||m?.shot?.hostVolley||m?.thrown);
  const charged=(m,flag)=>flag||m?.level>0||m?.kitChargeLevel>0;
  // A power keeps growing with the tool that carries it.
  const might=(id,base)=>gracePower()*base*(1+.05*rank(id));
  const deep=(perk,id,base)=>might(id,base)*value(perk)/100;
  let springUntil=-1;
  let beats=0,rushCount=0,rushUntil=-1,casts=0,wellOpen=false,guardUntil=-1,hasteUntil=-1,honeUntil=-1,slipUntil=-1,cutUntil=-1,critAt=-1,felled=0,from=null;
  const volley=(count,color,base,id)=>{
    for(let i=0;i<count;i++)later(.10+i*.07,()=>{
      const foe=active()&&nearestFoe(null,13);
      if(!foe)return;
      const shot=shoot(hero,heading(hero,foe)+(i%2?-1:1)*.06*(i+1>>1),'hero',22,might(id,base),14,color,'bolt',.3,0);
      Object.assign(shot,{skill:true,...gear,maneuver:gear});
    });
  };
  const storm=angle=>{
    const hits=new Map();
    for(let i=0;i<8;i++){
      const shot=shoot(hero,angle+i*Math.PI/4,'hero',17,deep('storm','charge',.42),8,EMBER,'crescent',.42,3);
      Object.assign(shot,{skill:true,...gear,maneuver:gear,volleyHits:hits});
    }
    ring(hero,2.4,EMBER,.4,'hero');
  };
  const flame=(at,radius,amount,wait,victims)=>{
    later(wait,()=>effect('kit',at.x,at.z,radius,.5,EMBER,{kit:'flameRing',side:'hero',palette:'fire',small:true}));
    zone(at,radius,amount,wait,EMBER,'fire',true,victims,gear);
  };
  return {
    damageScale(e,kind,maneuver,flag){
      if(!hero.mastery)return 1;
      let scale=now()<honeUntil?1+value('hone')/100:1;
      if(kind==='weapon'||kind==='companion'||familiar(maneuver))scale*=charged(maneuver,flag)&&!familiar(maneuver)?1+.03*rank('charge'):(1+.025*rank('strike'))*(bound('blazing')&&rushCount>9&&now()<rushUntil?1.15:1);
      else if(maneuver?.kitChargeLevel>0)scale*=1+.03*rank('charge');
      return scale;
    },
    skillScale:slot=>slot===0?1+.03*rank('art'):1,
    cooldown:slot=>slot===1?1-.02*rank('step'):1,
    dashScale:()=>1-.02*rank('dash'),
    chargeScale:()=>(has('breath')?100/(100+value('breath')):1)*(bound('shadowcut')&&now()<cutUntil?1/1.4:1)*(now()<springUntil?.5:1),
    haste:()=>(now()<rushUntil?value('rush')/100*rushCount:0)+(now()<hasteUntil?value('haste')/100:0),
    incoming(points){
      if(!hero.mastery)return points;
      if(now()<guardUntil){
        points*=1-value('guard')/100;
        if(bound('unbroken')&&due('unbroken',.6))later(.02,()=>{if(!active())return;
          effect('kit',hero.x,hero.z,2.8,.5,MINT,{kit:'nova',side:'hero',small:true});
          zone(hero,2.8,might('step',.55),.03,MINT,null,true,undefined,{...gear,poiseBonus:6})});
      }
      return points*(1+burdenCost*(hero.mastery.burden||0));
    },
    fellsAt:()=>value('fell')/100,
    fells:(e,kind,maneuver)=>has('fell')&&kind==='weapon'&&!e.boss&&!e.anchor&&!e.title&&!e.eliteMoves&&!secondary(maneuver)&&!familiar(maneuver),
    throwScale:()=>has('fell')?2:1,
    forceCrit(kind,maneuver){
      if(kind!=='weapon'||familiar(maneuver)||secondary(maneuver))return false;
      if(now()-critAt<.05)return true;
      if(now()>=slipUntil)return false;
      slipUntil=-1;critAt=now();
      if(bound('ambush')){rushCount=10;rushUntil=now()+2;ring(hero,1.2,GOLD,.3,'hero')}
      return true;
    },
    contact(e,kind,maneuver,critical){
      if(!hero.mastery||familiar(maneuver)||secondary(maneuver)||maneuver?.kitTick)return;
      if(kind==='weapon'){
        if(has('rush')&&due('rush',.07)){rushCount=Math.min(10,(now()<rushUntil?rushCount:0)+1);rushUntil=now()+2}
        if(critical&&has('gleam')&&due('gleam',bound('whetted')&&now()<honeUntil?.1:.4)){
          const at={x:e.x,z:e.z},angle=heading(hero,e);
          later(.09,()=>{if(!active())return;
            effect('kit',at.x,at.z,1.5,.34,WHITE,{kit:'hitSlash',side:'hero',angle:angle+1.2,height:1,heavy:true,contactAt:now()});
            if(e.hp>0)cut(e,deep('gleam','strike',.30),angle)});
        }
        if(critical&&bound('starfall')&&due('starfall',1))volley(2,VIOLET,.18,'art');
      }
      if(kind==='skill'&&wellOpen){wellOpen=false;recoverMana(value('well'));ring(hero,1.1,SKY,.3,'hero');if(bound('wellspring'))springUntil=now()+3}
    },
    kill(e,kind,maneuver){
      if(!hero.mastery)return;
      if(has('answer')&&charged(maneuver,false)&&!secondary(maneuver)&&due('answer',.5)){
        for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.max(now(),skillReady[i]-value('answer'));
        ring(hero,1.5,EMBER,.36,'hero');
        if(bound('fleet'))refundDash();
      }
      const plainKill=bound('relentless')&&kind==='weapon'&&!charged(maneuver,false)&&!secondary(maneuver)&&!familiar(maneuver);
      if(plainKill)recoverMana(4);
      if(bound('cinderfall')&&kind==='weapon'&&!secondary(maneuver)&&!familiar(maneuver)&&due('cinderfall',.5)){
        const at={x:e.x,z:e.z};
        zone(at,2.1,deep('ember','art',.32),.12,EMBER,null,true,undefined,gear);
        later(.12,()=>effect('kit',at.x,at.z,2.1,.5,EMBER,{kit:'fusion',side:'hero',second:'#ffe6b0'}));
      }
      if(has('light')&&(felled+=plainKill?2:1)>=value('light')){felled=0;refundDash();ring(hero,.9,SKY,.3,'hero')}
    },
    strike(level,angle){
      if(!hero.mastery||!active()||hero.mounted)return;
      if(!level&&has('wave')&&++beats%3===0){
        const wide=.5+.02*rank('strike');
        const hits=new Map();
        for(const turn of bound('threefold')?[0,-.38,.38]:[0]){
          const shot=shoot(hero,angle+turn,'hero',21,deep('wave','strike',.40),9,GOLD,'crescent',wide,4);
          Object.assign(shot,{skill:true,...gear,maneuver:gear,...(turn||bound('threefold')?{volleyHits:hits}:{})});
        }
        cue('slash',.5,hero,angle);
        if(bound('firewind')){const victims=new Set();
          for(let i=0;i<3;i++)flame(techniqueStep(hero,angle,1.8+1.8*i,.15,true),1.15,might('dash',.26),.08+.08*i,victims)}
      }
      if(level>=2&&has('rift')&&due('rift',.6)){
        const victims=new Set();
        for(const [i,reach] of [1.7,3.5,5.4].entries()){
          const at=techniqueStep(hero,angle,reach,.15,true),radius=1.15+.2*i,wait=.10+.11*i;
          flourish('eruption',at,radius,EMBER,wait+.42,{strikeAt:wait,angle});
          zone(at,radius,deep('rift','charge',.52),wait,EMBER,null,true,victims,{...gear,poiseBonus:7});
        }
        if(bound('cascade')){
          const at=techniqueStep(hero,angle,7.4,.15,true);
          later(.44,()=>effect('kit',at.x,at.z,2.3,.6,EMBER,{kit:'slam',side:'hero'}));
          zone(at,2.3,might('charge',.85),.46,EMBER,null,true,undefined,{...gear,poiseBonus:14});
        }
      }
      if(level===3&&has('storm')&&due('storm',2)){
        storm(angle);
      }
    },
    skill(slot,mounted){
      if(!hero.mastery||!active()||mounted)return;
      const t=now();
      if(slot===0){
        if(has('well'))wellOpen=true;
        if(has('ember')){
          const near=nearestFoe(null,9),lit=!near?[]:bound('emberwell')?[near,...enemies.filter(e=>e!==near&&e.hp>0&&!e.fall&&gap(e,hero)<9).sort((a,b)=>gap(a,hero)-gap(b,hero)).slice(0,2)]:[near];
          if(lit.length&&bound('emberwell'))recoverMana(3*lit.length);
          for(const foe of lit){const at={x:foe.x,z:foe.z};
            zone(at,1.9,deep('ember','art',.5),.5,VIOLET,null,false,undefined,gear);
            later(.5,()=>effect('kit',at.x,at.z,1.9,.5,VIOLET,{kit:'fusion',side:'hero',second:'#ffe6b0'}));}
        }
        if(has('third')&&++casts%3===0){
          const wide=bound('echoing')?6.6:5;if(wide>5)skillReady[1]=Math.max(t,(skillReady[1]||0)-3);
          effect('kit',hero.x,hero.z,wide,.8,VIOLET,{kit:'slam',side:'hero'});flourish('summonSeal',hero,wide,GOLD,.7);
          zone(hero,wide,deep('third','art',1.15),.16,VIOLET,null,true,undefined,{...gear,poiseBonus:16});cue('impact',.95,hero);
          if(bound('quake')){
            const victims=new Set(),face=hero.angle||0;
            for(let i=0;i<4;i++)for(const [j,reach] of [2.2,4.2].entries()){
              const at=techniqueStep(hero,face+i*Math.PI/2,reach,.15,true),wait=.22+.12*j;
              flourish('eruption',at,1.3,EMBER,wait+.42,{strikeAt:wait,angle:face+i*Math.PI/2});
              zone(at,1.3,deep('rift','charge',.40),wait,EMBER,null,true,victims,{...gear,poiseBonus:7});
            }
          }
        }
        if(has('seek'))volley(value('seek'),VIOLET,.20,'art');
      }
      if(slot===1){
        if(has('guard')){guardUntil=t+3;ring(hero,1.4,MINT,.5,'hero')}
        if(has('haste')){hasteUntil=t+(bound('gathering')?5:3);ring(hero,1.2,GOLD,.4,'hero')}
        if(has('hone')){honeUntil=t+3;effect('kit',hero.x,hero.z,1.5,.5,GOLD,{kit:'nova',side:'hero',small:true})}
        if(has('burst')){
          effect('kit',hero.x,hero.z,3.4,.6,MINT,{kit:'nova',side:'hero'});
          zone(hero,3.4,deep('burst','step',.72),.05,MINT,null,true,undefined,{...gear,poiseBonus:9});
          if(bound('gathering')){for(const e of enemies)if(e.hp>0&&!e.boss&&!e.anchor&&gap(e,hero)<5.2&&gap(e,hero)>1.1)impulse(e,heading(e,hero),6)}
          else for(const e of enemies)if(e.hp>0&&!e.boss&&!e.anchor&&gap(e,hero)<3.6)impulse(e,heading(hero,e),7);
        }
        if(bound('stormheart')&&due('stormheart',4))storm(hero.angle||0);
      }
    },
    dashStart(){if(hero.mastery)from={x:hero.x,z:hero.z}},
    dashEnd(){
      const start=from;from=null;
      if(!hero.mastery||!active()||hero.mounted||!start)return;
      if(has('slip')&&due('slip',value('slip')))slipUntil=now()+2;
      if(bound('shadowcut'))cutUntil=now()+2;
      if(has('wake')&&due('wake',1.5)){
        const victims=new Set();
        if(bound('comet'))volley(2,VIOLET,.20,'art');
        for(let i=0;i<3;i++){
          const k=i/2;
          flame({x:start.x+(hero.x-start.x)*k,z:start.z+(hero.z-start.z)*k},1.25,deep('wake','dash',.42),.08+.07*i,victims);
        }
      }
      if(has('land')&&due('land',1.5)){
        effect('kit',hero.x,hero.z,2.5,.5,SKY,{kit:'slam',side:'hero'});
        zone(hero,2.5,deep('land','dash',.50),.04,SKY,null,true,undefined,{...gear,poiseBonus:8});cue('impact',.7,hero);
        if(bound('bulwark')){guardUntil=Math.max(guardUntil,now()+2);ring(hero,1.4,MINT,.5,'hero')}
      }
    }
  };
}
