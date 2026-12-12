import {abilityIcon,gearIcon,skillArt} from './reward-icons.js';
import {legends} from './treasures.js';
import {horseNames,weaponLabels} from './campaign.js';
import {spellIcon} from './spell-ui.js';

function element(tag,className,text){
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text)node.textContent=text;
  return node;
}
function button(className,text,activate){
  const node=element('button',className,text);
  node.type='button';node.onclick=activate;
  return node;
}

const routes={
  bow:{range:'원거리 · 기동 사격',style:'같은 적에게 세 발을 이어 맞혀 속사합니다. 적이 붙으면 제자리에서 모아차기로 밀어냅니다.'},
  greatsword:{range:'근접 · 넓은 베기',style:'연타로 검기를 모으고 고유기를 연속으로 눌러 쏟아냅니다. 돌진한 자리에 불기둥을 세웁니다.'},
  scales:{label:'마법사',range:'중거리 · 세 속성',style:'무작위 카드로 서로 다른 속성 셋을 뽑고, 각 주문에 공격·방어·제어 중 원하는 용도를 붙입니다.'},
  wand:{label:'소환술사',range:'근접 지휘 · 소환수 군대',style:'천군과 짐승을 불러 목표를 지시합니다. 모아치기로 총공격을 명령하고 소환수를 교대합니다.'}
};

export function showClassSelection(root,options,onConfirm,{refundCount=0}={}){
  const shell=element('section','calling');
  const cards=element('div','calling-cards');
  cards.setAttribute('role','group');cards.setAttribute('aria-label','네 말의 길 선택');
  const detail=element('div','calling-detail');
  const story=element('p','calling-playstyle','말의 카드를 눌러 무기와 기술을 살펴보세요.');
  story.setAttribute('aria-live','polite');
  const powers=element('div','calling-powers');
  const evolution=element('div','calling-evolution');
  evolution.hidden=true;
  const affirm=element('div','calling-action');
  let chosen=null;
  const confirm=button('primary calling-confirm','따를 말 선택',()=>{if(chosen)onConfirm(chosen.weapon)});
  confirm.disabled=true;
  affirm.append(confirm);
  if(refundCount>0)affirm.append(element('small','calling-refund',`지금까지 고른 은사 카드 ${refundCount}장을 모두 돌려받습니다`));
  affirm.append(element('small','calling-refund','전직의 힘 · 모든 공격 위력 +25% · 받는 피해 −10%'));
  const picks=[];

  function select(option){
    chosen=option;
    for(const [item,card] of picks)card.setAttribute('aria-pressed',String(item===option));
    story.textContent=routes[option.weapon].style;
    const skillNodes=(option.skills||[]).map((name,index)=>{
      const skill=element('span','calling-power');
      const icon=option.weapon==='scales'?spellIcon(['fire','ice','wind'][index]):skillArt(option.weapon,index,option);
      skill.append(icon,element('span','',name));
      return skill;
    });
    powers.replaceChildren(...skillNodes);
    evolution.hidden=!option.description;
    evolution.replaceChildren(element('strong','',option.ready?option.training+' 보유 · 마을 제단에서 진화':option.training+' 획득 후 마을 제단에서 진화'),
      element('span','',option.description));
    confirm.textContent=horseNames[option.weapon]+' 선택';
    confirm.disabled=false;
  }

  for(const option of options){
    const route=routes[option.weapon];
    if(!route)continue;
    const card=button('calling-card','',()=>select(option));
    card.dataset.weapon=option.weapon;card.setAttribute('aria-pressed','false');
    const illustration=element('span','calling-illustration');
    illustration.setAttribute('aria-hidden','true');
    const identity=element('span','calling-identity');
    const weapon=element('span','calling-weapon');
    weapon.append(gearIcon('weapon',option.weapon),element('span','',route.label||weaponLabels[option.weapon]));
    identity.append(element('strong','calling-horse',horseNames[option.weapon]),weapon,element('small','calling-range',route.range));
    card.append(illustration,identity);cards.append(card);picks.push([option,card]);
  }
  detail.append(story,powers,evolution,affirm);shell.append(cards,detail);root.append(shell);
}

function gearPlate(weapon,item,caption){
  const plate=element('div','comparison-item');
  plate.dataset.rarity=item?.rar||'empty';
  const icon=element('span','comparison-icon');
  if(item)icon.append(gearIcon(item.slot,weapon,item));
  const copy=element('span','comparison-item-copy');
  copy.append(element('small','comparison-tag',caption),element('strong','',item?item.name+(item.level>0?' +'+item.level:''):'빈 슬롯'));
  if(item)copy.append(element('small','comparison-quality',[item.rarity,item.slotName,item.baseName].filter(Boolean).join(' · ')));
  if(item?.source)copy.append(element('small','comparison-quality',item.source));
  plate.append(icon,copy);
  return plate;
}

export function showGearComparison(root,{weapon,current,item,changes=[],removing=false,acquired=false}){
  const section=element('section','equipment-comparison');
  section.setAttribute('aria-label','장비 교체 능력 비교');
  const pair=element('div','comparison-pair');
  pair.append(gearPlate(weapon,current,'현재 착용'),gearPlate(weapon,removing?null:item,removing?'해제 후':acquired?'획득 장비':'선택 장비'));
  section.append(pair);
  if(acquired){
    pair.lastElementChild.classList.add('comparison-find');
    const trait=item.sigilLine||item.uniquePower||legends[item.legend]?.[1]||item.setName;
    if(trait){
      const banner=element('p','comparison-find-power',trait);
      const duplicate=item.sigilLine&&!changes.some(change=>change.key==='sigil-'+item.sigil&&change.up);
      if(duplicate)banner.append(element('small','',' · 이미 활성 중인 문양입니다.'));
      section.append(banner);
    }
  }

  const numeric=changes.filter(change=>!change.effect&&change.label&&change.beforeText!=null&&change.afterText!=null);
  if(numeric.length){
    const table=element('table','comparison-stats');
    const header=element('tr');
    for(const title of ['능력','현재','교체 후','변화']){
      const heading=element('th','',title);heading.scope='col';header.append(heading);
    }
    const head=element('thead');head.append(header);
    const body=element('tbody');
    for(const {label,beforeText,afterText,deltaText,up} of numeric){
      const row=element('tr'),metric=element('th','',label);metric.scope='row';
      row.append(metric,element('td','',beforeText),element('td','',afterText),element('td',up?'gain':'loss',deltaText||(up?'↑':'↓')));body.append(row);
    }
    table.append(head,body);section.append(table);
  }
  const effects=changes.filter(change=>!numeric.includes(change)&&!(acquired&&change.up&&change.key==='sigil-'+item.sigil));
  if(effects.length){
    const list=element('ul','comparison-effects');
    for(const change of effects)list.append(element('li',change.up?'gain':'loss',change.text));
    section.append(list);
  }
  if(!changes.length)section.append(element('p','comparison-even','착용 능력 변화 없음'));
  if(acquired){
    const traits=[...(item?.affixLines||[]),item?.familyLine,legends[item?.legend]?.[1]].filter(Boolean);
    if(traits.length){
      const detail=element('details','comparison-traits'),list=element('ul');
      for(const trait of traits)list.append(element('li','',trait));
      detail.append(element('summary','','획득 장비의 옵션'),list);section.append(detail);
    }
  }
  root.append(section);
  return section;
}

const altarMotifs={hp:'heart',atk:'fire',guard:'shield',potion:'chalice',gold:'light',reroll:'river',luck:'burst',wisdom:'branch',covenant:'unlock',dash:'dash',hope:'heart'};
export function showUpgradeAltar(root,{options,talents,selected,onBuy}){
  const altar=element('section','upgrade-altar');
  const stones=element('div','altar-stones'),details=element('div','altar-details');
  stones.setAttribute('role','group');stones.setAttribute('aria-label','성전 강화 각인');
  let current=options.find(item=>item.id===selected)||options[0];
  const entries=options.map(item=>{
    const socket=button('altar-stone','',()=>{current=item;update()});
    const icon=abilityIcon({behaviorIcon:altarMotifs[item.id]},'sword');
    const slots=element('span','altar-ranks');
    slots.setAttribute('aria-hidden','true');
    for(let i=0;i<item.max;i++)slots.append(element('i',i<item.level?'earned':''));
    socket.append(icon.image,element('span','',item.name),slots);
    socket.setAttribute('aria-label',item.name+' '+item.level+'/'+item.max);
    stones.append(socket);
    return [item,socket];
  });
  const balance=element('small','altar-talents','보유 달란트 '+talents);
  const name=element('h3',''),description=element('p','');
  const confirm=button('primary altar-confirm','',()=>onBuy(current.id));
  function update(){
    for(const [item,socket] of entries)socket.setAttribute('aria-pressed',String(item===current));
    name.textContent=current.name;description.textContent=current.description;
    confirm.textContent=current.price===null?'최대 수련 완료':'각인 새기기 · '+current.price+' 달란트';
    confirm.disabled=!current.canBuy;
  }
  details.append(balance,name,description,confirm);altar.append(stones,details);root.append(altar);update();
}

export function showChronicle(root,{churches,difficulty,blessings,chapters,active=[],finalRewards,relics}){
  const book=element('section','chronicle-book');
  const route=element('div','chronicle-page'),collection=element('div','chronicle-page');
  const clears=churches.filter(church=>church.cleared).length;
  const itinerary=element('ul','chronicle-itinerary');
  for(const church of churches){
    const entry=element('li',church.cleared?'cleared':'');
    entry.append(element('span','',church.name),element('small','',church.cleared?'정화':'미방문'));
    itinerary.append(entry);
  }
  route.append(element('small','chronicle-summary',difficulty+' · '+clears+' / '+churches.length),element('h3','','일곱 교회'),itinerary);
  function section(title,items,format,rarity){
    collection.append(element('h3','',title));
    const list=element('ul','chronicle-entries');
    for(const item of items){
      const line=element('li','',format(item));
      if(rarity)line.dataset.rarity=rarity;
      list.append(line);
    }
    if(!items.length)list.append(element('li','empty','아직 없음'));
    collection.append(list);
  }
  section('전설의 복 '+blessings.length+' / 12',blessings,gift=>gift.label+' · '+gift.reference+'\n'+gift.effect,'legend');
  if(active.length)section('마음에 새긴 말씀 · '+active.length+' / 3',active,chapter=>chapter.name+' · '+chapter.description,'primordial');
  section('발견한 태초 말씀 · '+chapters.length+'편',chapters,chapter=>[chapter.name,chapter.theme].join(' · '),'primordial');
  section('현재 유물',relics,name=>name);
  if(finalRewards.length)section('마지막 순례의 보상',finalRewards,gift=>gift.label);
  book.append(route,collection);root.append(book);
}
