import {journeyTotals,hasDeparted,traitOptions,selectTrait,facilityOptions,upgradeFacility} from './pilgrimage-legacy.js';
import {trainingOptions,selectTraining} from './legacy-training.js';
import {craftOptions,craftLegacy} from './legacy-crafts.js';
import {honors,selectHonor} from './pilgrim-honors.js';
import {relicIcon} from './reward-icons.js';

const sections={
  training:{label:'수련',list:trainingOptions,choose:selectTraining,help:()=> '수련 하나를 골라 매 순례에 적용합니다.'},
  traits:{label:'시작 특성',list:traitOptions,choose:selectTrait,help:run=>hasDeparted(run)?'다음 순례부터 적용 · 첫 출발 때 한 번 지급':'이번 순례부터 적용 · 첫 출발 때 한 번 지급'},
  village:{label:'마을 시설',list:facilityOptions,choose:upgradeFacility,help:()=> '영구 확장 · 이미 지난 정화 보상은 다음 순례부터'},
  craft:{label:'제작',list:craftOptions,choose:craftLegacy,help:run=>'보유 '+run.gold+'골드 · 정금 '+(run.goldDust||0)+' · 기름병 '+run.potions},
  honors:{label:'망토와 칭호',list:honors,choose:selectHonor,help:()=> '망토와 칭호를 하나씩 착용할 수 있습니다.'}
};
const motifs={tailwind:'wings',opening:'dove',rooted:'shield',merchant:'gold',scribe:'reroll',artisan:'dust',
  well:'pitcher',archive:'archive',forge:'kiln',satchel:'balm',lot:'reroll',boots:'sandal',
  lantern:'lamp',tide:'mantle',pathfinder:'survey',dawn:'mantle'};

function element(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
}
function button(cls,label,click,pressed){
  const el=element('button',cls,label);
  el.type='button';
  el.onclick=click;
  if(pressed!=null)el.setAttribute('aria-pressed',String(pressed));
  return el;
}
function requirement(tab,option,totals){
  const n=option.requirement;
  if(tab==='training')return '처치 '+Math.min(n,totals.kills)+' / '+n;
  if(tab==='craft')return '보스 '+Math.min(n,totals.bosses)+' / '+n;
  return n;
}
function command(tab,o){
  if(!o.unlocked)return ['아직 잠겨 있습니다',false];
  if(tab==='village')return [o.price==null?'확장 완료':o.canBuy?'달란트 '+o.price+'개로 확장':'달란트 '+o.price+'개 필요',o.canBuy];
  if(tab==='craft')return [o.reason||'제작하기',o.canCraft];
  return [o.selected?'해제하기':tab==='honors'?'착용하기':'선택하기',true];
}
function detailLine(tab,o,condition){
  if(tab==='village')return o.requirement+' · '+(o.price==null?'최고 단계':'다음 단계 '+(o.rank+1));
  if(tab==='craft')return (o.unlocked?'':condition+' · ')+o.costLabel;
  if(tab==='honors')return (o.kind==='look'?'망토':'칭호')+' · '+condition;
  return condition;
}

export function showLegacy(container,state,tab,changed,interact){
  const totals=journeyTotals(state);
  function draw(current,focusId,receipt){
    const section=sections[current],entries=section.list(state);
    const active=entries.find(o=>o.id===focusId)||entries.find(o=>o.selected)||entries[0];
    const root=element('div','legacy-book'),tabs=element('nav','legacy-tabs'),list=element('div','legacy-list');
    tabs.setAttribute('aria-label','순례의 유산');
    for(const [id,entry] of Object.entries(sections)){
      const b=button('legacy-tab',entry.label,()=>{interact();draw(id)},current===id);
      b.dataset.section=id;
      tabs.append(b);
    }
    for(const o of entries){
      const b=button('legacy-entry','',()=>{interact();draw(current,o.id)},o.id===active.id);
      b.dataset.entry=o.id;
      const art=element('span','legacy-art');
      art.append(relicIcon(motifs[o.id]));
      const badge=o.selected?'적용 중':current==='village'?o.rank+'단계':o.unlocked?'열림':'잠김';
      b.dataset.status=o.selected?'active':o.unlocked?'open':'locked';
      b.append(art,element('span','legacy-name',o.name),element('small','legacy-status',badge));
      list.append(b);
    }
    const detail=element('section','legacy-detail');
    const [label,enabled]=command(current,active);
    const confirm=button('legacy-confirm',label,()=>{
      if(!root.isConnected||!enabled||state.run.phase!=='hub'||state.run.map)return;
      const result=section.choose(state,active.id);
      if(result)changed();
      draw(current,active.id,typeof result==='string'?result:result&&current==='village'?active.name+' '+(active.rank+1)+'단계로 확장했습니다.':'');
    });
    confirm.disabled=!enabled;
    const info=element('div','legacy-info',receipt||section.help(state.run));
    info.setAttribute('role','status');
    if(receipt)info.classList.add('legacy-receipt');
    detail.append(element('strong','legacy-heading',active.name),
      element('span','legacy-cost',detailLine(current,active,requirement(current,active,totals))),
      element('div','legacy-copy',active.description),info,confirm);
    root.append(tabs,list,detail);
    container.replaceChildren(root);
  }
  draw(tab);
}

export function legacyReport(state){
  const {kills,bosses}=journeyTotals(state),start=state.run.legacyStart||{};
  const before={run:{phase:'hub'},totalKills:start.kills,bossKills:start.bosses,deaths:start.deaths};
  const earned=[];
  for(const [id,{list}] of Object.entries(sections)){
    if(id==='village')continue;
    const old=list(before);
    list(state).forEach((item,i)=>{if(item.unlocked&&!old[i].unlocked)earned.push(item.name)});
  }
  const next=trainingOptions(state).find(o=>!o.unlocked)||craftOptions(state).find(o=>!o.unlocked);
  const note=earned.length?'새로 열림 · '+earned.slice(0,2).join(', ')+(earned.length>2?' 외 '+(earned.length-2)+'개':''):
    next?next.name+'까지 '+(next.costLabel?'보스 '+(next.requirement-bosses)+'회':'적 '+(next.requirement-kills)+'명'):'마을에서 다음 순례를 준비하세요.';
  return '누적 처치 '+kills+' · 보스 '+bosses+'회 · 기름병 '+(state.run.oilRank||0)+'강 계승\n'+note;
}
