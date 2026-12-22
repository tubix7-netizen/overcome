// 열두 기초석 (계 21:19–20). Stones are kept for good. How many may shine at
// once comes from the gear being worn, so a better piece widens the wall
// instead of asking the pilgrim to pry a stone out of it again.
const stone=(id,name,side,key,values,label,format,color)=>({id,name,side,key,values,label,format,color});
const rate=v=>Number((100*v).toFixed(1))+'%',whole=v=>String(Math.round(v));
export const foundationStones=[
  stone('jasper','벽옥','east','atk',[.04,.07,.11],'공격력',v=>Number((20*v).toFixed(1))+'','#e4fff2'),
  stone('sapphire','남보석','east','crit',[.02,.035,.055],'치명타 확률',rate,'#5c7dff'),
  stone('chalcedony','옥수','east','critDmg',[.06,.11,.18],'치명타 피해',rate,'#a9ddff'),
  stone('emerald','녹보석','north','skill',[.03,.05,.08],'기술 피해',rate,'#49e58a'),
  stone('sardonyx','홍마노','north','manaCapacity',[5,9,14],'최대 마나',whole,'#ffb18c'),
  stone('sardius','홍보석','north','cdr',[.015,.025,.04],'기술 재사용 감소',rate,'#ff5a58'),
  stone('chrysolite','황옥','south','finisher',[.04,.07,.12],'모아치기 피해',rate,'#ffd257'),
  stone('beryl','녹옥','south','aspd',[.02,.035,.055],'공격속도',rate,'#5ff0d3'),
  stone('topaz','담황옥','south','poisePower',[.04,.07,.12],'보스 경직 누적',rate,'#ffbd86'),
  stone('chrysoprase','비취옥','west','hp',[8,14,22],'최대 생명',whole,'#7fe07b'),
  stone('jacinth','청옥','west','dr',[.015,.025,.04],'피해 감소',rate,'#73b8ff'),
  stone('amethyst','자정','west','ls',[.004,.007,.011],'흡혈',rate,'#b984ff')
];
const byId=new Map(foundationStones.map(s=>[s.id,s]));
export const foundationStone=id=>byId.get(id);
export const cityGates={
  east:{name:'동문',title:'해 돋는 문',ref:'계 21:23',verse:'하나님의 영광이 비취고 어린 양이 그 등이 되심이라',color:'#ffe7a0',
    effect:'치명타가 적중하면 빛줄기가 가까운 적 둘에게 튐 · 3초마다'},
  north:{name:'북문',title:'수정 문',ref:'계 21:11',verse:'그 성의 빛이 지극히 귀한 보석 같고 벽옥과 수정 같이 맑더라',color:'#9fe9ff',
    effect:'고유기가 적중한 자리에 서리 별이 한 번 더 터짐 · 4초마다'},
  south:{name:'남문',title:'정금 길의 문',ref:'계 21:21',verse:'성의 길은 맑은 유리 같은 정금이더라',color:'#ffc061',
    effect:'2단계 이상 모아치기가 적중하면 앞으로 금빛 파도가 나아감 · 4초마다'},
  west:{name:'서문',title:'닫히지 않는 문',ref:'계 21:25',verse:'성문들을 낮에 도무지 닫지 아니하리니 거기는 밤이 없음이라',color:'#a8f0b4',
    effect:'생명이 40% 아래로 내려가면 생명 15% 회복, 3초간 받는 피해 −50% · 전투마다 한 번'}
};
export const gateSides=Object.keys(cityGates);
export const cityBlessing={title:'거룩한 성 새 예루살렘',ref:'계 21:14',verse:'그 성에 성곽은 열 두 기초석이 있고 그 위에 어린 양의 십 이 사도의 열 두 이름이 있더라',
  effect:'네 문의 재사용 시간 절반 · 주는 피해 +6%'};
// A stone grows by being found again. Nine finds complete it.
export const stoneSteps=[1,3,9];
export const stoneRanks=['원석','다듬은 돌','온전한 돌'];
export const wholeStone=stoneSteps.at(-1);
const seats={rare:1,epic:1,set:2,legend:2,transcend:2,origin:3};
export const gearSeats=item=>seats[item?.rar]||0;
export const seatCount=worn=>Math.min(foundationStones.length,worn.reduce((sum,item)=>sum+gearSeats(item),0));

export function normalizeFoundation(state){
  const raw=state.foundation,plain=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  const stones={};
  for(const {id} of foundationStones){
    const n=Math.floor(Number(plain.stones?.[id]));
    if(n>0)stones[id]=Math.min(wholeStone,n);
  }
  const set=[...new Set(Array.isArray(plain.set)?plain.set:[])].filter(id=>stones[id]);
  state.foundation={stones,set};
  return state.foundation;
}
const store=state=>state.foundation?.stones&&Array.isArray(state.foundation.set)?state.foundation:normalizeFoundation(state);
export const stoneCount=(state,id)=>store(state).stones[id]||0;
export const rankFor=n=>stoneSteps.filter(step=>n>=step).length;
export const stoneRank=(state,id)=>rankFor(stoneCount(state,id));
export const ownedStones=state=>foundationStones.filter(s=>stoneCount(state,s.id)>0);
// Losing a seat with a swapped piece dims the last stones, never forgets them.
export const litStones=(state,capacity)=>store(state).set.slice(0,Math.max(0,capacity));

export function placeStone(state,id,capacity){
  const {stones,set}=store(state),at=set.indexOf(id);
  if(!stones[id])return false;
  if(at>=0&&at<capacity){set.splice(at,1);return true}
  if(Math.min(set.length,capacity)>=capacity)return false;
  if(at>=0)set.splice(at,1);
  set.splice(Math.min(set.length,capacity),0,id);
  return true;
}
// Whole gates first: a finished triad is worth more than three loose stones.
export function arrangeStones(state,capacity,prefer=gateSides){
  const {stones}=store(state),strength=id=>rankFor(stones[id]||0);
  const triads=prefer.map((side,order)=>{
    const ids=foundationStones.filter(s=>s.side===side&&stones[s.id]).map(s=>s.id);
    return {ids,whole:ids.length===3,score:ids.reduce((n,id)=>n+strength(id),0),order};
  }).sort((a,b)=>b.whole-a.whole||a.order-b.order||b.score-a.score);
  const chosen=[];
  for(const t of triads)if(t.whole&&chosen.length+3<=capacity)chosen.push(...t.ids);
  const rest=foundationStones.map(s=>s.id).filter(id=>stones[id]&&!chosen.includes(id)).sort((a,b)=>strength(b)-strength(a));
  store(state).set=[...chosen,...rest];
  return litStones(state,capacity);
}
export function foundationBonus(state,capacity){
  const sum={};
  if(!state?.foundation)return sum;
  for(const id of litStones(state,capacity)){
    const s=byId.get(id);sum[s.key]=(sum[s.key]||0)+s.values[stoneRank(state,id)-1];
  }
  return sum;
}
export function openGates(state,capacity){
  if(!state?.foundation)return null;
  const lit=new Set(litStones(state,capacity)),gates={};
  for(const side of gateSides)if(foundationStones.every(s=>s.side!==side||lit.has(s.id)))gates[side]=true;
  if(gateSides.every(side=>gates[side]))gates.city=true;
  return Object.keys(gates).length?gates:null;
}

const chances={boss:1,mid:.5,elite:.4};
export const spareDust=2;
export function gainStone(state,random,times=1){
  const {stones,set}=store(state),missing=foundationStones.filter(s=>!stones[s.id]),growing=foundationStones.filter(s=>(stones[s.id]||0)<wholeStone);
  // A new colour turns up a little more often than a familiar one.
  const pool=missing.length&&random()<.55?missing:growing.length?growing:foundationStones;
  const s=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))],before=stones[s.id]||0;
  if(before>=wholeStone){
    state.run.goldDust=(state.run.goldDust||0)+spareDust*times;
    return {id:s.id,name:s.name,count:before,rank:3,dust:spareDust*times};
  }
  stones[s.id]=Math.min(wholeStone,before+times);
  if(!before&&!set.includes(s.id))set.push(s.id);
  const rank=rankFor(stones[s.id]);
  return {id:s.id,name:s.name,count:stones[s.id],rank,fresh:!before,raised:rank>rankFor(before)};
}
export function roomStone(state,room,random){
  const chance=chances[room?.kind];
  if(!chance||room.stoneClaimed||random()>=chance)return null;
  room.stoneClaimed=true;
  return gainStone(state,random,room.kind==='boss'&&random()<.3?2:1);
}
export function stoneText(award){
  if(!award)return '';
  if(award.dust)return award.name+' · 정금 +'+award.dust;
  return '기초석 '+award.name+(award.fresh?' 발견':award.raised?' · '+stoneRanks[award.rank-1]:' '+award.count+'/'+(stoneSteps[award.rank]??wholeStone));
}
