// The two arts occupy the same slots throughout a journey. Training follows the slot.
export const arts={
  sword:{
    names:['빛살 참격','원광 베기'],
  },
  greatsword:{
    names:['열화 단층','화염 보루'], evolved:['철장의 균열','용광 보루'],
    evolution:'균열이 양옆으로 갈라지고 보루가 두 번째 폭발을 일으킵니다.',
  },
  bow:{
    names:['소나기 화살','낙뢰 화살비'], evolved:['백석의 부채살','백광 폭우'],
    evolution:'양 날개의 화살이 늘고 화살비가 두 차례 더 쏟아집니다.',
  },
  scales:{
    names:['심판의 사슬','판결 낙하'], evolved:['새벽별의 사슬','쌍성 판결'],
    evolution:'번개가 더 많은 적을 건너고 두 번째 별이 뒤따라 떨어집니다.',
  },
  wand:{
    names:['영의 부름','공명 점화'], evolved:['생명책의 호위','불꽃 행진'],
    evolution:'호위령 셋을 부르고 점화 뒤 영의 자리에 불꽃이 다시 솟습니다.',
  }
};
export function artNames(weapon,evolved){
  const art=arts[weapon]||arts.sword;
  return evolved&&art.evolved?art.evolved:art.names;
}
export const artPaths=['first','second','tempo'];
export const maxSaddleRank=3;
const aspects={
  sword:['순례검','쌍월검','호위검'],
  greatsword:['붉은 대검','갈라진 칼등','철장의 수비'],
  scales:['검은 저울','쌍접시','성문의 저울'],
  wand:['청황 지팡이','갈림가지','목자의 울타리'],
  bow:['흰 활','쌍현궁','성벽의 활']
};
export function weaponAspects(state){
  const names=aspects[state.run.weapon]||aspects.sword;
  return [
    {id:'origin',name:names[0],need:0,description:'무기 고유의 위력과 재사용 시간'},
    {id:'split',name:names[1],need:2,description:'첫 고유기에 부채꼴 투사체 2발 추가 · 해당 기술의 재사용 시간 +20%'},
    {id:'bastion',name:names[2],need:4,description:'둘째 고유기에 0.8초 보호막 추가 · 해당 기술의 피해 −10%'}
  ].map(a=>({...a,unlocked:state.promises.length>=a.need}));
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
// Matching seats carry a sword inscription into the chosen class on promotion.
const decks={
  sword:[
    ['쌍월','검기 양옆으로 작은 초승달 두 개가 날아갑니다.'],
    ['메아리 칼날','원광 베기 자리에 잠시 뒤 두 번째 참격이 터집니다.'],
    ['잿빛 칼끝','검기가 적중한 자리에 불꽃이 솟습니다.'],
    ['서리 고리','회전베기에 맞은 적을 얼려 이동을 늦춥니다.'],
    ['별의 칼집','검기를 날리면 조준한 자리에 별이 떨어집니다.']],
  bow:[
    ['실바늘 관통','기본 화살과 소나기 화살이 적을 꿰뚫고 다음 적에게 날아갑니다.'],
    ['갈래깃','화살이 처음 적중하면 그 자리에서 두 갈래로 갈라집니다.'],
    ['불씨촉','화살이 꽂힌 곳에 작은 불기둥이 솟습니다.'],
    ['겨울 소나기','화살비가 떨어지는 범위의 적을 냉각합니다.'],
    ['별자리 사격','화살비 주위 세 지점에 별이 추가로 떨어집니다.']],
  greatsword:[
    ['측면 균열','단층 양옆에 짧은 균열이 벌어집니다.'],
    ['잔진','보루의 자리에 지연 충격파가 남습니다.'],
    ['불티 파편','단층을 열면 부채꼴로 불티 세 개가 튑니다.'],
    ['겨울 성벽','보루를 펼칠 때 주변 적을 냉각합니다.'],
    ['낙성 망치','단층을 열면 조준한 자리에 별이 떨어집니다.']],
  scales:[
    ['양극','사슬을 펼칠 때 양쪽으로 전격탄이 뻗습니다.'],
    ['두 번째 심판','첫 판결 뒤에 작은 별이 한 번 더 떨어집니다.'],
    ['잔류 전하','사슬의 마지막 표적에 지연 폭발이 남습니다.'],
    ['서리 저울추','판결의 착탄 범위에 있는 적을 냉각합니다.'],
    ['삼중 천칭','판결 주위 세 지점에 별이 추가로 떨어집니다.']],
  wand:[
    ['쌍등불','영을 부를 때 좌우로 영혼불을 발사합니다.'],
    ['메아리 불꽃','점화 후 각 영의 위치에 한 번 더 불꽃이 솟습니다.'],
    ['영의 불씨','영의 탄환이 적중한 자리에 불씨가 터집니다.'],
    ['한기 장막','점화할 때 성도와 영 주변의 적을 냉각합니다.'],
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
  shatter:{paths:['rune1','rune3'],name:'쇄빙',effect:'냉각된 적을 무기로 맞히면 냉각을 소모해 주변에 추가 피해를 줍니다.'},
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
const awakeningEffects=['부채꼴 빛살 여섯 발','추가 지연 충격파','세 갈래 폭발탄','넓은 냉각 고리','세 지점에 별 낙하'];
export function weaponDeck(run,includeMastered=false){
  const cards=(decks[run.weapon]||decks.sword).map(([name,description],seat)=>{
    const path='rune'+seat,rank=trainingRank(run,path)+1;
    const skill=artNames(run.weapon,run.evolved)[inscriptionSlot(run.weapon,seat)];
    return {path,name,rank,description:description+' '+skill+' 위력 +10%p. 5단계 + '+fruitNames[seat]+' → '+awakeningEffects[seat]+'.'};
  });
  cards.push({path:'focus',name:'깊은 호흡',rank:trainingRank(run,'focus')+1,
    description:'2·3단계 모아치기의 직접 피해가 수련 한 단계마다 20%p 증가합니다.'});
  if(run.weapon&&run.weapon!=='sword'){
    cards.push({
      path:'saddle',name:'하늘의 안장',rank:trainingRank(run,'saddle')+1,
      description:'기마 이동 속도 +5%p · 기마 공격 피해 감소량 7%p 완화'
    });
  }
  for(const [index,path] of artPaths.entries()){
    const rank=trainingRank(run,path)+1;
    cards.push({path,rank,name:index===2?'속행':artNames(run.weapon,run.evolved)[index]+' 수련',
      description:index===2?'두 고유기의 재사용 시간이 줄어듭니다.':'이 고유기의 기본 위력 +13%p · 무기별 범위 또는 공격 패턴 확장'});
  }
  for(const [slot,path] of artPaths.slice(0,2).entries()){
    const forms=[['light','빛','조준한 방향에 관통 빛살 추가'],['frost','서리','목표 범위에 냉각 고리 추가'],['fire','불','목표 지점에 지연 화염 폭발 추가']];
    const chosen=forms.find(([key])=>trainingRank(run,path+'-'+key)>0);
    if(!trainingRank(run,path)||chosen&&!includeMastered)continue;
    for(const [key,name,description] of forms){
      if(chosen&&chosen[0]!==key)continue;
      const id=path+'-'+key;
      cards.push({path:id,rank:trainingRank(run,id)+1,name:artNames(run.weapon,run.evolved)[slot]+' · '+name,
        description:description+'. 이 기술의 세 속성 중 하나만 새길 수 있습니다.'});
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
    if(trainingRank(run,rune)>0&&run.fruitPower?.[fruit]>0&&(includeMastered||!trainingRank(run,path)))
      cards.push({path,rank:trainingRank(run,path)+1,name,description,completesPair:true,synergy:'두 계열 조합'});
  }
  if(includeMastered)return cards;
  return cards.filter(c=>c.rank<=(c.path==='saddle'?maxSaddleRank:artPaths.includes(c.path)?4:5));
}

export const bladeFront=progress=>Math.min(1,.18+progress*2.52);
