// The witness of Pergamum (Revelation 2:13). The arena, waves, and ally attacks are staged for play.
export const antipasTrialStages=[
  {title:'닫힌 청동문',line:'사냥개를 먼저 떼어 내고 문 앞의 궁수에게 접근하세요.',
    foes:['chain_hound','spring_archer','shade','shade','wisp','wisp']},
  {title:'양편의 매복',antipasJoins:true,line:'나는 안디바일세. 왼쪽 길은 내가 막겠네!',
    foes:['spring_archer','spring_archer','gate_lancer','shade','wisp','wisp','seer']},
  {title:'황금 방패와 창병',line:'안디바가 세 번째 검격으로 넓게 벱니다. 방패병 옆으로 돌아 궁수에게 접근하세요.',
    foes:['gate_lancer','gilded_guard','chain_hound','spring_archer','shade','wisp','seer']},
  {title:'울리는 모루',line:'뒤의 망치지기가 지면에 찍는 세 번의 불길을 살피세요.',
    foes:['furnace_keeper','bell_keeper','gate_lancer','spring_archer','shade','shade','seer','wisp']},
  {title:'황금 방패진',line:'방패가 동료를 지킵니다. 풀무의 직선 화염에서 옆으로 이동하세요.',
    foes:['gilded_guard','furnace_keeper','furnace_keeper','spring_archer','chain_hound','shade','seer','wisp']},
  {title:'식지 않는 용광로',line:'지면 표식과 추격이 겹칩니다. 멀리 있는 등불지기부터 끊으세요.',
    foes:['cinder_keeper','furnace_keeper','steam_oracle','gate_lancer','chain_hound','shade','shade','seer','wisp']},
  {title:'마지막 쇠사슬',line:'간수들이 몰려옵니다. 파수의 가호가 닿기 전에 대열을 가르세요.',
    foes:['gilded_guard','bell_keeper','gate_lancer','chain_hound','spring_archer','furnace_keeper','shade','seer','wisp']},
  {title:'놋풀무의 집행관',line:'집행관이 쇄도한 자리에 충격파가 퍼집니다. 안디바와 함께 마지막 문을 여세요.',
    foes:['warden','furnace_keeper','gate_lancer','gilded_guard','spring_archer','chain_hound','seer','shade','wisp','wisp']}
];

export function antipasWaveMessage(index){
  const stage=antipasTrialStages[index],join=stage.antipasJoins===true;
  return {trialWave:index+1,antipasJoined:join,speaker:join?'안디바':stage.title,
    line:stage.line,expression:join?{hero:'resolved',other:'resolved'}:{}};
}
