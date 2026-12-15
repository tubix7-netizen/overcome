import {abilityIcon,gearIcon,skillArt} from './reward-icons.js';
import {legends} from './treasures.js';
import {horseNames,weaponLabels} from './campaign.js';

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
  sword:{range:'근접 · 순간이동',style:'검사로 끝까지 순례합니다. 수련과 비전을 유지하며, 안장을 얻으면 적 뒤로 순간이동해 벱니다.'},
  bow:{range:'원거리 · 기동 사격',style:'이동하며 평타 세 발로 깃을 터뜨립니다. 적이 붙으면 모아치기로 밀어낼 수 있습니다.'},
  greatsword:{range:'근접 · 넓은 베기',style:'고유기를 연속으로 눌러 세 번 베거나 두 번째 베기 뒤 모아치기로 검기를 날립니다.'},
  scales:{label:'마법사',range:'중거리 · 속성 조합',style:'무작위 카드에서 세 속성을 고르고 각각 공격·방어·제어 중 하나로 빚습니다. 세 주문을 5초 안에 이으면 삼중주가 터집니다.'},
  wand:{label:'소환술사',range:'근접 지휘 · 소환수 군대',style:'짧게 눌러 종류를 바꾸고 길게 눌러 소환합니다. 역량이 부족하면 다친 소환수부터 교대합니다.'}
};

export function showClassSelection(root,options,onConfirm,{talents=0}={}){
  const shell=element('section','calling');
  const cards=element('div','calling-cards');
  if(options.some(o=>o.weapon==='sword'))cards.classList.add('with-sword');
  cards.setAttribute('role','group');cards.setAttribute('aria-label','전직 또는 검사 유지');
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
  const payout='기술·직업 단련·각성 초기화 · '+talents+'장 → 달란트 +'+talents;
  const refund=element('small','calling-refund',payout);
  affirm.append(refund);
  affirm.append(element('small','calling-refund','전직의 힘 · 모든 공격 위력 +25% · 받는 피해 −10%'));
  const picks=[];

  function select(option){
    chosen=option;
    for(const [item,card] of picks)card.setAttribute('aria-pressed',String(item===option));
    story.textContent=routes[option.weapon].style;
    const skillNodes=(option.skills||[]).map((name,index)=>{
      const skill=element('span','calling-power');
      skill.append(skillArt(option.weapon,index,option),element('span','',name));
      return skill;
    });
    powers.replaceChildren(...skillNodes);
    evolution.hidden=!option.description;
    evolution.replaceChildren(element('strong','',option.ready?'마을 기도 제단에서 진화':option.training+' · '+option.blessing+' 획득 후 기도 제단에서 진화'),
      element('span','',option.description));
    const keep=option.weapon==='sword';
    refund.textContent=keep?'검 수련·비전·각성 유지 · 달란트 정산 없음':payout;
    confirm.textContent=keep?'검사로 계속':horseNames[option.weapon]+' 선택';
    confirm.disabled=false;
  }

  for(const option of options){
    const route=routes[option.weapon];
    if(!route)continue;
    const card=button('calling-card','',()=>select(option));
    card.dataset.weapon=option.weapon;card.setAttribute('aria-pressed','false');
    const illustration=element('span','calling-illustration');
    illustration.setAttribute('aria-hidden','true');
    if(option.weapon==='sword')illustration.append(gearIcon('weapon','sword'));
    const identity=element('span','calling-identity');
    const weapon=element('span','calling-weapon');
    weapon.append(gearIcon('weapon',option.weapon),element('span','',route.label||weaponLabels[option.weapon]));
    identity.append(element('strong','calling-horse',horseNames[option.weapon]||'검사 유지'),weapon,element('small','calling-range',route.range));
    card.append(illustration,identity);cards.append(card);picks.push([option,card]);
  }
  detail.append(story,powers,evolution,affirm);shell.append(cards,detail);root.append(shell);
}

function gearPlate(weapon,item,caption,acquired){
  const plate=element('div','comparison-item');
  plate.dataset.rarity=item?.rar||'empty';
  const icon=element('span','comparison-icon');
  if(item)icon.append(gearIcon(item.slot,weapon,item));
  const copy=element('span','comparison-item-copy');
  copy.append(element('small','comparison-tag',caption),element('strong','',item?item.name+(item.level>0?' +'+item.level:''):'빈 슬롯'));
  if(item)copy.append(element('small','comparison-quality',[item.rarity,item.slotName,item.saleValue&&!item.engraved?'판매가 '+item.saleValue+' 골드':''].filter(Boolean).join(' · ')));
  if(item?.source)copy.append(element('small','comparison-quality',item.source));
  plate.append(icon,copy);
  if(item?.power){
    const power=element('div','comparison-power');
    power.append(element('strong','',item.power.name+' · '+item.power.cooldown+'초'),element('span','',item.power.effect));
    if(item.power.next)power.append(element('small','',item.power.next));
    if(item.link){
      const link=item.link;
      const title=element('strong','link-sigil',(link.active?'연계 발동':link.label+' 각성 '+link.progress+'/2')+' · '+link.name);
      const note=element('span','link-effect',link.effect);
      power.dataset.link=link.active?'active':'pending';power.append(title,note);
    }
    plate.append(power);
  }
  if(acquired&&item?.patternLine)plate.append(element('small','comparison-pattern',item.patternLine));
  return plate;
}

export function showGearComparison(root,{weapon,current,item,changes=[],removing=false,acquired=false}){
  const section=element('section','equipment-comparison');
  if(acquired)section.classList.add('gear-acquired');
  section.setAttribute('aria-label','장비 교체 능력 비교');
  const pair=element('div','comparison-pair');
  pair.append(gearPlate(weapon,current,'현재 착용',acquired),gearPlate(weapon,removing?null:item,removing?'해제 후':acquired?'획득 장비':'선택 장비',acquired));
  section.append(pair);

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
  const effects=changes.filter(change=>!numeric.includes(change)&&!/^(?:power|gear-link)-/.test(change.key)&&!(acquired&&change.key?.startsWith('pattern-')));
  if(effects.length){
    const list=element('ul','comparison-effects');
    for(const change of effects)list.append(element('li',change.up?'gain':'loss',change.text));
    section.append(list);
  }
  if(!changes.length)section.append(element('p','comparison-even','착용 능력 변화 없음'));
  if(acquired){
    const traits=[item?.uniquePower,...(item?.affixLines||[]),item?.familyLine,legends[item?.legend]?.[1]].filter(Boolean);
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
  section('교회의 복 '+blessings.length+' / 12',blessings,gift=>gift.label+' · '+gift.reference+'　'+gift.effect,'legend');
  if(active.length)section('마음에 새긴 말씀 · '+active.length+' / 3',active,chapter=>chapter.name+' · '+chapter.description,'primordial');
  section('발견한 태초 말씀 · '+chapters.length+'편',chapters,chapter=>[chapter.name,chapter.theme].join(' · '),'primordial');
  section('현재 유물',relics,name=>name);
  if(finalRewards.length)section('마지막 순례의 보상',finalRewards,gift=>gift.label);
  book.append(route,collection);root.append(book);
}
