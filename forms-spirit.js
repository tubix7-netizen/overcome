export const spiritForms={
  'echo-seal':[
    {id:'echo-relay',name:'연쇄 인장',description:'영의 첫 적중에서 짧은 파동을 내고, 4.8m 안의 보이는 다른 적에게 인장을 한 번 옮깁니다. 옮겨 갈 적이 없으면 첫 파동으로 끝납니다.',
      refinement:{name:'잇달아 옮기는 인장',description:'강화 단계마다 새로운 적에게 인장을 한 번 더 옮깁니다. 인장이 옮겨 갈 거리는 0.35m씩 늘어납니다.'}},
    {id:'echo-nova',name:'응축 인장',description:'영이 표식에 처음 피해를 주면 그 자리에 힘이 모입니다. 0.42초 뒤 넓은 파동이 한 번 터집니다.',
      refinement:{name:'멀리 울리는 파동',description:'0.69초 뒤 외곽으로 파동이 한 번 더 나갑니다. 첫 파동을 맞지 않은 적에게만 닿으며, 반경은 1단계 3.77m, 2단계 4.09m입니다.'}}
  ],
  'spirit-lantern':[
    {id:'walking-lantern',name:'휴대 등불',description:'등불이 순례자를 따라옵니다. 범위와 지속 시간이 줄고, 가까운 영이 더 자주 사격합니다.',
      refinement:{name:'나아가는 등불',description:'걸어가는 동안 가까운 영의 사격 속도 보너스가 강화 단계마다 16%p 더 높아집니다.'}},
    {id:'lance-lantern',name:'빛살 등불',description:'등불 근처의 영이 사격하면 등불도 같은 적을 향해 관통 빛살을 최대 세 번 쏩니다. 영의 탄환 강화는 작아집니다.',
      refinement:{name:'등불의 관통 행렬',description:'강화 단계마다 등불이 빛살을 한 번 더 쏘고, 빛살 한 발이 적을 한 명 더 관통합니다.'}}
  ]
};
