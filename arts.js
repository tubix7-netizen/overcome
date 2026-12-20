import {majorGraceCards,graceLink} from './major-graces.js';
import {hasSpells,spellKeys,spellEvolution,spellLabel} from './spellbook.js';
import {churchBlessings} from './campaign.js';
import {selectedTechnique} from './techniques.js';
import {techniqueTrainingPreview} from './technique-training.js';
import {augmentCard,heldAugments,learnAugment,isAugmentPath} from './augments.js';
import {summonHost,summonMight,summonMasteryCards} from './summons.js';

// Each weapon shares attack ranks within its attack slot and utility ranks within its utility slot.
export const arts={
  sword:{
    names:['빛살 참격','에덴의 화염검'],
    evolution:'생명나무의 검 · 평타 3타와 최대 모아치기에 검기가 나갔다 돌아옵니다. 돌아오는 검기에 맞은 적이 있으면 마나 3을 회복합니다.',
    icons:['M3 18 18 4l3-1-1 4L6 20m-2-7 6 6M3 8l7-5','M4 20 17 7l4-4-2 7L8 21m-2-7 5 5m-7 3 3-3M14 5l1-3m6 13 2-2'],
    effects:['빛의 검기로 일직선의 적을 꿰뚫습니다. 수련하면 평타 3타에도 검기가 실립니다.',
      '8초 동안 검에 불꽃을 둘러 리치가 30% 늘고, 기본 공격이 적을 불태웁니다. 3단계 모아치기를 쓰면 남은 불꽃을 모두 쏟아 거대한 화염베기를 냅니다.'],
  },
  greatsword:{
    names:['열화 단층','광야의 불기둥'], evolved:['철장의 균열','밤을 밝히는 불기둥'],
    icons:['M3 20h6l3-6-2-2 5-9-1 7 4 1-5 9h8','M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 14l3-7 3 7-3 3z'],
    effects:['첫 균열을 가까이서 맞히면 0.5초간 보호받습니다. 추가 마나 없이 고유기를 두 번 더 눌러 뒤집어 베기와 관통 일섬을 잇습니다.',
      '이동 방향이나 가까운 적에게 무적 돌진합니다. 도착하면 검기 1개를 얻고 6초간 불기둥을 세웁니다. 기둥 곁에서는 적이 타고 받는 피해가 40% 줄어듭니다.'],
    evolution:'화염 십자참 · 평타 1·2타로 적을 검 앞으로 모으고, 3타나 모아치기로 불의 검기 두 줄을 교차시킵니다.',
  },
  bow:{
    names:['소나기 화살','독수리의 날개'], evolved:['백석의 부채살','솟아오르는 날개'],
    icons:['M4 20 20 4m-5 0h5v5M4 17l6-13M6 4h4l1 4M7 20l13-6m-4-1 4 1v4','M3 8h11c4 0 4-5 1-5M2 12h17c4 0 4 5 1 5M4 16h8c4 0 4 5 1 5'],
    effects:['일곱 발을 부채꼴로 쏘며 물러납니다. 가운데 세 발은 깃을 하나씩 새깁니다. 3초 안에 깃 셋이 모이면 강하게 터집니다. 이후 1.3초간 속사가 빨라지고 받는 피해가 18% 줄어듭니다.',
      '이동 방향으로 도약해 착지 후 0.3초까지 피해를 피하고 대시를 1회 채웁니다. 착지한 뒤 3초간 기본 공격마다 두 발을 더 쏩니다.'],
    evolution:'백석의 잔영 · 평타의 중심 화살이 다른 적에게 한 번 튕겨 깃을 새깁니다. 대시한 자리에 남은 잔영이 관통 화살 세 발을 쏩니다.',
  },
  scales:{
    names:['심판의 사슬','선지자의 다림줄'], evolved:['새벽별의 사슬','두 겹의 다림줄'],
    icons:['M9 12l-2 2a3 3 0 0 0 4 4l3-3a3 3 0 0 0 0-4M15 12l2-2a3 3 0 0 0-4-4l-3 3a3 3 0 0 0 0 4M4 4l3 3m10 10 3 3','M12 3v18m-5 0h10M4 7h16M6 7l-4 7h8L6 7m12 0-4 7h8l-4-7'],
    effects:['가까운 적에게 번개를 쏘아 최대 다섯 명까지 건너뛰며 감전시킵니다.',
      '8초 동안 큰 인장을 펼칩니다. 인장 안의 적은 40% 느려지고 번개 피해를 20% 더 받습니다.'],
    evolution:'평타가 주변 적에게 번개로 이어집니다. 다른 적이 없으면 마나 3을 회복합니다. '+spellEvolution,
  },
  wand:{
    names:['천군의 부름','광야의 구름기둥'], evolved:['불말의 천군','머무르는 구름기둥'],
    icons:['M4 19c0-4 1-8 5-10-1 4 2 4 2 7 0 3-4 4-7 3z M13 14c0-4 1-9 5-12-1 4 3 5 3 8 0 3-4 5-8 4z','M12 2l8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M12 7v9m-4-4h8'],
    effects:['천군을 부릅니다(역량 5). 수련하면 불말을 탄 기마병이 됩니다(왕하 6:17). 탭으로 종류를 바꾸고 꾹 눌러 소환합니다. 역량이 모자라면 다른 종류와 교대합니다. 전투 밖에서는 기술도감에서 한 마리씩 귀환시킬 수 있습니다.',
      '발밑에 7초 동안 구름 장막을 펼칩니다. 장막 안에서는 받는 피해가 22% 줄고 소환수가 50% 빠르게 공격합니다.'],
    evolution:'수호의 행렬 · 소환수에 비취색 날개가 돋습니다. 평타 2타로 지휘하면 빛살을 쏘고 양은 동료를 치유합니다. 역량 +2, 2단계 이상 모아치기로 호위령 둘을 부릅니다.',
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
export const rideSeconds=rank=>30+2*Math.min(maxSaddleRank,rank);
export const restSeconds=rank=>200-6*Math.min(maxSaddleRank,rank);
export function artUnlocked(run,index){
  if(hasSpells(run))return index>=0&&index<3;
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
    {id:'split',name:names[1],need:2,description:state.run.weapon==='wand'?'떼로 부르는 소환수가 한 번에 하나 더 나옵니다 · 소환 재사용 시간 +20%':'첫 고유기에 부채꼴 투사체 2발 추가 · 해당 기술의 재사용 시간 +20%'},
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

// Older systems (combat disciplines, elemental and rune inscriptions, paired
// runes) were retired with the skill rework. Their exports stay inert so
// older saves and modules still read cleanly.
export const disciplines={};
export function combatDiscipline(){return null}
export function elementCardName(weapon,evolved,slot,element,run={weapon,evolved}){return artName(run,slot)}
export const maxElementRank=0;
export function elementalTraining(){return {element:null,rank:0}}
export function firstElementEffects(){return {}}
export function secondElementEffects(){return {fire:0,frost:0,extraDuration:0,lightWard:0,frostRadius:0,bladeChill:0,fireEffect:0,fireRadius:0}}
export function utilityRadius(weapon,rank,evolved,extra=0){return 2.3+extra}
export const arrowPierce=()=>0;
export const arrowBranches=()=>0;
export const sideShots=()=>0;
export const swordArtPierce=()=>0;
export function inscriptionSlot(){return -1}
export function inscriptionPower(){return 1}
export function hasPair(){return false}
export const awakeningFruits=[];

export function applyTrainingCard(run,card){
  if(card.unlock){
    if(run.artUnlocks?.[card.target])return false;
    run.artUnlocks={...run.artUnlocks,[card.target]:true};
    return true;
  }
  // A stale draft must never overwrite a higher rank or spend a pick twice.
  if(card.rank!==trainingRank(run,card.path)+1||card.rank>card.maxRank)return false;
  if(card.augment)return learnAugment(run,card.augmentId);
  if(card.summonFocus&&summonHost(run)+summonMight(run)>=4)return false;
  run.artTraining={...run.artTraining,[card.path]:card.rank};
  if(card.summonFocus){
    // Both choices share the slot's four mastery steps.
    const spent=summonHost(run)+summonMight(run);
    run.artTraining['mastery:wand:0']=Math.min(4,spent);
  }
  return true;
}

const targetLabels={basic:'기본 공격',first:'공격 고유기',second:'유틸기',shared:'공통'};
const shown=(n,unit)=>Number(n.toFixed(2))+unit;
function forecast(target,behavior,behaviorIcon,before,after,targetLabel=targetLabels[target]){
  return {target,targetLabel,behavior,behaviorIcon,before,after};
}

// Plain, general cards that work with every skill.
export const generalCards={
  flurry:{name:'연속 타격',maxRank:3,target:'basic',targetLabel:'평타',icon:'dash',
    description:'평타를 1.65초 안에 이어 맞히면 3회까지 중첩됩니다. 한 단계마다 중첩당 평타 피해 +4%, 평타 속도 +2%. 모아치기를 쓰면 풀립니다.',
    value:rank=>'+'+rank*12+'% · +'+rank*6+'%',behavior:'최대 평타 피해 · 속도'},
  focus:{name:'깊은 호흡',maxRank:3,target:'basic',targetLabel:'모아치기',icon:'focus',
    description:'2·3단계 모아치기의 위력이 15% 오릅니다.',value:rank=>'+'+rank*15+'%',behavior:'모아치기 위력'},
  tempo:{name:'속행',maxRank:3,target:'shared',icon:'tempo',
    description:'두 고유기의 재사용 대기 시간이 10% 줄어듭니다.',value:rank=>'−'+rank*10+'%',behavior:'고유기 재사용 대기'},
  surge:{name:'연타 각성',maxRank:3,target:'basic',targetLabel:'기본 공격',icon:'dash',
    description:'고유기를 쓴 뒤 3초 동안 기본 공격 속도가 빨라집니다.',value:rank=>rank?'+'+rank*12+'%':'없음',behavior:'고유기 후 공격 속도'},
  wellspring:{name:'은혜의 샘',maxRank:3,target:'shared',icon:'river',
    description:'최대 마나가 12 늘고, 기본 공격으로 회복하는 마나가 25% 늘어납니다.',value:rank=>'+'+rank*12,behavior:'최대 마나'},
  resonance:{name:'공명 마무리',maxRank:3,target:'basic',targetLabel:'기본 공격',icon:'light',
    description:'연타의 마지막 타격이 앞에 파문을 일으켜 주변 적에게 공격력의 일부만큼 피해를 줍니다. 1단계 빛의 고리, 2단계 두 빛깔의 소용돌이, 3단계 내리치는 번개로 바뀝니다.',
    value:rank=>rank?'+'+[0,30,45,65][rank]+'%':'없음',behavior:'마무리 파문 피해'},
  wake:{name:'발자취',maxRank:3,target:'shared',icon:'dash',
    description:'대시로 떠난 자리가 잠시 뒤 터집니다. 1단계 빛의 고리, 2단계 적을 태우는 불꽃, 3단계 더 넓은 화염 폭발로 바뀝니다.',
    value:rank=>rank?['','고리','불꽃','화염 폭발'][rank]:'없음',behavior:'대시 자리 폭발'},
  guardian:{name:'보호의 영',maxRank:3,target:'shared',icon:'shield',
    description:'순례자 곁을 맴도는 보호의 영이 함께합니다(시 91:11). 단계마다 영이 하나 늘고 받는 피해가 6% 줄며, 영에 닿은 적은 피해를 입습니다. 2단계부터 영이 날아오는 탄환을 대신 막고(영마다 3초에 한 번), 3단계에서는 닿은 적을 밀쳐 냅니다.',
    value:rank=>rank?rank+'영 · −'+rank*6+'%':'없음',behavior:'보호의 영'},
  afterglow:{name:'잔광',maxRank:2,target:'shared',icon:'light',
    description:'고유기로 적을 쓰러뜨리면 다른 고유기의 대기 시간이 1초 줄어듭니다.',value:rank=>rank?'−'+rank+'초':'없음',behavior:'처치 시 다른 고유기 대기'}
};
// 직업 단련: each calling trains the pilgrim's own body, not a skill.
export const callingCards={
  sword:{name:'빛의 갑옷',reference:'롬 13:12',icon:'shield',
    description:'순례자 자신이 단단해집니다. 단계마다 받는 피해가 5% 줄고 이동 속도가 4% 빨라지며, 3단계에서는 치명타 확률이 8% 오릅니다.',
    value:rank=>rank?'−'+rank*5+'% 피해':'없음',behavior:'받는 피해 · 이동'},
  greatsword:{name:'거인의 뼈대',reference:'삿 16:28',icon:'shield',
    description:'단계마다 받는 피해가 7% 줄고, 2단계부터 맞아도 밀려나지 않으며, 3단계에서는 모든 공격의 위력이 10% 오릅니다.',
    value:rank=>rank?'−'+rank*7+'% 피해':'없음',behavior:'받는 피해 · 버팀'},
  bow:{name:'독수리의 눈',reference:'사 40:31',icon:'dash',
    description:'단계마다 치명타 확률 +6%·이동 속도 +5%. 2단계부터 깃 셋을 터뜨린 화살이 다른 적에게 튕깁니다. 3단계에서는 대시 충전 시간이 20% 줄어듭니다.',
    value:rank=>rank?'+'+rank*6+'% 치명':'없음',behavior:'치명타 · 이동'},
  scales:{name:'지혜의 샘',reference:'약 1:5',icon:'river',
    description:'단계마다 고유기 위력이 8%, 마나 회복이 20% 오르고, 3단계에서는 최대 마나가 20 늘어납니다.',
    value:rank=>rank?'+'+rank*8+'% 고유기':'없음',behavior:'고유기 · 마나'},
  wand:{name:'목자의 마음',reference:'요 10:11',icon:'heart',
    description:'단계마다 받는 피해가 5% 줄고 공격력이 5% 오르며, 3단계에서는 전투 중 3초마다 생명을 1 회복합니다.',
    value:rank=>rank?'−'+rank*5+'% 피해':'없음',behavior:'받는 피해 · 공격'}
};
export const callingPath=weapon=>'calling:'+weapon;
export const isWeaponTraining=path=>Object.hasOwn(generalCards,path)||path==='saddle'||/^(?:mastery|summon|calling):/.test(path)||isAugmentPath(path);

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

function generalCard(run,path,includeMastered){
  const spec=generalCards[path],prior=trainingRank(run,path),rank=includeMastered?prior:prior+1;
  return {path,name:spec.name,rank,maxRank:spec.maxRank,description:spec.description,general:true,
    ...forecast(spec.target,spec.behavior,spec.icon,spec.value(prior),spec.value(rank),spec.targetLabel)};
}

export function weaponDeck(run,includeMastered=false){
  const cards=[];
  const mage=hasSpells(run);
  for(const [slot,target] of (mage?['first','second','shared']:artPaths.slice(0,2)).entries()){
    const technique=selectedTechnique(run,slot);
    if(run.weapon==='wand'&&slot===0){
      // The summoner's call trains either a bigger host or mightier creatures.
      const host=summonHost(run),might=summonMight(run),spent=host+might;
      if(spent<4||includeMastered)for(const [focus,current] of [['host',host],['might',might]]){
        const spec=summonMasteryCards[focus],rank=includeMastered?current:current+1;
        if(includeMastered&&!current)continue;
        const nextEffect=!includeMastered&&technique?.ranks?.[spent];
        const description=nextEffect?spec.description+' '+artName(run,0)+' '+(spent+1)+'단계 · '+nextEffect:spec.description;
        cards.push({path:'summon:'+focus,name:spec.name,rank,maxRank:4,description,
          mastery:true,summonFocus:focus,artTechnique:technique?.id||'origin',techniqueSlot:0,evolved:run.evolved,
          ...forecast(target,spec.behavior,spec.icon,current+'단계',rank+'단계',artName(run,0))});
      }
      continue;
    }
    const mastery=techniqueTrainingPreview(run,slot,technique?.id,includeMastered);
    if(mastery)cards.push({
      ...mastery,target,targetLabel:mage?spellKeys[slot]+' · '+technique.style:artName(run,slot),name:(mage?technique.name:targetLabels[target])+' 수련',
      spell:mage?technique:undefined,
      mastery:true,artTechnique:technique?.id||'origin',techniqueSlot:slot,evolved:run.evolved,
      behaviorIcon:slot?'shield':'burst'
    });
  }
  for(const path of Object.keys(generalCards))cards.push(generalCard(run,path,includeMastered));
  const calling=callingCards[run.weapon||'sword'];
  if(calling){
    const path=callingPath(run.weapon||'sword'),prior=trainingRank(run,path),rank=includeMastered?prior:prior+1;
    if(!includeMastered||prior)cards.push({path,name:'직업 단련 · '+calling.name,rank,maxRank:3,description:calling.description+' ('+calling.reference+')',general:true,
      ...forecast('shared',calling.behavior,calling.icon,calling.value(prior),calling.value(rank))});
  }
  if((run.celestialSaddle||run.mountUnlocked)&&run.weapon){
    const prior=trainingRank(run,'saddle'),rank=includeMastered?prior:prior+1;
    cards.push({path:'saddle',name:'기마 수련',rank,maxRank:maxSaddleRank,description:'기마 강림이 2초 더 이어지고 재사용 대기 시간이 6초 줄어듭니다.',
      ...forecast('shared','기마 강림 지속',('saddle'),shown(rideSeconds(prior),'초'),shown(rideSeconds(rank),'초'))});
  }
  if(mage)for(const card of cards){
    card.description=spellLabel(card.description);
    if(card.behavior)card.behavior=spellLabel(card.behavior);
  }
  if(includeMastered)return cards;
  return cards.filter(c=>c.rank<=c.maxRank
    &&(c.target!=='first'||artUnlocked(run,0))
    &&(c.target!=='second'||artUnlocked(run,1))
    &&(c.path!=='tempo'||artUnlocked(run,0)||artUnlocked(run,1)));
}

// Both the oil reward and the ordinary draft can deepen an existing choice.
// Use the real next card so split summoning training shares its four-step cap.
export function trainingUpgrades(run,deck=weaponDeck(run)){
  const held=heldAugments(run).filter(a=>a.rank<3&&
    (a.slot!=='first'||artUnlocked(run,0))&&(a.slot!=='second'||artUnlocked(run,1)));
  return [...deck.filter(c=>c.rank>1),...held.map(a=>augmentCard(run,a))];
}

export function deepenTraining(run,seed=0){
  const options=trainingUpgrades(run);
  if(!options.length)return null;
  const card=options[(seed>>>0)%options.length];
  return applyTrainingCard(run,card)?card.path:null;
}

// The reference describes learned ranks; draft cards describe the next rank.
export function artReference(run){
  const weapon=run.weapon||'sword',art=arts[weapon]||arts.sword;
  const skills=(hasSpells(run)?[0,1,2]:[0,1]).map(index=>{
    const training=techniqueTrainingPreview(run,index,undefined,true);
    const technique=selectedTechnique(run,index);
    return {name:artName(run,index),motif:index===1&&technique?.id==='origin'?utilityMotifs[weapon]:null,
      description:artEffect(run,index),unlocked:artUnlocked(run,index),style:technique?.style,
      rank:training?.rank||0,training:training?.rank?training:null,
      inscriptionPower:1,inscriptions:[]};
  });
  const link=graceLink(run);
  const shared=majorGraceCards(run,true).map(({name,rank,description})=>({name,rank,description}));
  if(link)shared.push({name:link.name,description:(trainingRank(run,link.path)?'4초 이내 연계 · ':'중간보스 이상 격파 시 획득 가능 · ')+link.description+' · '+link.reference});
  for(const card of weaponDeck(run,true)){
    if(card.mastery||!trainingRank(run,card.path))continue;
    shared.push({name:card.name,rank:card.rank,description:card.description+' ('+card.behavior+' '+card.after+')'});
  }
  return {skills,shared,evolution:run.evolved?art.evolution:null};
}

export const bladeFront=progress=>Math.min(1,.18+progress*2.52);
