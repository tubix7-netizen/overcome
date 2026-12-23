import {normalizeWeave,weaveEffects} from './weave.js';
import {saveFit,wearFit} from './fits.js';
import {fusionFor} from './weave-paths.js';
import {checkName,nameHint} from './pilgrim-name.js';
import {churchRank,forgeStatus} from './church-balance.js';
import {enemyBarHeight} from './enemy-labels.js';
import {suggestedGate,walkedDoor} from './passages.js';
import {cardStorage,importPreviousSlots} from './card-storage.js';
import {softwareDisplay} from './flow-display.js';
import {editionLink} from './edition-link.js';
import {rareSites,rareId} from './rare-sites.js';
import {activeSite,takeGift,turnSite} from './rare-gifts.js';
import {showRarePanel} from './rare-panel.js';
import {labPowers,labEquipmentLook,labSetEffects,labGear} from './lab-gear.js';
import {labWeave,labWeaveStats} from './lab-weave.js';
import {showLegends} from './legend-gallery.js';
import {favor,localFavor,deliver,atBakery,changeCat,findShell} from './village-post.js';
import {catGreeting,displayPost,displayPet,displayReward,displayQuill} from './post-view.js';
import {makeCat,stepCat,drawCat,greetCat,greetPose,villageCatMode,stepYardCat,canVisitCat,playWithCat} from './lantern-cat.js';
import {drawFair,animateFair,setFairLights} from './lantern-fair.js';
import {playFairSong} from './fair-song.js';
import {shellSite,drawShell} from './tidal-shell.js';
import {homeAction,homeRecord,furnish,homeEditor,homeMemories,makeHome} from './hearth.js';
import {townGoal,promenade,townSelector,destinations} from './village-streets.js';
import {labWorkshop} from './secret-menu.js';
import {titleScene} from './title-scene.js';
import {hasSpells,spellKeys,spellRoles,elementIds,makeSpell,draftElements,chooseSpell,spellAt,spellLabel,spellGuide} from './spellbook.js';
import {promotionTalents,retireMageTechniques} from './growth.js';
import {firstGuides,discoverGuide} from './first-guide.js';
import {prepareIconArt} from './icon-art.js';
import {prepareHiddenMission,missionObjectVisible,beginSideMission,useMissionStation,spillMissionWater,sideMissionHint,drawSideMission} from './hidden-missions.js';
import {doorKind,explored,pathToService} from './service-route.js';
import {legends,availableScriptures,scriptureChapters,starterScriptureId} from './treasures.js';
import {relicIcon,gearIcon,abilityIcon,setSkillArt,skillArt} from './reward-icons.js';
import {travelMap,courtBadge} from './travel.js';
import {coinsAt,updateCoins,pullFieldGold,drawCoins,drawGear,drawChest,drawFieldLoot} from './collection.js';
import {createRenderer,setFlashTint} from './renderer.js';
import {drawEnemyStatus} from './hit-vfx.js';
import {fieldFrame,fieldSize} from './field-camera.js';
import {drawModel} from './models.js';
import {makeWorld} from './world.js';
import {pilgrimagePlan} from './room-archetypes.js';
import {drawScenery} from './scenery.js';
import {createFight} from './fight.js';
import {closeMotion,openMotion} from './motion-stage.js';
import {journalPages} from './journal-pages.js';
import {drawFx,drawDefenseShells,drawTelegraphs,drawHostileOutlines,combatLights,shadow,drawLoot,paintMap,stepFx,drawFxSprites,drawContacts,screenFlash,resetFx,resetCombatLights,captureBladePose} from './effects.js';
import {stepAfterimages,drawAfterimages,resetAfterimages} from './afterimage.js';
import {drawWrath,drawWrathBodies,drawWrathGhosts,stepWrath} from './wrath-vfx.js';
import {settleTalents,talentLore,talentOffers,talentRankOf,talentStats} from './talents.js';
import {showTalentShop} from './talent-panel.js';
import {sizeOf,watchSize} from './view-size.js';
import {makePace} from './frame-pace.js';
import {closeTouchSheet,installTouchInput} from './touch-input.js';
import {armReach,reachDistance} from './reach.js';
import {stepSparks,warmStrike} from './strike-sparks.js';
import {drawGlory,drawSongs,stepSongs} from './song-vfx.js';
import {stepWorldFx,drawWorldSprites,drawHazardCues} from './world-vfx.js';
import {enemyLifecycle,drawEnemyLifecycleSprites} from './enemy-lifecycle.js';
import {introLength,renderIntro} from './cinema.js?v=living-courts1';
import {bellLength,renderThirdBell} from './third-bell.js';
import {endingLength,renderEnding} from './ending.js?v=krv1961';
import {confrontations,drawGateMark,drawHealth,gateMarkColor} from './direction.js';
import {roomExperience,recordDefeat,applyStartingGrowth,graceOptions,chooseGrace,prepareGraceLot,rerollGrace,growthHero,useRevive,consumeQuickPotion,grantBossGrace,isOpeningGrace,OMENS,fruitBlooms} from './growth.js';
import {canUseQuickPotion,equipPotion,grantPotion,potionCount,potionDescription,potions,roomPotion,selectedPotion} from './potions.js';
import {roomRandom} from './pilgrimage-economy.js';
import {wornItems,sweepGear,ensureGear,settleStones,gearStats,equipmentLook,compareGear,inventoryItems,equipItem,gearUpgrades,earnLoot,claimLoot,shopOffers,buyOffer,workshopOffers,upgradeItem,sellItem,salvageGear,reforgeGear,imprintOptions,imprintGear,imprintCost,recordGearName,marketSpoils,sellSpoils,isGrand,engraveOptions,engraveItem,releaseEngraving,engraveCapacity,engravedGear} from './equipment.js';
import {spoils} from './spoils.js';
import {ringFairBell,singNote,purr,sound,enableSound,enableMusic,setVolumes,muffleMusic,unlockSound,scoreScene,audioStep,setHaptics,hapticsSupported,combatFeedback,controlFeedback,tapPulse} from './sound.js';
import {arts,artNames,artName,artEffect,artUnlocked,callingCards,callingPath} from './arts.js';
import {draftTrack,describeUpgrade,milestone,showAwakenings} from './build-progress.js';
import {gearPower,gearLink} from './gear-powers.js';
import {bellRoles,bellDate,bellRecords,bellKey,beginBells,freshBellStage,bellStats,chargeBell,clearBell,pickBell,finishBells} from './bell-trial.js';
import {showLabScore} from './lab-score.js';
import {createLabMeter} from './lab-meter.js';
import {bellLobby,bellDraft,bellReport,bellControl,trialTabs,sanctuaryLobby,sanctuaryDraft,sanctuaryReport,showBlessings} from './bell-menu.js';
import {beginSanctuaries,clearSanctuary,chooseBlessing,sanctuaryKey,sanctuaryRecords,recordSanctuaries,sanctuaryStats,sanctuaryTime,sanctuaryTotal} from './sanctuary-run.js';
import {showFieldGuide,showLoadout,trialRack} from './journey-ui.js';
import {updateGearHud} from './gear-hud.js';
import {quiet,replayClass} from './quiet-dom.js';
import {augmentPath} from './augments.js';
import {equipTechnique,selectedTechnique,techniqueChoices} from './techniques.js';
import {summonFor,summonForm} from './summons.js';
import {chooseStarterUtility,starterUtilityChoices} from './starter-utility.js';
import {equipTechniqueForm,selectedTechniqueForm} from './technique-forms.js';
import {buildCardHint,recommendedBuild} from './build-guide.js';
import {chargeName,maxMana,skillCost,ridingStyle} from './combat-builds.js';
import {skillCooldownSeconds} from './gear-builds.js';
import {showInventory,showSkillReference} from './inventory-menu.js';
import {showChestView,stopChestView} from './sealed-chest.js';
import {hasDeparted} from './pilgrimage-legacy.js';
import {honorTitle} from './pilgrim-honors.js';
import {chestKeyNames,keyWallet,davidKeyCount,chestOffer,roomChestOffers,openKeyChest} from './chest-keys.js';
import {showClassSelection,showGearComparison,showChronicle} from './journey-panels.js';
import {scriptureMilestoneList} from './scripture-milestones.js';
import {gleanFoe,sheafGrade} from './gleaning.js';
import {dealLot,lotDue,createSweepCount,freePoints,gearMasteryText,masteryBuild,sweepBonus,sweepWords,masteryLore,masteryProgress,openForks,gearRanks,temper} from './mastery.js';
import {createMasteryHud,masteryKicker,showLot,showMastery} from './mastery-panel.js';
import {createGleaningHud} from './gleaning-hud.js';
import {spawnEnemyLoot,spawnSheaf,queueBrokenPropLoot,groundLootObjects,claimGroundLoot,restoreGroundPositions,celestialSaddleName,trophyCatalog} from './loot.js';
import {showBazaar,showPilgrimEvent,showWorkshop,showHunt} from './pilgrimage-market.js';
import {showWaterworks,waterworksProgress} from './waterworks.js';
import {commissionHunt,huntOptions,huntTarget} from './hunt.js';
import {treeBuild,treeStats,treeWater} from './tree.js';
import {showTree} from './tree-panel.js';
import {beginClimb,clearRung,endClimb,isBethel,ladderFoes,ladderOpen,ladderRecord,ladderStats,takeBurden,takeGrace} from './ladder.js';
import {showBethel,showLadderDraft,showLadderEnd,showLadderLobby} from './ladder-panel.js';
import {showFoundation} from './foundation-panel.js';
import {ownedStones,stoneText} from './foundation.js';
import {gainPiece,openVoices,pieceText,ripenSongs,songName,songReady,songGlory,songStages,songStore,songVoice} from './songs.js';
import {createSongHud,showSongs,songGlyph,songLore} from './song-panel.js';
import {closeSongStage} from './song-stage.js';
import {villageStations,villageServiceOptions,prepareInVillage} from './village-care.js';
import {awaitingPromotion} from './journey.js';
import {showProphecyBook,showVillageService} from './village-services.js';
import {canWriteProphecy,deleteProphecy,maxProphecies,prophecyEntries,prophecyResources,restoreProphecy,writeProphecy} from './prophecy.js';
import {saddleLore,sourceNote,trophyLore} from './item-lore.js';
import {encounterBattle} from './encounters.js';
import {CAMPAIGN,CHURCH_IDS,pilgrimBuild,weaponLabels,promotionWeapons} from './campaign.js?v=krv1961';
import {scripture,scriptureAttribution} from './scripture.js';
import {createRhythm,attackPrompt} from './rhythm.js';
import {createClash} from './clash.js';
import {climbPath,createMoments} from './hero-moments.js';
import {stairHeight} from './ladder-world.js';
import {createImpactResponse,drawFocus,readFeel} from './battle-feel.js';
import {createVitals} from './vitals-glass.js';
import {openCombatSettings} from './combat-options.js';
import {screenMovement,bindPointerControl,pressNearestControl,requestLandscape,scenePoint,stickMotion,followStick,fitStage,guardStageSelection} from './landscape.js';
import {paintPilgrimArtwork,paintSpeakerArtwork,setPilgrimPortraitImage,speakerPortrait,updateBossPortrait,warmInitialPortraits,warmArrivalPortraits,warmPilgrimPortrait,warmRegionPortraits} from './portrait.js';
import {dialogueLine} from './dialogue-stage.js';
import {blessingIcon,drawSanctuary} from './blessing-art.js';
import {blessingChance,loadSlot,normalizeState,saveSlot,deleteSlot,newGame,setPilgrim,pilgrimName,abandonChurch,startChurch,visitRoom,clearRoom,claimPromise,chooseClass,die,newRun,rewardOptions,availableAreas,churchBlessings,selectDifficulty,cycleInfo,PROMISES,vows,setVow,canSetVows,setTribulation,bossSealStatus,eventOptions,resolveEvent,discoverAntipas,antipasExit,turnWaterworksRoom,claimWaterworksRoom} from './journey.js';

const $=id=>document.getElementById(id);
const screenShape=matchMedia('(orientation: portrait)');
const game=$('game');
guardStageSelection(game);
const gameSize=watchSize(game);
installTouchInput(game,()=>screenShape.matches);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const captionReference=$('captionReference');
captionReference.title=scriptureAttribution;
const scriptureReference=reference=>reference?reference+' · 개역한글':'';
fitStage();
for(const target of [window,window.visualViewport].filter(Boolean))target.addEventListener('resize',()=>fitStage());
addEventListener('orientationchange',()=>setTimeout(fitStage,250));
const churchNames=Object.fromEntries(Object.entries(CAMPAIGN).map(([id,area])=>[id,area.name]));
const rooms={...Object.fromEntries(Object.entries(rareSites).map(([k,v])=>[k,v.title])),antipasTrial:'증인의 피난처',entry:'순례길 입구',normal:'순례길',elite:'정예의 방',mid:'파수꾼의 방',rest:'로뎀나무',treasure:'보물 창고',shop:'상인',workshop:'브살렐의 공방',boss:'보스의 성소',event:'길 위의 사건',waterworks:'물길의 방',ordeal:'파수의 시험'};

const names=weaponLabels;
const finaleIds=['inner','babylon','spirit'];
const finalTarget=()=>finaleIds.includes(r().church)?r().church:availableAreas(s).find(id=>finaleIds.includes(id));
const read=k=>{try{return cardStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{cardStorage.setItem(k,v)}catch{}};
let slot=Math.max(1,Math.min(3,Number(read('wao-active'))||1)),s,gl,hero,world,sim,village;
let mode='title',place='village',practice=false,epoch=0,clock=0,prev=0,elapsed=0,lastShot=-1,back=null,doorGrace=0;
const arrivalLength=3.2;
let arrivalTime=0;
let showGearHints=read('wao-gear-hints')!=='off';
let enabled=read('wao-sound')!=='off',musicEnabled=read('wao-music')!=='off',hapticsEnabled=read('wao-haptics')!=='off';
const storedVolume=(key,fallback)=>{const v=Number(read(key));return read(key)!==null&&Number.isFinite(v)?Math.max(0,Math.min(1,v)):fallback};
let effectVolume=storedVolume('wao-sfx-volume',1),musicVolume=storedVolume('wao-music-volume',1);
const feel=readFeel(read('wao-combat-feel'));
const impact=createImpactResponse(feel),moments=createMoments(feel),clash=createClash(),rhythm=createRhythm();
let timeToast=0,cam={x:0,z:0,y:1,size:12},lastHud=0,lastFoot=0,ctxObj=[],labels=[];
let transition=0,veilHeld=false,transitionAction=null,captionEnd=0,captionNext=null;
const churchEntrance=$('churchEntrance');
let churchEntranceUntil=0;
const vitals=createVitals($('vitalsFx'),$('criticalHp'),()=>sound('heartbeat'));
let damageFlash=0;
let scoreAt=-Infinity;
let lootSlow=0;
// Particle density follows the device: a slow frame thins sparks and smoke.
let frameCost=1/60,fxQuality=1;
const renderScales=[1,.88,.75,.64],pace=makePace(renderScales.length);
let renderLevel=0;
const goldFlights=new Map(),dropPops=new Map(),sweepCount=createSweepCount();
// Pieces picked up since the pilgrim last looked at the satchel.
const newFinds=new Set();let findsChanged=false;
let coins=[],collectBursts=[],pendingPickup=null,pickupQueue=[],fieldChanged=false;
let guestLab=false,landing=null,ascent=null;
let interactionPress=null,attackOwner=null,mobilityOwner=null,passageCharge=null;
const keys=new Set(),held=new Map();let joy=[0,0],joyAnchor=null,joyWidth=0;
const r=()=>s.run, here=()=>r().map?.rooms.find(q=>q.id===r().map.current);
let villageTrail,townRoute=null,festivalAt=-99;
const companion=makeCat();
const catTag=catGreeting(visitCat);
$('joystick').after(catTag.root);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visible=(id,yes)=>{$(id).hidden=!yes};
function save(){
  if(guestLab)return true;
  if(s?.run?.clearedChurches?.length)s.homeDecor=homeRecord(s);
  const stored=saveSlot(slot,s);
  if(!stored)toast('저장 공간을 사용할 수 없습니다. 현재 탭의 기록으로 계속합니다.');
  return stored;
}
function toast(t,sec=3,art){
  const node=$('toast');
  if(!node.hidden&&node.textContent===t)return;
  node.classList.remove('legend-toast','epic-toast');
  if(art){
    const label=document.createElement('span');label.textContent=t;
    node.replaceChildren(art,label);
  }else node.textContent=t;
  node.hidden=false;timeToast=mode==='world'&&sim?.locked?Math.min(1.5,sec):sec;
}
function scriptureAwardSince(previous=[]){
  if(previous===s.scriptureChapters)return '';
  const awards=availableScriptures(s).filter(id=>!previous.includes(id));
  return awards.length?'태초 말씀 획득 · '+awards.map(id=>scriptureChapters[id].name).join(' · '):'';
}
function showScriptureAward(receipt){
  if(!receipt)return;
  const row=document.createElement('p'),text=document.createElement('strong');
  text.textContent=receipt;
  row.setAttribute('role','status');
  row.append(text);$('panelBody').append(row);
}
const panelTip=document.createElement('aside');
panelTip.className='first-guide';panelTip.hidden=true;$('panelTitle').after(panelTip);
const fieldTip=document.createElement('aside');
fieldTip.className='first-guide field-guide';fieldTip.hidden=true;fieldTip.setAttribute('role','status');$('guidance').append(fieldTip);
let guideUntil=0;
function openingProjectileLesson(h){
  if(!world?.openingDrill||!sim?.locked)return false;
  if(world.openingParryUntil>clock)return true;
  const {wave}=h??sim.hud();
  return wave<=1&&(sim.elapsed<.40||sim.actors.some(a=>a.role==='opening_archer'&&a.hp>0));
}
function firstGuide(key,node=fieldTip){
  if(node===fieldTip&&openingProjectileLesson())return;
  if(!discoverGuide(s,key))return;
  const [name,copy]=firstGuides[key],label=document.createElement('strong'),words=document.createElement('span');
  label.textContent='처음 안내 · '+name;words.textContent=copy;
  node.replaceChildren(label,words);node.dataset.topic=key;node.hidden=false;
  if(node===panelTip){
    node.setAttribute('role','note');
    const close=document.createElement('button');close.type='button';close.textContent='확인';
    close.setAttribute('aria-label',name+' 안내 확인');
    close.onclick=()=>{node.hidden=true};node.append(close);
  }else guideUntil=clock+9;
  save();
}
function witnessDialogue(lines,then){
  const show=dialogueLine($('panelBody'),'witness-dialogue');
  function page(index){
    const [voice,line]=lines[index],isHero=voice==='hero';
    const speaker=isHero?pilgrimName(s):'안디바';
    show(speaker,line,isHero);
    converse(speaker,isHero?{heroSpeaking:true,partner:'안디바',hero:'resolved'}:{hero:'alert'});
    const actions=$('panelActions'),focus=actions.contains(document.activeElement);
    actions.replaceChildren();
    if(index===lines.length-1)then();
    else action('다음 대화',()=>page(index+1));
    if(focus)actions.firstElementChild?.focus({preventScroll:true});
  }
  page(0);
}
function resetStick(){
  joy=[0,0];joyAnchor=null;
  $('joystick').hidden=true;
  $('joystick').style.setProperty('--pull','0');
  $('stick').style.transform='translate(-50%,-50%)';
}
function resetInput(){
  keys.clear();resetStick();interactionPress=attackOwner=mobilityOwner=passageCharge=null;
  const captures=[...held];held.clear();
  for(const [id,pointer] of captures){
    const element=$(id);
    try{if(element.hasPointerCapture?.(pointer))element.releasePointerCapture(pointer)}catch{}
    element.classList.remove('pressed');
  }
  for(const button of $('controls').querySelectorAll('.tapped,.rejected,.pressed'))button.classList.remove('tapped','rejected','pressed');
  sim?.move(0,0);sim?.mobilityUp();sim?.cancelInput?.();readCommands(0);impact.interrupt()
}
function display(next){
  closeTouchSheet();
  if(next!==mode){resetInput();panelTip.hidden=true;delete panelTip.dataset.topic;fieldTip.hidden=true}
  if(next!=='world')churchEntrance.hidden=true;
  mode=next;
  game.classList.toggle('menu-stage',next==='panel'&&!world);
  if(next!=='panel'){stopChestView();closeMotion();closeSongStage()}
  const toastHost=next==='world'?$('guidance'):game;
  if($('toast').parentNode!==toastHost)toastHost.append($('toast'));
  const cinema=['film','arrival','ending','third-bell'].includes(mode);
  for(const [id,test] of Object.entries({title:'title',panel:'panel',hud:'world',controls:'world'}))visible(id,mode===test);
  visible('caption',cinema&&mode!=='arrival');visible('skip',cinema);
  if(cinema){$('caption').dataset.presentation=next==='film'?'prologue':'cinematic';visible('captionAdvance',false)}
  $('game').classList.toggle('cinematic',cinema);if(next!=='world')hideSigns();
}
function action(txt,fn,cls='primary',desc=''){
  const b=document.createElement('button');b.className=cls;b.type='button';b.textContent=txt;
  if(['다음 대화','닫기','계속하기','순례 계속하기'].includes(txt))b.dataset.dialogueAdvance='';
  if(desc){const sub=document.createElement('small');sub.textContent=desc;b.append(sub)}
  b.onclick=()=>{unlockSound();sound('interact');fn()};$('panelActions').append(b);return b
}
const panelMarks={
  'combat-options':'settings',settings:'settings',guide:'book',slots:'slots',inventory:'slots',journal:'book',chronicle:'book',danger:'slots',pause:'pause',lab:'duel','lab-score':'duel',
  'skill-reference':'book',arts:'sword',loot:'wing',calling:'wing',travel:'route',atlas:'route',
  hunt:'duel',ordeal:'duel','church-letter':'book','letter-archive':'book',prophecy:'book','scripture-selection':'book',
  tree:'tree',songs:'music',mastery:'sword',foundation:'gem',ladder:'ladder',forge:'hammer',workshop:'hammer',altar:'wing','rare-chamber':'wing','legend-gallery':'book',market:'scale',trade:'scale',talents:'scale',camp:'fire',waterworks:'water'
};
function insignia(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('class','icon panel-insignia');
  use.setAttribute('href','#ico-'+id);svg.append(use);return svg;
}
function panel(kicker,title,text,goBack,tone='default',topic=tone){
  stopChestView();closeMotion();closeSongStage();display('panel');$('panel').classList.remove('conversing','creating','resident-dialogue','record-manager','record-confirm');$('panel').dataset.tone=tone;$('panel').dataset.topic=topic||'';delete $('panel').dataset.voice;delete $('panel').dataset.prize;back=goBack;visible('panelBack',!!back);$('panelKicker').textContent=kicker;$('panelTitle').textContent=title;
  if(kicker)$('panelKicker').prepend(insignia(panelMarks[tone]||'star'));
  $('panelBody').textContent=text;$('panelActions').replaceChildren();
  for(const el of [$('panelBody'),$('panelActions'),document.querySelector('.panel-card')])el.scrollTop=0;
  if(panelTip.dataset.topic!==topic){panelTip.hidden=true;delete panelTip.dataset.topic;firstGuide(topic,panelTip)}
}
function startTitle(){
  bells=null;lastMeasures={};
  if(guestLab){guestLab=false;s=null;hero=null;practice=false;labSetup=null}
  landing=ascent=null;transition=0;transitionAction=null;darkSteps.length=0;$('sceneFade').style.opacity=0;display('title');visible('toast',false);sim=null;world=null;back=null;refreshTitle()}
function initRender(){
  if(gl)return true;
  try{const canvas=$('gameCanvas');gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})?createRenderer(canvas):softwareDisplay(canvas);gl.warm?.();vitals.warm();return true}catch(e){panel('WEBGL','3D 화면을 열 수 없습니다',e.message,startTitle);action('타이틀로',startTitle);return false}
}
function setAudio(){
  setVolumes({effects:effectVolume,music:musicVolume});
  enableSound(enabled);
  enableMusic(musicEnabled);
  setHaptics(hapticsEnabled);
  unlockSound();
}
function start(n,fresh=false,difficulty='normal'){
  setAudio();requestLandscape(true);if(!initRender())return;slot=n;write('wao-active',String(n));s=fresh?newGame():loadSlot(n);if(!s){startTitle();return}
  if(fresh){selectDifficulty(s,difficulty);s.villageArrivalPending=true;save()}
  applyStartingGrowth(s);ensureGear(s);village=makeWorld({kind:'village'});if(!s.prologueRead){film();return}resumeSlot()
}
function toggleMusic(){
  musicEnabled=!musicEnabled;
  write('wao-music',musicEnabled?'on':'off');setAudio();musicStatus();
}
function musicStatus(){
  $('titleMusic').setAttribute('aria-pressed',String(musicEnabled));
  $('titleMusic').title=musicEnabled?'배경음 끄기':'배경음 켜기';
}
function refreshTitle(){
  musicStatus();
  const records=[1,2,3].filter(n=>loadSlot(n));
  $('continueGame').disabled=!records.length;$('continueGame').hidden=!records.length;
  $('newGame').classList.toggle('primary',!records.length);$('newGame').classList.toggle('secondary',!!records.length);
  $('continueGame').title=records.length?'마지막 여정에서 다시 시작':'이어갈 기록이 없습니다';
}
function pilgrimScenery(container){
  const scene=document.querySelector('#title .cover canvas');
  const sky=document.createElement('canvas');
  sky.width=scene.width;sky.height=scene.height;
  sky.getContext('2d').drawImage(scene,0,0);
  sky.className='pilgrim-scenery';container.append(sky);
}
// Always use the same numbered positions, portraits and church seals in the
// three record views. Only the explicit final action can remove a record.
function paintRecord(card,st,n,mode){
  card.dataset.number=n;
  card.dataset.state=st?'saved':'empty';
  pilgrimScenery(card);
  const line=(cls,text)=>{
    const el=document.createElement('span');el.className=cls;el.textContent=text;card.append(el);return el;
  };
  line('record-index','기록 '+n);
  if(!st){
    if(mode==='new')line('record-plus','').setAttribute('aria-hidden','true');
    else line('record-empty-mark','').append(insignia('slots'));
    line('record-name','빈 기록');
    line('record-cycle',mode==='new'?'새 여정 시작':'저장된 순례 없음');
    return;
  }
  if(n===slot)line('record-latest','마지막 기록');
  const run=st.run,cleared=run.clearedChurches;
  if(st.pilgrim){
    const portrait=document.createElement('img');portrait.alt='';portrait.className='record-portrait';
    setPilgrimPortraitImage(portrait,st.pilgrim.gender,equipmentLook(st));card.append(portrait);
  }
  line('record-name',st.pilgrim?.needsName?'이름 다시 정하기':st.pilgrim?.name||'이름 없는 순례자');
  line('record-calling',(labCallingNames[run.weapon]||'검사')+' · 레벨 '+(run.level||1));
  const placeName=!run.visitingVillage&&churchNames[run.church]||'순례자의 쉼터';
  line('record-location',placeName+' · 정화 '+cleared.length+'/7');
  const seals=line('record-seals','');
  seals.setAttribute('aria-hidden','true');
  for(const id of CHURCH_IDS){
    const jewel=document.createElement('i');
    jewel.classList.toggle('lit',cleared.includes(id));
    jewel.title=churchNames[id]+(cleared.includes(id)?' 정화 완료':' 미정화');seals.append(jewel);
  }
  line('record-cycle',cycleLabel(st));
  if(mode==='manage')line('record-check','삭제 전 확인').prepend(insignia('chevron'));
}
function slotGrid(records,mode,pick){
  records.forEach((st,i)=>{
    const n=i+1,card=action('',()=>pick(n,st),'record-card');
    card.disabled=mode==='new'?!!st:!st;
    paintRecord(card,st,n,mode);
  });
}
function selectSlot(fresh){
  prepareIconArt('skill-motifs');
  const records=[1,2,3].map(n=>loadSlot(n));
  const hint=records.every(Boolean)?'모든 기록이 찼습니다. 기존 기록을 삭제하면 새 여정을 시작할 수 있습니다.':'새 여정을 담을 빈 기록을 고르세요.';
  panel('순례 기록',fresh?'새로 하기':'이어하기',fresh?hint:'이어서 걸을 여정을 고르세요.',startTitle,'slots');
  slotGrid(records,fresh?'new':'resume',n=>start(n,fresh));
  if(records.some(Boolean))action('기록 삭제',()=>manageRecords(()=>selectSlot(fresh)),'secondary');
}
function manageRecords(ret,focusSlot){
  const records=[1,2,3].map(n=>loadSlot(n)),any=records.some(Boolean);
  panel('순례 기록','기록 삭제',any?'삭제할 기록을 고르세요. 다음 화면에서 한 번 더 확인합니다.':'아직 저장된 기록이 없습니다.',ret,'slots',null);
  $('panel').classList.add('record-manager');
  slotGrid(records,'manage',(n,st)=>confirmRecord(n,st,ret));
  const close=$('panelBack');
  if(focusSlot){
    const card=$('panelActions').querySelector('.record-card[data-number="'+focusSlot+'"]');
    (card&&!card.disabled?card:close).focus({preventScroll:true});
  }
}
function confirmRecord(n,st,ret){
  const cancel=()=>manageRecords(ret,n);
  panel('순례 기록 · 삭제 확인',n+'번 기록을 지울까요?','',cancel,'slots',null);
  $('panel').classList.add('record-confirm');
  const card=document.createElement('div');card.className='record-card';
  paintRecord(card,st,n,'confirm');
  const note=document.createElement('div');note.className='record-loss';
  const warning=document.createElement('strong');warning.textContent='삭제하면 복구할 수 없습니다.';
  const what=document.createElement('p');what.textContent='이 기록의 순례 진행도와 장비, 카드, 예언서가 모두 사라집니다.';
  const other=document.createElement('span');other.textContent='다른 번호의 기록은 그대로 유지됩니다.';
  note.append(warning,what,other);
  $('panelBody').append(card,note);
  const keep=action('취소',cancel,'secondary');
  action('기록 '+n+' 삭제',()=>{
    if(!deleteSlot(n)){toast('이 브라우저에서 기록을 지울 수 없습니다.');return}
    if(n===slot){slot=[1,2,3].find(k=>loadSlot(k))||1;write('wao-active',String(slot))}
    manageRecords(ret,n);toast('기록 '+n+'을 삭제했습니다.');
  },'danger');
  keep.focus({preventScroll:true});
}
function guide(ret){
  panel('현장 수첩','게임 방법','',ret,'guide');
  const record=ret===startTitle?null:s;
  const seen=new Set((record?.firstGuidesSeen||[]).filter(key=>Object.hasOwn(firstGuides,key)));
  // Completed side stories in older saves predate their notebook pages.
  for(const [id,completed] of Object.entries(record?.completedSideMissions||{})){
    const key='mission-'+id;
    if(completed===true&&Object.hasOwn(firstGuides,key))seen.add(key);
  }
  showFieldGuide($('panelBody'),[...seen].map(key=>firstGuides[key]),insignia);
}
const audioCredits=[
  '음악: "Agnus Dei X", "Jesu, Joy of Man\'s Desiring", "Lasting Hope", "Gregorian Chant", "Lord of the Land", "Five Armies", "Curse of the Scarab", "Final Battle of the Dark Wizards" Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/',
  '음악: "Fantasy Choir 2" cesisco (OpenGameArt, CC0)',
  '효과음·환경음: "Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. 잘라 내고 음량을 맞춰 사용했습니다.',
  '효과음·환경음: MedicineStorm(칼날 부딪힘), PagDev(모닥불), Bashar3A(바람) (OpenGameArt, CC0) · 그 밖의 효과음은 Pixabay Content License'
];
function settings(ret=startTitle){
  panel('설정','소리와 조작','',ret,'settings');
  const controls=document.createElement('div');
  controls.className='field-settings';
  for(const [id,label,description,isOn,toggle,available] of [
    ['sound','효과음','공격, 충돌과 상호작용 소리',()=>enabled,()=>{
      enabled=!enabled;write('wao-sound',enabled?'on':'off');setAudio();
    },true],
    ['music','배경음','장면에 따라 바뀌는 음악',()=>musicEnabled,toggleMusic,true],
    ['haptics','진동','대시와 강한 적중에서 짧게 진동',()=>hapticsEnabled,()=>{
      hapticsEnabled=!hapticsEnabled;write('wao-haptics',hapticsEnabled?'on':'off');setHaptics(hapticsEnabled);
      if(hapticsEnabled)combatFeedback({kind:'impact',strength:.4});
    },hapticsSupported()],
    ['duel','연계 안내','전투 중 장비 연계의 다음 동작',()=>showGearHints,()=>{
      showGearHints=!showGearHints;write('wao-gear-hints',showGearHints?'on':'off');
    },true]
  ]){
    const row=document.createElement('button'),copy=document.createElement('span'),name=document.createElement('strong');
    const summary=document.createElement('small'),state=document.createElement('span'),track=document.createElement('i');
    row.type='button';row.className='field-switch';row.disabled=!available;
    row.setAttribute('role','switch');row.setAttribute('aria-label',label);
    summary.id='field-setting-'+id;summary.textContent=description;row.setAttribute('aria-describedby',summary.id);
    copy.className='field-switch-copy';name.textContent=label;name.prepend(insignia(id));copy.append(name,summary);
    state.className='field-switch-state';state.setAttribute('aria-hidden','true');
    track.setAttribute('aria-hidden','true');
    const refresh=()=>{
      const on=available&&isOn();
      row.setAttribute('aria-checked',String(on));
      state.textContent=available?(on?'켜짐':'꺼짐'):'기기 미지원';
    };
    row.onclick=()=>{unlockSound();sound('interact');toggle();refresh()};
    row.append(copy,state,track);controls.append(row);refresh();
  }
  const mix=document.createElement('div');mix.className='field-volume';
  for(const [id,label,get,set,store] of [
    ['sfx','효과음 크기',()=>effectVolume,v=>{effectVolume=v},'wao-sfx-volume'],
    ['music','배경음 크기',()=>musicVolume,v=>{musicVolume=v},'wao-music-volume']
  ]){
    const field=document.createElement('label'),name=document.createElement('span'),slider=document.createElement('input'),value=document.createElement('output');
    field.className='field-volume-row';name.textContent=label;
    slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(Math.round(get()*100));
    slider.id='field-volume-'+id;slider.setAttribute('aria-label',label);
    const show=()=>{value.textContent=slider.value+'%';field.style.setProperty('--fill',slider.value+'%')};
    slider.oninput=()=>{set(+slider.value/100);show();setVolumes({effects:effectVolume,music:musicVolume})};
    slider.onchange=()=>{write(store,String(get()));unlockSound();if(id==='sfx')sound('interact')};
    show();field.append(name,slider,value);mix.append(field);
  }
  // Attribution the licences ask for, kept beside the sliders that control these sounds.
  const credits=document.createElement('details'),creditsTitle=document.createElement('summary');
  credits.className='field-credits';creditsTitle.textContent='음원 출처';credits.append(creditsTitle);
  for(const line of audioCredits){const p=document.createElement('p');p.textContent=line;credits.append(p)}
  $('panelBody').append(controls,mix,credits);
  if(ret===startTitle)editionLink($('panelBody'),false);
  action('전투 조작',()=>openCombatSettings(feel,{
    panel,action,body:$('panelBody'),ret:()=>settings(ret),
    reduced:reducedMotion.matches,save:()=>write('wao-combat-feel',JSON.stringify(feel)),
    tap:()=>{unlockSound();sound('interact')}
  }));
  action('게임 방법',()=>guide(()=>settings(ret)),'secondary');
  if(ret===startTitle)action('기록 삭제',()=>manageRecords(()=>settings(ret)),'secondary');
}
function film(){elapsed=0;lastShot=-1;display('film');sound('shore')}
function endFilm(){
  if(!s.prologueRead){s.prologueRead=true;save()}
  if(!s.pilgrim){createPilgrim(resumeSlot);return}
  resumeSlot()
}
function createPilgrim(done){
  let gender=s.pilgrim?.gender||'male';
  const rename=s.pilgrim?.needsName===true;
  let composing=false;
  panel('',rename?'이름 다시 정하기':'캐릭터 생성','',null,'creation');
  $('panel').classList.add('creating');
  const body=$('panelBody'),make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const preview=make('figure','creation-preview'),portrait=make('img'),previewName=make('figcaption');
  portrait.alt='';portrait.width=480;portrait.height=600;preview.append(portrait,previewName);
  pilgrimScenery(preview);
  const figures=make('div','creation-figures');
  figures.setAttribute('role','group');figures.setAttribute('aria-label','외형 선택');
  const choices=[['male','형제'],['female','자매']].map(([id,label])=>{
    const button=make('button','figure-choice');button.type='button';
    const miniature=make('img');
    miniature.alt='';
    setPilgrimPortraitImage(miniature,id);
    button.append(miniature,make('span','',label));
    button.onclick=()=>{unlockSound();sound('interact');gender=id;refresh()};
    button.disabled=rename;
    figures.append(button);
    return {id,label,button};
  });
  const field=make('div','creation-name'),label=make('label','','캐릭터 이름'),input=make('input');
  Object.assign(input,{id:'pilgrimName',type:'text',placeholder:'이름을 입력하세요',autocomplete:'off',autocapitalize:'off',spellcheck:false,value:''});
  label.htmlFor=input.id;
  const count=make('span','name-count');count.setAttribute('aria-hidden','true');label.append(count);
  input.setAttribute('enterkeyhint','done');
  input.setAttribute('autocorrect','off');
  const help=make('p','name-guidance',nameHint);
  help.setAttribute('aria-live','polite');
  help.id='pilgrimNameHelp';input.setAttribute('aria-describedby',help.id);
  const traits=make('p','pilgrim-traits','');traits.setAttribute('aria-live','polite');
  field.append(label,input,help,traits);
  body.append(preview,figures,field);
  const go=action(rename?'이름 저장하고 이어하기':'생성하고 시작하기',()=>{
    if(composing||!setPilgrim(s,{gender,name:input.value})){validate();return}
    input.blur();
    save();sound('gift');done();
  });
  function refresh(){
    for(const c of choices){c.button.classList.toggle('selected',c.id===gender);c.button.setAttribute('aria-pressed',String(c.id===gender))}
    setPilgrimPortraitImage(portrait,gender);
    const starter=scriptureChapters[starterScriptureId(gender)];
    traits.replaceChildren(make('strong','','시작 말씀 · '+starter.name),make('span','',starter.description),make('span','',pilgrimBuild(gender).description));
    if(rename)traits.textContent='외형과 장비, 진행 기록은 그대로 유지됩니다.';
    validate();
  }
  function validate(){
    const result=checkName(input.value);
    const invalid=!composing&&!!result.error&&!!result.length;
    count.textContent=result.length+' / '+result.limit;
    previewName.textContent=(!composing&&result.name)||choices.find(c=>c.id===gender).label;
    help.textContent=invalid?result.error:nameHint;
    input.setAttribute('aria-invalid',String(invalid));
    go.disabled=composing||!result.name;
  }
  input.oncompositionstart=()=>{composing=true;validate()};
  input.oncompositionend=()=>{composing=false;validate()};
  input.oninput=validate;
  input.onpaste=e=>{
    const pasted=e.clipboardData?.getData('text/plain');
    if(!pasted||!/[\r\n]/.test(pasted))return;
    e.preventDefault();
    help.textContent='줄바꿈 없이 한 줄로 입력해 주세요.';
  };
  input.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!go.disabled){e.preventDefault();go.click()}
  };
  refresh();
  const title=$('panelTitle');
  title.tabIndex=-1;title.focus({preventScroll:true});
}
// The village speaks the pilgrim's name for the first time after the mirror trial.
function revealName(then){
  const name=s.pilgrim.name;
  panel('순례자의 마을',name,'',null,'journal');
  dialogueLine($('panelBody'))('길잡이 에스라','“돌아왔군, '+name+'. 자네가 길에서 보고 들은 이야기를 사람들과 나누어 주게.”',false);
  converse('길잡이 에스라',{hero:'resolved'});
  action('마을로 돌아가기',then);
}
let endingPilgrim;
function epilogue(){
  endingPilgrim={gender:s.pilgrim?.gender,look:equipmentLook(s),weapon:r().weapon};
  elapsed=0;display('ending');$('caption').classList.remove('in-world');sound('vision');
}
const difficulties={normal:'기본',hard:'하드',truth:'트루모드'};
// "3회차 · 하드" — the round number counts every finished pilgrimage.
function cycleLabel(st){
  const info=cycleInfo(st);
  return info.round+'회차 · '+(difficulties[info.difficulty]||'기본');
}
function cycleProgress(st){
  const info=cycleInfo(st);
  if(!info.next)return '트루모드 · 클리어할 때마다 적이 더 강해집니다.';
  return difficulties[info.next]+' 개방까지 '+difficulties[info.difficulty]+' 클리어 '+info.progress+' / '+info.needed;
}
function endEpilogue(){
  r().endingSeen=true;save();
  const advance=r().cycleAdvance;
  panel('계시록 · 순례의 기록','새 하늘과 새 땅',
    '순례를 마친 성도가 보고 들은 일을 마을에 전했습니다.　'+difficulties[r().ending==='true'?'truth':s.difficulty||'normal']+' · 교회의 복 기록 '+churchBlessings(s).length+'개 · 레벨 '+r().level+' · 달란트 '+r().earnedTalents+
    '\n\n다음 순례는 '+cycleLabel(s)+'입니다. 적이 더 많고 강해지며 보스는 더 이른 시점부터 모든 패턴을 꺼냅니다.'+
    (advance?'\n\n✦ '+difficulties[advance]+' 순례가 열렸습니다. 맵이 뒤틀리고'+(advance==='truth'?' 태초 장비':' 초월 장비')+'가 나타납니다.':'')+'\n'+cycleProgress(s),null,'epilogue');
  action(cycleInfo(s).round+'회차 순례 시작',restart);
  action('쉼터로 돌아가기',goVillage,'secondary');
}
function thirdBell(){
  elapsed=0;lastShot=-1;display('third-bell');$('caption').classList.remove('in-world');
  updateCaption('세 번째 교회','');
}
function finishBell(){
  delete r().thirdBellPending;save();
  if(r().phase==='class'){classes();return}
  goVillage();
  announce('동쪽 다리의 파수꾼','다리 너머의 공기가 달라졌습니다. 바닥이 다시 갈라지면 그 자리에서 벗어나세요.',5,{hero:'alert'});
}
function skipStory(){
  if(mode==='third-bell')finishBell();
  else if(mode==='ending')endEpilogue();
  else if(mode==='film')endFilm();
  else if(mode==='arrival')finishVillageArrival(true);
}
function resumeSlot(){
  warmPilgrimPortrait(s.pilgrim?.gender,equipmentLook(s));
  if(s.pilgrim?.needsName||s.prologueRead&&!s.pilgrim){createPilgrim(resumeSlot);return}
  if(r().thirdBellPending){thirdBell();return}
  if(r().phase==='defeat'){defeat();return}
  if(r().phase==='class'){classes();return}
  if(r().phase==='complete'&&!r().endingSeen){epilogue();return}
  if(r().weapon==='scales'&&r().phase!=='complete'&&spellDraft())return;
  if(r().map && !r().visitingVillage){loadRoom();return}
  goVillage(s.villageArrivalPending===true);
  if(r().trainingRefundPending&&mode==='world')graces();
}
// The songs the pilgrim has written, tuned by what is worn right now.
let songNews=0;
function heroSongs(){songNews=openVoices(s)||songNews;return songVoice(s,wornItems(r()))}
function heroStats(){
  const gear=gearStats(s),fruit=r().fruitPower||{},growth=growthHero(s);
  settleTalents(s);
  // Trials and the laboratory lend their own strength.
  const bought=world?.lab||world?.practiceDrill||world?.bellStage?null:talentStats(s);
  const tree=treeBuild(s),poured=treeStats(tree);
  return {...growth,...gear,weave:r().weave||null,fruit,blooms:fruitBlooms(r()),items:[],weapon:r().weapon,gender:s.pilgrim?.gender||'male',look:equipmentLook(s),
    damageMultiplier:growth.damageMultiplier*(bought?.damage??1),incomingDamageMultiplier:1,
    maxDashes:bought?.dashes??1,reviveAvailable:!!bought?.revive,talentAnswer:bought?.answer,secondLifeUsed:r().secondLifeUsed===true,
    mastery:masteryBuild(r(),wornItems(r())),tree,songs:heroSongs(),glory:songGlory(s),treeLifeUsed:r().treeLifeUsed===true,manaCapacity:gear.manaCapacity+poured.manaCapacity+(bought?.mana||0),
    skillDamage:(gear.skillDamage||0)+poured.skillDamage,critDamage:(gear.critDamage||0)+poured.critDamage,poisePower:(gear.poisePower||0)+poured.poisePower,
    churchBlessingCount:0,churchPowers:[],aspect:'origin',modifications:[],vows:r().vows||{},tribulation:r().tribulation||0,cycle:s.cycle||0,
    attackBonus:r().attackBonus+gear.attackBonus+pilgrimBuild(s.pilgrim?.gender).attack,maxHp:r().maxHp,swordPath:!!r().swordPath,mountUnlocked:!!r().celestialSaddle,
    speedBonus:gear.speedBonus+.06*(fruit.goodness||0),
    cooldownReduction:gear.cooldownReduction+.05*(fruit.love||0)+poured.cooldownReduction,
    critChance:Math.min(.8,gear.critChance+.05*(fruit.gentle||0))};
}
function makeHero(pos){
  const stats=heroStats();
  return {role:'hero',modelScale:.78,...pos,...stats,angle:Math.PI,phase:0,hp:r().hp,weapon:r().weapon,mana:r().mana,summonHost:r().summonHost,
  mountTime:place==='church'&&!practice?r().mountTime||0:0,
  mountCharge:r().mountCharge??(r().celestialSaddle?100:0),skillTier:1,
  ...(world?.ladder?ladderStats(s.ladder.climb,stats):{}),
  ...(world?.lab||world?.bellStage?labHero(stats.look,stats):{}),...(world?.bellStage?{...(bells.sanctuary?sanctuaryStats(bells):bellStats(bells)),tree:null}:{}),
  ...(world?.lab||world?.practiceDrill||world?.bellStage?{songs:[],glory:null,mastery:null}:{})}}
// The summoner's creatures follow the run between rooms and the village.
function rememberSummons(){
  if(!hero||practice||!sim?.summonHost)return;
  if(hero.weapon==='wand'&&hero.hp>0)r().summonHost=sim.summonHost();
  else delete r().summonHost;
}
function rememberCombatResources(){
  if(!hero||practice)return;
  if(Number.isFinite(hero.mana))r().mana=Math.max(0,hero.mana);
  rememberSummons();
  if(hero.mountUnlocked){
    r().mountCharge=hero.mountCharge;
    if(place==='church'&&r().map&&hero.mounted&&hero.hp>0)r().mountTime=hero.mountTime;
    else delete r().mountTime;
  }
}
function registerSaddle(){
  if(!r().celestialSaddle||hero.mountUnlocked)return;
  hero.mountUnlocked=true;r().mountCharge=100;
  hero.mountCharge=100;
  firstGuide('mount');
  sound('ultimateReady');toast(celestialSaddleName+' · 기마 궁극기 해금',3);
}
function safePoint(w,base,angle=0,distance=0){
  for(const d of [distance,distance*.64,0,1.4,2.4])for(const off of [0,.75,-.75,1.6,-1.6,3.14]){
    const x=base.x+Math.sin(angle+off)*d,z=base.z+Math.cos(angle+off)*d;if(w.canWalk(x,z,.40))return{x,z}
  }return w.spawn
}
function scene(w,where,kind,pos,face=0,training=false){
  festivalAt=-99;goldFlights.clear();dropPops.clear();sweepCount.reset();
  if(sim&&hero&&!practice&&hero.hp>0&&s?.run)rememberSummons();
  townRoute=null;villageTrail=null;game.dataset.interior=w.interior||'';
  visible('churchAtlas',w===village&&where==='village'&&!training&&r().phase!=='complete');
  game.dataset.place=where;game.dataset.church=w.church||'';
  world=w;place=where;practice=training;bossShot=0;epoch++;resetFx();resetCombatLights();resetAfterimages();doorGrace=.36;pendingPickup=null;pickupQueue=[];collectBursts=[];coins=[];lootSlow=0;fieldChanged=false;hero=makeHero(pos||world.spawn);hero.angle=face;
  impact.reset();clash.reset();rhythm.reset();moments.reset();ascent=null;companion.world=null;
  if(training){hero.hp=w.bellStage?bells.hp:hero.maxHp;hero.mana=undefined;hero.mountCharge=hero.mountUnlocked?100:0}
  if(w.ladder){
    const climb=s.ladder.climb;
    hero.hp=Math.max(1,Math.round(hero.maxHp*climb.life));hero.mana=Math.round(maxMana(hero)*climb.mana);
    if(climb.mount!==undefined)hero.mountCharge=climb.mount;
    hero.mountTime=0;hero.summonHost=climb.host;
    if(climb.revived)hero.reviveAvailable=false;
    if(climb.secondLife)hero.secondLifeUsed=true;
  }
  if(w.practiceDrill)hero.artUnlocks={first:true,second:true};
  const campaignRoom=where==='church'&&!training;
  const rank=campaignRoom?churchRank(r()):w.bellStage?.rank??w.ladder?.rank??(w.practiceDrill?0:r().clearedChurches.length);
  // Decode the opening ability before the first choice covers the field.
  if(campaignRoom&&!artUnlocked(r(),0))prepareIconArt('skills-'+hero.weapon);
  sim=createFight({hero,controls:w.lab&&labSetup?.attackMode?{...feel,attackMode:labSetup.attackMode}:feel,room:world,wrath:campaignRoom&&rank>=3,
    clearedChurches:campaignRoom?r().clearedChurches:[],rank,
    kind,church:training?w.church:r().church||'ephesus',region:r().church,
    difficulty:w.practiceDrill||w.ladder?'normal':s.difficulty||'normal',training,
    onEncounter(event){
      if(event.rescueProgress){
        toast('대피 '+event.rescuedGroups+' / 3',1.5,relicIcon('wings'));
        return;
      }
      if(event.stageBoss){
        switch(event.stageBoss){
          case 'ten_kings':announce('열 뿔의 왕','짐승에게 권세를 주었던 왕들이 이제 큰 음녀에게 돌아섰습니다.',3.5,{reference:'계 17:12–16'});break;
          case 'eighth_king':announce(pilgrimName(s),'바벨론을 떠나는 이들에게 길을 열겠습니다.',3.2,{reference:'계 18:4'});break;
          case 'dragon':announce(pilgrimName(s),scripture.testimony.text,3.8,{heroSpeaking:true,reference:scripture.testimony.reference});break;
          case 'serpent':announce('옛 뱀','큰 붉은 용이 옛 뱀의 모습으로 다시 나타났습니다.',3.2,{reference:'계 20:2'});break;
        }
        return;
      }
      if(event.trialWave){
        if(event.antipasJoined){
          sound('horn');announce(event.speaker,event.line,3.2,{next:{
            name:pilgrimName(s),line:'저는 오른쪽 출구까지 길을 열겠습니다!',duration:2.3,whileLocked:true,
            cue:{heroSpeaking:true,partner:'안디바',hero:'resolved'}
          }});
        }
        else toast(event.trialWave+'번째 파도 · '+event.line,2.2);
        return;
      }
      if(campaignRoom&&event.foe){
        const seen=r().encountered??=[];
        if(!seen.includes(event.speaker)){seen.push(event.speaker);save()}
      }
      sound('horn');announce(event.speaker,event.line,3.2,event.expression);
    },
    onCue(cue){
      if(cue.kind==='song'){singNote(cue.song);return}
      const x=cue.x-hero.x,z=cue.z-hero.z;
      if(cue.kind==='trumpet')sound('horn');
      const pan=cue.self?0:(.865*x-.502*z)/5.4;
      combatFeedback({...cue,pan,chain:cue.killed?here()?.combo||0:0,weapon:cue.weapon||(cue.self||cue.kind==='impact'?hero.weapon:undefined)});
      if(cue.kind==='parry'&&world.openingDrill&&sim?.hud().wave===1)world.openingParryUntil=clock+1.2;
      if(!reducedMotion.matches){impact.cue(cue,clock);clash.cue(cue,clock)}
      if(cue.self&&['charge','skill','dash'].includes(cue.kind))lastHud=0;
      if(cue.kind==='skill'){
        if(cue.self&&cue.attack==='attack'&&openingArtPractice()){
          r().firstAttackArtUsed=true;
          if(fieldTip.dataset.topic==='firstArt')fieldTip.hidden=true;
          rememberCombatResources();save();
        }
      }
    },
    onHit(hit){
      if(w.bellStage)chargeBell(w.bellStage,hit,sim.elapsed);
      if(hit.who==='hero'){
        lastHud=0;damageFlash=Math.max(damageFlash,.43+.36*(hit.weight||.4));
        return;
      }
      if(hit.who!=='enemy')return;
      rhythm.hit(hit,sim.elapsed);
      if(!practice){const q=here();if(q)q.maxHit=Math.max(q.maxHit||0,hit.damage)}
      if(!reducedMotion.matches){impact.hit(hit,clock)}
    },
    onKill(enemy,point){
      if(enemy.falseIncarnation){sound('vision');announce('부서진 형상','껍질만 남았다. 진짜 심장은 이곳에 없다.',3.5,{hero:'resolved',other:'anger'})}
      const dropped=campaignRoom?spawnEnemyLoot(s,here(),enemy,safePoint(world,point)):[];
      if(dropped.length){
        fieldChanged=true;registerSaddle();
        for(const drop of dropped)dropPops.set(drop.id,clock);
        for(const drop of dropped)if(drop.gear)announceGearDrop(drop);
      }
      if(practice||!enemy.rewardKey||here()?.killClaims?.includes(enemy.rewardKey))return;
      const q=here();const name=enemy.variantName||enemy.title||({shade:'그림자 사냥개',seer:'거짓 목자',warden:'파수꾼',wisp:'길 잃은 혼불'})[enemy.role]||CAMPAIGN[r().church]?.foe;
      if(name){r().encountered??=[];if(!r().encountered.includes(name))r().encountered.push(name)}
      if(q){q.combo=clock-(q.lastKillTime??-10)<2.2?(q.combo||0)+1:1;q.lastKillTime=clock;q.bestCombo=Math.max(q.bestCombo||0,q.combo)}
      if(!q||!recordDefeat(s,q,enemy.rewardKey)||!campaignRoom)return;
      warmStrike(q.combo,sim.elapsed);
      const sheaf=/^\d+\/\d+$/.test(enemy.rewardKey)&&gleanFoe(r(),enemy,q.kind,q.combo,.12*talentRankOf(s,'sheaf'));
      if(sheaf)burstSheaf(q,safePoint(world,point),sheaf);
      if(/^\d+\/\d+$/.test(enemy.rewardKey)){
        const many=sweepCount.add(clock),bonus=sweepBonus(many);
        if(bonus){sim?.herald(sweepWords[Math.min(many,5)],point);if(many===3)sound('pickup')}
        if(temper(r(),enemy,q.kind,bonus)){
        const points=freePoints(r());
        sim?.temper();sound('ultimateReady');toast('단련 '+masteryProgress(r()).level+' · 스킬 점수 +1'+(points>1?' (모은 점수 '+points+')':''),1.8);
        }
      }
    },
    onRevive({secondLife,tree}){
      if(practice){
        if(w.ladder){s.ladder.climb[secondLife?'secondLife':'revived']=true;save();sound('gift');toast('다시 일어섰습니다.')}
        if(w.bellStage&&secondLife){sound('gift');toast('축복으로 다시 일어섰습니다. 생명과 마나가 가득 찼습니다.')}
        return;
      }
      if(tree){r().treeLifeUsed=true;save();sound('gift');return}
      if(!secondLife){r().talentRiseUsed=true;if(r().entryLoadout)r().entryLoadout.talentRiseUsed=true;save();sound('gift');toast('다시 일어섬 · 이번 순례에 한 번',2.6);return}
      if(secondLife){
        r().secondLifeUsed=true;
        if(r().entryLoadout)r().entryLoadout.secondLifeUsed=true;
        r().hp=hero.hp;rememberCombatResources();
      }else useRevive(s);
      save();sound('gift');toast(secondLife?'둘째 사망의 해를 면함 · 생명과 마나가 가득 찼습니다.':'부활의 소망 · 다시 일어섰습니다.');
    },
    onWin(result){if(w.bellStage){endBellStage(true);return}if(w.ladder){rungWon(result);return}if(practice){trainingEnd('수련을 마쳤습니다.');return}wonRoom(result)},
    onLose(){if(w.bellStage){endBellStage(false);return}if(w.ladder){ladderEnd(true);return}if(practice){trainingEnd('다시 준비할 시간이 필요합니다.');return}
      die(s);save();sound('fallen');defeat()}
  });
  if(w.interior)hero.peaceful=true;
  cam={x:hero.x,y:.95,z:hero.z,size:fieldSize(world.kind,game.clientWidth/Math.max(1,game.clientHeight))};lastHud=0;captionEnd=0;captionNext=null;
  damageFlash=0;vitals.reset();
  startCoins();
  if(passageCharge)sim.restoreAttackCharge(passageCharge.charge);
  display('world');visible('caption',false);updateHUD();setupSigns();
}
// 룻 2:15 · a full sheaf falls open where the last foe stood.
function burstSheaf(q,point,number){
  const grade=sheafGrade(number),drops=spawnSheaf(s,q,point,number,grade);
  if(!drops.length)return;
  for(const drop of drops)dropPops.set(drop.id,clock);
  fieldChanged=true;collectBurst(point,'event');sound(grade?'gift':'chest');
  const found=drops.find(d=>d.gear);
  if(found)announceGearDrop(found);
  // Every second sheaf also hides a word of a song.
  if(number%2===0){const piece=gainPiece(s,roomRandom(r().map.seed,'sheaf song '+number));if(!found)announcePiece(piece,point);else pieceQueue.push([piece,point,clock+1.6])}
}
const pieceQueue=[];
function announcePiece(award,point){
  if(!award)return;
  if(point)collectBurst(point,'event');
  sound(award.fresh||award.raised?'dropEpic':'gift');firstGuide('songs');
  toast('노래 조각 · '+pieceText(award).replace('노래 조각 · ',''),2.6,award.id?songGlyph(award.id):undefined);
  if(award.fresh||award.raised)$('toast').classList.add('epic-toast');
}
// Songs ripen while they are sung; growing is worth stopping to notice.
function ripen(){
  if(songNews&&mode==='world'&&!sim.locked){toast((songNews===2?'둘째':'셋째')+' 노래 자리가 열렸습니다 · 일시 정지에서 새 노래를 지어 보세요.',4.5);sound('gift');songNews=0}
  if(pieceQueue.length&&clock>=pieceQueue[0][2]){const [piece,point]=pieceQueue.shift();announcePiece(piece,point)}
  const earned=sim.songs?.takeEarned();
  if(!earned?.some(Boolean)||practice&&!world.ladder)return;
  const reached=ripenSongs(s,earned);
  if(!reached.length)return;
  hero.songs=heroSongs();hero.glory=songGlory(s);sound('gift');
  for(const {index,stage} of reached){
    sim.songs.celebrate(index);
    toast('노래가 자랐습니다 · '+songName(songStore(s).list[index])+' · '+songStages[stage].name,3.4,songGlyph(songStore(s).list[index].form));
    $('toast').classList.add('epic-toast');
  }
}
function goVillage(firstArrival=false){
  if(firstArrival)warmArrivalPortraits(s.pilgrim?.gender);
  landing=null;
  village??=makeWorld({kind:'village'});
  for(const door of village.doors){
    if(door.target==='finale')door.sealed=!finalTarget();
  }
  setFairLights(village,s.postbag.claimed.length);
  const walkIn=firstArrival&&!reducedMotion.matches;
  const from=village.approach,to=village.spawn;
  scene(village,'village','safe',walkIn?from:to,walkIn?Math.atan2(to.x-from.x,to.z-from.z):Math.PI);
  if(firstArrival){delete s.villageArrivalPending;save()}
  if(walkIn){
    arrivalTime=0;
    cam.x+=.70;cam.z-=1.30;cam.size*=.90;
    display('arrival');
  }
  if(!walkIn){firstGuide('walking');if(firstArrival)arrivalGreeting()}
  if(!firstArrival&&r().phase!=='complete'&&s.postbag.claimed.length<7){
    const goal=s.postbag;
    if(!goal.blanket&&!s.sawBakeryNote){s.sawBakeryNote=true;save();toast('편지 탁자에 새벽 빵집에서 온 편지가 놓여 있어요.',3.2)}
    else if(goal.claimed.length===6)toast('길잡이 에스라가 광장에서 기다립니다.',3.2);
    else if(goal.blanket&&!goal.claimed.includes('loaf'))toast('내 집에서 고양이가 기다립니다.',3.2);
    else if(goal.shell&&!goal.claimed.includes('shell'))toast('강변 보급소에 조개를 전하세요.',3.2);
  }
  if(r().phase==='complete')toast('순례를 마쳤습니다. 기록대에서 다음 여정을 준비하세요.',4)
}
function finishVillageArrival(skipped=false){
  Object.assign(hero,village.spawn,{move:0});
  if(skipped){
    cam.x=hero.x;cam.z=hero.z;
    cam.size=fieldSize(world.kind,game.clientWidth/Math.max(1,game.clientHeight));
  }
  display('world');updateHUD();firstGuide('walking');arrivalGreeting();
}
function arrivalGreeting(){
  announce('길잡이 에스라','어서 오게. 대장간과 수련장을 지나면 동쪽 다리가 나올 걸세.',6,{next:{
    name:pilgrimName(s),line:'채비를 마치고 다리 너머의 교회로 가겠습니다.',duration:5,
    cue:{heroSpeaking:true,partner:'길잡이 에스라',hero:'resolved'}
  }});
}
function stepVillageArrival(dt){
  if(reducedMotion.matches){finishVillageArrival(true);return}
  arrivalTime=Math.min(arrivalLength,arrivalTime+dt);
  const t=arrivalTime/arrivalLength,progress=t*t*(3-2*t);
  const from=village.approach,to=village.spawn;
  hero.x=from.x+(to.x-from.x)*progress;
  hero.z=from.z+(to.z-from.z)*progress;
  hero.move=3*t*(1-t);
  hero.phase=dist(from,to)*progress*.475;
  if(hero.move>.32&&clock-lastFoot>.36){lastFoot=clock;sound('step')}
  if(t===1)finishVillageArrival();
}
// Everything that decides how a room is built.
function roomSetting(q){
  const m=r().map,church=r().church,seal=bossSealStatus(s);
  const ns=q.neighbors.map(id=>{
    const n=m.rooms.find(v=>v.id===id);
    const kind=doorKind(m,n);
    const label=kind==='unknown'?'미지의 길':kind==='normal'?pilgrimagePlan(church,kind,id).name:undefined;
    const exit=antipasExit(m,q.id,id)||{dx:n.x-q.x,dz:q.y-n.y};
    return {id,label,...exit,kind,sealed:kind==='boss'&&seal.locked};
  });
  if(q.kind==='entry')ns.push({id:'village',dx:0,dz:1,kind:'village'});
  const wrath=churchRank(r())>=3,activeEvent=q.event?.status==='active',ambush=activeEvent?encounterBattle(q.event):null;
  return {activeEvent,ambush,options:{kind:q.kind,id:q.id,church,wrath,corruption:{hard:1,truth:2}[s.difficulty]||0,neighbors:ns,cleared:q.cleared,omen:ambush?.omen||q.omen,brokenProps:q.brokenProps||[],layoutSeed:q.layoutSeed,layoutEdition:q.layoutEdition,shapeIndex:q.shapeIndex,decorVariant:q.decorVariant,event:q.event,hiddenPassage:m.antipas?.host===q.id&&!m.antipas.discovered?m.antipas:null}};
}
// Building a room takes longer than a frame. While the last one fades, the next is
// raised a piece at a time: first its plan, then its masonry, then the upload.
let ahead=null;
// What opens on top of a new room waits its turn behind the same dark veil.
const darkSteps=[];
function whileDark(fn){if(veilHeld)darkSteps.push(fn);else fn()}
function prepareRoom(q){
  const {options}=roomSetting(q);
  ahead={map:r().map,id:JSON.stringify(options),options,world:null,done:false};
}
function raiseRoom(){
  if(!ahead||ahead.done)return;
  if(!ahead.world){
    const w=ahead.world=makeWorld(ahead.options);
    gl.prepare?.(stoneKey(w,0),[0,1,2].map(i=>g=>w.drawStone(g,i,3)).concat(g=>drawScenery(g,w)));
  }else ahead.done=gl.advance?.()!==false;
}
const stoneIds=new WeakMap();let stoneCount=0;
function stoneKey(w,fair){
  if(!stoneIds.has(w))stoneIds.set(w,++stoneCount);
  // A home is refurnished in place; the epoch tells its versions apart.
  return 'stone-'+stoneIds.get(w)+(w===village?':'+fair:w.interior?':'+epoch:'');
}
function loadRoom(previous=null,fromGate=false,position=null,face=0){
  warmRegionPortraits(r().church);
  const m=r().map,q=here(),church=r().church;
  if(m.routeService&&(m.routeService===q.kind||!pathToService(m,m.routeService)))delete m.routeService;
  fieldTip.hidden=true;
  const {options,activeEvent,ambush}=roomSetting(q);
  // The fade may already have built this very room.
  const w=ahead?.world&&ahead.id===JSON.stringify(options)&&ahead.map===m?ahead.world:makeWorld(options);ahead=null;
  const activeOrdeal=q.kind==='ordeal'&&activeEvent;
  const target=huntTarget(m,q);
  legendArrivals.clear();
  if(rareId(q.kind)){
    const station=w.objects.find(o=>o.type===q.kind);
    if(station)station.spent=!q.offeringAvailable;
  }
  restoreGroundPositions(q,w);
  w.sideMission=prepareHiddenMission(s,q,w);
  if(w.sideMission)w.objects.push(...w.sideMission.stations);
  const d=w.doors.find(p=>p.target===(fromGate?'village':previous));
  const a=d?Math.atan2(-d.dx,-d.dz):face;
  if(activeOrdeal)w.ordeal=q.event.committed;
  const ambushKind=activeOrdeal?'ordeal':ambush?'elite':'normal';
  const combatKind=activeEvent?ambushKind:q.cleared||q.kind==='event'?'safe':target==='captain'?'elite':q.kind;
  w.openingDrill=combatKind==='normal'&&s.difficulty==='normal'&&q.openingDrill===true;
  w.doorReward=q.doorReward;
  scene(w,'church',combatKind,d?safePoint(w,d,a,2.05):position?safePoint(w,position):w.spawn,a);
  if(!fromGate&&showStarterUtility())return;
  if(sim.locked){
    if(w.openingDrill){fieldTip.hidden=true;visible('toast',false);timeToast=0;}
    else firstGuide(q.kind==='boss'?'boss':'combat');
  }
  else if(q.hiddenMission?.active&&w.sideMission)firstGuide('mission-'+w.sideMission.id);
  delete q.combo;delete q.lastKillTime;
  if(fromGate){
    if(CHURCH_IDS.includes(church)){
      if(!(s.readLetters||[]).includes(church)){
        s.readLetters=[...(s.readLetters||[]),church];save();
      }
      if(!veilHeld)redraw(0);
      const continueArrival=()=>{
        returnWorld();
        if(church==='ephesus')showEphesusEntrance();
      };
      whileDark(()=>showChurchLetter(church,()=>{if(!showStarterUtility(continueArrival))continueArrival()}));
    }else{
      const {entry,letter,letterReference}=CAMPAIGN[church];
      announce(entry,letter,8,{reference:letterReference});
    }
  }
  else if(!w.openingDrill){
    if(target)toast(target==='captain'?'수색 의뢰 · 수색대장을 처치하세요.':'수색 의뢰 · 표식이 있는 방을 정화하세요.',3);
    else if(q.omen&&!q.cleared){const omen=OMENS[q.omen];if(omen)toast(omen.name+' · '+omen.description,3)}
  }
  if(q.kind==='boss'&&!q.cleared){
    sound('horn');
    if(!(s.bossIntroductions||[]).includes(church)){bossShot=4.8;whileDark(()=>bossIntroduction(church))}
    else{
      const {speaker,line,opening}=confrontations[church];
      bossShot=4.8;announce(speaker,line,2.2,{hero:'alert',other:opening});
    }
  }
}
function bossIntroduction(church){
  const {speaker,line,opening,reaction,answer,answerReference}=confrontations[church];
  bossShot=4.8;redraw(0);
  function page(isHero){
    const voice=isHero?pilgrimName(s):speaker;
    panel(CAMPAIGN[church].name,'성소에서 마주치다','',null,'side-mission');
    dialogueLine($('panelBody'))(voice,isHero?answer:line,isHero);
    converse(voice,{heroSpeaking:isHero,partner:speaker,hero:isHero?'resolved':'alert',other:isHero?reaction:opening});
    if(isHero&&answerReference){
      const citation=document.createElement('small');citation.textContent=scriptureReference(answerReference);
      $('panelBody').append(citation);
    }
    const next=isHero?action('전투 시작',()=>{
      s.bossIntroductions=[...(s.bossIntroductions||[]),church];save();
      bossShot=0;returnWorld();resetInput();
    }):action('다음 대사',()=>page(true));
    next.dataset.dialogueAdvance='true';
  }
  page(false);
}
let bossShot=0;
function updateCaption(speaker,text,reference){
  const name=$('captionSpeaker'),body=$('captionText'),citation=scriptureReference(reference);
  if(name.textContent!==speaker)name.textContent=speaker;
  if(body.textContent!==text)body.textContent=text;
  if(captionReference.textContent!==citation)captionReference.textContent=citation;
  captionReference.hidden=!citation;
  const caption=$('caption');
  if(s&&caption.dataset.presentation==='cinematic'&&caption.dataset.illustratedVoice!==speaker){
    caption.dataset.illustratedVoice=speaker;
    const voice=speaker==='순례자의 기록'?pilgrimName(s):speaker;
    const hero=speaker==='순례자의 기록'||voice==='이름 없는 성도';
    paintTalkers($('captionHero'),$('captionOther'),voice,{hideHero:!hero,hero:hero?'resolved':undefined});
  }
}
function announce(name,text,duration=4,cue={}){
  cue??={};
  const caption=$('caption'),kind=bossShot>0?'encounter':sim?.locked?'battle':'field';
  caption.dataset.presentation=kind;delete caption.dataset.illustratedVoice;
  updateCaption(name,text,cue.reference);
  captionNext=cue.next||null;captionEnd=duration;visible('caption',true);caption.classList.add('in-world');
  visible('captionAdvance',kind==='field');
  $('captionAdvance').textContent=captionNext?'다음 대화':'닫기';
  if(s)paintTalkers($('captionHero'),$('captionOther'),name,{...cue,stage:kind!=='battle'});
}
function advanceCaption(){
  if(captionNext&&(!captionNext.whileLocked||sim?.locked)){
    const {name,line,duration,cue}=captionNext;announce(name,line,duration,cue);return;
  }
  captionNext=null;captionEnd=0;visible('caption',false);
}
$('captionAdvance').onclick=advanceCaption;
// A tap advances only the line that was visible when the finger landed.
function dialogueTapAction(){
  if(mode==='film'||mode==='ending'||mode==='third-bell'){
    const stops=mode==='film'?[7,15,22,introLength]:mode==='third-bell'?[2.5,4.6,bellLength]:[6,9,14,endingLength];
    return stops.find(time=>time>elapsed);
  }
  if(mode==='world'&&!$('caption').hidden&&!$('captionAdvance').hidden)return $('captionAdvance');
  if(mode==='panel'&&$('panel').classList.contains('conversing')){
    const buttons=$('panelActions').children;
    if(!buttons.length&&back&&$('panel').dataset.tone==='church-letter')return $('panelBack');
    if(buttons.length===1&&buttons[0].matches('[data-dialogue-advance]'))return buttons[0];
  }
}
let dialogueTouch=null;
game.addEventListener('pointerdown',event=>{
  const interactive=event.target.closest('button,input,select,textarea,a,summary,[role="button"]');
  const action=event.isPrimary&&event.button===0&&!interactive&&dialogueTapAction();
  dialogueTouch=action?{action,mode,id:event.pointerId,x:event.clientX,y:event.clientY,text:$('captionText').textContent}:null;
},true);
game.addEventListener('pointercancel',()=>{dialogueTouch=null},true);
game.addEventListener('pointerup',event=>{
  const tap=dialogueTouch; dialogueTouch=null;
  if(!tap||tap.id!==event.pointerId||tap.mode!==mode||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>12||
    tap.action!==dialogueTapAction()||tap.text!==$('captionText').textContent)return;
  if(typeof tap.action==='number')elapsed=tap.action;
  else tap.action.click();
},true);
// The pilgrim stands on the left, whoever answers on the right; the speaker is lit.
function paintTalkers(left,right,name,cue={}){
  const who=speakerPortrait(name,pilgrimName(s)),speaking=cue.heroSpeaking??!!who?.hero;
  const other=cue.partner?speakerPortrait(cue.partner):!speaking&&who&&!who.hero?who:null;
  if(!cue.hideHero)paintPilgrimArtwork(left,{
    gender:s.pilgrim?.gender,look:equipmentLook(s),weapon:r().weapon,expression:cue.hero,wide:cue.stage
  });
  const painted=paintSpeakerArtwork(right,other,cue.stage);
  left.parentElement.classList.toggle('absent',!!cue.hideHero);
  left.classList.toggle('speaking',speaking);
  right.classList.toggle('absent',!painted);
  right.classList.toggle('speaking',painted&&!speaking);
  right.classList.toggle('reacting',painted&&speaking);
  if(cue.hero)left.dataset.expression=cue.hero;
  else delete left.dataset.expression;
  if(painted&&cue.other)right.dataset.expression=cue.other;
  else delete right.dataset.expression;
}
function converse(name,cue){
  const heroSpeaking=cue?.heroSpeaking??!!speakerPortrait(name,pilgrimName(s))?.hero;
  const stage=$('panel');stage.classList.add('conversing');stage.dataset.voice=heroSpeaking?'hero':'other';
  paintTalkers($('panelHero'),$('panelOther'),name,{...cue,heroSpeaking,stage:true});
}
function showResidentDialogue({kicker,title,name,line,onBack,tone,cue}){
  panel(kicker,title,'',onBack,tone,null);
  $('panel').classList.add('resident-dialogue');
  dialogueLine($('panelBody'))(name,line,cue.heroSpeaking);
  converse(name,cue);
}
// Korean particles follow the last syllable of the chosen name.
function josa(word,withFinal,without){
  const code=word.charCodeAt(word.length-1)-0xac00;
  return word+(code>=0&&code<11172&&code%28?withFinal:without);
}
// The village speaks the name after the pilgrim returns from the mirror trial.
function addressed(line){return s.pilgrim?.written?line.replace(/^“/,'“'+s.pilgrim.name+', '):line}
function fade(fn,carryAttack=false){
  if(transitionAction)return;
  const charge=carryAttack&&mode==='world'&&attackOwner!==null?sim?.takeAttackCharge()??null:null;
  if(charge===null)resetInput();
  else{
    // Keep the physical attack and movement controls held until the new scene.
    passageCharge={charge,released:false};
    sim.mobilityUp();sim.cancelInput();
  }
  transition=.32;transitionAction=fn;
}
function through(d){
  if(!controlsAvailable()||r().phase==='reward')return;
  if(world===village){
    enterTravel(d);
  }else if(d.target==='village'){
    confirmAbandon(returnWorld);
  }else{
    if(d.sealed){toast('봉인의 수호자를 먼저 이겨야 합니다. 지도에서 금빛 길을 따라가세요.',4);return}
    const destination=r().map.rooms.find(q=>q.id===d.target);
    if(destination?.kind==='antipasTrial'&&!destination.cleared){witnessGate(destination);return}
    enterRoom(d.target);

  }
}

function enterRoom(id){
  const old=here().id;recordBroken();rememberCombatResources();
  const next=r().map.rooms.find(room=>room.id===id);
  const discovery=next&&!explored(r().map,next)&&(rareId(next.kind)||['shop','workshop','rest','event','treasure','waterworks','ordeal'].includes(next.kind));
  if(!visitRoom(s,id))return;
  save();prepareRoom(next);fade(()=>{
    loadRoom(old);
    sound('open');
    if(discovery){
      const rare=rareId(next.kind);
      if(rare)sound('rareEvent');
      toast((rare?'✦ 숨은 방 · ':'')+rooms[next.kind]+' 발견 · 지도에 표시했습니다',rare?3.5:2.6);
    }
  },true);
}
function witnessGate(destination){
  panel('버가모 · 요한계시록 2:13','증인의 피난처','안디바의 증언에서 영감을 받은 이야기입니다. 여덟 파도를 막고 세 무리가 오른쪽 출구로 대피할 길을 열어 주세요.',returnWorld,'witness');
  const speaker=pilgrimName(s);
  dialogueLine($('panelBody'),'witness-dialogue')(speaker,'등잔이 아직 따뜻해. 누군가 이 계단으로 내려갔나 봐.',true);
  converse(speaker,{heroSpeaking:true,hero:'alert'});
  action('피난처로 들어가기',()=>{returnWorld();enterRoom(destination.id)});
  action('길에 남기',returnWorld,'secondary');
}
const destinationName=id=>churchNames[id]||destinations[id];
function villageMapTarget(){
  if(world!==village||place!=='village')return null;
  const next=suggestedGate(r());
  return townRoute||(CHURCH_IDS.includes(next)?'journey':next);
}
function villageBridgePath(){
  const goal=townGoal(world,villageMapTarget());
  if(!goal)return;
  // Re-route from the feet. Selecting a destination changes only these markers.
  if(villageTrail?.world===world&&villageTrail.goal===goal&&dist(villageTrail.start,hero)<.4&&clock-villageTrail.at<.6)return villageTrail.path;
  const start={x:hero.x,z:hero.z};
  const path=[start,...world.findPath(start.x,start.z,goal.x,goal.z)];
  villageTrail={world,start,path,at:clock,goal};
  return path;
}
// One unbroken trail to the destination: a faint line from the pilgrim's feet with
// chevrons gliding along it. The chevrons are placed by distance left to the
// bridge, so walking or re-routing never makes them jump; they fade in and
// out at the ends instead of popping.
function drawVillageBridgePath(renderer){
  const path=villageBridgePath();
  if(!path||path.length<2)return;
  const points=[{x:hero.x,z:hero.z},...path.slice(1)];
  const lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+dist(points[i-1],points[i]));
  const total=lengths[lengths.length-1];
  if(total<.3)return;
  const reach=Math.min(total,11);
  const at=d=>{
    let i=1;while(i<lengths.length-1&&lengths[i]<d)i++;
    const a=points[i-1],b=points[i],l=lengths[i]-lengths[i-1]||1,k=(d-lengths[i-1])/l;
    return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l};
  };
  // The faint line, in short steps so it bends with the route.
  for(let d=.45;d<reach-.05;d+=.5){
    const p=at(d),q=at(Math.min(reach,d+.5));
    if(!renderer.inView(p.x,p.z,.6,.08))continue;
    const fade=Math.min(1,(d-.45)/.8,(reach-d)/1.2);
    renderer.beam(p.x,.155,p.z,q.x,.155,q.z,.022*Math.max(.2,fade),'#c9a865');
  }
  const spacing=1.15,phase=reducedMotion.matches?0:(clock*1.3)%spacing;
  let d=((total-phase)%spacing+spacing)%spacing;
  for(;d<reach;d+=spacing){
    if(d<.35)continue;
    const p=at(d);
    if(!renderer.inView(p.x,p.z,.5,.08))continue;
    const fade=Math.max(0,Math.min(1,(d-.35)/.7,(reach-d)/1.1));
    if(fade<.05)continue;
    const x=p.dx,z=p.dz,s=.45+.55*fade;
    const tipX=p.x+x*.17*s,tipZ=p.z+z*.17*s;
    for(const side of [-1,1])
      renderer.beam(p.x-x*.13*s+side*z*.23*s,.155,p.z-z*.13*s-side*x*.23*s,tipX,.155,tipZ,.055*s,'#f7d28a');
  }
}
// Crossing the bridge to the east always unfolds the chart, and the chart is
// the way in: a dash can cross the whole bridge in one step, so test the line.
function bridgeAtlas(fromX,fromZ){
  if(world!==village||!controlsAvailable()||transition>0||!['hub','map'].includes(r().phase))return false;
  const {west,east,bridgeZ,bridgeHalf}=village.canal;
  const mid=(west+east)/2;
  if(fromX>=mid||hero.x<mid)return false;
  const crossingZ=fromZ+(hero.z-fromZ)*(mid-fromX)/(hero.x-fromX);
  if(Math.abs(crossingZ-bridgeZ)>bridgeHalf)return false;
  // The chart closes only by leaving, so there must be somewhere to go.
  if(!r().map&&!availableAreas(s).length)return false;
  churchGuide(null);
  return true;
}
function churchGuide(backTo=returnWorld){
  if(world!==village||place!=='village'||practice)return;
  if(r().phase==='complete'){toast('기록대에서 다음 여정을 시작할 수 있습니다.');return}
  const allowed=availableAreas(s);
  const run=r();
  const levels=gearStats(s).forgeLevels;
  const stops=Object.fromEntries(CHURCH_IDS.map(id=>{
    const cleared=run.clearedChurches.includes(id);
    const state=run.map&&run.church===id?'active':allowed.includes(id)?(cleared?'revisit':'open'):'sealed';
    const gifts=PROMISES[id].map(gift=>({...gift,owned:s.promises.includes(gift.id)}));
    return [id,{state,gifts,chance:blessingChance(s,id),forge:forgeStatus(run,levels,id)}];
  }));
  const final=run.clearedChurches.length===7?' · 마지막 문 권장 +'+forgeStatus(run,levels,null).target:'';
  panel('착용 강화 합계 +'+levels+final,'일곱 교회 지도','',backTo,'travel');
  // Past the bridge a church is entered with one touch. Opened from the square,
  // the same chart first tells about a church and keeps its way back.
  const last=finalTarget();
  const chart=travelMap(CAMPAIGN,stops,id=>{if(travelTo(id))sound('interact')},run.clearedChurches.length,
    {direct:!backTo,finale:last&&{name:churchNames[last],id:last}});
  $('panelBody').append(chart);
  chart.querySelector?.('.travel-pin[aria-pressed=true]')?.focus({preventScroll:true});
}
function showEphesusEntrance(){
  churchEntrance.hidden=false;
  churchEntranceUntil=performance.now()+2800;
}
function enterTravel(door){
  // The last gate is still a threshold in the south wall. Churches are on the chart.
  if(world!==village||!village.doors.includes(door)||door.sealed||door.waypoint)return;
  if(door.target==='finale')travelTo(finalTarget());
}
function travelTo(target){
  if(!target||world!==village||place!=='village'||practice||transitionAction)return false;
  const resuming=!!r().map&&r().church===target;
  if((r().map&&!resuming)||(!resuming&&!availableAreas(s).includes(target)))return false;
  if(mode!=='world')returnWorld();
  fade(()=>{
    rememberCombatResources();
    const first=!hasDeparted(r());
    if(!r().map&&!startChurch(s,target)){returnWorld();return}
    r().visitingVillage=false;save();
    loadRoom(null,!resuming);sound('travel');
    if(first&&r().departureGift)toast(r().departureGift);
    if(resuming&&target==='ephesus'&&mode==='world')showEphesusEntrance();
  });
  return true;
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
  collectBursts.push({x:o.x,z:o.z,age:0,style,rar:o.gear?.rar});
}
const fieldDrop=o=>typeof o?.type==='string'&&o.type.startsWith('field');
const autoFieldDrop=o=>o.type==='fieldGold'||o.type==='fieldPotion'||o.type==='fieldSpoil'||o.type==='fieldGear'&&!o.id.startsWith('boss:');
const physicalDrop=o=>fieldDrop(o)||['gear','promise'].includes(o.type);
const isChest=o=>o?.type==='chest'||o?.type==='treasure';
const chestId=o=>o.chestId||'regular';
const chestOpenTime=.62;
function startPickup(o,rewards){
  pendingPickup={object:o,age:0,rewards};
  if(dist(hero,o)>.12)hero.angle=Math.atan2(o.x-hero.x,o.z-hero.z);
}
function stepCollection(dt){
  const automatic=ctxObj.filter(o=>{
    // In a quiet room everything on the floor comes to hand, like coin does.
    if(o.type!=='fieldGold'&&(sim.locked||!autoFieldDrop(o)))return autoFieldDrop(o)&&dist(o,hero)<1.22;
    if(clock-(o.poppedAt??-9)<.7)return false;
    const flight=pullFieldGold(o,hero,dt);
    if(!flight)return false;
    Object.assign(o,flight);
    goldFlights.set(o.id,flight);
    return flight.caught;
  });
  for(const drop of automatic)pickupField(drop,true);
  if(automatic.length)updateFieldLoot();
  if(!pendingPickup){
    while(pickupQueue.length&&!pendingPickup){
      const next=pickupQueue.shift();
      const drop=ctxObj.find(o=>o.type===next.type&&o.id===next.id);
      if(drop&&dist(drop,hero)<=1.4)startPickup(drop);
    }
    const common=!pendingPickup&&ctxObj.find(o=>o.type==='gear'&&o.rar==='common'&&dist(o,hero)<1.45);
    if(common){collectBurst(common,'pickup');sound('pickup');nearbyAction(common)}
  }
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
  if(isChest(pickup.object)){
    if(pickup.age>=chestOpenTime){
      pendingPickup=null;hero.pickupPose=0;
      showChestRewards(pickup.object,pickup.rewards);
    }
    return;
  }
  if(pickup.age>=.17&&pickup.object){
    const object=pickup.object;pickup.object=null;
    if(!fieldDrop(object)){collectBurst(object,'pickup');sound('pickup')}
    nearbyAction(object);
  }
  if(pickup.age>=.40)pendingPickup=null;
}
function relicChestAt(q,id){
  const cabinet=q.kind==='treasure'&&world.objects.find(o=>o.type==='treasure');
  if(cabinet)return {...cabinet,chestId:id};
  const regular=safePoint(world,q.dropAnchor||world.spawn,1.7,1.35);
  let position=regular;
  if(id==='gold'){
    const stops=[1.05,-1.05,2.1,-2.1,0].map(angle=>safePoint(world,world.spawn,angle,3.3));
    position=stops.find(stop=>dist(stop,regular)>1.65)??stops[0];
  }
  return {...position,type:'chest',chestId:id};
}
function sanctuaryHint(room){
  if(room.fieldLoot?.some(drop=>drop.id.startsWith('boss:')))return '보스가 남긴 전리품을 먼저 챙기세요';
  const altar=ctxObj.find(o=>o.type==='promise');
  if(!altar?.id)return '청록빛 제단에서 정화를 마치세요';
  return altar.rar?'금빛 제단 · '+altar.label:'제단에서 정화 보상을 받으세요';
}
function ensureDrops(){
  if(place!=='church'||practice)return [];
  const q=here(),out=groundLootObjects(s,q);
  for(const drop of out)if(legendArrivals.has(drop.id))drop.arrivedAt=legendArrivals.get(drop.id);
  for(const drop of out)if(dropPops.has(drop.id))drop.poppedAt=dropPops.get(drop.id);
  for(const drop of out)if(goldFlights.has(drop.id))Object.assign(drop,goldFlights.get(drop.id));
  const anchor=q.dropAnchor||world.spawn;
  for(const offer of roomChestOffers(s,q))out.push({...relicChestAt(q,offer.id),label:offer.name});
  if(q.lootGear){
    const greater=q.lootGear.aff.some(affix=>affix.greater===true);
    out.push({...safePoint(world,anchor,.2,1.45),type:'gear',id:q.lootGear.id,rar:q.lootGear.rar,greater,gear:q.lootGear,
      slot:q.lootGear.slot,weapon:r().weapon,sourceLabel:(greater?'✦ ':'')+q.lootGear.name,label:(greater?'✦ ':'')+q.lootGear.name+' 줍기'});
  }
  if(r().phase==='reward'){
    const [gift]=rewardOptions(s);
    out.push({...safePoint(world,anchor,Math.PI,2.25),
      type:'promise',id:gift?.id??null,rar:gift?.rar,signHeight:1.56,
      label:gift?(gift.rar?'전설 · ':'')+gift.label+' 받기':'정화 마치기'});
  }
  return out
}
function roomStats(q){
  return '처치 '+(q?.killClaims?.length||0)+' · 최대 일격 '+(q?.maxHit||0)+' · 최고 '+(q?.bestCombo||0)+'연속';
}
function wonRoom(result={}){
  const {at}=result;
  const q=here(),seal=bossSealStatus(s);
  const sealedArts=[0,1].filter(index=>!artUnlocked(r(),index));
  const cardXp=roomExperience(s,q);
  const previousScriptures=s.scriptureChapters;
  if(!clearRoom(s,hero.hp,result))return;
  const scriptureAward=scriptureAwardSince(previousScriptures);
  hero.hp=r().hp;
  recordBroken();rememberCombatResources();
  q.dropAnchor=safePoint(world,at||hero);
  const specialAmbush=q.eventResult&&encounterBattle(q.event);
  earnLoot(s,q,{deferItem:true,deferGold:true,skipItem:true});startCoins();
  fieldChanged=false;save();setupSigns();
  sound(q.kind==='boss'?'bossClear':'roomClear');
  const blessing=ctxObj.find(o=>o.type==='promise'&&o.rar);
  if(blessing){collectBurst(blessing,'event');sound('dropLegend')}
  Object.assign(hero,heroStats());
  if(q.kind==='antipasTrial'&&q.witnessRewardId){
    const item=inventoryItems(s).find(gear=>gear.id===q.witnessRewardId);
    if(item){
      collectBurst(q.dropAnchor,'event');dropCue(item);
      panel('버가모 · 증인의 피난처','세 무리가 모두 대피했습니다','전설 장비가 가방에 담겼습니다.',returnWorld,'witness',null);
      showScriptureAward(scriptureAward);
      witnessDialogue([['guide','마지막 무리까지 무사히 빠져나갔네. 자네가 길을 열어 준 덕분이야.'],['hero','왼쪽 길을 맡아 주셨잖아요. 함께 사람들을 지켰어요.']],()=>{
        lootBody(item.name,item.description,gearIcon(item.slot,r().weapon,item),item.source);
        action('장비 살펴보기',()=>comparePickup(item));
      });
      return;
    }
  }
  const cache=roomChestOffers(s,q)[0];
  const routeNotice=q.eventResult||q.huntResult||(q.hiddenCache&&cache?'벽 틈에서 '+cache.name+'를 발견했습니다.':'')||({potion:potions[roomPotion(q)].name+' +1'})[q.doorReward]||(q.id===seal.roomId?'봉인이 풀렸습니다. 이제 보스의 성소로 갈 수 있습니다.':q.kind==='boss'?sanctuaryHint(q)+'.':'문이 열렸습니다.');
  const foundCache=cache&&!q.hiddenCache&&q.kind!=='boss'?cache.name+' 발견':'';
  if(cardXp&&!r().gracePending&&r().firstRoomGracePending!==true&&dealLot(r())){lotAt=clock+1;save()}
  const progress=cardXp&&!r().gracePending?'다음 기술 카드 '+r().xp+' / '+r().nextXp:'';
  // 생명수 follows every sanctuary. The first drop also opens its field guide.
  const water=q.water?.water?'생명수 +'+q.water.water:q.water?.talents?'달란트 +'+q.water.talents:'';
  const coins=q.talents?.won?'달란트 +'+q.talents.won+(q.talents.bonus?' (다섯 번째 방)':''):'';
  if(water)firstGuide('lifeTree');
  if(q.stone){
    firstGuide('foundation');collectBurst(q.dropAnchor,'event');
    if(q.stone.fresh||q.stone.raised)sound('dropEpic');
  }
  if(q.piece){
    firstGuide('songs');
    if(q.piece.fresh||q.piece.raised)sound('dropEpic');
  }
  const notice=[coins,water,stoneText(q.stone),pieceText(q.piece),progress,scriptureAward,keyAwardText(q.keyAward),foundCache,routeNotice].filter(Boolean).join(' ');
  if(q.hiddenCache||specialAmbush){collectBurst(q.dropAnchor,'event');sound('rareEvent')}
  else if(q.eventResult){collectBurst(q.dropAnchor,'event');sound('event')}
  const openedArts=sealedArts.filter(index=>artUnlocked(r(),index));
  if(openedArts.length){
    firstGuide(openedArts.includes(0)?'firstArt':'utility');
    toast(notice+' '+openedArts.map(index=>artName(r(),index)).join(' · ')+' 해금　'+roomStats(q),4);
  }else toast(notice+'　'+roomStats(q),3);
  if(r().firstRoomGracePending===true)graces();
}
function recordBroken(){
  if(practice||place!=='church'||!world.brokenPropCount)return;
  const q=here();
  if(!q)return;
  const previous=Array.isArray(q.brokenProps)?q.brokenProps:[];
  if(world.brokenPropCount<=previous.length)return;
  const broken=world.brokenProps;
  const prop=world.props.find(o=>broken.includes(o.id)&&!previous.includes(o.id));
  queueBrokenPropLoot(s,q,world.props,broken);
  fieldChanged=true;
  if(prop)sound(prop.material==='wood'?'barrel':'vase');
}
function updateFieldLoot(){
  if(!fieldChanged)return;
  fieldChanged=false;rememberCombatResources();save();setupSigns();
}
function pickupField(object,automatic=false){
  const reward=claimGroundLoot(s,here(),object.id);
  if(!reward)return;
  goldFlights.delete(object.id);
  fieldChanged=true;
  collectBurst(object,object.gear||object.greater?'event':'pickup');
  if(reward.type==='fieldSaddle'){
    registerSaddle();sound('dropLegend');toast(celestialSaddleName+' 획득 · '+sourceNote(saddleLore.reference),3,relicIcon('saddle'));
  }else if(reward.item){
    dropCue(reward.item);newFinds.add(reward.item.id);findsChanged=true;
    if(!automatic&&!sim.locked&&reward.item.rar!=='common'){
      updateFieldLoot();comparePickup(reward.item);return;
    }
    toast(reward.item.name+' 획득 · 판매가 '+reward.item.saleValue+' 골드',2.4,gearIcon(reward.item.slot,r().weapon,reward.item));
  }else if(reward.type==='fieldGold'){
    sound('coin');toast('+'+reward.amount+' 골드',1.2);
  }else if(reward.type==='fieldPotion'){
    sound('pickup');toast(potions[reward.potion].name+' +1',1.5,relicIcon('potion-'+reward.potion));
  }else if(reward.type==='fieldSpoil'){
    const spoil=spoils[reward.spoil];
    sound(spoil.grade==='legend'?'dropLegend':spoil.grade==='epic'?'dropEpic':spoil.grade==='rare'?'dropRare':'pickup');
    toast('전리품 · '+spoil.name+' (시세 '+spoil.value+' 골드)',spoil.grade==='common'?1.4:2.4,relicIcon('gold'));
  }
  if(!automatic)updateFieldLoot();
}
function speakToResident(person){
  const run=r();
  person.angle=Math.atan2(hero.x-person.x,hero.z-person.z);
  const next=finalTarget();
  const greeting=run.phase==='complete'?'“돌아왔구나. 자네가 일곱 교회에서 들은 이야기를 이 기록에 남겨 두었네.”':
    next?'“마지막 문이 열렸네. 광장에서 남쪽 길을 따라가게.”':
    run.clearedChurches.length?'“다시 편지를 들고 가는군. 동쪽 다리를 건너 원하는 교회로 떠나게.”':
    '“편지를 들고 온 이가 자네로군. 광장에서 동쪽 다리를 건너게. 일곱 교회로 가는 길이 거기서 갈라진다네.”';
  const scenes={
    forge:{
      location:'대장간',tone:'forge',words:'“쇠가 식기 전에 망치를 들어야지. 손에 익은 장비를 보여 주게.”',
      reply:'가지고 있는 장비를 손볼게요.',
      option:'장비 공방',open:forge,detail:'장비 강화 · 재련 · 각인',chapter:'matthew25'
    },
    training:{
      location:'수련장',tone:'default',words:'“첫 파수꾼의 탄환을 보고 대시해 보세요. 기본 고유기와 유틸기도 이 수련에서 써 볼 수 있어요.”',
      reply:'길을 떠나기 전에 여기서 손을 좀 풀고 싶어요.',
      option:'수련 시작',open:trainingStart,detail:'현재 무기 · '+names[run.weapon],chapter:'deuteronomy28'
    },
    guide:{
      location:'광장',tone:'journal',words:greeting,
      reply:run.phase==='complete'?'함께 걸어온 여정을 다시 읽어 보고 싶어요.':next?'남쪽 문으로 가기 전에 지금까지의 기록을 살피겠습니다.':'고맙습니다. 기록을 살피고 다음 길을 정할게요.',
      option:'여정 기록 펼치기',open:journal,detail:'정화한 교회 '+run.clearedChurches.length+' / 7',chapter:'isaiah40'
    }
  };
  const scene=scenes[person.service]||scenes.guide;
  function speak(heroSpeaking=false){
    const focus=$('panelActions').contains(document.activeElement);
    const name=heroSpeaking?pilgrimName(s):person.label;
    showResidentDialogue({
      kicker:'순례자의 마을 · '+scene.location,title:person.label,name,
      line:heroSpeaking?scene.reply:addressed(scene.words),onBack:returnWorld,tone:scene.tone,
      cue:{heroSpeaking,partner:person.label,hero:'resolved'}
    });
    const button=heroSpeaking?action(scene.option,scene.open,'choice',scene.detail):action('다음 대화',()=>speak(true));
    if(heroSpeaking){
      action('말씀 함께 읽기',()=>readChapter(scene.chapter,()=>speak(true)),'secondary');
      action('인사하고 떠나기',returnWorld,'secondary');
    }
    if(!heroSpeaking||focus)button.focus({preventScroll:true});
  }
  speak();
}
function readChapter(id,back){
  const chapter=scriptureChapters[id],found=availableScriptures(s).includes(id);
  const milestone=scriptureMilestoneList(s).find(entry=>entry.id===id);
  const note=found?'순례 일지에 기록된 말씀입니다.':milestone?'기록 조건 · '+milestone.condition:'';
  panel('말씀 읽기 · '+chapter.reference,chapter.name,chapter.reflection+'\n\n'+note,back,'journal');
}
function sideMissionConversation(mission,ending=false,scriptureAward=''){
  const q=here(),story=mission.story,lines=ending?story.closing:story.opening;
  function line(index){
    const [speaker,words]=lines[index];
    const isHero=speaker==='hero',name=isHero?pilgrimName(s):story.speaker;
    const focused=$('panelActions').contains(document.activeElement);
    panel('숨은 이야기 · '+churchNames[r().church],story.title,'',returnWorld,'side-mission');
    dialogueLine($('panelBody'),'mission-dialogue')(name,words,isHero);
    showScriptureAward(scriptureAward);
    converse(name,isHero?{heroSpeaking:true,partner:story.speaker,hero:ending?'resolved':'alert'}:undefined);
    if(index<lines.length-1){
      const next=action('다음 대화',()=>line(index+1));
      if(focused)next.focus({preventScroll:true});
      return;
    }
    if(ending){
      const next=action('순례 계속하기',returnWorld,'primary',story.reward+' 획득');
      if(focused)next.focus({preventScroll:true});
      return;
    }
    const next=action(story.start,()=>{
      const started=beginSideMission(s,q,mission);
      if(started){save();sound('gift')}
      returnWorld();
      if(started)firstGuide('mission-'+mission.id);
      setupSigns();updateHUD();
    });
    if(focused)next.focus({preventScroll:true});
    action('나중에 돌아오기',returnWorld,'secondary');
  }
  line(0);
}

function handleMissionStation(object){
  const q=here(),mission=world.sideMission;
  if(!missionObjectVisible(s,q,mission,object))return;
  if(!object.index){sideMissionConversation(mission);return}
  const previousScriptures=s.scriptureChapters;
  const result=useMissionStation(s,q,mission,object);
  if(!result)return;
  save();setupSigns();updateHUD();
  if(result==='complete'){sound('gift');sideMissionConversation(mission,true,scriptureAwardSince(previousScriptures))}
  else{sound('interact');toast(result,2.6)}
}

function villageService(station,receipt=''){
  if(place!=='village'||practice||!sim)return;
  if(station.kind==='engrave')return covenantPanel();
  const {kind,title}=station,run=r(),tone='village-'+kind;
  run.hp=hero.hp;
  const resources={mana:hero.mana,maxMana:maxMana(hero)};
  const stats=kind==='rest'?[{label:'마나',value:Math.ceil(hero.mana)+' / '+resources.maxMana}]:
    kind==='supplies'?[{label:'보유 골드',value:run.gold},{label:'기름병',value:potionCount(run,'heal')},
      {label:'포도주 부대',value:potionCount(run,'ward')}]:[];
  panel('순례자의 마을',title,'',returnWorld,tone);
  const options=villageServiceOptions(run,kind,resources);
  showVillageService($('panelBody'),{kind,hp:run.hp,maxHp:run.maxHp,stats,receipt,
    options,onChoose(id){
      if(mode!=='panel'||$('panel').dataset.tone!==tone||place!=='village'||run!==r())return;
      const result=prepareInVillage(run,kind,id,resources);
      if(!result)return;
      unlockSound();sound(kind==='supplies'&&id!=='relief'?'buy':'gift');
      if(kind==='rest'){hero.hp=run.hp;hero.mana=run.mana}
      save();villageService(station,result);
    }});
}

function prophecyLocation(church,roomKind,phase){
  if(church)return churchNames[church]+(rooms[roomKind]?' · '+rooms[roomKind]:'');
  return phase==='defeat'?'쓰러진 시점':'순례자의 마을';
}
function prophecyProgress(churches,finals,clearedRooms){
  return '교회 '+churches+' / 7'+(finals?' · 마지막 순례 '+finals+' / 3':'')+
    (clearedRooms?' · 지나온 방 '+clearedRooms+'곳':'');
}
function prophecyBook(goBack=returnWorld,receipt=''){
  const state=s,run=r();
  const atBook=()=>s===state&&mode==='panel'&&$('panel').dataset.tone==='prophecy';
  const mayRecord=()=>!practice&&!!sim&&!sim.locked&&!pendingPickup&&!transitionAction&&canWriteProphecy(state);
  const entries=prophecyEntries(state).map(entry=>({...entry,weaponLabel:names[entry.weapon],
    location:prophecyLocation(entry.church,entry.roomKind,entry.phase),
    progress:prophecyProgress(entry.churches,entry.finals,entry.clearedRooms)}));
  const current={name:pilgrimName(state),weapon:run.weapon,weaponLabel:names[run.weapon],level:run.level,
    resources:prophecyResources(run,sim&&!practice?hero.hp:run.hp),
    location:prophecyLocation(run.church,here()?.kind,run.phase),
    progress:prophecyProgress(run.clearedChurches.length,run.clearedFinals.length,run.map?.rooms.filter(room=>room.cleared).length)};
  const recordReason=!mayRecord()?'마을이나 정화한 방에서 지금을 기록할 수 있습니다.':
    entries.length>=maxProphecies?'책이 가득 찼습니다. 기록 한 장을 지우면 새 시점을 적을 수 있습니다.':'';
  panel('내 순례의 기록','예언서','',goBack,'prophecy');
  showProphecyBook($('panelBody'),{checkpoints:entries,current,capacity:maxProphecies,canRecord:!recordReason,recordReason,receipt,
    onRecord(){
      if(!atBook()||!mayRecord())return;
      recordBroken();run.hp=hero.hp;rememberCombatResources();
      if(!writeProphecy(state))return;
      unlockSound();sound('gift');
      prophecyBook(goBack,save()?'지금의 순례를 기록했습니다.':'이 탭에 지금의 순례를 기록했습니다.');
    },
    onRestore(id){
      if(!atBook()||!restoreProphecy(state,id))return;
      unlockSound();applyStartingGrowth(state);ensureGear(state);
      const stored=save();resumeSlot();sound('travel');
      if(stored)toast('여정 기록에 남긴 시점으로 돌아왔습니다.',3);
    },
    onDelete(id){
      if(!atBook()||!deleteProphecy(state,id))return;
      unlockSound();sound('interact');
      prophecyBook(goBack,save()?'선택한 기록을 지웠습니다.':'이 탭에서 선택한 기록을 지웠습니다.');
    }});
}

// A route always ends at an actual service. Reading the post from pause
// cannot turn in a distant errand or disclose a room on a church map.
function guideTown(key){
  if(world!==village||!townGoal(village,key))return;
  townRoute=key;villageTrail=null;doorGrace=Math.max(doorGrace,.36);returnWorld();
  toast(destinationName(key)+' 방면 · 금빛 길을 따라 걸어가세요',2.1);
}
function showPost(exit=returnWorld,focus){
  if(practice||guestLab)return;
  const b=s.postbag,count=b.claimed.length;
  panel('이웃의 선물 · '+count+' / 7','일곱 이웃의 등불잔치','',exit,'post');
  displayPost(b,$('panelBody'),{
    focus,action,select:id=>{sound('letter');showPost(exit,id)},
    route:world===village?guideTown:null,
    adopt:world.interior?()=>showPet(exit):null,
    cat:place==='village'&&b.claimed.includes('loaf')?()=>showPet(()=>showPost(exit,focus)):null
  });
}
function refreshPost(){
  if(world.interior){
    const room=makeHome(s);
    world.draw=room.draw;world.drawDynamic=room.drawDynamic;world.lights=room.lights;
  }
  setFairLights(village,s.postbag.claimed.length);
  epoch++;setupSigns();hideSigns();save();
}
function settlePost(note,answer){
  const b=s.postbag;
  if(mode!=='panel'||place!=='village'||practice||guestLab)return;
  if(note.dest==='home'){
    if(!world.interior)return;
  }else{
    const source=townGoal(world,note.dest);
    if(!source||reachDistance(world,hero,source)>1.6)return;
  }
  if(!deliver(s,note.id,note.dest,answer))return;
  refreshPost();
  if(note.prep){
    sound('letter');guideTown(favor(b,note.id).dest);
    toast(note.id==='loaf'?'담요를 받았습니다. 금빛 길을 따라 내 집으로 가세요.':'포도를 받았습니다. 금빛 길을 따라 쉼터로 가세요.',3.2);
    return;
  }
  const finish=note.id==='star';
  sound(finish?'dropLegend':'gift');
  panel('이웃의 선물 · '+b.claimed.length+' / 7',finish?'광장에 마지막 별이 떴습니다':note.id==='loaf'?'새 식구 · '+b.name:note.title,'',returnWorld,'post-reward');
  displayReward($('panelBody'),note,b);
  action(finish?'축제 둘러보기':world.interior?'집 둘러보기':'마을로',()=>{
    returnWorld();
    if(note.id==='loaf')petHello();
    if(finish){
      if(!reducedMotion.matches)festivalAt=clock;
      announce('길잡이 에스라','다들 왔군. 자, 함께 불을 밝히세!',3.5);
    }
  });
  action('이웃 편지 보기',()=>showPost(),'secondary');
}
function petHello(){
  stepCat(companion,world,hero,0);
  if(!reducedMotion.matches)greetCat(companion);
  purr();
  toast(s.postbag.name+' · 가르랑, 가르랑…',2.1);
}
function nearCat(){
  return world===village&&place==='village'&&!guestLab&&controlsAvailable()&&!transition&&
    !stage.hidden&&canVisitCat(companion,world,hero,s.postbag);
}
function visitCat(id){
  if(!nearCat())return;
  const bag=s.postbag;
  unlockSound();catTag.hide();
  if(id==='walk'&&!bag.follow){
    bag.follow=true;
    companion.last={x:hero.x,z:hero.z};
    greetCat(companion);purr();save();
    toast(bag.name+' · 사뿐사뿐 함께 걸어요.',2.2);
    return;
  }
  if(!playWithCat(companion,world,hero,bag,id))return;
  if(id==='stroke')purr();
  else sound(id==='leaf'?'letter':'interact');
  const line={stroke:'가르랑… 눈을 살며시 감아요.',leaf:'잎새를 따라 앞발을 뻗어요!',wool:'양털 공을 톡톡 굴려요!'};
  toast(bag.name+' · '+line[id],2.2);
}
function showPet(exit=returnWorld,stall=null){
  const b=s.postbag,family=b.claimed.includes('loaf');
  const nearby=()=>world===village&&atBakery(world,hero,stall);
  if(place!=='village'||practice||guestLab||(!family&&(!b.blanket||!world.interior)))return;
  if(stall&&(!family||!nearby()||mode!=='panel'||$('panel').dataset.tone!=='village-stall'))return;
  const active=()=>mode==='panel'&&$('panel').dataset.tone==='post-pet'&&s.postbag===b&&
    place==='village'&&!practice&&!guestLab;
  const savePet=selection=>{
    if(!active())return;
    if(!family){settlePost(favor(b,'loaf'),selection);return}
    if(stall){
      if(!nearby()||!changeCat(s,selection,world,hero,stall))return;
      sound('gift');
    }else b.follow=!b.follow;
    companion.world=null;
    save();returnWorld();
    toast(b.name+' · '+(b.follow?'멈춰 서서 고양이 이름표를 눌러 보세요.':'집 앞에서 기다립니다.'));
  };
  const title=stall?'빵집 뜰의 고양이':family?b.name+' 돌보기':'담요 위의 고양이';
  panel(stall?'새벽 빵집 · 미리암':'작은 발자국',title,'',exit,'post-pet');
  displayPet($('panelBody'),b,{family,bakery:!!stall,action,submit:savePet});
  if(family&&!stall){
    if(world.interior)action('쓰다듬기',()=>{if(active()&&world.interior){returnWorld();petHello()}},'secondary');
    else if(world===village)action('빵집 길 표시',()=>{if(active())guideTown('bakery')},'secondary');
  }
  action(stall?'취소':family?'돌아가기':'나중에 만나기',exit,'secondary');
}
function postActions(exit=returnWorld){
  action('이웃 편지 · '+s.postbag.claimed.length+' / 7',()=>showPost(exit),'secondary').prepend(insignia('mail'));
  if(world.interior&&s.postbag.blanket)action(s.postbag.claimed.includes('loaf')?s.postbag.name+' 돌보기':'새 식구 맞이하기',()=>showPet(exit),'secondary').prepend(insignia('house'));
}
function playSmith(note){
  panel('대장장이 우리','대장간의 세 종','',returnWorld,'post-song');
  playFairSong($('panelBody'),{
    reduced:reducedMotion.matches,ring:ringFairBell,
    onWin(){
      if(mode!=='panel'||$('panel').dataset.tone!=='post-song')return;
      if(note)settlePost(note,true);
      else{sound('gift');returnWorld();toast('세 종이 맑게 울렸습니다.')}
    }
  });
}
// Keep each resident's usual services available alongside the letter.
function offerPost(o){
  if(world!==village||mode!=='panel'||practice)return;
  const dest=o.service||o.type,note=localFavor(s.postbag,dest);
  if(!note){
    if(dest==='forge'&&s.postbag.claimed.includes('bell'))action('세 종 다시 연주하기',()=>playSmith(),'secondary');
    return;
  }
  const b=action(note.verb,()=>{
    if(note.id==='bell'){playSmith(note);return}
    if(note.id==='quill'){
      panel(note.from,'돌아오는 이에게','두루마리에 남길 한 줄을 고르세요. 이웃 편지에 간직됩니다.',returnWorld,'post-wish');
      displayQuill($('panelBody'),wish=>settlePost(note,wish));return;
    }
    settlePost(note);
  },'secondary post-offer');
  $('panelActions').prepend(b);
}

function enterHome(){
  if(world!==village||transitionAction)return;
  r().hp=hero.hp;rememberCombatResources();save();
  fade(()=>{
    const room=makeHome(s);
    scene(room,'village','safe',room.spawn,Math.PI);
    if(s.postbag.blanket&&!s.postbag.claimed.includes('loaf')){redraw(0);showPet();return}
    sound('open');toast(pilgrimName(s)+'의 집 · 등잔 '+homeRecord(s).lit.length+' / 7',2.4);
  });
}
function leaveHome(){
  if(!world?.interior||transitionAction)return;
  const door=townGoal(village,'home');
  r().hp=hero.hp;rememberCombatResources();save();
  fade(()=>{
    scene(village,'village','safe',{x:door.x,z:door.z},0);
    sound('open');
  });
}
function decorateHome(){
  if(!world?.interior)return;
  panel(pilgrimName(s)+'의 집','집 꾸미기','직물과 탁자 위에 놓을 물건을 골라 보세요. 이 기록에서 다음 순례에도 그대로 남습니다.',returnWorld,'hearth');
  homeEditor($('panelBody'),s,(key,id)=>{
    if(!world?.interior||!furnish(s,key,id))return false;
    // Keep the simulation and live party. Only the static furnishings change.
    const layout=makeHome(s);
    world.draw=layout.draw;world.drawDynamic=layout.drawDynamic;
    epoch++;save();sound('interact');
    return true;
  });
}
function hearthBook(){
  const count=homeRecord(s).lit.length;
  panel(pilgrimName(s)+'의 집','기억의 등잔',count===7?'일곱 등잔에 모두 불이 켜졌습니다.':'교회를 정화할 때마다 이 선반에 불이 하나씩 켜집니다. 다음 순례에도 꺼지지 않습니다.',returnWorld,'hearth');
  homeMemories($('panelBody'),s);
  postActions(hearthBook);
  action('여정 기록 보기',journal,'secondary');
}
function villageStall(o,receipt=''){
  if(world!==village||mode!=='world'&&mode!=='panel')return;
  const bakery=o.service==='bakery',id=bakery?'refresh':o.service==='vineyard'?'ward':'heal';
  const kind=bakery?'rest':'supplies',run=r();
  run.hp=hero.hp;
  const resources={mana:hero.mana,maxMana:maxMana(hero)};
  const choice=villageServiceOptions(run,kind,resources).find(v=>v.id===id);
  if(!choice)return;
  panel('마을 장터 · '+run.gold+' 골드',o.label,receipt||o.message,returnWorld,'village-stall');
  const text=bakery?'따뜻한 빵 먹기':choice.label+' 구입';
  const note=(!bakery&&run.vows?.fasting)?'금식의 서원 중에는 살 수 없습니다.':
    choice.description+(bakery?'':' · 보유 '+potionCount(run,id)+'개');
  const button=action(text+' · '+choice.price,()=>{
    if(mode!=='panel'||world!==village||r()!==run)return;
    const result=prepareInVillage(run,kind,id,resources);
    if(!result)return;
    if(bakery){hero.hp=run.hp;hero.mana=run.mana}
    save();sound(bakery?'gift':'buy');villageStall(o,result);
  },'choice',note);
  button.disabled=choice.disabled;
  if(bakery&&s.postbag.claimed.includes('loaf')&&atBakery(world,hero,o)){
    action('고양이 선택과 이름 변경',()=>showPet(()=>villageStall(o),o),'secondary post-offer');
  }
  if(bakery)action('내 집에 빵 바구니 놓기',()=>{
    furnish(s,'display','table');save();sound('gift');
    villageStall(o,'탁자에 빵과 열매를 차렸습니다. 집에서 다시 바꿀 수 있어요.');
  },'secondary');
}

function nearbyAction(o){
  if(!o)return;
  if(fieldDrop(o)){pickupField(o);return}
  if(!physicalDrop(o))sound('interact');
  if(place==='village'){
    if(o.type==='mailbox'){showPost();return}
    if(o.type==='home'){enterHome();return}
    if(o.type==='homeExit'){leaveHome();return}
    if(o.type==='homeDecor'){decorateHome();return}
    if(o.type==='homeLights'){hearthBook();return}
    if(o.type==='homeRest'){villageService({...villageStations.villageRest,title:'내 침대'});return}
    if(['spices','bakery','vineyard'].includes(o.service)){villageStall(o);offerPost(o);return}
  }
  if(o.type==='tideShell'){
    if(o===world.tideShell&&!practice&&!sim.locked&&findShell(s)){
      sound('rareEvent');collectBurst(o,'event');setupSigns();save();
      toast('파도가 든 조개 · 마을 강변 보급소에 전하세요.',3.4);
    }
    return;
  }
  if(o.type==='missionStation'){handleMissionStation(o);return}
  if(o.type==='antipasClue'){
    const pos={x:hero.x,z:hero.z},face=hero.angle;
    const secret=discoverAntipas(s);
    if(secret){rememberCombatResources();save();loadRoom(null,false,pos,face);sound('rareEvent');toast('숨은 문이 열렸습니다. 문을 지나 피난처로 들어가세요.',4)}
    return;
  }
  if(o.type==='resident'){speakToResident(o);offerPost(o);return}
  if(o.type==='lore'){
    const memories=['곁에 서 주어서 고맙네. 오늘은 첫 화살이 날아오기 전에 한 걸음 비켜 보게.','지난번 편지를 기억하는가? 등잔의 불꽃처럼 작은 선택도 길을 바꾼다네.','또 돌아왔구나. 이번에는 네가 고른 길 이야기를 듣고 싶네.'];
    const line=s.deaths?memories[(s.deaths-1)%memories.length]:o.message;
    toast(line,4);
    return
  }
  if(o.type==='forge'){forge();return}
  if(o.type==='talentShop'){talentShop();return}
  if(o.type==='journal'){journal();offerPost(o);return}
  if(o.type==='prophecyBook'&&place==='village'){prophecyBook();return}
  if(o.type==='lifeTree'){treePanel();return}
  if(o.type==='ladder'){ladderMenu();return}
  if(place==='village'&&Object.hasOwn(villageStations,o.type)){villageService(villageStations[o.type]);offerPost(o);return}
  if(o.type==='shop'||o.type==='workshop'){trade(o.type);return}
  if(o.type==='training'){trainingStart();return}
  if(o.type==='event'||o.type==='event-trigger'){
    r().hp=hero.hp;
    const event=eventOptions(s);
    if(event){
      const ordeal=here()?.kind==='ordeal';
      panel(ordeal?'선택 전투':event.rare?'드문 발견':'길 위의 사건',event.title,'',returnWorld,ordeal?'ordeal':event.rare?'rare-event':'event',ordeal?null:'event');
      showPilgrimEvent($('panelBody'),event,id=>{unlockSound();sound('interact');eventChoice(id,o)},pilgrimName(s));
      const q=here();
      if(event.rare&&!q.rareEventHeard){q.rareEventHeard=true;save();sound('rareEvent')}
    }
    return;
  }
  const q=here();
  if(o.type==='rest'){resting(q);return}
  if(rareId(o.type)){rareChamber(o);return}
  if(o.type==='waterworks'){openWaterworks(q);return}
  if(o.type==='gear'){const item=claimLoot(s,q);if(item){save();setupSigns();if(item.rar!=='common'){comparePickup(item);return}toast(item.name+' · 자동 습득',1.3)}}
  if(o.type==='promise'){finishSanctuary(o.id);return}
  save();setupSigns();updateHUD()
}
function keyAwardText(award){
  const items=Object.entries(chestKeyNames).filter(([id])=>award?.[id]>0).map(([id,name])=>name+' +'+award[id]);
  if(award?.gold)items.unshift('다윗의 열쇠 가득 참 · 대신 +'+award.gold+'골드');
  return items.join(' · ');
}
function beginChest(o){
  if(!controlsAvailable()||doorGrace>0||dist(o,hero)>1.7)return;
  const q=here();
  const offer=chestOffer(s,q,chestId(o));
  if(!offer)return;
  panel('발견한 보물',offer.name,'',returnWorld,'sealed-chest',null);
  showChestView($('panelBody'),{type:o.type,offer,wallet:keyWallet(s)});
  function openChest(key){
    if(mode!=='panel'||$('panel').dataset.tone!=='sealed-chest'||here()!==q)return;
    const rewards=openKeyChest(s,q,offer.id,key);
    if(!rewards)return;
    save();setupSigns();
    returnWorld();
    sound('chest');
    if(reducedMotion.matches)showChestRewards(o,rewards);
    else{startPickup(o,rewards);updateActionHints()}
  }
  if(offer.payments.length){
    const preferred=offer.payments.find(payment=>payment.affordable);
    for(const {key,cost,owned,affordable} of offer.payments){
      const name=chestKeyNames[key];
      const button=action(name+' '+cost+'개로 열기',()=>openChest(key),key===preferred?.key?'primary':'secondary');
      button.dataset.chestPayment=key;
      button.disabled=!affordable;
      if(!affordable)button.title=name+' '+(cost-owned)+'개 부족';
    }
  }else action('보급 상자 열기',()=>openChest());
  action('그대로 두기',returnWorld,'secondary');
}
function showChestRewards(o,rewards){
  Object.assign(hero,heroStats());
  collectBurst(o,'event');updateHUD();dropCue(rewards.item);
  redraw(0);
  const payment=rewards.payment;
  const receipt=payment?rewards.offer.name+' · '+chestKeyNames[payment.key]+' '+payment.cost+'개 사용':rewards.offer.name;
  let selected;
  function showRewards(){
    panel(receipt,rewards.offer.id==='supply'?'상자의 보급품':'상자의 보물','',returnWorld,'chest-reward',null);
    const wear=action('바로 착용',()=>{if(selected){wearPickup(selected);returnWorld();updateHUD()}});
    const compare=action('장비 비교',()=>{if(selected)comparePickup(selected,returnWorld,showRewards)},'secondary');
    const close=action('가방에 보관',returnWorld,'secondary');
    showChestView($('panelBody'),{type:o.type,offer:rewards.offer,rewards,weapon:r().weapon,
      selectedId:selected?.id,onGearSelected(gear){
        selected=gear;wear.hidden=!gear||gear.equippable===false;compare.hidden=!gear;
        if(gear){wear.setAttribute('aria-label',gear.name+' 바로 착용');compare.setAttribute('aria-label',gear.name+' 장비 비교')}
        close.hidden=!gear;
      }});
  }
  showRewards();
}
function finishSanctuary(id){
  const [gift]=rewardOptions(s);
  if(r().phase!=='reward'||(gift?.id??null)!==id)return;
  const area=r().church;
  const q=here();

  if(q.fieldLoot?.some(drop=>drop.id.startsWith('boss:'))){toast('보스가 떨어뜨린 전리품을 먼저 챙기세요.');return}
  collectGold();
  const item=claimLoot(s,q);
  save();setupSigns();
  if(item&&item.rar!=='common'){
    comparePickup(item,()=>finishSanctuary(id));
    return;
  }
  rememberCombatResources();
  const received=gift?.rar&&!s.promises.includes(id);
  const previousScriptures=s.scriptureChapters;
  const cleared=r().clearedChurches.length;
  if(!claimPromise(s,id))return;
  const supplies=r().villageSupplies?.length?'마을 보급 · '+r().villageSupplies.join(' · '):'';
  const scriptureAward=scriptureAwardSince(previousScriptures);
  if(s.unlockedDifficulty==='truth')write('wao-true-unlocked','yes');
  sound(received?'dropLegend':'gift');save();
  if(received||scriptureAward||supplies){
    panel(churchNames[area]+' 정화 · '+churchBlessings(s).length+' / 12',received?'전설의 복을 얻었습니다':scriptureAward?'말씀을 얻었습니다':'마을에서 보급품이 왔습니다','',null,'loot',null);
    if(received){
      const copy=lootBody(gift.label,gift.effect,blessingIcon(id),gift.description+' ('+scriptureReference(gift.reference)+')');
      copy.parentNode.dataset.rarity='legend';
    }
    showScriptureAward(scriptureAward);
    showScriptureAward(supplies);
    action('계속하기',advance);
  }else advance();
  function advance(){
    if(r().nameRevealPending){delete r().nameRevealPending;save();revealName(()=>{returnWorld();proceed()});return}
    returnWorld();proceed();
  }
  function proceed(){fade(()=>{
    if(r().thirdBellPending)thirdBell();
    else if(r().phase==='class')classes();
    else if(r().phase==='complete')epilogue();
    else{
      goVillage();
      const next=blessingChance(s,area);
      const progress=forgeStatus(r(),hero.forgeLevels);
      const notice=finalTarget()?'남쪽 마지막 문으로':!gift&&next?'재도전 시 복 확률 '+next+'%':'정화 완료';
      toast(r().clearedChurches.length>cleared
        ?notice+' · '+progress.label+(progress.short?' · 대장간에서 강화하세요':'')
        :churchNames[area]+' · '+notice,4.5);
    }
  })}
}
// A legendary find is an event: a star falls, a gold pillar rises, time slows
// for a breath and a banner names the piece.
const legendArrivals=new Map();
function announceGearDrop(drop){
  const piece=drop.gear,power=gearPower(piece);
  const effect=power?' · '+power.name:'';
  if(piece.rar==='epic'||isGrand(piece.rar))legendArrivals.set(drop.id,clock);
  if(!isGrand(piece.rar)){
    const grade={epic:'영웅',rare:'희귀',set:'세트'}[piece.rar]||'일반';
    collectBurst(drop,piece.rar==='rare'?'pickup':'event');
    dropCue(piece);
    toast(grade+' 장비 발견 · '+piece.name+effect+skillTag(piece),2.4,gearIcon(piece.slot,r().weapon,piece));
    if(power)$('toast').classList.add('epic-toast');
    return;
  }
  sound('dropLegend');
  if(!reducedMotion.matches){if(world?.kind==='boss')lootSlow=Math.max(lootSlow,.45);impact.cue({kind:'loot',angle:hero.angle},clock)}
  collectBurst(drop,'event');
  const banner=document.createElement('span');banner.className='legend-toast-mark';banner.textContent='✦';
  toast(({transcend:'초월 장비 출현 · ',origin:'태초 장비 출현 · '}[drop.gear?.rar]||'전설 장비 출현 · ')+(drop.gear?.name||'전설')+effect+skillTag(piece),3.4,banner);
  $('toast').classList.add('legend-toast');

}
const skillTag=item=>{const words=gearMasteryText(item);return words?' · '+words:''};
function dropCue(item){
  const rar=item?.rar;
  sound(item?.greater?'dropLegend':({common:'pickup',rare:'dropRare',epic:'dropEpic',legend:'dropLegend',set:'dropSet',transcend:'dropLegend',origin:'dropLegend'})[rar]||'gift');
  if(world?.kind==='boss'&&(isGrand(rar)||item?.greater)&&!reducedMotion.matches)lootSlow=.12;
}
function lootBody(title,description,icon,source){
  const item=document.createElement('div'),art=document.createElement('div'),copy=document.createElement('div');
  item.className='loot-display';art.className='loot-emblem';copy.className='loot-copy';
  const name=document.createElement('h3'),text=document.createElement('p');
  name.textContent=title;text.textContent=description;
  art.append(icon);copy.append(name,text);
  if(source){
    const context=document.createElement('small');context.className='comparison-quality';context.textContent=source;copy.append(context);
  }
  item.append(art,copy);$('panelBody').append(item);
  return copy;
}
function wearPickup(item){
  if(!equipItem(s,item.id))return;
  warmPilgrimPortrait(s.pilgrim?.gender,equipmentLook(s));
  Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);save();
}
// The best of the new finds, tried on together while no foe is near.
function offerFinds(){
  if(!gleaningHud)return;
  if(practice||sim.locked||r().phase==='defeat'||!newFinds.size){gleaningHud.offer(null);findsChanged=true;return}
  if(!findsChanged)return;
  findsChanged=false;
  const offer=gearUpgrades(s,newFinds);
  if(!offer.items.length)newFinds.clear();
  gleaningHud.offer(offer);
}
function wearFinds(){
  if(mode!=='world'||!sim||sim.locked||practice||transitionAction)return false;
  const offer=gearUpgrades(s,newFinds);
  if(!offer.items.length)return false;
  rememberCombatResources();
  for(const item of offer.items)wearPickup(item);
  newFinds.clear();findsChanged=true;offerFinds();
  collectBurst(hero,'event');sound('gift');
  toast('착용 · '+offer.items.map(i=>i.name).join(' · '),2.2,gearIcon(offer.items[0].slot,r().weapon,offer.items[0]));
  updateHUD();
  return true;
}
function comparePickup(item,done=returnWorld,goBack=done){
  panel((item.greater?'✦ 정금 · ':'')+item.rarity+' · '+item.slotName,item.power?item.rarity+' 장비 획득':'장비 획득','',goBack,'loot');
  if(item.power)$('panel').dataset.prize=item.rar;
  if(item.equippable===false){
    lootBody(item.name,item.description,gearIcon(item.slot,r().weapon,item),item.equipRestriction+' · 판매 가능');
    action('가방에 보관',done);
    return;
  }
  const worn=inventoryItems(s).find(i=>r().equipment[item.slot]===i.id);
  showGearComparison($('panelBody'),{weapon:r().weapon,current:worn,item,changes:compareGear(s,item),acquired:true});
  action('바로 착용',()=>{
    wearPickup(item);done();updateHUD();
  });
  action('가방에 보관',done,'secondary');
}
function eventChoice(id,origin=hero){
  const result=resolveEvent(s,id);
  if(!result)return;
  recordBroken();rememberCombatResources();
  save();
  if(result.battle){
    const last={x:hero.x,z:hero.z},face=hero.angle;
    loadRoom(null,false,last,face);
    sound('horn');
  }else{
    Object.assign(hero,heroStats(),{hp:r().hp});returnWorld();setupSigns();collectBurst(origin,'event');sound(result.rare?'rareEvent':'event');
  }
  if(result.item)comparePickup(result.item);
  toast(result.message,4);
}
function trainingStart(){
  panel('수련장','수련 선택','실험실에서 바꾼 직업과 기술은 순례 기록에 남지 않습니다.',returnWorld,'default','training');
  action('기본 수련',basicTraining,'choice','현재 장비로 공격과 대시 연습').prepend(insignia('sword'));
  action('전투 실험실',labOpen,'choice','직업 · 기술 · 각성 · 전장을 자유롭게 선택').prepend(insignia('duel'));
  if(ladderOpen(s))action('야곱의 사다리',()=>ladderMenu(trainingStart),'choice',ladderRecord(s)?'최고 '+ladderRecord(s)+'층 · 내 장비로 끝없이 오르기':'내 장비로 끝없이 오르기').prepend(insignia('ladder'));
}
// 실험실: try any calling, skill, rank and awakening without touching the
// save. The pilgrim cannot fall and never runs out of mana in here.
let labSetup=null,lastMeasures={};
const labWeapons=['sword','greatsword','bow','scales','wand'];
const labCallingNames={sword:'검사',greatsword:'전사',bow:'궁수',scales:'마법사',wand:'소환술사'};
const labHints={
  sword:'공격을 길게 눌러 3타 모아치기',
  greatsword:'열화 단층과 천벌 낙하 · 2타 뒤 고유기 또는 모아치기',
  bow:'이동하며 속사 · 모아치기로 밀치기 시도',
  scales:'5초 안에 세 주문을 이으면 삼중주',
  wand:'짧게 눌러 전환 · 길게 눌러 소환 · 모아치기로 총공격'
};
function labDefaults(weapon){
  return {weapon,tab:'skill',arena:labSetup?.arena||'ephesus',roomId:labSetup?.roomId??1,layoutEdition:labSetup?.layoutEdition??0,evolved:false,mount:false,attackMode:null,flurry:0,focus:0,spells:weapon==='scales'?[{element:'fire',role:0},{element:'frost',role:1},{element:'storm',role:2}]:undefined,thirdRank:0,first:'origin',second:'origin',summons:weapon==='wand'?['origin']:[],firstRank:0,secondRank:0,calling:0,augments:{}};
}
function labHero(look,baseStats){
  const L=labSetup;if(!L)return {};
  const training={[`mastery:${L.weapon}:0`]:L.firstRank,[`mastery:${L.weapon}:1`]:L.secondRank,[callingPath(L.weapon)]:L.calling};
  if(L.flurry)training.flurry=L.flurry;
  if(L.focus)training.focus=L.focus;
  if(L.weapon==='scales')training['mastery:scales:2']=L.thirdRank;
  if(L.weapon==='wand'){
    const host=Math.min(L.firstRank,L.hostRank??L.firstRank);
    Object.assign(training,{'summon:host':host,'summon:might':L.firstRank-host});
  }
  for(const [id,rank] of Object.entries(L.augments))if(rank>0)training[augmentPath(id)]=rank;
  const firstPool=L.weapon==='wand'?[...new Set([L.first,...L.summons])]:[L.first];
  const learnedTechniques=[...firstPool,L.second].filter(id=>id!=='origin');
  const trials=labPowers(L);
  return {...(trials.length?{uniquePowers:trials}:{}),...(look?{look:labEquipmentLook(L,look)}:{}),...labSetEffects(L,baseStats),...labWeaveStats(L,feel.attackMode),
    weapon:L.weapon,spells:L.spells,evolved:L.evolved,artUnlocks:{first:true,second:true,tempo:true},techniques:{first:L.first,second:L.second},
    learnedTechniques,artTraining:training,summonHost:[],labSummons:L.summons,swordAttackOrigin:true,swordUtilityOrigin:true,mounted:false,swordPath:false,mountUnlocked:!!L.mount,lab:true};
}
function labOpen(){
  labSetup??=labDefaults(r().weapon||'sword');
  const L=labSetup;
  panel('수련장 · 저장 기록에 영향 없음','전투 실험실','',guestLab?startTitle:trainingStart,'lab',null);
  const body=$('panelBody'),make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const root=make('div','lab'),tabs=make('nav','lab-tabs'),tools=make('div','lab-tools');
  const frame=make('div','workbench');
  frame.append(tabs,root);body.append(frame,tools);
  const active=L.tab;
  for(const [id,label] of [['skill','기술'],['augment','각성'],['gear','장비'],['link','연계'],['arena','전장']]){
    const tab=make('button','lab-tab',label);tab.type='button';tab.dataset.page=id;
    tab.setAttribute('aria-pressed',String(active===id));
    tab.onclick=()=>{L.tab=id;sound('interact');labOpen()};tabs.append(tab);
  }
  root.dataset.page=active;
  const section=(title,note)=>{const sec=make('section','lab-section');sec.append(make('h3','',title));if(note)sec.append(make('p','lab-note',note));const row=make('div','lab-row');sec.append(row);root.append(sec);return row};
  const chip=(row,label,on,fn,sub)=>{const b=make('button','lab-chip'+(on?' on':''),label);b.type='button';if(sub)b.append(make('small','',sub));
    b.onclick=()=>{unlockSound();sound('interact');const top=root.scrollTop;fn();labOpen();if(L===labSetup)$('panelBody').querySelector('.lab').scrollTop=top};
    b.setAttribute('aria-pressed',String(on));row.append(b);return b};
  const rail=make('div','lab-rail');body.prepend(rail);
  for(const w of labWeapons)chip(rail,labCallingNames[w],L.weapon===w,()=>{
    if(w!==L.weapon)labSetup={...labDefaults(w),link:L.link};
  }).prepend(gearIcon('weapon',w));
  chip(tools,L.mount?'기승 켜짐':'기승 체험',L.mount,()=>{L.mount=!L.mount},ridingStyle[L.weapon]).title=ridingStyle[L.weapon];
  chip(tools,L.evolved?'진화 켜짐':'진화 체험',L.evolved,()=>{L.evolved=!L.evolved},classDetails(L.weapon).description);
  const trained=L.firstRank===4&&L.secondRank===4&&(L.weapon!=='scales'||L.thirdRank===4)&&L.calling===3;
  chip(tools,trained?'수련 완료':'최대 수련',trained,()=>{
    L.firstRank=L.secondRank=L.thirdRank=trained?0:4;
    L.calling=trained?0:3;
  },trained?'수련 해제':'기술 · 직업');
  if(active==='arena'){
    const holds=section('공격을 길게 누르면','검·대검·완드는 기본 연계의 마지막 타격에서 모읍니다.');
    holds.classList.add('lab-hold');
    for(const [id,label] of [[null,'기기 설정'],['chain','기본 연계'],['rapid','평타 연속'],['draw','바로 모으기']])
      chip(holds,label,L.attackMode===id,()=>{L.attackMode=id});
    const paths=section('평타와 모아치기 수련','연속 타격은 평타 적중으로 피해와 속도를 높이고, 깊은 호흡은 2·3단계 모아치기를 강화합니다.');
    paths.classList.add('lab-paths');
    chip(paths,'연속 타격 3단계',!!L.flurry,()=>{L.flurry=L.flurry?0:3});
    chip(paths,'깊은 호흡 3단계',!!L.focus,()=>{L.focus=L.focus?0:3});
  }
  if(active==='gear')labGear(L,{section,chip,make});
  if(active==='arena'){
    const courts=section('전장',L.evolved?arts[L.weapon].evolution:'마나가 계속 회복되며, 쓰러지지 않습니다.');
    for(const [i,id] of CHURCH_IDS.entries()){
      const entry=chip(courts,churchNames[id],L.arena===id,()=>{L.arena=id});
      const art=make('span','court-preview');
      art.style.backgroundPosition='0 '+(100*i/(CHURCH_IDS.length-1))+'%';
      art.setAttribute('aria-hidden','true');entry.prepend(art);
    }
    const layouts=section('전장 구도');
    ['구도 Ⅰ','구도 Ⅱ','구도 Ⅲ'].forEach((label,i)=>chip(layouts,label,L.layoutEdition===i,()=>{L.layoutEdition=i}));
    const floors=section('순례길 선택');
    floors.classList.add('lab-floors');
    for(let id=1;id<=14;id++){
      const floor=chip(floors,'',L.roomId===id,()=>{L.roomId=id});
      floor.append(courtBadge(L.arena,id,L.layoutEdition));
    }
  }
  if(active==='skill'){
    const firstList=techniqueChoices(L.weapon,'first'),secondList=techniqueChoices(L.weapon,'second');
    const nameOf=(t,slot)=>artName(L,slot,t);
    function techniqueChip(row,t,slot,on,change){
      const b=chip(row,nameOf(t,slot),on,change,t.style);
      b.prepend(skillArt(L.weapon,slot,labHero(),t));
      b.title=artEffect(L,slot,t);
      if(on){
        const rank=slot===0?L.firstRank:L.secondRank;
        const effect=make('p','lab-effect');
        const stage=L.weapon!=='wand'||slot===1?t.ranks?.[rank-1]:null;
        effect.append(make('b','',nameOf(t,slot)+(stage?' · '+rank+'단계':'')),stage||b.title);
        row.parentNode.append(effect);
      }
    }
    const rankRow=(title,key)=>{const row=section(title);for(let k=0;k<=4;k++)chip(row,k?k+'단계':'수련 전',L[key]===k,()=>{L[key]=k})};
    if(hasSpells(L)){
      L.spells.forEach((pick,i)=>{
        const spell=spellAt(L,i);
        const rankKey=['firstRank','secondRank','thirdRank'][i],rank=L[rankKey];
        const row=section(spellKeys[i]+' · '+spell.name,spell.description+(rank?' '+rank+'단계 · '+spell.ranks[rank-1]:''));
        row.classList.add('spell-grid');
        for(const el of elementIds){
          const picked=L.spells.find(other=>other.element===el);
          const button=chip(row,makeSpell(el,0).label,pick.element===el,()=>{
            if(picked)picked.element=pick.element;
            pick.element=el;
          });
          button.prepend(skillArt(L.weapon,i,L,makeSpell(el,pick.role)));
          if(picked&&pick!==picked)button.title='두 속성의 자리를 바꿉니다.';
        }
        const roles=section('주문 역할');
        spellRoles.forEach((role,j)=>chip(roles,role,j===pick.role,()=>{pick.role=j}));
        rankRow('주문 수련',rankKey);
      });
    }else if(L.weapon==='wand'){
      const row=section('소환수','소환할 종류를 고르세요. 공격 고유기를 탭하면 전환하고 꾹 누르면 소환합니다. 역량이 부족하면 다른 종류와 자동으로 교대합니다.');
      for(const t of firstList){
        const on=L.summons.includes(t.id);
        techniqueChip(row,t,0,on,()=>{
          if(on&&L.summons.length>1)L.summons=L.summons.filter(id=>id!==t.id);else if(!on)L.summons=[...L.summons,t.id];
          if(!L.summons.includes(L.first))L.first=L.summons[0];
        });
      }
    }else{
      const row=section('공격 고유기');
      for(const t of firstList)techniqueChip(row,t,0,L.first===t.id,()=>{L.first=t.id});
    }
    if(!hasSpells(L)){
      rankRow('공격 고유기 수련','firstRank');
      if(L.weapon==='wand'&&L.firstRank){
        const row=section('소환 수련 배분','무리 한 단계마다 역량이 2 늘고 위력 한 단계마다 공격력이 22%, 생명이 15% 오릅니다.');
        const host=Math.min(L.firstRank,L.hostRank??L.firstRank);
        for(let n=0;n<=L.firstRank;n++)chip(row,'무리 '+n+' · 위력 '+(L.firstRank-n),n===host,()=>{L.hostRank=n});
      }
      const second=section('유틸기');
      for(const t of secondList)techniqueChip(second,t,1,L.second===t.id,()=>{L.second=t.id});
      rankRow('유틸기 수련','secondRank');
    }
    const card=callingCards[L.weapon];
    if(card){const row=section('직업 단련 · '+card.name,card.description);for(let k=0;k<=3;k++)chip(row,k?k+'단계':'없음',L.calling===k,()=>{L.calling=k})}
  }
  const info=make('div','lab-ready');
  const summary=active==='gear'?'고유 효과 '+labPowers(L).length+'개':active==='arena'?pilgrimagePlan(L.arena,'normal',L.roomId).name:'카드 조합';
  info.append(make('strong','',labCallingNames[L.weapon]),make('small','',churchNames[L.arena]+' · '+summary));
  $('panelActions').append(info);
  action('동작 보기',()=>{
    const setup=labHero(equipmentLook(s));
    panel('전투 실험실','동작 보기','',labOpen,'motion',null);
    openMotion($('panelBody'),setup,s.pilgrim?.gender||'male',
      labCallingNames[L.weapon],reducedMotion.matches);
  },'secondary motion-open');
  action('피해 측정',openMeter,'secondary meter-open');
  action('실험 시작',labStart);
  action('모두 초기화',()=>{labSetup=labDefaults(L.weapon);labOpen()},'secondary');
  labWorkshop({root,tabs,tools,rail,info,setup:L,hero:labHero(),refresh:labOpen});
  const linkCount=tabs.querySelector('[data-page=link] .lab-count');
  function linkStatus(){
    linkCount.textContent=L.link?.enabled?'켬':'끔';
    if(active==='link')info.lastElementChild.textContent=L.link?.enabled?'가상 장비 · 저장 안 됨':'장비 연계 꺼짐';
  }
  if(active==='link')labWeave(L,{root,make,attackMode:feel.attackMode,changed(){
    linkStatus();unlockSound();sound('interact');
  }});
  linkStatus();
}
function backToLab(){
  if(!guestLab&&world?.lab){
    sim=null;fade(()=>{goVillage();labOpen()});
  }else labOpen();
}
function openMeter(score=null){
  panel('전투 실험실','피해 측정','',backToLab,'lab-score',null);
  showLabScore($('panelBody'),{weapon:labSetup.weapon,
    previous:lastMeasures,score,start:labStart});
  if(score)lastMeasures[score.targets]=score;
}
function labStart(targets=0){
  if(transitionAction||!initRender())return;
  const w=targets?makeWorld({kind:'normal',id:1,church:'ephesus',layoutEdition:0,layoutSeed:31,neighbors:[]}):
    makeWorld({kind:'normal',id:labSetup.roomId,church:labSetup.arena,layoutEdition:labSetup.layoutEdition,neighbors:[]});
  if(targets)w.labMeter=createLabMeter(targets,labSetup.weapon);
  if(guestLab)Object.assign(r(),labHero());
  w.practiceDrill=true;w.lab=true;
  fade(()=>{scene(w,'training','normal',w.spawn,Math.PI,true);fieldTip.hidden=true;visible('toast',false)},true);
}
// Timed by simulation steps, not by the wall clock. A course keeps its
// starting date across midnight. No writing to a pilgrim slot, even on exit.
let bells=null;
function bellLabel(){
  return (bells.sanctuary?'성소 ':'시련 ')+((world.bellStage.round??bells.clears.length)+1)+'/'+bells.route.length;
}
function bellMenu(rush=false){
  const date=bellDate();
  panel('도전 모드','','',startTitle,'bells',null);
  const body=$('panelBody');
  trialTabs($('panelTitle'),rush,bellMenu,rush?'보스 연전 · 직업별 최단 시간':date.slice(5).replace('-','.')+' · 한국 자정 갱신');
  if(rush){
    const go=action('연전 시작',()=>beginBellRun(go.dataset.weapon,date,true));
    sanctuaryLobby(body,sanctuaryRecords(read(sanctuaryKey)),weapon=>{
      go.dataset.weapon=weapon;
      go.textContent=bellRoles[weapon][0]+' · 연전 시작';
    },bells?.weapon);
    const tip=document.createElement('small');
    tip.className='bell-brief';
    tip.textContent='생명과 축복을 이어 보스 7연전에 도전하세요. 종을 울리면 생명 24를 회복합니다.';
    $('panelActions').prepend(tip);
    return;
  }
  const board=bellRecords(read(bellKey),date);
  const go=action('도전 시작',()=>{
    if(date!==bellDate()){bellMenu();toast('오늘의 전장이 바뀌었습니다.');return}
    beginBellRun(go.dataset.weapon,date);
  });
  bellLobby(body,board,churchNames,insignia,weapon=>{
    go.dataset.weapon=weapon;
    go.textContent=bellRoles[weapon][0]+' · 도전 시작';
  });
  const tip=document.createElement('small');
  tip.className='bell-brief';
  tip.textContent='적중으로 종을 채우고 눌러서 회복하세요. 전장마다 돌파 · 종 울리기 · 피격 목표에 별 하나씩!';
  $('panelActions').prepend(tip);
}
function beginBellRun(weapon,date=bellDate(),rush=false){
  if(transitionAction||!initRender())return;
  setAudio();requestLandscape(true);
  prepareIconArt('skill-motifs');
  guestLab=true;s=newGame();ensureGear(s);
  bells=rush?beginSanctuaries(weapon):beginBells(weapon,date);
  labSetup={...labDefaults(weapon),trials:bells.trials};
  enterBellStage();
}
function enterBellStage(){
  const stage=freshBellStage(bells.route[bells.clears.length]);
  const w=makeWorld({...stage,neighbors:[]});
  w.bellStage=stage;
  Object.assign(r(),labHero(),{church:w.church});
  fade(()=>{
    scene(w,'training',w.kind,w.spawn,Math.PI,true);
    fieldTip.hidden=true;visible('toast',false);
    ringFairBell(bells.clears.length%3);
  });
}
function endSanctuary(run,stage,won){
  if(won&&!clearSanctuary(run,stage,sim.elapsed,hero))return;
  const n=run.clears.length,done=n===run.route.length;
  if(won&&!done){
    sound('roomClear');
    panel('일곱 성소','축복 선택','',null,'bells',null);
    const info=document.createElement('small');
    info.className='bell-date';
    info.textContent='생명 '+run.hp+'/'+run.maxHp+' · 누적 '+sanctuaryTime(sanctuaryTotal(run).ms);
    $('panelTitle').append(info);
    sanctuaryDraft($('panelBody'),run,id=>{
      if(transitionAction||!chooseBlessing(run,id))return;
      sound('gift');enterBellStage();
    });
    const tip=document.createElement('small');
    tip.className='bell-brief';
    tip.textContent='다음 상대　'+CAMPAIGN[run.route[n].church].foe;
    $('panelActions').append(tip);
    action('도전 종료',()=>{if(!transitionAction)endSanctuary(run,stage,false)},'secondary');
    return;
  }
  const board=sanctuaryRecords(read(sanctuaryKey)),best=board[run.weapon];
  const record=done&&recordSanctuaries(board,run);
  let stored=false;
  if(record){
    const data=JSON.stringify(board);
    write(sanctuaryKey,data);stored=read(sanctuaryKey)===data;
  }
  sound(done?'bossClear':'fallen');
  panel('일곱 성소',done?'일곱 성소를 돌파했습니다':n?'성소 '+n+'곳 돌파':'첫 성소에서 쓰러졌습니다','',startTitle,'bells',null);
  sanctuaryReport($('panelBody'),run,stage,sim.elapsed,best,stored);
  if(record&&!stored)toast('이 기기에 기록을 저장하지 못했습니다.');
  action('다시 도전',()=>beginBellRun(run.weapon,undefined,!!run.sanctuary));
  action('직업 선택',()=>bellMenu(true),'secondary');
}
function endBellStage(won){
  if(bells.sanctuary)return endSanctuary(bells,world.bellStage,won);
  const run=bells,stage=world.bellStage;
  if(won)clearBell(run,stage,sim.elapsed,hero.hp);
  const done=run.clears.length===3;
  if(won&&!done){
    sound('roomClear');
    panel('세 종의 시련','다음 전장의 전설 장비','',null,'bells',null);
    const hint=document.createElement('small');
    hint.className='bell-date';hint.textContent='4초 안에 다음 기술로 연계';
    $('panelTitle').append(hint);
    bellDraft($('panelBody'),run,id=>{
      if(transitionAction||!pickBell(run,id))return;
      sound('gift');enterBellStage();
    },churchNames);
    action('도전 종료',()=>endBellStage(false),'secondary');
    return;
  }
  const board=bellRecords(read(bellKey),bellDate());
  const best=board.date===run.date?board.best[run.weapon]:null;
  const record=done&&finishBells(board,run);
  let stored=false;
  if(record){
    const data=JSON.stringify(board);
    write(bellKey,data);stored=read(bellKey)===data;
  }
  sound(done?'bossClear':'fallen');
  panel('세 종의 시련',done?'세 전장을 돌파했습니다':'시련을 마쳤습니다','',startTitle,'bells',null);
  bellReport($('panelBody'),run,done,stored,churchNames,{stage,elapsed:sim.elapsed,best});
  if(record&&!stored)toast('이 기기에 기록을 저장하지 못했습니다.');
  if(done&&run.date!==board.date)toast('새 도전이 열려 어제 시작한 기록은 남기지 않습니다.');
  action('다시 도전',()=>beginBellRun(run.weapon));
  action('직업 선택',bellMenu,'secondary');
}

// 야곱의 사다리. The climb lives in the record, so a pilgrim can stop on any
// rung and take it up again. The journey's own room and life are untouched.
function ladderMenu(goBack=returnWorld){
  if(!ladderOpen(s)){
    announce('벧엘의 돌기둥','첫 교회의 약속을 받으면 이 돌 위로 사다리가 섭니다.',3.6,{reference:'창 28:18'});return;
  }
  panel('벧엘 · 창세기 28장','야곱의 사다리','',goBack,'ladder');
  showLadderLobby($('panelBody'),s,{start(mode,rung){
    if(transitionAction)return;
    if(mode==='new')beginClimb(s,{rung,seed:Math.floor(Math.random()*0xffffffff)});
    sound('event');save();enterRung();
  }});
}
function enterRung(){
  const climb=s.ladder.climb;
  if(transitionAction||ascent||!climb)return;
  if(climb.stage!=='fight'){ladderChoice();return}
  const foes=ladderFoes(climb);
  const w=makeWorld({kind:foes.kind,church:foes.church,id:foes.rung,layoutSeed:foes.layoutSeed,neighbors:[],ladder:foes});
  save();
  const calm=reducedMotion.matches;
  const arrive=()=>fade(()=>{
    scene(w,'training',foes.kind,w.spawn,Math.PI,true);
    toast(foes.rung+'층 · '+(isBethel(foes.rung)?'벧엘을 지키는 자':w.sky.name),1.8);
    if(calm){firstGuide('ladder');return}
    // Up the last steps from below, with the whole court already in view.
    const foot={x:0,z:w.court.halfZ+2.1};
    ascend([foot,{x:0,z:w.court.halfZ-.5},w.spawn],6.6,()=>firstGuide('ladder'));
    cam.z=foot.z-1.2;
  });
  if(calm||world?.ladder?.rung!==foes.rung-1||sim?.locked||!(hero?.hp>0)){arrive();return}
  // The pilgrim walks to the stair and climbs until the light takes them.
  returnWorld();
  const top=-world.court.halfZ;
  ascend([{x:hero.x,z:hero.z},...hero.z>top+.8?[{x:0,z:top+.5}]:[],{x:0,z:top-3.9}],7.4,arrive,.16);
}
// The simulation rests while the pilgrim is on the stairs.
function ascend(points,speed,done,early=0){
  const court=world.court;
  hero.mounted=false;hero.dash=0;
  ascent={path:climbPath(points,z=>stairHeight(court,z),speed),elapsed:0,phase:hero.phase||0,done,early};
  stepAscent(0);
}
function stepAscent(dt){
  const {path,done,early,phase}=ascent,left=()=>path.time-ascent.elapsed;
  ascent.elapsed+=dt;
  const at=path.at(ascent.elapsed);
  Object.assign(hero,{x:at.x,z:at.z,y:at.y,angle:at.angle,bladeAngle:at.angle,phase:(phase+at.travel*.32)%1,sprint:true,sprintBlend:1,strideWeight:1,strideLength:3.9});
  hero.move=hero.gaitMove=1;
  if(clock-lastFoot>.23){lastFoot=clock;sound('run')}
  if(early?left()>early:!at.done)return;
  if(!early){
    Object.assign(hero,{y:0,move:0,gaitMove:0,sprint:false,phase:0,angle:Math.PI});
    ascent=null;resetInput();
  }else if(ascent.leaving)return;
  else ascent.leaving=true;
  done();
}
function rungWon(){
  const climb=s.ladder.climb;
  climb.mount=hero.mountCharge;
  if(hero.weapon==='wand')climb.host=sim.summonHost();
  const won=clearRung(s,r().weapon,{life:hero.hp/hero.maxHp,mana:hero.mana/Math.max(1,maxMana(hero)),seconds:sim.elapsed});
  if(won.rung>=10&&s.promises.includes('last_victory')&&!r().trialReward){grantBossGrace(r());r().trialReward=true}
  save();sound(isBethel(won.rung)?'bossClear':'roomClear');
  // A breath on the landing while the stair lights up.
  landing={at:clock+(isBethel(won.rung)?2.5:1.45),won};
}
function ladderChoice(won){
  const climb=s.ladder.climb,bethel=climb.stage==='bethel';
  landing=null;
  panel(bethel?'벧엘':climb.rung+'층 층계참',bethel?'짐과 그 안의 능력':'은혜 하나를 고르세요','',null,'ladder',null);
  const pick=id=>{
    if(transitionAction||!(bethel?takeBurden(climb,id):takeGrace(climb,id)))return;
    sound('gift');enterRung();
  };
  if(bethel)showBethel($('panelBody'),climb,won,{pick,rest:()=>ladderEnd(false)});
  else showLadderDraft($('panelBody'),climb,won,{pick});
}
function ladderEnd(fallen){
  if(transitionAction)return;
  const climb=endClimb(s);
  if(!climb)return;
  climb.seconds+=fallen?Math.round(sim.elapsed):0;
  save();sound(fallen?'fallen':'bossClear');
  panel('야곱의 사다리',fallen?'내일 다시 오를 수 있습니다':'평안히 내려왔습니다','',()=>trainingEnd(),'ladder',null);
  showLadderEnd($('panelBody'),s,climb,{fallen});
  const row=document.createElement('div');row.className='ladder-foot';
  for(const [name,className,run] of [['다시 오르기','ladder-go',()=>ladderMenu(()=>trainingEnd())],['마을로','ladder-second',()=>trainingEnd()]]){
    const b=document.createElement('button');b.type='button';b.className=className;b.textContent=name;b.onclick=()=>{sound('interact');run()};row.append(b);
  }
  $('panelBody').querySelector('.ladder-end').append(row);
}
function basicTraining(){
  const w=makeWorld({kind:'normal',id:4,church:'ephesus',neighbors:[]});
  w.practiceDrill=true;
  scene(w,'training','normal',w.spawn,Math.PI,true);
  firstGuide('practice');
}
function trainingEnd(msg){if(guestLab){startTitle();return}sim=null;fade(()=>{goVillage();if(msg)toast(msg)})}
function classDetails(weapon){
  return {weapon,label:labCallingNames[weapon],
    skills:weapon==='scales'?['속성 카드 3장','주문 삼중주']:artNames(weapon,false),description:arts[weapon].evolution};
}
function spellDraft(selected=null){
  const run=r();
  retireMageTechniques(run);
  const offers=draftElements(run);
  if(!offers.length)return false;
  save();
  const slot=run.spells.length;
  const learned=run.spells.map((_,i)=>spellKeys[i]+' · '+spellAt(run,i).name);
  const chosen=selected?makeSpell(selected,0):null;
  const motifs={fire:'fire',water:'river',storm:'lightning',wind:'dash',earth:'branch',poison:'chalice',light:'light',frost:'frost',spirit:'echo',moon:'light'};
  const next=chosen?chosen.label+'의 역할 선택':'속성 카드 선택';
  panel('저울의 주문서 · '+(slot+1)+' / 3',spellKeys[slot]+'  '+next,
    learned.join('   ✦   ')||'속성을 고른 뒤 공격·방어·제어 중 하나를 골라 주세요. 주문 선택은 무료입니다.',chosen?()=>spellDraft():null,'arts',null);
  for(let i=0;i<3;i++){
    const pick=makeSpell(selected||offers[i],selected?i:0);
    const title=chosen?pick.name:pick.label;
    const card=action('',()=>{
      if(run!==r()||run.spells.length!==slot)return;
      if(!chosen){spellDraft(pick.element);return}
      if(!chooseSpell(run,pick.element,pick.role))return;
      sound('gift');save();
      if(!spellDraft())resumeSlot();
    },'art-card spell-card');
    card.style.setProperty('--ink',pick.color);
    card.dataset.color=pick.element;
    const header=document.createElement('span'),emblem=document.createElement('span'),labels=document.createElement('span');
    header.className='art-card-header';emblem.className='art-card-emblem';labels.className='art-card-labels';
    const motif=chosen?['weapon','shield','control'][pick.role]:motifs[pick.element];
    const {image}=abilityIcon({behaviorIcon:motif},'scales');
    const glyph=skillArt('scales',slot,run,pick);
    glyph.classList.add('art-effect-mark');
    emblem.append(image,glyph);
    const label=document.createElement('span'),summary=document.createElement('small'),note=document.createElement('small');
    label.className='art-card-name';label.textContent=title;
    summary.className='art-card-summary';
    summary.textContent=chosen?pick.description:pick.effect;
    note.className='art-growth';
    note.textContent=chosen?'마나 '+pick.cost+' · 재사용 '+pick.cooldown+'초':'공격 주문 · '+pick.name;
    const meta=document.createElement('span');
    meta.className='art-rank';meta.textContent=chosen?pick.style:pick.trait;
    labels.append(meta);
    header.append(emblem,labels);
    card.append(header,label,summary,note);
  }
  const tip=document.createElement('small');tip.className='spell-guide';
  tip.textContent=chosen?'전투 밖에서 기술도감을 열면 주문의 역할을 바꿀 수 있습니다.':spellGuide;
  $('panelActions').append(tip);
  return true;
}
function classes(){
  panel('계시록 6장 모티프','네 말의 길','',null,'calling');
  const options=promotionWeapons.map(classDetails),talents=promotionTalents(r());
  showClassSelection($('panelBody'),options,weapon=>{
    if(!chooseClass(s,weapon))return;
    // The last guardian reward was earned before the class switch and is still unpicked.
    if(r().bossGracePending)r().promotionReceipt=talents;
    save();
    const receipt=labCallingNames[weapon]+' 전직 · 카드 '+talents+'장 정산 · 달란트 +'+talents;
    if(weapon==='scales'&&spellDraft()){toast(receipt,3.5);return}
    goVillage();toast(receipt+' · '+forgeStatus(r(),hero.forgeLevels).label,5);
  },{talents});
}
function resting(q){
  if(!q?.offeringAvailable||sim.locked||q!==here()||practice)return;
  const run=r(),before=hero.hp;
  run.hp=hero.hp=Math.min(hero.maxHp,before+Math.ceil(hero.maxHp*.34));
  if(before===run.hp)grantPotion(run,'ward');
  q.offeringAvailable=false;
  save();setupSigns();sound('campFinish');
  toast(before===run.hp?'휴식 · 포도주 부대 +1':'휴식 · 생명 +'+(run.hp-before),2);
}
function rareChamber(object){
  const room=here(),run=r(),site=rareSites[room?.kind];
  if(!site||practice||sim?.locked||place!=='church'||!activeSite(s,room)||object.type!==room.kind)return;
  run.hp=hero.hp;rememberCombatResources();
  const session=epoch,available=()=>mode==='panel'&&$('panel').dataset.tone==='rare-chamber'&&
    session===epoch&&run===r()&&here()===room&&activeSite(s,room);
  panel('숨은 방 · '+churchNames[run.church],site.title,'',returnWorld,'rare-chamber');
  showRarePanel($('panelBody'),room,run,{
    action,select:()=>{unlockSound();sound('interact')},
    turn(i){
      if(!available())return;
      const result=turnSite(s,room,i);
      if(result){
        save();
        if(result.solved)sound('gift');
        else ringFairBell(result.values[i]%3);
      }
      return result;
    },
    claim(choice){
      if(!available())return;
      const result=takeGift(s,room,choice);
      if(!result)return;
      object.spent=true;setupSigns();hideSigns();save();
      Object.assign(hero,heroStats(),{hp:run.hp});collectBurst(object,'event');
      dropCue(result.item);
      if(result.item){comparePickup(result.item);return}
      returnWorld();updateHUD();toast(result.message,3.2);
      if(run.gracePending>0)graces();
    }
  });
}
function legendGallery(ret){
  panel('순례자의 도감','고유 장비','',ret,'legend-gallery');
  showLegends($('panelBody'),ret===startTitle?null:s);
}

function openWaterworks(room){
  const run=r();
  if(place!=='church'||room?.kind!=='waterworks'||!room.offeringAvailable)return;
  run.hp=hero.hp;
  rememberCombatResources();
  panel('순례길 · 물길의 방','닫힌 수로','',returnWorld,'waterworks');
  const atGates=()=>mode==='panel'&&$('panel').dataset.tone==='waterworks'&&here()===room;
  showWaterworks($('panelBody'),{
    progress:waterworksProgress(room,room.layoutSeed??run.map.seed),maxHp:run.maxHp,damage:run.maxHp-run.hp,
    onTurn(index){
      if(!atGates())return null;
      const progress=turnWaterworksRoom(s,index);
      if(progress){save();sound(progress.complete?'campHit':'interact')}
      return progress;
    },
    onClaim(choice){
      if(!atGates())return;
      const reward=claimWaterworksRoom(s,choice);
      if(!reward)return;
      Object.assign(hero,heroStats(),{hp:run.hp});
      save();returnWorld();setupSigns();sound('campFinish');
      const receipt=[reward.heal&&'생명 '+reward.heal+' 회복',reward.potions&&potions.heal.name+' +'+reward.potions,
        reward.wards&&potions.ward.name+' +'+reward.wards,reward.dust&&'정금 +'+reward.dust].filter(Boolean);
      toast('물길 개방 · '+receipt.join(' · '),3);
    }
  });
}
function openMarket(receipt='',stockView='stock',selection,pageIndex=0){
  const q=here(),run=r();
  if(place!=='church'||run.phase!=='map'||q?.kind!=='shop')return;
  run.hp=hero.hp;
  const unstocked=!q.merchantSupplies||!Object.hasOwn(run.gearVendors||{},run.church+'/'+q.id);
  const goods=shopOffers(s);
  const build=recommendedBuild(run,gearStats(s).familyCounts);
  if(unstocked)save();
  panel('순례길 · 교역소','길 위의 상인','',returnWorld,'market');
  const atMarket=()=>place==='church'&&here()===q&&mode==='panel'&&$('panel').dataset.tone==='market';
  function receiptAfter(cue,note,view,selected,page){
    Object.assign(hero,heroStats(),{hp:run.hp});save();sound(cue);openMarket(note,view,selected,page);
  }
  showBazaar($('panelBody'),{
    weapon:run.weapon,gold:run.gold,inventory:inventoryItems(s),spoils:marketSpoils(s),offers:goods,canEat:run.hp<run.maxHp,receipt,stockView,selection,pageIndex,
    recommendedFamily:build?.family,buildLabel:build?.name,
    onHunt:(view,page)=>openHunt(()=>openMarket('',view,undefined,page),build?.family),
    onBuy(id,kind,page){
      if(!atMarket())return;
      unlockSound();
      const offer=goods.find(item=>item.id===id);
      if(offer&&buyOffer(s,id)){
        const buyback=kind==='buyback';
        if(offer.kind==='sealed'){
          // The seal breaks at the counter: name the piece and let rarer finds ring out.
          const opened=inventoryItems(s).find(item=>item.id===q.lastSealed);
          const cue={legend:'dropLegend',set:'dropSet',epic:'dropEpic',rare:'dropRare'}[opened?.rar]||'buy';
          receiptAfter(cue,'봉인을 뜯었습니다 · '+(opened?opened.rarity+' '+opened.name:offer.name)+' · −'+offer.cost+' 골드','stock',undefined,page);
          return;
        }
        receiptAfter('buy',offer.name+(buyback?' 되사기':' 구매')+' · −'+offer.cost+' 골드',buyback?'buyback':'stock',offer.kind==='supply'?id:undefined,page);
      }
    },
    onSell(id,view,page){
      if(!atMarket())return;
      unlockSound();
      const item=inventoryItems(s).find(entry=>entry.id===id);
      if(item&&sellItem(s,id))receiptAfter('sell',item.name+' 판매 · +'+item.saleValue+' 골드',view,undefined,page);
    },
    onSellSpoil(id,view,page){
      if(!atMarket())return;
      unlockSound();
      const sold=sellSpoils(s,id);
      if(sold)receiptAfter('sell',(id?spoils[id].name+' ':'전리품 ')+sold.count+'점 판매 · +'+sold.gold+' 골드',view,undefined,page);
    },
    onBulkSell(ids,view,page){
      if(!atMarket())return;
      unlockSound();
      const selected=new Set(ids),before=run.gold;
      const count=inventoryItems(s).filter(item=>selected.has(item.id)&&item.rar==='common'&&!item.equipped&&sellItem(s,item.id)).length;
      if(count)receiptAfter('sell','일반 장비 '+count+'개 판매 · +'+(run.gold-before)+' 골드',view,undefined,page);
    }
  });
}
function openHunt(onBack,family){
  const offer=huntOptions(s);
  if(!offer)return;
  panel('순례길','장비 수색 의뢰','',onBack,'hunt');
  const choice=offer.families?.some(option=>option.id===family)?{...offer,preferred:family}:offer;
  showHunt($('panelBody'),{weapon:r().weapon,offer:choice,onCommission(family,slot){
    if(mode!=='panel'||$('panel').dataset.tone!=='hunt'||!commissionHunt(s,family,slot))return;
    save();sound('gift');openHunt(onBack,family);
  }});
}
function trade(type,receipt='',selected,job='gear'){
  if(type==='shop'){openMarket(receipt);return}
  const village=place==='village'&&!practice;
  if(!village&&(place!=='church'||here()?.kind!=='workshop'||r().phase!=='map'))return;
  const run=r();
  run.hp=hero.hp;
  panel(village?'순례자의 마을':'순례길','브살렐의 공방','',returnWorld,'workshop');
  const q=here();
  const atForge=()=>here()===q&&mode==='panel'&&$('panel').dataset.tone==='workshop';
  function updateWorkshop(note,item,nextJob=job){
    Object.assign(hero,heroStats(),{hp:run.hp});
    save();sound('gift');trade(type,note,item,nextJob);
  }
  showWorkshop($('panelBody'),{
    weapon:run.weapon,gold:run.gold,dust:run.goldDust||0,forge:forgeStatus(run,gearStats(s).forgeLevels),
    items:inventoryItems(s),offers:workshopOffers(s),patterns:[],selected,receipt,job,imprints:imprintOptions(s),imprintCost,
    onImprint(id,legend){
      if(!atForge()||!imprintGear(s,id,legend))return;
      const item=inventoryItems(s).find(entry=>entry.id===id);
      updateWorkshop(item.name+' 각인 완료 · '+(imprintOptions(s).find(p=>p.id===legend)?.name||''),id);
    },
    onUpgrade(id){
      if(!atForge()||!upgradeItem(s,id))return;
      const item=run.inventory.find(entry=>entry.id===id);
      const power=gearPower(item);
      const milestone=power&&[3,5].includes(item.level)?' · '+power.name+' 재발동 '+power.cooldown+'초':'';
      updateWorkshop(item.name+' +'+item.level+' 강화 완료'+milestone,id);
    },
    onSalvage(id){
      const item=run.inventory.find(entry=>entry.id===id),before=run.goldDust||0;
      if(!atForge()||!salvageGear(s,id))return;
      updateWorkshop(item.name+' 분해 · 정금 +'+(run.goldDust-before)+(item.legend?' · 전설 각인 추출':''));
    },
    onReforge(id,index){
      if(!atForge()||!reforgeGear(s,id,index))return;
      const item=inventoryItems(s).find(entry=>entry.id===id);
      updateWorkshop('재련 완료 · '+item.affixLines[index],id);
    },
  });
  if(village)action('장비 각인 · 언약궤 '+engravedGear(s).length+' / '+engraveCapacity(s),covenantPanel,'secondary');
  else action('수색 의뢰',()=>openHunt(()=>trade(type,'',selected,job)),'secondary');
}
function inventory(){newFinds.clear();findsChanged=true;
  if(mode!=='world'||!sim||bossShot>0||transitionAction||pendingPickup)return;
  if(world.bellStage){
    panel(bells.sanctuary?'일곱 성소':'세 종의 시련',bells.sanctuary?'장비와 축복':'장비 연계','',returnWorld,'loadout');
    showLoadout($('panelBody'),hero);
    if(bells.sanctuary)showBlessings($('panelBody'),bells,hero);
    return;
  }
  const openPanel=()=>{
    const keys=keyWallet(s);
    panel(names[r().weapon]+' · 열쇠 다윗 '+davidKeyCount(keys)+' / 빛나는 '+keys.shining,'순례자의 가방','',returnWorld,'inventory');
  };
  openPanel();
  const reopen=showInventory($('panelBody'),s,{
    locked:()=>sim.locked,
    swapPotion(id){
      if(!equipPotion(s,id))return false;
      save();sound('interact');return true;
    },
    change(id,wear){
      const item=r().inventory.find(i=>i.id===id);
      if(sim.locked||!item||(r().equipment[item.slot]===id)===wear||!equipItem(s,id))return false;
      Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);
      warmPilgrimPortrait(s.pilgrim?.gender,hero.look);
      save();sound('interact');return true;
    },
    sweep:practice||world?.lab||world?.bellStage?null:()=>{
      if(sim.locked)return false;
      const done=sweepGear(s);if(!done.count)return false;
      save();sound('gift');return true;
    },
    ...practice||world?.lab||world?.bellStage?{}:{
      saveSet(index){if(sim.locked||!saveFit(s,index))return false;save();sound('interact');return true},
      wearSet(index){
        if(sim.locked)return null;
        const done=wearFit(s,index);if(!done)return null;
        Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);lastHud=0;
        warmPilgrimPortrait(s.pilgrim?.gender,hero.look);
        save();sound('gift');return done;
      }
    },
    openLegends:()=>legendGallery(()=>{openPanel();reopen()}),
    openFoundation:()=>foundationPanel(()=>{openPanel();reopen()}),
    openSongs:practice?null:()=>songPanel(()=>{openPanel();reopen()}),
    showWeave:!world?.lab&&!world?.bellStage&&!practice,
    openSkills:tab=>skillReference(()=>{openPanel();reopen()},tab)
  });
}
function skillReference(ret,tab){
  const reference=world?.lab?{...s,run:{...r(),...labHero()}}:s;
  panel(names[reference.run.weapon]+' · 수련 기록','기술도감','',ret,'skill-reference');
  const canChange=()=>mode==='panel'&&sim&&!sim.locked&&!pendingPickup&&!r().firstRoomGracePending;
  function refreshEquipment(){
    Object.assign(hero,heroStats());
    save();sound('interact');lastHud=0;
    return true;
  }
  showSkillReference($('panelBody'),reference,hero,sim?.hud().skillCooldowns||[],{
    canEquip:!!canChange()&&!world?.lab&&!(practice&&hasSpells(r())),
    attackMode:feel.attackMode,openWeave:tab==='weave',canWeave:!!canChange()&&!practice,
    onWeave:world?.lab||world?.bellStage||practice?null:plan=>{
      if(!canChange()||$('panel').dataset.tone!=='skill-reference'||reference.run!==r())return false;
      r().weave=normalizeWeave(plan);
      return refreshEquipment();
    },
    onSpellRole(slot,role){
      if(practice||!canChange()||!hasSpells(r())||!spellRoles[role])return false;
      r().spells[slot].role=role;
      return refreshEquipment();
    },
    summons:()=>sim?.summonHost()||[],
    onRecall(id){
      if(!canChange()||practice||!sim.recallSummon(id))return false;
      rememberSummons();save();sound('interact');lastHud=0;
      return true;
    },
    onEquip(index,id){
      if(!canChange()||!equipTechnique(r(),index,id))return false;
      return refreshEquipment();
    },
    onForm(index,id){
      if(!canChange()||!equipTechniqueForm(r(),index,id))return false;
      return refreshEquipment();
    }
  });
}
function forge(){trade('workshop')}
// 열두 기초석: the wall of the city, reached from the bag and the pause menu.
function foundationPanel(goBack=returnWorld){
  panel('새 예루살렘 · 계시록 21장','열두 기초석','',goBack,'foundation');
  showFoundation($('panelBody'),s,{seats:()=>gearStats(s).seats,canEdit:()=>!!sim&&!sim.locked&&!practice&&!pendingPickup&&!world?.lab&&!world?.bellStage,
    weapon:r().weapon,still:reducedMotion.matches,
    onChange(){settleStones(s);Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);hero.mana=Math.min(hero.mana,maxMana(hero));save();sound('gift');lastHud=0}});
}
// 새 노래: skills the pilgrim writes, from the pause menu, the bag or the orbs.
function songPanel(goBack=returnWorld){
  panel(songLore.ref+' · 새 노래','내가 짓는 스킬','',goBack,'songs');
  showSongs($('panelBody'),s,{items:()=>wornItems(r()),still:reducedMotion.matches,setup:()=>({...hero,...heroStats()}),
    canEdit:()=>!!sim&&!sim.locked&&!practice&&!pendingPickup&&!world?.lab&&!world?.bellStage,
    onChange(){hero.songs=heroSongs();hero.glory=songGlory(s);save();sound('interact');lastHud=0}});
}
// 단련: spent between fights, from the button at the foot of the screen.
function openMastery(){
  if(mode!=='world'||!sim||sim.locked||practice||transitionAction)return false;
  masteryPanel();return true;
}
function masteryPanel(goBack=returnWorld){
  panel(masteryKicker,masteryLore.name,'',goBack,'mastery');
  let raised=false;
  back=()=>{goBack();if(raised&&mode==='world'&&!sim.locked)sim.temper()};
  showMastery($('panelBody'),r(),{items:wornItems(r()),locked:!sim||sim.locked||practice||!!pendingPickup,
    onChange(kind){
      raised||=kind!=='reset';
      rememberCombatResources();Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);hero.mana=Math.min(r().mana??hero.mana,maxMana(hero));
      save();sound(kind==='fork'?'dropEpic':kind==='raise'?'pickup':'interact');lastHud=0;
    }});
}
// 생명나무: poured anywhere outside a fight, from the village tree or the pause menu.
function treePanel(goBack=returnWorld){
  panel('계시록 22장 · 생명수가 흐르는 곳','생명나무','',goBack,'tree');
  const canEdit=()=>!!sim&&!sim.locked&&!practice&&!pendingPickup&&!world?.lab&&!world?.bellStage;
  s.tree.seen=true;
  showTree($('panelBody'),s,{canEdit,still:reducedMotion.matches,
    open:treeWater(s).used>=treeWater(s).full?'fruits':'trunk',
    onChange(){Object.assign(hero,heroStats(),{hp:hero.hp});if(place==='village')setupSigns();hero.mana=Math.min(hero.mana,maxMana(hero));save();sound('gift');lastHud=0}});
}
// 달란트 상점: opened at the stall, from the pause menu in town, and where a pilgrim falls.
function talentShop(goBack=returnWorld){
  panel(talentLore.ref,talentLore.name,'',goBack,'talents');
  showTalentShop($('panelBody'),s,{
    engrave:()=>covenantPanel(()=>talentShop(goBack)),
    onBuy(){
      if(hero&&sim&&!practice){const hp=hero.hp,before=hero.maxHp;Object.assign(hero,heroStats());hero.hp=Math.min(hero.maxHp,hp+Math.max(0,hero.maxHp-before));hero.mana=Math.min(hero.mana,maxMana(hero));if(place==='village')setupSigns();lastHud=0}
      else settleTalents(s);
      save();sound('gift');
    }});
}
// 장비 각인: pieces engraved with talents return on every new journey, even after a fall.
function covenantPanel(goBack=()=>forge()){
  const open=['hub','complete','defeat'].includes(r().phase)&&!r().map;
  panel('성전 · 언약궤','장비 각인','달란트로 장비를 각인하면 쓰러지거나 순례를 마쳐도 다음 여정에 그대로 돌아옵니다. 각인 중 '+engravedGear(s).length+' / '+engraveCapacity(s)+'칸 · 보유 달란트 '+s.talents+
    (open?'':'\n(교회 순례를 마치거나 포기한 뒤 각인할 수 있습니다.)'),goBack,'altar');
  for(const option of engraveOptions(s)){
    const label=(option.engraved?'✦ 각인됨 · ':'')+option.name;
    const hint=option.engraved?'각인 풀기 (달란트는 돌아오지 않습니다)':'각인하기 · '+option.cost+' 달란트';
    const b=action(label,()=>{
      if(option.engraved?releaseEngraving(s,option.id):engraveItem(s,option.id)){save();sound('gift');covenantPanel(goBack)}
    },'choice',hint);
    b.dataset.rarity=option.rar;
    b.disabled=option.engraved?!option.canRelease:!option.canEngrave;
  }
  if(!engraveOptions(s).length)$('panelBody').append('가방에 각인할 장비가 없습니다.');
}
function restart(){
  newRun(s);applyStartingGrowth(s);ensureGear(s);save();goVillage();
}
// Trophy shelf: what each boss guards, and how close the next attempt is to winning it.
function trophyShelf(back){
  panel('순례 일지','보스 전리품','',back,'chronicle');
  const shelf=document.createElement('div');shelf.className='trophy-shelf';
  for(const t of trophyCatalog(s)){
    const card=document.createElement('div');card.className='trophy-card';card.dataset.found=String(t.found);
    const icon=gearIcon(t.slot,r().weapon,t.found?{rar:'legend',trophy:t.id}:null);
    const copy=document.createElement('div'),name=document.createElement('strong'),where=document.createElement('small');
    name.textContent=t.found?(trophyLoreName(t.id)||legends[t.legend]?.[0]):'？ 아직 얻지 못함';
    where.textContent=t.source+(t.found?' · '+(legends[t.legend]?.[0]||''):' · 전용 추첨 '+t.chance+'%');
    copy.append(name,where);card.append(icon,copy);shelf.append(card);
  }
  $('panelBody').append(shelf);
}
const trophyLoreName=id=>trophyLore[id]?.[0];
// Run cards: the last six journeys, each with weapon, depth and the pieces that carried it.
function recordCards(back){
  panel('순례 일지','순례 기록 카드','',back,'chronicle');
  const deck=document.createElement('div');deck.className='record-deck';
  for(const entry of s.runRecords||[]){
    const card=document.createElement('article');card.className='record-card';card.dataset.outcome=entry.outcome;
    const head=document.createElement('header'),title=document.createElement('strong'),meta=document.createElement('small');
    title.textContent=(names[entry.weapon]||entry.weapon)+' · 레벨 '+entry.level;
    meta.textContent=(entry.outcome==='complete'?'순례 완주':'쉼터로 돌아옴')+' · 교회 '+entry.churches+'/7'+(entry.finals?' · 마지막 순례 '+entry.finals:'')+' · 처치 '+entry.kills+(entry.tribulation?' · 환난 '+entry.tribulation:'');
    head.append(title,meta);
    const gear=document.createElement('ul');
    for(const piece of entry.gear||[]){
      const li=document.createElement('li');li.dataset.rarity=piece.rar;
      li.textContent=recordGearName(piece)+(piece.level?' +'+piece.level:'')+(piece.imprint&&legends[piece.imprint]?' · 각인 '+legends[piece.imprint][0]:'');
      gear.append(li);
    }
    if(!gear.children.length){const li=document.createElement('li');li.textContent='장비 없이 걸었습니다';gear.append(li)}
    const date=document.createElement('time');date.textContent=new Date(entry.at||Date.now()).toLocaleDateString('ko-KR');
    card.append(head,gear,date);deck.append(card);
  }
  $('panelBody').append(deck);
}
function scriptureMilestonesPanel(){
  panel('순례 일지','태초 말씀 획득 조건','순례 중에 읽은 말씀을 다시 볼 수 있습니다.',journal,'journal',null);
  for(const {id,condition,acquired} of scriptureMilestoneList(s)){
    const detail=(acquired?'획득':'미획득')+' · '+condition;
    action(scriptureChapters[id].name,()=>readChapter(id,scriptureMilestonesPanel),'choice',detail);
  }
}
function journal(){
  const blessings=churchBlessings(s),chapters=availableScriptures(s).map(id=>scriptureChapters[id]);
  const finalRewards=finaleIds.flatMap(id=>PROMISES[id]).filter(gift=>s.promises.includes(gift.id));
  panel('순례 일지','순례자의 기록','',returnWorld,'chronicle');
  showChronicle($('panelBody'),{
    churches:CHURCH_IDS.map(id=>({name:churchNames[id],cleared:r().clearedChurches.includes(id)})),
    difficulty:difficulties[s.difficulty]||'기본',blessings,chapters,finalRewards,cards:r().cardNames||[]
  });
  const milestoneButton=action('태초 말씀 획득 조건',scriptureMilestonesPanel,'secondary');
  $('panelBody').querySelector('.chronicle-page:last-child')?.prepend(milestoneButton);
  const letters=CHURCH_IDS.filter(id=>(s.readLetters||[]).includes(id)||r().clearedChurches.includes(id)||churchBlessings(s,id).length);
  if(letters.length)action('교회의 편지 다시 읽기',()=>letterArchive(letters),'secondary');
  const pages=journalPages(s,{panel,action,journal,trophyShelf,recordCards});
  action('순례 일지',pages.memories,'secondary');
  if(canSetVows(r()))action('서원의 돌판',vowPanel,'choice','선택한 서원마다 정산 달란트 +25%');
  action('순례 회차 · '+cycleLabel(s),pages.round,'choice',cycleProgress(s));
  if(r().phase==='complete')action(cycleInfo(s).round+'회차 순례 시작',()=>{restart();toast(cycleLabel(s)+' 순례를 시작합니다.')},'choice');
}
function showChurchLetter(id,onBack,archived=false){
  const {name,entry,letter,letterReference}=CAMPAIGN[id];
  showResidentDialogue({
    kicker:archived?'순례자의 기록':name+' · 순례길 입구',title:entry,name:entry,line:letter,
    onBack,tone:'church-letter',cue:{heroSpeaking:false,hideHero:true}
  });
  const reference=document.createElement('small');
  reference.className='church-letter-reference';reference.title=scriptureAttribution;
  reference.textContent=scriptureReference(letterReference);
  $('panelBody').append(reference);
  if(archived&&s.bossIntroductions?.includes(id)){
    const {speaker,line,answer,answerReference}=confrontations[id];
    const memory=document.createElement('details'),toggle=document.createElement('summary'),exchange=document.createElement('p');
    memory.className='comparison-traits';toggle.textContent='성소에서 들은 대화';
    exchange.textContent=speaker+' · '+line+'\n성도 · '+answer+' ('+scriptureReference(answerReference)+')';
    memory.append(toggle,exchange);$('panelBody').append(memory);
  }
  if(!archived){
    const progress=forgeStatus(r(),hero.forgeLevels,id);
    if(progress.guard||r().clearedChurches.includes(id)){
      const context=r().clearedChurches.includes(id)?'재도전 · ':'';
      reference.textContent+='　'+context+progress.label+(progress.guard?' · 적 피해 감소 '+progress.guard+'%':'');
    }
  }
  const advance=archived?$('panelBack'):action('순례 계속하기',onBack);
  advance.focus({preventScroll:true});
}
function letterArchive(letters,previous){
  panel('순례자의 기록','교회의 편지','다시 읽을 편지를 고르세요.',journal,'letter-archive');
  for(const area of letters){
    const button=action(churchNames[area],()=>showChurchLetter(area,()=>letterArchive(letters,area),true),'secondary');
    if(area===previous)button.focus({preventScroll:true});
  }
}
function vowPanel(){
  panel('마을 기록대','서원의 돌판','첫 교회에 출발하기 전까지 자유롭게 바꿀 수 있습니다.',journal,'default','vows');
  const total=document.createElement('strong');total.className='vow-total';total.setAttribute('aria-live','polite');
  $('panelBody').append(total);
  const refresh=()=>{
    const count=Object.keys(vows).filter(id=>r().vows?.[id]).length;
    total.textContent='선택한 서원 '+count+' / '+Object.keys(vows).length+'　·　정산 달란트 +'+(count*25)+'%';
  };
  for(const [id,[name,desc]] of Object.entries(vows)){
    const b=action(name,()=>{if(setVow(s,id)){save();sync();refresh()}},'choice',desc+' · 달란트 +25%');
    const badge=document.createElement('span');badge.className='vow-badge';b.append(badge);
    const sync=()=>{
      const chosen=!!r().vows?.[id];
      b.setAttribute('aria-pressed',String(chosen));badge.textContent=chosen?'선택 중':'선택';
    };
    sync();
  }
  refresh();
  if(!s.promises.includes('last_victory'))return;
  const line=document.createElement('section'),level=document.createElement('strong'),desc=document.createElement('small');
  line.className='trial-level';level.setAttribute('aria-live','polite');
  desc.textContent='단계마다 적 생명 +25% · 희귀 이상 장비 발견 확률 증가';
  const controls=[-1,1].map(step=>{
    const b=action(step<0?'−':'+',()=>{if(setTribulation(s,(r().tribulation||0)+step)){save();update()}},'secondary');
    b.setAttribute('aria-label',step<0?'환난 단계 낮추기':'환난 단계 올리기');return b;
  });
  function update(){
    const tier=r().tribulation||0;
    level.textContent='환난 '+tier+' / 10';
    controls[0].disabled=tier<=0;
    controls[1].disabled=tier>=10;
  }
  line.append(controls[0],level,controls[1],desc);$('panelActions').append(line);update();
}
const isGimmickTraining=card=>card.utilityMechanic||card.transformation||card.formRefinement;
function graceTier(choice,opening){
  const card=choice.art;
  if(opening)return '장착';
  if(!card)return choice.tier+' · '+(choice.fruit?'성령의 열매':'은혜');
  if(card.evolution)return labCallingNames[r().weapon]+' 전용';
  if(card.technique)return '기술 획득';
  if(card.augment)return card.fusion?'융합 개방':card.rank>1?'각성 '+(card.rank-1)+' → '+card.rank:'새 각성';
  if(card.mastery)return card.rank===card.maxRank?'최종 수련':'수련 '+(card.rank-1)+' → '+card.rank;
  if(card.general||card.path==='saddle')return '전투 수련 '+card.rank+'단계';
  if(card.linked)return '결합 은혜';
  if(card.major)return '수호자 은혜';
  if(card.unlock)return '봉인 해제';
  if(isGimmickTraining(card))return '기믹 수련'+(card.transformation?'':' '+card.rank+'단계');
  return '능력치 수련 '+card.rank+'단계';
}
function abilityCard(choice,tier,build,select){
  const card=choice.art||choice,weapon=r().weapon;
  const gimmick=isGimmickTraining(card);
  const {image,tone}=abilityIcon(choice,weapon);
  const quality=choice.quality>0?' · 기본 효과 ×'+[1,1.3,1.6,2][choice.quality]:'';
  const description=card.description.split(' 5단계 + ')[0].replace(' 이 기술의 세 속성 중 하나만 새길 수 있습니다.','')+quality;
  const b=action('',select,'art-card');
  b.dataset.color=card.tone||tone;b.dataset.target=card.target||'shared';
  if(card.technique)b.dataset.technique=card.technique.id;
  if(card.spell)b.style.setProperty('--ink',card.spell.color);
  if(choice.openingTechnique)b.classList.add('opening-training');
  if(card.major)b.dataset.major='true';
  if(card.mastery)b.dataset.mastery='true';
  if(card.augment){b.dataset.augment='true';b.dataset.color=card.element;}
  if(gimmick)b.dataset.transformation='true';
  if(card.unlock)b.dataset.unlock='true';
  b.title=[card.description+quality,card.switchLabel,card.combo,card.synergy].filter(Boolean).join('\n');
  const title=document.createElement('span'),rank=document.createElement('span'),summary=document.createElement('small');
  const header=document.createElement('span'),labels=document.createElement('span'),emblem=document.createElement('span');
  header.className='art-card-header';labels.className='art-card-labels';emblem.className='art-card-emblem';
  if(card.technique){
    const actor=heroStats(),slot=card.techniqueSlot;
    const mana=document.createElement('span'),cooldown=document.createElement('span');
    mana.className='art-mana';cooldown.className='art-time';
    mana.textContent='마나 '+skillCost(actor,slot,card.technique);
    cooldown.textContent=Number(skillCooldownSeconds(actor,slot,card.technique).toFixed(1))+'초';
    cooldown.setAttribute('aria-label','재사용 '+cooldown.textContent);
    header.append(mana,cooldown);
  }
  if((card.target==='first'||card.target==='second')&&!image.classList.contains('skill-art')){
    emblem.append(skillArt(weapon,card.target==='first'?0:1,r()));
    image.classList.add('art-effect-mark');
  }else if(card.target==='basic'||card.target==='charge'){
    emblem.append(gearIcon('weapon',weapon));
    image.classList.add('art-effect-mark');
    if(card.target==='charge')emblem.dataset.charge='true';
  }
  emblem.append(image);
  if(card.targetLabel){
    const target=document.createElement('span');
    const role=gimmick?(card.target==='first'?'공격 고유기':card.target==='second'?'유틸기':''):'';
    const label=card.target==='basic'&&!card.augment?'기본기':card.targetLabel;
    target.className='art-card-target';target.textContent=role&&role!==label?role+' · '+label:label;
    if(target.textContent.length>=13)labels.classList.add('long-label');
    labels.append(target);
  }
  labels.append(rank);
  header.append(emblem,labels);
  title.className='art-card-name';title.textContent=card.name;
  rank.className='art-rank';rank.textContent=tier;
  summary.className='art-card-summary';
  summary.textContent=card.technique||card.mastery||card.augment||gimmick?description:
    card.unlock?description.split('. ')[0]:card.behavior||description;
  b.append(header,title,summary);
  if(card.technique?.style){
    const style=document.createElement('small');
    style.className='art-style';style.textContent=card.technique.style;
    title.append(style);
  }
  if(card.augment){
    const pips=document.createElement('span');
    pips.className='art-pips';pips.setAttribute('aria-label',card.rank+' / 3단계');
    for(let n=1;n<=3;n++){const pip=document.createElement('i');if(n<=card.rank)pip.dataset.on='true';if(n===card.rank)pip.className='gained';pips.append(pip)}
    title.append(pips);
    if(card.rank>1){
      const first=document.createElement('small');
      first.className='art-base';first.textContent='유지 · '+card.firstLine;
      summary.after(first);
    }
  }
  if(!card.unlock&&!card.augment&&card.before!==undefined&&card.after!==undefined){
    const growth=document.createElement('small');
    growth.className='art-growth';
    growth.textContent=card.before===card.after?card.after:card.before+' → '+card.after;
    b.append(growth);
  }
  if(card.reference||card.linkPreview){
    const motif=document.createElement('small');motif.className='kit-scripture';
    motif.textContent=card.reference?'본문 모티프 · '+card.reference:'보스 카드 해금 · '+card.linkPreview;b.append(motif);
  }
  if(card.switchLabel){
    const change=document.createElement('small');
    change.className='art-switch';change.textContent=card.switchLabel;b.append(change);
  }
  if(card.replaces){
    const swap=document.createElement('small');
    swap.className='art-switch art-replace';swap.textContent='교체 · '+josa(card.replaces,'을','를')+' 내려놓습니다';b.append(swap);
  }
  if(card.fusion){
    const fuse=document.createElement('small');
    fuse.className='art-synergy ready art-fusion';
    fuse.textContent='융합 · '+card.fusion.partner+' + '+card.name+' → '+card.fusion.name;
    const effect=document.createElement('span');effect.textContent=card.fusion.effect;fuse.append(effect);b.append(fuse);
  }
  describeUpgrade(b,card,r());
  if(card.resonance){
    const echo=document.createElement('small');
    echo.className='art-synergy ready';echo.textContent=card.resonance;b.append(echo);
  }
  if(card.fruit&&card.fruitStep){
    const note=document.createElement('small');note.className='art-synergy'+(card.bloom?' ready':'');
    note.textContent=card.bloom?'열매 3/3 · 개화: '+card.bloom:'열매 '+card.fruitStep+'/3 · 3회째에 개화';b.append(note);
  }
  if(card.completesPair){
    const note=document.createElement('small');note.className='art-synergy ready';
    note.textContent=card.synergy.split(' — ')[0];b.append(note);
  }else if(card.combo&&gimmick){
    const note=document.createElement('small');note.className='art-synergy';
    note.textContent='연계 조건 · 기술도감';b.append(note);
  }else{
    const hint=buildCardHint(r(),card,build);
    if(hint&&!card.fusion&&!card.resonance&&!milestone(r(),card)){
      const note=document.createElement('small');note.className='art-synergy';note.textContent=hint;b.append(note);
    }
  }
}
function showStarterUtility(continueArrival=returnWorld){
  const run=r(),options=starterUtilityChoices(run);
  if(!options.length)return false;
  panel('두 번째 교회 · '+churchNames[run.church],'첫 유틸기 선택','하나를 골라 장착하세요. 다른 기술은 순례 중에 얻을 수 있습니다.',null,'arts',null);
  for(const technique of options){
    const name=artName(run,1,technique),description=artEffect(run,1,technique);
    abilityCard({openingTechnique:true,art:{name,description,technique,techniqueSlot:1,target:'second',targetLabel:'유틸기',unlock:true}},'장착',null,()=>{
      if(r()!==run||!chooseStarterUtility(run,technique.id))return;
      Object.assign(hero,heroStats());save();sound('gift');continueArrival();
      firstGuide('utility');toast(name+' 장착',2);
    });
  }
  return true;
}
// Rooms that bring no level bring a lot: three cards of 단련, one to keep.
let lotAt=0;
function lots(){
  const run=r();
  panel('싸움을 이기고 얻은 카드','카드 하나를 고르세요','',null,'mastery','lot');
  sound('gift');
  showLot($('panelBody'),run,{items:wornItems(run),
    onTake(card,name){
      Object.assign(hero,heroStats());hero.hp=Math.min(hero.hp,hero.maxHp);
      save();sound(card.grade>1?'dropLegend':card.grade?'dropEpic':'pickup');returnWorld();
      if(!sim.locked)sim.temper();
      toast(name+' · 카드로 얻음',2);
    },
    onRedraw(){save();lots()}});
}
function graces(){
  const run=r();
  if(prepareGraceLot(run))save();
  const choices=graceOptions(s);if(!choices.length)return;
  const gear=gearStats(s),build=recommendedBuild(run,gear.familyCounts);
  const opening=run.firstRoomGracePending===true,refund=run.trainingRefundPending;
  const kicker=opening?'첫 전투방 정화 · '+roomStats(here()):refund?'카드 재선택 · '+refund+'장 남음':
    run.bossGracePending&&run.promotionReceipt!==undefined?'전직 정산 · 달란트 +'+run.promotionReceipt+'　/　세 번째 교회 보스 보상':
    run.bossGracePending?'수호자 격파 · 남은 선택 '+run.gracePending:'카드 레벨 '+run.level;
  panel(kicker,opening?'첫 공격 고유기':refund?'카드 재선택':'카드 선택',
    opening?'하나를 골라 장착하세요. 다른 기술은 순례 중에 얻을 수 있습니다.':'',null,'arts',opening?'opening-grace':refund?'training-refund':'arts');
  if(!opening)$('panelBody').append(draftTrack(run));
  for(const u of choices){
    const card=u.art||u;
    const goal=milestone(run,card);
    const links=card.fusion?Object.values(gear.powers).map(piece=>gearLink(piece,run))
      .filter(link=>link?.target===card.augmentSlot&&link.progress===1):[];
    const chain=links.map(link=>link.name).join(' · ');
    if(hasSpells(run))for(const key of ['targetLabel','description','behavior','firstLine'])if(card[key])card[key]=spellLabel(card[key]);
    const tier=graceTier(u,opening);
    abilityCard(u,tier,build,()=>{
      if(refund&&(r()!==run||run.trainingRefundPending!==refund))return;
      const hadFirst=artUnlocked(run,0),hadUtility=artUnlocked(run,1);
      if(!chooseGrace(s,u.id))return;
      if(!refund&&!opening)delete run.promotionReceipt;
      save();Object.assign(hero,heroStats(),{hp:run.hp});sound('gift');
      if(card.evolution){hero.evolutionAt=clock;sound('ultimateReady')}
      if(refund&&run.gracePending>0){graces();return}
      returnWorld();
      if(!hadFirst&&artUnlocked(r(),0))firstGuide('firstArt');
      else if(!hadUtility&&artUnlocked(r(),1))firstGuide('utility');
      const unlock=goal?.remaining===0?'융합 완성 · '+goal.name:card.fusion?'융합 · '+card.fusion.name:
        card.resonance;
      toast((unlock||card.name+' · '+tier)+(chain?' · '+chain:''),chain?3.5:unlock?2.9:1.8,abilityIcon(u,run.weapon).image);
    });
    const button=$('panelActions').lastElementChild;
    if(chain){
      const link=document.createElement('small');link.className='art-synergy new-link';
      link.textContent='장비 연계 · '+chain;
      button.append(link);
    }
  }
  const tools=document.createElement('div');tools.className='art-options';
  tools.append(action('기술도감',()=>skillReference(graces),'secondary'));
  if(!opening){
    const lot=action('제비뽑기 · '+run.rerolls+'개',()=>{if(rerollGrace(s)){save();graces()}},'secondary');
    lot.disabled=run.rerolls<=0;
    tools.append(lot);
  }
  $('panelActions').append(tools);
}
// The pilgrim who falls in a room is met with Proverbs 24:16 and carried back to rest, never told they lost.
function defeat(){
  sim=null;
  const {text,reference}=scripture.righteousRise;
  panel('다시 일어서는 자리','쉼터의 불빛으로','',null,'rise');
  const verse=document.createElement('blockquote'),line=document.createElement('p'),cite=document.createElement('cite');
  verse.className='rise-verse';line.textContent='“'+text+'”';cite.textContent=scriptureReference(reference);verse.append(line,cite);
  const ledger=document.createElement('dl');ledger.className='rise-ledger';
  for(const [label,value] of [['얻은 달란트',r().earnedTalents||0],['물리친 적',r().kills||0],['레벨',r().level],['지나온 전투방',r().battleWins]]){
    const term=document.createElement('dt'),detail=document.createElement('dd');term.textContent=label;detail.textContent=value;ledger.append(term,detail);
  }
  const note=document.createElement('p');note.className='rise-note';
  note.textContent='새 순례에서는 카드를 다시 고르고 첫 교회부터 시작합니다. 각인 장비와 모은 복, 달란트로 산 것은 남습니다.';
  $('panelBody').append(verse,ledger,note);
  const hasRecord=prophecyEntries(s).length>0;
  const affordable=talentOffers(s).some(o=>o.canBuy);
  action('달란트 상점 · '+s.talents,()=>talentShop(defeat),'secondary').classList.toggle('tree-ready',affordable);
  if(hasRecord)action('예언서에서 돌아가기',()=>prophecyBook(defeat));
  action('다시 일어나 걷기',restart,'primary');
}
function returnWorld(){display('world');visible('caption',false);captionEnd=0;captionNext=null;lastHud=0;prev=performance.now()}
function pause(){if(mode==='world')pauseScreen()}
function confirmAbandon(backTo){
  const name=churchNames[r().church];
  panel('쉼터로 돌아가기',josa(name,'을','를')+' 잠시 떠날까요?','이번 입장에서 얻은 장비·골드·카드와 방 진행은 이곳에 두고 갑니다. 다시 오면 새 길이 열립니다.',backTo,'danger');
  action('순례 계속하기',returnWorld,'primary');
  action('쉼터로 돌아가기',()=>{if(abandonChurch(s)){save();goVillage()}},'danger');
}
function pauseScreen(){
  const area=world?.bellStage?bellLabel():world?.lab?'전투 실험실':world?.interior?'내 집':place==='village'?'순례자의 쉼터':world?.ladder?'야곱의 사다리 · '+world.ladder.rung+'층':practice?'수련장':churchNames[r().church];
  const room=place==='church'&&!practice?rooms[here()?.kind]:'';
  panel(area,'잠시 멈춤','',returnWorld,'pause');
  const plate=document.createElement('figure'),chart=document.createElement('canvas'),caption=document.createElement('figcaption');
  plate.className='pause-chart';
  chart.width=320;chart.height=162;chart.setAttribute('role','img');
  chart.setAttribute('aria-label',area+'의 현재 위치');
  const position=document.createElement('strong'),health=document.createElement('span');
  const honor=practice?'':honorTitle(s);
  position.textContent=honor?honor+' · '+(room||area):room||area;
  health.textContent='생명 '+Math.ceil(hero.hp)+' / '+hero.maxHp;
  const vitals=document.createElement('div');
  vitals.className='pause-vitals';
  health.style.setProperty('--ratio',Math.max(0,Math.min(100,100*hero.hp/hero.maxHp))+'%');
  vitals.append(health);
  if(maxMana(hero)>0&&Number.isFinite(hero.mana)){
    const mana=document.createElement('span');
    mana.style.setProperty('--ratio',Math.max(0,Math.min(100,100*hero.mana/maxMana(hero)))+'%');
    mana.textContent='마나 '+Math.floor(hero.mana)+' / '+maxMana(hero);
    vitals.append(mana);
  }
  caption.append(position,vitals);
  const openGear=id=>{
    panel('착용 중인 고유 장비',bells?.sanctuary?'장비와 축복':'장비 연계','',pauseScreen,'loadout');
    showLoadout($('panelBody'),hero,id);
    if(bells?.sanctuary)showBlessings($('panelBody'),bells,hero);
  };
  const equipped=hero.uniquePowers?.length;
  const rack=(world?.lab||world?.bellStage)&&equipped?trialRack(hero,openGear):null;
  plate.append(rack||chart,caption);$('panelBody').append(plate);
  if(!rack)paintMap(chart,practice?null:r(),world,hero);
  function shortcut(icon,label,open){
    const button=action(label,open,'secondary');
    button.prepend(insignia(icon));
    return button;
  }
  if(equipped)shortcut('duel',bells?.sanctuary?'장비와 축복':'장비 연계',()=>openGear()).classList.add('pause-combos');
  if(!practice&&ownedStones(s).length)shortcut('gem','열두 기초석 · '+ownedStones(s).length+' / 12',()=>foundationPanel(pauseScreen));
  if(!practice)shortcut('music','새 노래'+(songStore(s).fresh.length?' · 새 조각 '+songStore(s).fresh.length:''),()=>songPanel(pauseScreen)).classList.toggle('tree-ready',songStore(s).list.some((song,i)=>i<songStore(s).opened&&!songReady(song)));
  if(!practice&&place==='village')shortcut('scale','달란트 상점 · '+s.talents,()=>talentShop(pauseScreen)).classList.toggle('tree-ready',talentOffers(s).some(o=>o.canBuy));
  if(!practice){
    const points=freePoints(r());
    shortcut('sword','단련'+(points?' · 점수 '+points:''),()=>masteryPanel(pauseScreen)).classList.toggle('tree-ready',points>0||openForks(r(),gearRanks(wornItems(r()))).length>0);
  }
  if(!practice)shortcut('tree','생명나무'+(treeWater(s).left?' · 생명수 '+treeWater(s).left:''),()=>treePanel(pauseScreen)).classList.toggle('tree-ready',treeWater(s).left>0);
  shortcut('bag','고유 장비 도감',()=>legendGallery(pauseScreen));
  shortcut('sword','기술도감',()=>skillReference(pauseScreen));
  if(!practice)postActions(pauseScreen);
  if(!practice&&!sim.locked&&!pendingPickup&&canWriteProphecy(s))shortcut('wing','예언서',()=>prophecyBook(pauseScreen));
  shortcut('book','게임 방법',()=>guide(pauseScreen));
  shortcut('settings','설정',()=>settings(pauseScreen));
  if(place==='church'&&!practice)shortcut('house','쉼터로 돌아가기',()=>confirmAbandon(pauseScreen));
  if(world?.bellStage)shortcut('route',bells.sanctuary?'연전 다시 시작':'시련 다시 시작',()=>{
    const reset=bells.sanctuary?'이번 연전에서 고른 축복과 진행 상황이 초기화됩니다.':'지금까지 고른 장비와 별은 초기화됩니다.';
    panel(bells.sanctuary?'일곱 성소':'세 종의 시련','처음부터 도전할까요?',reset+' 완주한 최고 기록은 유지됩니다.',pauseScreen,'danger');
    action('계속하기',returnWorld);
    action('다시 시작',()=>beginBellRun(bells.weapon,undefined,!!bells.sanctuary),'danger');
  });
  if(world?.lab)shortcut('hammer','실험실 설정으로',backToLab);
  if(world?.ladder)shortcut('house','멈추고 마을로',()=>{const rung=s.ladder.climb?.rung;goVillage();if(rung)toast(rung+'층부터 이어 오를 수 있습니다.',3)});
  else if(practice&&!guestLab)shortcut('house','수련 마치기',goVillage);
  shortcut('route','타이틀로',()=>{if(!practice){recordBroken();if(!sim?.locked)rememberCombatResources();save()}startTitle()});
}
const stage=document.createElement('div');stage.className='world-signs';$('game').append(stage);
// Style rules that ask what a whole panel holds (:has) restyled all of the screen on
// every press. Those few states are written as plain classes when they change.
const mirrorState=(node,filter,apply)=>{apply();new MutationObserver(apply).observe(node,{attributeFilter:filter})};
{
  const caption=$('caption'),low=$('criticalHp'),status=document.querySelector('.hero-status'),mount=$('mount');
  mirrorState(caption,['hidden','data-presentation'],()=>$('controls').classList.toggle('hushed',!caption.hidden&&caption.dataset.presentation==='encounter'));
  mirrorState(low,['hidden'],()=>status.classList.toggle('critical',!low.hidden));
  mirrorState(mount,['hidden'],()=>mount.closest('.right-controls').classList.toggle('with-mount',!mount.hidden));
}
for(const id of ['area','status','hpText','manaText','manaLine','attackChargeHint','attackLabel','bossPlate','bossTitle','bossPhase','mobilityLabel','mount',
  'mountLabel','skill1','skill2','skill3','objective','actionHint','potion','pickup','criticalHp'])quiet($(id));
const veil=document.createElement('div');veil.id='sceneFade';$('game').append(veil);
function hideSigns(){stage.hidden=true;catTag.hide()}
function visibleObject(o){
  if(rareId(o.type))return !!here()?.offeringAvailable;
  if(o.type==='tideShell')return !s.postbag.shell;
  if(o.type==='missionStation')return missionObjectVisible(s,here(),world.sideMission,o);
  if(isChest(o))return false;
  if(o.type==='event-trigger')return false;
  if(o.type==='event')return here()?.event?.status==='ready';
  return (o.type!=='rest'&&o.type!=='waterworks')||!!here()?.offeringAvailable;
}
function doorPreview(room){
  if(doorKind(r().map,room)==='unknown')return '문을 지나 탐험하기';
  if(roomChestOffers(s,room).length||room.lootGear||room.fieldLoot?.length)return '남은 전리품';
  if(room.kind==='antipasTrial')return room.cleared?'피난처를 지켰습니다':'8파도 · 전설 장비 한 점';
  if(room.kind==='shop')return '장비 거래';
  if(room.kind==='workshop')return '장비 강화';
  if(room.kind==='rest')return room.cleared&&!room.offeringAvailable?'휴식 완료':'생명 34% 회복 · 가득 차면 포도주 부대';
  if(room.kind==='treasure')return room.cleared&&!room.offeringAvailable?'빈 창고':'창고 · 상자 발견';
  if(room.kind==='waterworks')return room.cleared&&!room.offeringAvailable?'물길 개방 완료':'수문 세 개 · 회복 또는 보급';
  if(rareId(room.kind))return room.offeringAvailable?rareSites[room.kind].preview:'보상 수령 완료';
  if(room.kind==='ordeal')return room.event?.status==='spent'?'시험 마침':'선택 전투 · 보급 또는 영웅 장비';
  if(room.kind==='event')return room.event?.status==='spent'?'마친 사건':'길 위의 사건';
  if(room.cleared)return '지나온 길';
  const target=huntTarget(r().map,room);
  const xp=roomExperience(s,room);
  const reward=({card:'카드의 길',potion:potions[roomPotion(room)].name+' +1',gold:'골드 +32',gear:'현재 무기 계열 장비 확정'})[room.doorReward]||(room.kind==='boss'?'카드 · '+(blessingChance(s,r().church)?'전설의 복 '+blessingChance(s,r().church)+'%':'정화 보상'):room.kind==='mid'?'카드 · 장비 확정':room.kind==='elite'?'장비 확정':'');
  return [target==='captain'?'수색대장':target?'수색 표식':'',room.surveyedCache?'표시된 보물 상자':'',OMENS[room.omen]?.name,reward,xp&&('카드 경험치 +'+xp),
    xp&&r().xp+xp>=r().nextXp?'클리어 시 카드 선택':''].filter(Boolean).join(' · ');
}
function specialRoomObjective(room){
  if(!room)return '';
  if(room.kind==='rest'&&room.offeringAvailable)return '로뎀나무에서 쉬어 가세요';
  if(room.kind==='treasure'){
    const offer=roomChestOffers(s,room)[0];
    if(offer)return offer.name+' 살펴보기';
  }
  if(rareId(room.kind))return room.offeringAvailable?rareSites[room.kind].hint:'보상을 받았습니다 · 열린 문으로 걸어 나가세요';
  if(room.kind==='waterworks'&&room.offeringAvailable)return '수문을 돌려 물길을 이으세요';
  if(room.kind==='ordeal'&&room.event?.status==='ready')return '종루에서 도전할 시험을 고르세요';
  if(room.kind==='ordeal'&&room.eventResult&&(room.lootGear||room.goldDrop))return '시험 완료 · 바닥의 보상을 챙기세요';
  if(room.kind==='event'&&room.event?.status==='ready')return '방 안의 사건을 살피세요';
  return '';
}
function setupSigns(){
  ctxObj=ensureDrops();labels=[];stage.replaceChildren();
  if(!practice&&place==='church'&&here()?.kind==='normal'&&here().cleared&&!s.postbag.shell&&!world.tideShell){
    world.tideShell=shellSite(world);
    if(world.tideShell)world.objects.push(world.tideShell);
  }
  const nav=place==='church'?pathToService(r().map,r().map?.routeService):null;
  const seal=bossSealStatus(s);
  for(const p of [...world.doors,...world.objects.filter(visibleObject),...ctxObj.filter(o=>o.type!=='fieldGold')]){
    const chest=isChest(p),n=document.createElement(chest?'button':'span');n.className='landmark-label';
    if(place==='village')n.dataset.service=p.service||p.target||p.type||'';
    const gate=p.target!==undefined,cleared=place==='village'&&r().clearedChurches.includes(p.target);
    n.textContent=p.target==='village'?'쉼터로 · 다음 길을 기약하며':p.target==='finale'?(churchNames[finalTarget()]||'봉인된 마지막 문'):p.sealed?'봉인된 성소':seal.locked&&gate&&p.target===seal.roomId?'봉인의 수호자':(p.sourceLabel||p.label)+(cleared?' · 정화':'');
    if(world===village){
      const post=p.type==='mailbox',errand=localFavor(s.postbag,p.service||p.type);
      if(post)n.textContent+=' · '+s.postbag.claimed.length+'/7';
      if(post||errand)n.classList.add('post-sign');
      if(p.type==='lifeTree'&&treeWater(s).left){n.textContent+=' · 생명수 '+treeWater(s).left;n.classList.add('water-sign')}
    }
    if(gate&&nav?.path.length>1&&nav.path[1]===p.target){
      n.classList.add('route-sign');n.textContent+=' · '+rooms[r().map.routeService]+' 방면';
    }
    if(ctxObj.includes(p)){
      n.classList.add('relic-label');
      if(physicalDrop(p))n.classList.add('ground-loot-label');
      if(p.rar)n.dataset.rarity=p.rar;
      if(p.gear&&(p.rar==='epic'||isGrand(p.rar))){
        const emblem=insignia(p.rar==='epic'?'star':'wing');emblem.classList.add('field-tier');n.prepend(emblem);
      }
    }
    if(chest){
      const offer=chestOffer(s,here(),chestId(p));
      n.type='button';n.disabled=true;n.classList.add('chest-label');n.dataset.chestKind=offer.id;
      n.textContent=offer.name;n.setAttribute('aria-label',offer.name+' 살펴보기');
      n.onclick=()=>{unlockSound();beginChest(p)};
    }
    const destination=place==='church'&&gate&&r().map?.rooms.find(room=>room.id===p.target);
    let preview;
    if(destination&&!p.sealed){
      preview=document.createElement('small');preview.className='door-preview';
      preview.textContent=doorPreview(destination);preview.hidden=true;n.append(preview);
    }
    stage.append(n);labels.push({node:n,p,gate,preview})
  }stage.hidden=false
}
const eliteTag=document.createElement('span');eliteTag.className='landmark-label elite-label';
function positionSign(node,x,y){
  // Moved by the compositor alone; left and top would lay the page out again.
  const at=Math.round(x*2)/2+'px '+Math.round(y*2)/2+'px';
  if(node.signAt!==at){node.signAt=at;node.style.translate=at}
}
function updateSigns(width,height){
  if(!gl)return;
  const hidden=mode!=='world'||bossShot>0||clock-hero.evolutionAt<2.85||clock-festivalAt<4.5;
  if(stage.hidden!==hidden)stage.hidden=hidden;
  if(nearCat())catTag.show(s.postbag,gl.project(companion.x,0,companion.z));
  else catTag.hide();
  if(hidden)return;
  const range=place==='village'?16:8,locked=sim?.locked;
  const elite=sim?.elite;
  if(elite){
    const p=gl.project(elite.x,enemyBarHeight(elite)+1.1,elite.z);
    if(eliteTag.parentNode!==stage)stage.append(eliteTag);
    if(eliteTag.textContent!==elite.title)eliteTag.textContent=elite.title;
    const offscreen=p.x<25||p.y<30||p.x>width-25||p.y>height-35;
    if(eliteTag.hidden!==offscreen)eliteTag.hidden=offscreen;
    if(!offscreen)positionSign(eliteTag,p.x,p.y);
  }else if(!eliteTag.hidden)eliteTag.hidden=true;
  const lootLabels=[];let chestNear=false;
  // In the isometric view the next arch can project over the player.
  for(const label of labels){
    const {node,p,gate,preview}=label;
    const d=dist(p,hero);
    const signRange=p.waypoint?hero.x>world.canal.west?0:10:p.type==='antipasClue'?3.5:p.type==='missionStation'&&!p.index?2.5:range;
    const repeatsGuide=place==='village'&&p.service==='guide'&&!fieldTip.hidden&&fieldTip.dataset.topic==='walking';
    if((gate&&locked)||d>signRange||repeatsGuide){if(!node.hidden)node.hidden=true;continue}
    const chest=isChest(p),isLoot=physicalDrop(p);
    const raisedChest=chest&&(p.type==='treasure'||chestId(p)==='gold');
    const signHeight=p.signHeight??(gate?2.85:p.type==='resident'?2.48:chest?(raisedChest?1.2:1):isLoot?.92:1.9);
    const pt=gl.project(p.x,signHeight,p.z);
    const offscreen=isLoot?pt.x<0||pt.x>width||pt.y<0||pt.y>height:
      pt.x<36||pt.x>width-36||pt.y<44||pt.y>height-45;
    if(node.hidden!==offscreen)node.hidden=offscreen;
    if(chest){const disabled=d>1.7||doorGrace>0||!controlsAvailable();if(node.disabled!==disabled)node.disabled=disabled;if(!disabled&&!offscreen)chestNear=true}
    if(preview){const hide=offscreen||d>3.5||!preview.textContent;if(preview.hidden!==hide)preview.hidden=hide}
    if(node.hidden)continue;
    if(isLoot)lootLabels.push({label,node,x:pt.x,y:pt.y});
    else positionSign(node,pt.x,pt.y);
  }
  if(chestNear!==stage.classList.contains('chest-near'))stage.classList.toggle('chest-near',chestNear);
  for(const mark of lootLabels){
    const {label,node}=mark;
    if(label.measureWidth!==width||label.measureHeight!==height){
      label.measureWidth=width;label.measureHeight=height;
      label.halfWidth=node.offsetWidth/2;label.height=node.offsetHeight;
    }
    mark.halfWidth=label.halfWidth;mark.height=label.height;
  }
  lootLabels.sort((a,b)=>b.y-a.y);
  const placed=[];
  for(const mark of lootLabels){
    mark.x=Math.max(mark.halfWidth+4,Math.min(width-mark.halfWidth-4,mark.x));
    const minY=mark.height+4,maxY=height-4,anchor=Math.max(minY,Math.min(maxY,mark.y));
    const neighbours=placed.filter(other=>Math.abs(mark.x-other.x)<mark.halfWidth+other.halfWidth+4);
    const overlaps=(y,other)=>y>other.y-other.height-4&&y-mark.height<other.y+4;
    let y=anchor;
    for(const other of neighbours.sort((a,b)=>b.y-a.y)){
      if(overlaps(y,other))y=other.y-other.height-4;
    }
    if(y<minY){
      y=anchor;
      for(const other of neighbours.sort((a,b)=>(a.y-a.height)-(b.y-b.height))){
        if(overlaps(y,other))y=other.y+mark.height+4;
      }
    }
    mark.y=y<=maxY?y:anchor;
    positionSign(mark.node,mark.x,mark.y);
    placed.push(mark);
  }
}
// Only write changed controls. The fast queue display should not require
// recreating every spell description, portrait and gauge on each frame.
const commandIds=['attack','mobility','skill1','skill2','skill3'];
let commandMask=0;
function readCommands(next=sim?.queuedControls||0){
  const changed=next^commandMask;
  if(!changed)return;
  for(let i=0;i<commandIds.length;i++){
    if(changed&(1<<i))$(commandIds[i]).dataset.queued=String(!!(next&(1<<i)));
  }
  commandMask=next;
  lastHud=0;
}
function updateDashMeter(){
  const progress=sim.dashRefill;
  const button=$('mobility');
  if(progress===1&&!button.classList.contains('refilling'))return;
  button.classList.toggle('refilling',progress<1);
  $('dashRefill').style.strokeDashoffset=String(100*(1-progress));
}
function openingArtPractice(){
  const run=r();
  return place==='church'&&!practice&&hero.weapon==='sword'&&
    !run.firstAttackArtUsed&&artUnlocked(run,0)&&run.graces.some(isOpeningGrace);
}
// Build the fixed instrument faces once. The game loop only changes their readings.
let instruments,gleaningHud,songHud,masteryHud;
function makeHudInstruments(){
  const ornament=(parent,cls)=>{
    const part=document.createElement('span');
    part.className=cls;part.setAttribute('aria-hidden','true');parent.append(part);return part;
  };
  const plate=$('area').closest('.hero-status'),life=$('hpFill').parentElement;
  const face=ornament(plate,'hero-medallion'),portrait=document.createElement('img');
  portrait.alt='';face.append(portrait);
  plate.append($('criticalHp'));
  life.setAttribute('role','meter');life.setAttribute('aria-label','생명');life.setAttribute('aria-valuemin','0');
  const trail=ornament(life,'life-trail');
  const map=$('mapMini'),frame=document.createElement('div');
  frame.className='chart-bezel';map.before(frame);frame.append(map);
  const poise=ornament($('bossPlate'),'poise-track');
  const charge=ornament($('attack'),'charge-rim');
  const chain=ornament(plate,'hit-chain'),number=document.createElement('b'),timer=document.createElement('i');
  chain.hidden=true;chain.append(number,'연타',timer);
  for(const [id,key] of Object.entries({attack:'J',mobility:'K',mount:'B',skill1:'U',skill2:'L'})){
    ornament($(id),'command-key').textContent=key;
  }
  const potionKey=document.createElement('span');
  potionKey.className='command-key';potionKey.setAttribute('aria-hidden','true');potionKey.textContent='Q';
  songHud=createSongHud(plate,()=>{if(!transitionAction&&!sim.locked&&!practice)songPanel()});
  gleaningHud=createGleaningHud($('hud'),{icon:item=>gearIcon(item.slot,r().weapon,item),wear:wearFinds,skills:gearMasteryText,open:()=>{if(!transitionAction)inventory()}});
  masteryHud=createMasteryHud($('hud'),openMastery);
  return {portrait,life,trail,poise,charge,potionKey,chain,number,timer};
}
// Keep thumb feedback in sync with the simulation, without rebuilding the
// map, portraits and skill descriptions on every display frame.
function updateRhythm(){
  const ui=instruments;if(!ui||!hero||!sim)return;
  const c=Math.floor(hero.charge*360);
  if(ui.degrees!==c){
    ui.degrees=c;
    ui.charge.style.setProperty('--charged',c+'deg');
    ui.charge.classList.toggle('full',hero.charge>=1);$('attack').classList.toggle('rim-full',hero.charge>=1);
  }
  ripen();songHud(sim.songs?.hud(),sim.locked||practice);
  const now=sim.elapsed,n=sim.locked?rhythm.count(now):0;
  if(n!==ui.hits){
    ui.hits=n;ui.chain.hidden=n<2;
    if(n>=2){
      ui.number.textContent=n;
      ui.chain.dataset.hot=String(n>=5);
    }
  }
  if(n>=2)ui.timer.style.transform='scaleX('+rhythm.remaining(now)+')';
}
function updateHudInstruments(h){
  const ui=instruments??=makeHudInstruments();
  updateGearHud(hero,sim.elapsed,ui.portrait.parentElement,showGearHints);
  gleaningHud.glean(r(),place==='church'&&!practice&&!!r().map&&mode==='world');offerFinds();
  masteryHud.update(r(),()=>wornItems(r()),!practice&&r().phase!=='defeat'&&(!!r().map||r().mastery.level>0),!!sim?.locked);
  const gender=hero.gender||s.pilgrim?.gender,armor=hero.look?.armor;
  if(ui.gender!==gender||ui.armor!==armor||!ui.hero){
    setPilgrimPortraitImage(ui.portrait,gender,hero.look);
    ui.gender=gender;ui.armor=armor;
  }
  const hp=Math.max(0,Math.ceil(h.hp)),fraction=Math.min(1,Math.max(0,h.hp/h.maxHp));
  if(ui.hp!==h.hp||ui.max!==h.maxHp||ui.hero!==hero){
    ui.life.setAttribute('aria-valuenow',String(Math.min(hp,h.maxHp)));
    ui.life.setAttribute('aria-valuemax',String(h.maxHp));
    $('hpText').textContent=hp+' / '+h.maxHp;
    $('hpFill').style.width=100*fraction+'%';
    ui.trail.classList.toggle('falling',ui.hero===hero&&ui.hp>h.hp);
    ui.trail.style.width=100*fraction+'%';
    ui.hp=h.hp;ui.max=h.maxHp;ui.hero=hero;
  }
  if(h.bossName&&h.bossHp>0){
    ui.poise.style.setProperty('--poise',Math.max(0,Math.min(100,h.poise))+'%');
    $('bossPhase').dataset.vital=Math.ceil(h.bossHp*100/h.bossMax)+'%';
  }
}
function updateHUD(){
  if(!sim||mode!=='world'||transitionAction)return;
  // A first-time tip waits behind spoken dialogue and gets its full time afterwards.
  const talking=!$('caption').hidden;
  fieldTip.classList.toggle('waiting',talking);
  if(talking)guideUntil=Math.max(guideUntil,clock+9);
  if(!fieldTip.hidden&&clock>=guideUntil)fieldTip.hidden=true;
  const h=sim.hud(),q=here(),equipped=world.practiceDrill?hero:r();
  updateHudInstruments(h);
  if((world.lab||world.bellStage)&&fieldTip.dataset.topic==='walking')fieldTip.hidden=true;
  const openingVolley=openingProjectileLesson(h);
  if(openingVolley){
    fieldTip.hidden=true;
    if(discoverGuide(s,'projectile'))save();
  }else if(sim.locked&&world.openingDrill&&fieldTip.hidden)firstGuide('combat');
  $('controls').classList.toggle('in-combat',sim.locked);
  const chargeHint=$('attackChargeHint');
  const canCharge=h.attackMode!=='rapid'&&(!h.chargeStrike||h.nextStrike===h.chargeStrike);
  const chargeCopy=h.tempoStacks&&!h.charging?'연속 타격 · '+h.tempoStacks+'/3':attackPrompt(h);
  $('attack').dataset.primed=String(h.chargePrimed);
  chargeHint.hidden=openingVolley||place==='village'||!!bossShot||!h.nextStrike;
  $('attack').dataset.beat=chargeHint.hidden||!h.chargeStrike?'':String(h.nextStrike);
  $('attack').dataset.finisher=String(h.chargeStrike||0);
  if(chargeHint.textContent!==chargeCopy)chargeHint.textContent=chargeCopy;
  $('attack').classList.toggle('charge-ready',!chargeHint.hidden&&canCharge);
  $('area').textContent=world.bellStage?bellLabel()+' · '+churchNames[world.church]:world?.interior?pilgrimName(s)+'의 집':place==='village'?'순례자의 마을':practice?(world.ladder?'야곱의 사다리 · '+world.ladder.rung+'층':world?.lab?churchNames[world.church]+' · '+labCallingNames[hero.weapon]+(hero.evolved?'  ✦':''):'수련장'):churchNames[r().church]+' · '+(q?.kind==='normal'?world.court?.name||rooms.normal:rooms[q?.kind]);
  const mana=Math.floor(h.mana),maxMana=h.maxMana;
  $('manaLine').hidden=!artUnlocked(equipped,0)&&!artUnlocked(equipped,1)&&!h.mountUnlocked;
  $('manaText').textContent=mana+' / '+maxMana;
  $('manaFill').style.width=100*mana/maxMana+'%';
  $('manaMeter').setAttribute('aria-valuenow',String(mana));$('manaMeter').setAttribute('aria-valuemax',String(maxMana));
  const kills=!practice&&place==='church'&&sim.locked&&q?(q.killClaims?.length||0):null;
  const waveText=kills===null?'파도 '+h.wave+' / '+h.waves:h.wave+'/'+h.waves+' · '+kills+'처치';
  $('status').textContent=h.wave?waveText+(q?.combo>1&&clock-q.lastKillTime<2.2?' · '+q.combo+'연속':''):
    (hero.evolved?'진화한 ':'')+names[hero.weapon]+' · '+(hero.mounted?'기마 강림':hero.wings?'독수리 날개':'도보');
  if(world.labMeter){
    const meter=world.labMeter;
    const timer=meter.started===null?'대기':Math.ceil(meter.remaining(sim.elapsed))+'초';
    $('area').textContent='피해 측정 · '+timer+' · 표적 '+meter.score.targets;
    $('status').textContent='피해 '+meter.score.total+' · '+meter.score.hits+'회 적중';
  }
  if(world.bellStage){
    const stage=world.bellStage;
    $('status').textContent=bells.sanctuary?
      sanctuaryTime(sanctuaryTotal(bells).ms+sim.elapsed*1000)+' · 피격 '+stage.wounds+'회':
      '종 '+stage.rings+'회 · 피격 '+stage.wounds+'/'+stage.limit;
  }
  if(q?.kind==='antipasTrial'&&sim.locked)$('status').textContent='파도 '+Math.max(1,h.wave)+' / '+h.waves+' · 대피 '+h.rescuedGroups+' / 3';
  const plate=$('bossPlate'),vital=$('bossVital');
  plate.hidden=!h.bossName||h.bossHp<=0;
  const tipHost=plate.hidden?$('guidance'):$('hud');
  if(fieldTip.parentElement!==tipHost)tipHost.append(fieldTip);
  if(!plate.hidden){
    $('bossTitle').textContent=h.bossName;
    $('bossPhase').textContent=h.stage+'단계';
    updateBossPortrait($('bossTitle'),h.bossName);
    plate.dataset.stage=String(h.stage);
    vital.style.setProperty('--boss-health',Math.min(1,h.bossHp/h.bossMax));
    vital.firstElementChild.style.transform='scaleX('+Math.min(1,h.bossHp/h.bossMax)+')';
    vital.setAttribute('aria-valuemax',String(h.bossMax));
    vital.setAttribute('aria-valuenow',String(Math.min(h.bossMax,Math.ceil(h.bossHp))));
    plate.classList.toggle('exposed',h.bossExposed);
  }
  $('attack').dataset.chargeLevel=String(h.charge||0);
  $('mobility').dataset.charges=String(h.dashCharges);
  $('mobilityLabel').textContent='대시 '+h.dashCharges;
  updateDashMeter();
  const mount=$('mount'),mounted=h.mountTime>0,ready=h.mountCharge>=100;
  if(mount.firstElementChild.dataset.weapon!==hero.weapon||mount.hidden&&h.mountUnlocked){
    if(hero.mountUnlocked||hero.weapon!=='sword')prepareIconArt('skill-mounted');
    mount.firstElementChild.dataset.weapon=hero.weapon;
  }
  mount.hidden=hero.weapon==='sword'&&!h.mountUnlocked;
  const mountState=!h.mountUnlocked?'locked':mounted?'active':ready?'ready':'charging';
  if(mount.dataset.state==='charging'&&mountState==='ready')sound('ultimateReady');
  mount.dataset.state=mountState;
  $('mountLabel').dataset.time=mounted?Math.ceil(h.mountTime)+'초':'';
  mount.classList.toggle('last-call',mounted&&h.mountTime<=3);
  mount.disabled=(!ready&&!h.canFinishRide)||!sim.locked||!!bossShot||!!pendingPickup;
  mount.setAttribute('aria-pressed',String(mounted));
  const mountWait=Math.ceil((100-h.mountCharge)/100*h.mountCooldown);
  mount.setAttribute('aria-label',h.mountName+' · '+(!h.mountUnlocked?'봉인':mounted?h.mountFinisher+' 사용 후 하마 · 남은 시간 '+Math.ceil(h.mountTime)+'초':ready?'사용 가능':'재사용 대기 '+mountWait+'초'));
  $('mountLabel').textContent=mounted?(h.canFinishRide?'마무리':'기승'):ready?'강림':h.mountUnlocked?mountWait+'초':'봉인';
  $('mountMeter').style.strokeDashoffset=String(100-(mounted?100*h.mountTime/h.mountDuration:h.mountCharge));
  mount.title=h.mountUnlocked?h.mountDescription:celestialSaddleName+'을 획득하면 봉인이 풀립니다.';
  const attackArt=$('attack').firstElementChild;
  if(attackArt.dataset.weaponShown!==hero.weapon){
    // Promoted pilgrims see their own weapon on the attack button.
    const index=['sword','greatsword','bow','wand','scales'].indexOf(hero.weapon);
    const painted=index>0;
    if(painted)prepareIconArt('equipment');
    attackArt.dataset.weaponShown=hero.weapon;
    attackArt.style.backgroundImage=painted?'var(--icon-art-equipment,none)':'';
    attackArt.style.backgroundSize=painted?'400% 400%':'';
    attackArt.style.backgroundPosition=painted?`${index%4*100/3}% ${Math.floor(index/4)*100/3}%`:'';
  }
  showAwakenings(world.practiceDrill?hero:r(),$);
  const opening=hero.weapon==='sword'&&!r().clearedChurches.length;
  const tryArt=openingArtPractice();
  const mage=hasSpells(hero)&&!mounted;
  $('skill3').hidden=!mage;
  for(let i=0;i<(mage?3:2);i++){
    const bladeStep=i===0?h.bladeStep:null;
    const b=$('skill'+(i+1)),cooldown=bladeStep?0:h.skillCooldowns?.[i]||0;
    b.dataset.bladeStep=bladeStep?String(bladeStep.number):'';
    const picture=b.firstElementChild;
    setSkillArt(picture,hero.weapon,i,hero);
    const unlocked=mounted||artUnlocked(equipped,i),cost=bladeStep?0:h.skillCosts[i],low=Math.floor(h.castMana)<cost;
    b.setAttribute('aria-disabled',String(!unlocked||cooldown>.30||low));b.dataset.locked=String(!unlocked);
    b.dataset.mounted=String(mounted);b.dataset.insufficientMana=String(unlocked&&low);b.dataset.manaCost=unlocked?String(cost):'';
    b.dataset.cooldown=unlocked&&cooldown>0?String(Math.ceil(cooldown)):'';
    const follow=h.weave?.follow;
    const fusion=unlocked&&!bladeStep&&follow&&follow.slot!==i?fusionFor(follow.id,h.weave.slots[i]):null;
    const linked=fusion||(unlocked&&!bladeStep&&h.weave?.ready?weaveEffects[h.weave.slots[i]]:null);
    const readyLink=linked&&cooldown<=.30&&!low;
    const fusionName=fusion&&readyLink?fusion.name:'';
    if(b.dataset.fusion!==fusionName)b.dataset.fusion=fusionName;
    if(b.dataset.weave!==(readyLink?linked.name:'')){
      b.dataset.weave=readyLink?linked.name:'';
      if(readyLink)b.style.setProperty('--weave-light',linked.color);
      else b.style.removeProperty('--weave-light');
    }
    const utility=i===1&&unlocked&&h.utilityTime>0?hero.utility:null;
    const dial=utility?'active':unlocked&&cooldown>0?'recharge':unlocked&&!low?'ready':'';
    const span=utility?Math.max(.1,utility.until-utility.start):skillCooldownSeconds(hero,i);
    const fraction=bladeStep?bladeStep.fraction:utility?h.utilityTime/span:cooldown>0?1-cooldown/span:1;
    if(b.dataset.dial==='recharge'&&dial==='ready')cueButton(b,'ready-pop');
    b.dataset.dial=dial;
    b.querySelector('.skill-meter circle').style.strokeDashoffset=String(100-100*Math.max(0,Math.min(1,fraction)));
    const spell=mage?spellAt(hero,i):null;
    const role=spell?spellKeys[i]+' · '+spell.style:i?'유틸기':'공격 고유기';
    const form=!mounted&&selectedTechniqueForm(equipped,i);
    const skillLabel=bladeStep?.name||h.skillNames[i]+(form?' · '+form.name:'')+(linked?(fusion?' · 합동기 ':' · 연계 ')+linked.name:'');
    const status=utility?'효과 '+Math.ceil(h.utilityTime)+'초':cooldown>0?'재사용 '+Math.ceil(cooldown)+'초':low?'마나 부족':'사용 가능';
    const lockedHint=i?(hero.weapon==='sword'?'두 번째 교회':'카드'):(opening?'첫 방 정화':'카드');
    const unlockCondition=i&&hero.weapon==='sword'?'두 번째 교회 입장 후 유틸기 선택':lockedHint;
    b.dataset.firstUse=String(i===0&&tryArt);
    const summoner=i===0&&unlocked&&!mounted&&hero.weapon==='wand';
    const callId=summoner?selectedTechnique(hero,0)?.id:null;
    const kind=summoner?summonFor(callId):null;
    const capacity=summoner?sim.summonCapacity:null;
    const callAction=summoner?sim.summonAction(callId):'';
    b.dataset.summonKind=kind?summonForm(callId,Math.min(4,hero.artTraining?.['mastery:wand:0']||0))+' '+kind.cost+' · 역량 '+capacity.used+'/'+capacity.max:'';
    if(summoner)b.setAttribute('aria-disabled','false'); // Switching kinds is free even during cooldown.
    b.style.setProperty('--summon-hold',String(summoner?sim?.summonHoldProgress||0:0));
    b.dataset.skillHint=spell?spellKeys[i]+' '+spell.label+'·'+spell.style:summoner?'탭 전환 · 꾹 '+callAction:unlocked?(i===0&&tryArt?'U / 터치':''):lockedHint;
    if(bladeStep)b.dataset.skillHint=bladeStep.number+'타 · 탭';
    else if(fusionName)b.dataset.skillHint=(summoner?'꾹 ':spell?spellKeys[i]+' ':'')+fusionName;
    b.setAttribute('aria-label',role+' '+skillLabel+(summoner?' · '+b.dataset.skillHint:'')+(unlocked?' · 마나 '+cost+' · '+status:' 봉인 중 · '+unlockCondition));
    b.title=(summoner?'탭 전환 · 길게 눌러 '+callAction+' · ':'')+skillLabel+' · '+(unlocked?'마나 '+cost+' · '+(form?.description||h.skillDescriptions[i]):'해금 조건 · '+unlockCondition);
    if(i)b.dataset.active=unlocked&&h.utilityTime>0?String(Math.ceil(h.utilityTime)):'';
  }
  const potionButton=$('potion'),slotId=selectedPotion(s),bottle=potions[slotId];
  const wardActive=Number(h.potionCooldown)||0;
  if(world.bellStage)bellControl(potionButton,instruments.potionKey,world.bellStage,insignia,sim.elapsed);
  else{
    if(potionButton.dataset.potion!==slotId||!potionButton.firstElementChild){
      potionButton.dataset.potion=slotId;
      potionButton.replaceChildren(relicIcon('potion-'+slotId),instruments.potionKey);
    }
    const stock=potionCount(r(),slotId);
    if(!openingVolley&&!practice&&stock&&fieldTip.hidden&&h.hp<h.maxHp*.6)firstGuide('supplies');
    potionButton.disabled=practice||!canUseQuickPotion(s,hero.hp,sim.locked,wardActive>0);
    potionButton.dataset.count=String(stock);
    potionButton.dataset.active=sim.locked&&wardActive>0?String(Math.ceil(wardActive)):'';
    potionButton.setAttribute('aria-label',bottle.name+' '+stock+'개 · '+potionDescription(r(),slotId));
    potionButton.title=bottle.name+' · '+potionDescription(r(),slotId);
  }
  const objective=$('objective');
  const roomObjective=place==='church'&&!sim.locked&&!practice?specialRoomObjective(q):'';
  const combo=$('combatLink');
  combo.hidden=openingVolley||!h.linkHint;
  const linkState=h.weave?.follow?'follow':h.weave?.result?'result':h.weave?.ready?'ready':'';
  if(combo.dataset.weave!==linkState)combo.dataset.weave=linkState;
  if(combo.textContent!==h.linkHint)combo.textContent=h.linkHint;
  if(combo.dataset.tint!==h.secretTint){
    combo.dataset.tint=h.secretTint;
    combo.style.setProperty('--tint',h.secretTint);
  }
  objective.classList.toggle('boss-tell',!!h.bossTell);
  if(!openingVolley&&objective.getAttribute('role')==='status')objective.removeAttribute('role');
  if(openingVolley){
    if(objective.getAttribute('role')!=='status')objective.setAttribute('role','status');
    const instruction=world.openingParryUntil>clock?'되받아치기 성공':firstGuides.projectile[1];
    if(objective.textContent!==instruction)objective.textContent=instruction;
  }
  else if(h.bossTell)objective.textContent=h.bossTell;
  else if(h.charge)objective.textContent=chargeName(hero.weapon,h.charge,hero.mounted)+'　'+h.charge+'단계';
  else if(mounted&&sim.locked)objective.textContent=h.mountFinisher+' · 말 버튼 한 번 더 · '+Math.ceil(h.mountTime)+'초';
  else if(world.interior)objective.textContent='침대에서 쉬기 · 직물대로 집 꾸미기 · 남쪽 출구';
  else if(townRoute)objective.textContent='금빛 길 · '+destinationName(townRoute);
  else if(place==='village')objective.textContent=r().phase==='complete'?'기록대에서 다음 여정 준비':finalTarget()?'남쪽 마지막 문 · '+churchNames[finalTarget()]:r().map?'동쪽 다리 · '+churchNames[r().church]+' 순례 계속':'동쪽 다리 너머 · 교회 정화 '+r().clearedChurches.length+' / 7';
  else if(q?.hiddenMission?.active&&world.sideMission)objective.textContent=sideMissionHint(q,world.sideMission);
  else if(roomObjective)objective.textContent=roomObjective;
  else if(!sim.locked&&world.tideShell&&!s.postbag.shell)objective.textContent='이웃의 부탁 · 반짝이는 조개를 주워 주세요';
  else if(place==='church'&&!sim.locked&&r().phase==='map'&&hero.hp<hero.maxHp*.35&&!r().map.routeService&&r().map.rooms.some(room=>room.kind==='rest'&&room.cleared&&room.offeringAvailable))objective.textContent='생명이 낮습니다 · 지도에서 휴식처 경로 확인';
  else if(sim.locked&&q?.kind==='antipasTrial')objective.textContent=h.wave<3?'두 파도를 막고 안디바를 기다리세요':
    h.rescueBlocked?'오른쪽 출구를 막는 적을 쓰러뜨리세요':h.rescuedGroups<3?'세 무리가 오른쪽 출구에 닿도록 길을 지키세요':'대피 완료 · 남은 공격을 막으세요';
  else if(sim.locked&&q?.kind==='ordeal')objective.textContent='파수의 시험 · '+h.wave+' / '+h.waves+' 파도';
  else if(world.ladder&&!sim.locked)objective.textContent=landing?world.ladder.rung+'층을 올랐습니다':'';
  else if(world.bellStage)objective.textContent=world.bellStage.meter>=100&&sim.elapsed>=world.bellStage.readyAt?'종 울리기 · 충격파와 회복':h.linkHint?'':labHints[hero.weapon];
  else if(world.labMeter?.started===null)objective.textContent='첫 적중부터 20초 동안 측정';
  else if(sim.locked&&world.lab)objective.textContent=h.linkHint?'':h.attackMode==='rapid'?'평타 연속 · 공격을 누른 채 이동':labHints[hero.weapon];
  else if(sim.locked&&world.practiceDrill&&h.wave===1)objective.textContent='수련 · 탄환이 가까워지면 탄환 쪽으로 대시';
  else if(world.openingDrill&&!fieldTip.hidden&&fieldTip.dataset.topic==='combat')objective.textContent='';
  else if(sim.locked&&h.exposed){
    const bonus=practice?0:Math.round((hero.openingBonus||0)*100);
    objective.textContent='빈틈 · 모아치기 +'+(35+bonus)+'% · 고유기 +'+(25+bonus)+'%';
  }
  else if(sim.locked&&h.guardPercent&&!h.linkHint&&!h.counterPending&&!h.lamp)
    objective.textContent='적 피해 감소 '+h.guardPercent+'% · '+(h.bossName?'경직 '+h.poise+' / 100':'탄환을 되받으세요');
  else if(sim.locked)objective.textContent=h.counterPending?'반격 예고 · 반격 후 누적 피해 적용':h.lamp?'촛불이 줄어듭니다 · 금빛 원 안으로':h.bossName?'보스 경직 '+h.poise+' / 100':h.linkHint?'':'적의 예고 동작을 살피세요';
  else objective.textContent=r().phase==='reward'?sanctuaryHint(q):bossSealStatus(s).locked?'금빛 문을 따라 봉인의 수호자를 찾으세요':'성소로 이어지는 문을 찾으세요';
  paintMap($('mapMini'),practice?null:r(),world,hero,null,{compact:true,destination:villageMapTarget(),actors:sim.locked?sim.actors:null});
  updateActionHints();
}
function inputVector(){
  const x=joy[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
    y=joy[1]+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  // Screen-right / screen-down projected onto the level plane.
  return screenMovement(x,y)
}
function nearestWithin(candidates,reach){
  let nearest=null,best=Infinity;
  for(const candidate of candidates){
    const distance=reachDistance(world,hero,candidate);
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
    (o.type==='event-trigger'&&room?.event?.status==='ready')).concat(ctxObj.filter(isChest));
  return nearestWithin(objects,o=>isChest(o)?1.7:o.type.startsWith('event')?1.60:armReach);
}
function walkThroughDoor(v,fromX,fromZ){
  if(world.interior||doorGrace>0||transition>0||!controlsAvailable()||r().phase==='reward')return;
  const door=walkedDoor(world.doors,fromX,fromZ,hero,v);
  if(!door)return;
  collectGold();through(door);
}
function contextualPickup(){
  if(mode!=='world'||!sim||bossShot||transitionAction||practice||pendingPickup)return null;
  const available=ctxObj.filter(o=>physicalDrop(o)&&!autoFieldDrop(o)&&(!sim.locked||fieldDrop(o)));
  if(r().phase==='reward'){
    const trophy=nearestWithin(available.filter(o=>fieldDrop(o)&&o.id.startsWith('boss:')),()=>1.40);
    if(trophy)return trophy;
  }
  return nearestWithin(available,o=>o.type==='promise'?1.05:1.40);
}
function actionName(object){
  if(rareId(object.type))return rareSites[object.type].action;
  if(object.type==='tideShell')return '조개 줍기';
  if(object.type==='mailbox')return '편지 읽기';
  if(homeAction(object.type))return homeAction(object.type);
  if(['spices','bakery','vineyard'].includes(object.service))return '거래';
  if(object.type==='missionStation')return object.action;
  if(object.type==='prophecyBook')return '책 펼치기';
  if(object.type==='ladder')return s.ladder?.climb?'이어 오르기':'사다리 오르기';
  if(object.type==='lifeTree')return treeWater(s).left?'생명수 붓기':'나무 살피기';
  if(isChest(object))return chestId(object)==='supply'?'보급 상자 살펴보기':'봉인 살피기';
  if(Object.hasOwn(villageStations,object.type))return villageStations[object.type].action;
  return {antipasClue:'석판 읽기',resident:'대화',lore:'살피기',forge:'강화',journal:'기록 보기',shop:'거래',workshop:'강화',
    training:'수련',rest:'쉬기',waterworks:'수로 살피기',event:'살피기','event-trigger':'창고 열기'}[object.type]||'상호작용';
}
function updateActionHints(action=contextualAction(),loot=contextualPickup()){
  if(mode==='world'&&fieldTip.hidden&&loot?.type!=='promise'&&loot?.rar&&loot.rar!=='common')firstGuide('groundLoot');
  const name=action?actionName(action):world.interior?'꾸미기':'공격';
  const attack=$('attack'),pickupButton=$('pickup'),hint=$('actionHint');
  if(attack.hasAttribute('data-interaction')!==!!action)attack.toggleAttribute('data-interaction',!!action);
  const describe=!action&&!$('attackChargeHint').hidden;
  if(attack.hasAttribute('aria-describedby')!==describe){
    if(describe)attack.setAttribute('aria-describedby','attackChargeHint');
    else attack.removeAttribute('aria-describedby');
  }
  if($('attackLabel').textContent!==name){$('attackLabel').textContent=name;attack.setAttribute('aria-label',name)}
  if(pickupButton.hidden===!!loot)pickupButton.hidden=!loot;
  hint.toggleAttribute('data-pickup',!!loot);
  const noHint=!action&&!loot;
  if(hint.hidden!==noHint)hint.hidden=noHint;
  if(loot){
    const label=loot.type==='promise'?(loot.id?'받기':'정화'):!sim.locked&&nearbyLoot().length>1?'모두 줍기':'줍기';
    const accessibleName=label==='모두 줍기'?label:loot.label;
    if(pickupButton.textContent!==label)pickupButton.textContent=label;
    if(pickupButton.getAttribute('aria-label')!==accessibleName)pickupButton.setAttribute('aria-label',accessibleName);
  }
  const description=loot?.label||action?.label||'';
  if(hint.textContent!==description)hint.textContent=description;
}
function performInteraction(object){
  if(isChest(object))beginChest(object);
  else nearbyAction(object);
}
function nearbyLoot(){return ctxObj.filter(o=>physicalDrop(o)&&!autoFieldDrop(o)&&o.type!=='promise'&&(!sim.locked||fieldDrop(o))&&dist(hero,o)<=1.4)}
function pickupNearby(){
  const drop=contextualPickup();
  if(!drop){const o=contextualAction();if(!isChest(o))return false;beginChest(o);return true}
  if(sim.locked){pickupField(drop);updateActionHints();return true}
  pickupQueue=drop.type==='promise'?[]:nearbyLoot().filter(o=>o!==drop);
  startPickup(drop);updateActionHints();
  return true;
}
function logic(dt,frameTime=dt){
  if(sim&&ascent){stepAscent(dt);return}
  if(!sim||transitionAction||(passageCharge&&transition>0))return;
  if(bossShot>0){
    const was=bossShot;bossShot=Math.max(0,bossShot-dt);
    const {speaker,answer,answerReference,reaction}=confrontations[r().church];
    if(was>2.6&&bossShot<=2.6)announce(pilgrimName(s),'나는 들은 말씀을 지키겠다.',2.6,{heroSpeaking:true,hero:'resolved',other:reaction,partner:speaker});
    if(!bossShot){
      announce('인자 같은 이',answer,2.6,{reference:answerReference});
      if(!passageCharge)resetInput();
    }
    return;
  }
  if(landing&&clock>=landing.at){ladderChoice(landing.won);return}
  if(world?.lab&&hero){hero.hp=Math.max(hero.hp,hero.maxHp*.5);hero.mana=maxMana(hero)}
  dt=impact.consume(dt,frameTime,reducedMotion.matches);
  if(dt<=0)return;
  stepCollection(dt);if(!sim||mode!=='world'||transitionAction)return;
  if(!practice&&!pendingPickup){
    const opening=r().firstRoomGracePending===true&&!sim.locked;
    const draft=r().gracePending>0&&!awaitingPromotion(r())&&(!sim.locked||sim.betweenWaves)&&!coins.length;
    if(opening||draft){r().hp=hero.hp;graces();return}
    if(!sim.locked&&!coins.length&&clock>=lotAt&&place==='church'&&lotDue(r())){r().hp=hero.hp;lots();return}
  }
  const v=pendingPickup?[0,0]:inputVector();
  sim.move(...v);
  if(passageCharge){
    const {released}=passageCharge;
    passageCharge=null;
    if(released)sim.attackUp();
  }
  const fromX=hero.x,fromZ=hero.z;
  const room=world;sim.update(dt);
  if(sim&&world===room)moments.watch(sim,world.kind,clock);
  if(!sim||mode!=='world'||transitionAction)return;
  if(world.labMeter?.done){openMeter(world.labMeter.score);return}
  if(world.sideMission){
    const spilled=spillMissionWater(here(),world.sideMission,hero,sim.elapsed);
    if(spilled){save();setupSigns();toast(spilled,2.6)}
  }
  recordBroken();updateFieldLoot();
  updateDashMeter();
  const running=!!hero.sprint,stride=hero.mounted?(running?.30:.26):(running?.26:.36);
  if((hero.gaitMove??hero.move)>.6&&(clock-lastFoot)>stride){lastFoot=clock;sound(hero.mounted?(running?'gallop':'hoof'):(running?'run':'step'))}
  doorGrace=Math.max(0,doorGrace-dt);
  if(bridgeAtlas(fromX,fromZ))return;
  walkThroughDoor(v,fromX,fromZ);
  if(mode!=='world'||transitionAction)return;
  if(townRoute){
    const goal=townGoal(world,townRoute);
    if(!goal||reachDistance(world,hero,goal)<1.28){
      if(goal)toast(destinationName(townRoute)+'에 도착했습니다.',1.65);
      townRoute=null;villageTrail=null;
    }
  }

}
function npc(g,role,x,z,dir,t,move=0,modelScale=1,appearance={}){
  if(g.inView&&!g.inView(x,z,3))return;
  const a={role,x,z,modelScale,angle:dir,phase:(t*(move?1.45:.27))%1,move,attack:0,dash:0,windup:0,hit:0,weapon:'sword',...appearance};shadow(g,a);drawModel(g,a,t)
}
function redraw(dt){
  if(!world||!sim||!hero)return;
  const areaRoom=place==='church'&&!practice?here():null;
  const openingChest=isChest(pendingPickup?.object)?pendingPickup.object:null;
  const chestOpening=(o,opened)=>openingChest&&chestId(o)===chestId(openingChest)?Math.min(1,pendingPickup.age/chestOpenTime):Number(opened);
  const actors=sim.actors;
  const {width,height}=sizeOf(gameSize);
  const aspect=width/Math.max(1,height);
  const field=fieldFrame(hero,sim.locked&&!bossShot?actors:[],world.kind,aspect);
  const finale=moments.shot(clock,reducedMotion.matches);
  if(finale){field.x+=(finale.x-field.x)*finale.amount;field.z+=(finale.z-field.z)*finale.amount;field.size*=1-finale.close}
  hero.moment=moments.step(dt,hero,clock,reducedMotion.matches);
  const bag=s?.postbag,count=bag?.claimed.length||0;
  const catMode=place==='village'&&!practice&&!sim.locked&&!bossShot?villageCatMode(world,bag):null;
  if(catMode==='rest'){
    if(companion.world!==world)stepCat(companion,world,hero,0);
    Object.assign(companion,{x:-1.71,z:.91,angle:Math.atan2(hero.x+1.71,hero.z-.91),sit:1,move:0,run:0,
      greet:Math.max(0,companion.greet-dt),speed:0});
  }else if(catMode==='walk'){
    stepCat(companion,world,hero,dt,{reduced:reducedMotion.matches});
  }
  else if(catMode==='yard')stepYardCat(companion,world,hero,townGoal(world,'home'),dt);
  // Give the entrance procession and adjacent doors more space. Keep the
  // action framing and close-range enemy cues intact once fighting starts.
  if(world.interior){field.x*=.52;field.z*=.68;field.size*=.91}
  else if(world===village){
    // See the adjacent arch names before turning into a lane.
    const mix=Math.max(0,Math.min(1,(hero.x-12)/5));
    field.x+=mix*1.28;
    field.size*=1+mix*.39;
    const play=companion.play;
    if(play&&companion.world===world&&catMode&&!reducedMotion.matches){
      const focus=Math.min(1,play.time*3,(play.duration-play.time)*2);
      field.x+=(companion.x-field.x)*.52*focus;
      field.z+=(companion.z-field.z)*.52*focus;
      field.size*=1-.36*focus;
    }
  }
  else if(world.kind==='entry')field.size*=1.32;
  else if(world.roomPlan&&!sim.locked)field.size*=1.18;
  const speaker=bossShot>2.6&&world.enemySpawns[0];
  const framing=mode==='arrival'?1-arrivalTime/arrivalLength:0;
  field.x+=.70*framing;field.z-=1.30*framing;field.size*=1-.10*framing;
  // Let the player take in the whole decorated square, then return to
  // their shoulder. Moving cancels the view without delaying input.
  if(world===village&&clock-festivalAt<5){
    if(hero.move>.03||reducedMotion.matches)festivalAt=-99;
    else{
      const u=Math.min(1,(clock-festivalAt)/1.1,(5+festivalAt-clock)/1.4),mix=u*u*(3-2*u);
      field.size+=mix*5.5;field.x*=1-mix;field.z+=(1.52-field.z)*mix;
    }
  }
  const target=speaker||field;
  const k=1-Math.exp(-dt*(bossShot>0?2.3:hero.dash>0?19:sim.locked?13:10));
  cam.x+=(target.x-cam.x)*k;cam.z+=(target.z-cam.z)*k;
  const shotSize=bossShot>0?(bossShot>2.6?7.2:6.6):field.size;
  cam.size+=(shotSize-cam.size)*(1-Math.exp(-dt*(bossShot>0?3:finale?6:2.6)));
  const motion=reducedMotion.matches?0:1;
  hero.reducedMotion=!motion;
  const reaction=impact.offset(clock,!motion);
  // At normal travel zoom a figure's tiny hardware and face planes share a
  // handful of pixels. The full meshes return for closer cameras and portraits.
  const fieldDetail=gl.software||!bossShot&&height*2.2/cam.size*renderScales[renderLevel]<130?'field':undefined;
  const effects=sim.fx,fightTime=sim.elapsed;
  const shieldShell=effects.some(f=>f.type==='aegis'),hazardCues=world.hazards?.length>0;
  let hostileOutlines;
  // Signs over doors and the object the pilgrim can use right now share the light layer.
  const marks=[];
  if(place==='church'&&!sim.locked&&world.doors.length){
    const seal=bossSealStatus(s),rooms=r().map?.rooms;
    for(const d of world.doors){
      const n=rooms?.find(q=>q.id===d.target);
      if(!n||doorKind(r().map,n)==='unknown')continue;
      const kind=seal.locked&&n.id===seal.roomId?'seal':(!n.cleared&&n.doorReward)||n.kind,color=gateMarkColor(kind);
      if(color)marks.push({d,kind,color,x:d.x-d.dx*.5,z:d.z-d.dz*.5});
    }
  }
  const action=contextualAction(),loot=contextualPickup();
  if(mode==='world')updateActionHints(action,loot);
  const scene={hero,drops:ctxObj,bursts:collectBursts,actors,locked:sim.locked,marks,focus:loot||action,effects,quality:fxQuality};
  stepWorldFx(world,fightTime,scene);
  stepFx(effects,fightTime,hero,actors,fxQuality);stepSparks(effects,fightTime,fxQuality,hero.reducedMotion);stepWrath(sim.wrath,fightTime,fxQuality,hero.reducedMotion);stepSongs(sim.songs,fightTime,fxQuality,hero.reducedMotion);stepAfterimages(fightTime,hero,actors);
  const coverActors=place==='village'?[hero]:!bossShot&&world.court
    ?[hero,...actors.filter(a=>a!==hero&&a.hp>0&&dist(a,hero)<7).slice(0,3)]:[];
  const shell=world.tideShell&&!bag?.shell?world.tideShell:null;
  gl.render({...cam,reducedMotion:!motion,x:cam.x+reaction.x,z:cam.z+reaction.z,size:cam.size-reaction.zoom,pixelScale:renderScales[renderLevel],setting:world.interior?2:place==='village'?1:world.wrath?3:2,outdoors:place==='village'&&!world.interior,region:world.region||world.church,air:world.air,corruption:place==='village'?0:world.corruption||0,pavement:world.ladder?6:world.court?CHURCH_IDS.indexOf(world.church)+1:0,lights:renderLevel<2&&world.glows||world.lights,effectLights:combatLights(effects,hero,fightTime)},
    stoneKey(world,count),g=>{world.interior||!world.drawStone?world.draw(g,0,sim.locked):world.drawStone(g);if(!world.interior&&!world.ladder)drawScenery(g,world);
      if(world===village)drawFair(g,world,count);
    },g=>{
    scene.inView=g.inView;
    world.drawDynamic?.(g,clock,sim.locked,sim.elapsed,!motion);
    if(shell&&!sim.locked)drawShell(g,shell,clock*motion);
    if(catMode==='walk'||catMode==='rest'||catMode==='yard')drawCat(g,companion,clock,!motion,bag.coat);
    if(world===village){
      animateFair(g,world,count,clock,!motion);
      if(catMode==='porch'){
        const home=townGoal(world,'home');
        drawCat(g,{...makeCat(),x:home.x-.87,z:home.z+.23,angle:1.21,sit:1},clock,!motion);
      }
    }
    if(place==='village'){
      if(mode==='world')drawVillageBridgePath(g);
      for(const walker of promenade(world,clock,!motion)){
        // Give way to the player along the open side of the street.
        const gap=dist(walker,hero);
        if(gap<1.36){
          const step=.77*(1-gap/1.36)**2;
          for(const sign of [1,-1]){
            const x=walker.x+sign*Math.cos(walker.angle)*step,z=walker.z-sign*Math.sin(walker.angle)*step;
            if(world.canWalk(x,z,.24)&&dist({x,z},hero)>gap){walker.x=x;walker.z=z;break}
          }
        }
        npc(g,'villager',walker.x,walker.z,walker.angle,clock,walker.move,.89,
          {appearance:walker.appearance,phase:walker.phase,peaceful:true,detail:fieldDetail});
      }
    }
    for(const person of world.folk||[])if(!person.event||here()?.event?.status!=='spent'){
      npc(g,person.role,person.x,person.z,person.angle,clock,0,person.modelScale||1,
        {appearance:person.appearance,peaceful:true,church:world.church,detail:fieldDetail});
    }
    const staged=bossShot>0&&confrontations[r().church];
    if(staged)staged.actors.forEach((role,i)=>{
      const e=world.enemySpawns[i]||{x:i*2,z:-2};
      npc(g,role,e.x,e.z,i?-.75:.2,clock,0,role==='seer'?1:1.38,{church:r().church,
        expression:bossShot>2.6?staged.opening:staged.reaction,
        ...(role==='old_self'?{gender:hero.gender,weapon:hero.weapon}:{})});
    });
    for(const m of marks)if(g.inView(m.x,m.z,1.8,2.32))drawGateMark(g,m.d,m.kind,clock);
    if(areaRoom&&world.sideMission)drawSideMission(g,s,areaRoom,world.sideMission,hero,sim.elapsed);
    const drawOpenedChest=id=>{
      const chest=relicChestAt(areaRoom,id);
      if(g.inView(chest.x,chest.z,2.3,1))drawChest(g,chest,chestOpening(chest,true));
    };
    if(areaRoom?.relicChestOpened)drawOpenedChest('regular');
    if(areaRoom?.davidGoldChestOpened)drawOpenedChest('gold');
    if(areaRoom?.supplyChestOpened)drawOpenedChest('supply');
    for(const o of ctxObj){
      if(!g.inView(o.x,o.z,1.4,.55))continue;
      if(o.type==='promise'){
        drawSanctuary(g,o,reducedMotion.matches?0:clock);
        if(!o.id)continue;
      }
      if(isChest(o))drawChest(g,o,0);
      else if(o.type==='gear')drawGear(g,o,clock*motion);
      else if(fieldDrop(o))drawFieldLoot(g,o,clock*motion,motion&&Number.isFinite(o.poppedAt)?clock-o.poppedAt:9);
      else drawLoot(g,o.x,o.z,o.id,clock);
    }
    for(const a of actors){
      if(a!==hero&&!g.inView(a.x,a.z,a.boss?7:3.5))continue;
      const life=enemyLifecycle(a,fightTime);
      if(life?.visibility===0)continue;
      shadow(g,a,life?.visibility??1);
      const detail=!gl.software&&(a.boss||a===hero&&renderLevel<2)?undefined:fieldDetail;
      const church=a===hero?a.church:a.church||world.church;
      const modelDetail=a===hero&&!bossShot?'field':undefined;
      const figure=detail||modelDetail||church!==a.church||!motion?{...a,church,detail,modelDetail,reducedMotion:!motion}:a;
      // Leave the hit mark in front of a shaded silhouette. The small tint
      // follows the initial compression, then falls away before the rebound.
      const foe=a!==hero&&!a.ally&&a.hp>0;
      const struck=foe&&a.squash>0?Math.min(1,a.squash)**3*(.65+.35*Math.min(1,a.hitWeight??a.squashWeight??.5)):0;
      const pulse=struck*(motion?(a.hitDirect?(a.boss?.35:a.hitHeavy||a.hitCritical?.58:.49):.17):.055);
      const frozen=foe&&a.frozenUntil>fightTime?Math.min(1,(a.frozenUntil-fightTime)*2):0;
      const burning=foe&&(a.kitBurn?.until>fightTime||a.scorchedUntil>fightTime)?.16+(motion?.08*Math.sin(clock*17+a.id):0):0;
      const chilled=foe&&a.chill>0?.22:0;
      // A weak hit must not briefly erase a stronger status colour.
      if(pulse>Math.max(.01,.55*frozen,burning,chilled)){g.flash=pulse;setFlashTint(flashTints[a.hitElement]||flashTints.light)}
      else if(frozen){g.flash=.55*frozen;setFlashTint(flashTints.ice)}
      else if(burning){g.flash=burning;setFlashTint(flashTints.fire)}
      else if(chilled){g.flash=chilled;setFlashTint(flashTints.frost)}
      if(foe)a.frozen=frozen;
      if(life){
        g.actorTransition(life.kind,life.progress,()=>{
          if(a.boss||a.title)g.silhouette(false,()=>drawModel(g,figure,clock));
          else drawModel(g,figure,clock);
        });
      }
      else if(a===hero||a.boss||a.title){
        const model=a===hero&&catMode&&companion.play?greetPose(figure,companion):
          a===hero&&staged?{...figure,expression:bossShot>2.6?'alert':'resolved'}:figure;
        const heldEden=a.weapon==='sword'&&a.utility?.kind==='sword'&&a.utility.bladeReachScale;
        const strikingBlade=a===hero&&a.attackStage&&!a.skillPose&&(a.weapon==='sword'||a.weapon==='greatsword');
        const edenLinger=a.attackStage==='strike'?1:a.attackStage==='recover'?Math.max(0,1-a.attackPhase/.24):0;
        const spentEden=strikingBlade&&!heldEden&&edenLinger>0&&effects.find(f=>f.type==='slash'&&f.imbueFinale&&f.bladeReachScale&&f.progress<.58);
        const edenBlade=spentEden?{frost:spentEden.imbueElement==='frost',bladeReachScale:1+(spentEden.bladeReachScale-1)*edenLinger}:undefined;
        const capture=a===hero&&(heldEden||strikingBlade||(a.charge>.025&&(a.weapon==='sword'||a.weapon==='greatsword')));
        g.silhouette(a===hero,()=>drawModel(g,capture?{...model,captureBlade:captureBladePose,edenBlade}:model,clock));
      }
      else drawModel(g,figure,clock);
      g.flash=0;setFlashTint();
      if(a!==hero&&(!a.ally||a.summonId)&&(!life||life.visibility>.64))drawHealth(g,a,fightTime);
    }
    drawCoins(g,coins);
    drawFx(g,effects,clock,shieldShell,hero.reducedMotion);
    drawWrathBodies(g,sim.wrath,fightTime,clock,hero,drawModel,(mesh,amount,paint)=>{mesh.flash=amount;setFlashTint(flashTints.shade);paint();mesh.flash=0;setFlashTint()});
  },null,shieldShell?g=>drawDefenseShells(g,effects):null,
    {sprites:b=>{
      drawWorldSprites(b,world,clock,scene);
      if(!bossShot&&scene.locked&&feel.marker)drawFocus(b,sim.aimTarget,hero,scene.inView);
      if(!bossShot)drawGlory(b,hero,hero.glory,fightTime,clock,fxQuality,hero.reducedMotion);
      drawSongs(b,sim.songs,fightTime,clock,scene.inView,fxQuality,hero.reducedMotion);
      drawFxSprites(b,effects,clock,hero,actors,scene.inView,true);
      drawEnemyLifecycleSprites(b,actors,fightTime,scene.inView,fxQuality,hero.reducedMotion);
      if(motion&&!bossShot)clash.draw(b,clock,scene.inView,fxQuality);
      drawEnemyStatus(b,actors,fightTime,clock,scene.inView,hero.reducedMotion);
      drawHazardCues(b,world,fightTime,scene.locked,scene.inView,'fill');
      hostileOutlines=drawTelegraphs(b,effects,clock,scene.inView,true);
      drawWrath(b,sim.wrath,fightTime,clock,scene.inView,hero.reducedMotion,fxQuality);
    },prioritySprites:b=>{
      drawContacts(b,effects,hero,scene.inView);
      if(hazardCues)drawHazardCues(b,world,fightTime,scene.locked,scene.inView,'outline');
      drawHostileOutlines(b,hostileOutlines);
    },coverActors,keep:world===village,scene:epoch+':'+sim.locked,
      tail:world.interior||!world.drawStone?null:{key:sim.locked+':'+world.doors.map(d=>(d.sealed?'x':'')+(d.tint||'')),draw:g=>world.drawGates(g,sim.locked)},legendTime:fightTime,quality:fxQuality,contactLight:scene.locked?1:0,
    ghosts:b=>{drawAfterimages(b,drawModel);drawWrathGhosts(b,sim.wrath,fightTime,hero,drawModel)},bloom:motion?true:.65,flash:motion?screenFlash():null});updateSigns(width,height)
}
const flashTints={shade:[38,14,66],light:[255,236,170],fire:[255,140,60],frost:[160,225,255],ice:[200,238,255],shock:[225,195,255],spirit:[190,255,210],
  wind:[205,255,235],steam:[240,248,252],plasma:[255,150,225]};
function updateDamageFeedback(dt){
  const active=mode==='world'&&!document.hidden&&hero?.hp>0;
  // Use the renderer's existing slowdown/recovery thresholds. Keep the
  // damage cue and the static warning when the device is struggling.
  vitals.update(dt,active?hero.hp/hero.maxHp:0,damageFlash,reducedMotion.matches,renderLevel>=2);
  damageFlash=0;
}
function updateRenderScale(frameTime){
  if((mode!=='world'&&mode!=='arrival')||document.hidden){pace.rest();return}
  renderLevel=pace.step(frameTime);
}
function updateScore(){
  // Field menus keep the score playing but behind glass; a nearly spent pilgrim hears it dim too.
  const fading=sim?.locked&&hero&&hero.hp>0&&hero.hp/Math.max(1,hero.maxHp)<.28;
  muffleMusic(mode==='panel'&&world&&sim?.62:fading?.38:0);
  if(mode==='film'){
    scoreScene(lastShot===1?'vision':lastShot===2?'writing':lastShot===3?'letter':'shore');
    return;
  }
  if(mode==='ending'||mode==='third-bell'){scoreScene(mode==='ending'?'ending':'boss',{region:r().church});return}
  // The diegetic score continues through bags, maps and other field menus.
  if(!world||!sim||mode==='title'){scoreScene('menu');return}
  if(place==='village'||mode==='arrival'){scoreScene(world?.interior?'camp':'village',{region:world?.interior?'home':''});return}
  const room=place==='church'?here():null;
  let track=room?.kind==='rest'?'camp':room?.kind==='shop'||room?.kind==='workshop'?'market':'shrine';
  let intensity;
  if(sim.locked){
    const boss=room?.kind==='boss',phase=boss?sim.hud().stage:1;
    track=boss?'boss':'battle';
    const danger=hero.hp/Math.max(1,hero.maxHp)<.28?.22:0;
    intensity=(boss ? .55+Math.min(3,phase-1)*.14 : .38)+danger;
  }
  scoreScene(track,{region:r().church,intensity});
}
function loop(ts){
  const frameTime=Math.max(0,(ts-(prev||ts))/1000),dt=Math.min(gl?.software&&mode==='world'&&!transition ? .11 : .055,frameTime);prev=ts;
  updateRenderScale(frameTime);
  if(dt>0){frameCost+=(dt-frameCost)*.04;fxQuality=frameCost>.029?.5:frameCost>.021?.75:1}
  if(!document.hidden&&ts>=scoreAt){updateScore();scoreAt=ts+125}
  audioStep();
  if(!document.hidden){
    if(!churchEntrance.hidden&&ts>=churchEntranceUntil)churchEntrance.hidden=true;
    clock+=dt;
    if(timeToast>0){timeToast-=dt;if(timeToast<=0)visible('toast',false)}
    if(transition>0){
      const before=transition;
      // The frame after a new place appears is a long one: stay dark for it, then open evenly.
      if(darkSteps.length)darkSteps.shift()();
      else if(veilHeld)veilHeld=false;else transition=Math.max(0,transition-dt);
      if(before>.16&&transition<=.16&&transitionAction){
        const cb=transitionAction;transitionAction=null;transition=.16;veilHeld=true;cb();
      }else if(transitionAction)raiseRoom();
      veil.style.opacity=String(1-Math.abs(transition-.16)/.16)
    }
    if(mode==='film'){
      $('caption').classList.remove('in-world');elapsed+=dt;
      const cut=renderIntro(gl,elapsed,village);
      if(cut.shot!==lastShot){updateCaption(cut.speaker,cut.text,cut.reference);
        if(cut.shot===1)sound('horn');if(cut.shot===2)sound('scribe');if(cut.shot===3)sound('letter');lastShot=cut.shot}
      if(elapsed>=introLength)endFilm()
    }else if(mode==='arrival'){
      stepVillageArrival(dt);redraw(dt);
    }else if(mode==='third-bell'){
      elapsed+=dt;const shot=elapsed<2.5?0:elapsed<4.6?1:2;
      if(lastShot!==shot){if(shot===1)sound('horn');if(shot===2)sound('fall');lastShot=shot}
      $('captionText').textContent=renderThirdBell(gl,elapsed,reducedMotion.matches);
      if(elapsed>=bellLength)finishBell();
    }else if(mode==='ending'){
      elapsed+=dt;const cut=renderEnding(gl,elapsed,endingPilgrim);
      updateCaption(cut.speaker,cut.text,cut.reference);
      if(elapsed>=endingLength)endEpilogue()
    }else if(mode==='world'){
      if(captionEnd>0){captionEnd-=dt;if(captionEnd<=0)advanceCaption()}
      const gameDt=(lootSlow>0?dt*.3:dt)*moments.pace(clock,reducedMotion.matches);lootSlow=Math.max(0,lootSlow-dt);logic(gameDt,frameTime);if(mode==='world'){redraw(dt);lastHud-=dt;if(lastHud<=0){updateHUD();lastHud=.13}}
      if(mode==='world'&&sim){readCommands();updateRhythm()}
    }
  }
  updateDamageFeedback(frameTime);
  requestAnimationFrame(loop)
}
$('titleMusic').onclick=toggleMusic;
$('dailyBells').onclick=()=>bellMenu();
$('quickGallery').onclick=()=>legendGallery(startTitle);
$('quickLab').onclick=()=>{
  setAudio();requestLandscape(true);
  prepareIconArt('skill-motifs');
  guestLab=true;s=newGame();ensureGear(s);
  labSetup=null;labOpen();
};
$('newGame').onclick=()=>selectSlot(true);$('continueGame').onclick=()=>selectSlot(false);
$('guide').onclick=()=>guide(startTitle);$('settings').onclick=()=>settings();
$('fullscreen').onclick=()=>requestLandscape(true);$('skip').onclick=skipStory;$('panelBack').onclick=()=>{
  if(mode!=='panel'||!back)return;
  unlockSound();sound('interact');back();
};
function mountToggle(){
  if(mode!=='world'||transitionAction||bossShot||pendingPickup||!sim?.locked||!sim.activateMount())return false;
  if(!practice){rememberCombatResources();save()}
  updateHUD();
  return true;
}
function cueButton(button,state){
  replayClass(button,state);
}
function cast(i){
  if(world?.interior)return false;
  if(mode!=='world'||bossShot||transitionAction||!sim||pendingPickup)return false;
  sim.move(...inputVector());
  if(sim.useSkill(i)){updateHUD();return true}
  const usable=hero.mounted||artUnlocked(world.practiceDrill?hero:r(),i);
  if(usable&&Math.floor(sim.hud().castMana)<skillCost(hero,i))sound('noMana');
  if(usable)cueButton($('skill'+(i+1)),'denied');
  return false;
}
function potion(){
  if(world?.bellStage){
    if(mode!=='world'||transitionAction||!sim?.ringBell())return false;
    ringFairBell(bells.clears.length%3);updateHUD();return true;
  }
  if(world?.interior)return false;
  if(mode!=='world'||practice||!sim||bossShot||transitionAction)return false;
  const id=consumeQuickPotion(s,hero.hp,sim.locked,sim.hud().potionCooldown>0);
  if(!id)return false;
  if(id==='heal')hero.hp=r().hp;
  sim.onPotion(id);save();updateHUD();sound('gift');
  return true;
}
function largeMap(){
  if(mode!=='world'||!sim||transitionAction)return;
  showAreaMap();
}
// A return from the church atlas is already in panel mode. Repaint the
// village page without briefly restarting the controls underneath it.
function showAreaMap(){
  if(world.interior){
    panel(pilgrimName(s)+'의 집','나의 쉼터','침대는 서쪽에, 직물대는 동쪽에 있습니다. 북쪽 등잔에서 기록을 읽고 남쪽 문에서 마을로 나갈 수 있습니다.',returnWorld,'hearth');
    homeMemories($('panelBody'),s);
    postActions();
    action('집 꾸미기',decorateHome);
    return;
  }
  const inVillage=place==='village',route=inVillage?villageBridgePath():null;
  const location=world.court?.name;
  panel(location||'지도',inVillage?'마을의 길':churchNames[world.lab?world.church:r().church]||'수련장','',returnWorld,'atlas',inVillage?null:'atlas');
  const map=document.createElement('canvas');map.width=420;map.height=225;
  map.className=inVillage?'atlas-chart village-atlas-chart':'atlas-chart';
  if(inVillage){map.setAttribute('role','img');map.setAttribute('aria-label','마을 지도')}
  $('panelBody').append(map);
  const actors=sim.locked?sim.actors:null;
  paintMap(map,practice?null:r(),world,hero,undefined,inVillage?{destination:villageMapTarget(),villagePath:route}:{actors});
  const legend=document.createElement('p');legend.className='map-legend';
  legend.textContent=inVillage?'하늘색 화살표 · 내 위치'+(route?.length>1?'　금빛 길 · '+destinationName(villageMapTarget()):''):'화살표 · 내 위치';
  if(actors)legend.textContent+='　 붉은 점 · 적　 금빛 왕관 · 보스　 마름모 · 함정';
  if(place==='church'&&!practice&&r().map){
    legend.textContent+='　 ? 미탐험　 금빛 길 · '+(bossSealStatus(s).locked?'수호자 방면':'성소 방면')+'　 민트색 길 · 시설';
  }
  $('panelBody').append(legend);
  if(inVillage){
    legend.textContent+='　목적지를 누르면 길만 표시됩니다.';
    if(r().phase!=='complete')action('일곱 교회 지도',()=>churchGuide(showAreaMap),'secondary');
    postActions();
    townSelector($('panelBody'),world,townRoute,key=>{
      townRoute=key;villageTrail=null;doorGrace=Math.max(doorGrace,.36);returnWorld();sound('interact');
      toast(key?'금빛 길을 따라 '+destinations[key]+'까지 가세요.':'목적지 안내를 마쳤습니다.',2.1);
    });
  }
  if(place==='church'&&!practice&&r().map){
    const atlas=r().map,nav=document.createElement('div'),note=document.createElement('p');
    nav.className='atlas-routes';note.className='atlas-route-note';note.setAttribute('role','status');
    const buttons=[];
    function refresh(){
      for(const button of buttons)button.setAttribute('aria-pressed',String(atlas.routeService===button.dataset.service));
      const route=pathToService(atlas,atlas.routeService);
      note.textContent=route?rooms[atlas.routeService]+'까지 문 '+(route.path.length-1)+'개 · 지나온 길로 안내합니다':
        '열린 문을 걸어서 통과하세요. 시설을 고르면 길을 표시합니다.';
      paintMap(map,r(),world,hero,undefined,{actors});
    }
    for(const [kind,label] of [['rest','휴식처'],['shop','교역소'],['workshop','공방']]){
      const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.dataset.service=kind;
      const route=pathToService(atlas,kind);btn.disabled=!route||route.path.length===1;
      const found=atlas.rooms.find(room=>room.kind===kind&&room.cleared);
      if(!found)btn.textContent+=' · 미발견';
      else if(!route)btn.textContent+=' · 이용 완료';
      else if(route.path.length===1)btn.textContent+=' · 현재';
      btn.onclick=()=>{if(atlas.routeService===kind)delete atlas.routeService;else atlas.routeService=kind;save();refresh();setupSigns()};
      nav.append(btn);buttons.push(btn);
    }
    const toolbar=document.createElement('div');toolbar.className='atlas-route-toolbar';
    toolbar.append(nav,note);map.before(toolbar);refresh();
  }
}
function inputPoint(event){return scenePoint(game.getBoundingClientRect(),event.clientX,event.clientY,screenShape.matches)}
function beginStick(event){
  joyAnchor=inputPoint(event);
  const base=$('joystick');
  base.style.setProperty('--stick-x',joyAnchor.x+'px');
  base.style.setProperty('--stick-y',joyAnchor.y+'px');
  base.hidden=false;
  joyWidth=base.offsetWidth;
}
function moveStick(event){
  if(!joyAnchor)return;
  const point=inputPoint(event),reach=Math.max(1,joyWidth*.39*100/feel.sensitivity);
  // A floating base trails a thumb that overshoots the ring, so reversing
  // direction answers at once instead of first travelling back to the anchor.
  if(followStick(joyAnchor,point,reach)){
    const base=$('joystick');
    base.style.setProperty('--stick-x',joyAnchor.x+'px');
    base.style.setProperty('--stick-y',joyAnchor.y+'px');
  }
  joy=stickMotion(joyAnchor,point,reach);
  const dial=$('joystick').style;
  dial.setProperty('--bearing',Math.atan2(joy[1],joy[0])+'rad');
  dial.setProperty('--pull',String(Math.min(1,Math.hypot(...joy))));
  const [x,y]=joy.map(component=>component*joyWidth*.29);
  $('stick').style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`;
}
function press(which,owner){
  if(!worldInput())return false;
  sim.move(...inputVector());
  if(which==='attack'){
    if(attackOwner!==null)return false;
    attackOwner=owner;
    interactionPress=contextualAction();
    if(interactionPress)performInteraction(interactionPress);
    else if(world.interior){decorateHome();return true}
    else if(!sim.attackDown()){attackOwner=null;return false}
    lastHud=0;
  }else if(which==='mobility'){
    if(mobilityOwner!==null)return false;
    mobilityOwner=owner;
    const dash=sim.mobilityDown();
    if(dash===false){mobilityOwner=null;return false}
    if(dash===true||dash==='queued')impact.interrupt();
    updateHUD();
  }
  return true;
}
function release(which,owner,completed=true){
  if(which==='attack'){
    if(attackOwner!==owner)return;
    attackOwner=null;
    const object=interactionPress;
    interactionPress=null;
    if(!completed){
      passageCharge=null;
      sim?.cancelAttack();
    }else if(passageCharge)passageCharge.released=true;
    else if(sim&&mode==='world'&&!object){
      sim.move(...inputVector());lastHud=0;return sim.attackUp();
    }
  }else if(mobilityOwner===owner){
    mobilityOwner=null;
    if(sim&&mode==='world'){sim.move(...inputVector());sim.mobilityUp(completed)}
  }
}
const worldInput=()=>mode==='world'&&!!sim&&!bossShot&&!transition&&!pendingPickup;
function controlPress(id,activate,event){
  unlockSound();
  const accepted=activate();
  if(accepted)controlFeedback(id,{haptic:event?.pointerType==='touch'||event?.pointerType==='pen'});
  return accepted;
}
bindPointerControl($('joystickZone'),held,{
  enabled:worldInput,start:event=>{unlockSound();beginStick(event)},move:moveStick,end:resetStick
});
for(const id of ['attack','mobility']){
  bindPointerControl($(id),held,{
    enabled:worldInput,start:event=>controlPress(id,()=>press(id,event.pointerId),event),
    end:(event,completed)=>release(id,event.pointerId,completed)
  });
  $(id).onclick=event=>{if(event.detail===0&&!held.has(id)&&worldInput()&&controlPress(id,()=>press(id,id)))release(id,id)};
}
// A thumb that misses a button by a few pixels, in the gaps of the right
// hand cluster, still presses the closest one instead of vanishing.
game.addEventListener('pointerdown',event=>{
  if(!worldInput()||(event.pointerType!=='touch'&&event.pointerType!=='pen'))return;
  const target=event.target;
  if(target.closest?.('button,#joystickZone,#panel,#title'))return;
  if(!target.closest?.('#controls')&&target.id!=='gameCanvas')return;
  if(pressNearestControl(event,28)&&event.cancelable)event.preventDefault();
},{capture:true,passive:false});
const churchAtlas=document.createElement('button');
churchAtlas.id='churchAtlas';churchAtlas.type='button';churchAtlas.hidden=true;
churchAtlas.setAttribute('aria-label','일곱 교회 지도');
churchAtlas.append(insignia('route'),'교회 지도');
$('mapMini').after(churchAtlas);
const hudActions={mapMini:largeMap,churchAtlas:churchGuide,bag:inventory,pause};
for(const [id,activate] of Object.entries(hudActions)){
  const control=$(id);
  const open=()=>{if(worldInput()){unlockSound();activate()}};
  bindPointerControl(control,held,{
    enabled:worldInput,
    start:event=>{if(event.pointerType==='touch'||event.pointerType==='pen')tapPulse()},
    end:(event,completed)=>{
      if(!completed)return;
      const box=control.getBoundingClientRect(),{clientX:x,clientY:y}=event;
      if(x>=box.left-6&&x<=box.right+6&&y>=box.top-6&&y<=box.bottom+6)open();
    }
  });
  control.onclick=event=>{if(event.detail===0&&!held.has(id))open()};
}
// A summoner's first skill button: a tap turns to the next creature, a hold calls it.
let summonHeld=false;
function skillOnePress(){
  if(world?.interior)return false;
  if(mode==='world'&&sim&&!bossShot&&!transitionAction&&!pendingPickup&&sim.summonHoldable?.()){
    summonHeld=sim.summonPress();
    return summonHeld;
  }
  return cast(0);
}
function skillOneRelease(){
  if(!summonHeld)return;
  summonHeld=false;
  const next=sim?.summonRelease();
  if(next&&practice){lastHud=0;updateHUD();sound('interact');return}
  if(next&&equipTechnique(r(),0,next)){save();lastHud=0;updateHUD();sound('interact')}
}
const tapActions={skill1:skillOnePress,skill2:()=>cast(1),skill3:()=>cast(2),mount:mountToggle,potion,pickup:pickupNearby};
for(const [id,activate] of Object.entries(tapActions)){
  const button=$(id);
  bindPointerControl(button,held,{
    enabled:worldInput,
    // Skills, flasks and the mount answer the moment a thumb lands; a rolled thumb no longer loses the press.
    start:event=>controlPress(id,activate,event),
    end:id==='skill1'?(_event,completed)=>{if(!completed)sim?.cancelSummon();skillOneRelease()}:undefined
  });
  // Keyboard and assistive activation use click. Each touch, including a secondary one, uses its own pointer.
  button.onclick=event=>{if(event.detail===0&&!held.has(id)&&!button.disabled&&worldInput())controlPress(id,activate)};
}
const attackKey=code=>code==='Space'||code==='KeyJ';
document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&['film','arrival','ending','third-bell'].includes(mode)){e.preventDefault();skipStory();return}
  if(e.repeat&&e.code==='Escape')return;
  if(mode==='panel'&&e.code==='Escape'&&back){e.preventDefault();if(!e.repeat)back();return}
  if(mode==='panel'&&back===returnWorld&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      !e.target.closest?.('input,textarea,select,[contenteditable=true]')){
    const tone=$('panel').dataset.tone;
    if((e.code==='KeyI'&&['inventory','loadout'].includes(tone))||(e.code==='KeyM'&&['atlas','travel','hearth'].includes(tone))){
      e.preventDefault();back();return;
    }
  }
  if(mode==='panel'&&!e.repeat&&['Enter','Space'].includes(e.code)&&!e.target.closest?.('button,input,textarea,select,a')){
    const advance=dialogueTapAction();
    if(advance){e.preventDefault();advance.click();return}
  }
  if(mode!=='world')return;
  if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&catTag.key(e.code)){e.preventDefault();return}
  if(e.code==='Space'&&e.target.closest?.('button')&&e.target.closest?.('#panel,#title,.navigation,.cat-greeting'))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyK','KeyB','KeyE','Escape','ShiftLeft'].includes(e.code))e.preventDefault();
  if(keys.has(e.code)||e.repeat)return;
  keys.add(e.code);
  if(attackKey(e.code)&&press('attack',e.code))$('attack').classList.add('pressed');
  if((e.code==='ShiftLeft'||e.code==='KeyK')&&press('mobility',e.code))$('mobility').classList.add('pressed');
  if(e.code==='KeyE')pickupNearby();if(e.code==='KeyU')skillOnePress();if(e.code==='KeyL')cast(1);if(e.code==='KeyO'&&hasSpells(hero)&&!hero.mounted)cast(2);if(e.code==='KeyQ')potion();
  if(e.code==='KeyB')mountToggle();if(e.code==='KeyI')inventory();if(e.code==='KeyM')largeMap();if(e.code==='KeyF')wearFinds();if(e.code==='KeyC')openMastery();
  if(e.code==='Escape')pause()
});
document.addEventListener('keyup',e=>{
  if(!keys.delete(e.code))return;
  if(attackKey(e.code)&&attackOwner===e.code){$('attack').classList.remove('pressed');release('attack',e.code)}
  if(mobilityOwner===e.code){$('mobility').classList.remove('pressed');release('mobility',e.code)}
  if(e.code==='KeyU')skillOneRelease();
});
window.addEventListener('blur',()=>{if(mode==='world')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='world')pause()});
// Keep menu activation, keyboard focus and scrolling native. Only the held appearance is delegated.
let menuPress=null;
const worldPresses=new Set();
const worldReleases=new Map();
function clearMenuPress(){
  menuPress?.button.classList.remove('pressed');
  menuPress=null;
}
game.addEventListener('pointerdown',event=>{
  const control=event.target.closest?.('#controls,#mapMini,#churchAtlas,#bag,#pause');
  if(control)worldPresses.add(event.pointerId);
  worldReleases.delete(event.pointerId);
  const button=event.target.closest?.('button:enabled');
  if(!button||control)return;
  if(event.pointerType==='touch')tapPulse();
  if(!event.isPrimary||event.button!==0||!['touch','pen'].includes(event.pointerType))return;
  clearMenuPress();
  menuPress={button,id:event.pointerId,x:event.clientX,y:event.clientY};
  button.classList.add('pressed');
},{capture:true,passive:true});
game.addEventListener('click',event=>{
  // A world action can hide the pressed control before the browser sends its click.
  if(!event.detail||!event.target.closest?.('#panel'))return;
  const now=performance.now();
  for(const [id,release] of worldReleases){
    if(now>release.until){worldReleases.delete(id);continue}
    const matches=typeof event.pointerId==='number'&&event.pointerId>=0?event.pointerId===id:
      Math.hypot(event.clientX-release.x,event.clientY-release.y)<=14;
    if(!matches)continue;
    worldReleases.delete(id);
    event.preventDefault();
    event.stopImmediatePropagation();
    break;
  }
},{capture:true});
window.addEventListener('pointermove',event=>{
  if(menuPress?.id===event.pointerId&&Math.hypot(event.clientX-menuPress.x,event.clientY-menuPress.y)>8)clearMenuPress();
},{capture:true,passive:true});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(type,event=>{
    if(menuPress?.id===event.pointerId&&(type!=='lostpointercapture'||event.target===menuPress.button))clearMenuPress();
    if(type==='lostpointercapture'||!worldPresses.delete(event.pointerId)||type!=='pointerup')return;
    const now=performance.now();
    for(const [id,release] of worldReleases)if(now>release.until)worldReleases.delete(id);
    worldReleases.set(event.pointerId,{x:event.clientX,y:event.clientY,until:now+400});
  },{capture:true,passive:true});
}
game.addEventListener('scroll',clearMenuPress,{capture:true,passive:true});
function clearPressFeedback(){clearMenuPress();worldPresses.clear();worldReleases.clear()}
window.addEventListener('blur',clearPressFeedback);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearPressFeedback();vitals.reset();damageFlash=0}});
screenShape.addEventListener('change',resetInput);
$('gameCanvas').addEventListener('webglcontextlost',e=>{e.preventDefault();if(s)save();panel('WEBGL','그래픽 연결이 끊겼습니다','마지막 완료한 방에 기록이 남아 있습니다.');action('다시 열기',()=>location.reload())});
setVolumes({effects:effectVolume,music:musicVolume});enableSound(enabled);enableMusic(musicEnabled);setHaptics(hapticsEnabled);
warmInitialPortraits();
const previousSlots=(location.hostname==='tubix7-netizen.github.io'&&location.pathname.startsWith('/overcome/')||globalThis.WAO_SFX)
  ?importPreviousSlots(normalizeState):0;
startTitle();requestAnimationFrame(loop);
if(previousSlots)toast('이전 순례 기록 '+previousSlots+'개를 복사했습니다. 원본은 그대로 남습니다.',4.5);
titleScene($('title'));
