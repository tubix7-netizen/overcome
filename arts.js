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
function inscriptionSlot(weapon,seat){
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
export function weaponDeck(run){
  const cards=(decks[run.weapon]||decks.sword).map(([name,description],seat)=>{
    const path='rune'+seat,rank=trainingRank(run,path)+1;
    const skill=artNames(run.weapon,run.evolved)[inscriptionSlot(run.weapon,seat)];
    return {path,name,rank,description:description+' '+skill+' 위력 +10%p.'};
  });
  cards.push({path:'focus',name:'깊은 호흡',rank:trainingRank(run,'focus')+1,
    description:'2·3단계 모아치기의 직접 피해가 수련 한 단계마다 20%p 증가합니다.'});
  if(run.weapon&&run.weapon!=='sword'){
    cards.push({
      path:'saddle',name:'하늘의 안장',rank:trainingRank(run,'saddle')+1,
      description:'기마 이동 속도 +5%p · 기마 공격 피해 감소량 7%p 완화'
    });
  }
  for(const pair of Object.values(pairs)){
    const [left,right]=pair.paths.map(path=>cards.find(card=>card.path===path));
    for(const [card,partner] of [[left,right],[right,left]]){
      const state=trainingRank(run,partner.path)?(trainingRank(run,card.path)?'발동 중':'선택 시 완성'):partner.name+' 필요';
      card.completesPair=!trainingRank(run,card.path)&&trainingRank(run,partner.path)>0;
      card.synergy=pair.name+' · '+state+' — '+pair.effect;
    }
  }
  return cards;
}

export const bladeFront=progress=>Math.min(1,.18+progress*2.52);
