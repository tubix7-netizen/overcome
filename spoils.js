// Spoils: things the pilgrim strips from fallen foes. They do nothing in battle;
// they are carried to a merchant and turned into gold for gear and the anvil.
export const spoilGrades={common:'흔한 전리품',rare:'귀한 전리품',epic:'값진 전리품',legend:'보물 전리품'};
export const spoils={
  hide:{name:'찢긴 짐승 가죽',grade:'common',value:5},
  arrowhead:{name:'녹슨 화살촉',grade:'common',value:4},
  potsherd:{name:'깨진 질그릇 조각',grade:'common',value:3,ref:'욥 2:8'},
  fang:{name:'들짐승의 송곳니',grade:'common',value:6},
  lepta:{name:'렙돈 동전 꾸러미',grade:'common',value:7,ref:'막 12:42'},
  sackcloth:{name:'해진 베옷 조각',grade:'common',value:4},
  earring:{name:'은 귀고리',grade:'rare',value:18,ref:'삿 8:24'},
  spice:{name:'향품 주머니',grade:'rare',value:22,ref:'창 37:25'},
  idolShard:{name:'부서진 우상 조각',grade:'rare',value:16,ref:'삼상 5:4'},
  mirror:{name:'놋 거울',grade:'rare',value:26,ref:'출 38:8'},
  purple:{name:'자색 옷감 두루마리',grade:'rare',value:28,ref:'행 16:14'},
  idolHead:{name:'금 신상의 머리',grade:'epic',value:70,ref:'단 2:32'},
  alabaster:{name:'향유 옥합',grade:'epic',value:85,ref:'막 14:3'},
  carbuncle:{name:'붉은 홍보석',grade:'epic',value:75,ref:'출 28:18'},
  silk:{name:'두로의 고운 비단',grade:'epic',value:64,ref:'겔 27:16'},
  signet:{name:'왕의 인장 반지',grade:'legend',value:220,ref:'에 8:2'},
  ophir:{name:'오빌의 금덩이',grade:'legend',value:260,ref:'왕상 9:28'}
};
const gradeOrder=['legend','epic','rare','common'];
// Cumulative odds [legend, epic, rare] for ordinary foes, captains and bosses.
const spoilOdds=[[.003,.03,.18],[.012,.08,.36],[.04,.20,.62]];
export const isSpoil=id=>typeof id==='string'&&Object.hasOwn(spoils,id);
export function rollSpoil(random,bias=0){
  const odds=spoilOdds[Math.max(0,Math.min(spoilOdds.length-1,bias|0))],roll=random();
  const grade=roll<odds[0]?'legend':roll<odds[1]?'epic':roll<odds[2]?'rare':'common';
  const pool=Object.keys(spoils).filter(id=>spoils[id].grade===grade);
  return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
}
export function ensureSpoils(run){
  const bag=run.spoils&&typeof run.spoils==='object'&&!Array.isArray(run.spoils)?run.spoils:{};
  const clean={};
  for(const [id,count] of Object.entries(bag)){
    const n=Number.isFinite(Number(count))?Math.min(9999,Math.max(0,Math.floor(Number(count)))):0;
    if(isSpoil(id)&&n>0)clean[id]=n;
  }
  run.spoils=clean;
  return clean;
}
export function grantSpoil(run,id,count=1){
  if(!isSpoil(id))return false;
  const bag=ensureSpoils(run);
  bag[id]=Math.min(9999,(bag[id]||0)+Math.max(1,Math.floor(count)));
  return true;
}
// A purse-wise pilgrim (gold find) also haggles better for spoils.
export const spoilPrice=(id,goldBonus=0)=>Math.max(1,Math.round(spoils[id].value*(1+Math.max(0,goldBonus||0))));
export function spoilEntries(run,goldBonus=0){
  const bag=ensureSpoils(run);
  return Object.entries(bag).sort(([a],[b])=>gradeOrder.indexOf(spoils[a].grade)-gradeOrder.indexOf(spoils[b].grade)||spoils[b].value-spoils[a].value)
    .map(([id,count])=>{
      const {name,grade,ref}=spoils[id],unit=spoilPrice(id,goldBonus);
      return {id:'spoil:'+id,spoil:id,kind:'spoil',name,rar:grade,rarity:spoilGrades[grade],count,unit,total:unit*count,ref:ref||''};
    });
}
export function spoilWorth(run,goldBonus=0){
  return spoilEntries(run,goldBonus).reduce((sum,entry)=>sum+entry.total,0);
}
export function spoilCount(run){
  return Object.values(ensureSpoils(run)).reduce((sum,n)=>sum+n,0);
}
// Sells every piece of one kind of spoil, or the whole sack when no id is given.
export function sellSpoilStack(run,id,goldBonus=0){
  const bag=ensureSpoils(run);
  const ids=id===undefined?Object.keys(bag):isSpoil(id)&&bag[id]?[id]:[];
  let gold=0,count=0;
  for(const key of ids){
    gold+=spoilPrice(key,goldBonus)*bag[key];count+=bag[key];
    delete bag[key];
  }
  run.gold=(Number.isFinite(run.gold)?run.gold:0)+gold;
  return {gold,count};
}
