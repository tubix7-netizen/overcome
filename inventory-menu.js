import {compareGear,equipmentLook,gearSlotNames,gearStats,inventoryItems,upgradePreview} from './equipment.js';
import {gearFamilies,familyStatus,skillCooldownSeconds,maxGearLevel} from './gear-builds.js';
import {artReference,artUnlocked,weaponAspects} from './arts.js';
import {combatLoadout,horseLoadout,maxMana} from './combat-builds.js';
import {weaponLabels} from './campaign.js';
import {legends,relics} from './treasures.js';
import {saddleLore,sourceNote,supplyLore} from './item-lore.js';
import {setPilgrimModelImage} from './portrait.js';
import {potionCount,potionDescription,potions,selectedPotion} from './potions.js';
import {gearIcon,relicIcon,skillArt} from './reward-icons.js';
import {showGearComparison} from './journey-panels.js';

const packPageSize=6;
const quality=['legend','set','epic','rare','common'];
function node(tag,className='',text=''){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text)el.textContent=text;
  return el;
}
function button(className,text,click){
  const el=node('button',className,text);
  el.type='button';
  el.onclick=click;
  return el;
}
function section(title){
  const el=node('section','kit-section');
  el.append(node('h3','kit-heading',title));
  return el;
}
function itemName(item){return item.name+(item.level>0?' +'+item.level:'');}
function gearCell(slot,item,worn,active,onSelect,locked,weapon){
  const label=gearSlotNames[slot],name=item?itemName(item):'빈 슬롯';
  const el=button('kit-cell','',onSelect);
  el.title=(worn?'착용 · ':'가방 · ')+label+' · '+name+(item?' · '+item.rarity:'');
  el.setAttribute('aria-label',el.title);
  el.setAttribute('aria-pressed',String(active));
  el.dataset.rarity=item?.rar||'empty';
  if(worn)el.dataset.slot=slot;
  if(item){el.dataset.item=item.id;el.draggable=!locked;}
  el.append(gearIcon(slot,weapon,item));
  if(worn)el.append(node('span','kit-cell-label',label));
  if(item?.level>0)el.append(node('small','kit-level','+'+item.level));
  return el;
}

function inspect(state,items,item,filter,locked,move){
  const el=section('장비 감정');
  el.classList.add('kit-inspect');
  if(!item){
    const label=gearSlotNames[filter];
    el.append(node('p','kit-empty',label?label+' 슬롯이 비어 있습니다. 배낭에서 착용할 장비를 고르세요.':'순례길에서 얻은 장비를 선택하면 옵션을 확인할 수 있습니다.'));
    return el;
  }
  const header=node('div','kit-item-title');
  header.dataset.rarity=item.rar;
  header.append(gearIcon(item.slot,state.run.weapon,item),node('h4','',itemName(item)));
  const toggle=button('kit-equip',item.equipped?'장착 해제':'장착하기',()=>move(item,!item.equipped));
  toggle.disabled=locked;
  el.append(header,node('small','kit-meta',item.rarity+' · '+item.slotName+' · '+(item.equipped?'착용 중':'배낭')),toggle);
  if(item.source)el.append(node('small','kit-meta',item.source));
  if(locked)el.append(node('p','kit-muted','전투가 끝나면 장비를 바꿀 수 있습니다.'));
  const affixes=node('ul','kit-lines');
  for(const line of item.affixLines)affixes.append(node('li','',line));
  el.append(affixes);
  if(item.familyLine)el.append(node('p','kit-power',item.familyLine),node('small','kit-meta','계열 '+item.familySource));
  if(legends[item.legend]){
    el.append(node('p','kit-power',legends[item.legend][1]));
    if(item.inscriptionSource)el.append(node('small','kit-meta','각인 '+item.inscriptionSource));
  }
  const current=items.find(i=>i.slot===item.slot&&i.equipped);
  const comparison=node('details','kit-compare');
  comparison.append(node('summary','kit-heading',item.equipped?'해제 시 능력치':'착용 시 능력치 비교'));
  showGearComparison(comparison,{weapon:state.run.weapon,current,item,changes:compareGear(state,item,{remove:item.equipped}),removing:item.equipped});
  el.append(comparison);
  const preview=upgradePreview(state,item);
  if(preview){
    const forge=node('details','kit-compare');
    forge.append(node('summary','kit-heading','다음 강화 +'+preview.nextLevel+' / '+maxGearLevel+' · '+preview.cost+' 골드'));
    for(const line of preview.lines)forge.append(node('div','',line));
    forge.append(node('small','kit-meta','착용 합계 · '+(preview.changes.map(change=>change.text).join(' / ')||'변화 없음')));
    el.append(forge);
  }else if(item.level>=maxGearLevel)el.append(node('small','kit-meta','강화 완료 +'+maxGearLevel));
  return el;
}

export function showInventory(root,state,{locked,change,openSkills,swapPotion}){
  let items,selectedId,slotFilter=null,dragged=null;
  let details,bagPage=0;
  const shell=node('div','kit'),bar=node('div','kit-bar'),layout=node('div','kit-layout');
  const worn=section('착용 장비'),bag=section('배낭');
  worn.classList.add('kit-wardrobe');bag.classList.add('kit-bag');
  const sockets=node('div','kit-sockets'),setCount=node('p','kit-set');
  const portrait=node('div','kit-portrait'),preview=node('img');
  preview.draggable=false;
  portrait.append(preview);
  const families=node('div','kit-family-lines'),familyLedger=node('details','kit-compare kit-family');
  familyLedger.append(node('summary','kit-heading','세트·계열 효과'),setCount,families);
  worn.append(sockets,familyLedger);
  const resource=node('span','kit-resources');
  const potionSlot=node('div','kit-potion-slot');
  potionSlot.setAttribute('role','group');potionSlot.setAttribute('aria-label','물약 퀵슬롯');
  const potionLabel=node('span','kit-potion-label','물약 퀵슬롯');
  const potionName=node('small');potionLabel.append(potionName);potionSlot.append(potionLabel);
  const potionChoices=Object.entries(potions).map(([id,potion])=>{
    const pick=button('kit-potion','',()=>{if(swapPotion(id))syncPotionSlot()});
    pick.dataset.potion=id;
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),symbol=document.createElementNS(ns,'use');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    symbol.setAttribute('href','#'+potion.icon);svg.append(symbol);
    const qty=node('span','kit-potion-count');qty.setAttribute('aria-hidden','true');
    pick.append(svg,qty);potionSlot.append(pick);
    return {id,potion,pick,qty};
  });
  bar.append(resource,potionSlot,button('kit-link','기술 도감 ›',openSkills));
  layout.append(worn,bag);
  shell.append(bar,layout);

  function syncPotionSlot(){
    const equipped=selectedPotion(state);
    potionName.textContent=potions[equipped].name;
    for(const {id,potion,pick,qty} of potionChoices){
      const count=potionCount(state.run,id);
      pick.setAttribute('aria-pressed',String(id===equipped));
      pick.setAttribute('aria-label',potion.name+' '+count+'개');
      pick.title=potion.name+' · '+potionDescription(state.run,id)+' · '+sourceNote(supplyLore[id==='heal'?'potion':'ward']);
      qty.textContent=String(count);
    }
  }

  function read(){
    items=inventoryItems(state).sort((a,b)=>quality.indexOf(a.rar)-quality.indexOf(b.rar)||a.slot.localeCompare(b.slot));
    const armor=items.find(i=>i.equipped&&i.slot==='armor');
    preview.alt=armor?itemName(armor)+' 착용 모습':'기본 복장의 순례자';
    setPilgrimModelImage(preview,state.pilgrim?.gender,equipmentLook(state),state.run.weapon);
    const stats=gearStats(state);
    setCount.hidden=!items.some(i=>i.rar==='set');
    if(!setCount.hidden)setCount.textContent='전신갑주 '+stats.setCount+' / 6 · 2부위 생명 +25 · 4부위 공격력 +2, 피해 감소 +10% · 6부위 피격 시 20% 확률로 방어';
    families.replaceChildren();
    const active=Object.keys(gearFamilies).filter(id=>stats.familyCounts[id]);
    families.hidden=!active.length;
    familyLedger.hidden=setCount.hidden&&!active.length;
    for(const id of active)families.append(node('p','kit-meta',familyStatus(id,stats)));
  }
  function select(item,filter){
    if(filter!==slotFilter)bagPage=0;
    selectedId=item?.id;
    slotFilter=filter;
    render(true);
  }
  function move(item,wear){
    if(!item||locked()||item.equipped===wear||!change(item.id,wear))return;
    read();
    selectedId=item.id;
    if(slotFilter&&slotFilter!==item.slot)slotFilter=null;
    render(true);
  }
  function render(focus){
    const selected=items.find(i=>i.id===selectedId);
    const packed=items.filter(i=>!i.equipped&&(!slotFilter||i.slot===slotFilter));
    const pages=Math.max(1,Math.ceil(packed.length/packPageSize));
    bagPage=Math.min(bagPage,pages-1);
    const start=bagPage*packPageSize,visiblePack=packed.slice(start,start+packPageSize);
    const run=state.run;
    resource.textContent='골드 '+run.gold+'　·　정금 조각 '+(run.goldDust||0);
    syncPotionSlot();
    sockets.replaceChildren(portrait);
    let target;
    for(const slot of Object.keys(gearSlotNames)){
      const item=items.find(i=>i.equipped&&i.slot===slot);
      const active=item?item===selected:!selected&&slotFilter===slot;
      const cell=gearCell(slot,item,true,active,()=>select(item,slot),locked(),run.weapon);
      sockets.append(cell);
      if(active)target=cell;
    }
    const bagHeader=node('div','kit-bag-head');
    bagHeader.append(node('h3','kit-heading',(slotFilter?gearSlotNames[slotFilter]+' · ':'')+'배낭 '+packed.length));
    if(slotFilter)bagHeader.append(button('kit-link','전체 보기',()=>select(selected,null)));
    const grid=node('div','kit-pack');
    for(const item of visiblePack){
      const cell=gearCell(item.slot,item,false,item===selected,()=>select(item,slotFilter),locked(),run.weapon);
      grid.append(cell);
      if(item===selected)target=cell;
    }
    for(let count=visiblePack.length;count<packPageSize;count++){
      const empty=node('span','kit-empty-cell');
      empty.setAttribute('aria-hidden','true');grid.append(empty);
    }
    bag.replaceChildren(bagHeader,grid);
    if(pages>1){
      const pager=node('div','kit-pagination');
      const pageButton=(step,label,glyph)=>{
        const control=button('kit-link',glyph,()=>{
          bagPage+=step;render(false);
          (bag.querySelector('[data-step="'+step+'"]:enabled')||bag.querySelector('[data-step]:enabled'))?.focus({preventScroll:true});
        });
        control.dataset.step=String(step);control.setAttribute('aria-label',label);
        control.disabled=bagPage+step<0||bagPage+step>=pages;
        return control;
      };
      const count=node('span','',String(bagPage+1)+' / '+pages);
      count.setAttribute('aria-live','polite');
      pager.append(pageButton(-1,'이전 배낭 페이지','‹'),count,pageButton(1,'다음 배낭 페이지','›'));
      bag.append(pager);
    }
    const next=inspect(state,items,selected,slotFilter,locked(),move);
    if(details)details.replaceWith(next);else layout.append(next);
    details=next;
    if(focus)target?.focus({preventScroll:true});
  }

  shell.ondragstart=event=>{
    dragged=items.find(i=>i.id===event.target.closest('[data-item]')?.dataset.item);
    if(!dragged||locked()){event.preventDefault();return;}
    event.dataTransfer.effectAllowed='move';
    event.dataTransfer.setData('text/plain',dragged.id);
  };
  function destination(target){
    if(!dragged||locked())return null;
    if(dragged.equipped&&bag.contains(target))return bag;
    const slot=target.closest('[data-slot]');
    return !dragged.equipped&&slot?.dataset.slot===dragged.slot?slot:null;
  }
  function clearDrop(){shell.querySelector('.kit-drop')?.classList.remove('kit-drop');}
  shell.ondragover=event=>{
    const to=destination(event.target);
    clearDrop();
    if(to){event.preventDefault();to.classList.add('kit-drop');}
  };
  shell.ondragleave=event=>{if(!shell.contains(event.relatedTarget))clearDrop();};
  shell.ondragend=()=>{dragged=null;clearDrop();};
  shell.ondrop=event=>{
    const to=destination(event.target);
    if(to){event.preventDefault();move(dragged,to!==bag);}
    dragged=null;clearDrop();
  };
  read();
  function open(){root.replaceChildren(shell);render(false);}
  open();
  return open;
}

export function showSkillReference(root,state,hero,cooldowns){
  const run=state.run,reference=artReference(run);
  const loadout=combatLoadout({...hero,mounted:false});
  const aspects=weaponAspects(state),aspect=aspects.find(a=>a.id===hero.aspect)||aspects[0];
  const summary=section(weaponLabels[run.weapon]+' · '+aspect.name);
  summary.append(node('div','kit-meta',(run.evolved?'진화':run.weapon==='sword'?'기본':'전직')+' · 고유기 '+hero.skillTier+'단계'),node('p','',aspect.description));
  summary.append(node('small','kit-meta','최대 마나 '+Math.floor(maxMana(hero))+' · 기본 공격 명중과 탄환 되받기로 회복'));
  if(loadout.discipline)summary.append(node('h4','',loadout.discipline.name+' · '+loadout.discipline.rank+'단계'),node('p','',loadout.discipline.description));
  if(reference.evolution)summary.append(node('p','kit-power',reference.evolution));
  const gear=gearStats(state);
  if(gear.skillDamage)summary.append(node('small','kit-meta','장비 기술 피해 +'+Number((100*gear.skillDamage).toFixed(1))+'%'));
  const cards=node('div','kit-arts');
  for(const [index,skill] of reference.skills.entries()){
    const card=section(loadout.artNames[index]);
    card.querySelector('h3').prepend(skillArt(run.weapon,index));
    const unlocked=artUnlocked(run,index);
    card.prepend(node('div','kit-meta',(index===0?'공격 고유기':'유틸기')+(unlocked?' · 수련 '+skill.rank+'단계':' · 봉인 중')));
    const seconds=Math.ceil(cooldowns[index]||0);
    const duration=Number(skillCooldownSeconds({...hero,mounted:false},index).toFixed(2));
    card.append(node('p','',skill.description),node('small','kit-ready',unlocked?
      '마나 '+loadout.skillCosts[index]+' · 재사용 '+duration+'초'+(seconds?' · 남은 시간 '+seconds+'초':''):'능력 카드로 봉인을 풀 수 있습니다.'));
    if(skill.motif){
      const [reference,image]=skill.motif;
      card.append(node('small','kit-scripture','본문 모티프 · '+reference),node('p','kit-motif',image));
    }
    if(gear.skillRefund)card.append(node('p','kit-meta','시전하면 다른 고유기의 남은 대기 −'+Number(gear.skillRefund.toFixed(2))+'초'));
    if(index===1&&gear.familyCounts.cantor>=2)card.append(node('p','kit-power',gearFamilies.cantor.technique+' · '+gearFamilies.cantor.effect));
    if(skill.inscriptionPower>1)card.append(node('small','kit-meta',index===0?
      '각인 위력 +'+Math.round(100*(skill.inscriptionPower-1))+'%':'각인으로 지속 시간 증가'));
    for(const rune of skill.inscriptions){
      card.append(node('h4','',rune.name+' · '+rune.rank+'단계'),node('p','',rune.description));
      if(rune.awakening)card.append(node('p','kit-power','각성 · '+rune.awakening));
    }
    cards.append(card);
  }
  const page=node('div','kit kit-reference');
  page.append(summary,cards);
  if(horseLoadout(run.weapon)){
    const mounted=combatLoadout({...hero,mounted:true});
    const ultimate=section(mounted.mountName);
    ultimate.append(node('p','',hero.mountUnlocked?mounted.mountDescription:'다섯 번째 교회의 거짓 현신이나 드문 전리품에서 '+saddleLore.name+'을 얻으면 해금됩니다.'));
    ultimate.append(node('small','kit-meta',saddleLore.name+' · '+sourceNote(saddleLore.reference)));
    for(let i=0;i<mounted.artNames.length;i++){
      ultimate.append(node('h4','',mounted.artNames[i]+' · 마나 '+mounted.skillCosts[i]),node('p','',mounted.artDescriptions[i]));
    }
    page.append(ultimate);
  }
  if(reference.shared.length){
    const shared=section('공통 수련과 조합');
    for(const entry of reference.shared){
      shared.append(node('h4','',entry.name+(entry.rank?' · '+entry.rank+'단계':'')),node('p','',entry.description));
    }
    page.append(shared);
  }
  const powers=[...new Set(gear.legendPowers)].map(id=>legends[id]);
  const carried=(run.items||[]).filter(id=>Object.hasOwn(relics,id));
  if(powers.length||carried.length){
    const effects=node('details','kit-section');
    effects.append(node('summary','kit-heading','착용 전설과 소지 유물'));
    for(const [name,description,reference] of powers)effects.append(node('h4','',name),node('p','',description),node('small','kit-meta',sourceNote(reference)));
    for(const id of carried){
      const [name,description,reference]=relics[id],heading=node('h4','kit-relic-heading',name);
      heading.prepend(relicIcon(id));effects.append(heading,node('p','',description),node('small','kit-meta',sourceNote(reference)));
    }
    page.append(effects);
  }
  root.replaceChildren(page);
}
