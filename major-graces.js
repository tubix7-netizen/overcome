const majorGraces={
  rift:{name:'찢어진 길',trigger:'대시',icon:'dash',tone:'frost',ranks:[
    '대시한 길에 잠시 후 터지는 번개 균열을 남깁니다. 냉각된 적에게는 깨뜨림을 일으킵니다.',
    '균열이 더 넓어지고 다시 터집니다. 균열에 닿은 냉각된 적에게 깨뜨림을 일으킵니다.'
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
    const partner=!learned&&prior===0&&owned===1?links.find(link=>
      link.setup===id&&majorGraceRank(run,link.finish)||link.finish===id&&majorGraceRank(run,link.setup)):null;
    cards.push({linkPreview:partner?.name,path:'major-'+id,name,rank,maxRank:ranks.length,major:true,tone,description,
      target:'shared',targetLabel:trigger,behavior:description,behaviorIcon:icon,
      before:prior?'각성 1단계':'미습득',after:'각성 '+rank+'단계'});
  }
  return cards;
}

const links=[
  ['fault','gravity','rift','바다 가운데 난 길','출애굽기 14:21–22','중력장 뒤 대시하면 착지점까지 물길이 열려 적을 타격하고 적십니다.'],
  ['orbit','rift','stars','우박과 불','출애굽기 9:23–24','대시 균열 뒤 최대 모아치기가 발동하면 표적 좌우에 우박과 불이 떨어져 냉각과 폭발을 일으킵니다.'],
  ['refuge','reprisal','rift','날개 아래 피난처','시편 91:4','정확한 회피 반격 뒤에 다시 대시하면 착지점에 서리가 퍼지고 잠시 보호막을 얻습니다.'],
  ['collapse','gravity','stars','여리고의 나팔','여호수아 6:20','중력장 뒤 최대 모아치기가 발동하면 나팔이 울립니다. 성소에 퍼지는 세 번째 울림은 보스 경직을 크게 쌓습니다.'],
  ['escort','reprisal','gravity','도단의 호위','열왕기하 6:17','정확한 회피 반격 뒤에 유틸기를 쓰면, 중력장이 두 호위령을 불러 적을 공격합니다.'],
  ['scatter','stars','reprisal','기드온의 횃불','사사기 7:20','최대 모아치기 뒤 정확히 회피하면, 별이 떨어진 곳에서 항아리가 깨지며 여덟 갈래 불씨가 퍼집니다.']
].map(([id,setup,finish,name,reference,description])=>({id,setup,finish,name,reference,description,path:'link-'+id,
  targetLabel:majorGraces[setup].trigger+' → '+majorGraces[finish].trigger,
  next:majorGraces[finish].trigger}));

export function graceLink(actor){
  return links.find(link=>majorGraceRank(actor,link.setup)&&majorGraceRank(actor,link.finish));
}

export function linkCard(link){
  return {...link,rank:1,maxRank:1,linked:true,major:true,target:'shared',tone:'storm',
    behaviorIcon:'lightning',behavior:link.description,before:'각성 두 종류',after:'4초 이내 연계'};
}
