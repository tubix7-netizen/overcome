// Graces and burdens of the climb in combat. Outside the ladder every hook
// returns at once and leaves the fight's numbers as they are.
import {graceById} from './ladder.js';
const LIGHT='#fff1b8',SKY='#a9e6ff',FIRE='#ff9a55',STONE='#ffcf7d',DEEP='#8fb6e8',LEAF='#b9f7c0';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const gear={gearEffect:true};
const mark=1.55;
export function createLadderPowers({hero,enemies,now,active,gracePower,recoverMana,ring,flourish,effect,cue,zone,later,shoot,nearestFoe,hurt,reactionMark}){
  const book=hero.ladder,has=id=>!!book?.burdens.includes(id);
  const v=id=>book?.graces[id]?graceById[id].values[book.graces[id]-1]:0;
  const ready={},marks=[];
  function due(id,seconds){if(now()<(ready[id]??0))return false;ready[id]=now()+seconds;return true}
  const outside=m=>!!(m?.gearEffect||m?.shot?.gearEffect||m?.slotPower||m?.familiarArt||m?.familiarOrigin||m?.shot?.familiar);
  let painUntil=-1,rushUntil=-1,swiftUntil=-1,fireAt=4,lampAt=2.5,lamp=0,furnaceAt=5,nightAt=40,started=null,nightTold=false;
  return {
    marks,
    dashScale:()=>has('mire')?1.6:1,
    manaFlow:()=>has('brook')?.3:1,
    haste:()=>now()<swiftUntil?v('stride')*2:0,
    damageScale(e,maneuver){
      if(!book)return 1;
      const t=now(),near=gap(e,hero);
      let scale=1;
      if(near<=2.6+(e.hurtRadius||.4))scale*=1+v('wrestle');
      if(near>5)scale*=1+v('sling');
      if(t<painUntil)scale*=1.4;
      if(t<rushUntil)scale*=1.35;
      if(has('night')&&started!==null&&t-started<15)scale*=1.4;
      if(has('neck')){
        scale*=1+Math.min(.45,.03*(e.ladderBlows||0));
        if((e.ladderBlowAt??-1)<t){e.ladderBlows=(e.ladderBlows||0)+1;e.ladderBlowAt=t+.12}
      }
      return scale;
    },
    contact(e,kind,maneuver,charged,points){
      if(!book||outside(maneuver)||!active())return;
      const level=charged||maneuver?.level||maneuver?.kitChargeLevel||0;
      if(v('rock')&&level>=2&&due('rock',.5)){
        flourish('eruption',e,2,STONE,.5,{strikeAt:.12});
        zone(e,2,gracePower()*v('rock'),.12,STONE,null,true,undefined,gear);
      }
    },
    sealBroken(e){
      if(!has('sealed'))return;
      e.exposedUntil=Math.max(e.exposedUntil||0,now()+2);
      flourish('starfall',e,1.9,SKY,.4,{strikeAt:.08});
      zone(e,1.9,gracePower()*.8,.08,SKY,null,true,undefined,gear);
    },
    kill(e){
      if(!book)return;
      if(v('dew'))recoverMana(v('dew'));
      if(has('brook'))recoverMana(9);
      if(has('many')&&active()){
        flourish('starfall',e,2,LIGHT,.42,{strikeAt:.14});
        zone(e,2,gracePower()*.7,.14,LIGHT,null,true,undefined,gear);
      }
    },
    wounded(){if(has('thorn'))painUntil=now()+6},
    dashStart(){
      if(v('stride'))swiftUntil=now()+2;
      if(has('chase'))rushUntil=now()+2;
    },
    dashEnd(){
      if(!has('mire')||!active()||!due('mire',.6))return;
      flourish('eruption',hero,2.1,DEEP,.46,{strikeAt:.05});
      zone(hero,2.1,gracePower()*.95,.05,DEEP,null,true,undefined,{...gear,poiseBonus:8});
      cue('impact',.6,hero);
    },
    step(dt){
      if(!book||!active())return;
      const t=now();started??=t;
      const age=t-started,foe=()=>nearestFoe(hero,11);
      if(v('fire')&&age>=fireAt){
        const target=foe();
        if(target){
          fireAt=age+v('fire');
          const at={x:target.x,z:target.z};
          flourish('starfall',at,1.8,FIRE,.6,{strikeAt:.3});
          effect('kit',at.x,at.z,1.8,.7,FIRE,{kit:'flameRing',side:'hero',palette:'fire'});
          zone(at,1.8,gracePower()*1.35,.3,FIRE,'fire',true,undefined,gear);
        }
      }
      if(v('host')&&age>=lampAt){
        const target=foe(),count=v('host');
        if(target){
          lampAt=age+3.2/count;
          const side=lamp++%count,a=t*1.5+side*Math.PI*2/count,from={x:hero.x+Math.sin(a)*1.1,z:hero.z+Math.cos(a)*1.1};
          Object.assign(shoot({...hero,...from},Math.atan2(target.x-from.x,target.z-from.z),'hero',15,gracePower()*.55,12,LIGHT,'bolt',.3),{gearEffect:true,skill:false});
        }
      }
      if(has('furnace')&&age>=furnaceAt){
        furnaceAt=age+4;
        marks.push({x:hero.x,z:hero.z,radius:mark,at:t+1.05,from:t});
        cue('warning',.45,hero);
      }
      for(let i=marks.length-1;i>=0;i--){
        const m=marks[i];if(t<m.at)continue;marks.splice(i,1);
        flourish('eruption',m,mark,FIRE,.5,{strikeAt:.02});
        effect('kit',m.x,m.z,mark,.6,FIRE,{kit:'flameRing',side:'hero',palette:'fire'});
        if(gap(m,hero)<mark)hurt(13,m);
        zone(m,mark+.25,gracePower()*2.4,.02,FIRE,'fire',true,undefined,gear);
      }
      if(has('night')&&age>nightAt){
        nightAt=age+1;
        if(!nightTold){nightTold=true;effect('text',hero.x,hero.z+.42,1,1,DEEP,{text:'밤이 옵니다',reaction:true})}
        hero.hp=Math.max(1,hero.hp-Math.max(1,Math.round(hero.maxHp*.015)));
      }
    },
    warnings(cues){
      const t=now();
      marks.forEach((m,i)=>cues.push({type:'dangerZone',x:m.x,z:m.z,radius:m.radius,progress:Math.min(1,(t-m.from)/(m.at-m.from)),warningGroup:'ladder:'+m.from,warningRemaining:m.at-t}));
    }
  };
}
