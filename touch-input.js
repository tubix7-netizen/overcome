import {isJamo,peelJamo,typeJamo,unfinished} from './hangul.js';
import {scenePoint} from './landscape.js';

// The phone's own keyboard, wheel and list ignore the game's turned screen.
// These are drawn inside the game, so they always face the player.
const make=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
const key=(cls,text,act)=>{const b=make('button',cls,text);b.type='button';b.onclick=act;return b};
const isText=el=>el?.tagName==='INPUT'&&['text','search'].includes(el.type)&&!el.disabled;
const handheld=()=>!!globalThis.matchMedia?.('(pointer:coarse)').matches;
let sheet=null;
export const touchSheetOpen=()=>!!sheet;
export function closeTouchSheet(){sheet?.close()}
function open(cls,label,done){
  closeTouchSheet();
  const veil=make('div','touch-veil'),box=make('section',cls);
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',label);
  veil.append(box);
  const mine={veil,box,key:null,close(){
    if(sheet!==mine)return;
    sheet=null;document.removeEventListener('keydown',listen,true);veil.remove();done?.();
  }};
  // The desk's own keys must not also walk the pilgrim or close the panel below.
  const listen=e=>{
    if(!veil.isConnected){mine.close();return}
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();mine.close();return}
    if(mine.key?.(e)){e.preventDefault();e.stopImmediatePropagation()}
  };
  veil.addEventListener('click',e=>{if(e.target===veil)mine.close()});
  document.addEventListener('keydown',listen,true);
  document.getElementById('game').append(veil);
  sheet=mine;return mine;
}

// A drop-in for a native list: same value and onchange, but its list opens in the game.
export function gamePick(cls,label,options,value,change){
  const b=key(cls+' game-pick','',()=>{
    const s=open('touch-list',label);
    s.box.append(make('h3','',label));
    const rows=make('div','touch-options');s.box.append(rows);
    let focus;
    for(const [k,text] of Object.entries(options)){
      const row=key('touch-option',text,()=>{
        s.close();
        if(k===b.value)return;
        b.value=k;b.onchange?.();
      });
      row.setAttribute('aria-pressed',String(k===b.value));
      if(k===b.value)focus=row;
      rows.append(row);
    }
    focus?.focus({preventScroll:true});focus?.scrollIntoView?.({block:'nearest'});
  });
  let current;const first=Object.keys(options)[0];
  Object.defineProperty(b,'value',{get:()=>current,set(next){
    current=String(next);b.textContent=options[current]??'';
    b.dataset.value=current;b.dataset.base=current===first?'yes':'';b.setAttribute('aria-label',label+' · '+b.textContent);
  }});
  b.setAttribute('aria-haspopup','dialog');
  b.value=value;
  if(change)b.onchange=()=>change(b.value);
  return b;
}

const pages={
  ko:['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'],
  koShift:['ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'],
  en:['qwertyuiop','asdfghjkl','zxcvbnm'],
  enShift:['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'],
  num:['1234567890','-+/·:!?%~','.,()&\'"']
};
let language='ko';
export function openKeyboard(field){
  if(sheet?.field===field)return;
  field.readOnly=true;field.inputMode='none';
  const title=field.getAttribute('aria-label')||field.labels?.[0]?.firstChild?.textContent||field.placeholder||'글자 쓰기';
  const fire=type=>field.dispatchEvent(new Event(type,{bubbles:type!=='blur'}));
  const s=open('touch-board',title,()=>{
    clearInterval(repeat);fire('compositionend');fire('change');
    if(document.activeElement===field)field.blur();else fire('blur');
  });
  s.field=field;
  const strip=make('div','touch-strip'),line=make('b','touch-line'),hint=make('small','touch-hint'),keys=make('div','touch-keys');
  strip.append(make('span','touch-title',title),line,hint);line.setAttribute('aria-live','polite');
  s.box.append(strip,keys);
  let shift=false,number=false,live=false,repeat;
  function write(text){
    if(field.maxLength>0&&[...text].length>field.maxLength&&text.length>field.value.length)return false;
    field.value=text;
    // A lone consonant is a letter on its way, not a mistake.
    fire(unfinished(text)?'compositionstart':'compositionend');fire('input');
    show();return true;
  }
  function show(){
    line.textContent=field.value;line.dataset.empty=field.value?'':field.placeholder||'';
    const help=field.getAttribute('aria-describedby');
    hint.textContent=help?document.getElementById(help)?.textContent||'':field.maxLength>0?field.value.length+' / '+field.maxLength:'';
    hint.dataset.wrong=field.getAttribute('aria-invalid')==='true'?'yes':'';
  }
  function put(c){
    if(isJamo(c)){
      const next=live?typeJamo(field.value,c):field.value+c;
      if(write(next))live=true;
    }else{write(field.value+c);live=false}
    if(shift){shift=false;draw()}
  }
  function back(){
    if(!field.value)return;
    write(live?peelJamo(field.value):field.value.slice(0,-1));
    if(!unfinished(field.value)&&!/[가-힣]$/.test(field.value))live=false;
  }
  // Answer the finger as it lands; waiting for click loses fast alternate thumbs.
  function cap(cls,text,act,held){
    const b=make('button','touch-key '+cls,text);b.type='button';
    b.onpointerdown=e=>{
      if(e.pointerType==='mouse'&&e.button)return;
      e.preventDefault();b.classList.add('down');act();
      if(held){clearInterval(repeat);const from=Date.now();repeat=setInterval(()=>{if(Date.now()-from>380)act()},70)}
    };
    b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{b.classList.remove('down');if(held)clearInterval(repeat)};
    b.onclick=e=>{if(e.detail===0)act()};
    return b;
  }
  function draw(){
    const page=number?pages.num:pages[language+(shift?'Shift':'')];
    const rows=page.map(letters=>{const row=make('div','touch-row');for(const c of letters)row.append(cap('',c,()=>put(c)));return row});
    if(!number){const up=cap('wide',language==='ko'?'쌍자음':'대문자',()=>{shift=!shift;draw()});up.setAttribute('aria-pressed',String(shift));rows[2].prepend(up)}
    const erase=cap('wide','지우기',back,true);rows[2].append(erase);
    const foot=make('div','touch-row');
    // Closing on the way down would let the same finger press what lies beneath.
    foot.append(cap('wide',number?'글자':'123',()=>{number=!number;shift=false;draw()}),
      cap('wide',language==='ko'?'영문':'한글',()=>{language=language==='ko'?'en':'ko';number=shift=live=false;draw()}),
      cap('space','띄어쓰기',()=>put(' ')),key('touch-key done','확인',()=>s.close()));
    rows.push(foot);keys.replaceChildren(...rows);
  }
  s.key=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return false;
    if(e.key==='Enter')s.close();
    else if(e.key==='Backspace')back();
    else if(e.key?.length===1)put(e.key);
    else return false;
    return true;
  };
  draw();show();
}
export function quietField(field){
  if(handheld()){field.readOnly=true;field.inputMode='none'}
  return field;
}

// Sliders follow the finger along the game's own sideways axis.
function slide(stage,turned,e,field){
  const box=stage.getBoundingClientRect(),r=field.getBoundingClientRect();
  const at=scenePoint(box,e.clientX,e.clientY,turned()).x;
  const a=scenePoint(box,r.left,r.top,turned()).x,b=scenePoint(box,r.right,r.bottom,turned()).x;
  const left=Math.min(a,b)+9,width=Math.max(1,Math.abs(b-a)-18);
  const min=+field.min||0,max=field.max===''?100:+field.max,step=+field.step||1;
  const raw=min+Math.max(0,Math.min(1,(at-left)/width))*(max-min);
  const next=String(Math.min(max,min+Math.round((raw-min)/step)*step));
  if(next===field.value)return;
  field.value=next;field.dispatchEvent(new Event('input',{bubbles:true}));
}
export function installTouchInput(stage,turned){
  let held=null;
  const range=el=>el?.tagName==='INPUT'&&el.type==='range'&&!el.disabled;
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse')return;
    if(isText(e.target)){e.target.readOnly=true;e.target.inputMode='none'}
    if(range(e.target)&&!held){held={id:e.pointerId,field:e.target};slide(stage,turned,e,e.target)}
  },true);
  // The default action of a touch here is the phone's keyboard or its own thumb.
  stage.addEventListener('touchstart',e=>{if((isText(e.target)||range(e.target))&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
  stage.addEventListener('pointerup',e=>{
    if(e.pointerType!=='mouse'&&isText(e.target)&&!e.target.closest('.touch-veil'))openKeyboard(e.target);
  },true);
  window.addEventListener('pointermove',e=>{if(held?.id===e.pointerId)slide(stage,turned,e,held.field)},true);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
    if(held?.id!==e.pointerId)return;
    const {field}=held;held=null;field.dispatchEvent(new Event('change',{bubbles:true}));
  },true);
  // Labels and code can also focus a field.
  stage.addEventListener('focusin',e=>{if(isText(e.target)&&(e.target.readOnly||handheld()))openKeyboard(e.target)});
}
