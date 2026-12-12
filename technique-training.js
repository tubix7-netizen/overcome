import {spellAt} from './spellbook.js';
import {selectedTechnique,techniqueChoices} from './techniques.js';

// Skill mastery is one shared rank per weapon slot. Swapping skills inside a
// slot keeps the rank; each skill spells out what every rank changes.
export const maxTechniqueRank=4;
const weapons=['sword','greatsword','bow','scales','wand'];
const pathFor=(weapon,slot)=>`mastery:${weapon}:${slot}`;
const legacyPathFor=(weapon,slot,id)=>`${pathFor(weapon,slot)}:${id}`;
const shared=new Set(weapons.flatMap(weapon=>[0,1].map(slot=>pathFor(weapon,slot))));
shared.add('mastery:scales:2');
const legacyPattern=/^mastery:(sword|greatsword|bow|scales|wand):([01]):[a-z-]+$/;
const legacyShared=path=>{
  const match=legacyPattern.exec(path);
  return match?pathFor(match[1],Number(match[2])):null;
};

export const techniqueTrainingPath=path=>shared.has(path)?path:legacyShared(path);
export const isTechniqueTraining=path=>techniqueTrainingPath(path)!==null;
export function migratedTechniqueTrainingPath(path,weapon){
  if(weapons.includes(weapon)&&(path==='first'||path==='second'))return pathFor(weapon,Number(path==='second'));
  return techniqueTrainingPath(path);
}

function rankAt(training,path){
  const stored=training?.[path];
  return Number.isSafeInteger(stored)?Math.max(0,Math.min(maxTechniqueRank,stored)):0;
}

export function normalizeTechniqueTraining(run){
  const training={...run.artTraining},legacy=new Map();
  for(const path of Object.keys(training)){
    const target=migratedTechniqueTrainingPath(path,run.weapon);
    if(!target||target===path)continue;
    // Old skills could each earn ranks separately. The shared slot and
    // first/second aliases may already reflect those same purchases.
    if(legacyPattern.test(path))legacy.set(target,(legacy.get(target)||0)+rankAt(training,path));
    else training[target]=Math.max(rankAt(training,target),rankAt(training,path));
    delete training[path];
  }
  for(const [target,total] of legacy)training[target]=Math.max(rankAt(training,target),Math.min(maxTechniqueRank,total));
  // A legacy or transferred summoning rank is a single point, just like
  // choosing either focus in the deck. Keep any existing allocation.
  if(run.weapon==='wand'){
    let host=rankAt(training,'summon:host'),might=rankAt(training,'summon:might');
    const mastery=pathFor('wand',0),earned=rankAt(training,mastery);
    while(host+might<earned){
      if(host<=might)host++;
      else might++;
    }
    if(host)training['summon:host']=host;
    if(might)training['summon:might']=might;
    if(host+might)training[mastery]=Math.min(maxTechniqueRank,host+might);
  }
  run.artTraining=training;
}

export function techniqueRank(run,slot){
  return rankAt(run.artTraining,pathFor(run.weapon||'sword',slot));
}

export function techniqueTraining(run,slot,id=selectedTechnique(run,slot)?.id||'origin'){
  const weapon=run.weapon||'sword',path=pathFor(weapon,slot);
  const technique=spellAt(run,slot)||techniqueChoices(weapon,slot).find(entry=>entry.id===id);
  if(!technique)return null;
  return {path,rank:rankAt(run.artTraining,path),ranks:technique.ranks};
}

export function techniqueTrainingEffects(run,slot,id){
  return {rank:techniqueTraining(run,slot,id)?.rank||0};
}

export function techniqueTrainingPreview(run,slot,id,includeMastered=false){
  const tuning=techniqueTraining(run,slot,id);
  if(!tuning)return null;
  const {path,rank,ranks}=tuning;
  if(!includeMastered&&rank>=maxTechniqueRank)return null;
  const next=includeMastered?rank:rank+1;
  const learnedText=ranks.slice(0,rank).map((text,index)=>`${index+1}단계 · ${text}`).join(' ');
  const description=includeMastered?(learnedText||'아직 수련하지 않았습니다.'):ranks[next-1];
  return {path,rank:next,maxRank:maxTechniqueRank,behavior:`${next}단계 수련`,
    before:rank?`${rank}단계`:'미수련',after:`${next}단계`,description,ranks};
}

// Kept for older saves that still reference a per-technique path.
export {legacyPathFor};
