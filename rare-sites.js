// Weights are per generated district. The roll is independent of the
// number of doors and revisits. Only one entry may occupy the detour slot.
export const rareSites={
  observatory:{title:'별을 읽는 첨성대',shape:'orrery',color:'#a9dfff',weight:2,action:'별 맞추기',hint:'세 별을 북쪽에 맞춰 카드를 얻으세요',preview:'별자리 맞추기 · 카드 선택'},
  orchard:{title:'숨은 석류원',shape:'arbour',color:'#ff9b90',weight:2,action:'열매 따기',hint:'나무 아래에서 순례에 가져갈 석류를 고르세요',preview:'석류 한 알 · 카드, 장비 또는 회복'},
  echoHall:{title:'메아리 회랑',shape:'lyre',color:'#d4b3ff',weight:2,action:'현 울리기',hint:'울림이 이어지는 순서대로 현을 연주하세요',preview:'현의 울림 · 정금과 카드'},
  vault:{title:'유리 보물전',shape:'jewel',color:'#ffe19b',weight:1,action:'봉인 열기',hint:'수정 안에서 전설 장비 한 점을 고르세요',preview:'전설 무기 또는 방어구'}
};
export const rareId=kind=>typeof kind==='string'&&Object.hasOwn(rareSites,kind);
export const detourOdds=[
  ...Object.entries(rareSites).map(([kind,v])=>[kind,v.weight]),
  ['rareEvent',2],['ordeal',3],['waterworks',3],['treasure',3],['rest',8],['event',6]
];
export function detourAt(fraction){
  const roll=Math.floor(fraction*10000);
  let upper=0;
  for(const [kind,weight] of detourOdds)if(roll<(upper+=weight*100))return kind;
  return null;
}
