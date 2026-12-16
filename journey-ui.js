import {gearIcon} from './reward-icons.js';
import {gearLink} from './gear-powers.js';
import {gearSlotNames} from './equipment.js';
import {uniqueGear} from './unique-gear.js';
import {covenantActions,covenantStatus} from './covenant-gear.js';
import {hasSpells,spellLabel} from './spellbook.js';
import {slotCapacity} from './augments.js';

const chapters=[
  ['전투','duel',[
    ['이동과 대시','왼쪽 화면을 누르고 밀어 이동하세요. 이동기 버튼을 짧게 누르면 대시하고 길게 누르면 달립니다. 날아오는 탄환을 향해 대시하면 되받을 수 있습니다.'],
    ['기본 공격과 모아치기','공격을 짧게 누르면 한 타가 나갑니다. 계속 누르면 검·큰 칼은 3타를, 재앙(완드)은 1타 뒤 2타를 모읍니다. 활·저울은 첫 타부터 모을 수 있습니다. 모으면서 이동할 수 있고, 문을 넘어도 충전이 이어집니다. 버튼을 놓으면 모아치기가 나갑니다. 고유기나 주문을 쓴 뒤 4초 안에 공격을 길게 누르면 한 번 더 빨리 모입니다.\n검사의 ‘네 번째 종’을 장착하면 누르고 있는 동안 1~3타를 치고 4타를 모읍니다. 손을 떼면 최대 모아치기와 세 번 베기가 나갑니다. 3타 뒤 1.4초 안에 다시 눌러 모아도 됩니다. 두 방식 모두 단계마다 위력이 10%씩, 최대 30% 늘어납니다. 짧게 네 번 누르면 추가 강화 없이 최대 모아치기가 나갑니다.'],
    ['비전과 속성 연계','첫 공격 고유기를 고른 뒤 직업 비전을 하나 선택합니다. 각성 카드로 비전에 표시된 속성을 얻으면 추가 동작이 열립니다. 어느 기술 칸에 새겨도 됩니다. 전투 밖에서는 기술도감의 비전 탭에서 자유롭게 교체하세요. 전직하면 새 직업의 비전을 다시 선택합니다.'],
    ['은사와 각성','레벨이 오르면 은사 카드 세 장 중 하나를 고릅니다. 카드의 중심은 각성입니다. 평타·모아치기·공격 고유기·유틸기에 각각 두 개까지 새겨지며, 같은 각성을 다시 고르면 최대 3단계까지 강해집니다. 한 도구에 각성 두 개가 모이면 두 속성이 섞인 융합 기술(예: 불+서리 → 증기 폭발)이 생깁니다. 두 각성을 모두 3단계로 키우면 융합할 때마다 추가 효과가 발동합니다. 같은 속성 각성을 서로 다른 두 도구에 새기면 공명 효과도 열립니다.\n수호자를 쓰러뜨리면 대시·유틸기·최대 모아치기·정확한 회피에 동작을 더하는 수호자 은혜도 나옵니다.'],
    ['기마 궁극기','아브라함의 나귀 안장을 얻으면 말 버튼이나 B로 30초 동안 기승할 수 있습니다. 기승 중 한 번 더 누르면 직업별 마무리 기술을 쓰고 즉시 내립니다. 시간이 끝나면 마무리 기술 없이 내립니다.\n말에서 내리면 200초 뒤에 다시 탈 수 있습니다. 기마 수련은 단계마다 기승 시간을 2초 늘리고 대기 시간을 6초 줄입니다. 3단계에서는 36초 동안 타고 182초 동안 기다립니다.'],
    ['원소 반응','서리에 언 적을 번개로 치면 깨뜨림(피해 60% 증가), 불로 녹이면 녹아내림(잠시 약점 노출)이 일어납니다. 불에 그을린 적이 쓰러지면 불길이 이웃에게 번집니다.']
  ]],
  ['직업','wing',[
    ['큰 칼 · 연계','평타와 모아치기 사이에 공격 고유기를 섞어 보세요. 연속 입력 기술은 다음 타격을 이어 가고, 연속 고유기 2타가 적중하면 공격을 길게 눌러 바로 3타를 모을 수 있어요. 참격을 모으는 기술은 쌓아 둔 검기를 한꺼번에 날립니다.'],
    ['마법사 · 세 주문','주문을 쓴 뒤 4초 안에 2단계 이상으로 모아 추를 떨어뜨리면 직전 주문의 속성 효과가 한 번 더 발동합니다. 세 주문 연계도 유지됩니다. 전투가 끝난 뒤에는 기술도감에서 수련 단계를 유지한 채 역할을 바꿀 수 있습니다.'],
    ['활 · 깃 파열','한 적에게 3초 안에 깃 셋을 새기면 마지막 화살이 강해지고 속사가 빨라집니다. 기본 사격은 깃 하나, 대시 직후 사격은 둘을 새깁니다. 모아치기는 기승 중에도 화살 없이 충격파만 냅니다. 포위되면 제자리에서 3단계 모아치기로 적을 밀어내고 깃 둘을 새긴 뒤 한 발로 터뜨리세요.'],
    ['완드 · 소환과 교대','공격 고유기를 탭해 종류를 바꾸고 꾹 눌러 소환하세요. 역량이 부족하면 다른 종류가 필요한 만큼 귀환합니다. 같은 종류로 가득 찼다면 가장 약한 한 마리를 회복하고 고무합니다. 전투 밖에서는 기술도감에서 종류를 골라 한 마리씩 귀환시킬 수 있습니다.'],
    ['전직 · 세 번째 등불','서로 다른 교회 세 곳을 정화하면 궁수·전사·마법사·소환술사 중 하나로 전직합니다. 기술과 직업 단련, 각성은 처음부터 다시 쌓습니다. 여기에 쓴 카드 한 장당 달란트 1개를 즉시 받습니다. 장비, 공통 수련, 열매와 수호자 은혜는 유지됩니다.']
  ]],
  ['장비','bag',[
    ['고유 장비 연계','연계 장비는 동작 사이의 간격이 4초 이내면 고유 효과가 발동합니다. 여명의 심판자로 2단계 이상 모아치기를 맞힌 뒤 첫째 기술을 써 보세요. 두 줄기 검기가 적을 가로지릅니다.\n네 번째 종의 4타도 적중하면 연계에 포함됩니다. 일시정지의 장비 연계에서 다음 동작과 남은 시간을 볼 수 있어요.'],
    ['영웅과 전설 장비','영웅 장비부터 부위별 능력이 발동합니다. 무기는 2단계 이상 모아치기, 투구는 첫 기술, 허리띠는 두 번째 기술, 신발은 대시에 반응합니다. 갑옷과 방패는 피격 시 몸을 지킵니다. 전설 이상은 효과가 하나 더 붙습니다. 브살렐의 공방에서 +3과 +5에 도달할 때마다 재발동 시간이 1초씩 줄어듭니다.'],
    ['정예와 장비 문양','일반 적이 장비를 떨어뜨릴 확률은 0.1%, 혼불은 0.03%입니다. 일반 전투방에 우연히 나타난 정예는 40% 확률로 장비를 줍니다. 장비 표식이 있는 방의 마지막 정예는 현재 무기 계열의 희귀 이상 장비를 꼭 남깁니다. 희귀·영웅 장비에는 전투 중 발동하는 문양이나 고유 효과가 있습니다. 가방의 상세 비교에서 확인하세요.'],
    ['빌드와 파밍','브살렐의 공방에서 전설 장비를 분해하면 그 능력이 추출됩니다. 추출한 능력은 정금 6개로 일반·희귀·영웅 장비에 새길 수 있고, 옵션 하나는 정금으로 다시 재련할 수 있습니다. 보스마다 이름 붙은 전리품이 있으며 얻지 못할수록 다음 확률이 오릅니다. 환난 단계가 높을수록 희귀한 장비가 잘 나옵니다.']
  ]],
  ['탐험','route',[
    ['등불과 불씨','첫 출발 때 등불을 하나 고릅니다. 물결은 기본 공격 3회 적중 후 대시, 여명은 완벽 회피·대시 반사, 별은 고유기를 쓰고 기본 공격으로 발동합니다. 별은 고유기 해금 전에도 기본 공격 4회 적중으로 충전됩니다.\n금빛 불씨 도전을 달성한 뒤 그 방을 정화하세요. 불씨를 2개, 5개 모으거나 서로 다른 교회를 1곳, 3곳 정화하면 등불이 성장합니다. 일시정지에서 등불을 눌러 진척을 확인할 수 있습니다.'],
    ['순례의 유산','마을에서 일시정지하거나 대장간의 영구 강화 창을 여세요. 누적 처치로 수련을, 보스 격파로 제작법을 엽니다. 수련과 시작 특성은 하나씩 선택합니다. 시작 특성 보급은 순례마다 첫 출발 때만 받습니다.\n기름병 강화는 쓰러져도 남습니다. 새 순례에서 최대 2강으로 시작하고 서로 다른 교회를 정화할 때마다 1강씩 되찾습니다.'],
    ['순례와 전리품','출발 버튼이나 동쪽 다리에서 교회를 고르세요. 열린 문으로 걸어가거나 화면 아래의 길을 누르세요. 일반 장비·골드·물약·빛 조각은 가까이 가면 줍습니다. 희귀 이상은 줍기 버튼을 누르고, 봉인 상자는 가까이서 살펴보세요. 가방에서 물약 퀵슬롯을 고를 수 있습니다.'],
    ['다윗의 열쇠','새 기록은 열쇠 1개로 시작합니다. 회차마다 각 구역 보스를 처음 쓰러뜨릴 때 1개를 받습니다. 5개 이상이면 열쇠 대신 20골드를 받습니다. 기존 보유분은 전부 쓸 수 있습니다.\n빛나는 열쇠는 상자 하나를 여는 만능 열쇠입니다. 구역별 첫 처치 시 중간 보스는 6%, 보스는 20% 확률로 줍니다.'],
    ['숨은 방','특수방이 없는 순례길도 있습니다. 별을 읽는 첨성대와 숨은 석류원, 메아리 회랑, 유리 보물전은 직접 문을 열었을 때 지도에 나타납니다. 한 번 받은 보상은 다시 얻을 수 없습니다.'],
    ['이웃의 편지','마을 우편함이나 일시정지 메뉴에서 일곱 이웃의 편지를 여세요. 편지를 읽기 전에도 부탁이 진행됩니다. 빵집의 담요를 집에 가져가면 마을에서만 함께 걷는 고양이를 만납니다. 집 안 지도를 열면 이름과 털색을 바꾸거나 쓰다듬을 수 있어요.'],
    ['전설의 복과 진화','교회 보스에게서 아직 받지 못한 복 하나가 45% 확률로 떨어집니다. 놓치면 그 교회의 확률이 15%p씩 올라갑니다(최대 90%). 복이 없을 때는 청록빛 제단에서 정화를 마치세요.\n전직 전에도 마을 동쪽 다리에서 정화한 교회를 다시 공략할 수 있습니다. 지도에서 금색으로 표시된 남은 복의 개수를 확인하세요. 전직에 맞는 복을 얻었다면 마을 기도 제단에서 진화하세요.']
  ]],
];
const guideKeys=[
    ['이동',['WASD','방향키']],['공격 · 모아치기',['J','Space']],['대시 · 달리기',['Shift','K']],
    ['공격 고유기 · 유틸기',['U','L']],['마법사 세 주문',['U','L','O']],['물약',['Q']],['줍기 · 상자 살피기',['E']],
    ['기마 궁극기',['B']],['가방',['I']],['지도',['M']],['일시정지 · 뒤로',['Esc']]
  ];

function node(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function choice(cls,label,click){
  const el=node('button',cls,label);el.type='button';el.onclick=click;return el;
}
function selectOne(list,selected){
  for(const button of list.children)button.setAttribute('aria-pressed',String(button===selected));
}

export function showFieldGuide(root,history,insignia){
  const book=node('section','field-book'),tabs=node('nav','book-tabs'),list=node('nav','book-list'),page=node('article','book-page');
  tabs.setAttribute('aria-label','안내 주제');list.setAttribute('aria-label','목차');
  page.tabIndex=0;page.setAttribute('aria-live','polite');
  const groups=[...chapters,['키보드','settings',null]];
  if(history.length)groups.push(['지난 안내','mail',history]);
  for(const [label,icon,entries] of groups){
    const tab=choice('book-tab',label,()=>{
      selectOne(tabs,tab);
      list.replaceChildren();page.replaceChildren();page.scrollTop=0;list.scrollTop=0;
      list.hidden=!entries;
      if(!entries){
        const keys=node('dl','book-keys');
        for(const [name,bindings] of guideKeys){
          const row=node('div',''),values=node('dd','');
          for(const key of bindings)values.append(node('kbd','',key));
          row.append(node('dt','',name),values);keys.append(row);
        }
        page.append(keys);return;
      }
      for(const [heading,copy] of entries){
        const entry=choice('book-entry',heading,()=>{
          selectOne(list,entry);
          const title=node('h3','',heading);
          title.prepend(insignia(icon));page.replaceChildren(title);
          if(heading==='고유 장비 연계'){
            const sample=node('div','book-demo','모아치기 Ⅱ 이상 적중  →  첫째 기술');
            sample.prepend(gearIcon('weapon','sword',{slot:'weapon',rar:'legend',unique:'covenantL1'}));
            page.append(sample);
          }
          for(const paragraph of copy.split('\n'))page.append(node('p','',paragraph));
          page.scrollTop=0;
        });
        list.append(entry);
      }
      list.firstElementChild.click();
    });
    tab.prepend(insignia(icon));tabs.append(tab);
  }
  book.append(tabs,list,page);root.append(book);
  tabs.firstElementChild.click();
}

function wornIcon(hero,id){
  const gear=uniqueGear[id];
  return gearIcon(gear.slot,hero.weapon,{slot:gear.slot,rar:gear.rar,unique:id,motifWeapon:hero.weapon});
}

export function trialRack(hero,open){
  const items=hero.uniquePowers.filter(id=>Object.hasOwn(uniqueGear,id));
  const rack=node('div','trial-rack');
  rack.style.setProperty('--columns',Math.min(3,items.length));
  if(items.length>3)rack.classList.add('dense');
  for(const id of items){
    const gear=uniqueGear[id],step=covenantStatus(hero,id);
    const btn=choice('trial-worn','',()=>open(id));
    btn.dataset.rarity=gear.rar;
    btn.setAttribute('aria-label',gear.name+' 연계 보기');
    btn.append(wornIcon(hero,id),node('span','',gear.name));
    if(step){
      const status=step.cooldown?'재발동 '+Math.ceil(step.cooldown)+'초':step.step?'연계 '+step.step+'/'+gear.sequence.length:'준비';
      btn.append(node('small','',status));
    }
    rack.append(btn);
  }
  return rack;
}

// A snapshot is sufficient here. The encounter is suspended while this panel
// is open, including the four-second window between two actions.
export function showLoadout(root,hero,first){
  const cast=hasSpells(hero);
  const cards=node('section','worn-gear');
  const seconds=t=>(Math.ceil(t*10)/10).toFixed(1)+'초';
  for(const id of new Set(first?[first,...hero.uniquePowers]:hero.uniquePowers)){
    if(!Object.hasOwn(uniqueGear,id))continue;
    const gear=uniqueGear[id],state=covenantStatus(hero,id);
    const card=node('article','worn-item'),bar=node('header',''),info=node('div','worn-info');
    const art=wornIcon(hero,id);
    card.dataset.rarity=gear.rar;
    const badge=node('small','worn-grade',(gear.rar==='legend'?'전설':'영웅')+' · '+gearSlotNames[gear.slot]);
    const name=node('h3','',gear.name);
    info.append(badge,name);bar.append(art,info);card.append(bar);
    if(state){
      const {step,remaining,cooldown}=state;
      const clock=node('strong','worn-clock',cooldown?'재발동 '+seconds(cooldown):step?'남은 시간 '+seconds(remaining):'시작 가능');
      if(cooldown)clock.classList.add('cooling');
      bar.append(clock);
      const order=node('ol','worn-pattern');
      for(const [i,action] of gear.sequence.entries()){
        const label=cast&&['first','second'].includes(action)?covenantActions[action].replace('기술','주문'):covenantActions[action];
        const move=node('li','',label);
        if(i<step){move.classList.add('done');move.prepend('✓ ')}
        if(i===step){
          move.setAttribute('aria-current','step');
          move.prepend(step?'다음 · ':'시작 · ');
        }
        order.append(move);
      }
      card.append(order,node('p','',gear.result+' · 재발동 '+gear.cooldown+'초'));
    }else card.append(node('p','',cast?spellLabel(gear.effect):gear.effect));
    const link=gearLink(gear,hero);
    if(link){
      const progress=node('footer','worn-link',link.label+' 각성 '+link.progress+'/'+slotCapacity+'  ·  '+link.name+(link.active?' 활성':''));
      if(link.active)progress.classList.add('linked');
      card.append(progress);
    }
    cards.append(card);
  }
  root.append(cards);
}
