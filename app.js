import {createRenderer} from './renderer.js';
import {drawModel} from './models.js';
import {makeWorld} from './world.js';
import {drawScenery} from './scenery.js';
import {createFight} from './fight.js';
import {drawFx,shadow,drawLoot,paintMap} from './effects.js';
import {introLength,renderIntro} from './cinema.js';
import {endingLength,renderEnding} from './ending.js';
import {confrontations,drawGateMark,drawHealth} from './direction.js';
import {migrateLegacySlots,exportBackup,importBackup} from './legacy.js';
import {upgradeOptions,buyUpgrade,applyStartingGrowth,graceOptions,chooseGrace,rerollGrace,growthHero,useRevive,consumePotion,OMENS} from './growth.js';
import {ensureGear,gearStats,inventoryItems,equipItem,earnLoot,claimLoot,shopOffers,buyOffer,workshopOffers,upgradeItem,sellItem} from './equipment.js';
import {sound,enableSound,unlockSound,scoreScene,audioStep} from './sound.js';
import {CAMPAIGN,weaponLabels} from './campaign.js';
import {loadSlot,saveSlot,newGame,startChurch,visitRoom,clearRoom,claimPromise,chooseClass,die,newRun,rewardOptions,availableAreas,selectDifficulty,PROMISES} from './journey.js';

const $=id=>document.getElementById(id);
migrateLegacySlots();
const churchNames=Object.fromEntries(Object.entries(CAMPAIGN).map(([id,area])=>[id,area.name]));
const rooms={entry:'순례길 입구',normal:'순례길',elite:'정예의 방',mid:'파수꾼의 방',rest:'로뎀나무',treasure:'보물 창고',shop:'상인',workshop:'브살렐의 공방',boss:'보스의 성소'};
const relics={echo:['메아리의 인장','적중한 자리에 두 번째 충격파가 일어납니다.'],cinder:['잿불 깃털','대시가 지나간 자리에 불씨가 남습니다.'],prism:['프리즘 조각','모은 공격에서 빛의 탄환이 갈라집니다.']};
const names=weaponLabels;
const finaleIds=['inner','babylon','spirit'];
const finalTarget=()=>finaleIds.includes(r().church)?r().church:availableAreas(s).find(id=>finaleIds.includes(id));
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let slot=Math.max(1,Math.min(3,Number(read('wao-active'))||1)),s,gl,hero,world,sim,village;
let mode='title',place='village',practice=false,epoch=0,clock=0,prev=0,elapsed=0,lastShot=-1,back=null,focus=null,doorGrace=0,spawnDoor=null;
let enabled=read('wao-sound')!=='off',timeToast=0,shake=0,impactPause=0,cam={x:0,z:0,y:1,size:12},lastHud=0,lastFoot=0,ctxObj=[],labels=[];
let transition=0,transitionAction=null,captionEnd=0;
const keys=new Set(),held=new Map();let joy=[0,0];
const r=()=>s.run, here=()=>r().map?.rooms.find(q=>q.id===r().map.current);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visible=(id,yes)=>{$(id).hidden=!yes};
function save(){if(!saveSlot(slot,s))toast('저장 공간을 사용할 수 없습니다. 현재 탭의 기록으로 계속합니다.')}
function toast(t,sec=3){$('toast').textContent=t;visible('toast',true);timeToast=sec}
function resetInput(){keys.clear();held.clear();joy=[0,0];$('stick').style.transform='translate(-50%,-50%)';for(const id of ['attack','mobility'])$(id).classList.remove('pressed');sim?.move(0,0);sim?.mobilityUp();sim?.cancelInput?.()}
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
  b.onclick=()=>{unlockSound();fn()};$('panelActions').append(b);return b
}
function panel(kicker,title,text,goBack){
  display('panel');back=goBack;visible('panelBack',!!back);$('panelKicker').textContent=kicker;$('panelTitle').textContent=title;
  $('panelBody').textContent=text;$('panelActions').replaceChildren();document.querySelector('.panel-card').scrollTop=0;
}
function startTitle(){transition=0;transitionAction=null;$('sceneFade').style.opacity=0;display('title');visible('toast',false);sim=null;world=null;back=null}
function initRender(){
  if(gl)return true;
  try{gl=createRenderer($('gameCanvas'));return true}catch(e){panel('WEBGL','3D 화면을 열 수 없습니다',e.message,startTitle);action('타이틀로',startTitle);return false}
}
function setAudio(){enableSound(enabled);unlockSound()}
async function landscape(full){
  try{if(full&&!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation?.lock?.('landscape')}catch{}
}
function start(n){
  setAudio();landscape(true);if(!initRender())return;slot=n;write('wao-active',String(n));s=loadSlot(n)||newGame();
  applyStartingGrowth(s);ensureGear(s);village=makeWorld({kind:'village'});if(!s.prologueRead){film();return}resumeSlot()
}
function slots(){panel('JOURNAL','여정의 기록','이어갈 기록을 고르세요.',startTitle);for(let i=1;i<=3;i++){const st=loadSlot(i);
  action('기록 0'+i+'　'+(st?'이름 없는 성도':'새 여정'),()=>start(i),'choice',st?'정화 '+st.run.clearedChurches.length+' / 7 · 약속 '+st.promises.length:'밧모섬에서 시작합니다.')}
  backupActions()}
function backupActions(){
  action('기록 백업 내보내기',()=>{
    const url=URL.createObjectURL(new Blob([exportBackup()],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='이기는자-순례기록.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'secondary');
  action('기록 백업 불러오기',()=>{
    const file=document.createElement('input');file.type='file';file.accept='application/json,.json';
    file.onchange=async()=>{try{
      if(!file.files.length)return;const raw=await file.files[0].text();
      panel('JOURNAL','백업을 복원할까요?','백업에 있는 슬롯은 이 기기의 같은 번호 기록을 덮어씁니다.',slots);
      action('복원하기',()=>{try{const n=importBackup(raw);slots();toast(n+'개 기록을 복원했습니다.')}catch(e){slots();toast(e.message)}});
      action('취소',slots,'secondary');
    }catch{toast('선택한 파일을 읽을 수 없습니다.')}};file.click()
  },'secondary')
}
function guide(ret){panel('FIELD GUIDE','순례자의 조작법','왼손 조이스틱으로 걷고, 오른손으로 공격과 이동기를 조작합니다. 공격을 짧게 누르면 기본 공격, 길게 눌렀다 놓으면 모은 공격입니다. 이동기를 길게 누르면 달리고 날개를 얻은 뒤 짧게 누르면 대시합니다. 열린 문을 향해 걸으세요.\n\n키보드　이동 WASD · 공격 J · 이동기 Shift · 기술 U / L · 물약 Q · 상호작용 E · 가방 I · 지도 M',ret);action('돌아가기',ret)}
function settings(){panel('PREFERENCES','설정','',startTitle);action('효과음 '+(enabled?'켜짐':'꺼짐'),()=>{enabled=!enabled;write('wao-sound',enabled?'on':'off');setAudio();settings()},'secondary');action('전체 화면',()=>landscape(true),'secondary');action('타이틀로',startTitle)}
function film(){elapsed=0;lastShot=-1;display('film');sound('shore')}
function endFilm(){if(!s.prologueRead){s.prologueRead=true;save()}resumeSlot()}
function epilogue(){elapsed=0;display('ending');$('caption').classList.remove('in-world');sound('vision')}
const difficulties={normal:'기본',hard:'하드',truth:'진리'};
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
function makeHero(pos){return {role:'hero',...pos,...heroStats(),angle:Math.PI,phase:0,hp:r().hp,weapon:r().weapon,wings:r().wings,evolved:r().evolved,items:r().items||[],skillTier:1+(s.promises.length>=3)+(s.promises.length>=6)}}
function safePoint(w,base,angle=0,distance=0){
  for(const d of [distance,distance*.64,0,1.4,2.4])for(const off of [0,.75,-.75,1.6,-1.6,3.14]){
    const x=base.x+Math.sin(angle+off)*d,z=base.z+Math.cos(angle+off)*d;if(w.canWalk(x,z,.40))return{x,z}
  }return w.spawn
}
function scene(w,where,kind,pos,face=0,training=false){
  world=w;place=where;practice=training;bossShot=0;epoch++;doorGrace=.7;spawnDoor=null;focus=null;hero=makeHero(pos||world.spawn);hero.angle=face;
  if(training)hero.hp=hero.maxHp;
  sim=createFight({hero,room:world,rank:r().clearedChurches.length,kind,church:r().church||'ephesus',region:r().church,difficulty:s.difficulty||'normal',training,
    onHit(hit){if(hit.who==='hero')shake=.13;else shake=Math.max(shake,.055);if(hit.who==='enemy'&&hit.damage>=30)impactPause=.045;sound('hit')},
    onRevive(){if(!practice){useRevive(s);save();sound('gift');toast('부활의 소망 · 다시 일어섰습니다.')}},
    onWin(result){if(practice){trainingEnd('수련을 마쳤습니다.');return}wonRoom(result?.at)},
    onLose(){if(practice){trainingEnd('다시 준비할 시간이 필요합니다.');return}die(s);save();defeat()}
  });
  cam={x:hero.x,y:.95,z:hero.z,size:where==='village'?11.2:10.9};lastHud=0;impactPause=0;captionEnd=0;
  display('world');visible('caption',false);visible('interact',false);updateHUD();setupSigns();
}
function goVillage(){
  scene(village||(village=makeWorld({kind:'village'})),'village','safe',village.spawn,Math.PI);
  if(r().phase==='complete')toast('순례를 마쳤습니다. 기록대에서 다음 여정을 준비하세요.',4)
}
function loadRoom(previous=null,fromGate=false){
  const m=r().map,q=here(),church=r().church;
  const ns=q.neighbors.map(id=>{const n=m.rooms.find(v=>v.id===id);return{id,dx:n.x-q.x,dz:q.y-n.y,kind:n.kind}});
  if(q.kind==='entry')ns.push({id:'village',dx:0,dz:1,kind:'village'});
  const w=makeWorld({kind:q.kind,id:q.id,church,neighbors:ns,cleared:q.cleared,omen:q.omen,brokenProps:q.brokenProps||[]});
  const d=w.doors.find(p=>p.target===(fromGate?'village':previous));
  const a=d?Math.atan2(-d.dx,-d.dz):0;
  scene(w,'church',q.cleared?'safe':q.kind,d?safePoint(w,d,a,1.6):w.spawn,a);spawnDoor=d;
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
    const target=d.target==='finale'?finalTarget():d.target;
    if(!target){toast('일곱 교회의 약속을 모으면 마지막 문이 열립니다.');return}
    if(r().phase==='complete'||r().clearedChurches.includes(target)){toast('이미 순례를 마친 곳입니다.');return}
    if(r().map&&r().church!==target){toast(churchNames[r().church]+' 순례가 진행 중입니다.');return}
    fade(()=>{if(!r().map&&!startChurch(s,target))return;r().visitingVillage=false;save();loadRoom(null,true);sound('open')});
  }else if(d.target==='village'){
    fade(()=>{r().visitingVillage=true;save();goVillage()});
  }else{
    const old=here().id;recordBroken();
    if(!visitRoom(s,d.target))return;save();
    fade(()=>{loadRoom(old);sound('open')})
  }
}

function ensureDrops(){
  if(place!=='church'||practice)return [];
  const q=here(),out=[];
  const anchor=q.dropAnchor||world.spawn;
  if(q.wingDrop&&!r().wings)out.push({...safePoint(world,anchor,-1.5,.85),type:'wing',id:'wings',label:'독수리 날개 줍기'});
  if(q.relicDrop)out.push({...safePoint(world,anchor,1.7,.85),type:'item',id:q.relicDrop,label:relics[q.relicDrop][0]+' 줍기'});
  if(q.lootGear)out.push({...safePoint(world,anchor,.2,1.45),type:'gear',id:q.lootGear.id,label:q.lootGear.name+' 줍기'});
  if(r().phase==='reward'){const opts=rewardOptions(s);opts.forEach((o,i)=>out.push({...safePoint(world,world.spawn,Math.PI+(i-.5)*1.4,2.0),type:'promise',id:o.id,label:o.label+' 받기'}))}
  return out
}
function nextRelic(){const ids=Object.keys(relics).filter(id=>!r().items?.includes(id));return ids.length?ids[Math.floor(Math.random()*ids.length)]:null}
function wonRoom(at){
  const q=here(),had=r().wings;clearRoom(s,hero.hp);hero.hp=r().hp;
  recordBroken();
  q.dropAnchor=safePoint(world,at||hero);
  if(!had&&r().wings){r().wings=false;q.wingDrop=true}
  if(q.kind==='elite'||q.kind==='mid')q.relicDrop=nextRelic();
  const loot=earnLoot(s,q,{deferItem:true});
  save();setupSigns();sound('gift');toast((q.kind==='boss'?'제단에서 약속을 받으세요.':q.wingDrop?'독수리 날개가 내려왔습니다.':'문이 열렸습니다.')+(loot.gold?'　+'+loot.gold+' 골드':'')+(loot.item?'　'+loot.item.name+' 발견':''),3.7)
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
  if(!o)return;sound('interact');
  if(o.type==='forge'){forge();return}
  if(o.type==='journal'){journal();return}
  if(o.type==='shop'||o.type==='workshop'){trade(o.type);return}
  if(o.type==='training'){trainingStart();return}
  const q=here();
  if(o.type==='rest'){resting(q);return}
  if(o.type==='treasure'){q.offeringAvailable=false;q.dropAnchor={x:o.x,z:o.z};const loot=earnLoot(s,q,{deferItem:true});const id=nextRelic();if(id)pickup(id);else toast((loot.item?.name||'보물')+' · '+loot.gold+' 골드')}
  if(o.type==='gear'){const item=claimLoot(s,q);if(item)toast(item.name+' · 가방에 넣었습니다.')}
  if(o.type==='item'){pickup(q.relicDrop);q.relicDrop=null}
  if(o.type==='wing'){r().wings=hero.wings=true;q.wingDrop=false;toast('독수리 날개 · 이동기를 눌러 무적 대시를 사용하세요.',4)}
  if(o.type==='promise'){
    if(!claimPromise(s,o.id))return;sound('gift');save();
    fade(()=>{if(r().phase==='class')classes();else if(r().phase==='complete')epilogue();else{goVillage();toast(finalTarget()?'마지막 문이 열렸습니다. 남쪽 길을 따라가세요.':'약속을 간직한 채 쉼터로 돌아왔습니다.')}});return
  }
  sound('gift');save();ctxObj=ensureDrops();setupSigns();updateHUD()
}
function trainingStart(){
  const w=makeWorld({kind:'normal',id:4,church:'ephesus',neighbors:[]});scene(w,'training','elite',w.spawn,Math.PI,true);toast('수련 전투 · 여정의 생명과 기록은 보존됩니다.')
}
function trainingEnd(msg){sim=null;fade(()=>{goVillage();toast(msg)})}
function classes(){
  panel('계 6장 · 전직','다음 싸움에 들 무기','두 교회의 약속을 간직한 성도가 네 말에 관한 말씀을 묵상합니다.');
  for(const [w,t,d] of [['greatsword','붉은 말 · 큰 칼','넓은 베기와 무거운 3연격'],['wand','청황색 말 · 완드','근거리에서 적을 치고 동료를 소환합니다.'],['scales','검은 말 · 저울','네 번의 마법 공격을 잇습니다.'],['bow','흰말 · 활',s.promises.includes('white_stone')?'흰 돌 보유 · 선택 즉시 진화':'단발과 모은 사격']])action(t,()=>{if(chooseClass(s,w)){save();goVillage();sound('gift');toast((r().evolved?'진화한 ':'')+names[w]+'을 들었습니다. 다음 교회로 향하세요.',5)}},'choice',d)
}
function resting(q){
  panel('순례길 · 로뎀나무','나무 그늘에 머물다','이번 방문에서 받을 은혜 하나를 고르세요.',returnWorld);
  for(const [label,grant] of [['생명 전부 회복',()=>{r().hp=r().maxHp}],['최대 생명 +15',()=>{r().maxHp+=15;r().hp+=15}],['공격력 +3',()=>{r().attackBonus+=3}]])action(label,()=>{
    if(!q.offeringAvailable)return;grant();q.offeringAvailable=false;Object.assign(hero,heroStats(),{hp:r().hp});save();returnWorld();setupSigns();sound('gift')
  },'choice');
}
function trade(type){
  const store=type==='shop';panel('순례길',store?'길 위의 상인':'브살렐의 공방','보유 골드　'+r().gold,returnWorld);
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
  if(mode!=='world'||!sim||bossShot>0||transitionAction)return;
  const list=inventoryItems(s);panel('소지품','순례자의 가방','골드　'+r().gold+'　·　물약　'+r().potions+(list.length?'':'　·　아직 획득한 장비가 없습니다.'),returnWorld);
  for(const o of list){
    const b=action((o.equipped?'착용 중　':'')+o.name+'　+'+o.level,()=>{
      if(equipItem(s,o.id)){Object.assign(hero,heroStats());hero.hp=Math.min(hero.maxHp,hero.hp);save();returnWorld();inventory()}
    },'choice',o.description);b.disabled=o.equipped||sim.locked
  }action('가방 닫기',returnWorld,'secondary')
}
function forge(){
  panel('성전 · 대장간','영구 강화','보유한 달란트　'+s.talents,returnWorld);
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
  panel('성장 · 은혜','새 은혜를 받으세요','순례 레벨 '+r().level);
  for(const u of choices)action(u.name,()=>{if(chooseGrace(s,u.id)){save();Object.assign(hero,heroStats(),{hp:r().hp});sound('gift');returnWorld()}},'choice',u.description);
  if(r().rerolls>0)action('다시 묵상하기',()=>{if(rerollGrace(s)){save();graces()}},'secondary');
}
function defeat(){sim=null;panel('RETURN','다시, 쉼터의 불빛','이번 여정에서 '+(r().earnedTalents||0)+' 달란트를 얻었습니다. 간직한 약속은 다음 여정에 남습니다.');action('쉼터로 돌아가기',restart)}
function returnWorld(){display('world');visible('interact',false);visible('caption',false);lastHud=0;prev=performance.now()}
function pause(){
  if(mode!=='world')return;
  panel('PAUSE','잠시 멈춤',place==='village'?'순례자의 쉼터':churchNames[r().church]||'수련장',returnWorld);action('계속하기',returnWorld);action('게임 방법',()=>guide(returnWorld),'secondary');
  if(practice)action('수련 마치기',goVillage,'secondary');
  action('타이틀로',()=>{if(!practice){recordBroken();save()}startTitle()},'secondary')
}
const stage=document.createElement('div');stage.className='world-signs';$('game').append(stage);
const veil=document.createElement('div');veil.id='sceneFade';$('game').append(veil);
function hideSigns(){stage.hidden=true}
function setupSigns(){
  ctxObj=ensureDrops();labels=[];stage.replaceChildren();
  const used=o=>['treasure','rest'].includes(o.type)&&!here()?.offeringAvailable;
  for(const p of [...world.doors,...world.objects.filter(o=>!used(o)),...ctxObj]){
    const n=document.createElement('span');n.className='landmark-label';
    const gate=p.target!==undefined,cleared=place==='village'&&r().clearedChurches.includes(p.target);
    n.textContent=p.target==='village'?'쉼터':p.target==='finale'?(churchNames[finalTarget()]||'봉인된 마지막 문'):p.label+(cleared?' · 정화':'');
    if(ctxObj.includes(p))n.classList.add('relic-label');
    stage.append(n);labels.push({node:n,p,gate})
  }stage.hidden=false
}
function updateSigns(){
  if(!gl)return;stage.hidden=mode!=='world'||bossShot>0;
  for(const {node,p,gate} of labels){
    const d=dist(p,hero),pt=gl.project(p.x,gate?2.85:1.9,p.z);
    node.hidden=(gate&&sim?.locked)||d>(place==='village'?16:8)||pt.x<36||pt.x>window.innerWidth-36||pt.y<44||pt.y>window.innerHeight-45;
    if(!node.hidden){node.style.left=pt.x+'px';node.style.top=pt.y+'px'}
  }
}
function updateHUD(){
  if(!sim||mode!=='world')return;
  const h=sim.hud(),q=here();
  $('area').textContent=place==='village'?'순례자의 마을':practice?'수련장':churchNames[r().church]+' · '+rooms[q?.kind];
  $('hpText').textContent=Math.ceil(h.hp)+' / '+h.maxHp;$('hpFill').style.width=Math.min(100,100*h.hp/h.maxHp)+'%';
  $('status').textContent=h.bossName?h.bossName+'　'+Math.ceil(h.bossHp)+' / '+h.bossMax:h.wave?'파도 '+h.wave+' / '+h.waves:((hero.evolved?'진화한 ':'')+names[hero.weapon]+'　·　'+(hero.wings?'독수리 날개':'도보'));
  $('mobilityLabel').textContent=hero.wings?'대시':'달리기';
  const skills=skillNames[hero.weapon]||skillNames.sword;
  for(let i=0;i<2;i++){
    const b=$('skill'+(i+1)),cooldown=h.skillCooldowns?.[i]||0;
    b.disabled=cooldown>.01;b.dataset.cooldown=cooldown>0?String(Math.ceil(cooldown)):'';
    b.setAttribute('aria-label',skills[i]);b.title=skills[i];
  }
  $('potion').disabled=practice||!r().potions||hero.hp>=hero.maxHp;$('potion').dataset.count=String(r().potions||0);
  $('objective').textContent=h.charge?'모으기　'+h.charge+'단계':place==='village'?(r().phase==='complete'?'기록대에서 다음 여정 준비':finalTarget()?'남쪽 마지막 문 · '+churchNames[finalTarget()]:'교회로 이어진 문 · '+r().clearedChurches.length+' / 7'):sim.locked?'적의 예고 동작을 살피세요':r().phase==='reward'?'제단에서 약속을 받으세요':'열린 문으로 이동하세요';
  paintMap($('mapMini'),r(),world,hero);
}
function inputVector(){
  const x=joy[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
    y=joy[1]+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  // Screen-right / screen-down projected onto the level plane.
  return [.865*x+.502*y,-.502*x+.865*y]
}
function logic(dt){
  if(!sim||transitionAction)return;
  if(bossShot>0){
    const was=bossShot;bossShot=Math.max(0,bossShot-dt);
    if(was>2.6&&bossShot<=2.6)announce('성도','나는 들은 말씀을 지키겠다.',2);
    if(!bossShot){announce('인자 같은 이',confrontations[r().church][2],1.8);resetInput()}return
  }
  if(impactPause>0){impactPause=Math.max(0,impactPause-dt);return}
  if(!practice&&r().gracePending>0&&!sim.locked){graces();return}
  const v=inputVector();sim.move(...v);sim.update(dt);if(!sim||mode!=='world'||transitionAction)return;
  if(hero.move>.6&&(clock-lastFoot)>.36){lastFoot=clock;sound('step')}
  doorGrace=Math.max(0,doorGrace-dt);
  if(spawnDoor&&dist(hero,spawnDoor)>1.48)spawnDoor=null;
  focus=null;
  if(!sim.locked){
    const interactables=[...world.objects,...ctxObj];
    let best=1.65;
    for(const o of interactables){
      if((o.type==='rest'||o.type==='treasure')&&!here()?.offeringAvailable)continue;
      const d=dist(hero,o);if(d<best){focus=o;best=d}
    }
    if(!doorGrace&&!practice&&!bossShot&&Math.hypot(...v)>.14){
      for(const d of world.doors)if(d!==spawnDoor&&dist(hero,d)<1.04&&v[0]*d.dx+v[1]*d.dz>0.05){doorGrace=1.2;through(d);break}
    }
  }
  visible('interact',!!focus);
  if(focus)$('interact').textContent=focus.label;
}
function npc(g,role,x,z,dir,t,move=0){
  const a={role,x,z,angle:dir,phase:(t*(move?1.45:.27))%1,move,attack:0,dash:0,windup:0,hit:0,weapon:'sword'};shadow(g,a);drawModel(g,a,t)
}
function redraw(dt){
  if(!world||!sim||!hero)return;
  const target=bossShot>0?{x:world.enemySpawns[0]?.x||0,z:world.enemySpawns[0]?.z||0}:hero;
  const k=1-Math.exp(-dt*(bossShot>0?2.3:6.8));
  cam.x+=(target.x-cam.x)*k;cam.z+=(target.z-cam.z)*k;
  const aspect=window.innerWidth/window.innerHeight,desired=(place==='village'?11.2:10.6)*Math.max(1,1.55/aspect);
  cam.size+=((bossShot>0?6.8:desired)-cam.size)*k;
  const j=shake>0?Math.sin(clock*135)*shake*.44:0;
  gl.render({...cam,x:cam.x+j,setting:place==='village'?1:2},epoch+':'+sim.locked,g=>{world.draw(g,0,sim.locked);drawScenery(g,world)},g=>{
    world.drawDynamic?.(g,clock,sim.locked);
    if(place==='village'){
      npc(g,'elder',.85,3.75,-.5,clock);
      const z=.5+2.0*Math.sin(clock*.35);npc(g,'villager',3.85,z,Math.cos(clock*.35)>0?0:Math.PI,clock,.52);
    }
    if(bossShot>0)confrontations[r().church][3].forEach((role,i)=>{
      const e=world.enemySpawns[i]||{x:i*2,z:-2};npc(g,role,e.x,e.z,i?-.75:.2,clock)
    });
    if(place==='church'&&!sim.locked)for(const d of world.doors){const n=r().map?.rooms.find(q=>q.id===d.target);if(n)drawGateMark(g,d,n.kind,clock)}
    for(const o of ctxObj){
      if(o.type==='promise'){g.taper(o.x,.145,o.z,.52,.45,.27,'#886e55',8);g.taper(o.x,.30,o.z,.47,.44,.06,'#d4b579',8)}
      drawLoot(g,o.x,o.z,o.id,clock);
    }
    for(const a of sim.actors){shadow(g,a);drawModel(g,a,clock);if(a!==hero&&!a.ally)drawHealth(g,a)}
    drawFx(g,sim.fx,clock)
  });updateSigns()
}
function loop(ts){
  const dt=Math.min(.055,Math.max(0,(ts-(prev||ts))/1000));prev=ts;
  const portrait=matchMedia('(orientation: portrait)').matches;
  const track=mode==='film'?['shore','vision','writing','letter'][Math.max(0,lastShot)]:mode==='ending'?'ending':mode!=='world'?'menu':place==='village'?'village':sim?.locked?(here()?.kind==='boss'?'boss':'battle'):'shrine';
  scoreScene(portrait||document.hidden?'menu':track);audioStep();
  if(!portrait&&!document.hidden){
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
      shake=Math.max(0,shake-dt)
    }
  }
  requestAnimationFrame(loop)
}
$('play').onclick=()=>start(slot);$('slots').onclick=slots;$('guide').onclick=()=>guide(startTitle);$('settings').onclick=settings;
$('fullscreen').onclick=()=>landscape(true);$('skip').onclick=()=>mode==='ending'?endEpilogue():endFilm();$('panelBack').onclick=()=>back?.();
$('pause').onclick=pause;$('interact').onclick=()=>{if(mode==='world'&&!transitionAction)nearbyAction(focus)};
const skillNames={sword:['보좌의 번개','회오리바람'],greatsword:['불기둥','반석'],bow:['생수','여리고의 나팔'],scales:['보좌의 번개','다메섹의 빛'],wand:['회오리바람','불기둥']};
function cast(i){if(mode==='world'&&!bossShot&&!transitionAction&&sim?.useSkill(i)){sound('vision');updateHUD()}}
function potion(){if(mode!=='world'||practice||!sim||bossShot||transitionAction)return;if(consumePotion(s,hero.hp)){hero.hp=r().hp;save();updateHUD();sound('gift')}}
function largeMap(){
  if(mode!=='world'||!sim||transitionAction)return;
  panel('지도',place==='village'?'마을의 길':churchNames[r().church]||'수련장','',returnWorld);
  const map=document.createElement('canvas');map.width=420;map.height=225;
  map.style.cssText='max-width:100%;max-height:42dvh;object-fit:contain';$('panelBody').append(map);paintMap(map,r(),world,hero);
  action('지도 덮기',returnWorld,'secondary')
}
$('mapMini').onclick=largeMap;$('bag').onclick=inventory;$('skill1').onclick=()=>cast(0);$('skill2').onclick=()=>cast(1);$('potion').onclick=potion;
function setJoy(e){
  const b=$('joystick').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*.39),y=(e.clientY-b.top-b.height/2)/(b.height*.39),d=Math.max(1,Math.hypot(x,y));joy=[x/d,y/d];$('stick').style.transform='translate(calc(-50% + '+joy[0]*b.width*.29+'px),calc(-50% + '+joy[1]*b.height*.29+'px))'
}
function press(which){
  if(mode!=='world'||!sim||bossShot>0||transitionAction)return;
  if(which==='attack')sim.attackDown();
  if(which==='mobility'){sim.mobilityDown();if(hero.wings)sound('dash')}
}
function release(which){if(!sim||mode!=='world')return;if(which==='attack'){sim.attackUp();sound('swing')}if(which==='mobility')sim.mobilityUp()}
for(const id of ['joystick','attack','mobility']){
  const b=$(id);b.onpointerdown=e=>{if(held.has(id)||mode!=='world')return;e.preventDefault();unlockSound();b.setPointerCapture(e.pointerId);held.set(id,e.pointerId);b.classList.add('pressed');if(id==='joystick')setJoy(e);else press(id)};
  b.onpointermove=e=>{if(id==='joystick'&&held.get(id)===e.pointerId)setJoy(e)};
  b.onpointercancel=e=>{if(held.get(id)!==e.pointerId)return;resetInput()};
  b.onlostpointercapture=e=>{if(held.get(id)!==e.pointerId)return;held.delete(id);b.classList.remove('pressed');if(id==='joystick'){joy=[0,0];$('stick').style.transform='translate(-50%,-50%)'}else release(id)}
}
document.addEventListener('keydown',e=>{
  if((mode==='film'||mode==='ending')&&e.code==='Escape'){mode==='ending'?endEpilogue():endFilm();return}
  if(mode!=='world')return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyK','KeyE','Escape','ShiftLeft'].includes(e.code))e.preventDefault();
  if(keys.has(e.code))return;keys.add(e.code);
  if(e.code==='Space'||e.code==='KeyJ')press('attack');
  if(e.code==='ShiftLeft'||e.code==='KeyK')press('mobility');
  if(e.code==='KeyU')cast(0);if(e.code==='KeyL')cast(1);if(e.code==='KeyQ')potion();
  if(e.code==='KeyI')inventory();if(e.code==='KeyM')largeMap();
  if(e.code==='KeyE'&&focus)nearbyAction(focus);if(e.code==='Escape')pause()
});
document.addEventListener('keyup',e=>{if(!keys.delete(e.code))return;if(e.code==='Space'||e.code==='KeyJ')release('attack');if(e.code==='ShiftLeft'||e.code==='KeyK')release('mobility')});
window.addEventListener('blur',()=>{if(mode==='world')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='world')pause()});
document.addEventListener('contextmenu',e=>{if(mode==='world')e.preventDefault()});
matchMedia('(orientation: portrait)').addEventListener('change',()=>resetInput());
$('gameCanvas').addEventListener('webglcontextlost',e=>{e.preventDefault();if(s)save();panel('WEBGL','그래픽 연결이 끊겼습니다','마지막 완료한 방에 기록이 남아 있습니다.');action('다시 열기',()=>location.reload())});
startTitle();requestAnimationFrame(loop);
