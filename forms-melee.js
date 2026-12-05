export const meleeForms = {
  'dawn-reprisal': [
    {id:'forked-dawn',name:'갈래 새벽',description:'양옆에서 날린 검기 두 줄이 정면에서 만납니다. 완벽 회피 후에는 가운데로 검기 한 줄이 되돌아옵니다.',
      refinement:{name:'되돌아오는 두 날',description:['길이 열린 검기는 각각 날아왔던 두 길로 되돌아갑니다. 같은 적에 겹치면 둘째 피해는 줄어듭니다.','돌아오는 두 검기가 더 넓어지고 각각 한 명을 더 관통합니다.'],behaviorIcon:'split'}},
    {id:'standing-dawn',name:'정면의 여명',description:'완벽 회피 후 쓰면 돌아오는 검기 대신 처음 겨눈 방향으로 넓은 검기를 한 번 더 날립니다.',
      refinement:{name:'새벽을 버티는 칼',description:['둘째 검기가 나갈 때 시전 자리 0.9m 안이면 검기 폭이 넓어지고 한 명을 더 관통합니다.','제자리 둘째 검기가 더 넓어지고 한 명을 더 관통합니다.'],behaviorIcon:'pierce'}}
  ],
  'watchful-step': [
    {id:'retreating-step',name:'물러선 반격',description:'적을 향한 채 뒤로 물러납니다. 공격을 피하면 가늘고 긴 검기를 날려 멀어진 적에게 반격합니다.',
      refinement:{name:'멀어진 틈새',description:['회피 후 2.7m 이상 떨어진 적을 겨누는 반격 검기가 한 명을 더 관통합니다.','먼 적을 겨누는 반격이 두 명을 관통하고 사거리가 더 길어집니다.'],behaviorIcon:'pierce'}},
    {id:'crossing-reply',name:'사선 파고들기',description:'적의 옆을 향해 비스듬히 전진합니다. 공격을 피하면 가까운 적들을 넓게 베어 반격합니다.',
      refinement:{name:'뒤를 여는 사선',description:['회피 반격으로 적 둘에게 실제 피해를 주면 잠시 뒤 등 뒤를 한 번 더 벱니다.','뒤쪽 참격의 범위와 위력이 늘어납니다.'],behaviorIcon:'split'}}
  ],
  'fault-hammer': [
    {id:'running-fault',name:'달리는 균열',description:'정면의 가까운 곳부터 먼 곳까지 좁은 균열 세 곳이 차례로 터집니다. 적 하나는 한 번만 맞습니다.',
      refinement:{name:'앞선 균열의 울림',description:['앞선 균열이 적에게 실제 피해를 주면 뒤이어 터지는 균열의 보스 경직이 한 지점당 6씩 높아집니다.','앞선 균열 한 지점당 보스 경직이 10씩 높아집니다.'],behaviorIcon:'burst'}},
    {id:'split-fault',name:'쌍갈래 균열',description:'정면 왼쪽과 오른쪽의 균열이 동시에 터집니다. 범위가 겹쳐도 적 하나는 한 번만 맞습니다.',
      refinement:{name:'맞물리는 단층',description:['양옆에서 서로 다른 적에게 피해를 주면 가운데가 뒤이어 터집니다. 이미 맞은 적은 다시 맞지 않습니다.','가운데 균열의 반경과 위력이 늘어납니다.'],behaviorIcon:'burst'}}
  ],
  'gathering-standard': [
    {id:'ground-standard',name:'발밑의 보루',description:'발밑에 깃발을 꽂아 좁은 범위의 적을 모읍니다. 깃발 가까이에서는 받는 피해가 16% 줄어듭니다.',
      refinement:{name:'버틴 곳의 반격',description:['깃발 안에서 실제 피해를 줄이면 적 하나만 가까이 있어도 다음 공격 고유기로 깃발 충격을 일으킵니다.','버틴 뒤 일으키는 깃발 충격이 더 강해집니다.'],behaviorIcon:'shield'}},
    {id:'repelling-standard',name:'밀어내는 깃발',description:'깃발 근처의 일반 적을 바깥으로 밀어냅니다. 주변에 적이 하나라도 남아 있으면 공격 고유기로 작은 추가 충격을 일으킵니다.',
      refinement:{name:'흩어 보낸 적 되감기',description:['첫 공격 고유기를 쓰면 깃발이 직접 밀어낸 적을 최대 둘까지 다시 당겨 충격 범위 안에 모읍니다.','같은 방식으로 적을 최대 셋까지, 조금 더 멀리서 되가져옵니다.'],behaviorIcon:'branch'}}
  ]
};
