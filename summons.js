// 소환술: the wand's attack slot calls one kind of creature at a time.
// A tap on the skill button turns to the next kind the pilgrim knows; a held
// press calls it. Weak kinds take little of the summoner's capacity (역량),
// strong kinds take much, and the slot's mastery is spent either on a bigger
// capacity or on
// mightier creatures (harder hits, longer stay). The plagues of Egypt
// (출 7–9) give the creatures their shapes. Powers are tuned so a full host
// of any kind deals about the same steady damage to a single foe.
export const summonKinds=Object.freeze({
  // 천군 (왕하 6:17): the heavenly host fights in close with spear and
  // shield; trained far enough it rides out as cavalry on horses of fire.
  origin:Object.freeze({kind:'host',cost:5,name:'천군',upgraded:'천군 기마병',upgradeAt:3,reference:'왕하 6:17',batch:1,cap:2,hostStep:.5,power:1.55,life:14,health:118,
    reach:1.45,speed:5.4,cooldown:.95,color:'#ffe39a'}),
  // The weakest pair: flies sting from a distance, frogs leap in.
  'soul-swarm':Object.freeze({kind:'fly',cost:2,name:'파리 떼',upgraded:'황충 떼',upgradeAt:4,reference:'출 8:24',batch:1,cap:5,hostStep:1,power:.42,life:9,health:22,
    ranged:true,reach:4.6,speed:6.8,cooldown:.78,color:'#c9d27a'}),
  'plague-field':Object.freeze({kind:'frog',cost:2,name:'개구리 떼',upgraded:'왕개구리',upgradeAt:4,reference:'출 8:6',batch:1,cap:5,hostStep:1,power:.5,life:10,health:34,
    reach:1.15,speed:4.8,cooldown:.82,slow:.3,color:'#8fdc7a'}),
  // Next in strength: the hail cloud keeps back and shells foes from afar.
  'hail-cloud':Object.freeze({kind:'hail',cost:3,name:'우박 구름',upgraded:'불우박 구름',upgradeAt:4,reference:'출 9:23',batch:1,cap:3,hostStep:1,power:1.05,life:12,health:52,
    ranged:true,reach:8,speed:4.2,cooldown:1.7,radius:1.35,color:'#cfe9ff'}),
  // 양 (요 10:27): the sheep never strikes. It stays at the pilgrim's side and
  // its calm blesses everyone near it; trained fully it becomes the ram.
  'flock-sheep':Object.freeze({kind:'sheep',cost:3,name:'양',upgraded:'숫양',upgradeAt:4,reference:'요 10:27',batch:1,cap:3,hostStep:1,power:0,life:14,health:70,
    support:true,aura:3.6,reach:0,speed:5.6,cooldown:1,color:'#f6f1e2'}),
  // 천사장 (유 1:9 · 계 12:7): one archangel takes the whole base capacity.
  // It cuts in close, throws spears of light from afar and has its own arts.
  archangel:Object.freeze({kind:'archangel',cost:10,name:'천사장',upgraded:'천사장 미가엘',upgradeAt:4,reference:'계 12:7',batch:1,cap:1,hostStep:0,power:2.4,life:16,health:240,
    ranged:true,reach:1.9,throwReach:7.5,speed:5.8,cooldown:1.0,color:'#fff1c2'})
});
export const summonOrder=Object.freeze(Object.keys(summonKinds));
export const summonByKind=kind=>Object.values(summonKinds).find(entry=>entry.kind===kind)||summonKinds.origin;
export const summonFor=id=>summonKinds[id]||summonKinds.origin;

const rankAt=(run,path)=>{
  const value=run?.artTraining?.[path];
  return Number.isSafeInteger(value)?Math.max(0,Math.min(4,value)):0;
};
// Mastery points spent on the host (count) and on might (strength).
export const summonHost=run=>rankAt(run,'summon:host');
export const summonMight=run=>rankAt(run,'summon:might');
// 역량 (capacity): every creature takes a share of the summoner's capacity.
// A fly or frog takes 2, the hail cloud or a sheep 3, the heavenly host 5
// and the archangel the whole base capacity of 10.
// The base 10 grows with host training (+2 a step), the evolved wand (+2),
// Aaron's budding rod (+2), the fruit of patience and a few relics, to 20.
export const SUMMON_CAPACITY_BASE=10,SUMMON_CAPACITY_MAX=20;
export const summonCost=id=>summonFor(id).cost;
export function summonCapacity(run){
  const items=Array.isArray(run?.items)?run.items:[];
  const bonus=2*summonHost(run)+(run?.evolved?2:0)+(items.includes('almond')?2:0)+(items.includes('staff')?1:0)+
    Math.min(2,Math.floor(Number(run?.fruit?.patience)||0))+Math.max(0,Math.floor(Number(run?.summonCapacityBonus)||0));
  return Math.min(SUMMON_CAPACITY_MAX,SUMMON_CAPACITY_BASE+bonus);
}
export const summonLoad=creatures=>creatures.reduce((sum,a)=>sum+(a?.summonId?summonCost(a.summonId):0),0);
// Reserve the chosen kind. Of the other creatures, recall just enough
// capacity, then prefer wounded creatures and finally the oldest ties.
// Only 20 capacity points can be in use, so cover every attainable cost.
export function summonExchange(creatures,id,capacity){
  const need=summonLoad(creatures)+summonCost(id)-capacity;
  if(need<=0)return [];
  const plans=[{health:0,members:[]}];
  for(const a of creatures){
    if(!a.summonId||a.summonId===id)continue;
    const cost=summonCost(a.summonId);
    for(let i=plans.length-1;i>=0;i--){
      if(!plans[i])continue;
      const health=plans[i].health+cost*a.hp/a.maxHp;
      if(!plans[i+cost]||plans[i+cost].health>health)
        plans[i+cost]={health,members:[...plans[i].members,a]};
    }
  }
  return plans.slice(need).find(Boolean)?.members||[];
}
// How many of one kind would fit in an empty host.
export function summonCap(run,id){
  return Math.max(1,Math.floor(summonCapacity(run)/summonCost(id)));
}
export function summonPower(run,id){
  return summonFor(id).power*(1+.22*summonMight(run));
}
// Creatures now stay until they fall: each has its own health, and might
// training makes them sturdier as well as stronger.
export function summonHealth(run,id){
  const scale=Math.max(.8,Math.min(2.2,(Number(run?.maxHp)||100)/100));
  return Math.round(summonFor(id).health*(1+.15*summonMight(run))*(.55+.45*scale));
}
export function summonLife(run,id){
  return summonFor(id).life*(1+.1*summonMight(run));
}
export const summonMasteryCards=Object.freeze({
  host:{name:'소환 수련 · 무리',icon:'echo',behavior:'최대 소환 수',
    description:'소환 역량이 2 늘어납니다(기본 10 · 최대 20). 역량은 파리·개구리 2, 우박 구름·양 3, 천군 5, 천사장 10씩 차지합니다.'},
  might:{name:'소환 수련 · 위력',icon:'burst',behavior:'소환수 위력',
    description:'모든 소환수의 위력이 22% 오르고 생명이 15% 늘어납니다.'}
});

// Each kind takes a new form once the summon mastery reaches its step.
export function summonForm(id,rank){
  const spec=summonFor(id);
  return rank>=spec.upgradeAt?spec.upgraded:spec.name;
}
