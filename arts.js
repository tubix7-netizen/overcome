// The two arts occupy the same slots throughout a journey. Training follows the slot.
export const arts={
  sword:{
    names:['빛살 참격','원광 베기'],
    training:['검기가 더 먼 적까지 날아갑니다.','회전베기의 반경이 넓어집니다.']
  },
  greatsword:{
    names:['열화 단층','화염 보루'], evolved:['철장의 균열','용광 보루'],
    evolution:'균열이 양옆으로 갈라지고 보루가 두 번째 폭발을 일으킵니다.',
    training:['불기둥의 폭이 넓어집니다.','보루의 보호 시간이 길어집니다.']
  },
  bow:{
    names:['소나기 화살','낙뢰 화살비'], evolved:['백석의 부채살','백광 폭우'],
    evolution:'양 날개의 화살이 늘고 화살비가 두 차례 더 쏟아집니다.',
    training:['부채꼴 사격 양끝에 화살이 추가됩니다.','화살비의 착탄 범위가 넓어집니다.']
  },
  scales:{
    names:['심판의 사슬','판결 낙하'], evolved:['새벽별의 사슬','쌍성 판결'],
    evolution:'번개가 더 많은 적을 건너고 두 번째 별이 뒤따라 떨어집니다.',
    training:['번개가 한 표적 더 건너갑니다.','판결이 떨어지는 범위가 넓어집니다.']
  },
  wand:{
    names:['영의 부름','공명 점화'], evolved:['생명책의 호위','불꽃 행진'],
    evolution:'호위령 셋을 부르고 점화 뒤 영의 자리에 불꽃이 다시 솟습니다.',
    training:['부른 영의 공격 간격이 짧아집니다.','성도와 영의 점화 반경이 넓어집니다.']
  }
};
export function artNames(weapon,evolved){
  const art=arts[weapon]||arts.sword;
  return evolved&&art.evolved?art.evolved:art.names;
}
export const artPaths=['first','second','tempo'];
export function trainingRank(run,path){
  const value=run.artTraining?.[path];
  return Number.isSafeInteger(value)&&value>0?value:0;
}
export function artCard(run,path){
  const rank=trainingRank(run,path),slot=artPaths.indexOf(path);
  const name=slot===2?'두 기술 · 속행':artNames(run.weapon,run.evolved)[slot];
  const pattern=(arts[run.weapon]||arts.sword).training[slot];
  const description=slot===2?'두 기술의 재사용 시간이 짧아집니다.':
    (rank<4?pattern+' ':'')+'이 기술의 피해가 증가합니다.';
  return {path,name,rank:rank+1,description};
}
