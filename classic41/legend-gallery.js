import {slotCapacity} from './augments.js';
import {covenantGear} from './covenant-gear.js';
import {gearIcon} from './reward-icons.js';
import {gearSlotNames} from './equipment.js';
import {gearLink,gearPower} from './gear-powers.js';
import {gearFamilies} from './gear-builds.js';
import {weaponLabels} from './campaign.js';
import {voyageGear} from './voyage-gear.js';
import {uniqueGear,uniqueGearDesign} from './unique-gear.js';
import {hasSpells,spellLabel} from './spellbook.js';

const isNew=id=>Object.hasOwn(voyageGear,id)||Object.hasOwn(covenantGear,id);
const designs=Object.keys(uniqueGear).sort((a,b)=>Number(isNew(b))-Number(isNew(a)));
const grades={legend:'전설',epic:'영웅'};
const normalize=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
function node(tag,cls,text){
  const el=document.createElement(tag);el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function button(cls,label,act){
  const el=node('button',cls,label);el.type='button';el.onclick=act;
  return el;
}
function filter(cls,label,options){
  const field=node('select',cls);
  field.setAttribute('aria-label',label);
  for(const [key,name] of Object.entries(options)){
    const option=node('option','',name);
    option.value=key;field.append(option);
  }
  field.value='all';
  return field;
}

// A catalogue is read-only, including when opened without an active run.
// A worn copy wins over duplicates. Otherwise show the highest upgrade.
export function showLegends(root,state){
  const run=state?.run||{},weapon=Object.hasOwn(weaponLabels,run.weapon)?run.weapon:'sword';
  const text=line=>hasSpells(run)?spellLabel(line):line;
  const wears=i=>!!i?.id&&run.equipment?.[i.slot]===i.id;
  const held=new Map();
  for(const item of run.inventory||[]){
    if(!uniqueGearDesign(item))continue;
    const previous=held.get(item.unique);
    if(!previous||wears(item)||(!wears(previous)&&item.level>previous.level))held.set(item.unique,item);
  }
  const owned=id=>wears(held.get(id))?'equipped':held.has(id)?'bag':'none';
  const status={equipped:'착용 중',bag:'보유 중',none:state?.run?'미보유':''};
  const records=designs.map(id=>{
    const entry=uniqueGear[id],power=gearPower(entry),link=gearLink(entry,run);
    return {id,slot:entry.slot,rar:entry.rar,link,
      terms:normalize([entry.name,gearSlotNames[entry.slot],gearFamilies[entry.family].name,entry.effect,
        text(entry.effect),power.name,power.effect,text(power.effect),link.name,link.label,link.effect].join(' '))};
  });
  const shelf=node('section','lg-shelf');
  const rack=node('div','lg-rack'),nav=node('nav','lg-grid'),face=node('article','lg-detail');
  face.setAttribute('aria-live','polite');face.setAttribute('aria-atomic','true');
  const legend=node('div','lg-count'),tabs=node('div','lg-tabs'),controls=node('div','lg-controls');
  const filterBar=node('div','lg-filters'),search=node('input','lg-input');
  search.type='search';search.value='';search.placeholder='이름 · 효과 검색';
  search.autocomplete='off';search.enterKeyHint='search';
  search.setAttribute('aria-label','장비 이름, 계열, 효과 검색');
  const slotFilter=filter('lg-slot','장비 부위',{all:'모든 부위',...gearSlotNames});
  const owner=filter('lg-owner','보유 여부',{all:'보유 여부',held:'보유 중',equipped:'착용 중',none:'미보유'});
  filterBar.append(search,slotFilter);
  if(state?.run)filterBar.append(owner);
  let preview,rarity='legend',original=true;
  const buttons=new Map();
  function icon(id,large=false){
    const d=uniqueGear[id],heldItem=held.get(id);
    const form=original?(d.shape||'sword'):weapon;
    const item={slot:d.slot,rar:d.rar,unique:id,level:large?heldItem?.level:0,motifWeapon:form};
    return gearIcon(d.slot,form,item);
  }
  function cellContent(id){
    const title=node('span','lg-label',uniqueGear[id].name);
    if(held.has(id))title.append(node('small','lg-bag',status[owned(id)]));
    return [icon(id),title];
  }
  function select(record){
    const {id,link}=record;
    buttons.get(preview)?.setAttribute('aria-pressed','false');
    preview=id;
    const entry=uniqueGear[id],item=held.get(id),slot=entry.slot;
    const level=item?.level||0;
    buttons.get(id).setAttribute('aria-pressed','true');
    const header=node('header','lg-card'),halo=node('span','lg-halo'),heading=node('div','lg-heading');
    halo.append(icon(id,true));
    const tags=node('div','lg-tags');
    if(isNew(id))tags.append(node('span','lg-new','신규'));
    tags.append(node('span','',gearSlotNames[slot]+' · '+gearFamilies[entry.family].name));
    const name=node('h3','',entry.name+(level?' +'+level:''));
    const info=node('div','lg-info');
    if(state?.run){
      const label=node('small','lg-status',status[owned(id)]);
      label.dataset.owned=owned(id);info.append(label);
    }
    if(slot==='weapon'){
      const representative=entry.shape||'sword';
      if(state?.run){
        const toggle=button('lg-switch',(original?'대표 · '+weaponLabels[representative]:'내 무기 · '+weaponLabels[weapon]),()=>{
          original=!original;
          for(const [key,b] of buttons)if(uniqueGear[key].slot==='weapon')b.replaceChildren(...cellContent(key));
          halo.replaceChildren(icon(id,true));
          toggle.textContent=original?'대표 · '+weaponLabels[representative]:'내 무기 · '+weaponLabels[weapon];
          toggle.setAttribute('aria-pressed',String(!original));
        });
        toggle.setAttribute('aria-label','대표 외형과 내 무기 외형 전환');
        toggle.setAttribute('aria-pressed',String(!original));
        info.append(toggle);
      }else info.append(node('small','lg-status','대표 · '+weaponLabels[representative]));
    }
    heading.append(tags,name,info);
    header.append(halo,heading);
    const power=gearPower({...entry,level});
    const action=node('section','lg-effect');
    action.append(node('strong','','고유 효과'),node('p','',text(entry.effect)));
    const skill=node('section','lg-power');
    skill.append(node('strong','',power.name+' · 재발동 '+power.cooldown+'초'),node('p','',text(power.effect)));
    const synergy=node('section','lg-link');
    const progress=state?.run?link.progress+'/'+slotCapacity:'각성 '+slotCapacity+'개';
    synergy.append(node('strong','','각성 연계 · '+link.name),node('p','',link.label+' '+progress+' · '+link.effect));
    synergy.dataset.active=String(link.active);
    face.style.setProperty('--lg-ink',entry.finish[2]);
    face.replaceChildren(header,action,skill,synergy);face.scrollTop=0;
  }

  // Keep the controls mounted while composing a Korean query. Cross-grade
  // searches can jump to the other tab if this one has no matching pieces.
  function browse(grade,auto=false){
    const q=normalize(search.value);
    const matches=records.filter(({id,slot,terms})=>
      (slotFilter.value==='all'||slot===slotFilter.value)&&
      (owner.value==='all'||(owner.value==='held'?held.has(id):owner.value===owned(id)))&&terms.includes(q));
    rarity=auto&&matches.length&&!matches.some(r=>r.rar===grade)?matches[0].rar:grade;
    shelf.dataset.rarity=rarity;
    const order=matches.filter(r=>r.rar===rarity);
    const count=order.filter(r=>held.has(r.id)).length;
    legend.textContent=state?.run?'보유 '+count+' / '+order.length:order.length+'종';
    for(const tab of tabs.children){
      const type=tab.dataset.rarity;
      tab.setAttribute('aria-pressed',String(type===rarity));
      tab.textContent=grades[type]+' '+matches.filter(r=>r.rar===type).length;
    }
    buttons.clear();nav.replaceChildren();nav.scrollTop=0;
    nav.setAttribute('aria-label',grades[rarity]+' 장비 선택');
    if(!order.length){
      preview=null;
      nav.append(node('span','lg-empty','조건에 맞는 장비가 없습니다.'));
      const reset=button('lg-reset','필터 초기화',()=>{
        search.value='';slotFilter.value=owner.value='all';browse(rarity);
      });
      face.style.setProperty('--lg-ink','#9ae6d3');
      face.replaceChildren(reset);face.scrollTop=0;
      return;
    }
    for(const record of order){
      const {id,slot}=record,entry=uniqueGear[id];
      const b=button('lg-cell','',()=>select(record));
      b.dataset.design=id;
      b.setAttribute('aria-label',[entry.name,gearSlotNames[slot],status[owned(id)]].filter(Boolean).join(' · '));
      b.setAttribute('aria-pressed','false');
      b.dataset.owned=owned(id);
      b.style.setProperty('--lg-ink',entry.finish[2]);
      b.append(...cellContent(id));
      nav.append(b);buttons.set(id,b);
    }
    select(order.find(r=>r.id===preview)||order.find(r=>wears(held.get(r.id)))||order.find(r=>held.has(r.id))||order[0]);
    const selected=buttons.get(preview);
    if(selected.offsetTop+selected.offsetHeight>nav.clientHeight)nav.scrollTop=selected.offsetTop;
  }
  for(const [rar,label] of Object.entries(grades)){
    const tab=button('lg-tab',label,()=>browse(rar));tab.dataset.rarity=rar;
    tabs.append(tab);
  }
  search.oninput=slotFilter.onchange=owner.onchange=()=>browse(rarity,true);
  search.onkeydown=e=>{
    if(e.isComposing){e.stopPropagation();return}
    if(e.key==='Enter')search.blur();
    if(e.key==='Escape'&&search.value){
      e.stopPropagation();e.preventDefault();search.value='';browse(rarity);
    }
  };
  controls.append(tabs,legend);rack.append(controls,nav);
  shelf.append(filterBar,rack,face);root.append(shelf);
  browse(rarity);
}
