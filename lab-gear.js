import {uniqueGear} from './unique-gear.js';
import {gearSets} from './gear-catalog.js';
import {bonusText,gearStatsForItems,gearSlotNames} from './equipment.js';
import {gearIcon} from './reward-icons.js';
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
const gearShelves=[['all','전체'],['legend','전설'],['epic','영웅'],['set','세트'],['picked','선택']];
const rarityLabels=Object.fromEntries(gearShelves);
const normalize=text=>text.normalize('NFC').toLowerCase().replace(/\s/g,'');
const designs=Object.entries(uniqueGear).map(([id,d])=>({
  id,...d,slots:[d.slot],search:normalize([d.name,d.effect,gearSlotNames[d.slot],rarityLabels[d.rar]].join(' '))
}));
const suits=Object.entries(gearSets).map(([id,d])=>{
  const slots=Object.keys(d.pieces);
  const bonuses=d.bonuses.map(b=>({pieces:b.pieces,effect:bonusText(b)}));
  return {id,rar:'set',name:d.name,slots,bonuses,
    search:normalize([d.name,'세트',...slots.map(k=>gearSlotNames[k]+' '+d.pieces[k][0]),...bonuses.map(b=>b.effect)].join(' '))};
});
const catalog=[...designs,...suits];
// Search runs against the immutable catalogue, never the player's inventory.
export function labCatalog(state){
  const shelf=state.gearShelf||'all',slot=state.gearFilter||'all',query=normalize(state.gearQuery||'');
  const selected=d=>d.rar==='set'?state.trialSet===d.id:state.trials?.[d.slot]===d.id;
  const rows=[],counts={all:0,legend:0,epic:0,set:0,picked:0};
  for(const d of catalog){
    const on=selected(d);
    if(on)counts.picked++;
    if(slot!=='all'&&!d.slots.includes(slot)||query&&!d.search.includes(query))continue;
    counts.all++;counts[d.rar]++;
    if(shelf==='picked'?!on:shelf!=='all'&&shelf!==d.rar)continue;
    rows.push({design:d,on});
  }
  return {counts,rows};
}
export function labGear(state,{section,chip,make}){
  const toolbar=section('장비 선택');
  toolbar.parentNode.classList.add('trial-browser');
  toolbar.className='trial-tools';
  const shelves=make('div','trial-shelves'),slots=make('div','trial-slots');
  for(const [node,label] of [[shelves,'장비 등급과 세트'],[slots,'장비 부위']]){
    node.setAttribute('role','group');node.setAttribute('aria-label',label);
  }
  const search=make('input','trial-search');
  Object.assign(search,{type:'search',placeholder:'이름·효과 검색',maxLength:36,autocomplete:'off',
    spellcheck:false,value:state.gearQuery||''});
  search.setAttribute('aria-label','장비 이름 또는 효과 검색');
  search.setAttribute('enterkeyhint','search');
  const list=make('div','trial-list'),counter=make('span','trial-count');
  counter.setAttribute('role','status');
  toolbar.append(shelves,search,slots,counter);
  toolbar.parentNode.append(list);
  const shelf=state.gearShelf||'all',slot=state.gearFilter||'all',numbers={};
  for(const [key,label] of gearShelves){
    const btn=chip(shelves,label,shelf===key,()=>{
      state.gearShelf=key;state.gearScroll=0;
      if(key==='picked'){state.gearFilter='all';state.gearQuery=''}
    });
    btn.dataset.gearShelf=key;
    numbers[key]=make('span','trial-total');
    btn.append(numbers[key]);
  }
  const covered=new Set(setItems(state).map(item=>item.slot));
  for(const [key,label] of [['all','모든 부위'],...Object.entries(gearSlotNames)]){
    const btn=chip(slots,label,slot===key,()=>{state.gearFilter=key;state.gearScroll=0});
    btn.dataset.gearFilter=key;
    const id=state.trials?.[key],trial=uniqueGear[id];
    if(key!=='all'){
      const item=trial?{unique:id,slot:key,rar:trial.rar}:covered.has(key)?{slot:key,rar:'set',set:state.trialSet}:undefined;
      btn.prepend(gearIcon(key,state.weapon,item));
    }
    if(trial||covered.has(key)){
      btn.classList.add('filled');
      btn.setAttribute('aria-label',label+' · '+(covered.has(key)?gearSets[state.trialSet].name:trial.name));
    }
  }
  function card(d,on){
    const {id,name,rar,slot}=d,isSet=rar==='set';
    const b=chip(list,'',on,()=>{
      state.gearScroll=list.scrollTop;
      if(isSet)state.trialSet=on?null:id;
      else selectLabPower(state,id);
    });
    b.dataset.rarity=rar;
    const heading=make('strong','trial-name',name);
    const badge=make('span','trial-status',isSet?(on?'✓ 선택':'세트'):(on?'✓ ':rarityLabels[rar]+' ')+gearSlotNames[slot]);
    if(isSet){
      b.dataset.trialSet=id;
      const available=d.slots.filter(key=>!state.trials?.[key]);
      heading.append(make('span','trial-pieces',available.length+' / '+d.slots.length+'부위'));
      b.append(heading,badge);
      const parts=make('span','trial-parts');
      for(const key of d.slots){
        const tag=make('span','',gearSlotNames[key]);
        if(!available.includes(key))tag.className='overridden';
        parts.append(tag);
      }
      b.append(parts);
      for(const bonus of d.bonuses){
        const active=on&&available.length>=bonus.pieces;
        const text=make('small',active?'trial-active':'',bonus.effect);
        text.prepend(make('b','',(active?'✓ ':'')+bonus.pieces+'부위'));
        b.append(text);
      }
    }else{
      b.dataset.gear=id;
      b.append(gearIcon(slot,state.weapon,{unique:id,slot,rar,motifWeapon:state.weapon}),heading,badge,
        make('small','',d.effect));
    }
  }
  function render(){
    const {counts,rows}=labCatalog(state);
    list.replaceChildren();
    for(const [key] of gearShelves)numbers[key].textContent=counts[key];
    counter.textContent=rows.length+'개 표시';
    if(!rows.length){
      const picked=shelf==='picked'&&!counts.picked;
      const empty=make('div','trial-empty',picked?'선택한 장비가 없습니다.':'조건에 맞는 장비가 없습니다.');
      chip(empty,picked?'장비 고르기':'필터 지우기',false,()=>{
        state.gearShelf='all';state.gearFilter='all';state.gearQuery='';state.gearScroll=0;
      });
      list.append(empty);
    }
    if(rows.some(r=>r.design.rar==='set')&&shelf!=='all'){
      list.append(make('p','trial-note','개별 장비가 세트보다 우선합니다. 줄이 그어진 부위는 세트 효과에서 제외됩니다.'));
    }
    for(const {design,on} of rows)card(design,on);
    list.scrollTop=state.gearScroll||0;
  }
  list.onscroll=()=>{if(list.isConnected)state.gearScroll=list.scrollTop};
  search.oninput=()=>{state.gearQuery=search.value;state.gearScroll=0;render()};
  search.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Enter'){e.preventDefault();search.blur()}
    if(e.key==='Escape'){e.stopPropagation();if(!search.value)search.blur()}
  };
  render();
}
