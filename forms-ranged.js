export const rangedForms={
  'crosswind-volley':[
    {id:'fan-crosswind',name:'부채 사격',description:'양옆 화살이 바깥으로 퍼집니다. 두 화살이 각각 다른 일반 적을 맞히면 둘 다 잠시 발이 묶입니다.',
      refinement:{name:'넓은 부채',description:'단계마다 양옆 화살이 각각 바깥으로 5도 더 벌어집니다.',behaviorIcon:'split'}},
    {id:'staggered-crosswind',name:'시차 사격',description:'정면 화살 뒤에 양옆 화살을 한 발씩 쏩니다. 표적이 움직이면 길이 트인 쪽에서 새 위치를 노립니다.',
      refinement:{name:'빠른 잇따름',description:'단계마다 세 화살의 발사 간격이 0.035초 짧아집니다.',behaviorIcon:'tempo'}},
  ],
  'trail-mark':[
    {id:'backstep-mark',name:'후퇴 표식',description:'표식을 건 자리에서 뒤로 물러나 쏩니다. 표적을 맞히면 화살이 한 명 더 관통하고 대시가 한 칸 찹니다.',
      refinement:{name:'짧은 뒷걸음',description:'단계마다 표식을 발동시키는 데 필요한 후퇴 거리가 0.18m 줄어듭니다.',behaviorIcon:'dash'}},
    {id:'rolling-mark',name:'대시 표식',description:'표식을 건 뒤 대시로 거리를 확보하고 바로 쏩니다. 표적을 맞히면 화살이 한 명 더 관통하고 대시가 한 칸 찹니다.',
      refinement:{name:'차분한 조준',description:'단계마다 대시 시작 후 표식이 발동하는 화살을 쏠 수 있는 시간이 0.18초 늘어납니다.',behaviorIcon:'focus'}},
  ],
  'forked-verdict':[
    {id:'twin-verdict',name:'쌍둥이 벼락',description:'표적 양옆에 벼락을 내려 두 지점에서 번개가 갈라집니다. 겹치는 벼락 피해는 한 번만 적용됩니다.',
      refinement:{name:'둥근 낙뢰',description:'단계마다 두 벼락의 낙뢰 반경이 각각 0.16m 넓어집니다.',behaviorIcon:'burst'}},
    {id:'bridge-verdict',name:'징검다리 벼락',description:'갈래 번개가 마지막으로 맞힌 적에서 다시 뻗어 나갑니다. 적들이 이어져 있으면 더 먼 곳까지 닿습니다.',
      refinement:{name:'먼 징검다리',description:'단계마다 적에서 다음 적으로 번개가 건너갈 수 있는 거리가 0.65m 늘어납니다.',behaviorIcon:'lightning'}},
  ],
  'weighing-field':[
    {id:'repulsion-field',name:'반발의 장',description:'장을 펼칠 때 일반 적을 중심에서 바깥으로 밀어냅니다. 장 안에서 모아치기를 맞히면 주변 물에 전류를 보냅니다.',
      refinement:{name:'강한 첫 밀침',description:'단계마다 장을 펼칠 때 적을 밀어내는 힘이 0.8 증가합니다.',behaviorIcon:'control'}},
    {id:'wake-field',name:'발걸음의 장',description:'발밑에 장이 생겨 주변 일반 적을 한 번 끌어당깁니다. 이후 장이 이동을 따라오며 모아치기로 물에 전류를 흘릴 수 있습니다.',
      refinement:{name:'넓어지는 발자국',description:'단계마다 순례자를 따라오는 장의 반경이 0.21m 넓어집니다.',behaviorIcon:'river'}},
  ],
};
