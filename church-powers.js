// Each fight owns its timers. Only the extra life is spent for the whole pilgrimage.
import {spellEvolutionCooldown} from './spellbook.js';
const GOLD='#ffda86',WHITE='#f4fcff',MINT='#a5ffd6',DAWN='#d6baff',EMBER='#ff905a';
const point=({x,z})=>({x,z});
export function churchPowers({hero,skillReady,now,active,gracePower,recoverMana,protect,nearestFoe,
    ring,flourish,effect,cue,zone,shoot,summon,later,techniqueStep,onRevive}){
  const has=id=>hero.churchPowers?.includes(id);
  let fruitAt=0,robeAt=0,starAt=0,convergenceAt=0,casts=0;
  const spells=new Set();
  const flare=(name,color,at=hero)=>{
    ring(at,1.45,color,.43,'hero');
    effect('text',at.x,at.z+.42,1,.82,color,{text:name,reaction:true});
  };
  function star(at,color,power,radius=2.15){
    flourish('starfall',at,radius,color,.65,{strikeAt:.32});
    zone(at,radius,power,.32,color,'shock',true,undefined,{gearEffect:true});
  }
  function projectile(from,angle,power,color,type){
    const blade=type==='crescent';
    const shot=shoot(from,angle,'hero',blade?15:21,power,blade?9:15,color,type,blade?.57:.34,3);
    Object.assign(shot,{art:blade?'greatsword':'bow',evolved:true,skill:true,gearEffect:true,maneuver:{gearEffect:true}});
  }
  return {
    damageScale(foe){
      let scale=has('crown')&&hero.hp>=hero.maxHp*.7?1.25:1;
      if(has('throne')&&foe.boss)scale*=foe.hp<=foe.maxHp*.5?1.50:1.20;
      if(has('white_stone')&&now()>=(foe.stoneReady||0)){
        foe.stoneReady=now()+6;
        scale*=2;
        ring(foe,1.3,WHITE,.35,'hero');
      }
      return scale;
    },
    blocks(){
      if(!has('white_robe')||now()<robeAt)return false;
      robeAt=now()+12;
      protect(1.5);
      cue('block',.8,hero);
      flare('흰 옷',WHITE);
      return true;
    },
    braces(){
      return has('pillar')&&hero.charge>0;
    },
    revive(){
      if(!has('second_life')||hero.secondLifeUsed)return false;
      hero.secondLifeUsed=true;
      hero.hp=hero.maxHp;
      recoverMana(Infinity);
      protect(3);
      flourish('summonSeal',hero,3.7,GOLD,.95);
      flare('둘째 사망의 해를 면함',GOLD);
      onRevive?.({hp:hero.hp,secondLife:true});
      return true;
    },
    evade(){
      if(!active()||!has('life_book'))return;
      for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.max(now(),skillReady[i]-3);
      recoverMana(30);
      flourish('summonSeal',hero,2,MINT,.57);
    },
    skill(slot,mounted){
      if(!active())return;
      if(has('seal')&&++casts%3===0){
        skillReady[slot]=now();
        recoverMana(25);
        flare('세 이름의 인장',GOLD);
      }
      if(has('morning_star')&&now()>=starAt){
        const foe=nearestFoe(null,15);
        if(foe){
          starAt=now()+4;
          star(foe,GOLD,gracePower()*1.6);
        }
      }
      // The free second sequence can still perform a trine, but it cannot
      // refund itself or bank any progress toward the next convergence.
      if(!hero.evolved||hero.weapon!=='scales'||mounted||now()<convergenceAt)return;
      spells.add(slot);
      if(spells.size<3)return;
      spells.clear();
      convergenceAt=now()+spellEvolutionCooldown;
      recoverMana(30);
      skillReady.fill(now());
      flare('세 별의 합일',DAWN);
      // Let the elemental blast read first, then re-aim between impacts.
      for(let i=0;i<3;i++)later(.38+i*.43,()=>{
        if(!active())return;
        const foe=nearestFoe(null,15);
        if(foe)star(foe,[DAWN,WHITE,GOLD][i],gracePower()*.85,1.3);
      });
    },
    strike(level,combo,angle){
      if(!active())return;
      if(level===3){
        if(has('fruit')&&now()>=fruitAt&&hero.hp<hero.maxHp){
          fruitAt=now()+6;
          const life=Math.min(hero.maxHp-hero.hp,Math.ceil(hero.maxHp*.1));
          hero.hp+=life;
          flare('생명나무 +'+life,MINT);
        }
        if(has('iron_rod')){
          effect('kit',hero.x,hero.z,3.7,.59,EMBER,{kit:'slam',side:'hero'});
          zone(hero,3.7,gracePower()*1.25,.12,EMBER,null,false,undefined,{gearEffect:true,poiseBonus:30});
        }
      }
      if(!hero.evolved||hero.mounted)return;
      if(hero.weapon==='wand'&&level>=2){
        summon(2,1,.35,{familiarArt:true,ready:.08,lifeScale:.65,escort:true});
        flourish('summonSeal',hero,1.9,MINT,.65,{art:'wand',spiritCount:2});
      }
      if(hero.weapon==='greatsword'&&(level||combo===3)){
        for(const side of [-1,1]){
          const start=techniqueStep(hero,angle+side*Math.PI/2,1.1,.18,true);
          projectile(start,angle-side*.29,gracePower()*(.42+.13*level),EMBER,'crescent');
        }
      }
    },
    dash(){
      if(!active()||!hero.evolved||hero.weapon!=='bow'||hero.mounted)return;
      const from=point(hero);
      flourish('summonSeal',from,1.38,WHITE,.6,{art:'bow'});
      for(let i=0;i<3;i++)later(.08+i*.14,()=>{
        if(!active())return;
        const foe=nearestFoe(null,12);
        if(!foe)return;
        projectile(from,Math.atan2(foe.x-from.x,foe.z-from.z),gracePower()*.38,WHITE,'arrow');
      });
    }
  };
}
