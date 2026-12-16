import {journeyTotals} from './pilgrimage-legacy.js';

// Only the two equipped IDs belong in a save. A milestone stays earned through
// the journey ledger, including the current run before its kills are banked.
const rewards=[
  {id:'lantern',kind:'title',name:'등불지기',description:'어둠 속에서도 길을 밝힌 순례자.',counter:'kills',goal:100},
  {id:'tide',kind:'look',name:'푸른 물결 망토',description:'푸른 천에 은실로 물결을 수놓은 망토.',counter:'bosses',goal:3},
  {id:'pathfinder',kind:'title',name:'길을 여는 자',description:'수많은 적을 넘어 뒷사람의 길을 연 순례자.',counter:'kills',goal:500},
  {id:'dawn',kind:'look',name:'새벽별 망토',description:'짙은 보랏빛 자락에 금빛 별이 빛나는 망토.',counter:'bosses',goal:10}
];

export function honors(state){
  const totals=journeyTotals(state);
  return rewards.map(({id,kind,name,description,counter,goal})=>{
    const count=totals[counter],unlocked=count>=goal;
    const label=counter==='bosses'?'보스 격파':'누적 처치';
    return {id,kind,name,description,requirement:`${label} ${Math.min(count,goal)} / ${goal}`,
      unlocked,selected:unlocked&&state.honors?.[kind]===id};
  });
}

export function normalizeHonors(state){
  const equipped={title:null,look:null};
  for(const reward of honors(state))if(reward.selected)equipped[reward.kind]=reward.id;
  state.honors=equipped;
  return equipped;
}

export function selectHonor(state,id){
  const reward=honors(state).find(entry=>entry.id===id);
  if(!reward?.unlocked)return false;
  const equipped=normalizeHonors(state);
  equipped[reward.kind]=reward.selected?null:reward.id;
  return true;
}

export function heroHonors(state){
  return {honorLook:honors(state).find(entry=>entry.kind==='look'&&entry.selected)?.id||null};
}

export function honorTitle(state){
  return honors(state).find(entry=>entry.kind==='title'&&entry.selected)?.name||'';
}
