import { affinities, affinityFor, resonance, chapters, classes, relics, roomTypes, prologue, encounters, difficultyNames, hasEarnedArmor, icon } from './content.js';
import { makeEngine, layouts } from './engine.js';
import { newSlot, newRun, clamp, branches, draft, roomTitle, makeRoom, encounterIndex, applyRelic, stageAvailable } from './campaign.js';

const $ = (id) => document.getElementById(id);
const arena=$('arena'), modal=$('dialog'), content=$('dialog-content');
const gameKey='overcome.v1.pilgrimage', settingsKey='overcome.v1.options';
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch {return fallback;}
}
const records=load(gameKey,{active:0,slots:[newSlot(),newSlot(),newSlot()]});
const settings=load(settingsKey,{sound:true,aim:true,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});
const getSlot=()=>records.slots[records.active];
const getRun=()=>getSlot().run;
const restorePopovers=new Set(['fight','event','route','bossTalk','promise','class','ending','fallen']);
let visibleChapter=getRun()?.chapter??0, introPage=0, dialogType='', codexTab='letters', saveWarned=false;
let toastTimer, noticeTimer, introTimer;
const rotatedScreen=matchMedia('(orientation: portrait) and (max-width: 600px), (orientation: portrait) and (any-pointer: coarse)');
let overlayExpanded=false, pendingRoom=false, roomLayout=0, walking=false, preparing=false, selectedExit=null;
const introArt=['opening-patmos','opening-lamps','opening-letter','ephesus-cartoon'];
const introDuration=[4500,5200,5600,4200];
const introCaptions=[
  '밧모섬에서 요한은 등 뒤로 나팔 같은 음성을 들었다.',
  '일곱 금 촛대 사이에서, 본 것을 기록해 일곱 교회에 보내라는 음성이 울렸다.',
  '에베소의 작은 모임에 편지가 닿았다. 이름 없는 한 성도는 이기는 자의 약속을 들었다.',
  '성도는 등불을 들어 길을 나섰다.'
];
const introImages=introArt.map(name=>{
  const artwork=new Image();
  artwork.src='assets/'+name+'.jpg';
  return artwork;
});

function storage(key, state) {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch {
    if(!saveWarned){saveWarned=true;toast('이 브라우저에서 진행 기록을 저장할 수 없습니다.');}
  }
}
function save(){storage(gameKey,records);}
function saveSettings(){storage(settingsKey,settings);}
const engine=makeEngine($('battlefield'),{won:roomClear,lost:loseRun,hud:updateCombatHUD,notice,aim:toggleAim,pause:pauseMenu,approach:exitApproach});
engine.setSettings(settings);
for(const element of document.querySelectorAll('[data-icon]')) {
  element.insertAdjacentHTML('afterbegin',icon(element.dataset.icon));
}
function toast(text) {
  $('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200);
}
function notice(text) {
  $('room-notice').textContent=text;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('room-notice').textContent='',1450);
}
function addRelic(id) {
  applyRelic(getRun(),id);
  toast(relics[id][0]+' 획득');
}
function heal(amount){const r=getRun();r.hp=Math.min(r.maxHp,r.hp+Math.round(amount*(r.relics.includes('linen')?1.10:1)));}
const fmtRef=(raw)=>raw?'요한계시록 '+raw:'';
const escape=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,action,primary=false,value='')=>`<button type="button" class="${primary?'primary':'secondary'}" data-action="${action}" data-value="${value}">${label}</button>`;
function card(title,detail,symbol,action,value='',options={}) {
  return `<button type="button" class="choice ${options.selected?'selected':''}" data-action="${action}" data-value="${value}" ${options.disabled?'disabled':''}>
    <span class="marker">${icon(symbol)}</span><span class="choice-body"><strong>${title}</strong><small>${detail}</small></span>${icon(options.disabled?'lock':'arrow')}</button>`;
}
function cards(items,grid=false){return `<div class="choice-list ${grid?'grid':''}">${items.join('')}</div>`;}
function reading(title,text,reference=''){
  return `<div class="reading"><strong>${title}</strong>${text}${reference?`<cite>${reference}</cite>`:''}</div>`;
}
function dialog(type,kicker,title,description='',body='',actions='') {
  dialogType=type;engine.setPause(true);resetJoystick();
  content.innerHTML=`<div class="dialog-kicker">${icon(type==='map'||type==='route'?'compass':type==='codex'||type==='letter'?'book':'flame')}<span>${kicker}</span></div>
    <h2 id="dialog-title">${title}</h2>${description?`<p class="dialog-description">${description}</p>`:''}${body}${actions?`<div class="dialog-actions">${actions}</div>`:''}`;
  if(!modal.open)modal.showModal();
  else modal.querySelector('.dialog-close').focus();
}
function updatePlayer() {
  const run=getRun();
  document.body.classList.toggle('starter-gear',!hasEarnedArmor(run));
  const display=run?classes[run.job]:null;
  $('player-name').textContent=!display||display===classes.pilgrim?'이름 없는 성도':display.name+' · '+display.weapon+(run.relics.includes(display.evolution)?' ✦':'');
  $('level').textContent='LV. '+(run?.level??1);
  $('health-fill').style.width=((run?.hp??100)/(run?.maxHp??100)*100)+'%';
  $('health-number').textContent=`${run?.hp??100} / ${run?.maxHp??100}`;
  $('coins').textContent='◆ '+(run?.coins??0);
}
function updateCombatHUD(info) {
  updatePlayer();
  if(engine?.isFighting()){
    $('objective').textContent=info.enemies?`${layouts[roomLayout].name} · 남은 적 ${info.enemies}`:'다음 공세를 준비하세요';
  }
  const boss=info.bosses.find(f=>f.name==='니골라')??info.bosses[0];
  $('boss-vitality').hidden=!boss;
  if(boss){
    $('boss-name').textContent=boss.name+(boss.enraged?' · 분노':'');
    $('boss-fill').style.width=(boss.hp/boss.max*100)+'%';
  }
  $('touch-dash').style.opacity=info.dash<1?.55:1;
  $('touch-attack').style.setProperty('--charge',info.charge);
}
function isAvailable(index) {
  return stageAvailable(getRun(),index);
}
function mapList(inside=false) {
  const run=getRun(), route=inside?chapters.filter((_,i)=>i<7||isAvailable(i)):chapters.slice(0,7);
  return route.map((chapter,index)=>{
    const done=run?.clears.includes(index)??false, available=isAvailable(index), sel=index===visibleChapter;
    const state=done?'정화 완료':available?'입장 가능':'';
    return `<button type="button" class="church ${sel?'current':''} ${done?'done':''}" data-action="chooseChurch" data-value="${index}" ${sel?'aria-current="true"':''} aria-label="${chapter.name} · ${done?'정화 완료':available?'입장 가능':'잠김'}">
      <span class="church-mark">${icon(chapter.symbol)}</span>
      <span class="church-text"><strong>${inside?`<span class="stage-index">${index+1}</span>`:''}${index===7?'내면':chapter.name}</strong><small>${index===9?'최종 스테이지 · ':''}${chapter.subtitle}</small></span>
      <span class="church-state">${state}${icon(done?'check':available?'arrow':'lock')}</span>
    </button>`;
  }).join('');
}
function syncAim() {
  for(const b of document.querySelectorAll('[data-action="aim"]')){
    b.classList.toggle('on',settings.aim);b.setAttribute('aria-pressed',String(settings.aim));
  }
}
function refresh() {
  const run=getRun(), chapter=chapters[visibleChapter];
  $('chapter-index').textContent=visibleChapter<7?`제 ${visibleChapter+1} 교회`:'마지막 순례';
  $('chapter-name').textContent=chapter.name;
  $('chapter-subtitle').textContent=chapter.subtitle;
  $('chapter-reference').textContent=fmtRef(chapter.ref);
  $('arena-art').style.setProperty('--scene',`url('assets/${chapter.scene}.jpg')`);
  engine.setScene(chapter.scene==='ephesus'?'ephesus-cartoon':chapter.scene);
  $('arena-art').style.filter=visibleChapter===4?'brightness(.71) saturate(.72) hue-rotate(10deg)':visibleChapter===5?'brightness(.91) saturate(.81) hue-rotate(19deg)':visibleChapter===6?'brightness(.83) saturate(.72) hue-rotate(-22deg)':'';
  $('verse').textContent=chapter.verse;
  $('verse-ref').innerHTML=(fmtRef(chapter.vref)||'순례 기록')+icon('arrow');
  $('verse-card').setAttribute('aria-label',chapter.name+'에 보낸 편지 읽기');
  $('difficulty').innerHTML=`<i></i> ${difficultyNames[getSlot().difficulty]} 난이도`;
  $('church-list').innerHTML=mapList();
  const cleared=run?.clears.filter(n=>n<7).length??0;
  $('cleared').textContent=cleared;$('progress-fill').style.width=(cleared/7*100)+'%';
  $('map-foot-text').textContent=cleared===7?'일곱 교회 정화 완료 · 마지막 순례가 열렸습니다':cleared>0?'정화한 교회는 다시 방문할 수 있습니다':'일곱 교회의 싸움은 에베소에서 시작됩니다';
  $('room-title').textContent=chapter.subtitle;
  const inChapter=run?.chapter===visibleChapter&&restorePopovers.has(run.phase)&&run.room;
  $('room-step').textContent=inChapter?`${roomTitle(run.room)} · ${run.depth+1} / 7`:'입구 · 1 / 7';
  $('objective').textContent=inChapter?roomTypes[run.room][2]:chapter.name+'의 순례를 시작하세요';
  $('play-text').textContent=run&&run.phase!=='shelter'?'이어 하기':'바로 하기';
  updatePlayer();syncAim();
}
function closeDialog(resume=true) {
  if(modal.open)modal.close();
  dialogType='';
  if(resume)engine.setPause(false);
}
function showDemo() {
  engine.demo();pendingRoom=false;walking=false;preparing=false;selectedExit=null;arena.classList.remove('playing','walking','preparing');
  hideFieldActions();
  $('play').hidden=false;$('boss-vitality').hidden=true;$('room-notice').textContent='';
}
function setScreen(screen) {
  for (const mode of ['title','cinematic','play']) {
    document.body.classList.toggle(mode+'-mode',mode===screen);
  }
  $('opening').hidden=screen!=='title';
  $('cinematic').hidden=screen!=='cinematic';
  arena.inert=screen!=='play';
}
function showTitle() {
  clearTimeout(introTimer);
  closeDialog(false);
  engine.setPause(true);
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  if(overlayExpanded){overlayExpanded=false;arena.classList.remove('expanded');}
  setScreen('title');
  $('opening-start').textContent=getRun()?'이어 하기':'순례 시작';
  $('opening-start').focus({preventScroll:true});
}
function quick() {
  engine.unlockAudio();
  if(!getSlot().intro){beginIntro();return;}
  finishIntro();
}
function beginIntro() {
  engine.unlockAudio();
  closeDialog(false);
  engine.setPause(true);
  setScreen('cinematic');
  introPage=0;
  showIntro();
  $('cinematic-next').focus({preventScroll:true});
}
function showIntro() {
  clearTimeout(introTimer);
  const [title,,reference]=prologue[introPage];
  const art=$('cinematic-art');
  art.style.backgroundImage='url("'+introImages[introPage].src+'"), url("assets/ephesus.jpg")';
  art.style.setProperty('--shot-time',introDuration[introPage]+'ms');
  for (const element of [art,$('cinematic-caption')]) {
    element.classList.remove('shot-in');
    void element.offsetWidth;
    element.classList.add('shot-in');
  }
  $('cinematic-title').textContent=title;
  $('cinematic-copy').textContent=introCaptions[introPage];
  $('cinematic-ref').textContent=reference;
  $('cinematic-next').textContent=introPage===prologue.length-1?'준비 마당으로':'다음 장면';
  engine.cue(introPage);
  scheduleIntro();
}
function scheduleIntro() {
  clearTimeout(introTimer);
  introTimer=setTimeout(nextIntro,introDuration[introPage]);
}
function nextIntro() {
  if($('cinematic').hidden)return;
  introPage++;
  if(introPage===prologue.length)finishIntro();
  else showIntro();
}
function finishIntro() {
  clearTimeout(introTimer);
  const slot=getSlot();
  slot.intro=true;
  slot.run??=newRun();
  save();
  setScreen('play');
  if(walking&&arena.classList.contains('walking')&&!pendingRoom){
    closeDialog();
    return;
  }
  resumeRun();
}
function hideFieldActions() {
  $('field-guide').hidden=true;
  $('field-map').hidden=true;
  $('play').hidden=true;
}
function startPreparation() {
  const run=getRun();
  visibleChapter=0;
  refresh();
  preparing=true;
  walking=false;
  closeDialog(false);
  engine.prepare(run,{id:'depart',name:'순례 지도'});
  arena.classList.remove('walking');
  arena.classList.add('playing','preparing');
  hideFieldActions();
  $('field-map').textContent='순례 지도';
  $('field-map').hidden=false;
  $('room-title').textContent='준비 마당';
  $('room-step').textContent='에베소 외곽';
  $('objective').textContent='연습을 마치면 순례 지도를 여세요';
  const touchDevice=matchMedia('(pointer:coarse)').matches;
  $('field-guide').textContent=touchDevice?'왼쪽을 누르고 밀어 이동 · 검 버튼으로 공격 · 바람 버튼으로 대시':'WASD 이동 · J 또는 클릭으로 공격 · Space 대시';
  $('field-guide').hidden=false;
  arena.focus({preventScroll:true});
}
function showShelter() {
  const r=getRun();
  if(r.history.length===0){startPreparation();return;}
  visibleChapter=r.chapter;showDemo();refresh();
  dialog('shelter','순례자의 쉼터','등불 아래에서','다음 길을 정하기 전에 숨을 고르세요. 여정은 방의 입구와 갈림길에서 기록됩니다.',
    cards([
      card('순례 지도','입장 가능한 교회를 고릅니다.','map','shelterMap'),
      card('모닥불',r.rested===r.clears.length?'이 구간에서 이미 쉬었습니다.':'쉬어 가며 생명력을 회복합니다.','flame','shelterRest','',{disabled:r.rested===r.clears.length}),
      card('가방',`은화 ${r.coins}개 · 유물 ${r.relics.length}개`,'archive','bag'),
      card('유물 탐색',r.focus?(affinities[r.focus].name+' 유물을 우선 찾고 있습니다.'):'여정에서 찾고 싶은 유물 계열을 고릅니다.','compass','focus','shelter')
    ]));
}
function showMap() {
  dialog('map','순례','순례 지도',preparing?'에베소를 선택해 첫 순례를 시작하세요.':'입장 가능한 스테이지를 선택하세요.',
    `<div class="church-list modal-map">${mapList(true)}</div>`, getRun()?button('가방','bag'):'');
}
function chooseChurch(index) {
  if(!chapters[index])return;
  const run=getRun();
  if(preparing&&isAvailable(index)){enterChurch(index);return;}
  const fighting=run&&restorePopovers.has(run.phase);
  if(fighting && index===run.chapter){showLetter(index,false);return;}
  if(fighting || !isAvailable(index)) {showLetter(index,false);return;}
  showLetter(index,true);
}
function showLetter(index,enter=false) {
  const c=chapters[index];
  const done=getRun()?.clears.includes(index);
  const locked=!isAvailable(index);
  const rows=[
    c.praise?reading('칭찬과 위로',c.praise):'',
    c.rebuke?reading('권면과 책망',c.rebuke):'',
    reading(index<7?'이기는 자에게':'말씀',c.verse,fmtRef(c.vref)),
    c.reward.length?reading('정화 보상',c.reward.map(id=>relics[id][0]).join(' · ')):''
  ].join('');
  dialog('letter',c.ref?fmtRef(c.ref):'순례 기록',c.name+' · '+c.subtitle,
    locked?'앞선 여정을 정화하면 이 길이 열립니다.':index<7?'교회에 보낸 편지를 게임에서 읽기 쉽게 풀어 썼습니다.':'일곱 교회의 여정을 지나 이어지는 싸움입니다.',rows,
    button('순례 지도','map')+(enter?button(done?'다시 순례하기':'입장하기','enterChurch',true,index):''));
}
function enterChurch(index) {
  if(!isAvailable(index)||!chapters[index])return;
  const slot=getSlot();
  if(!slot.intro){quick();return;}
  const r=getRun();
  if(restorePopovers.has(r.phase))return;
  visibleChapter=index;
  r.chapter=index;r.depth=0;r.history=['entry'];r.room='entry';r.challenge=false;r.enterHeal=false;r.phase='fight';
  if(!slot.visited.includes(index))slot.visited.push(index);
  loadRoom();
}
function loadRoom() {
  const r=getRun();
  walking=false;preparing=false;selectedExit=null;
  arena.classList.remove('walking','preparing');
  hideFieldActions();
  visibleChapter=r.chapter;refresh();
  const config=makeRoom(r,getSlot().difficulty);
  roomLayout=config.layout;
  arena.classList.add('playing');$('play').hidden=true;$('boss-vitality').hidden=true;
  if(config.waves.length){
    if(!r.enterHeal){
      heal((r.relics.includes('seal')?6:0)+(r.relics.includes('locket')?4:0));
      r.enterHeal=true;
    }
    r.phase='fight';save();
    closeDialog(false);
    engine.start(config,r);
    $('objective').textContent=layouts[config.layout].name+' · 적을 쓰러뜨리세요';
    if(config.opening){
      $('field-guide').textContent='파수병이 붉게 빛날 때 옆으로 대시하세요';
      $('field-guide').hidden=false;
    }
    arena.focus({preventScroll:true});
    pendingRoom=false;
    notice(layouts[config.layout].name);
  }else{
    r.phase='event';save();
    engine.start(config,r);pendingRoom=false;showEvent();
  }
}
function prepareRoom(type) {
  const r=getRun();r.depth++;r.room=type;r.history.push(type);r.challenge=false;r.enterHeal=false;
  visibleChapter=r.chapter;refresh();
  if(type==='boss'){r.phase='bossTalk';save();showBossTalk();}
  else loadRoom();
}
function showBossTalk() {
  const r=getRun(), c=chapters[r.chapter];
  const name=c.boss?.[0]??c.waves?.[0]?.[0];
  dialog('bossTalk',`${c.name} · ${r.depth+1}번째 방`,c.waves&&r.chapter<7?'이어지는 세 공세':name,
    '무너진 문 안쪽에서 목소리가 들립니다.',
    reading(escape(name),c.line)+reading('이름 없는 성도','내가 들은 말씀을 붙들고 여기까지 왔어.')+reading('인자 같은 이','네가 가진 것을 굳게 잡으라.'),
    button('전투 시작','loadRoom',true));
}
function eventCard(label,desc,key,disabled=false,symbol='arrow'){
  return card(label,desc,symbol,'eventChoice',key,{disabled});
}
function showEvent() {
  const r=getRun(), type=r.room;
  let title=roomTitle(type), desc=roomTypes[type][2], choices=[];
  if(type==='merchant'){
    const stock=draft(r,2,31);
    choices=stock.map((id,i)=>eventCard(relics[id][0],`은화 ${18+i*6}개 · ${relics[id][2]}`,'buy-'+id+'-'+(18+i*6),r.coins<18+i*6,relics[id][1]));
    choices.push(eventCard('치유 물약','은화 10개 · 생명력 26 회복','potion',r.coins<10,'heart'));
  } else if(type==='rest'){
    desc='로뎀나무 아래에 오래된 기름등잔과 물그릇이 있습니다.';
    choices=[eventCard('그늘에서 숨을 고른다','최대 생명력의 42% 회복','rest',false,'heart'),
      eventCard('등잔에 기름을 붓는다','「순례자의 기도」 획득','prayer',r.relics.includes('prayer'),'candle')];
  } else if(type==='forge'){
    desc='모루에 장인의 이름이 새겨져 있습니다. 남은 불씨로 장비 하나를 손볼 수 있습니다.';
    choices=[eventCard('무기를 벼린다','은화 18개 · 공격력 +13%','weapon',r.coins<18,'swords'),
      eventCard('갑옷을 수리한다','은화 14개 · 받는 피해 −6.6% 및 생명력 +12','armor',r.coins<14||r.armor>=5,'shield')];
  } else if(type==='chest'){
    desc='보물 창고 안이 고요합니다. 바닥의 금빛 봉인 너머에 상자가 놓여 있습니다.';
    choices=[eventCard('봉인을 푼다','은화 14개 · 유물 하나 획득','unlock',r.coins<14,'key'),
      eventCard('상자를 강제로 연다','매복을 물리치면 은화와 유물 획득','trap',false,'swords')];
  } else {
    const event=encounters[encounterIndex(r)];
    title=event.name;desc=event.text;
    choices=event.choices.map(([label,copy,key])=>eventCard(label,copy,key,key==='mercy'&&r.coins<12||key==='wing'&&r.hp<=10,'scroll'));
  }
  dialog('event',`${chapters[r.chapter].name} · ${r.depth+1} / 7`,title,desc,cards(choices),
    button('지나간다','eventChoice',false,'skip'));
}
function eventChoice(key){
  const r=getRun();
  if(r.phase!=='event')return;
  if(key.startsWith('buy-')){
    const [_,id,cost]=key.split('-');
    if(r.coins<Number(cost)||!relics[id])return;
    r.coins-=Number(cost);addRelic(id);
  }else{
    switch(key){
      case 'potion':if(r.coins<10)return;r.coins-=10;heal(26);break;
      case 'rest':heal(Math.round(r.maxHp*.42));break;
      case 'prayer':addRelic('prayer');break;
      case 'weapon':if(r.coins<18)return;r.coins-=18;r.forge++;break;
      case 'armor':if(r.coins<14||r.armor>=5)return;r.coins-=14;r.armor++;heal(12);break;
      case 'unlock':{
        if(r.coins<14)return;
        const [relic]=draft(r,1,41);
        if(relic){r.coins-=14;addRelic(relic);}else{r.coins+=16;heal(16);}
        break;
      }
      case 'trap':case 'ambush':r.challenge=key;loadRoom();return;
      case 'mercy':if(r.coins<12)return;r.coins-=12;addRelic('prayer');break;
      case 'water':heal(12);break;
      case 'scroll':addRelic('ember');break;
      case 'sale':r.coins+=21;break;
      case 'oil':addRelic('oil');break;
      case 'wing':if(r.hp<=10)return;r.hp-=10;addRelic('wing');break;
    }
  }
  r.phase='route';save();refresh();walkToNextRoom();
}
function roomClear() {
  const run=getRun();
  if(run.phase!=='fight')return;
  run.level++;
  const options=draft(run,3,22);
  run.coins+=run.room==='entry'?11:run.room==='mini'?22:run.room==='elite'||run.challenge?16:10;
  if(run.room==='boss'){
    if(run.chapter===9){completeCampaign();return;}
    run.phase='promise';
    if(!run.clears.includes(run.chapter))run.clears.push(run.chapter);
    save();refresh();showPromise();
  } else {
    run.phase='route';
    run.rerolls=0;
    if(run.challenge==='ambush')addRelic('ash');
    run.draft=(run.challenge==='ambush')?[]:(run.depth===0||['elite','mini','trial'].includes(run.room)||run.challenge)?options:[];
    run.challenge=false;save();refresh();
    if(run.draft.length)showRoute();
    else walkToNextRoom();
  }
}
function routeDiagram(r){
  const future=branches(r);
  const nodes=Array.from({length:7},(_,index)=>{
    const room=r.history[index];
    const forks=index===r.depth+1&&future.length>1;
    const mark=room?icon(roomTypes[room][1]):forks?`<b>${icon(roomTypes[future[0]][1])}</b><b>${icon(roomTypes[future[1]][1])}</b>`:index===6?icon('crown'):'';
    return `<span class="route-node ${index===r.depth?'here':''} ${room?'seen':''} ${forks?'fork':''}" title="${room?roomTitle(room):forks?'갈림길':index===6?'마지막 방':'미탐색'}">${mark}</span>`;
  }).join('');
  return `<div class="route-line" aria-label="지나온 방 ${r.depth+1}개, 전체 방 7개">${nodes}</div>`;
}
function relicCard(id, r) {
  const relic=relics[id], type=affinityFor(id);
  const a=affinities[type];
  if(!a)return card(relic[0],relic[2],relic[1],'draft',id);
  const count=resonance(r,type);
  const extra=count===1?a.bonuses[0]:count===2?a.bonuses[1]:'';
  const title=`${relic[0]} <span class="affinity-tag" style="--affinity:${a.color}">${a.name} ${count} → ${count+1}</span>`;
  const detail=relic[2]+(extra?` <span class="affinity-unlock" style="--affinity:${a.color}">${extra} 해금</span>`:'');
  return card(title,detail,relic[1],'draft',id);
}
function showRoute() {
  const r=getRun(), options=branches(r);
  const reward=r.draft??[];
  const next=options.map(id=>card(roomTitle(id),roomTypes[id][2],roomTypes[id][1],'nextRoom',id));
  const body=routeDiagram(r)+(reward.length?cards(reward.map(id=>relicCard(id,r))):cards(next));
  const focus=r.focus?affinities[r.focus].name:'자유 탐색';
  const controls=reward.length?
    button('탐색 · '+focus,'focus',false,'route')+
    (r.coins>=12 && (r.rerolls??0)<1 && draft(r,4,73).some(id=>!reward.includes(id))?button('은화 12 · 후보 다시 뽑기','reroll'):''):
    button('직접 걸어가기','walk');
  dialog('route',`${chapters[r.chapter].name} · ${r.depth+1} / 7`,reward.length?'전투의 전리품':'다음 길',
    reward.length?'유물 하나를 고르세요. 같은 계열을 둘, 셋 모으면 새로운 능력이 열립니다.':options.length===1?'이 길 끝에서 교회의 마지막 싸움을 맞이합니다.':'갈림길을 따라 다음 방으로 향합니다.',body,controls);
}
function walkToNextRoom(){
  const r=getRun();
  if(r.phase!=='route'||r.draft?.length)return;
  walking=true;selectedExit=null;
  hideFieldActions();
  const options=branches(r).map(id=>({id,name:roomTitle(id)}));
  const config=makeRoom(r,getSlot().difficulty);
  closeDialog(false);
  engine.explore(config,r,options);
  arena.classList.add('playing','walking');arena.focus({preventScroll:true});
  $('play').hidden=true;$('boss-vitality').hidden=true;
  $('objective').textContent='빛나는 출구에 다가가세요';
  $('field-map').textContent='갈림길 목록';
  $('field-map').hidden=false;
}
function exitApproach(exit){
  if(preparing){
    $('objective').textContent=exit?'E 키 또는 순례 지도 버튼을 누르세요':'연습을 마치면 순례 지도를 여세요';
    return;
  }
  if(!walking)return;
  selectedExit=exit?.id??null;
  $('objective').textContent=exit?exit.name+' · E 키 또는 화면 버튼':'빛나는 출구에 다가가세요';
  $('play').hidden=!exit;
  if(exit)$('play-text').textContent=exit.name+' 입장';
}
function takeExit(){
  if(!selectedExit)return;
  const next=selectedExit;
  walking=false;selectedExit=null;arena.classList.remove('walking');hideFieldActions();
  prepareRoom(next);
}
function showFocus(source='bag') {
  const r=getRun();
  if(!r)return;
  const list=Object.entries(affinities).map(([id,a])=>
    card(a.name,`2개 · ${a.bonuses[0]} / 3개 · ${a.bonuses[1]}`,a.icon,'focusChoice',id+'-'+source,{selected:r.focus===id}));
  list.push(card('자유 탐색','모든 계열에서 고르게 후보를 뽑습니다.','compass','focusChoice','any-'+source,{selected:!r.focus}));
  dialog('focus','유물 탐색','어떤 힘을 찾으시겠어요?','이후 전리품에 선택한 계열의 유물 후보가 하나 포함됩니다. 나머지 후보는 무작위로 등장합니다.',cards(list));
}
function chooseFocus(value){
  const [id,source]=value.split('-'),r=getRun();
  if(!r||(!affinities[id]&&id!=='any'))return;
  r.focus=id==='any'?'':id;save();
  if(source==='shelter')showShelter();
  else if(source==='route')showRoute();
  else showBag();
}
function reroll(){
  const r=getRun(),before=r.draft;
  if(r.phase!=='route'||!before?.length||r.coins<12||(r.rerolls??0)>=1)return;
  const newOptions=draft(r,4,73);
  const rotated=[...newOptions.filter(id=>!before.includes(id)),...newOptions.filter(id=>before.includes(id))];
  if(!rotated.length||!rotated.some(id=>!before.includes(id)))return;
  if(r.focus&&affinityFor(newOptions[0])===r.focus){
    rotated.splice(rotated.indexOf(newOptions[0]),1);
    rotated.unshift(newOptions[0]);
  }
  r.draft=rotated.slice(0,3);r.coins-=12;r.rerolls=1;save();refresh();showRoute();
}
function showPromise() {
  const r=getRun(), c=chapters[r.chapter], slot=getSlot();
  let rewards=c.reward.filter(id=>!slot.archive.includes(id));
  if(!rewards.length)rewards=c.reward;
  const options=rewards.map(id=>card(relics[id][0],relics[id][2],relics[id][1],'promiseChoice',id));
  dialog('promise',`${c.name} · 정화 완료`,'이기는 자의 약속',c.verse,cards(options));
}
function promiseChoice(id) {
  const r=getRun(), slot=getSlot();
  if(r.phase!=='promise'||!chapters[r.chapter].reward.includes(id))return;
  addRelic(id);
  if(!slot.archive.includes(id))slot.archive.push(id);
  heal(Math.round(r.maxHp*.31));
  r.draft=[];
  if(r.clears.filter(index=>index<7).length===2&&!r.changedJob){r.phase='class';save();showClass();}
  else {r.phase='shelter';save();showShelter();}
}
function showClass() {
  dialog('class','요한계시록 6:1–8','봉인이 열릴 때','성도는 봉인이 열리며 말과 탄 자들이 나타나는 장면을 묵상합니다. 이어질 순례에 들고 갈 무기를 고릅니다.',
    cards(Object.entries(classes).map(([id,c])=>card(c.name+' · '+c.weapon,c.detail+(c.evolution?' '+relics[c.evolution][0]+'으로 진화합니다.':''),c.icon,'selectClass',id)),true));
}
function completeCampaign() {
  const slot=getSlot(), r=getRun(), diff=slot.difficulty;
  if(!r.clears.includes(9))r.clears.push(9);
  r.phase='ending';
  if(!slot.victories.includes(diff))slot.victories.push(diff);
  slot.unlocked=Math.max(slot.unlocked,Math.min(2,diff+1));
  save();refresh();showEnding();
}
function showEnding() {
  const slot=getSlot(), truth=slot.difficulty===2;
  const heading=truth?'생명책에 기록된 이름':'무저갱의 봉인';
  const copy=truth?'사망과 음부가 불못에 던져지고 새 하늘과 새 땅이 열렸습니다. 생명책이 펼쳐지자, 이름 없이 길을 나섰던 성도의 이름이 거기에 적혀 있었습니다.':'용, 곧 옛 뱀은 무저갱에 결박되었습니다. 그 땅에는 여전히 죄가 남아 있었고, 곡과 마곡의 싸움이 먼 곳에서 기다리고 있었습니다.';
  dialog('ending',truth?'진 엔딩 · 요한계시록 20–21장':'엔딩 · 요한계시록 20장',heading,copy,'',
    button('기록 보기','slots')+(slot.difficulty<2?button(difficultyNames[slot.difficulty+1]+' 순례 시작','raise',true):button('새 순례 시작','restart',true)));
}
function loseRun() {
  getRun().phase='fallen';save();showFallen();
}
function showFallen() {
  const r=getRun();
  dialog('fallen','순례 기록','등불이 꺼졌습니다',`${chapters[r.chapter].name} · ${r.depth+1}번째 방까지 도달했습니다.`,
    reading('이번 여정',`교회 ${r.clears.filter(i=>i<7).length}곳 정화 · 적 ${r.kills}명 처치 · 유물 ${r.relics.length}개`),
    button('타이틀','home')+button('새 순례 시작','restart',true));
}
function resumeRun() {
  const run=getRun();
  visibleChapter=run.chapter;refresh();
  switch(run.phase){
    case 'fight':if(pendingRoom||!arena.classList.contains('playing'))loadRoom();else closeDialog();break;
    case 'event':showEvent();break;
    case 'route':
      if(run.draft?.length)showRoute();
      else if(walking)closeDialog();
      else walkToNextRoom();
      break;
    case 'bossTalk':showBossTalk();break;
    case 'promise':showPromise();break;
    case 'class':showClass();break;
    case 'ending':showEnding();break;
    case 'fallen':showFallen();break;
    default:
      if(preparing){closeDialog();return;}
      showShelter();
  }
}
function showSlots() {
  dialog('slots','기록 고르기','순례 기록','브라우저에 보관되는 세 기록입니다. 각 기록의 난이도와 수집한 약속을 따로 관리합니다.',
    cards(records.slots.map((slot,i)=>{
      const r=slot.run;
      const info=r?`${difficultyNames[slot.difficulty]} · ${chapters[r.chapter].name} · 교회 ${r.clears.filter(n=>n<7).length}/7 정화 · 약속 ${slot.archive.length}개`:'빈 기록 · 새 여정';
      return card('기록 '+(i+1)+(i===records.active?' · 선택됨':''),info,'archive','slot',i,{selected:i===records.active});
    })));
}
function chooseSlot(index){
  if(!records.slots[index])return;
  if(records.active!==index){
    records.active=index;pendingRoom=Boolean(getRun()?.phase==='fight');save();
    const restartRoom=pendingRoom;showDemo();pendingRoom=restartRoom;
    visibleChapter=getRun()?.chapter??0;refresh();
  }
  closeDialog();
  quick();
}
function showSettings() {
  const slot=getSlot();
  const labels=[
    ['소리',settings.sound,'sound'],['자동 조준',settings.aim,'aim'],['화면 흔들림 줄이기',settings.reduced,'reduced']
  ];
  const b=cards(labels.map(([title,enabled,key])=>card(title,enabled?'켜짐':'꺼짐',enabled?'check':'settings','toggleSetting',key,{selected:enabled})));
  const options=cards(difficultyNames.map((name,index)=>card(name,index>slot.unlocked?'앞 난이도로 엔딩을 보면 열립니다.':index===2?'마지막 형상과 진 엔딩이 열립니다.':index===1?'적의 체력과 공격 속도가 증가합니다.':'순례의 기본 난이도.','shield','difficulty',index,{selected:index===slot.difficulty,disabled:index>slot.unlocked})));
  dialog('settings','순례 설정','설정','난이도 변경은 다음 전투방부터 적용됩니다.',b+'<h3 class="dialog-subheading">이 기록의 난이도</h3>'+options);
}
function showHelp() {
  const rows=[
    ['이동','W A S D / 왼쪽 스틱 / 터치 조이스틱'],
    ['공격','J · 좌클릭 / RT / 검 버튼'],
    ['모아 치기','공격 버튼을 길게 눌러 강하게 공격'],
    ['대시','Space / A / 바람 버튼'],
    ['자동 조준','T / 오른쪽 스틱 클릭 / 조준 버튼'],
    ['출구 입장','출구에서 E 또는 화면에 나타난 입장 버튼'],
    ['일시 정지','Esc / 시작 버튼 / 전투 화면의 정지 버튼']
  ].map(([label,text])=>`<div class="guide-row"><strong>${label}</strong><span>${text}</span></div>`).join('');
  dialog('help','순례 안내','게임 방법','적의 공격 예고가 보이면 대시로 빠져나오세요. 방을 정화한 뒤 갈림길에서 전투와 탐색을 고릅니다.',
    `<div class="guide-table">${rows}</div>`+reading('첫 여정','전리품을 고를 때 연격, 모아 치기, 생존 중 어떤 효과를 쌓을지 살펴보세요. 두 교회를 정화하면 전직이 열립니다.'));
}
function showCodex() {
  const tabs=[['letters','일곱 편지'],['builds','직업과 유물'],['rooms','순례길']].map(([id,label])=>`<button class="${id===codexTab?'active':''}" data-action="codexTab" data-value="${id}">${label}</button>`).join('');
  let body;
  if(codexTab==='letters')body=cards(chapters.slice(0,7).map((c,i)=>card(c.name,fmtRef(c.ref)+' · '+c.subtitle,c.symbol,'readOnly',i)));
  else if(codexTab==='rooms')body=Object.values(roomTypes).map(row=>reading(row[0],row[2])).join('');
  else body=Object.values(affinities).map(a=>reading(a.name+' 조합',`두 유물 · ${a.bonuses[0]}. 세 유물 · ${a.bonuses[1]}.`)).join('')+
    Object.values(classes).map(c=>reading(c.name+' · '+c.weapon,c.detail+(c.evolution?' 진화에 필요한 약속은 '+relics[c.evolution][0]+'입니다.':''))).join('');
  dialog('codex','여정의 기록','순례 도감','읽은 편지를 다시 살펴보고, 순례에서 쓸 조합을 생각해 보세요.',`<div class="tabs">${tabs}</div>`+body);
}
function showBag() {
  const r=getRun(), slot=getSlot();
  if(!r){showSlots();return;}
  const rows=r.relics.map(id=>reading(relics[id][0],relics[id][2])).join('');
  const collected=slot.archive.map(id=>relics[id][0]).join(' · ');
  const active=Object.entries(affinities).filter(([id])=>resonance(r,id)>0).map(([id,a])=>{
    const count=resonance(r,id);
    return reading(a.name+' '+count+'개',count<2?`다음 유물 · ${a.bonuses[0]}`:count<3?a.bonuses[0]+' 적용 중':a.bonuses.join(' · ')+' 적용 중');
  }).join('');
  dialog('bag','순례 기록','가방',`${classes[r.job].name} · ${classes[r.job].weapon} +${r.forge}  /  갑옷 +${r.armor}  /  은화 ${r.coins}개`,
    active+(rows||reading('유물','가방이 비어 있습니다.'))+(collected?reading('기록에 남은 약속',collected):''),
    button('유물 탐색','focus',false,'bag')+button('여정으로','resume',true));
}
function toggleAim(){
  settings.aim=!settings.aim;saveSettings();syncAim();engine.setSettings(settings);
  toast(settings.aim?'자동 조준 켜짐':'자동 조준 꺼짐');
}
function pauseMenu(){
  if(!$('opening').hidden||!$('cinematic').hidden)return;
  if(!getRun()){showTitle();return;}
  if(dialogType==='pause'){closeDialog();return;}
  dialog('pause','순례 정지','잠시 멈춤','기록을 다시 열면 마지막으로 들어간 방에서 이어집니다.',
    cards([card('이어서 하기','지금 자리에서 순례를 계속합니다.','arrow','resume'),
      card('가방','무기 강화와 획득한 유물을 확인합니다.','archive','bag'),
      card('설정','소리, 난이도 및 화면 효과를 조정합니다.','settings','settings'),
      card('순례 지도','스테이지와 정화 기록을 확인합니다.','map','map'),
      card('도감','일곱 교회의 편지와 유물 조합을 읽습니다.','book','codex'),
      card('타이틀','타이틀 메뉴를 엽니다.','flame','home')]));
}
function toggleFullscreen(){
  if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return;}
  if(overlayExpanded){overlayExpanded=false;arena.classList.remove('expanded');return;}
  const fallback=()=>{overlayExpanded=true;arena.classList.add('expanded');};
  if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(fallback);
  else fallback();
}
function closeMenu(){
  const type=dialogType;
  if(!$('opening').hidden){closeDialog(false);return;}
  if(preparing||walking){closeDialog();arena.focus({preventScroll:true});return;}
  const phase=getRun()?.phase;
  if(['event','route','bossTalk','promise','class','ending','fallen','shelter'].includes(phase)){
    if(type===phase){
      closeDialog(false);$('play').hidden=false;
      $('play-text').textContent='이어 하기';
    }else resumeRun();
  }else closeDialog();
}

const actions={
  home:showTitle,battle:closeMenu,map:showMap,codex:showCodex,slots:showSlots,settings:showSettings,help:showHelp,
  quick:()=>walking?takeExit():quick(),walk:walkToNextRoom,finishIntro,introReplay:beginIntro,fieldMap:()=>preparing?showMap():showRoute(),reroll,focus:showFocus,focusChoice:chooseFocus,close:closeMenu,pause:pauseMenu,full:toggleFullscreen,aim:toggleAim,bag:showBag,
  resume:()=>getRun()?resumeRun():quick(),shelterMap:()=>{getRun().phase='map';save();showMap();},
  shelterRest:()=>{const r=getRun();if(r.rested!==r.clears.length){r.rested=r.clears.length;heal(Math.round(r.maxHp*.58));save();toast('생명력이 회복되었습니다.');}showShelter();},
  nextIntro,
  chooseChurch:(v)=>chooseChurch(Number(v)),enterChurch:(v)=>enterChurch(Number(v)),readOnly:(v)=>showLetter(Number(v)),letter:()=>showLetter(visibleChapter),
  loadRoom,eventChoice,nextRoom:(v)=>{if(getRun().phase==='route'&&branches(getRun()).includes(v))prepareRoom(v);},
  draft:(v)=>{const r=getRun();if(!r.draft?.includes(v))return;addRelic(v);r.draft=[];save();refresh();
    const style=affinityFor(v), tier=style?resonance(r,style):0;
    if(tier===2||tier===3)toast(affinities[style].name+' · '+affinities[style].bonuses[tier-2]);
    walkToNextRoom();},
  promiseChoice,selectClass:(v)=>{const r=getRun();if(r.phase==='class'&&classes[v]){r.job=v;r.changedJob=true;r.phase='shelter';save();showShelter();}},
  slot:(v)=>chooseSlot(Number(v)),codexTab:(v)=>{codexTab=v;showCodex();},
  raise:()=>{const s=getSlot();if(s.difficulty<s.unlocked)s.difficulty++;actions.restart();},
  restart:()=>{const s=getSlot();if(!['fallen','ending'].includes(s.run?.phase))return;s.run=newRun();save();showShelter();},
  toggleSetting:(v)=>{settings[v]=!settings[v];saveSettings();engine.setSettings(settings);syncAim();showSettings();},
  difficulty:(v)=>{
    const next=Number(v),s=getSlot();
    if(Number.isInteger(next)&&next>=0&&next<=s.unlocked){
      if(s.run?.phase==='ending'&&next!==s.difficulty){toast('다음 순례에서 난이도를 바꿀 수 있습니다.');return;}
      s.difficulty=next;save();refresh();showSettings();
    }
  }
};

document.addEventListener('click',event=>{
  const target=event.target.closest('[data-action]');
  if(!target || target.disabled)return;
  const action=target.dataset.action;
  if(target.classList.contains('nav-item')) {
    for(const nav of document.querySelectorAll('.nav-item'))nav.classList.toggle('active',nav===target);
  }
  actions[action]?.(target.dataset.value);
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
// On the turned screen, a physical horizontal swipe is vertical menu scrolling.
let dialogSwipe;
modal.addEventListener('touchstart',event=>{
  if(!rotatedScreen.matches||event.touches.length!==1)return;
  dialogSwipe={x:event.touches[0].clientX,y:event.touches[0].clientY,top:modal.scrollTop,dragging:false};
},{passive:true});
modal.addEventListener('touchmove',event=>{
  if(!dialogSwipe||!rotatedScreen.matches||event.touches.length!==1||modal.scrollHeight<=modal.clientHeight)return;
  const touch=event.touches[0], delta=touch.clientX-dialogSwipe.x;
  if(!dialogSwipe.dragging&&Math.abs(delta)<Math.max(8,Math.abs(touch.clientY-dialogSwipe.y)))return;
  dialogSwipe.dragging=true;
  if(event.cancelable)event.preventDefault();
  modal.scrollTop=dialogSwipe.top+delta;
},{passive:false});
for(const type of ['touchend','touchcancel'])modal.addEventListener(type,()=>{dialogSwipe=undefined;});
window.addEventListener('keydown',event=>{
  if(!$('cinematic').hidden && event.code==='Escape'){event.preventDefault();finishIntro();return;}
  if(!$('opening').hidden && !modal.open)return;
  if(event.code==='Escape'&&!modal.open){
    if(overlayExpanded){toggleFullscreen();return;}
    if(getRun())pauseMenu();return;
  }
  if(modal.open)return;
  const c=event.code;
  if(['KeyW','KeyA','KeyS','KeyD','KeyJ','Space','KeyT','KeyE','ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(c)&&(engine.canAttack()||walking))event.preventDefault();
  engine.keys.add(c);
  if(event.repeat)return;
  if(c==='KeyJ'){engine.unlockAudio();engine.attackPress('keyboard');}
  else if(c==='Space'&&engine.canAttack()){engine.unlockAudio();engine.dash();}
  else if(c==='KeyT'&&engine.isFighting())toggleAim();
  else if(c==='KeyE'&&preparing)showMap();
  else if(c==='KeyE'&&walking)takeExit();
});
window.addEventListener('keyup',e=>{engine.keys.delete(e.code);if(e.code==='KeyJ')engine.attackRelease('keyboard');});
rotatedScreen.addEventListener('change',resetFieldControls);
window.addEventListener('blur',resetFieldControls);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&(engine.canAttack()||walking)&&!modal.open)pauseMenu();
});
arena.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,#movement-zone')||!engine.canAttack())return;
  e.preventDefault();aimPointer(e);engine.unlockAudio();engine.attackPress('mouse');arena.setPointerCapture(e.pointerId);
});
function gamePoint(event, element) {
  const bounds=element.getBoundingClientRect();
  if(rotatedScreen.matches){
    return {x:event.clientY-bounds.top,y:bounds.right-event.clientX,width:bounds.height,height:bounds.width};
  }
  return {x:event.clientX-bounds.left,y:event.clientY-bounds.top,width:bounds.width,height:bounds.height};
}
function aimPointer(event){
  const point=gamePoint(event,arena);
  engine.pointer.x=point.x/point.width;
  engine.pointer.y=point.y/point.height;
}
arena.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse')aimPointer(event);
});
arena.addEventListener('pointerup',()=>engine.attackRelease('mouse'));
arena.addEventListener('pointercancel',()=>engine.attackRelease('mouse',true));

const movementZone=$('movement-zone'), joystick=$('joystick');
const stickRadius=42, stickDeadZone=5, knobTravel=22;
let stickGesture=null;

function joystickMove(event) {
  if(stickGesture?.id!==event.pointerId)return;
  const point=gamePoint(event,movementZone);
  const dx=point.x-stickGesture.x, dy=point.y-stickGesture.y;
  const distance=Math.hypot(dx,dy);
  const response=Math.pow(clamp((distance-stickDeadZone)/(stickRadius-stickDeadZone),0,1),.8);
  const divisor=Math.max(1,distance);
  engine.touch.x=dx/divisor*response;
  engine.touch.y=dy/divisor*response;
  const knobScale=Math.min(1,distance/stickRadius)*knobTravel/divisor;
  joystick.style.setProperty('--knob-x',dx*knobScale+'px');
  joystick.style.setProperty('--knob-y',dy*knobScale+'px');
}
movementZone.addEventListener('pointerdown',event=>{
  if(stickGesture||(event.pointerType==='mouse'&&event.button!==0)||(!engine.canAttack()&&!walking))return;
  event.preventDefault();
  engine.unlockAudio();
  const point=gamePoint(event,movementZone);
  stickGesture={id:event.pointerId,x:point.x,y:point.y};
  joystick.style.setProperty('--stick-x',point.x+'px');
  joystick.style.setProperty('--stick-y',point.y+'px');
  joystick.classList.add('active');
  movementZone.setPointerCapture(event.pointerId);
});
movementZone.addEventListener('pointermove',joystickMove);
for(const kind of ['pointerup','pointercancel','lostpointercapture']){
  movementZone.addEventListener(kind,event=>{
    if(stickGesture?.id===event.pointerId)resetJoystick();
  });
}
function resetJoystick() {
  const pointerId=stickGesture?.id;
  stickGesture=null;
  engine.touch.x=0;
  engine.touch.y=0;
  if(pointerId!==undefined&&movementZone.hasPointerCapture(pointerId))movementZone.releasePointerCapture(pointerId);
  joystick.classList.remove('active');
  for(const property of ['--stick-x','--stick-y','--knob-x','--knob-y'])joystick.style.removeProperty(property);
}
function resetFieldControls(){
  engine.releaseControls();
  resetJoystick();
}
const atk=$('touch-attack');
atk.addEventListener('pointerdown',event=>{event.preventDefault();engine.unlockAudio();atk.setPointerCapture(event.pointerId);engine.attackPress('touch');});
atk.addEventListener('pointerup',()=>engine.attackRelease('touch'));
atk.addEventListener('pointercancel',()=>engine.attackRelease('touch',true));
$('touch-dash').addEventListener('pointerdown',event=>{event.preventDefault();engine.unlockAudio();engine.dash();});
refresh();
showTitle();
