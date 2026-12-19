// Keep all narrative and selection logic here so the map, the house and the
// mailbox show the same letter, even with several errands open.
import {checkName,nameHint} from './pilgrim-name.js';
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
// A separate small target at the cat's feet keeps attack, interaction
// and pickup available at nearby stalls. Opening it never pauses play.
export function catGreeting(choose){
  const root=el('div','cat-greeting'),options=el('div','cat-actions');
  root.hidden=options.hidden=true;
  const tag=button('',()=>expand(true));
  tag.className='cat-tag';
  tag.setAttribute('aria-keyshortcuts','C');
  tag.setAttribute('aria-expanded','false');
  const paw=el('span','cat-paw'),name=el('span');
  paw.setAttribute('aria-hidden','true');
  paw.innerHTML='<svg viewBox="0 0 26 24" fill="currentColor"><ellipse cx="4" cy="10" rx="2.6" ry="3.7" transform="rotate(-23 4 10)"/><ellipse cx="10" cy="5" rx="2.6" ry="3.8"/><ellipse cx="17" cy="5" rx="2.6" ry="3.8"/><ellipse cx="23" cy="10" rx="2.5" ry="3.7" transform="rotate(23 23 10)"/><path d="M5 19Q4 16 10 11Q13 9 16 11Q22 16 21 19Q20 23 15 21Q13 20 11 21Q6 23 5 19"/></svg>';
  tag.append(paw,name);
  const buttons=[['stroke','쓰다듬기'],['leaf','잎새 흔들기'],['wool','양털 공 굴리기'],['walk','함께 걷기']].map(([id,title],i)=>{
    const b=button(title,()=>{
      if(root.hidden||options.hidden||b.hidden)return;
      expand(false);
      choose(id);
    });
    b.dataset.key=String(i+1);b.setAttribute('aria-keyshortcuts',b.dataset.key);
    return b;
  });
  const cancel=button('×',()=>expand(false));
  cancel.setAttribute('aria-label','고양이와 놀기 닫기');
  options.setAttribute('role','group');
  options.append(...buttons,cancel);
  root.append(tag,options);
  function expand(open){
    if(root.hidden&&open)return;
    tag.hidden=open;options.hidden=!open;
    tag.setAttribute('aria-expanded',String(open));
  }
  function hide(){
    if(root.hidden)return;
    expand(false);root.hidden=true;
  }
  function show(bag,foot){
    if(name.textContent!==bag.name){
      name.textContent=bag.name;
      tag.setAttribute('aria-label',bag.name+' · 고양이와 놀기');
      options.setAttribute('aria-label',bag.name+' · 고양이와 놀기');
    }
    if(buttons[3].hidden!==bag.follow)buttons[3].hidden=bag.follow;
    const x=Math.round(foot.x)+'px',y=Math.round(foot.y)+'px';
    if(root.style.left!==x)root.style.left=x;
    if(root.style.top!==y)root.style.top=y;
    if(root.hidden)root.hidden=false;
  }
  function key(code){
    if(root.hidden)return false;
    if(code==='KeyC'){expand(options.hidden);return true}
    if(options.hidden)return false;
    if(code==='Escape'){expand(false);return true}
    const button=buttons.find(b=>!b.hidden&&code==='Digit'+b.dataset.key);
    if(button)button.click();
    return !!button;
  }
  return {root,show,hide,key};
}
export function displayPost(b,root,{focus,select,route,adopt,cat,action}){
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
  if(note.id==='loaf')next.append(el('small','post-stops',note.done?b.name+' · '+(b.follow?'마을 산책 중':'집에서 쉬는 중'):'고양이를 가족으로 맞이할 수 있어요.'));
  const count=b.claimed.length;
  next.append(el('div','post-progress',count===7?'일곱 등불이 모두 켜졌습니다.':'다음 장식 · '+fairStages[count]));
  page.append(letter,next);root.append(nav,page);
  if(!note.done&&note.dest&&route)action(destinations[note.dest]+'까지 안내',()=>route(note.dest));
  else if(note.dest==='home'&&adopt)action('새 식구 맞이하기',adopt);
  else if(!note.done&&!note.dest&&route&&note.id!=='star')action('동쪽 다리까지 안내',()=>route('journey'));
  if(cat)action(b.name+' 돌보기',cat,'secondary');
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
export function displayPet(root,b,{family,bakery,submit,action}){
  const care=family&&!bakery;
  const form=el(care?'div':'form','post-pet'),paper=el('section','post-paper'),details=el('div','post-details');
  const portrait=emblem(b.coat),story=el('p');
  paper.append(portrait,story);
  form.append(paper,details);root.append(form);
  if(care){
    story.textContent=b.follow?'마을에서 걸음을 멈추고 고양이 이름표를 눌러 보세요.':'마을에선 집 앞에 나와 기다려요. 이름표를 눌러 함께 놀아 주세요.';
    details.append(el('strong','',b.name+' · '+catCoats[b.coat]),
      el('span','','순례를 떠나면 집에서 기다려요.'),
      el('small','post-cat-guide','이름이나 함께 지낼 고양이를 바꾸려면 새벽 빵집의 미리암을 찾아가세요.'));
    action(b.follow?'집에서 쉬게 하기':'마을 산책하기',submit);
    return;
  }
  const draft={...b.catNames};
  let coat=b.coat,composing=false;
  const label=el('label','','이름'),input=el('input'),hint=el('small','post-cat-guide');
  hint.id='catNameHint';hint.setAttribute('aria-live','polite');
  Object.assign(input,{value:b.name,placeholder:'보리',autocomplete:'off',autocapitalize:'off',spellcheck:false});
  input.setAttribute('aria-label','고양이 이름');
  input.setAttribute('aria-describedby',hint.id);input.setAttribute('autocorrect','off');
  label.append(input);
  const coats=el('div','post-coats'),buttons=[];
  const follow=el('input');follow.type='checkbox';follow.checked=b.follow;
  details.append(label,hint,coats);
  if(!family){
    const choice=el('label','post-follow');
    choice.append(follow,'마을에서 함께 걷기');
    details.append(choice);
  }
  const commit=()=>{
    const {name}=checkName(input.value);
    if(!name||composing||unchanged(name))return;
    submit({coat,name,follow:follow.checked});
  };
  const save=action('',commit);
  const unchanged=name=>family&&coat===b.coat&&name===b.name;
  function validate(){
    const {name,error}=checkName(input.value);
    const invalid=!composing&&!name;
    hint.textContent=invalid?error:nameHint;
    input.setAttribute('aria-invalid',String(invalid));
    save.disabled=composing||!name||unchanged(name);
  }
  function select(id){
    draft[coat]=input.value;
    coat=id;input.value=draft[id];
    portrait.innerHTML=postalArt(id);
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.coat===id));
    story.textContent=!family?'양털 담요 위로 작은 발이 쏙 나와요. 다음부터는 새벽 빵집에서만 이름이나 고양이를 바꿀 수 있어요.':
      coat===b.coat?'“여기서 이름을 새로 지어 주셔도 돼요. 밀 자루 곁에 있는 다른 고양이들도 만나 보세요.”':
      '“지금 함께 지내는 '+b.name+' 말인가요? 제가 빵집 뜰에서 잘 돌볼게요.”';
    save.textContent=!family?'가족이 되기':coat===b.coat?'이름 바꾸기':'새 식구 맞이하기';
    validate();
  }
  for(const [id,name] of Object.entries(catCoats)){
    const btn=button('',()=>select(id));btn.dataset.coat=id;
    btn.append(emblem(id),name);coats.append(btn);buttons.push(btn);
  }
  input.oncompositionstart=()=>{composing=true;validate()};
  input.oncompositionend=()=>{composing=false;validate()};
  input.oninput=validate;
  input.onpaste=e=>{
    if(!/[\r\n]/.test(e.clipboardData?.getData('text/plain')||''))return;
    e.preventDefault();hint.textContent='줄바꿈 없이 한 줄로 입력해 주세요.';
  };
  input.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();commit()}
  };
  form.onsubmit=e=>{e.preventDefault();commit()};
  select(coat);
}
