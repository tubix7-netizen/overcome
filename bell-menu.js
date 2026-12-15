import {bellRoles,bellOffers,bellResult,bellCourse} from './bell-trial.js';
import {covenantGear} from './covenant-gear.js';
import {secretChoices} from './secrets.js';
import {secretPicture,commandFor} from './secret-menu.js';
import {gearIcon} from './reward-icons.js';

function node(tag,cls,text=''){
  const el=document.createElement(tag);
  el.className=cls;el.textContent=text;
  return el;
}
function button(cls,action){
  const el=node('button',cls);
  el.type='button';el.onclick=action;return el;
}
function art(id,weapon){
  const {slot,rar}=covenantGear[id];
  return gearIcon(slot,weapon,{unique:id,slot,rar,motifWeapon:weapon});
}
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const names=['첫째 종','둘째 종','마지막 종'];
const moves={charge:'모아치기 Ⅱ 이상 적중',attack:'공격',hurt:'피격',dash:'대시',first:'첫째 기술',second:'둘째 기술'};
const sequence=gear=>gear.sequence.map(action=>moves[action]).join(' → ');
const score=result=>'★ '+result.stars+'/9 · '+result.seconds+'초';
export function bellLobby(root,board,churchNames,insignia,select){
  const route=node('div','bell-route');
  for(const [i,stage] of bellCourse(board.date).entries()){
    const room=node('span','',churchNames[stage.church]+(i===2?' · 보스':''));
    room.prepend(insignia('bell'));route.append(room);
  }
  const row=node('div','bell-roles'),note=node('div','bell-loadout');
  for(const [weapon,[title,secret,id]] of Object.entries(bellRoles)){
    const index=secretChoices(weapon).findIndex(item=>item.id===secret);
    const btn=button('bell-role',()=>{
      select(weapon);
      for(const item of row.children)item.setAttribute('aria-pressed',String(item===btn));
      const gear=covenantGear[id],desc=node('div','bell-hint'),power=node('div','bell-hint');
      desc.append(node('strong','',secretChoices(weapon)[index].name),node('span','',commandFor({weapon,secret})));
      power.append(node('strong','',gear.name),node('span','',sequence(gear)));
      note.replaceChildren(desc,art(id,weapon),power);
    });
    btn.dataset.calling=weapon;
    btn.append(secretPicture(weapon,index),node('strong','',title),node('small','',board.best[weapon]?score(board.best[weapon]):'기록 없음'));
    row.append(btn);
  }
  root.append(route,row,note);
  row.firstChild.click();
}
export function bellDraft(root,run,choose){
  const result=run.clears.at(-1);
  root.append(node('div','bell-banner',names[run.clears.length-1]+'  '+stars(result.stars)+'　·　'+result.seconds+'초　·　다음 전장 생명 '+run.hp+'/180'));
  const deck=node('div','bell-draft');
  for(const id of bellOffers(run)){
    const gear=covenantGear[id],card=button('bell-choice',()=>choose(id));
    card.dataset.bellGear=id;
    card.append(art(id,run.weapon),node('strong','',gear.name),node('span','',sequence(gear)),node('small','',gear.result),node('b','','장착하고 출발'));
    deck.append(card);
  }
  root.append(deck);
}
export function bellReport(root,run,won,record,churchNames){
  const line=node('div','bell-banner',bellRoles[run.weapon][0]+'　·　'+(won?score(bellResult(run)):'돌파 '+run.clears.length+'/3　·　★ '+bellResult(run).stars+'/9')+(record?'　✦ 오늘 최고 기록':''));
  const stages=node('div','bell-report');
  for(const [i,room] of run.route.entries()){
    const card=node('article',''),clear=run.clears[i];
    card.append(node('strong','',churchNames[room.church]),node('b','',stars(clear?.stars||0)));
    if(clear){
      card.append(node('span','',clear.seconds+'초 · 종 '+clear.rings+'회'),node('small','', '피격 '+clear.wounds+'회 / 목표 '+clear.limit+'회 이하'));
    }else card.append(node('span','',i===run.clears.length?'도전 종료':'미도전'));
    stages.append(card);
  }
  root.append(line,stages,node('p','bell-rule',won?'완주 기록은 별이 많을수록, 같은 별이면 시간이 짧을수록 높아요.':'종을 울리면 주변의 탄이 사라지고 생명 24와 마나 25를 회복해요.'));
}
export function bellControl(button,key,stage,insignia,time){
  if(button.dataset.potion!=='bell'){
    button.dataset.potion='bell';
    button.dataset.active='';
    button.replaceChildren(insignia('bell'),key);
  }
  const waiting=Math.max(0,Math.ceil(stage.readyAt-time)),ready=stage.meter===100&&!waiting;
  button.disabled=!ready;
  const caption=ready?'울리기':stage.meter===100?waiting+'초':stage.meter+'%';
  if(button.dataset.count!==caption){
    button.dataset.count=caption;
    button.style.setProperty('--bell',stage.meter+'%');
    button.setAttribute('aria-label',ready?'종 울리기':stage.meter===100?'종 재사용까지 '+caption:'종 충전 '+caption);
    button.title='종 울리기 · 주변 충격파와 탄 제거 · 생명 24, 마나 25 회복';
  }
}
