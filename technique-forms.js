import {selectedTechnique,techniqueChoices,techniqueOwned} from './techniques.js';

// Skill variants were folded into the four mastery steps of each skill.
// The registry stays so older saves that name a form still load cleanly.
const profiles={};
const weapons=['sword','greatsword','bow','scales','wand'];
const slotKey=(weapon,slot,id)=>`${weapon}:${slot}:${id}`;
const definitions=new Map();
for(const weapon of weapons)for(const slot of [0,1])for(const technique of techniqueChoices(weapon,slot)){
  const key=slotKey(weapon,slot,technique.id);
  const forms=profiles[key]||profiles[technique.id];
  if(forms)definitions.set(key,[...forms].map(form=>({...form,path:`form:${key}:${form.id}`,
    artTechnique:technique.id,techniqueSlot:slot})));
}
const paths=new Set([...definitions.values()].flatMap(forms=>forms.map(form=>form.path)));
export const isTechniqueFormPath=path=>paths.has(path);
const refinementPath=form=>`refine:${form.path.slice(5)}`;
const refinementPaths=new Set([...definitions.values()].flatMap(forms=>forms.filter(form=>form.refinement).map(refinementPath)));
export const isTechniqueRefinementPath=path=>refinementPaths.has(path);
export const maxTechniqueRefinementRank=3;

export function techniqueFormRefinementMax(form){
  const refinement=form?.refinement;
  if(!refinement)return 0;
  return Array.isArray(refinement.description)?Math.min(maxTechniqueRefinementRank,refinement.description.length):2;
}

export function techniqueFormRefinementRank(run,form){
  if(!form?.refinement)return 0;
  const rank=run.artTraining?.[refinementPath(form)];
  return Number.isSafeInteger(rank)?Math.max(0,Math.min(techniqueFormRefinementMax(form),rank)):0;
}

export function techniqueRefinementCard(run,slot){
  const form=selectedTechniqueForm(run,slot);
  const rank=techniqueFormRefinementRank(run,form);
  const maxRank=techniqueFormRefinementMax(form);
  if(rank>=maxRank)return null;
  const {description}=form.refinement;
  return {...form.refinement,description:Array.isArray(description)?description[rank]:description,
    path:refinementPath(form),rank:rank+1,maxRank,
    artTechnique:form.artTechnique,techniqueSlot:slot,formName:form.name,formRefinement:true,combo:form.combo};
}

export function techniqueForms(run,slot,id=selectedTechnique(run,slot)?.id){
  return definitions.get(slotKey(run.weapon||'sword',slot,id))||[];
}
const owned=(run,form)=>!!form&&run.artTraining?.[form.path]===1;

export function techniqueFormOwned(run,slot,id,techniqueId){
  return owned(run,techniqueForms(run,slot,techniqueId).find(form=>form.id===id));
}

export function selectedTechniqueForm(run,slot,id=selectedTechnique(run,slot)?.id){
  const selected=run.techniqueFormLoadout?.[slotKey(run.weapon||'sword',slot,id)];
  return techniqueForms(run,slot,id).find(form=>form.id===selected&&owned(run,form))||null;
}

export function equipTechniqueForm(run,slot,formId){
  if(slot!==0&&slot!==1)return false;
  const technique=selectedTechnique(run,slot);
  if(!technique||!techniqueOwned(run,slot,technique.id))return false;
  if(formId!==null&&!techniqueFormOwned(run,slot,formId,technique.id))return false;
  const key=slotKey(run.weapon||'sword',slot,technique.id),loadout={...run.techniqueFormLoadout};
  if(formId===null)delete loadout[key];
  else loadout[key]=formId;
  if(Object.keys(loadout).length)run.techniqueFormLoadout=loadout;
  else delete run.techniqueFormLoadout;
  return true;
}

export function learnTechniqueForm(run,slot,id){
  if(slot!==0&&slot!==1)return false;
  const technique=selectedTechnique(run,slot);
  const form=techniqueForms(run,slot,technique?.id).find(choice=>choice.id===id);
  if(!form||owned(run,form)||!techniqueOwned(run,slot,technique.id))return false;
  run.artTraining={...run.artTraining,[form.path]:1};
  return equipTechniqueForm(run,slot,id);
}

export function normalizeTechniqueForms(run){
  const loadout={};
  for(const [key,id] of Object.entries(run.techniqueFormLoadout||{})){
    if(!key.startsWith((run.weapon||'sword')+':'))continue;
    const form=definitions.get(key)?.find(choice=>choice.id===id);
    if(owned(run,form)&&techniqueOwned(run,form.techniqueSlot,form.artTechnique))loadout[key]=id;
  }
  if(Object.keys(loadout).length)run.techniqueFormLoadout=loadout;
  else delete run.techniqueFormLoadout;
}
