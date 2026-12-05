import {selectedTechnique,techniqueChoices} from './techniques.js';

export const maxTechniqueRank=4;
const stat=(key,label,per,unit,from=1)=>({key,label,per,unit,from});
const sword={
  '0:origin':[stat('range','검기 사거리',.85,'m'),stat('pierce','검기 관통',1,'회',3)],
  crosscut:[stat('radius','두 참격의 범위',.17,'m'),stat('power','둘째 참격 위력',.07,'%p')],
  'dawn-reprisal':[stat('range','왕복 참격 사거리',.66,'m'),stat('power','되돌아오는 참격 위력',.08,'%p'),stat('window','회피 후 되베기 기회',.30,'초')],
  '1:origin':[stat('duration','화염검 지속',.45,'초'),stat('power','마무리 베기 피해 배율',.05,'%p')],
  'pilgrim-guard':[stat('ward','피해를 막는 시간',.16,'초')],
  'watchful-step':[stat('range','옆걸음 거리',.14,'m'),stat('window','회피 시간',.035,'초'),stat('power','반격 위력',.06,'%p')]
};
const greatsword={
  '0:origin':[stat('radius','균열 반경',.16,'m')],
  'bell-breaker':[stat('range','파쇄 강타 사거리',.12,'m'),stat('poise','강타 경직',4,'')],
  'wheel-cleave':[stat('radius','회전 베기 반경',.18,'m'),stat('push','밀어내는 힘',.14,'')],
  'fault-hammer':[stat('radius','균열 강타 반경',.19,'m'),stat('poise','강타 경직',3.5,'')],
  '1:origin':[stat('ward','불기둥 보호 시간',.25,'초')],
  'iron-stance':[stat('ward','반격 자세 지속',.11,'초'),stat('range','반격 반경',.17,'m'),stat('power','반격 위력',.08,'%p')],
  'stone-step':[stat('range','돌파 거리',.22,'m'),stat('ward','돌파 보호 시간',.09,'초')],
  anchor:[stat('radius','보루 반경',.16,'m'),stat('defense','보루 피해 감소',.05,'%p')],
  'gathering-standard':[stat('radius','끌어당기는 반경',.20,'m'),stat('pullTime','끌어당기는 시간',.105,'초'),stat('strikeRadius','깃발 충격 반경',.13,'m')]
};
const bow={
  '0:origin':[stat('arrows','부채꼴 화살',2,'발')],
  needle:[stat('pierceRetention','관통 후 남는 피해',.025,'%p')],
  skyfall:[stat('outerRadius','둘째 화살비 반경',.15,'m')],
  'crosswind-volley':[stat('pinTime','교차 명중 속박 시간',.10,'초')],
  '1:origin':[stat('speed','날개 이동 속도',.035,'%p')],
  'feather-step':[stat('retreat','후퇴 거리',.16,'m')],
  snare:[stat('slow','올가미 감속',.026,'%p')],
  'hunter-mark':[stat('mark','표식 적 추가 피해',.022,'%p')],
  'trail-mark':[stat('lateral','표식 발동에 필요한 옆 이동',-.13,'m')]
};
const scales={
  '0:origin':[stat('extraLinks','연쇄 추가 표적',1,'명')],
  verdict:[stat('burstRadius','탄환 폭발 반경',.15,'m')],
  confluence:[stat('outerRadius','두 번째 벼락 반경',.16,'m')],
  'forked-verdict':[stat('branchReach','갈래 번개 도달 거리',.22,'m')],
  '1:origin':[stat('slow','인장 감속',.035,'%p')],
  grounding:[stat('projectileDefense','장막 투사체 피해 감소',.04,'%p')],
  condenser:[stat('duration','전격 웅덩이 지속',.40,'초')],
  repulse:[stat('slow','밀어낸 적 감속',.032,'%p')],
  'weighing-field':[stat('radius','저울의 장 반경',.13,'m')]
};
const wand={
  '0:origin':[stat('hasteLevel','영의 사격 수련',1,'단계')],
  'guardian-spirit':[stat('lifeScale','수호령 지속 배율',.12,'배')],
  'spirit-bloom':[stat('outerRadius','둘째 영의 파동 반경',.18,'m')],
  'echo-seal':[stat('echoRadius','인장의 메아리 반경',.10,'m')],
  '1:origin':[stat('defense','구름기둥 피해 감소',.035,'%p')],
  attendant:[stat('defense','길동무 장막 피해 감소',.028,'%p')],
  relay:[stat('haste','집결한 영의 사격 속도',.11,'%p')],
  'spirit-haste':[stat('haste','격려한 영의 사격 속도',.13,'%p')],
  'spirit-lantern':[stat('familiarPower','등불 안 영의 탄환 피해',.025,'%p')]
};
const profiles={sword,greatsword,bow,scales,wand};
const pathFor=(weapon,slot)=>`mastery:${weapon}:${slot}`;
const legacyPathFor=(weapon,slot,id)=>`${pathFor(weapon,slot)}:${id}`;
const legacyBySlot=new Map(Object.keys(profiles).flatMap(weapon=>[0,1].map(slot=>[pathFor(weapon,slot),
  techniqueChoices(weapon,slot).map(({id})=>legacyPathFor(weapon,slot,id))])));
const legacyPaths=new Map([...legacyBySlot].flatMap(([shared,paths])=>paths.map(path=>[path,shared])));

export const techniqueTrainingPath=path=>legacyPaths.get(path)||(legacyBySlot.has(path)?path:null);
export const isTechniqueTraining=path=>techniqueTrainingPath(path)!==null;

function rankAt(training,path){
  const stored=training?.[path];
  return Number.isSafeInteger(stored)?Math.max(0,Math.min(maxTechniqueRank,stored)):0;
}

export function normalizeTechniqueTraining(run){
  if(!Object.keys(run.artTraining||{}).some(path=>legacyPaths.has(path)))return;
  const training={...run.artTraining};
  for(const path of Object.keys(training)){
    const shared=legacyPaths.get(path);
    if(!shared)continue;
    const rank=Math.max(rankAt(training,shared),rankAt(training,path));
    if(rank)training[shared]=rank;
    delete training[path];
  }
  run.artTraining=training;
}
const value=(entry,rank)=>entry.per===1&&entry.from>1?Number(rank>=entry.from):entry.per*rank;
const amount=(entry,rank)=>{
  const n=Number((value(entry,rank)*(entry.unit==='%p'?100:1)).toFixed(3));
  return (n>0?'+':'')+n+entry.unit;
};

export function techniqueTraining(run,slot,id=selectedTechnique(run,slot)?.id||'origin'){
  const weapon=run.weapon||'sword',path=pathFor(weapon,slot);
  if(!legacyPaths.has(legacyPathFor(weapon,slot,id)))return null;
  const entries=profiles[weapon][id==='origin'?`${slot}:origin`:id];
  if(!entries)return null;
  const rank=Math.max(...[path,...legacyBySlot.get(path)].map(key=>rankAt(run.artTraining,key)));
  return {path,rank,entries};
}

export function techniqueTrainingEffects(run,slot,id){
  const tuning=techniqueTraining(run,slot,id);
  return Object.fromEntries((tuning?.entries||[]).map(entry=>[entry.key,value(entry,tuning.rank)]));
}

export function techniqueTrainingPreview(run,slot,id,includeMastered=false){
  const tuning=techniqueTraining(run,slot,id);
  if(!tuning)return null;
  const {path,rank,entries}=tuning,next=includeMastered?rank:Math.min(maxTechniqueRank,rank+1);
  const first=entries[0];
  const describe=entry=>entry.from>1&&next<entry.from?
    `${entry.from}단계에서 ${entry.label} ${amount(entry,entry.from)}`:`${entry.label} ${amount(entry,next)}`;
  return {path,rank:includeMastered?rank:rank+1,maxRank:maxTechniqueRank,behavior:first.label,
    before:amount(first,rank),after:amount(first,next),description:entries.map(describe).join(' · ')};
}
