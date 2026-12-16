import {weaponLabels} from './campaign.js';
import {gearIcon,relicIcon} from './reward-icons.js';
import {bazaarArt} from './bazaar-art.js';
import {blessingIcon} from './blessing-art.js';

function element(tag,cls,content){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(content!=null)node.textContent=content;
  return node;
}
function button(cls,label,activate){
  const node=element('button',cls,label);
  node.type='button';node.onclick=activate;
  return node;
}

const serviceMotifs={rest:'heart',supplies:'pitcher',provisions:'lampstand'};
function oilWorkshop(option,receipt,onChoose){
  const {oil,count,reason}=option;
  const card=element('div','oil-workshop'),copy=element('div','oil-copy');
  const name=element('strong','',option.label);
  const partial=oil.active<oil.rank;
  const rank=partial?'영구 '+oil.rank+'강 · 적용 '+oil.active+'강':oil.rank+'강 / 최대 '+oil.limit+'강';
  name.append(element('span','oil-rank',rank));
  const healing=element('span','oil-healing','생명 회복 '+oil.current);
  if(!oil.maxed)healing.append(element('b','',' → '+oil.next));
  const rule=oil.maxed?(partial?'새 교회를 정화할 때마다 1강씩 적용':'모든 기름병에 최대 강화 적용'):
    !oil.rank?'첫 강화는 반드시 성공합니다.':
    oil.guaranteed?'2회 연속 실패로 이번 강화는 확정':
    oil.misses?'1회 실패 · 한 번 더 실패하면 다음 강화 확정':'2회 연속 실패하면 다음 강화 확정';
  copy.append(name,healing,element('small','',rule));
  const action=button('oil-attempt',null,()=>{
    if(action.disabled||!action.isConnected)return;
    onChoose(option.id);
  });
  action.dataset.option='oilUpgrade';
  action.disabled=option.disabled;
  action.append(element('strong','',oil.maxed?'최대 강화':oil.price+' 골드로 강화'));
  if(!oil.maxed)action.append(element('span','','성공률 '+oil.chance+'%'));
  if(reason&&!oil.maxed)action.append(element('small','',reason));
  action.setAttribute('aria-label',option.label+' · '+rank+' · 보유 '+count+'병 · '+healing.textContent+' · '+
    Array.from(action.children,node=>node.textContent).join(' · '));
  card.append(relicIcon(option.icon),copy,action);
  if(receipt){
    const notice=element('div',oil.misses?'oil-result failed':'oil-result',receipt);
    notice.setAttribute('role','status');card.append(notice);
  }
  return card;
}
export function showVillageService(root,{kind,hp,maxHp,stats=[],options=[],receipt,oilReceipt,onChoose}){
  const service=element('section','village-service');
  service.dataset.service=kind;
  const sidebar=element('div','village-service-side');
  const seal=element('div','village-service-seal');
  const ritual=options.find(o=>o.id==='evolve');
  seal.append(ritual?blessingIcon(ritual.blessing):kind==='supplies'?bazaarArt():relicIcon(serviceMotifs[kind]));
  sidebar.append(seal);
  if(kind==='rest'&&Number.isFinite(hp)&&Number.isFinite(maxHp)&&maxHp>0){
    const life=Math.max(0,Math.min(maxHp,hp));
    const health=element('div','village-service-health');
    const label=element('span','','생명 '+Math.round(life)+' / '+Math.round(maxHp));
    const bar=element('progress','');
    bar.max=maxHp;bar.value=life;bar.setAttribute('aria-label','현재 생명');
    health.append(relicIcon('heart'),label,bar);
    sidebar.append(health);
  }
  if(stats.length){
    const counters=element('dl','village-service-stats');
    for(const {label,value} of stats){
      const item=element('div','');
      item.append(element('dt','',label),element('dd','',value));
      counters.append(item);
    }
    sidebar.append(counters);
  }
  const choices=element('div','village-service-options');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','마을 서비스 선택');
  for(const option of options){
    if(option.oil){choices.append(oilWorkshop(option,oilReceipt,onChoose));continue}
    const pick=button('village-service-option',null,()=>onChoose(option.id));
    pick.dataset.option=option.id;
    pick.disabled=!!option.disabled;
    const icon=element('span','village-option-icon');
    icon.append(relicIcon(option.icon||serviceMotifs[kind]));
    const copy=element('span','village-option-copy');
    const title=element('strong','',option.label);
    if(option.count!=null)title.append(element('span','flask-stock',' ×'+option.count));
    copy.append(title);
    if(option.description)copy.append(element('small','',option.description));
    pick.append(icon,copy);
    if(option.price!=null)(kind==='supplies'?title:pick).append(element('span','village-option-price',typeof option.price==='number'?option.price+' 골드':option.price));
    choices.append(pick);
  }
  if(!options.length)choices.append(element('p','village-service-empty','지금 이용할 수 있는 서비스가 없습니다.'));
  if(kind==='supplies')sidebar.append(element('small','flask-advice','강화와 실패 횟수는 다음 순례에도 남습니다. 물려받은 강화는 2강까지 즉시, 이후 교회 한 곳을 새로 정화할 때마다 1강씩 적용됩니다. 새 강화는 즉시 적용됩니다.'));
  const layout=element('div','village-service-layout');
  layout.append(sidebar,choices);service.append(layout);
  if(receipt){
    const notice=element('p','village-service-notice',receipt);
    notice.setAttribute('role','status');service.append(notice);
  }
  root.append(service);
}

const timestamp=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
function recordDate(savedAt){
  const time=element('time','prophecy-date');
  if(savedAt!=null){
    const date=new Date(savedAt);
    if(Number.isFinite(date.getTime())){
      time.dateTime=date.toISOString();time.textContent=timestamp.format(date);
    }
  }
  return time;
}
function bookIcon(){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  use.setAttribute('href','#ico-book');svg.append(use);
  return svg;
}
const recordWeapon=record=>record?.weaponLabel??weaponLabels[record?.weapon]??record?.weapon;
const recordLevel=record=>record?.level!=null?'레벨 '+record.level:'';
const checkpointFields=[['hp','생명'],['heal','기름병'],['ward','포도주 부대'],['gold','골드']];
const resourceNumber=new Intl.NumberFormat('ko-KR');

function checkpointResources(current,saved){
  const values=element('dl','prophecy-resources');
  values.setAttribute('aria-label',saved?'복원 시 비교 · 현재에서 기록으로':'현재 생명과 보급');
  for(const [key,label] of checkpointFields){
    const before=current?.[key],after=saved?.[key];
    if(!Number.isFinite(before))continue;
    const row=element('div','');row.dataset.resource=key;
    const text=resourceNumber.format(before)+(Number.isFinite(after)?' → '+resourceNumber.format(after):'');
    row.append(element('dt','',label),element('dd','',text));values.append(row);
  }
  return values;
}

export function showProphecyBook(root,{checkpoints=[],current={},capacity=6,canRecord=true,recordReason,receipt,onRecord,onRestore,onDelete}){
  const book=element('section','prophecy-book');
  const toolbar=element('div','prophecy-toolbar');
  const mark=element('span','prophecy-mark');mark.append(bookIcon());
  const summary=element('div','prophecy-current');
  summary.append(element('strong','','현재 진행'),element('small','',[current.location,recordWeapon(current),recordLevel(current)].filter(Boolean).join(' · ')));
  const capacityLabel=element('span','prophecy-capacity',checkpoints.length+' / '+capacity);
  capacityLabel.setAttribute('aria-label',`기록 ${checkpoints.length}개, 최대 ${capacity}개`);
  const write=button('prophecy-record','여정 기록 남기기',()=>onRecord());
  const full=checkpoints.length>=capacity;
  write.disabled=!!full||!canRecord||!onRecord;
  toolbar.append(mark,summary,capacityLabel,write);book.append(toolbar);

  const spread=element('div','prophecy-spread');
  const index=element('div','prophecy-index');
  const rows=element('div','prophecy-entries');
  rows.setAttribute('role','group');rows.setAttribute('aria-label','예언서 기록 목록');
  index.append(rows);
  const pager=element('nav','prophecy-pager');pager.setAttribute('aria-label','기록 페이지');
  const back=button('prophecy-page','‹',()=>showPage(page-1));
  back.setAttribute('aria-label','이전 기록 페이지');
  const ahead=button('prophecy-page','›',()=>showPage(page+1));
  ahead.setAttribute('aria-label','다음 기록 페이지');
  const pagination=element('span','');pagination.setAttribute('aria-live','polite');
  pager.append(back,pagination,ahead);index.append(pager);
  const preview=element('section','prophecy-preview');
  preview.setAttribute('aria-label','기록 미리 보기');
  spread.append(index,preview);book.append(spread);
  const notice=[receipt,write.disabled&&(recordReason||(full?'기록이 가득 찼습니다. 기록 하나를 삭제하면 자리가 생깁니다.':''))].filter(Boolean).join(' · ');
  if(notice){
    const status=element('p','prophecy-notice',notice);
    status.setAttribute('role','status');book.append(status);
  }

  const pageSize=3,pageCount=Math.max(1,Math.ceil(checkpoints.length/pageSize));
  let page=0,selected;
  const nameOf=record=>record.name||'순례 기록';

  function choose(record){
    selected=record;
    for(const row of rows.children)row.setAttribute('aria-pressed',String(row.dataset.checkpointId===String(record?.id)));
    showPreview();
  }
  function showPage(number){
    page=Math.max(0,Math.min(pageCount-1,number));
    const entries=checkpoints.slice(page*pageSize,(page+1)*pageSize);
    rows.replaceChildren();
    for(const record of entries){
      const row=button('prophecy-entry',null,()=>choose(record));
      row.dataset.checkpointId=record.id;
      const visual=element('span','prophecy-entry-icon');visual.append(gearIcon('weapon',record.weapon));
      const copy=element('span','prophecy-entry-copy');
      const name=element('strong','',nameOf(record));
      copy.append(name,element('small','',[record.location,record.progress].filter(Boolean).join(' · ')));
      const stamp=element('span','prophecy-entry-stamp');stamp.append(recordDate(record.savedAt));
      row.append(visual,copy,stamp);rows.append(row);
    }
    if(!entries.length)rows.append(element('p','prophecy-empty','예언서에 남긴 기록이 없습니다.'));
    pager.hidden=pageCount<=1;
    back.disabled=page===0;ahead.disabled=page===pageCount-1;
    pagination.textContent=(page+1)+' / '+pageCount;
    choose(entries.find(record=>record===selected)||entries[0]);
  }
  function showPreview(action){
    preview.dataset.action=action||'preview';
    const record=selected||current;
    const identity=element('header','prophecy-preview-title');
    identity.append(element('h3','',selected?nameOf(selected):'현재 여정'));
    if(selected)identity.append(recordDate(record.savedAt));
    const content=element('div','prophecy-preview-content');
    preview.replaceChildren(identity,content);
    if(action){
      const restore=action==='restore';
      content.append(element('p','prophecy-warning',restore?'이 시점으로 돌아갈까요?':'이 기록을 예언서에서 영구히 삭제합니다.'));
      if(restore&&current.resources&&record.resources)content.append(checkpointResources(current.resources,record.resources));
      const actions=element('div','prophecy-actions');
      const cancel=button('prophecy-cancel','취소',()=>{
        showPreview();preview.querySelector(restore?'.prophecy-restore':'.prophecy-delete')?.focus();
      });
      const apply=button('prophecy-confirm',restore?'복원 확정':'삭제 확정',()=>{
        (restore?onRestore:onDelete)(record.id);
      });
      apply.dataset.action=action;
      actions.append(cancel,apply);preview.append(actions);
      cancel.focus({preventScroll:true});
      return;
    }
    const details=element('dl','prophecy-details');
    for(const [label,value] of [['장소',record.location],['진행',record.progress],['무기',[recordWeapon(record),recordLevel(record)].filter(Boolean).join(' · ')]]){
      if(!value)continue;
      const field=element('div','');field.append(element('dt','',label),element('dd','',value));details.append(field);
    }
    if(current.resources){
      if(selected?.resources)content.append(element('small','prophecy-resource-heading','복원 시 · 현재 → 기록'));
      content.append(checkpointResources(current.resources,selected?.resources));
    }
    content.append(details);
    if(selected&&(onRestore||onDelete)){
      const actions=element('div','prophecy-actions');
      if(onDelete)actions.append(button('prophecy-delete','기록 삭제',()=>showPreview('delete')));
      if(onRestore)actions.append(button('prophecy-restore','이 시점으로 돌아가기',()=>showPreview('restore')));
      preview.append(actions);
    }
  }
  showPage(page);
  root.append(book);
}
