// Training-room measurements only. The caller owns the timer and any records.
import {secretChoices} from './secrets.js';
import {secretPicture} from './secret-menu.js';

const callings={sword:'검사',greatsword:'전사',bow:'궁수',scales:'마법사',wand:'소환술사'};
const sources=[
  ['normal','기본 공격','#9bbef5'],['charge','모아치기','#ffce7f'],
  ['skill','기술','#76edce'],['summon','소환수','#c5a2ff'],
  ['gear','장비','#ffa78f'],['other','기타','#b1bdcc']
];
const number=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1});
const dps=record=>number.format(record.total/record.seconds);
const calling=record=>callings[record.weapon]+' · '+record.secret;
function el(tag,cls,text){
  const part=document.createElement(tag);
  if(cls)part.className=cls;
  if(text!==undefined)part.textContent=text;
  return part;
}
function targetButton(count,start,previous,score){
  const button=el('button','score-target');
  button.type='button';button.dataset.targets=String(count);
  button.onclick=()=>start(count);
  const name='표적 '+count+'마리';
  const repeat=score?.targets===count;
  if(score){
    button.textContent=name+(repeat?' 다시 측정':' 측정');
    if(repeat)button.classList.add('score-repeat');
    return button;
  }
  const badge=el('span','score-badge');
  badge.setAttribute('aria-hidden','true');
  for(let i=0;i<count;i++)badge.append(el('i'));
  button.append(badge,el('strong','',name),
    el('span','score-sub',count===1?'한 대상에 집중':'여러 대상을 동시에'));
  if(previous)button.append(el('span','score-last','직전 초당 '+dps(previous)));
  button.append(el('span','score-go','측정 시작'));
  return button;
}
function breakdown(score){
  const chart=el('section','score-chart');
  if(score.total>=100000)chart.style.setProperty('--score-value','6em');
  chart.append(el('h3','','피해 구성'));
  for(const [key,name,color] of sources){
    const value=score.damage[key],part=score.total>0?value/score.total:0;
    const row=el('div','score-source'),track=el('span','score-track');
    const bar=el('i');
    bar.style.width=part*100+'%';bar.style.backgroundColor=color;
    track.setAttribute('aria-hidden','true');track.append(bar);
    row.append(el('span','',name),track,el('span','score-value',number.format(value)),el('small','',number.format(part*100)+'%'));
    chart.append(row);
  }
  return chart;
}
function summary(score,last){
  const view=el('section','score-summary');
  view.append(el('h3','',calling(score)));
  const rate=el('div','score-rate','초당 피해');
  if(dps(score).length>=9)rate.classList.add('score-large');
  rate.append(el('b','',dps(score)));
  if(last){
    const compare=el('div','score-diff','직전 '+dps(last));
    const delta=score.total/score.seconds-last.total/last.seconds;
    const change=last.total?number.format(delta*100*last.seconds/last.total)+'%':number.format(delta);
    const tag=el('strong',delta<0?'score-drop':'',delta===0?'동일':(delta>0?'+':'')+change);
    compare.append(tag);
    view.append(rate,compare,el('small','score-former','직전 조합 · '+calling(last)));
  }else view.append(rate,el('div','score-diff','이 표적 수의 첫 기록입니다.'));
  const stats=el('dl','score-stats');
  if(score.total>=100000)stats.classList.add('score-large');
  for(const [title,value] of [['총 피해',score.total],[score.total>=100000?'최대':'최대 한 방',score.peak],['적중',score.hits],['치명타',score.critical]]){
    stats.append(el('dt','',title),el('dd','',number.format(value)));
  }
  view.append(stats);
  return view;
}
export function showLabScore(root,{weapon,secret,previous={},score,start}){
  const screen=el('div','score-layout');
  if(score){
    screen.classList.add('score-result');
    const footer=el('div','score-actions');
    footer.append(el('span','','표적 '+score.targets+'마리 · '+score.seconds+'초'));
    for(const count of [1,3])footer.append(targetButton(count,start,null,score));
    screen.append(summary(score,previous[score.targets]),breakdown(score),footer);
  }else{
    const intro=el('section','score-intro');
    const index=secretChoices(weapon).findIndex(choice=>choice.name===secret);
    if(index>=0)intro.append(secretPicture(weapon,index));
    intro.append(el('h3','',calling({weapon,secret})),el('b','','첫 적중부터 20초'),
      el('span','','고정 표적 · 마나 무제한'),el('small','','일시정지 중에는 측정도 멈춥니다.'));
    screen.append(intro);
    for(const count of [1,3])screen.append(targetButton(count,start,previous[count]));
  }
  root.replaceChildren(screen);
}
