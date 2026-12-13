import {rareSites} from './rare-sites.js';
import {fruits,vaultChoices,resonance,echoCard} from './rare-gifts.js';
import {uniqueGear} from './unique-gear.js';
import {gearSlotNames} from './equipment.js';
import {gearIcon} from './reward-icons.js';
import {hasSpells,spellLabel} from './spellbook.js';

const make=(tag,cls,text)=>{
  const el=document.createElement(tag);
  el.className=cls;if(text)el.textContent=text;
  return el;
};
const control=(cls,text,fn)=>{
  const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;
};
const notes=['낮음','가운데','높음'];
const phases=['북','동','남','서'];
function starDial(){
  const sky=make('span','rp-sky');
  sky.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" fill="none" stroke="currentColor"/><path d="M50 15 55 45 84 50 55 55 50 84 45 55 16 50 45 45Z" fill="currentColor" opacity=".42"/><path d="M50 6 54 16 65 20 54 24 50 34 46 24 35 20 46 16Z" fill="#ffe4a6"/><path d="M50 37 56 50 50 63 44 50Z" fill="#e6fbff"/><circle cx="50" cy="50" r="28" stroke="#ccc491" stroke-dasharray="1 5" stroke-width="3" fill="none"/></svg>';
  return sky;
}
function fruitArt(fruit){
  const jewel=make('span','rp-fruit');
  jewel.style.setProperty('--fruit',fruit.tint);
  jewel.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M51 32Q49 8 82 10Q81 35 51 32" fill="#6fbb82" stroke="#ffe39d" stroke-width="2"/><path d="M52 31 74 16" stroke="#ffe39d" stroke-width="2"/><path fill="#592834" stroke="#ffd684" stroke-width="2" d="M38 30 32 12 44 18 51 7 55 29Q98 33 82 73Q72 98 32 88Q8 79 13 53Q13 37 38 30Z"/><ellipse fill="var(--fruit)" cx="47" cy="56" rx="32" ry="27"/><path d="M38 39Q21 42 22 56Q27 45 38 39" fill="#fff8c8"/><path d="m47 50 7 8-7 8-7-8z" stroke="#fff3cc" fill="#fff5c362"/><path d="M18 67Q46 85 78 65" fill="none" stroke="#ffdd99" stroke-width="2"/></svg>';
  return jewel;
}
export function showRarePanel(root,room,run,{turn,claim,select,action,exit}){
  const {kind}=room,site=rareSites[kind];
  const panel=make('section','rp-main');panel.style.setProperty('--tone',site.color);panel.dataset.kind=kind;
  const row=make('div','rp-stage'),intro=make('p','rp-intro'),status=make('div','rp-receipt');
  status.setAttribute('aria-live','polite');
  panel.append(intro,row,status);root.append(panel);
  if(kind==='vault'||kind==='orchard'){
    const vault=kind==='vault';
    intro.textContent=vault?'두 결정 중 한 곳의 봉인만 풀립니다. 무기는 전직한 직업에 맞춰 형태가 바뀝니다.':'열매 하나를 고르세요. 능력치는 이번 순례가 끝날 때까지 유지됩니다.';
    const cards=vault?vaultChoices(room).map(id=>({id,...uniqueGear[id]})):fruits;
    let pick;
    const choices=cards.map(card=>{
      const b=control('rp-offer','',()=>{
        select();pick=card.id;
        choices.forEach((c,i)=>c.setAttribute('aria-pressed',String(cards[i]===card)));
        status.textContent=card.name+' 선택 · '+(vault?'가방에 담고 바로 비교할 수 있습니다.':card.benefit);
        take.disabled=false;
      });
      b.setAttribute('aria-pressed','false');
      b.append(vault?gearIcon(card.slot,run.weapon,{unique:card.id,rar:'legend',slot:card.slot,motifWeapon:run.weapon}):fruitArt(card),
        make('strong','',card.name));
      if(vault)b.append(make('small','rp-type','전설 · '+gearSlotNames[card.slot]));
      b.append(make('span','rp-effect',vault?(hasSpells(run)?spellLabel(card.effect):card.effect):card.benefit));
      row.append(b);return b;
    });
    status.textContent='먼저 마음에 드는 '+(vault?'장비를':'열매를')+' 선택하세요.';
    const take=action(vault?'봉인 풀기':'열매 따기',()=>{if(pick)claim(pick)});
    take.disabled=true;
  }else{
    const sky=kind==='observatory',card=sky?null:echoCard(run,room);
    const prize=sky?'은사 선택 1회 · 다시 뽑기 +2':'정금 +8 · '+(card?(card.name||card.title||'익힌 수련')+' 강화':'다시 뽑기 +2');
    intro.textContent=sky?'관측판을 누르면 별이 시계 방향으로 돌아갑니다. 세 별을 모두 위쪽에 맞추세요.':'현을 누를 때마다 음이 한 칸씩 올라갑니다. 네 음을 각각 위에 적힌 높이에 맞추세요.';
    const take=action(sky?'별빛 받기':'울림 받기',()=>claim());
    const controls=[];
    const initial=resonance(room);
    for(const [i,value] of initial.values.entries()){
      const goal=initial.target[i];
      const b=control('rp-note','',()=>{
        const current=turn(i);
        if(current)paint(current);
      });
      const head=make('small','',sky?'북쪽 ↑':'목표 · '+notes[goal]);
      const face=sky?starDial():make('span','rp-strings');
      if(!sky)for(let k=0;k<3;k++)face.append(make('i',''));
      const name=make('strong','');
      b.append(head,face,name);row.append(b);controls.push({b,face,name,position:value});
    }
    function paint({values,target,solved}){
      let count=0;
      controls.forEach((dial,i)=>{
        const {b,face,name}=dial;
        const v=values[i],matched=v===target[i],label=sky?phases[v]+'쪽':notes[v];
        if(matched)count++;
        b.dataset.match=String(matched);b.disabled=solved;
        b.setAttribute('aria-label',(i+1)+'번째 '+(sky?'관측판':'현')+' · '+label+' · '+(matched?'일치':sky?'북쪽에 맞추기':'목표 '+notes[target[i]]));
        if(sky){
          if(dial.position%4!==v)dial.position++;
          face.style.transform='rotate('+dial.position*90+'deg)';
        }
        else Array.from(face.children).forEach((bar,k)=>bar.classList.toggle('lit',k<=v));
        name.textContent=matched?'✓ '+label:label;
      });
      take.disabled=!solved;
      status.textContent=(solved?'완성':'일치 '+count+' / '+values.length)+'　·　'+prize;
    }
    paint(initial);
  }
  action('나중에 돌아오기',exit,'secondary');
}
