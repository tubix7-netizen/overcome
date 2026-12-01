import {weaponDeck,trainingRank,maxSaddleRank} from './arts.js';
// Slot upgrades persist; experience, grace and consumables belong to a single run.
export const UPGRADES = [
  ['hp','강건한 몸','최대 생명 +10',[4,7,10,14,18]],
  ['atk','연단된 손','무기 피해 +5%',[5,8,12,16,20]],
  ['potion','기름을 준비한 자','시작 물약 +1',[6,12]],
  ['gold','착한 청지기','시작 골드 +40',[4,8,12]],
  ['reroll','두루마리 지혜','여정마다 은혜 다시 뽑기 +1',[5,9,14]],
  ['luck','은혜 위에 은혜','희귀·전설 은혜를 만날 확률 증가',[8,14,20]],
  ['wisdom','지혜를 얻으라','획득 경험치 +15%',[5,9,13]],
  ['dash','두 번째 숨','독수리 날개 획득 후 대시 2회 연속',[22]],
  ['hope','부활의 소망','여정마다 한 번, 최대 생명 60%로 부활',[35]]
].map(([id,name,description,cost])=>({id,name,description,cost,max:cost.length}));

const GRACES=[
  {id:'vigor',name:'강건함',description:'이번 여정의 최대 생명 +8',tier:'일반',health:8},
  {id:'strength',name:'담대함',description:'이번 여정의 무기 피해 +4%',tier:'일반',attack:.04},
  {id:'provision',name:'여행자의 양식',description:'물약 1개와 골드 12 획득',tier:'일반',potions:1,gold:12},
  {id:'mercy',name:'위로',description:'이후 전투방을 마칠 때마다 생명 2 회복',tier:'일반',heal:2},
  {id:'endurance',name:'견고한 반석',description:'최대 생명 +14, 생명 10 추가 회복',tier:'희귀',health:14,instantHeal:10},
  {id:'zeal',name:'뜨거운 열심',description:'이번 여정의 무기 피해 +8%',tier:'희귀',attack:.08},
  {id:'abundance',name:'넘치는 잔',description:'물약 2개와 골드 28 획득',tier:'희귀',potions:2,gold:28},
  {id:'radiance',name:'새벽의 은혜',description:'최대 생명 +12, 무기 피해 +9%',tier:'전설',health:12,attack:.09},
  {id:'river',name:'생명수의 강',description:'생명 전부 회복, 이후 전투방마다 생명 6 회복',tier:'전설',heal:6,fullHeal:true}
];
const gifts=new Map(GRACES.map(g=>[g.id,g]));
const nonnegative=n=>Math.max(0,Math.floor(Number(n)||0));
const rank=(state,id)=>Math.min(UPGRADES.find(u=>u.id===id)?.max||0,nonnegative(state.upgrades?.[id]));
const xpGoal=level=>level===1?9:18+8*(level-1);
export const OMENS={
  fire_rain:{name:'불비',description:'타오르는 바닥이 나타납니다.'},
  frenzy:{name:'광란',description:'적의 움직임과 공격이 빨라집니다.'},
  quake:{name:'지진',description:'갈라진 바닥을 지나면 피해를 입습니다.'},
  locust:{name:'황충',description:'황충이 모인 자리를 피하세요.'},
  rain:{name:'단비',description:'전투를 마치면 최대 생명의 12%를 회복합니다.'}
};
export function rollOmen(kind,random=Math.random){
  if(!['normal','elite','mid','boss'].includes(kind)||random()>=.28)return null;
  const ids=Object.keys(OMENS);
  return ids[Math.min(ids.length-1,Math.floor(random()*ids.length))];
}

export function applyStartingGrowth(state){
  const run=state.run;
  state.upgrades??={};
  run.level=Math.max(1,nonnegative(run.level));
  run.xp=nonnegative(run.xp);
  run.nextXp=xpGoal(run.level);
  run.graces=Array.isArray(run.graces)?run.graces:[];
  run.gracePending=nonnegative(run.gracePending);
  run.rerolls=nonnegative(run.rerolls);
  run.gold=nonnegative(run.gold);
  run.potions=nonnegative(run.potions);
  if(!run.growthStarted){
    const hp=10*rank(state,'hp');
    run.maxHp+=hp;
    if(run.hp>0)run.hp=Math.min(run.maxHp,run.hp+hp);
    run.gold+=40*rank(state,'gold');
    run.potions+=rank(state,'potion');
    run.rerolls+=rank(state,'reroll');
    run.growthStarted=true;
  }
  return run;
}
export function upgradeOptions(state){
  const canShop=['hub','complete','defeat'].includes(state.run.phase)&&!state.run.map;
  return UPGRADES.map(u=>{
    const level=rank(state,u.id),price=u.cost[level]??null;
    return {...u,level,price,canBuy:canShop&&price!==null&&state.talents>=price};
  });
}
export function buyUpgrade(state,id){
  const choice=upgradeOptions(state).find(o=>o.id===id&&o.canBuy);
  if(!choice)return false;
  const run=applyStartingGrowth(state);
  state.talents-=choice.price;
  state.upgrades[id]=choice.level+1;
  if(id==='hp'){run.maxHp+=10;if(run.hp>0)run.hp+=10;}
  // Starting supplies can be claimed immediately at the very beginning of a journey.
  const fresh=run.phase==='hub'&&!run.battleWins&&!run.clearedChurches?.length;
  if(fresh&&id==='gold')run.gold+=40;
  if(fresh&&id==='potion')run.potions++;
  if(fresh&&id==='reroll')run.rerolls++;
  return true;
}
export function roomExperience(state,room){
  if(!room||room.growthClaimed)return 0;
  const base={normal:9,elite:15,mid:19,boss:27}[room.kind]||0;
  return Math.round(base*(1+.15*rank(state,'wisdom')));
}
export function grantRoomGrowth(state,room){
  const total=roomExperience(state,room);
  if(!total)return 0;
  const run=applyStartingGrowth(state);
  room.growthClaimed=true;
  run.graceSeed??=Math.random().toString(36).slice(2);
  run.xp+=total;
  while(run.xp>=run.nextXp){
    run.xp-=run.nextXp;run.level++;run.nextXp=xpGoal(run.level);run.gracePending++;
  }
  const graceHeal=run.graces.reduce((v,id)=>v+(gifts.get(id)?.heal||0),0);
  const rain=room.omen==='rain'?Math.ceil(run.maxHp*.12):0;
  run.hp=Math.min(run.maxHp,run.hp+graceHeal+rain);
  return total;
}
function chooser(seed){
  let n=302889;
  for(const ch of String(seed))n=Math.imul(n^ch.charCodeAt(0),16777619);
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function graceOptions(state){
  const run=state.run;
  if(!run.gracePending)return [];
  const random=chooser([run.graceSeed||'journey',run.graceRoll||0,run.graces?.length||0].join('/'));
  const luck=rank(state,'luck');
  const deck=GRACES.slice(),picks=[];
  while(picks.length<3){
    const weights=deck.map(g=>g.tier==='전설'?.13+.095*luck:g.tier==='희귀'?.52+.15*luck:1);
    let roll=random()*weights.reduce((a,b)=>a+b,0),i=0;
    for(;i<weights.length-1;i++)if((roll-=weights[i])<0)break;
    picks.push(deck.splice(i,1)[0]);
  }
  const pool=weaponDeck(run).filter(card=>card.path!=='saddle'||card.rank<=maxSaddleRank);
  return picks.map((gift,index)=>{
    const partners=index===0?pool.filter(card=>card.completesPair):[];
    const candidates=partners.length&&random()<.65?partners:pool;
    const art=candidates[Math.floor(random()*candidates.length)];
    pool.splice(pool.indexOf(art),1);
    return {...gift,art};
  });
}
export function rerollGrace(state){
  const run=state.run;
  if(!run.gracePending||!run.rerolls)return false;
  run.rerolls--;run.graceRoll=(run.graceRoll||0)+1;return true;
}
export function chooseGrace(state,id){
  const g=graceOptions(state).find(o=>o.id===id);
  if(!g)return false;
  const run=applyStartingGrowth(state);
  run.artTraining={...run.artTraining,[g.art.path]:trainingRank(run,g.art.path)+1};
  run.gracePending--;run.graces.push(id);
  run.maxHp+=g.health||0;
  run.hp=g.fullHeal?run.maxHp:Math.min(run.maxHp,run.hp+(g.health||0)+(g.instantHeal||0));
  run.potions+=g.potions||0;run.gold+=g.gold||0;
  return true;
}
export function growthHero(state){
  const run=state.run;
  return {
    artTraining:run.artTraining||{},
    mountTier:Math.min(maxSaddleRank,trainingRank(run,'saddle')),
    damageMultiplier:1+.05*rank(state,'atk')+(run.graces||[]).reduce((v,id)=>v+(gifts.get(id)?.attack||0),0),
    maxDashes:rank(state,'dash')?2:1,
    reviveAvailable:rank(state,'hope')>0&&!run.reviveUsed
  };
}
export function useRevive(state){
  if(!growthHero(state).reviveAvailable)return false;
  const run=state.run;run.reviveUsed=true;run.hp=Math.max(1,Math.ceil(run.maxHp*.6));return true;
}
export function consumePotion(state,currentHp=state.run.hp){
  const run=state.run;
  if(!run.potions||currentHp<=0||currentHp>=run.maxHp)return 0;
  const heal=Math.min(run.maxHp-currentHp,Math.ceil(run.maxHp*.35));
  run.potions--;run.hp=currentHp+heal;return heal;
}
