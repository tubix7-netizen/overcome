import {gearIcon,skillArt} from './reward-icons.js';
import {legends} from './treasures.js';
import {horseNames} from './campaign.js';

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
  bow:{range:'원거리 · 기동 사격',style:'이동하며 평타 세 발로 깃을 터뜨립니다. 적이 붙으면 모아치기로 밀어낼 수 있습니다.'},
  greatsword:{range:'근접 · 넓은 베기',style:'고유기를 연속으로 눌러 세 번 베거나 두 번째 베기 뒤 모아치기로 검기를 날립니다.'},
  scales:{range:'중거리 · 속성 조합',style:'무작위 카드에서 세 속성을 고르고 각각 공격·방어·제어 중 하나로 빚습니다. 세 주문을 5초 안에 이으면 삼중주가 터집니다.'},
  wand:{range:'근접 지휘 · 소환수 군대',style:'짧게 눌러 종류를 바꾸고 길게 눌러 소환합니다. 역량이 부족하면 다친 소환수부터 교대합니다.'}
};

export function showClassSelection(root,options,onConfirm,{talents=0}={}){
  const shell=element('section','calling');
  const cards=element('div','calling-cards');
  cards.setAttribute('role','group');cards.setAttribute('aria-label','전직할 직업 선택');
  const detail=element('div','calling-detail');
  const story=element('p','calling-playstyle','카드를 눌러 네 직업의 전투 방식과 기술을 비교해 보세요.');
  story.setAttribute('aria-live','polite');
  const powers=element('div','calling-powers');
  const evolution=element('div','calling-evolution');
  evolution.hidden=true;
  const affirm=element('div','calling-action');
  let chosen=null;
  const confirm=button('primary calling-confirm','직업 선택',()=>{if(chosen)onConfirm(chosen.weapon)});
  confirm.disabled=true;
  affirm.append(confirm);
  affirm.append(element('small','calling-refund','공통 카드까지 초기화 · 장비 유지 · 직업이 다른 무기는 장착 해제'));
  affirm.append(element('small','calling-refund','전직 즉시 달란트 +'+talents+' · 마을에서 장비 각인에 사용'));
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
    evolution.replaceChildren(element('strong','','진화 카드'),
      element('span','',option.description));
    confirm.textContent=option.label+'로 전직';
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
    weapon.append(gearIcon('weapon',option.weapon),element('span','',option.label));
    identity.append(element('strong','calling-horse',horseNames[option.weapon]),weapon,element('small','calling-range',route.range));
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

export function showChronicle(root,{churches,difficulty,blessings=[],chapters=[],cards=[],finalRewards=[]}){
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
  section('이번 순례에서 고른 카드',cards,name=>name);
  section('교회의 복 '+blessings.length+' / 12',blessings,gift=>gift.label+' · '+gift.reference,'legend');
  if(chapters.length)section('발견한 태초 말씀 · '+chapters.length+'편',chapters,chapter=>[chapter.name,chapter.theme].join(' · '),'primordial');
  if(finalRewards.length)section('마지막 순례의 보상',finalRewards,gift=>gift.label);
  book.append(route,collection);root.append(book);
}
