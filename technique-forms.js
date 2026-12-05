import {selectedTechnique,techniqueChoices,techniqueOwned} from './techniques.js';
import {meleeForms} from './forms-melee.js';
import {rangedForms} from './forms-ranged.js';
import {spiritForms} from './forms-spirit.js';
import {swordForms} from './forms-sword.js';

const profiles={
  'sword:0:origin':[
    {id:'fan-blades',name:'갈래 빛살',description:'좁은 검기 세 발을 부채꼴로 한꺼번에 날립니다. 같은 적에게는 먼저 닿은 한 발만 맞습니다.',
      refinement:{name:'끝까지 뻗는 갈래',description:'강화 단계마다 양옆 검기가 3.7° 더 벌어지고 1.15m 더 멀리 닿습니다.'}},
    {id:'echo-blade',name:'메아리 빛살',description:'첫 검기 뒤 잠시 후, 처음 시전한 자리에서 같은 방향으로 두 번째 검기가 날아갑니다.',
      refinement:{name:'잇는 메아리',description:['두 번째 검기가 0.06초 빨리 나오고 적을 한 명 더 관통합니다.','두 번째 검기가 다시 0.06초 빨리 나오고 적을 한 명 더 관통합니다.','두 번째 검기의 첫 적중 지점에서 주변의 다른 적에게 검기 한 발이 꺾여 나갑니다.']}}
  ],
  'sword:1:origin':[
    {id:'kindled-wave',name:'불꽃 내보내기',description:'화염검을 소모한 3단계 베기 뒤 정면으로 검기 한 줄이 더 나갑니다. 앞선 베기에 닿지 않은 적을 노립니다. 서리 각인 시 적을 냉각합니다.',
      refinement:{name:'꿰뚫는 불씨',description:['뒤따르는 검기가 0.8m 더 날아가고 적을 한 명 더 관통합니다.','뒤따르는 검기가 다시 0.8m 멀어지고 적을 한 명 더 관통합니다.','뒤따르는 검기에 실제로 맞은 첫 적에서 앞서 맞지 않은 다른 적을 향해 불꽃이 건너갑니다.']}},
    {id:'kindled-cross',name:'교차하는 불씨',description:'화염검을 소모한 3단계 베기의 첫 적중 지점에서 검기 두 줄이 양옆으로 교차합니다. 앞선 베기에 맞은 적은 지나갑니다. 서리 각인 시 적을 냉각합니다.',
      refinement:{name:'벌어지는 교차',description:'강화 단계마다 두 검기의 시작점이 첫 적중 지점에서 양쪽으로 0.4m 멀어집니다. 각 검기는 0.9m 더 날아갑니다.'}}
  ],
  crosscut:[
    {id:'reverse-cross',name:'앞뒤 교차',description:'앞을 먼저 베고 반대편을 이어서 벱니다. 둘러싼 적을 한 번에 상대하기 좋습니다.',
      refinement:{name:'등 뒤를 쓸기',description:'강화 단계마다 뒤쪽 참격의 좌우 각도가 각각 9°씩 넓어지고 맞은 적을 더 밀어냅니다.'}},
    {id:'reaching-cross',name:'뻗는 교차',description:'첫 참격은 발밑에서, 둘째 참격은 조준 방향 앞으로 뻗어 먼 적을 벱니다.',
      refinement:{name:'한 걸음 너머',description:'강화 단계마다 두 번째 참격의 시작점이 앞쪽으로 0.65m 더 뻗습니다. 벽 앞에서 멈춥니다.'}}
  ],
  ...meleeForms,...rangedForms,...spiritForms
};
const weapons=['sword','greatsword','bow','scales','wand'];
const slotKey=(weapon,slot,id)=>`${weapon}:${slot}:${id}`;
const definitions=new Map();
for(const weapon of weapons)for(const slot of [0,1])for(const technique of techniqueChoices(weapon,slot)){
  const key=slotKey(weapon,slot,technique.id);
  const forms=profiles[key]||profiles[technique.id];
  if(forms)definitions.set(key,[...forms,...(swordForms[key]||swordForms[technique.id]||[])].map(form=>({...form,path:`form:${key}:${form.id}`,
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
