import {gearFamilies} from './gear-builds.js';
import {weaveEffects,weaveTriggers} from './weave.js';
import {fusionFor,finishers,followSeconds} from './weave-paths.js';
import {abilityIcon} from './reward-icons.js';
import {spellKeys} from './spellbook.js';

// These are simulated family links only. Neither the bag nor the campaign
// recipe is edited. Picking an already assigned family swaps the two slots.
const presets=[
  {name:'무리전',slots:['cantor','kindler','warder']},
  {name:'보스전',slots:['warder','scout','watchman']}
];
const rapid=(state,attackMode)=>(state.attackMode||attackMode)==='rapid';
const triggerFor=(state,attackMode)=>rapid(state,attackMode)&&state.link.trigger==='charge'?'rhythm':state.link.trigger;

export function labWeaveStats(state,attackMode){
  if(!state.link?.enabled)return {};
  const slots=state.link.slots.slice(0,state.weapon==='scales'?3:2);
  const familyCounts=Object.fromEntries(slots.map(id=>[id,1]));
  return {labWeave:true,familyCounts,weave:{trigger:triggerFor(state,attackMode),slots}};
}

export function labWeave(state,{root,make,attackMode,changed}){
  const link=state.link??={enabled:false,trigger:'rhythm',slots:[...presets[0].slots]};
  const labels=state.weapon==='scales'?spellKeys.map(key=>'주문 '+key):['공격기','유틸기'];
  const repeating=rapid(state,attackMode);
  const controls=make('div','trial-links'),preview=make('div','trial-recipe');
  preview.setAttribute('role','status');
  preview.setAttribute('aria-label','연계 순서와 효과');
  preview.tabIndex=0;
  root.append(controls,preview);
  let active=0;
  function row(title){
    const group=make('div','trial-line');
    group.setAttribute('role','group');
    group.setAttribute('aria-label',title);
    controls.append(group);
    return group;
  }
  function choice(group,label,fn){
    const el=make('button','trial-option',label);
    el.type='button';
    el.onclick=()=>{fn();render();changed()};
    group.append(el);
    return el;
  }
  const mode=row('연계 체험 · 추천 조합');
  const toggle=choice(mode,'',()=>{link.enabled=!link.enabled});
  const suggestions=presets.map(({name,slots})=>{
    const button=choice(mode,name,()=>{
      link.enabled=true;link.trigger='rhythm';link.slots=[...slots];active=0;
    });
    button.title=slots.slice(0,labels.length).map(id=>gearFamilies[id].name).join(' + ')+' · 연타로 시작';
    return button;
  });
  const triggers=row('준비 조건');
  const starts=Object.entries(weaveTriggers).map(([id,{name,description}])=>{
    const button=choice(triggers,name,()=>{link.trigger=id;link.enabled=true});
    button.disabled=id==='charge'&&repeating;
    button.title=button.disabled?'전장에서 평타 연속을 해제하세요':description;
    return {id,button};
  });
  const skills=row('기술 선택');
  const slots=labels.map((name,i)=>{
    const button=choice(skills,name,()=>{active=i});
    const effect=make('small');
    button.append(effect);
    return {button,effect};
  });
  const families=row('선택한 기술의 장비 계열');
  const gear=Object.entries(gearFamilies).map(([id,family])=>{
    const {icon,color,name,description}=weaveEffects[id];
    const button=choice(families,family.name,()=>{
      const previous=link.slots.indexOf(id);
      if(previous!==-1)link.slots[previous]=link.slots[active];
      link.slots[active]=id;
      link.enabled=true;
    });
    button.style.setProperty('--accent',color);
    button.prepend(abilityIcon({behaviorIcon:icon}).image);
    button.title=name+' · '+description;
    return {id,button};
  });

  function show(label,{name,color,description}){
    const entry=make('div','trial-path');
    entry.style.setProperty('--accent',color);
    entry.append(make('strong','',label+' · '+name),make('span','',description));
    preview.append(entry);
  }
  const press=(button,on)=>button.setAttribute('aria-pressed',String(on));
  function render(){
    const trigger=triggerFor(state,attackMode),id=link.slots[active];
    toggle.textContent=link.enabled?'연계 켜짐':'연계 꺼짐';
    press(toggle,link.enabled);
    suggestions.forEach((button,i)=>press(button,link.enabled&&trigger==='rhythm'&&
      labels.every((_,j)=>link.slots[j]===presets[i].slots[j])));
    starts.forEach(({button,id})=>press(button,trigger===id));
    slots.forEach(({button,effect},i)=>{
      const data=weaveEffects[link.slots[i]];
      effect.textContent=data.name;
      button.style.setProperty('--accent',data.color);
      press(button,i===active);
    });
    gear.forEach(({button,id:family})=>press(button,id===family));
    preview.replaceChildren();
    const note='무리전 또는 보스전을 눌러 연계를 켜세요.';
    if(!link.enabled)preview.append(make('div','trial-caption',note));
    if(repeating)preview.append(make('div','trial-hint','평타 연속 사용 중 · 집중은 전장에서 공격 방식을 바꾸면 열립니다.'));
    preview.append(make('b','trial-step',weaveTriggers[trigger].description+' · 5초 안에 첫 기술'));
    show(labels[active],weaveEffects[id]);
    preview.append(make('b','trial-step','그다음 '+followSeconds+'초 안에 하나만 선택'));
    show('마무리 · '+(repeating?'평타 3회 적중':'모아치기 2단계 이상 적중'),finishers[id]);
    labels.forEach((label,i)=>{
      if(i!==active)show('합동기 · '+label,fusionFor(id,link.slots[i]));
    });
    preview.scrollTop=0;
  }
  render();
}
