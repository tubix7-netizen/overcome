import {spoils} from './spoils.js';
import {createRenderer} from './renderer.js';
import {drawChest} from './collection.js';
import {relicIcon,gearIcon} from './reward-icons.js';
import {chestKeyNames,davidKeyCount} from './chest-keys.js';
import {potions} from './potions.js';

let preview,renderer,resize;

function element(tag,className,text=''){
  const node=document.createElement(tag);
  node.className=className;node.textContent=text;
  return node;
}

export function stopChestView(){resize?.disconnect();resize=null;}

function chestKeyIcon(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('class','reward-icon chest-key-icon');
  svg.setAttribute('aria-hidden','true');
  svg.dataset.key=id;
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d','M14.7 3.4a5 5 0 0 0-4.55 7.1L3 17.65V21h3.35v-2.4h2.4v-2.4h2.4l2.8-2.8a5 5 0 1 0 .75-10Z M15.2 6.85h.01');
  svg.append(path);
  return svg;
}

function chestWallet(wallet){
  const strip=element('div','chest-wallet');
  strip.setAttribute('aria-label','보유 열쇠');
  for(const [id,name] of Object.entries(chestKeyNames)){
    const value=element('span','chest-wallet-key');
    const held=id==='david'?davidKeyCount(wallet):String(wallet[id]||0);
    value.append(chestKeyIcon(id),element('span','',name),element('strong','',held));
    strip.append(value);
  }
  return strip;
}

function showOffer(contents,offer,wallet){
  if(offer.payments.length){
    contents.append(chestWallet(wallet));
    const payments=element('ul','chest-payments');
    payments.setAttribute('aria-label','개봉에 사용할 열쇠');
    for(const {key,cost,owned,affordable} of offer.payments){
      const requirement=element('li','chest-requirement');
      requirement.dataset.affordable=String(affordable);
      requirement.append(chestKeyIcon(key),element('strong','',chestKeyNames[key]+' '+cost+'개'));
      if(!affordable)requirement.append(element('span','',' · '+(cost-owned)+'개 부족'));
      payments.append(requirement);
    }
    contents.append(payments);
  }else{
    contents.append(element('p','chest-supply-access','열쇠 없이 열 수 있습니다'));
  }
  const items=element('ul','chest-package');
  items.setAttribute('aria-label','상자에 들어 있는 보상');
  for(const text of offer.package)items.append(element('li','',text));
  contents.append(items);
}

function showReceipt(contents,rewards,title,weapon,onGearSelected,selectedId){
  const rows=rewards.gear.map(gear=>({gear,icon:()=>gearIcon(gear.slot,weapon,gear),label:gear.name,
    detail:[gear.rarity,gear.slotName].filter(Boolean).join(' · '),rarity:gear.rar}));
  if(rewards.relic)rows.push({icon:()=>relicIcon(rewards.relic.id),label:rewards.relic.name,detail:'유물',rarity:'rare'});
  if(rewards.gold)rows.push({icon:()=>relicIcon('gold'),label:rewards.gold+' 골드'});
  if(rewards.dust)rows.push({icon:()=>relicIcon('dust'),label:'정금 '+rewards.dust+'개'});
  for(const id of rewards.spoils||[]){
    if(spoils[id])rows.push({icon:()=>relicIcon('gold'),label:spoils[id].name,detail:'전리품 · 시세 '+spoils[id].value+' 골드',rarity:spoils[id].grade});
  }
  for(const [id,count] of Object.entries(rewards.potions||{})){
    if(count&&potions[id])rows.push({icon:()=>relicIcon('potion-'+id),label:potions[id].name+' '+count+'개'});
  }
  const perPage=2,total=Math.ceil(rows.length/perPage);
  let page=selectedId?Math.max(0,Math.floor(rows.findIndex(row=>row.gear?.id===selectedId)/perPage)):0,selected=selectedId;
  const list=element('ul','chest-reward-list');
  const nav=element('div','chest-pages');
  const prev=element('button','','‹'),next=element('button','','›');
  prev.type=next.type='button';prev.setAttribute('aria-label','이전 보상');next.setAttribute('aria-label','다음 보상');
  const count=element('span','','');count.setAttribute('aria-live','polite');
  nav.append(prev,count,next);
  contents.append(element('h3','chest-contents-title',title),list);
  if(total>1)contents.append(nav);

  function updatePage(){
    const visible=rows.slice(page*perPage,(page+1)*perPage);
    const gearOnPage=visible.find(row=>row.gear?.id===selected)?.gear??visible.find(row=>row.gear)?.gear??null;
    selected=gearOnPage?.id;onGearSelected?.(gearOnPage);
    list.replaceChildren(...visible.map(({gear,icon,label,detail,rarity})=>{
      const row=element('li','chest-reward');
      if(rarity)row.dataset.rarity=rarity;
      const surface=element(gear?'button':'div','chest-reward-entry');
      if(gear){
        surface.type='button';surface.setAttribute('aria-pressed',String(gear.id===selected));
        surface.onclick=()=>{
          selected=gear.id;
          for(const button of list.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===surface));
          onGearSelected?.(gear);
        };
      }
      const mark=element('span','chest-reward-icon'),copy=element('div','chest-reward-copy');
      mark.append(icon());copy.append(element('strong','',label));
      if(detail)copy.append(element('small','',detail));
      surface.append(mark,copy);row.append(surface);return row;
    }));
    count.textContent=(page+1)+' / '+total;prev.disabled=page===0;next.disabled=page>=total-1;
  }
  prev.onclick=()=>{if(page>0){page--;updatePage()}};
  next.onclick=()=>{if(page<total-1){page++;updatePage()}};
  updatePage();
}

export function showChestView(root,{type,offer,wallet,rewards,weapon,onGearSelected,selectedId}){
  const opened=!!rewards;
  const supply=offer.id==='supply';
  const layout=element('div','chest-layout');layout.dataset.chestKind=offer.id;
  const chamber=element('button','chest-chamber');
  chamber.type='button';
  chamber.setAttribute('aria-label',offer.name+' 돌려보기');
  preview??=element('canvas','chest-view');
  preview.setAttribute('aria-hidden','true');
  chamber.append(preview,element('span','chest-turn','돌려보기'));
  const contents=element('div','chest-contents');
  layout.append(chamber,contents);
  root.append(layout);

  if(opened)showReceipt(contents,rewards,supply?'획득한 보급품':'획득한 보물',weapon,onGearSelected,selectedId);
  else showOffer(contents,offer,wallet);

  let angle=.69;
  const render=()=>{
    if(!chamber.isConnected||!renderer)return;
    const camera={y:supply?(opened?.45:.28):(opened?.79:.54),size:supply?(opened?1.82:1.52):(opened?2.05:1.72),clear:[.059,.078,.105],
      direction:[Math.sin(angle),.56,Math.cos(angle)],setting:1,
      lights:[{x:-1.35,y:1.4,z:1.2,radius:3.5},{x:.65,y:.9,z:-.25,radius:2.05}]};
    renderer.render(camera,'chamber',g=>{
      g.box(0,-.095,0,9,.16,9,'#3b4a55');
      g.taper(0,.002,0,1.19,1.19,.039,supply?'#32433d':'#26363e',32);
    },g=>drawChest(g,{x:0,z:0,type,chestId:offer.id},Number(opened)));
  };
  try{renderer??=createRenderer(preview)}catch{
    const fallback=element('div','chest-render-fallback',offer.name);
    fallback.prepend(relicIcon(supply?'bread':'chest'));
    chamber.replaceWith(fallback);
    return;
  }
  chamber.onclick=()=>{angle+=Math.PI/4;render()};
  resize=new ResizeObserver(render);
  resize.observe(chamber);
  render();
}
