import {CHURCH_IDS,FINAL_IDS} from './campaign.js';

const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
const inVillage=run=>run?.phase==='hub'&&!run.map&&!run.visitingVillage&&run.hp>0;
const ended=run=>['defeat','complete'].includes(run?.phase);

// Earlier saves tracked completions, letters, recent journeys and unique key
// rolls separately. Use the largest known lower bound, never sum overlapping logs.
function historicBosses(state){
  const run=state.run||{},records=state.runRecords||[];
  const cycles=Math.max(count(state.cycle),records.filter(r=>r.outcome==='complete').length);
  const finished=cycles*(CHURCH_IDS.length+FINAL_IDS.length);
  const rests=records.filter(r=>r.outcome!=='complete');
  const churches=rests.reduce((n,r)=>n+Math.min(CHURCH_IDS.length,count(r.churches)),0);
  const finals=rests.reduce((n,r)=>n+Math.min(FINAL_IDS.length,count(r.finals)),0);
  const live=run.phase!=='complete';
  const pending=live&&run.map?.rooms?.some(room=>room.kind==='boss'&&room.cleared)?1:0;
  const letters=Math.max(count(state.letters),cycles*CHURCH_IDS.length+churches+(live?run.clearedChurches?.length||0:0));
  const known=letters+cycles*FINAL_IDS.length+finals+(live?run.clearedFinals?.length||0:0)+pending;
  const keys=Object.values(state.chestKeys?.areas||{}).filter(entry=>entry.boss).length;
  return Math.max(known,finished+(live?keys:0));
}

export function journeyTotals(state){
  const run=state.run;
  return {kills:count(state.totalKills)+(ended(run)?0:count(run?.kills)),bosses:count(state.bossKills)};
}

export function recordRetreat(state){
  // Only the newly earned difference disappears on entry-loadout rollback.
  const {run}=state;
  state.totalKills=count(state.totalKills)+Math.max(0,count(run.kills)-count(run.entryLoadout.kills));
}

const traits=[
  {id:'merchant',name:'행상의 밑천',description:'첫 출발 때 골드 70을 챙깁니다.',requirement:'첫 패배 또는 보스 1회 격파',
    available:(s,t)=>count(s.deaths)>0||t.bosses>=1,key:'gold',amount:70,receipt:'70골드'},
  {id:'scribe',name:'서기관의 제비',description:'첫 출발 때 은혜를 다시 뽑을 기회를 1회 더 얻습니다.',requirement:'누적 처치 75',
    available:(s,t)=>t.kills>=75,key:'rerolls',amount:1,receipt:'은혜 다시 뽑기 +1회'},
  {id:'artisan',name:'장인의 꾸러미',description:'첫 출발 때 장비 제작에 쓸 정금 2개를 받습니다.',requirement:'보스 5회 격파',
    available:(s,t)=>t.bosses>=5,key:'goldDust',amount:2,receipt:'정금 +2개'}
];

export function traitOptions(state){
  const totals=journeyTotals(state);
  return traits.map(({id,name,description,requirement,available})=>{
    const unlocked=available(state,totals);
    return {id,name,description,requirement,unlocked,selected:unlocked&&state.startTrait===id};
  });
}

export function selectTrait(state,id){
  const option=traitOptions(state).find(o=>o.id===id);
  if(!inVillage(state.run)||!option?.unlocked)return false;
  state.startTrait=option.selected?null:id;
  return true;
}

export function hasDeparted(run){
  return run.departed===true||!!run.map||run.lastChurchSeed!=null||!!run.battleWins||!!run.clearedChurches?.length;
}

export function firstDeparture(state){
  const {run}=state;
  if(!inVillage(run)||hasDeparted(run))return '';
  run.departed=true;
  const trait=traits.find(t=>t.id===state.startTrait&&t.available(state,journeyTotals(state)));
  if(!trait)return '';
  run[trait.key]=count(run[trait.key])+trait.amount;
  run.departureGift=trait.name+' · '+trait.receipt;
  return run.departureGift;
}

const buildings=[
  {id:'well',name:'보급소 약장',benefit:'기름병 1개',key:'potions',amount:1},
  {id:'archive',name:'서고 필사대',benefit:'은혜 다시 뽑기 1회',key:'rerolls',amount:1},
  {id:'forge',name:'공방 회수대',benefit:'정금 2개',key:'goldDust',amount:2}
];
const prices=[3,8,15],milestones=[1,3,5];
const buildingRank=(state,id)=>Math.min(count(state.facilities?.[id]),prices.length);

export function facilityOptions(state){
  return buildings.map(({id,name,benefit})=>{
    const rank=buildingRank(state,id),price=prices[rank]??null;
    const levels=milestones.slice(0,Math.min(rank+1,prices.length)).join('·');
    return {id,name,rank,price,unlocked:true,requirement:rank+' / '+prices.length+'단계',
      description:(price?'확장 후 ':'')+'서로 다른 교회 '+levels+'곳을 정화할 때마다 '+benefit+' 지급.',
      canBuy:price!=null&&state.talents>=price&&inVillage(state.run)};
  });
}

export function upgradeFacility(state,id){
  const option=facilityOptions(state).find(o=>o.id===id);
  if(!option?.canBuy)return false;
  state.talents-=option.price;
  (state.facilities??={})[id]=option.rank+1;
  return true;
}

// Called only as a distinct church is added to this run.
export function deliverSupplies(state){
  const {run}=state,index=milestones.indexOf(run.clearedChurches.length);
  const gifts=[];
  if(index>=0)for(const {id,benefit,key,amount} of buildings){
    if(buildingRank(state,id)<=index)continue;
    run[key]=count(run[key])+amount;
    gifts.push(benefit);
  }
  return gifts;
}

export function normalizeLegacy(state){
  const {run}=state;
  state.totalKills=count(state.totalKills);
  state.bossKills=state.bossKills==null?historicBosses(state):count(state.bossKills);
  state.deaths=count(state.deaths);
  run.kills=count(run.kills);
  run.departed=hasDeparted(run);
  if(run.entryLoadout)run.entryLoadout.departed=true;
  state.startTrait=traitOptions(state).find(t=>t.selected)?.id||null;
  state.facilities=Object.fromEntries(buildings.map(({id})=>[id,buildingRank(state,id)]));
}
