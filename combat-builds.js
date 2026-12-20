import {artName,artEffect,trainingRank,rideSeconds,restSeconds} from './arts.js';
import {hasSpells} from './spellbook.js';
import {horseNames} from './campaign.js';
import {selectedTechnique} from './techniques.js';
import {techniqueRank} from './technique-training.js';
import {augmentRank} from './augments.js';

const horseArts={
  sword:{finale:'은빛 십자섬',finishEffect:'적 뒤로 순간이동해 세 차례 교차해 벱니다.',name:'은빛 말의 강림',color:'#90eaff',skills:['섬광 연참','귀환의 빛'],descriptions:['11m 안의 적에게 순간이동해 베고, 착지한 자리에서 두 번 더 교차해 벱니다.','직전 순간이동의 출발점으로 돌아가 1초 동안 피해를 막습니다. 돌아갈 수 없으면 뒤로 물러납니다.']},
  greatsword:{finale:'심홍 대분화',finishEffect:'주변을 강타한 뒤 여섯 방향으로 불길을 터뜨립니다.',name:horseNames.greatsword+'의 강림',color:'#ff925f',skills:['심홍의 돌진','기마 방진'],descriptions:['말을 달려 앞길을 가르고 착지점에 불길을 일으킵니다.','기마 방진을 펼쳐 잠시 공격을 막고 주변 적을 밀어냅니다.']},
  bow:{finale:'백광의 폭우',finishEffect:'적을 추적하는 관통 화살을 다섯 발씩 세 차례 퍼붓습니다.',name:horseNames.bow+'의 강림',color:'#fff0ac',skills:['백광 일제 사격','백마의 바람'],descriptions:['두 차례 쏜 화살이 적을 나눠 추적합니다. 표적을 잃으면 다른 적을 찾아갑니다.','대시를 두 칸 충전하고 냉기 고리와 이동 속도 증가를 얻습니다.']},
  scales:{finale:'별의 심판',finishEffect:'적을 한곳에 끌어모아 별을 두 번 떨어뜨립니다.',name:horseNames.scales+'의 강림',color:'#d39dff',skills:['밤의 천칭','침묵의 저울추'],descriptions:['표적 주위 세 지점에 번개를 떨어뜨립니다.','큰 중력 인장으로 적을 늦추고 중심으로 끌어당깁니다.']},
  wand:{finale:'생명의 합창',finishEffect:'소환수의 생명을 회복하고 영혼을 모아 폭발시킵니다.',name:horseNames.wand+'의 강림',color:'#a5f4c8',skills:['재앙의 행렬','청황의 수호'],descriptions:['앞길에 터지는 영의 봉인 셋을 놓고 공격령을 부릅니다.','보호막을 두르고 호위령 둘을 불러 장막 안에서 지원을 받습니다.']}
};
const mountedCosts=[14,10];
export const ridingStyle={
  sword:'8m 안의 적 뒤로 순간이동해 베기',
  greatsword:'벤 방향으로 6m 화염 균열',
  bow:'이동 방향과 무관하게 적을 추적하는 화살',
  scales:'탄환이 적중하면 주변을 끌어당겨 별 낙하',
  wand:'전원 상위 형상 · 공격 시 관통 빛살 합주'
};

export const horseLoadout=weapon=>horseArts[weapon];
export const hopeHealth=maxHp=>Math.max(1,Math.ceil(maxHp*.8));
export const baseMana=()=>70;
export const maxMana=actor=>Math.max(1,(Number(actor.maxMana)||baseMana(1))+(Number(actor.manaCapacity)||0)+12*Math.min(3,trainingRank(actor,'wellspring')));
export const mountDuration=actor=>rideSeconds(trainingRank(actor,'saddle'));
export const mountCooldown=actor=>restSeconds(trainingRank(actor,'saddle'));

const chargeStyles={
  sword:{names:['강화 베기','넓은 베기','최대 범위 베기'],description:'검에 불꽃을 두른 동안에도 모을수록 사거리와 베는 각도가 넓어집니다. 3단계는 몸 주위를 거의 한 바퀴 가릅니다. 공격 고유기를 끝까지 수련하면 기술마다 다른 마무리가 붙습니다.'},
  greatsword:{names:['강화 베기','대지 강타','천지 강타'],description:'빈틈이 열린 적을 평타 3타로 직접 베면 피해가 25% 더 늘어납니다. 평타를 맞힐 때마다 검기를 하나씩 모읍니다(최대 3개). 2단계 이상 모아치기로 충격파를 터뜨리며 모은 검기를 모두 날립니다. 셋을 모아 날리면 위력이 오르고 0.65초간 보호받습니다. 3단계는 검기가 더 멀리 닿습니다. 고유기 두 번째 베기 도중 공격을 꾹 누르면 곧바로 모아치기를 준비합니다.'},
  bow:{names:['시위 튕기기','깃바람','독수리의 포효'],description:'1단계는 앞에, 2·3단계는 주위에 약한 충격파를 냅니다. 기승 중에도 화살 없이 충격파만 냅니다. 단계별로 35%·55%·75% 확률로 일반 적을 밀어냅니다. 3단계는 깃 둘을 새깁니다. 기본 사격은 깃 하나, 대시 직후 첫 사격은 둘을 새깁니다. 평타로 깃을 터뜨리면 주변 적 둘에게도 피해를 줍니다. 3초 안에 셋을 모으면 피해가 최대 125% 늘고 1.3초간 속사가 빨라지고 받는 피해가 18% 줄어듭니다.'},
  scales:{names:['강화 사격','저울의 추','심판의 추'],description:'2단계부터 탄환 대신 겨눈 자리에 무거운 추를 떨어뜨립니다. 추가 주변 적을 끌어모읍니다. 주문을 쓴 뒤 4초 안에 추를 떨구면 그 주문의 속성 효과도 한 번 옮깁니다. 3단계 추는 더 넓게 떨어지고, 맞은 적은 3초 동안 받는 피해가 25% 늘어납니다(달아 보니 부족함).'},
  wand:{names:['지휘의 지팡이','초달 · 총공격','빛나는 초달 · 총공격'],description:'소환술사의 지팡이는 가까이에서 휘둘러 치며, 맞히거나 겨눈 적을 가리켜 지휘합니다. 지휘받은 적에게 소환수가 몰려가고 25% 더 세게 칩니다. 2단계 이상 모아치기로 총공격을 명령하면 곁의 전투 소환수가 한꺼번에 그 적을 치고, 지휘 보너스가 40%로 늘어납니다. 2단계는 지팡이가 빛나는 채찍(초달, 잠 13:24)이 되어 앞을 길게 휘감습니다. 맞은 적은 4초 동안 느려지고 소환수에게 받는 피해가 지휘 보너스에 더해 25% 늘어납니다. 역량 3 이하인 소환수가 6m 안에 있을 때 초달을 맞히면 0.5초간 보호받습니다(3초마다 한 번). 곁의 소환수는 고무되어 더 빠르고 세게 싸웁니다. 3단계는 더 길고 넓게 휘감고, 소환수가 3초 더 머뭅니다.'}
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
  const slots=!riding&&hasSpells(actor)?[0,1,2]:[0,1];
  const skillCosts=slots.map(i=>skillCost(actor,i));
  const variants=slots.map(slot=>({name:artName(actor,slot),description:artEffect(actor,slot)}));
  return {artNames:riding?horse.skills:variants.map(art=>art.name),
    artDescriptions:riding?horse.descriptions:variants.map(art=>art.description),skillCosts,discipline:null,
    mountName:horse?.name||'기마 강림',
    mountDescription:horse?mountDuration(actor).toFixed(0)+'초 · '+ridingStyle[weapon]+'. 두 기술도 기마 전용으로 바뀝니다. 시간 안에 말 버튼이나 B를 다시 누르면 마무리 기술을 쓰고 내립니다. '+horse.finale+' · '+horse.finishEffect+' 하마 후 '+mountCooldown(actor)+'초 뒤 다시 쓸 수 있습니다.':'기마 강림에는 네 말의 길에서 고른 무기와 안장이 필요합니다.'};
}
