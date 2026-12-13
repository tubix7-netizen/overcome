// Keep all narrative and selection logic here so the map, the house and the
// mailbox show the same letter, even with several errands open.
import {catCoats,excursions,fairStages,favor,letters,wishes} from './village-post.js';
import {postalArt} from './postal-art.js';
import {destinations} from './village-streets.js';
const el=(tag,cls,text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
};
function emblem(key){
  const icon=el('span','post-icon');
  // Only the fixed, embedded artwork is SVG. Player names always use text.
  icon.innerHTML=postalArt(key);
  return icon;
}
function button(label,choose){
  const b=el('button','',label);b.type='button';b.onclick=choose;return b;
}
export function displayPost(b,root,{focus,select,route,adopt,cat,exit,action}){
  const notes=letters.map(item=>favor(b,item.id));
  const note=notes.find(n=>n.id===focus)||(!b.blanket&&notes[0])||notes.find(n=>n.dest&&!n.prep)||notes.find(n=>!n.done)||notes.at(-1);
  const nav=el('nav','post-stamps');
  nav.setAttribute('aria-label','이웃 편지 일곱 통');
  for(const n of notes){
    const mark=button('',()=>select(n.id));
    mark.dataset.id=n.id;
    mark.dataset.status=n.done?'done':n.dest?'ready':'open';
    mark.setAttribute('aria-pressed',String(n.id===note.id));
    mark.setAttribute('aria-label',n.title+' · '+(n.done?'간직한 선물':n.dest?'마을에서 만나기':'진행 중'));
    mark.append(emblem(n.id),el('span','post-owner',n.from.split(' ').at(-1)));
    nav.append(mark);
  }
  const page=el('article','post-sheet'),letter=el('div','post-paper'),next=el('div','post-next');
  letter.append(el('div','post-sender',note.from+'의 '+(note.done?'답장':'편지')),
    el('h3','',note.title),el('p','',note.done?note.thanks:note.note));
  if(note.id==='quill'&&b.inscription)letter.append(el('q','',b.inscription));
  next.append(el('span','post-meta',note.done?'간직한 선물':note.dest?'마을에서 만나기':'다음 발걸음'),
    el('strong','',note.done?note.gift:note.hint));
  if(!note.done)next.append(el('small','',note.gift+' · 달란트 +'+note.prize));
  if(note.id==='flask'&&b.sites.length)next.append(el('small','post-stops',b.sites.map(k=>excursions[k]).join(' · ')));
  if(note.id==='loaf')next.append(el('small','post-stops',note.done?b.name+' · '+(b.follow?'함께 걷는 중':'집에서 쉬는 중'):'고양이를 가족으로 맞이할 수 있어요.'));
  const count=b.claimed.length;
  next.append(el('div','post-progress',count===7?'일곱 등불이 모두 켜졌습니다.':'다음 장식 · '+fairStages[count]));
  page.append(letter,next);root.append(nav,page);
  if(!note.done&&note.dest&&route)action(destinations[note.dest]+'까지 안내',()=>route(note.dest));
  else if(note.dest==='home'&&adopt)action('새 식구 맞이하기',adopt);
  else if(!note.done&&!note.dest&&route&&note.id!=='star')action('동쪽 다리까지 안내',()=>route('journey'));
  if(cat)action(b.name+' 돌보기',cat,'secondary');
  action('덮기',exit,'secondary');
}
export function displayReward(root,note,b){
  const page=el('div','post-reward'),copy=el('div');
  page.append(emblem(note.id),copy);
  copy.append(el('div','post-sender',note.from+'의 답장'),el('p','',note.thanks),
    el('strong','',note.gift+' · 달란트 +'+note.prize),el('small','',fairStages[b.claimed.length-1]+' 장식이 생겼습니다.'));
  if(note.id==='quill')copy.append(el('q','',b.inscription));
  root.append(page);
}
export function displayQuill(root,onChoose){
  const list=el('div','post-wish');
  for(const wish of wishes)list.append(button(wish,()=>onChoose(wish)));
  root.append(list);
}
export function displayPet(root,b,{family,submit,action,pat}){
  const form=el('form','post-pet'),paper=el('section','post-paper'),details=el('div','post-details');
  const label=el('label','','이름'),input=el('input');
  input.value=b.name;input.maxLength=16;input.placeholder='보리';input.autocomplete='off';input.setAttribute('aria-label','고양이 이름 · 여덟 글자까지');
  label.append(input);
  const coats=el('div','post-coats'),buttons=[];
  let coat=b.coat;
  const portrait=emblem(coat);
  paper.append(portrait,el('p','',family?'동행을 쉬는 동안에도 이곳에서 만날 수 있어요.':'담요 위에서 작은 발이 쏙 나옵니다. 살며시 손을 대자 가르랑 소리가 들려요.'));
  function recolor(id){
    coat=id;portrait.innerHTML=postalArt(id);
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.coat===id));
  }
  for(const [id,name] of Object.entries(catCoats)){
    const btn=button('',()=>recolor(id));btn.dataset.coat=id;
    btn.append(emblem(id),name);coats.append(btn);buttons.push(btn);
  }
  recolor(coat);
  const choice=el('label','post-follow'),follow=el('input');
  follow.type='checkbox';follow.checked=b.follow;
  choice.append(follow,'마을과 안전한 방에서 함께 걷기');
  details.append(label,coats,choice);form.append(paper,details);
  root.append(form);
  const commit=()=>submit({coat,name:input.value,follow:follow.checked});
  form.onsubmit=e=>{e.preventDefault();if(!e.isComposing)commit()};
  action(family?'변경 저장':'가족이 되기',commit);
  if(family&&pat)action('쓰다듬기',()=>pat({coat,name:input.value,follow:follow.checked}),'secondary');
}
