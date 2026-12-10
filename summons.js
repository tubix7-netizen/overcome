// 소환술: the wand's attack slot calls one kind of creature at a time.
// A tap on the skill button turns to the next kind the pilgrim knows; a held
// press calls it. Weak kinds take little of the summoner's capacity (역량),
// strong kinds take much, and the slot's mastery is spent either on a bigger
// capacity or on
// mightier creatures (harder hits, longer stay). The plagues of Egypt
// (출 7–9) give the creatures their shapes. Powers are tuned so a full host
// of any kind deals about the same steady damage to a single foe.
export const summonKinds=Object.freeze({
  origin:Object.freeze({kind:'spirit',cost:3,name:'공격령',reference:'출 14:19',batch:2,cap:4,hostStep:1,power:.72,life:10,health:46,
    ranged:true,reach:6.2,speed:5.75,cooldown:1.16,color:'#7ce8cf'}),
  'soul-swarm':Object.freeze({kind:'fly',cost:2,name:'파리 떼',reference:'출 8:24',batch:3,cap:10,hostStep:3,power:.17,life:9,health:18,
    reach:.95,speed:7.6,cooldown:.42,color:'#c9d27a'}),
  'plague-field':Object.freeze({kind:'frog',cost:3,name:'개구리 떼',reference:'출 8:6',batch:2,cap:6,hostStep:2,power:.44,life:10,health:32,
    reach:1.15,speed:4.8,cooldown:.82,slow:.3,color:'#8fdc7a'}),
  'staff-serpent':Object.freeze({kind:'serpent',cost:5,name:'지팡이 뱀',reference:'출 7:10',batch:1,cap:2,hostStep:.5,power:1.8,life:14,health:84,
    reach:1.55,speed:5.3,cooldown:1.1,color:'#f0c46a'}),
  'hail-cloud':Object.freeze({kind:'hail',cost:10,name:'우박 구름',reference:'출 9:23',batch:1,cap:1,hostStep:.25,power:3.6,life:12,health:64,
    reach:7,speed:3.3,cooldown:1.6,radius:1.7,color:'#cfe9ff'})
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
// A fly takes 2, a frog or spirit 3, a serpent 5 and the hail cloud 10.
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
    description:'소환 역량이 2 늘어납니다(기본 10 · 최대 20). 역량은 파리 2, 공격령·개구리 3, 뱀 5, 우박 구름 10씩 차지합니다.'},
  might:{name:'소환 수련 · 위력',icon:'burst',behavior:'소환수 위력',
    description:'모든 소환수의 위력이 22% 오르고 생명이 15% 늘어납니다.'}
});
