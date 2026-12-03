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
const supplyIcons={potion:'pitcher',ward:'linen',bread:'mannaJar',reroll:'prism'};

function offerIcon(offer,weapon){
  if(offer.item)return gearIcon(offer.item.slot,weapon,offer.item);
  if(offer.kind==='sealed'){
    const icon=gearIcon(offer.slot,weapon,{slot:offer.slot,rar:'common'});
    icon.classList?.add('sealed-icon');return icon;
  }
  return relicIcon(offer.relic||supplyIcons[offer.id]);
}

export function showBazaar(root,{weapon,gold,inventory,offers,canEat,receipt,stockView='stock',selection,onBuy,onSell,onBulkSell,onHunt}){
  const shop=element('section','bazaar');
  const totals=element('div','bazaar-totals');
  const caption=element('div','bazaar-merchant');
  const merchandise=element('div','bazaar-merchant-copy');
  if(onHunt)merchandise.append(button('bazaar-soft bazaar-hunt','수색 의뢰 ↗',onHunt));
  caption.append(bazaarArt(),merchandise);
  const purse=element('span','bazaar-purse');
  purse.setAttribute('aria-label','보유 골드 '+gold);
  purse.append(relicIcon('gold'),element('strong','',''+gold),element('span','','골드'));
  totals.append(caption,purse);shop.append(totals);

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
  const bag=side('bazaar-bag','내 가방',inventory.filter(item=>!item.equipped).length+'개 판매 가능');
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
  const bagShelf=element('div','bazaar-shelves bazaar-bag-shelf');
  bagShelf.append(element('span','','판매할 장비 선택'));
  bag.top.after(bagShelf);
  let activeShelf='stock';

  function select(row){
    for(const candidate of listButtons)candidate.setAttribute('aria-pressed',String(candidate===row));
  }
  function displayItem(row,icon,title,tag,description,price,commit,item,changes,source){
    select(row);
    const heading=element('div','bazaar-detail-copy');
    heading.append(element('small','bazaar-tag',tag),element('h3','',title),element('p','',description));
    if(item&&changes){
      const comparison=element('details','bazaar-comparison');
      comparison.append(element('summary','','착용 시 능력치 비교'));
      showGearComparison(comparison,{weapon,item,current:inventory.find(gear=>gear.equipped&&gear.slot===item.slot),changes});
      heading.append(comparison);
    }
    if(source)heading.append(element('small','bazaar-tag',source));
    const mark=element('span','bazaar-detail-mark');
    mark.append(icon);
    detail.replaceChildren(mark,heading);
    if(commit){
      const confirm=button('bazaar-commit',price,commit.fn);
      confirm.disabled=!!commit.disabled;
      detail.append(confirm);
    }

  }
  function goodsRow(pane,icon,title,summary,price,rarity,handler,{greater,equipped,count,id}={}){
    const row=button('bazaar-row','',()=>handler(row));
    row.setAttribute('aria-pressed','false');
    row.setAttribute('aria-label',[title,summary,price].join(' · '));
    row.title=title;
    row.dataset.rarity=rarity;
    if(id)row.dataset.offer=id;
    row.toggleAttribute('data-sold',price==='매진');
    row.toggleAttribute('data-greater',!!greater);
    row.toggleAttribute('data-equipped',!!equipped);
    const art=element('span','bazaar-row-art');art.append(icon);
    row.append(art,element('span','bazaar-price',price));
    if(count>1)row.append(element('span','bazaar-count','×'+count));
    pane.append(row);listButtons.push(row);
    return row;
  }
  function fillRack(list,total){
    for(let i=total;i<6;i++){
      const vacant=element('span','bazaar-vacant');vacant.setAttribute('aria-hidden','true');list.append(vacant);
    }
  }
  const sorted=[...inventory].sort((a,b)=>Number(a.equipped)-Number(b.equipped));
  for(const item of sorted){
    const title=(item.greater?'✦ ':'')+itemName(item);
    const chip=item.equipped?'착용 중':item.saleValue+' G';
    goodsRow(bag.list,gearIcon(item.slot,weapon,item),title,item.slotName+' · '+item.rarity,chip,item.rar,row=>{
      displayItem(row,gearIcon(item.slot,weapon,item),title,item.rarity+' · '+item.slotName,
        item.equipped?item.description+' · 가방에서 해제하면 판매할 수 있습니다.':item.description,
        item.saleValue+' 골드에 판매',item.equipped?null:{fn:()=>onSell(item.id,activeShelf)},item,null,item.source);
    },{greater:item.greater,equipped:item.equipped});
  }
  fillRack(bag.list,sorted.length);
  const common=sorted.filter(i=>!i.equipped&&i.rar==='common');
  if(common.length>1){
    const sum=common.reduce((total,item)=>total+item.saleValue,0);
    const bulk=button('bazaar-soft','일반 장비 정리',()=>{
      displayItem(bulk,relicIcon('gold'),'미착용 일반 장비 '+common.length+'개','한꺼번에 판매',
        common.map(itemName).join(' · '),sum+' 골드에 판매',{fn:()=>onBulkSell(common.map(item=>item.id),activeShelf)});
    });
    bulk.setAttribute('aria-pressed','false');
    bag.top.append(bulk);listButtons.push(bulk);
  }
  function addOffer(offer){
    const rarity=offer.item?.rar||(offer.relic?'legend':offer.kind==='sealed'?'sealed':'supply');
    const tag=rarityNames[offer.kind]+(offer.kind==='supply'?' · 재고 '+offer.remaining:'');
    const sold=!offer.remaining,full=offer.id==='bread'&&!canEat;
    const price=sold?'매진':offer.cost+' G';
    const name=(offer.item?.greater?'✦ ':'')+(offer.item?itemName(offer.item):offer.name);
    return goodsRow(stock.list,offerIcon(offer,weapon),name,offer.item?.rarity||tag,price,rarity,row=>{
      const copy=full?'현재 생명이 가득 차 있습니다.':offer.description;
      displayItem(row,offerIcon(offer,weapon),name,offer.item?offer.item.rarity+' · '+offer.item.slotName:tag,copy,
        sold?'매진':gold<offer.cost?'골드 부족':offer.cost+(offer.kind==='buyback'?' 골드로 되사기':' 골드로 구매'),
        {disabled:sold||full||gold<offer.cost,fn:()=>onBuy(offer.id,offer.kind)},offer.item,offer.comparison||offer.changes,offer.source||offer.item?.source);
    },{greater:offer.item?.greater,count:offer.remaining,id:offer.id});
  }
  function displayShelf(view,restore){
    activeShelf=view;
    stockButton.setAttribute('aria-pressed',String(view==='stock'));
    soldButton.setAttribute('aria-pressed',String(view==='buyback'));
    for(let i=listButtons.length-1;i>=0;i--)if(stock.list.contains(listButtons[i]))listButtons.splice(i,1);
    stock.list.replaceChildren();
    const goods=view==='buyback'?soldGoods:newGoods;
    const buttons=goods.map(addOffer);
    fillRack(stock.list,goods.length);
    select(null);
    detail.replaceChildren(element('p','bazaar-guidance','가방이나 진열대에서 물건을 고르세요.'));
    if(restore)buttons.find(row=>row.dataset.offer===restore)?.click();
  }
  displayShelf(stockView==='buyback'&&soldGoods.length?'buyback':'stock',selection);
  shop.append(divider);
  if(receipt){
    const notice=element('p','bazaar-receipt',receipt);notice.setAttribute('role','status');totals.append(notice);
  }
  divider.append(detail);
  root.append(shop);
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
    if(item.source)copy.append(element('small','',item.source));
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
