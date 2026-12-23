// 달란트 상점: what a pilgrim learned stays when the pilgrim falls.
// Every room pays at once, long roads pay more, and the stall spends it for good.
export const talentLore={name:'달란트 상점',ref:'마 25:21',verse:'네가 작은 일에 충성하였으매 내가 많은 것으로 네게 맡기리니'};
const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
export const talentGoods=[
  {id:'rock',name:'반석 위의 집',icon:'skill:heart',prices:[6,10,16,24,34],words:n=>'최대 생명 +'+8*n},
  {id:'blade',name:'벼린 날',icon:'skill:weapon',prices:[8,13,20,30,42],words:n=>'모든 공격의 피해 +'+3*n+'%'},
  {id:'well',name:'깊은 우물',icon:'skill:chalice',prices:[6,10,16,24],words:n=>'최대 마나 +'+5*n},
  {id:'step',name:'새 힘의 걸음',icon:'skill:dash',prices:[70],words:()=>'이어 쓰는 대시 +1회'},
  {id:'rise',name:'다시 일어섬',icon:'relic:dove',prices:[90],words:()=>'순례마다 한 번 되살아남'},
  {id:'sheaf',name:'이삭 줍는 손',icon:'skill:wheatsheaf',prices:[8,14,22,32],words:n=>'곡식 단 '+12*n+'% 빨리'},
  {id:'trade',name:'장사하는 종',icon:'relic:gold',prices:[10,20,34],words:n=>'다섯째 방마다 달란트 +'+n},
  {id:'purse',name:'나그네 전대',icon:'relic:sling',prices:[5,9,14,20],words:n=>'새 순례 골드 +'+45*n},
  {id:'oil',name:'슬기로운 등잔',icon:'relic:lampOil',prices:[8,16,28],words:n=>'새 순례 기름병 +'+n}
];
const goods=new Map(talentGoods.map(g=>[g.id,g]));
export function normalizeTalentShop(state){
  const saved=state.talentShop&&typeof state.talentShop==='object'&&!Array.isArray(state.talentShop)?state.talentShop:{};
  return state.talentShop=Object.fromEntries(talentGoods.map(g=>[g.id,Math.min(g.prices.length,count(saved[g.id]))]).filter(([,n])=>n));
}
export const talentRankOf=(state,id)=>Math.min(goods.get(id)?.prices.length||0,count(state?.talentShop?.[id]));
export function talentOffers(state){
  const open=canTrade(state.run);
  return talentGoods.map(({id,name,icon,prices,words})=>{
    const rank=talentRankOf(state,id),price=prices[rank]??null;
    return {id,name,icon,rank,max:prices.length,price,now:rank?words(rank):'',next:price===null?'':words(rank+1),
      canBuy:open&&price!==null&&count(state.talents)>=price};
  });
}
// Between churches, during a visit home, or right after falling. Never inside a fight.
export const canTrade=run=>!!run&&(['hub','defeat','complete'].includes(run.phase)||run.phase==='map'&&run.visitingVillage===true);
export function buyTalent(state,id){
  const offer=talentOffers(state).find(o=>o.id===id);
  if(!offer?.canBuy)return false;
  state.talents-=offer.price;
  (state.talentShop??={})[id]=offer.rank+1;
  settleTalents(state);
  return true;
}
// Health is part of the journey's own total, so add only what is not in it yet.
export function settleTalents(state){
  const run=state.run,due=8*talentRankOf(state,'rock'),had=count(run.talentHealth);
  if(due===had)return 0;
  run.maxHp=Math.max(1,run.maxHp+due-had);
  if(run.hp>0)run.hp=Math.max(1,Math.min(run.maxHp,run.hp+due-had));
  run.talentHealth=due;
  return due-had;
}
export function talentStats(state){
  const at=id=>talentRankOf(state,id),rock=at('rock'),blade=at('blade'),step=at('step'),rise=at('rise');
  return {damage:1+.03*blade,mana:5*at('well'),dashes:1+step,revive:rise>0&&state.run?.talentRiseUsed!==true,
    // The road answers strength with strength; gifts ease the walk, not the war.
    answer:{life:1+.021*blade+.03*step+.008*at('well'),damage:1+.026*rock+.05*rise+.02*step}};
}
export const everyRooms=5;
export function roomTalents(state,room){
  const wins=count(state.run.battleWins);
  const base=room.kind==='boss'?4:['elite','mid','ordeal','antipasTrial'].includes(room.kind)||room.event?.status==='active'?2:1;
  const milestone=wins>0&&wins%everyRooms===0;
  return {base,bonus:milestone?Math.min(6,1+Math.floor(wins/10))+talentRankOf(state,'trade'):0};
}
// Called once for each freshly cleared room, after battleWins has counted it.
export function payRoom(state,room){
  const {base,bonus}=roomTalents(state,room),won=base+bonus,run=state.run;
  state.talents=Math.min(1e8,count(state.talents)+won);
  run.roomTalents=count(run.roomTalents)+won;run.paidRooms=count(run.paidRooms)+1;
  return {won,bonus};
}
// First steps of a new journey.
export function talentProvisions(state){
  const {run}=state,gold=45*talentRankOf(state,'purse'),oil=run.vows?.fasting?0:talentRankOf(state,'oil');
  if(run.talentProvided)return '';
  run.talentProvided=true;
  run.gold=count(run.gold)+gold;run.potions=count(run.potions)+oil;
  return [gold&&'골드 '+gold,oil&&'기름병 '+oil].filter(Boolean).join(' · ');
}
