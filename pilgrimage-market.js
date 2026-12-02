import {gearIcon,relicIcon} from './reward-icons.js';
import {campDuration,campRounds,campWindowHalf,campTarget,campHit,campRecovery} from './pilgrimage-economy.js';

function element(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
function button(cls,text,fn){
  const node=element('button',cls,text);
  node.type='button';node.onclick=fn;
  return node;
}
const itemName=item=>item.name+(item.level?' +'+item.level:'');
const rarityNames={gear:'장비',relic:'유물',supply:'보급품'};
const supplyIcons={potion:'pitcher',ward:'linen',bread:'mannaJar',reroll:'prism'};

function offerIcon(offer,weapon){
  if(offer.item)return gearIcon(offer.item.slot,weapon,offer.item);
  return relicIcon(offer.relic||supplyIcons[offer.id]);
}

export function showBazaar(root,{weapon,gold,inventory,offers,canEat,receipt,onBuy,onSell,onBulkSell}){
  const shop=element('section','bazaar');
  const totals=element('div','bazaar-totals');
  const greeting=element('p','bazaar-greeting','살펴보게. 순례길에서 쓸 물건을 골라 보라고.');
  const purse=element('span','bazaar-purse');
  purse.append(relicIcon('gold'),element('strong','',''+gold),element('span','','골드'));
  totals.append(greeting,purse);shop.append(totals);

  const divider=element('div','bazaar-sides');
  const listButtons=[];
  const detail=element('div','bazaar-detail');
  const side=(theme,title,count)=>{
    const pane=element('section','bazaar-pane '+theme);
    const top=element('header','bazaar-heading');
    top.append(element('h2','',title),element('span','',count));
    const list=element('div','bazaar-list');list.setAttribute('role','group');list.setAttribute('aria-label',title);
    pane.append(top,list);divider.append(pane);
    return {top,list};
  };
  const bag=side('bazaar-bag','내 가방',inventory.length+'개');
  const stock=side('bazaar-stock','상인의 진열대',offers.filter(item=>item.remaining).length+'종');

  function select(row){
    for(const candidate of listButtons)candidate.setAttribute('aria-pressed',String(candidate===row));
  }
  function displayItem(row,icon,title,tag,description,changes,price,commit){
    select(row);
    const heading=element('div','bazaar-detail-copy');
    heading.append(element('small','bazaar-tag',tag),element('h3','',title),element('p','',description));
    if(changes?.length)heading.append(element('small','bazaar-changes','착용 시 '+changes.map(change=>typeof change==='string'?change:change.text).join(' · ')));
    const mark=element('span','bazaar-detail-mark');
    mark.append(icon);
    detail.replaceChildren(mark,heading);
    if(commit){
      const confirm=button('bazaar-commit',price,commit.fn);
      confirm.disabled=!!commit.disabled;
      detail.append(confirm);
    }
  }
  function goodsRow(pane,icon,title,summary,price,rarity,handler){
    const row=button('bazaar-row','',()=>handler(row));
    row.setAttribute('aria-pressed','false');
    row.setAttribute('aria-label',[title,summary,price].join(' · '));
    row.title=title;
    row.dataset.rarity=rarity;
    row.toggleAttribute('data-sold',price==='매진');
    const art=element('span','bazaar-row-art');art.append(icon);
    const text=element('span','bazaar-row-copy');text.append(element('b','',title));
    row.append(art,text,element('span','bazaar-price',price));
    pane.append(row);listButtons.push(row);
    return row;
  }
  const sorted=[...inventory].sort((a,b)=>Number(a.equipped)-Number(b.equipped));
  for(const item of sorted){
    const title=itemName(item);
    const chip=item.equipped?'착용 중':item.saleValue+' G';
    goodsRow(bag.list,gearIcon(item.slot,weapon,item),title,item.slotName+' · '+item.rarity,chip,item.rar,row=>{
      displayItem(row,gearIcon(item.slot,weapon,item),title,item.equipped?'착용 장비':'내 가방',
        item.description,[],item.saleValue+' 골드에 판매',item.equipped?null:{fn:()=>onSell(item.id)});
    });
  }
  if(!sorted.length)bag.list.append(element('p','bazaar-empty','아직 가방이 비어 있습니다.'));
  const common=sorted.filter(i=>!i.equipped&&i.rar==='common');
  if(common.length>1){
    const sum=common.reduce((total,item)=>total+item.saleValue,0);
    const bulk=button('bazaar-soft','일반 장비 정리',()=>{
      displayItem(bulk,relicIcon('gold'),'미착용 일반 장비 '+common.length+'개','한꺼번에 판매',
        common.map(itemName).join(' · '),[],sum+' 골드에 판매',{fn:()=>onBulkSell(common.map(item=>item.id))});
    });
    bulk.setAttribute('aria-pressed','false');
    bag.top.append(bulk);listButtons.push(bulk);
  }
  for(const offer of offers){
    const rarity=offer.item?.rar||(offer.relic?'legend':'supply');
    const tag=rarityNames[offer.kind]+(offer.kind==='supply'?' · 재고 '+offer.remaining:'');
    const sold=!offer.remaining,full=offer.id==='bread'&&!canEat;
    const price=sold?'매진':offer.cost+' G';
    goodsRow(stock.list,offerIcon(offer,weapon),offer.name,offer.item?.rarity||tag,price,rarity,row=>{
      const copy=full?'현재 생명이 가득 차 있습니다.':offer.description;
      displayItem(row,offerIcon(offer,weapon),offer.name,tag,copy,offer.changes,
        sold?'매진':gold<offer.cost?'골드 부족':offer.cost+' 골드로 구매',
        {disabled:sold||full||gold<offer.cost,fn:()=>onBuy(offer.id)});
    });
  }
  shop.append(divider,detail);
  if(receipt){
    const message=element('p','bazaar-receipt',receipt);
    message.setAttribute('role','status');detail.append(message);
  }else detail.append(element('p','bazaar-guidance','가방이나 진열대에서 물건을 고르세요.'));
  root.append(shop);
}

export function showPilgrimEvent(root,event,choose){
  const ledger=element('section','encounter-ledger');
  const seal=element('div','encounter-seal');
  seal.append(relicIcon(event.icon));
  const page=element('div','encounter-page');
  page.append(element('p','encounter-description',event.description));
  const options=element('div','encounter-options');
  for(const option of event.choices){
    const card=button('encounter-option','',()=>choose(option.id));
    card.disabled=!option.available;
    card.append(element('strong','',option.label),element('span','',option.description));
    options.append(card);
  }
  page.append(options);ledger.append(seal,page);root.append(ledger);
}

export function showCamp(root,{seed,progress,maxHp,damage,onReserve,onHit,onFinish,onSound,gaugeMotion}){
  const layout=element('section','camp');
  const stage=element('div','camp-stage');
  stage.setAttribute('aria-hidden','true');
  stage.append(element('div','camp-lantern'),element('div','camp-ring'));
  const flame=element('div','camp-fire');
  flame.append(element('i'),element('i'),element('i'));
  stage.append(flame,element('div','camp-log camp-log-a'),element('div','camp-log camp-log-b'));
  const work=element('div','camp-work');
  const status=element('div','camp-status');
  const rounds=element('div','camp-rounds');
  const words=element('p','camp-instructions','불씨가 금빛 구간에 닿을 때 눌러 불을 키우세요.');
  const live=element('p','camp-result');
  live.setAttribute('role','status');
  const meter=element('div','camp-meter');
  const windowEl=element('span','camp-target');
  const needle=element('span','camp-needle');
  meter.append(windowEl,needle);meter.setAttribute('aria-hidden','true');
  const control=element('div','camp-controls');
  let time=null,activeTurn=null;
  const start=button('camp-fan','부채질 시작',()=>{
    if(activeTurn!==null){completeRound(performance.now());return;}
    if(progress.turns>=campRounds||!onReserve(progress.turns))return;
    activeTurn=progress.turns++;
    time=performance.now();
    finish.disabled=true;
    start.textContent='지금 눌러 부채질하기';
    live.textContent='';
    onSound('campStart');
    requestAnimationFrame(pulse);
  });
  const finish=button('camp-rest','쉬고 일어나기',()=>onFinish(activeTurn===null));
  start.addEventListener('keydown',event=>{if(event.repeat)event.preventDefault()});
  control.append(start,finish);
  work.append(status,rounds,words,meter,control,live);
  layout.append(stage,work);root.append(layout);
  if(!gaugeMotion){
    words.textContent='편안히 쉬고 일어나면 생명을 회복합니다.';
    start.hidden=true;
    meter.hidden=true;
  }

  function describe(){
    const heal=campRecovery(maxHp,progress.hits);
    const benefit=Math.min(damage,heal)+' 생명 회복'+(progress.hits===campRounds?' · 수호 물약 +1':'');
    status.replaceChildren(element('strong','','받을 수 있는 은혜'),element('span','',benefit));
    rounds.replaceChildren(...Array.from({length:campRounds},(_,i)=>{
      const mark=element('span','camp-round'+(i<progress.hits?' hit':i<progress.turns?' tried':''));
      mark.setAttribute('aria-hidden','true');return mark;
    }),element('span','camp-round-label',progress.turns+' / '+campRounds+'회'));
    stage.style.setProperty('--camp-strength',String(.44+progress.hits*.18));
    if(activeTurn===null&&progress.turns<campRounds){
      const target=campTarget(seed,progress.turns);
      windowEl.style.setProperty('--camp-window-start',((target-campWindowHalf)*100)+'%');
      windowEl.style.setProperty('--camp-window-width',(campWindowHalf*200)+'%');
      needle.style.left='0%';
    }
    start.disabled=activeTurn===null&&progress.turns>=campRounds;
    finish.disabled=activeTurn!==null;
  }
  function completeRound(now){
    if(activeTurn===null||!layout.isConnected)return;
    const turn=activeTurn;
    const hit=campHit(seed,turn,now-time)&&onHit(turn);
    activeTurn=null;
    if(hit){progress.hits++;onSound('campHit')}
    live.textContent=hit?'불씨가 번졌습니다.':'불씨를 놓쳤습니다.';
    start.textContent=progress.turns===campRounds?'부채질 완료':'다시 부채질하기';
    describe();
    if(progress.turns===campRounds)finish.focus({preventScroll:true});
  }
  function pulse(now){
    if(!layout.isConnected||activeTurn===null)return;
    const ratio=(now-time)/campDuration;
    needle.style.left=(Math.max(0,Math.min(1,ratio))*100)+'%';
    if(ratio>=1)completeRound(now);
    else requestAnimationFrame(pulse);
  }
  describe();
}
