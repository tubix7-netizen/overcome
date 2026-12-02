// Each school has one additive stat and a two-piece technique. Class changes keep the gear.
import {trainingRank} from './arts.js';

export const maxGearLevel=5;
export const wardSeconds=.4, wardRecovery=3, cadenceRadius=2.4;
export const gearFamilies={
  watchman:{
    name:'성문지기', stat:'bladeReach', label:'검·큰 칼 추가 사거리', unit:'m', base:.32, step:.06, cap:1.4,
    technique:'성벽', effect:'검·큰 칼 모아치기가 닿으면 '+wardSeconds+'초 보호막 (재발동 '+wardRecovery+'초)',
    primary:'finisher', pool:['dr','hp','finisher','rushSpeed','ls','aspd'],
    legends:['jaw','watch','kiln','brazier']
  },
  scout:{
    name:'척후병', stat:'drawReduction', label:'모아치기 준비 시간 감소', unit:'%', base:.08, step:.012, cap:.32,
    technique:'꿰뚫기', effect:'활·저울의 무기 사격이 적 한 명을 더 관통',
    primary:'aspd', pool:['aspd','spd','crit','finisher','critDmg','gold'],
    legends:['reed','star','flint','balm']
  },
  cantor:{
    name:'성가대', stat:'skillRefund', label:'시전 시 반대 고유기 대기 단축', unit:'초', base:.36, step:.07, cap:1.4,
    technique:'겨울 성가', effect:'둘째 고유기를 쓰면 자신의 '+cadenceRadius+'m 안에 냉각 고리',
    primary:'cdr', pool:['cdr','nova','skill','frostStrike','hp','spd'],
    legends:['hail','psalm','spirit','mantle']
  }
};
export function preferredFamily(weapon){
  if(weapon==='bow')return 'scout';
  if(weapon==='wand'||weapon==='scales')return 'cantor';
  return 'watchman';
}
export function familyValue(family,level=0){
  return family.base+family.step*level;
}
export function familyAmount(family,value){
  return Number((family.unit==='%'?100*value:value).toFixed(2))+family.unit;
}
export function familyStats(worn){
  const familyCounts={};
  const stats={familyCounts};
  for(const [id,family] of Object.entries(gearFamilies)){
    const pieces=worn.filter(i=>i.family===id);
    familyCounts[id]=pieces.length;
    stats[family.stat]=Math.min(family.cap,pieces.reduce((sum,i)=>sum+familyValue(family,i.level),0));
  }
  return stats;
}
export function familyStatus(id,stats){
  const f=gearFamilies[id],count=stats.familyCounts[id];
  return f.name+' '+count+'부위 · '+f.label+' '+familyAmount(f,stats[f.stat])+
    ' · '+f.technique+' ('+Math.min(2,count)+'/2) · '+f.effect;
}
export function fullChargeSeconds(hero){return 1.12*(1-(hero.drawReduction||0));}
export function bladeReach(weapon,stats){return (weapon==='greatsword'?3.1:2.5)+(stats.bladeReach||0);}
export function skillCooldownSeconds(hero,index){
  const base=index===0?3.6:6.5;
  const aspect=index===0&&hero.aspect==='split'?1.2:1;
  const reduction=Math.min(.65,Math.max(0,hero.cooldownReduction||0));
  return base*aspect*(1-reduction)*(.45+.55/(1+.25*trainingRank(hero,'tempo')));
}
