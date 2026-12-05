import {majorGraceCards,graceLink} from './major-graces.js';
import {churchBlessings} from './campaign.js';
import {selectedTechnique} from './techniques.js';
import {isTechniqueTraining,techniqueTraining,techniqueTrainingPreview} from './technique-training.js';
import {isTechniqueFormPath,isTechniqueRefinementPath,techniqueForms,techniqueFormOwned,techniqueRefinementCard} from './technique-forms.js';
import {isUtilityMechanicPath,utilityMechanicCard} from './utility-mechanics.js';

// Each weapon shares attack ranks within its attack slot and utility ranks within its utility slot.
export const arts={
  sword:{
    names:['빛살 참격','에덴의 화염검'],
    icons:['M3 18 18 4l3-1-1 4L6 20m-2-7 6 6M3 8l7-5','M4 20 17 7l4-4-2 7L8 21m-2-7 5 5m-7 3 3-3M14 5l1-3m6 13 2-2'],
    effects:['정면을 넓게 가르는 검기를 빠르게 날립니다. 수련하면 더 멀리 날아갑니다.','켜는 순간 잠깐 보호받고, 기본 10초 동안 검의 범위가 32% 넓어집니다. 평타와 1·2단계 모아치기는 불을 붙인 평타로 처리합니다. 불꽃을 두른 공격 고유기로 적을 맞히면 다음 평타에 검기가 따라옵니다. 3단계 화염베기는 남은 시간을 소모합니다. 서리 각인은 얼음검으로 바뀝니다.'],
  },
  greatsword:{
    names:['열화 단층','광야의 불기둥'], evolved:['철장의 균열','밤을 밝히는 불기둥'],
    icons:['M3 20h6l3-6-2-2 5-9-1 7 4 1-5 9h8','M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 14l3-7 3 7-3 3z'],
    effects:['발앞부터 먼 곳까지 세 곳을 빠르게 터뜨립니다. 마지막 균열이 더 강하고 보스 경직을 더 쌓습니다.','가까운 적을 불꽃으로 치고 짧게 피해를 막습니다. 3.6초 안에 2단계 이상 모아치기로 전방에 불기둥을 내며, 피해를 한 번 막아내면 불기둥이 더 넓고 강해집니다.'],
    evolution:'균열이 양옆으로 갈라지고 보루가 더 오래 유지되며 냉각을 해제합니다.',
  },
  bow:{
    names:['소나기 화살','독수리의 날개'], evolved:['백석의 부채살','솟아오르는 날개'],
    icons:['M4 20 20 4m-5 0h5v5M4 17l6-13M6 4h4l1 4M7 20l13-6m-4-1 4 1v4','M3 8h11c4 0 4-5 1-5M2 12h17c4 0 4 5 1 5M4 16h8c4 0 4 5 1 5'],
    effects:['물을 머금은 화살을 부채꼴로 쏩니다. 가운데 화살은 더 빠르고 강합니다. 수련하면 양 끝에 화살이 추가됩니다.','대시 한 칸을 충전하고 잠시 이동이 빨라집니다. 첫 명중 화살은 적을 한 명 더 관통합니다.'],
    evolution:'부채꼴 양끝에 화살이 추가됩니다. 독수리의 날개를 쓰면 더 빠르게 이동하며 효과도 오래 지속됩니다.',
  },
  scales:{
    names:['심판의 사슬','선지자의 다림줄'], evolved:['새벽별의 사슬','두 겹의 다림줄'],
    icons:['M9 12l-2 2a3 3 0 0 0 4 4l3-3a3 3 0 0 0 0-4M15 12l2-2a3 3 0 0 0-4-4l-3 3a3 3 0 0 0 0 4M4 4l3 3m10 10 3 3','M12 3v18m-5 0h10M4 7h16M6 7l-4 7h8L6 7m12 0-4 7h8l-4-7'],
    effects:['번개가 가까운 적 사이를 건너며 감전을 일으킵니다. 한 적에게만 맞으면 길이 열려 있는 동안 그 적에게 한 번 더 벼락이 떨어집니다.','인장을 펼쳐 안의 적을 늦춥니다. 가까운 표적이 있으면 즉시 측량 표식을 남기고, 공격 고유기를 쓰면 장 안의 표식에 벼락이 떨어집니다.'],
    evolution:'번개가 더 많은 적을 건너고 인장이 더 넓고 오래 유지됩니다.',
  },
  wand:{
    names:['영의 부름','광야의 구름기둥'], evolved:['광야의 호위','머무르는 구름기둥'],
    icons:['M4 19c0-4 1-8 5-10-1 4 2 4 2 7 0 3-4 4-7 3z M13 14c0-4 1-9 5-12-1 4 3 5 3 8 0 3-4 5-8 4z','M12 2l8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M12 7v9m-4-4h8'],
    effects:['영 둘을 불러 가까운 적에게 빠르게 첫 탄환을 쏩니다. 수련하면 영이 더 자주 공격합니다.','시전 직후 잠깐 공격을 막고 발밑에 장막을 엽니다. 장막 안에서는 받는 피해가 줄고 영이 더 오래 머물며 빠르게 사격합니다.'],
    evolution:'호위령 셋을 부르고 수호진은 더 넓게 펼쳐집니다. 수호진 안에서는 피해 감소와 영의 공격속도가 더 높습니다.',
  }
};
export const utilityMotifs={
  sword:['창세기 3:24','에덴 동쪽에서 생명나무로 가는 길을 지키는 회전하는 화염검.'],
  greatsword:['출애굽기 13:21','백성 앞에서 밤길을 밝히던 불기둥.'],
  bow:['이사야 40:31','새 힘을 얻어 독수리처럼 날개 치며 올라가는 모습.'],
  scales:['아모스 7:7–8','성벽 곁에서 선지자가 본 다림줄.'],
  wand:['출애굽기 13:21','낮의 광야 길에서 백성을 인도하던 구름기둥.']
};
export function artNames(weapon,evolved){
  const art=arts[weapon]||arts.sword;
  return evolved&&art.evolved?art.evolved:art.names;
}
export function artName(run,slot,technique=selectedTechnique(run,slot)){
  return technique?.name||artNames(run.weapon,run.evolved)[slot];
}
export function artEffect(run,slot,technique=selectedTechnique(run,slot)){
  return technique?.description||(arts[run.weapon]||arts.sword).effects[slot];
}
export const artPaths=['first','second','tempo'];
export const maxSaddleRank=3;
export function artUnlocked(run,index){
  return run.artUnlocks==null||run.artUnlocks[artPaths[index]]===true;
}
const aspects={
  sword:['순례검','쌍월검','호위검'],
  greatsword:['붉은 대검','갈라진 칼등','철장의 수비'],
  scales:['검은 저울','쌍접시','성문의 저울'],
  wand:['청황 지팡이','갈림가지','목자의 울타리'],
  bow:['흰 활','쌍현궁','성벽의 활']
};
export function weaponAspects(state){
  const names=aspects[state.run.weapon]||aspects.sword,blessings=churchBlessings(state).length;
  return [
    {id:'origin',name:names[0],need:0,description:'무기 고유의 위력과 재사용 시간'},
    {id:'split',name:names[1],need:2,description:'첫 고유기에 부채꼴 투사체 2발 추가 · 해당 기술의 재사용 시간 +20%'},
    {id:'bastion',name:names[2],need:4,description:'보조 고유기를 쓰면 0.8초 보호막을 펼칩니다.'}
  ].map(a=>({...a,unlocked:blessings>=a.need}));
}
export function chooseAspect(state,id){
  const run=state.run,option=weaponAspects(state).find(a=>a.id===id);
  if(!option?.unlocked||run.phase!=='hub'||run.map)return false;
  run.aspects={...run.aspects,[run.weapon]:id};return true;
}
export function trainingRank(run,path){
  const value=run.artTraining?.[path];
  return Number.isSafeInteger(value)&&value>0?value:0;
}
export const disciplines={
  flow:{name:'바람걸음',target:'basic',icon:'dash',summary:'대시 적중 후 마나 회복과 충격파',description:'대시 공격을 맞히면 마나를 회복하고 다음 공격 고유기가 발자국을 따라 터집니다. 유틸기 뒤 기본 공격도 마나를 더 채웁니다.'},
  counter:{name:'틈새 읽기',target:'basic',icon:'focus',summary:'되받아치기·모아치기 후 반격 강화',description:'되받아치기와 2단계 이상 모아치기가 마나와 기마 게이지를 채웁니다. 그 직후 공격 고유기가 충격을 더하고, 유틸기는 시전 후 잠시 보호합니다.'},
  script:{name:'두루마리의 불',target:'shared',icon:'fire',summary:'유틸기 다음에 속성 주문 연계',description:'유틸기 뒤 공격 고유기를 쓰면 선택한 공격 속성에 따라 한 번 더 변형됩니다. 두 각인의 속성이 같으면 변형이 강해집니다.'}
};
export function combatDiscipline(run){
  const id=Object.keys(disciplines).find(key=>trainingRank(run,'discipline-'+key));
  return id?{id,rank:Math.min(3,trainingRank(run,'discipline-'+id)),...disciplines[id]}:null;
}
const elementNames={light:'빛',frost:'서리',fire:'불'};
export function elementCardName(weapon,evolved,slot,element,run={weapon,evolved}){
  return artName(run,slot)+' · '+elementNames[element];
}
export const maxElementRank=5;
export function elementalTraining(run,slot){
  const path=artPaths[slot];
  let element=null,rank=0;
  for(const key of Object.keys(elementNames)){
    const level=Math.min(maxElementRank,trainingRank(run,path+'-'+key));
    if(level>rank){element=key;rank=level}
  }
  return {element,rank};
}
export function applyTrainingCard(run,card){
  if(card.unlock){
    run.artUnlocks={...run.artUnlocks,[card.target]:true};
    return;
  }
  const next={...run.artTraining};
  if(card.path.startsWith('discipline-'))for(const key of Object.keys(disciplines))delete next['discipline-'+key];
  const match=/^(first|second)-(light|frost|fire)$/.exec(card.path);
  if(match)for(const key of Object.keys(elementNames))delete next[match[1]+'-'+key];
  next[card.path]=card.rank;
  run.artTraining=next;
}
export function firstElementEffects(element,rank){
  const growth=rank-1;
  switch(element){
    case 'light': return {pierce:rank+1,range:12+.45*growth,width:.42+.03*growth};
    case 'frost': return {radius:2.3+.28*growth,chillRank:rank+1};
    case 'fire': return {radius:2.6+.20*growth,power:.70+.06*growth,followUp:rank>=3?.34+.05*(rank-3):0};
    default: return {};
  }
}
export function secondElementEffects(element,rank,weapon){
  const has=(key)=>element===key?rank:0,light=has('light'),fire=has('fire'),frost=has('frost');
  return {fire,frost,extraDuration:.36*light,lightWard:light>=4&&weapon!=='greatsword'?.65:0,
    frostRadius:.28*Math.max(0,frost-1),bladeChill:.35*Math.max(0,frost-1),
    fireEffect:({sword:.07,greatsword:.16,bow:.045,wand:.055,scales:.035}[weapon]||0)*fire,fireRadius:.16*fire};
}
export function utilityRadius(weapon,rank,evolved,extra=0){
  if(weapon==='wand')return 2.9+.22*rank+(evolved?.75:0)+extra;
  if(weapon==='scales')return 2.95+.28*rank+(evolved?.65:0)+extra;
  return 2.3;
}
export const arrowPierce=rank=>Math.min(5,rank);
export const arrowBranches=rank=>rank>=3?3:rank>0?2:0;
export const sideShots=rank=>rank>=3?4:rank>0?2:0;
export const swordArtPierce=rank=>rank>=3?1:0;
const decks={
  sword:[
    ['쌍월','검기 양옆으로 작은 초승달 두 개가 날아갑니다.'],
    ['뜨거운 칼날','에덴의 화염검을 소모하는 3단계 마무리 베기의 위력이 높아집니다.'],
    ['잿빛 칼끝','검기가 적중한 자리에 불꽃이 솟습니다.'],
    ['서리 칼날','검에 냉기를 두릅니다. 베기에 맞은 적은 잠시 느려집니다.'],
    ['별의 칼집','검기를 날리면 조준한 자리에 별이 떨어집니다.']],
  bow:[
    ['실바늘 관통','기본 화살과 소나기 화살이 적을 꿰뚫고 다음 적에게 날아갑니다.'],
    ['갈래깃','화살이 처음 적중하면 그 자리에서 두 갈래로 갈라집니다.'],
    ['불씨촉','화살이 꽂힌 곳에 작은 불기둥이 솟습니다.'],
    ['겨울 바람','독수리의 날개를 펼치면 가까운 적을 냉각합니다.'],
    ['북극성 길잡이','독수리의 날개로 얻은 이동 속도 증가 효과가 더 오래 지속됩니다.']],
  greatsword:[
    ['측면 균열','단층 양옆에 짧은 균열이 벌어집니다.'],
    ['꺾이지 않는 보루','광야의 불기둥이 더 오래 보호해 줍니다.'],
    ['불티 파편','단층을 열면 부채꼴로 불티 세 개가 튑니다.'],
    ['겨울 성벽','보루를 펼칠 때 주변 적을 냉각합니다.'],
    ['낙성 망치','단층을 열면 조준한 자리에 별이 떨어집니다.']],
  scales:[
    ['양극','사슬을 펼칠 때 양쪽으로 전격탄이 뻗습니다.'],
    ['무거운 저울추','선지자의 다림줄 안에서 적이 더 느려집니다.'],
    ['잔류 전하','사슬의 마지막 표적에 지연 폭발이 남습니다.'],
    ['서리 저울추','선지자의 다림줄을 펼칠 때 그 안의 적을 냉각합니다.'],
    ['삼중 천칭','선지자의 다림줄이 더 오래 유지됩니다.']],
  wand:[
    ['쌍등불','영을 부를 때 좌우로 영혼불을 발사합니다.'],
    ['영의 메아리','장막 안에 있는 영이 더 자주 공격합니다.'],
    ['영의 불씨','영의 탄환이 적중한 자리에 불씨가 터집니다.'],
    ['한기 장막','장막을 펼칠 때 그 안의 적을 냉각합니다.'],
    ['별의 인도','영을 부르면 조준한 자리에 별이 떨어집니다.']]
};
export function inscriptionSlot(weapon,seat){
  if(seat===3)return 1;
  if(seat===4)return weapon==='bow'||weapon==='scales'?1:0;
  return seat===1&&weapon!=='bow'?1:0;
}
export function inscriptionPower(run,slot){
  let ranks=0;
  for(let seat=0;seat<5;seat++)
    if(inscriptionSlot(run.weapon,seat)===slot)ranks+=trainingRank(run,'rune'+seat);
  return 1+.10*ranks;
}
const pairs={
  crossfire:{paths:['rune0','rune2'],name:'교차 포화',effect:'첫 번째 고유기에 폭발하는 불씨탄 3발이 추가됩니다.'},
  shatter:{paths:['rune1','rune3'],name:'쇄빙',effect:'냉각된 적을 무기로 맞히면 냉각을 소모해 주변에 추가 피해를 줍니다. 불이나 번개가 반응하면 그 속성 효과가 먼저 발동합니다.'},
  comet:{paths:['focus','rune4'],name:'유성우',effect:'풀차지를 놓으면 조준한 적 주위에 별 3개가 떨어집니다.'}
};
export function hasPair(run,id){
  return pairs[id].paths.every(path=>trainingRank(run,path)>0);
}
const unions=[
  ['aurora','rune0','peace','새벽 합창','첫 고유기의 추가 탄환이 적을 관통합니다.'],
  ['haven','rune1','faith','피난처','둘째 고유기 사용 시 짧은 보호막을 얻습니다.'],
  ['brand','rune2','joy','살아 있는 불씨','치명타를 맞은 자리에 불씨가 남습니다.'],
  ['still','rune3','patience','고요한 물가','대시가 끝난 뒤 주변 적을 냉각합니다.'],
  ['crown','rune4','love','빛의 관','두 번째 고유기를 쓸 때 목표 주위에 별 두 개가 떨어집니다.']
];
export const awakeningFruits=['peace','love','joy','patience','faith'];
const fruitNames=['화평','사랑','희락','오래 참음','충성'];
const awakeningEffects=['부채꼴 빛살 여섯 발','추가 지연 충격파','세 갈래 폭발탄','','세 지점에 별 낙하'];
function awakeningText(weapon,seat){
  if(seat===3)return weapon==='sword'?'냉각이 더 오래 유지됩니다.':'더 넓게 냉각합니다.';
  if((seat===1||seat===4)&&inscriptionSlot(weapon,seat)===1)return '보조 효과가 더 오래 유지됩니다.';
  return awakeningEffects[seat];
}
const targetLabels={basic:'기본 공격',first:'공격 고유기',second:'유틸기',shared:'공통'};
const shown=(n,unit)=>Number(n.toFixed(2))+unit;
const unionForecasts={
  aurora:['first','추가 빛살 관통','pierce','최대 4명'],
  haven:['second','유틸기 시전 보호막','shield','0.68초'],
  brand:['basic','치명타 불씨','fire','불씨 발동'],
  still:['shared','대시 후 냉각','frost','반경 2.3m'],
  crown:['second','목표 위 별 낙하','burst','2발']
};
export function isWeaponTraining(path){
  const target=Object.hasOwn(unionForecasts,path)?unionForecasts[path][0]:null;
  return isTechniqueTraining(path)||isTechniqueFormPath(path)||isTechniqueRefinementPath(path)||isUtilityMechanicPath(path)||
    /^(?:rune[0-4]|(?:first|second)(?:-light|-frost|-fire)?)$/.test(path)||target==='first'||target==='second';
}
function forecast(target,behavior,behaviorIcon,before,after,targetLabel=targetLabels[target]){
  return {target,targetLabel,behavior,behaviorIcon,before,after};
}
export function nextArtUnlock(run){
  const utilityReady=run.weapon!=='sword'&&(run.level>=3||run.clearedChurches?.length>0);
  const index=!artUnlocked(run,0)?0:utilityReady&&!artUnlocked(run,1)?1:-1;
  return index<0?null:artUnlockCard(run,index);
}
export function artUnlockCard(run,index){
  const target=artPaths[index],weapon=run.weapon||'sword';
  return {path:'unlock-'+target,unlock:true,rank:1,maxRank:1,
    name:artNames(weapon,run.evolved)[index]+' 봉인 해제',description:(arts[weapon]||arts.sword).effects[index],
    ...forecast(target,'사용 가능','unlock','봉인','해제')};
}
function rankForecast(run,path,next){
  const prior=trainingRank(run,path);
  if(path==='focus')return forecast('basic','모아치기 위력','focus','+'+prior*20+'%','+'+next*20+'%','모아치기');
  if(path==='saddle')return forecast('shared','기마 강림 지속','saddle',shown(8+prior*.8,'초'),shown(8+next*.8,'초'));
  const cooldown=rank=>shown(.45+.55/(1+.25*rank),'배');
  return forecast('shared','두 고유기 재사용','tempo',cooldown(prior),cooldown(next));
}
function runeForecast(run,seat,next){
  const weapon=run.weapon||'sword',prior=trainingRank(run,'rune'+seat),slot=inscriptionSlot(weapon,seat);
  if(weapon==='bow'&&seat===0)
    return forecast('first','화살 명중 한도','pierce',arrowPierce(prior)+1+'명',arrowPierce(next)+1+'명','기본 공격 · 공격 고유기');
  if(weapon==='bow'&&seat===1){
    const split=rank=>rank?arrowBranches(rank)+'발 · '+(43+9*rank)+'%':'미적용';
    return forecast('first','분열 화살 수 · 위력','split',split(prior),split(next),'기본 공격 · 공격 고유기');
  }
  if(seat===0&&['sword','wand','scales'].includes(weapon)){
    const sides=rank=>rank?sideShots(rank)+'발 · '+(43+10*rank)+'%':'미적용';
    return forecast('first','추가 탄환 수 · 위력','split',sides(prior),sides(next));
  }
  if(seat===3){
    const chill=rank=>rank?shown(weapon==='sword'?rank*.4:1+rank*.35,'초'):'미적용';
    return forecast('second',weapon==='sword'?'얼음검 냉각 보너스':'발동 냉각 지속','frost',chill(prior),chill(next));
  }
  if(weapon==='sword'&&seat===1){
    const bonus=rank=>'+'+shown(rank*4.7,'%p');
    return forecast('second','마무리 베기 피해 배율','fire',bonus(prior),bonus(next));
  }
  if(slot===1){
    const bonus=rank=>'+'+shown(rank*(weapon==='greatsword'?.052:.08),'초');
    return forecast('second','각인 지속 보너스',weapon==='greatsword'?'shield':'tempo',bonus(prior),bonus(next));
  }
  const power=rank=>'+'+rank*10+'%';
  return forecast('first','각인 위력 보너스',seat===2?'fire':seat===4?'burst':'split',power(prior),power(next),
    weapon==='bow'&&seat===2?'기본 공격 · 공격 고유기':undefined);
}
function elementalForecast(run,slot,element,rank){
  const weapon=run.weapon||'sword';
  const first=firstElementEffects(element,rank);
  const second=secondElementEffects(element,rank,weapon);
  if(!slot){
    if(element==='light')return ['빛살 명중 한도','pierce',first.pierce+1+'명'];
    if(element==='frost')return ['냉각 반경 · 지속','frost',shown(first.radius,'m')+' · '+shown(1+.35*first.chillRank,'초')];
    return ['화염 폭발 반경 · 횟수','fire',shown(first.radius,'m')+' · '+(first.followUp?2:1)+'회'];
  }
  if(element==='light'){
    const duration=second.extraDuration*(weapon==='greatsword'?.65:1);
    return ['보조 효과 추가 지속','tempo','+'+shown(duration,'초')+(second.lightWard?' · 보호막':'')];
  }
  if(element==='frost'){
    const utilityRank=Math.min(4,trainingRank(run,'second')),rune=trainingRank(run,'rune3');
    const awakened=rune>=5&&run.fruitPower?.patience;
    const swordChill=1+.35*utilityRank+.4*rune+second.bladeChill+(awakened?1.5:0);
    const radius=utilityRadius(weapon,utilityRank,run.evolved)+second.frostRadius+(awakened?.75:0);
    return weapon==='sword'?['얼음검 냉각 지속','frost',shown(swordChill,'초')]:
      ['발동 냉각 반경','frost',shown(radius,'m')];
  }
  if(weapon==='wand'||weapon==='scales'){
    const radius=utilityRadius(weapon,Math.min(4,trainingRank(run,'second')),run.evolved,second.fireRadius);
    return [weapon==='wand'?'장막 반경':'인장 반경','fire',shown(radius,'m')];
  }
  const labels={sword:'마무리 베기 피해 배율',greatsword:'보호막 지속',bow:'독수리의 날개 이동 속도',wand:'장막 피해 감소',scales:'인장 감속'};
  const unit=weapon==='greatsword'?'초':'%p';
  const value=weapon==='greatsword'?second.fireEffect:second.fireEffect*100;
  return [labels[weapon],'fire','+'+shown(value,unit)];
}
const firstForms={light:'조준 방향에 관통 빛살을 추가합니다.',frost:'표적 주위에 냉각 고리를 펼칩니다.',fire:'표적 주위에 지연 화염 폭발을 일으킵니다. 3단계부터 한 번 더 폭발합니다.'};
const secondForms={light:'보조 효과가 오래 지속됩니다. 4단계부터 시전할 때 잠시 보호막을 얻습니다.',frost:'보조 효과를 펼칠 때 주변 적을 냉각합니다.',fire:'무기별 보조 효과의 강도를 높입니다.'};
const originElements={
  sword:[['light'],['fire','frost']],greatsword:[['fire'],['fire','light']],
  bow:[[],['light']],scales:[[],['frost']],wand:[[],['light','fire']]
};
export function weaponDeck(run,includeMastered=false){
  const cards=(decks[run.weapon]||decks.sword).map(([name,description],seat)=>{
    const path='rune'+seat,rank=trainingRank(run,path)+1;
    const skill=artName(run,inscriptionSlot(run.weapon,seat));
    const bonus=inscriptionSlot(run.weapon,seat)===0?' 위력 +10%p.':' 지속 시간 증가.';
    return {path,name,rank,maxRank:5,description:description+' '+skill+bonus+' 5단계 + '+fruitNames[seat]+' → '+awakeningText(run.weapon,seat),
      ...runeForecast(run,seat,rank)};
  });
  const focus=trainingRank(run,'focus')+1;
  cards.push({path:'focus',name:'깊은 호흡',rank:focus,maxRank:5,...rankForecast(run,'focus',focus),
    description:'2·3단계 모아치기의 직접 피해가 수련 한 단계마다 20%p 증가합니다.'});
  if((run.celestialSaddle||run.mountUnlocked)&&run.weapon&&run.weapon!=='sword'){
    const saddle=trainingRank(run,'saddle')+1;
    cards.push({
      path:'saddle',name:'기마 수련',rank:saddle,maxRank:maxSaddleRank,...rankForecast(run,'saddle',saddle),
      description:'기마 강림 지속 시간 +0.8초 · 기마 이동 속도 +3%p'
    });
  }
  const discipline=combatDiscipline(run);
  for(const [id,style] of Object.entries(disciplines)){
    const prior=discipline?.id===id?discipline.rank:0;
    const switchLabel=discipline&&!prior?discipline.name+' → '+style.name:undefined;
    cards.push({path:'discipline-'+id,name:style.name,rank:prior+1,maxRank:3,description:style.description,switchLabel,
      ...forecast(style.target,style.summary,style.icon,prior?'Lv. '+prior:'미습득','Lv. '+(prior+1),'전투 훈련')});
  }
  for(const [slot,target] of artPaths.slice(0,2).entries()){
    const technique=selectedTechnique(run,slot);
    const mastery=techniqueTrainingPreview(run,slot,technique?.id,includeMastered);
    if(mastery)cards.push({
      ...mastery,target,targetLabel:targetLabels[target],name:targetLabels[target]+' 수련',
      mastery:true,artTechnique:technique?.id||'origin',techniqueSlot:slot,evolved:run.evolved
    });
    if(!includeMastered)for(const alternative of techniqueForms(run,slot,technique?.id)){
      if(techniqueFormOwned(run,slot,alternative.id,technique?.id))continue;
      cards.push({...alternative,target,targetLabel:artName(run,slot),rank:1,maxRank:1,
        transformation:true,evolved:run.evolved});
    }
    const refinement=!includeMastered&&techniqueRefinementCard(run,slot);
    if(refinement)cards.push({...refinement,target,targetLabel:refinement.formName,evolved:run.evolved,
      behavior:'기믹 수련',behaviorIcon:refinement.behaviorIcon||'split',before:`${refinement.rank-1}단계`,after:`${refinement.rank}단계`});
  }
  const mechanic=!includeMastered&&artUnlocked(run,1)&&utilityMechanicCard(run);
  if(mechanic)cards.push({...mechanic,targetLabel:artName(run,1)});
  const tempo=trainingRank(run,'tempo')+1;
  cards.push({path:'tempo',rank:tempo,maxRank:4,name:'속행',...rankForecast(run,'tempo',tempo),
    description:'두 고유기의 재사용 시간이 줄어듭니다.'});
  for(const [slot,path] of artPaths.slice(0,2).entries()){
    if(selectedTechnique(run,slot)?.id!=='origin')continue;
    const active=elementalTraining(run,slot);
    const priorTraining=trainingRank(run,path)||active.rank;
    if(!priorTraining&&!techniqueTraining(run,slot)?.rank)continue;
    const matching=(originElements[run.weapon]||originElements.sword)[slot];
    for(const [element,label] of Object.entries(elementNames)){
      if(includeMastered&&element!==active.element)continue;
      if(!priorTraining&&!matching.includes(element))continue;
      if(!includeMastered&&element===active.element&&active.rank>=maxElementRank)continue;
      const rank=includeMastered?active.rank:Math.min(maxElementRank,active.rank+1);
      const switchLabel=active.element&&active.element!==element?elementNames[active.element]+' → '+label+' · '+active.rank+'단계 승계':undefined;
      const [behavior,behaviorIcon,after]=elementalForecast(run,slot,element,rank);
      const before=switchLabel?elementNames[active.element]+' '+active.rank+'단계':
        active.rank?elementalForecast(run,slot,active.element,active.rank)[2]:'미습득';
      const original=slot&&selectedTechnique(run,slot)?.id==='origin';
      const description=original&&element==='frost'&&run.weapon==='sword'?'얼음검으로 바뀌어 베기에 맞은 적을 냉각합니다. 3단계 모아치기는 얼음검을 소모해 서리베기를 냅니다.':
        original&&element==='light'&&run.weapon==='greatsword'?'광야의 불기둥이 더 오래 지속됩니다.':
        (slot?secondForms:firstForms)[element];
      cards.push({path:path+'-'+element,rank,maxRank:maxElementRank,name:elementCardName(run.weapon,run.evolved,slot,element,run),
        inscription:true,description,switchLabel,...forecast(path,behavior,behaviorIcon,before,after,'기본형 각인')});
    }
  }
  for(const pair of Object.values(pairs)){
    const [left,right]=pair.paths.map(path=>cards.find(card=>card.path===path));
    for(const [card,partner] of [[left,right],[right,left]]){
      const state=trainingRank(run,partner.path)?(trainingRank(run,card.path)?'발동 중':'선택 시 완성'):partner.name+' 필요';
      card.completesPair=!trainingRank(run,card.path)&&trainingRank(run,partner.path)>0;
      card.synergy=pair.name+' · '+state+' — '+pair.effect;
    }
  }
  for(const [path,rune,fruit,name,description] of unions){
    if(trainingRank(run,rune)>0&&run.fruitPower?.[fruit]>0&&(includeMastered||!trainingRank(run,path))){
      const [target,behavior,icon,after]=unionForecasts[path];
      cards.push({path,rank:1,maxRank:1,name,description,completesPair:true,synergy:'두 계열 조합',
        ...forecast(target,behavior,icon,'미습득',after)});
    }
  }
  if(includeMastered)return cards;
  const originSlot=slot=>selectedTechnique(run,slot)?.id==='origin';
  return cards.filter(c=>c.rank<=c.maxRank
    &&(!c.path.startsWith('rune')||originSlot(inscriptionSlot(run.weapon,Number(c.path.slice(4)))))
    &&(!['aurora','haven','crown'].includes(c.path)||originSlot(c.target==='first'?0:1))
    &&(c.target!=='first'||artUnlocked(run,0))
    &&(c.target!=='second'||artUnlocked(run,1))
    &&(c.path!=='tempo'||artUnlocked(run,0)||artUnlocked(run,1)));
}

// The reference describes learned ranks; draft cards describe the next rank.
export function artReference(run){
  const weapon=run.weapon||'sword',art=arts[weapon]||arts.sword;
  const learned=weaponDeck(run,true).filter(card=>!card.mastery&&trainingRank(run,card.path)>0);
  const skills=[0,1].map(index=>{
    const training=techniqueTrainingPreview(run,index,undefined,true);
    return {name:artName(run,index),motif:index===1&&selectedTechnique(run,index)?.id==='origin'?utilityMotifs[weapon]:null,
      description:artEffect(run,index),unlocked:artUnlocked(run,index),
      rank:training?.rank||0,training:training?.rank?training:null,
      inscriptionPower:inscriptionPower(run,index),inscriptions:[]};
  });
  const link=graceLink(run);
  const shared=majorGraceCards(run,true).map(({name,rank,description})=>({name,rank,description}));
  if(link)shared.push({name:link.name,description:(trainingRank(run,link.path)?'4초 이내 연계 · ':'중간보스 이상 격파 시 획득 가능 · ')+link.description+' · '+link.reference});
  for(const card of learned){
    const {path,name,description}=card,rank=trainingRank(run,path);
    if(path.startsWith('rune')){
      const seat=Number(path.slice(4)),slot=inscriptionSlot(weapon,seat);
      const awakened=rank>=5&&run.fruitPower?.[awakeningFruits[seat]]>0;
      skills[slot].inscriptions.push({name,rank,description:(decks[weapon]||decks.sword)[seat][1],awakening:awakened?awakeningText(weapon,seat):null});
    }else if(path.startsWith('first-')||path.startsWith('second-')){
      const slot=path.startsWith('first-')?0:1;
      skills[slot].inscriptions.push({name,rank,description:description+' '+card.behavior+' '+card.after+'.'});
    }else shared.push({name,rank,description});
  }
  for(const [id,pair] of Object.entries(pairs)){
    if(hasPair(run,id))shared.push({name:pair.name,description:pair.effect});
  }
  return {skills,shared,evolution:run.evolved?art.evolution:null};
}

export const bladeFront=progress=>Math.min(1,.18+progress*2.52);
