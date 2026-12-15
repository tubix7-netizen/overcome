// Daily course and session rules. No campaign slot or inventory participates.
import {covenantGear} from './covenant-gear.js';
export const bellRoles={
  sword:['검사','fourth-bell','covenantL1'],
  greatsword:['전사','rift-return','covenantL2'],
  bow:['궁수','bow-polaris','covenantL3'],
  scales:['마법사','living-whorl','covenantL5'],
  wand:['소환술사','censer-relay','covenantL4']
};
const churches=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'];
const first=[
  [['shade','shade','wisp'],['seer','shade','shade','wisp','wisp']],
  [['seer','shade','shade'],['shade','shade','seer','shade','wisp']],
  [['shade','wisp','wisp','wisp'],['seer','seer','shade','wisp']]
];
const second=[
  [['warden','shade','shade'],['seer','warden','shade','shade','wisp']],
  [['seer','seer','shade','shade'],['warden','warden','wisp','seer']],
  [['warden','seer','wisp','wisp'],['warden','shade','shade','shade','seer']]
];
const dayMs=86400000;
export const bellDate=(time=Date.now())=>new Date(time+9*3600000).toISOString().slice(0,10);
export function bellCourse(date){
  const seed=Math.floor(Date.parse(date+'T00:00:00Z')/dayMs);
  const route=[2,5,0].map((k,i)=>churches[(seed+k)%7]);
  const waves=[first[seed%3],second[Math.floor(seed/3)%3],null];
  return route.map((church,i)=>({
    church,id:1+(seed+i*3)%9,kind:i===2?'boss':'normal',layoutEdition:(seed+i)%3,
    layoutSeed:seed*19+i,waves:waves[i],limit:[0,1,3][i],
    // Three distinct slots per draft. No earlier pick is displaced.
    offers:i===2?[]:(i===0?[6,11,21]:[16,26,6]).map((start,k)=>
      'covenantL'+(start+(seed+2*k+3*i)%5))
  }));
}
export function freshBellStage(entry){
  return {...entry,meter:30,readyAt:0,rings:0,wounds:0,lastBeat:-Infinity};
}
export function chargeBell(stage,hit,time){
  if(hit.who==='hero'){if(hit.damage>0)stage.wounds++;return}
  // A passive hit alone never starts a beat. A familiar can still contribute
  // to the first ring on a room where it finishes the entire wave.
  if(hit.who!=='enemy'||hit.damage<=0||hit.tick||time-stage.lastBeat<.12)return;
  if(hit.passive){
    if(hit.killed&&!stage.rings)stage.meter=Math.min(100,stage.meter+10);
    return;
  }
  stage.lastBeat=time;
  stage.meter=Math.min(100,stage.meter+(hit.charged||hit.kind==='deflect'?40:hit.kind==='skill'?30:20));
}
export function beginBells(weapon,date=bellDate()){
  if(!Object.hasOwn(bellRoles,weapon))throw Error('Unknown calling');
  return {weapon,date,route:bellCourse(date),clears:[],trials:{weapon:bellRoles[weapon][2]},hp:180};
}
// The hero is rebuilt on each floor. Carry health, equipment and choices,
// but never carry pending damage, temporary statuses or cooldowns.
export function bellStats(run){
  return {hp:run.hp,maxHp:180,attackBonus:7,damageMultiplier:1.1,incomingDamageMultiplier:.86,
    manaCapacity:32,manaRegen:1.5,cooldownReduction:.13};
}
export function bellOffers(run){
  const previous=run.route[run.clears.length-1];
  // Each draft starts with the weapon and one pick per earlier draft.
  if(!previous||previous.kind==='boss'||Object.keys(run.trials).length!==run.clears.length)return [];
  // The second draft can also offer a helm if none was taken earlier.
  return previous.offers.map(id=>run.trials[covenantGear[id].slot]?
    'covenantL'+(21+Number(id.slice("covenantL".length))%5):id);
}
export function pickBell(run,id){
  const slot=covenantGear[id]?.slot;
  if(!slot||run.trials[slot]||!bellOffers(run).includes(id))return false;
  run.trials[slot]=id;
  return true;
}
export function clearBell(run,stage,elapsed,health){
  if(stage.finished||run.clears.length>=3||health<=0)return;
  stage.finished=true;
  const stars=1+Number(stage.rings>0)+Number(stage.wounds<=stage.limit);
  run.clears.push({seconds:Math.ceil(elapsed),stars,rings:stage.rings,wounds:stage.wounds,limit:stage.limit});
  run.hp=Math.min(180,Math.ceil(health)+45);
}
export function bellResult(run){
  const stars=run.clears.reduce((n,f)=>n+f.stars,0);
  const seconds=run.clears.reduce((n,f)=>n+f.seconds,0);
  return {stars,seconds};
}
export const bellKey='wao.bells.v1';
export function bellRecords(raw,date){
  const best={};
  try{
    const saved=JSON.parse(raw);
    if(saved?.date===date)for(const weapon of Object.keys(bellRoles)){
      const rec=saved.best?.[weapon];
      if(rec&&Number.isInteger(rec.stars)&&rec.stars>=3&&rec.stars<=9&&Number.isSafeInteger(rec.seconds)&&rec.seconds>0)
        best[weapon]={stars:rec.stars,seconds:rec.seconds};
    }
  }catch{}
  return {date,best};
}
export function finishBells(board,run){
  if(run.clears.length!==3||board.date!==run.date)return false;
  const result=bellResult(run),saved=board.best[run.weapon];
  if(saved&&(saved.stars>result.stars||saved.stars===result.stars&&saved.seconds<=result.seconds))return false;
  board.best[run.weapon]=result;return true;
}
