import {covenantGear} from './covenant-gear.js';
import {gearIcon} from './reward-icons.js';
import {gearSlotNames} from './equipment.js';
import {gearPower} from './gear-powers.js';
import {gearFamilies} from './gear-builds.js';
import {weaponLabels} from './campaign.js';
import {voyageGear} from './voyage-gear.js';
import {uniqueGear,uniqueGearDesign} from './unique-gear.js';
import {hasSpells,spellLabel} from './spellbook.js';

const isNew=id=>Object.hasOwn(voyageGear,id)||Object.hasOwn(covenantGear,id);
const designs=Object.keys(uniqueGear).sort((a,b)=>Number(isNew(b))-Number(isNew(a)));
function node(tag,cls,text){
  const el=document.createElement(tag);el.className=cls;
  if(text)el.textContent=text;
  return el;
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
  const shelf=node('section','lg-shelf');
  const rack=node('div','lg-rack'),nav=node('nav','lg-grid'),face=node('article','lg-detail');
  nav.setAttribute('aria-label','고유 전설 장비 선택');
  face.setAttribute('aria-live','polite');face.setAttribute('aria-atomic','true');
  const legend=node('div','lg-count');
  const tabs=node('div','lg-tabs');
  const controls=node('div','lg-controls');
  let preview;
  let original=true;
  const buttons=new Map();
  function icon(id,large=false){
    const d=uniqueGear[id],heldItem=held.get(id);
    const form=original?(d.shape||'sword'):weapon;
    const item={slot:d.slot,rar:d.rar,unique:id,level:large?heldItem?.level:0,motifWeapon:form};
    return gearIcon(d.slot,form,item);
  }
  function select(id){
    preview=id;
    const entry=uniqueGear[id],item=held.get(id),slot=entry.slot;
    const level=item?.level||0;
    const stateLabel=wears(item)?'착용 중':item?'보유 중':state?.run?'미보유':'';
    for(const [key,btn] of buttons)btn.setAttribute('aria-pressed',String(id===key));
    const header=node('header','lg-card'),halo=node('span','lg-halo'),heading=node('div','lg-heading');
    halo.append(icon(id,true));
    const tags=node('div','lg-tags');
    if(isNew(id))tags.append(node('span','lg-new','신규'));
    tags.append(node('span','',gearSlotNames[slot]+' · '+gearFamilies[entry.family].name));
    const name=node('h3','',entry.name+(level?' +'+level:''));
    const status=node('small','lg-status',stateLabel);
    status.dataset.owned=String(!!item);
    if(slot==='weapon'){
      const mode=original?'대표 외형':'착용 외형';
      status.textContent=[stateLabel,mode+' · '+weaponLabels[original?(entry.shape||'sword'):weapon]].filter(Boolean).join('　');
    }
    heading.append(tags,name,status);
    header.append(halo,heading);
    const power=gearPower({...entry,level});
    const action=node('section','lg-effect');
    action.append(node('strong','','고유 효과'),node('p','',text(entry.effect)));
    const skill=node('section','lg-power');
    skill.append(node('strong','',power.name+' · 재발동 '+power.cooldown+'초'),node('p','',text(power.effect)));
    face.style.setProperty('--lg-ink',entry.finish[2]);
    face.replaceChildren(header,action,skill);
  }
  function browse(rarity){
    const order=designs.filter(key=>uniqueGear[key].rar===rarity);
    const count=order.filter(id=>held.has(id)).length;
    legend.textContent=state?.run?'보유 '+count+' / '+order.length:order.length+'종';
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.rarity===rarity));
    buttons.clear();nav.replaceChildren();nav.scrollTop=0;
    preview=order.find(key=>wears(held.get(key)))||order.find(key=>held.has(key))||order[0];
    nav.setAttribute('aria-label',(rarity==='legend'?'전설':'영웅')+' 장비 선택');
    for(const id of order){
      const entry=uniqueGear[id],item=held.get(id);
      const b=node('button','lg-cell');b.type='button';
      b.dataset.design=id;
      const status=wears(item)?'착용 중':item?'보유 중':state?.run?'미보유':'';
      b.setAttribute('aria-label',[entry.name,gearSlotNames[entry.slot],status].filter(Boolean).join(' · '));
      b.dataset.owned=wears(item)?'equipped':item?'bag':'none';
      b.style.setProperty('--lg-ink',entry.finish[2]);
      b.append(icon(id));
      b.onclick=()=>select(id);
      nav.append(b);buttons.set(id,b);
    }
    select(preview);
    const selected=buttons.get(preview);
    if(selected.offsetTop+selected.offsetHeight>nav.clientHeight)nav.scrollTop=selected.offsetTop;
  }
  for(const [rar,label] of [['legend','전설'],['epic','영웅']]){
    const tab=node('button','lg-tab',label);tab.type='button';tab.dataset.rarity=rar;
    tab.onclick=()=>browse(rar);tabs.append(tab);
  }
  const toggle=node('button','lg-switch','내 무기 · '+weaponLabels[weapon]);toggle.type='button';
  toggle.setAttribute('aria-pressed','false');
  toggle.onclick=()=>{
    original=!original;
    toggle.setAttribute('aria-pressed',String(!original));
    for(const [id,button] of buttons)if(uniqueGear[id].slot==='weapon')button.replaceChildren(icon(id));
    select(preview);
  };
  controls.append(tabs,legend);if(state?.run)controls.append(toggle);
  rack.append(controls,nav);
  shelf.append(rack,face);root.append(shelf);
  browse('legend');
}
