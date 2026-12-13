import {fieldEnemies} from './field-enemies.js';
import {cycleInfo,cycleSteps} from './journey.js';
import {trophyCatalog} from './loot.js';
import {legends} from './treasures.js';

const stories=new Map(Object.values(fieldEnemies).filter(foe=>foe.memory).map(foe=>[foe.name,foe.memory]));

function node(tag,text='',cls=''){
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  return el;
}
function meter(label,value,max){
  const line=node('progress');
  line.setAttribute('aria-label',label);
  line.max=max;line.value=Math.min(value,max);
  return line;
}

export function journalPages(state,{panel,action,journal,trophyShelf,recordCards}){
  const run=state.run;
  const names=(past=[],now=[])=>[...new Set([...now,...past])];
  const foes=names(state.bestiary,run.encountered),gifts=names(state.collectedCards,run.cardNames);
  function page(title,back=journal){
    panel('순례 일지',title,'',back,'chronicle',null);
    const root=node('section','','chronicle-page journal-page');
    document.getElementById('panelBody').append(root);
    return root;
  }
  function collection(title,all,current=[],isBestiary=false){
    const root=page(title+' · '+all.length+'종',memories);
    if(!all.length)root.append(node('span',isBestiary?'길에서 만난 적을 여기에 기록합니다.':'첫 은사를 기다립니다.'));
    const held=new Set(current);
    for(const recent of [true,false]){
      const group=all.filter(name=>held.has(name)===recent);
      if(!group.length)continue;
      const list=node('ul','','chronicle-entries');
      root.append(node('h3',(recent?'이번 순례':'지난 순례')+' · '+group.length+'종'));
      for(const name of group){
        const story=isBestiary&&stories.get(name);
        if(story){
          const entry=node('details');
          entry.append(node('summary',name+' · '+story.reference),node('strong',story.place),
            node('p',story.account),node('p',story.tactic));
          root.append(entry);
        }else{
          const item=node('li',name);
          if(recent)item.dataset.rarity='primordial';
          list.append(item);
        }
      }
      if(list.childElementCount)root.append(list);
    }
  }
  function memories(){
    const root=page('기억에 남은 순례');
    const kills=(state.totalKills||0)+(['defeat','complete'].includes(run.phase)?0:run.kills||0);
    root.append(node('h3','누적 처치 · '+kills.toLocaleString('ko-KR')+' / 1,000'),
      meter('누적 처치',kills,1000),node('small',kills>=1000?'달성 · 다음 순례부터 깊은 호흡 1단계':'누적 처치 1,000회 달성 시 다음 순례부터 깊은 호흡 1단계','chronicle-summary'));
    const catalog=trophyCatalog(state);
    action('만난 적 · '+foes.length+'종',()=>collection('만난 적',foes,run.encountered,true),'choice','적의 이야기와 전투 기록');
    action('선택한 은사 · '+gifts.length+'종',()=>collection('선택한 은사',gifts,run.cardNames),'choice','이번 순례와 지난 순례의 은사');
    action('보스 전리품 · '+catalog.filter(t=>t.found).length+' / '+catalog.length,()=>trophyShelf(memories),'choice','보스마다 정해진 전설 장비');
    if(state.runRecords?.length)action('순례 기록 카드 · '+state.runRecords.length+'장',()=>recordCards(memories),'choice','지난 여정의 빌드');
    const extracted=names(state.extracted,run.extracted).map(id=>legends[id]?.[0]).filter(Boolean);
    if(extracted.length){
      const list=node('ul','','chronicle-entries');
      for(const name of extracted)list.append(node('li',name));
      root.append(node('h3','추출한 전설'),list);
    }
  }
  function round(){
    const info=cycleInfo(state),levels={normal:'기본',hard:'하드',truth:'트루모드'};
    const root=page('순례 회차 · '+info.round+'회차');
    const row=node('div','','journal-path');
    for(const [id,title] of Object.entries(levels)){
      const step=node('div'),count=info.clears[id],needed=cycleSteps[id];
      const active=id===info.difficulty;
      if(active)step.setAttribute('aria-current','step');
      step.append(node('strong',title+(active?' · 현재':'')),node('span','완주 '+count+(needed?' / '+needed:'')+'회'));
      if(needed)step.append(meter(title+' 완주',count,needed));
      row.append(step);
    }
    const clears=Math.min(info.cycle,20);
    root.append(row,node('small',info.next?levels[info.next]+' 개방까지 '+levels[info.difficulty]+' '+(info.needed-info.progress)+'회 남음':'모든 난이도 개방','chronicle-summary'),
      node('h3','이번 회차의 적 · 생명 +'+clears*15+'% · 피해 +'+clears*7+'%'),
      node('span','완주할 때마다 적의 생명은 15%, 피해는 7%씩 최대 20번까지 증가합니다. 회차가 오르면 적이 늘고 보스의 공격이 빨라지며 정산 달란트도 늘어납니다.'),
      node('span','하드부터 지도가 뒤틀리고 초월 장비가 등장합니다. 트루모드에서는 태초 장비도 얻을 수 있습니다.'));
  }
  return {memories,round};
}
