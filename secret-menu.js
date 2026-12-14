import {secretChoices,secretElements,currentSecret} from './secrets.js';
import {elements,augments,augmentSlots,heldAugments,heldInSlot,fusions,fusionFor,
  fusionTriggers,fusionBonusFor,fusionBonuses,resonances} from './augments.js';
import {spellLabel} from './spellbook.js';
import {abilityIcon} from './reward-icons.js';
import {sound} from './sound.js';

const weaponRows=['sword','greatsword','bow','scales','wand'];
const prompts={
  'jordan-crossing':'대시 → 공격','thorn-wreath':'평타 두 번 → 3타 또는 고유기','fourth-bell':'길게 → 자동 4타 · 3타 뒤 다시 길게 → 강화',
  'rift-return':'모아치기 → 대시','twin-anvils':'공격 고유기 → 평타 또는 모아치기','watch-gate':'유틸기 → 평타 → 모아치기',
  'bow-sunwheel':'평타 명중 → 대시 또는 유틸기','bow-polaris':'모아치기 → 평타 두 번','bow-twin-moons':'평타 → 2m 이동 → 평타 2회',
  'dawn-prism':'주문 → 평타','sky-clock':'평타 명중 → 대시','living-whorl':'2단계 이상 모아치기 → 주문',
  'ranks-of-dawn':'전투 소환수 → 평타 3회','flock-refuge':'소환 → 대시 → 공격','censer-relay':'소환 → 2단계 이상 모아치기'
};
export const commandFor=run=>prompts[currentSecret(run)?.id]||'';
function node(tag,cls,text){
  const item=document.createElement(tag);
  item.className=cls;
  if(text)item.textContent=text;
  return item;
}

export function secretPicture(weapon,index){
  const picture=node('span','secret-picture');
  picture.setAttribute('aria-hidden','true');
  picture.style.setProperty('--row',weaponRows.indexOf(weapon));
  picture.style.setProperty('--col',index);
  return picture;
}

// The same picker works for a first unlock, the laboratory and the codex.
// Previewing a card does not spend anything or change a live build.
export function secretDeck(run,{select,lab=false,locked='',preview=run.secret}={}){
  const choices=secretChoices(run.weapon),held=secretElements(run);
  const root=node('section','secrets'),row=node('div','secret-row'),detail=node('div','secret-detail');
  row.setAttribute('role','group');row.setAttribute('aria-label','전투 비전');
  const buttons=choices.map((item,index)=>{
    const card=node('button','secret-card');
    card.type='button';card.dataset.id=item.id;card.style.setProperty('--accent',item.color);
    const art=secretPicture(run.weapon,index);
    const title=node('strong','secret-name',item.name);
    const action=node('span','secret-command',prompts[item.id]);
    card.append(art,title,action);
    if(lab){
      const pair=node('span','lab-affinities');
      for(const [key] of item.nodes){
        const tag=node('span','',elements[key].name);
        tag.style.setProperty('--element',elements[key].color);
        pair.append(tag);
      }
      card.append(pair);
    }
    if(item.id===run.secret)card.append(node('small','secret-user',lab?'선택':'장착'));
    card.onclick=()=>{if(lab)select(item);else show(index)};
    row.append(card);return card;
  });
  function show(index){
    const item=choices[index];
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===index));
    detail.style.setProperty('--accent',item.color);
    detail.replaceChildren();
    const copy=node('div','secret-copy');
    copy.append(node('strong','',item.name),node('span','',item.description));
    const nodes=node('div','secret-nodes');
    for(const [element,text] of item.nodes){
      const el=elements[element],active=held.has(element);
      const path=node('div','secret-branch'+(active?' unlocked':''));
      path.style.setProperty('--element',el.color);
      const label=node('b','',el.name+' '+(active?'발동':'각성'));
      path.append(label,node('span','',text));nodes.append(path);
    }
    detail.append(copy,nodes);
    if(!lab){
      const current=item.id===run.secret;
      const choose=node('button',current?'secondary secret-select':'primary secret-select',current?'장착 중':locked||'비전 장착');
      choose.disabled=!!locked||current||!select;
      choose.type='button';
      choose.onclick=()=>select(item);
      detail.append(choose);
    }
  }
  root.append(row,detail);
  show(Math.max(0,choices.findIndex(s=>s.id===preview)));
  return root;
}

// Lab presets combine two compatible awakenings on the same action. This
// immediately demonstrates both branches and the corresponding fusion.
export function labPreset(choice){
  if(!choice)return {};
  return Object.fromEntries(choice.nodes.map(([element])=>{
    const a=augments.find(card=>card.slot==='basic'&&card.element===element&&!card.weapon);
    return [a.id,1];
  }));
}
export function secretProgress(run){
  const secret=currentSecret(run);if(!secret)return '비전 선택';
  const held=secretElements(run);
  return secret.name+'  '+secret.nodes.filter(([key])=>held.has(key)).length+'/2';
}

// Laboratory controls use the same rank data and fusion tables as a real fight.
// Only the transient setup is edited; refresh reconstructs the actor from it.
const slots=Object.keys(augmentSlots);
function control(cls,label,click,selected){
  const button=node('button',cls,label);
  button.type='button';
  if(selected!==undefined)button.setAttribute('aria-pressed',String(selected));
  button.onclick=click;
  return button;
}
function meter(rank){
  const marks=node('span','lab-pips');
  marks.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)marks.append(node('i',i<rank?'lit':''));
  return marks;
}
function awakenings(root,setup,hero,refresh){
  const active=setup.labSlot||'basic',held=heldInSlot(hero,active);
  const describe=text=>hero.weapon==='scales'?spellLabel(text):text;
  const affinity=currentSecret(hero).nodes.map(([el])=>el);
  const fusion=fusionFor(hero,active),bonus=fusionBonusFor(hero,active),goal=fusionBonuses[active];
  const bar=node('nav','lab-slots'),forge=node('div','lab-forge');
  const grid=node('div','lab-runes'),panel=node('section','lab-result');
  bar.setAttribute('aria-label','각성을 새길 기술');
  panel.setAttribute('aria-live','polite');
  function edit(changes){
    setup.preset=false;
    setup.augments={...setup.augments,...changes};
    const complete=fusion&&held.every(a=>(changes[a.id]??a.rank)===3);
    sound(complete?'gift':'interact');
    const top=root.scrollTop;
    refresh();
    document.querySelector('.workbench .lab').scrollTop=top;
  }
  for(const slot of slots){
    const pair=heldInSlot(hero,slot),name=describe(augmentSlots[slot].label);
    const tab=control('lab-slot',name,()=>{
      setup.labSlot=slot;
      sound('interact');
      refresh();
    },active===slot);
    const done=!!fusionBonusFor(hero,slot);
    tab.append(node('small',done?'complete':'',done?'완성':pair.length+'/2'));
    bar.append(tab);
  }
  for(const card of augments){
    if(card.slot!==active||card.weapon&&card.weapon!==hero.weapon)continue;
    const {id,name,element}=card,el=elements[element],rank=setup.augments[id]||0;
    const full=!rank&&held.length===2;
    const possible=!rank&&held.length===1?fusions.get([element,held[0].element].sort().join('+')):null;
    const title=describe(card.description);
    const next=rank>0&&rank<3?describe(card.ranks[rank-1]):'';
    const pick=control('lab-rune','',()=>edit({[id]:(rank+1)%4}),rank>0);
    pick.dataset.rank=rank;
    pick.disabled=full;
    pick.style.setProperty('--element',el.color);
    pick.title=[title,next,possible&&possible.name+' · '+possible.effect].filter(Boolean).join(' ');
    const link=affinity.includes(element);
    const tag=possible?possible.name:el.name+(link?' · 비전':'')+(card.weapon?' · 전용':'');
    const hint=full?'다른 각성을 먼저 해제하세요':rank===3?'누르면 해제':rank?'누르면 강화':'누르면 장착';
    pick.setAttribute('aria-label',[name,el.name,rank&&rank+'단계',link&&'비전 연계',hint,pick.title].filter(Boolean).join(' · '));
    const icon=abilityIcon({behaviorIcon:el.icon},hero.weapon).image;
    const sub=node('small','',tag);
    if(link)pick.classList.add('linked');
    pick.append(icon,node('span','lab-rune-name',name),sub,meter(rank));
    grid.append(pick);
  }
  const stack=node('div','lab-stack');
  for(const card of held){
    const line=node('div','lab-equipped');
    line.style.setProperty('--element',elements[card.element].color);
    const label=node('b','',card.name+' · '+card.rank+'단계');
    const remove=control('lab-remove','해제',()=>edit({[card.id]:0}));
    remove.setAttribute('aria-label',card.name+' 해제');
    line.append(label,remove);
    stack.append(line);
  }
  if(held.length<2){
    const tip=held.length?'두 번째 각성을 고르면 융합됩니다.':'각성 두 개를 골라 융합하세요.';
    stack.append(node('span','lab-open-slot',tip));
  }
  panel.append(stack);
  if(fusion){
    const joined=node('div','lab-joined');
    joined.style.setProperty('--a',elements[held[0].element].color);
    joined.style.setProperty('--b',elements[held[1].element].color);
    joined.append(node('strong','',fusion.name),node('span','',describe(fusionTriggers[active]+' '+fusion.effect)));
    panel.append(joined);
  }
  const finish=node('div','lab-mastery'+(bonus?' complete':''));
  finish.append(node('strong','',(bonus?'융합 완성':'완성 효과')+' · '+goal.name),node('span','',describe(goal.effect)));
  if(!bonus){
    if(fusion)finish.append(control('lab-max','둘 다 3단계로 강화',()=>edit(Object.fromEntries(held.map(c=>[c.id,3])))));
    else finish.append(node('small','','각성 두 개가 모두 3단계일 때 발동'));
  }
  panel.append(finish);
  const tray=node('div','lab-tray');
  tray.append(grid,node('div','lab-rune-hint',fusion?'장착한 각성을 다시 누르면 강화되고, 3단계에서 누르면 해제됩니다.':
    held.length?'두 번째 카드에 융합 결과가 표시됩니다.':'비전 표시가 있는 속성을 고르면 추가 동작이 열립니다.'));
  for(const card of held){
    const desc=node('p','lab-effect');
    desc.style.setProperty('--element',elements[card.element].color);
    const rankText=card.ranks.slice(0,card.rank-1);
    desc.append(node('b','',card.name),describe([card.description,...rankText].join(' ')));
    tray.append(desc);
  }
  for(const key of resonances(hero)){
    const line=node('div','lab-resonance',describe(elements[key].resonance));
    line.style.setProperty('--element',elements[key].color);
    panel.append(line);
  }
  forge.append(tray,panel);
  root.replaceChildren(bar,forge);
}

export function labWorkshop({root,tabs,tools,rail,info,setup,hero,refresh}){
  rail.setAttribute('role','group');
  rail.setAttribute('aria-label','직업 선택');
  tools.setAttribute('role','group');
  tools.setAttribute('aria-label','실험 옵션');
  tabs.setAttribute('aria-label','전투 설정');
  const attuned=secretElements(hero),secret=currentSecret(hero);
  const magic=hero.weapon==='scales';
  const mastery=setup.firstRank+setup.secondRank+setup.calling+(magic?setup.thirdRank:0);
  const counts={
    secret:secret.nodes.filter(([element])=>attuned.has(element)).length+'/2',
    skill:mastery+'/'+(magic?15:11),augment:heldAugments(hero).length+'/8',
    gear:Object.keys(setup.trials||{}).length+'/6',arena:setup.roomId+'/14'
  };
  for(const tab of tabs.children)tab.append(node('small','lab-count',counts[tab.dataset.page]));
  if(setup.tab==='augment'){
    awakenings(root,setup,hero,refresh);
    const count=slots.filter(slot=>fusionFor(hero,slot)).length;
    const complete=slots.filter(slot=>fusionBonusFor(hero,slot)).length;
    info.lastElementChild.textContent='융합 '+count+' · 완성 '+complete+' · 공명 '+resonances(hero).length;
  }
  if(setup.tab==='skill'){
    // Keep the technique, its selected effect and its training controls together.
    let block=null;
    for(const section of Array.from(root.children)){
      if(!block||section.querySelector('.skill-art')||section.querySelector('h3').textContent.startsWith('직업 단련')){
        block=node('div','lab-training');
        root.append(block);
      }
      block.append(section);
    }
  }
}
