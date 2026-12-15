import {sanctuaryGift,sanctuaryOffers,sanctuaryTime,sanctuaryTotal} from './sanctuary-run.js';
import {landmark} from './travel.js';
import {blessingIcon} from './blessing-art.js';
import {CAMPAIGN} from './campaign.js';
import {bellRoles,bellOffers,bellResult,bellCourse} from './bell-trial.js';
import {covenantGear} from './covenant-gear.js';
import {secretChoices} from './secrets.js';
import {secretPicture,commandFor} from './secret-menu.js';
import {gearIcon} from './reward-icons.js';
import {gearSlotNames} from './equipment.js';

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
const names=['첫째 종','둘째 종','마지막 종'];
const moves={charge:'모아치기 Ⅱ+ 적중',attack:'공격',hurt:'피격',dash:'대시',first:'첫째 기술',second:'둘째 기술'};
const sequence=(gear,weapon)=>gear.sequence.map(action=>weapon==='scales'?moves[action].replace('기술','주문'):moves[action]).join(' → ');
const score=result=>'★ '+result.stars+'/9 · '+result.seconds+'초';
const target=limit=>limit?'피격 '+limit+'회 이하':'무피격';
function stars(n){
  const medal=node('b','bell-stars','★'.repeat(n)+'☆'.repeat(3-n));
  medal.setAttribute('role','img');medal.setAttribute('aria-label','별 '+n+'개');
  return medal;
}
export function bellLobby(root,board,churchNames,insignia,select){
  const route=node('div','bell-route');
  for(const [i,stage] of bellCourse(board.date).entries()){
    const room=node('span','',churchNames[stage.church]+(i===2?' · 보스':''));
    room.prepend(insignia('bell'));room.append(node('small','',target(stage.limit)));route.append(room);
  }
  const row=node('div','bell-roles'),note=node('div','bell-loadout');
  note.setAttribute('aria-live','polite');
  for(const [weapon,[title,secret,id]] of Object.entries(bellRoles)){
    const index=secretChoices(weapon).findIndex(item=>item.id===secret);
    const btn=button('bell-role',()=>{
      select(weapon);
      for(const item of row.children)item.setAttribute('aria-pressed',String(item===btn));
      const gear=covenantGear[id],desc=node('div','bell-hint'),power=node('div','bell-hint');
      desc.append(node('strong','',secretChoices(weapon)[index].name),node('span','',commandFor({weapon,secret})));
      power.append(node('strong','',gear.name),node('span','',sequence(gear,weapon)));
      note.replaceChildren(desc,art(id,weapon),power);
    });
    btn.dataset.calling=weapon;
    btn.append(secretPicture(weapon,index),node('strong','',title),node('small','',board.best[weapon]?score(board.best[weapon]):'기록 없음'));
    row.append(btn);
  }
  root.append(route,row,note);
  row.firstChild.click();
}
export function bellDraft(root,run,choose,churchNames={}){
  const result=run.clears.at(-1),next=run.route[run.clears.length];
  const banner=node('div','bell-banner bell-summary');
  const stage=node('span','',names[run.clears.length-1]);
  stage.append(stars(result.stars));
  const nextName=churchNames[next.church]||names[run.clears.length];
  banner.append(stage,node('span','',result.seconds+'초 · 종 '+result.rings+'회 · 피격 '+result.wounds+'회'),
    node('span','bell-next',(next.kind==='boss'?'보스 ':'다음 ')+nextName+' · 생명 '+run.hp+'/180'));
  root.append(banner);
  const deck=node('div','bell-draft');
  for(const id of bellOffers(run)){
    const gear=covenantGear[id],card=button('bell-choice',()=>choose(id));
    card.dataset.bellGear=id;
    const title=node('div','bell-gear');
    title.append(art(id,run.weapon),node('strong','',gear.name),
      node('small','',gearSlotNames[gear.slot]+' · 재발동 '+gear.cooldown+'초'));
    card.append(title,node('span','bell-order',sequence(gear,run.weapon)),node('small','bell-payoff',gear.result),
      node('b','','장착하고 출발'));
    deck.append(card);
  }
  root.append(deck);
}
export function bellReport(root,run,won,record,churchNames,{stage,elapsed=0,best}={}){
  // A voluntary stop happens on a cleared floor, before entering the next room.
  const stopped=!won&&stage?.finished;
  const summary=won?score(bellResult(run)):'돌파 '+run.clears.length+'/3  ·  ★ '+bellResult(run).stars+'/9';
  const line=node('div','bell-banner',bellRoles[run.weapon][0]+'　·　'+summary);
  if(record)line.append(node('span','bell-best','✦ 오늘 최고 기록'));
  else if(best)line.append(node('span','bell-best','오늘 최고 '+score(best)));
  const stages=node('div','bell-report');
  for(const [i,room] of run.route.entries()){
    const card=node('article',''),clear=run.clears[i];
    card.append(node('strong','',churchNames[room.church]+(room.kind==='boss'?' · 보스':'')));
    if(clear){
      card.append(stars(clear.stars),node('span','',clear.seconds+'초 · 종 '+clear.rings+'회'),
        node('small',clear.wounds<=clear.limit?'met':'miss','피격 '+clear.wounds+'회 / 목표 '+target(clear.limit)));
    }else if(!stopped&&i===run.clears.length){
      card.classList.add('bell-lost');card.append(node('b','','도전 실패'));
      if(stage)card.append(node('span','',Math.ceil(elapsed)+'초 · 종 '+stage.rings+'회'),
        node('small','','피격 '+stage.wounds+'회 / 목표 '+target(room.limit)));
    }else{
      card.classList.add('bell-pending');
      card.append(node('span','','미도전'),node('small','','목표 '+target(room.limit)));
    }
    stages.append(card);
  }
  const tip=won?'완주 기록은 별이 많을수록, 같은 별이면 시간이 짧을수록 높아요.':
    stopped?'장비 선택에서 도전을 마쳤어요. 세 전장을 모두 돌파하면 기록이 남습니다.':
    '종을 울리면 주변의 탄이 사라지고 생명 24와 마나 25를 회복해요.';
  root.append(line,stages,node('p','bell-rule',tip));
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

export function trialTabs(title,rush,open,caption){
  const group=node('span','trial-tabs');
  for(const [id,label] of [['daily','세 종의 시련'],['sanctuaries','일곱 성소']]){
    const active=(id==='sanctuaries')===rush;
    const tab=button('trial-tab',()=>{if(!active)open(!rush)});
    tab.dataset.course=id;tab.textContent=label;
    tab.setAttribute('aria-pressed',String(active));group.append(tab);
  }
  title.replaceChildren(group,node('small','bell-date',caption));
}
export function sanctuaryLobby(root,board,select,initial){
  const row=node('div','bell-roles'),secrets=node('div','rush-secrets');
  secrets.setAttribute('aria-label','비전 선택');
  const press=(group,chosen)=>{
    for(const item of group.children)item.setAttribute('aria-pressed',String(item===chosen));
  };
  for(const [weapon,[title,standard]] of Object.entries(bellRoles)){
    const best=board[weapon],choices=secretChoices(weapon);
    const preferred=best?.secret||standard;
    const role=button('bell-role',()=>{
      press(row,role);
      secrets.replaceChildren();
      for(const [index,{id,name}] of choices.entries()){
        const card=button('rush-secret',()=>{
          select(weapon,id);press(secrets,card);
          role.firstChild.replaceWith(secretPicture(weapon,index));
        });
        card.dataset.secret=id;
        card.append(node('strong','',name),node('small','',commandFor({weapon,secret:id})));
        if(id===best?.secret)card.classList.add('rush-fastest');
        secrets.append(card);
      }
      secrets.querySelector('[data-secret="'+preferred+'"]').click();
    });
    role.dataset.calling=weapon;
    role.append(secretPicture(weapon,choices.findIndex(c=>c.id===preferred)),node('strong','',title),
      node('small','',best?'최고 '+sanctuaryTime(best.ms):'기록 없음'));
    row.append(role);
  }
  root.append(row,secrets);
  (row.querySelector('[data-calling="'+initial+'"]')||row.firstChild).click();
}
function sanctuaryRoute(run,failed=false){
  const track=node('div','rush-track');
  for(const [index,{church}] of run.route.entries()){
    const result=run.clears[index],next=index===run.clears.length;
    const step=node('span',result?'cleared':next?failed?'lost':'next':'pending');
    step.append(landmark(church),node('strong','',CAMPAIGN[church].name),
      node('small','',result?sanctuaryTime(result.ms):next?failed?'실패':'다음':(index+1)+'관'));
    if(result&&!result.wounds)step.classList.add('flawless');
    track.append(step);
  }
  return track;
}
export function sanctuaryDraft(root,run,choose){
  const cards=node('div','rush-pair');
  for(const gift of sanctuaryOffers(run)){
    const card=button('bell-choice',()=>choose(gift.id));
    card.dataset.blessing=gift.id;
    card.append(blessingIcon(gift.id),node('strong','',gift.label),node('span','',gift.effect),node('b','','축복 받고 출발'));
    cards.append(card);
  }
  root.append(sanctuaryRoute(run),cards);
}
export function sanctuaryReport(root,run,stage,elapsed,best,stored){
  const won=run.clears.length===run.route.length,failed=!won&&!stage.finished;
  const score=sanctuaryTotal(run),name=secretChoices(run.weapon).find(c=>c.id===run.secret).name;
  const time=score.ms+(failed?elapsed*1000:0),hits=score.wounds+(failed?stage.wounds:0);
  const line=node('div','bell-banner bell-summary');
  line.append(node('span','',bellRoles[run.weapon][0]+' · '+name),
    node('span','',sanctuaryTime(time)+' · 피격 '+hits+'회 · 무피격 돌파 '+score.perfect+'곳'));
  if(stored||best)line.append(node('span','bell-next',stored?'직업 최고 기록 갱신':'직업 최고 '+sanctuaryTime(best.ms)));
  const tip=won?'완주 시간이 같으면 피격이 적은 기록이 남습니다.':failed?
    '공격을 맞혀 종을 채우세요. 종을 울리면 가까운 탄이 사라지고 생명이 24 회복됩니다.':
    '축복 선택에서 도전을 마쳤습니다. 일곱 성소를 모두 돌파하면 기록이 남습니다.';
  root.append(line,sanctuaryRoute(run,failed),node('p','bell-rule',tip));
}
export function showBlessings(root,run,hero){
  const cards=root.querySelector('.worn-gear');
  for(const id of run.blessings){
    const gift=sanctuaryGift(id),card=node('article','worn-item'),bar=node('header',''),info=node('div','worn-info');
    const used=id==='second_life'&&hero.secondLifeUsed;
    info.append(node('small','worn-grade',used?'성소의 축복 · 사용함':'성소의 축복'),node('h3','',gift.label));
    bar.append(blessingIcon(id),info);
    card.append(bar,node('p','',gift.effect));cards.append(card);
  }
}
