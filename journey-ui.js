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
    ['기본 공격과 모아치기','공격을 짧게 누르면 한 타가 나갑니다. 계속 누르면 검·큰 칼은 3타를, 재앙(완드)은 1타 뒤 2타를 모읍니다. 활·저울은 첫 타부터 모을 수 있습니다. 모으면서 이동할 수 있고, 문을 넘어도 충전이 이어집니다. 버튼을 놓으면 모아치기가 나갑니다. 고유기나 주문을 쓴 뒤 4초 안에 공격을 길게 누르면 한 번 더 빨리 모입니다.'],
    ['카드와 장비','첫 전투를 마치면 공격 고유기를 고릅니다. 그다음부터는 카드 경험치 100마다 은사 카드를 고릅니다. 일반 전투는 50, 정예 전투는 70을 얻고 카드 표식이 있으면 50을 더 받습니다.\n카드로 배운 기술은 전투 밖에서 기술도감을 열어 바꿔 보세요. 같은 칸에 쌓은 수련은 그대로 남습니다. 장비는 가방에서 비교하고 공방에서 재련할 수 있습니다.'],
    ['위험 신호','피해를 입으면 카메라가 짧게 흔들립니다. 체력이 30% 이하가 되면 화면 가장자리에 금이 가고, 20%와 10%에서 더 뚜렷해집니다. 체력을 회복하면 사라집니다. 설정에서 화면 반동을 조절할 수 있습니다.'],
    ['각성과 융합','평타·모아치기·공격 고유기·유틸기에 각성 카드를 두 장씩 새길 수 있습니다. 같은 카드를 다시 고르면 최대 3단계까지 강해집니다.\n한 기술에 각성 두 가지를 모으면 융합 기술이 생깁니다. 둘 다 3단계가 되면 추가 효과가 열립니다. 서로 다른 기술에 같은 속성을 새기면 공명이 발동합니다.'],
    ['기마 궁극기','아브라함의 나귀 안장을 얻으면 말 버튼이나 B로 30초 동안 기승할 수 있습니다. 기승 중 한 번 더 누르면 직업별 마무리 기술을 쓰고 즉시 내립니다. 시간이 끝나면 마무리 기술 없이 내립니다.\n말에서 내리면 200초 뒤에 다시 탈 수 있습니다. 기마 수련은 단계마다 기승 시간을 2초 늘리고 대기 시간을 6초 줄입니다. 3단계에서는 36초 동안 타고 182초 동안 기다립니다.'],
    ['원소 반응','서리에 언 적을 번개로 치면 깨뜨림(피해 60% 증가), 불로 녹이면 녹아내림(잠시 약점 노출)이 일어납니다. 불에 그을린 적이 쓰러지면 불길이 이웃에게 번집니다.']
  ]],
  ['직업','wing',[
    ['큰 칼 · 연계','평타와 모아치기 사이에 공격 고유기를 섞어 보세요. 연속 입력 기술은 다음 타격을 이어 가고, 연속 고유기 2타가 적중하면 공격을 길게 눌러 바로 3타를 모을 수 있어요. 참격을 모으는 기술은 쌓아 둔 검기를 한꺼번에 날립니다. 세 개를 모아 방출하면 검기가 더 강해지고 0.65초간 보호받습니다.'],
    ['마법사 · 세 주문','주문을 쓴 뒤 4초 안에 2단계 이상으로 모아 추를 떨어뜨리면 직전 주문의 속성 효과가 한 번 더 발동합니다. 세 주문 연계도 유지됩니다. 전투가 끝난 뒤에는 기술도감에서 수련 단계를 유지한 채 역할을 바꿀 수 있습니다.'],
    ['활 · 깃 파열','한 적에게 3초 안에 깃 셋을 새기면 마지막 화살이 강해지고 1.3초간 속사가 빨라지며 받는 피해가 18% 줄어듭니다. 기본 사격은 깃 하나, 대시 직후 사격은 둘을 새깁니다. 모아치기는 기승 중에도 화살 없이 충격파만 냅니다. 포위되면 제자리에서 3단계 모아치기로 적을 밀어내고 깃 둘을 새긴 뒤 한 발로 터뜨리세요.'],
    ['완드 · 소환과 교대','공격 고유기를 탭해 종류를 바꾸고 꾹 눌러 소환하세요. 역량이 부족하면 다른 종류가 필요한 만큼 귀환합니다. 같은 종류로 가득 찼다면 가장 약한 한 마리를 회복하고 고무합니다. 같은 보스에게 소환수 평타로 쌓는 경직은 무리 전체가 0.5초에 한 번씩 적용합니다. 전투 밖에서는 기술도감에서 종류를 골라 한 마리씩 귀환시킬 수 있습니다.'],
    ['전직과 달란트','서로 다른 교회 세 곳을 정화하면 궁수·전사·마법사·소환술사 중 하나로 전직합니다. 장비는 그대로 남습니다.\n공통 카드를 포함해 지금까지 고른 모든 카드의 효과가 사라지고, 카드 한 장마다 달란트 1개를 즉시 받습니다. 달란트는 마을의 달란트 상점에서 씁니다. 영웅 이상 장비는 쓰러져도 남아 다음 순례에 함께 갑니다.']
  ]],
  ['장비','bag',[
    ['장비 연계','가방에서 장비 연계를 열어 준비 조건과 기술별 효과를 고르세요. 기본은 평타 세 번입니다. 모아치기나 완벽 회피로 바꿀 수도 있습니다.\n준비 후 5초 안에 처음 쓰는 기술 하나에 효과가 실립니다. 성가대의 서리 소용돌이로 적을 모아 번개를 쓰거나, 성문지기의 반격 방패로 다음 공격을 막아 보세요. 같은 계열 두 부위를 입으면 연계 효과가 강화됩니다.'],
    ['마무리와 합동기','연계가 발동하면 4초 안에 둘 중 하나를 고르세요.\n마나를 아끼려면 2단계 이상 모아치기를 맞히세요. 첫 기술에 연결한 장비에 따라 마무리가 달라집니다. 평타 연속 모드에서는 평타를 세 번 더 맞히세요.\n다른 장비 계열을 연결한 기술을 쓰면 두 기술의 장비로 합동기를 씁니다. 두 번째 기술의 마나와 대기 시간은 그대로 듭니다. 가방의 장비 연계에서 마무리·합동기를 눌러 비교하세요.\n전투 실험실의 연계 탭에서 무리전을 고른 뒤 평타 세 번, 공격기, 유틸기를 차례로 써 보세요. 서리로 끌어모은 적이 해빙의 불길에 함께 휩쓸립니다.'],
    ['흡혈','장비 비교에 표시된 초당 한도만큼 회복 여력이 차오릅니다. 최대 3초분을 모아 강한 한 방으로 한꺼번에 회복할 수 있습니다. 여러 적을 때리거나 소환수가 공격해도 같은 한도를 씁니다. 물약에는 영향이 없습니다.'],
    ['고유 장비 연계','연계 장비는 동작 사이의 간격이 4초 이내면 고유 효과가 발동합니다. 여명의 심판자로 2단계 이상 모아치기를 맞힌 뒤 첫째 기술을 써 보세요. 두 줄기 검기가 적을 가로지릅니다.\n일시정지의 장비 연계에서 다음 동작과 남은 시간을 볼 수 있어요.'],
    ['영웅과 전설 장비','영웅 장비부터 부위별 능력이 발동합니다. 무기는 2단계 이상 모아치기, 투구는 첫 기술, 허리띠는 두 번째 기술, 신발은 대시에 반응합니다. 갑옷과 방패는 피격 시 몸을 지킵니다. 전설 이상은 효과가 하나 더 붙습니다. 브살렐의 공방에서 +3과 +5에 도달할 때마다 재발동 시간이 1초씩 줄어듭니다.'],
    ['정예와 장비 문양','일반 적이 장비를 떨어뜨릴 확률은 0.1%, 혼불은 0.03%입니다. 일반 전투방에 우연히 나타난 정예는 40% 확률로 장비를 줍니다. 장비 표식이 있는 방의 마지막 정예는 현재 무기 계열의 희귀 이상 장비를 꼭 남깁니다. 희귀·영웅 장비에는 전투 중 발동하는 문양이나 고유 효과가 있습니다. 가방의 상세 비교에서 확인하세요.'],
    ['빌드와 파밍','브살렐의 공방에서 전설 장비를 분해하면 그 능력이 추출됩니다. 추출한 능력은 정금 6개로 일반·희귀·영웅 장비로 옮길 수 있고, 옵션 하나는 정금으로 다시 재련할 수 있습니다. 보스마다 이름 붙은 전리품이 있으며 얻지 못할수록 다음 확률이 오릅니다. 환난 단계가 높을수록 희귀한 장비가 잘 나옵니다.']
  ]],
  ['탐험','route',[
    ['순례와 전리품','마을에서 동쪽 다리를 건널 때 교회 지도가 펼쳐집니다. 거기서 교회를 누르면 바로 떠납니다. 미니맵 아래의 교회 지도 버튼으로는 언제든 미리 살펴보고 떠날 수 있어요. 다음 방으로 갈 때도 열린 문으로 걸어가세요. 일반 장비·골드·물약은 가까이 가면 줍습니다. 희귀 이상은 줍기 버튼을 누르고, 봉인 상자는 가까이서 살펴보세요. 가방에서 물약 퀵슬롯을 고를 수 있습니다.'],
    ['다윗의 열쇠','새 기록은 열쇠 1개로 시작합니다. 회차마다 각 구역 보스를 처음 쓰러뜨릴 때 1개를 받습니다. 5개 이상이면 열쇠 대신 20골드를 받습니다. 기존 보유분은 전부 쓸 수 있습니다.\n빛나는 열쇠는 상자 하나를 여는 만능 열쇠입니다. 구역별 첫 처치 시 중간 보스는 6%, 보스는 20% 확률로 줍니다.'],
    ['숨은 방','특수방이 없는 순례길도 있습니다. 별을 읽는 첨성대와 숨은 석류원, 메아리 회랑, 유리 보물전은 직접 문을 열었을 때 지도에 나타납니다. 한 번 받은 보상은 다시 얻을 수 없습니다.'],
    ['이웃의 편지','마을 편지 탁자나 일시정지 메뉴에서 이웃들의 편지를 읽으세요. 새벽 빵집에서 담요를 받아 집에 가져가면 고양이를 맞이할 수 있습니다.\n산책 중 멈추거나 집 앞 고양이에게 다가가 이름표를 누르세요. 쓰다듬거나 잎새와 양털 공으로 놀 수 있어요. 키보드는 C를 누른 뒤 숫자로 고릅니다. 이름이나 함께 지낼 고양이를 바꾸려면 새벽 빵집의 미리암을 직접 찾아가세요.'],
    ['직업 진화','중간 보스나 교회 보스, 봉인 수호자를 쓰러뜨린 뒤 진화 카드를 골라 보세요.\n교회에서 모은 복은 순례자의 기록에서 다시 볼 수 있습니다.']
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
