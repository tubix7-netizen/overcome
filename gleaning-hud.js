import {quiet,replayClass} from './quiet-dom.js';
import {gleaned,nextRichSheaf} from './gleaning.js';

// Two small instruments: how full the arms are, and one button that puts the
// best new finds on. Both are built once and only repainted when they change.
const sheafMark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c-1-5-3-9-6-13M12 22c1-5 3-9 6-13M12 22V8"/><path class="ear" d="M12 1.5c2 2 2 4.500 0 6.500-2-2-2-4.500 0-6.500ZM4 3.500c2.700.6 3.900 2.600 3.500 5.300C4.900 8.200 3.700 6.200 4 3.500ZM20 3.500c-2.700.6-3.900 2.600-3.500 5.300 2.600-.6 3.800-2.600 3.500-5.300Z"/><path class="band" d="M8.500 15.500h7"/></svg>';
const make=(tag,cls,parent)=>{const n=document.createElement(tag);n.className=cls;parent?.append(n);return n};
const percent=n=>(n>=0?'▲':'▼')+Math.max(1,Math.round(Math.abs(n)*100))+'%';
// Below half a percent the change cannot be felt, so it is not mentioned.
export const upgradeWords=u=>[['공격',u.offense],['생존',u.guard]].filter(([,n])=>Math.abs(n)>=.005).map(([k,n])=>k+' '+percent(n)).join(' · ')||'새 능력';

export function createGleaningHud(hud,{icon,wear,open,skills}){
  const meter=make('div','sheaf-meter',hud.querySelector('.navigation')||hud);
  meter.setAttribute('role','meter');meter.setAttribute('aria-label','곡식 단');meter.setAttribute('aria-valuemin','0');
  meter.innerHTML=sheafMark;meter.hidden=true;
  const bar=make('span','sheaf-bar',meter),fill=make('i','',bar),count=quiet(make('b','',meter));
  const chip=make('div','wear-chip',hud);chip.hidden=true;
  const main=make('button','wear-now',chip);main.type='button';main.dataset.sfx='none';
  const icons=make('span','wear-icons',main),copy=make('span','wear-copy',main);
  const title=make('strong','',copy),gain=make('small','',copy);
  const more=make('button','wear-more',chip);more.type='button';more.textContent='비교';more.setAttribute('aria-label','가방에서 비교하기');
  main.addEventListener('click',e=>{e.stopPropagation();wear()});
  more.addEventListener('click',e=>{e.stopPropagation();open()});
  let seen='',shown='';
  return {
    meter,chip,
    glean(run,visible){
      if(meter.hidden===visible)meter.hidden=!visible;
      if(!visible)return;
      const g=gleaned(run),rich=nextRichSheaf(g.sheaves),grade=rich.in===1?rich.grade:'';
      const key=g.ears+'/'+g.sheaves;
      if(key===seen)return;
      const grew=seen!=='';seen=key;
      fill.style.transform='scaleX('+g.ears/g.size+')';
      count.textContent=g.ears+'/'+g.size;
      meter.dataset.grade=grade;
      meter.setAttribute('aria-valuemax',String(g.size));meter.setAttribute('aria-valuenow',String(g.ears));
      meter.title='곡식 단 '+g.ears+' / '+g.size+(grade?' · 다음 단은 '+(grade==='epic'?'영웅':'희귀')+' 이상':'');
      if(grew)replayClass(meter,'grew');
    },
    offer(upgrades){
      const items=upgrades?.items||[],key=items.map(i=>i.id).join();
      if(key===shown)return;
      shown=key;chip.hidden=!items.length;
      if(!items.length)return;
      icons.replaceChildren(...items.slice(0,3).map(icon));
      chip.dataset.rar=items.map(i=>i.rar).sort((a,b)=>rank(b)-rank(a))[0];
      title.textContent=items.length>1?'새 장비 '+items.length+'개 착용':items[0].name+' 착용';
      const tag=items.map(i=>skills?.(i)).filter(Boolean)[0];
      gain.textContent=upgradeWords(upgrades)+(tag?' · '+tag:'');
      main.setAttribute('aria-label',title.textContent+' · '+gain.textContent);
      main.title='F · '+items.map(i=>i.name).join(', ');
    }
  };
}
const order=['common','rare','epic','set','legend','transcend','origin'];
const rank=r=>order.indexOf(r);
