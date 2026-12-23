import {CHURCH_IDS} from './campaign.js';
import {equipTechnique,techniqueChoices,unlockTechnique} from './techniques.js';

// The second church offers every sword utility; each plays very differently.
const choices=Object.freeze(techniqueChoices('sword',1));

export function starterUtilityChoices(run){
  if(run.weapon!=='sword'||run.artUnlocks?.second!==false||!run.map||
    !['map','reward'].includes(run.phase)||run.clearedChurches?.length!==1||
    !CHURCH_IDS.includes(run.church)||run.clearedChurches.includes(run.church))return [];
  return choices;
}

function learnUtility(run,id){
  run.artUnlocks={...run.artUnlocks,second:true};
  if(id==='origin')delete run.swordUtilityOrigin;
  else{
    run.swordUtilityOrigin=false;
    unlockTechnique(run,1,id);
  }
  equipTechnique(run,1,id);
}

export function chooseStarterUtility(run,id){
  if(!starterUtilityChoices(run).some(technique=>technique.id===id))return false;
  learnUtility(run,id);
  // The church entry snapshot is restored when retreating to the village.
  if(run.entryLoadout?.weapon==='sword')learnUtility(run.entryLoadout,id);
  return true;
}
