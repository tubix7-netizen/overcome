import {travelMap} from './travel.js';
import {coinsAt,updateCoins,drawCoins,drawCollect,drawCollectLight,drawGear} from './collection.js';
import {approachChoice} from './encounters.js';
import {createRenderer} from './renderer.js';
import {drawModel} from './models.js';
import {makeWorld} from './world.js';
import {drawScenery} from './scenery.js';
import {createFight} from './fight.js';
import {drawFx,drawLightFx,drawWarningFill,combatLights,shadow,drawLoot,paintMap} from './effects.js';
import {introLength,renderIntro} from './cinema.js';
import {endingLength,renderEnding} from './ending.js';
import {confrontations,drawGateMark,drawHealth} from './direction.js';
import {migrateLegacySlots} from './legacy.js';
import {upgradeOptions,buyUpgrade,roomExperience,applyStartingGrowth,graceOptions,chooseGrace,rerollGrace,growthHero,useRevive,consumePotion,OMENS} from './growth.js';
import {ensureGear,gearStats,inventoryItems,equipItem,earnLoot,claimLoot,shopOffers,buyOffer,workshopOffers,upgradeItem,sellItem} from './equipment.js';
import {sound,enableSound,enableMusic,unlockSound,scoreScene,audioStep,setHaptics,hapticsSupported,combatFeedback,tapPulse} from './sound.js';
import {arts,artNames,trainingRank,artPaths,weaponDeck} from './arts.js';
import {CAMPAIGN,weaponLabels,EVOLUTION} from './campaign.js';
import {requestLandscape,scenePoint,stickMotion} from './landscape.js';
import {loadSlot,saveSlot,deleteSlot,newGame,abandonChurch,startChurch,visitRoom,clearRoom,claimPromise,chooseClass,die,newRun,rewardOptions,availableAreas,selectDifficulty,PROMISES,bossSealStatus,resolveEvent} from './journey.js';

const $=id=>document.getElementById(id);
const screenShape=matchMedia('(orientation: portrait)');
const game=$('game');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
migrateLegacySlots();
const churchNames=Object.fromEntries(Object.entries(CAMPAIGN).map(([id,area])=>[id,area.name]));
const rooms={entry:'순례길 입구',normal:'순례길',elite:'정예의 방',mid:'파수꾼의 방',rest:'로뎀나무',treasure:'보물 창고',shop:'상인',workshop:'브살렐의 공방',boss:'보스의 성소',event:'길 위의 사건'};
const relics={echo:['메아리의 인장','적중한 자리에 두 번째 충격파가 일어납니다.'],cinder:['잿불 깃털','대시가 지나간 자리에 불씨가 남습니다.'],prism:['프리즘 조각','모은 공격에서 빛의 탄환이 갈라집니다.']};
const names=weaponLabels;
const finaleIds=['inner','babylon','spirit'];
const finalTarget=()=>finaleIds.includes(r().church)?r().church:availableAreas(s).find(id=>finaleIds.includes(id));
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let slot=Math.max(1,Math.min(3,Number(read('wao-active'))||1)),s,gl,hero,world,sim,village;
let mode='title',place='village',practice=false,epoch=0,clock=0,prev=0,elapsed=0,lastShot=-1,back=null,doorGrace=0;
let enabled=read('wao-sound')!=='off',musicEnabled=read('wao-music')!=='off',hapticsEnabled=read('wao-haptics')!=='off';
let timeToast=0,shake=0,shakeAngle=0,impactPause=0,kick=0,lastHitStop=-1,cam={x:0,z:0,y:1,size:12},lastHud=0,lastFoot=0,ctxObj=[],labels=[];
let transition=0,transitionAction=null,captionEnd=0;
let coins=[],collectBursts=[],pendingPickup=null;
let interactionPress=null,bridgeMapOpened=false;
const keys=new Set(),held=new Map();let joy=[0,0],joyAnchor=null,joyWidth=0;
const r=()=>s.run, here=()=>r().map?.rooms.find(q=>q.id===r().map.current);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visible=(id,yes)=>{$(id).hidden=!yes};
function save(){if(!saveSlot(slot,s))toast('저장 공간을 사용할 수 없습니다. 현재 탭의 기록으로 계속합니다.')}
function toast(t,sec=3){$('toast').textContent=t;visible('toast',true);timeToast=sec}
function resetStick(){
  joy=[0,0];joyAnchor=null;
  $('joystick').hidden=true;
  $('joystickZone').classList.remove('dragging');
  $('stick').style.transform='translate(-50%,-50%)';
}
function resetInput(){
  keys.clear();resetStick();interactionPress=null;
  const captures=[...held];held.clear();
  for(const [id,pointer] of captures){
    const element=$(id);
    if(element.hasPointerCapture?.(pointer))element.releasePointerCapture(pointer);
    element.classList.remove('pressed');
  }
  sim?.move(0,0);sim?.mobilityUp();sim?.cancelInput?.()
}
function display(next){
  if(next!==mode)resetInput();mode=next;
  const cinema=mode==='film'||mode==='ending';
  for(const [id,test] of Object.entries({title:'title',panel:'panel',hud:'world',controls:'world'}))visible(id,mode===test);
  visible('caption',cinema);visible('skip',cinema);
  $('game').classList.toggle('cinematic',cinema);if(next!=='world')hideSigns();
}
function action(txt,fn,cls='primary',desc=''){
  const b=document.createElement('button');b.className=cls;b.type='button';b.textContent=txt;
  if(desc){const sub=document.createElement('small');sub.textContent=desc;b.append(sub)}
  b.onclick=()=>{unlockSound();sound('interact');fn()};$('panelActions').append(b);return b
}
function panel(kicker,title,text,goBack,tone='default'){
  display('panel');$('panel').dataset.tone=tone;back=goBack;visible('panelBack',!!back);$('panelKicker').textContent=kicker;$('panelTitle').textContent=title;
  $('panelBody').textContent=text;$('panelActions').replaceChildren();document.querySelector('.panel-card').scrollTop=0;
}
function startTitle(){transition=0;transitionAction=null;$('sceneFade').style.opacity=0;display('title');visible('toast',false);sim=null;world=null;back=null;refreshTitle()}
function initRender(){
  if(gl)return true;
  try{gl=createRenderer($('gameCanvas'));return true}catch(e){panel('WEBGL','3D 화면을 열 수 없습니다',e.message,startTitle);action('타이틀로',startTitle);return false}
}
function setAudio(){
  enableSound(enabled);
  enableMusic(musicEnabled);
  setHaptics(hapticsEnabled);
  unlockSound();
}
function start(n,fresh=false,difficulty='normal'){
  setAudio();requestLandscape(true);if(!initRender())return;slot=n;write('wao-active',String(n));s=fresh?newGame():loadSlot(n);if(!s){startTitle();return}
  if(fresh){if(trueUnlocked())s.unlockedDifficulty='truth';selectDifficulty(s,difficulty);save()}
  applyStartingGrowth(s);ensureGear(s);village=makeWorld({kind:'village'});if(!s.prologueRead){film();return}resumeSlot()
}
function refreshTitle(){
  const records=[1,2,3].filter(n=>loadSlot(n));
  $('continueGame').disabled=!records.length;
  $('continueGame').title=records.length?'마지막 여정에서 다시 시작':'이어갈 기록이 없습니다';
}
function slotDescription(st){
  const destination=st.run.church?churchNames[st.run.church]:'순례자의 쉼터';
  return destination+' · 정화 '+st.run.clearedChurches.length+'/7 · '+(difficulties[st.difficulty]||'기본');
}
function trueUnlocked(){
  return read('wao-true-unlocked')==='yes'||[1,2,3].some(n=>loadSlot(n)?.unlockedDifficulty==='truth');
}
function chooseStartDifficulty(n){
  const unlocked=trueUnlocked();
  panel('새로 하기','난이도 선택','기록 '+n+'에서 시작할 여정입니다.',()=>selectSlot(true));
  for(const [id,label] of Object.entries(difficulties)){
    const button=action(label,()=>start(n,true,id),'choice',id==='truth'&&!unlocked?'하드 최종 클리어로 해금':'');
    button.disabled=id==='truth'&&!unlocked;
  }
}
function selectSlot(fresh){
  panel('순례 기록',fresh?'새로 하기':'이어하기',fresh?'새 여정을 담을 빈 기록을 고르세요.':'이어서 걸을 여정을 고르세요.',startTitle,'journal');
  for(let n=1;n<=3;n++){
    const st=loadSlot(n),selected=n===slot;
    if(!fresh&&!st)continue;
    const label='기록 '+n+(selected&&st?' · 마지막 기록':'');
    const choice=action(label,()=>fresh?chooseStartDifficulty(n):start(n),'choice',st?slotDescription(st):'편지를 들은 성도가 마을에서 순례를 시작합니다.');
    if(fresh&&st)choice.disabled=true;
  }
  if([1,2,3].some(n=>loadSlot(n)))action('기록 삭제',()=>manageRecords(()=>selectSlot(fresh)),'secondary');
}
function manageRecords(ret){
  panel('순례 기록','기록 삭제','지울 기록을 고르세요.',ret,'journal');
  const records=[1,2,3].map(n=>[n,loadSlot(n)]).filter(([,st])=>st);
  if(!records.length)$('panelBody').textContent='아직 저장된 기록이 없습니다.';
  for(const [n,st] of records)action('기록 '+n,()=>{
    panel('순례 기록','기록 '+n+'을 지울까요?','이 기록에 담긴 순례와 성전 강화를 영구 삭제합니다.',()=>manageRecords(ret),'danger');
    action('기록 '+n+' 삭제',()=>{
      if(!deleteSlot(n)){toast('이 브라우저에서 기록을 지울 수 없습니다.');return}
      if(n===slot){slot=[1,2,3].find(k=>loadSlot(k))||1;write('wao-active',String(slot))}
      manageRecords(ret);toast('기록 '+n+'을 삭제했습니다.');
    },'danger');
    action('취소',()=>manageRecords(ret),'secondary');
  },'choice',slotDescription(st));
}
function guide(ret){panel('FIELD GUIDE','순례자의 조작법','화면 왼쪽 아래를 누르면 손가락 밑에 조이스틱이 생깁니다. 누른 채 밀어 걷고, 오른손으로 공격과 이동기를 조작합니다. 공격을 짧게 누르면 기본 공격, 길게 눌렀다 놓으면 3단계까지 모아칩니다. 검의 평타는 앞쪽을 빠르게 베고, 모아치기는 넓게 베어 무리를 밀어냅니다. 이동기를 길게 누르면 달리고 날개를 얻은 뒤 짧게 누르면 대시합니다. 마을 동쪽 다리를 건너면 순례 지도가 펼쳐집니다. 교회 안에서는 열린 문에 다가가 다음 방의 보상을 살펴보세요. 열린 문 안으로 걸어가면 다음 방으로 넘어갑니다. 상자나 주민 가까이에서는 공격 버튼을 눌러 상호작용합니다. 떨어진 아이템은 ‘줍기’ 버튼으로 획득합니다. 전직 뒤에는 ‘말 타기’로 승하차할 수 있습니다.\n\n검은 멀리 검기를 날리거나 가까운 적을 원형으로 벱니다. 큰 칼은 불길로 전방을 가르고 보루로 주변을 밀어내며 몸을 지킵니다. 활은 적중한 자리를 적신 뒤 낙뢰를 내려 감전시킵니다. 저울은 무리를 건너는 번개와 한 자리에 떨어지는 별을 다룹니다. 완드는 영을 부른 뒤 자신과 소환수 주변을 함께 점화합니다.\n\n키보드　이동 WASD · 공격 J · 이동기 Shift · 기술 U / L · 물약 Q · 줍기 E · 승하차 B · 가방 I · 지도 M',ret);action('돌아가기',ret)}
function settings(ret=startTitle){
  panel('설정','소리와 진동','',ret);
  action('효과음 · '+(enabled?'켜짐':'꺼짐'),()=>{
    enabled=!enabled;write('wao-sound',enabled?'on':'off');setAudio();settings(ret)
  },'choice','공격, 충돌과 상호작용 소리');
  action('배경음 · '+(musicEnabled?'켜짐':'꺼짐'),()=>{
    musicEnabled=!musicEnabled;write('wao-music',musicEnabled?'on':'off');setAudio();settings(ret)
  },'choice','장면에 따라 바뀌는 음악');
  const vibration=action('진동 · '+(hapticsSupported()?(hapticsEnabled?'켜짐':'꺼짐'):'지원되지 않음'),()=>{
    hapticsEnabled=!hapticsEnabled;write('wao-haptics',hapticsEnabled?'on':'off');setHaptics(hapticsEnabled);
    if(hapticsEnabled)combatFeedback({kind:'impact',strength:.4});settings(ret)
  },'choice','대시와 강한 적중에서 짧게 진동');
  vibration.disabled=!hapticsSupported();
  action('게임 방법',()=>guide(()=>settings(ret)),'secondary');
  if(ret===startTitle)action('기록 삭제',()=>manageRecords(()=>settings(ret)),'secondary');
}
function film(){elapsed=0;lastShot=-1;display('film');sound('shore')}
function endFilm(){if(!s.prologueRead){s.prologueRead=true;save()}resumeSlot()}
function epilogue(){elapsed=0;display('ending');$('caption').classList.remove('in-world');sound('vision')}
const difficulties={normal:'기본',hard:'하드',truth:'트루모드'};
function endEpilogue(){
  r().endingSeen=true;save();panel('계시록 · 순례의 기록',s.difficulty==='truth'?'새 하늘과 새 땅':'무저갱에 결박된 옛 뱀',
    '일곱 교회의 약속을 간직한 성도가 순례를 마쳤습니다.　'+difficulties[s.difficulty||'normal']+' · 약속 '+s.promises.length+'개');
  action('쉼터로 돌아가기',goVillage);
}
function resumeSlot(){
  if(r().phase==='defeat'){defeat();return}
  if(r().phase==='class'){classes();return}
  if(r().phase==='complete'&&!r().endingSeen){epilogue();return}
  if(r().map && !r().visitingVillage){loadRoom();return}
  goVillage()
}
function heroStats(){const gear=gearStats(s);return {...growthHero(s),...gear,attackBonus:r().attackBonus+gear.attackBonus,maxHp:r().maxHp}}
function makeHero(pos){return {role:'hero',modelScale:.52,...pos,...heroStats(),angle:Math.PI,phase:0,hp:r().hp,weapon:r().weapon,mounted:r().weapon!=='sword'&&r().mounted===true,wings:r().wings,evolved:r().evolved,items:r().items||[],skillTier:1+(s.promises.length>=3)+(s.promises.length>=6)}}
function safePoint(w,base,angle=0,distance=0){
  for(const d of [distance,distance*.64,0,1.4,2.4])for(const off of [0,.75,-.75,1.6,-1.6,3.14]){
    const x=base.x+Math.sin(angle+off)*d,z=base.z+Math.cos(angle+off)*d;if(w.canWalk(x,z,.40))return{x,z}
  }return w.spawn
}
function scene(w,where,kind,pos,face=0,training=false){
  bridgeMapOpened=false;
  world=w;place=where;practice=training;bossShot=0;epoch++;doorGrace=.36;pendingPickup=null;collectBursts=[];coins=[];hero=makeHero(pos||world.spawn);hero.angle=face;
  if(training)hero.hp=hero.maxHp;
  sim=createFight({hero,room:world,rank:r().clearedChurches.length,kind,church:r().church||'ephesus',region:r().church,difficulty:s.difficulty||'normal',training,
    onCue(cue){
      combatFeedback(cue);
      const force=cue.strength||0;
      if(cue.kind==='skill')kick=Math.max(kick,.11+force*.16);
      if(cue.kind!=='impact')return;
      shake=Math.max(shake,.045+force*.15);
      if(Number.isFinite(cue.angle))shakeAngle=cue.angle;
      if(force>=.83&&clock-lastHitStop>.14){
        lastHitStop=clock;impactPause=Math.max(impactPause,.026+force*.019);
        kick=Math.max(kick,.13+force*.20);
      }
    },
    onRevive(){if(!practice){useRevive(s);save();sound('gift');toast('부활의 소망 · 다시 일어섰습니다.')}},
    onWin(result){if(practice){trainingEnd('수련을 마쳤습니다.');return}wonRoom(result?.at)},
    onLose(){if(practice){trainingEnd('다시 준비할 시간이 필요합니다.');return}die(s);save();defeat()}
  });
  cam={x:hero.x,y:.95,z:hero.z,size:where==='village'?10.45:9.95};lastHud=0;impactPause=0;kick=0;shake=0;lastHitStop=-1;captionEnd=0;
  startCoins();
  display('world');visible('caption',false);updateHUD();setupSigns();
}
function goVillage(){
  scene(village||(village=makeWorld({kind:'village'})),'village','safe',village.spawn,Math.PI);
  if(r().phase==='complete')toast('순례를 마쳤습니다. 기록대에서 다음 여정을 준비하세요.',4)
}
function loadRoom(previous=null,fromGate=false,position=null,face=0){
  const m=r().map,q=here(),church=r().church;
  const seal=bossSealStatus(s);
  const ns=q.neighbors.map(id=>{const n=m.rooms.find(v=>v.id===id);return{id,dx:n.x-q.x,dz:q.y-n.y,kind:n.kind,sealed:n.kind==='boss'&&seal.locked}});
  if(q.kind==='entry')ns.push({id:'village',dx:0,dz:1,kind:'village'});
  const w=makeWorld({kind:q.kind,id:q.id,church,neighbors:ns,cleared:q.cleared,omen:q.omen,brokenProps:q.brokenProps||[],layoutSeed:q.layoutSeed,event:q.event});
  const d=w.doors.find(p=>p.target===(fromGate?'village':previous));
  const a=d?Math.atan2(-d.dx,-d.dz):face;
  const combatKind=q.event?.status==='active'?'normal':q.cleared||q.kind==='event'?'safe':q.kind;
  scene(w,'church',combatKind,d?safePoint(w,d,a,1.6):position?safePoint(w,position):w.spawn,a);
  if(fromGate){const area=CAMPAIGN[church];announce(area.entry,area.letter,8)}
  else if(q.omen&&!q.cleared){const omen=OMENS[q.omen];if(omen)toast(omen.name+' · '+omen.description,3)}
  if(q.kind==='boss'&&!q.cleared){const [speaker,line]=confrontations[church];bossShot=4.8;sound('horn');announce(speaker,line,2.2)}
}
let bossShot=0;
function announce(name,text,duration=4){$('captionSpeaker').textContent=name;$('captionText').textContent=text;captionEnd=duration;visible('caption',true);$('caption').classList.add('in-world')}
function fade(fn){if(transitionAction)return;resetInput();transition=.32;transitionAction=fn}
function through(d){
  if(practice||sim.locked||r().phase==='reward')return;
  if(place==='village'){
    const target=finalTarget();
    if(!target){toast('일곱 교회의 약속을 모으면 마지막 문이 열립니다.');return}
    confirmTravel(target,returnWorld);
  }else if(d.target==='village'){
    confirmAbandon(returnWorld);
  }else{
    if(d.sealed){toast('봉인의 수호자를 먼저 이겨야 합니다. 지도를 펼쳐 표식을 확인하세요.',4);return}
    const old=here().id;recordBroken();
    if(!visitRoom(s,d.target))return;save();
    fade(()=>{loadRoom(old);sound('open')})
  }
}

function approachBridge(){
  if(place!=='village'||!world.canal)return;
  const {west,east,bridgeZ,bridgeHalf}=world.canal;
  const offset=Math.abs(hero.z-bridgeZ);
  if(hero.x<west+.25||hero.x>east+1.15||offset>bridgeHalf+.45)bridgeMapOpened=false;
  if(bridgeMapOpened||!controlsAvailable()||r().phase==='reward')return;
  if(hero.x<(west+east)/2||hero.x>east+.75||offset>bridgeHalf)return;
  bridgeMapOpened=true;
  openTravel();
}
function openTravel(){
  if(r().phase==='complete'){toast('기록대에서 다음 여정을 시작할 수 있습니다.');return}
  const allowed=availableAreas(s);
  const status=id=>r().clearedChurches.includes(id)?'cleared':(r().map?r().church===id:allowed.includes(id))?'open':'sealed';
  panel('로마령 아시아','일곱 교회 순례 지도','',returnWorld);
  $('panelBody').append(travelMap(churchNames,status,id=>{
    if(status(id)==='cleared'){toast(churchNames[id]+' 정화를 마쳤습니다.');return}
    confirmTravel(id,openTravel);
  }));
}
function confirmTravel(target,backTo){
  const name=churchNames[target],resuming=r().map&&r().church===target;
  if(r().map&&!resuming){toast(churchNames[r().church]+' 순례가 진행 중입니다.');return}
  panel(resuming?'순례 계속':'순례 출발',name+'에 입장할까요?',resuming?'마지막으로 머문 방에서 이어갑니다.':'중도에 포기하면 이번 입장에서 얻은 보상을 잃습니다.',backTo);
  action('입장하기',()=>fade(()=>{
    if(!r().map&&!startChurch(s,target)){returnWorld();return}
    r().visitingVillage=false;save();
    loadRoom(null,!resuming);sound('travel');
  }));
  action('돌아가기',backTo,'secondary');
}
function startCoins(){
  if(place==='church'&&!practice&&here()?.goldDrop>0)
    coins=coinsAt(here().dropAnchor||world.spawn,here().goldDrop);
}
function collectGold(){
  const q=here();
  if(practice||place!=='church'||!Number.isSafeInteger(q?.goldDrop)||q.goldDrop<=0)return;
  const amount=q.goldDrop;delete q.goldDrop;
  r().gold=(r().gold||0)+amount;coins=[];
  sound('coin');toast('+'+amount+' 골드',1.2);save();
}
function collectBurst(o,style){
  collectBursts.push({x:o.x,z:o.z,age:0,style});
}
const physicalDrop=o=>['wing','item','gear','promise'].includes(o.type);
function startPickup(o){
  pendingPickup={object:o,age:0};
  if(dist(hero,o)>.12)hero.angle=Math.atan2(o.x-hero.x,o.z-hero.z);
}
function stepCollection(dt){
  if(coins.length){
    coins=updateCoins(coins,hero,dt);
    if(!coins.length)collectGold();
  }
  for(const burst of collectBursts)burst.age+=dt;
  collectBursts=collectBursts.filter(b=>b.age<(b.style==='event'?1.16:.56));
  hero.pickupPose=0;
  if(!pendingPickup)return;
  const pickup=pendingPickup;
  pickup.age+=dt;hero.pickupPose=Math.sin(Math.PI*Math.min(1,pickup.age/.40));
  if(pickup.age>=.17&&pickup.object){
    const object=pickup.object;pickup.object=null;
    collectBurst(object,'pickup');sound('pickup');nearbyAction(object);
  }
  if(pickup.age>=.40)pendingPickup=null;
}
function ensureDrops(){
  if(place!=='church'||practice)return [];
  const q=here(),out=[];
  const anchor=q.dropAnchor||world.spawn;
  if(q.wingDrop&&!r().wings)out.push({...safePoint(world,anchor,-1.5,.85),type:'wing',id:'wings',label:'독수리 날개 줍기'});
  if(q.relicDrop)out.push({...safePoint(world,anchor,1.7,.85),type:'item',id:q.relicDrop,label:relics[q.relicDrop][0]+' 줍기'});
  if(q.lootGear)out.push({...safePoint(world,anchor,.2,1.45),type:'gear',id:q.lootGear.id,rar:q.lootGear.rar,label:q.lootGear.name+' 줍기'});
  if(r().phase==='reward'){const opts=rewardOptions(s);opts.forEach((o,i)=>out.push({...safePoint(world,world.spawn,Math.PI+(i-.5)*1.4,2.0),type:'promise',id:o.id,label:o.label+' 받기'}))}
  return out
}
function nextRelic(){const ids=Object.keys(relics).filter(id=>!r().items?.includes(id));return ids.length?ids[Math.floor(Math.random()*ids.length)]:null}
function wonRoom(at){
  const q=here(),had=r().wings,seal=bossSealStatus(s);clearRoom(s,hero.hp);hero.hp=r().hp;
  recordBroken();
  q.dropAnchor=safePoint(world,at||hero);
  if(!had&&r().wings){r().wings=false;q.wingDrop=true}
  if(q.kind==='elite'||q.kind==='mid'||q.eventResult)q.relicDrop=nextRelic();
  const loot=earnLoot(s,q,{deferItem:true,deferGold:true});startCoins();
  save();setupSigns();sound('gift');
  const notice=q.eventResult||(q.id===seal.roomId?'봉인이 풀렸습니다. 이제 보스의 성소로 갈 수 있습니다.':q.kind==='boss'?'제단에서 약속을 받으세요.':q.wingDrop?'독수리 날개가 내려왔습니다.':'문이 열렸습니다.');
  if(q.eventResult){collectBurst(q.dropAnchor,'event');sound('event')}
  toast(notice+(loot.item?'　'+loot.item.name+' 발견':''),3.7)
}
function recordBroken(){
  if(practice||place!=='church'||!here()||!world.brokenProps)return;
  const q=here(),broken=world.brokenProps,n=broken.length-(q.brokenProps?.length||0);
  if(n>0){q.brokenProps=broken.slice();r().gold=(r().gold||0)+n}
}
function pickup(id){
  r().items??=[];if(id&&!r().items.includes(id))r().items.push(id);hero.items=r().items;if(id)toast(relics[id][0]+' · '+relics[id][1],4)
}
function nearbyAction(o){
  if(!o)return;
  if(!physicalDrop(o))sound('interact');
  if(o.type==='lore'){toast(o.message,4);return}
  if(o.type==='forge'){forge();return}
  if(o.type==='journal'){journal();return}
  if(o.type==='shop'||o.type==='workshop'){trade(o.type);return}
  if(o.type==='training'){trainingStart();return}
  if(o.type==='event'||o.type==='event-trigger'){
    const id=approachChoice[here()?.event?.id];
    if(id)eventChoice(id,o);
    return;
  }
  const q=here();
  if(o.type==='rest'){resting(q);return}
  if(o.type==='treasure'){q.offeringAvailable=false;q.dropAnchor={x:o.x,z:o.z};const loot=earnLoot(s,q,{deferItem:true,deferGold:true});startCoins();const id=nextRelic();q.relicDrop=id;collectBurst(o,'event');sound('event');toast((loot.item?.name||'보물')+' 발견')}
  if(o.type==='gear'){const item=claimLoot(s,q);if(item)toast(item.name+' · 가방에 넣었습니다.')}
  if(o.type==='item'){pickup(q.relicDrop);q.relicDrop=null}
  if(o.type==='wing'){r().wings=hero.wings=true;q.wingDrop=false;toast('독수리 날개 · 이동기를 눌러 무적 대시를 사용하세요.',4)}
  if(o.type==='promise'){
    collectGold();
    const wasEvolved=r().evolved;
    if(!claimPromise(s,o.id))return;
    if(s.unlockedDifficulty==='truth')write('wao-true-unlocked','yes');
    sound('gift');save();
    fade(()=>{if(r().phase==='class')classes();else if(r().phase==='complete')epilogue();else{goVillage();toast(!wasEvolved&&r().evolved?'고유기 진화 · '+artNames(r().weapon,true).join(' · '):finalTarget()?'마지막 문이 열렸습니다. 남쪽 길을 따라가세요.':'약속을 간직한 채 쉼터로 돌아왔습니다.')}});return
  }
  save();setupSigns();updateHUD()
}
function eventChoice(id,origin=hero){
  const result=resolveEvent(s,id);
  if(!result)return;
  recordBroken();
  save();
  if(result.battle){
    const last={x:hero.x,z:hero.z},face=hero.angle;
    loadRoom(null,false,last,face);
    sound('horn');
  }else{
    Object.assign(hero,heroStats(),{hp:r().hp});returnWorld();setupSigns();collectBurst(origin,'event');sound('event');
  }
  toast(result.message,4);
}
function trainingStart(){
  const w=makeWorld({kind:'normal',id:4,church:'ephesus',neighbors:[]});scene(w,'training','elite',w.spawn,Math.PI,true);toast('수련 전투 · 여정의 생명과 기록은 보존됩니다.')
}
function trainingEnd(msg){sim=null;fade(()=>{goVillage();toast(msg)})}
function classes(){
  panel('계 6장 · 전직','다음 싸움에 들 무기','두 교회의 약속을 간직한 성도가 네 말에 관한 말씀을 묵상합니다.',null,'grace');
  for(const [weapon,title] of [['greatsword','붉은 말 · 큰 칼'],['wand','청황색 말 · 완드'],['scales','검은 말 · 저울'],['bow','흰말 · 활']]){
    const evolved=s.promises.includes(EVOLUTION[weapon]);
    const skills=artNames(weapon,evolved).join(' · ');
    action(title,()=>{
      if(!chooseClass(s,weapon))return;
      save();goVillage();sound('gift');toast(skills+' 습득 · 말 타기 해금',5);
    },'choice',(evolved?'즉시 진화 · ':'')+skills+' · 진화 효과 — '+arts[weapon].evolution);
  }
}
function resting(q){
  panel('순례길 · 로뎀나무','나무 그늘에 머물다','이번 방문에서 받을 은혜 하나를 고르세요.',returnWorld);
  for(const [label,grant] of [['생명 전부 회복',()=>{r().hp=r().maxHp}],['최대 생명 +15',()=>{r().maxHp+=15;r().hp+=15}],['공격력 +3',()=>{r().attackBonus+=3}]])action(label,()=>{
    if(!q.offeringAvailable)return;grant();q.offeringAvailable=false;Object.assign(hero,heroStats(),{hp:r().hp});save();returnWorld();setupSigns();sound('gift')
  },'choice');
}
function trade(type){
  const store=type==='shop';panel('순례길',store?'길 위의 상인':'브살렐의 공방','보유 골드　'+r().gold,returnWorld,'trade');
  const list=store?shopOffers(s):workshopOffers(s);
  for(const o of list){
    const b=action(o.name+'　'+o.cost+' 골드',()=>{
      if((store?buyOffer:upgradeItem)(s,o.id)){Object.assign(hero,heroStats(),{hp:r().hp});save();sound('gift');trade(type)}
    },'choice',o.description||'장비를 한 단계 강화합니다.');b.disabled=r().gold<o.cost;
  }
  if(store)for(const item of inventoryItems(s).filter(o=>!o.equipped)){
    action(item.name+' 판매',()=>{if(sellItem(s,item.id)){save();trade(type)}},'secondary')
  }
  if(!list.length)$('panelBody').textContent+='　강화할 장비가 없습니다.';
  action('돌아가기',returnWorld,'secondary');
}
function inventory(){
  if(mode!=='world'||!sim||bossShot>0||transitionAction||pendingPickup)return;
  const list=inventoryItems(s);panel('소지품','순례자의 가방','골드　'+r().gold+'　·　물약　'+r().potions+(list.length?'':'　·　아직 획득한 장비가 없습니다.'),returnWorld);
  for(const o of list){
    const b=action((o.equipped?'착용 중　':'')+o.name+'　+'+o.level,()=>{
      if(equipItem(s,o.id)){Object.assign(hero,heroStats());hero.hp=Math.min(hero.maxHp,hero.hp);save();returnWorld();inventory()}
    },'choice',o.description);b.disabled=o.equipped||sim.locked
  }action('가방 닫기',returnWorld,'secondary')
}
function forge(){
  panel('성전 · 대장간','영구 강화','보유한 달란트　'+s.talents,returnWorld,'trade');
  for(const u of upgradeOptions(s)){
    const b=action(u.name+'　'+(u.level>=u.max?'최대':u.price+' 달란트'),()=>{
      if(buyUpgrade(s,u.id)){save();Object.assign(hero,heroStats(),{hp:r().hp});sound('gift');forge()}
    },'choice',u.description+'　'+u.level+' / '+u.max);b.disabled=!u.canBuy
  }action('돌아가기',returnWorld,'secondary')
}
function restart(){newRun(s);applyStartingGrowth(s);ensureGear(s);save();goVillage()}
function journal(){
  const all=Object.values(PROMISES).flat(),labels=s.promises.map(id=>all.find(p=>p.id===id)?.label||id);
  panel('CHRONICLE','순례자의 기록','정화한 교회　'+r().clearedChurches.length+' / 7　·　'+(difficulties[s.difficulty]||'기본')+'\n간직한 약속　'+(labels.join(' · ')||'아직 없음')+'\n현재 유물　'+((r().items||[]).map(id=>relics[id]?.[0]||id).join(' · ')||'아직 없음'),returnWorld);
  if(r().phase==='complete'||(r().phase==='hub'&&!r().battleWins&&!r().clearedChurches.length)){
  const open=Object.keys(difficulties).indexOf(s.unlockedDifficulty);
    Object.entries(difficulties).forEach(([id,label],i)=>{
      const b=action(label+(r().phase==='complete'?' 난이도로 새 여정':' 난이도'),()=>{
        if(!selectDifficulty(s,id))return;ensureGear(s);save();goVillage();toast(label+' 난이도의 순례를 시작합니다.')
      },'choice');b.disabled=i>open||(r().phase!=='complete'&&s.difficulty===id)
    })
  }
  action('기록 덮기',returnWorld,'secondary')
}
function graces(){
  const choices=graceOptions(s);if(!choices.length)return;
  panel('순례 레벨 '+r().level,'고유기 수련','한 장을 고르세요. 무기 전용 각인 중 한 장을 새깁니다. 전직하면 같은 자리의 새 무기 각인으로 계승됩니다.',null,'arts');
  for(const u of choices){
    const card=u.art;
    const b=action(card.name,()=>{
      if(!chooseGrace(s,u.id))return;
      save();Object.assign(hero,heroStats(),{hp:r().hp});sound('gift');returnWorld();
      toast(card.name+' · 수련 '+card.rank+'단계');
    },'art-card',card.description);
    if(card.synergy){const note=document.createElement('small');note.className=card.completesPair?'art-synergy ready':'art-synergy';note.textContent=card.synergy;b.append(note)}
    b.dataset.path=card.path;
    const rank=document.createElement('span');rank.className='art-rank';rank.textContent='수련 '+card.rank+'단계';b.prepend(rank);
    const boon=document.createElement('small');boon.className='art-boon';boon.textContent=u.name+' · '+u.description;b.append(boon);
  }
  if(r().rerolls>0)action('다시 묵상하기',()=>{if(rerollGrace(s)){save();graces()}},'secondary');
}
function defeat(){sim=null;panel('RETURN','다시, 쉼터의 불빛','이번 여정에서 '+(r().earnedTalents||0)+' 달란트를 얻었습니다. 간직한 약속은 다음 여정에 남습니다.',null,'danger');action('쉼터로 돌아가기',restart)}
function returnWorld(){display('world');visible('caption',false);lastHud=0;prev=performance.now()}
function pause(){if(mode==='world')pauseScreen()}
function confirmAbandon(backTo){
  const name=churchNames[r().church];
  panel('순례 포기',name+'에서 철수할까요?','이번 입장에서 얻은 장비·골드·카드와 방 진행을 잃습니다. 입장 전 상태로 쉼터에 돌아가며, 다음 입장에는 새 길이 열립니다.',backTo,'danger');
  action('순례 계속하기',returnWorld,'primary');
  action('포기하고 귀환',()=>{if(abandonChurch(s)){save();goVillage()}},'danger');
}
function pauseScreen(){
  panel('PAUSE','잠시 멈춤',place==='village'?'순례자의 쉼터':churchNames[r().church]||'수련장',returnWorld);action('계속하기',returnWorld);action('설정',()=>settings(pauseScreen),'secondary');action('게임 방법',()=>guide(pauseScreen),'secondary');
  action('고유기 수련 기록',()=>{
    const run=r(),stage=run.evolved?'진화':run.weapon==='sword'?'기본':'전직';
    const labels=[...artNames(run.weapon,run.evolved),'두 기술 · 속행'];
    const rows=weaponDeck(run).filter(c=>c.rank>1).map(c=>c.name+'　'+(c.rank-1)+'단계'+(c.synergy?' · '+c.synergy:''));
    for(const [i,path] of artPaths.entries())if(trainingRank(run,path))rows.push(labels[i]+'　'+trainingRank(run,path)+'단계');
    if(!rows.length)rows.push('아직 새긴 각인이 없습니다.');
    panel(stage+' · '+names[run.weapon],'이번 여정의 고유기',rows.join('\n'),pauseScreen,'grace');
    action('돌아가기',pauseScreen,'secondary');
  },'secondary');
  if(place==='church'&&!practice)action('이번 순례 포기',()=>confirmAbandon(pauseScreen),'secondary');
  if(practice)action('수련 마치기',goVillage,'secondary');
  action('타이틀로',()=>{if(!practice){recordBroken();save()}startTitle()},'secondary')
}
const stage=document.createElement('div');stage.className='world-signs';$('game').append(stage);
const veil=document.createElement('div');veil.id='sceneFade';$('game').append(veil);
function hideSigns(){stage.hidden=true}
function visibleObject(o){
  if(o.type==='event-trigger')return false;
  if(o.type==='event')return here()?.event?.status==='ready';
  return !['rest','treasure'].includes(o.type)||!!here()?.offeringAvailable;
}
function doorPreview(room){
  if(room.wingDrop||room.relicDrop||room.lootGear)return '남은 전리품';
  if(room.kind==='shop')return '장비 거래';
  if(room.kind==='workshop')return '장비 강화';
  if(room.kind==='rest')return room.cleared&&!room.offeringAvailable?'휴식 완료':'회복 또는 능력 강화';
  if(room.kind==='treasure')return room.cleared&&!room.offeringAvailable?'빈 보물 창고':'장비와 골드';
  if(room.kind==='event')return room.event?.status==='spent'?'마친 사건':'길 위의 사건';
  if(room.cleared)return '지나온 길';
  const xp=roomExperience(s,room);
  const reward=room.kind==='boss'?'이기는 자의 약속':room.kind==='mid'||room.kind==='elite'?'장비 확정':'';
  return [OMENS[room.omen]?.name,reward,xp&&('경험치 +'+xp),
    xp&&r().xp+xp>=r().nextXp?'클리어 시 카드 선택':''].filter(Boolean).join(' · ');
}
function setupSigns(){
  ctxObj=ensureDrops();labels=[];stage.replaceChildren();
  const seal=bossSealStatus(s);
  for(const p of [...world.doors,...world.objects.filter(visibleObject),...ctxObj]){
    const n=document.createElement('span');n.className='landmark-label';
    const gate=p.target!==undefined,cleared=place==='village'&&r().clearedChurches.includes(p.target);
    n.textContent=p.target==='village'?'철수 · 순례 포기':p.target==='finale'?(churchNames[finalTarget()]||'봉인된 마지막 문'):p.sealed?'봉인된 성소':seal.locked&&gate&&p.target===seal.roomId?'봉인의 수호자':p.label+(cleared?' · 정화':'');
    if(ctxObj.includes(p))n.classList.add('relic-label');
    const destination=place==='church'&&gate&&r().map?.rooms.find(room=>room.id===p.target);
    let preview;
    if(destination&&!p.sealed){
      preview=document.createElement('small');preview.className='door-preview';
      preview.textContent=doorPreview(destination);preview.hidden=true;n.append(preview);
    }
    stage.append(n);labels.push({node:n,p,gate,preview})
  }stage.hidden=false
}
function updateSigns(){
  if(!gl)return;stage.hidden=mode!=='world'||bossShot>0;
  for(const {node,p,gate,preview} of labels){
    const d=dist(p,hero),pt=gl.project(p.x,gate?2.85:1.9,p.z);
    node.hidden=(gate&&sim?.locked)||d>(place==='village'?16:8)||pt.x<36||pt.x>game.clientWidth-36||pt.y<44||pt.y>game.clientHeight-45;
    if(preview)preview.hidden=node.hidden||d>3.5||!preview.textContent;
    if(!node.hidden){node.style.left=pt.x+'px';node.style.top=pt.y+'px'}
  }
}
function updateHUD(){
  if(!sim||mode!=='world')return;
  const h=sim.hud(),q=here();
  $('area').textContent=place==='village'?'순례자의 마을':practice?'수련장':churchNames[r().church]+' · '+rooms[q?.kind];
  $('hpText').textContent=Math.ceil(h.hp)+' / '+h.maxHp;$('hpFill').style.width=Math.min(100,100*h.hp/h.maxHp)+'%';
  $('status').textContent=h.bossName?h.bossName+'　'+Math.ceil(h.bossHp)+' / '+h.bossMax:h.wave?'파도 '+h.wave+' / '+h.waves:((hero.evolved?'진화한 ':'')+names[hero.weapon]+'　·　'+(hero.mounted?'승마':hero.wings?'독수리 날개':'도보'));
  $('mobilityLabel').textContent=hero.wings?'대시':'달리기';
  const mount=$('mount');mount.hidden=hero.weapon==='sword';
  mount.textContent=hero.mounted?'내리기':'말 타기';mount.setAttribute('aria-pressed',String(!!hero.mounted));
  const skills=artNames(hero.weapon,hero.evolved);
  for(let i=0;i<2;i++){
    const b=$('skill'+(i+1)),cooldown=h.skillCooldowns?.[i]||0;
    b.disabled=cooldown>.01;b.dataset.cooldown=cooldown>0?String(Math.ceil(cooldown)):'';
    b.setAttribute('aria-label',skills[i]);b.title=skills[i]+' · 수련 '+trainingRank(hero,artPaths[i])+'단계';
  }
  $('potion').disabled=practice||!r().potions||hero.hp>=hero.maxHp;$('potion').dataset.count=String(r().potions||0);
  $('objective').textContent=h.charge?'모으기　'+h.charge+'단계':place==='village'?(r().phase==='complete'?'기록대에서 다음 여정 준비':finalTarget()?'남쪽 마지막 문 · '+churchNames[finalTarget()]:'동쪽 다리 · 순례 출발 · '+r().clearedChurches.length+' / 7'):sim.locked?'적의 예고 동작을 살피세요':r().phase==='reward'?'제단에서 약속을 받으세요':bossSealStatus(s).locked?'지도에서 봉인의 수호자를 찾으세요':'성소로 이어지는 문을 찾으세요';
  paintMap($('mapMini'),r(),world,hero);
  updateActionHints();
}
function inputVector(){
  const x=joy[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
    y=joy[1]+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  // Screen-right / screen-down projected onto the level plane.
  return [.865*x+.502*y,-.502*x+.865*y]
}
function nearestWithin(candidates,reach){
  let nearest=null,best=Infinity;
  for(const candidate of candidates){
    const distance=dist(hero,candidate);
    if(distance<=reach(candidate)&&distance<best){nearest=candidate;best=distance}
  }
  return nearest;
}
function controlsAvailable(){
  return mode==='world'&&sim&&!sim.locked&&!bossShot&&!transitionAction&&!practice&&!pendingPickup;
}
function contextualAction(){
  if(!controlsAvailable()||doorGrace>0)return null;
  const room=here(),objects=world.objects.filter(o=>visibleObject(o)||
    (o.type==='event-trigger'&&room?.event?.status==='ready'));
  const nearby=nearestWithin(objects,o=>o.type.startsWith('event')?1.60:1.40);
  if(nearby||r().phase==='reward')return nearby;
  if(place!=='village')return null;
  return nearestWithin(world.doors.filter(d=>d.target==='finale'),()=>1.58);
}
function walkThroughDoor([vx,vz]){
  if(place!=='church'||doorGrace>0||transition>0||!controlsAvailable()||r().phase==='reward')return;
  for(const door of world.doors){
    if(door.sealed||vx*door.dx+vz*door.dz<=.15)continue;
    const x=hero.x-door.x,z=hero.z-door.z;
    const forward=x*door.dx+z*door.dz,across=x*door.dz-z*door.dx;
    if(forward<-.48||forward>1.1||Math.abs(across)>.85)continue;
    collectGold();through(door);return;
  }
}
function contextualPickup(){
  if(!controlsAvailable())return null;
  return nearestWithin(ctxObj,o=>o.type==='promise'?1.05:1.40);
}
function actionName(object){
  if(object.target!==undefined){
    if(object.target==='village')return '쉼터로';
    return object.sealed?'봉인 확인':'문 열기';
  }
  return {lore:'살피기',forge:'강화',journal:'기록 보기',shop:'거래',workshop:'강화',
    training:'수련',rest:'쉬기',treasure:'상자 열기',event:'살피기','event-trigger':'창고 열기'}[object.type]||'상호작용';
}
function updateActionHints(){
  const action=contextualAction(),loot=contextualPickup();
  const name=action?actionName(action):'공격';
  const attack=$('attack'),pickupButton=$('pickup'),hint=$('actionHint');
  attack.toggleAttribute('data-interaction',!!action);
  if($('attackLabel').textContent!==name){$('attackLabel').textContent=name;attack.setAttribute('aria-label',name)}
  pickupButton.hidden=!loot;hint.hidden=!action&&!loot;
  if(loot){
    const label=loot.type==='promise'?'받기':'줍기';
    if(pickupButton.textContent!==label)pickupButton.textContent=label;
    if(pickupButton.getAttribute('aria-label')!==loot.label)pickupButton.setAttribute('aria-label',loot.label);
  }
  const description=loot?.label||action?.label||'';
  if(hint.textContent!==description)hint.textContent=description;
}
function performInteraction(object){
  if(object.target!==undefined){collectGold();through(object)}
  else nearbyAction(object);
}
function pickupNearby(){
  const drop=contextualPickup();
  if(drop){startPickup(drop);updateActionHints()}
}
function logic(dt){
  if(!sim||transitionAction)return;
  if(bossShot>0){
    const was=bossShot;bossShot=Math.max(0,bossShot-dt);
    if(was>2.6&&bossShot<=2.6)announce('성도','나는 들은 말씀을 지키겠다.',2);
    if(!bossShot){announce('인자 같은 이',confrontations[r().church][2],1.8);resetInput()}return
  }
  if(impactPause>0){impactPause=Math.max(0,impactPause-dt);return}
  stepCollection(dt);if(!sim||mode!=='world'||transitionAction)return;
  if(!practice&&r().gracePending>0&&!sim.locked&&!coins.length&&!pendingPickup){graces();return}
  const v=pendingPickup?[0,0]:inputVector();
  sim.move(...v);sim.update(dt);if(!sim||mode!=='world'||transitionAction)return;
  const running=!!hero.sprint,stride=hero.mounted?(running?.30:.26):(running?.26:.36);
  if(hero.move>.6&&(clock-lastFoot)>stride){lastFoot=clock;sound(hero.mounted?(running?'gallop':'hoof'):(running?'run':'step'))}
  doorGrace=Math.max(0,doorGrace-dt);
  walkThroughDoor(v);
  approachBridge();
  if(mode==='world')updateActionHints();
}
function npc(g,role,x,z,dir,t,move=0,modelScale=1){
  if(g.inView&&!g.inView(x,z,3))return;
  const a={role,x,z,modelScale,angle:dir,phase:(t*(move?1.45:.27))%1,move,attack:0,dash:0,windup:0,hit:0,weapon:'sword'};shadow(g,a);drawModel(g,a,t)
}
function redraw(dt){
  if(!world||!sim||!hero)return;
  const speaker=bossShot>0&&world.enemySpawns[0];
  const target=speaker&&bossShot>2.6?speaker:{
    x:hero.x+Math.sin(hero.angle)*hero.move*.52,
    z:hero.z+Math.cos(hero.angle)*hero.move*.52
  };
  const actors=sim.actors;
  let closeThreat=Infinity;
  if(sim.locked&&!bossShot){
    for(const actor of actors)if(actor!==hero&&!actor.ally&&actor.hp>0)closeThreat=Math.min(closeThreat,dist(hero,actor));
  }
  const k=1-Math.exp(-dt*(bossShot>0?2.3:6.8));
  cam.x+=(target.x-cam.x)*k;cam.z+=(target.z-cam.z)*k;
  const aspect=game.clientWidth/Math.max(1,game.clientHeight),desired=(place==='village'?10.45:here()?.kind==='boss'?11.25:closeThreat<4.1?9.42:9.95)*Math.max(1,1.55/aspect);
  const shotSize=bossShot>0?(bossShot>2.6?7.2:6.6):desired;
  cam.size+=(shotSize-cam.size)*(1-Math.exp(-dt*(bossShot>0?3:2.6)));
  const motion=reducedMotion.matches?0:1;
  const j=motion*Math.sin(clock*104)*shake;
  const effects=sim.fx;
  gl.render({...cam,x:cam.x+j*Math.sin(shakeAngle+.38),z:cam.z+j*Math.cos(shakeAngle+.38),size:cam.size-kick*motion,setting:place==='village'?1:2,lights:world.lights,effectLights:combatLights(effects,hero)},
    epoch+':'+sim.locked,g=>{world.draw(g,0,sim.locked);drawScenery(g,world)},g=>{
    world.drawDynamic?.(g,clock,sim.locked,sim.elapsed);
    if(place==='village'){
      npc(g,'elder',.85,3.75,-.5,clock);
      const z=.5+2.0*Math.sin(clock*.35);npc(g,'villager',3.85,z,Math.cos(clock*.35)>0?0:Math.PI,clock,.52);
    }
    for(const person of world.folk||[])if(!person.event||here()?.event?.status!=='spent'){
      npc(g,person.role,person.x,person.z,person.angle,clock);
    }
    if(bossShot>0)confrontations[r().church][3].forEach((role,i)=>{
      const e=world.enemySpawns[i]||{x:i*2,z:-2};npc(g,role,e.x,e.z,i?-.75:.2,clock,0,role==='seer'?1:1.38)
    });
    if(place==='church'&&!sim.locked)for(const d of world.doors){
      const n=r().map?.rooms.find(q=>q.id===d.target),seal=bossSealStatus(s);
      if(n)drawGateMark(g,d,seal.locked&&n.id===seal.roomId?'seal':n.kind,clock);
    }
    for(const o of ctxObj){
      if(o.type==='promise'){g.taper(o.x,.145,o.z,.52,.45,.27,'#886e55',8);g.taper(o.x,.30,o.z,.47,.44,.06,'#d4b579',8)}
      if(o.type==='gear')drawGear(g,o,clock);else drawLoot(g,o.x,o.z,o.id,clock);
    }
    for(const a of actors){
      if(a!==hero&&!g.inView(a.x,a.z,a.boss?7:3.5))continue;
      shadow(g,a);drawModel(g,a,clock);if(a!==hero&&!a.ally)drawHealth(g,a)}
    drawCoins(g,coins);drawCollect(g,collectBursts);
    drawFx(g,effects,clock)
  },g=>{drawLightFx(g,effects,clock,hero);drawCollectLight(g,coins,collectBursts)},g=>drawWarningFill(g,effects));updateSigns()
}
function loop(ts){
  const dt=Math.min(.055,Math.max(0,(ts-(prev||ts))/1000));prev=ts;
  const track=mode==='film'?['shore','vision','writing','letter'][Math.max(0,lastShot)]:mode==='ending'?'ending':mode!=='world'?'menu':place==='village'?'village':sim?.locked?(here()?.kind==='boss'?'boss':'battle'):'shrine';
  scoreScene(document.hidden?'menu':track);audioStep();
  if(!document.hidden){
    clock+=dt;
    if(timeToast>0){timeToast-=dt;if(timeToast<=0)visible('toast',false)}
    if(transition>0){
      const before=transition;transition=Math.max(0,transition-dt);
      if(before>.16&&transition<=.16&&transitionAction){const cb=transitionAction;transitionAction=null;cb()}
      veil.style.opacity=String(1-Math.abs(transition-.16)/.16)
    }
    if(mode==='film'){
      $('caption').classList.remove('in-world');elapsed+=dt;
      const cut=renderIntro(gl,elapsed,village);
      if(cut.shot!==lastShot){$('captionSpeaker').textContent=cut.speaker;$('captionText').textContent=cut.text;
        if(cut.shot===1)sound('horn');if(cut.shot===2)sound('scribe');if(cut.shot===3)sound('letter');lastShot=cut.shot}
      if(elapsed>=introLength)endFilm()
    }else if(mode==='ending'){
      elapsed+=dt;const cut=renderEnding(gl,elapsed,s.difficulty==='truth');
      $('captionSpeaker').textContent=cut.speaker;$('captionText').textContent=cut.text;
      if(elapsed>=endingLength)endEpilogue()
    }else if(mode==='world'){
      if(captionEnd>0){captionEnd-=dt;if(captionEnd<=0)visible('caption',false)}
      logic(dt);if(mode==='world'){redraw(dt);lastHud-=dt;if(lastHud<=0){updateHUD();lastHud=.13}}
      shake=Math.max(0,shake-dt);kick*=Math.exp(-11*dt)
    }
  }
  requestAnimationFrame(loop)
}
$('newGame').onclick=()=>selectSlot(true);$('continueGame').onclick=()=>selectSlot(false);
$('guide').onclick=()=>guide(startTitle);$('settings').onclick=()=>settings();
$('fullscreen').onclick=()=>requestLandscape(true);$('skip').onclick=()=>mode==='ending'?endEpilogue():endFilm();$('panelBack').onclick=()=>back?.();
$('pause').onclick=pause;
function mountToggle(){
  if(mode!=='world'||transitionAction||bossShot||pendingPickup||!sim?.toggleMount?.())return;
  if(!practice){r().mounted=hero.mounted;save()}
  updateHUD();
}
$('mount').onclick=mountToggle;
function cast(i){if(mode==='world'&&!bossShot&&!transitionAction&&sim?.useSkill(i))updateHUD()}
function potion(){if(mode!=='world'||practice||!sim||bossShot||transitionAction)return;if(consumePotion(s,hero.hp)){hero.hp=r().hp;save();updateHUD();sound('gift')}}
function largeMap(){
  if(mode!=='world'||!sim||transitionAction)return;
  panel('지도',place==='village'?'마을의 길':churchNames[r().church]||'수련장','',returnWorld);
  const map=document.createElement('canvas');map.width=420;map.height=225;
  map.style.cssText='max-width:100%;max-height:42cqh;object-fit:contain';$('panelBody').append(map);paintMap(map,r(),world,hero);
  if(bossSealStatus(s).locked){const legend=document.createElement('p');legend.className='map-legend';legend.textContent='금빛 마름모 · 봉인의 수호자';$('panelBody').append(legend)}
  action('지도 덮기',returnWorld,'secondary')
}
$('mapMini').onclick=largeMap;$('bag').onclick=inventory;$('skill1').onclick=()=>cast(0);$('skill2').onclick=()=>cast(1);$('potion').onclick=potion;
$('pickup').onpointerdown=event=>{if(event.button===0){event.preventDefault();pickupNearby()}};
$('pickup').onclick=event=>{if(event.detail===0)pickupNearby()};
function inputPoint(event){return scenePoint(game.getBoundingClientRect(),event.clientX,event.clientY,screenShape.matches)}
function beginStick(event){
  joyAnchor=inputPoint(event);
  const base=$('joystick');
  base.style.setProperty('--stick-x',joyAnchor.x+'px');
  base.style.setProperty('--stick-y',joyAnchor.y+'px');
  base.hidden=false;
  joyWidth=base.offsetWidth;
  $('joystickZone').classList.add('dragging');
}
function moveStick(event){
  if(!joyAnchor)return;
  joy=stickMotion(joyAnchor,inputPoint(event),joyWidth*.39);
  const [x,y]=joy.map(component=>component*joyWidth*.29);
  $('stick').style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`;
}
function press(which){
  if(mode!=='world'||!sim||bossShot>0||transitionAction||pendingPickup)return;
  sim.move(...inputVector());
  if(which==='attack'){
    interactionPress=contextualAction();
    if(interactionPress)performInteraction(interactionPress);
    else sim.attackDown();
  }else if(which==='mobility')sim.mobilityDown();
}
function release(which){
  if(!sim||mode!=='world')return;
  sim.move(...inputVector());
  if(which==='attack'){
    const object=interactionPress;
    interactionPress=null;
    if(!object)sim.attackUp();
  }else if(which==='mobility')sim.mobilityUp();
}
$('attack').onclick=event=>{if(event.detail===0){press('attack');release('attack')}};
for(const id of ['joystickZone','attack','mobility']){
  const button=$(id),isStick=id==='joystickZone';
  button.onpointerdown=event=>{
    if(held.has(id)||mode!=='world'||transitionAction||bossShot>0||event.button!==0)return;
    event.preventDefault();unlockSound();button.setPointerCapture(event.pointerId);
    held.set(id,event.pointerId);
    if(isStick)beginStick(event);
    else{button.classList.add('pressed');press(id)}
  };
  if(isStick)button.onpointermove=event=>{if(held.get(id)===event.pointerId)moveStick(event)};
  const finish=(event,completed)=>{
    if(held.get(id)!==event.pointerId)return;
    held.delete(id);button.classList.remove('pressed');
    if(isStick)resetStick();
    else if(completed||id==='mobility')release(id);
    else{interactionPress=null;sim?.cancelAttack()}
  };
  button.onpointerup=event=>finish(event,true);
  button.onpointercancel=button.onlostpointercapture=event=>finish(event,false);
}
document.addEventListener('keydown',e=>{
  if((mode==='film'||mode==='ending')&&e.code==='Escape'){mode==='ending'?endEpilogue():endFilm();return}
  if(mode!=='world')return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyK','KeyB','KeyE','Escape','ShiftLeft'].includes(e.code))e.preventDefault();
  if(keys.has(e.code))return;keys.add(e.code);
  if(e.code==='Space'||e.code==='KeyJ')press('attack');
  if(e.code==='ShiftLeft'||e.code==='KeyK')press('mobility');
  if(e.code==='KeyE')pickupNearby();if(e.code==='KeyU')cast(0);if(e.code==='KeyL')cast(1);if(e.code==='KeyQ')potion();
  if(e.code==='KeyB')mountToggle();if(e.code==='KeyI')inventory();if(e.code==='KeyM')largeMap();
  if(e.code==='Escape')pause()
});
document.addEventListener('keyup',e=>{if(!keys.delete(e.code))return;if(e.code==='Space'||e.code==='KeyJ')release('attack');if(e.code==='ShiftLeft'||e.code==='KeyK')release('mobility')});
window.addEventListener('blur',()=>{if(mode==='world')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='world')pause()});
game.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target.closest('button:enabled'))tapPulse()},{capture:true,passive:true});
for(const type of ['gesturestart','gesturechange','dblclick','selectstart','dragstart','contextmenu'])game.addEventListener(type,e=>e.preventDefault(),{passive:false});
screenShape.addEventListener('change',resetInput);
$('gameCanvas').addEventListener('webglcontextlost',e=>{e.preventDefault();if(s)save();panel('WEBGL','그래픽 연결이 끊겼습니다','마지막 완료한 방에 기록이 남아 있습니다.');action('다시 열기',()=>location.reload())});
enableSound(enabled);enableMusic(musicEnabled);setHaptics(hapticsEnabled);
startTitle();requestAnimationFrame(loop);
