// Timers and hit counters live for one battle. The resurrection is the sole
// exception: the caller records its use on the church map with the checkpoint.
export function createBlessings({hero,enemies,time,skillReady,summonClocks,recoverMana,protect,
  effect,ring,flourish,zone,later,gracePower,nearestFoe,freeLine,cue}){
  const held=new Set(hero.blessings||[]);
  const gold='#ffdc8f',white='#fff3d2',leaf='#a5f4c8',violet='#d9c2ff';
  let crownUntil=0,fruitReady=0,robeReady=0,ironReady=0,starHits=0,sealReady=0;
  let pillar={x:hero.x,z:hero.z,start:0,active:false,pulse:0};
  const names=new Set();
  function shine(kit,p,r,color,props={}){
    effect('kit',p.x,p.z,r,.52,color,{side:'hero',kit,...props});
  }
  function label(p,text,color){
    effect('text',p.x,p.z+.45,1,.88,color,{text,reaction:true});
  }
  function shorten(seconds){
    const now=time();
    for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.max(now,skillReady[i]-seconds);
    const summons=summonClocks();
    for(const id of Object.keys(summons))summons[id]=Math.max(now,summons[id]-seconds);
  }
  function action(kind){
    if(!held.has('seal')||time()<sealReady||names.has(kind))return;
    names.add(kind);
    if(names.size<3){shine('snap',hero,.45+.18*names.size,gold);return}
    names.clear();sealReady=time()+10;
    shorten(Infinity);recoverMana(30);
    label(hero,'세 이름 · 기술 재충전',gold);
    flourish('summonSeal',hero,2.1,gold,.7);
    shine('nova',hero,1.5,gold);
  }
  function kill(){
    if(!held.has('life_book'))return;
    shorten(.8);recoverMana(4);
    shine('feathers',hero,.6,leaf,{soft:true});
  }
  function evade(){
    if(!held.has('crown'))return;
    crownUntil=time()+2;
    shine('feathers',hero,1.5,gold);
    label(hero,'면류관 · 치명타',gold);
  }
  function starfall(){
    for(let i=0;i<3;i++)later(.04+.22*i,()=>{
      const foe=nearestFoe(null,18);
      if(!foe)return;
      flourish('starfall',foe,1.55,violet,.42,{strikeAt:.21});
      // Secondary damage must not advance the counter that creates it.
      zone(foe,1.55,gracePower()*.55,.21,violet,null,false,undefined,{gearEffect:true});
    });
  }
  function hit(e,charged){
    const now=time();
    if(held.has('fruit')&&now>=fruitReady&&hero.hp>0&&hero.hp<hero.maxHp*.5){
      fruitReady=now+20;
      const hp=Math.ceil(hero.maxHp*.2);
      hero.hp=Math.min(hero.maxHp,hero.hp+hp);
      label(hero,'생명나무 +'+hp,leaf);
      shine('echo',hero,3.5,leaf);
      for(const foe of enemies){
        if(foe.hp<=0||foe.boss||foe.title||Math.hypot(foe.x-hero.x,foe.z-hero.z)>3.5||!freeLine(hero,foe))continue;
        foe.kitStunUntil=Math.max(foe.kitStunUntil||0,now+2);
        ring(foe,.75,leaf,.72,'hero');
      }
    }
    if(charged&&held.has('iron_rod')&&now>=ironReady){
      ironReady=now+3;
      shine('slam',e,2.65,'#ff9e60');
      zone(e,2.65,gracePower(),.08,'#ff9e60',null,false,undefined,{gearEffect:true,poiseBonus:30});
    }
    if(held.has('morning_star')&&++starHits===8){
      starHits=0;starfall();
    }
    if(held.has('throne')&&(e.boss||e.title)){
      e.throneHits=Math.min(5,(e.throneHits||0)+1);
      if(e.throneHits===5&&now>=(e.throneReady||0)){
        e.throneHits=0;e.throneReady=now+2;
        shine('thunder',e,1.45,gold,{small:true});
        label(e,'보좌의 권세',gold);
        return e.maxHp*.03;
      }
    }
    return 0;
  }
  function block(){
    if(!held.has('white_robe')||time()<robeReady)return false;
    robeReady=time()+12;protect(1);
    shine('parryFlash',hero,1.45,white);label(hero,'흰 옷 · 방어',white);
    cue('block',.78,hero);
    return true;
  }
  function revive(){
    if(!held.has('second_life')||hero.secondLifeUsed)return false;
    hero.secondLifeUsed=true;hero.hp=Math.ceil(hero.maxHp*.5);protect(3);
    shine('feathers',hero,2.5,white);
    shine('thunder',hero,2.1,gold);
    return true;
  }
  function step(){
    if(robeReady&&time()>=robeReady){robeReady=0;shine('feathers',hero,1,white,{soft:true})}
    if(!held.has('pillar'))return;
    const now=time();
    if(Math.hypot(hero.x-pillar.x,hero.z-pillar.z)>.85||hero.dash>0){
      pillar={x:hero.x,z:hero.z,start:now,active:false,pulse:0};return;
    }
    if(now-pillar.start<1)return;
    if(!pillar.active){pillar.active=true;shine('mastery',pillar,1.05,gold,{rank:4})}
    if(now>=pillar.pulse){pillar.pulse=now+.66;ring(pillar,.85,gold,.7,'hero')}
  }
  function clear(){
    if(held.has('manna')){
      recoverMana(Infinity);
      shine('echo',hero,1.85,leaf);label(hero,'만나 · 생명과 마나 회복',leaf);
    }
  }
  return {hit,action,kill,evade,block,revive,step,clear,
    crowned:()=>time()<crownUntil,
    braced:()=>pillar.active,
    opening:e=>{
      if(!held.has('white_stone')||e.hp-(e.heldDamage||0)!==e.maxHp)return 1;
      shine('snap',e,.8,white);
      return 2;
    }};
}
