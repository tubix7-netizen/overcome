import {gamePick} from './touch-input.js';
import {normalizeWeave,weaveEffects,weavePlan,weaveTriggers} from './weave.js';
import {finishers,followSeconds,fusionFor as jointArt} from './weave-paths.js';
import {forgeStatus} from './church-balance.js';
import {fitStates} from './fits.js';
import {fitSlots,sweepPlan,compareGear,equipmentLook,gearSlotNames,gearStats,inventoryItems,setSummaries,upgradePreview} from './equipment.js';
import {spellKeys,spellRoles,hasSpells,makeSpell,spellAt,spellLabel,spellGuide} from './spellbook.js';
import {spoilEntries} from './spoils.js';
import {litStones} from './foundation.js';
import {gearFamilies,familyStatus,familyFullPieces,skillCooldownSeconds,maxGearLevel} from './gear-builds.js';
import {gearPower,gearLink} from './gear-powers.js';
import {attuneMatches,attuneText} from './songs.js';
import {gearMasteryText} from './mastery.js';
import {artEffect,artName,artNames,artReference,artUnlocked,nextArtUnlock,weaponDeck} from './arts.js';
import {buildChoices,buildFormConditions,buildTechniques,buildTraining,equippedBuildTechniques,learnedSteps,recommendedBuild} from './build-guide.js';
import {chargeDescription,combatLoadout,horseLoadout,maxMana,skillCost} from './combat-builds.js';
import {weaponLabels} from './campaign.js';
import {legends} from './treasures.js';
import {saddleLore,sourceNote,supplyLore} from './item-lore.js';
import {paintEquipmentPreview,setPilgrimPortraitImage} from './portrait.js';
import {potionCount,potionDescription,potions,selectedPotion} from './potions.js';
import {abilityIcon,gearIcon,mountArt,relicIcon,skillArt} from './reward-icons.js';
import {showGearComparison} from './journey-panels.js';
import {selectedTechniqueForm,techniqueFormRefinementMax,techniqueFormRefinementRank,techniqueForms,techniqueFormOwned} from './technique-forms.js';
import {availableTechniqueChoices,selectedTechnique,techniqueOwned} from './techniques.js';
import {maxTechniqueRank,techniqueRank,techniqueTrainingPreview} from './technique-training.js';
import {utilityMechanicInfo,utilityMechanicRank} from './utility-mechanics.js';
import {gearPatterns,mixBonuses,uniqueGear} from './unique-gear.js';
import {augmentSlots,elements,heldAugments,heldInSlot,fusionFor,fusionBonuses,fusionBonusFor,fusionTriggers,resonances,slotCapacity} from './augments.js';

const packPageSize=6;
const quality=['origin','transcend','legend','set','epic','rare','common'];
const packFilters={all:'전체',wear:'착용 가능',link:'연계',unique:'고유',origin:'태초',transcend:'초월',legend:'전설',set:'세트',epic:'영웅',rare:'희귀',common:'일반'};
const packSorts={rarity:'등급순',recent:'최신순',level:'강화순',name:'이름순'};
function matchesGear(item,filter){
  switch(filter){
    case 'all':return true;
    case 'wear':return item.equippable!==false;
    case 'link':return item.equippable!==false&&item.link?.active;
    case 'unique':return !!item.uniquePower;
    case 'set':return item.rar==='set'||!!item.setName;
    default:return item.rar===filter;
  }
}
function orderPack(pack,sort){
  // Only the filtered copy is sorted. The saved inventory order records acquisitions.
  if(sort==='recent')return pack.reverse();
  if(sort==='name')return pack.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  return pack.sort((a,b)=>(sort==='level'?(b.level||0)-(a.level||0):0)||
    quality.indexOf(a.rar)-quality.indexOf(b.rar)||a.slot.localeCompare(b.slot));
}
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
function packSelect(kind,label,options,value,change){
  const el=gamePick('kit-select',label,options,value,change);
  el.dataset.pack=kind;
  return el;
}
function section(title){
  const el=node('section','kit-section');
  el.append(node('h3','kit-heading',title));
  return el;
}
function rankPips(rank,max,label){
  const meter=node('span','growth-pips');
  meter.setAttribute('role','img');
  meter.setAttribute('aria-label',label+' '+rank+' / '+max);
  for(let i=1;i<=max;i++){
    const pip=node('i');
    pip.dataset.step=i<=rank?'held':i===rank+1?'next':'later';
    meter.append(pip);
  }
  return meter;
}
function rankTrack(ranks,rank,learned='습득'){
  const list=node('ol','growth-track');
  ranks.forEach((description,index)=>{
    const row=node('li');
    row.dataset.step=index<rank?'held':index===rank?'next':'later';
    const state=index<rank?learned:index===rank?'다음':'이후';
    row.append(node('b','',index+1+'단계 · '+state),node('span','',description));
    list.append(row);
  });
  return list;
}
function motif(key){
  return abilityIcon({behaviorIcon:key}).image;
}
function inventorySkills(run,openSkills){
  const link=button('kit-study','',()=>openSkills());
  link.setAttribute('aria-label','장착 기술과 수련 보기');
  const slots=hasSpells(run)?spellKeys.map((_,slot)=>({slot,choice:spellAt(run,slot)})):equippedBuildTechniques(run);
  for(const {slot,choice,status} of slots){
    const card=node('span'),locked=status==='locked';
    const name=locked?techniqueSlots[slot]+' 봉인':artName(run,slot,choice);
    card.append(skillArt(run.weapon,slot,run,choice),node('strong','',name),rankPips(techniqueRank(run,slot),maxTechniqueRank,'수련'));
    if(locked)card.dataset.locked='true';
    link.append(card);
  }
  return link;
}
function itemName(item){return item.name+(item.level>0?' +'+item.level:'');}
function gearTier(power){return power.grand?'legend':'epic'}
function gearSynergy(run,link,equipped,restricted=false){
  const el=node('div','kit-synergy'),title=node('div');
  const label=hasSpells(run)?spellLabel(link.label):link.label;
  const state=restricted?'착용 불가':!link.active?'연계 대기':equipped?'연계 중':'장착 시 연계';
  el.dataset.active=String(!restricted&&link.active);
  title.append(node('b','',state+' · '+link.name),node('small','',label+' 각성 '+link.progress+'/'+slotCapacity));
  const effect=hasSpells(run)?link.effect.replace('두 고유기','첫째와 둘째 주문'):link.effect;
  el.append(title,node('span','',effect));
  return el;
}
function gearTalent(run,item){
  const power=item.power,el=node('div','kit-power kit-talent');
  el.dataset.tier=gearTier(power);
  const row=node('div','kit-milestones');
  row.append(node('small','','재발동'));
  for(const level of [0,3,maxGearLevel]){
    const {rank,cooldown}=gearPower({slot:item.slot,rar:item.rar,level});
    const step=node('span','',(level?'+'+level:'기본')+' '+cooldown+'초');
    if(rank===power.rank)step.setAttribute('aria-current','step');
    row.append(step);
  }
  el.append(node('strong','',power.name),node('span','',' · '+(hasSpells(run)?spellLabel(power.effect):power.effect)),row);
  return el;
}
function canMoveItem(item,locked){
  return !!item&&!locked&&(item.equipped||item.equippable!==false);
}
function gearCell(slot,item,worn,active,onSelect,locked,weapon){
  const label=gearSlotNames[slot],name=item?itemName(item):'빈 슬롯';
  const el=button('kit-cell','',onSelect);
  const restricted=item?.equippable===false&&!item.equipped;
  el.title=(worn?'착용 · ':'가방 · ')+label+' · '+name+(item?' · '+item.rarity:'');
  if(restricted)el.title+=' · '+(item.equipRestriction||'현재 직업으로 착용 불가');
  el.setAttribute('aria-pressed',String(active));
  el.dataset.rarity=item?.rar||'empty';
  if(item?.power){
    el.dataset.tier=gearTier(item.power);
    el.title+=' · '+item.power.name;
    if(item.link?.active&&!restricted){
      el.dataset.linked='true';
      el.title+=(worn?' · 연계 중 ':' · 장착 시 연계 ')+item.link.name;
    }
  }
  if(worn)el.dataset.slot=slot;
  if(item){el.dataset.item=item.id;el.draggable=canMoveItem(item,locked);}
  el.append(gearIcon(slot,weapon,item));
  if(restricted){
    const ns='http://www.w3.org/2000/svg',lock=document.createElementNS(ns,'svg'),glyph=document.createElementNS(ns,'use');
    lock.setAttribute('class','kit-restriction-mark');lock.setAttribute('aria-hidden','true');
    glyph.setAttribute('href','#ico-art-lock');lock.append(glyph);el.append(lock);
    el.dataset.restricted='true';
  }
  if(worn)el.append(node('span','kit-cell-label',label));
  else if(item){
    const caption=node('span','kit-caption');
    const grade=item.setName?'세트':item.rarity;
    caption.append(node('span','',item.name.split(' · ')[0]),node('small','',grade+' · '+label));
    el.append(caption);
  }
  if(item?.level>0)el.append(node('small','kit-level','+'+item.level));
  if(item?.engraved){
    el.append(node('small','kit-engraved','✦'));
    el.title+=' · 장비 각인 (다음 여정에도 유지)';
  }
  el.setAttribute('aria-label',el.title);
  return el;
}

// A higher item level can still remove a chosen effect. Compare actual
// assignments, including automatic replacements, before committing the swap.
function weaveChanges(run,items,item){
  const before={},after={};
  for(const piece of items)if(piece.equipped&&piece.family){
    before[piece.family]=(before[piece.family]||0)+1;
    if(piece.slot!==item.slot)after[piece.family]=(after[piece.family]||0)+1;
  }
  if(!item.equipped&&item.family)after[item.family]=(after[item.family]||0)+1;
  const plan=familyCounts=>weavePlan({familyCounts,weave:run.weave}).slots;
  const from=plan(before),to=plan(after);
  const name=(id,counts)=>weaveEffects[id].name+(counts[id]>=2?' 강화':'');
  const slots=hasSpells(run)?spellKeys:['공격','유틸'];
  const rows=[];
  function compare(label,a,b){
    if(a!==b)rows.push(node('span','weave-change',label+' · '+(a||'없음')+' → '+(b||'없음')));
  }
  for(const [i,label] of slots.entries()){
    if(!artUnlocked(run,i))continue;
    compare(label+' 연계',name(from[i],before),name(to[i],after));
    compare(label+' 마무리',finishers[from[i]].name,finishers[to[i]].name);
    for(let j=i+1;j<slots.length;j++){
      if(!artUnlocked(run,j))continue;
      const pair=slots.length>2?label+'＋'+slots[j]+' ':'';
      compare(pair+'합동기',jointArt(from[i],from[j])?.name,jointArt(to[i],to[j])?.name);
    }
  }
  return rows;
}

function inspect(state,items,item,filter,locked,move,showWeave){
  const el=node('section','kit-section kit-inspect');
  el.setAttribute('aria-label','장비 감정');
  if(!item){
    const label=gearSlotNames[filter];
    el.append(node('h3','kit-heading','장비 감정'),node('p','kit-empty',label?label+' 슬롯이 비어 있습니다. 배낭에서 착용할 장비를 고르세요.':'순례길에서 얻은 장비를 선택하면 옵션을 확인할 수 있습니다.'));
    return el;
  }
  const header=node('div','kit-item-title');
  header.dataset.rarity=item.rar;
  header.append(gearIcon(item.slot,state.run.weapon,item),node('h3','',itemName(item)));
  const restricted=item.equippable===false&&!item.equipped;
  const toggle=button('kit-equip',restricted?'착용 불가':item.equipped?'장착 해제':'장착하기',()=>move(item,!item.equipped));
  toggle.disabled=!canMoveItem(item,locked);
  const overview=node('div','kit-swap-overview');
  if(item.power)overview.dataset.tier=gearTier(item.power);
  const identity=node('small','kit-meta kit-identity',item.rarity+' · '+item.slotName+' · '+(item.equipped?'착용 중':'배낭'));
  identity.append(rankPips(item.level||0,maxGearLevel,'강화'));
  if(item.seats){
    const seat=node('span','kit-seats','기초석 자리 '+'◆'.repeat(item.seats));
    seat.setAttribute('aria-label','기초석 자리 '+item.seats);identity.append(seat);
  }
  overview.append(header,identity);
  const actions=node('div','kit-swap-actions');actions.append(toggle);
  el.append(overview,actions);
  if(restricted){
    actions.dataset.restricted='true';
    el.append(node('p','kit-restriction',(item.equipRestriction||'현재 직업으로 착용 불가')+' · 판매 가능'));
  }
  if(item.uniquePower){
    const unique=node('p','kit-power kit-unique-power kit-signature');
    unique.append(node('strong','','고유 효과'),item.uniquePower);
    el.append(unique);
  }
  if(!restricted){
    const changes=compareGear(state,item,{remove:item.equipped});
    const numeric=changes.filter(change=>change.deltaText);
    const primary=['attackBonus','maxHpBonus','defense'];
    const full=changes.find(change=>change.familyFull);
    const power=changes.find(change=>change.key==='power-'+item.slot);
    const link=changes.find(change=>change.key==='gear-link-'+item.slot);
    const previewLimit=3-Number(!!full)-Number(!!power);
    const previewRows=[...numeric.filter(change=>primary.includes(change.key)),...numeric.filter(change=>!primary.includes(change.key))].slice(0,previewLimit);
    const loss=numeric.find(change=>!change.up);
    if(loss&&previewRows.length===previewLimit&&previewRows.every(change=>change.up))previewRows[previewLimit-1]=loss;
    const summary=node('div','kit-swap-preview');
    const title=node('strong','',item.equipped?'해제 시':'장착 시');
    if(changes.length>previewRows.length+Number(!!full)+Number(!!power)+Number(!!link))title.append(node('small','','상세 비교에서 전체 보기'));
    summary.append(title);
    if(full)summary.append(node('span',full.up?'gain':'loss',full.label+' '+(full.up?'활성':'해제')));
    if(power)summary.append(node('span',power.up?'gain':'loss',power.text));
    if(link)summary.append(node('span',link.up?'gain':'loss',link.label+(link.up?' 연계 활성':' 연계 해제')));
    for(const change of previewRows){
      const row=node('span','kit-delta');
      row.append(node('span','',change.label),node('span','',change.beforeText+' → '+change.afterText),
        node('b',change.up?'gain':'loss',change.deltaText));
      summary.append(row);
    }
    const weaveRows=showWeave?weaveChanges(state.run,items,item):[];
    summary.append(...weaveRows);
    if(!full&&!power&&!previewRows.length&&!weaveRows.length)summary.append(node('span','kit-muted',changes.length?'효과 변경':'능력치 변화 없음'));
    const current=items.find(i=>i.slot===item.slot&&i.equipped);
    const comparison=node('div','kit-compare kit-swap-details');
    comparison.id='kit-swap-details';
    comparison.hidden=true;
    const compare=button('kit-link kit-swap-toggle','상세 비교',()=>{
      comparison.hidden=!comparison.hidden;
      compare.textContent=comparison.hidden?'상세 비교':'비교 닫기';
      compare.setAttribute('aria-expanded',String(!comparison.hidden));
      el.scrollTop=0;
    });
    compare.setAttribute('aria-expanded','false');
    compare.setAttribute('aria-controls',comparison.id);
    actions.append(compare);
    showGearComparison(comparison,{weapon:state.run.weapon,current,item,changes,removing:item.equipped});
    el.append(summary,comparison);
  }
  if(showWeave&&weaveEffects[item.family]){
    const effect=weaveEffects[item.family];
    const line=node('div','weave-item');
    line.style.setProperty('--effect',effect.color);
    const finisher=finishers[item.family];
    line.append(motif(effect.icon),node('strong','','장비 연계 · '+effect.name),node('span','',effect.description),
      node('strong','weave-item-finish','마무리 · '+finisher.name),node('span','',finisher.description));
    el.append(line);
  }
  const kept=fitSlots(state.run,item.id);
  if(kept.length)el.append(node('p','kit-kept','세팅 '+kept.join('·')+'에 담긴 장비'));
  if(item.engraved)el.append(node('p','kit-kept','✦ 장비 각인 · 다음 여정에도 유지'));
  if(item.power)el.append(gearTalent(state.run,item));
  if(item.link)el.append(gearSynergy(state.run,item.link,item.equipped,restricted));
  if(item.legendLine)el.append(node('p','kit-power kit-legend-line',item.legendLine));
  if(item.inscriptionSource)el.append(node('small','kit-meta','각인 '+item.inscriptionSource));
  if(item.patternLine)el.append(node('p','kit-power kit-unique-power',item.patternLine));
  if(item.imprintLine)el.append(node('p','kit-power kit-unique-power',item.imprintLine));
  if(item.setLine)el.append(node('p','kit-power kit-set-line',item.setLine));
  if(item.source&&!item.uniquePower)el.append(node('small','kit-meta',item.source));
  if(locked&&!restricted)el.append(node('p','kit-muted','전투가 끝나면 장비를 바꿀 수 있습니다.'));
  const temper=restricted?'':gearMasteryText(item);
  if(temper)el.append(node('p','kit-power kit-temper','단련 · '+temper));
  const melody=restricted?'':attuneText(item);
  if(melody){
    const line=node('p','kit-power kit-melody','울림 · '+melody),used=attuneMatches(state,item);
    if(used.length)line.append(node('small','kit-melody-used',' 지금 부르는 노래에 쓰입니다'));
    el.append(line);
  }
  const affixes=node('ul','kit-lines');
  for(const line of item.affixLines)affixes.append(node('li','',line));
  el.append(affixes);
  if(item.familyLine)el.append(node('p','kit-power',item.familyLine),node('small','kit-meta','계열 '+item.familySource));
  const preview=restricted?null:upgradePreview(state,item);
  if(preview){
    const forge=node('details','kit-compare');
    forge.append(node('summary','kit-heading','다음 강화 +'+preview.nextLevel+' / '+maxGearLevel+' · '+preview.cost+' 골드'));
    for(const line of preview.lines)forge.append(node('div','',line));
    forge.append(node('small','kit-meta','착용 합계 · '+(preview.changes.map(change=>change.text).join(' / ')||'변화 없음')));
    el.append(forge);
  }else if(item.level>=maxGearLevel)el.append(node('small','kit-meta','강화 완료 +'+maxGearLevel));
  return el;
}

export function showInventory(root,state,{locked,change,sweep,openSkills,openLegends,openFoundation,openSongs,swapPotion,wearSet,saveSet,showWeave=true}){
  let saving=false,setNews='';
  let items,selectedId,slotFilter=null,dragged=null;
  let details,bagPage=0,packFilter='all',packSort='rarity';
  const shell=node('div','kit'),bar=node('div','kit-bar'),layout=node('div','kit-layout');
  const worn=section('착용 장비'),bag=section('배낭');
  bag.setAttribute('aria-label','배낭');
  const effects=button('kit-link kit-effects','착용 효과',()=>select(null,null));
  worn.classList.add('kit-wardrobe');bag.classList.add('kit-bag');
  const sockets=node('div','kit-sockets'),setCount=node('p','kit-set');
  const portrait=button('kit-portrait','',()=>{
    portrait.dataset.view=portrait.dataset.view==='back'?'front':'back';
    paintWorn();
  });
  const figure=node('canvas'),preview=node('img'),turn=node('span','kit-preview-turn','↻');
  portrait.dataset.view='front';
  figure.setAttribute('aria-hidden','true');turn.setAttribute('aria-hidden','true');
  preview.alt='';preview.draggable=false;
  portrait.append(figure,preview,turn);
  const families=node('div','kit-family-lines'),familyLedger=node('details','kit-compare kit-family');
  const familyTitle=node('summary','kit-heading'),mixed=node('div','kit-mix');
  familyLedger.append(familyTitle,setCount,mixed,families);
  worn.append(sockets,familyLedger);
  const resource=node('span','kit-resources');
  const potionSlot=node('div','kit-potion-slot');
  potionSlot.setAttribute('role','group');potionSlot.setAttribute('aria-label','물약 퀵슬롯');
  const shelf=node('div','flask-shelf'),grid=node('div','flask-grid');
  shelf.hidden=true;shelf.id='flaskShelf';
  shelf.append(node('small','flask-advice','전투 중에는 모든 물약이 5초 대기 시간을 공유합니다. 기름병은 전투 밖에서도 쓸 수 있습니다.'),grid);
  function openShelf(open){
    layout.hidden=open;shelf.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    if(open)shelf.scrollTop=0;
    else toggle.focus({preventScroll:true});
  }
  const toggle=button('flask-switch','',()=>openShelf(shelf.hidden));
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',shelf.id);
  potionSlot.append(toggle);
  const potionChoices=Object.entries(potions).map(([id,potion])=>{
    const pick=button('kit-potion','',()=>{
      if(swapPotion(id))syncPotionSlot();
      openShelf(false);
    });
    pick.dataset.potion=id;
    const qty=node('span','kit-potion-count');qty.setAttribute('aria-hidden','true');
    const caption=node('span','flask-copy');
    caption.append(node('strong','',potion.name),node('small','',potionDescription(state.run,id)));
    pick.append(relicIcon('potion-'+id),caption,qty);grid.append(pick);
    return {id,potion,pick,qty};
  });
  const foundation=button('kit-link kit-foundation','',()=>openFoundation());
  bar.append(resource,potionSlot);
  if(openFoundation)bar.append(foundation);
  if(openSongs)bar.classList.add('has-songs'),bar.append(button('kit-link kit-songs','새 노래 ›',openSongs));
  if(openLegends)bar.append(button('kit-link kit-legends','고유 도감 ›',openLegends));
  if(showWeave)bar.append(button('kit-link weave-open','장비 연계 ›',()=>openSkills('weave')));
  bar.append(button('kit-link','기술도감 ›',()=>openSkills()));
  layout.append(worn,bag);
  shell.append(bar,shelf,layout);

  function syncPotionSlot(){
    const equipped=selectedPotion(state);
    const name=potions[equipped].name,count=potionCount(state.run,equipped);
    toggle.replaceChildren(relicIcon('potion-'+equipped),node('span','',name+' ×'+count),node('small','','교체'));
    toggle.setAttribute('aria-label','물약 교체 · '+name+' '+count+'개');
    for(const {id,potion,pick,qty} of potionChoices){
      const count=potionCount(state.run,id);
      pick.setAttribute('aria-pressed',String(id===equipped));
      pick.setAttribute('aria-label',potion.name+' '+count+'개 · '+potionDescription(state.run,id));
      const source=potion.tactical?'마을 보급소 · 정예 · 중간 보스':sourceNote(supplyLore[id==='heal'?'potion':'ward']);
      pick.title=potion.name+' · '+potionDescription(state.run,id)+' · '+source;
      qty.textContent='×'+count;
    }
  }

  function paintWorn(){
    const look=equipmentLook(state),gender=state.pilgrim?.gender,back=portrait.dataset.view==='back';
    const drawn=paintEquipmentPreview(figure,{gender,look,weapon:state.run.weapon},back);
    figure.hidden=!drawn;preview.hidden=drawn;turn.hidden=!drawn;portrait.disabled=!drawn;
    const label=!drawn?'착용 모습':back?'착용 모습 · 앞면 보기':'착용 모습 · 뒷면 보기';
    portrait.setAttribute('aria-label',label);portrait.title=label;
    if(!drawn)setPilgrimPortraitImage(preview,gender,look);
  }

  function read(){
    items=inventoryItems(state);
    const paired=items.filter(item=>item.equipped&&item.link);
    worn.firstChild.replaceChildren(effects);
    if(paired.length){
      const count=paired.filter(item=>item.link.active).length;
      const mark=node('small','kit-link-count','연계 '+count+'/'+paired.length);
      mark.dataset.active=String(count>0);
      worn.firstChild.append(mark);
    }
    paintWorn();
    const stats=gearStats(state);
    const sets=setSummaries(stats);
    setCount.hidden=!sets.length;
    setCount.textContent=sets.map(set=>set.text).join('\n');
    families.replaceChildren();
    const active=Object.keys(gearFamilies).filter(id=>stats.familyCounts[id]);
    families.hidden=!active.length;
    familyTitle.textContent='세트·혼합 착용 · '+stats.mixCount+'계열';
    mixed.replaceChildren(...mixBonuses.map(({families,label,effect})=>{
      const applied=stats.mixCount>=families;
      const line=node('p','kit-meta',label+' '+(applied?'활성':'미달성')+' · '+effect);
      line.dataset.active=String(applied);
      return line;
    }));
    for(const id of active)families.append(node('p','kit-meta',familyStatus(id,stats)));
  }
  function select(item,filter){
    if(filter!==slotFilter)bagPage=0;
    selectedId=item?.id;
    slotFilter=filter;
    render(true);
  }
  function move(item,wear){
    if(!canMoveItem(item,locked())||item.equipped===wear||!change(item.id,wear))return;
    read();
    selectedId=item.id;
    if(slotFilter&&slotFilter!==item.slot)slotFilter=null;
    if(!wear&&!matchesGear(item,packFilter))packFilter='all';
    render(true);
  }
  function browse(kind,value){
    if(kind==='slot'){
      slotFilter=value||null;
      selectedId=items.find(item=>item.slot===slotFilter&&item.equipped)?.id;
    }else if(kind==='filter')packFilter=value;
    else if(kind==='sort')packSort=value;
    bagPage=kind==='page'?Number(value):0;
    render(false);
    bag.querySelector('[data-pack="'+kind+'"]')?.focus({preventScroll:true});
  }
  // 세팅 1·2·3: one touch puts a whole build on. "담기" first asks where.
  function setRow(){
    const box=node('div','kit-fits'),states=fitStates(state),shut=locked(),row=node('div','kit-fit-row');
    box.setAttribute('role','group');box.setAttribute('aria-label','장비·노래·기술 세팅');
    for(const {index,saved,worn,missing} of states){
      const name='세팅 '+(index+1),words=saving?(saved?'덮어쓰기':'여기에'):!saved?'빈칸':worn?'착용 중':missing?missing+'점 없음':'갈아입기';
      const cell=button('kit-fit','',()=>{
        if(saving){
          if(!saveSet(index))return;
          saving=false;setNews=name+'에 장비·노래·기술을 담았습니다.';
        }else{
          const done=wearSet(index);if(!done)return;
          setNews=name+(index===2?'으로':'로')+' 갈아입었습니다.'+(done.missing?' 없어진 장비 '+done.missing+'점은 그대로 두었습니다.':'');
        }
        read();render(false);shell.querySelectorAll('.kit-fit')[index]?.focus({preventScroll:true});
      });
      cell.append(node('strong','',name),node('small','',words));
      cell.setAttribute('aria-pressed',String(!saving&&worn));cell.disabled=shut||!saving&&(!saved||worn);
      row.append(cell);
    }
    const keep=button('kit-fit kit-fit-save','',()=>{saving=!saving;setNews=saving?'지금 차림을 담을 세팅을 고르세요.':'';render(false);shell.querySelector('.kit-fit-save')?.focus({preventScroll:true})});
    keep.append(node('strong','',saving?'그만':'담기'),node('small','',saving?'취소':'저장'));keep.disabled=shut;keep.setAttribute('aria-pressed',String(saving));
    row.append(keep);box.append(row);
    const hint=states.some(f=>f.saved)?'':'장비와 노래, 기술을 한 벌로 담아 두고 갈아입습니다.',news=node('p','kit-fit-news',setNews||hint);
    news.setAttribute('role','status');news.hidden=!news.textContent;box.append(news);
    return box;
  }
  function render(focus){
    const eligible=items.filter(i=>!i.equipped&&matchesGear(i,packFilter));
    const packed=orderPack(eligible.filter(i=>!slotFilter||i.slot===slotFilter),packSort);
    const index=packed.findIndex(i=>i.id===selectedId);
    if(focus&&index>=0)bagPage=Math.floor(index/packPageSize);
    const pages=Math.max(1,Math.ceil(packed.length/packPageSize));
    bagPage=Math.min(bagPage,pages-1);
    const start=bagPage*packPageSize,visiblePack=packed.slice(start,start+packPageSize);
    const selected=items.find(i=>i.id===selectedId&&(i.equipped||visiblePack.includes(i)))||
      items.find(i=>i.equipped&&i.slot===slotFilter);
    selectedId=selected?.id;
    effects.setAttribute('aria-pressed',String(!selected&&!slotFilter));
    const run=state.run;
    const loot=spoilEntries(run,gearStats(state).goldBonus);
    const lootCount=loot.reduce((n,entry)=>n+entry.count,0),lootWorth=loot.reduce((n,entry)=>n+entry.total,0);
    resource.textContent='골드 '+run.gold+'　·　정금 '+(run.goldDust||0)+(lootCount?'　·　전리품 '+lootCount+'점 (시세 '+lootWorth+' 골드)':'');
    const plan=sweep&&!locked()?sweepPlan(state):null;
    if(plan?.ids.length){
      // Two taps: the first says what will happen, the second does it.
      const words='빠른 정리 '+plan.ids.length;
      const tidy=button('kit-sweep',words,()=>{
        if(!tidy.dataset.sure){
          tidy.dataset.sure='1';tidy.textContent=plan.ids.length+'개 → 정금 +'+plan.dust+'?';
          setTimeout(()=>{if(tidy.isConnected){delete tidy.dataset.sure;tidy.textContent=words}},3200);
          return;
        }
        if(sweep()){read();bagPage=0;render(false)}
      });
      tidy.title='평범한 장비를 녹여 정금으로 바꿉니다. 착용한 것보다 나은 장비, 영웅 이상, 강화하거나 각인한 장비는 남깁니다.';
      resource.append(tidy);
    }
    resource.title=lootCount?'전리품 · '+loot.map(entry=>entry.name+' ×'+entry.count).join(' · ')+' — 교역소에서 팔 수 있습니다.':'';
    syncPotionSlot();
    const wall=gearStats(state).seats;
    foundation.textContent='기초석 '+litStones(state,wall).length+'/'+wall+' ›';
    foundation.title='착용 장비가 여는 기초석 자리 '+wall+'곳';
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
    const slots={'':'배낭 '+eligible.length};
    for(const [slot,label] of Object.entries(gearSlotNames))slots[slot]=label+' '+eligible.filter(i=>i.slot===slot).length;
    bagHeader.append(
      packSelect('slot','배낭 부위',slots,slotFilter||'',value=>browse('slot',value)),
      packSelect('filter','장비 분류',packFilters,packFilter,value=>browse('filter',value)),
      packSelect('sort','장비 정렬',packSorts,packSort,value=>browse('sort',value))
    );
    const grid=node('div','kit-pack');
    for(const item of visiblePack){
      const cell=gearCell(item.slot,item,false,item===selected,()=>select(item,slotFilter),locked(),run.weapon);
      grid.append(cell);
      if(item===selected)target=cell;
    }
    if(!packed.length){
      const empty=node('div','kit-no-gear');
      if(slotFilter||packFilter!=='all'){
        empty.append(node('span','','조건에 맞는 장비가 없습니다.'),button('kit-link','전체 보기',()=>{
          packFilter='all';browse('slot','');
        }));
      }else empty.textContent='여정에서 얻은 장비가 여기에 보관됩니다.';
      grid.append(empty);
    }else for(let count=visiblePack.length;count<packPageSize;count++){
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
      const pageOptions=Object.fromEntries(Array.from({length:pages},(_,i)=>[i,(i+1)+' / '+pages]));
      const count=packSelect('page','배낭 페이지 이동',pageOptions,bagPage,value=>browse('page',value));
      pager.append(pageButton(-1,'이전 배낭 페이지','‹ 이전'),count,pageButton(1,'다음 배낭 페이지','다음 ›'));
      bag.append(pager);
    }
    const next=inspect(state,items,selected,slotFilter,locked(),move,showWeave);
    if(!selected&&!slotFilter){
      const stats=gearStats(state),rollup=node('div','kit-rollup');
      const forge=forgeStatus(run,stats.forgeLevels);
      next.firstChild.textContent=forge.label;
      const pct=value=>Math.round(value*100)+'%';
      for(const [name,value] of [['공격력',stats.attackBonus],['최대 생명',stats.maxHpBonus],
        ['피해 감소',pct(stats.defense)],['기술 피해',pct(stats.skillDamage)]]){
        const cell=node('span','',name);
        cell.append(node('b','','+'+value));rollup.append(cell);
      }
      next.firstChild.after(rollup,inventorySkills(run,openSkills),...wearSet?[setRow()]:[]);
      next.querySelector('.kit-empty').textContent=forge.guard
        ?'적이 받는 피해가 '+forge.guard+'% 줄어듭니다. 착용 장비를 강화하세요. 청록색 빈틈이 보일 때와 탄환을 되받을 때는 이 방어를 무시합니다.'
        :stats.forgeLevels
        ?'적이 빈틈을 보일 때 모아치기·고유기 피해가 '+Math.round(stats.openingBonus*100)+'%p 더 늘어납니다.'
        :'대장간에서 장비를 강화하세요. 착용한 장비만 합계에 반영됩니다.';
    }
    if(details)details.replaceWith(next);else layout.append(next);
    details=next;
    if(focus)target?.focus({preventScroll:true});
  }

  shell.ondragstart=event=>{
    const item=items.find(i=>i.id===event.target.closest('[data-item]')?.dataset.item);
    if(!canMoveItem(item,locked())){dragged=null;event.preventDefault();return;}
    dragged=item;
    event.dataTransfer.effectAllowed='move';
    event.dataTransfer.setData('text/plain',dragged.id);
  };
  function destination(target){
    if(!canMoveItem(dragged,locked()))return null;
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
  function open(){read();root.replaceChildren(shell);render(false);}
  open();
  return open;
}

function openingArtHint(run,slot=artUnlocked(run,0)?1:0){
  if(run.weapon!=='sword'||artUnlocked(run,slot))return '';
  return slot===0?'첫 전투방 정화 후 세 가지 중 선택':'두 번째 교회 입장 때 세 가지 중 하나 선택';
}

function buildPairCards(run,pair,openTechnique,heading){
  const parts=node('div','build-pair');
  parts.setAttribute('role','group');parts.setAttribute('aria-label',heading);
  for(const {slot,choice,status,form} of pair){
    const name=artName(run,slot,choice),label=techniqueStatusLabel[status],title=form?.name||name;
    const pick=button('build-pair-choice','',()=>openTechnique(slot,choice.id));
    pick.dataset.slot=String(slot);pick.dataset.status=status;pick.dataset.technique=choice.id;
    pick.setAttribute('aria-label',`${title} · ${form?name+' · ':''}${label} · 기술 살펴보기`);
    const text=node('span','build-pair-name');
    text.append(node('strong','',title),node('small','',form?name+' · '+label:label));
    pick.append(skillArt(run.weapon,slot,run,choice),text);parts.append(pick);
  }
  return parts;
}

function formConditions(conditions){
  const panel=node('section','form-conditions');
  panel.append(node('h3','','연계 조건'));
  const list=node('div','form-condition-list');
  for(const {slot,form,label,text} of conditions){
    const item=node('div','form-condition');
    item.dataset.slot=String(slot);
    const heading=node('div','form-condition-heading');
    heading.append(node('strong','',form.name),node('small','',label));
    item.append(heading,node('p','',text));list.append(item);
  }
  panel.append(list);
  return panel;
}

function buildReference(run,gear,selection,openTechnique){
  const options=buildChoices(run),recommended=recommendedBuild(run,gear.familyCounts);
  const equipped=equippedBuildTechniques(run),conditions=buildFormConditions(run,equipped);
  const active=conditions.length?{id:'equipped-forms',name:'장착 연계'}:null;
  const routes=active?[active,...options]:options;
  const cards=new Map(weaponDeck(run,true).map(card=>[card.path,card]));
  const names=artNames(run.weapon,run.evolved);
  const layout=node('div','build-overview'),choices=node('div','build-choices'),detail=node('section','kit-section build-route');
  choices.toggleAttribute('data-equipped-route',!!active);
  choices.setAttribute('role','group');choices.setAttribute('aria-label',weaponLabels[run.weapon]+' 추천 빌드');
  const pickers=routes.map(build=>{
    const pick=button('build-choice','',()=>showRoute(build));
    pick.dataset.build=build.id;
    pick.title=build.focus;
    pick.append(node('strong','',build.name));
    if(build!==active){
      const pair=buildTechniques(run,build);
      pick.append(node('span','',build.focus),node('small','',pair.length?
        `추천 기술 ${pair.filter(item=>item.status==='equipped').length}/${pair.length} 장착`:
        `추천 수련 ${learnedSteps(run,build)}/${build.paths.length}`));
    }
    choices.append(pick);
    return pick;
  });
  function showRoute(build){
    selection.route=build.id;
    for(const [index,pick] of pickers.entries())pick.setAttribute('aria-pressed',String(routes[index]===build));
    if(build===active){
      detail.dataset.pair='true';
      detail.replaceChildren(buildPairCards(run,equipped,openTechnique,'현재 장착 기술'),formConditions(conditions));
      return;
    }
    const pair=buildTechniques(run,build);
    const variants=buildFormConditions(run,pair);
    detail.dataset.pair=String(pair.length>0);
    const combo=node('ol','build-sequence');
    for(const step of build.steps){
      const technique=pair.find(item=>item.slot===step);
      const text=technique?artName(run,step,technique.choice):typeof step==='number'?names[step]:step;
      const point=node('li','',text);
      if(technique)point.dataset.slot=String(step);
      combo.append(point);
    }
    const checklist=node('ul','build-milestones');
    const milestones=build.paths.map(path=>{
      const training=buildTraining(run,path),card=cards.get(training.path);
      return {name:training.slot===undefined?card?.name||path:techniqueSlots[training.slot]+' 스킬 수련',rank:training.rank};
    });
    for(const {name,rank} of milestones){
      const item=node('li','');item.dataset.learned=String(rank>0);
      item.append(node('span','',name),node('small','',rank?rank+'단계':'미습득'));
      checklist.append(item);
    }
    const family=gearFamilies[build.family],count=gear.familyCounts[build.family]||0;
    const nextPieces=count<2?2:familyFullPieces;
    const equipment=node('div','build-gear');
    equipment.append(node('strong','','2부위 · '+family.technique+' '+(count>=2?'활성':'미달성')),node('span','',family.effect));
    const fullEquipment=node('div','build-gear');
    fullEquipment.append(node('strong','',familyFullPieces+'부위 · '+(count>=familyFullPieces?'활성':'미달성')),node('span','',family.fullEffect));
    const nextMilestone=milestones.find(step=>!step.rank);
    const unlock=nextArtUnlock(run);
    const openingHint=openingArtHint(run);
    const need=pair.find(item=>item.status==='locked')||pair.find(item=>item.status==='owned');
    const pairNext=need&&(need.status==='owned'?artName(run,need.slot,need.choice)+' 장착':
      !artUnlocked(run,need.slot)?techniqueSlots[need.slot]+' 해금 후 은사 카드에서 습득':
        '은사 카드에서 '+artName(run,need.slot,need.choice)+' 찾기');
    const next=pairNext||openingHint||(unlock?'다음 은사 카드 · '+unlock.name:
      nextMilestone?'카드에서 찾기 · '+nextMilestone.name:
      count<nextPieces?'장비 목표 · '+family.name+' '+(nextPieces-count)+'부위 더 착용':'추천 수련과 계열 장비를 갖췄습니다.');
    detail.replaceChildren();
    if(pair.length)detail.append(buildPairCards(run,pair,openTechnique,'추천 기술 조합'));
    detail.append(variants.length?formConditions(variants):combo);
    if(build.trigger&&!variants.length){
      const trigger=node('p','build-trigger');
      trigger.append(node('strong','','발동 조건'),node('span','',typeof build.trigger==='function'?build.trigger(run):build.trigger));detail.append(trigger);
    }
    if(!pair.length&&build.steps.some(step=>typeof step==='number'&&selectedTechnique(run,step)?.id!=='origin'))
      detail.append(node('small','kit-meta','기본 고유기 기준 순서'));
    const training=node('details','build-training');
    training.append(node('summary','',`추천 수련 ${learnedSteps(run,build)}/${build.paths.length} · ${family.name} ${Math.min(nextPieces,count)}/${nextPieces}부위`));
    if(!variants.length){
      const notes=node('p','build-why',build.why);
      if(pair.length)training.append(notes);else detail.append(notes);
    }
    training.append(equipment,fullEquipment,checklist);
    detail.append(node('p','build-next',next),training);
  }
  showRoute(routes.find(build=>build.id===selection.route)||active||recommended);
  layout.append(choices,detail);
  return layout;
}

const techniqueSlots=['공격 고유기','유틸기'];
const techniqueStatusLabel={equipped:'장착 중',owned:'습득',locked:'잠김'};
const techniqueRankText=(slot,training)=>`${techniqueSlots[slot]} 스킬 수련 ${training.rank}/${training.maxRank}`;
const formRankText=(run,form)=>`기믹 수련 ${techniqueFormRefinementRank(run,form)}/${techniqueFormRefinementMax(form)}`;
const utilityRankText=(run,mechanic)=>`기믹 수련 ${utilityMechanicRank(run)}/${mechanic.ranks.length}`;
function techniqueProgression(summary,stages,{combo,rank=0,label='기믹 수련 단계별 효과'}={}){
  const detail=node('div','build-pane technique-progression'),copy=node('p','technique-description');
  if(stages.length||combo){
    const picker=node('div','build-tabs technique-stages'),pages=[['기본',summary],...stages];
    if(combo)pages.push(['연계 조건',combo]);
    picker.style.setProperty('--stage-count',String(pages.length));
    picker.setAttribute('role','group');
    picker.setAttribute('aria-label',label);
    copy.setAttribute('aria-live','polite');
    const tabs=pages.map(([stage],index)=>{
      const tab=button('build-tab',stage,()=>show(index));
      if(index>0&&index<=rank){tab.dataset.learned='true';tab.setAttribute('aria-label',stage+' 습득')}
      return tab;
    });
    function show(index){
      for(const [i,tab] of tabs.entries())tab.setAttribute('aria-pressed',String(i===index));
      copy.textContent=pages[index][1];
    }
    picker.append(...tabs);detail.append(picker);show(0);
  }else copy.textContent=summary;
  detail.append(copy);
  return detail;
}
function describeUtilityMechanic(mechanic){
  const stages=mechanic.ranks.map(({name,description},index)=>[`${index+1}단계`,name+' · '+description]);
  return techniqueProgression(mechanic.summary,stages);
}
function describeForm(form){
  const {name,description}=form.refinement||{};
  const stages=Array.isArray(description)?description.slice(0,techniqueFormRefinementMax(form))
    .map((text,index)=>[`${index+1}단계`,name+' · '+text]):
    description?[['강화',name+' · '+description]]:[];
  return techniqueProgression(form.description,stages,{combo:form.combo});
}
function augmentTitle(entry){
  const row=node('span','augment-title');
  row.dataset.element=entry.element;
  row.append(motif(elements[entry.element].icon),node('strong','',entry.name),rankPips(entry.rank,entry.ranks.length+1,'각성'));
  return row;
}
function showLinkedAugments(root,run,index,inspect){
  const slot=['first','second'][index];
  if(!slot)return;
  const held=heldInSlot(run,slot);
  if(!held.length)return;
  const link=button('linked-augments','',()=>inspect(slot));
  link.append(node('strong','','이 칸의 각성 · '+held.length+'/'+slotCapacity+' ›'));
  for(const entry of held)link.append(augmentTitle(entry));
  const fused=fusionFor(run,slot),bonus=fusionBonusFor(run,slot);
  if(fused)link.append(node('small','','융합 · '+fused.name+(bonus?' ＋ '+bonus.name:'')));
  root.append(link);
}
function techniquePicker(state,hero,cooldowns,selection,{canEquip,onEquip,onForm,summons,onRecall},openBuild,openAugments){
  const run=state.run,page=node('div','technique-codex'),slots=node('div','technique-slots');
  const layout=node('div','technique-layout'),list=node('div','technique-list'),detail=node('section','technique-detail'),conditions=node('div','technique-conditions');
  conditions.id='equippedTechniqueConditions';
  slots.setAttribute('role','group');slots.setAttribute('aria-label','장착 기술 종류');
  list.setAttribute('role','group');
  layout.append(list,detail);page.append(slots,layout,conditions);

  const owned=(slot,choice)=>artUnlocked(run,slot)&&techniqueOwned(run,slot,choice.id);
  function showForms(slot,choice,forms,mechanic,ready,active,focus){
    const activeForm=active?selectedTechniqueForm(run,slot,choice.id):null;
    const showing=forms.find(form=>form.id===selection.formId)||null;
    const name=artName(run,slot,choice);
    const formArt=form=>skillArt(run.weapon,slot,run,form?{id:form.artTechnique}:choice);
    for(const form of forms.length?[null,...forms]:[]){
      const selected=form===showing;
      const learned=ready&&(!form||techniqueFormOwned(run,slot,form.id,choice.id));
      const equipped=active&&form?.id===activeForm?.id;
      const pick=button('technique-option technique-form-option','',()=>{
        selection.formId=form?.id??null;draw('form-option');
      });
      pick.dataset.form=form?.id??'base';
      pick.dataset.status=equipped?'equipped':learned?'owned':'locked';
      pick.setAttribute('aria-pressed',String(selected));
      pick.append(formArt(form),node('strong','',form?.name||'기본 형태'),
        node('small','',techniqueStatusLabel[pick.dataset.status]));
      list.append(pick);
      if(selected&&focus==='form-option')pick.focus({preventScroll:true});
    }
    const back=button('technique-form-back','기술 목록으로',()=>{
      selection.formId=undefined;draw('form-open');
    });
    list.append(back);
    if(!forms.length&&focus==='form-option')back.focus({preventScroll:true});

    const header=node('div','technique-detail-head'),summary=node('div','technique-summary');
    const utilityTraining=!showing&&mechanic;
    const heading=showing?.name||utilityTraining?.name||'기본 형태';
    summary.append(node('small','technique-form-context',name),node('h3','',heading));
    if(showing?.refinement)summary.append(node('small','technique-form-context',formRankText(run,showing)));
    if(utilityTraining)summary.append(node('small','technique-form-context',utilityRankText(run,utilityTraining)));
    header.append(formArt(showing),summary);
    const action=node('div','technique-command');
    if(active&&showing?.id===activeForm?.id){
      action.append(node('strong','','장착 중'));
      if(utilityTraining&&utilityMechanicRank(run)<utilityTraining.ranks.length)
        action.append(node('span','','은사 카드에서 수련'));
    }
    else if(!ready)action.append(node('span','',openingArtHint(run,slot)||'이 기술을 은사 카드에서 먼저 습득하세요.'));
    else if(showing&&!techniqueFormOwned(run,slot,showing.id,choice.id)){
      action.append(node('span','',active?'은사 카드에서 무작위로 등장':'이 기술을 장착하면 은사 카드에 등장합니다.'));
    }else if(!active)action.append(node('span','','이 기술을 먼저 장착하세요.'));
    else if(!canEquip||!onForm)action.append(node('span','','전투가 끝나면 장착할 수 있습니다.'));
    else{
      const equip=button('kit-equip technique-equip technique-form-equip','장착하기',()=>{
        if(onForm(slot,showing?.id??null)!==false)draw('form-option');
      });
      equip.setAttribute('aria-label',(showing?.name||'기본 형태')+' 장착하기');
      action.append(equip);
    }
    const description=utilityTraining?describeUtilityMechanic(utilityTraining):
      showing?describeForm(showing):node('p','technique-description',artEffect(run,slot,choice));
    detail.replaceChildren(header,action,description);
  }
  function draw(focus){
    const activePair=equippedBuildTechniques(run),rows=buildFormConditions(run,activePair);
    const showConditions=rows.length>0&&selection.conditions===true;
    slots.toggleAttribute('data-conditions',rows.length>0);
    slots.replaceChildren();
    for(const {slot,choice,status,form} of activePair){
      const label=techniqueSlots[slot],name=status==='locked'?'봉인 중':artName(run,slot,choice);
      const pick=button('technique-slot','',()=>{selection.conditions=false;selection.slot=slot;selection.formId=undefined;draw('slot')});
      pick.setAttribute('aria-pressed',String(!showConditions&&selection.slot===slot));
      pick.dataset.slot=String(slot);
      const title=node('span','technique-slot-name');
      title.append(node('small',form?'technique-equipped-form':'',form?label+' · '+name:label),node('strong','',form?.name||name));
      pick.append(skillArt(run.weapon,slot,run,choice),title,rankPips(techniqueRank(run,slot),maxTechniqueRank,'수련'));
      slots.append(pick);
      if(focus==='slot'&&selection.slot===slot)pick.focus({preventScroll:true});
    }
    if(rows.length){
      const pick=button('technique-slot technique-condition-tab','연계 조건',()=>{selection.conditions=true;draw('conditions')});
      pick.setAttribute('aria-controls',conditions.id);
      pick.setAttribute('aria-pressed',String(showConditions));slots.append(pick);
      if(focus==='conditions')pick.focus({preventScroll:true});
    }
    layout.hidden=showConditions;
    conditions.hidden=!showConditions;
    if(showConditions){conditions.replaceChildren(formConditions(rows));return;}
    const slot=selection.slot,choices=availableTechniqueChoices(run,slot),equipped=selectedTechnique(run,slot);
    const chosen=choices.find(choice=>choice.id===selection.ids[slot])||equipped;
    const ready=owned(slot,chosen),active=ready&&equipped.id===chosen.id;
    const activeForm=active?selectedTechniqueForm(run,slot,chosen.id):null;
    const forms=techniqueForms(run,slot,chosen.id);
    const mechanic=slot===1?utilityMechanicInfo(run,chosen.id):null;
    const hasGimmick=!!(forms.length||mechanic),inForms=hasGimmick&&selection.formId!==undefined;
    page.dataset.slot=String(slot);
    layout.dataset.expanded=String(inForms?forms.length>=3:choices.length>4);
    layout.toggleAttribute('data-forms',inForms);
    list.setAttribute('aria-label',inForms?'기믹 수련 옵션':'선택할 기술');
    list.replaceChildren();
    if(inForms){showForms(slot,chosen,forms,mechanic,ready,active,focus);return;}
    for(const choice of choices){
      const has=owned(slot,choice),active=has&&equipped.id===choice.id;
      const pick=button('technique-option','',()=>{selection.ids[slot]=choice.id;draw('option')});
      pick.setAttribute('aria-pressed',String(chosen.id===choice.id));
      pick.dataset.technique=choice.id;
      pick.dataset.status=active?'equipped':has?'owned':'locked';
      pick.append(skillArt(run.weapon,slot,run,choice),node('strong','',artName(run,slot,choice)),
        node('small','',techniqueStatusLabel[pick.dataset.status]));
      list.append(pick);
      if(focus==='option'&&chosen.id===choice.id)pick.focus({preventScroll:true});
    }
    showLinkedAugments(list,run,slot,openAugments);
    const header=node('div','technique-detail-head');
    const summary=node('div','technique-summary');
    const actor={...hero,mounted:false},seconds=Math.ceil(cooldowns[slot]||0);
    const numbers=node('div','technique-costs');
    numbers.append(node('span','','마나 '+skillCost(actor,slot,chosen)),
      node('span','','재사용 '+Number(skillCooldownSeconds(actor,slot,chosen).toFixed(2))+'초'));
    const trained=techniqueTrainingPreview(run,slot,chosen.id,true);
    if(trained)numbers.append(node('span','',`수련 ${trained.rank}/${trained.maxRank}`));
    if(active&&seconds)numbers.append(node('span','technique-cooling','대기 '+seconds+'초'));
    if(activeForm)summary.append(node('small','technique-form-context',artName(run,slot,chosen)));
    summary.append(node('h3','',activeForm?.name||artName(run,slot,chosen)),numbers);
    if(chosen.style)summary.prepend(node('small','technique-style',chosen.style));
    header.append(skillArt(run.weapon,slot,run,chosen),summary);
    const action=node('div','technique-command');
    if(active)action.append(node('strong','','장착 중'));
    else if(!ready){
      action.append(node('span','',openingArtHint(run,slot)||'은사 카드에서 무작위로 등장'));
    }else if(!canEquip||!onEquip)action.append(node('span','','전투가 끝나면 장착할 수 있습니다.'));
    else{
      const equip=button('kit-equip technique-equip','장착하기',()=>{
        if(onEquip(slot,chosen.id)!==false)draw('option');
      });
      equip.setAttribute('aria-label',artName(run,slot,chosen)+' 장착하기');
      action.append(equip);
    }
    const formOpen=hasGimmick?button('technique-form-open','기믹 수련',()=>{
      selection.formId=activeForm?.id??null;
      draw('form-option');
    }):null;
    if(formOpen){
      action.dataset.hasForms='true';
      formOpen.setAttribute('aria-label',artName(run,slot,chosen)+' 기믹 수련 보기');
      action.append(formOpen);
    }
    const pairing=buildChoices(run).find(build=>buildTechniques(run,build).some(item=>item.slot===slot&&item.choice.id===chosen.id));
    const count=run.weapon==='wand'&&slot===0?summons?.().filter(a=>a.id===chosen.id).length:0;
    if(count&&onRecall&&canEquip){
      const recall=button('technique-build-link','한 마리 귀환 ('+count+')',()=>{
        if(onRecall(chosen.id))draw('option');
      });
      recall.title='생명 비율이 가장 낮은 '+artName(run,slot,chosen)+' 하나를 돌려보냅니다.';
      action.append(recall);
    }else if(pairing)action.append(button('technique-build-link','추천 조합 보기',()=>openBuild(pairing.id)));
    const progression=node('div','build-pane technique-progression');
    progression.append(node('p','technique-description',activeForm?.description||artEffect(run,slot,chosen)));
    if(trained){
      const note=node('div','growth-note',active?'장착 기술 수련':'장착 시 적용될 수련');
      note.append(node('span','',run.weapon==='sword'?'기술 교체 시 수련 유지 · 전직 시 공통 카드 포함 한 장당 달란트 1개':'기술을 바꿔도 같은 칸의 수련 단계가 유지됩니다.'));
      progression.append(note,rankTrack(trained.ranks,trained.rank,active?'적용':'보유'));
    }
    detail.replaceChildren(header,action,progression);
    if(focus==='form-open')formOpen?.focus({preventScroll:true});
  }
  draw();
  return page;
}

// Keep the two individual awakenings visible alongside their joint effects.
function augmentBoard(run,initial,gear){
  const board=node('section','augment-board'),head=node('div','augment-head');
  const translate=hasSpells(run)?spellLabel:text=>text;
  const links=Object.values(gear.powers||{}).map(power=>gearLink(power,run)).filter(Boolean);
  const grid=node('div','augment-grid');
  grid.setAttribute('role','group');grid.setAttribute('aria-label','각성을 확인할 도구');
  const description=node('div','augment-description');description.setAttribute('aria-live','polite');
  const entries=Object.entries(augmentSlots).map(([slot,tool],index)=>{
    const label=translate(tool.label),held=heldInSlot(run,slot);
    const fused=fusionFor(run,slot),bonus=fusionBonusFor(run,slot);
    const cell=button('augment-slot','',()=>inspect(index));
    cell.dataset.slot=slot;
    const name=node('small','augment-label',label);
    name.append(node('span','',held.length+'/'+slotCapacity));
    cell.append(name);
    if(!held.length)cell.dataset.empty='true';
    if(bonus)cell.dataset.complete='true';
    for(const entry of held)cell.append(augmentTitle(entry));
    if(fused)cell.append(node('span','augment-fusion-tag',bonus?'완성 · '+bonus.name:'융합 · '+fused.name));
    else cell.append(node('small','augment-open',held.length?'＋ 하나 더 모으면 융합':'첫 각성 대기'));
    grid.append(cell);
    return {slot,label,held,fused,bonus,cell};
  });
  const fusedCount=entries.filter(entry=>entry.fused).length,complete=entries.filter(entry=>entry.bonus).length;
  head.append(node('strong','','나의 각성'),node('small','','융합 '+fusedCount+' · 완성 '+complete),
    node('small','','한 칸에 두 각성을 모으면 융합 · 둘 다 3단계면 완성 효과 추가'));
  function inspect(index){
    const {slot,held,fused,bonus,label}=entries[index];
    description.dataset.cards=String(held.length);
    entries.forEach(({cell},i)=>cell.setAttribute('aria-pressed',String(index===i)));
    const lines=[];
    if(!held.length)lines.push(node('p','growth-empty','은사 카드에서 '+label+' 각성을 고르면 여기에 새겨집니다.'));
    for(const entry of held){
      const panel=node('div','growth-augment'),element=elements[entry.element];
      const title=node('strong','',entry.name+' · '+element.name+' '+entry.rank+'단계');
      title.prepend(motif(element.icon));
      panel.append(title,rankTrack([entry.description,...entry.ranks].map(translate),entry.rank));
      lines.push(panel);
    }
    if(fused){
      const feature=node('div','growth-fusion');
      feature.append(node('strong','','융합 · '+fused.name),
        node('span','',translate(fusionTriggers[slot]+' '+fused.effect)));
      lines.push(feature);
    }
    const goal=bonus||fusionBonuses[slot],finish=node('div','growth-fusion');
    finish.dataset.step=bonus?'held':'next';
    finish.append(node('strong','',(bonus?'융합 완성 · ':'완성 목표 · ')+goal.name),
      node('span','',translate(goal.effect)));
    lines.push(finish);
    const paired=links.filter(link=>link.target===slot);
    if(paired.length){
      const names=paired.map(link=>gearSlotNames[link.slot]+' · '+link.name);
      const row=node('small','kit-augment-links',(paired[0].active?'장비 연계 중':'장비 연계 대기')+'　'+names.join(' / '));
      row.dataset.active=String(paired[0].active);
      lines.push(row);
    }
    description.replaceChildren(...lines);
  }
  inspect(Math.max(0,entries.findIndex(({slot,held})=>initial?slot===initial:held.length)));
  board.append(head,grid,description);
  const active=resonances(run),list=node('div','augment-resonance');
  if(!active.length)list.append(node('small','','서로 다른 칸에 같은 속성의 각성을 모으면 공명이 발동합니다.'));
  for(const id of active){
    const item=node('span','',translate(elements[id].resonance));
    item.dataset.element=id;item.prepend(motif(elements[id].icon));list.append(item);
  }
  board.append(list);
  return board;
}

function skillDetails(state,hero,loadout,reference,gear,cooldowns,initial){
  const run=state.run,pane=node('div','build-pane');
  pane.append(augmentBoard(run,initial,gear));
  if(hasSpells(run))return pane;
  const summary=node('div','build-skill-status');
  summary.append(node('strong','',weaponLabels[run.weapon]),node('span','','최대 마나 '+Math.floor(maxMana(hero))+' · 명중·되받기로 회복'));
  if(loadout.discipline)summary.append(node('span','',loadout.discipline.name+' '+loadout.discipline.rank+'단계'));
  if(gear.skillDamage)summary.append(node('span','','기술 피해 +'+Number((100*gear.skillDamage).toFixed(1))+'%'));
  summary.append(node('span','','같은 슬롯의 기술끼리 스킬 수련 단계를 공유합니다.'));
  const cards=node('div','kit-arts');
  for(const [index,skill] of reference.skills.entries()){
    const technique=selectedTechnique(run,index);
    const unlocked=artUnlocked(run,index)&&techniqueOwned(run,index,technique.id);
    const form=unlocked?selectedTechniqueForm(run,index,technique.id):null;
    const card=section(form?.name||loadout.artNames[index]);
    card.querySelector('h3').prepend(skillArt(run.weapon,index,run,technique));
    const training=skill.training||techniqueTrainingPreview(run,index,technique.id,true);
    const rank=unlocked&&training?techniqueRankText(index,training):techniqueSlots[index]+(unlocked?' · 사용 가능':' · 봉인 중');
    card.prepend(node('div','kit-meta',form?loadout.artNames[index]+' · '+rank:rank));
    const seconds=Math.ceil(cooldowns[index]||0);
    const duration=Number(skillCooldownSeconds(hero,index).toFixed(2));
    const [main,...details]=(form?.description||skill.description).split('. ');
    card.append(node('p','build-skill-effect',details.length?main+'.':main),node('small','kit-ready',unlocked?
      '마나 '+loadout.skillCosts[index]+' · 재사용 '+duration+'초'+(seconds?' · 대기 '+seconds+'초':''):
      openingArtHint(run,index)||'은사 카드에서 해금'));
    const additions=node('details','kit-compare');
    additions.append(node('summary','kit-heading','세부 효과'));
    if(details.length)additions.append(node('p','',details.join('. ')));
    if(training?.rank)additions.append(node('p','kit-meta',training.description));
    if(skill.motif){
      const [reference,image]=skill.motif;
      additions.append(node('small','kit-scripture','본문 모티프 · '+reference),node('p','kit-motif',image));
    }
    if(gear.skillRefund)additions.append(node('p','kit-meta','시전하면 다른 고유기의 남은 대기 −'+Number(gear.skillRefund.toFixed(2))+'초'));
    if(index===1&&gear.familyCounts.cantor>=2)additions.append(node('p','kit-power',gearFamilies.cantor.technique+' · '+gearFamilies.cantor.effect));
    if(additions.childElementCount>1)card.append(additions);
    if(form){
      const gimmick=node('details','kit-compare');
      const label=form.refinement?formRankText(run,form):'기믹 효과';
      gimmick.append(node('summary','kit-heading',label),describeForm(form));
      card.append(gimmick);
    }
    const mechanic=unlocked&&index===1?utilityMechanicInfo(run):null;
    if(mechanic){
      const gimmick=node('details','kit-compare');
      gimmick.append(node('summary','kit-heading',utilityRankText(run,mechanic)),describeUtilityMechanic(mechanic));
      card.append(gimmick);
    }
    if(skill.inscriptions.length){
      const engravings=node('details','kit-compare');
      engravings.append(node('summary','kit-heading','각인'));
      if(skill.inscriptionPower>1)engravings.append(node('small','kit-meta',index===0?
        '각인 위력 +'+Math.round(100*(skill.inscriptionPower-1))+'%':'각인으로 지속 시간 증가'));
      for(const rune of skill.inscriptions){
        engravings.append(node('h4','',rune.name+' · '+rune.rank+'단계'),node('p','',rune.description));
        if(rune.awakening)engravings.append(node('p','kit-power','각성 · '+rune.awakening));
      }
      card.append(engravings);
    }
    cards.append(card);
  }
  const training=node('details','kit-section build-training-details');
  training.append(node('summary','kit-heading','장착 기술 상세 수치'),summary,cards);
  pane.append(training);
  return pane;
}

function combatEffects(run,hero,reference,gear){
  const pane=node('div','build-pane');
  const charge=chargeDescription(run.weapon);
  if(charge){
    const notes=node('details','kit-section');
    notes.append(node('summary','kit-heading','모아치기'),node('p','',charge));
    pane.append(notes);
  }
  if(reference.evolution){
    const evolution=node('details','kit-section');
    evolution.append(node('summary','kit-heading','진화 효과'),node('p','kit-power',reference.evolution));
    pane.append(evolution);
  }
  if(reference.shared.length){
    const shared=node('details','kit-section');
    shared.append(node('summary','kit-heading','공통 수련과 조합 · '+reference.shared.length));
    shared.open=true;
    for(const entry of reference.shared){
      shared.append(node('h4','',entry.name+(entry.rank?' · '+entry.rank+'단계':'')),node('p','',entry.description));
    }
    pane.append(shared);
  }
  if(horseLoadout(run.weapon)){
    const rider={...hero,mounted:true},mounted=combatLoadout(rider);
    const ultimate=node('details','kit-section');
    const title=node('summary','kit-heading'),label=node('span','kit-mounted-heading');
    label.append(mountArt(run.weapon),node('span','',mounted.mountName+(hero.mountUnlocked?' · 사용 가능':' · 봉인 중')));
    title.append(label);
    ultimate.append(title);
    ultimate.append(node('p','',hero.mountUnlocked?mounted.mountDescription:'다섯 번째 교회의 거짓 현신이나 드문 전리품에서 '+saddleLore.name+'을 얻으면 해금됩니다.'));
    ultimate.append(node('small','kit-meta',saddleLore.name+' · '+sourceNote(saddleLore.reference)));
    for(let i=0;i<mounted.artNames.length;i++){
      const heading=node('h4','kit-heading kit-mounted-heading',mounted.artNames[i]+' · 마나 '+mounted.skillCosts[i]);
      heading.prepend(skillArt(run.weapon,i,rider));
      ultimate.append(heading,node('p','',mounted.artDescriptions[i]));
    }
    pane.append(ultimate);
  }
  const powers=[...new Set(gear.legendPowers)].map(id=>legends[id]).filter(Boolean);
  const talents=Object.values(gear.powers||{});
  if(talents.length||gear.gearPatterns.length||gear.uniquePowers.length||powers.length){
    const effects=node('details','kit-section');
    effects.append(node('summary','kit-heading','착용 장비 효과'));
    effects.open=talents.length>0;
    for(const power of talents){
      const talent=node('p','kit-power kit-talent',hasSpells(run)?spellLabel(power.line):power.line),link=gearLink(power,run);
      talent.dataset.tier=gearTier(power);
      effects.append(node('h4','kit-relic-heading',gearSlotNames[power.slot]),talent);
      if(link)effects.append(gearSynergy(run,link,true));
    }
    for(const id of gear.gearPatterns){
      const {name,effect}=gearPatterns[id];
      effects.append(node('h4','kit-relic-heading','문양 · '+name),node('p','kit-unique-power',effect));
    }
    for(const id of gear.uniquePowers){
      const {name,effect,slot,rar}=uniqueGear[id],heading=node('h4','kit-relic-heading',name);
      heading.prepend(gearIcon(slot,run.weapon,{slot,rar,unique:id}));
      effects.append(heading,node('p','kit-unique-power',effect));
    }
    for(const [name,description,reference] of powers)effects.append(node('h4','',name),node('p','',description),node('small','kit-meta',sourceNote(reference)));
    pane.append(effects);
  }
  if(!pane.firstElementChild)pane.append(node('p','kit-empty','아직 기록할 추가 효과가 없습니다. 은사나 전설 장비를 얻으면 여기에 표시됩니다.'));
  return pane;
}

function spellReference(run,actor,cooldowns,options,redraw,openAugments,training=false){
  const pane=node('div','build-pane');
  const cards=node('div','kit-arts spellbook');
  pane.append(node('p','kit-meta',training?'역할을 바꿔도 각 칸에 쌓은 수련 단계는 유지됩니다.':spellGuide),cards);
  for(const [slot,key] of spellKeys.entries()){
    const spell=spellAt(run,slot),rank=techniqueTrainingPreview(run,slot,undefined,true).rank;
    const card=section(spell.name);
    card.querySelector('h3').prepend(skillArt(run.weapon,slot,run,spell));
    const label=node('div','kit-meta kit-identity',key+' · '+spell.label+' · '+spell.style+' · 수련 '+rank+'/'+maxTechniqueRank);
    label.append(rankPips(rank,maxTechniqueRank,'수련'));
    card.prepend(label);
    if(training){
      card.append(rankTrack(spell.ranks,rank,'적용'));
    }else{
      const left=Math.ceil(cooldowns[slot]||0);
      const seconds=Number(skillCooldownSeconds(actor,slot).toFixed(2));
      card.append(node('p','build-skill-effect',spell.description),
        node('small','kit-ready','마나 '+skillCost(actor,slot)+' · 재사용 '+seconds+'초'+(left?' · 대기 '+left+'초':'')));
      const group=node('div','build-tabs');
      spellRoles.forEach((name,i)=>{
        const change=button('build-tab',name,()=>{
          if(options.onSpellRole?.(slot,i))redraw();
        });
        change.title=makeSpell(spell.element,i).description;
        change.setAttribute('aria-pressed',String(spell.role===i));
        change.disabled=!options.canEquip||spell.role===i;
        group.append(change);
      });
      if(options.onSpellRole)card.append(group);
      showLinkedAugments(card,run,slot,openAugments);
    }
    cards.append(card);
  }
  if(!training)pane.append(node('small','kit-meta',!options.onSpellRole?'주문의 역할은 싸움을 이기고 뽑는 스킬 카드로 바뀝니다.':options.canEquip?'각 주문의 역할을 골라 바꿀 수 있습니다.':'전투와 수련을 마친 뒤 역할을 바꿀 수 있습니다.'));
  return pane;
}

export function showSkillReference(root,state,hero,cooldowns=[],options={}){
  const run=state.run,gear=gearStats(state);
  const groundHero=()=>({...hero,mounted:false});
  const selection={slot:0,ids:[],route:null};
  const page=node('div','kit kit-reference'),tabs=node('div','build-tabs'),content=node('div','build-content');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','기술과 빌드 메뉴');
  const views=hasSpells(run)?[
    ['주문서',()=>spellReference(run,groundHero(),cooldowns,options,()=>view(0),openAugments)],
    ['각성',()=>augmentBoard(run,selection.augment,gear)],['주문 수련',()=>spellReference(run,groundHero(),cooldowns,options,null,null,true)],
    ['추가 효과',()=>combatEffects(run,groundHero(),artReference(run),gear)]
  ]:[['장착 기술',()=>techniquePicker(state,hero,cooldowns,selection,options,openBuild,openAugments)],
    ['각성·수련',()=>{const actor=groundHero();return skillDetails(state,actor,combatLoadout(actor),artReference(run),gear,cooldowns,selection.augment)}],
    ['추천 빌드',()=>buildReference(run,gear,selection,openTechnique)],['추가 효과',()=>combatEffects(run,groundHero(),artReference(run),gear)]];
  if(options.onWeave){
    views.push(['장비 연계',()=>weaveBoard(run,gear.familyCounts,options)]);
    tabs.classList.add('has-weave');
  }
  tabs.classList.add('codex-tabs');
  const icons=['weapon','lightning','focus','branch','echo'];
  const picks=views.map(([label],index)=>{
    const pick=button('build-tab',label,()=>view(index));
    pick.prepend(motif(icons[index]));
    return pick;
  });
  const study=hasSpells(run)?spellKeys:[0,1];
  const progress=study.reduce((total,_,slot)=>total+techniqueRank(run,slot),0);
  function counter(index,title,count){
    const pick=picks[index];
    pick.title=title+' '+count;
    pick.setAttribute('aria-label',views[index][0]+' · '+pick.title);
    pick.append(node('small','',count));
  }
  counter(hasSpells(run)?2:0,'수련 단계 합계',progress+'/'+(study.length*maxTechniqueRank));
  counter(1,'새긴 각성',heldAugments(run).length+'/'+(Object.keys(augmentSlots).length*slotCapacity));
  function view(index){
    for(const [i,pick] of picks.entries())pick.setAttribute('aria-pressed',String(i===index));
    content.replaceChildren(views[index][1]());
    selection.augment=undefined;
    root.closest('.panel-card')?.scrollTo(0,0);
  }
  function openAugments(slot){
    selection.augment=slot;
    view(1);
    content.querySelector('.augment-slot[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function openTechnique(slot,id){
    selection.conditions=false;selection.slot=slot;selection.ids[slot]=id;selection.formId=undefined;view(0);
    content.querySelector('.technique-option[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function openBuild(id){
    selection.route=id;view(2);
    content.querySelector('.build-choice[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  tabs.append(...picks);page.append(tabs,content);
  root.replaceChildren(page);
  view(options.openWeave&&options.onWeave?views.length-1:0);
}

// Store explicit choices only. A missing family temporarily falls back to the
// live plan, so changing another slot never overwrites a suspended choice.
function weaveBoard(run,familyCounts,{canWeave,onWeave,attackMode}){
  const board=node('div','weave-board'),guide=node('div','weave-guide');
  const labels=hasSpells(run)?spellKeys.map(key=>'주문 '+key):techniqueSlots;
  const rapid=attackMode==='rapid';
  const instruction=node('span','weave-instruction');
  const status=node('span','weave-status');
  status.setAttribute('role','status');
  let preview=false;
  const toggle=button('weave-toggle','마무리·합동기',()=>{
    preview=!preview;
    refresh(!preview);
  });
  const reset=button('weave-reset','전체 자동',()=>apply(null,true));
  reset.disabled=!canWeave;
  guide.append(instruction,status,toggle,reset);
  board.append(guide);

  function column(title){
    const pane=node('section','weave-pane'),heading=node('h3','',title),list=node('div','weave-list');
    list.setAttribute('role','group');list.setAttribute('aria-label',title);
    pane.append(heading,list);board.append(pane);
    return {pane,list,heading};
  }
  const sources=column('준비 조건'),skills=column('기술 선택'),effects=column('연계 효과');
  const finish=column('마무리'),joint=column('합동기');
  const current=()=>weavePlan({weave:run.weave,familyCounts});
  const assignments=()=>normalizeWeave(run.weave)?.slots||['auto','auto','auto'];
  let active=0;
  function assignment(id){
    const slots=assignments();
    slots[active]=id;
    return {trigger:current().trigger,slots};
  }
  function apply(plan,reveal=false){
    if(!canWeave)return;
    if(onWeave(plan))refresh(reveal);
    else status.textContent='변경할 수 없어요';
  }
  const triggers=Object.entries(weaveTriggers).map(([id,data])=>{
    const select=button('weave-start','',()=>apply({trigger:id,slots:assignments()}));
    select.dataset.trigger=id;select.disabled=!canWeave;
    const title=node('strong','',data.name);
    title.prepend(motif({rhythm:'tempo',charge:'focus',evade:'dash'}[id]));
    title.append(node('small','','대기 '+(rapid&&id==='charge'?weaveTriggers.rhythm:data).rest+'초'));
    select.append(title,node('span','',rapid&&id==='charge'?'평타 연속 설정에서는 연타로 대체됩니다.':data.description));
    sources.list.append(select);
    return {select,id};
  });
  const slots=labels.map((label,i)=>{
    const select=button('weave-slot','',()=>{active=i;refresh(!preview)});
    select.dataset.slot=String(i);
    const caption=node('span','weave-skill'),assigned=node('span','weave-assigned');
    const unlocked=artUnlocked(run,i);
    caption.append(node('small','',label),node('strong','',unlocked?artName(run,i):'봉인 중'));
    select.append(skillArt(run.weapon,i,run),caption,assigned);
    skills.list.append(select);
    return {select,assigned};
  });
  // Equipped families and the universal effect are always listed first.
  const count=id=>id==='basic'?0:familyCounts[id]||0;
  const options=Object.keys(weaveEffects).sort((a,b)=>count(b)-count(a)||Number(b==='basic')-Number(a==='basic'));
  const choices=options.map(id=>{
    const {name,description,bonus,color,icon}=weaveEffects[id];
    const pieces=count(id),unavailable=id!=='basic'&&!pieces;
    const select=button('weave-effect','',()=>apply(assignment(id)));
    select.dataset.family=id;
    select.dataset.locked=String(unavailable);
    select.disabled=!canWeave||unavailable;
    select.style.setProperty('--effect',color);
    const title=node('strong','',name);
    const family=id==='basic'?'기본':gearFamilies[id].name+' · '+(pieces?pieces+'부위':'미착용');
    title.prepend(motif(icon));title.append(node('small','',family));
    select.append(title,node('span','',description));
    if(bonus)select.append(node('span',pieces>=2?'weave-bonus active':'weave-bonus','2부위 · '+bonus));
    const next=node('span','weave-next');
    select.append(next);
    effects.list.append(select);
    return {select,id,next};
  });
  // Preview the resolved slots, including automatic substitutions. Selecting
  // a different starting skill here never applies a change to the loadout.
  function forecast(ids){
    const first=ids[active],unlocked=artUnlocked(run,active);
    function result(path,input,icon){
      const card=node('div','weave-path');
      card.style.setProperty('--effect',path.color);
      const name=node('strong','',path.name);
      name.prepend(motif(icon));
      card.append(node('span','weave-input',input),name,node('span','',path.description));
      return card;
    }
    function locked(i){
      return node('span','weave-locked',labels[i]+' 봉인 · '+(openingArtHint(run,i)||'은사 카드에서 기술을 먼저 습득하세요.'));
    }
    finish.list.replaceChildren();
    joint.list.replaceChildren();
    if(!unlocked)finish.list.append(locked(active));
    const input=rapid?'평타 연속 · 평타 3회 적중':'모아치기 2단계 이상 적중';
    finish.list.append(result(finishers[first],input,weaveEffects[first].icon));
    const available=[];
    for(const [i,label] of labels.entries()){
      if(i===active)continue;
      if(!artUnlocked(run,i)){
        joint.list.append(locked(i));
        continue;
      }
      const pair=jointArt(first,ids[i]);
      if(!pair)continue;
      const next=label+' · '+artName(run,i)+' 사용 · 마나 '+skillCost(run,i);
      available.push(result(pair,next,weaveEffects[ids[i]].icon));
    }
    if(available.length){
      if(!unlocked)joint.list.append(node('span','weave-locked','시작 기술의 봉인을 해제한 뒤 사용할 수 있습니다.'));
      joint.list.append(...available);
      joint.list.append(node('span','weave-note','두 번째 기술에는 장비 연계 대신 합동기가 붙습니다.'));
    }else{
      const hint=first==='basic'?'숨 고르기는 마무리만 가능합니다. ':'';
      joint.list.append(node('span','weave-note',hint+'서로 다른 두 계열을 한 부위씩 착용한 뒤 두 기술에 하나씩 연결하세요.'),
        node('span','weave-try','전투 실험실의 연계 탭에서 미리 써 볼 수 있습니다.'));
    }
    finish.list.scrollTop=joint.list.scrollTop=0;
  }
  function refresh(reveal){
    const plan=current(),saved=assignments();
    board.dataset.preview=String(preview);
    sources.pane.hidden=effects.pane.hidden=preview;
    finish.pane.hidden=joint.pane.hidden=!preview;
    reset.hidden=preview;
    toggle.textContent=preview?'연계 설정':'마무리·합동기';
    skills.heading.textContent=preview?'시작 기술':'기술 선택';
    instruction.textContent=preview?'연계 발동 후 '+followSeconds+'초 안에 둘 중 하나만 선택하세요.':
      rapid&&plan.trigger==='charge'?'평타 연속 설정 · 집중 대신 연타 3회로 준비합니다.':'도보 전투 · 준비 후 5초 안에 기술을 쓰세요.';
    for(const {select,id} of triggers)select.setAttribute('aria-pressed',String(plan.trigger===id));
    slots.forEach(({select,assigned},i)=>{
      const effect=weaveEffects[plan.slots[i]],automatic=saved[i]==='auto',missing=!automatic&&saved[i]!==plan.slots[i];
      assigned.textContent=(automatic||missing?'자동 · ':'')+effect.name;
      if(missing)assigned.append(node('small','',gearFamilies[saved[i]].name+' 미착용'));
      select.style.setProperty('--effect',effect.color);
      select.setAttribute('aria-pressed',String(i===active));
    });
    for(const {select,id,next} of choices){
      const selected=id===plan.slots[active];
      select.setAttribute('aria-pressed',String(selected));
      next.textContent='마무리 · '+finishers[id].name;
      if(count(id)&&artUnlocked(run,active)){
        // A manual assignment may move the automatic choice on another slot.
        const proposed=weavePlan({weave:assignment(id),familyCounts}).slots;
        const pairs=labels.map((_,i)=>i!==active&&artUnlocked(run,i)&&jointArt(id,proposed[i])?.name).filter(Boolean);
        if(pairs.length)next.textContent+='　합동기 · '+[...new Set(pairs)].join(' / ');
      }
      if(reveal&&selected)select.scrollIntoView({block:'nearest'});
    }
    if(preview)forecast(plan.slots);
    status.textContent=canWeave?labels[active]+' · '+weaveEffects[plan.slots[active]].name:'지금은 열람만 가능';
  }
  refresh(false);
  return board;
}
