import {voyageGear} from './voyage-gear.js';
import {gearIcon} from './reward-icons.js';
import {gearSlotNames} from './equipment.js';
import {gearAppearance} from './gear-appearance.js';

// Preview the special power, never an inventory item. Leaving this lab,
// switching classes or resetting the lab discards the selection.
export function labPowers(state){
  return Object.entries(state.trials||{}).filter(([slot,id])=>
    Object.hasOwn(voyageGear,id)&&voyageGear[id].slot===slot).map(([,id])=>id);
}
// Build a visual overlay for a new actor. Never equip the trial or put it in a save.
export function labWeaponLook(state,look){
  const unique=state.trials?.weapon;
  if(!Object.hasOwn(voyageGear,unique)||voyageGear[unique].slot!=='weapon')return look;
  const {slot,rar}=voyageGear[unique];
  const weapon=gearAppearance(slot,state.weapon,{slot,rar,unique,motifWeapon:state.weapon});
  return {...look,weapon};
}
export function selectLabPower(state,id){
  if(!Object.hasOwn(voyageGear,id))return;
  const slot=voyageGear[id].slot;
  state.trials??={};
  if(state.trials[slot]===id)delete state.trials[slot];
  else state.trials[slot]=id;
}
export function labGear(state,{section,chip,make}){
  for(const [rar,label] of [['legend','전설'],['epic','영웅']]){
    const row=section(label+' 장비',rar==='legend'?'고유 효과와 무기 외형을 시험합니다. 부위마다 하나씩 고르고 다시 누르면 해제됩니다.':'');
    for(const [id,entry] of Object.entries(voyageGear)){
      if(entry.rar!==rar)continue;
      const {slot,name,effect}=entry;
      const selected=state.trials?.[slot]===id;
      const b=chip(row,'',selected,()=>selectLabPower(state,id));
      const header=make('strong','',name);
      header.append(make('span','',selected?'✓ '+gearSlotNames[slot]:gearSlotNames[slot]));
      b.dataset.gear=id;
      b.dataset.rarity=rar;
      b.append(gearIcon(slot,state.weapon,{unique:id,slot,rar,motifWeapon:state.weapon}),
        header,make('small','',effect));
    }
  }
}
