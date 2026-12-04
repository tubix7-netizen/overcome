import {paintedRelic} from './item-art.js';
import {abilityIcon} from './reward-icons.js';
import {maxScriptureSelection as limit} from './treasures.js';

function element(tag,className='',text=''){
  const node=document.createElement(tag);
  node.className=className;
  node.textContent=text;
  return node;
}

function readingIcon(id){
  if(id==='echo')return paintedRelic(id);
  const {image}=abilityIcon({behaviorIcon:id},'sword');
  return image.dataset.artKey===id?image:paintedRelic(id)||paintedRelic('archive');
}

const cardEffect=chapter=>chapter.id==='john1'?'전반 능력치 강화':chapter.description;

export function showScriptureSelection(root,{areaName,chapters,selected=[],onEnter}){
  const readings=new Map(chapters.map(chapter=>[chapter.id,chapter]));
  const section=element('section','scripture-selection');
  section.setAttribute('aria-label',areaName+' 순례 준비');
  if(!readings.size){
    const empty=element('p','scripture-selection-empty','순례 중 발견한 태초 말씀은 다음 교회부터 세 가지까지 마음에 새길 수 있습니다.');
    const enter=element('button','primary scripture-selection-enter','말씀 없이 입장');
    enter.type='button';
    enter.onclick=()=>onEnter([]);
    section.classList.add('scripture-selection-first');
    section.append(empty,enter);
    root.append(section);
    return;
  }
  const chosen=new Set([...new Set(selected)].filter(id=>readings.has(id)).slice(0,limit));
  const deck=element('div','scripture-selection-deck');
  deck.classList.toggle('scripture-selection-deck-wide',readings.size>8);
  deck.setAttribute('role','group');
  deck.setAttribute('aria-label','마음에 새길 말씀 선택');
  const preview=element('div','scripture-selection-preview');
  const previewHeading=element('div','scripture-selection-preview-heading');
  const theme=element('strong'),reference=element('small');
  const reflection=element('p','scripture-selection-reflection');
  const previewMode=element('button','scripture-selection-preview-mode');
  previewMode.type='button';
  previewHeading.append(theme,reference,previewMode);
  preview.append(previewHeading,reflection);

  const footer=element('div','scripture-selection-footer');
  const tray=element('div','scripture-selection-tray');
  const count=element('strong','scripture-selection-count');
  count.setAttribute('aria-live','polite');
  const slots=element('ol','scripture-selection-slots');
  slots.setAttribute('aria-label','선택한 말씀');
  const status=element('small','scripture-selection-status');
  status.setAttribute('role','status');
  tray.append(count,slots,status);
  const enter=element('button','primary scripture-selection-enter','입장하기');
  enter.type='button';
  enter.onclick=()=>onEnter([...chosen]);
  footer.append(tray,enter);

  function showPreview(chapter,reading=false){
    preview.hidden=!chapter;
    if(!chapter)return;
    theme.textContent=chapter.theme||chapter.name;
    reference.textContent=chapter.reference;
    const detailed=cardEffect(chapter)!==chapter.description;
    const showEffect=detailed&&!reading;
    reflection.textContent=showEffect?chapter.description:chapter.reflection;
    reflection.classList.toggle('scripture-selection-full-effect',showEffect);
    previewMode.hidden=!detailed;
    previewMode.textContent=reading?'효과 보기':'묵상 보기';
    previewMode.onclick=()=>showPreview(chapter,!reading);
  }

  function updateSelection(){
    for(const [id,card] of cards)card.setAttribute('aria-pressed',String(chosen.has(id)));
    count.textContent=`선택 ${chosen.size} / ${limit}`;
    const active=[...chosen].map(id=>readings.get(id));
    slots.replaceChildren(...Array.from({length:limit},(_,index)=>{
      const chapter=active[index];
      const slot=element('li','scripture-selection-slot');
      slot.dataset.filled=String(Boolean(chapter));
      if(chapter){
        slot.append(readingIcon(chapter.icon));
        slot.title=chapter.name;
        slot.setAttribute('aria-label',chapter.name);
      }else slot.setAttribute('aria-label','빈 자리');
      return slot;
    }));
  }

  const cards=[...readings.values()].map(chapter=>{
    const card=element('button','scripture-selection-card');
    card.type='button';
    card.dataset.chapter=chapter.id;
    card.setAttribute('aria-description',[chapter.theme,chapter.reference,chapter.reflection].filter(Boolean).join('. '));
    card.append(readingIcon(chapter.icon),element('strong','scripture-selection-name',chapter.name),
      element('small','scripture-selection-effect',cardEffect(chapter)));
    card.onclick=()=>{
      showPreview(chapter);
      if(chosen.has(chapter.id))chosen.delete(chapter.id);
      else if(chosen.size<limit)chosen.add(chapter.id);
      else{
        status.textContent='한 장을 해제하면 바꿀 수 있어요.';
        return;
      }
      status.textContent='';
      updateSelection();
    };
    deck.append(card);
    return [chapter.id,card];
  });

  showPreview(readings.get(chosen.values().next().value)||readings.values().next().value);
  updateSelection();
  section.append(deck,preview,footer);
  root.append(section);
}
