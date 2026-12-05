import {artName,artEffect,trainingRank} from './arts.js';
import {horseNames} from './campaign.js';
import {selectedTechnique} from './techniques.js';
import {techniqueRank} from './technique-training.js';
import {augmentRank} from './augments.js';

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
  greatsword:{names:['강화 베기','대지 강타','천지 강타'],description:'2단계부터 내려친 자리 앞에서 충격파가 터져 적을 밀어내고 경직을 쌓습니다. 3단계 충격파는 더 넓고 강합니다.'},
  bow:{names:['강화 사격','관통 사격','빛의 세 화살'],description:'2단계부터 화살이 적을 꿰뚫습니다. 3단계는 꿰뚫는 빛의 화살 세 발을 한꺼번에 쏩니다.'},
  scales:{names:['강화 사격','전도탄','연쇄 전도탄'],description:'2단계부터 가운데 탄환에 번개가 담깁니다. 3단계 탄환은 맞은 적에게서 주변 적 셋에게 번개가 건너갑니다.'},
  wand:{names:['영혼 파동','영혼 구슬','큰 영혼 구슬'],description:'가볍게 누르면 가까이에 영혼 파동이 퍼집니다. 2단계부터 천천히 나아가며 닿는 적을 계속 할퀴는 영혼 구슬을 보냅니다. 3단계 구슬은 끝에서 공격령 둘로 흩어집니다.'}
};
export const chargeName=(weapon,level,mounted=false)=>mounted?'기마 모아치기':chargeStyles[weapon]?.names[level-1]||'모아치기';
export const chargeDescription=weapon=>chargeStyles[weapon]?.description||null;

export function skillCost(actor,slot,technique=selectedTechnique(actor,slot)){
  if(actor.mounted&&horseLoadout(actor.weapon))return mountedCosts[slot]??12;
  const training=techniqueRank(actor,slot);
  const siphon=slot===0&&augmentRank(actor,'siphon-art')>=3?.7:1;
  return Math.max(6,Math.round(((technique?.cost??(slot?14:22))-Math.floor(training/2))*siphon));
}

export function combatLoadout(actor){
  const weapon=actor.weapon||'sword',horse=horseLoadout(weapon),riding=actor.mounted&&horse;
  const skillCosts=[skillCost(actor,0),skillCost(actor,1)];
  const variants=[0,1].map(slot=>({name:artName(actor,slot),description:artEffect(actor,slot)}));
  return {artNames:riding?horse.skills:variants.map(art=>art.name),
    artDescriptions:riding?horse.descriptions:variants.map(art=>art.description),skillCosts,discipline:null,
    mountName:horse?.name||'기마 강림',
    mountDescription:horse?mountDuration(actor).toFixed(0)+'초 동안 기본 공격과 두 고유기가 기마 기술로 바뀝니다. 끝나면 '+mountCooldown(actor)+'초 뒤 다시 쓸 수 있습니다.':'기마 강림에는 네 말의 길에서 고른 무기와 안장이 필요합니다.'};
}
