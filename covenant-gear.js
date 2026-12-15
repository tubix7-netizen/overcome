// Each design has its own encounter-local action sequence and payoff.
// Existing gear IDs, powers and forge data are unchanged.
const rows = [
 // slot, representative shape, legendary name, heroic name, family, palette, sequence, payoff
 ['weapon','sword','여명의 심판자','여명의 맹세','cantor',0,['charge','first'],'cross'],
 ['weapon','greatsword','꺼지지 않는 풀무','풀무의 불씨','kindler',1,['attack','attack','attack','charge'],'eruption'],
 ['weapon','bow','별을 꿰는 활','별자리 사냥꾼','scout',2,['first','second','charge'],'stars'],
 ['weapon','wand','생명의 가지','푸른 새싹','wayfarer',3,['second','charge'],'garden'],
 ['weapon','scales','영원의 저울','균형의 추','watchman',4,['first','second','first'],'orbit'],
 ['helm','helm','나팔의 일곱 빛','새벽 나팔관','cantor',4,['charge','second'],'echo'],
 ['helm','helm','광야의 별무리','길잡이 작은 별','scout',2,['dash','first'],'stars'],
 ['helm','helm','생명수의 관','맑은 샘 두건','kindler',0,['first','charge'],'well'],
 ['helm','helm','잠들지 않는 눈','파수의 눈','watchman',1,['hurt','first'],'judgment'],
 ['helm','helm','감람의 왕관','감람잎 두건','wayfarer',3,['second','dash'],'garden'],
 ['armor','armor','불기둥의 흉벽','잿불 판갑','warder',1,['hurt','charge'],'eruption'],
 ['armor','armor','날개 아래의 장막','흰 깃 겉옷','wayfarer',3,['hurt','second'],'sanctuary'],
 ['armor','armor','결정의 성벽','수정 비늘갑','warder',0,['hurt','dash'],'frost'],
 ['armor','armor','별빛으로 짠 겉옷','별사슬 망토','cantor',2,['first','hurt'],'orbit'],
 ['armor','armor','여리고의 침묵','성벽 파수갑','watchman',4,['charge','hurt'],'judgment'],
 ['belt','belt','되돌아오는 모래시계','모래의 매듭','watchman',4,['second','charge'],'rewind'],
 ['belt','belt','세 빛의 언약','세 가닥 띠','cantor',2,['first','second','dash'],'echo'],
 ['belt','belt','풍성한 이삭','보리 매듭','kindler',3,['attack','attack','first'],'well'],
 ['belt','belt','붉은 동틀녘','붉은 실 고리','scout',1,['dash','charge'],'cross'],
 ['belt','belt','푸른 물결의 고리','샘물 띠','wayfarer',0,['charge','dash'],'frost'],
 ['boots','boots','번개의 사다리','천둥 걸음','scout',2,['dash','dash'],'trail'],
 ['boots','boots','불길을 건너는 자','숯불 장화','kindler',1,['first','dash'],'eruption'],
 ['boots','boots','새벽을 밟는 자','여명 샌들','wayfarer',4,['charge','dash'],'echo'],
 ['boots','boots','실로암의 물길','시냇물 신','cantor',0,['second','dash'],'well'],
 ['boots','boots','감람 숲의 순례화','푸른 잎 순례화','watchman',3,['hurt','dash'],'garden'],
 ['shield','shield','일곱 별의 성문','별무늬 방패','warder',2,['hurt','first'],'orbit'],
 ['shield','shield','놋 바다의 거울','푸른 거울 방패','cantor',0,['second','hurt'],'frost'],
 ['shield','shield','사자의 입을 닫는 손','사자 문장 방패','watchman',4,['hurt','charge'],'judgment'],
 ['shield','shield','등불의 피난성','등불 방패','kindler',1,['first','hurt'],'sanctuary'],
 ['shield','shield','샘 곁의 반석','이끼 반석 방패','wayfarer',3,['dash','hurt'],'garden']
];
const colors=[
 ['#205c82','#d8fbff','#5be9ff','tide'],['#782b35','#ffe1ae','#ff7842','ember'],
 ['#514080','#e9dcff','#b996ff','star'],['#366b4b','#edfdb8','#8ff684','leaf'],
 ['#927035','#fff0ba','#ffcf52','dawn']
];
export const covenantActions={attack:'무기 공격',charge:'2단계 이상 모아치기 적중',first:'첫째 기술',second:'둘째 기술',dash:'대시 완료',hurt:'피격'};
const payoffs={
 cross:['교차하는 빛의 검기','양옆에서 교차하는 관통 검기 2개'],eruption:['세 갈래 균열','전방 세 지점에 균열 (적마다 1회 피해)'],
 stars:['별의 추적','가까운 적을 향해 별빛 3발을 순차 발사'],garden:['생명의 꽃','적 주변 꽃 폭발 및 생명·마나 회복'],
 orbit:['궤도의 메아리','주변에서 적을 향해 관통 투사체 3발 발사'],echo:['시간의 화음','두 기술의 재사용 시간 단축 및 충격파'],
 well:['살아나는 샘','마나 회복 및 주변 냉각 파동'],judgment:['침묵의 심판','가까운 적에게 약점 노출과 일반 적 기절을 주는 충격파'],
 sanctuary:['반석의 보호','생명 회복 및 피격 무적 이후 추가 피해 차단'],frost:['얼어붙은 물결','냉각 뒤 얼음 폭발'],
 rewind:['모래의 역행','첫째 기술 재사용 시간 단축 및 마나 회복'],trail:['벼락의 발자국','대시 출발점과 도착점에 연쇄 벼락 (적마다 1회 피해)']
};
const affixes={
 weapon:{atk:.15,finisher:.14,skill:.10},helm:{hp:30,manaCapacity:12,cdr:.06},
 armor:{hp:38,dr:.065,poisePower:.06},belt:{crit:.05,finisher:.13,manaRegen:.4},
 boots:{spd:.08,rushSpeed:.14,aspd:.07},shield:{hp:34,dr:.065,manaCapacity:10}
};
export const covenantGear={};
for(const [index,[slot,shape,legend,epic,family,palette,sequence,payoff]] of rows.entries()){
 for(const rar of ['legend','epic']){
  const grand=rar==='legend', cooldown=(['sanctuary','garden'].includes(payoff)?8:5)+(grand?0:1);
  const [metal,trim,accent,motif]=colors[palette],id='covenant'+(grand?'L':'H')+(index+1);
  const soften=hex=>'#'+[1,3,5].map((start,i)=>Math.round(parseInt(hex.slice(start,start+2),16)*.58+[112,123,146][i]*.42).toString(16).padStart(2,'0')).join('');
  const finish=grand?[metal,trim,accent]:[soften(metal),soften(trim),soften(accent)];
  const effect='4초 간격 안에 '+sequence.map(action=>covenantActions[action]).join(' → ')+' · '+payoffs[payoff][1]+
   ' · 재발동 '+cooldown+'초'+(grand?' · 해당 부위 각성 연계 완성 시 위력 강화':' (영웅 위력)');
  covenantGear[id]={name:grand?legend:epic,slot,shape,rar,family,sequence,payoff,cooldown,motif,finish,
   result:payoffs[payoff][1],effect,aff:Object.fromEntries(Object.entries(affixes[slot]).slice(0,grand?3:2).map(([k,v])=>[k,Number((v*(grand?1:.76)).toFixed(4))]))};
 }
}
// One view of the encounter clocks. No extra timer runs while paused, and
// none of this UI state travels with a save or a newly created encounter.
const encounters=new WeakMap();
export function covenantStatus(hero,id){
 const state=encounters.get(hero),gear=covenantGear[id];
 if(!gear||!hero?.uniquePowers?.includes(id))return null;
 const time=state?.now()??0,entry=state?.progress.get(id);
 const remaining=entry?4-(time-entry.at):-1;
 const step=remaining>=0?entry.n:0;
 const cooldown=Math.max(0,(state?.ready[id]||0)-time);
 return {step,next:gear.sequence[step],remaining:Math.max(0,remaining),cooldown};
}
// When several pieces activate on the same action, give the legendary
// weapon the headline, while counting every additional effect.
function priority(id){
 const gear=covenantGear[id];
 return (gear.rar==='legend'?2:0)+(gear.slot==='weapon'?1:0);
}
// Return a stable event reference. The HUD need only repaint on a change.
export function covenantHint(hero){
 const state=encounters.get(hero);
 if(!state||!hero.uniquePowers?.length)return;
 const time=state.now(),cast=state.cast;
 if(cast&&time-cast.at<1.45&&hero.uniquePowers.includes(cast.id))return cast;
 let latest;
 for(const id of hero.uniquePowers){
  const step=state.progress.get(id);
  if(!step||time-step.at>4||state.ready[id]>time)continue;
  if(!latest||step.at>latest.at||(step.at===latest.at&&priority(id)>priority(latest.id)))latest=step;
 }
 return latest;
}

export function createCovenantPowers({hero,now,ready={},active,skillReady,gracePower,recoverMana,protect,nearestFoe,ring,zone,frost,later,offset,dart,heal,trigger,linked}){
 const progress=new Map();let departure={x:hero.x,z:hero.z},lastCharge=-Infinity,hitGraceUntil=0;
 const state={now,ready,progress};encounters.set(hero,state);
 const pos=p=>({x:p.x,z:p.z});
 function resolve(id,d,angle){
  const grand=d.rar==='legend',amp=(grand?1:.62)*(linked(d)?1.24:1),color=d.finish[2],
   origin=pos(hero),foe=nearestFoe(null,10),aim=foe?pos(foe):origin;
  const damage=Math.max(1,gracePower())*amp,passive={gearEffect:true,slotPower:d.slot};
  const burst=(point,radius,scale,delay=.13,onContact,group)=>zone(point,radius,damage*scale,delay,color,null,false,group,{...passive,onContact});
  const arrow=(from,to,scale,pierce=0)=>dart(from,to,damage*scale,color,pierce?'crescent':'bolt',pierce);
  const trim=(i,seconds)=>skillReady[i]=Math.max(now(),skillReady[i]-seconds*amp);
  const heading=foe?Math.atan2(foe.x-hero.x,foe.z-hero.z):angle;
  switch(d.payoff){
   case 'cross':for(const side of [-1,1])arrow(offset(heading+side*Math.PI/2,1.05),foe||offset(heading,4),.58,2);break;
   case 'eruption':{const group=new Set();for(let i=0;i<3;i++)burst(offset(heading,1.3+i*1.5),1.45,.93,.14+i*.14,undefined,group);break;}
   case 'stars':for(let i=0;i<3;i++)later(i*.18,()=>{if(active()&&hero.uniquePowers?.includes(id)){const target=nearestFoe(null,10);if(target)arrow(pos(hero),target,.40)}});break;
   case 'garden':burst(aim,2.3,.72,.30);heal(.045*amp,color);recoverMana(5*amp);break;
   case 'orbit':if(foe)for(let i=0;i<3;i++)arrow(offset(heading+i*Math.PI*2/3,1.2),foe,.37,1);break;
   case 'echo':trim(0,1.1);trim(1,1.1);burst(origin,2.7,.62);break;
   case 'well':recoverMana(12*amp);frost(origin,2.7,1);burst(origin,2.7,.44);break;
   case 'judgment':burst(aim,2.2,.82,.18,e=>{e.exposedUntil=Math.max(e.exposedUntil||0,now()+1.65*amp);if(!e.boss)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+.68*amp)});break;
   case 'sanctuary':{
    // The shield can finish on the hit itself or on a later second skill.
    // Extend only the unspent hit grace. Overlapping wards still use max().
    heal(.065*amp,color);
    protect(Math.max(0,hitGraceUntil-now())+.55*amp);
    ring(origin,1.8,color,.4,'hero');break;
   }
   case 'frost':frost(origin,2.8,1);burst(origin,2.8,.77,.42);break;
   case 'rewind':trim(0,2.1);recoverMana(9*amp);break;
   case 'trail':{const group=new Set();burst(departure,2,.78,.12,undefined,group);burst(origin,2.3,.78,.30,undefined,group);break;}
  }
 }
 function event(action,angle=hero.angle||0){
  if(!active())return;
  if(action==='charge'){if(now()-lastCharge<.12)return;lastCharge=now()}
  const worn=new Set(hero.uniquePowers||[]);
  for(const id of progress.keys())if(!worn.has(id))progress.delete(id);
  for(const id of worn){
   if(!Object.hasOwn(covenantGear,id))continue;
   const d=covenantGear[id],seq=d.sequence,previous=progress.get(id);
   let n=previous&&now()-previous.at<=4?previous.n:0;
   if(action===seq[n])n++;
   else if(action===seq[0]){
    // A fourth attack still ends in three consecutive attacks. Retain
    // the repeated opening steps until their finisher lands or times out.
    const matched=n;
    n=1;
    while(n<matched&&seq[n]===action)n++;
   }else continue;
   if(n===seq.length){
    progress.delete(id);
    if(trigger(id,d.cooldown,hero,d.finish[2],d.payoff==='garden'?'fusion':'nova')){
     const at=now(),other=state.cast?.at===at?state.cast:null;
     const first=other&&priority(other.id)>priority(id)?other:{id,n,at};
     state.cast={...first,count:1+(other?.count||0)};
     resolve(id,d,angle);
    }
   }else progress.set(id,{id,n,at:now()});
  }
 }
 return {event,dashStart(){departure=pos(hero)},wounded(grace=0){hitGraceUntil=now()+grace;event('hurt')}};
}
