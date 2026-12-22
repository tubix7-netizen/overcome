// The open gates of the city in combat. Without an open gate every hook
// returns immediately and no number in the fight changes.
const DAWN='#fff0b0',ICE='#b6f2ff',GOLD='#ffc861',LEAF='#b2f6bf';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const gear={gearEffect:true};
export function createGatePowers({hero,enemies,now,active,gracePower,ring,flourish,effect,cue,zone,later,techniqueStep,protect,strike}){
  const open=side=>!!hero.gates?.[side],ready={};
  function due(id,seconds){
    if(now()<(ready[id]??0))return false;
    ready[id]=now()+seconds*(open('city')?.5:1);return true;
  }
  const outside=m=>!!(m?.gearEffect||m?.shot?.gearEffect||m?.slotPower||m?.familiarArt||m?.familiarOrigin||m?.shot?.familiar);
  let sheltered=false,shelterUntil=-1;
  return {
    damageScale:()=>open('city')?1.06:1,
    contact(e,kind,maneuver,critical,charged){
      if(!hero.gates||outside(maneuver)||!active())return;
      if(critical&&open('east')){
        const near=enemies.filter(f=>f!==e&&f.hp>0&&gap(f,e)<=5.5).sort((a,b)=>gap(a,e)-gap(b,e)).slice(0,2);
        // Against a single foe the light folds back on it once, more softly.
        const targets=near.length?near:e.hp>0?[e]:[];
        if(targets.length&&due('east',3)){
          const from={x:e.x,z:e.z};
          targets.forEach((foe,i)=>later(.08+i*.07,()=>{
            if(!active()||foe.hp<=0)return;
            effect('shock',from.x,from.z,.72,.36,DAWN,{side:'hero',toX:foe.x,toZ:foe.z,link:i});
            ring(foe,.9,DAWN,.3,'hero');
            strike(foe,gracePower()*(near.length?.5:.38),Math.atan2(foe.x-from.x,foe.z-from.z));
          }));
        }
      }
      if(kind==='skill'&&open('north')&&due('north',4)){
        const at={x:e.x,z:e.z};
        flourish('starfall',at,1.9,ICE,.52,{strikeAt:.24});
        zone(at,1.9,gracePower()*.55,.24,ICE,'frost',true,undefined,gear);
      }
      const level=charged||maneuver?.level||maneuver?.kitChargeLevel||0;
      if(level>=2&&open('south')&&due('south',4)){
        const angle=Math.atan2(e.x-hero.x,e.z-hero.z),victims=new Set();
        for(let i=0;i<4;i++){
          const at=techniqueStep(hero,angle,1.5+i*1.35,.15,true),wait=.08+i*.085;
          flourish('eruption',at,1.25,GOLD,wait+.42,{strikeAt:wait,angle});
          zone(at,1.25,gracePower()*.6,wait,GOLD,null,true,victims,{...gear,poiseBonus:8});
        }
      }
    },
    incoming:points=>now()<shelterUntil?points*.5:points,
    wounded(){
      if(sheltered||!open('west')||hero.hp<=0||hero.hp>=hero.maxHp*.4)return;
      sheltered=true;shelterUntil=now()+3;
      const life=Math.round(hero.maxHp*.15);
      hero.hp=Math.min(hero.maxHp,hero.hp+life);protect(.6);
      flourish('summonSeal',hero,2.4,LEAF,.8);cue('block',.85,hero);
      effect('text',hero.x,hero.z+.42,1,.8,LEAF,{text:'닫히지 않는 문 +'+life,reaction:true});
    }
  };
}
