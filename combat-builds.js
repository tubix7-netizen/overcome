import {artName,artEffect,combatDiscipline,elementalTraining,trainingRank} from './arts.js';
import {horseNames} from './campaign.js';
import {selectedTechnique} from './techniques.js';

const horseArts={
  greatsword:{name:horseNames.greatsword+'의 강림',color:'#ff925f',skills:['심홍의 돌진','기마 방진'],descriptions:['말을 달려 앞길을 가르고 착지점에 불길을 일으킵니다.','기마 방진을 펼쳐 잠시 공격을 막고 주변 적을 밀어냅니다.']},
  bow:{name:horseNames.bow+'의 강림',color:'#fff0ac',skills:['백광 일제 사격','백마의 바람'],descriptions:['앞을 꿰뚫는 빛살을 두 차례 부채꼴로 쏩니다.','대시를 두 칸 충전하고 냉기 고리와 이동 속도 증가를 얻습니다.']},
  scales:{name:horseNames.scales+'의 강림',color:'#d39dff',skills:['밤의 천칭','침묵의 저울추'],descriptions:['표적 주위 세 지점에 번개를 떨어뜨립니다.','큰 중력 인장으로 적을 늦추고 중심으로 끌어당깁니다.']},
  wand:{name:horseNames.wand+'의 강림',color:'#a5f4c8',skills:['재앙의 행렬','청황의 수호'],descriptions:['앞길에 터지는 영의 봉인 셋을 놓고 공격령을 부릅니다.','보호막을 두르고 호위령 둘을 불러 장막 안에서 지원을 받습니다.']}
};
const baseCosts={sword:[24,18],greatsword:[27,22],bow:[24,16],scales:[26,20],wand:[26,21]};
const groundUtilityCosts={sword:15,greatsword:17,bow:13,scales:16,wand:17};
const elements={light:'빛',frost:'서리',fire:'불'};
const attackEffects={light:'관통하는 빛살을 추가합니다.',frost:'표적 근처의 적을 냉각합니다.',fire:'표적 근처에 지연 폭발을 일으킵니다.'};
const utilityEffects={light:'지속 시간이 늘어납니다.',frost:'베기 또는 발동 범위 안의 적을 냉각합니다.',fire:'무기 고유의 보조 효과가 더 강해집니다.'};
const disciplineNames={flow:['질주 연계','다음 걸음'],counter:['빈틈 포착','응전 태세'],script:['둘째 주문','각인 준비']};

export const horseLoadout=weapon=>horseArts[weapon];
export const baseMana=level=>70+Math.min(40,Math.max(0,(level||1)-1)*4);
export const maxMana=actor=>Math.max(1,(Number(actor.maxMana)||baseMana(1))+(Number(actor.manaCapacity)||0));
export const mountDuration=actor=>8+.8*Math.min(3,trainingRank(actor,'saddle'));

const chargeStyles={
  sword:{names:['강화 베기','넓은 베기','최대 범위 베기'],description:'모아칠수록 사거리와 베기 각도가 넓어집니다. 여러 적이 다가올 때 한꺼번에 벨 수 있습니다.'},
  greatsword:{names:['강화 베기','경직 강타','최대 경직 강타'],description:'2단계부터 정면의 보스에게 경직을 더 크게 누적합니다. 보스가 동작을 마친 뒤 정면을 노리세요.'},
  bow:{names:['강화 사격','관통 사격','다중 관통 사격'],description:'2단계부터 한 명, 3단계에서는 두 명을 더 관통합니다. 관통할 때마다 다음 표적에 주는 피해가 낮아집니다.'},
  scales:{names:['강화 사격','전도탄','전도탄 부채꼴'],description:'2단계부터 가운데 탄환에 번개가 담깁니다. 냉각된 적에게 깨뜨림을 일으키고 가까운 물웅덩이에 전기를 전합니다.'},
  wand:{names:['마력 파동','폭발 마력탄','넓은 폭발 마력탄'],description:'가볍게 누르면 가까이에 마력 파동이 퍼집니다. 2단계부터 처음 적중한 곳에서 터지는 마력탄을 날리고 영 둘을 부릅니다.'}
};
export const chargeName=(weapon,level,mounted=false)=>mounted?'기마 모아치기':chargeStyles[weapon]?.names[level-1]||'모아치기';
export const chargeDescription=weapon=>chargeStyles[weapon]?.description||null;

export function skillCost(actor,slot,technique=selectedTechnique(actor,slot)){
  const riding=actor.mounted&&horseLoadout(actor.weapon);
  const utility=slot===1&&!riding;
  const base=utility?groundUtilityCosts[actor.weapon]??groundUtilityCosts.sword:(baseCosts[actor.weapon]||baseCosts.sword)[slot];
  const training=Math.min(4,trainingRank(actor,slot===0?'first':'second'));
  const script=Math.min(3,trainingRank(actor,'discipline-script'));
  return Math.max(utility?9:12,base+(riding?(slot===1?-6:-5):technique?.manaDelta||0)-script-Math.floor(training/2));
}

export function combatLoadout(actor){
  const weapon=actor.weapon||'sword',horse=horseLoadout(weapon),riding=actor.mounted&&horse;
  const discipline=combatDiscipline(actor);
  const skillCosts=[skillCost(actor,0),skillCost(actor,1)];
  const variants=[0,1].map(slot=>{
    const name=artName(actor,slot),effect=artEffect(actor,slot);
    const {element}=elementalTraining(actor,slot);
    const detail=(slot===0?attackEffects:utilityEffects)[element];
    const modifier=disciplineNames[discipline?.id]?.[slot];
    const suffix=[elements[element],modifier].filter(Boolean).join(' · ');
    return {name:suffix?name+' · '+suffix:name,
      description:[effect,detail,discipline?.description].filter(Boolean).join(' ')};
  });
  return {artNames:riding?horse.skills:variants.map(art=>art.name),
    artDescriptions:riding?horse.descriptions:variants.map(art=>art.description),skillCosts,discipline,
    mountName:horse?.name||'기마 강림',
    mountDescription:horse?mountDuration(actor).toFixed(1)+'초 동안 기본 공격과 두 고유기가 기마 기술로 바뀝니다.':'기마 강림에는 네 말의 길에서 고른 무기와 안장이 필요합니다.'};
}
