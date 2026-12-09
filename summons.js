// 소환술: the wand's attack slot calls one kind of creature at a time.
// A tap on the skill button turns to the next kind the pilgrim knows; a held
// press calls it. Weak kinds come in crowds, strong kinds come alone, and the
// slot's mastery is spent either on a bigger host (more of each kind) or on
// mightier creatures (harder hits, longer stay). The plagues of Egypt
// (출 7–9) give the creatures their shapes. Powers are tuned so a full host
// of any kind deals about the same steady damage to a single foe.
export const summonKinds=Object.freeze({
  origin:Object.freeze({kind:'spirit',name:'공격령',reference:'출 14:19',batch:2,cap:4,hostStep:1,power:.72,life:10,health:46,
    ranged:true,reach:6.2,speed:5.75,cooldown:1.16,color:'#7ce8cf'}),
  'soul-swarm':Object.freeze({kind:'fly',name:'파리 떼',reference:'출 8:24',batch:3,cap:10,hostStep:3,power:.17,life:9,health:18,
    reach:.95,speed:7.6,cooldown:.42,color:'#c9d27a'}),
  'plague-field':Object.freeze({kind:'frog',name:'개구리 떼',reference:'출 8:6',batch:2,cap:6,hostStep:2,power:.44,life:10,health:32,
    reach:1.15,speed:4.8,cooldown:.82,slow:.3,color:'#8fdc7a'}),
  'staff-serpent':Object.freeze({kind:'serpent',name:'지팡이 뱀',reference:'출 7:10',batch:1,cap:2,hostStep:.5,power:1.8,life:14,health:84,
    reach:1.55,speed:5.3,cooldown:1.1,color:'#f0c46a'}),
  'hail-cloud':Object.freeze({kind:'hail',name:'우박 구름',reference:'출 9:23',batch:1,cap:1,hostStep:.25,power:3.6,life:12,health:64,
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
export function summonCap(run,id){
  const entry=summonFor(id);
  return Math.max(1,Math.floor(entry.cap+entry.hostStep*summonHost(run)+(run?.evolved?entry.hostStep:0)));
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
    description:'모든 소환수를 더 많이 부릴 수 있습니다. 약한 소환수일수록 크게 늘어납니다(파리 +3, 개구리 +2, 공격령 +1, 뱀은 두 단계마다 +1).'},
  might:{name:'소환 수련 · 위력',icon:'burst',behavior:'소환수 위력',
    description:'모든 소환수의 위력이 22% 오르고 생명이 15% 늘어납니다.'}
});
