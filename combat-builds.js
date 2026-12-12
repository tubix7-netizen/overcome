import {artName,artEffect,trainingRank} from './arts.js';
import {horseNames} from './campaign.js';
import {selectedTechnique} from './techniques.js';
import {techniqueRank} from './technique-training.js';
import {augmentRank} from './augments.js';
import {castingMage,spellForms} from './elemental-spells.js';

const horseArts={
  greatsword:{name:horseNames.greatsword+'의 강림',color:'#ff925f',skills:['심홍의 돌진','기마 방진'],descriptions:['말을 달려 앞길을 가르고 착지점에 불길을 일으킵니다.','기마 방진을 펼쳐 잠시 공격을 막고 주변 적을 밀어냅니다.']},
  bow:{name:horseNames.bow+'의 강림',color:'#fff0ac',skills:['백광 일제 사격','백마의 바람'],descriptions:['앞을 꿰뚫는 빛살을 두 차례 부채꼴로 쏩니다.','대시를 두 칸 충전하고 냉기 고리와 이동 속도 증가를 얻습니다.']},
  scales:{name:horseNames.scales+'의 강림',color:'#d39dff',skills:['밤의 천칭','침묵의 저울추'],descriptions:['표적 주위 세 지점에 번개를 떨어뜨립니다.','큰 중력 인장으로 적을 늦추고 중심으로 끌어당깁니다.']},
  wand:{name:horseNames.wand+'의 강림',color:'#a5f4c8',skills:['재앙의 행렬','청황의 수호'],descriptions:['앞길에 터지는 영의 봉인 셋을 놓고 공격령을 부릅니다.','보호막을 두르고 호위령 둘을 불러 장막 안에서 지원을 받습니다.']}
};
const mountedCosts=[14,10];

export const horseLoadout=weapon=>horseArts[weapon];
export const baseMana=level=>70+Math.min(40,Math.max(0,(level||1)-1)*4);
export const maxMana=actor=>Math.max(1,(Number(actor.maxMana)||baseMana(1))+(Number(actor.manaCapacity)||0)+12*Math.min(3,trainingRank(actor,'wellspring')));
// The ultimate rides for a few seconds, then rests on a plain cooldown.
export const mountDuration=actor=>7+Math.min(3,trainingRank(actor,'saddle'));
export const mountCooldown=actor=>40-4*Math.min(3,trainingRank(actor,'saddle'));

const chargeStyles={
  sword:{names:['강화 베기','넓은 베기','최대 범위 베기'],description:'모아칠수록 사거리와 베기 각도가 넓어집니다. 3단계는 몸 주위를 거의 한 바퀴 가릅니다.'},
  greatsword:{names:['강화 베기','대지 강타','천지 강타'],description:'기본 2·3타, 대시 공격, 모아치기를 맞히면 검기 1개를 모읍니다. 2단계 이상 모아치기는 검기 2개를 모으고 전방에 충격파를 냅니다. 공격 고유기를 다시 눌러 홍월참으로 모두 쏘세요.'},
  bow:{names:['앞차기','돌려차기','독수리 날갯짓'],description:'제자리에서 1단계는 정면, 2단계는 주위를 차 냅니다. 3단계는 반경 2.8m에 충격파를 일으켜 일반 적을 1초 기절시킵니다. 적중하면 약점 두 칸이 찹니다. 기본 화살을 같은 적에게 3초 안에 이어 맞히면 세 번째 화살이 75% 더 강하게 관통하고 1.8초 동안 공격과 이동이 빨라집니다.'},
  scales:{names:['강화 사격','저울의 추','심판의 추'],description:'2단계부터 탄환 대신 겨눈 자리에 무거운 추를 떨어뜨립니다. 추는 떨어지기 전에 주변 적을 끌어모읍니다. 3단계 추는 더 넓게 떨어지고, 맞은 적은 3초 동안 받는 피해가 25% 늘어납니다(달아 보니 부족함).'},
  wand:{names:['지휘의 지팡이','초달 · 총공격','빛나는 초달 · 총공격'],description:'기본 공격으로 겨눈 적을 지목하면 소환수들이 달려들어 25% 더 세게 칩니다. 2단계부터 빛나는 채찍(초달, 잠 13:24)이 적을 느리게 하고 총공격을 명령합니다. 소환수들이 일제히 달려들고 표적에게 주는 피해가 40% 늘어납니다. 3단계는 더 넓게 휘감고 소환수의 생명을 22% 회복하며 8초 동안 고무합니다. 진화한 완드는 총공격 때 빛의 기둥과 추가 회복을 일으킵니다(6초마다).'}
};
export const chargeName=(weapon,level,mounted=false)=>mounted?'기마 모아치기':chargeStyles[weapon]?.names[level-1]||'모아치기';
export const chargeDescription=weapon=>chargeStyles[weapon]?.description||null;

export function skillCost(actor,slot,technique=selectedTechnique(actor,slot)){
  if(castingMage(actor))return spellForms[actor.spells[slot]?.form]?.cost??0;
  if(actor.mounted&&horseLoadout(actor.weapon))return mountedCosts[slot]??12;
  const training=techniqueRank(actor,slot);
  const siphon=slot===0&&augmentRank(actor,'siphon-art')>=3?.7:1;
  return Math.max(6,Math.round(((technique?.cost??(slot?14:22))-Math.floor(training/2))*siphon));
}

export function combatLoadout(actor){
  const weapon=actor.weapon||'sword',horse=horseLoadout(weapon),riding=actor.mounted&&horse;
  const slots=castingMage(actor)?[0,1,2]:[0,1];
  const skillCosts=slots.map(slot=>skillCost(actor,slot));
  const variants=slots.map(slot=>({name:artName(actor,slot),description:artEffect(actor,slot)}));
  return {artNames:riding?horse.skills:variants.map(art=>art.name),
    artDescriptions:riding?horse.descriptions:variants.map(art=>art.description),skillCosts,discipline:null,
    mountName:horse?.name||'기마 강림',
    mountDescription:horse?mountDuration(actor).toFixed(0)+'초 동안 기본 공격과 두 고유기가 기마 기술로 바뀝니다. 끝나면 '+mountCooldown(actor)+'초 뒤 다시 쓸 수 있습니다.':'기마 강림에는 네 말의 길에서 고른 무기와 안장이 필요합니다.'};
}
