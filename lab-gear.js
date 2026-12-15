import {uniqueGear} from './unique-gear.js';
import {gearSets} from './gear-catalog.js';
import {gearStatsForItems} from './equipment.js';
import {gearIcon} from './reward-icons.js';
import {gearSlotNames} from './equipment.js';
import {gearAppearance} from './gear-appearance.js';

// Preview the special power, never an inventory item. Leaving this lab,
// switching classes or resetting the lab discards the selection.
export function labPowers(state){
  return Object.entries(state.trials||{}).filter(([slot,id])=>
    Object.hasOwn(uniqueGear,id)&&uniqueGear[id].slot===slot).map(([,id])=>id);
}
// Build a visual overlay for a new actor. Never equip the trial or put it in a save.
export function labWeaponLook(state,look){
  const unique=state.trials?.weapon;
  if(!Object.hasOwn(uniqueGear,unique)||uniqueGear[unique].slot!=='weapon')return look;
  const {slot,rar}=uniqueGear[unique];
  const weapon=gearAppearance(slot,state.weapon,{slot,rar,unique,motifWeapon:state.weapon});
  return {...look,weapon};
}
export function selectLabPower(state,id){
  if(!Object.hasOwn(uniqueGear,id))return;
  const slot=uniqueGear[id].slot;
  state.trials??={};
  if(state.trials[slot]===id)delete state.trials[slot];
  else state.trials[slot]=id;
}
function setItems(state){
  if(!Object.hasOwn(gearSets,state.trialSet))return [];
  return Object.entries(gearSets[state.trialSet].pieces).filter(([slot])=>!state.trials?.[slot]).map(([slot,[name,aff]])=>({
    name,slot,rar:'set',set:state.trialSet,level:0,motifWeapon:state.weapon,aff:Object.entries(aff).map(([k,v])=>({k,v}))
  }));
}
export function labEquipmentLook(state,look){
  const next={...look};
  for(const item of setItems(state))next[item.slot]=gearAppearance(item.slot,state.weapon,item);
  for(const id of labPowers(state)){
    const {slot,rar}=uniqueGear[id];next[slot]=gearAppearance(slot,state.weapon,{slot,rar,unique:id,motifWeapon:state.weapon});
  }
  return next;
}
export function labSetEffects(state,base){
  if(!base||!state.trialSet)return {};
  const items=setItems(state),gear=gearStatsForItems(items),out={};
  // Trial bonuses are temporary. No inventory IDs are created.
  for(const k of ['attackBonus','defense','speedBonus','attackSpeed','critChance','critDamage','cooldownReduction','skillDamage','manaCapacity','manaRegen','lifeSteal','poisePower','finisher','nova','rushSpeed','evadeSkill','frostStrike']){
    if(gear[k])out[k]=(base[k]||0)+gear[k];
  }
  if(gear.maxHpBonus){out.maxHp=base.maxHp+gear.maxHpBonus;out.hp=out.maxHp}
  out.setCounts=gear.setCounts;
  out.fullArmor=gear.fullArmor;
  out.faithShield=base.faithShield||gear.faithShield;
  return out;
}
export function labGear(state,{section,chip,make}){
  const filters=section('장비 분류','부위별로 고르거나 세트를 시험합니다. 선택은 실험실에서만 유지됩니다.');
  for(const [slot,label] of [['all','전체'],...Object.entries(gearSlotNames)]){
    const b=chip(filters,label,(state.gearFilter||'all')===slot,()=>{state.gearFilter=slot});b.dataset.gearFilter=slot;
  }
  const picked=labPowers(state).map(id=>uniqueGear[id].name);
  if(picked.length)filters.parentNode.append(make('p','lab-note','선택 · '+picked.join(' · ')));
  if(!state.gearFilter||state.gearFilter==='all'){
    const sets=section('세트 장비','세트 전체를 착용해 효과를 시험합니다. 개별 장비를 고른 부위는 세트에서 제외됩니다.');
    for(const [id,set] of Object.entries(gearSets)){
      const b=chip(sets,set.name,state.trialSet===id,()=>{state.trialSet=state.trialSet===id?null:id});
      b.dataset.trialSet=id;
      b.append(make('small','',Object.keys(set.pieces).length+'부위 · '+set.bonuses.map(b=>b.pieces+'부위 효과').join(' / ')));
    }
  }
  for(const [rar,label] of [['legend','전설'],['epic','영웅']]){
    const row=section(label+' 장비',rar==='legend'?'고유 효과와 무기 외형을 시험합니다. 무기와 방어구를 부위마다 하나씩 고르고 다시 누르면 해제됩니다.':'');
    for(const [id,entry] of Object.entries(uniqueGear)){
      if(entry.rar!==rar||state.gearFilter&&state.gearFilter!=='all'&&entry.slot!==state.gearFilter)continue;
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
