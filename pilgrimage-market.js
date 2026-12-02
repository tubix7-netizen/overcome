import {gearIcon,relicIcon} from './reward-icons.js';
import {campDuration,campRounds,campWindowHalf,campTarget,campHit,campBenefits} from './pilgrimage-economy.js';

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
const rarityNames={gear:'장비',relic:'유물',supply:'보급품',buyback:'되사기'};
const supplyIcons={potion:'pitcher',ward:'linen',bread:'mannaJar',reroll:'prism'};

function offerIcon(offer,weapon){
  if(offer.item)return gearIcon(offer.item.slot,weapon,offer.item);
  return relicIcon(offer.relic||supplyIcons[offer.id]);
}

export function showBazaar(root,{weapon,gold,inventory,offers,canEat,receipt,stockView='stock',onBuy,onSell,onBulkSell}){
  const shop=element('section','bazaar');
  const totals=element('div','bazaar-totals');
  const merchant=element('div','bazaar-merchant');
  merchant.append(relicIcon('pearl'),element('p','bazaar-greeting','순례길에 맞는 장비를 골라 보게.'));
  const purse=element('span','bazaar-purse');
  purse.append(relicIcon('gold'),element('strong','',''+gold),element('span','','골드'));
  totals.append(merchant,purse);shop.append(totals);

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
  const newGoods=offers.filter(item=>item.kind!=='buyback');
  const soldGoods=offers.filter(item=>item.kind==='buyback');
  const stock=side('bazaar-stock','상인의 진열대',newGoods.filter(item=>item.remaining).length+'종');
  const shelves=element('div','bazaar-shelves');
  shelves.setAttribute('role','group');shelves.setAttribute('aria-label','상인 물품');
  const stockButton=button('bazaar-soft','진열대',()=>displayShelf('stock'));
  const soldButton=button('bazaar-soft','되사기 '+soldGoods.length,()=>displayShelf('buyback'));
  soldButton.disabled=!soldGoods.length;
  shelves.append(stockButton,soldButton);
  stock.top.after(shelves);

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
  function goodsRow(pane,icon,title,summary,price,rarity,handler,greater){
    const row=button('bazaar-row','',()=>handler(row));
    row.setAttribute('aria-pressed','false');
    row.setAttribute('aria-label',[title,summary,price].join(' · '));
    row.title=title;
    row.dataset.rarity=rarity;
    row.toggleAttribute('data-sold',price==='매진');
    row.toggleAttribute('data-greater',!!greater);
    const art=element('span','bazaar-row-art');art.append(icon);
    const text=element('span','bazaar-row-copy');text.append(element('b','',title));
    row.append(art,text,element('span','bazaar-price',price));
    pane.append(row);listButtons.push(row);
    return row;
  }
  const sorted=[...inventory].sort((a,b)=>Number(a.equipped)-Number(b.equipped));
  for(const item of sorted){
    const title=(item.greater?'✦ ':'')+itemName(item);
    const chip=item.equipped?'착용 중':item.saleValue+' G';
    goodsRow(bag.list,gearIcon(item.slot,weapon,item),title,item.slotName+' · '+item.rarity,chip,item.rar,row=>{
      displayItem(row,gearIcon(item.slot,weapon,item),title,item.equipped?'착용 장비':'내 가방',
        item.description,[],item.saleValue+' 골드에 판매',item.equipped?null:{fn:()=>onSell(item.id)});
    },item.greater);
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
  function addOffer(offer){
    const rarity=offer.item?.rar||(offer.relic?'legend':'supply');
    const tag=rarityNames[offer.kind]+(offer.kind==='supply'?' · 재고 '+offer.remaining:'');
    const sold=!offer.remaining,full=offer.id==='bread'&&!canEat;
    const price=sold?'매진':offer.cost+' G';
    const name=(offer.item?.greater?'✦ ':'')+offer.name;
    goodsRow(stock.list,offerIcon(offer,weapon),name,offer.item?.rarity||tag,price,rarity,row=>{
      const copy=full?'현재 생명이 가득 차 있습니다.':offer.description;
      displayItem(row,offerIcon(offer,weapon),name,tag,copy,offer.changes,
        sold?'매진':gold<offer.cost?'골드 부족':offer.cost+(offer.kind==='buyback'?' 골드로 되사기':' 골드로 구매'),
        {disabled:sold||full||gold<offer.cost,fn:()=>onBuy(offer.id,offer.kind)});
    },offer.item?.greater);
  }
  function displayShelf(view,note=''){
    stockButton.setAttribute('aria-pressed',String(view==='stock'));
    soldButton.setAttribute('aria-pressed',String(view==='buyback'));
    for(let i=listButtons.length-1;i>=0;i--)if(stock.list.contains(listButtons[i]))listButtons.splice(i,1);
    stock.list.replaceChildren();
    for(const offer of view==='buyback'?soldGoods:newGoods)addOffer(offer);
    select(null);
    const message=element('p',note?'bazaar-receipt':'bazaar-guidance',note||'가방이나 진열대에서 물건을 고르세요.');
    if(note)message.setAttribute('role','status');
    detail.replaceChildren(message);
  }
  displayShelf(stockView==='buyback'&&soldGoods.length?'buyback':'stock',receipt);
  shop.append(divider,detail);
  root.append(shop);
}

export function showPilgrimEvent(root,event,choose){
  const ledger=element('section','encounter-ledger');
  const seal=element('div','encounter-seal');
  seal.append(relicIcon(event.icon));
  const page=element('div','encounter-page');
  page.append(element('p','encounter-description',event.description));
  const options=element('div','encounter-options');
  if(event.choices.length>2)options.classList.add('encounter-options-three');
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
  const finish=button('camp-rest','쉬고 일어나기',()=>onFinish(activeTurn===null,'rest'));
  const provisions=button('camp-rest camp-provision','정금 챙기기',()=>onFinish(activeTurn===null,'provision'));
  start.addEventListener('keydown',event=>{if(event.repeat)event.preventDefault()});
  control.append(start,finish,provisions);
  work.append(status,rounds,words,meter,control,live);
  layout.append(stage,work);root.append(layout);
  if(!gaugeMotion)meter.classList.add('camp-meter-stepped');

  function describe(){
    const rest=campBenefits(maxHp,progress.hits,'rest');
    const supply=campBenefits(maxHp,progress.hits,'provision');
    status.replaceChildren(element('strong','','모닥불 돌보기'));
    finish.replaceChildren(element('strong','','쉬고 일어나기'),element('small','',Math.min(damage,rest.heal)+' 생명'+(rest.ward?' · 수호 물약':'') ));
    provisions.replaceChildren(element('strong','','정금 챙기기'),element('small','',Math.min(damage,supply.heal)+' 생명 · 정금 '+supply.dust+'개'+(supply.ward?' · 수호 물약':'')));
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
    provisions.disabled=activeTurn!==null||!supply.dust;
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
    const position=gaugeMotion?ratio:Math.round(ratio*24)/24;
    needle.style.left=(Math.max(0,Math.min(1,position))*100)+'%';
    if(ratio>=1)completeRound(now);
    else requestAnimationFrame(pulse);
  }
  describe();
}

export function showWorkshop(root,{weapon,gold,dust,items,offers,patterns,selected,receipt,onUpgrade,onSalvage,onReforge,onPattern}){
  const workshop=element('section','workshop');
  const resources=element('div','workshop-resources');
  const purse=element('span','bazaar-purse');
  purse.append(relicIcon('gold'),element('strong','',String(gold)),element('span','','골드'));
  const scraps=element('span','bazaar-purse workshop-dust');
  scraps.append(relicIcon('prism'),element('strong','',String(dust)),element('span','','정금'));
  resources.append(purse,scraps);
  if(receipt){
    const note=element('p','forge-receipt',receipt);
    note.setAttribute('role','status');resources.append(note);
  }
  const room=element('div','workshop-bench');
  const rack=element('div','workshop-rack');
  rack.setAttribute('role','group');rack.setAttribute('aria-label','작업할 장비');
  const detail=element('section','workshop-detail');
  const slot=element('div','workshop-slot');
  slot.setAttribute('aria-label','공방 장비 슬롯');
  slot.dataset.empty='true';
  slot.append(relicIcon('clay'));
  const rows=[];
  function inspect(item,active){
    for(const row of rows)row.setAttribute('aria-pressed',String(row===active));
    slot.replaceChildren(gearIcon(item.slot,weapon,item));
    delete slot.dataset.empty;
    slot.dataset.rarity=item.rar;
    slot.toggleAttribute('data-greater',item.greater);
    const title=element('header','workshop-piece');
    const copy=element('div','');
    copy.append(element('h3','',(item.greater?'✦ ':'')+itemName(item)),
      element('small','',[item.rarity,item.slotName,item.equipped?'착용 중':'가방'].join(' · ')));
    title.append(copy);
    const choices=element('div','workshop-actions');
    const upgrade=offers.find(offer=>offer.id===item.id);
    if(upgrade){
      const raise=button('workshop-upgrade','',()=>onUpgrade(item.id));
      raise.append(element('strong','',`+${upgrade.level} → +${upgrade.nextLevel} 강화 · ${upgrade.cost} 골드`),
        element('small','',upgrade.lines.join(' · ')));
      raise.disabled=gold<upgrade.cost;choices.append(raise);
    }
    if(!item.equipped){
      const amount={common:1,rare:2,epic:4,set:5,legend:7}[item.rar];
      let confirmed=false;
      const salvage=button('workshop-salvage',`분해 · 정금 ${amount}개`,()=>{
        if(confirmed)onSalvage(item.id);
        else{confirmed=true;salvage.textContent='장비를 분해하려면 한 번 더 누르세요.';}
      });
      if(item.legend)salvage.title='장비를 소모하고 전설 각인을 추출합니다.';
      choices.append(salvage);
    }
    const affixes=element('div','workshop-affixes');
    const cost=2+(item.reforges||0);
    for(const [index,line] of item.affixLines.entries()){
      const affix=item.aff[index];
      const entry=element('div','workshop-affix');
      entry.append(element('span','',line));
      if(affix.greater)entry.dataset.greater='true';
      else if(item.rar!=='set'){
        const reroll=button('','재련 · '+cost,()=>onReforge(item.id,index));
        reroll.disabled=dust<cost;entry.append(reroll);
      }
      affixes.append(entry);
    }
    detail.replaceChildren(title,choices,affixes);
  }
  for(const item of items){
    const row=button('workshop-rack-item','',()=>inspect(item,row));
    row.dataset.rarity=item.rar;
    row.toggleAttribute('data-greater',item.greater);
    row.setAttribute('aria-label',itemName(item)+(item.equipped?' · 착용 중':''));
    row.title=itemName(item);
    row.setAttribute('aria-pressed','false');
    row.append(gearIcon(item.slot,weapon,item));
    if(item.equipped)row.append(element('small','','착용'));
    rows.push(row);rack.append(row);
  }
  const active=items.findIndex(item=>item.id===selected);
  if(active>=0)inspect(items[active],rows[active]);
  else detail.append(element('p','workshop-empty',items.length?'가방에서 장비를 골라 작업대에 올리세요.':'장비를 얻으면 이곳에서 강화할 수 있습니다.'));
  const anvil=element('div','workshop-anvil');
  anvil.append(slot,detail);room.append(rack,anvil);
  const techniques=element('div','workshop-techniques');
  for(const pattern of patterns){
    const modify=button('','',()=>onPattern(pattern.id));
    modify.append(element('strong','',pattern.name+(pattern.owned?' · 적용 중':' · 45 골드')),element('small','',pattern.description));
    modify.disabled=pattern.disabled;techniques.append(modify);
  }
  workshop.append(resources,room,techniques);
  root.append(workshop);
}
