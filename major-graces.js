const majorGraces={
  rift:{name:'찢어진 길',trigger:'대시',icon:'dash',tone:'frost',ranks:[
    '대시한 길에 번개 균열을 남깁니다. 잠시 후 균열이 터져 길 위의 적을 공격합니다.',
    '균열이 더 넓어지고 다시 터집니다. 첫 폭발을 피한 적도 여파에 맞을 수 있습니다.'
  ]},
  gravity:{name:'가라앉는 성소',trigger:'유틸기',icon:'lightning',tone:'storm',ranks:[
    '유틸기가 조준 지점에 중력장을 엽니다. 일반 적을 끌어모은 뒤 폭발합니다.',
    '더 먼 적을 끌어모읍니다. 중력장 가장자리에 연달아 폭발이 일어납니다.'
  ]},
  stars:{name:'하늘을 여는 일격',trigger:'최대 모아치기',icon:'burst',tone:'fire',ranks:[
    '모아치기를 끝까지 충전하면 조준 지점에 큰 별이 떨어집니다.',
    '큰 별이 떨어진 뒤 그 주위로 별 세 개가 더 떨어집니다.'
  ]},
  reprisal:{name:'되돌아오는 심판',trigger:'정확한 회피 · 되받아치기',icon:'pierce',tone:'storm',ranks:[
    '공격이 닿는 순간 대시로 흘리거나 탄환을 되받으면 관통 빛살 다섯 발로 반격합니다.',
    '관통 빛살을 한 차례 더 발사하고 공격 고유기의 재사용 대기 시간을 1초 줄입니다.'
  ]}
};

export function majorGraceRank(actor,id){
  const rank=actor?.artTraining?.['major-'+id];
  return Number.isInteger(rank)?Math.max(0,Math.min(majorGraces[id].ranks.length,rank)):0;
}

export function majorGraceCards(run,learned=false){
  const owned=Object.keys(majorGraces).filter(id=>majorGraceRank(run,id)>0).length;
  const cards=[];
  for(const [id,grace] of Object.entries(majorGraces)){
    const prior=majorGraceRank(run,id),{name,trigger,icon,tone,ranks}=grace;
    if(learned?!prior:prior>=ranks.length||(!prior&&owned>=2))continue;
    const rank=learned?prior:prior+1,description=ranks[rank-1];
    cards.push({path:'major-'+id,name,rank,maxRank:ranks.length,major:true,tone,description,
      target:'shared',targetLabel:trigger,behavior:description,behaviorIcon:icon,
      before:prior?'각성 1단계':'미습득',after:'각성 '+rank+'단계'});
  }
  return cards;
}
