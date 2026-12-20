// Each family supports one play style. Gear survives choosing a different weapon.
import {trainingRank} from './arts.js';
import {selectedTechnique} from './techniques.js';

export const maxGearLevel=5;
export const wardSeconds=.4, wardRecovery=3, cadenceRadius=2.4;
export const scoutRecovery=3;
const lifeStealLimit=.008,lifeStealRate=.15;
export const lifeStealReserve=3;
export function lifeStealPerSecond(maxHp,lifeSteal){
  return maxHp*Math.min(lifeStealLimit,lifeSteal*lifeStealRate);
}
export const lifeStealNote='흡혈 1%마다 최대 생명의 '+lifeStealRate+'%/초까지 회복 · 최대 '+lifeStealLimit*100+'%/초, '+lifeStealReserve+'초분 비축';
export const gearFamilies={
  watchman:{
    name:'성문지기', stat:'bladeReach', label:'검·큰 칼 추가 사거리', unit:'m', base:.32, step:.06, cap:1.4,
    weapons:['sword','greatsword'], techniqueWeapons:['sword','greatsword'],
    technique:'성벽', effect:'검·큰 칼 모아치기가 닿으면 '+wardSeconds+'초 보호막 (재발동 '+wardRecovery+'초)',
    fullEffect:'성벽이 열릴 때 주변 2.2m에 충격파',
    primary:'finisher', pool:['dr','hp','finisher','rushSpeed','ls','aspd'],
    legends:['jaw','watch','kiln','brazier']
  },
  scout:{
    name:'척후병', stat:'drawReduction', label:'모아치기 준비 시간 감소', unit:'%', base:.08, step:.012, cap:.32,
    techniqueWeapons:['bow','scales'], technique:'꿰뚫기', effect:'활·저울의 무기 사격이 적 한 명을 더 관통',
    fullEffect:'3단계 모아치기가 적을 1.2초 노출 (보스별 재발동 '+scoutRecovery+'초)',
    primary:'aspd', pool:['aspd','spd','crit','finisher','critDmg','gold'],
    legends:['reed','star','flint','balm']
  },
  cantor:{
    name:'성가대', stat:'skillRefund', label:'시전 시 반대 고유기 대기 단축', unit:'초', base:.36, step:.07, cap:1.4,
    technique:'겨울 성가', effect:'둘째 고유기를 쓰면 자신의 '+cadenceRadius+'m 안에 냉각 고리',
    fullEffect:'모든 고유기 시전 시 1.4배 넓은 냉각 고리',
    primary:'cdr', pool:['cdr','nova','skill','frostStrike','hp','spd'],
    legends:['hail','psalm','spirit','mantle']
  },
  warder:{
    name:'방패지기', stat:'poisePower', label:'보스 경직 누적', unit:'%', base:.10, step:.018, cap:.65, pairBonus:.16,
    technique:'방패 부수기', effect:'보스에게 주는 경직 누적이 16%p 더 증가',
    fullEffect:'경직된 적에게 주는 피해 +15%',
    primary:'poisePower', pool:['poisePower','dr','hp','finisher','ls','critDmg','manaCapacity'],
    legends:['jaw','watch','balm','star']
  },
  kindler:{
    name:'등불지기', stat:'manaRegen', label:'초당 추가 마나 회복', unit:'/초', base:.55, step:.12, cap:4.5, pairBonus:1.10,
    technique:'꺼지지 않는 불씨', effect:'초당 마나를 1.1 더 회복',
    fullEffect:'시전 직전 마나가 절반 이상이면 고유기 피해 +15%',
    primary:'manaCapacity', pool:['manaCapacity','manaRegen','skill','cdr','nova','frostStrike','crit'],
    legends:['brazier','kiln','mantle','spirit']
  },
  wayfarer:{
    name:'길잡이', stat:'evadeSkill', label:'정확한 회피·반격 후 고유기 피해', unit:'%', base:.075, step:.018, cap:.55, pairBonus:.13,
    technique:'반격의 걸음', effect:'정확한 회피·반격 뒤 2.3초 안에 쓰는 다음 공격 고유기나 피해를 주는 유틸기의 위력이 13%p 더 증가',
    fullEffect:'완벽 회피 시 대시 1회 충전 (재발동 3초)',
    primary:'evadeSkill', pool:['evadeSkill','spd','rushSpeed','crit','critDmg','skill','manaRegen'],
    legends:['reed','flint','hail','psalm']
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
    stats[family.stat]=Math.min(family.cap,pieces.reduce((sum,i)=>sum+familyValue(family,i.level),0)+
      (pieces.length>=2?(family.pairBonus||0):0));
  }
  return stats;
}
// Two pieces open the family technique; four pieces commit to it with a stronger behavior.
export const familyFullPieces=4;
export function familyStatus(id,stats){
  const f=gearFamilies[id],count=stats.familyCounts[id];
  return f.name+' '+count+'부위 · '+f.label+' '+familyAmount(f,stats[f.stat])+
    ' · '+f.technique+' ('+Math.min(2,count)+'/2) · '+f.effect+
    ' · 4부위 ('+Math.min(familyFullPieces,count)+'/'+familyFullPieces+') · '+f.fullEffect;
}
export function fullChargeSeconds(hero){return .98*(1-(hero.drawReduction||0));}
export function bladeReach(weapon,stats){return (weapon==='greatsword'?3.1:2.5)+(stats.bladeReach||0);}
export function skillCooldownSeconds(hero,index,technique=selectedTechnique(hero,index)){
  const base=hero.mounted?(index===0?2.4:4.2):technique?.cooldown??(index===0?4.5:9);
  const aspect=index===0&&hero.aspect==='split'&&!hero.mounted?1.2:1;
  const reduction=Math.min(.6,Math.max(0,hero.cooldownReduction||0));
  const tempo=1-.10*Math.min(3,trainingRank(hero,'tempo'));
  return base*aspect*(1-reduction)*tempo;
}
