// A standalone boss course. Only a completed record goes into local storage.
// All combat effects use the same definitions as the pilgrim's blessings.
import {CHURCH_IDS,PROMISES} from './campaign.js';
import {hpGifts,powerGifts} from './journey.js';
import {bellRoles,bellStats} from './bell-trial.js';
import {secretChoices} from './secrets.js';

export const sanctuaryKey='wao.sanctuaries.v1';
export const sanctuaries=CHURCH_IDS.length;
const gifts=Object.fromEntries(CHURCH_IDS.flatMap(church=>PROMISES[church].map(g=>[g.id,g])));
const pairs=[
  ['fruit','crown'],['manna','white_stone'],['iron_rod','morning_star'],
  ['white_robe','life_book'],['pillar','seal'],['second_life','throne']
];
export function sanctuaryGift(id){
  const gift=gifts[id];
  return {...gift,effect:gift.effect.split(' · 기도 제단')[0].replace('여정당','도전당')
    .replace('전투방을 정화할 때마다','선택 즉시, 이후 성소 돌파마다')};
}
export function beginSanctuaries(weapon,secret){
  if(!Object.hasOwn(bellRoles,weapon)||!secretChoices(weapon).some(item=>item.id===secret))
    throw new RangeError('직업과 비전을 확인하세요.');
  const route=CHURCH_IDS.map((church,i)=>({
    church,id:i+1,kind:'boss',layoutEdition:i%3,layoutSeed:3200+i,rank:i,round:i
  }));
  return {sanctuary:true,weapon,secret,route,clears:[],trials:{weapon:bellRoles[weapon][2]},
    blessings:[],hp:180,maxHp:180,secondLifeUsed:false};
}
export function sanctuaryStats(run){
  const power=run.blessings.reduce((n,id)=>n+(powerGifts[id]||0),0);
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
  const gain=hpGifts[id]||0;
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
          rec.wounds<sanctuaries-rec.perfect||(rec.perfect===sanctuaries)!==(rec.wounds===0)||
          !secretChoices(weapon).some(item=>item.id===rec.secret))continue;
      board[weapon]={ms:rec.ms,wounds:rec.wounds,perfect:rec.perfect,secret:rec.secret};
    }
  }catch{}
  return board;
}
export function recordSanctuaries(board,run){
  if(run.clears.length!==sanctuaries)return false;
  const next=sanctuaryTotal(run),last=board[run.weapon];
  if(last&&(last.ms<next.ms||last.ms===next.ms&&last.wounds<=next.wounds))return false;
  board[run.weapon]={...next,secret:run.secret};
  return true;
}
