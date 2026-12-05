import {selectedTechnique} from './techniques.js';

// Utility gimmick training was folded into each skill's own mastery steps.
const mechanics={};

const prefix='utility-mechanic:';
export const isUtilityMechanicPath=path=>typeof path==='string'&&path.startsWith(prefix)&&Object.hasOwn(mechanics,path.slice(prefix.length));

export function utilityMechanicInfo(run,techniqueId=selectedTechnique(run,1)?.id){
  return techniqueId==='origin'&&Object.hasOwn(mechanics,run.weapon)?mechanics[run.weapon]:null;
}

export function utilityMechanicRank(run){
  const value=Number(run.artTraining?.[prefix+run.weapon]);
  return Number.isFinite(value)?Math.min(2,Math.max(0,Math.floor(value))):0;
}

export function utilityMechanicCard(run){
  const mechanic=utilityMechanicInfo(run),rank=utilityMechanicRank(run)+1;
  const stage=mechanic?.ranks[rank-1];
  if(!stage)return null;
  return {...stage,path:prefix+run.weapon,rank,maxRank:mechanic.ranks.length,utilityMechanic:true,
    techniqueSlot:1,artTechnique:'origin',target:'second',behavior:mechanic.name,behaviorIcon:'split',
    before:rank===1?mechanic.name:mechanic.ranks[rank-2].name,after:stage.name,evolved:run.evolved};
}
