import {gearIcon,skillArt} from './reward-icons.js';
import {legends} from './treasures.js';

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
  bow:{role:'궁수',range:'원거리 · 집중 사격',style:'거리를 벌리고 사격 각도를 잡아, 노출된 적에게 연달아 명중시킵니다.'},
  greatsword:{role:'전사',range:'근접 · 경직',style:'방패로 공격을 받아낸 뒤, 무거운 일격으로 적의 자세를 무너뜨립니다.'},
  scales:{role:'마법사',range:'중거리 · 범위 제어',style:'적을 인장 안에 묶거나 한곳에 모아, 기술이 닿는 범위를 넓힙니다.'},
  wand:{role:'소환술사',range:'중거리 · 소환',style:'영이 적을 몰아붙이는 동안 자리를 잡아, 장막으로 아군을 돌봅니다.'}
};

export function showClassSelection(root,options,onConfirm){
  const shell=element('section','calling');
  const cards=element('div','calling-cards');
  cards.setAttribute('role','group');cards.setAttribute('aria-label','네 말의 전직 카드');
  const detail=element('div','calling-detail');
  const story=element('p','calling-playstyle','말의 카드를 눌러 무기와 기술을 살펴보세요.');
  story.setAttribute('aria-live','polite');
  const powers=element('div','calling-powers');
  let chosen=null;
  const confirm=button('primary calling-confirm','전직 확정',()=>{if(chosen)onConfirm(chosen.weapon)});
  confirm.disabled=true;
  const picks=[];

  function select(option){
    chosen=option;
    for(const [item,card] of picks)card.setAttribute('aria-pressed',String(item===option));
    story.textContent=routes[option.weapon].style;
    const skillNodes=(option.skills||[]).map((name,index)=>{
      const skill=element('span','calling-power');
      skill.append(skillArt(option.weapon,index),element('span','',name));
      return skill;
    });
    const evolution=option.description&&element('small','calling-evolution',(option.evolved?'즉시 진화 · ':'진화 · ')+option.description);
    if(evolution)skillNodes.push(evolution);
    powers.replaceChildren(...skillNodes);
    confirm.textContent=routes[option.weapon].role+'로 전직';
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
    identity.append(element('small','calling-horse',option.title),element('b','calling-role',route.role),element('small','calling-range',route.range));
    card.append(illustration,identity);cards.append(card);picks.push([option,card]);
  }
  detail.append(story,powers,confirm);shell.append(cards,detail);root.append(shell);
}

function gearPlate(weapon,item,caption){
  const plate=element('div','comparison-item');
  plate.dataset.rarity=item?.rar||'empty';
  const icon=element('span','comparison-icon');
  if(item)icon.append(gearIcon(item.slot,weapon,item));
  const copy=element('span','comparison-item-copy');
  copy.append(element('small','comparison-tag',caption),element('strong','',item?item.name+(item.level>0?' +'+item.level:''):'빈 슬롯'));
  if(item)copy.append(element('small','comparison-quality',[item.rarity,item.slotName].filter(Boolean).join(' · ')));
  plate.append(icon,copy);
  return plate;
}

export function showGearComparison(root,{weapon,current,item,changes=[],removing=false,acquired=false}){
  const section=element('section','equipment-comparison');
  section.setAttribute('aria-label','장비 교체 능력 비교');
  const pair=element('div','comparison-pair');
  pair.append(gearPlate(weapon,current,'현재 착용'),gearPlate(weapon,removing?null:item,removing?'해제 후':acquired?'획득 장비':'선택 장비'));
  section.append(pair);

  const numeric=changes.filter(change=>change.label&&change.beforeText!=null&&change.afterText!=null);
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
  const effects=changes.filter(change=>!numeric.includes(change));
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
