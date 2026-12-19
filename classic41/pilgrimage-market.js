import {gearIcon,relicIcon} from './reward-icons.js';
import {campColumns,campHeat,campRounds,campCanMove,campWarmth,campBenefits} from './pilgrimage-economy.js';
import {showGearComparison} from './journey-panels.js';
import {bazaarArt} from './bazaar-art.js';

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
const rarityNames={gear:'장비',relic:'유물',supply:'보급품',buyback:'되사기',sealed:'봉인 꾸러미'};
const supplyIcons={potion:'potion-heal',ward:'potion-ward',bread:'bread',reroll:'reroll'};
const tradeStats=['attackBonus','maxHpBonus','defense','bladeReach'];

// Both counters preview the very same two awakenings as combat. A piece
// in the bag can be ready for a link without being worn yet.
function linkStatus(item){
  const {link}=item;
  if(!link)return '';
  const when=item.equippable===false?'착용 불가':!link.active?'2종 완성 시 자동 발동':
    item.equipped?'자동 발동':'착용 시 자동 발동';
  return link.label+' 각성 '+link.progress+'/2 · '+when;
}
function gearIdentity(el,item){
  if(!item)return;
  el.dataset.rarity=item.rar;
  if(item.link)el.dataset.awakened=String(item.link.progress);
  else delete el.dataset.awakened;
}
function showGearPower(root,item,forge=false){
  const {power,link}=item;
  if(!power)return;
  const panel=element('div','trade-power');
  gearIdentity(panel,item);
  const title=element('div','trade-power-title');
  title.append(element('strong','',power.name),element('small','','재발동 '+power.cooldown+'초'));
  panel.append(title,element('span','',power.effect));
  if(forge&&power.next)panel.append(element('small','trade-power-next',power.next));
  if(link){
    const bond=element('div','trade-bond');
    bond.append(element('small','',linkStatus(item)),element('strong','',link.name+' · '),element('span','',link.effect));
    panel.append(bond);
  }
  root.append(panel);
}

function tradePreview(changes){
  const numeric=changes.filter(change=>change.deltaText);
  const primary=numeric.filter(change=>tradeStats.includes(change.key));
  const selected=[...primary,...numeric.filter(change=>!primary.includes(change))].slice(0,2);
  const loss=numeric.find(change=>!change.up);
  if(loss&&selected.length===2&&selected.every(change=>change.up))selected[1]=loss;
  if(!selected.length)return element('p','bazaar-even',changes.length?'착용 효과 변경':'착용 능력 변화 없음');
  const preview=element('ul','bazaar-deltas');
  preview.setAttribute('aria-label','현재 능력에서 착용 후 변화');
  for(const {key,label,before,after,beforeText,afterText,deltaText,note,up} of selected){
    const row=element('li');
    row.title=`${label} ${beforeText} → ${afterText} (${deltaText})`;
    const value=note?`${before}부위 → ${after}부위`:`${beforeText} → ${afterText}`;
    row.append(element('span','',key==='bladeReach'?'베기 사거리':label),element('strong',up?'gain':'loss',value));
    preview.append(row);
  }
  return preview;
}

function offerIcon(offer,weapon){
  if(offer.item)return gearIcon(offer.item.slot,weapon,offer.item);
  if(offer.kind==='sealed'){
    const icon=gearIcon(offer.slot,weapon,{slot:offer.slot,rar:'common'});
    icon.classList?.add('sealed-icon');return icon;
  }
  return relicIcon(offer.relic||supplyIcons[offer.id]);
}

export function showBazaar(root,{weapon,gold,inventory,spoils=[],offers,canEat,receipt,stockView='stock',selection,pageIndex=0,
  recommendedFamily,buildLabel,onBuy,onSell,onSellSpoil,onBulkSell,onHunt}){
  const shop=element('section','bazaar');
  const totals=element('div','bazaar-totals');
  const shelves=element('div','bazaar-shelves');
  shelves.setAttribute('role','group');
  shelves.setAttribute('aria-label','거래 종류');
  const purse=element('span','bazaar-purse');
  purse.setAttribute('aria-label','보유 골드 '+gold);
  purse.append(relicIcon('gold'),element('strong','',String(gold)),element('span','','골드'));
  totals.append(bazaarArt(),shelves);
  if(onHunt)totals.append(button('bazaar-soft bazaar-hunt','수색 의뢰',()=>onHunt(activeShelf,pages[activeShelf])));
  totals.append(purse);
  shop.append(totals);

  const sorted=[...inventory].sort((a,b)=>Number(a.equipped)-Number(b.equipped));
  const common=sorted.filter(item=>!item.equipped&&!item.engraved&&item.rar==='common');
  const views={
    stock:{label:'구매',title:'상인의 진열대',items:offers.filter(item=>item.kind!=='buyback'),empty:'진열대에 남은 물건이 없습니다.'},
    sell:{label:'판매',title:'내 가방',items:[...spoils,...sorted],empty:'팔 물건이 없습니다.'},
    buyback:{label:'되사기',title:'판매한 물건',items:offers.filter(item=>item.kind==='buyback'),empty:'상인에게 판매한 물건이 없습니다.'}
  };
  const tabs=Object.entries(views).map(([view,{label}])=>{
    const tab=button('bazaar-soft',label,()=>displayShelf(view));
    tab.dataset.shelf=view;
    shelves.append(tab);
    return tab;
  });
  const initial=Object.hasOwn(views,stockView)?stockView:'stock';
  const pages={stock:0,sell:0,buyback:0,[initial]:pageIndex};
  const pageSize=4;
  let activeShelf=initial,selectedRow;
  const equippedFamily=recommendedFamily?inventory.filter(item=>item.equipped&&item.family===recommendedFamily).length:0;

  const divider=element('div','bazaar-sides');
  const pane=element('section','bazaar-pane');
  const list=element('div','bazaar-list');
  list.setAttribute('role','group');
  const footer=element('div','bazaar-footer');
  const pager=element('div','bazaar-pager');
  pager.setAttribute('role','group');
  pager.setAttribute('aria-label','상품 페이지');
  const previous=button('bazaar-soft','‹',()=>changePage(-1));
  previous.setAttribute('aria-label','이전 상품 페이지');
  const next=button('bazaar-soft','›',()=>changePage(1));
  next.setAttribute('aria-label','다음 상품 페이지');
  const pageNumber=element('span','bazaar-page-number');
  pageNumber.setAttribute('aria-live','polite');
  pager.append(previous,pageNumber,next);
  footer.append(pager);
  const bulk=button('bazaar-soft bazaar-bulk','일반 일괄판매',()=>{
    const sum=common.reduce((total,item)=>total+item.saleValue,0);
    displayItem(bulk,relicIcon('gold'),'미착용 일반 장비 '+common.length+'개','한꺼번에 판매',common.map(itemName).join(' · '),
      sum+' 골드에 판매',{fn:()=>onBulkSell(common.map(item=>item.id),activeShelf,pages[activeShelf])});
  });
  const spoilWorth=spoils.reduce((total,entry)=>total+entry.total,0);
  const spoilBulk=button('bazaar-soft bazaar-bulk','전리품 모두 판매',()=>{
    displayItem(spoilBulk,relicIcon('gold'),'전리품 '+spoils.reduce((n,entry)=>n+entry.count,0)+'점','한꺼번에 판매',
      spoils.map(entry=>entry.name+' ×'+entry.count).join(' · '),spoilWorth+' 골드에 판매',
      {fn:()=>onSellSpoil?.(undefined,activeShelf,pages[activeShelf])});
  });
  footer.append(spoilBulk,bulk);
  pane.append(list,footer);
  const detail=element('section','bazaar-detail');
  detail.setAttribute('aria-label','선택한 물건');
  divider.append(pane,detail);
  shop.append(divider);

  function select(row){
    selectedRow?.setAttribute('aria-pressed','false');
    selectedRow=row;
    selectedRow?.setAttribute('aria-pressed','true');
  }
  function displayItem(row,icon,title,tag,description,price,commit,item,changes,source){
    select(row);
    const mark=element('span','bazaar-detail-mark');
    mark.append(icon);
    const identity=element('div','bazaar-item-identity');
    identity.append(element('small','bazaar-tag',tag),element('h3','',title));
    const heading=element('header','bazaar-detail-title');
    gearIdentity(heading,item);
    heading.append(mark,identity);
    const copy=element('div','bazaar-detail-copy');
    const current=item&&inventory.find(gear=>gear.equipped&&gear.slot===item.slot);
    const restriction=item?.equippable===false?(item.equipRestriction||'현재 직업으로 착용 불가'):'';
    const comparable=item&&Array.isArray(changes)&&!restriction;
    if(item)showGearPower(copy,item);
    if(comparable){
      copy.append(tradePreview(changes));
      const trait=item.uniquePower||item.legendLine||item.imprintLine||item.patternLine;
      if(trait)copy.append(element('small','trade-trait',trait));
    }else copy.append(element('p','bazaar-description',item?.details||description));
    if(activeShelf==='sell'&&(item?.engraved||item?.equipped)){
      copy.prepend(element('small','trade-locked',item.engraved?'언약궤 각인 해제 후 판매 가능':'장비 해제 후 판매 가능'));
    }
    if(restriction)copy.append(element('small','bazaar-tag',restriction));
    let fit;
    if(!restriction&&recommendedFamily&&activeShelf!=='sell'&&item?.family===recommendedFamily){
      const projected=equippedFamily+Number(current?.family!==recommendedFamily);
      const shift=projected!==equippedFamily?`계열 ${equippedFamily} → ${projected}부위`:`계열 ${equippedFamily}부위`;
      fit=element('p','bazaar-fit',(buildLabel||'추천 계열')+' · '+shift);
      copy.append(fit);
    }
    detail.replaceChildren(heading,copy);
    if(comparable){
      const comparison=element('details','bazaar-comparison');
      const summary=element('summary','','착용 시 능력치 비교');
      summary.append(element('span','bazaar-comparison-name',' · '+title));
      comparison.append(summary);
      const full=element('div','bazaar-comparison-body');
      const equipment=showGearComparison(full,{weapon,item,current,changes});
      equipment.prepend(...equipment.querySelectorAll('.comparison-stats,.comparison-effects,.comparison-even'));
      if(fit)full.append(fit.cloneNode(true));
      full.append(element('p','',item.details??description));
      if(source)full.append(element('small','bazaar-tag',source));
      comparison.append(full);
      detail.append(comparison);
    }else if(source)copy.append(element('small','bazaar-tag',source));
    if(commit){
      const confirm=button('bazaar-commit',price,commit.fn);
      confirm.disabled=!!commit.disabled;
      detail.append(confirm);
    }
  }
  function goodsRow(icon,title,summary,price,rarity,handler,{greater,equipped,count,id,item}={}){
    const row=button('bazaar-row','',()=>handler(row));
    row.setAttribute('aria-pressed','false');
    row.setAttribute('aria-label',[title,summary,price,count>1?'재고 '+count:null,item&&linkStatus(item)].filter(Boolean).join(' · '));
    row.title=title;
    row.dataset.rarity=rarity;
    gearIdentity(row,item);
    if(id)row.dataset.offer=id;
    row.toggleAttribute('data-sold',price==='매진');
    row.toggleAttribute('data-greater',!!greater);
    row.toggleAttribute('data-equipped',!!equipped);
    const art=element('span','bazaar-row-art');art.append(icon);
    const copy=element('span','bazaar-row-copy');
    const meta=element('span','bazaar-row-meta');
    meta.append(element('span','bazaar-price',price));
    if(item)meta.append(element('small','trade-grade',item.rarity));
    if(count>1)meta.append(element('span','bazaar-count','×'+count));
    copy.append(element('span','bazaar-row-name',title),meta);
    row.append(art,copy);
    return row;
  }
  function spoilRow(entry){
    const icon=()=>{const art=relicIcon('gold');art.classList?.add('spoil-icon');return art;};
    return goodsRow(icon(),entry.name,entry.rarity,entry.unit+' 골드',entry.rar,row=>{
      displayItem(row,icon(),entry.name,entry.rarity+' · '+entry.count+'점',
        '개당 '+entry.unit+' 골드 · '+entry.count+'점 보유. 전투에는 쓰이지 않으며 상인에게 팔아 장비와 강화에 쓸 골드로 바꿉니다.',
        entry.total+' 골드에 모두 판매',{fn:()=>onSellSpoil?.(entry.spoil,activeShelf,pages[activeShelf])},null,null,entry.ref?'성경 본문 · '+entry.ref:'');
    },{count:entry.count,id:entry.id});
  }
  function sellRow(item){
    if(item.kind==='spoil')return spoilRow(item);
    const title=(item.greater?'✦ ':'')+itemName(item);
    const price=item.engraved?'각인 중':item.equipped?'착용 중':item.saleValue+' 골드';
    return goodsRow(gearIcon(item.slot,weapon,item),title,item.slotName+' · '+item.rarity,price,item.rar,row=>{
      displayItem(row,gearIcon(item.slot,weapon,item),title,item.rarity+' · '+item.slotName,
        item.description,item.saleValue+' 골드에 판매',item.equipped||item.engraved?null:
          {fn:()=>onSell(item.id,activeShelf,pages[activeShelf])},item,null,item.source);
    },{item,greater:item.greater,equipped:item.equipped});
  }
  function offerRow(offer){
    const rarity=offer.item?.rar||(offer.relic?'legend':offer.kind==='sealed'?'sealed':'supply');
    const tag=rarityNames[offer.kind]+(offer.kind==='supply'?' · 재고 '+offer.remaining:'');
    const sold=!offer.remaining,full=offer.id==='bread'&&!canEat;
    const price=sold?'매진':offer.cost+' 골드';
    const name=(offer.item?.greater?'✦ ':'')+(offer.item?itemName(offer.item):offer.name);
    return goodsRow(offerIcon(offer,weapon),name,offer.item?.rarity||tag,price,rarity,row=>{
      const description=full?'현재 생명이 가득 차 있습니다.':offer.description;
      displayItem(row,offerIcon(offer,weapon),name,offer.item?offer.item.rarity+' · '+offer.item.slotName:tag,description,
        sold?'매진':full?'생명 가득 참':gold<offer.cost?'골드 부족':offer.cost+(offer.kind==='buyback'?' 골드로 되사기':' 골드로 구매'),
        {disabled:sold||full||gold<offer.cost,fn:()=>onBuy(offer.id,offer.kind,pages[activeShelf])},offer.item,offer.comparison||offer.changes,offer.source||offer.item?.source);
    },{item:offer.item,greater:offer.item?.greater,count:offer.remaining,id:offer.id});
  }
  function changePage(direction){
    pages[activeShelf]+=direction;
    displayShelf(activeShelf);
  }
  function displayShelf(view,restore,transaction){
    activeShelf=view;
    const {title,items,empty}=views[view];
    pane.dataset.shelf=view;
    pane.classList.toggle('bazaar-stock',view!=='sell');
    pane.classList.toggle('bazaar-bag',view==='sell');
    list.setAttribute('aria-label',title);
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.shelf===view));
    const restored=restore?items.findIndex(item=>item.id===restore):-1;
    const pageCount=Math.max(1,Math.ceil(items.length/pageSize));
    const page=restored>=0?Math.floor(restored/pageSize):Math.max(0,Math.min(pageCount-1,pages[view]));
    pages[view]=page;
    const buttons=items.slice(page*pageSize,(page+1)*pageSize).map(view==='sell'?sellRow:offerRow);
    list.replaceChildren(...buttons);
    pager.hidden=pageCount===1;
    bulk.hidden=view!=='sell'||common.length<2;
    spoilBulk.hidden=view!=='sell'||!spoils.length;
    footer.hidden=pager.hidden&&bulk.hidden&&spoilBulk.hidden;
    previous.disabled=page===0;
    next.disabled=page===pageCount-1;
    pageNumber.textContent=`${page+1} / ${pageCount}`;
    select(null);
    if(!buttons.length)list.append(element('p','bazaar-empty',empty));
    if(transaction){
      const result=element('div','bazaar-result');
      const notice=element('p','bazaar-receipt',transaction);
      notice.setAttribute('role','status');
      result.append(relicIcon('gold'),notice);
      detail.replaceChildren(result,button('bazaar-soft bazaar-resume','거래 계속',()=>{
        displayShelf(view,restore);(selectedRow||tabs.find(tab=>tab.dataset.shelf===view))?.focus({preventScroll:true});
      }));
      return;
    }
    const choice=restored>=0?buttons[restored%pageSize]:buttons[0];
    if(choice){choice.click();return;}
    detail.replaceChildren();
  }
  displayShelf(initial,selection,receipt);
  root.append(shop);
  detail.querySelector('.bazaar-resume')?.focus({preventScroll:true});
}

export function showPilgrimEvent(root,event,choose,pilgrim='순례자'){
  const ledger=element('section','encounter-ledger');
  const seal=element('div','encounter-seal');
  seal.append(relicIcon(event.icon));
  const page=element('div','encounter-page');
  page.append(element('p','encounter-description',event.description));
  if(event.exchange){
    const [speaker,line,reply]=event.exchange,conversation=element('div','encounter-dialogue');
    for(const [voice,words] of [[speaker,line],[pilgrim,reply]]){
      const turn=element('p');turn.append(element('strong','',voice),document.createTextNode(words));conversation.append(turn);
    }
    page.append(conversation);
  }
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

const campNames={ember:'불씨',ground:'흙길',kindling:'마른 가지',stone:'젖은 바위',brazier:'화로'};
const campIcons={ember:'fire',kindling:'branch',stone:'clay',brazier:'lampstand'};
export function showCamp(root,{progress,maxHp,damage,onStep,onUndo,onFinish,onSound}){
  const layout=element('section','camp');
  const crossing=element('div','camp-crossing');
  const board=element('div','camp-board');
  board.setAttribute('role','group');board.setAttribute('aria-label','불씨길');
  const header=element('div','camp-status');
  const heat=element('span','camp-heat');
  const meter=element('span','camp-heat-banner');
  header.append(heat,meter);
  const instructions=element('p','camp-instructions','불씨에서 화로까지 이어 보세요. 한 칸마다 불씨 1을 쓰고, 마른 가지에서 2를 얻습니다.');
  const tiles=progress.tiles.map((kind,id)=>{
    const tile=button('camp-cell','',()=>move(id));
    tile.dataset.tile=String(id);tile.dataset.kind=kind;
    if(campIcons[kind])tile.append(relicIcon(campIcons[kind]));
    board.append(tile);
    return tile;
  });
  crossing.append(header,board,instructions);

  const fire=element('div','camp-fire');
  fire.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)fire.append(element('i'));
  const work=element('div','camp-work');
  const hearth=element('div','camp-hearth');
  hearth.append(fire,element('div','camp-firewood'));
  const live=element('p','camp-result');live.setAttribute('role','status');
  const undo=button('camp-undo','한 걸음 되짚기',()=>{
    const revised=onUndo();
    if(revised){progress=revised;render()}
  });
  const finish=button('camp-rest','쉬고 일어나기',()=>onFinish('rest'));
  const provisions=button('camp-rest camp-provision','정금 챙기기',()=>onFinish('provision'));
  const control=element('div','camp-controls');control.append(finish,provisions);
  work.append(hearth,live,control,undo);
  layout.append(crossing,work);root.append(layout);

  function move(id){
    if(!campCanMove(progress,id))return;
    const revised=onStep(id);
    if(!revised)return;
    if(revised.ready||revised.kindling>progress.kindling)onSound('campHit');
    else onSound('step');
    progress=revised;render();
  }
  let pointer=null;
  board.addEventListener('pointerdown',event=>{
    const tile=event.target.closest('.camp-cell');
    if(!tile||tile.disabled||!event.isPrimary||event.button!==0)return;
    pointer=event.pointerId;board.setPointerCapture(pointer);
    move(Number(tile.dataset.tile));
  });
  board.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer)return;
    const tile=document.elementFromPoint(event.clientX,event.clientY)?.closest('.camp-cell');
    if(tile&&board.contains(tile))move(Number(tile.dataset.tile));
  });
  board.addEventListener('lostpointercapture',()=>{pointer=null});

  function render(){
    const warmth=campWarmth(progress);
    const rest=campBenefits(maxHp,warmth,'rest'),supply=campBenefits(maxHp,warmth,'provision');
    const current=progress.path.at(-1);
    const next=tiles.map((_,id)=>campCanMove(progress,id));
    heat.replaceChildren(relicIcon('fire'),element('strong','','불씨 '+progress.heat));
    meter.style.setProperty('--heat',(progress.heat/(campHeat+campRounds)*100)+'%');
    for(const [id,tile] of tiles.entries()){
      const step=progress.path.indexOf(id),kind=progress.tiles[id];
      tile.disabled=id!==current&&!next[id];
      tile.toggleAttribute('data-path',step>=0);
      tile.toggleAttribute('data-current',id===current);
      tile.toggleAttribute('data-next',next[id]);
      tile.setAttribute('aria-label',campNames[kind]+' · '+(1+Math.floor(id/campColumns))+'행 '+(1+id%campColumns)+'열'+(id===current?' · 현재 위치':''));
    }
    hearth.style.setProperty('--camp-strength',String((progress.ready ? .57 : .17)+warmth*.14));
    live.textContent=progress.ready?'화로에 불을 붙였습니다. 마른 가지 '+progress.kindling+'개.':
      next.some(Boolean)?'마른 가지 '+progress.kindling+' / '+campRounds+'개':
      '길이 막혔습니다. 한 걸음 되짚어 다른 길을 고르세요.';
    finish.replaceChildren(element('strong','','쉬고 일어나기'),element('small','',Math.min(damage,rest.heal)+' 생명'+(rest.ward?' · 포도주 부대':'')));
    provisions.replaceChildren(element('strong','','정금 챙기기'),element('small','',supply.dust?Math.min(damage,supply.heal)+' 생명 · 정금 '+supply.dust+'개'+(supply.ward?' · 포도주 부대':''):'가지로 화로에 불 피우기'));
    undo.disabled=progress.path.length<=1;
    provisions.disabled=!supply.dust;
  }
  render();
}

export function showWorkshop(root,{weapon,gold,dust,items,offers,patterns,selected,receipt,job,imprints=[],imprintCost=6,onUpgrade,onSalvage,onReforge,onPattern,onImprint}){
  const workshop=element('section','workshop');
  const resources=element('div','workshop-resources');
  const purse=element('span','bazaar-purse');
  purse.append(relicIcon('gold'),element('strong','',String(gold)),element('span','','골드'));
  const scraps=element('span','bazaar-purse workshop-dust');
  scraps.append(relicIcon('dust'),element('strong','',String(dust)),element('span','','정금'));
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
    gearIdentity(slot,item);
    slot.toggleAttribute('data-greater',item.greater);
    const title=element('header','workshop-piece');
    gearIdentity(title,item);
    const copy=element('div','');
    copy.append(element('h3','',(item.greater?'✦ ':'')+itemName(item)),
      element('small','trade-grade',[item.rarity,item.slotName,item.equipped?'착용 중':'가방',item.engraved?'언약궤 각인':''].filter(Boolean).join(' · ')));
    if(item.source)copy.append(element('small','',item.source));
    title.append(copy);
    const choices=element('div','workshop-actions');
    const upgrade=offers.find(offer=>offer.id===item.id);
    if(upgrade){
      const raise=button('workshop-upgrade','',()=>onUpgrade(item.id));
      raise.append(element('strong','',`+${upgrade.level} → +${upgrade.nextLevel} 강화 · ${upgrade.cost} 골드`),
        element('small','',upgrade.lines[0]));
      raise.disabled=gold<upgrade.cost;choices.append(raise);
    }
    if(!item.equipped&&!item.engraved){
      const amount={common:1,rare:2,epic:4,set:5,legend:7,transcend:12,origin:18}[item.rar];
      let confirmed=false;
      const salvage=button('workshop-salvage',`분해 · 정금 ${amount}개`,()=>{
        if(confirmed)onSalvage(item.id);
        else{confirmed=true;salvage.textContent='장비를 분해하려면 한 번 더 누르세요.';}
      });
      if(item.legend)salvage.title='장비를 소모하고 전설 각인을 추출합니다.';
      choices.append(salvage);
    }
    const affixes=element('div','workshop-affixes');
    if(upgrade?.lines.length>1){
      const delta=element('details','trade-trait');
      delta.append(element('summary','','강화 시 추가 변화 '+(upgrade.lines.length-1)+'개'),
        element('span','',upgrade.lines.slice(1).join(' · ')));
      affixes.append(delta);
    }
    showGearPower(affixes,item,true);
    for(const line of [item.uniquePower,item.legendLine,item.patternLine,item.setLine,item.familyLine]){
      if(line)affixes.append(element('small','trade-trait',line));
    }
    const cost=2+(item.reforges||0);
    for(const [index,line] of item.affixLines.entries()){
      const affix=item.aff[index];
      const entry=element('div','workshop-affix');
      entry.append(element('span','',line));
      if(affix.greater)entry.dataset.greater='true';
      else if(!affix.implicit&&item.rar!=='set'){
        const reroll=button('','재련 · '+cost,()=>onReforge(item.id,index));
        reroll.disabled=dust<cost;entry.append(reroll);
      }
      affixes.append(entry);
    }
    // Imprinting: engrave a salvaged legend power onto a common, rare or heroic piece.
    const engrave=element('div','workshop-imprints');
    if(item.imprintLine)engrave.append(element('p','workshop-imprint-current',item.imprintLine));
    if(['common','rare','epic'].includes(item.rar)){
      if(imprints.length){
        engrave.append(element('small','workshop-imprint-hint','추출한 전설 각인 · 정금 '+imprintCost));
        const list=element('div','workshop-imprint-list');
        for(const power of imprints){
          const pick=button('workshop-imprint','',()=>onImprint?.(item.id,power.id));
          pick.append(element('strong','',power.name),element('small','',power.effect));
          pick.disabled=dust<imprintCost||item.imprint===power.id;
          if(item.imprint===power.id)pick.setAttribute('aria-current','true');
          list.append(pick);
        }
        engrave.append(list);
      }else engrave.append(element('small','workshop-imprint-hint','전설 장비를 분해하면 그 능력을 추출해 이곳에서 다른 장비에 새길 수 있습니다.'));
    }
    const options=element('div','workshop-extra');
    options.append(affixes,engrave);
    detail.replaceChildren(title,choices,options);
    detail.scrollTop=0;
  }
  for(const item of items){
    const row=button('workshop-rack-item','',()=>inspect(item,row));
    gearIdentity(row,item);
    row.toggleAttribute('data-greater',item.greater);
    row.title=[itemName(item),item.rarity,item.equipped?'착용 중':'',linkStatus(item)].filter(Boolean).join(' · ');
    row.setAttribute('aria-label',row.title);
    row.setAttribute('aria-pressed','false');
    row.append(gearIcon(item.slot,weapon,item));
    if(item.equipped)row.append(element('small','','착용'));
    rows.push(row);rack.append(row);
  }
  const active=items.find(item=>item.id===selected)||items.find(item=>item.equipped&&item.power)||items.find(item=>item.power)||items[0];
  if(active)inspect(active,rows[items.indexOf(active)]);
  else detail.append(element('p','workshop-empty','장비를 얻으면 이곳에서 강화할 수 있습니다.'));
  const anvil=element('div','workshop-anvil');
  anvil.append(slot,detail);room.append(rack,anvil);
  const techniques=element('div','workshop-techniques');
  for(const pattern of patterns){
    const modify=button('','',()=>onPattern(pattern.id));
    modify.append(element('strong','',pattern.name+(pattern.owned?' · 적용 중':' · 45 골드')),element('small','',pattern.description));
    modify.disabled=pattern.disabled;techniques.append(modify);
  }
  const workshopTabs=element('div','workshop-tabs');
  workshopTabs.setAttribute('role','group');workshopTabs.setAttribute('aria-label','공방 작업');
  const gearTab=button('bazaar-soft','장비 작업',()=>selectTask(false));
  const techniqueTab=button('bazaar-soft','전투 개조',()=>selectTask(true));
  function selectTask(modifying){
    room.hidden=modifying;techniques.hidden=!modifying;
    gearTab.setAttribute('aria-pressed',String(!modifying));
    techniqueTab.setAttribute('aria-pressed',String(modifying));
  }
  workshopTabs.append(gearTab,techniqueTab);resources.append(workshopTabs);
  workshop.append(resources,room,techniques);
  selectTask(job==='techniques');
  root.append(workshop);
}

export function showHunt(root,{weapon,offer,onCommission}){
  const hunt=element('section','hunt-board');
  const note=element('p','hunt-note');
  if(offer.status==='active'||offer.status==='completed'){
    note.textContent=offer.status==='active'
      ?offer.family+' '+offer.slot+' 수색 중 · '+offer.total+'곳 중 '+offer.remaining+'곳 남음'
      :offer.family+' '+offer.slot+' 수색 완료';
    hunt.append(relicIcon('sandal'),note);
  }else if(offer.status==='unavailable'){
    note.textContent='이 지역에 아직 탐색할 전투방이 없습니다.';
    hunt.append(note);
  }else{
    const selectors=element('div','hunt-selectors');
    const description=element('p','hunt-family-description');
    const badges=[];
    const slotBadges=[];
    let family=offer.preferred;
    let slot=offer.slots[0].id;
    function choose(){
      for(const [entry,row] of badges)row.setAttribute('aria-pressed',String(entry.id===family));
      for(const [entry,row] of slotBadges)row.setAttribute('aria-pressed',String(entry.id===slot));
      description.textContent=offer.families.find(entry=>entry.id===family).description;
      pay.textContent=offer.available?`의뢰 수락 · ${offer.cost} 골드`:'골드 부족 · '+offer.cost+' 골드 필요';
    }
    const familyGroup=element('div','hunt-family');
    const slotGroup=element('div','hunt-slots');
    familyGroup.setAttribute('role','group');familyGroup.setAttribute('aria-label','장비 계열');
    slotGroup.setAttribute('role','group');slotGroup.setAttribute('aria-label','장비 부위');
    for(const entry of offer.families){
      const row=button('hunt-choice',entry.name,()=>{family=entry.id;choose();});
      badges.push([entry,row]);familyGroup.append(row);
    }
    for(const entry of offer.slots){
      const row=button('hunt-choice','',()=>{slot=entry.id;choose();});
      row.append(gearIcon(entry.id,weapon),element('span','',entry.name));
      slotBadges.push([entry,row]);slotGroup.append(row);
    }
    note.textContent=`지도에 표시되는 전투방 ${offer.total}곳을 정화하면 고른 계열·부위의 장비와 정금 ${offer.total+1}개를 얻습니다. 한 곳에는 정예가 있습니다.`;
    const pay=button('hunt-pay','',()=>onCommission(family,slot));
    pay.disabled=!offer.available;
    selectors.append(familyGroup,description,slotGroup);
    hunt.append(note,selectors,pay);
    choose();
  }
  root.append(hunt);
}
