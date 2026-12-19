// A standalone boss course. Only a completed record goes into local storage.
// Card effects belong only to this course. Campaign trophies have no combat stats.
import {CHURCH_IDS,PROMISES} from './campaign.js';
import {bellRoles,bellStats} from './bell-trial.js';

export const sanctuaryKey='wao.sanctuaries.v1';
export const sanctuaries=CHURCH_IDS.length;
const gifts=Object.fromEntries(CHURCH_IDS.flatMap(church=>PROMISES[church].map(g=>[g.id,g])));
const cards={
  fruit:{hp:10,effect:'최대 모아치기를 쓰면 생명 10% 회복 (6초마다)'},
  crown:{hp:15,effect:'생명이 70% 이상이면 모든 공격 피해 +25%'},
  manna:{effect:'선택 즉시, 이후 성소 돌파마다 최대 생명의 20% 회복'},
  white_stone:{effect:'적마다 첫 타격 피해 2배, 6초 뒤 다시 발동'},
  iron_rod:{effect:'최대 모아치기마다 발밑에 충격파 발생 · 보스 경직 +30'},
  morning_star:{effect:'기술을 쓰면 가까운 적에게 폭발하는 별이 떨어짐 (4초마다)'},
  white_robe:{hp:12,effect:'피격을 한 번 막고 1.5초간 무적 (12초마다)'},
  life_book:{effect:'완벽 회피 시 마나 +30, 모든 기술 대기 시간 3초 단축'},
  pillar:{hp:18,effect:'모아치는 중에는 받는 피해가 60% 줄고 피격에 밀리지 않음'},
  seal:{power:3,effect:'기술을 세 번 쓸 때마다 방금 쓴 기술이 다시 준비되고 마나 +25'},
  second_life:{hp:12,effect:'도전당 한 번 치명상에서 생명과 마나를 모두 되찾고 3초간 무적'},
  throne:{power:5,effect:'보스에게 주는 피해 +20%, 보스 생명이 절반 이하면 +50%'}
};
const pairs=[
  ['fruit','crown'],['manna','white_stone'],['iron_rod','morning_star'],
  ['white_robe','life_book'],['pillar','seal'],['second_life','throne']
];
export function sanctuaryGift(id){
  const {effect,hp,power}=cards[id];
  return {...gifts[id],effect:effect+(hp?' · 최대 생명 +'+hp:'')+(power?' · 공격력 +'+power:'')};
}
export function beginSanctuaries(weapon){
  if(!Object.hasOwn(bellRoles,weapon))
    throw new RangeError('직업을 확인하세요.');
  const route=CHURCH_IDS.map((church,i)=>({
    church,id:i+1,kind:'boss',layoutEdition:i%3,layoutSeed:3200+i,rank:i,round:i
  }));
  return {sanctuary:true,weapon,route,clears:[],trials:{weapon:bellRoles[weapon][1]},
    blessings:[],hp:180,maxHp:180,secondLifeUsed:false};
}
export function sanctuaryStats(run){
  const power=run.blessings.reduce((n,id)=>n+(cards[id].power||0),0);
  const base=bellStats(run);
  return {...base,maxHp:run.maxHp,attackBonus:base.attackBonus+power,
    churchPowers:[...run.blessings],churchBlessingCount:run.blessings.length,secondLifeUsed:run.secondLifeUsed};
}
export function sanctuaryOffers(run){
  const n=run.clears.length;
  return n===run.blessings.length+1&&n<sanctuaries?pairs[n-1].map(sanctuaryGift):[];
}
export function clearSanctuary(run,stage,seconds,hero){
  if(stage.finished||stage.round!==run.clears.length||stage.round!==run.blessings.length||
    run.route[stage.round]?.church!==stage.church||!Number.isFinite(hero.hp)||hero.hp<=0||
    !Number.isSafeInteger(stage.wounds)||stage.wounds<0||!Number.isSafeInteger(stage.rings)||stage.rings<0||
    !Number.isFinite(seconds)||seconds<=0||!Number.isSafeInteger(Math.round(seconds*1000)))return false;
  stage.finished=true;
  run.clears.push({ms:Math.max(1,Math.round(seconds*1000)),wounds:stage.wounds,rings:stage.rings});
  run.secondLifeUsed=run.secondLifeUsed||!!hero.secondLifeUsed;
  run.hp=Math.min(run.maxHp,Math.ceil(hero.hp)+(run.blessings.includes('manna')?Math.ceil(run.maxHp*.2):0));
  return true;
}
export function chooseBlessing(run,id){
  if(!sanctuaryOffers(run).some(g=>g.id===id))return false;
  run.blessings.push(id);
  const gain=cards[id].hp||0;
  run.maxHp+=gain;
  run.hp=Math.min(run.maxHp,run.hp+gain+(id==='manna'?Math.ceil(run.maxHp*.2):0));
  return true;
}
export const sanctuaryTime=ms=>(ms/1000).toFixed(1)+'초';
export function sanctuaryTotal(run){
  return run.clears.reduce((score,stage)=>({ms:score.ms+stage.ms,wounds:score.wounds+stage.wounds,
    perfect:score.perfect+Number(!stage.wounds)}),{ms:0,wounds:0,perfect:0});
}
export function sanctuaryRecords(raw){
  const board={};
  try{
    const records=JSON.parse(raw);
    for(const weapon of Object.keys(bellRoles)){
      const rec=records?.[weapon];
      if(!rec||!Number.isSafeInteger(rec.ms)||rec.ms<sanctuaries||!Number.isSafeInteger(rec.wounds)||rec.wounds<0||
          !Number.isInteger(rec.perfect)||rec.perfect<0||rec.perfect>sanctuaries||
          rec.wounds<sanctuaries-rec.perfect||(rec.perfect===sanctuaries)!==(rec.wounds===0))continue;
      board[weapon]={ms:rec.ms,wounds:rec.wounds,perfect:rec.perfect};
    }
  }catch{}
  return board;
}
export function recordSanctuaries(board,run){
  if(run.clears.length!==sanctuaries)return false;
  const next=sanctuaryTotal(run),last=board[run.weapon];
  if(last&&(last.ms<next.ms||last.ms===next.ms&&last.wounds<=next.wounds))return false;
  board[run.weapon]=next;
  return true;
}
