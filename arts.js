// The two arts occupy the same slots throughout a journey. Training follows the slot.
export const arts={
  sword:{
    names:['빛살 참격','불꽃의 칼날'],
    icons:['M3 18 18 4l3-1-1 4L6 20m-2-7 6 6M3 8l7-5','M4 20 17 7l4-4-2 7L8 21m-2-7 5 5m-7 3 3-3M14 5l1-3m6 13 2-2'],
    effects:['앞을 향해 초승달 모양의 검기를 날립니다. 수련하면 더 멀리 날아갑니다.','잠시 검에 불을 둘러 기본 공격과 모아치기를 강화합니다. 서리 각인을 새기면 얼음검으로 적을 냉각합니다.'],
  },
  greatsword:{
    names:['열화 단층','화염 보루'], evolved:['철장의 균열','용광 보루'],
    icons:['M3 20h6l3-6-2-2 5-9-1 7 4 1-5 9h8','M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 14l3-7 3 7-3 3z'],
    effects:['전방의 땅을 차례로 터뜨립니다. 수련하면 균열의 폭이 넓어집니다.','짧게 화염 방패를 펼쳐 받는 피해를 막습니다. 수련하면 보호 시간이 늘어납니다.'],
    evolution:'균열이 양옆으로 갈라지고 보루가 더 오래 유지되며 냉각을 해제합니다.',
  },
  bow:{
    names:['소나기 화살','바람 걸음'], evolved:['백석의 부채살','백광 질주'],
    icons:['M4 20 20 4m-5 0h5v5M4 17l6-13M6 4h4l1 4M7 20l13-6m-4-1 4 1v4','M3 8h11c4 0 4-5 1-5M2 12h17c4 0 4 5 1 5M4 16h8c4 0 4 5 1 5'],
    effects:['물을 머금은 화살을 부채꼴로 쏩니다. 수련하면 양 끝에 화살이 추가됩니다.','대시 한 칸을 충전하고 잠시 이동이 빨라집니다. 이때 모아치기를 준비하면서도 속도가 줄지 않습니다.'],
    evolution:'부채꼴의 양끝에 화살이 늘고 바람 걸음이 더 빠르고 오래 지속됩니다.',
  },
  scales:{
    names:['심판의 사슬','균형의 인장'], evolved:['새벽별의 사슬','쌍성의 인장'],
    icons:['M9 12l-2 2a3 3 0 0 0 4 4l3-3a3 3 0 0 0 0-4M15 12l2-2a3 3 0 0 0-4-4l-3 3a3 3 0 0 0 0 4M4 4l3 3m10 10 3 3','M12 3v18m-5 0h10M4 7h16M6 7l-4 7h8L6 7m12 0-4 7h8l-4-7'],
    effects:['번개가 가까운 적 사이를 건너며 감전을 일으킵니다. 수련하면 더 많은 표적에 닿습니다.','표적 자리에 잠시 인장을 펼쳐 그 안의 적이 걷는 속도를 낮춥니다. 표적이 없으면 발밑에 펼칩니다.'],
    evolution:'번개가 더 많은 적을 건너고 인장이 더 넓고 오래 유지됩니다.',
  },
  wand:{
    names:['영의 부름','영의 장막'], evolved:['생명책의 호위','생명 수호진'],
    icons:['M4 19c0-4 1-8 5-10-1 4 2 4 2 7 0 3-4 4-7 3z M13 14c0-4 1-9 5-12-1 4 3 5 3 8 0 3-4 5-8 4z','M12 2l8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M12 7v9m-4-4h8'],
    effects:['가까운 적을 찾아 탄환을 쏘는 영을 부릅니다. 수련하면 영이 더 자주 공격합니다.','발밑에 장막을 엽니다. 안에 있으면 받는 피해가 줄고 소환한 영은 더 빨리 공격하며 오래 머뭅니다.'],
    evolution:'호위령 셋을 부르고 수호진은 더 넓게 펼쳐집니다. 수호진 안에서는 피해 감소와 영의 공격속도가 더 높습니다.',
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
    {id:'bastion',name:names[2],need:4,description:'보조 고유기를 쓰면 0.8초 보호막을 펼칩니다.'}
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
    ['뜨거운 칼날','불꽃의 칼날로 강화한 베기의 위력이 높아집니다.'],
    ['잿빛 칼끝','검기가 적중한 자리에 불꽃이 솟습니다.'],
    ['서리 칼날','검에 냉기를 두릅니다. 베기에 맞은 적은 잠시 느려집니다.'],
    ['별의 칼집','검기를 날리면 조준한 자리에 별이 떨어집니다.']],
  bow:[
    ['실바늘 관통','기본 화살과 소나기 화살이 적을 꿰뚫고 다음 적에게 날아갑니다.'],
    ['갈래깃','화살이 처음 적중하면 그 자리에서 두 갈래로 갈라집니다.'],
    ['불씨촉','화살이 꽂힌 곳에 작은 불기둥이 솟습니다.'],
    ['겨울 바람','바람 걸음을 시작할 때 가까운 적을 냉각합니다.'],
    ['북극성 길잡이','바람 걸음이 더 오래 유지됩니다.']],
  greatsword:[
    ['측면 균열','단층 양옆에 짧은 균열이 벌어집니다.'],
    ['꺾이지 않는 보루','화염 보루의 보호 시간이 늘어납니다.'],
    ['불티 파편','단층을 열면 부채꼴로 불티 세 개가 튑니다.'],
    ['겨울 성벽','보루를 펼칠 때 주변 적을 냉각합니다.'],
    ['낙성 망치','단층을 열면 조준한 자리에 별이 떨어집니다.']],
  scales:[
    ['양극','사슬을 펼칠 때 양쪽으로 전격탄이 뻗습니다.'],
    ['무거운 저울추','균형의 인장 안에서 적이 더 느려집니다.'],
    ['잔류 전하','사슬의 마지막 표적에 지연 폭발이 남습니다.'],
    ['서리 저울추','균형의 인장을 펼칠 때 그 안의 적을 냉각합니다.'],
    ['삼중 천칭','균형의 인장이 더 오래 유지됩니다.']],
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
const awakeningEffects=['부채꼴 빛살 여섯 발','추가 지연 충격파','세 갈래 폭발탄','','세 지점에 별 낙하'];
function awakeningText(weapon,seat){
  if(seat===3)return weapon==='sword'?'냉각이 더 오래 유지됩니다.':'더 넓게 냉각합니다.';
  if((seat===1||seat===4)&&inscriptionSlot(weapon,seat)===1)return '보조 효과가 더 오래 유지됩니다.';
  return awakeningEffects[seat];
}
export function weaponDeck(run,includeMastered=false){
  const cards=(decks[run.weapon]||decks.sword).map(([name,description],seat)=>{
    const path='rune'+seat,rank=trainingRank(run,path)+1;
    const skill=artNames(run.weapon,run.evolved)[inscriptionSlot(run.weapon,seat)];
    const bonus=inscriptionSlot(run.weapon,seat)===0?' 위력 +10%p.':' 지속 시간 증가.';
    return {path,name,rank,description:description+' '+skill+bonus+' 5단계 + '+fruitNames[seat]+' → '+awakeningText(run.weapon,seat)};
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
      description:[
        '공격 고유기의 기본 위력 +13%p · 범위 또는 공격 패턴 확장',
        '보조 고유기의 지속 시간이 늘고 무기별 효과가 강해집니다.',
        '두 고유기의 재사용 시간이 줄어듭니다.'
      ][index]});
  }
  for(const [slot,path] of artPaths.slice(0,2).entries()){
    const forms=slot?[
      ['light','빛','보조 효과가 더 오래 지속됩니다'],
      ['frost','서리',run.weapon==='sword'?'검을 얼음검으로 바꿉니다':'보조 효과를 펼칠 때 주변 적을 냉각합니다'],
      ['fire','불','무기별 보조 효과가 강해집니다']
    ]:[['light','빛','조준한 방향에 관통 빛살 추가'],['frost','서리','목표 범위에 냉각 고리 추가'],['fire','불','목표 지점에 지연 화염 폭발 추가']];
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

// The reference describes learned ranks; draft cards describe the next rank.
export function artReference(run){
  const weapon=run.weapon||'sword',art=arts[weapon]||arts.sword;
  const learned=weaponDeck(run,true).filter(card=>trainingRank(run,card.path)>0);
  const skills=artNames(weapon,run.evolved).map((name,index)=>({
    name,description:art.effects[index],rank:trainingRank(run,artPaths[index]),inscriptionPower:inscriptionPower(run,index),inscriptions:[]
  }));
  const shared=[];
  for(const card of learned){
    const {path,name,description}=card,rank=trainingRank(run,path);
    if(path==='first'||path==='second')continue;
    if(path.startsWith('rune')){
      const seat=Number(path.slice(4)),slot=inscriptionSlot(weapon,seat);
      const awakened=rank>=5&&run.fruitPower?.[awakeningFruits[seat]]>0;
      skills[slot].inscriptions.push({name,rank,description:(decks[weapon]||decks.sword)[seat][1],awakening:awakened?awakeningText(weapon,seat):null});
    }else if(path.startsWith('first-')||path.startsWith('second-')){
      const slot=path.startsWith('first-')?0:1;
      skills[slot].inscriptions.push({name,rank,description});
    }else shared.push({name,rank,description});
  }
  for(const [id,pair] of Object.entries(pairs)){
    if(hasPair(run,id))shared.push({name:pair.name,description:pair.effect});
  }
  return {skills,shared,evolution:run.evolved?art.evolution:null};
}

export const bladeFront=progress=>Math.min(1,.18+progress*2.52);
