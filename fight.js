import {createStrikeMarker} from './strike-data.js';
import {songAnswer} from './songs.js';
import {createFling,flight,hopHeight} from './fling.js';
import {createCombatWeave} from './weave-fight.js';
import {weaveEffects} from './weave.js';
import {finishers,fusionFor} from './weave-paths.js';
import {lordScale,roadAnswer,churchPressure,enemyGuard} from './church-balance.js';
import {shotHeight} from './fx-shape.js';
import {stepEnemyPose} from './enemy-motion.js';
import {enemyBarHeight} from './enemy-labels.js';
import {trainingRank,artPaths,maxSaddleRank,inscriptionPower,hasPair,bladeFront,awakeningFruits,inscriptionSlot,
  artUnlocked,elementalTraining,firstElementEffects,secondElementEffects,utilityRadius,arrowPierce,arrowBranches,sideShots,swordArtPierce} from './arts.js';
import {hasSpells} from './spellbook.js';
import {initializeBody, impulse, integrateBody, resolveContacts, slide} from './physics.js';
import {scoutRecovery,lifeStealPerSecond,lifeStealReserve,bladeReach,cadenceRadius,fullChargeSeconds,skillCooldownSeconds,wardRecovery,wardSeconds} from './gear-builds.js';
import {createReactions} from './reactions.js';
import {bossScore,bossSequence,bossShapes,bossSealPoints,bossTell,movingBossShape} from './boss-moves.js';
import {createWrath,wrathBook,inWrath} from './boss-wrath.js';
import {encounterBattle,falseIncarnationScene,isFifthChurch,ordealEncounterId} from './encounters.js';
import {applyBattlePotion} from './battle-potions.js';
import {potions} from './potions.js';
import {combatLoadout,horseLoadout,hopeHealth,maxMana,mountDuration,skillCost} from './combat-builds.js';
import {majorGraceRank,graceLink} from './major-graces.js';
import {churchPowers} from './church-powers.js';
import {createTreePowers} from './tree-powers.js';
import {createMasteryPowers} from './mastery-powers.js';
import {createGatePowers} from './gate-powers.js';
import {createLadderPowers} from './ladder-powers.js';
import {createGearPowers,createLanternPowers} from './gear-powers.js';
import {fieldEnemies,fieldWaves,eliteRotation} from './field-enemies.js';
import {midBosses,midBossFor} from './mid-bosses.js';
import {antipasEvacuation,antipasEvacuationGoal,antipasTrialStages,antipasWaveMessage,createAntipasRescue} from './pergamum-trial.js';
import {selectedTechnique,techniqueOwned} from './techniques.js';
import {techniqueTrainingEffects} from './technique-training.js';
import {selectedTechniqueForm,techniqueFormRefinementRank} from './technique-forms.js';
import {utilityMechanicRank} from './utility-mechanics.js';
import {createSkillKit} from './skill-kit.js';
import {wingSpread} from './skill-balance.js';
import {summonFor,summonCap,summonCapacity,summonCost,summonLoad,summonPower,summonHealth,summonOrder,summonForm,summonExchange} from './summons.js';
import {heldInSlot,heldAugments,augmentRank} from './augments.js';
import {mountCooldown} from './combat-builds.js';
import {trainingLesson} from './legacy-training.js';

// Movement, melee arcs, projectile collisions and enemy navigation all use world X/Z.
const TAU = Math.PI * 2;
const GOLD = '#ffdc8f', TEAL = '#9ce8e5', RED = '#f08e79', VIOLET = '#bc9cff', FIRE = '#ff9e60';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const scriptureRate = value => Number.isFinite(value) ? clamp(value,0,1) : 0;
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const facing = (a,b) => Math.atan2(b.x-a.x,b.z-a.z);
const delta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Visual routing only. A projectile, ally or item can land long after a
// different weapon action has begun. Prefer its own contact information.
function impactFor(kind,move,style,weapon){
  if(kind==='deflect'||style==='counter')return 'counter';
  if(kind==='companion')return 'slash';
  if(kind==='fire'||kind==='shock')return kind;
  const shot=move?.shot;
  const explicit=move?.impactForm||shot?.impactForm;
  if(explicit)return explicit;
  if(move?.blade)return move.blade.weapon==='greatsword'?'cleave':'slash';
  if(shot?.familiar||move?.familiarArt)return move.impactStyle||'familiar';
  if(shot?.type==='arrow')return 'pierce';
  if(shot?.type==='crescent')return shot.art==='greatsword'?'cleave':'slash';
  if(shot?.iceShard)return 'frost';
  if(shot?.water)return 'water';
  if(shot?.spiritBlade)return 'spirit';
  if(move?.kit?.startsWith('spell-')){
    // Each pulse of a trine carries the spell it came from.
    if(move.impactVariant==='water'||move.impactVariant==='light')return move.impactVariant;
    return style;
  }
  if(shot?.gearEffect||move?.gearEffect||move?.slotPower){
    if(move?.element)return move.element;
    if(move?.slotPower==='armor')return 'frost';
    return shot||move?.slotPower?'light':'force';
  }
  if(style==='slash'&&weapon==='greatsword'&&(move?.swordArt||move?.kit&&!move.aug))return 'cleave';
  if(move?.kit==='furnace')return 'fire';
  if(move?.kit==='healing-lantern')return 'light';
  return style;
}
const impactDuration=(form,weight)=>form==='pierce'?.24+.06*weight:.32+.11*weight;
const strikeScale=[.59,.78,1.20,1.85];
const scalesBoltRange=13;
const volleyFalloff=[1,.52,.28];
const swordCombo=[{wind:.066,duration:.286},{wind:.078,duration:.306},{wind:.158,duration:.537,recovery:.35,bladeDuration:.215}];
const greatswordCombo=[{wind:.089,duration:.343},{wind:.108,duration:.382},{wind:.192,duration:.622,recovery:.41,bladeDuration:.272}];
const quickStrikePhase=.055;
const bladeHead=(blade,time)=>bladeFront((time-blade.contactStart)/blade.duration);
const comboLengths={sword:3,greatsword:3,wand:2,bow:1,scales:4};
const chargeStrikes={sword:3,greatsword:3,wand:2};
const autoChainDelay=.14;
const inputBufferLimit=2;
// Distance from a circular body to the nearest point of the swept sector.
export function bladeTouches(swing,enemy){
  const radius=enemy.hurtRadius??enemy.radius;
  const distance=dist(swing,enemy),offset=Math.abs(delta(facing(swing,enemy),swing.angle));
  if(offset<=swing.halfAngle)return distance<=swing.radius+radius;
  const edge=offset-swing.halfAngle;
  const along=clamp(distance*Math.cos(edge),0,swing.radius);
  return Math.hypot(distance*Math.cos(edge)-along,distance*Math.sin(edge))<=radius;
}
// Pick the first ray touching the body. For a graze, the ordinary tangent
// falls beyond the tip, so use the tip/body intersection instead.
function contactPoint(e,angle,sector,visual,shot,form,direct){
  const r=e.hurtRadius??e.radius;
  const d=sector?dist(sector,e):0;
  if(d>r){
    const reach=sector.radius,dir=visual.direction||1;
    const half=sector.halfAngle??sector.sweep*.5;
    const span=d*d-r*r<=reach*reach?Math.asin(r/d):
      Math.acos(clamp((d*d+reach*reach-r*r)/(2*d*reach),-1,1));
    const edgeAngle=sector.angle+clamp(delta(angle,sector.angle)-dir*span,-half,half);
    const cross=d*Math.sin(angle-edgeAngle);
    const along=clamp(d*Math.cos(angle-edgeAngle)-Math.sqrt(Math.max(0,r*r-cross*cross)),0,reach);
    return {edgeAngle,edgeX:sector.x+Math.sin(edgeAngle)*along,edgeZ:sector.z+Math.cos(edgeAngle)*along};
  }
  // A moving projectile's collision circle touches the body before its
  // centre enters. Save the shared contact, not the end of the time step.
  if(shot?.id!=null&&dist(shot,e)>1e-6)angle=facing(shot,e);
  const directional=shot||visual||form==='pierce'||form==='slash'||form==='cleave'||form==='familiar';
  const depth=direct&&directional?r:0;
  return {edgeX:e.x-Math.sin(angle)*depth,edgeZ:e.z-Math.cos(angle)*depth};
}
// Copy the incoming leg now. A pierce or bank can change this very shot
// again before the renderer sees the first contact.
function shotSnapshot(p){
  return {shotId:p.id,shotX:p.x,shotZ:p.z,shotY:shotHeight(p),shotSpeed:p.speed,shotEnd:true,
    shotFromX:p.fromX,shotFromY:p.fromY,shotFromZ:p.fromZ,shotType:p.type,shotColor:p.color};
}
const tier = age => age >= 1.12 ? 3 : age >= 0.72 ? 2 : age >= 0.32 ? 1 : 0;
const names = { nicolas:'니골라당의 그림자', balak:'발락', balaam:'발람', warden:'파수꾼' };
Object.assign(names, {congregation:'참소의 그림자', jezebel:'여자 이세벨', old_self:'옛 사람', harlot:'큰 음녀',ten_kings:'열 뿔의 왕',eighth_king:'여덟째 왕',fallen_angel:'범죄한 천사',dragon:'큰 붉은 용',serpent:'옛 뱀',sin:'죄의 근원'});
names.false_sin = falseIncarnationScene.speaker;
const leaders = new Set(Object.keys(names).filter(role => role !== 'warden'));
const bossRooms = {
  ephesus:[['nicolas','seer']], pergamum:[['balak','balaam']], smyrna:[['congregation','shade','shade']],
  thyatira:[['jezebel','seer']], sardis:[['warden','seer']],
  philadelphia:[['warden','seer']],
  laodicea:[['warden','shade']],
  inner:[['old_self']], babylon:[['harlot'],Array(5).fill('ten_kings'),Array(5).fill('ten_kings'),['eighth_king']],
  spirit:[Array(4).fill('fallen_angel'),['dragon'],['serpent']]
};
const trialNames={sardis:'잠든 파수꾼',philadelphia:'문턱의 시험',laodicea:'미지근함의 그림자'};

const retinues={
  ephesus:['재의 등불','길 잃은 불씨','rain','swing','#e2ac76'],
  smyrna:['사슬 간수','사슬 파편','rush','bolt','#92bdd0'],
  pergamum:['쓴 샘의 파수꾼','샘의 메아리','fan','rain','#94bc90'],
  thyatira:['가마지기','풀무 불씨','rain','rush','#d99a85'],
  sardis:['졸던 감시자','한밤의 종','swing','fan','#a4acc8'],
  philadelphia:['문지기','열쇠 그림자','bolt','rush','#d8c38e'],
  laodicea:['잿빛 상인','식어 가는 숯','fan','swing','#aca3bf']
};
const traitNames={swift:'날랜',plated:'갑옷',split:'분열',thorns:'가시',burning:'불타는',ward:'방어막',bond:'결속',venom:'독 웅덩이',blink:'순간이동'};
const trait=(e,id)=>e.traits?.includes(id);
const wrathColor='#ff7048';
const wrathMoves={
  shade:{pattern:'rush',reach:3.85}, seer:{pattern:'fan',reach:7.4},
  warden:{pattern:'rain',reach:5.2}, wisp:{pattern:'bolt',reach:3.6}
};
const bossBalance={
  normal:{endurance:1.65,lateEndurance:0,damage:1.13,pace:1},
  hard:{endurance:1.78,lateEndurance:.04,damage:1.18,pace:.94},
  truth:{endurance:1.84,lateEndurance:.06,damage:1.23,pace:.88}
};
const heavyFieldMoves=new Set(['rain','rush','fan','circle']);
const stats = {
  // health, walk speed, damage, attack reach, telegraph time, recovery
  shade: [38, 1.95, 6, 1.68, .64, .96],
  wisp: [8, 1.92, 2.5, 1.08, .69, 1.45],
  seer: [31, 1.45, 6, 7.4, .87, 1.44],
  warden: [95, 1.72, 9, 2.65, .91, 1.18],
  nicolas: [1440, 2.19, 9, 3.05, .76, 1.22],
  balak: [1020, 2.04, 9, 2.34, .79, 1.33],
  balaam: [880, 1.48, 7, 8.5, .94, 1.68]
};
const bossWardenHp=800;
Object.assign(stats,{
  congregation:[1120,1.7,8,5.8,.87,1.55],jezebel:[1500,1.9,8,7.3,.88,1.58],
  old_self:[1380,2.65,9,3,.69,.94], harlot:[1220,1.66,8,7,.93,1.7],
  ten_kings:[270,1.85,5,2,.87,1.67],eighth_king:[1500,2.15,10,4.4,.81,1.4],
  fallen_angel:[410,1.66,6,6.5,.95,1.9],dragon:[1600,1.7,11,7,.98,1.67],
  serpent:[1390,2.55,10,4,.77,1.36],sin:[1700,2.05,12,7.6,.92,1.55],
  false_sin:[220,1.50,4,5.6,1.12,1.9]
});
function wavesFor(kind, church, rank,difficulty,cycle=0) {
  if(kind==='safe') return [];
  if(kind==='boss'){const plan=bossRooms[church]||bossRooms.ephesus; return church==='spirit'&&difficulty==='truth' ? [...plan,['sin']] : plan}
  if(kind==='mid'||kind==='elite')return [[midBossFor(church,kind)]];
  const opening=church==='pergamum'?['seer','shade','seer']:['shade','seer','shade'];
  const closing=kind==='mid'||kind==='elite'?['warden','shade','seer','shade']:['shade','seer','shade','seer'];
  if(difficulty!=='normal')opening.push('shade');
  if(rank>=2||difficulty!=='normal')closing.push('shade');
  if(difficulty==='truth')closing.push('warden');
  for(let i=0;i<Math.min(4,Math.floor(cycle/2));i++)(i%2?opening:closing).push(i%3===2?'warden':i%2?'seer':'shade');
  const flock=count=>Array(count).fill('wisp');
  return [[...opening,...flock(6)],['shade','seer',...flock(7)], [...closing,...flock(8)]];

}

// A rung is one short, dense fight. Later rungs add foes before waves.
function climbWaves(waves,climb){
  const plans=waves.slice(climb.kind==='normal'?-2:0).map(plan=>{
    const roles=climb.kind==='normal'?plan.filter(role=>role!=='publican'):[...plan];
    if(climb.kind==='normal')roles.length=Math.min(roles.length,6+Math.floor(climb.rung/4));
    for(let i=0;i<climb.extra;i++)roles.push(['shade','wisp','shade','seer'][i%4]);
    return roles;
  });
  if(climb.kind==='normal'&&climb.rung%5===4)plans.at(-1).champion=true;
  return plans;
}

export function createFight({hero,room,rank=0,church='ephesus',kind='safe',training=false,region,difficulty='normal',
  clearedChurches=[],wrath=false,controls={},onEncounter,onWin,onLose,onHit,onKill,onRevive,onCue}) {
  const area=region||church;
  const trial=kind==='antipasTrial';
  const ordeal=kind==='ordeal'?encounterBattle({id:ordealEncounterId,committed:room.ordeal}):null;
  const rescue=trial?createAntipasRescue(room):null;
  // Repeat journeys: every clear (cycle) brings sturdier, faster and more numerous foes.
  // 야곱의 사다리: the court itself says how strong its foes are.
  const climb=training?room.ladder:null;
  const cycle=climb?climb.cycle:training||room.lab?0:clamp(Math.floor(Number(hero.cycle)||0),0,20);
  const cycleHealth=(1+.15*cycle)*(climb?.health??1),cycleDamage=(1+.07*cycle)*(climb?.damage??1),cyclePace=1-.022*Math.min(12,cycle);
  const regional=trial?antipasTrialStages.map(stage=>stage.foes):kind==='ordeal'?ordeal?.waves??[]:fieldWaves(room,area,kind,rank,difficulty,wrath,cycle);
  // 실험실: an endless parade of sturdy foes to try skills on.
  const meter=training&&room.lab?room.labMeter:null;
  const lesson=training||room.lab||room.practiceDrill||room.bellStage?null:trainingLesson(hero.legacyTraining);
  let lessonReady=0,lessonHint=null,tailwindUntil=0,stillSince=0;
  const labWaves=meter?[Array(meter.score.targets).fill('shade')]:room.lab?Array.from({length:40},(_,i)=>[['shade','seer','shade','wisp'],['warden','shade','shade'],['seer','seer','wisp','wisp','shade']][i%3]):null;
  const usualWaves=labWaves||training&&room.practiceDrill?labWaves||[['opening_archer'],['shade','shade'],['shade','seer']]:
    regional||wavesFor(kind,area,rank,difficulty,cycle);
  const fifthBoss=kind==='boss'&&!training&&!room.cleared&&isFifthChurch(area,clearedChurches);
  const bellStage=training?room.bellStage:null;
  const waves=bellStage?.waves||climb&&climbWaves(usualWaves,climb)||(fifthBoss?[...usualWaves,['false_sin']]:usualWaves);
  let incarnationPoint,antipas=null;
  const challenge=difficulty==='truth'?2.00:difficulty==='hard'?1.63:1.28;
  const innerPractice=area==='inner'&&difficulty==='normal';
  const bossRules=innerPractice?{endurance:1.12,lateEndurance:0,damage:.82,pace:1.18}:bossBalance[difficulty]||bossBalance.normal;
  const finalBattle=kind==='boss'&&['inner','babylon','spirit'].includes(area);
  const precisionFinal=difficulty==='truth'&&finalBattle;
  const blessingPower=difficulty==='hard'&&finalBattle?1+.04*clamp((hero.churchBlessingCount||0)-7,0,5):1;
  const frenzy=(room.omen==='frenzy'?1.22:1)*(climb?.haste||1);
  // Campaign heroes keep their equipment. Fixed-loadout bell runs get
  // a gentler curve, while the opening parry lesson and lab stay repeatable.
  const progress=clamp(rank/7,0,1);
  const drill=room.lab||room.practiceDrill||room.openingDrill&&rank===0;
  const fixedKit=Number.isFinite(bellStage?.meter);
  const pressure=drill?0:fixedKit?.25:1;
  // Late-game equipment can clear waves in a single hit. Add endurance
  // gradually so a pack can complete its first attack before it falls.
  const gearCurve=fixedKit?0:progress*progress;
  const fieldVitality=.35+1.05*progress+1.10*gearCurve;
  const bossVitality=.15+.57*progress+.78*gearCurve;
  const campaignRank=climb?rank:training||drill||room.bellStage?0:rank;
  const escalation=churchPressure(campaignRank);
  // Gear stays locked during combat. Use the same rounded % as the forge.
  const guardPercent=enemyGuard(campaignRank,hero.forgeLevels);
  const guardedScale=1-guardPercent/100;
  const heavyWarnings=(difficulty==='truth'?4:difficulty==='hard'?3:2)+Number(wrath)+Math.min(2,Math.floor(cycle/3));
  const allies=[], delayed=[],skillReady=hasSpells(hero)?[0,0,0]:[0,0],skillMarks=new Set();
  const bloom=id=>Array.isArray(hero.blooms)&&hero.blooms.includes(id);
  let loveReady=0,joyReady=0,lastDashAt=-9;
  const dashCapacity=()=>Math.max(1,hero.maxDashes||1)+(hero.wings?1:0);
  const dashRechargeSeconds=difficulty==='truth'?1.04:difficulty==='hard'?.96:.88;
  let ruptureSweep,ruptureAt=-9;
  let lastDeath={x:hero.x,z:hero.z}, dashCharges=dashCapacity(),dashRecharge=0;
  let summonCount=0,shieldReady=0,healingCredit=0,hoofReady=0,spiritEcho=null;
  // A single per-fighter reserve keeps one slow swing useful. Neither a
  // crowd, secondary projectiles nor a boss's huge HP pool multiply the cap.
  let stealSeconds=lifeStealReserve,stealTime=0;
  const echoThreadQueue=[];
  let lampbladeUntil=-1,dawnReady=0,coatReady=0,girdleReady=0,sandalsReady=0;
  const hasPattern=id=>hero.gearPatterns?.includes(id);
  const patternCooldown={};
  let chimeHits=0,weaveUntil=-1,dawnStep=-1;
  function triggerPattern(id,seconds){
    if(!hasPattern(id)||patternCooldown[id]>time)return false;
    patternCooldown[id]=time+seconds;
    return true;
  }

  const poison=[],enemies=[], effects=[], shots=[], echoes=[], fallen=[];
  const mechanics=createReactions(room,{effect,cue,hurt:reactionDamage});
  const bodies={fall:dropActor,wall:wallSlam,breakProp:ramProp};
  const seenBroken=new Set(room.brokenProps||[]);
  const fixedStep=1/60;
  let accumulator=0;
  let velocityX=0, velocityZ=0;
  let dx=0,dz=0,time=0,wave=-1,spawnIn=meter?0:.34,finishIn=null,locked=waves.length>0,dead=false;
  let activeBlade=null;
  const inputBuffer=[];
  // One short, expendable dodge request. A held sprint never repeats it.
  let pendingDash=null,steeringAt=-Infinity,steeringAngle=0;
  let aimed=null;
  let combo=0,comboExpiry=0,attackMotion=null,heldStrike=null,chargeStart=null,chargeBase=0,chargeTier=0;
  let autoChain=null,chargePrimedUntil=0;
  let attackRecovery=0;
  let heldRun=null,dashLeft=0,dashAngle=0,dashStrike=0,guard=.68,hitLeft=0,cinderAt=0;
  let deflectUntil=-1,wardImpactReady=0;
  let ironFollowThrough=null,stoneFollowThrough=null,pillarEmbers=null,featherTrace=null,anvilFault=null;
  let armedLink=null,linkReady=0;
  let dashOrigin=null,riftReady=0,reprisalReady=0,reprisalQueued=false,reprisalBeat=null;
  let evadeUntil=-1,evadeRewardUntil=-1,evadeCooldown=-1;
  let dawnReprisalUntil=-1;
  let swordDodgeForm=null,swordWardEdge=null;
  let manaHitReady=0,comboReadyUntil=-1,runeReadyUntil=-1,flowUtilityUntil=-1;
  let techniqueNote=null,secretNote=null;
  // A follow-up spends one of the two taps offered by the opener. It never
  // resets the slot cooldown or triggers another cast's mana or relic effects.
  let bladeChain=null;
  const bladeLinks={origin:['뒤집어 베기','일섬'], 'skyfall-leap':['솟구름','낙성 베기']};
  function activeBladeChain(){
    return bladeChain&&bladeChain.until>time&&!hero.mounted&&hero.weapon==='greatsword'&&
      (!bladeChain.opening||attackMotion?.openingChain===bladeChain)&&
      bladeChain.id===selectedTechnique(hero,0).id?bladeChain:null;
  }
  let bossName='',bossMax=0,nextId=1,hazardReady=0,sanctuary=null;
  const initial = { angle:0, phase:0, move:0, role:'hero', attack:0, hit:0, dash:0,
    windup:0, charge:0, weapon:'sword', wings:false, evolved:false, maxHp:100,
    attackBonus:0, items:[] };
  for(const [key,value] of Object.entries(initial)) if(hero[key]==null)hero[key]=value;
  hero.hp ??= hero.maxHp;
  const hasMount=()=>Boolean(hero.mountUnlocked&&horseLoadout(hero.weapon));
  const initialMana=hero.mana==null?maxMana(hero):Number(hero.mana);
  hero.mana=clamp(Number.isFinite(initialMana)?initialMana:maxMana(hero),0,maxMana(hero));
  hero.mountCharge=hasMount()?clamp(Number(hero.mountCharge)||0,0,100):0;
  hero.mountTime=hasMount()?clamp(Number(hero.mountTime)||0,0,mountDuration(hero)):0;
  hero.mounted=hero.mountTime>0;
  if(hero.mounted)hero.mountCharge=0;
  let finishReadyAt=0;
  const canFinishRide=()=>hero.mounted&&!dead&&locked&&time+1e-8>=finishReadyAt;
  hero.attack=hero.hit=hero.charge=hero.dash=hero.windup=hero.move=0;
  hero.dashBlend=hero.poseTurn=0;
  hero.travelX=hero.travelZ=hero.dashLand=hero.hitAngle=hero.hitWeight=0;
  hero.aegisUntil=0;hero.potionWardUntil=hero.draughtUntil=0;hero.utility=null;hero.combo=0;hero.strikeCharge=0;hero.bellDraw=0;hero.strikeDash=false;
  hero.skillPose=0;hero.attackFinisher=false;hero.turn=0;
  hero.bladeGuard=hero.bladeGuardWeight=hero.bladeGuardFrom=0;
  initializeBody(hero,1.16,.35);
  hero.y=0;
  const markStrike=createStrikeMarker(hero);
  // Foes answer the songs the pilgrim brought into this room.
  const heard=training?null:{pack:songAnswer(hero.songs),lord:songAnswer(hero.songs,true)};
  // And the strength the pilgrim bought for good.
  const bought=training?null:hero.talentAnswer,tempered=hero.mastery?.answer,carried=training?null:hero.keptAnswer;
  const kit=createSkillKit({
    hero,enemies,allies,
    time:()=>time,
    effect,ring,flourish,cue,shoot,damageEnemy,protect,recoverMana,walkable,freeLine,nearestFoe,
    chill:(e,seconds)=>frostBite(e,seconds),
    step:techniqueStep,shift,impulse,noteTechnique,breakNear,resonate,
    summon:(count,power,haste,options={})=>summon(count,power,haste,options),
    summonCreatures:(id,options={})=>summonCreatures(id,options),
    slashFx:(radius,duration,color,options={})=>arcStrike(hero,radius,duration,color,{skill:1,...options}),
    invulnerable(seconds){guard=Math.max(guard,seconds)},
    lockActions(seconds){attackRecovery=Math.max(attackRecovery,time+seconds)},
    skillReady,
    // Capture this particular swing. If only the remote bell reaches
    // the marked foe, its last cut delivers a half-strength charged hit.
    // The main edge, all three echoes and later inputs share one hit set.
    bellContact(){
      const swing=activeBlade;
      if(!swing||swing.blade.charge!==3)return;
      const {blade,hit}=swing;
      return enemy=>{
        if(!enemy||enemy.hp<=0||hit.has(enemy.id)||dist(blade,enemy)>6||!freeLine(blade,enemy))return;
        landBlade(swing,enemy,swing.amount*.5,.15);
      };
    },
    weightContact(enemy,level,amount){
      const field=activeUtility('scales');
      if(field?.plumbMarks)plumbContact({plumbField:field,plumbVolley:nextShot++,charge:level},enemy,amount);
      conductWeighingField(enemy,scriptureChargePower(level),amount);
      chargeWeighingForm(enemy);
      mechanics.expose('shock',enemy,1.1+.14*level,'hero',scriptureChargePower(level));
      if(level===3&&field?.technique==='kit:origin'&&fieldCovers(field,enemy))kit.chainFrom(enemy,amount*.45,3);
    },
    dash:{add(n=1){dashCharges=Math.min(dashCapacity(),dashCharges+n)}},
    gracePower:()=>gracePower(),engaged:()=>locked&&!dead&&hero.hp>0,
    readyFinisher(){
      if(hero.mounted||hero.weapon!=='greatsword')return;
      prepareFinisher();
      noteTechnique('공격을 꾹 눌러 바로 모아치기',1.4);
    },
    heading:()=>Math.hypot(dx,dz)>.26?Math.atan2(dx,dz):null
  });

  function saddleRank(){
    return Math.min(maxSaddleRank,trainingRank(hero,'saddle'));
  }
  function ridingDamage(){
    return hero.mounted?1.16:1;
  }
  const scriptureChargePower=level=>level>0?1+scriptureRate(hero.scriptureChargeDamage):1;
  const disciplineRank=id=>Math.min(3,trainingRank(hero,'discipline-'+id));
  const gracePower=()=> (30+(hero.attackBonus||0))*(hero.damageMultiplier||1)*(1+Math.max(0,hero.skillDamage||0));
  const availableMana=()=>Math.min(maxMana(hero),hero.mana);
  // Life may stand in for missing mana only through 마르지 않는 기름병.
  const canAfford=cost=>availableMana()>=cost||availableMana()+treePowers.reserve>=cost;
  // 직업 단련: the calling's training shapes the pilgrim's own body.
  const calling=Math.min(3,trainingRank(hero,'calling:'+hero.weapon));
  if(calling){
    const w=hero.weapon,guard=w==='sword'||w==='wand'?.05:w==='greatsword'?.07:0;
    if(guard)hero.incomingDamageMultiplier=(hero.incomingDamageMultiplier??1)*(1-guard*calling);
    if(w==='sword'||w==='bow')hero.speedBonus=(hero.speedBonus||0)+(w==='bow'?.05:.04)*calling;
    if(w==='bow')hero.critChance=(hero.critChance||0)+.06*calling;
    if(w==='sword'&&calling>=3)hero.critChance=(hero.critChance||0)+.08;
    if(w==='greatsword'&&calling>=3)hero.damageMultiplier=(hero.damageMultiplier||1)*1.1;
    if(w==='wand')hero.damageMultiplier=(hero.damageMultiplier||1)*(1+.05*calling);
    if(w==='scales')hero.skillDamage=(hero.skillDamage||0)+.08*calling;
    if(w==='scales'&&calling>=3)hero.manaCapacity=(hero.manaCapacity||0)+20;
  }
  const callingTint={sword:'#ffdc8f',greatsword:'#ff9e60',bow:'#9ce8e5',scales:'#bc9cff',wand:'#a5f4c8'}[hero.weapon]||'#ffdc8f';
  let callingPulse=0,callingMend=0;
  function stepCalling(dt){
    if(!calling||dead)return;
    // The trained body shows: a ring of the calling's color breathes under the pilgrim.
    if((callingPulse-=dt)<=0){callingPulse=3.2-.5*calling;ring(hero,.7+.18*calling,callingTint,.6,'hero')}
    if(hero.weapon==='wand'&&calling>=3&&locked&&(callingMend+=dt)>=3){
      callingMend=0;if(hero.hp>0&&hero.hp<hero.maxHp)hero.hp=Math.min(hero.maxHp,hero.hp+1);
    }
  }
  function rouseFamiliar(ally,duration,power,haste){
    const active=ally.whipUntil>time;
    ally.whipPower=Math.max(active?ally.whipPower||0:0,power);
    ally.whipHaste=Math.max(active?ally.whipHaste||0:0,haste);
    ally.whipUntil=Math.max(ally.whipUntil||0,time+duration);
  }
  function recoverMana(amount){
    const spring=hero.weapon==='scales'&&calling?1+.2*calling:1;
    hero.mana=Math.min(maxMana(hero),hero.mana+Math.max(0,amount)*spring);
  }
  function noteTechnique(text,seconds,secret){
    if(secret)secretNote={text,until:time+seconds,id:secret.id,color:secret.color};
    else techniqueNote={text,until:time+seconds};
  }
  // Only one lesson can be equipped. Keep its notice below time-sensitive
  // technique prompts and avoid adding numbers over the fight.
  function triggerLesson(id,hint,color){
    if(!locked||lesson?.id!==id||time<lessonReady||hero.hp<=0)return false;
    lessonReady=time+lesson.cooldown;
    lessonHint={text:lesson.name+' · '+hint,until:time+1.25};
    ring(hero,1.14,color,.36,'hero');
    return true;
  }
  function rewardEvade(feedback=false){
    if(locked&&hero.weapon==='sword'&&!hero.mounted){
      const watch=activeUtility('sword');
      if(watch?.technique==='watchful-step'&&watch.reply>0){
        const variant=watch.variant,refinement=watch.refinement||0;
        const reach=(watch.replyReach??3.2)+(variant==='retreating-step'&&refinement===2?.75:0);
        const target=nearestFoe(null,reach);
        const reply=watch.reply;
        watch.reply=0;
        if(variant==='watch-beacon'||variant==='watch-tether'){
          armWatchForm(watch,target,reply*1.46,3.1);
        }else if(target){
          const angle=facing(hero,target);
          if(variant==='retreating-step'){
            const pierce=dist(hero,target)>=2.7?refinement:0;
            const blade=shoot(hero,angle,'hero',20,reply,reach,TEAL,'crescent',.28,pierce);
            Object.assign(blade,{skill:true,art:'sword',technique:'watchful-step',variant});
          }else{
            const sweep={x:hero.x,z:hero.z,angle,radius:reach,halfAngle:variant==='crossing-reply'?1.28:.76,
              amount:reply*1.12,push:.40,color:TEAL,id:'watchful-step',variant};
            const landed=sweepTechnique(sweep);
            if(variant==='crossing-reply'&&refinement&&landed>=2){
              delayed.push({at:time+.14,cut:{...sweep,angle:angle+Math.PI,direction:-1,
                radius:2.05+.27*refinement,halfAngle:.98,amount:reply*(.43+.09*refinement)}});
            }
          }
          noteTechnique('파수 반격',.84);
        }
      }
      if(selectedTechnique(hero,0)?.id==='dawn-reprisal'){
        const window=2.3+(techniqueTrainingEffects(hero,0,'dawn-reprisal').window??0);
        dawnReprisalUntil=time+window;
        noteTechnique('되베기 준비',window);
      }
    }
    if(evadeCooldown>time)return false;
    if(feedback){
      // A dash that slips through a real hit earns a visible, audible beat, not just quiet mana.
      ring(hero,1.35,TEAL,.34);
      effect('text',hero.x,hero.z,1,.62,TEAL,{text:'완벽 회피'});
      cue('evade',.7,hero,hero.angle);
    }
    const counter=disciplineRank('counter');
    weave?.prepare('evade');
    evadeCooldown=time+1.15;evadeRewardUntil=time+2.3;
    if(skillReady[0]>time){
      // A narrowly evaded hit feeds the next attack. Preserve the separate
      // lesson bonus and the existing 1.15s lockout for overlapping attacks.
      const opening=triggerLesson('opening','첫째 고유기 대기 단축',VIOLET);
      const refund=locked&&!training&&!hero.mounted&&artUnlocked(hero,0) ? .85 : 0;
      skillReady[0]=Math.max(time,skillReady[0]-refund-(opening?1:0));
    }
    recoverMana(8+counter*2);
    blessings.evade();
    treePowers.evade();kit.songs.evade();
    if(unique('thunderCrown')){
      recoverMana(8);
      if(hasMount()&&!hero.mounted)hero.mountCharge=Math.min(100,hero.mountCharge+8);
    }
    if(unique('stormSandals')&&time>=sandalsReady&&dashCharges<dashCapacity()){
      dashCharges++;sandalsReady=time+4;
    }
    if(fullSet('wayfarer')&&time>=wayfarerReady&&dashCharges<dashCapacity()){
      dashCharges++;wayfarerReady=time+3;
    }
    if(counter)comboReadyUntil=time+3;
    if(locked&&majorGraceRank(hero,'reprisal')&&time>=reprisalReady)reprisalQueued=true;
    return true;
  }
  function item(id) {
    return Array.isArray(hero.items) && hero.items.some(v=>v===id || v?.id===id);
  }
  const legendary=id=>hero.legendPowers?.includes(id);
  // Legendary powers keep their own clocks.
  let jawStacks=0,jawUntil=-1,brazierReady=0,sunReady=0,mantleReady=0,mantleArmed=false,mantleEcho=null,
    balmUntil=-1,balmTick=0,reedTarget=null,reedCheck=0,starShot=0,starIndex=0;
  const laterQueue=[];
  function later(delay,run){laterQueue.push({at:time+delay,run})}
  const blessings=churchPowers({hero,skillReady,now:()=>time,active:()=>locked&&!dead,
    gracePower,recoverMana,protect,nearestFoe,ring,flourish,effect,cue,zone,shoot,summon,later,techniqueStep,onRevive});
  const gearPowers=createGearPowers({hero,skillReady,now:()=>time,active:()=>locked&&!dead,
    gracePower,recoverMana,protect,nearestFoe,ring,effect,zone,shoot,frost,later,
    refundDash:()=>{dashCharges=Math.min(dashCapacity(),dashCharges+1)}});
  const weaveAllowed=room.lab?hero.labWeave===true:!training&&!room.practiceDrill;
  const weave=weaveAllowed&&!room.bellStage&&
    (hero.familyCounts||hero.weave)&&skillReady.some((_,i)=>artUnlocked(hero,i))?
    createCombatWeave({hero,shots,damageEnemy,score:meter?.score,rapid:controls.attackMode==='rapid',active:()=>locked&&!dead&&hero.hp>0,now:()=>time,skillReady,enemies,ring,flourish,
      blast,shoot,protect,recoverMana,nearestFoe,freeLine,drawToImpact,frost,later,gracePower,
      refundDash:()=>{dashCharges=Math.min(dashCapacity(),dashCharges+1)}}):null;
  // 생명나무: null without poured water, so every hook below stays neutral.
  const treePowers=createTreePowers({hero,enemies,allies,skillReady,now:()=>time,active:()=>locked&&!dead,training,
    charging:()=>chargeStart!==null,casting:()=>!!(hero.skillPose&&attackMotion?.resolve),manaRatio:()=>hero.mana/maxMana(hero),
    gracePower,recoverMana,protect,nearestFoe,ring,flourish,effect,cue,zone,shoot,summon,later,techniqueStep,onRevive,
    sweep:sweepTechnique,rouse:rouseFamiliar,refundDash:()=>{dashCharges=Math.min(dashCapacity(),dashCharges+1)},
    cut:(e,amount,angle)=>damageEnemy(e,amount,angle,.12,false,'weapon',false,{gearEffect:true,color:'#ffe9b0',impactStyle:'slash'})});
  const mastery=createMasteryPowers({hero,enemies,skillReady,now:()=>time,active:()=>locked&&!dead,
    gracePower,recoverMana,nearestFoe,ring,flourish,effect,cue,zone,shoot,later,techniqueStep,impulse,
    refundDash:()=>{dashCharges=Math.min(dashCapacity(),dashCharges+1)},
    cut:(e,amount,angle)=>damageEnemy(e,amount,angle,.1,false,'weapon',false,{gearEffect:true,color:'#fff0b8',impactStyle:'slash'})});
  const gatePowers=createGatePowers({hero,enemies,now:()=>time,active:()=>locked&&!dead,gracePower,ring,flourish,effect,cue,zone,later,techniqueStep,protect,
    strike:(e,amount,angle)=>damageEnemy(e,amount,angle,.1,false,'weapon',false,{gearEffect:true,color:'#fff0b0',impactStyle:'arcane'})});
  const ladderPowers=createLadderPowers({hero,enemies,now:()=>time,active:()=>locked&&!dead,gracePower,recoverMana,ring,flourish,effect,cue,zone,later,shoot,reactionMark,
    nearestFoe:(at,range)=>enemies.filter(e=>e.hp>0&&dist(e,at)<=range).sort((a,b)=>dist(a,at)-dist(b,at))[0],
    hurt:(points,from)=>damageHero(points,false,facing(from,hero),1.2,null,'fire')});
  const lordWrath=createWrath({hero,now:()=>time,random:Math.random,effect,cue,
    velocity:()=>({x:velocityX,z:velocityZ,moving:Math.hypot(velocityX,velocityZ)>.6}),
    inBounds:p=>walkable(p.x,p.z,.1),
    strike:(points,angle,force,form)=>damageHero(points,false,angle,force,null,form),
    shoot:(e,angle,damage,color)=>shoot(e,angle,'enemy',5.1,damage,8.8,color,'bolt',.2),
    slash:(s,color)=>arcStrike(s,s.radius,.35,color,{angle:s.angle,sweep:s.halfAngle*2,weight:.78,combo:2}),
    expose:(p,radius)=>mechanics.expose('fire',p,radius,'enemy',1.2),
    familiars(s,damage,impactForm,source){
      if(s.type==='dangerZone')hurtFamiliars(s,s.radius,damage,{angle:s.halfAngle<Math.PI?s.angle:null,half:s.halfAngle,inner:s.innerRadius||0,source,impactForm});
      else for(const a of [...allies])if(a.summonId&&a.hp>0&&inWrath(s,a))hurtFamiliars(a,.1,damage,{source,impactForm});
    },
    announce(e,name){
      ring(e,2.8,VIOLET,.7);cue('warning',.8,e);
      effect('text',e.x,e.z,1,1.25,VIOLET,{text:'진노 · '+name,reaction:true});
    }});
  const lanternPowers=createLanternPowers({hero,skillReady,now:()=>time,active:()=>locked&&!dead,
    gracePower,recoverMana,nearestFoe,ring,flourish,zone,shoot,frost,later,techniqueStep,protect});
  function legendDamage(e){
    let scale=1;
    if(legendary('jaw')&&jawUntil>time)scale*=1+.04*jawStacks;
    if(legendary('reed')&&e===reedTarget)scale*=1.25;
    return scale;
  }
  function utilityLegends(amount){
    if(legendary('mantle')&&time>=mantleReady){mantleArmed=true;noteTechnique('엘리야의 겉옷 · 다음 공격 고유기 갑절',2)}
    if(legendary('hail')){
      // 우박 폭풍: hail falls on the nearest enemies, one stone at a time.
      for(let k=0;k<7;k++)later(.15+k*.4,()=>{
        const foes=enemies.filter(e=>e.hp>0&&dist(e,hero)<9).sort((l,r)=>dist(l,hero)-dist(r,hero));
        const foe=foes[k%Math.max(1,foes.length)];
        if(!foe)return;
        flourish('starfall',foe,1.4,'#cfe9ff',.4,{strikeAt:.25});
        zone(foe,1.4,amount*.5,.25,'#cfe9ff',null,false,undefined,{gearEffect:true,impactForm:'frost'});
        later(.26,()=>{for(const e of enemies)if(e.hp>0&&dist(e,foe)<=1.5)chillEnemy(e,1)});
      });
    }
  }
  function stepLegends(){
    for(let i=laterQueue.length-1;i>=0;i--)if(time>=laterQueue[i].at){const task=laterQueue.splice(i,1)[0];task.run()}
    if(legendary('balm')&&balmUntil>time&&time>=balmTick){
      balmTick+=1;
      if(hero.hp>0&&hero.hp<hero.maxHp)hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(1,Math.round(hero.maxHp*.03)));
    }
    if(legendary('reed')&&time>=reedCheck){
      reedCheck=time+.5;
      if(!(reedTarget?.hp>0)||!enemies.includes(reedTarget)){
        reedTarget=enemies.filter(e=>e.hp>0&&dist(e,hero)<16).sort((l,r)=>r.maxHp-l.maxHp)[0]||null;
        if(reedTarget)ring(reedTarget,1.4,'#c3c997',.5,'hero');
      }
      if(reedTarget)effect('ring',reedTarget.x,reedTarget.z,(reedTarget.radius||.5)*1.6,.5,'#e3e8a8',{side:'hero'});
    }
    if(legendary('spirit')&&locked&&time>=starShot){
      // 일곱 별: one of seven stars circling the pilgrim fires each second.
      starShot=time+1;
      const foe=nearestFoe(null,9);
      if(foe){
        const a=(starIndex++%7)*TAU/7+time,from={x:hero.x+Math.sin(a)*.9,z:hero.z+Math.cos(a)*.9};
        const shot=shoot({...from,ally:false},facing(from,foe),'hero',16,gracePower()*.4,10,'#fff3c4','bolt',.24);
        Object.assign(shot,{gearEffect:true,maneuver:{gearEffect:true}});
      }
    }
  }
  const unique=id=>hero.uniquePowers?.includes(id);
  const dashRechargeTime=()=>dashRechargeSeconds*(unique('swiftSoles') ? .85 : 1)*kit.dashScale()*mastery.dashScale()*ladderPowers.dashScale()*(hero.weapon==='bow'&&calling>=3?.8:1);
  const paired=id=>(hero.familyCounts?.[id]||0)>=2;
  const fullSet=id=>(hero.familyCounts?.[id]||0)>=4;
  let wayfarerReady=0;
  const activeUtility=kind=>hero.utility?.kind===kind&&hero.utility.until>time?hero.utility:null;
  function protect(seconds){
    guard=Math.max(guard,seconds);
    hero.aegisUntil=Math.max(hero.aegisUntil,time+seconds);
  }
  // Re-pressing the fourth beat builds only the extra force of the bell.
  // Keep its automatic release, charge investments and stage thresholds.
  const chargeProgress=()=>chargeStart===null?0:chargeBase+(time-chargeStart)/(fullChargeSeconds(hero)*kit.chargeScale()*mastery.chargeScale()*(bell&&heldStrike===4?.56:1));
  const chargeLevel=()=>tier(chargeProgress()*1.12);
  const chargePrimed=()=>time<chargePrimedUntil&&!hero.mounted;
  function prepareFinisher(){
    if(hero.mounted||hero.weapon!=='greatsword')return;
    combo=2;comboExpiry=time+1.55;dashStrike=0;
    // A held attack can already be waiting while the second art lands.
    if(autoChain)heldStrike=3;
  }
  // Holding the sword reserves the fourth beat for release, like a regular
  // third-beat draw. Tapping still pays out the base full-charge bell.
  const usesBell=()=>hero.weapon==='sword'&&hero.secret==='fourth-bell'&&!hero.mounted;
  let bell=usesBell();
  function syncCombo(){
    if(bell===usesBell())return;
    bell=usesBell();
    comboExpiry=0;
    inputBuffer.length=0;
    cancelAttack();
  }
  const comboLength=()=>bell?4:comboLengths[hero.weapon]??3;
  const chargeStrike=()=>bell?4:chargeStrikes[hero.weapon]??0;
  const nextStrike=()=>time<comboExpiry&&time>=dashStrike?combo%comboLength()+1:1;
  // Normal hold preserves the combo draw. Repeat never waits for a
  // release; direct draw may start on any beat except the bell's first three.
  const repeatAttack=()=>controls.attackMode==='rapid';
  const directDraw=()=>!bell&&controls.attackMode==='draw';
  const canChargeStrike=strike=>!repeatAttack()&&(directDraw()||chargeStrike()===0||strike===chargeStrike());
  function cancelAttack(){
    heldStrike=null;autoChain=null;chargeStart=null;chargeBase=0;chargeTier=0;hero.charge=0;
  }
  function startCharge(progress){
    chargeStart=time;chargeBase=progress;hero.charge=progress;chargeTier=chargeLevel();
    if(hero.weapon==='wand'&&progress<=.16)boostSpiritCharge(wandRally());
  }
  function restoreAttackCharge(hold){
    syncCombo();
    if(dead||heldStrike!==null||hold?.weapon!==hero.weapon)return false;
    const {strike,progress,chain}=hold;
    if(bell&&!chain&&strike!==4)return false;
    if(!Number.isInteger(strike)||strike<1||strike>comboLength())return false;
    if(chain){
      if(!repeatAttack()&&chargeStrike()<2||progress!==null||!Number.isFinite(chain.wait)||chain.wait<0||typeof chain.committed!=='boolean')return false;
      autoChain={ready:time+chain.wait,committed:chain.committed};
    }else if(canChargeStrike(strike)){
      if(!Number.isFinite(progress)||progress<0||progress>1)return false;
      startCharge(progress);
    }else if(progress!==null)return false;
    heldStrike=strike;
    return true;
  }
  let watchmanReady=0;
  let killCount=0,nextShot=1,nextSweep=1;
  // One entry per released attack, shared by a sweep and all its projectiles.
  // A delayed arrow from before a charged release cannot restart the streak.
  let beat=null,tempo=0,tempoUntil=0,tempoEpoch=0;
  const currentTempo=()=>time<tempoUntil?tempo:0;
  const tempoBonus=()=>currentTempo()*Math.min(3,trainingRank(hero,'flurry'));
  const focusPower=()=>1+.15*Math.min(3,trainingRank(hero,'focus'));
  const strikePower=level=>strikeScale[level]*(level>=2?focusPower():level?1:1+.04*tempoBonus());
  function earnTempo(entry){
    if(!entry||entry.landed||entry.epoch!==tempoEpoch)return;
    entry.landed=true;
    const last=currentTempo();
    tempo=Math.min(3,last+1);tempoUntil=time+1.65;
    if(last<3&&tempo===3)ring(hero,.98,'#9bf1c8',.26,'hero');
  }
  function walkable(x,z,r){return room.canWalk(x,z,r)}
  function shift(a, vx,vz, radius) {
    const moved=slide(a,vx,vz,radius,walkable);
    return Math.hypot(moved.x,moved.z)>.005;
  }
  function freeLine(a,b,r=.075,avoidPit=false) {
    const n=Math.max(1,Math.ceil(dist(a,b)/.38));
    for(let i=1;i<=n;i++){
      const t=i/n;
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      if(!walkable(x,z,r)||(avoidPit&&room.isPit?.(x,z,r)))return false;
    }
    return true;
  }
  const conductiveLine=(a,b)=>freeLine(a,b,.075,true);
  // Independent of the loot and combat random streams, stable while paused.
  let impactSerial=0,visualFrame=0;
  function effect(type,x,z,radius,duration,color,options={}) {
    if(effects.length>=104)effects.shift();
    const event={type,x,z,radius,angle:0,toX:x,toZ:z,progress:0,color,life:duration,duration,...options};
    if(options.contactAt!=null)event.contactFrame=visualFrame;
    if(type==='impact'){
      event.impactForm??='force';
      event.impactSeed=(++impactSerial*.61803398875)%1;
      if(event.impactOwner){
        event.impactBaseY=event.impactOwner.y||0;
        event.targetScale=event.impactOwner.modelScale||1;
      }
    }
    effects.push(event);
    return event;
  }
  function cue(kind,strength,p=hero,angle=p.angle||0,attack,details){
    onCue?.({kind,strength:clamp(strength,0,1),x:p.x,z:p.z,angle,self:p===hero,weapon:p.weapon,attack,role:p.role,boss:!!p.boss,...details});
  }
  function ring(a,radius,color,seconds,side){effect('ring',a.x,a.z,radius,seconds,color,{side})}
  function reactionMark(e,label,color,sound){
    if((e.reactionShown||0)>time)return;
    e.reactionShown=time+.45;
    effect('text',e.x,e.z+.35,1,.7,color,{text:label,reaction:true});
    effect('burst',e.x,e.z,1.25,.3,color,{side:'hero'});
    cue(sound,.62,e);
  }
  function arcStrike(a, radius, t, color, options={}){
    return effect('slash',a.x,a.z,radius,t,color,{
      angle:a.angle,combo:a.combo||1,charge:a.strikeCharge||0,weight:.6,
      awakened:a===hero&&!!a.evolved,beat:a===hero?beat:null,
      modelScale:a.modelScale||1,direction:a.combo===2||a.combo===4?-1:1,dash:!!a.strikeDash,mounted:a.mounted,weapon:a.weapon,skill:a.skillPose||0,side:a===hero?'hero':'enemy',...options
    });
  }
  function breakNear(x,z,r,angle=0,arc=Math.PI){
    if(!room.breakProps?.(x,z,r,angle,arc))return;
    for(const id of room.brokenProps||[]){
      if(seenBroken.has(id))continue;
      seenBroken.add(id);
      const prop=room.props?.find(p=>p.id===id);
      if(!prop)continue;
      if(prop.material==='oil'||(!prop.material&&(id===0||id===4)))mechanics.fuel(prop);
      effect('impact',prop.x,prop.z,.78,.29,'#e9b58c',{angle,weight:.48,wall:true});
      cue('block',.36,prop,angle);
    }
  }
  function endEnemy(e, angle, point=e, pit=false,kill){
    if(e.deadAt!==undefined)return;
    e.hp=0;e.deadAt=time;e.pitFall=pit;e.fall=0;e.stagger=1;
    e.collapseDelay=!pit&&e.hitDirect&&e.hitFrame===visualFrame?2*fixedStep:0;
    if(bloom('faith')&&!e.ally&&e.role!=='wisp'&&hero.hp>0)hero.hp=Math.min(hero.maxHp,hero.hp+1);
    e.recoilAngle=angle;
    if(e.anchor){
      effect('block',e.x,e.z,.9,.32,TEAL);
      cue('block',.62,e,angle);
      return;
    }
    if(e.cast)clearBossCast(e);
    if(pit){e.vx=e.vz=0}
    else e.purifyUntil=time+(e.boss?.70:.58);
    if(!e.boss&&e.scorchedUntil>time&&locked){
      // 번짐: a scorched foe bursts into flame that carries to its neighbours.
      effect('text',e.x,e.z+.35,1,.6,FIRE,{text:'번짐',reaction:true});
      zone(e,1.7,Math.max(6,e.scorchPower||0),.12,FIRE,'fire');
    }
    killCount++;
    treePowers.kill(e);kit.songs.kill(e);
    ladderPowers.kill(e);
    if(triggerLesson('tailwind','이동 속도 증가',TEAL))tailwindUntil=time+2;
    if(killCount%3===0&&hasPattern('glean')&&hero.hp>0&&hero.hp<hero.maxHp){
      hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.05));
      reactionMark(hero,'이삭 줍기','#a9f3b9','gift');
    }
    if(legendary('jaw')){
      jawStacks=Math.min(10,(jawUntil>time?jawStacks:0)+1);jawUntil=time+6;
      if(jawStacks===10)noteTechnique('천 명을 친 턱뼈 · 공격력 +40%',1.2);
    }
    if(item('sling')&&killCount%10===0){
      const foe=nearestFoe();
      if(foe)Object.assign(shoot(hero,facing(hero,foe),'hero',14,22,14,GOLD),{pierce:4,impactForm:'force'});
    }
    if(e.formation)e.groupDefeated=!enemies.some(other=>other!==e&&other.role===e.role&&other.hp>0)&&
      !waves.slice(wave+1).some(next=>next.includes(e.role));
    lastDeath={x:point.x,z:point.z};fallen.push(e);onKill?.(e,lastDeath);
    if(e.role==='nicolas'){sanctuary=null;for(const l of room.lights||[])l.extinguished=false}
    if(!pit)cue('defeat',e.boss?1:.62,e,angle);
    if(pit){effect('fall',e.x,e.z,1.04,.6,TEAL,{angle,weight:.75});cue('fall',.72,e,angle)}
    if(!pit&&trait(e,'split'))for(const side of [-1,1]){
      const p={x:e.x+side*.55,z:e.z};
      if(enemies.length>=18)break;
      const add=makeEnemy('shade',walkable(p.x,p.z,.41)?p:e);add.rewardKey=e.rewardKey+'/split'+side;
      add.hp=add.maxHp=Math.ceil(add.maxHp*.55);enemies.push(add);
    }
    if(kill)kit.onKill(e,kill.kind,kill.maneuver);
    if(command?.target===e&&command.until>time&&hostRank('shepherd-edge')>=3)recoverMana(6);
  }
  function dropActor(e,from,angle){endEnemy(e,angle,from,true)}
  function ramProp(e,angle,speed){
    if(speed>3.35)breakNear(e.x,e.z,e.radius+.22,angle,1.22);
  }
  function wallSlam(e,angle,speed,contact){
    if((e.collisionReady||0)>time)return;
    e.collisionReady=time+.24;
    e.stagger=Math.max(e.stagger,Math.min(1,speed/8));
    const weight=clamp(speed*.115,.38,1);
    effect('impact',contact.x,contact.z,.58+weight*.68,.31,GOLD,{angle,weight,wall:true});
    cue('block',weight,contact,angle);
    if(e!==hero&&!e.boss&&speed>3.9)damageEnemy(e,speed*(item('clay')?1.86:.93),angle,0,false,'wall');
  }
  // 볼링: a thrown body hurts whoever it meets. What it fells flies on in turn.
  const fling=createFling({hero,enemies,now:()=>time,walkable,slide,breakNear,
    strike(foe,thrown,angle){
      const at={x:foe.x,z:foe.z},weight=clamp(.4+.45*thrown.force,.4,1);
      effect('impact',at.x,at.z,.8+weight*.7,.30,GOLD,{angle,weight,height:.9});
      effect('kit',at.x,at.z,1+weight*.7,.4,GOLD,{kit:'thud',side:'hero',angle,weight});
      cue('impact',weight*.6,at,angle);
      foe.stagger=Math.max(foe.stagger,foe.boss?.2:.8);
      if(!foe.boss)impulse(foe,angle,5.4*thrown.force);
      damageEnemy(foe,Math.max(2,thrown.amount*.34),angle,0,false,'body',false,{thrown:thrown.depth+1});
    },
    slam(at,angle,weight){
      effect('impact',at.x,at.z,.9+weight*.8,.36,GOLD,{angle,weight,wall:true});
      effect('kit',at.x,at.z,1.2+weight*.9,.4,GOLD,{kit:'nova',side:'hero',small:true});
      effect('kit',at.x,at.z,1.1+weight*.8,.45,GOLD,{kit:'thud',side:'hero',angle,weight});
      cue('block',weight,at,angle);
    }});
  function bodySlam(a,b,angle,speed){
    const contact={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5};
    const weight=clamp(speed*.12,.32,1);
    a.stagger=Math.max(a.stagger,weight);b.stagger=Math.max(b.stagger,weight*.65);
    effect('impact',contact.x,contact.z,.4+weight*.45,.24,GOLD,{angle,weight});
    cue('impact',weight*.55,contact,angle);
    const target=a===hero?b:a;
    if(a!==hero&&b!==hero&&speed>4.3&&!target.boss&&(target.collisionReady||0)<=time){
      target.collisionReady=time+.23;damageEnemy(target,speed*.74,angle,0,false,'body');
    }
  }
  function reactionDamage(p,side,amount,kind,touched=new Set()){
    if(!locked)return;
    const targets=side==='hero'?enemies:[hero];
    for(const target of targets){
      if(target.hp<=0||touched.has(target)||dist(target,p)>p.r+target.radius*.5||!freeLine(p,target))continue;
      touched.add(target);
      const angle=facing(p,target);
      if(kind==='shock')target.stagger=Math.max(target.stagger,.76);
      if(target===hero)damageHero(amount,false,angle,kind==='shock'?2.1:.5,null,kind);
      else damageEnemy(target,amount,angle,kind==='shock'?.20:0,kind==='fire',kind);
    }
  }
  function nearestFoe(heading=null,range=Infinity) {
    let nearest=null, best=range;
    for(const e of enemies){
      if(e.hp<=0)continue;
      const d=dist(hero,e);
      if(d<best && (heading===null||Math.abs(delta(facing(hero,e),heading))<1.40) && freeLine(hero,e)){best=d;nearest=e}
    }
    return nearest;
  }
  function directedFoe(heading,range){
    if(heading===null||controls.aim==='near')return nearestFoe(heading,range);
    let best=Infinity,chosen=null;
    for(const e of enemies){
      if(e.hp<=0)continue;
      const d=dist(hero,e);
      if(d>=range)continue;
      const offset=Math.abs(delta(facing(hero,e),heading));
      if(offset>=1.4)continue;
      // Minimise angle error inside the attack cone, with more tolerance for
      // a nearby attacker. Keep tiny crowd movements from stealing the aim.
      const cost=d+Math.min(5.4,d*.88)*offset*offset-(e===aimed?.target&&aimed.until>time?.30:0);
      if(cost<best&&freeLine(hero,e)){best=cost;chosen=e}
    }
    return chosen;
  }
  // Which tool struck (평타, 모아치기, 공격 고유기, 유틸기) and what is engraved
  // on it: one element, or two that read as their fusion ('fire+frost').
  const lookFlash={fire:'fire',frost:'frost',storm:'shock',light:'light',spirit:'spirit',wind:'wind',
    'fire+frost':'steam','fire+storm':'plasma'};
  function hitLook(kind,maneuver){
    if(maneuver?.aug)return maneuver.look||null;
    const tool=kind==='weapon'&&!maneuver?.shot?.familiar?((maneuver?.level||0)>0?'charge':'basic')
      :maneuver?.kitSlot===0?'first':maneuver?.kitSlot===1?'second':null;
    if(!tool)return null;
    const held=heldInSlot(hero,tool).map(entry=>entry.element).slice(0,2);
    return held.length?held.sort().join('+'):null;
  }
  function patternContact(e,kind,maneuver,fullCharge){
    if(!hero.gearPatterns?.length||maneuver?.gearEffect||maneuver?.shot?.gearEffect||maneuver?.shot?.hostVolley||maneuver?.kitTick)return 1;
    if(fullCharge&&dashCharges<dashCapacity()&&triggerPattern('draw',3)){
      dashCharges++;reactionMark(hero,'대시 회복',TEAL,'gift');
    }
    if(kind==='skill'||maneuver?.familiarArt){
      if(hasPattern('weave'))weaveUntil=time+3;
      return 1;
    }
    if(kind!=='weapon')return 1;
    if(hasPattern('breach')&&!e.breached){
      e.breached=true;e.exposedUntil=Math.max(e.exposedUntil||0,time+1.6);
      reactionMark(e,'파성',GOLD,'block');
    }
    if(hasPattern('dawn')&&time-lastDashAt<=1&&dawnStep!==lastDashAt){
      dawnStep=lastDashAt;e.exposedUntil=Math.max(e.exposedUntil||0,time+1.5);
      reactionMark(e,'기습',TEAL,'block');
    }
    if(hasPattern('chime')&&++chimeHits>=4&&triggerPattern('chime',1)){
      chimeHits=0;
      zone(e,2,gracePower()*.58,.12,VIOLET,'shock',false,undefined,{gearEffect:true});
      effect('kit',e.x,e.z,1.5,.55,VIOLET,{kit:'thunder',side:'hero',small:true});
      reactionMark(e,'뇌성',VIOLET,'shock');
    }
    if(hero.mana<=maxMana(hero)*.35&&triggerPattern('spring',5)){
      recoverMana(14);reactionMark(hero,'샘물',TEAL,'gift');
    }
    if(weaveUntil>time){
      weaveUntil=-1;reactionMark(e,'교차',VIOLET,'impact');
      return 1.45;
    }
    return 1;
  }
  function damageEnemy(e,points,angle,push,allowEcho,kind='weapon',charged=false,maneuver) {
    const remaining=e.hp-(e.heldDamage||0);
    if(remaining<=0)return;
    const releasedPower=points;
    // Passive hits never spend a player's crit, white stone or frozen target.
    const passive=!!(maneuver?.slotPower||maneuver?.shot?.hostVolley);
    if(passive)allowEcho=false;
    const blade=maneuver?.blade;
    if(e.ward){
      e.ward=false;ring(e,1.15,TEAL,.33);cue('block',.64,e,angle);ladderPowers.sealBroken(e);return;
    }
    const mark=activeUtility('bow');
    if(mark?.target===e)points*=1+mark.mark;
    points*=kit.damageScale(e,kind,maneuver);
    points*=legendDamage(e)*(passive?1:blessings.damageScale(e))*treePowers.damageScale(e,kind,maneuver,charged)*mastery.damageScale(e,kind,maneuver,charged)*gatePowers.damageScale()*ladderPowers.damageScale(e,maneuver);
    if(maneuver?.familiarArt||maneuver?.shot?.familiar||maneuver?.familiarOrigin){
      // Apply both target bonuses once, on contact. Piercing shots and
      // sweeps must check the foe they hit, not the one they first aimed at.
      let bonus=e.whipUntil>time?.25:0;
      if(commandedFoe()===e){
        const shepherd=hostRank('shepherd-edge');
        bonus+=(command.strongUntil>time?.40:.25)+(shepherd>=2?.35:shepherd?.2:0);
      }
      points*=1+bonus;
    }
    if(legendary('flint')&&kind==='weapon'&&!maneuver?.shot?.familiar&&!e.boss&&!e.ward&&
      remaining-points>0&&remaining-points<=e.maxHp*.15){
      points=remaining;
      effect('text',e.x,e.z+.35,1,.6,'#e8f2ff',{text:'끊어 냄',reaction:true});
    }
    const flung=mastery.fells(e,kind,maneuver)&&remaining-points<=e.maxHp*mastery.fellsAt();
    if(flung)points=Math.max(points,remaining*1.02);
    if(kind==='weapon'&&maneuver?.level>=0){
      if(unique('splitEdge')&&e.exposedUntil>time)points*=1.18;
      if(unique('lampblade')&&lampbladeUntil>time){
        lampbladeUntil=-1;
        zone(e,1.9,14+(hero.attackBonus||0)*.45,.15,FIRE,'fire',false,undefined,{gearEffect:true});
      }
    }
    const fullCharge=(kind==='weapon'&&maneuver?.level===3)||maneuver?.kitChargeLevel===3;
    if(!passive&&(kind==='weapon'&&maneuver?.level>=2||maneuver?.kitChargeLevel>=2))lanternPowers.chargedHit();
    points*=patternContact(e,kind,maneuver,fullCharge);
    if(fullCharge&&unique('patientGirdle')&&time>=girdleReady&&skillReady[0]>time){
      skillReady[0]=Math.max(time,skillReady[0]-1.8);girdleReady=time+3;
    }
    if((maneuver?.familiarArt||kind==='skill'&&!maneuver?.gearEffect)&&unique('cinderKnot')&&
      (e.scorchedUntil>time||e.kitBurn?.until>time))points*=1.18;
    if((kind==='weapon'||kind==='deflect')&&time>=manaHitReady){
      const flow=disciplineRank('flow'),counter=disciplineRank('counter');
      const poised=maneuver?.level>=2;
      manaHitReady=time+.22;
      const spring=1+.25*Math.min(3,trainingRank(hero,'wellspring'));
      recoverMana((charged?4.5+(poised?counter*1.5:0):2.6+(flowUtilityUntil>time?flow*1.5:0))*spring);
      if(kind==='weapon'&&counter&&poised)comboReadyUntil=time+2.4;
      if(kind==='weapon'&&flow&&maneuver?.dash){
        recoverMana(4+2*flow);comboReadyUntil=time+2.4;
      }
    }
    // Elemental reactions on a foe: frost met by lightning shatters, frost met by fire melts the guard,
    // and fire leaves a scorch that spreads when the foe falls.
    const chilled=e.chill>0;
    const element=maneuver?.element||(kind==='fire'||kind==='shock'?kind:null);
    let reaction=1;
    const directBlow=!passive&&(kind==='weapon'||kind==='skill'||kind==='deflect');
    if(e.frozenUntil>time&&directBlow&&!maneuver?.kitTick)reaction*=shatterFrozen(e,points,angle);
    if(chilled&&element==='shock'){
      e.chill=0;reaction*=1.6;
      reactionMark(e,'깨뜨림',TEAL,'frost');
      if(!e.boss)e.stagger=Math.max(e.stagger,.9);
    }else if(chilled&&element==='fire'){
      e.chill=0;e.exposedUntil=Math.max(e.exposedUntil||0,time+(e.boss?1.1:1.8));
      reactionMark(e,'녹아내림',FIRE,'steam');
    }else if(chilled&&kind==='weapon'&&hasPair(hero,'shatter')){
      e.chill=0;
      effect('frost',e.x,e.z,1.4,.36,TEAL,{side:'hero'});
      zone(e,1.65,points*.85,.12,TEAL,null,false,undefined,{impactForm:'frost'});
    }
    if(element==='fire'){e.scorchedUntil=Math.max(e.scorchedUntil||0,time+3);e.scorchPower=Math.max(e.scorchPower||0,points*.55)}
    points*=reaction;
    const critical=allowEcho && (kit.forceCrit(kind,maneuver) || treePowers.forceCrit(kind,maneuver) || mastery.forceCrit(kind,maneuver) || hero.critChance>0 && Math.random()<hero.critChance);
    const vulnerable=e.exposedUntil>time;
    const chargeHit=charged||maneuver?.kitChargeLevel>0;
    const exposed=vulnerable
      ?chargeHit?1.35:kind==='skill'?1.25:kind==='deflect'?1.30:kind==='weapon'?1.12:1
      :1;
    const gearHit=maneuver?.gearEffect||maneuver?.shot?.gearEffect;
    const opening=exposed>1&&!training&&(chargeHit||kind==='skill')&&!passive&&!gearHit?(hero.openingBonus||0):0;
    // Well-timed counters and each target's own opening bypass its guard.
    const protection=vulnerable||kind==='deflect'?1:guardedScale;
    const staggered=e.stagger>.4||e.poiseBreakUntil>time;
    const braced=fullSet('warder')&&staggered?1.15:1;
    const frostBonus=braced*(chilled?1+(hero.frostStrike||0)+(bloom('patience')?.12:0):1);
    const multiplier=(trait(e,'bond')&&enemies.some(g=>g.hp>0&&g.captain===e&&dist(g,e)<4)?.72:1)*frostBonus*(charged?1+(hero.finisher||0):1)*(e.captain?.hp>0&&dist(e,e.captain)<4?.78:1)*(exposed+opening)*(critical?1.5+(hero.critDamage||0):1)*(trait(e,'plated')?.77:1);
    const bossPower=precisionFinal?(exposed>1?1.65:.82):blessingPower;
    const baseDamage=points*multiplier*(e.boss?bossPower:1)*protection;
    const scriptureBossPower=e.boss?1+scriptureRate(hero.scriptureBossDamage):1;
    const damage=Math.max(1,Math.round(baseDamage*scriptureBossPower));
    meter?.record(time,damage,kind,charged,critical,maneuver);
    if(critical&&bloom('gentle')&&!e.boss)e.exposedUntil=Math.max(e.exposedUntil||0,time+1);
    if(critical&&kind==='weapon'&&trainingRank(hero,'brand'))zone(e,1.5,points*.32,.25,FIRE,'fire');
    if(critical&&item('linen'))healingCredit++;
    if(kind!=='companion'&&hero.lifeSteal>0&&hero.maxHp>0){
      const rate=lifeStealPerSecond(hero.maxHp,hero.lifeSteal);
      stealSeconds=Math.min(lifeStealReserve,stealSeconds+time-stealTime);
      stealTime=time;
      const spent=Math.min(stealSeconds,Math.min(damage,remaining)*hero.lifeSteal/rate);
      healingCredit+=spent*rate;
      stealSeconds-=spent;
    }
    if(healingCredit>=1){
      const heal=Math.floor(healingCredit);healingCredit-=heal;
      hero.hp=Math.min(hero.maxHp,hero.hp+heal);
    }
    if(e.phaseAnswered!==undefined){
      if(damage>=remaining)e.kitKillingHit={kind,maneuver};
      e.heldDamage+=Math.min(damage,remaining);
      e.lastHitAngle=angle;
      settleBossHealth(e);
    }else e.hp=Math.max(0,e.hp-damage);
    if(weave&&!passive&&!gearHit&&!maneuver?.kitTick&&!maneuver?.shot?.familiar&&
       (kind==='weapon'&&maneuver?.level>=2||maneuver?.kitChargeLevel>=2)){
      const level=maneuver.kitChargeLevel||maneuver.level;
      weave.contact(e,level);
      weave.prepare('charge',null,level);
    }
    if(kind==='weapon'&&damage>0&&!charged&&!passive&&!maneuver?.shot?.familiar){
      const entry=maneuver?.shot?maneuver.shot.beat:maneuver?.blade?maneuver.blade.beat:beat;
      if(weave&&!gearHit&&entry?.onFoot){
        weave.contact(e,0,entry);
        weave.prepare('rhythm',entry);
      }
      earnTempo(entry);
    }
    const directHit=kind==='weapon'||kind==='skill'||kind==='deflect';
    const periodicHit=kind==='fire'||kind==='shock';
    const tick=!!(maneuver?.kitTick||maneuver?.impactTick);
    const support=passive||!!(maneuver?.gearEffect||maneuver?.shot?.gearEffect||maneuver?.shot?.familiar||maneuver?.familiarArt||kind==='companion');
    const direct=(directHit||kind==='companion')&&!tick;
    const playerHit=direct&&!support;
    const visual=blade||maneuver?.visualBlade;
    const weight=clamp(.16+push*.67+damage*.011, .21,1);
    const look=hitLook(kind,maneuver);
    const style=maneuver?.impactStyle||element||(maneuver?.shot?.weapon==='scales'?'shock':maneuver?.shot?.weapon==='wand'?'spirit':kind==='deflect'?'counter':'force');
    let tint=element==='shock'||style==='shock'?'shock':element==='fire'||style==='fire'?'fire':style==='frost'||element==='frost'?'frost':style==='spirit'||style==='familiar'?'spirit':'light';
    if(look)tint=lookFlash[look]||lookFlash[look.split('+')[0]]||tint;
    if(tint==='shock')e.shockedUntil=time+.7;
    // stepEnemy may already have run. Commit the pose before onHit can
    // freeze this frame, and don't let an accompanying burn steal the cut.
    e.hitTime=.17;
    // Secondary hits still deal damage but cannot turn the pose away from
    // the player's blade or shaft partway through the shoulders' follow-through.
    const react=playerHit||(!(e.playerHitUntil>time)&&(direct||!(e.directUntil>time)));
    if(playerHit)e.playerHitUntil=time+.12;
    if(react){
      e.hit=1;e.hitBreak=false;e.hitFrame=visualFrame;e.hitPoseUntil=time+.17;e.hitDirect=direct;
      e.hitElement=tint;e.hitAngle=angle;e.hitWeight=weight;
      if(direct){
        e.directUntil=time+.09;
        e.squashWeight=Math.max(weight,e.squash>.4?e.squashWeight||0:0);
        e.squash=1;
      }else e.squash=Math.max(e.squash||0,.45);
    }
    const committed=e.cast&&(e.cast.beat.kind==='rush'||e.cast.motion||e.cast.signature&&e.windLeft>0);
    // While winding up, rushing or attacking, keep the original heading
    // and all the existing cast deadlines. A walking target briefly plants
    // its feet instead of immediately steering back through the impact.
    const walking=playerHit&&!e.boss&&!e.anchor&&!e.profile?.flee&&
      !e.cast&&!e.affixCast&&!e.rushTime&&!e.windLeft&&!e.swingTime;
    const hand=walking&&blade&&!charged&&!maneuver?.dash?Math.sign(blade.direction||0):0;
    const sweepPull=hand*(blade?.weapon==='greatsword'?.18:.34);
    // Keep momentum magnitude unchanged, including the wall/pit thresholds.
    // Left and right cuts carry the victim a little way along the edge.
    if(push>0&&!committed&&!e.anchor)impulse(e,angle+sweepPull,push*12.6);
    e.stagger=Math.max(e.stagger,weight*(e.boss?.25:.68));
    let contact;
    if(directHit||periodicHit||kind==='companion'){
      const shot=maneuver?.shot;
      let impactStyle=maneuver?.impactStyle||element||'force';
      if(kind==='deflect')impactStyle='counter';
      else if(blade||shot?.type==='crescent'||kind==='companion')impactStyle='slash';
      else if(shot?.type==='arrow')impactStyle='pierce';
      else if(shot?.familiar)impactStyle='familiar';
      else if(shot?.burstOnHit&&shot.color===FIRE&&!element)impactStyle='fire';
      else if(shot?.weapon==='scales'&&!element)impactStyle='shock';
      else if(shot?.weapon==='wand'&&!element)impactStyle='spirit';
      const color=kind==='deflect'?TEAL:shot?.color||maneuver?.color||blade?.color||(allowEcho?GOLD:VIOLET);
      const impactForm=impactFor(kind,maneuver,impactStyle,hero.weapon);
      const heavyHit=!!(blade?.finisher||maneuver?.kitHeavy||(maneuver?.level||0)>=2);
      if(walking&&e.hp>0&&!(e.plantReady>time)){
        // One short catch per exchange. Overlapping pellets, burns or
        // continuous beams cannot keep resetting the foot or suppress a cast.
        const steps=heavyHit||critical?5:impactForm==='cleave'?4:impactForm==='pierce'?2:3;
        e.plantedAt=time;
        e.plantUntil=time+fixedStep*((e.eliteMoves||e.mass>1.3?Math.ceil(steps*.6):steps)+.5);
        e.plantReady=time+.26;
        e.move=0;
      }
      const sector=maneuver?.sector||(visual?.contactInstant?visual:null);
      const edge=contactPoint(e,angle,sector,visual,shot,impactForm,direct);
      if(react){
        e.hitForm=impactForm;e.hitCritical=!!critical;e.hitHeavy=heavyHit;
        e.hitDirection=visual?.direction||0;e.hitThrough=false;
        const yaw=e.bodyPose?.heading??e.angle??0;
        e.hitSide=clamp(((edge.edgeX-e.x)*Math.cos(yaw)-(edge.edgeZ-e.z)*Math.sin(yaw))/(e.hurtRadius??e.radius),-1,1);
      }
      const role=e.visualRole||e.role;
      const low=role==='shade'||role==='wisp';
      const bodyY=(e.y||0)+(low?.64:e.boss?1.14:1.02)*(e.modelScale||1);
      const projectile=shot?.id!=null?shotSnapshot(shot):null;
      const height=projectile?clamp(projectile.shotY,bodyY-.22,bodyY+.22):bodyY;
      // A song paints its own answer; the shared burst would bury its shape.
      const sung=maneuver?.kit==='song';
      if(direct&&!sung&&!(e.burstAt>time)){
        e.burstAt=time+.07;
        const burstKind={fire:'hitFire',frost:'hitFrost',shock:'hitShock',spirit:'hitSpirit',familiar:'hitSpirit',
          pierce:'hitPierce',slash:'hitSlash',counter:'hitSlash'}[impactStyle==='slash'&&element?element==='shock'?'shock':element:impactStyle]||'hitForce';
        const burst={kit:burstKind,side:'hero',angle,height,heavy:critical||heavyHit,contactAt:time};
        effect('kit',edge.edgeX,edge.edgeZ,.55+weight*.6,.32,color,burst);
        if(look)effect('kit',edge.edgeX,edge.edgeZ,.55+weight*.6,.5,color,{...burst,kit:'hitLook',look});
      }
      // One split floor per swing, however many foes the blade passes through.
      // An attack skill splits it too: on each forceful landing, and now and
      // then under a skill that only grinds.
      const art=kind==='skill'&&maneuver?.kitSlot===0&&!maneuver.aug&&maneuver.kit!=='mastery-echo'&&!sung&&
        (tick?time-ruptureAt>1.2:(maneuver.kitHeavy||push>=.5)&&time-ruptureAt>.35);
      const mighty=!projectile&&(art||playerHit&&!tick&&(blade?.finisher||(maneuver?.level||0)>=3));
      if(mighty&&ruptureSweep!==(blade?.sweepId??time)){
        ruptureSweep=blade?.sweepId??time;ruptureAt=time;
        effect('kit',edge.edgeX,edge.edgeZ,1.5+weight*.9,1.1,color,{kit:'rupture',side:'hero',angle});
      }
      contact=effect('impact',e.x,e.z,sung?.34+weight*.30:.52+weight*.72,impactDuration(impactForm,weight),color,{
        angle,weight,critical,side:'hero',height,impactStyle,impactForm,impactOwner:e,periodicHit,heavyHit,
        ...edge,contactAt:time,sweepId:visual?.sweepId,sweepAngle:visual?.angle,
        swing:sector?{radius:sector.radius,dash:!!visual?.dash}:null,
        ...projectile,
        combo:visual?.combo||hero.combo,direction:visual?.direction||0,killed:e.hp===0,tick:tick||sung,
        targetBoss:!!e.boss,targetId:e.id,guarded:!!committed,weapon:hero.weapon,
        impactVariant:maneuver?.impactVariant??shot?.creatureKind,
        impactElement:maneuver?.impactElement??shot?.imbueElement??element,
        charge:maneuver?.level||0,finisher:!!blade?.finisher,look
      });
      markStrike(contact,kind,maneuver,support,releasedPower);
      // Instant line attacks have no travelling projectile in stepShots.
      if(maneuver?.kit==='sky-piercer'||maneuver?.arrowLine){
        contact.arrowStyle=maneuver.arrowLine?'star':'needle';
        if(maneuver.arrowLine)contact.impactElement=maneuver.arrowLine;
        traceArrow(contact,null,e,'through');
      }else if(maneuver?.kit==='arrow-rain')contact.arrowMode='rain';
      else if(maneuver?.kit==='feather-break'||maneuver?.kit==='snare')contact.arrowMode='burst';
    }else if(react){
      // A later wall or body slam has its own collision effect.
      e.hitForm='force';e.hitSide=e.hitDirection=0;
      e.hitHeavy=e.hitCritical=e.hitThrough=false;
    }
    const heavy=charged&&(maneuver?.level||0)>=3;
    if(directHit||kind==='companion'){
      cue('impact',weight,e,angle,blade?.finisher?'finisher':heavy?'heavy':undefined,
        {critical,weapon:kind==='companion'?'sword':hero.weapon,tick,passive:support,guarded:!!committed,
          x:contact.edgeX,z:contact.edgeZ,hitForm:contact.impactForm,killed:e.hp===0,
          sweepId:visual?.sweepId,hitKind:kind,charge:maneuver?.level||0});
    }
    if(heavy&&kind==='weapon'&&bloom('joy')&&time>=joyReady){
      joyReady=time+.45;
      zone(e,1.9,Math.max(4,points*.4),.06,GOLD);
    }
    const reflected=kind==='deflect';
    // Combine a short flurry in place. Keep critical and reflected hits
    // distinct, and bound a rolling total even under continuous damage.
    const labels=effects.filter(f=>f.target===e.id);
    const previous=labels.find(f=>f.reflected===reflected&&f.critical===critical&&
      f.duration-f.life<.22&&time-f.startedAt<.5);
    if(previous){
      previous.text=String(Number(previous.text)+damage);
      if(heavy){previous.heavy=true;previous.duration=.82}
      previous.life=previous.duration;previous.progress=0;
    }
    else{
      // Reuse the oldest slot. Never launch an older value upwards.
      const oldest=labels.length>=2?labels.reduce((a,b)=>a.startedAt<=b.startedAt?a:b):null;
      const lane=oldest?oldest.lane:labels[0]?.lane===0?1:0;
      if(oldest)effects.splice(effects.indexOf(oldest),1);
      const numbers=effects.filter(f=>f.target!==undefined);
      if(numbers.length>=12)effects.splice(effects.indexOf(numbers[0]),1);
      // Follow knockback and the final fall for the short lifetime of this
      // number. Keep the contact coordinates for effects without an actor.
      effect('text',e.x,e.z,.6,critical||heavy?.82:.64,GOLD,{text:String(damage),critical,heavy,reflected,target:e.id,numberOwner:e,startedAt:time,lane,
        healthHeight:enemyBarHeight(e)});
    }
    // The echo can hit different targets. Apply the boss bonus separately at its own contact.
    if(allowEcho && item('echo'))echoes.push({x:e.x,z:e.z,at:time+.36,damage:Math.max(1,Math.round(baseDamage))*.52});
    if(!passive)kit.onHit(e,kind,maneuver,damage>0,points);
    treePowers.contact(e,kind,maneuver,critical);mastery.contact(e,kind,maneuver,critical);
    kit.songs.contact(e,kind,maneuver,critical);if(e.boss)kit.songs.bossHurt(e,damage);
    gatePowers.contact(e,kind,maneuver,critical,charged);
    ladderPowers.contact(e,kind,maneuver,charged,damage);
    if(playerHit&&e.hp>0&&push>0&&(blade?.finisher||(maneuver?.level||0)>=2||maneuver?.kitHeavy))fling.hop(e,weight);
    if(e.hp===0){
      endEnemy(e,angle,e,false,{kind,maneuver});
      const depth=maneuver?.thrown||0;
      if(!e.boss&&!e.anchor&&!tick&&!support&&(playerHit||depth&&depth<flight.chain)){
        fling.throws(e,angle+(sweepPull||0),{heavy:!!blade?.finisher||!!maneuver?.kitHeavy,charge:maneuver?.level||maneuver?.kitChargeLevel||0,critical,weight,
          amount:(depth?points*.7:gracePower())*(depth?1:mastery.throwScale())},depth);
        effect('kit',e.x,e.z,.9+.8*e.flight.force,.45,GOLD,{kit:'launch',side:'hero',angle:e.flight.angle,weight:e.flight.force});
      }
      if(!depth)mastery.kill(e,kind,maneuver);
    }
    else if(e.boss){
      if(!e.poiseBroken&&(e.exposedUntil<=time||!e.exposedUntil)){
        const skillPoise=!passive&&kind==='skill'&&(e.skillPoiseAt??-1)<=time;
        if(skillPoise)e.skillPoiseAt=time+.15;
        const familiar=maneuver?.shot?.familiar||maneuver?.familiarArt;
        // The host shares one weapon contribution per half-second per boss.
        const weaponPoise=kind==='weapon'&&(!familiar||!(e.hostPoiseAt>time));
        const poise=charged?22:skillPoise?12:kind==='deflect'?28:weaponPoise?3:0;
        if(familiar&&weaponPoise)e.hostPoiseAt=time+.5;
        e.poise=(e.poise||0)+(poise+(maneuver?.poiseBonus||0))*(1+Math.max(0,hero.poisePower||0))/(1+.32*(e.stiffNeck||0));
        if(poise)e.poiseUntil=time+3;
        if(e.poise>=100){
          e.hitBreak=true;e.poise=0;e.stiffNeck=Math.min(4,(e.stiffNeck||0)+1);e.poiseBreakUntil=e.exposedUntil=time+1.65;
          if(e.phaseAnswered!==undefined)e.poiseBroken=true;
          if(!e.cast?.signature){
            clearBossCast(e);
          }
          ring(e,e.radius*1.8,TEAL,.50);cue('shatter',.9,e,angle);
        }
      }
      if(e.phaseAnswered===undefined)updateBossStage(e);
    }
    if(e.hp>0&&fullCharge&&fullSet('scout')&&(!e.boss||!(e.scoutReady>time))){
      e.exposedUntil=Math.max(e.exposedUntil||0,time+1.2);
      if(e.boss)e.scoutReady=time+scoutRecovery;
    }
    if(trait(e,'thorns')&&kind==='weapon'&&dist(e,hero)<1.5&&time>=e.reflectReady){
      e.reflectReady=time+1;damageHero(3,false,facing(e,hero),.9,null,'counter')
    }
    primeEdenFollowUp(maneuver?.edenPrimer,e);
    if(hero.weapon==='sword')swordFormHit(e,kind,maneuver);
    onHit?.({who:'enemy',damage,song:maneuver?.song,x:e.x,z:e.z,critical,angle,weight,kind,charged,boss:!!e.boss,passive:support,chargeLevel:maneuver?.level||0,
      tick,heavy:!!maneuver?.kitHeavy,sweepPull,height:contact?.height,
      impactForm:contact?.impactForm,edgeX:contact?.edgeX,edgeZ:contact?.edgeZ,contactAt:time,
      killed:e.hp===0,...(blade&&{sweepId:blade.sweepId,sweepAngle:blade.angle,direction:blade.direction,finisher:!!blade.finisher})});
    return contact;
  }
  function needsResponse(e){return e.phaseAnswered===false}
  function settleBossHealth(e){
    // Damage waits at the current phase floor and settles once the signature resolves.
    const floor=e.stage<e.answerStages
      ?Math.floor(e.maxHp*(e.answerStages-e.stage)/e.answerStages)
      :Number(needsResponse(e));
    const applied=Math.min(e.heldDamage,Math.max(0,e.hp-floor));
    e.hp-=applied;e.heldDamage-=applied;
    if(e.stage<e.answerStages&&e.hp===floor&&!needsResponse(e)){
      enterBossStage(e,e.stage+1);
      settleBossHealth(e);
    }
  }
  // An opening leaves a lord soft for its whole length, but only on its heels
  // for a moment. It gets up and swings while the wound is still open, and
  // for a while after that no second opening will stop it.
  function reeling(e){
    if(!e.boss)return true;
    if(e.poiseBreakUntil>time)return true;
    if(e.steeledUntil>time)return false;
    if(!(e.reelUntil>time-.05)){
      e.reelUntil=time+Math.min(e.exposedUntil-time,([1.35,1.0,.75][(e.stage||1)-1]??.75)*(1-.04*Math.min(5,rank)));
    }
    if(time<e.reelUntil)return true;
    e.steeledUntil=time+4.2;e.reelUntil=0;e.recover=Math.min(e.recover,.05);
    return false;
  }
  function completePattern(e,cast){
    if(e.phaseAnswered===undefined)return;
    e.poiseBroken=false;
    if(!cast.signature||cast.stage!==e.stage)return;
    e.completedPatterns.add(e.pattern);
    e.phaseAnswered=true;
    settleBossHealth(e);
    if(!e.hp)endEnemy(e,e.lastHitAngle,e,false,e.kitKillingHit);
  }
  function updateBossStage(e){
    const stage=e.hp<=e.maxHp/3?3:e.hp<=e.maxHp*2/3?2:1;
    if(stage>(e.stage||1))enterBossStage(e,stage);
  }
  function enterBossStage(e,stage){
    if(e.phaseAnswered!==undefined){
      e.phaseAnswered=false;
      e.responseTravel=0;
      e.recover=Math.min(e.recover,.35);
      e.poise=0;
    }
    e.stage=stage;
    if(e.score&&e.rotation){
      for(const key of Object.keys(e.score))
        if(key!=='finale'&&e.score[key].stage>1&&e.score[key].stage<=stage&&!e.rotation.includes(key))e.rotation.push(key);
    }
    if(e.falseIncarnation){
      effect('burst',e.x,e.z,1.6,.46,VIOLET,{hostile:true,side:'enemy'});
      effect('text',e.x,e.z,1,.76,VIOLET,{text:'거짓 형상이 흔들린다'});
      return;
    }
    if(e.role==='nicolas'){
      const center=room.spawn||{x:0,z:0};
      sanctuary={x:center.x,z:center.z,radius:stage===2?6.8:4.9,next:time+3.4};
      const lamps=[...(room.lights||[])].sort((a,b)=>dist(a,center)-dist(b,center));
      lamps.forEach((l,i)=>l.extinguished=i>=Math.max(1,Math.ceil(lamps.length*(stage===2?.68:.34))));
    }
    e.enraged=true;ring(e,2.35,RED,.54);
    effect('text',e.x,e.z,1,.75,RED,{bossPhase:true,numberOwner:e,healthHeight:enemyBarHeight(e),text:e.phaseAnswered===undefined?'분노':stage===3?'최후의 반격':'두 번째 공세'});
  }
  // A successful defense never enters the damage or red lighting paths.
  // Leave the contact where the attack was avoided or sent back.
  function defenseContact(angle,defense='block'){
    const y=hero.y||0,scale=hero.modelScale||1;
    effect('heroDefense',hero.x,hero.z,.84,.26,defense==='parry'?GOLD:TEAL,{
      defense,angle,height:y+(hero.mounted?1.9:1.05)*scale,impactBaseY:y,targetScale:scale,
      impactOwner:defense==='block'?hero:null});
  }
  function damageHero(points,projectile=false,angle=hero.angle+Math.PI,force=2.1,meleeSource=null,impactForm='force') {
    if(dead||hero.hp<=0)return;
    if(kit.parryActive()&&kit.parry(projectile,angle)){defenseContact(angle,'parry');return}
    if(guard>0){
      if(time>evadeUntil)weave?.block();
      const stance=activeUtility('greatsword');
      if(time<=evadeUntil){
        if(rewardEvade(true))defenseContact(angle,'evade');
        evadeUntil=-1;
      }
      else if(stance)blockWithGreatsword(stance,projectile,angle,meleeSource);
      else if(locked&&hero.weapon==='sword'&&activeUtility('sword')?.technique==='pilgrim-guard'&&swordWardEdge&&!swordWardEdge.used&&!swordWardEdge.blocked){
        swordWardEdge.blocked=true;swordWardEdge.until=time+3.7;
        recoverMana(7);
        if(selectedTechnique(hero,0)?.id==='dawn-reprisal')dawnReprisalUntil=time+3.2;
        flourish('utilityContact',hero,1.05,GOLD,.34,{kind:'sword',angle});
        defenseContact(angle);
        cue('block',.66,hero,angle);
        noteTechnique('방패 응전 · 공격 고유기',3.7);
      }
      return;
    }
    if(projectile&&(hero.faithShield||legendary('watch'))&&time>=shieldReady){
      shieldReady=time+(hero.faithShield?4:6);ring(hero,1.12,TEAL,.4);
      defenseContact(angle);
      if(legendary('watch')){
        const foe=nearestFoe(null,14);
        if(foe){
          const back=shoot(hero,facing(hero,foe),'hero',18,Math.max(18,points*3),14,GOLD,'bolt',.36,1);
          back.gearEffect=true;ring(hero,1.5,GOLD,.35);
        }
      }
      return;
    }
    if(projectile&&unique('dawnMirror')&&time>=dawnReady){
      dawnReady=time+8;
      ring(hero,1.25,GOLD,.38);
      defenseContact(angle);
      zone(hero,2.4,18+(hero.attackBonus||0)*.5,.14,GOLD,null,false,undefined,{gearEffect:true});
      cue('block',.7,hero,angle);return;
    }
    if(hero.fullArmor&&Math.random()<.20){guard=.3;ring(hero,1.16,GOLD,.38);defenseContact(angle);return}
    const intercepted=kit.incoming(points,projectile);
    if(intercepted.absorbed){guard=Math.max(guard,.25);defenseContact(angle);cue('block',.6,hero,angle);return}
    if(blessings.blocks()||treePowers.blocks()){defenseContact(angle);return}
    points=intercepted.points;
    if(blessings.braces()){points*=.4;force=0}
    if(hero.hp<=hero.maxHp*.35&&triggerPattern('shelter',Infinity)){
      protect(1.2);ring(hero,1.8,GOLD,.75);
      reactionMark(hero,'피난처',GOLD,'block');
      defenseContact(angle);
      return;
    }
    if(gearPowers.incoming()){defenseContact(angle);return}
    if(lanternPowers.brace()){points*=.65;force=0}
    points=mastery.incoming(points);
    const rooted=treePowers.incoming(points,projectile);
    points=gatePowers.incoming(rooted.points);
    if(rooted.steady)force=0;
    if(projectile&&triggerPattern('dew',3)){
      points*=.5;recoverMana(10);reactionMark(hero,'흡수',TEAL,'block');
    }
    if(triggerPattern('rime',4))frost(hero,3,1);
    if(meleeSource&&triggerPattern('recoil',3)){
      zone(hero,2.5,gracePower()*.82,.14,GOLD,null,false,undefined,{gearEffect:true});
      reactionMark(hero,'반향',GOLD,'block');
    }
    if(intercepted.steady||hero.weapon==='greatsword'&&calling>=2)force=0;
    if(force>0&&time-stillSince>=.5&&triggerLesson('rooted','밀려나지 않음',GOLD))force=0;
    const ward=hero.potionWardUntil>time?potions.ward.damageScale:1;
    const shelter=activeUtility(hero.weapon);
    const sheltered=shelter&&dist(shelter,hero)<=shelter.radius&&(!shelter.technique||shelter.technique==='origin'||freeLine(shelter,hero));
    const fieldDefense=sheltered?(projectile?shelter.projectileDefense??shelter.defense:shelter.defense)??0:0;
    const reed=unique('reedMail')&&hero.hp<=hero.maxHp*.60 ? .90 : 1;
    const gate=projectile&&unique('stoneGate') ? .84 : 1;
    const scriptureGuard=projectile?1-scriptureRate(hero.scriptureProjectileDefense):1;
    const stride=bloom('goodness')&&time-lastDashAt<.6?.70:1;
    const flock=flockNear(hero),wool=1-flock.count*(flock.ram?.1:.06);
    const incoming=points*wool*(1-clamp(hero.defense||0,0,.85))*ward*reed*gate*scriptureGuard*stride*(hero.incomingDamageMultiplier??1);
    const damage=Math.max(1,Math.round(incoming*(1-fieldDefense)));
    if(fieldDefense&&Math.round(incoming)>damage){
      flourish('utilityContact',hero,1.05,shelter.color,.35,{kind:shelter.kind,angle,mounted:hero.mounted});
      if(shelter.variant==='ground-standard'&&shelter.refinement&&shelter.standardReady){
        shelter.braced=true;
        noteTechnique('보루 반격 준비',Math.min(1.65,shelter.until-time));
      }
    }
    hero.hp=Math.max(0,hero.hp-damage);guard=.82;hitLeft=.24;
    lanternPowers.wounded(guard);
    treePowers.wounded(damage);kit.songs.wounded();
    gatePowers.wounded();
    ladderPowers.wounded();
    if(legendary('brazier')&&hero.hp>0&&hero.hp<hero.maxHp*.3&&time>=brazierReady){
      brazierReady=time+45;guard=Math.max(guard,2.5);
      flourish('summonSeal',hero,2.8,FIRE,.7);ring(hero,3,FIRE,.6);
      zone(hero,3,gracePower()*1.6,.2,FIRE,'fire',false,undefined,{gearEffect:true});
      noteTechnique('제단 불의 향로 · 2.5초 무적',2.5);
    }
    const weight=clamp(.39+damage*.025,.42,1);
    hero.hitAngle=angle;hero.hitWeight=weight;
    if(force>0){impulse(hero,angle,force);hero.stagger=Math.max(hero.stagger,.55)}
    effect('impact',hero.x,hero.z,.73+weight*.29,impactDuration(impactForm,weight),RED,{
      angle,weight,side:'enemy',heroHit:true,impactOwner:hero,impactForm,
      heavyHit:force>=4||damage>=hero.maxHp*.2,
      projectile:!!projectile,height:(hero.y||0)+(hero.mounted?1.9:1.05)*(hero.modelScale||1)});
    cue('impact',weight,hero,angle,undefined,{hurt:true});
    onHit?.({who:'hero',damage,x:hero.x,z:hero.z,angle,weight,kind:'weapon'});
    if(hero.hp===0 && (blessings.revive()||treePowers.rescue()))return true;
    if(hero.hp===0 && hero.reviveAvailable) {
      hero.reviveAvailable=false;hero.hp=hopeHealth(hero.maxHp);guard=2;
      ring(hero,2.7,GOLD,.8);onRevive?.({hp:hero.hp});return true;
    }
    if(hero.hp===0){dead=true;hero.move=hero.charge=0;locked=false;onLose?.()}
    return true;
  }
  function blockWithGreatsword(stance,projectile,angle,meleeSource){
    if(locked&&!hero.mounted&&stance.technique==='origin'&&pillarEmbers?.until>time&&!pillarEmbers.heated){
      pillarEmbers.heated=true;
      noteTechnique('받아낸 불길 · 2단계 이상 차지',pillarEmbers.until-time);
    }
    if(locked&&!hero.mounted&&stance.followThroughPower>0&&meleeSource&&!projectile){
      const heading=dist(hero,meleeSource)>.15?facing(hero,meleeSource):angle+Math.PI;
      if(Math.abs(delta(heading,hero.angle))<=Math.PI/3){
        ironFollowThrough={until:time+2.4,amount:stance.followThroughPower};
        stance.followThroughPower=0;
        noteTechnique('철갑 후속 베기 · 공격 고유기',2.4);
      }
    }
    if(time<wardImpactReady)return;
    wardImpactReady=time+.16;
    flourish('utilityBlock',hero,hero.mounted?1.65:1.26,FIRE,.32,{angle,mounted:hero.mounted});
    defenseContact(angle);
    cue('block',.58,hero,angle);
    if(projectile||!(stance.counter>0))return;
    const reach=stance.counterReach??2.65;
    const foe=enemies.find(e=>e.hp>0&&dist(hero,e)<=reach&&Math.abs(delta(facing(hero,e),angle+Math.PI))<1.12&&freeLine(hero,e));
    if(!foe)return;
    const power=stance.counter;stance.counter=0;
    sweepTechnique({x:hero.x,z:hero.z,angle:facing(hero,foe),radius:reach+.10,halfAngle:.90,amount:power,push:.62,color:FIRE,id:'iron-stance'});
  }
  function shoot(actor,angle,side,speed,damage,range,color,type='bolt',radius=.23,basePierce=0) {
    if(shots.length>=64){
      const oldest=shots.findIndex(p=>!p.cast);
      if(oldest>=0)shots.splice(oldest,1);
    }
    // Some shared blessings fire a light blade. A wand gives the same blessing
    // a spirit-bolt silhouette while keeping pierce and ember effects intact.
    const spiritBlade=side==='hero'&&hero.weapon==='wand'&&type==='crescent';
    const shot={id:nextShot++,type:spiritBlade?'bolt':type,side,angle,x:actor.x,z:actor.z,speed,damage,range,color,radius,travel:0,
      familiar:actor.ally,skill:side==='hero'&&actor===hero&&hero.skillPose>0,weight:type==='arrow'?.56:.49};
    if(side==='hero'){
      shot.weapon=hero.weapon;shot.awakened=!!hero.evolved;shot.riding=!!hero.mounted&&actor===hero;
      if(beat&&actor===hero)shot.beat=beat;
    }
    else shot.impactForm=type==='arrow'?'pierce':actor.profile?.element||(color===VIOLET?'spirit':'pierce');
    if(spiritBlade)shot.spiritBlade=true;
    if(basePierce)shot.pierce=basePierce;
    if(side==='hero'&&type==='arrow'&&hero.weapon==='bow'&&rune(0)){
      shot.pierce=Math.max(basePierce,arrowPierce(rune(0)));shot.needle=true;shot.damage*=1+.05*rune(0);shot.color='#9ffafa';
    }
    if(side==='hero'&&actor===hero&&type==='arrow'&&hero.weapon==='bow'){
      const mark=rollingTrail();
      if(mark?.dash&&mark.dash.distance>=mark.lateral&&time<=mark.dash.until)shot.rollingTrail=mark;
    }
    if(side==='hero'&&actor===hero&&legendary('reed'))shot.pierce=(shot.pierce||0)+1;
    if(side==='hero'&&actor===hero){
      shot.charged=hero.strikeCharge>0;
      shot.charge=hero.strikeCharge;
      shot.maneuver={level:hero.strikeCharge,dash:hero.strikeDash};
    }else if(actor.familiarArt)shot.maneuver={familiarArt:true};
    shots.push(shot);return shot;
  }
  function beginMotion(wind,duration,ready,resolve){
    attackMotion={start:time,contact:time+wind,finish:time+duration,ready:time+ready,resolve};
    hero.attack=1;hero.attackStage='gather';hero.attackProgress=0;hero.attackPhase=0;
  }
  const actionReadyAt=()=>Math.max(attackRecovery,attackMotion?.ready||0);
  function canRunAction(action){
    if(action.chain)return action.chain!==activeBladeChain()||time>=actionReadyAt();
    if(action.skill!==undefined&&time<skillReady[action.skill])return false;
    if(time>=actionReadyAt())return true;
    // Link different tools on the recovery frames only. Never trade away
    // a pending hit, the live edge of a swing or a travelling technique.
    if(hero.mounted||!attackMotion||attackMotion.resolve||kit.motionActive()||kit.spinning()||activeBlade)return false;
    const skill=action.skill!==undefined;
    if(skill&&hero.skillPose===action.skill+1)return false;
    const elapsed=time-attackMotion.contact;
    if(skill&&(action.skill===1||selectedTechnique(hero,action.skill)?.instant))return elapsed>=.055;
    if(skill===!!hero.skillPose||attackMotion.openingChain)return false;
    return elapsed>=.10&&time>=actionReadyAt()-.105;
  }
  const hasBufferedStrike=()=>inputBuffer.some(action=>action.skill===undefined);
  const strikeHeading=()=>Math.hypot(dx,dz)>.26?Math.atan2(dx,dz):null;
  function runAction(action){
    if(action.chain)return beginBladeLink(action.chain);
    if(action.skill!==undefined)return beginSkill(action.skill,action.heading);
    beginStrike(action.level,action.strike??nextStrike(),false,action.releasedHeading);
    return true;
  }
  function requestAction(action){
    // A skill pre-tapped near the end of its cooldown cannot block a
    // ready strike. Leave the waiting skill in the queue behind it.
    if((!inputBuffer.length||action.skill===undefined&&inputBuffer[0].skill!==undefined&&
        time<skillReady[inputBuffer[0].skill])&&canRunAction(action))return runAction(action);
    // Four quick taps may all arrive during the opening slash.
    if(inputBuffer.length>=(bell&&action.skill===undefined?3:inputBufferLimit))return false;
    // A second tap behind a queued strike takes the following beat, even
    // when both taps arrive before the queued strike starts.
    if(action.skill===undefined&&!action.level&&hasBufferedStrike())action.strike=null;
    inputBuffer.push(action);
    return true;
  }
  function groundBladeSweep(heavy,level,dashAttack){
    if(level&&hero.modifications?.includes('orbit'))return TAU;
    if(level===3&&!heavy)return Math.PI*163/90;
    if(level)return heavy?2*(1.24+level*.14):2*(1.28+level*.40);
    if(combo===3&&!bell)return 3.50;
    if(dashAttack)return 2.80;
    return heavy?1.76:Math.PI;
  }
  function strikeReach(level,dashAttack,imbue){
    return (bladeReach(hero.weapon,hero)+level*.44+(dashAttack?.48:0))*(imbue?.bladeReachScale??1);
  }
  function selectStrikeAim(level,dashAttack,imbue,releasedHeading=null){
    const bow=hero.weapon==='bow',mage=hero.weapon==='scales',summoner=hero.weapon==='wand',mounted=hero.mounted;
    const receiver=mage&&!mounted&&level>=2?unarmedReceiverField():null;
    const inputHeading=strikeHeading()??releasedHeading;
    if(mounted&&hero.weapon==='sword')return {foe:blinkTarget(directedFoe(inputHeading,8),8),inputHeading};
    if(mounted&&bow)return {foe:riderTarget(hero,18+level),inputHeading};
    const range=mage&&!mounted&&level>=2?13:bow||mage||mounted&&summoner?17:summoner&&level>=2?9.3+level:
      imbue?Math.max(5.6,strikeReach(level,dashAttack,imbue)+.35):5.6;
    let foe=receiver&&inputHeading===null?receiverAimTarget(receiver):null;
    foe??=bow&&!mounted?bowAttackTarget(inputHeading,range):directedFoe(inputHeading,range);
    if(!foe&&bow&&dashAttack&&!mounted&&!level)foe=bowAttackTarget(null,range);
    if(!foe&&bow&&level>=2&&inputHeading!==null){
      const dash=readyEagleDash(eagleWing());
      if(dash){
        const candidate=nearestFoe(null,range);
        if(candidate&&eagleLane(dash,candidate))foe=candidate;
      }
    }
    return {foe,inputHeading};
  }
  function previewAim(){
    if(dead||!locked||controls.marker===false||!enemies.length)return null;
    if(attackMotion?.resolve)return attackMotion.target?.hp>0?attackMotion.target:null;
    const level=bell&&(heldStrike??nextStrike())===4?3:chargeLevel();
    const utility=hero.weapon==='sword'&&!hero.mounted?activeUtility('sword'):null;
    const imbue=utility?.bladeReachScale?utility:null;
    return selectStrikeAim(level,time<dashStrike,imbue).foe;
  }
  function beginStrike(level,strike,automatic=false,releasedHeading=null){
    const bow=hero.weapon==='bow',heavy=hero.weapon==='greatsword',mage=hero.weapon==='scales',summoner=hero.weapon==='wand',mounted=hero.mounted;
    const dashAttack=time<dashStrike,melee=!bow&&!mage&&!summoner;
    // Resolve after the input buffer has assigned the actual beat. No
    // extra input is needed between the third beat and its held draw.
    const bellDraw=bell&&strike===4?level:0;
    if(bell)level=strike===4?3:0;
    const swordUtility=hero.weapon==='sword'&&!mounted?activeUtility('sword'):null;
    const imbue=swordUtility?.bladeReachScale?swordUtility:null;
    const {foe,inputHeading}=selectStrikeAim(level,dashAttack,imbue,releasedHeading);
    if(mounted&&bow&&!level&&!foe)return;
    aimed=foe?{target:foe,until:time+.50}:null;
    const nextAim=foe?facing(hero,foe):inputHeading??hero.angle;
    // Steering and target selection are immediate. The model turns into
    // its new facing during anticipation and arrives in time for contact.
    if(!mounted)hero.poseTurn=delta(hero.angle+hero.poseTurn,nextAim);
    hero.angle=nextAim;
    // Keep the slot reserved at press even if a held charge outlasts the combo window.
    if(level)combo=chargeStrike()&&!directDraw()?strike:1;
    else combo=dashAttack&&!automatic?1:strike;
    comboExpiry=time+(bell&&combo===3?1.4:.92);
    if(heavy&&!mounted&&level>=2&&activeBladeChain()?.taps===1)bladeChain=null;
    // A strike already queued before the hold can supply this beat too.
    if(autoChain&&heldStrike===combo)heldStrike=combo%comboLength()+1;
    const timing=melee&&!mounted&&!level&&!dashAttack?(heavy?greatswordCombo:swordCombo)[bell&&combo===3?0:combo-1]:null;
    const finisher=Boolean(timing?.bladeDuration);
    const haste=1+(level?0:.02*tempoBonus())+Math.max(0,hero.attackSpeed||0)+kit.attackHaste()+treePowers.haste()+mastery.haste()+ladderPowers.haste()+(hero.rushUntil>time?hero.rushSpeed||0:0)+(item('locks')&&hero.hp<=hero.maxHp*.5?.30:0);
    let wind=((dashAttack?.039:heavy?.082:bow?.061:.055)+level*.012)/Math.min(1.42,haste);
    let duration=Math.max(wind+.15,((heavy?.34:bow?.265:.29)+level*.027)/Math.min(1.42,haste));
    let recovery=heavy?.24:.17;
    if(bow&&!mounted&&!level){
      const tempo=Math.min(1.6,haste);
      wind=(dashAttack?.035:.055)/tempo;
      duration=.211/tempo;
      recovery=.115/tempo;
    }
    if(timing){
      wind=timing.wind/Math.min(1.42,haste);
      // The fixed recovery floor used to swallow most of War Cry's haste.
      recovery=(timing.recovery||recovery)/(heavy?Math.min(1.42,haste):1);
      duration=Math.max(wind+recovery,timing.duration/Math.min(1.42,haste));
    }
    // 뛰어들기: steering at a foe just out of reach closes the gap with the cut.
    const gap=foe&&melee&&!mounted&&inputHeading!==null?dist(hero,foe):0;
    const leap=gap>4&&gap<=5.5&&Math.abs(delta(facing(hero,foe),inputHeading))<.8&&freeLine(hero,foe,.35);
    if(leap){const extra=.030+.012*(gap-4);wind+=extra;duration+=extra}
    if(level>=2)recovery+=.035;
    const ready=Math.max(duration,wind+recovery);
    hero.combo=combo;hero.strikeCharge=level;hero.bellDraw=bellDraw;hero.strikeDash=dashAttack;hero.skillPose=0;
    hero.attackFinisher=finisher;
    hero.bladeGuardFrom=hero.bladeGuard===combo?hero.bladeGuardWeight:0;
    hero.bladeProgress=0;hero.bladeSweep=melee&&!mounted?groundBladeSweep(heavy,level,dashAttack):0;
    hero.bladeDirection=combo===2?-1:1;hero.bladeAngle=hero.angle;
    dashStrike=0;
    beginMotion(wind,duration,ready,()=>{
      // Mobility can leave a strike animation, while its commitment stays active.
      attackRecovery=Math.max(time+recovery,attackMotion.ready);
      // Count a released weapon before it can hit. A close bow shock and
      // a summoner's lash resolve here, while arrows and sweeps land later.
      if(mounted&&bow&&!level&&!riderTarget(hero,18))return;
      lanternPowers.weaponRelease(hero.angle);
      if(level){tempo=0;tempoUntil=0;tempoEpoch++}
      else if(weave||trainingRank(hero,'flurry'))beat={at:time,epoch:tempoEpoch,landed:!trainingRank(hero,'flurry'),onFoot:!mounted};
      if(mounted)resolveMountedStrike(level,foe,dashAttack);
      else resolveStrike(level,foe,dashAttack,timing?.bladeDuration,imbue,bellDraw);
      beat=null;
    });
    attackMotion.target=foe;
    if(leap){
      const reach=gap-(heavy?2.9:2.4),from={x:hero.x,z:hero.z};
      effect('trail',from.x,from.z,.5,.24,TEAL,{angle:hero.angle,toX:from.x+Math.sin(hero.angle)*reach,toZ:from.z+Math.cos(hero.angle)*reach});
    }
    if(foe&&(melee||(summoner&&level<2))&&!mounted&&(leap||dist(hero,foe)<=4&&freeLine(hero,foe,.35)))
      attackMotion.approach={distance:clamp(dist(hero,foe)-(heavy?2.9:leap?2.4:2.3),0,leap?3.1:1.65),progress:0,
        angle:hero.angle,duration:wind*(finisher?.72:1)};

  }
  function rangedShot(direction,speed,damage,range,color,type,radius,basePierce){
    const shot=shoot(hero,direction,'hero',speed,damage,range,color,type,radius,basePierce);
    if((hero.weapon==='bow'||hero.weapon==='scales')&&paired('scout'))shot.pierce=(shot.pierce||0)+1;
    return shot;
  }
  // Move a struck foe toward the blade's centre or a falling star. A
  // blocked path, a committed attack or a heavy target resists the pull.
  function drawToImpact(e,at,radius,force){
    if(e.hp<=0||e.boss||e.anchor||e.ward||e.rushTime>0||e.cast?.signature||e.cast?.motion||e.cast?.beat?.kind==='rush')return;
    const gap=dist(e,at);
    if(gap<.28||gap>radius||!conductiveLine(e,at))return;
    impulse(e,facing(e,at),Math.min(force,gap*6.4));
  }
  // A volley shares one contact. Piercing, side bolts and a spread hitting
  // the same foe can't multiply the chain, the mana return or the star.
  function astralContact(amount,riding){
    let spent=false;
    return from=>{
      if(spent)return;
      spent=true;
      if(riding){
        const at={x:from.x,z:from.z},radius=2.1,delay=.23,color='#d6baff';
        const span=blastRadius(radius,'shock');
        flourish('starfall',at,span,color,.56,{strikeAt:delay,technique:'night-star'});
        for(const e of enemies)drawToImpact(e,at,span+.82,8);
        later(delay,()=>{
          if(locked&&!dead)blast(at,radius,amount*.83,color,0,'shock',true,undefined,{terrainLineOfSight:true});
        });
        return;
      }
      let nearest=null,reach=4.6;
      for(const other of enemies){
        if(other===from||other.hp<=(other.heldDamage||0))continue;
        const gap=dist(from,other);
        if(gap<reach&&conductiveLine(from,other)){nearest=other;reach=gap}
      }
      if(nearest){
        effect('shock',from.x,from.z,.52,.30,VIOLET,{side:'hero',toX:nearest.x,toZ:nearest.z,link:0});
        damageEnemy(nearest,amount*.56,facing(from,nearest),.06,false,'skill',false,{element:'shock',color:VIOLET});
      }else{
        recoverMana(3);
        ring(hero,.72,'#d6baff',.25,'hero');
      }
    };
  }
  function resolveStrike(level,foe,dashAttack,finisherDuration,imbue,bellDraw) {
    const bow=hero.weapon==='bow', heavy=hero.weapon==='greatsword';
    const mage=hero.weapon==='scales',summoner=hero.weapon==='wand';
    const work=hero.modifications||[];
    const weaponDamage=heavy?21:bow?12:summoner?15:mage?14:16;
    // Build damage at the charge release so its projectiles and splash inherit it once.
    const chargePower=scriptureChargePower(level);
    const imbueFinale=!!imbue&&level===3;
    const imbuePower=imbueFinale?imbue.finisherPower:imbue?.basicPower??1;
    // Drawing a sword's last beat keeps the combo bonuses. The bell still
    // gets the third-beat bonus on its tap and resonates only on beat four.
    const keepsComboBonus=!level||hero.weapon==='sword';
    const comboPower=keepsComboBonus&&combo===(mage?4:3)?1.28:1;
    const amount=(weaponDamage+(+hero.attackBonus||0))*(hero.damageMultiplier||1)*(hero.evolved?1.18:1)*ridingDamage()*imbuePower*kit.basicPower()*
      strikePower(level)*chargePower*(1+bellDraw*.10)*comboPower*(dashAttack?1.36*(item('trumpet')?1.4:1):1)*(level===3&&hero.move<.05&&item('plumb')?1.2:1);
    const angle=hero.angle;
    const weight=clamp((heavy?.62:.35)+level*.15+(dashAttack?.17:0)+(!level&&combo>2?.11:0),0,1);
    const finisher=Boolean(finisherDuration)||imbueFinale||bell&&combo===4;
    if(bell&&combo===4){
      noteTechnique(bellDraw?'네 번째 종 · 모아치기 +'+bellDraw*10+'%':'네 번째 종 · 최대 모아치기',.95);
    }
    cue(level>=2&&!bow&&!mage&&!summoner?'slash':'swing',weight,hero,angle,finisher?'finisher':mage||summoner?'cast':undefined,{bell:bell&&combo===4});
    // 공명 마무리: the last blow of a string ripples ahead, and the ripple
    // changes shape with each rank.
    if(keepsComboBonus&&!bow&&combo===comboLength())resonate({x:hero.x+Math.sin(angle)*1.5,z:hero.z+Math.cos(angle)*1.5},amount);
    // 깊은 호흡 shows on every charged release: each rank adds a layer, and a
    // full charge reaches one layer further.
    const breath=Math.min(3,trainingRank(hero,'focus'));
    if(level>=2&&breath)effect('kit',hero.x+Math.sin(angle)*1.1,hero.z+Math.cos(angle)*1.1,.75+.15*breath,.5+.06*breath,
      {sword:'#ffdc8f',greatsword:'#ff9e60',bow:'#9ce8e5',scales:'#bc9cff',wand:'#a5f4c8'}[hero.weapon]||'#ffdc8f',
      {kit:'mastery',side:'hero',rank:Math.min(4,breath+(level===3?1:0))});
    if(mage&&level>=2){
      // The scales' charged release is a falling weight, not another bolt volley.
      kit.chargeFinisher('scales',level,angle,amount,foe);
    }else if(mage){
      const count=(combo===4?3:1)+(dashAttack?2:0);
      const plumb=activeUtility('scales'),plumbVolley=nextShot;
      const discharge=hero.evolved&&!level?astralContact(amount,false):null;
      for(let i=0;i<count;i++){
        const bolt=rangedShot(angle+(i-(count-1)/2)*.17,10+level,amount*(count===1?1:.82),scalesBoltRange,VIOLET,'bolt',.37);
        bolt.wingBolt=i!==(count-1)/2;
        if(discharge)bolt.kitOnHit=discharge;
        if(plumb?.plumbMarks&&!plumb.plumbSpent)Object.assign(bolt,{plumbField:plumb,plumbVolley});
      }
      const surge=kit.surgeBolts();
      if(surge)for(let k=0;k<surge.count;k++){
        const extra=rangedShot(angle+(k?.24:-.24),11,amount*surge.power,scalesBoltRange,'#ffe08a','bolt',.32,surge.pierce);
        extra.maneuver.surge=true;
      }
      if(hero.evolved && foe && combo===4)zone(foe,2.25,amount*.64,.31,VIOLET,null,false,undefined,{impactForm:'shock'});
    }else if(summoner){
      const cloud=cloudGuideField();
      const reply=spiritEcho?.variant==='echo-answer'&&spiritEcho.replyUntil>time?spiritEcho:null;
      const rally=level&&wandRally();
      if(level>=2){
        // For the summoner, charge training strengthens the blessing on the host
        // rather than the lash itself.
        const focus=focusPower();
        const awakened=heldInSlot(hero,'charge').reduce((sum,entry)=>sum+entry.rank,0);
        const buff=focus*chargePower*(1+.15*awakened);
        whipLash(level,angle,amount/(focus*chargePower),buff);
        const mark=foe&&dist(hero,foe)<14?foe:nearestFoe(angle,9);
        if(mark){
          commandFoe(mark,level>=3?6:4.5,true);
          const struck=allOutAttack(mark);
          if(struck)noteTechnique('총공격 · 소환수 '+struck,1.1);
        }
      }else{
        // The rod is a staff in close combat: a swing across the front.
        const reach=2.35+level*.3,half=level?1.45:1.15;
        const visualBlade=arcStrike(hero,reach,.24,TEAL,{weight:.45+level*.15,charge:level,sweep:(half+.25)*2,
          direction:hero.bladeDirection||1,sweepId:nextSweep++,contactInstant:true});
        breakNear(hero.x,hero.z,reach,angle,half);
        let guided=null,nearest=reach,answer=null;
        for(const e of enemies){
          const gap=dist(e,hero);
          if(e.hp<=0||gap>=reach+(e.hurtRadius??.4)||Math.abs(delta(facing(hero,e),angle))>half+.25||!freeLine(hero,e))continue;
          const before=(cloud||reply)&&!e.ward?e.hp-(e.heldDamage||0):null;
          damageEnemy(e,amount*1.12,facing(hero,e),.42,true,'weapon',level>0,{level,dash:dashAttack,visualBlade,impactStyle:'force',color:TEAL});
          if(before===null||before<=e.hp-(e.heldDamage||0))continue;
          if(cloud&&e.hp>0&&gap<nearest){guided=e;nearest=gap}
          if(reply&&canAnswerSpiritEcho(reply,e)&&(!answer||e===reply.target))answer=e;
        }
        if(guided)guideFamiliarTarget(cloud,guided);
        if(answer)answerSpiritEcho(reply,answer,level);
        // The staff also points: the struck (or aimed) foe becomes the host's target.
        const pointed=foe&&foe.hp>0&&dist(hero,foe)<9?foe:null;
        if(pointed){
          commandFoe(pointed,3.2);
          if(hero.evolved&&!level&&combo===2)hostVolley(pointed);
        }
        // The evolved rod answers with a shockwave at the end of the swing,
        // never a bolt: the summoner's own blows stay in arm's reach.
        if(hero.evolved){
          const spot={x:hero.x+Math.sin(angle)*(reach-.4),z:hero.z+Math.cos(angle)*(reach-.4)};
          effect('impact',spot.x,spot.z,1.2,.3,TEAL,{side:'hero'});
          // This is a secondary weapon hit, not another skill cast.
          zone(spot,1.25,amount*.6,.05,TEAL,null,false,undefined,{slotPower:'staffWave',impactForm:'spirit'});
        }
      }
      if(rally?.sparkReady){
        rally.sparkReady=false;
        const spot={x:hero.x+Math.sin(angle)*1.6,z:hero.z+Math.cos(angle)*1.6};
        flourish('summonSeal',spot,1.5,rally.color,.4,{art:'wand',spiritCount:1,technique:'spirit-haste'});
        zone(spot,1.7,amount*.75,.05,rally.color,null,false,undefined,{impactForm:'spirit'});
        for(const a of allies)if(a.summonId&&dist(a,hero)<9)rouseFamiliar(a,2.5,1.3,.4);
        noteTechnique('격려 · 근접 파동과 소환수 고무',.85);
      }
    }else if(bow&&level>=1){
      bowShock(level,angle,amount*bowDrawScale);
    }else if(bow){
      const arrow=rangedShot(angle,22,amount,17,dashAttack?TEAL:GOLD,'arrow',.29);
      arrow.featherCount=dashAttack?2:1;
      if(hero.evolved)Object.assign(arrow,{bowFlight:'stone',color:'#ecfbff',evolved:true});
      if(dashAttack){
        arrow.evolved=true;arrow.pierce=(arrow.pierce||0)+1;
        const spread=wingSpread(hero,foe);
        for(const off of [-spread,spread])rangedShot(angle+off,15,amount*.60,12,GOLD,'arrow');
      }
    }else{
      const reach=strikeReach(level,dashAttack,imbue);
      if(!foe||dist(hero,foe)>.98)impulse(hero,angle,1.18+weight*2.26);
      const duration=finisherDuration??(.22+weight*.09);
      const blade=arcStrike(hero,reach,duration,imbue?.color||(hero.evolved?TEAL:GOLD),{
        weight,charge:level,sweep:hero.bladeSweep,direction:hero.bladeDirection,blade:true,contactStart:time,sweepId:nextSweep++,finisher,
        imbueElement:imbue?imbue.frost?'frost':'fire':null,bladeReachScale:imbue?.bladeReachScale,imbueFinale
      });
      attackMotion.blade=blade;
      hero.bladeAngle=blade.angle;
      activeBlade={blade,previous:0,amount,imbue,poiseBonus:heavy&&level>=2?level*3:0,hit:new Set(),
        crossReady:imbueFinale&&['kindled-cross','kindled-brand'].includes(imbue.variant)};
      // Gather the first two blows into the existing crossing fire blades.
      if(heavy&&hero.evolved&&!level&&combo<=2){
        activeBlade.gather=techniqueStep(blade,angle,1.5,.18,true);
        activeBlade.poiseBonus=6;
      }
      if(imbue&&!imbueFinale)releaseEdenFollowUp(imbue,blade,amount,level);
      if(!heavy&&hero.evolved&&(level===3||!level&&combo===3))lifeBlade(angle,amount);
      if(!heavy&&level===0&&swordDodgeForm?.rank===3)releaseWatchTrace(angle,foe);
      if(imbueFinale){
        if(hero.utility===imbue)hero.utility=null;
        kit.imbueFinale(angle,amount);
        if(imbue.variant==='kindled-wave'||imbue.variant==='kindled-furrow')queueKindledBlades(activeBlade);
        noteTechnique(imbue.frost?'서리베기':'화염베기',1.1);
      }
      if(heavy){releasePillarEmbers(blade,amount);if(level>=2)kit.chargeFinisher('greatsword',level,angle,amount)}
      strikeContacts();
    }
    blessings.strike(level,combo,angle);
    gearPowers.strike(level,angle);
    lanternPowers.strike(level,angle);
    treePowers.strike(level,combo,angle);mastery.strike(level,angle);
    kit.basicStrike({angle,amount,level,foe});
    if(work.includes('fork')&&mage&&level){
      for(const off of [-.29,.29])rangedShot(angle+off,12,amount*.45,12,TEAL,'bolt',.28);
    }
    if(work.includes('fork')&&(bow||summoner)&&level){
      // A charged wave or staff blow splits its impact into two side shocks.
      const centre=foe&&dist(hero,foe)<3.4?foe:{x:hero.x+Math.sin(angle)*1.6,z:hero.z+Math.cos(angle)*1.6};
      for(const side of [-1,1])aftershock({x:centre.x+Math.cos(angle)*1.3*side,z:centre.z-Math.sin(angle)*1.3*side},1.4,2,amount*.8,TEAL);
    }
    if(work.includes('step')&&dashAttack)aftershock(foe||hero,2.5,2,amount,GOLD);
    if(dashAttack&&legendary('kiln')){
      // Fire falls from heaven on the struck spot and keeps burning.
      const spot=foe&&dist(hero,foe)<4?{x:foe.x,z:foe.z}:{x:hero.x+Math.sin(angle)*1.5,z:hero.z+Math.cos(angle)*1.5};
      flourish('starfall',spot,2.2,FIRE,.45,{strikeAt:.3});
      zone(spot,2.2,amount*1.2,.3,FIRE,'fire');
      for(let k=1;k<=3;k++)zone(spot,1.7,amount*.25,.3+k,FIRE,'fire',true);
    }
    if(level===3&&legendary('star')&&time>=sunReady){
      // 해야 머무르라: for two seconds the field stands still.
      sunReady=time+20;
      flourish('summonSeal',hero,4.2,GOLD,.9);ring(hero,6,GOLD,.8);
      for(const e of enemies){
        if(e.hp<=0)continue;
        if(e.boss){e.kitSlow=Math.max(e.kitSlowUntil>time?e.kitSlow||0:0,.6);e.kitSlowUntil=Math.max(e.kitSlowUntil||0,time+2)}
        else e.kitStunUntil=Math.max(e.kitStunUntil||0,time+2);
      }
      noteTechnique('해와 달이 머무릅니다 · 2초',2);
    }
    if(level===3&&foe&&hasPair(hero,'comet'))stars(foe,3,2,amount);
    if(level===3&&locked)releaseGraceStar(foe,amount);
    if(level&&item('prism'))for(const off of [-.23,.23])
      shoot(hero,angle+off,'hero',10+level,amount*.46,10+level,TEAL,'bolt',.33).impactForm='light';
  }
  // A life blade follows the actual clear path out. The return aims anew
  // at the pilgrim, letting a sidestep sweep across a second line of foes.
  function lifeBlade(angle,amount){
    const turn=techniqueStep(hero,angle,5.4,.14);
    const range=dist(hero,turn);
    if(range<.7)return;
    const send=(from,a,d,returning)=>{
      const blade=shoot(from,a,'hero',16,amount*.32,d,returning?'#ffe69e':'#8affd2','crescent',.38,12);
      Object.assign(blade,{lifeBlade:true,returning,skill:true,charged:false,charge:0,art:'sword',maneuver:null});
      if(returning)blade.kitOnHit=()=>{recoverMana(3);blade.kitOnHit=null};
      return blade;
    };
    const out=send(hero,angle,range,false);
    later(range/16+.03,()=>{
      if(!locked||dead||out.travel<range-.15||dist(turn,hero)<.25)return;
      send(turn,facing(turn,hero),Math.min(9,dist(turn,hero)+.18),true);
    });
  }
  function resonate(at,amount){
    const resonance=Math.min(3,trainingRank(hero,'resonance'));
    if(!resonance)return;
    const radius=1.3+.25*resonance,tint=resonance>=3?'#d9c2ff':'#fff3d2';
    zone(at,radius,amount*[0,.30,.45,.65][resonance],.12,tint,resonance>=3?'shock':null);
    effect('kit',at.x,at.z,radius,.45,tint,{kit:resonance>=3?'thunder':resonance>=2?'fusion':'nova',side:'hero',small:true,second:'#ffdc8f'});
  }
  const bowDrawScale=.72,repelChance=[0,.35,.55,.75];
  // One roll per foe per release, even if several mounted arrows converge.
  function repelWithBow(e,level){
    if(!e.hp||e.boss||e.anchor||e.rushTime>0||e.cast?.motion||e.cast?.beat?.kind==='rush'||e.cast?.signature&&e.windLeft>0)return;
    if(Math.random()>=repelChance[level])return;
    const angle=facing(hero,e);
    impulse(e,angle,6+level*2.5);
    flourish('utilityContact',e,.94,TEAL,.26,{kind:'bow',angle});
  }
  // Check the close-range escape before releasing the stored arrow.
  function bowShock(level,angle,amount){
    const radius=[0,2.15,2.65,3.05][level],half=level===1?1.25:Math.PI;
    const color=level===3?'#fff3d2':'#9ce8e5';
    guard=Math.max(guard,.16+level*.06);
    const visualBlade=arcStrike(hero,radius,.26,color,{weight:.7+level*.1,charge:level,sweep:half*2,
      direction:1,sweepId:nextSweep++,contactInstant:true});
    effect('kit',hero.x,hero.z,radius,.42,color,{kit:'fan',angle,side:'hero',spread:2*half});
    if(level>=2)effect('kit',hero.x,hero.z,radius,.6,color,{kit:'feathers',side:'hero'});
    if(level===3)ring(hero,radius,TEAL,.38,'hero');
    breakNear(hero.x,hero.z,radius,angle,half);
    let landed=0;
    for(const e of enemies){
      if(!(e.hp>0)||e.ally||dist(hero,e)>radius+(e.hurtRadius??.4)||!freeLine(hero,e))continue;
      if(Math.abs(delta(facing(hero,e),angle))>half)continue;
      const before=e.hp-(e.heldDamage||0);
      damageEnemy(e,amount,facing(hero,e),0,true,'weapon',true,
        {level,visualBlade,impactStyle:'force',color,poiseBonus:level*6});
      if(e.hp-(e.heldDamage||0)>=before)continue;
      if(e.hp>0){
        repelWithBow(e,level);
        kit.primeFeather(e,level===3?2:1);
      }
      landed++;
    }
    cue('impact',landed?.7+level*.1:.4,hero,angle,'heavy');
    if(landed)noteTechnique(level===3?'깃 두 개 · 속사로 마무리':'깃 표식 · 속사로 연계',1.15);
  }
  function mountedFault(blade,damage,color){
    // Successive eruptions share a hit set, even where the circles overlap.
    const hits=new Set(),radius=1.38;
    let last=blade;
    for(let n=0;n<3;n++){
      const at=techniqueStep(last,blade.angle,2,.18,true);
      if(dist(at,last)<.45)break;
      const delay=.09+.08*n;
      flourish('eruption',at,blastRadius(radius,'fire'),color,delay+.34,
        {strikeAt:delay,angle:blade.angle,fissure:true,technique:'crimson-fault'});
      // Apply fire to bodies, not three overlapping pools per swing.
      zone(at,radius,damage*.63,delay,color,'fire',true,hits,{poiseBonus:4,exposeTerrain:false});
      last=at;
    }
  }
  // The horse steers independently from its rider's aim. Give one arrow to
  // each visible foe before reusing a target in this volley.
  function riderTarget(from,reach,skip){
    let best=null;
    for(const e of enemies){
      if(e.hp<=(e.heldDamage||0)||skip?.has(e.id))continue;
      const gap=dist(from,e);
      if(gap<reach&&freeLine(from,e,.095)){best=e;reach=gap}
    }
    return best;
  }
  function riderVolley(damage,color,skill=false){
    const count=skill?10:3,range=18;
    const volleyHits=new Map(),offsets=[0,-.16,.16,-.30,.30];
    const targets=enemies.filter(e=>e.hp>(e.heldDamage||0)&&dist(hero,e)<range&&freeLine(hero,e,.095));
    if(!targets.length)return;
    targets.sort((a,b)=>dist(hero,a)-dist(hero,b));
    for(let i=0;i<count;i++){
      const foe=targets[i%targets.length];
      const arc=offsets[i%5]+(i>=5?.05:0);
      const strength=skill?(i<5?1:.82):(i?.72:1);
      const speed=skill&&i<5?18:21;
      const arrow=shoot(hero,facing(hero,foe)+arc,'hero',speed,damage*strength,range,color,'arrow',skill?.35:.33);
      Object.assign(arrow,{volleyHits,evolved:true,bowFlight:'homing',seek:foe,arc});
      arrow.pierce=(arrow.pierce||0)+(skill?2:1);
      if(skill){arrow.art='bow';arrow.strikeSkill='mounted-volley'}
    }
  }
  // A rider may steer away from a target while preparing the next cut. Check
  // the line again on contact, in case the target moved during the windup.
  let blinkOrigin=null;
  function blinkTarget(preferred,reach){
    if(preferred?.hp>(preferred?.heldDamage||0)&&dist(hero,preferred)<=reach&&conductiveLine(hero,preferred))return preferred;
    let target=null;
    for(const e of enemies){
      if(e.hp<=(e.heldDamage||0))continue;
      const gap=dist(hero,e);
      if(gap<=reach&&conductiveLine(hero,e)){target=e;reach=gap}
    }
    return target;
  }
  function blinkTo(point,color,skill){
    const r=hero.radius;
    if(dist(hero,point)<.25||!freeLine(hero,point,r,true))return false;
    if(enemies.some(e=>e.hp>0&&dist(e,point)<r+e.radius+.06)||
       room.hazards?.some(h=>dist(h,point)<h.r+r)||
       poison.some(pool=>pool.expires>time&&dist(pool,point)<1.45+r)||
       sanctuary&&dist(sanctuary,point)>sanctuary.radius-r)return false;
    if(skill!==2)blinkOrigin={x:hero.x,z:hero.z,until:time+hero.mountTime};
    effect('blinkCut',hero.x,hero.z,1,.32,color,{side:'hero',toX:point.x,toZ:point.z,angle:facing(hero,point),skill});
    hero.x=point.x;hero.z=point.z;
    hero.vx=hero.vz=velocityX=velocityZ=0;
    return true;
  }
  function blinkBehind(foe,color,skill=0){
    const target=blinkTarget(foe,skill?11:8);
    if(!target)return;
    const heading=facing(hero,target),gap=Math.max(1.38,target.radius+.96);
    // If a wall backs the enemy, try either flank and finally the near side.
    for(const offset of [0,1.38,-1.38,Math.PI]){
      const a=heading+offset;
      const point={x:target.x+Math.sin(a)*gap,z:target.z+Math.cos(a)*gap};
      if(conductiveLine(point,target)&&blinkTo(point,color,skill))break;
    }
    hero.bladeAngle=hero.angle=facing(hero,target);
    return target;
  }
  function mountedSwordArt(slot,target,amount,color){
    if(slot===1){
      const origin=blinkOrigin;blinkOrigin=null;
      if(!(origin&&origin.until>time&&blinkTo(origin,color,2))){
        const away=target?facing(target,hero):hero.angle+Math.PI;
        for(const gap of [3,2,1]){
          if(blinkTo({x:hero.x+Math.sin(away)*gap,z:hero.z+Math.cos(away)*gap},color,2))break;
        }
      }
      protect(1);
      ring(hero,1.55,color,.42,'hero');
      return;
    }
    blinkBehind(target,color,1);
    // The echoes remain at the landing point even as the rider moves on.
    const cut={x:hero.x,z:hero.z,angle:hero.angle,radius:3.28,halfAngle:1.59,mounted:true,
      id:'silver-cross',amount,push:.16,color};
    sweepTechnique(cut);
    for(const dir of [-1,1])delayed.push({at:time+(dir<0?.10:.22),
      cut:{...cut,angle:cut.angle+dir*.62,halfAngle:1.13,direction:dir,amount:amount*.76}});
  }
  // Capture the release point and power before dismount. Echoes belong to
  // this cast, even if the player is already moving or charging a new attack.
  function releaseMountFinale(){
    const {weapon}=hero,{color,finale}=horseLoadout(weapon);
    const strikeSkill='mount-finale';
    const power=gracePower()*(hero.evolved?1.15:1)*(1+.1*(clamp(hero.skillTier||1,1,3)-1));
    const origin={x:hero.x,z:hero.z,angle:hero.angle};
    protect(.65);
    cue('skill',1,hero,hero.angle,'attack');
    if(weapon==='sword'){
      blinkBehind(null,color,1);
      const cut={x:hero.x,z:hero.z,angle:hero.angle,radius:4.2,halfAngle:Math.PI,
        amount:power*2,push:.12,poiseBonus:8,color,id:'silver-finale'};
      sweepTechnique(cut);
      flourish('radiance',cut,cut.radius,color,.54);
      // Two crossing images cut back across the landing point. The rider
      // can move away immediately, without another forced teleport.
      for(const dir of [-1,1]){
        const from=techniqueStep(cut,cut.angle+dir*Math.PI/2,2,.32,true);
        const angle=cut.angle-dir*1.04;
        const ghost={...hero,...from,angle,mounted:false,mountTime:0,attackStage:'strike',
          attackPhase:.55,attack:.75,skillPose:0,strikeCharge:0,utility:null};
        later(dir<0?.14:.30,()=>{
          flourish('kit',from,1,color,.35,{kit:'mirror',ghost,ghostLife:.35});
          sweepTechnique({...cut,...from,angle,direction:dir,halfAngle:1.65,radius:5});
        });
      }
    }else if(weapon==='greatsword'){
      flourish('kit',origin,4,color,.42,{kit:'slam'});
      blast(origin,4,power*2.2,color,.34,'fire',true,undefined,{strikeSkill,poiseBonus:12,terrainLineOfSight:true});
      // The central vent and six spokes share one impact per enemy.
      const hitGroup=new Set();
      for(let n=0;n<=6;n++){
        const angle=origin.angle+n*TAU/6;
        const point=n?techniqueStep(origin,angle,3.9,.2,true):origin;
        if(n&&dist(origin,point)<1.5)continue;
        const delay=n?.36:.23,radius=n?2.25:2.65;
        flourish('eruption',point,blastRadius(radius,'fire'),color,delay+.4,
          {strikeAt:delay,angle,fissure:!!n,technique:'crimson-fault'});
        zone(point,radius,power*3.3,delay,color,'fire',true,hitGroup,{strikeSkill,poiseBonus:14,exposeTerrain:false});
      }
    }else if(weapon==='bow'){
      flourish('kit',origin,3.2,color,.72,{kit:'feathers'});
      // Reacquire between waves. Repeated hits on one boss fall off using
      // the same volley accounting as the ordinary mounted attack.
      const volley=()=>{
        const targets=enemies.filter(e=>e.hp>(e.heldDamage||0)&&dist(origin,e)<18&&freeLine(origin,e,.095))
          .sort((a,b)=>dist(origin,a)-dist(origin,b));
        if(!targets.length)return;
        const volleyHits=new Map();
        for(let n=0;n<5;n++){
          const seek=targets[n%targets.length],arc=(n-2)*.34;
          const arrow=shoot(origin,facing(origin,seek)+arc,'hero',24,power*.97,20,color,'arrow',.36,1);
          Object.assign(arrow,{art:'bow',riding:true,evolved:true,skill:true,followUp:true,strikeSkill,
            bowFlight:'homing',seek,arc,volleyHits,split:true});
        }
        flourish('bladeWind',origin,2.3,color,.27);
      };
      volley();later(.16,volley);later(.32,volley);
    }else{
      const {x,z}=riderTarget(origin,12)||origin;
      const at={x,z};
      if(weapon==='scales'){
        for(const enemy of enemies)drawToImpact(enemy,at,6,11);
        for(const second of [false,true]){
          const delay=second?.69:.28,radius=second?4.6:3.5;
          flourish('starfall',at,blastRadius(radius,'shock'),color,delay+.34,{strikeAt:delay,technique:'night-star'});
          later(delay,()=>{
            blast(at,radius,power*(second?3.6:2.4),color,second?.64:0,'shock',true,undefined,
              {strikeSkill,poiseBonus:8,terrainLineOfSight:true});
            if(!second)for(const enemy of enemies)drawToImpact(enemy,at,6,11);
          });
        }
      }else{
        let voices=0;
        for(const a of allies){
          if(!a.summonId||a.hp<=0)continue;
          a.hp=Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.5));
          ring(a,.9,color,.55,'hero');
          if(!freeLine(a,at)||dist(a,at)>15)continue;
          effect('shock',a.x,a.z,.54,.46,color,{side:'hero',toX:x,toZ:z,link:0});
          voices++;
        }
        flourish('summonSeal',at,2.6,color,.56,{art:'wand',spiritCount:Math.max(1,voices)});
        blast(at,3.2,power*1.75,color,.08,null,true,undefined,{strikeSkill,impactForm:'spirit'});
        flourish('summonSeal',at,blastRadius(4.6),color,.92,{echo:true,variant:'echo-nova',strikeAt:.4});
        zone(at,4.6,power*(3.25+.25*Math.min(5,voices)),.4,color,null,true,undefined,{strikeSkill,impactForm:'spirit',poiseBonus:12});
      }
    }
    cue('impact',1,hero,hero.angle,'heavy');
    noteTechnique(finale,1.6);
  }
  function resolveMountedStrike(level,foe,dashAttack){
    const weapon=hero.weapon,{color}=horseLoadout(weapon);
    if(weapon==='sword')foe=blinkBehind(foe,color);
    const angle=hero.angle,weight=.54+.11*level;
    const power={sword:22,greatsword:28,bow:19,scales:20,wand:19}[weapon];
    const damage=(power+(hero.attackBonus||0))*(hero.damageMultiplier||1)*(hero.evolved?1.30:1)*
      strikePower(level)*scriptureChargePower(level)*(dashAttack?1.28:1);
    const target=foe?.hp>0?foe:hero;
    cue(level>=2&&weapon==='greatsword'?'slash':'swing',weight,hero,angle,'mounted');
    if(weapon==='sword'){
      const radius=2.75+.25*level,halfAngle=1.48+.46*level;
      const blade=arcStrike(hero,radius,.26,color,{weight,sweep:halfAngle*2,
        blade:true,contactStart:time,contactInstant:true,sweepId:nextSweep++});
      const contact={x:blade.x,z:blade.z,radius,angle:blade.angle,halfAngle};
      breakNear(contact.x,contact.z,radius,contact.angle,halfAngle);
      for(const enemy of enemies)if(enemy.hp>0&&bladeTouches(contact,enemy)&&conductiveLine(contact,enemy)){
        damageEnemy(enemy,damage,facing(contact,enemy),enemy.boss?.08:.19,true,'weapon',level>0,{level,dash:dashAttack,blade});
      }
    }else if(weapon==='greatsword'){
      const radius=3.60+.46*level,halfAngle=level?1.78:1.10;
      impulse(hero,angle,2+.55*level);
      const blade=arcStrike(hero,radius,.31,color,{
        weight,sweep:halfAngle*2,blade:true,contactStart:time,contactInstant:true,sweepId:nextSweep++
      });
      const contact={x:blade.x,z:blade.z,radius:blade.radius,angle:blade.angle,halfAngle:blade.sweep*.5};
      breakNear(contact.x,contact.z,contact.radius,contact.angle,contact.halfAngle);
      for(const enemy of enemies)if(enemy.hp>0&&bladeTouches(contact,enemy)&&freeLine(contact,enemy)){
        damageEnemy(enemy,damage,facing(contact,enemy),enemy.boss?.19:.76,true,'weapon',level>0,{level,dash:dashAttack,blade});
      }
      mountedFault(blade,damage,color);
      if(level>=2||dashAttack)zone(target,2.20,damage*.66,.18,color,'fire');
    }else if(weapon==='bow'){
      if(level)bowShock(level,angle,damage*bowDrawScale);
      else riderVolley(damage,color);
    }else if(weapon==='scales'){
      const star=astralContact(damage,true);
      for(const off of [-.24,0,.24]){
        const bolt=shoot(hero,angle+off,'hero',13+level,damage*(off?.67:1),14,color,'bolt',.40);
        bolt.kitOnHit=star;bolt.wingBolt=!!off;
      }
      if(level||dashAttack)zone(target,1.55+.18*level,damage*.68,.21,color,'shock');
    }else{
      const offsets=level?[-.32,0,.32]:[-.13,.13];
      for(const off of offsets){
        const bolt=shoot(hero,angle+off,'hero',13+level,damage*.78,13,color,'bolt',.42);
        if(level>=2||dashAttack)bolt.burstOnHit=true;
      }
      if(level||!allies.length)summon(level>=2?2:1,1.30,2);
      const mark=foe?.hp>0?foe:nearestFoe(null,13);
      if(mark&&hero.mounted&&freeLine(hero,mark)){
        commandFoe(mark,3.2);
        hostVolley(mark);
      }
    }
    blessings.strike(level,combo,angle);
    gearPowers.strike(level,angle);
    lanternPowers.strike(level,angle);
    treePowers.strike(level,combo,angle);mastery.strike(level,angle);
    if(level===3&&locked)releaseGraceStar(foe,damage);
  }
  function strikeContacts(){
    const swing=activeBlade;
    if(!swing)return;
    const {blade}=swing;
    const head=bladeHead(blade,time);
    if(head<=swing.previous)return;
    const halfSweep=blade.sweep*.5;
    const contact={x:blade.x,z:blade.z,radius:blade.radius,
      angle:blade.angle+blade.direction*halfSweep*(head+swing.previous-1),
      halfAngle:halfSweep*(head-swing.previous)};
    swing.previous=head;
    hero.bladeProgress=head;
    if(head>=1)activeBlade=null;
    breakNear(contact.x,contact.z,contact.radius,contact.angle,contact.halfAngle);
    const level=blade.charge,dash=blade.dash,strong=level>0||dash;
    if(hero.weapon==='greatsword'){
      if(anvilFault)releaseAnvilFault(blade,contact);
      if(level>=2)chargeRelayStandard(contact,blade,swing.amount);
    }
    for(const e of enemies){
      if(e.hp<=0||swing.hit.has(e.id)||!bladeTouches(contact,e)||!freeLine(blade,e))continue;
      const push=e.boss ? .17+level*.058 : strong ? .245+blade.weight*.51 : .10+blade.weight*.22;
      const gather=swing.gather&&!e.boss&&!e.ward&&!e.anchor;
      landBlade(swing,e,swing.amount*(1.2-Math.min(.22,dist(blade,e)*.06)),gather?0:push,contact);
      if(gather)drawToImpact(e,swing.gather,blade.radius+1.5,7);
    }
  }
  function landBlade(swing,e,amount,push,sector){
    const {blade,imbue}=swing,{charge:level,dash}=blade;
    swing.hit.add(e.id);
    if(level>0&&paired('watchman')&&time>=watchmanReady){
      watchmanReady=time+wardRecovery;
      guard=Math.max(guard,wardSeconds);
      hero.aegisUntil=Math.max(hero.aegisUntil,time+wardSeconds);
      if(fullSet('watchman'))zone(hero,2.2,14+(hero.attackBonus||0)*.4,.02,GOLD);
    }
    // Reward committing to the heavy third swing during the opening.
    // Only the physical blade benefits, not its evolved fire waves.
    if(blade.weapon==='greatsword'&&blade.finisher&&!level&&!dash&&e.exposedUntil>time)amount*=1.25;
    const infused=imbue&&!e.ward;
    if(infused&&imbue.frost)chillEnemy(e,imbue.chill);
    const health=e.hp-(e.heldDamage||0),angle=facing(blade,e);
    damageEnemy(e,amount,angle,push,true,'weapon',level>0,{
      level,dash,poiseBonus:swing.poiseBonus,blade,sector,impactElement:infused?blade.imbueElement:null,
      element:infused&&!imbue.frost?'fire':null
    });
    if(infused&&e.hp-(e.heldDamage||0)<health){
      flourish('utilityContact',e,level?.91:.61,imbue.color,.31,{kind:'sword',frost:imbue.frost,angle});
      if(swing.crossReady){swing.crossReady=false;queueKindledBlades(swing,e)}
      if(!imbue.frost&&!blade.imbueFinale)mechanics.expose('fire',e,.65,'hero',Math.min(1.8,.7+amount*.014));
    }
  }
  function queueKindledBlades({imbue,blade,amount,hit},enemy){
    // Allow the long sword to make contact first. All paths share its hit set.
    const at=blade.contactStart+blade.duration;
    const {refinement,variant,color}=imbue;
    const flags={variant,color,element:blade.imbueElement,chillOnHit:imbue.frost?imbue.chill:0,exclusiveHits:hit};
    if(variant==='kindled-furrow'){
      const mark=imbue.formMark;
      const point=mark&&dist(blade,mark)<=6.2&&freeLine(blade,mark,.18,true)?mark:techniqueStep(blade,blade.angle,2.3,.17,true);
      const far=techniqueStep(point,blade.angle,refinement>=2?2.05:1.32,.18,true);
      const first=refinement===3&&point===mark?facing(point,blade):blade.angle;
      delayed.push({at,swordFormCut:{...flags,from:point,angle:first,range:2.65,radius:.55,pierce:1,amount:amount*.58}});
      if(refinement&&dist(point,far)>.40)delayed.push({at:at+.14,swordFormCut:{...flags,from:far,angle:blade.angle,range:2.75,radius:refinement>=2?.69:.46,pierce:1,amount:amount*.48}});
      return;
    }
    if(variant==='kindled-brand'){
      const from={x:enemy.x,z:enemy.z},range=refinement>=2?5.8:4.2;
      const preferred=imbue.formTarget;
      const foe=preferred!==enemy&&preferred?.hp>0&&dist(from,preferred)<=range&&freeLine(from,preferred,.12)
        ?preferred:otherSwordTarget(from,new Set([...hit,enemy.id]),range);
      if(foe)delayed.push({at,swordFormCut:{...flags,from,angle:facing(from,foe),range:dist(from,foe)+1.8,radius:.38,
        pierce:refinement?1:0,amount:amount*.60,swordForm:refinement===3?{chain:1,range:3.2,excluded:hit}:null}});
      else if(enemy.hp>0)delayed.push({at,swordFormCut:{...flags,exclusiveHits:new Set(),from:blade,angle:facing(blade,enemy),range:dist(blade,enemy)+.95,
        radius:.42,pierce:0,amount:amount*.45}});
      return;
    }
    if(!enemy){
      const extra=Math.min(refinement,2);
      delayed.push({at,formCrescent:{...flags,from:blade,angle:blade.angle,range:6.8+.8*extra,
        radius:.46,pierce:1+extra,amount:amount*.72,swordForm:refinement===3?{chain:1,range:4,excluded:hit}:null}});
      return;
    }
    for(const side of [-1,1]){
      const approach=blade.angle+side*Math.PI*.5;
      const from=techniqueStep(enemy,approach,1.42+.4*refinement,.14);
      if(dist(from,enemy)<.36||!freeLine(from,enemy,.11))continue;
      delayed.push({at,formCrescent:{...flags,from,angle:approach+Math.PI,range:3.25+.9*refinement,
        radius:.39,pierce:1,amount:amount*.44}});
    }
  }
  function primeEdenFollowUp(eden,enemy){
    if(!eden||hero.mounted||eden!==activeUtility('sword'))return;
    if(eden.variant==='kindled-furrow'||eden.variant==='kindled-brand'){
      eden.formMark={x:enemy.x,z:enemy.z};eden.formTarget=enemy;
    }
    if(eden.followUsed||eden.followReady>time)return;
    eden.followReady=Math.min(time+4,eden.until);
    noteTechnique(eden.mechanicRank?'불씨 잇기 · 평타 / 1·2단계':'불씨 잇기 · 평타',eden.followReady-time);
  }
  function releaseEdenFollowUp(eden,blade,amount,inputLevel){
    const rank=eden.mechanicRank;
    if(eden!==activeUtility('sword')||!(eden.followReady>time)||eden.followUsed||inputLevel>0&&rank===0)return;
    const {angle}=blade,element=blade.imbueElement;
    const end=techniqueStep(blade,angle,5.3,.20),range=dist(blade,end);
    if(range<.34)return;
    eden.followUsed=true;
    const cut={from:blade,angle,range,radius:.46,pierce:1,amount:amount*1.05,element,variant:'eden-follow-up'};
    const at=blade.contactStart+blade.duration*.82;
    delayed.push({at,formCrescent:cut});
    if(rank===2)delayed.push({at:at+range/16+.06,formCrescent:{...cut,from:end,angle:angle+Math.PI,amount:cut.amount*.80}});
    noteTechnique(rank===2?'돌아오는 불씨':'불씨 잇기',.85);
  }
  function stepAttack(){
    if(attackMotion){
      const motion=attackMotion;
      if(motion.approach&&motion.resolve){
        const assist=motion.approach,p=clamp((time-motion.start)/assist.duration,0,1);
        const step=(p-assist.progress)*assist.distance;assist.progress=p;
        if(step>0)shift(hero,Math.sin(assist.angle)*step,Math.cos(assist.angle)*step,.35);
      }
      hero.attackProgress=clamp((time-motion.start)/(motion.finish-motion.start),0,1);
      hero.attack=1-hero.attackProgress;
      if(time>=motion.contact&&motion.resolve){
        const resolve=motion.resolve;motion.resolve=null;
        hero.attackStage='strike';resolve();
      }
      if(hero.attackStage==='gather')hero.attackPhase=clamp((time-motion.start)/(motion.contact-motion.start),0,1);
      else if(hero.attackStage==='strike'){
        const blade=motion.blade,start=bladeFront(0);
        const phase=blade?(bladeHead(blade,time)-start)/(1-start):(time-motion.contact)/quickStrikePhase;
        if(phase<1)hero.attackPhase=clamp(phase,0,1);
        else{
          hero.attackStage='recover';
          motion.recoverAt=blade?time:motion.contact+quickStrikePhase;
        }
      }
      if(hero.attackStage==='recover')hero.attackPhase=clamp((time-motion.recoverAt)/(motion.finish-motion.recoverAt),0,1);
      if(time>=motion.finish){attackMotion=null;hero.attackStage=null;hero.attackFinisher=false}
    }
    hero.kickPose=hero.kickUntil>time?Math.sin(clamp((hero.kickUntil-time)/.36,0,1)*Math.PI):0;
    while(inputBuffer.length&&canRunAction(inputBuffer[0]))runAction(inputBuffer.shift());
    if(autoChain&&!inputBuffer.length&&time>=Math.max(autoChain.ready,actionReadyAt())){
      if(canChargeStrike(heldStrike)){
        // Carry the last part of the preceding swing into the draw.
        // A quick tap that ends before this handoff still spends one beat.
        const carry=autoChain.committed?.16:0;
        autoChain=null;startCharge(carry);
      }else{
        autoChain.committed=true;
        beginStrike(0,heldStrike,true);
      }
    }
  }
  function moveHero(dt){
    hero.dashLand=Math.max(0,hero.dashLand-dt/.16);
    stepAttack();
    guard=Math.max(0,guard-dt);hitLeft=Math.max(0,hitLeft-dt);
    hero.chill=Math.max(0,(hero.chill||0)-dt);
    const magnitude=Math.hypot(dx,dz), running=heldRun!==null&&time-heldRun>.13;
    const ridingSpeed=hero.mounted?1.28+saddleRank()*.03:1;
    let groundSpeed=0;
    const skillMotion=kit.stepMotion(dt);
    if(skillMotion){velocityX=velocityZ=0;groundSpeed=kit.dashPose()?8:0}
    else if(dashLeft>0){
      const step=Math.min(dt,dashLeft);
      const speed=15.3*(hero.mounted?1.12+saddleRank()*.03:1);
      shift(hero,Math.sin(dashAngle)*speed*step,Math.cos(dashAngle)*speed*step,.35);
      const rolling=hero.weapon==='bow'?rollingTrail()?.dash:null;
      if(rolling)rolling.distance=Math.max(rolling.distance,dist(rolling,hero));
      dashLeft-=step;
      if(dashLeft<=0){hero.dashLand=1;gearPowers.dash();lanternPowers.dashEnd();treePowers.dashEnd();mastery.dashEnd();ladderPowers.dashEnd();kit.songs.dashEnd()}
      const wing=eagleWing(),glide=wing?.eagleDash;
      if(glide&&glide.started===lastDashAt){
        glide.dx=hero.x-glide.x;glide.dz=hero.z-glide.z;
        if(dashLeft<=1e-6&&readyEagleDash(wing))noteTechnique('날개 · 2단계 이상 발사',Math.min(1.8,wing.until-time));
      }
      if(dashLeft<=1e-6&&dashOrigin){
        if(locked)releaseDashRift(dashOrigin);
        dashOrigin=null;
      }
      if(time>=cinderAt){
        const back=.8;effect('trail',hero.x-Math.sin(dashAngle)*back,hero.z-Math.cos(dashAngle)*back,.35,.26,hero.mounted?GOLD:TEAL,
          {angle:dashAngle,toX:hero.x,toZ:hero.z});
        if(item('cinder'))mechanics.expose('fire',hero,.7,'hero',1.15+hero.attackBonus*.037,{trail:'cinder'});
        cinderAt=time+.068;
      }
    }else{
      const wind=activeUtility('bow'),spiritStride=hero.weapon==='wand'&&!hero.mounted?activeUtility('wand')?.speed??0:0;
      const speed = (running ? 8.9*(item('sandal')?1.12:1) : 6.20) * ridingSpeed * (1+Math.max(0,hero.speedBonus||0)+kit.moveBonus()) *
        (1+(wind?.speed||0)+spiritStride) * (hero.chill>0?.81:1) * (1-hero.stagger*.19) * (time<tailwindUntil?1.2:1);
      const traction=hero.chill>0?.40:1;
      // A change of intent should turn the next step, including a 180° reversal.
      // Chilled movement keeps its longer braking distance.
      const reversing=velocityX*dx+velocityZ*dz<-.1;
      const response=1-Math.exp(-(reversing?158:magnitude>.015?62:110)*dt*traction);
      velocityX += (dx * speed - velocityX) * response;
      velocityZ += (dz * speed - velocityZ) * response;
      const walkSpeed = Math.hypot(velocityX, velocityZ);
      if(walkSpeed > .035) {
        const {x,z}=hero;
        const moved=shift(hero,velocityX*dt,velocityZ*dt,.35);
        groundSpeed=Math.hypot(hero.x-x,hero.z-z)/dt;
        const turn=delta(Math.atan2(velocityX,velocityZ),hero.angle);
        hero.turn+=(clamp(turn*.68,-1,1)-hero.turn)*(1-Math.exp(-13*dt));
        // Quick swings keep their original steering window while the pose
        // follows the rest of the live sweep. The finisher already waits.
        const steerDuringSweep=attackMotion?.blade&&!attackMotion.blade.finisher&&
          (time-attackMotion.contact)/quickStrikePhase>=1;
        if((!attackMotion||hero.attackStage==='recover'||steerDuringSweep)&&!kit.spinning())hero.angle+=turn*(1-Math.exp(-(Math.abs(turn)>1.68?41:30)*dt));
        if(moved&&hero.mounted&&time>=hoofReady){
          const behind={x:hero.x-Math.sin(hero.angle)*.55,z:hero.z-Math.cos(hero.angle)*.55};
          effect('hooves',behind.x,behind.z,.53,.32,saddleRank()?GOLD:'#caa28a',{angle:hero.angle});
          cue('hoof',running?.39:.26,hero);
          hoofReady=time+(running?.20:.28);
        }
      }
    }
    if(lesson?.id==='rooted'&&(magnitude>.015||groundSpeed>.035||skillMotion||hero.vx||hero.vz))stillSince=time;
    if(chargeStart!==null&&!attackMotion&&magnitude<.025){
      const nearest=nearestFoe();if(nearest)hero.angle+=delta(facing(hero,nearest),hero.angle)*(1-Math.exp(-18*dt));
    }
    if(magnitude<.025)hero.turn*=Math.exp(-dt*12);
    hero.move = dashLeft > 0||kit.dashPose() ? 1 : clamp(Math.hypot(velocityX,velocityZ) / 4.4, 0, 1);
    hero.sprint=running&&magnitude>.10;
    // Feet follow distance actually covered. Steering still responds when the
    // hero meets a wall, while the stride settles instead of walking in place.
    const blend=1-Math.exp(-(hero.travelX*dx+hero.travelZ*dz<0?36:23)*dt);
    const strideScale=hero.mounted||skillMotion||dashLeft>0||magnitude<.015?0:
      clamp(groundSpeed/4.4,0,1)/Math.max(4.4,Math.hypot(velocityX,velocityZ));
    hero.travelX+=(velocityX*strideScale-hero.travelX)*blend;
    hero.travelZ+=(velocityZ*strideScale-hero.travelZ)*blend;
    hero.gaitMove=(hero.gaitMove??0)+ (clamp(groundSpeed/4.4,0,1)-(hero.gaitMove??0))*blend;
    hero.sprintBlend=(hero.sprintBlend??0)+ (Number(hero.sprint)-(hero.sprintBlend??0))*blend;
    if(hero.mounted){
      hero.phase=(hero.phase+dt*groundSpeed*.29)%1;
      delete hero.strideLength;delete hero.strideWeight;
    }else{
      // A cycle spans two steps, measured in the rig's own units. Short
      // steps at low stick pressure need a shorter cycle, too. Smooth
      // changes in reach without delaying actual motion or steering.
      const speed=groundSpeed/(hero.modelScale||1);
      const length=Math.min(5.4,1.1*speed**.58);
      // Keep the last contact window while braking. Shrinking the stride
      // here would push a trailing boot backwards just before it lands.
      const rolling=magnitude>.015&&speed>.035;
      hero.strideWeight=clamp((hero.strideWeight??0)+dt*(rolling?8:-5.5),0,1);
      if(rolling){
        const previous=hero.strideLength||length;
        hero.strideLength=previous+(length-previous)*(1-Math.exp(-18*dt));
      }else if(!hero.strideWeight)hero.strideLength=0;
      hero.phase=(hero.phase+dt*Math.min(3.2,speed/Math.max(.2,hero.strideLength)))%1;
    }
    hero.hit=hitLeft/.24;hero.dash=Math.max(dashLeft/.18,kit.dashPose());
    // Ease the first four frames of the lunge. Its distance, evasion
    // window and the dash value consumed by game mechanics stay intact.
    hero.dashBlend=Math.min(clamp(hero.dash/.55,0,1),hero.dashBlend+dt*14);
    const inWindup=hero.attackStage==='gather'&&attackMotion;
    const blendTime=inWindup?Math.max(dt,attackMotion.contact-time+dt):.075;
    if(hero.attackStage==='strike'||hero.mounted)hero.poseTurn=0;
    else hero.poseTurn*=Math.max(0,1-dt/blendTime);
    if(Math.abs(hero.poseTurn)<.001)hero.poseTurn=0;
    const guardStrike=heldStrike??nextStrike();
    const canGuard=chargeStrike()>1&&!hero.mounted&&dashLeft<=0&&!(hero.skillPose&&attackMotion);
    hero.bladeGuard=canGuard&&guardStrike>1?guardStrike:0;
    hero.bladeGuardWeight=hero.bladeGuard?(heldStrike!==null?1:clamp((comboExpiry-time)/.18,0,1)):0;
    // One boost per successful cast. Waiting for a real hold keeps quick
    // bow/scales taps free and lets a skill feed a charge already in hand.
    if(chargePrimed()&&chargeProgress()>=.16&&chargeProgress()<1){
      chargeBase+=.23;chargePrimedUntil=0;
    }
    hero.charge=clamp(chargeProgress(),0,1);
    const stage=chargeLevel();
    if(stage>chargeTier)cue('charge',stage/3,hero);
    chargeTier=stage;
  }

  function blastRadius(radius,element){
    return radius*(1+(hero.nova||0)+.08*(hero.fruit?.joy||0))*(element==='fire'&&item('lampOil')?1.2:1);
  }
  function blast(origin,radius,amount,color,push=.46,element=null,signature=false,hitGroup,
    {poiseBonus=0,extraPoise,onContact,exposeTerrain=true,gearEffect=false,slotPower,terrainLineOfSight=false,impactForm,strikeSkill}={}) {
    radius=blastRadius(radius,element);
    const poise=poiseBonus+(extraPoise?.()||0);
    if(!signature)effect('burst',origin.x,origin.z,radius,.32,color,{side:'hero'});
    breakNear(origin.x,origin.z,radius);
    if(element&&exposeTerrain)mechanics.expose(element,origin,radius,'hero',1+amount*.009,
      terrainLineOfSight?{lineOfSight:conductiveLine}:undefined);
    for(const e of enemies){
      if(e.hp>0&&!hitGroup?.has(e.id)&&dist(e,origin)<=radius+(e.hurtRadius??e.radius)&&freeLine(origin,e)){
        hitGroup?.add(e.id);
        const before=onContact?e.hp-(e.heldDamage||0):0,chilled=onContact&&e.chill>0;
        damageEnemy(e,amount,facing(origin,e),e.boss?push*.26:push,true,'skill',false,{poiseBonus:poise,element,gearEffect,slotPower,color,impactForm,strikeSkill});
        if(onContact&&e.hp-(e.heldDamage||0)<before)onContact(e,chilled);
      }
    }
  }
  function zone(at,radius,damage,delay,color,element=null,signature=false,hitGroup,options){
    delayed.push({x:at.x,z:at.z,radius,damage,at:time+delay,color,push:.54,element,signature,hitGroup,options});if(!signature)ring(at,radius,color,delay,'hero');
  }
  function chainGrace(trigger,point,started=time){
    const link=graceLink(hero);
    if(!link||!trainingRank(hero,link.path)||time<linkReady)return;
    if(link.setup===trigger){
      armedLink={link,x:point.x,z:point.z,at:time,until:time+4};
      return;
    }
    if(link.finish!==trigger||armedLink?.link!==link||armedLink.until<time)return;
    if(link.id==='refuge'&&started<=armedLink.at)return;
    const origin=armedLink,power=gracePower();
    armedLink=null;linkReady=time+4;
    switch(link.id){
      case 'fault': {
        const hits=new Set(),steps=Math.max(1,Math.min(8,Math.ceil(dist(origin,point)/1.1)));
        for(let step=0;step<=steps;step++){
          const t=step/steps,at={x:origin.x+(point.x-origin.x)*t,z:origin.z+(point.z-origin.z)*t};
          if(!freeLine(origin,at))break;
          zone(at,1.25,power*.94,.12+t*.32,TEAL,'water',false,hits);
        }
        break;
      }
      case 'orbit': {
        const hits=new Set();
        for(const side of [-1,1]){
          const at={x:point.x+side*Math.cos(hero.angle)*1.3,z:point.z-side*Math.sin(hero.angle)*1.3};
          if(!freeLine(point,at))continue;
          if(side<0)frost(at,1.65,2);
          flourish('starfall',at,1.65,side<0?TEAL:FIRE,.83,{strikeAt:.64});
          zone(at,1.65,power*.82,.64,side<0?TEAL:FIRE,side<0?null:'fire',false,hits);
        }
        break;
      }
      case 'refuge':
        protect(.85);frost(point,3.3,2);
        break;
      case 'collapse':
        cue('trumpet',.7,origin);
        zone(origin,3.2,power*1.28,.56,GOLD,'shock',false,undefined,{poiseBonus:34});
        break;
      case 'escort':
        summon(2,1.45,2);
        break;
      case 'scatter': {
        flourish('eruption',origin,1.6,FIRE,.4);
        const hits=new Map();
        for(let i=0;i<8;i++){
          const shard=shoot(origin,hero.angle+i*TAU/8,'hero',12,power*.80,8,FIRE,'crescent',.31);
          Object.assign(shard,{skill:true,pierce:1,volleyHits:hits});
        }
        break;
      }
    }
    ring(hero,1.44,VIOLET,.36);cue('skill',.6,hero,hero.angle,'link');
  }
  function releaseDashRift(origin){
    const rank=majorGraceRank(hero,'rift');
    if(!rank||dist(origin,hero)<.4)return;
    if(time<riftReady){
      if(armedLink?.link.id==='refuge')chainGrace('rift',hero,origin.started);
      return;
    }
    riftReady=time+1.1;
    chainGrace('rift',hero,origin.started);
    effect('shock',origin.x,origin.z,.9,.44,TEAL,{side:'hero',toX:hero.x,toZ:hero.z,link:rank,trail:'rift'});
    for(let pass=0;pass<rank;pass++){
      const hitGroup=new Set();
      for(const progress of [.05,.49,.94]){
        const point={x:origin.x+(hero.x-origin.x)*progress,z:origin.z+(hero.z-origin.z)*progress};
        if(!walkable(point.x,point.z,.08))continue;
        const radius=rank===2?1.43:1.13;
        zone(point,radius,gracePower()*(pass?.42:1.05),.20+.19*progress+pass*.32,TEAL,'shock',true,hitGroup,{exposeTerrain:false});
      }
    }
  }
  function releaseGravity(target,amount){
    const rank=majorGraceRank(hero,'gravity');
    if(!rank)return;
    const center=target?.hp>0&&dist(hero,target)<=8?target:hero;
    chainGrace('gravity',center);
    const radius=rank===2?4.12:3.35;
    flourish('summonSeal',center,radius,VIOLET,.61);
    for(const enemy of enemies){
      const distance=dist(enemy,center);
      if(enemy.hp>0&&!enemy.boss&&distance>.36&&distance<=radius&&freeLine(center,enemy)){
        impulse(enemy,facing(enemy,center),Math.min(19,distance*7));
        chillEnemy(enemy,1);
      }
    }
    zone(center,radius*.77,amount*1.15,.34,VIOLET,'shock');
    if(rank===2){
      const hitGroup=new Set();
      for(let i=0;i<3;i++){
        const angle=hero.angle+i*TAU/3;
        const point={x:center.x+Math.sin(angle)*1.65,z:center.z+Math.cos(angle)*1.65};
        if(freeLine(center,point))zone(point,1.55,amount*.62,.65+i*.09,VIOLET,null,false,hitGroup);
      }
    }
  }
  function releaseGraceStar(target,amount){
    const rank=majorGraceRank(hero,'stars');
    if(!rank)return;
    const aim={x:hero.x+Math.sin(hero.angle)*2.2,z:hero.z+Math.cos(hero.angle)*2.2};
    const point=target?.hp>0?target:freeLine(hero,aim)?aim:hero;
    chainGrace('stars',point);
    flourish('starfall',point,2.2,GOLD,.66,{strikeAt:.36});
    zone(point,2.2,amount*.98,.36,GOLD,'fire');
    if(rank===2)stars(point,3,1,amount*.82,{hitGroup:new Set(),delay:.59});
  }
  function releaseReprisal(){
    const rank=majorGraceRank(hero,'reprisal');
    if(!rank||time<reprisalReady)return;
    reprisalReady=time+2.35;
    const target=nearestFoe(null,11),angle=target?facing(hero,target):hero.angle;
    chainGrace('reprisal',target||hero);
    reprisalVolley(angle,false);
    if(rank===2){
      reprisalBeat={at:time+.18,angle};
      skillReady[0]=Math.max(time,skillReady[0]-1);
    }
    ring(hero,1.8,GOLD,.34,'hero');
  }
  function reprisalVolley(angle,followUp){
    const hits=new Map(),damage=gracePower()*(followUp?.47:.83);
    for(const offset of [-.42,-.21,0,.21,.42]){
      const aim=angle+offset+(followUp?.07:0);
      const shot=shoot(hero,aim,'hero',followUp?15:17,damage,12,followUp?VIOLET:GOLD,'crescent',.30);
      Object.assign(shot,{skill:true,charged:false,maneuver:null,pierce:2,volleyHits:hits});
    }
  }
  // These are live forms. Training, capacity and saved HP never depend on
  // the temporary upgrade, even when a room is cleared while mounted.
  const hostStage=()=>hero.weapon!=='wand'?0:hero.mounted?2:hero.evolved?1:0;
  const hostScale={sheep:.95,hail:1.1,fly:.7,host:1,archangel:1.35};
  function setHostForm(a,stage){
    a.hostStage=stage;
    if(!a.summonId)return;
    const spec=summonFor(a.summonId);
    a.upgraded=stage===2||a.rank>=spec.upgradeAt;
    a.formName=summonForm(a.summonId,a.upgraded?spec.upgradeAt:a.rank);
    a.modelScale=(hostScale[a.kind]||1)*(a.upgraded?a.kind==='archangel'?1.12:1.2:1);
    if(a.rush&&!a.upgraded)a.rush=null;
  }
  let volleyReady=0;
  function syncHostAwakening(){
    if(hero.weapon!=='wand')return;
    const stage=hostStage();
    if(stage===2){volleyReady=0;summonHold=null}
    for(const a of allies){
      setHostForm(a,stage);
      if(stage===2)ring(a,.94,'#ffe092',.45,'hero');
    }
  }
  function summon(count,power=1,haste=0,{familiarArt=false,lifeScale=1,modelScale,at,ready=.35,limit:cap=0,kitSlot,escort=false}={}){
    const ordinaryCap=hero.evolved?4:3;
    const limit=trial?ordinaryCap:Math.max(ordinaryCap,cap);
    const field=activeUtility('wand');
    const lantern=!at&&field?.technique==='spirit-lantern'&&!hero.mounted&&dist(hero,field)<=8&&freeLine(hero,field,.20,true)?field:null;
    const origin=at||lantern||hero;
    // The evolved wand renews its pair of escorts on each charge. They
    // don't accumulate or replace spirits earned from unrelated skills.
    if(escort)for(let i=allies.length-1;i>=0;i--)if(allies[i].escort)allies.splice(i,1);
    const spiritLimit=Math.max(limit,summonCap(hero,'origin'));
    for(let n=0;n<count;n++){
      const spirits=allies.filter(a=>(a.kind||'spirit')==='spirit'&&!a.summonId&&!a.escort);
      if(!escort&&spirits.length>=spiritLimit)allies.splice(allies.indexOf(spirits[0]),1);
      const angle=(summonCount++*.81+1.4)*Math.PI;
      const p={x:origin.x+Math.sin(angle)*.9,z:origin.z+Math.cos(angle)*.9};
      if(!walkable(p.x,p.z,.2)||((lantern||at)&&!freeLine(origin,p,.20,true)))
        Object.assign(p,{x:origin.x,z:origin.z});
      const a={...p,role:'familiar',kind:'spirit',ally:true,id:nextId++,angle:hero.angle,phase:0,move:0,hit:0,dash:0,attack:0,
        power,haste,familiarArt,modelScale,kitSlot,escort,charge:0,windup:0,life:((hero.evolved?13:9)+(item('almond')?5:0))*(1+.15*(hero.fruit?.patience||0))*lifeScale,ready,hp:1,maxHp:1};
      setHostForm(a,hostStage());
      allies.push(a);
    }
    if(lantern)flourish('summonSeal',lantern,1.64,lantern.color,.52,{art:'wand',spiritCount:count,technique:lantern.technique});
    return origin;
  }
  // 소환술: the wand's attack slot calls one kind of creature per press.
  const summonRank=()=>clamp(trainingRank(hero,'mastery:wand:0'),0,4);
  // A summoned creature stays by the pilgrim's side from room to room
  // and in the village until its own health runs out.
  function makeCreature(id,p,{hp,ready=.15,kitSlot=0}={}){
    const spec=summonFor(id),rank=summonRank(),upgraded=rank>=spec.upgradeAt;
    // Trained creatures take a new form: tougher bodies for the frog, the
    // serpent and the host (whose riders mount at rank 3).
    const sturdy=(spec.kind==='frog'&&upgraded?1.4:1)*(spec.kind==='host'&&rank>=2?1.25:1)*(spec.kind==='host'&&upgraded?1.2:1)*(spec.kind==='sheep'&&upgraded?1.3:1);
    const maxHp=Math.round(summonHealth(hero,id)*sturdy);
    const creature={...p,role:'familiar',kind:spec.kind,summonId:id,ally:true,id:nextId++,angle:hero.angle,phase:Math.random(),
      move:0,hit:0,dash:0,attack:0,power:summonPower(hero,id)*(spec.kind==='frog'&&upgraded?1.4:1),haste:0,familiarArt:true,kitSlot,rank,upgraded,
      charge:0,windup:0,life:Infinity,maxLife:Infinity,ready,hp:clamp(Number.isFinite(hp)?hp:maxHp,1,maxHp),maxHp,hop:0,hurtAt:-9};
    setHostForm(creature,hostStage());
    allies.push(creature);
    return creature;
  }
  const capacityUsed=()=>summonLoad(allies);
  const capacityNote=()=>'역량 '+capacityUsed()+'/'+summonCapacity(hero);
  // A voluntary return never triggers death effects.
  function recallCreature(a){
    const index=allies.indexOf(a);
    if(index<0||!a.summonId)return false;
    allies.splice(index,1);
    const tint=summonFor(a.summonId).color;
    effect('vanish',a.x,a.z,.9,.42,tint);
    effect('kit',a.x,a.z,1,.55,tint,{kit:'feathers',side:'hero',soft:true});
    effect('trail',a.x,a.z,.46,.42,tint,{toX:hero.x,toZ:hero.z,angle:facing(a,hero)});
    return true;
  }
  function weakestOf(id){
    return allies.reduce((low,a)=>a.summonId===id&&(!low||a.hp/a.maxHp<low.hp/low.maxHp)?a:low,null);
  }
  function summonCreatures(id=selectedTechnique(hero,0)?.id||'origin',{at,quiet=false,single=false,kitSlot=0}={}){
    const spec=summonFor(id);
    const origin=at||hero;
    const same=allies.filter(a=>a.kind===spec.kind&&a.summonId);
    // Only a deliberate call exchanges kinds. A bonus call can never
    // sacrifice a soldier behind the player's back.
    const recalled=quiet||single?[]:summonExchange(allies,id,summonCapacity(hero));
    recalled.forEach(recallCreature);
    if(capacityUsed()+spec.cost>summonCapacity(hero)){
      if(quiet||!same.length)return origin;
      const weakest=weakestOf(id);
      if(!single)weakest.kitSlot=kitSlot;
      if(weakest.hp<weakest.maxHp){
        weakest.hp=Math.min(weakest.maxHp,weakest.hp+weakest.maxHp*.5);
        weakest.ready=0;
      }
      rouseFamiliar(weakest,3,1.3,.4);
      ring(weakest,.9,spec.color,.4,'hero');
      flourish('summonSeal',weakest,1.1,spec.color,.45,{art:'wand',spiritCount:1,technique:id});
      noteTechnique(spec.name+' · 가장 약한 아군 회복과 고무',1.25);
      return origin;
    }
    const angle=(summonCount++*.81+1.4)*Math.PI,spread=spec.kind==='hail'?0:.95;
    const p={x:origin.x+Math.sin(angle)*spread,z:origin.z+Math.cos(angle)*spread};
    if(!walkable(p.x,p.z,.2)||!freeLine(origin,p,.20,true))Object.assign(p,{x:origin.x,z:origin.z});
    makeCreature(id,p,{kitSlot});
    // Allocate the opening pair first, then 갈림가지 and 떼 부름.
    // Bonus summons may never displace an existing creature.
    let count=1;
    if(!quiet&&!single){
      const spare=Math.floor((summonCapacity(hero)-capacityUsed())/spec.cost);
      const light=spec.kind==='fly'||spec.kind==='frog';
      const split=hero.aspect==='split'&&light;
      const swarm=hostRank('swarm-art');
      // Rebuild a fallen swarm in pairs. Neither support spells nor free
      // calls can trigger this, and every member still consumes capacity.
      if(light&&!same.length&&spare>0)count++;
      if(split&&spare>=count)count++;
      if(swarm&&spare>=count&&Math.random()<[0,.25,.4,.6][swarm]){
        count++;
        effect('text',origin.x,origin.z+.4,.8,.5,spec.color,{text:'떼 부름'});
      }
      for(let i=1;i<count;i++){
        const side=angle+i*Math.PI*2/count;
        const twin={x:origin.x+Math.sin(side)*spread,z:origin.z+Math.cos(side)*spread};
        makeCreature(id,walkable(twin.x,twin.z,.2)&&freeLine(origin,twin,.20,true)?twin:p,{kitSlot});
      }
    }
    flourish('summonSeal',origin,1.3+(spec.power>2?.6:0),spec.color,.58,{art:'wand',spiritCount:count,technique:id});
    if(!quiet)noteTechnique((recalled.length?recalled.length+' 귀환 → ':'')+summonForm(id,summonRank())+' · '+capacityNote(),1.25);
    return origin;
  }
  // Creatures caught in a foe's attack lose health; at zero they fall.
  function hurtFamiliars(center,radius,amount,{angle=null,half=Math.PI,inner=0,source=null,impactForm='force',bossBeatHits}={}){
    // A defeated familiar is removed immediately. Keep the rest of this
    // boss strike in order even when the first body falls.
    for(const a of bossBeatHits&&allies.length>1?[...allies]:allies){
      if(!a.summonId||a.hp<=0||a.kind==='hail'&&!source?.boss)continue;
      if(bossBeatHits){
        if(bossBeatHits.has(a)||!inBossShape(center,a))continue;
        bossBeatHits.add(a);
      }else{
        const d=dist(center,a);
        if(d<inner||d>radius+.3)continue;
        if(angle!==null&&half<Math.PI&&Math.abs(delta(facing(center,a),angle))>half+.15)continue;
      }
      a.hp-=amount*(source?.boss?.8:1)*(a.guardUntil>time?a.guardScale??1:1);a.hit=1;a.hurtAt=time;
      const lift=a.kind==='fly'?.5:a.kind==='sheep'?.42:a.kind==='hail'?1.9:a.kind==='host'&&a.upgraded?1.05:.72;
      const weight=clamp(.26+amount*.018,.28,.72);
      effect('impact',a.x,a.z,.55,impactDuration(impactForm,weight),RED,{
        side:'enemy',allyHit:true,impactOwner:a,impactForm,impactStyle:impactForm,targetId:a.id,
        height:(a.y||0)+lift*(a.modelScale||1),angle:angle??facing(source||center,a),weight,charge:0,killed:a.hp<=0});
      if(a.hp<=0)familiarFalls(a);
    }
  }
  function familiarInReach(e,reach){
    let best=null,bestGap=Math.min(reach,dist(e,hero)-.4);
    for(const a of allies){
      if(!a.summonId||a.hp<=0||a.kind==='hail')continue;
      const gap=dist(e,a);
      if(gap<bestGap&&freeLine(e,a)){best=a;bestGap=gap}
    }
    return best;
  }
  function familiarFalls(a){
    const i=allies.indexOf(a);if(i<0)return;
    allies.splice(i,1);
    const spec=summonFor(a.summonId);
    effect('arrival',a.x,a.z,.9,.45,spec.color);ring(a,1,spec.color,.4,'hero');
    creatureExpired(a);
    noteTechnique(spec.name+' 쓰러짐',.9);
  }
  // Tap the summon button to turn to the next learned kind.
  function cycleSummon(){
    if(hero.weapon!=='wand'||hero.mounted||!canUseArt(0))return null;
    if((hero.skillPose===1&&attackMotion?.resolve)||inputBuffer.some(action=>action.skill===0))return null;
    const owned=summonOrder.filter(id=>techniqueOwned(hero,0,id)&&(!hero.labSummons||hero.labSummons.includes(id)));
    if(owned.length<2){noteTechnique(summonFor(owned[0]).name+' · 다른 소환수를 아직 배우지 못했습니다',1.2);return null}
    const current=selectedTechnique(hero,0)?.id||'origin';
    const next=owned[(owned.indexOf(current)+1)%owned.length];
    // Each kind keeps its own cooldown, so switching never waits on the last call.
    summonReady[current]=skillReady[0];
    skillReady[0]=Math.max(time,summonReady[next]||0);
    hero.techniques={...hero.techniques,first:next};
    const spec=summonFor(next);
    const recalled=summonExchange(allies,next,summonCapacity(hero));
    const verb=recalled.length?recalled[0].formName+(recalled.length>1?' 외 '+(recalled.length-1):'')+' 귀환 → ':
      capacityUsed()+spec.cost>summonCapacity(hero)?'회복과 고무 · ':'꾹 눌러 소환 · ';
    noteTechnique(verb+spec.name+' ('+spec.cost+')',1.65);
    ring(hero,1.1,spec.color,.35);
    cue('swing',.3,hero,hero.angle);
    return next;
  }
  // 초달 (잠 13:24): the rod becomes a shining whip. Struck enemies are
  // humbled (slower, softer to summons); creatures it passes over are roused.
  const WHIP='#ffe48a';
  // 지휘: the summoner's staff points out a foe and the whole host turns on
  // it. A plain blow marks it for a few seconds (+25% from creatures); a
  // charged blow is 총공격, every creature strikes it at once (+40%).
  const COMMAND='#b9ffd8';
  const hostRank=id=>hero.weapon==='wand'?augmentRank(hero,id):0;
  let command=null,commandPulse=0;
  function commandedFoe(){return command&&command.until>time&&command.target.hp>0?command.target:null}
  function commandFoe(e,seconds,strong=false){
    if(!e||!(e.hp>0))return;
    const fresh=command?.target!==e||command.until<=time;
    seconds+=hostRank('shepherd-edge')?2:0;
    command={target:e,until:Math.max(fresh?0:command.until,time+seconds),strongUntil:Math.max(fresh?0:command.strongUntil,strong?time+seconds:0)};
    if(!fresh&&!strong)return;
    ring(e,1.15,COMMAND,.38,'hero');
    effect('impact',e.x,e.z,1,.3,COMMAND,{side:'hero',height:1.1});
    for(const a of allies)if(a.summonId&&dist(a,hero)<13)effect('shock',a.x,a.z,.32,.3,COMMAND,{side:'hero',toX:e.x,toZ:e.z,link:0});
    if(fresh||strong)effect('text',e.x,e.z+.3,.8,.55,COMMAND,{text:strong?'총공격':'지휘'});
  }
  function allOutAttack(e,echo=false){
    if(!e||!(e.hp>0))return 0;
    let struck=0;
    const trumpet=hostRank('trumpet-charge');
    if(trumpet){
      for(const a of allies)if(a.summonId&&dist(a,hero)<13){
        a.guardUntil=time+4;a.guardScale=.5;
        if(trumpet>=2&&!echo&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.25);
      }
      if(trumpet>=3&&!echo)later(.5,()=>{if(e.hp>0)allOutAttack(e,true)});
    }
    for(const a of allies){
      if(!a.summonId||a.kind==='sheep'||dist(a,hero)>13||e.hp<=0)continue;
      effect('shock',a.x,a.z,.4,.32,COMMAND,{side:'hero',toX:e.x,toZ:e.z,link:0});
      // This is the promised instant hit. Resetting the normal cooldown as
      // well granted a second free hit and bypassed slow summon attack rates.
      creatureHit(a,e,creatureAmount(a)*.30,{style:'familiar',push:.18});
      a.attack=1;
      struck++;
    }
    return struck;
  }
  let lashGuardReady=0;
  function whipLash(level,angle,amount,buff=1){
    const full=level>=3,reach=full?5.8:4.7,half=full?1.25:.85;
    const tip={x:hero.x+Math.sin(angle)*reach,z:hero.z+Math.cos(angle)*reach};
    const visualBlade=arcStrike(hero,reach,.34,WHIP,{weight:.85,charge:level,sweep:(half+.2)*2,
      direction:hero.bladeDirection||1,sweepId:nextSweep++,contactInstant:true});
    effect('shock',hero.x,hero.z,.6,.38,WHIP,{side:'hero',toX:tip.x,toZ:tip.z,link:0});
    effect('impact',tip.x,tip.z,1.1,.3,WHIP,{side:'hero'});
    breakNear(hero.x,hero.z,reach,angle,half);
    let struck=0;
    for(const e of enemies){
      if(e.hp<=0||dist(e,hero)>reach+(e.hurtRadius??.4)||Math.abs(delta(facing(hero,e),angle))>half+.2||!freeLine(hero,e))continue;
      const before=e.hp-(e.heldDamage||0);
      damageEnemy(e,amount*(full?1.45:1.12),facing(hero,e),.28,true,'weapon',true,{level,visualBlade,impactStyle:'force',color:WHIP,poise:full?14:8});
      if(before<=e.hp-(e.heldDamage||0))continue;
      e.whipUntil=Math.max(e.whipUntil||0,time+(full?6:4)*Math.min(1.6,buff));
      e.kitSlow=Math.max(e.kitSlowUntil>time?e.kitSlow||0:0,full?.35:.25);
      e.kitSlowUntil=Math.max(e.kitSlowUntil||0,time+4);
      ring(e,.9,WHIP,.3,'hero');
      struck++;
    }
    // A landed lash lets a nearby small summon cover the recovery.
    // Once per release, with one cooldown for the entire group.
    if(struck&&time>=lashGuardReady&&allies.some(a=>a.summonId&&a.hp>0&&summonCost(a.summonId)<=3&&dist(a,hero)<=6)){
      protect(.5);
      lashGuardReady=time+3;
      ring(hero,1.15,COMMAND,.5,'hero');
    }
    // 초달 rouses every creature in the pilgrim's host. Charge training
    // (깊은 호흡, 모아치기 각성) feeds this blessing instead of the lash's damage.
    let roused=0;
    const power=(full?1.25:1.15)+.16*(buff-1),haste=(full?.25:.15)+.12*(buff-1);
    for(const a of allies){
      if(a.role!=='familiar'||dist(a,hero)>12)continue;
      rouseFamiliar(a,(full?8:6)*Math.min(1.8,1+.2*buff),power,haste);
      if(a.summonId&&a.maxHp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*(full?.22:.12)*buff);
      if(full)a.life=Math.min((a.maxLife||a.life)+3,a.life+3);
      ring(a,.85,WHIP,.45,'hero');
      effect('impact',a.x,a.z,.7,.3,WHIP,{side:'hero'});
      roused++;
    }
    cue('impact',full?.9:.7,hero,angle,'heavy');
    noteTechnique('초달'+(roused?' · 소환수 '+roused+' 고무':'')+(struck?' · 적 '+struck+' 약화':''),1.2);
  }
  // 양의 축복: every sheep near a creature or the pilgrim blesses them, up
  // to three; a ram (rank 4) blesses nearly twice as much.
  function flockNear(p){
    let count=0,ram=false;
    for(const s of allies){
      if(s.kind!=='sheep'||s.hp<=0||count>=3)continue;
      if(dist(s,p)>sheepAura(s))continue;
      count++;if(s.upgraded)ram=true;
    }
    return {count,ram};
  }
  const sheepAura=s=>summonFor(s.summonId).aura+((s.rank||0)>=1?1:0);
  function flockPower(p){const f=flockNear(p);return 1+f.count*(f.ram?.32:.18)}
  function flockHaste(p){const f=flockNear(p);return 1+f.count*(f.ram?.2:.12)}
  function creatureAmount(a){
    let amount=(7+(hero.attackBonus||0)*.25)*(hero.damageMultiplier||1)*(hero.evolved?1.15:1)*a.power*ridingDamage()*flockPower(a);
    if(a.whipUntil>time)amount*=a.whipPower||1.25;
    return amount;
  }
  function trySkill(index){
    const chain=index===0&&activeBladeChain();
    if(chain&&!dead&&canUseArt(0)){
      const queued=inputBuffer.filter(action=>action.chain===chain).length;
      return chain.taps+queued<2&&requestAction({skill:0,chain});
    }
    if(dead||!canUseArt(index)||skillReady[index]-time>.30||
      (hero.skillPose===index+1&&attackMotion?.resolve)||inputBuffer.some(action=>action.skill===index))return false;
    if(!hero.mounted&&!kit.canCast(index,selectedTechnique(hero,index)))return false;
    if(!canAfford(skillCost(hero,index)))return false;
    return requestAction({skill:index,heading:strikeHeading()});
  }
  const venoms=[],summonReady={};
  const summonHoldSeconds=.3;
  let summonHold=null;
  function stepSummonHold(){
    if(!summonHold||summonHold.fired||time-summonHold.start<summonHoldSeconds)return;
    summonHold.fired=true;
    if(!trySkill(0))noteTechnique(!canAfford(skillCost(hero,0))?'소환 · 마나 부족':'소환 · 아직 준비 중',.9);
  }
  function creatureHit(a,foe,amount,{push=.12,style='familiar',stun=0,slow=0,slowFor=1.5,poise}={}){
    const spec=summonFor(a.summonId);
    damageEnemy(foe,amount,facing(a,foe),foe.boss?.04:push,false,'weapon',false,
      {familiarArt:true,kitSlot:a.kitSlot,impactStyle:style,color:spec.color,shot:{familiar:true,color:spec.color,creatureKind:a.kind},poise});
    if(foe.hp<=0)return true;
    if(stun&&!foe.boss)foe.kitStunUntil=Math.max(foe.kitStunUntil||0,time+stun);
    if(slow){
      foe.kitSlow=Math.max(foe.kitSlowUntil>time?foe.kitSlow||0:0,slow);
      foe.kitSlowUntil=Math.max(foe.kitSlowUntil||0,time+slowFor);
    }
    return foe.hp-(foe.heldDamage||0)<=0;
  }
  // Shots fired by creatures carry the summoner's familiar credit.
  function creatureShot(a,angle,speed,amount,range,color,radius,pierce=0){
    const shot=shoot(a,angle,'hero',speed,amount,range,color,'bolt',radius,pierce);
    shot.creatureKind=a.kind;shot.familiarOrigin={x:a.x,z:a.z};shot.maneuver={...shot.maneuver,kitSlot:a.kitSlot};
    return shot;
  }
  // An evolved staff's second tap conducts the whole host. Mounted orders
  // use every kind of attack, at most once a second. Bolts are independent
  // of regular attacks and cannot spend weapon or skill effects.
  function hostVolley(foe){
    const mounted=hero.mounted;
    if(!locked||foe.hp<=0||!freeLine(hero,foe)||mounted&&time<volleyReady)return;
    let fired=0;
    const healed=new Set(),tint=mounted?'#ffc35c':'#92ffda';
    for(const a of allies){
      if(a.hp<=0||dist(a,hero)>13)continue;
      if(a.kind==='sheep'){
        const aura=sheepAura(a);
        for(const o of allies)if(o.summonId&&o.hp>0&&o.hp<o.maxHp&&!healed.has(o)&&dist(a,o)<=aura){
          healed.add(o);
          o.hp=Math.min(o.maxHp,o.hp+o.maxHp*.025);
          ring(o,.74,COMMAND,.3,'hero');
        }
        a.attack=1;continue;
      }
      const gap=dist(a,foe);
      if(gap>15||!freeLine(a,foe))continue;
      const shot=creatureShot(a,facing(a,foe),18,creatureAmount(a)*(mounted?.46:.30),gap+2.5,tint,.25,mounted?1:0);
      Object.assign(shot,{hostVolley:true,skill:true,impactForm:'light'});
      a.attack=1;
      fired++;
    }
    if(!fired&&!healed.size)return;
    if(mounted)volleyReady=time+1;
    noteTechnique(fired?'빛의 합주 · '+fired+'발':'빛의 합주 · 소환수 회복',.7);
  }
  function creatureArc(a,radius,half,amount,options){
    let struck=0;
    for(const e of enemies){
      if(e.hp<=0||dist(e,a)>radius+(e.hurtRadius??.4)||Math.abs(delta(facing(a,e),a.angle))>half||!freeLine(a,e))continue;
      creatureHit(a,e,amount,options);struck++;
    }
    return struck;
  }
  function stepCreature(a,foe,dt,haste){
    const spec=summonFor(a.summonId),r=a.rank||0;
    a.hop=Math.max(0,(a.hop||0)-dt*3);
    const roused=a.whipUntil>time?1.35:1;
    if(spec.kind==='hail'){
      // 포격: the cloud stays over the pilgrim's shoulder, marks a far foe
      // and the hail falls there a moment later.
      const rest={x:hero.x+Math.sin(hero.angle+2.5)*1.6,z:hero.z+Math.cos(hero.angle+2.5)*1.6};
      const d=dist(a,rest);a.angle=facing(a,foe||rest);a.move=d>.5?.6:0;
      if(d>.5){const step=Math.min(d,dt*spec.speed*roused),go=facing(a,rest);a.x+=Math.sin(go)*step;a.z+=Math.cos(go)*step}
      if(!foe||a.ready>0||dist(a,foe)>spec.reach)return;
      a.attack=1;a.ready=spec.cooldown/haste;
      const radius=spec.radius+(r>=1?.4:0),amount=creatureAmount(a),fire=a.upgraded,tint=fire?FIRE:spec.color;
      const second=r>=3?enemies.find(e=>e!==foe&&e.hp>0&&dist(a,e)<=spec.reach&&dist(e,foe)>radius):null;
      for(const t of second?[foe,second]:[foe]){
        const at={x:t.x,z:t.z};
        const delay=t===commandedFoe() ? .35 : .55;
        ring(at,radius,tint,delay,'hero');
        later(delay,()=>{
          effect('kit',at.x,at.z,radius,.5,tint,{kit:fire?'flameRing':'frostWave',side:'hero'});
          for(const e of enemies){
            if(e.hp<=0||dist(e,at)>radius+(e.hurtRadius??.4))continue;
            creatureHit(a,e,amount,{style:'frost',push:.2});
            if(r>=2&&e.hp>0)chillEnemy(e,1);
          }
          if(fire)zone(at,radius*.8,amount*.5,.25,FIRE,'fire');
          cue('impact',.4,at,0);
        });
      }
      return;
    }
    if(spec.kind==='fly'){
      // 독침: the swarm hangs back at its reach and stings from there.
      const goal=foe||{x:hero.x+Math.sin(hero.angle-2)*1.2,z:hero.z+Math.cos(hero.angle-2)*1.2};
      const d=dist(a,goal),keep=foe?spec.reach-.5:1.2;
      a.angle=facing(a,goal);a.move=d>keep?.8:0;
      if(a.move){const speed=spec.speed*roused;shift(a,Math.sin(a.angle)*dt*speed,Math.cos(a.angle)*dt*speed,.16)}
      a.phase=(a.phase+dt*6)%1;
      if(!foe||a.ready>0||d>spec.reach+(foe.hurtRadius??.4)||!freeLine(a,foe))return;
      a.attack=1;a.ready=spec.cooldown*(r>=1?.8:1)/haste;
      const amount=creatureAmount(a),locust=a.upgraded;
      // Keep both upgraded stingers inside the target's silhouette at range.
      const spread=Math.min(.16,Math.atan2((foe.hurtRadius??foe.radius??.4)*.7,d));
      for(const turn of locust?[-spread,spread]:[0]){
        const shot=creatureShot(a,a.angle+turn,12,amount*(locust?.65:1),spec.reach+1.2,locust?'#e8c85a':spec.color,.17);
        shot.kitOnHit=e=>{
          if(r>=2){e.kitSlow=Math.max(e.kitSlowUntil>time?e.kitSlow||0:0,.15);e.kitSlowUntil=Math.max(e.kitSlowUntil||0,time+2)}
          if(r>=4&&e.hp-(e.heldDamage||0)<=0)summonCreatures(a.summonId,{at:e,quiet:true,kitSlot:a.kitSlot});
        };
      }
      return;
    }
    if(spec.kind==='archangel'){stepArchangel(a,foe,dt,haste,spec,r,roused);return}
    if(spec.kind==='sheep'){stepSheep(a,dt,spec,r,roused);return}
    if(spec.kind==='host'&&a.rush){
      // 기마 돌격: the fiery horse runs straight through the line.
      const step=Math.min(a.rush.left,dt*15);a.rush.left-=step;a.move=1;
      shift(a,Math.sin(a.rush.angle)*step,Math.cos(a.rush.angle)*step,.2);
      for(const e of enemies)if(e.hp>0&&!a.rush.hit.has(e)&&dist(e,a)<1+(e.hurtRadius??.4)){
        a.rush.hit.add(e);creatureHit(a,e,creatureAmount(a)*1.5,{push:.6,style:'force',stun:.4,poise:14});
      }
      if(r>=4&&a.rush.left<a.rush.mark){a.rush.mark-=1.2;zone(a,.9,creatureAmount(a)*.35,.1,FIRE,'fire')}
      if(a.rush.left<=.01)a.rush=null;
      return;
    }
    const target=foe||hero;
    const reach=spec.reach+(foe?.hurtRadius??.4),d=dist(a,target);
    a.angle=facing(a,target);
    if(spec.kind==='host'&&a.upgraded&&foe&&d>1.8&&d<6.5&&time>=(a.rushAt||0)&&freeLine(a,foe)){
      a.rushAt=time+4;const run=Math.min(6,d+1.6);
      a.rush={angle:a.angle,left:run,mark:run,hit:new Set()};
      effect('kit',a.x,a.z,1,.4,FIRE,{kit:'roar',side:'hero',palette:'fire'});
      noteTechnique('천군 기마병 · 돌격',.8);
      return;
    }
    const close=foe?d<reach:d<1.5;
    a.move=close?0:.9;
    if(!close){
      const speed=spec.speed*(spec.kind==='host'&&a.upgraded?1.4:1)*roused;
      shift(a,Math.sin(a.angle)*dt*speed,Math.cos(a.angle)*dt*speed,.16);
      a.phase=(a.phase+dt*2.2)%1;
    }
    if(!foe||!close||a.ready>0)return;
    a.attack=1;
    a.ready=spec.cooldown/haste;
    const amount=creatureAmount(a);
    if(spec.kind==='frog'){
      a.hop=1;
      const killed=creatureHit(a,foe,amount,{push:.3,slow:r>=2?.45:spec.slow,slowFor:1.6});
      if(r>=1||a.upgraded)for(const e of enemies)if(e!==foe&&e.hp>0&&dist(e,foe)<1.1+(e.hurtRadius??.4))creatureHit(a,e,amount*.4,{push:.2});
      if(killed&&r>=3&&hero.hp<hero.maxHp)hero.hp=Math.min(hero.maxHp,hero.hp+1);
    }else if(spec.kind==='host'){
      // 창 찌르기, and from rank 2 a sweep of the spear around the soldier.
      creatureHit(a,foe,amount,{push:.35,style:'slash',stun:r>=1?.4:0,poise:10});
      if(r>=2)for(const e of enemies)if(e!==foe&&e.hp>0&&dist(e,a)<1.4+(e.hurtRadius??.4))creatureHit(a,e,amount*.5,{push:.3});
    }
  }
  // 양: it never attacks. It keeps close behind the pilgrim and blesses.
  function stepSheep(a,dt,spec,r,roused){
    const slot=allies.filter(o=>o.kind==='sheep').indexOf(a);
    const behind=hero.angle+Math.PI+(slot-1)*.7;
    const goal={x:hero.x+Math.sin(behind)*1.3,z:hero.z+Math.cos(behind)*1.3};
    const d=dist(a,goal);
    a.angle=d>.3?facing(a,goal):hero.angle;a.move=d>.35?.8:0;
    if(a.move){const speed=spec.speed*(d>4?1.6:1)*roused;shift(a,Math.sin(a.angle)*dt*speed,Math.cos(a.angle)*dt*speed,.18);a.phase=(a.phase+dt*3)%1}
    const aura=sheepAura(a),near=dist(a,hero)<=aura;
    // The blessing breathes as a soft wool-white ring.
    if((a.pulse=(a.pulse||0)-dt)<=0){a.pulse=1.6;ring(a,aura,a.upgraded?'#ffe39a':spec.color,.9,'hero')}
    if(r>=2&&near&&(a.manaTick=(a.manaTick||0)+dt)>=2){a.manaTick=0;recoverMana(1)}
    if(r>=3)for(const o of allies)if(o.summonId&&o!==a&&o.maxHp&&o.hp<o.maxHp&&dist(o,a)<=aura)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*.02*dt);
    if(a.upgraded&&locked&&time>=(a.bleatAt??(a.bleatAt=time+3))){
      // 숫양의 울음: the ram's call rouses every creature near it.
      a.bleatAt=time+8;a.attack=1;
      for(const o of allies)if(o.role==='familiar'&&o!==a&&dist(o,a)<=aura+1){
        rouseFamiliar(o,3,1.3,.35);
        ring(o,.8,'#ffe39a',.4,'hero');
      }
      effect('kit',a.x,a.z,aura*.6,.5,'#ffe39a',{kit:'roar',side:'hero',palette:'lantern'});
      noteTechnique('숫양의 울음 · 곁의 소환수 고무',.9);
    }
  }
  // 천사장: the sword in close, spears of light from afar, and two arts of its own.
  const ARCH='#fff1c2';
  function stepArchangel(a,foe,dt,haste,spec,r,roused){
    const michael=a.upgraded,tint=michael?FIRE:ARCH;
    // 날개 방패: wings spread over the pilgrim and mend the host.
    if(r>=2&&foe&&time>=(a.wingAt||0)&&dist(a,hero)<7){
      a.wingAt=time+8;protect(1);
      for(const o of allies)if(o.summonId&&o.maxHp)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*.1);
      effect('kit',hero.x,hero.z,1.6,.7,ARCH,{kit:'feathers',side:'hero'});
      noteTechnique(a.formName+' · 날개 방패',.8);
    }
    // 심판의 빛: light falls on several foes at once.
    if(a.judgeAt===undefined)a.judgeAt=time+2;
    if(foe&&time>=a.judgeAt){
      a.judgeAt=time+7/haste;
      const marks=enemies.filter(e=>e.hp>0&&dist(a,e)<9).sort((l,m)=>dist(a,l)-dist(a,m)).slice(0,r>=3?5:3);
      // Overlapping marks from a single judgment share one hit per target.
      const amount=creatureAmount(a)*1.8,struck=new Set();
      for(const e of marks){
        const at={x:e.x,z:e.z};
        ring(at,1.3,ARCH,.6,'hero');
        later(.6,()=>{
          effect('kit',at.x,at.z,1.3,.55,ARCH,{kit:'thunder',side:'hero',small:true,palette:'lantern'});
          for(const o of enemies)if(o.hp>0&&!struck.has(o)&&dist(o,at)<1.3+(o.hurtRadius??.4)){
            struck.add(o);
            creatureHit(a,o,amount,{push:.3,style:'spirit',poise:12});
          }
        });
      }
      if(michael)later(.95,()=>{
        effect('kit',a.x,a.z,3.4,.6,ARCH,{kit:'nova',side:'hero'});
        for(const o of enemies)if(o.hp>0&&dist(o,a)<3.4+(o.hurtRadius??.4))creatureHit(a,o,creatureAmount(a)*1.5,{push:.5,style:'force'});
      });
      a.attack=1;noteTechnique(a.formName+' · 심판의 빛',.9);
    }
    const goal=foe||{x:hero.x+Math.sin(hero.angle+2.2)*1.3,z:hero.z+Math.cos(hero.angle+2.2)*1.3};
    const d=dist(a,goal);
    a.angle=facing(a,goal);
    const near=foe&&d<spec.reach+(foe.hurtRadius??.4);
    a.move=foe?(!near&&d<4.2?.9:0):d>.6?.9:0;
    if(a.move){const speed=spec.speed*roused;shift(a,Math.sin(a.angle)*dt*speed,Math.cos(a.angle)*dt*speed,.2);a.phase=(a.phase+dt*2)%1}
    if(!foe||a.ready>0)return;
    const amount=creatureAmount(a);
    if(near){
      a.attack=1;a.ready=spec.cooldown/haste;
      const radius=michael?2.8:2.2;
      creatureArc(a,radius,michael?1.4:1.1,amount,{push:.45,style:'slash',poise:14});
      effect('kit',a.x,a.z,radius*.8,.3,tint,{kit:'fan',side:'hero',angle:a.angle,spread:michael?2.6:2});
      if(michael)zone({x:a.x+Math.sin(a.angle)*1.4,z:a.z+Math.cos(a.angle)*1.4},1.2,amount*.4,.15,FIRE,'fire');
    }else if(d<=spec.throwReach&&freeLine(a,foe)){
      a.attack=1;a.ready=1.4/haste;
      creatureShot(a,a.angle,16,amount*1.1,spec.throwReach+1,tint,.3,r>=1?2:1).impactForm='light';
    }
  }
  function creatureExpired(a){
    const spec=summonFor(a.summonId),r=a.rank||0;
    if(spec.kind==='fly'&&r>=3)zone(a,1.4,creatureAmount(a)*2.2,.2,spec.color,null,false,undefined,{impactForm:'familiar'});
    if(spec.kind==='hail'&&r>=4)zone(a,2.4,creatureAmount(a)*1.5*4,.3,spec.color,null,false,undefined,{impactForm:'frost'});
    // 불병거: a fallen rider of the host sweeps the ground ahead with fire.
    if(spec.kind==='host'&&r>=4)for(let i=1;i<=3;i++)zone({x:a.x+Math.sin(a.angle)*i*1.2,z:a.z+Math.cos(a.angle)*i*1.2},1.1,creatureAmount(a)*2/3,.1+i*.08,FIRE,'fire');
  }
  function stepVenoms(){
    for(let i=venoms.length-1;i>=0;i--){
      const v=venoms[i];
      if(v.e.hp<=0||time>=v.until){venoms.splice(i,1);continue}
      if(time>=v.tick){v.tick+=1;damageEnemy(v.e,v.dps,0,0,false,'weapon',false,{familiarArt:true,kitSlot:0,impactStyle:'spirit',impactTick:true,color:'#b5e06a',shot:{familiar:true}})}
    }
  }
  function companionPosition(){
    for(const turn of [-1.24,1.24,Math.PI,0]){
      const angle=hero.angle+turn,x=hero.x+Math.sin(angle)*1.1,z=hero.z+Math.cos(angle)*1.1;
      if(walkable(x,z,.30)&&freeLine(hero,{x,z},.30))return {x,z};
    }
    return {x:hero.x,z:hero.z};
  }
  function joinAntipas(){
    antipas={...companionPosition(),role:'antipas',name:'안디바',variantName:'안디바',ally:true,companion:true,
      id:nextId++,weapon:'sword',angle:hero.angle,phase:0,move:0,hit:0,dash:0,attack:0,charge:0,windup:0,
      hp:1,maxHp:1,ready:time+.45,seekAt:0,combo:0,swingAt:0,repath:0,path:[],foe:null};
    effect('arrival',antipas.x,antipas.z,1.55,.75,GOLD);
    ring(antipas,1.74,GOLD,.80);
  }
  function stepCompanion(dt){
    const a=antipas;
    a.move=0;a.attack=Math.max(0,a.attack-dt*3.6);
    if(a.swingAt){
      const finisher=a.combo===3;
      a.windup=clamp(1-(a.swingAt-time)/(finisher?.40:.20),0,1);
      if(time<a.swingAt)return;
      a.swingAt=a.windup=0;a.attack=1;
      const reach=finisher?2.72:1.98,halfAngle=finisher?1.35:.87;
      const visualBlade=arcStrike(a,reach,finisher?.42:.26,GOLD,{sweepId:nextSweep++,contactInstant:true,weapon:'sword',side:'hero',sweep:2*halfAngle,weight:finisher?.85:.53});
      for(const foe of enemies){
        if(foe.hp<=0||dist(a,foe)>reach+foe.hurtRadius||Math.abs(delta(facing(a,foe),a.angle))>halfAngle||!freeLine(a,foe))continue;
        const strength=(foe.boss?15:27)*(1+.10*Math.min(7,rank))*(finisher?1.54:1);
        damageEnemy(foe,strength,facing(a,foe),finisher?.23:.10,false,'companion',false,{visualBlade});
      }
      a.ready=time+(finisher?.83:.58);
      return;
    }
    if(time>=a.seekAt){
      a.seekAt=time+.27;a.foe=null;let closest=8;
      if(dist(a,hero)<9)for(const e of enemies){
        const distance=dist(a,e);
        if(e.hp>0&&distance<closest&&dist(e,hero)<8&&freeLine(a,e,.12)){a.foe=e;closest=distance}
      }
    }
    const foe=a.foe?.hp>0?a.foe:null;
    if(foe&&dist(a,foe)<1.82&&freeLine(a,foe)){
      a.angle=facing(a,foe);
      if(time>=a.ready){a.combo=a.combo%3+1;a.swingAt=time+(a.combo===3?.40:.20)}
      return;
    }
    const goal=foe||companionPosition();
    if(dist(a,goal)<.42)return;
    let next=goal;
    if(!freeLine(a,goal,.30)){
      if(time>=a.repath){a.repath=time+.36;a.path=room.findPath?.(a.x,a.z,goal.x,goal.z)||[]}
      while(a.path.length&&dist(a,a.path[0])<.35)a.path.shift();
      next=a.path[0]||goal;
    }else a.path=[];
    a.angle=facing(a,next);
    const step=Math.min(dist(a,next),dt*(dist(a,hero)>6?6.8:4.85));
    if(shift(a,Math.sin(a.angle)*step,Math.cos(a.angle)*step,.30)){
      a.move=.91;a.phase=(a.phase+dt*1.9)%1;
    }
  }
  function cloudGuideField(){
    const cloud=activeUtility('wand');
    return cloud?.technique==='origin'&&!hero.mounted&&dist(hero,cloud)<=cloud.radius&&conductiveLine(hero,cloud)?cloud:null;
  }
  function wandRally(){
    const art=activeUtility('wand');
    return art?.technique==='spirit-haste'&&!hero.mounted&&dist(hero,art)<=art.radius&&conductiveLine(hero,art)?art:null;
  }
  function boostSpiritCharge(art){
    if(!art?.spiritCharge)return;
    chargeBase+=art.spiritCharge;art.spiritCharge=0;
    noteTechnique('격려 · 모아치기 준비',Math.min(1.35,art.until-time));
  }
  function guideFamiliarTarget(cloud,foe){
    if(!cloud||foe.hp<=0)return;
    cloud.focus=foe;
    cloud.focusUntil=Math.min(cloud.until,time+(cloud.guideRank>0?3:2.2));
    if(cloud.guideShots>0&&!cloud.guideReady){
      cloud.guideReady=true;
      noteTechnique('구름의 인도 · 표식',1.05);
    }
  }
  function fireCloudGuide(cloud,familiar,foe,amount){
    if(!cloud.guideReady||cloud.focus!==foe||!cloud.guideShots)return;
    const shot=shoot(familiar,facing(familiar,foe),'hero',13,amount*.65,7.4,'#b5f2e0','bolt',.28,cloud.guideRank===2?1:0);
    Object.assign(shot,{skill:true,familiar:false,technique:'cloud-guidance'});
    cloud.guideShots--;
    cloud.guideReady=false;
    noteTechnique('구름의 인도 · 추가 탄환',.86);
  }
  function stepAllies(dt){
    const stage=hostStage();
    const shelter=activeUtility('wand');
    const walkingLantern=shelter?.technique==='spirit-lantern'&&shelter.variant==='walking-lantern';
    const movingHaste=walkingLantern&&hero.move>.15?.16*shelter.refinement:0;
    const sentryTargets=shelter?.variant==='sentry-lantern'&&shelter.refinement>=2?new Set():null;
    const marked=commandedFoe();
    if(marked&&(commandPulse-=dt)<=0){commandPulse=.5;ring(marked,.95,COMMAND,.32,'hero')}
    for(let i=allies.length-1;i>=0;i--){
      const a=allies[i],near=shelter&&dist(shelter,a)<=shelter.radius;
      if(a.hostStage!==stage)setHostForm(a,stage);
      // Regroup allies stranded by a pillar, a tight turn, or a long sprint.
      if(a.summonId){
        const gap=dist(a,hero);
        a.lostTime=gap>5&&!freeLine(a,hero,.15,true)?(a.lostTime||0)+dt:0;
        if(gap>14||a.lostTime>1.5){
          const p=techniqueStep(hero,hero.angle+Math.PI+a.phase-.5,1,.2,true);
          effect('vanish',a.x,a.z,.75,.3,summonFor(a.summonId).color);
          Object.assign(a,p,{lostTime:0,rush:null});
          effect('arrival',a.x,a.z,.85,.4,summonFor(a.summonId).color);
          continue;
        }
      }
      const lit=near&&shelter.familiarPower&&conductiveLine(shelter,a);
      const sentry=lit&&shelter.variant==='sentry-lantern';
      const inside=walkingLantern?lit:near;
      a.life-=dt*(inside?shelter.lifeScale??.50:1);a.ready-=dt*(inside?1+(shelter.haste||0)+movingHaste:1);a.attack=Math.max(0,a.attack-dt*4.5);a.hit=Math.max(0,(a.hit||0)-dt*5);
      if(a.life<=0){allies.splice(i,1);kit.allyExpired(a);creatureExpired(a);continue}
      const cloudFocused=inside&&shelter.technique==='origin'&&shelter.focus?.hp>0&&shelter.focusUntil>time&&conductiveLine(shelter,a);
      const commanded=a.summonId&&dist(a,hero)<13?commandedFoe():null;
      const focus=commanded||(cloudFocused||inside&&shelter.technique!=='origin'&&shelter.focus?.hp>0?shelter.focus:spiritEcho?.target);
      const reach=sentry&&shelter.refinement>=1?7.4:6.2;
      const directed=focus?.hp>0&&dist(a,focus)<(commanded?14:sentry?reach:9)&&freeLine(a,focus);
      const visible=directed?null:enemies.filter(e=>e.hp>0&&freeLine(a,e)).sort((l,r)=>dist(a,l)-dist(a,r));
      const alternate=sentry&&sentryTargets?.size&&visible?.find(e=>!sentryTargets.has(e)&&dist(a,e)<reach);
      const foe=directed?focus:alternate||visible[0];
      const roused=a.whipUntil>time;
      if(roused){
        a.ready-=dt*(a.whipHaste??.5);
        if(Math.floor(time*2.5)!==Math.floor((time-dt)*2.5))ring(a,.5,WHIP,.22,'hero');
      }
      // The lantern and the village rest mend creatures that stay close.
      if(a.summonId&&a.hp<a.maxHp){
        const mend=(inside&&shelter.technique==='spirit-lantern'?.06:0)+(!locked?.08:0)+(time-a.hurtAt>6?.01:0);
        if(mend)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*mend*dt);
      }
      if(a.kind&&a.kind!=='spirit'){
        stepCreature(a,foe&&(foe===commanded||dist(foe,hero)<11)?foe:null,dt,(1+(a.haste||0)*.16)*(a.kind==='sheep'?1:flockHaste(a)));
        continue;
      }
      const target=foe||hero,d=dist(a,target);a.angle=facing(a,target);
      a.move=!sentry&&d>(foe?2.1:1.6) ? .88 : 0;
      if(a.move){shift(a,Math.sin(a.angle)*dt*5.75,Math.cos(a.angle)*dt*5.75,.19);a.phase=(a.phase+dt*2.1)%1}
      if(foe&&d<reach&&a.ready<=0){
        a.attack=1;a.ready=(sentry?1.32:1.16)/(1+a.haste*.16);
        const amount=(7+(hero.attackBonus||0)*.25)*(hero.damageMultiplier||1)*(hero.evolved?1.15:1)*a.power*ridingDamage();
        const boost=roused?a.whipPower||1.25:1;
        const summoned=a.summonId?a.rank||0:0;
        const shot=shoot(a,a.angle,'hero',10,amount*boost*(lit?shelter.familiarPower:1),sentry?reach+.8:7,lit?shelter.color:TEAL,'bolt',.32,(sentry?(shelter.refinement>=3?2:1):0)+(summoned>=1?1:0));
        if(stage===2){shot.pierce=(shot.pierce||0)+1;shot.impactForm='light'}
        shot.familiarOrigin={x:a.x,z:a.z};
        if(summoned>=2)a.ready*=.8;
        if(summoned>=4)shot.kitOnHit=e=>{e.kitSlow=Math.max(e.kitSlow||0,.3);e.kitSlowUntil=Math.max(e.kitSlowUntil||0,time+1)};
        if(a.kitSlot!==undefined)shot.maneuver={...shot.maneuver,kitSlot:a.kitSlot};
        if(sentry){shot.variant='sentry-lantern';sentryTargets?.add(foe);}
        if(lit){shot.technique=shelter.technique;fireLanternLance(shelter,foe);}
        if(cloudFocused&&directed)fireCloudGuide(shelter,a,foe,amount);
        if(inside&&(!shelter.familiarPower||lit))
          flourish('utilityContact',a,.61,shelter.color,.28,{kind:'familiar',angle:a.angle,technique:shelter.technique});
      }
    }
  }
  function fireLanternLance(lantern,target){
    if(lantern.technique!=='spirit-lantern'||lantern.variant!=='lance-lantern'||!lantern.lances||time<lantern.lanceAt)return;
    const reach=dist(lantern,target);
    if(reach<.40||reach>5.8||!conductiveLine(lantern,target))return;
    const heading=facing(lantern,target);
    const bolt=shoot(lantern,heading,'hero',16,lantern.lancePower,Math.min(7,reach+1.55),lantern.color,'bolt',.28,1+Math.min(2,lantern.refinement));
    Object.assign(bolt,{skill:true,technique:lantern.technique,variant:lantern.variant});
    if(lantern.refinement>=3&&!lantern.lanceSplit){
      const other=enemies.find(e=>e!==target&&e.hp>0&&dist(lantern,e)<=5.8&&Math.abs(delta(facing(lantern,e),heading))>=.32&&conductiveLine(lantern,e));
      if(other){
        const alternate=shoot(lantern,facing(lantern,other),'hero',16,lantern.lancePower*.63,Math.min(7,dist(lantern,other)+1),lantern.color,'bolt',.27,1);
        const shared=new Set();bolt.exclusiveHits=shared;
        Object.assign(alternate,{skill:true,technique:lantern.technique,variant:lantern.variant,exclusiveHits:shared,followUp:true});
        lantern.lanceSplit=true;
      }
    }
    lantern.lances--;lantern.lanceAt=time+1.04;
    flourish('utilityContact',lantern,.68,lantern.color,.29,{kind:'wand',technique:lantern.technique,variant:lantern.variant,angle:heading});
    noteTechnique('등불 빛살',.82);
  }
  function openSpiritLantern(lantern,target,heading,amount,pierce){
    const angle=target?.hp>0&&dist(lantern,target)>.25&&conductiveLine(lantern,target)?facing(lantern,target):heading;
    const shot=shoot(lantern,angle,'hero',17,amount,8.1,lantern.color,'bolt',.34,pierce);
    Object.assign(shot,{skill:true,technique:lantern.technique,variant:lantern.variant});
  }
  function updateCarriedLantern(){
    const lantern=activeUtility('wand');
    if(lantern?.technique==='attendant'){lantern.x=hero.x;lantern.z=hero.z;return;}
    if(lantern?.technique!=='spirit-lantern')return;
    if(lantern.variant==='walking-lantern'){lantern.x=hero.x;lantern.z=hero.z;return;}
    if(lantern.variant!=='gate-lantern'||!lantern.gateCharges)return;
    const inside=dist(hero,lantern)<=lantern.radius&&conductiveLine(hero,lantern),crossed=inside!==lantern.gateInside;
    lantern.gateInside=inside;
    if(!crossed||!inside&&lantern.refinement<1||time-lastDashAt>.185||lantern.gateDash===lastDashAt||hero.mounted)return;
    const heading=facing(lantern,hero);
    let recalled=0;
    for(const a of allies){
      if(dist(a,lantern)>7.2||!conductiveLine(a,lantern))continue;
      const fan=lantern.refinement>=3,outer=recalled>=2;
      const turn=fan?(recalled%2?-1:1)*Math.PI*(outer?.62:.53):Math.PI+(recalled-1)*.49;
      const to=techniqueStep(hero,heading+turn,fan?(outer?1.42:1.06):.66,.24,true);
      if(dist(hero,to)<.3||!freeLine(a,to,.19,true))continue;
      Object.assign(a,to);a.ready=Math.min(a.ready,.05+.045*recalled++);
      flourish('utilityContact',to,.56,lantern.color,.23,{kind:'familiar',technique:lantern.technique,variant:lantern.variant});
    }
    if(!recalled){
      summon(1,1.18,1,{at:hero,ready:.08,lifeScale:.54});
      flourish('summonSeal',hero,1.28,lantern.color,.43,{art:'wand',spiritCount:1,technique:lantern.technique,variant:lantern.variant});
    }
    protect(.42);
    lantern.gateCharges--;lantern.gateDash=lastDashAt;
    noteTechnique(recalled?'기착 등불 · 영 집결':'기착 등불 · 새 영 호출',1.1);
  }
  function clearSpiritEcho(){
    if(spiritEcho)spiritEcho.marker.life=0;
    spiritEcho=null;
  }
  function updateSpiritEcho(){
    for(const thread of echoThreadQueue){
      const {from,angle,damage,range,color,hits}=thread;
      const shot=shoot(from,angle,'hero',19,damage,range,color,'bolt',.30,4);
      Object.assign(shot,{skill:true,familiar:false,technique:'echo-seal',variant:'echo-thread',exclusiveHits:hits});
    }
    echoThreadQueue.length=0;
    if(!spiritEcho)return;
    const {target,marker}=spiritEcho;
    if(target.hp<=0||marker.life<=0){clearSpiritEcho();return;}
    marker.x=target.x;marker.z=target.z;
    if(spiritEcho.replyUntil){
      marker.replyRatio=clamp((spiritEcho.replyUntil-time)/spiritEcho.replyWindow,0,1);
      if(!marker.replyRatio){spiritEcho.replyUntil=0;marker.remaining=2;}
    }
  }
  function markSpiritEcho(target,rank,amount,mastery,variant){
    clearSpiritEcho();
    if(!target)return;
    const nova=variant==='echo-nova',relay=variant==='echo-relay',refinement=mastery.refinement||0;
    const color=variant==='echo-thread'?'#a6ebff':variant==='echo-answer'?'#e5f7b3':nova?'#b8e5d7':'#a4f3bd';
    const pulses=nova||variant==='echo-thread'?1:2+(relay?Math.min(2,refinement):0);
    const marker=effect('spiritEchoMark',target.x,target.z,.78,5.15+rank*.24,color,
      {side:'hero',height:target.boss?2.45:1.92,remaining:pulses,technique:'echo-seal',variant});
    spiritEcho={target,marker,amount,rank,extraRadius:mastery.echoRadius??0,variant,color,refinement,pulses,
      visited:relay?new Set([target]):null,firstTarget:relay?target:null};
  }
  function moveSpiritEcho(target,next,marker){
    spiritEcho.target=next;spiritEcho.visited.add(next);
    Object.assign(marker,{x:next.x,z:next.z,height:next.boss?2.45:1.92});
    flourish('trail',target,.31,spiritEcho.color,.31,
      {toX:next.x,toZ:next.z,angle:facing(target,next),technique:'echo-seal',variant:'echo-relay'});
  }
  function relaySpiritEcho(target,marker){
    let next=null,reach=4.8+.35*Math.min(2,spiritEcho.refinement);
    for(const candidate of enemies){
      const gap=dist(target,candidate);
      if(!spiritEcho.visited.has(candidate)&&candidate.hp>0&&gap<=reach&&conductiveLine(target,candidate)){
        next=candidate;reach=gap;
      }
    }
    if(!next)return false;
    moveSpiritEcho(target,next,marker);
    return true;
  }
  function echoThread(from,to,echo,hits,factor,extension=0){
    const gap=dist(from,to);
    if(gap<.42||!conductiveLine(from,to))return;
    const angle=facing(from,to),end=techniqueStep(from,angle,gap+.28+extension,.11,true);
    const range=dist(from,end);
    if(range<gap-.24)return;
    echoThreadQueue.push({from:{x:from.x,z:from.z},angle,damage:echo.amount*factor,range,color:echo.color,hits});
  }
  function canAnswerSpiritEcho(echo,target){
    return spiritEcho===echo&&echo.replyUntil>time&&(echo.target===target||
      echo.target.hp>0&&echo.refinement>=2&&dist(echo.target,target)<=3.8&&conductiveLine(echo.target,target));
  }
  function answerSpiritEcho(echo,target,charge){
    if(spiritEcho!==echo||echo.replyUntil<=time)return;
    const {amount,rank,extraRadius,variant,color,refinement}=echo;
    const hits=refinement>=3&&charge>=2?new Set():undefined;
    techniquePulse('echo-seal','summonSeal',target,2.02+rank*.12+extraRadius,.12,amount*1.12,color,null,hits,{echo:true,variant});
    if(hits)techniquePulse('echo-seal','summonSeal',hero,1.73,.35,amount*.64,color,null,hits,{echo:true,variant});
    noteTechnique('응답 인장 · 응답',1.06);
    clearSpiritEcho();
  }
  function triggerSpiritEcho(target,shot){
    const {amount,rank,extraRadius,marker,variant,color,refinement,pulses}=spiritEcho;
    const radius=1.63+rank*.10+extraRadius;
    if(variant==='echo-answer'){
      if(target.hp>0&&!spiritEcho.replyUntil){
        const window=Math.min(marker.life,refinement>=1?2.85:2.10);
        spiritEcho.replyWindow=window;spiritEcho.replyUntil=time+window;
        marker.remaining=1;marker.replyRatio=1;
      }
      return;
    }
    if(variant==='echo-thread'){
      const from=shot.familiarOrigin;
      if(from){
        const hits=new Set();
        if(dist(from,target)<.42)techniquePulse('echo-seal','summonSeal',target,1.1,.09,amount*.70,color,null,hits,{echo:true,variant});
        else echoThread(from,target,spiritEcho,hits,.83,refinement>=1?1.75:0);
        if(refinement>=2&&dist(hero,target)>=2.20)echoThread(target,hero,spiritEcho,hits,.54);
        if(refinement>=3){
          const flank=allies.find(a=>dist(a,from)>=1.45&&dist(a,target)<=7.4&&
            Math.abs(delta(facing(a,target),facing(from,target)))>=.35&&conductiveLine(a,target));
          if(flank)echoThread(flank,target,spiritEcho,hits,.57,1.75);
        }
        noteTechnique('실잇기 인장 · 관통',1.05);
      }
      clearSpiritEcho();
      return;
    }
    if(variant==='echo-nova'){
      const pulseHits=refinement?new Set():undefined;
      techniquePulse('echo-seal','summonSeal',target,2.78+rank*.13+extraRadius,.42,amount*1.18,color,null,pulseHits,{echo:true,variant});
      if(refinement)techniquePulse('echo-seal','summonSeal',target,3.45+.32*refinement,.69,amount*.51,color,null,pulseHits,{echo:true,variant});
      noteTechnique('응축 인장 · 폭발',1.25);
      clearSpiritEcho();
      return;
    }
    const relay=variant==='echo-relay',first=marker.remaining===pulses;
    const echoRadius=relay?radius*(first?.94:1.13):radius;
    techniquePulse('echo-seal','summonSeal',target,echoRadius,.09,amount*(relay?(first?.64:.65):.67),color,null,undefined,{echo:true,variant});
    marker.remaining--;
    if(relay){
      if(marker.remaining&&!spiritEcho.returned&&relaySpiritEcho(target,marker)){noteTechnique('연쇄 인장 · 표식 이동',1.3);return;}
      const firstTarget=spiritEcho.firstTarget;
      if(refinement>=3&&!spiritEcho.returned&&firstTarget!==target&&firstTarget.hp>0&&dist(firstTarget,target)<=5.5&&conductiveLine(target,firstTarget)){
        spiritEcho.returned=true;marker.remaining=1;moveSpiritEcho(target,firstTarget,marker);
        noteTechnique('연쇄 인장 · 첫 표적으로 복귀',1.3);
        return;
      }
      noteTechnique('연쇄 인장 · 마지막 파동',1.3);
      clearSpiritEcho();
      return;
    }
    noteTechnique(marker.remaining?'메아리 인장 · 1회 남음':'메아리 인장 · 두 번째 파동',1.3);
    if(!marker.remaining)clearSpiritEcho();
  }
  function flourish(type,origin,radius,color,duration=.52,options={}){
    effect(type,origin.x,origin.z,radius,duration,color,{side:'hero',angle:hero.angle,evolved:!!hero.evolved,...options});
  }
  const rune=seat=>trainingRank(hero,'rune'+seat);
  function stars(at,count,power,damage,{hitGroup,delay=.4}={}){
    for(let n=0;n<count;n++){
      const a=n*TAU/count,offset=count===1?0:1.55;
      const p={x:at.x+Math.sin(a)*offset,z:at.z+Math.cos(a)*offset};
      if(!walkable(p.x,p.z,.10))continue;
      flourish('starfall',p,1.35,GOLD,delay+.15,{strikeAt:delay});
      zone(p,1.35,damage*(.40+power*.10),delay,GOLD,null,false,hitGroup,{impactForm:'light'});
    }
  }
  function chillEnemy(enemy,rank){
    const duration=(1+.35*rank+(item('hyssop')?1:0))*(1+.15*(hero.fruit?.patience||0));
    frostBite(enemy,duration);
  }
  // 빙결: cold that keeps landing on an already chilled foe freezes it solid.
  // Ordinary foes freeze on the third bite, elites need more and stay frozen
  // briefly; bosses only grow heavy with frost.
  function frostBite(e,seconds){
    if(!(e.hp>0))return;
    const already=e.chill>0;
    e.chill=Math.max(e.chill||0,seconds);
    if(e.frozenUntil>time||!already||e.boss||e.thawUntil>time||e.frostLast>time-.3)return;
    const sturdy=e.profile||e.midBoss||e.title;
    e.frostBuild=(e.frostLast>time-2.5?e.frostBuild||0:0)+1;e.frostLast=time;
    if(e.frostBuild<(sturdy?5:3))return;
    e.frostBuild=0;
    const hold=sturdy?1.1:1.9;
    e.frozenUntil=time+hold;e.thawUntil=time+hold+2.5;e.kitStunUntil=Math.max(e.kitStunUntil||0,time+hold);
    e.chill=Math.max(e.chill,hold+.6);
    effect('kit',e.x,e.z,1.1,.5,TEAL,{kit:'freeze',side:'hero'});
    effect('text',e.x,e.z+.35,1,.6,'#cfefff',{text:'빙결',reaction:true});
    cue('impact',.5,e,0);
  }
  // Breaking a frozen foe: a heavy bonus, and with a frost awakening the ice
  // bursts into shards that fly out and chill whoever they strike.
  function shatterFrozen(e,points,angle){
    e.frozenUntil=0;e.kitStunUntil=Math.min(e.kitStunUntil||0,time+.25);
    const frostHeld=heldAugments(hero).some(entry=>entry.element==='frost');
    effect('kit',e.x,e.z,1.3,.55,TEAL,{kit:'shatter',side:'hero',angle,big:frostHeld});
    effect('text',e.x,e.z+.35,1,.7,'#e8f8ff',{text:'파쇄',reaction:true});
    cue('impact',.95,e,angle,'heavy');
    if(frostHeld){
      const count=7,power=Math.max(4,points*.45);
      for(let i=0;i<count;i++){
        const shard=shoot(e,angle+i*Math.PI*2/count+.2,'hero',13,power,4.2,'#bfeaff','bolt',.2,1);
        shard.iceShard=true;shard.exclusiveHits=new Set([e.id]);
        shard.kitOnHit=o=>frostBite(o,1.6);
      }
    }
    return frostHeld?1.8:1.45;
  }
  function frost(at,radius,rank,options){
    flourish('frost',at,radius,TEAL,.65,options);
    mechanics.expose('frost',at,radius,'hero');
    for(const e of enemies)if(e.hp>0&&dist(e,at)<=radius+(e.hurtRadius??e.radius)&&freeLine(at,e))chillEnemy(e,rank);
  }
  function aftershock(at,radius,rank,amount,color){
    flourish('summonSeal',at,radius,color,.48);
    zone(at,radius,amount*(.34+.12*rank),.46,color);
  }
  const canUseArt=i=>Number.isInteger(i)&&i>=0&&i<skillReady.length&&(hero.mounted?i<2:artUnlocked(hero,i));
  const bowNeedsTarget=(i,technique)=>i===1&&!hero.mounted&&hero.weapon==='bow'&&
    (technique?.id==='trail-mark'||technique?.id==='hunter-mark');
  function bowUtilityTarget(preferred){
    const heading=Math.hypot(dx,dz)>.26?Math.atan2(dx,dz):null;
    return techniqueTarget(preferred,8)||nearestFoe(heading,8)||(heading!==null?nearestFoe(null,8):null);
  }
  function bowAttackTarget(heading,range,technique){
    const utility=activeUtility('bow'),mark=utility?.trailMark?.target||utility?.target;
    const target=techniqueTarget(mark,range);
    if(target&&utility.variant==='seam-mark'&&technique?.id==='crosswind-volley'){
      const form=selectedTechniqueForm(hero,0,technique.id);
      if(form?.id==='relay-crosswind'){
        const reach=techniqueFormRefinementRank(hero,form)>=2?5.6:4.3;
        const first=bowTarget(hero,range,new Set([target.id]),undefined,null,
          enemy=>dist(enemy,target)<reach&&freeLine(enemy,target,.10));
        if(first)return first;
      }
    }
    if(target&&(heading===null||Math.abs(delta(facing(hero,target),heading))<1.4))return target;
    return directedFoe(heading,range);
  }
  function beginBladeLink(chain){
    if(chain!==activeBladeChain()||!canUseArt(0))return false;
    const final=++chain.taps===2;
    if(final){
      bladeChain=null;combo=3;
    }
    else{
      chain.until=time+1.55;
      // The second skill beat also counts as the second basic swing.
      // Holding attack here goes straight to the charged finisher.
      prepareFinisher();
    }
    hero.skillPose=1;hero.strikeCharge=0;hero.strikeDash=false;hero.attackFinisher=final;
    hero.combo=final?3:2;
    const duration=final?.35:.23;
    beginMotion(final?.085:.047,duration,duration,()=>{
      attackRecovery=attackMotion.ready;
      kit.bladeLink(chain.id,chain.power,final);
    });
    return true;
  }
  function beginSkill(i,heading=null){
    const mounted=hero.mounted,technique=mounted?null:selectedTechnique(hero,i),cost=skillCost(hero,i,technique);
    if(!canUseArt(i)||time<skillReady[i]||!canAfford(cost))return false;
    if(!mounted&&!kit.canCast(i,technique))return false;
    const reach=technique?.element?14:i?8:18;
    const mountedBow=mounted&&hero.weapon==='bow'&&!i;
    const target=mountedBow?riderTarget(hero,reach):directedFoe(strikeHeading()??heading,reach)||nearestFoe(null,reach);
    if(mountedBow&&!target)return false;
    if((!i||technique?.element)&&target){
      const aim=facing(hero,target);
      if(!hero.mounted)hero.poseTurn=delta(hero.angle+hero.poseTurn,aim);
      hero.angle=aim;
    }
    hero.skillPose=i+1;hero.strikeCharge=0;hero.strikeDash=false;hero.attackFinisher=false;
    const quickUtility=!mounted&&(technique?.element?technique.role!==0:i),instant=!mounted&&technique?.instant;
    const delay=instant?.025:quickUtility?.068:i?.11:.081,duration=instant?.16:quickUtility?.26:i?.35:.313;
    const chain=!mounted&&!i&&hero.weapon==='greatsword'&&bladeLinks[technique?.id]?
      {id:technique.id,taps:0,until:time+1.9,opening:true}:null;
    if(!i)bladeChain=chain;
    beginMotion(delay,duration,duration,()=>{
      attackRecovery=time+(quickUtility?.16:.22);
      if(!mounted&&!kit.canCast(i,technique))return;
      if(mountedBow&&!riderTarget(hero,reach))return;
      const manaBeforeCast=availableMana();
      hero.mana=Math.max(0,manaBeforeCast-cost);
      if(cost>manaBeforeCast&&hero.tree?.cruse){
        hero.hp=Math.max(1,hero.hp-Math.ceil((cost-manaBeforeCast)/2));
        effect('text',hero.x,hero.z+.35,1,.7,'#ffcf7a',{text:'기름병',reaction:true});
      }
      resolveSkill(i,target?.hp>0?target:null,mounted,technique,manaBeforeCast);
    });
    attackMotion.target=target;
    if(chain)attackMotion.openingChain=chain;
    return true;
  }
  function showUtility(art){
    art.start=time;
    flourish('utilityCast',art,art.radius||1.45,art.color,.76,{
      kind:art.kind,frost:art.frost,mounted:hero.mounted,technique:art.technique,variant:art.variant
    });
  }
  function techniqueStep(start,heading,distance,radius=.35,avoidPit=false){
    const point={x:start.x,z:start.z};
    const steps=Math.ceil(distance/.18),dx=Math.sin(heading)*distance/steps,dz=Math.cos(heading)*distance/steps;
    for(let i=0;i<steps;i++){
      if(!walkable(point.x+dx,point.z+dz,radius)||(avoidPit&&room.isPit?.(point.x+dx,point.z+dz,radius)))break;
      point.x+=dx;point.z+=dz;
    }
    return point;
  }
  function techniqueTarget(target,range){
    return target?.hp>0&&dist(hero,target)<=range&&freeLine(hero,target)?target:null;
  }
  function techniqueGround(target,heading,reach){
    if(target&&freeLine(hero,target,.22,true))
      return target;
    return techniqueStep(hero,heading,reach,.22,true);
  }
  function resolveUtilityTechnique(utility,target,rank,duration,amount,form,mastery={},variant=utility.variant){
    const foe=techniqueTarget(target,8),center=foe||hero,heading=foe?facing(hero,foe):hero.angle;
    const fire=form.fireEffect;
    const short=(base)=>base+Math.min(.32,duration*.27)+Math.min(.22,fire*.72);
    const effectRadius=base=>base+rank*.13+form.fireRadius*.46;
    const setTime=base=>{utility.until=time+base+duration};
    switch(utility.technique){
      case 'pilgrim-guard': {
        const ward=short(1.06)+(mastery.ward??0);
        Object.assign(utility,{until:time+ward,color:'#ffdb92'});
        swordWardEdge={until:time+ward+2.4,blocked:false,used:false};
        protect(ward);hero.chill=0;
        noteTechnique('방패 · 이어서 공격 고유기',ward+2.4);
        break;
      }
      case 'iron-stance': {
        const ward=short(.82)+(mastery.ward??0);
        const counter=amount*(.96+fire*.20+(mastery.power??0));
        ironFollowThrough=null;
        Object.assign(utility,{until:time+ward,counter,followThroughPower:counter*.63,
          counterReach:2.65+(mastery.range??0),color:FIRE});
        protect(ward);
        armorCheck(heading,amount*.24,1.90,.64,9,utility.technique);
        break;
      }
      case 'stone-step':
      case 'feather-step': {
        const advance=utility.technique==='stone-step',from={x:hero.x,z:hero.z};
        const distance=advance?2.55+(mastery.range??0):2.75+(mastery.retreat??0);
        const flow=heading+(advance?0:Math.PI),to=techniqueStep(from,flow,distance+fire*.35,.35,true);
        Object.assign(hero,to,{vx:0,vz:0});
        Object.assign(utility,to,{color:advance?FIRE:TEAL,until:time+short(advance?.58:.36)+(advance?(mastery.ward??0):0)});
        effect('trail',from.x,from.z,.42,.30,utility.color,{side:'hero',angle:flow,toX:to.x,toZ:to.z});
        protect(utility.until-time);
        if(advance){
          stoneFollowThrough=null;
          const landed=armorCheck(flow,amount*.38,2.08,.76,12,utility.technique);
          if(landed&&dist(from,to)>=1.35){
            stoneFollowThrough={until:time+2.6,amount:amount*.62};
            noteTechnique('돌파 적중 · 공격 고유기',2.6);
          }
        }else{
          frost(from,effectRadius(1.55),1+rank*.38);
          featherTrace={...from,until:time+3.2,firstShot:nextShot,chillReady:true,pierceReady:dist(from,to)>.65};
          noteTechnique('다음 화살 · 냉각',1.1);
        }
        break;
      }
      case 'watchful-step': {
        const from={x:hero.x,z:hero.z},variant=utility.variant;
        const retreat=variant==='retreating-step',cross=variant==='crossing-reply';
        const reach=(retreat?2.62:cross?2.06:2.22)+Math.min(.44,rank*.07+fire*.23)+(mastery.range??0);
        const offset=retreat?Math.PI:Math.PI*(cross?.34:.5);
        const a=techniqueStep(from,heading+offset,reach,.35,!!variant);
        const b=retreat?a:techniqueStep(from,variant?heading-offset:heading+Math.PI*1.5,reach,.35,!!variant);
        const to=dist(from,a)+(variant?1e-8:0)>=dist(from,b)?a:b;
        const clear=dist(from,to)>.38;
        const evade=Math.min(.46,Math.min(.36,.30+duration*.04+fire*.08)+(mastery.window??0));
        Object.assign(hero,to,{vx:0,vz:0});
        Object.assign(utility,to,{departed:from,color:TEAL,until:time+evade,
          reply:clear?amount*((retreat?.60:cross?.66:.67)+(mastery.power??0)):0,
          replyReach:(retreat?5.80:cross?3.15:3.55)+(mastery.range??0)*.7});
        effect('trail',from.x,from.z,.41,.27,utility.color,{side:'hero',angle:facing(from,to),
          toX:to.x,toZ:to.z,technique:utility.technique,variant});
        protect(clear?evade:evade*.68);
        if(clear){
          evadeUntil=Math.max(evadeUntil,time+evade);
          const replyTarget=nearestFoe(null,variant==='watch-tether'?5.35:retreat?6.2:2.75);
          if(variant==='watch-beacon'||variant==='watch-tether')armWatchForm(utility,replyTarget,amount*.48,2.8);
          else if(replyTarget){
            const angle=facing(hero,replyTarget);
            if(retreat){
              const blade=shoot(hero,angle,'hero',21,amount*.46,6.5,TEAL,'crescent',.32);
              Object.assign(blade,{skill:true,art:'sword',technique:utility.technique,variant});
            }else sweepTechnique({x:hero.x,z:hero.z,angle,radius:2.80,halfAngle:cross?1.14:.79,
              amount:amount*.46,push:.32,color:TEAL,id:utility.technique,variant});
          }
          if(!utility.trace)noteTechnique('타이밍 회피 · 파수 반격',evade+.55);
        }
        break;
      }
      case 'gathering-standard': {
        const ground=utility.variant==='ground-standard',repel=utility.variant==='repelling-standard';
        const line=utility.variant==='line-standard',relay=utility.variant==='relay-standard';
        const reach=clamp(dist(hero,center)-.42,1.65,3.10);
        const point=ground||relay?{x:hero.x,z:hero.z}:techniqueStep(hero,heading,reach,.46,!!utility.variant);
        Object.assign(utility,point,{radius:effectRadius(ground?2.72:3.32)+(mastery.radius??0),
          strikeRadius:effectRadius(repel?2.63:2.04)+(mastery.strikeRadius??0),
          color:ground?'#b9d9bf':line?'#f4d090':relay?'#add9cf':'#e3b480',standardAngle:heading,
          pullUntil:time+(ground?.75:repel?.43:line?.89:relay?0:.63)+(mastery.pullTime??0),
          pullSpeed:(ground?3.30:repel?4.65:3.85)+rank*.18+fire*.36,standardReady:true});
        if(ground)utility.defense=.16;
        if(repel&&utility.refinement)utility.displaced=new Set();
        setTime(3.55);
        blast(utility,1.42,amount*.30,utility.color,0,null,true,undefined,{poiseBonus:6});
        if(relay)noteTechnique('깃발을 지나 대시',3.55);
        break;
      }
      case 'anchor':
        Object.assign(utility,{radius:effectRadius(2.30)+(mastery.radius??0),color:'#a7ddf0',
          defense:Math.min(.39,.29+.020*rank+fire*.12)+(mastery.defense??0),shatterPower:amount*.58});
        setTime(3.2);frost(utility,utility.radius,1+rank*.45);
        noteTechnique('서리 보루 · 냉각된 적에게 고유기',Math.min(2.3,utility.until-time));
        break;
      case 'snare': {
        const point=techniqueGround(foe,heading,2.1);
        Object.assign(utility,{x:point.x,z:point.z,radius:effectRadius(2.35),color:'#8fe2bb',
          slow:Math.min(.78,.62+.026*rank+fire*.20)+(mastery.slow??0),snarePower:amount*.46});
        setTime(4.35);
        let bound=0;
        for(const enemy of enemies)if(canPinBow(enemy)&&snareCovers(utility,enemy)){
          pinBowEnemy({pinTime:.68,angle:facing(utility,enemy)},enemy);
          if(++bound>=2)break;
        }
        break;
      }
      case 'hunter-mark':
        Object.assign(utility,{x:center.x,z:center.z,color:'#ffd889',target:foe,
          mark:Math.min(.40,.26+.022*rank+fire*.16)+(mastery.mark??0),hunterHits:3});
        setTime(5.2);
        break;
      case 'trail-mark': {
        const refinement=mastery.refinement??0;
        utility.color='#a3ead8';
        if(foe){
          Object.assign(utility,{x:foe.x,z:foe.z,
            speed:.12,trailMark:{target:foe,x:hero.x,z:hero.z,angle:heading,firstPierce:true,
              lateral:Math.max(.36,1.18+(mastery.lateral??0)-(variant==='backstep-mark'?Math.min(2,refinement)*.18:0)),
              dashWindow:1.6+(variant==='rolling-mark'?refinement*.18:0)}});
          setTime(5.65);
        }else{
          utility.until=time;
          noteTechnique('표식 대상 없음',1.2);
        }
        break;
      }
      case 'grounding':
        Object.assign(utility,{radius:effectRadius(3.05),color:'#abccff',
          projectileDefense:Math.min(.88,.60+.035*rank+fire*.50+(mastery.projectileDefense??0))});
        setTime(4.30);
        protect(.55);
        break;
      case 'condenser': {
        const point=techniqueGround(foe,heading,2.20);
        Object.assign(utility,{x:point.x,z:point.z,radius:Math.min(1.48,effectRadius(1.30)),color:'#8edafd',slow:.48});
        setTime(5.30+(mastery.duration??0));
        mechanics.expose('water',utility,utility.radius,'hero',1,{duration:utility.until-time});
        flourish('water',utility,utility.radius,utility.color,.56,{technique:utility.technique});
        zone(utility,utility.radius*.76,amount*.26,.14,utility.color,'shock',true,undefined,{terrainLineOfSight:true});
        break;
      }
      case 'repulse':
        Object.assign(utility,{radius:effectRadius(3.10),color:VIOLET,slow:Math.min(.68,.38+fire*.24+(mastery.slow??0))});
        for(const e of enemies){
          if(e.hp<=0||e.boss||e.anchor||e.cast?.signature||e.cast?.motion||!fieldCovers(utility,e))continue;
          impulse(e,facing(utility,e),6.75+rank*.37+fire*2.2);
          e.exposedUntil=Math.max(e.exposedUntil||0,time+1.55);
        }
        setTime(3.1);
        flourish('burst',utility,utility.radius,VIOLET,.28,{technique:utility.technique});
        break;
      case 'weighing-field': {
        const walking=variant==='wake-field',push=variant==='repulsion-field';
        const refinement=mastery.refinement??0;
        const counterweight=variant==='counterweight-field',receiver=variant==='receiver-field';
        const point=counterweight?techniqueStep(hero,heading,clamp(dist(hero,center)*.64,1.80,4.5),.22,true):
          walking?hero:techniqueGround(techniqueTarget(target,5.5),heading,2.60);
        Object.assign(utility,{x:point.x,z:point.z,radius:Math.min(3.10,effectRadius(receiver?2.55:2.37))+(mastery.radius??0)+(walking?refinement*.21:0),
          color:receiver?'#a6e9fc':counterweight?'#ffe0aa':push?'#edb8fd':walking?'#aecaff':'#d2b5ff',
          slow:receiver?.42:push?.31:.35,conducted:false});
        setTime(receiver?5.75:5.30);
        if(receiver)break;
        if(walking)utility.defense=.14;
        for(const e of enemies){
          const distance=dist(e,utility);
          if(e.hp<=0||e.boss||e.anchor||e.cast?.signature||e.cast?.motion||distance<.75||distance>utility.radius||
            !freeLine(e,utility,e.radius+.03,true))continue;
          const direction=push?facing(utility,e):facing(e,utility);
          const force=Math.min(5.8,2.8+distance*.9+rank*.31)+(push?refinement*.8:0);
          impulse(e,direction,force*(counterweight?.62:1));
          flourish('trail',e,.30,utility.color,.29,{angle:direction,technique:utility.technique,
            toX:e.x+Math.sin(direction)*.58,toZ:e.z+Math.cos(direction)*.58});
        }
        break;
      }
      case 'attendant':
        hero.chill=0;
        Object.assign(utility,{radius:effectRadius(2.55),color:'#aff0bc',
          defense:Math.min(.68,.42+.028*rank+fire*.44+(mastery.defense??0)),lifeScale:1});
        protect(.67);
        setTime(3.35);
        break;
      case 'relay': {
        const point=foe||techniqueStep(hero,heading,1.82,.22,true);
        Object.assign(utility,{x:point.x,z:point.z,radius:effectRadius(2.6),color:'#a0dbe9',focus:foe,
          haste:.38+fire*.40+(mastery.haste??0),lifeScale:1});
        techniquePulse(utility.technique,'summonSeal',point,1.65+rank*.12,.11,amount*.81,utility.color,null,undefined,{echo:true,variant:'relay'});
        allies.forEach((ally,i)=>{
          const heading=i*TAU/allies.length;
          const point={x:utility.x+Math.sin(heading)*.92,z:utility.z+Math.cos(heading)*.92};
          if(walkable(point.x,point.z,.22)&&!room.isPit?.(point.x,point.z,.22)&&freeLine(ally,point,.19,true)){
            Object.assign(ally,point);ally.ready=Math.min(ally.ready,.12+i*.055);
          }
        });
        setTime(3.85);
        break;
      }
      case 'spirit-haste':
        Object.assign(utility,{radius:effectRadius(3.1),color:'#b2f5c8',haste:1.16+.13*rank+fire*.72+(mastery.haste??0),
          lifeScale:.80,spiritCharge:.31,sparkReady:true});
        setTime(4.0);
        if(chargeStart!==null)boostSpiritCharge(utility);
        else noteTechnique('격려 · 다음 모아치기 1단계',Math.min(1.85,utility.until-time));
        break;
      case 'spirit-lantern': {
        if(utility.variant==='walking-lantern'){
          Object.assign(utility,{radius:Math.min(1.94,effectRadius(1.53)),color:'#a8f4c7',lifeScale:1,
            familiarPower:1+(mastery.familiarPower??0)*.5,haste:.60+rank*.04+fire*.25,speed:.22+.04*utility.refinement});
          setTime(4.15);
          break;
        }
        if(utility.variant==='gate-lantern'||utility.variant==='sentry-lantern'){
          const gate=utility.variant==='gate-lantern';
          const reach=gate?(foe?clamp(dist(hero,foe)-.85,2.15,3.45):3.08):2.50;
          const point=techniqueStep(hero,heading,reach,.24,true);
          Object.assign(utility,{x:point.x,z:point.z,radius:gate?1.28:Math.min(2.65,effectRadius(1.94)),
            color:gate?'#d5efae':'#a3e4f2',familiarPower:(gate?1.16:1.06)+(mastery.familiarPower??0)*.50,lifeScale:1});
          if(gate){
            utility.gateCharges=utility.refinement>=2?2:1;
            utility.gateInside=dist(hero,utility)<=utility.radius&&conductiveLine(hero,utility);
            utility.gateDash=lastDashAt;
            dashCharges=Math.min(dashCapacity(),dashCharges+1);
            noteTechnique('기착 등불 · 안으로 대시',1.65);
          }else{
            const posted=allies.filter(a=>a.life>0&&dist(utility,a)<=utility.radius&&conductiveLine(utility,a));
            if(!posted.length){
              summon(1,1.25,1,{at:utility,ready:.08,lifeScale:.70});
              flourish('summonSeal',utility,1.49,utility.color,.46,{art:'wand',spiritCount:1,technique:utility.technique,variant:utility.variant});
            }else for(const a of posted)a.ready=Math.min(a.ready,.12);
            noteTechnique('파수 등불 · 자리에서 관통 사격',1.3);
          }
          setTime(gate?6.15:5.1);
          break;
        }
        const lance=utility.variant==='lance-lantern';
        const aimed=techniqueTarget(target,5.5);
        const reach=lance&&foe?clamp(dist(hero,foe)-1.35,0,2.50):aimed?Math.max(0,dist(hero,aimed)-1.10):2.50;
        const point=reach?techniqueStep(hero,heading,reach,.22,true):hero;
        Object.assign(utility,{x:point.x,z:point.z,radius:Math.min(2.75,effectRadius(2.0)),
          color:'#d0f3ae',familiarPower:1+Math.min(.36,.25+rank*.018+fire*.17)+(mastery.familiarPower??0),lifeScale:1});
        if(lance){
          Object.assign(utility,{color:'#b6efe5',familiarPower:1.09+(mastery.familiarPower??0)*.5,
            lances:3+Math.min(2,utility.refinement),lanceAt:time+.40,lancePower:amount*(.59+fire*.11)});
        }
        openSpiritLantern(utility,foe,heading,amount*(lance?.78:.62),lance?2:0);
        setTime(5.05);
        break;
      }
    }
  }
  function resolveUtility(target,rank,level,amount,technique,mastery,variant){
    const w=hero.weapon,center=target?.hp>0?target:hero,original=technique==='origin';
    const {element,rank:elementRank}=elementalTraining(hero,1);
    const form=secondElementEffects(element,elementRank,w),{frost:frozen,fire}=form;
    const inscription=inscriptionPower(hero,1)-1;
    const awakened=(seat,fruit)=>rune(seat)>=5&&!!hero.fruit?.[fruit];
    const duration=.32*rank+.18*(level-1)+.8*inscription+form.extraDuration+
      (inscriptionSlot(w,1)===1&&awakened(1,'love')?.45:0);
    const extended=hero.evolved?.70:0;
    const utility=hero.utility={kind:w,technique,variant,refinement:mastery.refinement||0,
      x:hero.x,z:hero.z,color:GOLD,until:time+3.4+duration+extended};
    if(!original)resolveUtilityTechnique(utility,target,rank,duration+extended*.5,amount,form,mastery,variant);
    else switch(w){
      case 'sword':
        utility.frost=!!(frozen||!fire&&rune(3));
        utility.mechanicRank=utilityMechanicRank(hero);
        utility.bladeReachScale=1.32;
        utility.basicPower=1.06;
        utility.finisherPower=1.96+.045*rank+.035*rune(1)+form.fireEffect+.12*inscription+(mastery.power??0);
        utility.until=time+10+duration+extended+(mastery.duration??0);
        utility.chill=1+rank*.35+rune(3)*.4+form.bladeChill+(awakened(3,'patience')?1.5:0);
        utility.color=utility.frost?'#a2e8ff':'#ff9860';
        protect(.28);
        break;
      case 'greatsword': {
        utility.color=FIRE;
        utility.until=time+1.18+.65*duration+.10*rune(1)+form.fireEffect+extended+(mastery.ward??0);
        protect(utility.until-time);
        blast(hero,1.60,amount*.33,FIRE,.14,'fire',true,undefined,{poiseBonus:6,terrainLineOfSight:true});
        if(hero.evolved)hero.chill=0;
        const mechanicRank=utilityMechanicRank(hero);
        pillarEmbers={until:time+3.6,rank:mechanicRank};
        noteTechnique(mechanicRank===2?'불길 준비 · 차지 / 일반 3타':'불길 준비 · 2단계 이상 차지',3.6);
        break;
      }
      case 'bow':
        utility.speed=.28+.035*rank+form.fireEffect+(hero.evolved?.09:0)+(mastery.speed??0);
        utility.until+=.11*rune(4);
        utility.color='#99f5d8';
        dashCharges=Math.min(dashCapacity(),dashCharges+1);
        utility.eagleRank=utilityMechanicRank(hero);
        utility.windArrowReady=true;
        break;
      case 'wand':
        utility.radius=utilityRadius(w,rank,hero.evolved,form.fireRadius);
        utility.defense=Math.min(.68,.33+.035*rank+form.fireEffect+(hero.evolved?.065:0)+(mastery.defense??0));
        utility.haste=.70+.09*rune(1)+.07*rank+(hero.evolved?.17:0);
        utility.until+=1.00;
        utility.color='#83e9dc';
        utility.guideRank=utilityMechanicRank(hero);
        utility.guideShots=utility.guideRank>0?2:1;
        protect(.46);
        break;
      case 'scales': {
        Object.assign(utility,{x:center.x,z:center.z,radius:utilityRadius(w,rank,hero.evolved,form.fireRadius),color:VIOLET,
          plumbMarks:new Map(),plumbRank:utilityMechanicRank(hero),plumbSpent:false});
        utility.slow=Math.min(.66,.39+.035*rank+.035*rune(1)+form.fireEffect+(mastery.slow??0));
        utility.until+=1.55+.12*rune(4);
        const measured=target?.hp>0&&!target.ward&&plumbTarget(utility,target);
        if(measured)utility.plumbMarks.set(target,0);
        noteTechnique(measured?'다림줄 표식 · 공격 고유기':'다림줄 · 장 안의 적을 사격',1.8);
        break;
      }
    }
    if((w==='bow'||w==='scales')&&awakened(4,'faith'))utility.until+=.65;
    if(hero.aspect==='bastion')protect(.8);
    if(trainingRank(hero,'haven'))protect(.68);
    if(original&&form.lightWard)protect(form.lightWard);
    if(paired('cantor'))frost(hero,cadenceRadius*(fullSet('cantor')?1.4:1),1);
    if(original&&w!=='sword'&&(rune(3)||frozen))frost(utility,(utility.radius||2.3)+form.frostRadius+(awakened(3,'patience')?.75:0),Math.max(frozen,rune(3)));
    // Explicit combination/item bonuses remain attached to the second art.
    if(trainingRank(hero,'crown'))stars(center,2,1,amount);
    if(item('lampstand'))zone(hero,1.9,amount*.55,.65,FIRE,'fire');
    showUtility(utility);
  }
  function resolveMountedSkill(slot,target,amount){
    const weapon=hero.weapon,{color}=horseLoadout(weapon),angle=hero.angle;
    if(weapon==='sword')return mountedSwordArt(slot,target,amount,color);
    const center=target?.hp>0?target:hero;
    if(slot===1){
      if(weapon==='greatsword'){
        protect(1.25);
        hero.utility={kind:weapon,x:hero.x,z:hero.z,color,until:time+1.25};
        blast(hero,3.15,amount*.94,color,.78,'fire',false,undefined,{strikeSkill:'mounted-flare'});
      }else if(weapon==='bow'){
        dashCharges=Math.min(dashCapacity(),dashCharges+2);
        hero.utility={kind:'bow',x:hero.x,z:hero.z,color,speed:.32,until:time+3.25};
        frost(hero,2.9,3);
      }else if(weapon==='scales'){
        const field=hero.utility={kind:'scales',x:center.x,z:center.z,color,radius:4.15,slow:.52,until:time+4.35};
        protect(.45);
        for(const enemy of enemies){
          if(enemy.hp<=0||enemy.boss||enemy.anchor||enemy.cast?.signature||enemy.cast?.motion||
            !fieldCovers(field,enemy)||dist(enemy,center)<.7)continue;
          impulse(enemy,facing(enemy,center),5.3);
        }
      }else{
        protect(.94);summon(2,1.6,3,{familiarArt:true});
        hero.utility={kind:'wand',x:hero.x,z:hero.z,color,radius:3.75,defense:.4,haste:.8,until:time+3.6};
      }
      if(hero.utility)showUtility(hero.utility);
      return;
    }
    if(weapon==='greatsword'){
      for(let i=0;i<3;i++){
        if(!shift(hero,Math.sin(angle)*.68,Math.cos(angle)*.68,.35))break;
        flourish('eruption',hero,1.78,color,.44,{strikeAt:.14});
        zone(hero,1.78,amount*.82,.14+i*.06,color,'fire',true,undefined,{strikeSkill:'mounted-flare'});
      }
      arcStrike(hero,3.12,.38,color,{weight:1,sweep:2.42,contactInstant:true});
      effect('kit',hero.x,hero.z,2.8,.6,color,{kit:'slam',side:'hero'});
      blast(hero,2.8,amount*1.23,color,.9,'fire',false,undefined,{strikeSkill:'mounted-flare'});
      cue('impact',1,hero,angle,'heavy');
    }else if(weapon==='bow'){
      riderVolley(amount,color,true);
      flourish('bladeWind',hero,2.1,color,.27);
    }else if(weapon==='scales'){
      let strikes=0;
      for(let n=0;n<3;n++){
        const aim=angle+n*TAU/3,at={x:center.x+Math.sin(aim)*.94,z:center.z+Math.cos(aim)*.94};
        if(!freeLine(center,at))continue;
        strikes++;
        effect('shock',hero.x,hero.z,.78,.39,color,{side:'hero',toX:at.x,toZ:at.z,link:n});
        effect('kit',at.x,at.z,1.5,.55+n*.16,'#d9c2ff',{kit:'thunder',side:'hero',small:true});
        zone(at,1.72,amount*(.82+n*.13),.16+n*.16,color,'shock',false,undefined,{strikeSkill:'mounted-bolt'});
      }
      if(!strikes)techniquePulse('scales-mounted','judgment',center,1.68,.16,amount*1.15,color,'shock');
    }else{
      for(let n=1;n<=3;n++){
        const at={x:hero.x+Math.sin(angle)*n*1.6,z:hero.z+Math.cos(angle)*n*1.6};
        if(!freeLine(hero,at))break;
        flourish('summonSeal',at,2.0,color,.68,{art:'wand',spiritCount:1});
        zone(at,2,amount*(.65+n*.12),.15+n*.13,color,'shock',true,undefined,{strikeSkill:'mounted-pillar'});
      }
      summon(2,1.7,4,{familiarArt:true,limit:5});
    }
  }
  function resolveDisciplineAttack(target,amount,color){
    const flow=disciplineRank('flow'),counter=disciplineRank('counter'),script=disciplineRank('script');
    if(flow&&comboReadyUntil>time){
      comboReadyUntil=-1;
      for(let i=1;i<=3;i++){
        const at={x:hero.x+Math.sin(hero.angle)*i*1.45,z:hero.z+Math.cos(hero.angle)*i*1.45};
        if(!freeLine(hero,at))break;
        zone(at,1.10+flow*.16,amount*(.30+flow*.10),i*.11,color);
      }
    }
    if(counter&&comboReadyUntil>time){
      comboReadyUntil=-1;
      aftershock(target,1.9+counter*.32,counter+1,amount,color);
      recoverMana(3+counter);
    }
    if(!script||runeReadyUntil<=time)return;
    runeReadyUntil=-1;
    const first=elementalTraining(hero,0).element,second=elementalTraining(hero,1).element;
    const factor=.44+script*.12+(first&&first===second?.25:0);
    switch(first||second){
      case 'fire':
        zone(target,2.1+script*.24,amount*factor,.12,FIRE,'fire');
        zone(target,1.6+script*.24,amount*factor*.80,.52,FIRE,'fire');
        break;
      case 'frost':
        frost(target,2.4+script*.30,2+script);
        zone(target,2.3,amount*factor,.23,TEAL,'frost');
        break;
      default:
        for(const off of [-.27,0,.27]){
          const ray=shoot(hero,hero.angle+off,'hero',16,amount*factor,12,GOLD,'crescent',.33);
          ray.pierce=(ray.pierce||0)+2;
        }
    }
  }
  function sweepTechnique(sweep){
    const {amount,push,color,id,poiseBonus=0,direction=1,radius,halfAngle,angle,variant,imbueElement}=sweep;
    const visualBlade=arcStrike(sweep,radius,.32,color,{sweepId:nextSweep++,angle,sweep:halfAngle*2,weight:.83,skill:1,side:'hero',weapon:hero.weapon,
      direction,technique:id,variant,imbueElement,contactInstant:true});
    breakNear(sweep.x,sweep.z,radius,angle,halfAngle);
    let landed=0;
    for(const e of enemies){
      if(e.hp>0&&bladeTouches(sweep,e)&&freeLine(sweep,e)){
        const before=e.hp-(e.heldDamage||0),heading=facing(sweep,e),chilled=sweep.onContact&&e.chill>0;
        const centered=sweep.centerPoise&&Math.abs(delta(heading,angle))<=.30;
        damageEnemy(e,amount,heading,e.boss?push*.24:push,!sweep.gearEffect,'skill',false,{
          visualBlade,...(sweep.gearEffect?{gearEffect:true}:null),poiseBonus:poiseBonus+(centered?sweep.centerPoise:0),color,impactStyle:'slash',element:imbueElement,impactElement:imbueElement,edenPrimer:sweep.edenPrimer,swordArt:id
        });
        if(e.hp-(e.heldDamage||0)<before){
          landed++;
          sweep.contacts?.add(e);
          sweep.onContact?.(e,chilled);
          if(imbueElement==='frost'&&e.hp>0)chillEnemy(e,1);
        }
      }
    }
    return landed;
  }
  const edenArtColor=element=>element==='frost'?'#a2e8ff':FIRE;
  function infuseEdenArtShot(shot,element,edenPrimer){
    if(!element)return shot;
    shot.imbueElement=element;
    shot.color=edenArtColor(element);
    shot.maneuver={...shot.maneuver,element,impactElement:element,edenPrimer};
    if(element==='frost')shot.chillOnHit??=1;
    return shot;
  }
  function formCrescent({from,angle,range,radius,pierce,amount,color=GOLD,variant,element,chillOnHit,exclusiveHits,evolved=false,edenPrimer,swordForm}){
    const blade=shoot(from,angle,'hero',variant==='echo-blade'?13:16,amount,range,color,'crescent',radius,pierce);
    Object.assign(blade,{art:'sword',skill:true,charged:false,maneuver:null,variant,chillOnHit,exclusiveHits,evolved});
    infuseEdenArtShot(blade,element,edenPrimer);
    if(swordForm)blade.maneuver={...blade.maneuver,swordForm};
  }
  function otherSwordTarget(from,excluded,range){
    let closest=null,reach=range;
    for(const foe of enemies){
      if(foe.hp<=0||excluded.has(foe.id))continue;
      const distance=dist(from,foe);
      if(distance>=.35&&distance<reach&&freeLine(from,foe,.12)){closest=foe;reach=distance}
    }
    return closest;
  }
  function armWatchForm(watch,target,amount,seconds){
    if(watch.variant==='watch-tether'&&!target||watch.trace?.used)return;
    if(watch.trace){
      watch.trace.amount=Math.max(watch.trace.amount,amount);
      watch.trace.until=time+seconds;
    }else{
      watch.trace={variant:watch.variant,rank:watch.refinement,from:watch.departed,target,amount,until:time+seconds};
    }
    swordDodgeForm=watch.trace;
    const mark=watch.variant==='watch-beacon'?watch.departed:swordDodgeForm.target;
    flourish('utilityContact',mark,.64,TEAL,.36,{kind:'sword',angle:hero.angle});
    noteTechnique(watch.variant==='watch-beacon'?'잔상 준비 · 공격 고유기':'교환 준비 · 표식 타격',seconds);
  }
  function releaseWatchTrace(angle,target){
    const trace=swordDodgeForm;
    if(trace?.variant!=='watch-beacon'||trace.used||trace.until<=time)return null;
    trace.used=true;
    const aimed=trace.rank&&target?.hp>0&&freeLine(trace.from,target,.12);
    const heading=aimed?facing(trace.from,target):angle;
    delayed.push({at:time+.10,swordFormCut:{from:trace.from,angle:heading,range:6.0,radius:.35,pierce:trace.rank>=2?1:0,
      amount:trace.amount*.92,variant:trace.variant,color:TEAL}});
    return trace.from;
  }
  function releaseSwordFormCut(cut){
    const {fallback,target,rank,returning,step,from,angle,range}=cut;
    if(returning){
      const to=target||(rank?hero:fallback);
      const distance=dist(from,to);
      if(distance>.32&&freeLine(from,to,.12))formCrescent({...cut,angle:facing(from,to),range:distance});
      if(rank===3&&dist(hero,fallback)>.70&&dist(from,fallback)>.32&&freeLine(from,fallback,.12))
        formCrescent({...cut,angle:facing(from,fallback),range:dist(from,fallback),amount:cut.amount*.63});
      return;
    }
    if(step){
      const origin={x:hero.x,z:hero.z};
      const aim=target||rank&&otherSwordTarget(origin,new Set(),range);
      const heading=aim&&freeLine(origin,aim,.12)?facing(origin,aim):angle;
      formCrescent({...cut,from:origin,angle:heading});
      if(rank===3&&dist(origin,from)>.70)formCrescent({...cut,angle,amount:cut.amount*.60});
      return;
    }
    formCrescent(cut);
  }
  function swordFormHit(enemy,kind,maneuver){
    const skill=kind==='skill'&&(maneuver?.swordForm||maneuver?.edenPrimer||maneuver?.shot?.art==='sword'||maneuver?.swordArt);
    const trace=swordDodgeForm;
    const form=maneuver?.swordForm;
    if(form?.mana&&enemy!==form.manaTarget){form.mana=false;recoverMana(5)}
    if(trace?.variant==='watch-tether'&&!trace.used&&trace.until>time&&trace.target===enemy&&
      (kind==='weapon'&&maneuver?.blade||skill&&(trace.rank||maneuver.swordArt==='crosscut'))){
      trace.used=true;
      const angle=facing(hero,enemy),back=techniqueStep(enemy,angle,1.05,.14,true);
      const from=dist(back,enemy)>.35?back:{x:hero.x,z:hero.z};
      delayed.push({at:time+.12,swordFormCut:{from,angle:facing(from,enemy),range:dist(from,enemy)+2.9,
        radius:trace.rank>=2?.56:.39,pierce:trace.rank>=2?1:0,amount:trace.amount*.94,
        variant:trace.variant,color:TEAL,swordForm:trace.rank===3?{mana:true,manaTarget:enemy}:null}});
    }
    if(!form?.chain)return;
    form.chain=0;
    const hit={x:enemy.x,z:enemy.z},excluded=new Set([...form.excluded,enemy.id]);
    const {shot}=maneuver;
    const aim=otherSwordTarget(hit,excluded,form.range);
    const element=maneuver.element;
    const flags={variant:shot.variant,amount:shot.damage*.55,element,exclusiveHits:excluded,edenPrimer:maneuver.edenPrimer};
    if(form.side){
      for(const side of form.double?[-1,1]:[1]){
        const origin=techniqueStep(hit,shot.angle+side*Math.PI*.54,form.side,.15,true);
        if(dist(origin,hit)<.45||!freeLine(origin,hit,.12))continue;
        delayed.push({at:time+.17,swordFormCut:{...flags,exclusiveHits:form.shared,from:origin,angle:facing(origin,hit),range:dist(origin,hit)+1.25,
          radius:.31,pierce:form.pierce}});
      }
    }else if(aim){
      delayed.push({at:time+.10,swordFormCut:{...flags,from:hit,angle:facing(hit,aim),range:dist(hit,aim)+1.35,radius:.31,pierce:form.pierce||0}});
    }else if(form.turn){
      const origin=techniqueStep(hit,shot.angle,1.45,.15,true);
      if(dist(origin,hit)>.40)delayed.push({at:time+.15,swordFormCut:{...flags,exclusiveHits:form.excluded,
        from:origin,angle:shot.angle+Math.PI,range:3.15,radius:.31,pierce:0}});
    }
  }
  function techniquePulse(id,type,point,radius,delay,amount,color,element=null,hitGroup,visual){
    flourish(type,point,blastRadius(radius,element),color,delay+.30,{strikeAt:delay,technique:id,...visual});
    const impactForm=type==='summonSeal'||id==='spirit-bloom'?'spirit':id==='snare'?'pierce':element;
    zone(point,radius,amount,delay,color,element,true,hitGroup,{impactForm,strikeSkill:id});
  }
  function crosswindWing({origin,side,volley,link}){
    if(link){
      if(locked&&hero.weapon==='bow'&&!hero.mounted)fireCrosswindLink(link);
      return;
    }
    const {id,angle,foe,convergence,release,variant,volleyHits,pinHits,fanHits,pinTime,rollingTrail,fanSpread}=volley;
    const fan=variant==='fan-crosswind';
    const followed=variant==='staggered-crosswind'&&foe?.hp>0&&freeLine(origin,foe,.095);
    const target=followed?foe:convergence;
    const clear=!fan&&dist(release,origin)>.5&&dist(origin,target)>.65&&freeLine(origin,target,.095);
    const heading=clear?facing(origin,target):angle+side*(fan?fanSpread:.23);
    const arrow=shoot(hero,heading,'hero',22,volley.amount*.79,16,side<0?'#bde6d8':'#f4cd8f','arrow',.32);
    Object.assign(arrow,release,{art:'bow',technique:id,variant,volleyHits,skill:true,charged:false,charge:0,rollingTrail,wingPin:true});
    if(variant==='staggered-crosswind')arrow.maneuver=null;
    if(fan)Object.assign(arrow,{fanHits,fanWing:side<0?0:1,pinTime,release});
    else if(clear)Object.assign(arrow,origin,{pinHits,pinWing:side<0?1:2,pinTime,release});
    else if(variant)arrow.release=release;
  }
  function crosswindVolley(id,foe,angle,amount,mastery,variant){
    const release={x:hero.x,z:hero.z},fan=variant==='fan-crosswind';
    const refinement=mastery.refinement??0;
    if(variant==='relay-crosswind'){
      const struck=new Set();
      const arrow=shoot(hero,angle,'hero',24,amount*1.10,16,TEAL,'arrow',.32);
      Object.assign(arrow,{art:'bow',technique:id,variant,exclusiveHits:struck,
        relay:{release,struck,refinement,left:refinement>=1?2:1,amount}});
      return;
    }
    if(variant==='hinge-crosswind'){
      const volleyHits=new Map(),pinHits=refinement===3?new Map():null;
      for(const side of [-1,1]){
        const arrow=shoot(hero,angle+side*.51,'hero',19,amount*.90,13.5,side>0?'#edcf8d':TEAL,'arrow',.32);
        Object.assign(arrow,{art:'bow',technique:id,variant,volleyHits,release,wingPin:true,pinTime:.96+(mastery.pinTime??0),
          hinge:{at:2.45,angle,foe,refinement,side,pinHits,extraPierce:refinement>=1}});
        if(arrow.hinge.extraPierce)arrow.pierce=(arrow.pierce||0)+1;
      }
      return;
    }
    const staggerGap=.14-.035*refinement;
    const center=shoot(hero,angle,'hero',24,amount*1.02,16,TEAL,'arrow',.32);
    const volley={id,angle,foe,convergence:foe?{x:foe.x,z:foe.z}:techniqueStep(hero,angle,8,.12),release,variant,amount,
      volleyHits:new Map(),pinHits:new Map(),fanHits:fan?{targets:[],spent:false,captureMiddle:refinement===3}:null,
      pinTime:.91+(mastery.pinTime??0),rollingTrail:center.rollingTrail,fanSpread:.38+Math.min(2,refinement)*Math.PI/36};
    Object.assign(center,{art:'bow',technique:id,variant,volleyHits:volley.volleyHits});
    for(const side of [-1,1]){
      const origin=fan?release:techniqueStep(release,angle+side*Math.PI*.5,1.34,.15);
      const wing={origin,side,volley};
      if(variant==='staggered-crosswind')delayed.push({at:time+staggerGap*(side<0?1:2),crosswind:wing});
      else crosswindWing(wing);
    }
  }
  function bowTarget(from,reach,hitIds,heading,preferred,accept){
    const available=foe=>foe?.hp>0&&!hitIds?.has(foe.id)&&dist(from,foe)>.38&&
      (heading===undefined||Math.abs(delta(facing(from,foe),heading))<1.47)&&freeLine(from,foe,.10)&&(!accept||accept(foe));
    if(preferred&&dist(from,preferred)<reach&&available(preferred))return preferred;
    let target=null,nearest=reach;
    for(const foe of enemies){
      const distance=dist(from,foe);
      if(distance<nearest&&available(foe)){target=foe;nearest=distance}
    }
    return target;
  }
  function turnHingeArrow(arrow){
    const {angle,foe,side,refinement,pinHits,extraPierce}=arrow.hinge;
    arrow.hinge=null;
    if(extraPierce)arrow.pierce=Math.max(0,(arrow.pierce||0)-1);
    const target=bowTarget(arrow,refinement>=2?7.2:5.5,arrow.hitIds,angle,foe);
    arrow.angle=target?facing(arrow,target):angle;
    arrow.speed=24;
    if(pinHits)Object.assign(arrow,{pinHits,pinWing:side<0?1:2,hingeBent:true});
    flourish('utilityContact',arrow,.67,arrow.color,.23,{kind:'bow',angle:arrow.angle});
  }
  function queueCrosswindLink(link){
    delayed.push({at:time+.06,crosswind:{link}});
  }
  function fireCrosswindLink({from,angle,range,amount,pierce,variant,relay,exclusiveHits,seamTrail,returning}){
    const color=returning?'#f4d796':'#9deccf';
    const arrow=shoot(from,angle,'hero',22,amount,range,color,'arrow',.31);
    Object.assign(arrow,{art:'bow',color,damage:amount,pierce,needle:false,skill:true,charged:false,maneuver:null,
      technique:variant==='angle-mark'?'trail-mark':'crosswind-volley',variant,relay,exclusiveHits,seamTrail,returning,followUp:true});
    flourish('utilityContact',from,.73,color,.24,{kind:'bow',angle});
  }
  function relayCrosswind(arrow,enemy){
    const relay=arrow.relay,from={x:enemy.x,z:enemy.z};
    arrow.relay=null;
    const reach=relay.refinement>=2?5.6:4.3;
    const marked=relay.refinement>=2?activeUtility('bow')?.trailMark?.target:null;
    const target=relay.left&&bowTarget(from,reach,relay.struck,undefined,marked);
    if(target){
      queueCrosswindLink({from,angle:facing(from,target),range:dist(from,target)+.70,amount:relay.amount*.68,
        pierce:0,variant:arrow.variant,relay:{...relay,left:relay.left-1},exclusiveHits:relay.struck,seamTrail:arrow.seamTrail});
      noteTechnique('이어받는 횡풍 · 다음 적',.84);
    }else if(relay.refinement===3&&dist(from,relay.release)>.75){
      queueCrosswindLink({from,angle:facing(from,relay.release),range:dist(from,relay.release),amount:relay.amount*.54,
        pierce:0,variant:arrow.variant,exclusiveHits:relay.struck,returning:true});
      noteTechnique('이어받는 횡풍 · 돌아오는 화살',.95);
    }
  }
  function verdictSpark(from,to,variant,link=0,color=VIOLET){
    effect('shock',from.x,from.z,.58,.39,color,{side:'hero',toX:to.x,toZ:to.z,technique:'forked-verdict',variant,link});
  }
  function verdictContact(enemy,origin,amount,color){
    const before=enemy.hp-(enemy.heldDamage||0);
    damageEnemy(enemy,amount,facing(origin,enemy),.16,true,'skill',false,{element:'shock',color});
    return enemy.hp-(enemy.heldDamage||0)<before;
  }
  function nextVerdictTarget(origin,hitGroup,reach){
    let target=null,nearest=reach;
    for(const e of enemies){
      const distance=dist(origin,e);
      if(e.hp-(e.heldDamage||0)<=0||hitGroup.has(e.id)||distance>nearest||!conductiveLine(origin,e))continue;
      nearest=distance;target=e;
    }
    return target;
  }
  function fieldCovers(field,point){
    return dist(field,point)<=field.radius&&conductiveLine(field,point);
  }
  function receiverTargetEligible(field,enemy){
    return enemy&&enemy.hp-(enemy.heldDamage||0)>0&&fieldCovers(field,enemy);
  }
  function unarmedReceiverField(){
    const field=activeUtility('scales');
    if(field?.variant!=='receiver-field'||field.receiverSpent||receiverTargetEligible(field,field.receiverTarget))return null;
    return field;
  }
  function receiverAimTarget(field){
    let target=null,reach=scalesBoltRange;
    for(const enemy of enemies){
      const distance=dist(hero,enemy);
      if(distance>=reach||enemy.ward||!receiverTargetEligible(field,enemy)||!freeLine(hero,enemy,.085))continue;
      reach=distance;target=enemy;
    }
    return target;
  }
  function receiverHint(field){
    if(field.receiverSpent)return field.receiverLanded?'도체 연계 · 전류 방출':'도체 · 전류 막힘';
    if(field.receiverTarget)return '도체 · 전극 연결 · 공격 고유기';
    if(field.receiverMissUntil>time)return '장 밖 적중 · 장 안의 적 조준';
    return chargeLevel()>=2?'도체 · 장 안의 적에게 발사':'도체 · 장 안에 2단계 모아치기';
  }
  function relayVerdict(enemy,amount,hitGroup){
    const field=activeUtility('scales'),receiver=field?.receiverTarget;
    if(!field||!receiverTargetEligible(field,receiver)||
      dist(enemy,receiver)>(field.refinement?5.0:3.8)||!conductiveLine(enemy,receiver))return;
    field.receiverTarget=null;
    field.receiverSpent=true;
    const origin=enemy===receiver?field:enemy;
    verdictSpark(origin,receiver,field.variant,0,field.color);
    hitGroup.add(receiver.id);
    field.receiverLanded=verdictContact(receiver,origin,amount*(field.refinement>=2?.68:.50),field.color);
    if(!field.receiverLanded||field.refinement<3)return;
    const next=nextVerdictTarget(receiver,hitGroup,2.35);
    if(!next)return;
    hitGroup.add(next.id);
    verdictSpark(receiver,next,field.variant,1,field.color);
    verdictContact(next,receiver,amount*.36,field.color);
  }
  function verdictRail(cast,origin,angle,length,width,amount,link,maxHits=4){
    const {variant,hitGroup}=cast,dx=Math.sin(angle),dz=Math.cos(angle);
    let end=techniqueStep(origin,angle,length,.12,true);
    const reach=dist(origin,end);
    if(reach<.15)return {end,hits:[]};
    const candidates=[];
    for(const e of enemies){
      if(e.hp-(e.heldDamage||0)<=0||hitGroup.has(e.id))continue;
      const x=e.x-origin.x,z=e.z-origin.z,along=x*dx+z*dz,radius=e.hurtRadius??e.radius;
      if(along<-.12||along>reach||Math.abs(x*dz-z*dx)>width+radius||!conductiveLine(origin,e))continue;
      candidates.push({e,along});
    }
    candidates.sort((a,b)=>a.along-b.along||a.e.id-b.e.id);
    const hits=[];
    for(const {e} of candidates.slice(0,maxHits)){
      hitGroup.add(e.id);
      if(verdictContact(e,origin,amount,VIOLET))hits.push(e);
    }
    if(maxHits===1&&candidates.length)end={x:candidates[0].e.x,z:candidates[0].e.z};
    verdictSpark(origin,end,variant,link);
    return {end,hits};
  }
  function castAxisVerdict(cast){
    const {center,angle,amount,refinement,hitGroup}=cast;
    const sides=[-1,1].map((side,index)=>verdictRail(cast,center,angle+side*Math.PI*.5,3.05,.34,amount,index));
    const [left,right]=sides.map(side=>side.hits);
    const actual=[...left,...right],field=activeUtility('scales');
    if(!actual.length&&sides.every(side=>dist(center,side.end)<.80)){
      const corridor=verdictRail(cast,cast.origin,angle,dist(cast.origin,center)+.62,.32,amount*.90,0,3);
      actual.push(...corridor.hits);
      if(corridor.hits.length)noteTechnique('가르는 판결 · 좁은 길의 정면 번개',1.1);
    }
    const balanced=field?.variant==='counterweight-field'&&actual.some(e=>fieldCovers(field,e));
    if(balanced&&field.refinement>=3)for(const e of actual)pullCounterweights(field,e);
    if(balanced||refinement&&left.length&&right.length){
      const length=refinement>=2?3.5:2.5;
      const forward=verdictRail(cast,center,angle,length,.31,amount*.75,2);
      actual.push(...forward.hits);
      if(balanced&&dist(center,forward.end)>=.15)noteTechnique('균형추 연계 · 정면 번개',1.2);
      if(refinement===3&&left.length&&right.length)
        actual.push(...verdictRail(cast,center,angle+Math.PI,length,.31,amount*.75,3).hits);
    }
    for(const e of actual)relayVerdict(e,amount,hitGroup);
  }
  function castReboundVerdict(cast){
    const {origin,angle,amount,refinement,hitGroup,returning}=cast;
    if(!returning){
      const {end,hits}=verdictRail(cast,origin,angle,7.9,.25,amount*1.15,0,1);
      const first=hits[0];
      if(!first)return;
      relayVerdict(first,amount,hitGroup);
      delayed.push({at:time+(refinement>=2?.20:.27),fork:{...cast,returning:{end,first}}});
      return;
    }
    const {end,first}=returning;
    if(refinement&&first.hp>0&&dist(first,end)<=.72&&conductiveLine(end,first)){
      verdictContact(first,end,amount*.34,VIOLET);
    }
    const {hits}=verdictRail(cast,end,facing(end,origin),dist(end,origin),refinement>=2?.44:.25,amount*.86,1,2);
    for(const e of hits)relayVerdict(e,amount,hitGroup);
    if(refinement<3||!hits.length)return;
    const last=hits.at(-1),next=nextVerdictTarget(last,hitGroup,2.45);
    if(next){
      hitGroup.add(next.id);
      verdictSpark(last,next,cast.variant,2);
      verdictContact(next,last,amount*.42,VIOLET);
    }
  }
  function castConfluence(id,point,rank,amount,mastery){
    const origin={x:point.x,z:point.z},radius=2.34+rank*.14,delay=.20;
    const follow={origin,target:null,radius:2.03+rank*.16+(mastery.outerRadius??0),amount:amount*.88};
    flourish('judgment',origin,blastRadius(radius,'shock'),VIOLET,delay+.30,{strikeAt:delay,technique:id});
    zone(origin,radius,amount*.75,delay,VIOLET,'shock',true,undefined,{terrainLineOfSight:true,onContact(e){
      if(!follow.target||dist(origin,e)<dist(origin,follow.target))follow.target=e;
    }});
    delayed.push({at:time+.36,fork:{confluence:follow}});
  }
  function forkVerdict(cast){
    const {origins,variant,hitGroup,reach,stepReach,amount,color,refinement,twinHits}=cast;
    if(cast.confluence){
      const {origin,target,radius,amount}=cast.confluence;
      const center=target?.hp>0&&dist(origin,target)<=3.1&&conductiveLine(origin,target)?target:origin;
      techniquePulse('confluence','judgment',center,radius,.13,amount,VIOLET,'shock');
      return;
    }
    if(cast.chainEcho){
      const {origin,enemy,amount}=cast.chainEcho;
      if(enemy.hp>0&&dist(origin,enemy)<8.6&&conductiveLine(origin,enemy)){
        effect('shock',origin.x,origin.z,.56,.37,VIOLET,{side:'hero',toX:enemy.x,toZ:enemy.z,technique:'scales-chain'});
        verdictContact(enemy,origin,amount,VIOLET);
      }
      return;
    }
    if(variant==='axis-verdict'){castAxisVerdict(cast);return}
    if(variant==='rebound-verdict'){castReboundVerdict(cast);return}
    const field=activeUtility('scales'),chain=variant==='bridge-verdict';
    const resonant=field?.technique==='weighing-field'&&field.variant!=='counterweight-field'&&field.variant!=='receiver-field'&&
      origins.some(p=>fieldCovers(field,p));
    const branches=[];
    let last=origins[0];
    for(let count=0;count<(resonant?3:2);count++){
      const primary=chain?last:origins[count%origins.length];
      const reserve=origins.length===2?origins[1-count%2]:null;
      let enemy=null,source=primary;
      for(const origin of reserve?[primary,reserve]:[primary]){
        let nearest=reach+(chain&&count>0?stepReach:0);
        for(const foe of enemies){
          const distance=dist(origin,foe);
          if(foe.hp<=0||hitGroup.has(foe.id)||distance>nearest||
            (distance===nearest&&enemy&&foe.id>enemy.id)||!conductiveLine(origin,foe))continue;
          nearest=distance;enemy=foe;source=origin;
        }
        if(enemy)break;
      }
      if(!enemy)break;
      hitGroup.add(enemy.id);
      last={x:enemy.x,z:enemy.z};
      branches.push({enemy,source,to:last});
    }
    if(branches.length===3)noteTechnique('저울의 장 · 추가 갈래',1.25);
    const actual=[];
    branches.forEach(({enemy,source,to},i)=>{
      effect('shock',source.x,source.z,.65,.42,color,{side:'hero',toX:to.x,toZ:to.z,technique:'forked-verdict',variant,link:i});
      if(verdictContact(enemy,source,amount,color))actual.push(enemy);
      mechanics.expose('shock',enemy,.80,'hero',1,{lineOfSight:conductiveLine});
    });
    for(const e of actual)relayVerdict(e,amount,hitGroup);
    if(!actual.length&&cast.primary?.enemy.hp>0&&conductiveLine(cast.primary.from,cast.primary.enemy)){
      const {enemy,from}=cast.primary;
      verdictSpark(from,enemy,variant,0,color);
      verdictContact(enemy,from,amount*.52,color);
    }
    if(refinement===3&&chain&&actual.length>=2){
      const last=actual.at(-1),next=nextVerdictTarget(last,hitGroup,2.6);
      if(next){
        hitGroup.add(next.id);
        verdictSpark(last,next,variant,branches.length,color);
        verdictContact(next,last,amount*.68,color);
      }
    }
    if(twinHits?.every(Boolean))for(const [index,origin] of origins.entries())
      verdictRail(cast,origin,facing(origins[1-index],origin),2.4,.22,amount*.66,branches.length+index);
  }
  function castForkedVerdict(id,foe,angle,rank,amount,mastery,variant){
    const center=techniqueGround(foe,angle,4.15),hitGroup=new Set();
    const twin=variant==='twin-verdict';
    const refinement=mastery.refinement??0;
    if(variant==='axis-verdict'||variant==='rebound-verdict'){
      delayed.push({at:time+.16,fork:{origin:{x:hero.x,z:hero.z},center:{x:center.x,z:center.z},angle,
        amount:amount*(variant==='axis-verdict'?1.13:1.04),variant,refinement,hitGroup}});
      return;
    }
    const origins=twin?[-1,1].map(side=>techniqueStep(center,angle+side*Math.PI*.5,.96,.22,true))
      .filter(p=>dist(center,p)>.52&&freeLine(hero,p,.22,true)):[];
    if(origins.length<2)origins.unshift({x:center.x,z:center.z});
    const radius=(twin&&origins.length===2?.99:1.30)+rank*.09+(twin?refinement*.16:0),delay=.17;
    const twinHits=twin&&refinement===3&&origins.length===2?[false,false]:null;
    const fork={origins,variant,hitGroup,reach:4.25+rank*.22+(mastery.branchReach??0),
      stepReach:Math.min(2,refinement)*.65,amount:amount*.75,color:VIOLET,refinement,twinHits};
    for(const [index,point] of origins.entries()){
      flourish('judgment',point,blastRadius(radius,'shock'),VIOLET,delay+.30,{strikeAt:delay,technique:id,variant});
      zone(point,radius,amount*1.19,delay,VIOLET,'shock',true,hitGroup,{terrainLineOfSight:true,onContact(e){
        if(twinHits)twinHits[index]=true;
        if(!fork.primary)fork.primary={enemy:e,from:point};
        relayVerdict(e,amount,hitGroup);
      }});
    }
    delayed.push({at:time+.25,fork});
  }
  function dawnReprisal(rank,amount,color,mastery,variant,edenElement,edenPrimer,watchFrom){
    const speed=21,angle=hero.angle,origin={x:hero.x,z:hero.z};
    const to=techniqueStep(hero,angle,6.8+rank*.58+(mastery.range??0),.12);
    const range=dist(hero,to),armed=dawnReprisalUntil>time;
    dawnReprisalUntil=-1;
    if(range<.18)return;
    const pierce=1+Math.floor(rank/3),volleyHits=new Map(),returnPaths=[];
    const refinement=mastery.refinement||0;
    const advanced=variant==='step-reprisal'||variant==='split-reprisal';
    if(advanced){
      const first={from:origin,angle,range,amount:amount*1.30,color,radius:.36,pierce,variant,element:edenElement,edenPrimer};
      if(variant==='split-reprisal'){
        formCrescent({...first,swordForm:{chain:1,range:5,side:(refinement>=2?2.25:1.32)+(armed?.65:0),
          double:refinement===3&&armed,pierce:refinement?1:0,excluded:new Set(),shared:new Set()}});
      }else{
        formCrescent(first);
        if(armed)delayed.push({at:time+.29,swordFormCut:{...first,step:true,amount:amount*.73,
          target:watchFrom,rank:refinement,pierce:pierce+(refinement>=2?1:0)}});
      }
      if(armed)noteTechnique('되베기 발동',.82);
      return;
    }
    const fork=variant==='forked-dawn'&&range>1.4;
    const wings=fork?[-1,1].map(side=>techniqueStep(hero,angle+side*Math.PI*.5,1.04,.14,true))
      .filter(start=>dist(start,hero)>.30):[];
    let emitted=false;
    for(const start of wings){
      const heading=facing(start,to),end=techniqueStep(start,heading,dist(start,to),.12);
      const reach=dist(start,end);
      if(reach<.32)continue;
      const blade=shoot(start,heading,'hero',speed,amount*.94,reach,color,'crescent',.32,pierce);
      Object.assign(blade,{skill:true,art:'sword',technique:'dawn-reprisal',variant,volleyHits});
      infuseEdenArtShot(blade,edenElement,edenPrimer);
      if(refinement&&armed)returnPaths.push({from:end,angle:heading+Math.PI,range:reach});
      emitted=true;
    }
    if(!emitted){
      const blade=shoot(hero,angle,'hero',speed,amount*1.37,range,color,'crescent',.36,pierce);
      Object.assign(blade,{art:'sword',technique:'dawn-reprisal',variant});
      infuseEdenArtShot(blade,edenElement,edenPrimer);
    }
    if(!armed)return;
    const forward=variant==='standing-dawn';
    const delay=forward?.24:range/speed+.045;
    const factor=(forward?.84:.78)+(mastery.power??0);
    const echo={from:forward?origin:to,angle:forward?angle:angle+Math.PI,range,amount:amount*factor,pierce,variant,forward,refinement,edenElement,edenPrimer};
    if(returnPaths.length){
      const sharedHits=new Map();
      for(const path of returnPaths)delayed.push({at:time+delay,
        dawnEcho:{...echo,...path,amount:echo.amount*(returnPaths.length===2?.65:1),sharedHits}});
    }else delayed.push({at:time+delay,dawnEcho:echo});
    noteTechnique(forward?'정면 되베기':'되베기 발동',.82);
  }
  function faultImpact(variant,angle,point,radius,delay,amount,color,hitGroup,options){
    flourish('eruption',point,blastRadius(radius),color,delay+.34,
      {strikeAt:delay,angle,fissure:true,technique:'fault-hammer',variant});
    zone(point,radius,amount,delay,color,null,true,hitGroup,options);
  }
  function faultHammer(rank,amount,color,mastery,variant,target){
    const angle=hero.angle,forward=3.85+rank*.14,add=mastery.radius??0;
    const poiseBonus=24+rank*2.5+(mastery.poise??0),refinement=mastery.refinement||0;
    const hitGroup=variant?new Set():undefined,landed=new Set(),origin={x:hero.x,z:hero.z};
    const mark=(right,distance)=>{
      const x=origin.x+Math.cos(angle)*right+Math.sin(angle)*distance;
      const z=origin.z-Math.sin(angle)*right+Math.cos(angle)*distance;
      return {x,z};
    };
    function impact(point,radius,delay,factor,extra){
      faultImpact(variant,angle,point,radius,delay,amount*factor,color,hitGroup,{poiseBonus,...extra,onContact:(foe,chilled)=>{
        shatterColdAnchor(foe,chilled);
        extra?.onContact?.(foe);
      }});
    }
    if(variant==='anvil-fault'){
      const reach=Math.min(2.85+rank*.12,target?Math.max(1.25,dist(origin,target)):Infinity);
      const point=techniqueStep(origin,angle,reach,.28,true),delay=.22;
      if(anvilFault)anvilFault.marker.life=0;
      const marker=effect('eruption',point.x,point.z,.57,3.2,color,{side:'hero',angle,
        strikeAt:3.2,fissure:true,technique:'fault-hammer',variant,restingFault:true});
      anvilFault={point,angle,until:time+3.2,refinement,amount:amount*.68,radius:1.15+add,marker,color};
      impact(point,1.40+add,delay,1.10);
      noteTechnique('단층 준비 · 차지 / 일반 3타',3.2);
      return;
    }
    if(variant==='ram-fault'){
      const to=techniqueStep(origin,angle,1.65,.39,true);
      const distance=dist(origin,to);
      Object.assign(hero,to,{vx:0,vz:0});
      if(distance>.25)flourish('trail',origin,.55,color,.35,{angle,toX:to.x,toZ:to.z,technique:'fault-hammer',variant});
      const reach=Math.min(1.72+rank*.14,target?Math.max(.88,dist(to,target)):Infinity);
      const front=techniqueStep(to,angle,reach,.28,true);
      const banner=activeUtility('greatsword');
      const backed=refinement===3&&banner?.technique==='gathering-standard'&&dist(to,banner)<=2.25&&
        freeLine(to,banner,.24,true);
      let followed=false;
      impact(front,1.55+add,.20,1.23,{poiseBonus:poiseBonus+(refinement>=2&&distance>=1.35?15:0),onContact:()=>{
        if(!refinement||followed)return;
        followed=true;
        impact(origin,1.09+add,.16,.55);
        if(backed)impact(banner,1.18+add,.25,.63);
      }});
      return;
    }
    if(variant==='running-fault'){
      let count=0;
      for(const [distance,delay] of [[1.28,.20],[2.84,.34],[4.52,.48]]){
        const point=mark(0,distance+rank*.08);
        if(!freeLine(hero,point,.32,true))break;
        impact(point,1.02+rank*.12+add,delay,1.21,refinement?{
          extraPoise:()=>landed.size*(refinement>=2?10:6),onContact:()=>{
            if(landed.has(delay))return;
            landed.add(delay);
            if(refinement!==3||landed.size!==2)return;
            const distant=mark(0,6.02+rank*.08);
            if(freeLine(origin,distant,.32,true))impact(distant,1.08+add,.38,.72);
          }
        }:null);
        count++;
      }
      if(count)return;
    }else if(variant==='split-fault'){
      let count=0;
      const radius=1.24+rank*.10+add,spread=.78+radius*.29;
      const reach=target?clamp(dist(origin,target),1.62,forward-.35):forward-.35;
      for(const side of [-1,1]){
        const point=mark(side*spread,reach);
        if(!freeLine(hero,point,.32,true))continue;
        impact(point,radius,.31,1.31,refinement?{onContact:()=>{
          if(landed.has(side))return;
          landed.add(side);
          const center=mark(0,reach);
          const banner=activeUtility('greatsword');
          const backed=refinement===3&&banner?.technique==='gathering-standard'&&dist(center,banner)<=1.15&&
            freeLine(center,banner,.25,true);
          if(landed.size!==2&&!backed||landed.has(0))return;
          landed.add(0);
          if(freeLine(origin,center,.32,true)){
            const powerRank=Math.min(2,refinement);
            impact(center,1.08+.18*powerRank+add,.18,.46+.10*powerRank);
            noteTechnique('가운데 균열',.85);
          }
        }}:null);
        count++;
      }
      if(count)return;
    }
    const reach=target?clamp(dist(origin,target),1.30,forward):forward;
    impact(techniqueStep(hero,angle,reach,.32,true),1.79+rank*.16+add,.31,1.43);
  }
  function releaseAnvilFault(blade,contact){
    const fault=anvilFault;
    if(fault.until<=time){anvilFault=null;return}
    const charged=blade.charge>=2;
    if(!charged&&(blade.charge!==0||blade.combo!==3||blade.dash))return;
    const {point,angle,amount,radius,refinement,marker,color}=fault;
    const byBlade=bladeTouches(contact,{...point,radius:.42})&&freeLine(blade,point,.20,true);
    const banner=charged&&refinement?activeUtility('greatsword'):null;
    const byBanner=banner?.technique==='gathering-standard'&&dist(banner,point)<=2.3&&
      bladeTouches(contact,{...banner,radius:.36})&&freeLine(blade,banner,.20,true)&&freeLine(banner,point,.20,true);
    if(!byBlade&&!byBanner)return;
    anvilFault=null;marker.life=0;marker.progress=1;
    const hitGroup=new Set();
    const poiseBonus=charged&&refinement>=2?24:9;
    faultImpact('anvil-fault',angle,point,radius,.10,amount,color,hitGroup,{poiseBonus});
    if(refinement===3&&blade.charge===3)for(const side of [-1,1]){
      const wing=techniqueStep(point,angle+side*Math.PI*.5,1.38,.27,true);
      if(dist(point,wing)>=.85)faultImpact('anvil-fault',angle,wing,.86,.24,amount*.64,color,hitGroup,{poiseBonus:12});
    }
    noteTechnique(byBanner?'깃발을 타고 단층 파쇄':'단층 파쇄',.95);
  }
  function resolveAttackTechnique(id,target,rank,amount,color,mastery={},variant=null,edenElement=null,edenPrimer,watchFrom){
    const angle=hero.angle,foe=techniqueTarget(target,id==='skyfall'?14:id==='crosswind-volley'?13:9);
    const point=foe||techniqueStep(hero,angle,4.15,.20);
    switch(id){
      case 'crosscut': {
        const refinement=mastery.refinement||0;
        const imbuedColor=edenElement?edenArtColor(edenElement):null;
        const sweep={x:hero.x,z:hero.z,angle:variant?angle:angle-.27,radius:2.67+rank*.16+(mastery.radius??0),
          halfAngle:1.02,amount:amount*.88,push:.29,color:imbuedColor||color,id,variant,imbueElement:edenElement,edenPrimer};
        if(foe&&dist(hero,foe)>2.15&&dist(hero,foe)<4.0&&freeLine(hero,foe,.35,true)){
          const point=techniqueStep(hero,angle,Math.min(.85,dist(hero,foe)-2.15),.35,true);
          Object.assign(hero,point);Object.assign(sweep,point);
        }
        if(variant==='cross-cutover'||variant==='cross-feint'){
          sweep.contacts=new Set();
          sweepTechnique(sweep);
          delayed.push({at:time+(variant==='cross-feint'?.34:.21),swordCross:{sweep,angle,refinement,watchFrom}});
          break;
        }
        sweepTechnique(sweep);
        const reach=variant==='reaching-cross',rear=variant==='reverse-cross';
        const from=reach?techniqueStep(sweep,angle,1.6+.65*refinement,.28):sweep;
        delayed.push({at:time+(reach?.26:.16),cut:{...sweep,x:from.x,z:from.z,angle:rear?angle+Math.PI:reach?angle:angle+.27,
          halfAngle:sweep.halfAngle+(rear?.16*refinement:0),push:sweep.push+(rear?.22*refinement:0),
          color:imbuedColor||(variant?'#fff0bd':color),amount:amount*(.66+(mastery.power??0)),direction:-1}});
        break;
      }
      case 'dawn-reprisal':
        dawnReprisal(rank,amount,color,mastery,variant,edenElement,edenPrimer,watchFrom);
        break;
      case 'fault-hammer':
        faultHammer(rank,amount,color,mastery,variant,foe);
        break;
      case 'bell-breaker':
        sweepTechnique({x:hero.x,z:hero.z,angle,radius:3.42+rank*.20+(mastery.range??0),halfAngle:.81,amount:amount*1.51,
          push:.92,color,id,centerPoise:8,poiseBonus:15+rank*2+(mastery.poise??0),onContact:shatterColdAnchor});
        break;
      case 'wheel-cleave': {
        const contacts=new Set();
        sweepTechnique({x:hero.x,z:hero.z,angle,radius:3.32+rank*.18+(mastery.radius??0),halfAngle:Math.PI,amount:amount*1.06,
          push:1.28+(mastery.push??0),color,id,contacts,onContact:shatterColdAnchor});
        if(contacts.size>=2)for(const enemy of contacts)if(!enemy.boss&&!enemy.anchor)enemy.stagger=Math.max(enemy.stagger,.86);
        break;
      }
      case 'needle': {
        const arrow=shoot(hero,angle,'hero',27,amount*1.37,19+rank,FIRE,'arrow',.28,Math.min(5,3+Math.floor(rank/2)));
        Object.assign(arrow,{art:'bow',needle:true,technique:id,chargePierceFalloff:.88+(mastery.pierceRetention??0)});
        break;
      }
      case 'crosswind-volley':
        crosswindVolley(id,foe,angle,amount,mastery,variant);
        break;
      case 'skyfall':
        skyfallPulse(point,2.0+rank*.14,.17,amount*.86);
        delayed.push({at:time+.26,bowRain:{target:foe,point:{x:point.x,z:point.z},
          radius:2.28+rank*.15+(mastery.outerRadius??0),amount:amount*.70}});
        break;
      case 'verdict': {
        const bolt=shoot(hero,angle,'hero',16,amount*1.35,13,VIOLET,'bolt',.56);
        bolt.technique=id;bolt.maneuver.element='shock';bolt.verdictRadius=2.05+rank*.15+(mastery.burstRadius??0);
        break;
      }
      case 'confluence':
        castConfluence(id,point,rank,amount,mastery);
        break;
      case 'forked-verdict':
        castForkedVerdict(id,foe,angle,rank,amount,mastery,variant);
        break;
      case 'guardian-spirit': {
        const origin=summon(1,amount/23*1.66,rank+.6,
          {familiarArt:true,lifeScale:1.55+(mastery.lifeScale??0),modelScale:1.35,ready:.08});
        protect(.52);
        if(origin===hero)flourish('summonSeal',hero,2.44,TEAL,.60,{art:'wand',spiritCount:1,technique:id});
        break;
      }
      case 'spirit-bloom':
        techniquePulse(id,'summonSeal',point,1.99+rank*.17,.13,amount*1.02,TEAL,null,undefined,{echo:true,variant:'spirit-bloom'});
        techniquePulse(id,'judgment',point,2.54+rank*.18+(mastery.outerRadius??0),.49,amount*.78,'#a1efba');
        break;
      case 'echo-seal': {
        const origin=summon(1,amount/28,rank,{familiarArt:true,ready:.095});
        if(origin===hero)flourish('summonSeal',hero,1.92,TEAL,.56,{art:'wand',spiritCount:1,technique:id,variant});
        markSpiritEcho(foe,rank,amount,mastery,variant);
        break;
      }
    }
  }
  function resolveSwordCross({sweep,angle,refinement,watchFrom}){
    const {variant}=sweep;
    const first=sweep.contacts.values().next().value;
    const next={...sweep,amount:sweep.amount*.73,contacts:new Set(),direction:-1,
      angle:angle+Math.PI,halfAngle:sweep.halfAngle+(refinement>=2?.18:0)};
    if(variant==='cross-cutover'&&first&&freeLine(sweep,first,.18,true)){
      const advance=techniqueStep(first,angle,refinement?.70:.30,.18,true);
      Object.assign(next,advance);
      next.angle=facing(advance,sweep);
    }else if(variant==='cross-feint'){
      const candidate=watchFrom||hero;
      const distance=dist(sweep,candidate);
      if(distance>=(refinement>=2?.40:.65)&&distance<5.8&&freeLine(sweep,candidate,.18,true)){
        next.x=candidate.x;next.z=candidate.z;
        if(refinement)next.angle=facing(next,sweep);
        if(refinement===3)delayed.push({at:time+.11,cut:{...sweep,contacts:null,angle:angle+Math.PI,
          radius:1.92,amount:sweep.amount*.40,direction:-1}});
      }
    }
    sweepTechnique(next);
    if(variant==='cross-cutover'&&refinement===3){
      const enemy=[...next.contacts].find(foe=>!sweep.contacts.has(foe));
      if(enemy)delayed.push({at:time+.11,swordFormCut:{from:{x:enemy.x,z:enemy.z},angle:next.angle+Math.PI*.5,range:3,
        radius:.30,pierce:1,variant,amount:sweep.amount*.42,color:sweep.color,element:sweep.imbueElement,
        exclusiveHits:new Set([...sweep.contacts,...next.contacts].map(foe=>foe.id))}});
    }
  }
  function greatswordInscriptions(angle,amount){
    if(rune(0))for(const offset of [-.82,.82]){
      const at={x:hero.x+Math.sin(angle+offset)*2.4,z:hero.z+Math.cos(angle+offset)*2.4};
      if(freeLine(hero,at)){flourish('eruption',at,1.6,FIRE,.52,{strikeAt:.21});zone(at,1.6,amount*(.46+.1*rune(0)),.21,FIRE,'fire')}
    }
    if(rune(2))for(const offset of [-.36,0,.36])shoot(hero,angle+offset,'hero',13,amount*(.38+.12*rune(2)),9,FIRE,'bolt',.33).impactForm='fire';
  }
  function armorCheck(angle,amount,radius,halfAngle,poiseBonus,id){
    const sweep={x:hero.x,z:hero.z,angle,radius,halfAngle,amount,poiseBonus,id,push:.26,color:FIRE};
    if(!enemies.some(foe=>foe.hp>0&&bladeTouches(sweep,foe)&&freeLine(sweep,foe)))return 0;
    return sweepTechnique(sweep);
  }
  function shatterColdAnchor(enemy,chilled){
    const anchor=activeUtility('greatsword');
    if(!chilled||anchor?.technique!=='anchor'||!anchor.shatterPower||dist(anchor,enemy)>anchor.radius||
      !freeLine(anchor,enemy,.15,true))return;
    const amount=anchor.shatterPower;
    anchor.shatterPower=0;
    const radius=1.89,delay=.11;
    flourish('frost',enemy,blastRadius(radius),anchor.color,.47);
    zone(enemy,radius,amount,delay,anchor.color,'frost',true,undefined,{
      poiseBonus:16,terrainLineOfSight:true,onContact:target=>{if(target.hp>0)chillEnemy(target,2)}
    });
    noteTechnique('서리 파쇄',.92);
  }
  function greatswordFaultLine(angle,rank,amount,mastery,evolved){
    const radius=1.72+.22*rank+(mastery.radius??0);
    const steps=[[.95,.09],[2.54,.19],[4.43,.32]];
    for(const offset of evolved?[-.31,.31]:[0]){
      const heading=angle+offset;
      for(const [distance,delay] of steps){
        const at={x:hero.x+Math.sin(heading)*distance,z:hero.z+Math.cos(heading)*distance};
        if(!freeLine(hero,at,.20,true))break;
        const crest=distance===steps[2][0];
        zone(at,radius,amount*(evolved?.82:1)*(crest?1.5:1),delay,FIRE,'fire',true,undefined,{
          poiseBonus:crest?8:0,terrainLineOfSight:true,onContact:shatterColdAnchor
        });
        flourish('eruption',at,blastRadius(radius,'fire'),FIRE,.36+delay,{strikeAt:delay,angle:heading,fissure:true});
      }
    }
  }
  function strikeGatheringStandard(amount){
    const standard=activeUtility('greatsword');
    if(standard?.technique!=='gathering-standard'||!standard.standardReady)return;
    if(standard.variant==='relay-standard'){
      if(standard.relayEnd&&(freeLine(hero,standard)||freeLine(hero,standard.relayEnd)))releaseRelayStandard(standard,amount);
      return;
    }
    if(!freeLine(hero,standard))return;
    if(standard.variant==='line-standard'){releaseLineStandard(standard,amount);return}
    const repelling=standard.variant==='repelling-standard';
    const recalled=repelling&&standard.displaced?recallStandardTargets(standard):0;
    const braced=standard.variant==='ground-standard'&&standard.braced;
    const required=repelling||braced?1:2;
    let count=0;
    for(const target of enemies){
      if(target.hp<=0||target.anchor||dist(target,standard)>standard.strikeRadius||!freeLine(standard,target))continue;
      count+=target.boss?required:1;
      if(count>=required)break;
    }
    if(count<required)return;
    standard.standardReady=false;
    if(repelling&&standard.displaced)standard.pullUntil=time;
    const factor=repelling?.43:braced&&standard.refinement>=2?.69:.56;
    const wide=standard.refinement===3&&recalled>=2;
    const echo=standard.refinement===3&&braced&&dist(hero,standard)>1.25&&dist(hero,standard)<=standard.radius&&
      freeLine(hero,standard,.24,true);
    const hitGroup=echo?new Set():undefined;
    standardPulse(standard,standard,standard.strikeRadius+(wide?.38:0),.17,amount*factor,hitGroup);
    if(echo)standardPulse(standard,hero,1.42,.29,amount*.45,hitGroup);
    noteTechnique('깃발 충격',.88);
  }
  function standardPulse(standard,point,radius,delay,amount,hitGroup,options){
    flourish('eruption',point,blastRadius(radius),standard.color,delay+.34,
      {strikeAt:delay,technique:standard.technique,variant:standard.variant});
    zone(point,radius,amount,delay,standard.color,null,true,hitGroup,options);
  }
  function releaseLineStandard(standard,amount){
    const {standardAngle:angle,refinement}=standard;
    const across=point=>(point.x-standard.x)*Math.cos(angle)-(point.z-standard.z)*Math.sin(angle);
    const aligned=enemies.some(target=>target.hp>0&&Math.abs(across(target))<=1.04&&
      dist(target,standard)<=standard.radius&&freeLine(standard,target,.12,true));
    if(!aligned)return;
    const reach=refinement?1.68:1.20;
    const points=[-1,1].map(side=>techniqueStep(standard,angle+(side<0?Math.PI:0),reach,.27,true));
    const hitGroup=new Set(),landed=new Set();
    standard.standardReady=false;
    points.forEach((point,index)=>{
      if(index&&dist(point,points[0])<.72)return;
      standardPulse(standard,point,1.32+(refinement>=2?.22:0),.11+index*.08,amount*.57,hitGroup,{
        onContact:()=>{
          if(refinement!==3||landed.has(index))return;
          landed.add(index);
          if(landed.size<2)return;
          const ahead=techniqueStep(standard,angle,3.10,.31,true);
          if(dist(ahead,points[1])>.80)standardPulse(standard,ahead,1.02,.17,amount*.48,hitGroup);
        }
      });
    });
    noteTechnique('깃발을 따라 두 번 충격',.90);
  }
  function releaseRelayStandard(standard,amount,throughCharge=false){
    const end=standard.relayEnd;
    if(!end||!standard.standardReady||!freeLine(standard,end,.24,true))return;
    const {refinement}=standard,hitGroup=new Set();
    standard.standardReady=false;
    standardPulse(standard,standard,1.44,.11,amount*.55,hitGroup);
    standardPulse(standard,end,1.44,.22,amount*.55,hitGroup);
    if(refinement)standardPulse(standard,{x:(standard.x+end.x)*.5,z:(standard.z+end.z)*.5},1.17,.17,amount*.55,hitGroup);
    if(refinement===3&&throughCharge){
      const beyond=techniqueStep(end,facing(standard,end),1.65,.29,true);
      if(dist(end,beyond)>.85)standardPulse(standard,beyond,1.06,.36,amount*.52,hitGroup);
    }
    noteTechnique('두 깃발 사이 연쇄 충격',.90);
  }
  function chargeRelayStandard(contact,blade,amount){
    const standard=activeUtility('greatsword');
    if(standard?.variant!=='relay-standard'||standard.refinement<2||!standard.relayEnd||!standard.standardReady)return;
    const reached=[standard,standard.relayEnd].some(point=>bladeTouches(contact,{...point,radius:.36})&&
      freeLine(blade,point,.20,true));
    if(reached)releaseRelayStandard(standard,amount*.76,true);
  }
  function releaseIronFollowThrough(){
    if(!ironFollowThrough||ironFollowThrough.until<=time)return;
    const {amount}=ironFollowThrough;
    ironFollowThrough=null;
    delayed.push({at:time+.10,cut:{x:hero.x,z:hero.z,angle:hero.angle,radius:3.64,halfAngle:.64,
      amount,push:.52,poiseBonus:16,color:'#ffd2a0',id:'iron-stance',variant:'iron-follow-through'}});
    noteTechnique('철갑 후속 베기',.85);
  }
  function releaseStoneFollowThrough(){
    if(!stoneFollowThrough||stoneFollowThrough.until<=time)return;
    const {amount}=stoneFollowThrough;
    stoneFollowThrough=null;
    const angle=hero.angle,from=techniqueStep(hero,angle,1.06,.25,true);
    delayed.push({at:time+.09,cut:{...from,angle,radius:3.26,halfAngle:.64,amount,push:.69,
      poiseBonus:13,color:'#ffbe85',id:'stone-step',variant:'stone-follow-through'}});
    noteTechnique('돌파 후속 강타',.82);
  }
  function releasePillarEmbers(blade,amount){
    if(!pillarEmbers||pillarEmbers.until<=time)return;
    const {rank,heated}=pillarEmbers;
    const charged=blade.charge>=2;
    if(!charged&&!(rank===2&&blade.charge===0&&blade.combo===3&&!blade.dash))return;
    pillarEmbers=null;
    const {angle}=blade,forwardX=Math.sin(angle),forwardZ=Math.cos(angle);
    const hitGroup=new Set();
    const factor=blade.charge===3?.46:charged?.38:.45;
    const placements=[[1.65,0,.105],[3.4,0,.19]];
    if(rank>=1&&blade.charge===3)placements.push([3.85,-1.38,.26],[3.85,1.38,.26]);
    for(const [distance,lateral,delay] of placements){
      const point={x:blade.x+forwardX*distance+forwardZ*lateral,z:blade.z+forwardZ*distance-forwardX*lateral};
      if(!freeLine(blade,point,.18,true))continue;
      const radius=heated?1.14:.88;
      flourish('eruption',point,blastRadius(radius,'fire'),FIRE,delay+.35,
        {strikeAt:delay,technique:'wilderness-pillar'});
      zone(point,radius,amount*(factor+(heated?.10:0)),delay,FIRE,'fire',true,hitGroup,{
        poiseBonus:heated?12:0,terrainLineOfSight:true
      });
    }
    noteTechnique(placements.length===4?'갈라지는 불길':'광야의 불길',.90);
  }
  function recallStandardTargets(standard){
    const reach=standard.refinement===3?1.96:standard.refinement===2?1.62:1.24;
    let remaining=standard.refinement+1,count=0;
    for(const target of enemies){
      if(!remaining||target.hp<=0||!standard.displaced.has(target.id))continue;
      const distance=dist(target,standard);
      if(distance<=standard.strikeRadius||distance>standard.strikeRadius+reach-.25||
        !freeLine(target,standard,target.radius,true))continue;
      const angle=facing(target,standard),stop=techniqueStep(target,angle,Math.min(reach,distance-.70),target.radius,true);
      if(dist(stop,standard)>standard.strikeRadius)continue;
      flourish('trail',target,.34,standard.color,.23,{angle,toX:stop.x,toZ:stop.z,technique:standard.technique,variant:standard.variant});
      Object.assign(target,stop);
      remaining--;count++;
    }
    return count;
  }
  function stepGatheringStandard(dt){
    if(!locked||hero.weapon!=='greatsword')return;
    const standard=activeUtility('greatsword');
    if(standard?.technique!=='gathering-standard')return;
    if(standard.variant==='relay-standard'){
      if(hero.mounted||standard.relayEnd||dashLeft<=0){standard.relayMoving=false;return}
      const distance=dist(hero,standard);
      if(distance<=1.26)standard.relayMoving=true;
      if(standard.relayMoving&&distance>=1.60&&freeLine(standard,hero,.28,true)){
        standard.relayEnd={x:hero.x,z:hero.z};
        flourish('utilityCast',standard.relayEnd,1.20,standard.color,.55,{kind:'greatsword',technique:standard.technique,variant:standard.variant});
        noteTechnique(standard.refinement>=2?'깃발 연결 · 고유기 / 차지':'깃발 연결 · 공격 고유기',standard.until-time);
      }
      return;
    }
    if(time>=standard.pullUntil)return;
    const repel=standard.variant==='repelling-standard';
    const line=standard.variant==='line-standard';
    for(const target of enemies){
      if(target.hp<=0||target.boss||target.anchor)continue;
      const distance=dist(target,standard);
      if(distance>standard.radius||!freeLine(target,standard,target.radius,!!standard.variant))continue;
      if(line){
        const sx=Math.cos(standard.standardAngle),sz=-Math.sin(standard.standardAngle);
        const lateral=(target.x-standard.x)*sx+(target.z-standard.z)*sz;
        if(Math.abs(lateral)<=.28)continue;
        const step=-Math.sign(lateral)*Math.min(Math.abs(lateral)-.28,standard.pullSpeed*dt);
        if(!room.isPit?.(target.x+sx*step,target.z+sz*step,target.radius))shift(target,sx*step,sz*step,target.radius);
        continue;
      }
      if(repel){
        const step=Math.min(standard.radius+.18-distance,standard.pullSpeed*dt);
        const angle=distance>.02?facing(standard,target):hero.angle;
        const dx=Math.sin(angle)*step,dz=Math.cos(angle)*step;
        if(!room.isPit?.(target.x+dx,target.z+dz,target.radius)&&shift(target,dx,dz,target.radius))
          standard.displaced?.add(target.id);
        continue;
      }
      if(distance<=.66)continue;
      const step=Math.min(distance-.66,standard.pullSpeed*dt);
      shift(target,(standard.x-target.x)/distance*step,(standard.z-target.z)/distance*step,target.radius);
    }
  }
  function resolveSkill(i,target,mounted,technique,manaBeforeCast){
    const w=hero.weapon, level=clamp(hero.skillTier||1,1,3);
    const landingShot=!mounted&&w==='bow'&&i===1&&technique?.id==='origin'&&trainingRank(hero,'mastery:bow:1');
    const bladeUtility=!mounted&&i===1&&w==='greatsword'&&['origin','iron-stance','living-rock'].includes(technique?.id);
    const spiritUtility=!mounted&&i===1&&w==='wand'&&(technique?.id==='answering-choir'||technique?.id==='healing-lantern'||
      technique?.id==='spirit-burst'&&allies.some(a=>a.role==='familiar'&&a.kind!=='sheep'));
    const dealsSkillDamage=(i===0&&(mounted||w!=='wand'))||bladeUtility||spiritUtility||landingShot||technique?.element||(locked&&majorGraceRank(hero,'gravity'))||
      (mounted?w==='greatsword':item('lampstand'));
    const evasive=dealsSkillDamage&&evadeRewardUntil>time?Math.max(0,hero.evadeSkill||0):0;
    if(evasive)evadeRewardUntil=-1;
    // Promotion changes how skills play, not how hard they hit; evolution adds a modest step.
    const power=(30+(hero.attackBonus||0))*(hero.damageMultiplier||1)*(hero.evolved?1.15:1)*(1+.10*(level-1))*
      (1+Math.max(0,hero.skillDamage||0)+evasive)*mastery.skillScale(i);
    const kindled=fullSet('kindler')&&manaBeforeCast>=maxMana(hero)*.5?1.15:1;
    const amount=power*kindled*(mounted?1.18:1);
    if(!i&&bladeChain){bladeChain.power=amount;bladeChain.opening=false}
    const a=hero.angle;
    cue('skill',mounted?.92:i?.54:.76,hero,a,i?'utility':'attack');
    skillReady[i]=time+skillCooldownSeconds(hero,i,technique)*mastery.cooldown(i);skillMarks.add(w+'-'+(i+1));
    blessings.skill(i,mounted);
    gearPowers.skill(i);
    lanternPowers.skill(i);
    treePowers.skill(i,mounted);mastery.skill(i,mounted);kit.songs.skill(i);
    if(!i&&unique('lampblade'))lampbladeUntil=time+4;
    if((i!==1||mounted)&&fullSet('cantor'))frost(hero,cadenceRadius*1.4,1);
    if(!i&&bloom('love')&&time>=loveReady&&dashCharges<dashCapacity()){dashCharges++;loveReady=time+5}
    if(i===1&&locked&&unique('pilgrimCoat')&&time>=coatReady&&hero.hp<hero.maxHp){
      hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.05));
      coatReady=time+8;
      ring(hero,1.22,TEAL,.34);
    }
    if(hero.skillRefund)for(let j=0;j<skillReady.length;j++)if(j!==i)skillReady[j]=Math.max(time,skillReady[j]-hero.skillRefund);
    if(i===1&&locked)releaseGravity(target,amount);
    if(mounted){
      resolveMountedSkill(i,target,amount);
      return true;
    }
    // The cast has passed its mana/target checks and committed the cooldown.
    // A cancelled wind-up and extra taps in a large-sword chain spend nothing.
    weave?.cast(i,target,Math.max(0,manaBeforeCast-hero.mana));
    if(i===1&&hero.aspect==='bastion')protect(.8);
    const veil=i?hostRank('veil-step'):0;
    if(veil){
      for(const a of allies)if(a.summonId&&a.maxHp){
        a.hp=Math.min(a.maxHp,a.hp+a.maxHp*(veil>=2?.5:.3));
        if(veil>=3){a.guardUntil=Math.max(a.guardUntil||0,time+5);a.guardScale=.6}
        ring(a,.8,'#9fe6ff',.4,'hero');
      }
    }
    if(!i){
      const color={sword:GOLD,bow:TEAL,greatsword:FIRE,scales:VIOLET,wand:TEAL}[w]||GOLD;
      if(hero.aspect==='split'&&w!=='wand'){
        const shape=w==='bow'?'arrow':w==='sword'?'crescent':'bolt';
        for(const off of [-.32,.32]){const side=shoot(hero,a+off,'hero',12,amount*.4,11,color,shape,.34);side.skill=true}
      }
      if(legendary('psalm')){
        // The harp's song breaks the enemy's wind-up around the pilgrim.
        ring(hero,5,'#ffe9b0',.6);flourish('summonSeal',hero,2,'#ffe9b0',.5);
        for(const e of enemies){
          if(e.hp<=0||dist(e,hero)>5+(e.hurtRadius??.4))continue;
          if(e.boss){e.kitSlow=Math.max(e.kitSlowUntil>time?e.kitSlow||0:0,.35);e.kitSlowUntil=Math.max(e.kitSlowUntil||0,time+2)}
          else e.kitStunUntil=Math.max(e.kitStunUntil||0,time+1);
        }
      }
      if(legendary('mantle')&&mantleArmed&&!mantleEcho){
        mantleArmed=false;mantleReady=time+10;
        const echo={technique,target,amount};mantleEcho=echo;
        later(.4,()=>{mantleEcho=null;if(!dead&&kit.cast(0,echo.technique,{amount:echo.amount,evolved:!!hero.evolved,target:echo.target})){
          ring(hero,1.6,'#d69bc9',.4);noteTechnique('갑절의 영감',1)}});
      }
      if(hero.fruit?.peace)shoot(hero,a,'hero',14,amount*.55*hero.fruit.peace,11,TEAL,'crescent',.36).pierce=bloom('peace')?2:0;
    }
    const onUtilityArrive=i&&paired('cantor')?()=>frost(hero,cadenceRadius*(fullSet('cantor')?1.4:1),1):undefined;
    const cast=kit.cast(i,technique,{amount,evolved:!!hero.evolved,target,onUtilityArrive});
    if(cast)chargePrimedUntil=time+4;
    if(cast&&i===1){
      utilityLegends(amount);
      if(item('lampstand'))zone(hero,1.9,amount*.55,.65,FIRE,'fire');
    }
    return true;
  }

  function makeEnemy(role,p) {
    const profile=fieldEnemies[role],guardian=midBosses[role];
    const [base,speed,damage,reach,wind,recovery]=profile?.body||guardian?.body||stats[role];
    const trialLeader=kind==='boss'&&trialNames[area]&&wave===usualWaves.length-1&&role==='warden';
    const executioner=trial&&wave===waves.length-1&&role==='warden';
    const boss=leaders.has(role)||trialLeader||executioner||(kind==='mid'&&role==='warden')||!!guardian;
    const formation=role==='ten_kings'||role==='fallen_angel';
    const endurance=!boss||role==='false_sin' ? 1 : formation||role==='balak'||role==='balaam' ? 1.46 : bossRules.endurance;
    const lateFight=kind==='boss'&&boss&&!formation&&role!=='false_sin';
    const lateEndurance=lateFight?1+bossRules.lateEndurance*clamp(rank-2,0,5):1;
    // Sardis, Philadelphia and Laodicea meet their watchman from the first
    // moment, so he carries a full court boss's health and size instead of a
    // closing-wave captain's.
    const sardisLord=boss&&role==='warden'&&kind==='boss'&&['sardis','philadelphia','laodicea'].includes(area);
    const baseHp=boss&&role==='warden'?(sardisLord?1420:bossWardenHp):base;
    const maxHp=Math.round(baseHp*(1+.115*rank)*challenge*endurance*lateEndurance*(hero.vows?.endurance?1.20:1)*(1+.25*(hero.tribulation||0))*cycleHealth);
    const body={id:nextId++,role,x:p.x,z:p.z,bornAt:time,angle:facing(p,hero),move:0,phase:Math.random(),attack:0,
      hit:0,dash:0,charge:0,windup:0,hp:maxHp,maxHp,speed:speed*frenzy*(1.24+.13*challenge),damage:damage*challenge*(1+.075*rank)*cycleDamage*(boss&&role!=='false_sin'?bossRules.damage:1),reach:role==='old_self'&&['bow','scales'].includes(hero.weapon)?7:reach,weapon:role==='old_self'?hero.weapon:undefined,gender:role==='old_self'?hero.gender:undefined,
      wind:wind/frenzy*(boss?cyclePace:1),recovery:recovery/(frenzy*(1.12+.14*challenge))*(boss?cyclePace:1),boss,enraged:false,actions:0,windLeft:0,windDuration:1,recover:.40+(nextId%5)*.13+Math.random()*.15,
      hitTime:0,swingTime:0,rushTime:0,aim:0,pattern:'',path:[],repath:0,turn:0};
    if(trial){
      body.maxHp=body.hp=Math.round(body.maxHp*(1.08+.045*wave));
      body.damage*=1.03+.03*wave;body.recovery*=1-.012*wave;
      if(executioner){body.variantName=antipasTrialStages[wave].title;body.tint='#df9965'}
    }
    if(profile){
      body.profile=profile;body.visualRole=profile.visual;body.variantName=profile.name;body.tint=profile.color;
      if(profile.plated)body.traits=['plated'];
    }
    if(guardian){
      body.midBoss=true;body.visualRole=guardian.visual;body.variantName=guardian.name;body.tint=guardian.color;
    }
    if(boss){
      // Attack cadence comes from the recovery, not compressed warnings.
      // Leave the clear telegraph and response minima alone, including on
      // later cycles where the campaign already scales speed and damage.
      const late=clamp(rank/7,0,1);
      const group=formation||role==='balak'||role==='balaam';
      const power=group?1.18:guardian?1.23:1.22+.08*late;
      const life=group?1.08:guardian?1.12:1.10+.06*late;
      const lord=role==='false_sin'||training?{damage:1,life:1}:lordScale(rank);
      body.maxHp=body.hp=Math.round(body.maxHp*life*(guardian?1+(lord.life-1)*.6:lord.life));
      body.damage*=power*(guardian?1+(lord.damage-1)*.7:lord.damage);
      body.recovery*=group?.94:.9;
      body.church=area;body.lordRank=group?0:rank;
      body.score=bossScore(role,area,hero.weapon);
      // Moves marked with a later stage join the rotation when that stage begins.
      body.rotation=Object.keys(body.score).filter(key=>key!=='finale'&&!(body.score[key].stage>1));
      // From the third cycle bosses open with their second-stage moves, from the sixth with all of them.
      const opened=1+Number(cycle>=2||rank>=3&&!formation)+Number(cycle>=5);
      for(const key of Object.keys(body.score))
        if(key!=='finale'&&body.score[key].stage>1&&body.score[key].stage<=opened&&!body.rotation.includes(key))body.rotation.push(key);
      // 진노 runs beside the score. It waits for the second gate in the first
      // two churches and is awake from the opening bell after that.
      body.wrathBook=formation||role==='false_sin'?null:wrathBook(role,area);
      if(body.wrathBook){
        const fierce=difficulty==='truth'?2:difficulty==='hard'?1:0;
        body.wrathFrom=rank+fierce>=(guardian?4:2)?1:2;
        body.wrathPace=(1-.036*Math.min(8,rank))*(1-.05*fierce);
        body.wrathRest=(rank?Math.max(.42,1.04-.075*rank-.10*fierce):1.22-.12*fierce)*(guardian?1.2:1);
        body.wrathMore=Number(rank>=2)+Number(rank>=5)+Number(fierce===2);
        body.wrathReach=Math.min(1.08,.80+.04*rank+.04*fierce);
      }
      body.rotationOffset=enemies.filter(other=>other.role===role).length;
      body.formation=formation;
      if(body.formation)body.recover+=body.rotationOffset*.46;
      if(body.score.finale||role==='false_sin'){
        body.answerStages=role==='false_sin'?2:3;
        body.completedPatterns=new Set();
        body.stage=1;body.phaseAnswered=false;body.heldDamage=0;body.responseTravel=0;
      }
    }
    body.modelScale=guardian?1.3:sardisLord?1.62:boss?1.38:role==='wisp'?.8:1;
    if(role==='false_sin'){
      body.role='sin';
      body.falseIncarnation=true;
      body.variantName=falseIncarnationScene.speaker;
      body.modelScale=.96;
      body.recover=1.15;
    }else if(wrath&&!boss&&(wrathMoves[role]||profile)){
      body.wrath=true;
      body.tint=wrathColor;
      body.modelScale*=1.12;
      body.damage*=1.20;
      body.recovery*=.89;
    }
    if(pressure&&role!=='opening_archer'&&role!=='publican'){
      const group=formation||role==='balak'||role==='balaam';
      const intensity=pressure*(group?.8:1);
      const vitality=boss?bossVitality:fieldVitality;
      const offense=boss?.35+1.05*progress:.50+1.50*progress;
      const road=boss||training||climb?null:roadAnswer(campaignRank);
      const growth=boss?escalation.boss:escalation.field*(road?.life??1);
      body.hp=body.maxHp=Math.round(body.maxHp*(1+intensity*vitality)*growth);
      body.damage*=(1+intensity*offense)*escalation.damage*(road?.damage??1);
      body.speed*=1+intensity*(boss?.05+.11*progress:.10+.15*progress);
      body.recovery*=1-intensity*(boss?.06+.10*progress:.12+.13*progress);
    }
    if(heard&&role!=='opening_archer'&&role!=='publican'){
      const answer=boss?heard.lord:heard.pack;
      body.hp=body.maxHp=Math.round(body.maxHp*answer.life*(bought?.life??1));body.damage*=answer.damage*(bought?.damage??1);
    }
    if(carried&&role!=='opening_archer'&&role!=='publican'){body.hp=body.maxHp=Math.round(body.maxHp*(boss?carried.lordLife:carried.life));body.damage*=boss?carried.lordDamage:carried.damage}
    if(tempered){body.hp=body.maxHp=Math.round(body.maxHp*tempered.life);body.damage*=tempered.damage}
    body.hurtRadius=boss ? .49*body.modelScale : role==='wisp'||profile?.visual==='wisp'?.25:.40;
    return initializeBody(body,boss?2.58:role==='warden'||profile?.visual==='warden'?1.44:.89,kind==='mid'&&boss ? .49 : body.hurtRadius);
  }
  // Keep the parry drill and practice dummies predictable. The second
  // district introduces pursuit. The fourth adds crossfire and counterplay
  // against kiting as the new classes come online.
  const tactics=drill?0:
    rank>=3||cycle||difficulty!=='normal'?2:rank>=1?1:0;
  function spawnWave(){
    wave++;
    if(meter){
      for(const offset of meter.score.targets===1?[0]:[0,-1.16,1.16]){
        const target=makeEnemy('shade',{x:room.spawn.x+offset,z:room.spawn.z-1.65});
        enemies.push(Object.assign(target,{anchor:true,hp:1e7,maxHp:1e7}));
      }
      return;
    }
    if(wave>0&&item('ramHorn'))for(let i=0;i<skillReady.length;i++)skillReady[i]-=1;
    const supplied=room.enemySpawns?.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&walkable(p.x,p.z,.50))||[];
    const fallback=[];
    if(supplied.length<waves[wave].length || room.bounds){
      for(const radius of [5,3,1.6])for(let j=0;j<12;j++){
        const a=j*TAU/12,p={x:hero.x+Math.sin(a)*radius,z:hero.z+Math.cos(a)*radius};
        if(walkable(p.x,p.z,.5)&&(!room.isReachable||room.isReachable(p.x,p.z)))fallback.push(p);
      }
    }
    const approachDistance = p => Math.abs(dist(p,hero)-6.8);
    const engagementBand = (a,b) => approachDistance(a)-approachDistance(b);
    const points = [...supplied.sort(engagementBand), ...fallback.sort(engagementBand)];
    const selected=[];
    let interceptors=kind==='normal'?tactics:0;
    const rescueGuard=rescue&&antipasTrialStages[wave].evacuees?{x:-1.35,z:antipasEvacuation.start.z+.18}:null;
    bossMax=0;bossName='';
    for(const role of waves[wave]){
      if(enemies.length>=18+Math.min(6,cycle))break;
      const largeBody=kind==='boss'&&(leaders.has(role)||role==='warden')||trial&&wave===waves.length-1&&role==='warden'||!!midBosses[role];
      const clearance=largeBody ? .68 : .40;
      const options=points.filter(v=>walkable(v.x,v.z,clearance));
      const profile=fieldEnemies[role];
      if(profile)options.sort((a,b)=>Math.abs(dist(a,hero)-(profile.ranged?8.2:5.1))-Math.abs(dist(b,hero)-(profile.ranged?8.2:5.1)));
      const canSpawn=v=>dist(hero,v)>2&&selected.every(prev=>dist(v,prev)>1.5);
      let p=!selected.length&&rescueGuard&&canSpawn(rescueGuard)&&walkable(rescueGuard.x,rescueGuard.z,clearance)?rescueGuard:undefined;
      if(role==='opening_archer')p=options.find(v=>canSpawn(v)&&freeLine(v,hero,clearance));
      p??=options.find(canSpawn);
      if((role==='serpent'||role==='sin')&&wave>0 && walkable(lastDeath.x,lastDeath.z,.5))p=lastDeath;
      if(role==='false_sin')p=incarnationPoint;
      p??=options.find(v=>selected.every(prev=>dist(v,prev)>.85))??options[0]??hero;
      selected.push(p);
      const e=makeEnemy(role,p);e.rewardKey=wave+'/'+selected.length;
      if(role==='shade'&&interceptors>0){e.interceptor=true;interceptors--}
      if(ordeal?.wardedWardens&&role==='warden'){
        e.ward=true;e.variantName='봉인 파수꾼';
        ring(e,1.16,TEAL,.52);
      }
      const family=retinues[area];
      if(!regional&&family&&kind!=='boss'){
        if(role==='seer'){
          e.variantName=family[0];e.signature=family[2];e.tint??=family[4];
        }
        if(role==='wisp'&&selected.length===waves[wave].length){
          e.variantName=family[1];e.signature=family[3];e.tint??=family[4];e.maxHp=e.hp=Math.ceil(e.maxHp*1.4);
          if(['bolt','fan','rain'].includes(e.signature))e.reach=4.3;
        }
      }
      if(role==='publican'){
        e.escapeAt=time+(e.profile.escape||11);
        effect('text',e.x,e.z+.4,1.1,1.1,GOLD,{text:'금화 자루를 든 세리!',reaction:true});
        cue('event',.7,e);
      }
      const champion=waves[wave].champion&&kind==='normal'&&selected.length===1;
      const elite=champion||kind==='elite'&&(regional?selected.length===1&&wave===waves.length-1:role==='warden');
      // Later cycles harden ordinary foes with a random trait of their own.
      if(cycle&&!e.boss&&role!=='wisp'&&role!=='publican'&&!e.traits?.length&&Math.random()<Math.min(.45,.06*cycle)){
        const traits=Object.keys(traitNames).filter(id=>id!=='split'&&id!=='bond');
        const picked=traits[Math.floor(Math.random()*traits.length)];
        e.traits=[picked];
        if(!elite)e.variantName=traitNames[picked]+' '+(e.variantName||({shade:'그림자 사냥개',seer:'거짓 목자',warden:'파수꾼'})[role]||'적');
      }
      if(elite){
        const traits=Object.keys(traitNames);
        const variant=Math.abs((Number(room.id)||0)+rank)%traits.length;
        // Bond only works with shade escorts. Keep all other seeded rolls
        // intact and give lone captains a one-hit ward instead.
        const pick=i=>traits[i]==='bond'&&!waves[wave].includes('shade')?'ward':traits[i];
        e.traits=[...new Set([...(e.traits||[]),pick(variant),...(rank>=2?[pick((variant+3)%traits.length)]:[])])];
        e.title=e.traits.map(id=>traitNames[id]).join(' · ')+' '+(e.variantName||'파수꾼');
        // Mid-bosses may have a title as well, but keep their own score.
        if(!e.boss){
          // A named captain needs time to finish a sequence. Ordinary
          // escorts, including ones with a rolled trait, keep their stats.
          e.hp=e.maxHp=Math.round(e.maxHp*2.15+56*challenge*(1+.115*rank)*cycleHealth*(1+pressure*fieldVitality)*escalation.field);
          e.damage*=1.32;
          e.eliteMoves=eliteRotation(role,hero.weapon);
          e.recover=Math.min(e.recover,.54);
        }
      }
      if(climb?.sealed)e.ward=true;
      // Apply the merged set once, even when a cycle roll also gave Swift.
      if(e.traits?.length){
        e.reflectReady=0;e.burnReady=time+2.1;e.affixReady=time+2.2;
        if(trait(e,'swift'))e.speed*=1.4;
        if(trait(e,'ward'))e.ward=true;
      }
      enemies.push(e);
    }
    const guardian=enemies.find(e=>e.midBoss&&e.hp>0);
    if(guardian){
      const {name,reference,line}=midBosses[guardian.role];
      onEncounter?.({foe:guardian.role,speaker:name,line:line+' · '+reference,expression:{hero:'resolved',other:'anger'}});
    }
    const leader=enemies.find(e=>e.title);
    if(leader?.profile?.memory){
      const {place,reference}=leader.profile.memory;
      onEncounter?.({foe:leader.role,speaker:leader.variantName,line:place+' · '+reference,
        expression:{hero:'startled',other:'anger'}});
    }
    if(leader)for(const guard of enemies.filter(e=>e.role==='shade').slice(0,3)){guard.captain=leader;guard.tint??='#b6afda'}
    if(trial){
      const message=antipasWaveMessage(wave);
      if(message.antipasJoined)joinAntipas();
      rescue.release(wave);
      onEncounter?.(message);
    }
    const bosses=enemies.filter(e=>e.boss);
    if(wave>0&&kind==='boss'&&(area==='babylon'||area==='spirit')&&bosses.length)onEncounter?.({stageBoss:bosses[0].role});
    if(bosses.length){
      bossName=bosses[0].falseIncarnation?falseIncarnationScene.speaker:bosses[0].variantName||trialNames[area]||[...new Set(bosses.map(e=>names[e.role]))].join(' · ');
      bossMax=bosses.reduce((n,e)=>n+e.maxHp,0);
    }
  }
  function revealIncarnation(){
    const points=[lastDeath,...(room.enemySpawns||[]),hero];
    const point=points.find(p=>walkable(p.x,p.z,.49))||hero;
    incarnationPoint={x:point.x,z:point.z};
    bossName='';bossMax=0;
    effect('summonSeal',incarnationPoint.x,incarnationPoint.z,2.7,spawnIn,VIOLET);
    cue('warning',.94,incarnationPoint);
    onEncounter?.(falseIncarnationScene);
  }
  function nextPattern(e,d){
    if(e.eliteMoves){
      const planned=e.eliteMoves[e.actions%e.eliteMoves.length];
      // No waiting at sword's reach for a runner to turn around. A missed
      // charge leads into a marked blast, never two identical rushes.
      if(tactics&&planned==='swing'&&d>swingReach(e)+.25&&d<=6.3)
        return e.pattern==='rush'?'rain':'rush';
      return planned;
    }
    if(e.profile){
      const rangedMirror=['bow','scales','wand'].includes(hero.weapon);
      const moves=e.role==='mirror_echo'?(rangedMirror?['fan','bolt']:['rush','swing']):e.profile.moves;
      return moves[e.actions%moves.length];
    }
    if(!e.boss){
      if(e.signature&&e.actions%2===1)return e.signature;
      if(e.interceptor&&d>e.reach+.25&&(e.pattern!=='rush'||e.recover<=-.45))return 'rush';
      if(tactics===2&&kind==='normal'&&e.role==='warden'&&e.pattern!=='rain'&&d>e.reach+.35)return 'rain';
      if(tactics===2&&kind==='normal'&&e.role==='seer'&&e.actions%2===1)return 'fan';
      return e.role==='seer'?'bolt':'swing';
    }
    if(needsResponse(e))return e.stage===e.answerStages&&e.score.finale?'finale':e.rotation[e.stage-1];
    const moves=e.stage===3&&e.score.finale?[...e.rotation,'finale']:e.rotation;
    return moves[(e.actions+e.rotationOffset)%moves.length];
  }
  function castPoint(e,move,clearance){
    const toward=facing(hero,e);
    for(const radius of [Math.min(5,move.reach*.8),Math.min(2.4,move.reach*.65),1.2]){
      for(const offset of [0,1,-1,2,-2,Math.PI]){
        const angle=toward+offset;
        const p={x:hero.x+Math.sin(angle)*radius,z:hero.z+Math.cos(angle)*radius};
        if(!walkable(p.x,p.z,clearance)||!freeLine(p,hero,clearance))continue;
        if(enemies.some(other=>other!==e&&other.hp>0&&dist(p,other)<clearance+other.radius))continue;
        return p;
      }
    }
  }
  function answerAtRange(e,pattern){
    const move=e.score[pattern];
    if(move.beats[0].kind==='rain'){beginBossCast(e,pattern);return}
    const p=castPoint(e,move,e.radius);
    if(p){
      e.x=p.x;e.z=p.z;e.path=[];
      effect('arrival',p.x,p.z,1.8,.46,VIOLET);
      beginBossCast(e,pattern,null,true);
      return;
    }
    // If only the pilgrim fits, project the SAME move on their side of cover.
    const echo=castPoint(e,move,.085)||{x:hero.x,z:hero.z};
    effect('arrival',echo.x,echo.z,1.8,.46,VIOLET);
    beginBossCast(e,pattern,echo,true);
  }
  // Sample the approach just once. Reversing after the warning appears
  // must beat prediction, and no warning can lead through a wall.
  function leadMark(e,pattern,seconds=0){
    const speed=Math.hypot(velocityX,velocityZ);
    if(speed<.55||dashLeft>0||pattern==='guard')return hero;
    const d=dist(e,hero);
    const limit=pattern==='swing'?.86:pattern==='rush'?3.1:pattern==='rain'?3.5:4.8;
    // A late ground attack can reach the end of an ordinary stride.
    // A sprint or a mounted rider can outrun even that forecast.
    const ahead=seconds&&tactics===2&&pattern==='rain'?Math.min(seconds,6.5/speed):
      Math.min(pattern==='rain'?.75:pattern==='rush'?.88:1.06,limit/speed,.95*d/speed);
    const mark={x:hero.x+velocityX*ahead,z:hero.z+velocityZ*ahead};
    return freeLine(hero,mark,hero.radius,true)&&freeLine(e,mark)?mark:hero;
  }
  function swingReach(e){
    if(!e.profile)return e.signature?Math.min(2.1,e.reach):e.reach;
    return Math.min((e.profile.visual==='warden'?2.72:2.32)+(e.eliteMoves?.26:0),e.reach);
  }
  const swingHalf=e=>Math.min(Math.PI,(e.profile?.sweep||Math.PI)+(e.eliteMoves?.23:0));
  const rushSpeed=e=>e.eliteMoves?13.6:e.profile?.rushSpeed||11.5;
  const rushDuration=e=>e.eliteRushTime||e.profile?.rushTime||.32;
  function startWind(e,pattern){
    if(e.boss){beginBossCast(e,pattern);return}
    e.actions++;e.pattern=pattern;e.swingReach=swingReach(e);
    e.windDuration=e.eliteMoves?Math.max(.60,e.wind*(e.actions%3===2?.76:.88)):Math.max(.46,e.wind);
    if(e.interceptor&&pattern==='rush')e.windDuration=Math.max(.64,e.windDuration);
    const predict=e.eliteMoves||tactics&&pattern!=='swing'&&pattern!=='circle'&&
      (pattern!=='bolt'||tactics===2||e.actions%2);
    const mark=predict?leadMark(e,pattern,e.windDuration):hero;
    e.aim=facing(e,mark);e.angle=e.aim;
    // A foe hemmed in by creatures turns its blade on them.
    const pest=pattern==='swing'||pattern==='rush'?familiarInReach(e,e.swingReach+.4):null;
    if(pest){e.aim=facing(e,pest);e.angle=e.aim}
    if((e.eliteMoves||e.interceptor)&&pattern==='rush')
      e.eliteRushTime=clamp((dist(e,pest||mark)+.95)/rushSpeed(e),.11,e.eliteMoves?.54:.49);
    e.windLeft=e.windDuration;
    e.combo=(e.actions-1)%3+1;
    e.impact={x:mark.x,z:mark.z};
    if(pattern==='rain'){
      e.blastSites=[e.impact];
      if((e.eliteMoves||tactics===2)&&e.profile?.rain==='twin'&&dist(mark,hero)>1.65){
        e.blastSites.push({x:hero.x,z:hero.z});
      }else if(e.profile?.rain==='twin'){
        const side=e.actions%2?1:-1,angle=e.aim+side*Math.PI/2;
        const offset={x:e.impact.x+Math.sin(angle)*2.3,z:e.impact.z+Math.cos(angle)*2.3};
        if(walkable(offset.x,offset.z,.2)&&freeLine(e.impact,offset))e.blastSites.push(offset);
      }else if(e.profile?.rain==='fork'){
        e.blastSites=[];
        for(const angle of [e.aim+Math.PI/2,e.aim]){
          for(const offset of [-1.95,1.95]){
            const point={x:e.impact.x+Math.sin(angle)*offset,z:e.impact.z+Math.cos(angle)*offset};
            if(walkable(point.x,point.z,.2)&&freeLine(e.impact,point))e.blastSites.push(point);
          }
          if(e.blastSites.length)break;
        }
        if(!e.blastSites.length)pattern=e.pattern='bolt';
      }else if(e.profile?.rain==='line'){
        e.blastSites=[];
        for(const distance of [1.7,3.4,5.1]){
          const point={x:e.x+Math.sin(e.aim)*distance,z:e.z+Math.cos(e.aim)*distance};
          if(!walkable(point.x,point.z,.2)||!freeLine(e,point))break;
          e.blastSites.push(point);
        }
        if(!e.blastSites.length)e.blastSites.push(e.impact);
      }
      if(e.wrath&&e.role==='warden'){
        const beyond={x:hero.x+Math.sin(e.aim)*2.4,z:hero.z+Math.cos(e.aim)*2.4};
        if(freeLine(e.impact,beyond))e.blastSites.push(beyond);
      }
    }
    if(pattern==='guard'){
      e.guardTarget=(e.profile?.aid&&enemies.filter(ally=>ally!==e&&ally.hp>0&&!ally.ward&&!ally.boss&&!ally.anchor&&dist(ally,e)<5.2&&freeLine(e,ally))
        .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0])||e;
      ring(e.guardTarget,1.26,TEAL,e.windDuration);
      if(e.profile?.rally)ring(e,5.2,e.profile.color,e.windDuration);
    }
    e.projectiles=enemyProjectiles(e);
    if((e.eliteMoves||tactics===2&&kind==='normal')&&pattern==='bolt'){
      const direct=facing(e,hero);
      if(Math.abs(delta(e.aim,direct))>.20)e.projectiles.push({...e.projectiles[0],angle:direct});
    }
    e.warning=null;
    cue(e.projectiles.length?'warning':'windup',.30,e,e.aim,pattern);
  }
  function beginBossCast(e,pattern,projection=null,repositioned=false){
    const origin=projection||e;
    e.pattern=pattern;e.actions++;e.responseTravel=0;e.vx=e.vz=0;
    e.cast={move:bossSequence(e,pattern,difficulty,tactics),index:0,mark:{x:hero.x,z:hero.z},angle:facing(origin,hero),
      projection,clean:true,engaged:false,signature:needsResponse(e),stage:e.stage};
    prepareBossBeat(e,repositioned);
  }
  function clearBossCast(e){
    if(e.cast?.storm)lordWrath.hush(e);
    for(const anchor of e.cast?.anchors||[])anchor.hp=0;
    e.cast=null;
    e.windLeft=e.windup=e.rushTime=0;
  }
  function prepareBossBeat(e,repositioned=false){
    const cast=e.cast,planned=cast.move.beats[cast.index];
    // Commit to the replacement before painting anything. An existing
    // warning never turns or follows the pilgrim after a dodge.
    const beat=planned.pursuit&&dist(e,hero)>(planned.range||planned.radius)+.3&&
      !cast.projection&&freeLine(e,hero)&&walkable(hero.x,hero.z,e.radius)?planned.pursuit:planned;
    if(beat.blink&&!cast.projection)blinkBoss(e,beat.blink);
    const actor=cast.projection||e,origin={x:actor.x,z:actor.z};
    e.aim=(beat.retarget?facing(origin,hero):cast.angle)+(beat.turn||0);
    e.angle=e.aim;e.combo=(e.actions+cast.index-1)%3+1;
    cast.beat=beat;
    const mark=beat.fresh||beat.kind==='refuge'?{x:hero.x,z:hero.z}:cast.mark;
    cast.shapes=bossShapes(beat,origin,mark,e.aim,cast.projection ? .085 : e.radius,
      hero.radius,dangerLane,walkable,freeLine,cast.lastMark||cast.mark);
    if(beat.fresh)cast.lastMark=mark;
    if(beat.kind==='shatter'){
      cast.anchors=bossSealPoints(beat,cast.mark,e.aim,walkable,freeLine).map(point=>{
        const anchor=makeEnemy('wisp',point);
        Object.assign(anchor,{anchor:true,tint:VIOLET,modelScale:1.1,variantName:beat.anchorName||(e.role==='sin'?'균열':'풀무 불씨')});
        anchor.hp=anchor.maxHp=Math.round(22*(1+.09*rank)*(1+.14*(challenge-1)));
        enemies.push(anchor);
        return anchor;
      });
      for(const anchor of cast.anchors)effect('arrival',anchor.x,anchor.z,.88,.41,VIOLET);
    }
    // Later lords also strike sooner. The floor still leaves time to see
    // the mark, choose a side and dash.
    const swift=e.formation?0:Math.min(8,rank);
    const pace=(e.stage>=3?.79:e.stage===2?.90:1)*(1-.028*swift),floor=.68-.022*swift;
    e.windDuration=beat.kind==='shatter'
      ?Math.max(1.58,beat.wind*bossRules.pace)
      :Math.max((beat.minimumWind??0)*(beat.kind==='refuge'||beat.counterOnly?1:1-.022*swift),beat.kind==='refuge'?beat.wind:repositioned?.95-.02*swift:floor,e.wind*beat.wind*pace*bossRules.pace);
    if(beat.intercept){
      const lead=leadMark(actor,'rain',e.windDuration);
      if(dist(lead,hero)>1.8&&cast.shapes.every(p=>dist(p,lead)>1.5)){
        cast.shapes.push({type:'dangerZone',x:lead.x,z:lead.z,radius:1.38,halfAngle:Math.PI});
        cast.beat={...beat,tell:'앞길도 폭발합니다 · 방향을 바꿔 붉은 원 밖으로'};
      }
    }
    e.windLeft=e.windDuration;e.windup=0;
    cue(['bolt','beam','refuge','summon','shatter'].includes(beat.kind)?'warning':'windup',.64,origin,e.aim,beat.kind);
  }
  // Behind or beside the pilgrim, at a spot the guardian's body fits.
  function blinkBoss(e,side){
    const away=facing(hero,e),cast=e.cast;
    const bearings=side==='behind'?[Math.PI,Math.PI*.75,-Math.PI*.75]:[Math.PI/2,-Math.PI/2,Math.PI*.7,-Math.PI*.7];
    const flip=e.actions%2?-1:1;
    for(const distance of [2.1,1.6])for(const bearing of bearings){
      const a=away+bearing*flip,p={x:hero.x+Math.sin(a)*distance,z:hero.z+Math.cos(a)*distance};
      if(!walkable(p.x,p.z,e.radius)||!freeLine(p,hero,.2))continue;
      effect('vanish',e.x,e.z,1.2,.36,VIOLET);
      e.x=p.x;e.z=p.z;e.vx=e.vz=0;e.path=[];
      effect('arrival',p.x,p.z,1.3,.40,VIOLET);
      cast.angle=facing(e,hero);cast.mark={x:hero.x,z:hero.z};
      return true;
    }
    return false;
  }
  function finishBossBeat(e){
    // A blow that is answered can fell or stagger its lord. Then this cast is
    // already over, and there is nothing left to finish.
    const cast=e.cast;
    if(!cast||!(e.hp>0))return;
    if(++cast.index<cast.move.beats.length){prepareBossBeat(e);return}
    clearBossCast(e);
    // 몰아치기: a lord that drew blood does not stop to breathe.
    const press=!cast.clean&&e.stage>=2&&!e.formation ? .5 : 1;
    e.recover=e.recovery*(precisionFinal && !cast.clean ? .72 : 1)*(e.stage>=3?.60:e.stage===2?.76:.94)*press;
    const challenge=cast.move.beats.some(beat=>beat.counterOnly||beat.kind==='refuge');
    const answered=cast.parried||cast.refuges>=2;
    if(cast.engaged&&cast.move.opening&&(challenge?answered:cast.clean)){
      e.exposedUntil=Math.max(e.exposedUntil||0,time+cast.move.opening);
      ring(e,e.radius*1.9,TEAL,.55);
      recoverMana(answered?12:4);
      if(answered)effect('text',e.x,e.z,1,.88,TEAL,{text:cast.parried?'응징탄 되받기 · 빈틈':'두 표식 통과 · 빈틈'});
    }
    completePattern(e,cast);
  }
  function inBossShape(p,target){
    if(p.type==='dangerZone'){
      const distance=dist(p,target);
      return distance>=(p.innerRadius||0)&&distance<=p.radius&&
        (p.halfAngle===Math.PI||Math.abs(delta(facing(p,target),p.angle))<=p.halfAngle)&&freeLine(p,target);
    }
    const dx=target.x-p.x,dz=target.z-p.z,sx=Math.sin(p.angle),sz=Math.cos(p.angle);
    const along=dx*sx+dz*sz;
    return along>=0&&along<=p.range&&Math.abs(dx*sz-dz*sx)<=p.radius&&freeLine(p,target);
  }
  function releaseBossBeat(e){
    const cast=e.cast,{beat,shapes}=cast;
    if(beat.leap&&!cast.projection){
      const land=shapes[0];
      if(land&&walkable(land.x,land.z,e.radius)){
        effect('vanish',e.x,e.z,1.1,.3,VIOLET);
        e.x=land.x;e.z=land.z;e.vx=e.vz=0;e.path=[];
        cue('impact',.9,e,e.aim,'heavy');
      }
    }
    const origin=cast.projection||e;
    cast.engaged||=dist(hero,origin)<=cast.move.reach+1.35||
      shapes.some(p=>dist(hero,p)<=p.radius+1.45);
    e.swingTime=.26;
    e.releasedBeat=beat.kind;e.releasedCombo=e.combo;e.releasedAim=e.angle;
    if(beat.kind==='turningBlade'||beat.kind==='ripple'){
      cast.motion={elapsed:0,contact:false,frame:null};
      advanceBossMotion(e,0);
      cue(beat.kind==='ripple'?'impact':'slash',.76,origin,e.aim);
      return;
    }
    // Several lanes can cross under a single actor. Spend one shield or
    // deal one hit per beat, using the same boundary for hero and summons.
    const bossBeatHits=new Set();
    function strikeShape(p,damage,impactForm){
      hurtFamiliars(p,p.radius,damage,{angle:p.angle,source:e,impactForm,bossBeatHits});
      if(bossBeatHits.has(hero)||!inBossShape(p,hero))return;
      bossBeatHits.add(hero);
      const angle=beat.kind==='beam'?p.angle:facing(p,hero);
      if(damageHero(damage,false,angle,3.5,beat.kind==='swing'?p:null,impactForm))cast.clean=false;
    }
    if(beat.kind==='storm'){
      ring(origin,beat.radius*1.25,VIOLET,.6);
      effect('burst',origin.x,origin.z,beat.radius,.4,VIOLET,{hostile:true,side:'enemy'});
      cue('impact',.95,origin,e.aim,'heavy');
      for(const p of shapes)strikeShape(p,e.damage*.8,'force');
      if(e.cast!==cast)return;
      const more=(e.stage>=3?1:0)+(e.wrathMore||0),grow=n=>n+(n<=3?Math.min(1,more):n>=9?more*2:more);
      const fierce={storm:true,pace:e.wrathPace??1,reach:e.wrathReach??1,power:.86};
      lordWrath.call(e,beat.storm,{...fierce,delay:.12,count:grow(beat.count)});
      // The last lords let two kinds of ruin fall together.
      if(beat.also)lordWrath.call(e,beat.also[0],{...fierce,delay:.55,count:beat.also[1]});
      cast.storm=true;return;
    }
    for(const p of shapes){
      if(beat.kind==='bolt'){
        const shot=shoot(p,p.angle,'enemy',beat.speed,e.damage,p.range,beat.counterOnly?GOLD:e.role==='sin'?VIOLET:RED,'bolt',beat.shotRadius??.23);
        shot.cast=cast;shot.lane=p;
      }else if(beat.kind==='rush'){
        cast.travel=0;cast.rushHit=false;
        e.rushTime=p.range/11.5;
        cue('dash',.76,p,p.angle);
      }else if(beat.kind==='beam'){
        const end={x:p.x+Math.sin(p.angle)*p.range,z:p.z+Math.cos(p.angle)*p.range};
        effect('beam',p.x,p.z,p.radius,.36,VIOLET,{toX:end.x,toZ:end.z,angle:p.angle,side:'enemy'});
        strikeShape(p,e.damage*1.08,'shock');
      }else if(beat.kind==='shatter'){
        const anchors=cast.anchors.filter(anchor=>anchor.hp>0);
        const strength=anchors.length/cast.anchors.length||0;
        if(anchors.length){
          cast.clean=false;
          effect('burst',p.x,p.z,p.radius,.54,VIOLET,{hostile:true,side:'enemy'});
          if(dist(p,hero)<=p.radius&&freeLine(p,hero))damageHero(e.damage*(.58+.60*strength),false,facing(p,hero),4.1,null,'spirit');
        }else{
          effect('block',p.x,p.z,p.radius,.42,TEAL);
          if(cast.anchors.length){
            cast.engaged=true;
            ring(e,e.radius*2,TEAL,.57);
            e.exposedUntil=Math.max(e.exposedUntil||0,time+1.35);
            recoverMana(8);
          }
        }
        for(const anchor of anchors)anchor.hp=0;
      }else if(beat.kind==='refuge'){
        if(dist(p,hero)<=p.radius){
          cast.refuges=(cast.refuges||0)+1;
          ring(p,p.radius,TEAL,.36);cue('block',.75,p);
        }else{
          cast.clean=false;
          ring(hero,1.15,RED,.36,'enemy');
          damageHero(e.damage*.72,false,facing(origin,hero),2.0,null,'light');
        }
      }else if(beat.kind==='summon'){
        if(dist(p,hero)<=p.radius&&freeLine(p,hero)){
          effect('block',p.x,p.z,p.radius,.36,TEAL);cue('block',.85,p);
        }else{
          cast.clean=false;
          if(enemies.length<8&&enemies.filter(add=>add.summoner===e.id&&add.hp>0).length<2){
            const add=makeEnemy(beat.add||'shade',p);
            add.summoner=e.id;add.rewardKey=e.rewardKey+'/summon'+e.actions;
            enemies.push(add);
          }
        }
      }else{
        if(beat.kind==='swing')
          arcStrike(p,p.radius,.35,RED,{angle:p.angle,sweep:p.halfAngle*2,weight:.82,combo:e.combo});
        else if(p.innerRadius){
          effect('bossRing',p.x,p.z,p.radius,.38,RED,{innerRadius:p.innerRadius,side:'enemy'});
        }else{
          effect('burst',p.x,p.z,p.radius,.38,beat.fire?FIRE:VIOLET,{hostile:true,side:'enemy'});
          if(beat.fire)mechanics.expose('fire',p,p.radius,'enemy',1.2);
        }
        const impactForm=beat.kind==='swing'?'cleave':beat.fire?'fire':p.innerRadius?'force':'spirit';
        strikeShape(p,e.damage,impactForm);
      }
    }
    if(e.cast===cast&&beat.kind!=='bolt'&&!e.rushTime)finishBossBeat(e);
  }
  function advanceBossMotion(e,dt){
    const cast=e.cast,{beat,motion}=cast;
    motion.elapsed+=dt;
    const progress=clamp(motion.elapsed/beat.duration,0,1);
    const frame=movingBossShape(beat,cast.shapes[0],progress);
    motion.frame=frame;
    if(beat.kind==='turningBlade'){e.angle=frame.angle;e.swingTime=.14}
    const distance=dist(frame,hero);
    const inside=distance>=frame.innerRadius&&distance<=frame.radius&&
      Math.abs(delta(facing(frame,hero),frame.angle))<=frame.halfAngle&&freeLine(frame,hero);
    if(inside&&!motion.contact){
      motion.contact=true;
      const crossed=guard>0&&time<=evadeUntil;
      if(damageHero(e.damage,false,facing(frame,hero),3.0,beat.kind==='turningBlade'?frame:null,beat.kind==='turningBlade'?'cleave':'force'))cast.clean=false;
      if(crossed&&skillReady[1]>time){
        skillReady[1]=Math.max(time,skillReady[1]-1.5);
        effect('text',hero.x,hero.z,1,.65,TEAL,{text:'돌파 · 유틸기 회복'});
        cue('parry',.65,hero);
      }
    }
    if(e.cast!==cast)return;
    if(progress===1){
      cast.motion=null;
      finishBossBeat(e);
    }
  }
  function advanceBossRush(e,dt){
    const cast=e.cast,p=cast.shapes[0],sx=Math.sin(p.angle),sz=Math.cos(p.angle);
    const before=cast.travel,next=Math.min(p.range,before+11.5*dt);
    const head={x:p.x+sx*next,z:p.z+sz*next};
    const body=cast.projection||e;
    if(!walkable(head.x,head.z,cast.projection ? .085 : e.radius)){
      e.rushTime=0;finishBossBeat(e);return;
    }
    if(cast.projection)effect('trail',body.x,body.z,.45,.16,VIOLET,{toX:head.x,toZ:head.z,angle:p.angle});
    body.x=head.x;body.z=head.z;e.vx=e.vz=0;
    cast.allyStruck??=new Set();
    for(const a of [...allies])if(a.summonId&&a.hp>0&&!cast.allyStruck.has(a)&&dist(a,head)<e.radius+.4){cast.allyStruck.add(a);hurtFamiliars(a,.1,e.damage,{source:e})}
    const dx=hero.x-p.x,dz=hero.z-p.z,along=dx*sx+dz*sz;
    // Test the leading body before contact resolution can push a stationary
    // hero down the lane. The two end caps are the warned rectangle's ends.
    const front=e.radius+hero.radius;
    if(!cast.rushHit&&along>=Math.max(0,before-front)&&along<=Math.min(p.range,next+front)
      &&Math.abs(dx*sz-dz*sx)<=p.radius&&freeLine(head,hero)){
      cast.rushHit=true;
      if(damageHero(e.damage,false,p.angle,5.7,head))cast.clean=false;
      if(e.cast!==cast){e.rushTime=0;return}
    }
    cast.travel=next;e.rushTime=(p.range-next)/11.5;e.move=1;e.dash=1;
    if(!e.rushTime)finishBossBeat(e);
  }
  function stepBossCast(e,dt){
    if(e.windLeft>0){
      e.windLeft=Math.max(0,e.windLeft-dt);
      e.windup=1-e.windLeft/e.windDuration;
      if(!e.windLeft){e.windup=0;releaseBossBeat(e)}
    }else if(e.cast.storm){
      e.angle+=delta(facing(e,hero),e.angle)*(1-Math.exp(-4*dt));
      if(!lordWrath.busy(e)){e.cast.storm=false;finishBossBeat(e)}
    }else if(e.cast.motion)advanceBossMotion(e,dt);
    else if(e.rushTime>0)advanceBossRush(e,dt);
    else if(!shots.some(p=>p.side==='enemy'&&p.cast===e.cast))finishBossBeat(e);
  }
  function enemyProjectiles(e){
    if(e.pattern==='circle'||e.pattern==='fan'){
      const base=e.profile?.fan||(e.pattern==='circle'?(e.enraged?12:9):(e.enraged||e.wrath?5:3));
      const count=base+(e.eliteMoves?2:0);
      return Array.from({length:count},(_,i)=>{
        const spread=e.pattern==='circle'?TAU*i/count:(i-(count-1)/2)*(e.profile?.arrow ? .145 : .20);
        return {angle:e.aim+spread,speed:(e.profile?.arrow?7.3:5.6)*(e.eliteMoves?1.22:1)*(1+.10*tactics),
          damage:e.damage,range:15,radius:e.eliteMoves?.27:.23};
      });
    }
    if(e.pattern!=='bolt')return [];
    if(e.wrath&&e.role==='wisp')return [{angle:e.aim,speed:5,damage:e.damage,range:4.6,radius:.18}];
    const speed=e.profile?.boltSpeed??(e.profile?.arrow?8.1:e.role==='seer'?5.3:6.15);
    return [{angle:e.aim,speed:speed*(e.eliteMoves?1.30:1)*(1+.14*tactics),damage:e.damage,range:19,radius:e.eliteMoves?.28:.24}];
  }
  function dangerLane(e,angle,range,radius,collisionRadius){
    let end=0;
    for(let length=.24;length<=range+.24;length+=.24){
      const edge=Math.min(range,length);
      if(!walkable(e.x+Math.sin(angle)*edge,e.z+Math.cos(angle)*edge,collisionRadius))break;
      end=edge;
    }
    return {angle,radius,range:end};
  }
  function warnings(){
    const cues=[];
    ladderPowers.warnings(cues);lordWrath.warnings(cues);
    if(sanctuary)cues.push({type:'sanctuary',...sanctuary,progress:clamp(1-(sanctuary.next-time)/3.4,0,1)});
    for(const e of enemies){
      if(e.hp>0&&e.burnMark){
        const remaining=e.burnReady-time;
        cues.push({type:'dangerZone',...e.burnMark,radius:1.65,progress:clamp(1-remaining/.70,0,1),
          warningGroup:'burn:'+e.id,warningRemaining:remaining});
      }
      if(e.affixCast){
        const remaining=e.affixCast.release-time;
        cues.push({type:'dangerZone',x:e.affixCast.x,z:e.affixCast.z,radius:1.45,progress:clamp(1-remaining/.85,0,1),
          warningGroup:`affix:${e.id}`,warningRemaining:remaining});
      }
      if(e.hp>0&&e.cast?.motion)cues.push({...e.cast.motion.frame,progress:1});
      if(e.hp<=0||e.windLeft<=0)continue;
      const progress=1-e.windLeft/e.windDuration;
      const timing={progress,warningGroup:e.id,warningRemaining:e.windLeft};
      if(e.cast){
        const anchors=e.cast.anchors?.filter(anchor=>anchor.hp>0);
        if(e.cast.beat.kind!=='shatter'||anchors.length){
          for(const shape of e.cast.shapes)cues.push({...shape,...timing});
        }
        for(const anchor of anchors||[])cues.push({
          type:'summonSeal',x:anchor.x,z:anchor.z,radius:.72,side:'enemy',interruptible:true,anchor:true,progress
        });
        continue;
      }
      if(e.role==='wisp'&&!e.signature&&e.pattern==='swing'&&dist(e,hero)>2.6)continue;
      if(e.pattern==='rain'){
        for(const p of e.blastSites)cues.push({type:'dangerZone',x:p.x,z:p.z,radius:e.profile?.radius||1.9,...timing});
        continue;
      }
      if(e.pattern==='swing'){
        cues.push({type:'dangerZone',x:e.x,z:e.z,radius:e.swingReach,angle:e.aim,halfAngle:swingHalf(e),...timing});
        continue;
      }
      const source=e;
      if(!e.warning||dist(source,e.warning)>.12){
        const lanes=e.pattern==='rush'?[dangerLane(source,e.aim,rushSpeed(e)*rushDuration(e),1.07,e.radius)]:
          e.projectiles.map(p=>dangerLane(source,p.angle,p.range,p.radius+hero.radius,.085));
        e.warning={x:source.x,z:source.z,lanes};
      }
      for(const lane of e.warning.lanes)
        if(lane.range>.22)cues.push({type:'dangerLane',x:e.warning.x,z:e.warning.z,...lane,...timing});
    }
    return cues;
  }
  function release(e) {
    e.swingTime=.26;
    const source=e;
    for(const p of e.projectiles)shoot(source,p.angle,'enemy',p.speed,p.damage,p.range,e.profile?.color||(e.wrath?wrathColor:RED),e.profile?.arrow?'arrow':'bolt',p.radius);
    if(e.pattern==='rain'){
      const radius=e.profile?.radius||1.9,element=e.profile?.element||'fire';
      for(const p of e.blastSites){
        effect(element==='frost'?'frost':element==='water'?'water':'burst',p.x,p.z,radius,.42,e.profile?.color||FIRE,{hostile:true,side:'enemy'});
        mechanics.expose(element,p,radius,'enemy',1.2);
        hurtFamiliars(p,radius,e.damage,{source:e,impactForm:element});
        if(dist(p,hero)<radius&&freeLine(p,hero)&&damageHero(e.damage,false,facing(p,hero),3.5,null,element)&&e.profile?.chill)hero.chill=1.8;
      }
    }else if(e.pattern==='guard'){
      const ally=e.guardTarget?.hp>0?e.guardTarget:e;
      if(!ally.ward){ally.ward=true;ally.fieldWardUntil=time+3.2;ring(ally,1.45,TEAL,.59)}
      if(e.profile?.rally){
        const followers=enemies.filter(actor=>actor!==e&&actor.hp>0&&!actor.boss&&!actor.anchor&&dist(actor,e)<=5.2&&freeLine(e,actor));
        for(const guard of followers.sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,2)){
          guard.rallyUntil=time+3;ring(guard,1.1,e.profile.color,.66);
        }
      }
    }else if(e.pattern==='rush'){
      const lane=dangerLane(e,e.aim,rushSpeed(e)*rushDuration(e),1.07,e.radius);
      e.rushLane={...lane,x:e.x,z:e.z};
      e.rushTime=lane.range/rushSpeed(e);e.rushHit=false;e.rushStruck=new Set();
      cue('dash',.55,e,e.aim);
    }else if(e.pattern==='swing'){
      const sweep=swingHalf(e);
      arcStrike(e,e.swingReach,.35,e.profile?.color||RED,{weight:.58,angle:e.aim,sweep:sweep*2});
      hurtFamiliars(e,e.swingReach,e.damage,{angle:e.aim,half:sweep,source:e,impactForm:'slash'});
      if(dist(e,hero)<=e.swingReach&&Math.abs(delta(facing(e,hero),e.aim))<=sweep&&freeLine(e,hero))
        damageHero(e.damage,false,facing(e,hero),2.65,e,'slash');
    }
    // Each follow-up must reacquire line of sight, win a warning slot and
    // telegraph on its own. Leave a full punish window after the pair.
    e.recover=e.eliteMoves&&e.actions%3===1?.22+(e.rushTime||0):e.recovery;
    if(e.eliteMoves&&tactics===2&&e.actions%3===0)e.recover=Math.min(e.recover,.48+(e.rushTime||0));
  }
  function stepPublican(e,dt){
    e.hitTime=Math.max(0,e.hitTime-dt);
    if(time>=e.escapeAt){
      // Slipped away: no reward, and the room carries on without him.
      effect('arrival',e.x,e.z,1.1,.4,GOLD);
      effect('text',e.x,e.z+.4,1,.9,GOLD,{text:'세리가 달아났습니다',reaction:true});
      e.escaped=true;e.hp=0;e.deadAt=time;return;
    }
    const away=facing(hero,e)+Math.sin(time*1.7+e.id)*.55;
    const speed=e.speed*(e.chill>0?.6:1)*(1-e.stagger*.5)*(e.hitTime>0?.7:1);
    shift(e,Math.sin(away)*speed*dt,Math.cos(away)*speed*dt,e.radius);
    e.angle+=delta(away,e.angle)*(1-Math.exp(-12*dt));
    e.move=.95;e.phase=(e.phase+dt*2.3)%1;
    e.stagger=Math.max(0,e.stagger-dt*1.5);e.chill=Math.max(0,(e.chill||0)-dt);
    if(Math.floor(time*2)!==Math.floor((time-dt)*2))ring(e,.55,GOLD,.3);
  }
  function stepEnemy(e,dt){
    if(e.profile?.flee){stepPublican(e,dt);return}
    if(e.anchor){
      if(meter){
        e.chill=Math.max(0,(e.chill||0)-dt);
        e.stagger=Math.max(0,(e.stagger||0)-dt);
      }
      e.hitTime=Math.max(0,e.hitTime-dt);
      return;
    }
    if(e.fieldWardUntil&&time>=e.fieldWardUntil){e.fieldWardUntil=0;e.ward=false}
    if(e.eliteMoves&&e.kitStunUntil>time){
      e.affixCast=e.burnMark=null;
      e.burnReady=Math.max(e.burnReady,time+.72);
    }
    if((trait(e,'venom')||trait(e,'blink'))&&time>=e.affixReady&&!e.windLeft&&!e.rushTime&&!e.affixCast&&!(e.eliteMoves&&e.kitStunUntil>time)){
      const spot=trait(e,'blink')?room.enemySpawns?.find(p=>dist(p,hero)>2.5&&dist(p,e)>3.5&&walkable(p.x,p.z,e.radius)):
        e.eliteMoves?leadMark(e,'rain'):hero;
      e.affixReady=time+5;
      if(spot)e.affixCast={x:spot.x,z:spot.z,release:time+.85};
    }
    if(e.affixCast&&time>=e.affixCast.release){
      const spot=e.affixCast;e.affixCast=null;
      if(trait(e,'blink')){
        effect('arrival',e.x,e.z,1.2,.32,VIOLET);e.x=spot.x;e.z=spot.z;e.recover=.68;e.windLeft=e.windup=0;
      }else poison.push({...spot,expires:time+2.6,next:time});
    }
    if(trait(e,'burning')){
      if(e.eliteMoves&&!e.burnMark&&time>=e.burnReady-.70)e.burnMark={x:e.x,z:e.z};
      if(time>=e.burnReady){
        const at=e.burnMark||e;
        e.burnMark=null;e.burnReady=time+2.3;ring(at,1.65,FIRE,.55,'enemy');
        mechanics.expose('fire',at,1.65,'enemy');
        if(dist(at,hero)<1.65&&freeLine(at,hero))damageHero(4,false,facing(at,hero),1.4,null,'fire');
      }
    }
    e.chill=Math.max(0,(e.chill||0)-dt);e.turn*=Math.exp(-dt*8);
    e.move=0;e.recover-=dt;e.repath-=dt;e.hitTime=Math.max(0,e.hitTime-dt);
    e.swingTime=Math.max(0,e.swingTime-dt);e.attack=e.swingTime/.26;e.dash=0;
    if(e.poise>0&&time>e.poiseUntil)e.poise=Math.max(0,e.poise-dt*9);
    if(e.cast){stepBossCast(e,dt);return}
    if(e.kitStunUntil>time&&!e.boss){
      e.rushTime=0;e.windLeft=e.windup=0;e.stagger=Math.max(e.stagger,.7);e.move=0;e.stunned=true;return;
    }
    e.stunned=false;
    if(e.eliteMoves&&e.affixCast&&trait(e,'blink'))return;
    if(e.rushTime>0){
      const step=Math.min(e.rushTime,dt);
      const speed=rushSpeed(e),sx=Math.sin(e.aim)*speed*step,sz=Math.cos(e.aim)*speed*step;
      const moved=(!(e.eliteMoves||e.interceptor)||walkable(e.x+sx,e.z+sz,e.radius))&&shift(e,sx,sz,e.radius);
      e.rushTime=moved?e.rushTime-step:0;e.dash=e.rushTime/rushDuration(e);e.move=1;
      for(const a of allies)if(a.summonId&&a.hp>0&&!e.rushStruck?.has(a)&&dist(a,e)<1.1){e.rushStruck?.add(a);hurtFamiliars(a,.1,e.damage,{source:e})}
      if(!e.rushHit&&dist(hero,e)<1.07&&inBossShape(e.rushLane,hero)){
        if(damageHero(e.damage,false,e.aim,5.7,e,e.profile?.chill?'frost':'force')&&e.profile?.chill)hero.chill=1.5;
        e.rushHit=true;
      }
      return;
    }
    // A required phase response may proceed once its HP floor is reached.
    // Keep the vulnerability bonus and the full duration of a poise break.
    const responseDue=e.heldDamage>0&&needsResponse(e)&&!(e.poiseBreakUntil>time);
    if(e.exposedUntil>time&&!responseDue&&reeling(e)){e.stagger=Math.max(.44,e.stagger);return}
    if(e.windLeft>0){
      if(e.stagger>.8){e.windLeft=e.windup=0;e.recover=.28;return}
      e.windLeft=Math.max(0,e.windLeft-dt);e.windup=1-e.windLeft/e.windDuration;
      if(!e.windLeft){release(e);e.windup=0}
      return;
    }
    if(e.plantUntil>time)return;
    const d=dist(hero,e), line=freeLine(e,hero,e.radius);
    // Offset the little wisps so a whole flock doesn't fire on the same beat.
    // A wrath variant can replace the third beat, never both halves of
    // the captain's opening pair with the same action.
    const wrathMove=e.wrath&&(e.eliteMoves?e.actions%3===2&&!e.eliteMoves.includes(e.profile?.wrathMove?.pattern):
      (e.actions+(e.role==='wisp'?e.id:0))%3===0)
      ?e.profile?.wrathMove||wrathMoves[e.role]:null;
    const pattern=wrathMove?.pattern??nextPattern(e,d);
    const move=e.score?.[pattern];
    const attack=move?.beats[0].kind||pattern;
    const regionalReach=e.profile&&attack==='swing'?swingReach(e):e.reach;
    const reach=wrathMove?.reach??move?.reach??(e.eliteMoves&&pattern==='rush'&&tactics?6.3:
      e.interceptor&&pattern==='rush'?3.6+.55*tactics:
      !e.boss&&!e.profile&&e.role==='warden'&&pattern==='rain'?5.4:regionalReach);
    const pairedBossBusy=area==='pergamum'&&e.boss&&enemies.some(other=>other!==e&&other.boss&&other.hp>0&&other.cast);
    const crowded=e.recover<=0&&!e.boss&&heavyFieldMoves.has(attack)&&(
      enemies.filter(actor=>actor.hp>0&&!actor.boss&&heavyFieldMoves.has(actor.pattern)&&(actor.windLeft>0||actor.rushTime>0)).length>=heavyWarnings||
      enemies.some(actor=>actor.cast?.signature&&(actor.cast.beat.kind==='beam'||actor.cast.beat.kind==='shatter'))
    );
    if(e.recover<=0&&!crowded&&!pairedBossBusy&&(!e.formation||enemies.filter(other=>other.hp>0&&other.formation&&other.cast).length<2)){
      const clearCast=e.boss?(attack==='rain'||freeLine(e,hero)):line;
      if(d<=reach&&clearCast){startWind(e,pattern);return}
      if(!e.boss&&(attack==='swing'||attack==='rush')&&familiarInReach(e,Math.min(reach,2.6))){startWind(e,pattern);return}
      if(e.phaseAnswered!==undefined){
        e.responseTravel+=dt;
        if(e.responseTravel>=(e.heldDamage>0?.35:2.1-.42*tactics)){answerAtRange(e,pattern);return}
      }
    }
    const ranged=e.boss||e.profile?attack!=='rush'&&attack!=='swing'&&(e.boss||e.profile.ranged):e.role==='seer';
    let angle=facing(e,hero);
    // Separate the two thresholds so a ranged enemy does not rock back
    // and forth on the same spot as a moving target crosses its range.
    const retreat=e.retreating=!!(ranged&&line&&d<(e.retreating?2.86:2.28));
    if(!line){
      if(e.repath<=0){
        e.path=room.findPath?.(e.x,e.z,hero.x,hero.z)||[];
        e.repath=(d<6?.26:.46)+e.id%4*.06;
      }
      while(e.path.length&&dist(e,e.path[0])<.5)e.path.shift();
      if(e.path.length)angle=facing(e,e.path[0]);
    }else e.path=[];
    // During a long recovery, keep footwork alive at the edge of melee
    // range. Do not drift during contact, telegraphs, casts or hard CC.
    const close=d<=reach*.82&&!retreat&&line;
    const sidestep=close&&(!ranged||tactics&&kind==='normal')&&!e.boss&&d>1.25&&e.recover>.13&&e.swingTime<=0&&e.hitTime<=0;
    if(close&&!sidestep){e.angle=angle;return}
    const side=e.id%2?1:-1;
    const flank=line&&!ranged&&d>reach*1.18&&d<7?side*.28:0;
    const moveAngle=angle+(retreat?Math.PI:sidestep?side*Math.PI*.5:flank);
    if(e.crosswindPinnedUntil>time||e.kitRootUntil>time)return;
    const restraint=activeUtility(hero.weapon);
    const slowed=restraint?.slow>0&&dist(restraint,e)<=restraint.radius&&freeLine(restraint,e);
    if(slowed)e.utilitySlowedUntil=time+.14;
    const pace=sidestep?(ranged?.76:.34):line&&!ranged&&!e.boss?1+.24*clamp((d-reach-.25)/2.5,0,1):1;
    const speed=e.speed*pace*(e.enraged?1.27:1)*(e.rallyUntil>time?1.27:1)*(e.hitTime>0 ? .60 :1)*(1-e.stagger*.44)*(e.chill>0?.65:1)*
      (slowed?1-restraint.slow*(e.boss?.55:1):1)*(e.kitSlowUntil>time?1-(e.kitSlow||0)*(e.boss?.5:1):1);
    shift(e,Math.sin(moveAngle)*speed*dt,Math.cos(moveAngle)*speed*dt,e.radius);
    const turn=delta(angle,e.angle);
    e.turn+=(clamp(turn*.66,-1,1)-e.turn)*(1-Math.exp(-10*dt));
    e.angle+=turn*(1-Math.exp(-17*dt));
    e.move=sidestep?.37:.85;e.phase=(e.phase+dt*(e.enraged?2.0:1.57)*Math.sqrt(pace))%1;
  }
  function rollingTrail(){
    const utility=activeUtility('bow');
    return utility?.technique==='trail-mark'&&utility.variant==='rolling-mark'?utility.trailMark:null;
  }
  function eagleWing(){
    if(!locked||hero.weapon!=='bow'||hero.mounted)return null;
    const utility=activeUtility('bow');
    return utility?.technique==='origin'&&!utility.eagleSpent?utility:null;
  }
  function readyEagleDash(wing){
    const glide=wing?.eagleDash;
    return glide&&Math.hypot(glide.dx,glide.dz)>=1.45?glide:null;
  }
  function eagleLane(dash,enemy){
    const angle=facing(dash,enemy);
    const lateral=Math.abs(dash.dx*Math.cos(angle)-dash.dz*Math.sin(angle));
    return lateral>=.80&&dist(dash,enemy)>=.85&&freeLine(dash,enemy,.095);
  }
  function aimEagleEcho(arrow,enemy){
    const {wing,dash}=arrow.eagleAim;
    if(eagleWing()!==wing||!eagleLane(dash,enemy))return null;
    wing.eagleSpent=true;
    const rank=wing.eagleRank;
    return {from:dash,target:enemy,angle:facing(dash,enemy),range:dist(dash,enemy)+2.9,
      amount:arrow.damage*(rank?.56:.42),rank};
  }
  function fireEagleEcho({from,target,angle,range,amount,rank}){
    const color='#99f5d8',echo=shoot(from,angle,'hero',23,amount,range,color,'arrow',.28);
    Object.assign(echo,{damage:amount,color,fragment:true,needle:false,pierce:rank?1:0,
      eagleRefund:rank===2?target:null,followUp:true,technique:'eagle-wing'});
    flourish('utilityContact',from,.92,color,.31,{kind:'bow',angle});
    noteTechnique('날개 · 바람 사격',1.1);
  }
  function recoverEagleDash(arrow,enemy){
    if(arrow.eagleRefund!==enemy)return;
    arrow.eagleRefund=null;
    if(hero.weapon!=='bow'||hero.mounted||dashCharges>=dashCapacity())return;
    dashCharges++;
    flourish('utilityContact',enemy,.76,'#99f5d8',.30,{kind:'bow',angle:arrow.angle});
    noteTechnique('날개 · 대시 1회 회복',1.35);
  }
  function snareCovers(field,enemy){
    return dist(field,enemy)<=field.radius&&freeLine(field,enemy,.11);
  }
  function bowArtContact(enemy){
    const utility=activeUtility('bow');
    if(!utility||hero.weapon!=='bow'||hero.mounted)return;
    if(utility.snarePower&&snareCovers(utility,enemy)){
      const power=utility.snarePower;
      utility.snarePower=0;
      techniquePulse('snare','burst',enemy,1.55,.10,power,utility.color);
      noteTechnique('올가미 발동',1.25);
    }
  }
  function skyfallPulse(point,radius,delay,amount){
    flourish('starfall',point,blastRadius(radius,null),TEAL,delay+.30,{strikeAt:delay,technique:'skyfall'});
    zone(point,radius,amount,delay,TEAL,null,true,undefined,{onContact:bowArtContact,impactForm:'pierce'});
  }
  function finishSkyfall({target,point,radius,amount}){
    const followed=target?.hp>0&&dist(point,target)<=2.1&&freeLine(point,target,.12,true);
    skyfallPulse(followed?target:point,radius,.22,amount);
  }
  function pinBowEnemy(arrow,enemy){
    enemy.crosswindPinnedUntil=Math.max(enemy.crosswindPinnedUntil||0,time+arrow.pinTime);
    flourish('utilityContact',enemy,.75,TEAL,.32,{kind:'bow',angle:arrow.angle});
  }
  const canPinBow=enemy=>!enemy.boss&&!enemy.anchor&&!enemy.profile?.flee&&enemy.hp>0;
  function crosswindContact(arrow,enemy){
    if(!canPinBow(enemy))return;
    if(arrow.wingPin){
      arrow.wingPin=false;
      pinBowEnemy({pinTime:.40,angle:arrow.angle},enemy);
    }
    if(arrow.pinHits&&(arrow.hingeBent||arrow.travel>=4)){
      const previous=arrow.pinHits.get(enemy.id)||0, wings=previous|arrow.pinWing;
      arrow.pinHits.set(enemy.id,wings);
      if(previous!==3&&wings===3){
        pinBowEnemy(arrow,enemy);
        noteTechnique('양옆 화살 적중',1.0);
      }
    }
    const pair=arrow.fanHits;
    if(pair&&!pair.spent){
      const from=arrow.fanWing,other=pair.targets[1-from];
      if(pair.targets[from]?.hp>0||other===enemy)return;
      pair.targets[from]=enemy;
      if(other?.hp>0){
        pair.spent=true;
        pinBowEnemy(arrow,other);
        pinBowEnemy(arrow,enemy);
        const middle={x:(enemy.x+other.x)*.5,z:(enemy.z+other.z)*.5};
        const caught=pair.captureMiddle&&enemies.find(foe=>foe!==enemy&&foe!==other&&canPinBow(foe)&&
          dist(foe,middle)<1.12&&freeLine(other,foe)&&freeLine(enemy,foe));
        if(caught)pinBowEnemy(arrow,caught);
        noteTechnique(caught?'부채 사격 · 가운데 적까지 속박':'부채 사격 · 두 적 속박',1.0);
      }
    }
  }
  function bowArrowContact(arrow,enemy){
    if(arrow.weapon!=='bow'||hero.mounted)return;
    if(arrow.wingPin||arrow.pinHits||arrow.fanHits)crosswindContact(arrow,enemy);
    const utility=activeUtility('bow'),mark=utility?.trailMark;
    if(utility?.windArrowReady){
      utility.windArrowReady=false;
      bowPierce(arrow,enemy,utility.color);
      noteTechnique('날개 · 첫 화살 관통',1.05);
    }
    if(utility?.hunterHits>0&&utility.target===enemy){
      utility.hunterHits--;
      recoverMana(4);
      flourish('utilityContact',enemy,.66,utility.color,.27,{kind:'bow',angle:arrow.angle});
      noteTechnique('표식 · 마나 +4',.9);
    }
    if(arrow.skill)bowArtContact(enemy);
    if(arrow.seamChill){
      arrow.seamChill=false;
      if(enemy.hp>0)chillEnemy(enemy,2);
    }
    if(featherTrace?.chillReady&&featherArrow(arrow)){
      featherTrace.chillReady=false;
      if(enemy.hp>0)chillEnemy(enemy,1);
      flourish('utilityContact',enemy,.60,'#a9edff',.24,{kind:'bow',angle:arrow.angle});
      noteTechnique('깃털 후퇴 · 냉각',.95);
    }
    if(mark)trailBowContact(arrow,enemy,utility,mark);
    if(arrow.relay)relayCrosswind(arrow,enemy);
  }
  function trailBowContact(arrow,enemy,utility,mark){
    const variant=utility.variant,refinement=utility.refinement;
    if(mark.target===enemy&&mark.firstPierce){
      mark.firstPierce=false;
      bowPierce(arrow,enemy,utility.color);
      noteTechnique('표식 · 첫 화살 관통',1.05);
    }
    if(variant==='seam-mark'){
      if(mark.target!==enemy){
        if(arrow.seamTrail!==mark){
          arrow.seamTrail=mark;
          if(!arrow.relay)arrow.pierce=(arrow.pierce||0)+1;
          noteTechnique('틈새 표식 · 이제 표적을 명중',.95);
        }
        return;
      }
      if(arrow.seamTrail!==mark&&!(refinement>=1&&enemy.crosswindPinnedUntil>time))return;
      triggerBowMark(arrow,enemy,utility,refinement>=2?2:1);
      arrow.range=Math.max(arrow.range,arrow.travel+3.75);
      if(refinement===3)arrow.seamChill=true;
      return;
    }
    if(mark.target!==enemy)return;
    if(variant==='angle-mark'){
      if(mark.firstAngle===undefined){
        mark.firstAngle=arrow.angle;
        if(refinement>=1&&canPinBow(enemy))pinBowEnemy({pinTime:.68,angle:arrow.angle},enemy);
        noteTechnique('교차 표식 · 다른 방향에서 사격',1.25);
        return;
      }
      if(Math.abs(delta(arrow.angle,mark.firstAngle))<Math.PI/(refinement>=2?12:7.5))return;
      triggerBowMark(arrow,enemy,utility);
      if(refinement===3){
        const angle=mark.firstAngle,from=techniqueStep(enemy,angle+Math.PI,1.48,.10);
        if(dist(from,enemy)>.55)queueCrosswindLink({from,angle,range:6.5,amount:arrow.damage*.44,pierce:0,
          variant,exclusiveHits:new Set([enemy.id])});
      }
      return;
    }
    // Read the place the arrow was fired from, even if the player moves while it flies.
    const x=arrow.release?.x??arrow.x-Math.sin(arrow.angle)*arrow.travel;
    const z=arrow.release?.z??arrow.z-Math.cos(arrow.angle)*arrow.travel;
    const across=(x-mark.x)*Math.cos(mark.angle)-(z-mark.z)*Math.sin(mark.angle);
    const backward=-(x-mark.x)*Math.sin(mark.angle)-(z-mark.z)*Math.cos(mark.angle);
    const ready=variant==='rolling-mark'?arrow.rollingTrail===mark:
      (variant==='backstep-mark'?backward:Math.abs(across))>=mark.lateral;
    if(!ready)return;
    triggerBowMark(arrow,enemy,utility);
    if(variant==='backstep-mark'&&refinement===3){
      const from={x:hero.x,z:hero.z},heading=facing(enemy,hero),to=techniqueStep(from,heading,.98,.35,true);
      if(dist(from,to)>=.25){
        Object.assign(hero,to,{vx:0,vz:0});
        protect(.21);
        flourish('trail',from,.33,utility.color,.25,{angle:heading,toX:to.x,toZ:to.z,technique:'trail-mark',variant});
      }
    }
  }
  function bowPierce(arrow,enemy,color,pierce=1){
    arrow.pierce=(arrow.pierce||0)+pierce;
    arrow.range=Math.max(arrow.range,arrow.travel+3.75);
    if(arrow.pierceShown!==time){
      arrow.pierceShown=time;
      flourish('utilityContact',enemy,.77,color,.29,{kind:'bow',angle:arrow.angle});
    }
  }
  function triggerBowMark(arrow,enemy,utility,pierce=1){
    utility.until=time;
    bowPierce(arrow,enemy,utility.color,pierce);
    dashCharges=Math.min(dashCapacity(),dashCharges+1);
    noteTechnique('표식 관통 · 대시 충전',1.55);
  }
  function conductWeighingField(point,waterPower,damage){
    const field=activeUtility('scales');
    if(!field||field.conducted||!fieldCovers(field,point))return;
    const puddle=field.technique==='condenser';
    if(!puddle&&(field.technique!=='weighing-field'||field.variant==='counterweight-field'||field.variant==='receiver-field'))return;
    const wet=mechanics.expose('shock',field,field.radius,'hero',waterPower*(puddle?1.58:1.28),{lineOfSight:conductiveLine});
    if(puddle&&!wet)return;
    const neighbor=!wet&&nextVerdictTarget(point,new Set([point.id]),3.4);
    const extra=neighbor||(!wet&&point.hp-(point.heldDamage||0)>0?point:null);
    if(!wet&&!extra)return;
    field.conducted=true;
    const to=extra||point,from=neighbor?point:field;
    flourish('shock',from,.73,field.color,.42,{toX:to.x,toZ:to.z,technique:field.technique,variant:field.variant});
    if(extra)verdictContact(extra,from,damage*(neighbor?.55:.40),field.color);
    noteTechnique(puddle?'전격 웅덩이 · 재점화':wet?'저울의 장 · 물에 전류 방출':'저울의 장 · 추가 전격',1.35);
  }
  function pullCounterweights(field,enemy){
    const movable=e=>e.hp>0&&!e.boss&&!e.anchor&&!e.cast?.signature&&!e.cast?.motion&&fieldCovers(field,e)&&dist(field,e)>.45;
    if(field.counterweightSpent||!movable(enemy))return;
    field.counterweightSpent=true;
    const targets=[enemy];
    if(field.refinement){
      const dx=enemy.x-field.x,dz=enemy.z-field.z;
      const opposite=enemies.filter(e=>e!==enemy&&movable(e)&&(e.x-field.x)*dx+(e.z-field.z)*dz<0)
        .sort((a,b)=>dist(field,a)-dist(field,b)||a.id-b.id)[0];
      if(opposite)targets.push(opposite);
    }
    for(const target of targets){
      const angle=facing(target,field),force=Math.min(field.refinement>=2?7:5,dist(field,target)*(field.refinement>=2?5.4:4.1));
      impulse(target,angle,force);
      verdictSpark(target,field,field.variant,0,field.color);
    }
    noteTechnique(targets.length===2?'균형추 · 양쪽 끌어당김':'균형추 · 끌어당김',1.15);
  }
  function chargeWeighingForm(enemy){
    const field=activeUtility('scales');
    if(field?.variant==='counterweight-field')pullCounterweights(field,enemy);
    if(field?.variant!=='receiver-field'||field.receiverSpent||receiverTargetEligible(field,field.receiverTarget))return;
    if(!fieldCovers(field,enemy)){
      field.receiverMissUntil=time+1.2;
      return;
    }
    if(!receiverTargetEligible(field,enemy))return;
    field.receiverTarget=enemy;
    verdictSpark(field,enemy,field.variant,0,field.color);
  }
  function plumbTarget(field,enemy){
    return enemy.hp-(enemy.heldDamage||0)>0&&dist(field,enemy)<=field.radius&&conductiveLine(field,enemy);
  }
  function releasePlumbLine(field,amount){
    if(!field?.plumbMarks?.size||field.plumbSpent)return;
    const targets=[...field.plumbMarks.keys()].filter(enemy=>plumbTarget(field,enemy));
    if(!targets.length)return;
    field.plumbSpent=true;
    field.plumbMarks.clear();
    for(const enemy of targets){
      effect('shock',field.x,field.z,.58,.34,'#eaddfb',{side:'hero',technique:'plumb-line',toX:enemy.x,toZ:enemy.z});
      flourish('judgment',enemy,.66,'#eaddfb',.30,{strikeAt:0,technique:'plumb-line'});
      damageEnemy(enemy,amount,facing(field,enemy),.16,false,'skill',false,{element:'shock',color:'#eaddfb'});
    }
    noteTechnique(targets.length>1?'다림줄 · 이중 낙뢰':'다림줄 · 판결의 낙뢰',1.15);
  }
  function plumbContact(shot,enemy,damage){
    const field=shot.plumbField;
    if(field!==activeUtility('scales')||field.plumbSpent||dist(field,enemy)>field.radius||!conductiveLine(field,enemy))return;
    if(field.plumbMarks.has(enemy)){
      if(field.plumbRank>=1&&shot.charge>=2&&field.plumbMarks.get(enemy)!==shot.plumbVolley)releasePlumbLine(field,damage*1.06);
      return;
    }
    for(const target of field.plumbMarks.keys())if(!plumbTarget(field,target))field.plumbMarks.delete(target);
    if(enemy.hp-(enemy.heldDamage||0)<=0||field.plumbMarks.size>=(field.plumbRank===2?2:1))return;
    field.plumbMarks.set(enemy,shot.plumbVolley);
    flourish('utilityContact',enemy,.68,field.color,.32,{kind:'scales',technique:'plumb-line'});
    noteTechnique(field.plumbRank?'다림줄 · 고유기 또는 차지':'다림줄 · 공격 고유기로 낙뢰',1.25);
  }
  function featherArrow(arrow){
    return featherTrace&&time<featherTrace.until&&!hero.mounted&&arrow.weapon==='bow'&&arrow.type==='arrow'&&
      !arrow.fragment&&!arrow.deflected&&arrow.id>=featherTrace.firstShot;
  }
  function passFeatherTrace(arrow){
    if(!featherTrace?.pierceReady||!featherArrow(arrow)||dist(arrow,featherTrace)>.95||!freeLine(arrow,featherTrace,.08))return;
    const trace=featherTrace;
    trace.pierceReady=trace.chillReady=false;
    arrow.pierce=(arrow.pierce||0)+1;
    arrow.chillOnHit=1;
    arrow.color='#a9edff';
    flourish('utilityContact',trace,.60,arrow.color,.24,{kind:'bow',angle:arrow.angle});
    noteTechnique('깃털 후퇴 · 냉각과 관통',1.1);
  }
  function bowUtilityHint(){
    if(hero.weapon!=='bow'||hero.mounted)return '';
    const utility=activeUtility('bow'),mark=utility?.trailMark;
    if(mark?.target.hp>0){
      if(mark.firstPierce)return '표식 · 첫 명중 관통';
      switch(utility.variant){
        case 'backstep-mark':return '표식 · 물러나 명중';
        case 'rolling-mark':return '표식 · 대시 후 명중';
        case 'seam-mark':return '표식 · 다른 적 거치기';
        case 'angle-mark':return '표식 · 다른 각도에서';
        default:return '표식 · 옆으로 돌아 명중';
      }
    }
    if(utility?.windArrowReady)return '날개 · 첫 명중 관통';
    if(utility?.technique==='origin'&&!utility.eagleSpent)return '모으며 옆으로 대시';
    if(utility?.snarePower)return '덫 안에 공격 고유기';
    if(utility?.hunterHits>0&&utility.target?.hp>0)return '표식 명중 · 마나 +4';
    if(featherTrace?.chillReady)return '다음 명중에 냉각';
    if(featherTrace?.pierceReady)return '서리를 통과해 관통';
    const prey=bowAttackTarget(strikeHeading(),17);
    if(prey?.featherUntil>time)return prey.feathers===2?'깃 2/3 · 한 발 더!':'깃 1/3 · 연속 사격';
    return '';
  }
  // A white-stone shot changes course once. Keep its hit set and any
  // remaining pierces so a bank shot cannot boomerang into the first foe.
  function bankArrow(p,e){
    const touched=p.hitIds??=new Set();
    touched.add(e.id);
    const next=riderTarget(p,6,touched);
    if(!next)return false;
    p.bowFlight='ricochet';p.angle=facing(p,next);p.color='#a5f9ff';
    p.damage*=.65;p.featherCount=1;
    p.range=Math.max(p.range,p.travel+6.3);
    flourish('utilityContact',e,.69,'#ecfbff',.25,{kind:'bow',angle:p.angle});
    return true;
  }
  function steerRiderArrow(p){
    const target=p.seek;
    // Re-evaluate visibility on a short interval. The physical projectile
    // still checks walls every simulation step, including during a turn.
    if(!target||target.hp<=(target.heldDamage||0)||p.hitIds?.has(target.id)||
        time>=(p.sightAt||0)&&!freeLine(p,target,.095)){
      p.seek=riderTarget(p,p.range-p.travel,p.hitIds);
      if(!p.seek)return false;
      p.arc=0;
    }
    if(time>=(p.sightAt||0))p.sightAt=time+.08;
    p.angle=facing(p,p.seek)+(p.arc||0)*Math.max(0,1-p.travel/2.4);
    return true;
  }
  // The last pierce may be granted by a trail at the instant of contact.
  // Snapshot the *resolved* path, never the live projectile or its target.
  function traceArrow(hit,p,e,mode){
    if(hit?.impactForm!=='pierce')return;
    hit.arrowMode=mode;
    hit.exitAngle=p?.angle??hit.angle;
    hit.shotSpeed=p?.speed??32;
    hit.passIndex=p?.passes||0;
    if(p){
      hit.arrowStyle=p.riding?'sun':p.needle?'needle':p.bowFlight==='ricochet'?'stone':'shaft';
      if(mode==='through')p.passes=hit.passIndex+1;
    }
    if(mode==='through'&&e.hitForm==='pierce')e.hitThrough=true;
    if(mode!=='stick')cue('arrowExit',hit.weight,e,hit.exitAngle,mode,{weapon:'bow',passIndex:hit.passIndex});
  }
  // Sweep the projectile's full step, nearest entry first. An arrow can
  // graze a shoulder or cross multiple bodies between two visible frames.
  function advanceHeroShot(p,dt,resolve){
    const x=p.x,z=p.z,travel=p.travel,sx=Math.sin(p.angle),sz=Math.cos(p.angle);
    const step=Math.max(0,Math.min(p.speed*dt,p.range-travel,p.hinge?p.hinge.at-travel:Infinity));
    if(p.fromX===undefined){p.fromX=x;p.fromZ=z;p.fromY=shotHeight(p)}
    let crossings;
    for(const e of enemies){
      if(e.hp<=0||p.hitIds?.has(e.id)||p.exclusiveHits?.has(e.id))continue;
      const r=p.radius+(e.hurtRadius??e.radius),ex=e.x-x,ez=e.z-z;
      const along=ex*sx+ez*sz,cross=ex*sz-ez*sx;
      if(along< -r||along>step+r||Math.abs(cross)>r)continue;
      const half=Math.sqrt(Math.max(0,r*r-cross*cross));
      const at=Math.max(0,along-half);
      if(at>step||along+half<0)continue;
      (crossings??=[]).push({e,at,along});
    }
    if(crossings?.length>1)crossings.sort((a,b)=>a.at-b.at||a.along-b.along);
    // Stop at a wall even if a fast shot would emerge on its far side.
    // Preserve the original per-step damage falloff independently of the
    // sub-frame hit position and any piercing damage reductions.
    let probe=.17;
    for(let i=0;i<=(crossings?.length||0);i++){
      const candidate=crossings?.[i],at=candidate?candidate.at:step;
      while(probe<at&&walkable(x+sx*probe,z+sz*probe,.085))probe+=.17;
      const distance=Math.min(probe,at);
      p.x=x+sx*distance;p.z=z+sz*distance;p.travel=travel+distance;
      breakNear(p.x,p.z,.38,p.angle);
      if(probe<at||!walkable(p.x,p.z,.085)){
        effect('impact',p.x,p.z,.32,.22,p.color,{wall:true,angle:p.angle,weight:.24,
          side:'hero',contactAt:time,...shotSnapshot(p)});
        return false;
      }
      if(featherTrace)passFeatherTrace(p);
      if(!candidate)break;
      const e=candidate.e;
      if(e.hp<=0||p.exclusiveHits?.has(e.id)||!freeLine(p,e))continue;
      const result=resolve(p,e,travel+step);
      if(result==='stop')return false;
      p.fromX=p.x;p.fromZ=p.z;p.fromY=shotHeight(p);
      if(result==='bank')return true;
    }
    if(p.travel>=p.range-1e-6)return false;
    if(p.hinge&&p.travel>=p.hinge.at-1e-6)turnHingeArrow(p);
    return true;
  }
  function stepShots(dt){
    const branches=[];
    let eagleEcho=null;
    function strikeShot(p,e,falloffDistance){
      if(p.hinge)p.hinge.extraPierce=false;
      p.exclusiveHits?.add(e.id);
      let damage=p.damage*clamp(1.2-falloffDistance*.041,.68,1.2);
      if(p.volleyHits){
        const hits=p.volleyHits.get(e.id)||0;
        damage*=(p.volleyFalloff||volleyFalloff)[hits]??.12;
        p.volleyHits.set(e.id,hits+1);
      }
      if(p.deflected){
        damageEnemy(e,damage,p.angle,e.boss?.085:.26,false,'deflect',false,{shot:p});
        return 'stop';
      }
      if(p.water){mechanics.expose('water',e,1.45,'hero');effect('water',e.x,e.z,1.45,.46,TEAL,{side:'hero'})}
      const arrow=p.type==='arrow'&&!p.fragment,warded=e.ward;
      const echoing=p.familiar&&spiritEcho?.target===e;
      const cloudGuide=p.cloudGuide&&!warded&&cloudGuideField()===p.cloudGuide?p.cloudGuide:null;
      const answer=p.spiritReply&&!warded&&canAnswerSpiritEcho(p.spiritReply,e);
      const eagle=p.eagleAim||p.eagleRefund;
      const previous=echoing||p.chillOnHit||cloudGuide||p.plumbField||eagle||arrow||answer||p.kitOnHit?e.hp-(e.heldDamage||0):0;
      const push=e.boss?.085:.26;
      const hit=damageEnemy(e,damage,p.angle,push,true,p.skill?'skill':'weapon',p.charged,{...p.maneuver,shot:p});
      const arrowLanded=arrow&&!warded&&e.hp-(e.heldDamage||0)<previous;
      if(p.kitOnHit&&e.hp-(e.heldDamage||0)<previous)p.kitOnHit(e);
      if(p.plumbField&&e.hp-(e.heldDamage||0)<previous)plumbContact(p,e,damage);
      if(cloudGuide&&e.hp-(e.heldDamage||0)<previous)guideFamiliarTarget(cloudGuide,e);
      if(p.chillOnHit&&!warded&&e.hp>0&&e.hp-(e.heldDamage||0)<previous)chillEnemy(e,p.chillOnHit);
      if(arrowLanded)bowArrowContact(p,e);
      if(eagle&&!warded&&e.hp-(e.heldDamage||0)<previous){
        if(p.eagleAim)eagleEcho??=aimEagleEcho(p,e);
        else recoverEagleDash(p,e);
      }
      if(answer&&e.hp-(e.heldDamage||0)<previous)answerSpiritEcho(p.spiritReply,e,p.charge);
      if(echoing&&e.hp-(e.heldDamage||0)<previous)triggerSpiritEcho(e,p);
      if(p.verdictRadius){
        techniquePulse('verdict','judgment',e,p.verdictRadius,.09,damage*.75,VIOLET,'shock',new Set([e.id]));
        p.verdictRadius=0;
      }
      if(arrow&&rune(1)&&!p.split){
        p.split=true;
        const count=arrowBranches(rune(1));
        for(let j=0;j<count;j++){
          const off=.98*j/(count-1)-.49;
          branches.push({x:e.x,z:e.z,angle:p.angle+off,damage:damage*(.43+.09*rune(1)),id:e.id});
        }
        flourish('burst',e,1.1,VIOLET,.20);
      }
      if(p.burstOnHit)zone(e,1.6,damage*.80,.18,FIRE,'fire');
      if(rune(2)&&(arrow||p.type==='crescent'||p.spiritBlade||p.familiar)){
        flourish('eruption',e,.92,FIRE,.28);
        zone(e,1.1,damage*(.27+.08*rune(2)),.16,FIRE,'fire');
      }
      const banked=arrowLanded&&p.bowFlight==='stone'&&bankArrow(p,e);
      if(arrowLanded)traceArrow(hit,p,e,banked?'bank':p.pierce>0?'through':'stick');
      if(hit)hit.shotEnd=!banked&&!(p.pierce>0);
      if(banked)return 'bank';
      if(p.pierce>0){
        p.hitIds??=new Set();p.hitIds.add(e.id);p.pierce--;
        if(p.chargePierceFalloff)p.damage*=p.chargePierceFalloff;
        if(!arrow)effect('trail',p.x,p.z,.29,.22,TEAL,{angle:p.angle,toX:p.x+Math.sin(p.angle),toZ:p.z+Math.cos(p.angle)});
        return 'pass';
      }
      return 'stop';
    }
    for(let i=shots.length-1;i>=0;i--){
      const p=shots[i];
      if(p.bowFlight==='homing'){
        if(!steerRiderArrow(p)){shots.splice(i,1);continue}
      }else if(p.side==='hero'&&p.bowFlight!=='ricochet')kit.steer(p,dt);
      if(p.side==='hero'){
        if(!advanceHeroShot(p,dt,strikeShot))shots.splice(i,1);
        continue;
      }
      const step=Math.min(p.speed*dt,p.lane?p.range-p.travel:p.hinge?p.hinge.at-p.travel:Infinity);
      p.x+=Math.sin(p.angle)*step;p.z+=Math.cos(p.angle)*step;p.travel+=step;
      if(!walkable(p.x,p.z,.085)){
        effect('impact',p.x,p.z,.32,.22,p.color,{wall:true,angle:p.angle,weight:.24});
        shots.splice(i,1);continue;
      }
      if(!p.lane&&p.travel>=p.range){shots.splice(i,1);continue}
      // A creature in the bolt's path takes it in the pilgrim's place.
      const shield=!p.cast?.beat?.counterOnly&&allies.find(a=>a.summonId&&a.hp>0&&a.kind!=='hail'&&dist(a,p)<p.radius+.32);
      if(shield){hurtFamiliars(shield,.1,p.damage,{impactForm:p.impactForm,angle:p.angle});shots.splice(i,1);continue}
      let inLane=true;
      if(p.lane){
        const along=(hero.x-p.lane.x)*Math.sin(p.angle)+(hero.z-p.lane.z)*Math.cos(p.angle);
        inLane=along>=0&&along<=p.range&&freeLine(p,hero);
      }
      if(!inLane||dist(hero,p)>hero.radius+p.radius){
        if(p.travel>=p.range)shots.splice(i,1);
        continue;
      }
      // A raised parry shield sends the bolt straight back, harder.
      if(kit.parryActive()&&kit.parry(true,p.angle)){
        defenseContact(p.angle,'parry');
        if(p.cast?.beat.counterOnly)p.cast.parried=true;
        Object.assign(p,{side:'hero',deflected:true,color:GOLD,lane:null,cast:null,
          angle:p.angle+Math.PI,speed:15,damage:p.damage*2.5,travel:0});
        continue;
      }
      // Catch one bolt with the leading edge of a dash and send it back along its lane.
      const returnAngle=p.angle+Math.PI;
      if(time<=deflectUntil&&Math.abs(delta(dashAngle,returnAngle))<=Math.PI/3){
        deflectUntil=-1;
        defenseContact(p.angle,'parry');
        if(p.cast?.beat.counterOnly)p.cast.parried=true;
        Object.assign(p,{
          side:'hero',deflected:true,color:TEAL,lane:null,cast:null,
          angle:returnAngle,speed:13,damage:p.damage*2,travel:0
        });
        effect('block',p.x,p.z,.92,.30,TEAL,{angle:returnAngle});
        ring(p,1.08,TEAL,.27);
        rewardEvade();evadeUntil=-1;
        cue('parry',.88,hero,returnAngle);
        continue;
      }
      if(damageHero(p.damage,true,p.angle,2.4,null,p.impactForm)&&p.cast)p.cast.clean=false;
      shots.splice(i,1);
    }
    for(const b of branches){
      const fragment=shoot(b,b.angle,'hero',15,b.damage,6,VIOLET,'arrow',.24);
      Object.assign(fragment,{color:VIOLET,fragment:true,needle:false,pierce:0,hitIds:new Set([b.id])});
    }
    if(eagleEcho)fireEagleEcho(eagleEcho);
  }
  function stepTerrain(){
    for(let i=poison.length-1;i>=0;i--){
      const pool=poison[i];
      if(!locked||pool.expires<=time){poison.splice(i,1);continue}
      if(time>=pool.next){pool.next=time+.6;ring(pool,1.45,'#92b486',.58,'enemy');if(dist(pool,hero)<1.45)damageHero(4,false,hero.angle+Math.PI,2.1,null,'spirit')}
    }
    if(sanctuary&&time>=sanctuary.next){
      if(dist(hero,sanctuary)>sanctuary.radius)damageHero(8,false,facing(sanctuary,hero),.8,null,'light');
      ring(sanctuary,sanctuary.radius,GOLD,.48);sanctuary.next=time+3.4;
    }
    for(let i=echoes.length-1;i>=0;i--){
      const v=echoes[i];if(time<v.at)continue;
      echoes.splice(i,1);ring(v,1.48,VIOLET,.28,'hero');
      for(const e of enemies)if(dist(v,e)<1.48&&freeLine(v,e))damageEnemy(e,v.damage,facing(v,e),.05,false);
    }
    if(time>=hazardReady){
      for(const h of room.hazards||[])if(dist(hero,h)<h.r){
        if(h.period){
          const phase=((time+(h.offset||0))%h.period+h.period)%h.period;
          if(phase<h.period*.64)continue;
        }else if(!locked)continue;
        if(h.type==='embers')mechanics.expose('fire',h,h.r,'enemy');
        if(hero.dash<=0)damageHero(h.period?9:h.type==='embers'?5:4,false,facing(h,hero),1.15,null,h.type==='embers'?'fire':'pierce');
        hazardReady=time+.72;break;
      }
    }
  }
  function step(dt){
    syncCombo();
    if(dead)return;
    time+=dt;
    if(meter?.advance(time))return;
    const dew=unique('dewHood')&&hero.mana<=maxMana(hero)*.50?1.4:0;
    recoverMana(dt*((locked?1.85:4.0)*(1+kit.manaRegen())+Math.max(0,hero.manaRegen||0)+dew)*ladderPowers.manaFlow());
    if(hasMount()&&!hero.mounted&&hero.mountCharge<100){
      const next=hero.mountCharge+dt*100/mountCooldown(hero);
      hero.mountCharge=next>=100-1e-8?100:next;
    }
    if(hero.mounted){
      hero.mountTime-=dt;
      if(hero.mountTime<=1e-8)dismount();
    }
    if(hero.utility?.until<=time)hero.utility=null;
    if(featherTrace?.until<=time)featherTrace=null;
    room.updateProps?.(dt);
    if(dashLeft>0&&dashLeft<=dt){if(trainingRank(hero,'still'))frost(hero,2.3,1,{trail:'frostDash'})}
    if(dashCharges<dashCapacity() && time>=dashRecharge){dashCharges++;dashRecharge=time+dashRechargeTime()}
    if(pendingDash){
      if(time>pendingDash.until+1e-6||dead)pendingDash=null;
      else if(dashCharges>0&&dashLeft<=.075)startDash(pendingDash.angle);
    }
    if(antipas&&locked)stepCompanion(dt);
    stepAllies(dt);stepVenoms();stepSummonHold();stepLegends();
    kit.step(dt);stepCalling(dt);treePowers.step(dt);ladderPowers.step(dt);
    if(locked&&!dead)lordWrath.step(dt,enemies.filter(e=>e.boss));else lordWrath.clear();
    for(let i=delayed.length-1;i>=0;i--){
      const d=delayed[i];if(time<d.at)continue;delayed.splice(i,1);
      if(d.cut)sweepTechnique(d.cut);
      else if(d.formCrescent)formCrescent(d.formCrescent);
      else if(d.swordFormCut)releaseSwordFormCut(d.swordFormCut);
      else if(d.swordCross)resolveSwordCross(d.swordCross);
      else if(d.fork)forkVerdict(d.fork);
      else if(d.crosswind)crosswindWing(d.crosswind);
      else if(d.bowRain)finishSkyfall(d.bowRain);
      else if(d.dawnEcho){
        const {from,angle,range,amount,pierce,variant,forward,refinement,sharedHits,edenElement,edenPrimer}=d.dawnEcho;
        const standing=refinement&&forward&&dist(hero,from)<=.9;
        const spread=sharedHits&&refinement===2;
        const radius=forward?.46+(standing?refinement*.10:0):spread?.46:.38;
        const echo=shoot(from,angle,'hero',24,amount,range,TEAL,'crescent',radius,pierce+(standing?refinement:spread?1:0));
        Object.assign(echo,{skill:true,art:'sword',technique:'dawn-reprisal',variant,returning:!forward,followUp:true,volleyHits:sharedHits});
        infuseEdenArtShot(echo,edenElement,edenPrimer);
      }
      else blast(d,d.radius,d.damage,d.color,d.push,d.element,d.signature,d.hitGroup,d.options);
    }
    for(let i=effects.length-1;i>=0;i--){
      const f=effects[i];
      if(f.contactFrame===visualFrame)continue;
      f.life-=dt;f.progress=1-clamp(f.life/f.duration,0,1);
      if(f.life<=0)effects.splice(i,1);
    }
    moveHero(dt);
    stepGatheringStandard(dt);
    if(hero.aegisUntil>time&&!activeUtility('greatsword'))effect('aegis',hero.x,hero.z,1.35,dt,GOLD,{progress:time%1});
    if(locked && spawnIn!==null){spawnIn-=dt;if(spawnIn<=0){spawnIn=null;spawnWave()}}
    for(const e of enemies){
      if(e.hitFrame!==visualFrame){
        e.squash=Math.max(0,(e.squash||0)-dt*3.3);
        e.hit=Math.max(0,((e.hitPoseUntil||0)-time)/.17);
      }
      if(e.hopAt!==undefined&&e.hp>0)e.y=hopHeight(e,time);
      if(e.frozenUntil>time)e.kitStunUntil=Math.max(e.kitStunUntil||0,Math.min(e.frozenUntil,time+.2));
      if(e.hp>0){stepEnemy(e,dt);stepEnemyPose(e,dt,time)}
      if(dead)return;
    }
    const actors=[hero,...enemies.filter(e=>e.hp>0&&!e.anchor)];
    // Staff and instantaneous strikes resolve before this loop, while
    // swords and projectiles resolve after it. In either case the first
    // displacement is one physics step after contact.
    for(const actor of actors)if(actor.plantedAt!==time)integrateBody(actor,dt,room,bodies);
    resolveContacts(actors.filter(a=>a.hp>0),dt,room,bodySlam);
    const field=activeUtility('scales');
    if(field?.technique==='weighing-field'&&field.variant==='wake-field'){field.x=hero.x;field.z=hero.z}
    strikeContacts();
    updateSpiritEcho();
    updateCarriedLantern();
    stepShots(dt);
    if(field?.receiverTarget&&!receiverTargetEligible(field,field.receiverTarget))field.receiverTarget=null;
    if(dead)return;
    stepTerrain();
    mechanics.step(dt,actors);
    if(dead)return;
    if(reprisalQueued){reprisalQueued=false;releaseReprisal()}
    if(reprisalBeat&&time>=reprisalBeat.at){reprisalVolley(reprisalBeat.angle,true);reprisalBeat=null}
    for(let i=enemies.length-1;i>=0;i--)if(enemies[i].hp<=0)enemies.splice(i,1);
    if(rescue&&locked){
      const before=rescue.rescuedGroups;
      rescue.step(dt,enemies);
      if(rescue.rescuedGroups>before){
        ring(antipasEvacuation.exit,1.5,TEAL,.72);
        for(let count=before+1;count<=rescue.rescuedGroups;count++)onEncounter?.({rescueProgress:true,rescuedGroups:count});
      }
    }
    for(let i=fallen.length-1;i>=0;i--){
      const e=fallen[i],age=time-e.deadAt;
      // Give a killing blow its contact pose before the body starts to
      // slide and collapse. Pit falls continue on their own uninterrupted clock.
      const landing=e.pitFall?0:e.collapseDelay;
      if(landing&&age+1e-8<landing)continue;
      if(e.flight&&!e.pitFall){
        if(e.flight.at===e.deadAt&&landing)e.flight.at+=landing;
        if(fling.step(e,dt)){
          if(room.isPit?.(e.x,e.z,e.radius)){
            e.flight=null;e.pitFall=true;e.deadAt=time;
            effect('fall',e.x,e.z,1.04,.58,TEAL,{angle:e.recoilAngle,weight:.72});cue('fall',.60,e,e.recoilAngle);
            continue;
          }
          effect('kit',e.x,e.z,1+.7*e.flight.force,.5,'#d9c7a0',{kit:'thud',side:'hero',angle:e.flight.angle,weight:e.flight.force});
        }
        e.fall=Math.min(1,Math.max(0,age-landing)/Math.max(.27,e.flight.air));
        if(time>=e.purifyUntil)fallen.splice(i,1);
        continue;
      }
      if(!e.pitFall&&age-landing<.25){
        const x=e.x+e.vx*dt,z=e.z+e.vz*dt;
        if(!e.boss&&Math.hypot(e.vx,e.vz)>2.35&&room.isPit?.(x,z,e.radius)){
          e.x=x;e.z=z;e.pitFall=true;e.deadAt=time;
          effect('fall',x,z,1.04,.58,TEAL,{angle:e.recoilAngle,weight:.72});
          cue('fall',.60,e,e.recoilAngle);
          continue;
        }
        slide(e,e.vx*dt,e.vz*dt,e.radius,walkable);
        const damping=Math.exp(-dt*9.4);e.vx*=damping;e.vz*=damping;
      }
      e.fall=Math.min(1,Math.max(0,age-landing)/(e.pitFall?.37:.27));
      if(e.pitFall)e.y=-7.4*age*age;
      if(e.pitFall?age>.57:time>=e.purifyUntil)fallen.splice(i,1);
    }
    if(locked && spawnIn===null && enemies.length===0){
      if(wave+1<waves.length){
        const reveal=fifthBoss&&wave+1===usualWaves.length;
        spawnIn=reveal?2.35:1.05;
        for(let i=shots.length-1;i>=0;i--)if(shots[i].side==='enemy')shots.splice(i,1);
        if(reveal)revealIncarnation();
      }
      else{
        if(finishIn===null){finishIn=.39;shots.length=0}
        if(!rescue||rescue.rescuedGroups===antipasEvacuationGoal){
          finishIn-=dt;
          if(finishIn<=0){locked=false;finishIn=null;onWin?.({hp:hero.hp,training,at:{...lastDeath},skills:[...skillMarks],summons:summonCount,
            ...(rescue?{rescuedGroups:rescue.rescuedGroups}:{})})}
        }
      }
    }
  }

  function dismount(){
    hero.mounted=false;hero.mountTime=0;hero.mountCharge=0;
    // Mounted inputs must not turn into an unmounted spell on release.
    inputBuffer.length=0;pendingDash=null;blinkOrigin=null;cancelAttack();
    if(attackMotion?.resolve){
      attackMotion=null;hero.attack=0;hero.attackStage=null;hero.skillPose=0;
    }
    syncCombo();syncHostAwakening();
    flourish('hooves',hero,1.26,horseLoadout(hero.weapon).color,.52);
  }
  function activateMount(){
    if(dead||!hasMount())return false;
    if(hero.mounted){
      if(!canFinishRide())return false;
      releaseMountFinale();
      dismount();
      return true;
    }
    if(hero.mountCharge<100||dashLeft>0||time<actionReadyAt())return false;
    // Ignore a second pointer landing during the mounting animation.
    finishReadyAt=time+.35;
    const {color}=horseLoadout(hero.weapon);
    hero.mountCharge=0;hero.mountTime=mountDuration(hero);hero.mounted=true;
    weave?.mount();
    syncHostAwakening();
    recoverMana(maxMana(hero)*.36);
    for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.min(skillReady[i],time+.22);
    hoofReady=time;pendingDash=null;inputBuffer.length=0;cancelAttack();
    protect(.42);
    flourish('hooves',hero,1.68,color,.68);
    ring(hero,2.15,color,.68);
    effect('kit',hero.x,hero.z,3.2,.8,color,{kit:'roar',side:'hero'});
    effect('kit',hero.x,hero.z,2.2,.6,color,{kit:'nova',side:'hero'});
    for(const e of enemies)if(e.hp>0&&!e.boss&&dist(e,hero)<3.4)impulse(e,facing(hero,e),4.2);
    cue('mount',.92,hero);cue('impact',.9,hero);
    return true;
  }

  function startDash(heading){
    pendingDash=null;
    if(dashCharges===dashCapacity())dashRecharge=time+dashRechargeTime();
    dashCharges--;hero.rushUntil=time+2;lastDashAt=time;
    blessings.dash();
    treePowers.dashStart();mastery.dashStart();
    ladderPowers.dashStart();
    if(locked&&triggerPattern('embers',2)){
      const {x,z}=hero;
      zone(hero,1.9,gracePower()*.64,.4,FIRE,'fire',false,undefined,{gearEffect:true});
      later(.4,()=>effect('kit',x,z,1.9,.5,FIRE,{kit:'flameRing',side:'hero',palette:'fire'}));
    }
    const mark=hero.weapon==='bow'?rollingTrail():null;
    if(mark)mark.dash={x:hero.x,z:hero.z,distance:0,until:time+mark.dashWindow};
    const wing=eagleWing();
    if(wing&&chargeStart!==null)wing.eagleDash={x:hero.x,z:hero.z,dx:0,dz:0,started:time};
    lanternPowers.dashStart();
    weave?.dash();
    if(item('dove'))frost(hero,2.1,1,{trail:'frostDash'});
    const wake=Math.min(3,trainingRank(hero,'wake'));
    if(wake){
      // 발자취: the spot the hero dashes from bursts a moment later.
      const left={x:hero.x,z:hero.z},radius=1.2+.3*wake,tint=wake>=2?'#ff9e60':'#fff3d2';
      const power=(16+(+hero.attackBonus||0))*(hero.damageMultiplier||1)*[0,.8,1.1,1.6][wake];
      zone(left,radius,power,.42,tint,wake>=2?'fire':null);
      later(.42,()=>effect('kit',left.x,left.z,radius,.5,tint,{kit:wake>=3?'slam':wake>=2?'flameRing':'nova',side:'hero',palette:wake>=2?'fire':undefined}));
    }

    attackMotion=null;inputBuffer.length=0;hero.attack=0;hero.attackStage=null;hero.skillPose=0;hero.attackFinisher=false;
    if(bell){comboExpiry=0;if(autoChain)heldStrike=1}
    dashAngle=heading;hero.dashLand=0;
    velocityX=velocityZ=0;dashLeft=.18;dashStrike=time+.61;
    dashOrigin=majorGraceRank(hero,'rift')?{x:hero.x,z:hero.z,started:time}:null;
    deflectUntil=time+.12;evadeUntil=time+.21;
    if(!hero.mounted)hero.poseTurn=delta(hero.angle+hero.poseTurn,dashAngle);
    guard=Math.max(guard,.245);hero.angle=dashAngle;cinderAt=0;hero.recoil=0;
    hero.vx=hero.vz=0;cue('dash',.79,hero,dashAngle);
    kit.onDash(dashAngle);
    for(const e of enemies)if(!e.boss&&e.hp>0&&dist(e,hero)<1.12&&Math.abs(delta(facing(hero,e),dashAngle))<1.17)
      impulse(e,dashAngle,3.8);
    return true;
  }

  // Creatures called earlier in the pilgrimage walk in beside the pilgrim.
  if(hero.weapon==='wand'&&!training&&Array.isArray(hero.summonHost)){
    for(const [n,saved] of hero.summonHost.slice(0,24).entries()){
      if(!summonOrder.includes(saved?.id)||capacityUsed()+summonCost(saved.id)>summonCapacity(hero))continue;
      const angle=n*2.4+.6,p={x:hero.x+Math.sin(angle)*1.1,z:hero.z+Math.cos(angle)*1.1};
      if(!walkable(p.x,p.z,.2))Object.assign(p,{x:hero.x,z:hero.z});
      makeCreature(saved.id,p,{hp:Number(saved.hp),ready:.4+n*.05,kitSlot:saved.kitSlot===1?1:0});
    }
  }
  return {
    // Only the daily trial has a bell. Resolve it in simulation time and mark
    // its hits passive so they cannot refill their own meter or start a combo.
    ringBell(){
      if(!bellStage||dead||!locked||bellStage.meter<100||time<bellStage.readyAt||!enemies.some(e=>e.hp>0))return false;
      bellStage.meter=0;bellStage.rings++;bellStage.readyAt=time+5;
      hero.hp=Math.min(hero.maxHp,hero.hp+24);recoverMana(25);
      for(let i=shots.length-1;i>=0;i--){
        if(shots[i].side==='enemy'&&dist(shots[i],hero)<=5.5)shots.splice(i,1);
      }
      ring(hero,5.5,GOLD,.42,'hero');
      ring(hero,4.1,TEAL,.32,'hero');
      flourish('kit',hero,1.9,GOLD,.52,{kit:'nova'});
      blast(hero,5.5,gracePower()*1.35,GOLD,.72,null,true,undefined,{gearEffect:true,slotPower:'bell',poiseBonus:14});
      return true;
    },
    update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      visualFrame++;
      // Bound catch-up after interruption. Small steps prevent clipping through narrow obstacles.
      accumulator=Math.min(.16,accumulator+dt);
      while(accumulator+1e-9>=fixedStep){step(fixedStep);accumulator-=fixedStep}
    },
    move(x,z){
      const n=Math.max(1,Math.hypot(x,z));dx=x/n;dz=z/n;
      if(Math.hypot(dx,dz)>.18){steeringAt=time;steeringAngle=Math.atan2(dx,dz)}
    },
    attackDown(){
      syncCombo();
      const next=nextStrike();
      // Count earlier taps already accepted by the buffer. A fast 1-2-3
      // followed by a hold should charge the same fourth beat as slow taps.
      const pending=bell?inputBuffer.reduce((n,a)=>n+Number(a.skill===undefined),0):0;
      const drawnBell=bell&&next+pending===4;
      const strike=drawnBell?4:next;
      // A continuous hold reaches this same charge through autoChain. The
      // release keeps its beat even if the combo window has since elapsed.
      const eligible=canChargeStrike(strike)&&(drawnBell||directDraw()||!chargeStrike()||!hasBufferedStrike());
      const chain=!eligible&&(repeatAttack()||chargeStrike()>1)?{wait:autoChainDelay,committed:false}:null;
      if(!restoreAttackCharge({weapon:hero.weapon,strike,progress:eligible?0:null,chain}))return false;
      // Non-chargeable beats can start on contact. The same hold continues
      // the existing chain, so releasing after that beat cannot spend it twice.
      if(chain&&controls.instant!==false&&!inputBuffer.length&&time>=actionReadyAt()){
        autoChain.committed=true;
        beginStrike(0,strike,true);
      }
      return true;
    },
    attackUp(){
      syncCombo();
      if(dead||heldStrike===null)return false;
      const level=chargeLevel(),strike=heldStrike;
      const committed=autoChain?.committed;
      const releasedHeading=strikeHeading();
      cancelAttack();
      return !!committed||requestAction({level,strike,releasedHeading});
    },
    takeAttackCharge(){
      if(dead||heldStrike===null)return null;
      const hold={weapon:hero.weapon,strike:heldStrike,progress:chargeStart===null?null:clamp(chargeProgress(),0,1)};
      if(autoChain)hold.chain={wait:Math.max(0,autoChain.ready-time,actionReadyAt()-time),committed:autoChain.committed};
      cancelAttack();
      return hold;
    },
    restoreAttackCharge,
    mobilityDown(){
      if(dead||heldRun!==null)return false;
      heldRun=time;
      const heading=Math.hypot(dx,dz)>.035?Math.atan2(dx,dz):
        time-steeringAt<.08?steeringAngle:hero.angle;
      if(dashCharges<1||dashLeft>.075){
        // A tap just before the charge returns keeps its original direction.
        // Older taps remain sprint input only and never cause a surprise dash.
        const wait=Math.max(dashLeft-.075,dashCharges?0:dashRecharge-time);
        if(controls.buffer!==false&&wait<=.12){
          pendingDash={angle:heading,until:time+.14};return 'queued';
        }
        return 'hold';
      }
      return startDash(heading);
    },
    restoreMana(amount){if(!dead)recoverMana(amount)},
    get dashRefill(){return dashCharges>=dashCapacity()?1:clamp(1-(dashRecharge-time)/dashRechargeTime(),0,1)},
    mobilityUp(completed=true){heldRun=null;if(!completed)pendingDash=null},
    get queuedControls(){
      let mask=pendingDash?2:0;
      for(const action of inputBuffer)mask|=action.skill===undefined?1:4<<action.skill;
      return mask;
    },
    cancelAttack,
    activateMount,
    toggleMount:activateMount,
    herald(words,at=hero){effect('text',at.x,at.z+.3,1.2,1.0,GOLD,{text:words,reaction:true})},
    // 단련: a full bar bursts out of the pilgrim and clears a little room.
    temper(){
      if(dead)return;
      ring(hero,2.6,GOLD,.5,'hero');flourish('summonSeal',hero,1.7,GOLD,.6);
      effect('kit',hero.x,hero.z,2.9,.7,GOLD,{kit:'nova',side:'hero'});
      if(locked)for(const e of enemies)if(e.hp>0&&!e.boss&&!e.anchor&&dist(e,hero)<3)impulse(e,facing(hero,e),5.5);
    },
    onPotion(id){
      if(id==='heal'&&locked){
        hero.draughtUntil=time+potions.heal.duration;
        // From the second gate on, a lord answers an uncorked flask at once.
        for(const e of enemies)if(e.boss&&e.stage>=2&&e.hp>0&&!e.cast&&!(e.flaskReady>time)&&!(e.exposedUntil>time)){
          e.flaskReady=time+7;e.recover=Math.min(e.recover,.12);
        }
      }
      if(applyBattlePotion(id,{hero,time,enemies,shots,skillReady,ring,freeLine,noteTechnique,protect,
        addDash:()=>{dashCharges=Math.min(dashCapacity(),dashCharges+1)}}))return;
      if(id==='ward'){
        hero.potionWardUntil=time+potions.ward.duration;
        ring(hero,1.6,'#a7c2ff',.65);
      }else if(legendary('balm')){
        guard=Math.max(guard,2);balmUntil=time+6;balmTick=time+1;
        ring(hero,1.8,'#9dccb4',.6);noteTechnique('길르앗의 유향 · 재생',2);
      }
    },
    cancelInput(){
      pendingDash=null;steeringAt=-Infinity;aimed=null;
      hero.travelX=hero.travelZ=hero.dashLand=0;
      dx=dz=velocityX=velocityZ=0;heldRun=null;summonHold=null;inputBuffer.length=0;
      cancelAttack();hero.move=hero.sprintBlend=hero.dashBlend=hero.poseTurn=0;delete hero.gaitMove;
      delete hero.strideLength;delete hero.strideWeight;
    },
    // The summoner's call: a tap turns to the next kind, a hold calls it.
    summonHoldable:()=>hero.weapon==='wand'&&!hero.mounted&&canUseArt(0),
    cancelSummon(){summonHold=null},
    summonPress(){
      if(dead||!(hero.weapon==='wand'&&!hero.mounted&&canUseArt(0)))return false;
      summonHold={start:time,fired:false};
      return true;
    },
    summonRelease(){
      const hold=summonHold;summonHold=null;
      if(!hold||hold.fired)return null;
      return cycleSummon();
    },
    get summonHoldProgress(){return summonHold&&!summonHold.fired?clamp((time-summonHold.start)/summonHoldSeconds,0,1):0},
    useSkill:index=>trySkill(index),
    get elapsed(){return time},
    get wrath(){return lordWrath.live},
    get aimTarget(){return previewAim()},
    get summonCapacity(){return {used:capacityUsed(),max:summonCapacity(hero)}},
    summonAction(id){
      if(capacityUsed()+summonCost(id)<=summonCapacity(hero))return '소환';
      return summonExchange(allies,id,summonCapacity(hero)).length?'교대':'고무';
    },
    recallSummon(id){
      if(dead||locked||hero.mounted||hero.weapon!=='wand')return false;
      const a=weakestOf(id);
      return !!a&&recallCreature(a);
    },
    summonHost(){return allies.filter(a=>a.summonId&&a.hp>0).map(a=>({id:a.summonId,hp:Math.round(a.hp),...(a.kitSlot===1?{kitSlot:1}:{})}))},
    get actors(){return [hero,...enemies,...fallen.filter(e=>e.hp<=0&&!enemies.includes(e)),...allies,...(antipas?[antipas]:[]),...(rescue?.actors||[])]},
    get fx(){
      return [...warnings(),...mechanics.fx,...effects,...kit.fx,...shots.map(p=>({shot:true,id:p.id,type:p.type,x:p.x,z:p.z,toX:p.x,toZ:p.z,angle:p.angle,
        water:p.water,evolved:p.evolved,bowFlight:p.bowFlight,needle:p.needle,fragment:p.fragment,weapon:p.weapon,art:p.art,technique:p.technique,
        awakened:p.awakened,riding:p.riding,travel:p.travel,arc:p.arc,wingBolt:p.wingBolt,hostVolley:p.hostVolley,lifeBlade:p.lifeBlade,
        variant:p.variant,followUp:p.followUp,returning:p.returning,imbueElement:p.imbueElement,
        charge:p.charge,radius:p.radius,progress:.5,color:p.color,weight:p.weight,side:p.side}))];
    },
    hud(){
      syncCombo();
      const boss=locked&&enemies.find(e=>e.boss&&e.hp>0);
      const tells=enemies.filter(e=>e.hp>0&&e.cast&&(e.windLeft>0||e.cast.motion||e.cast.beat.counterOnly)&&e.cast.shapes.length);
      const tell=tells.find(e=>e.cast.beat.kind==='summon')||tells.sort((a,b)=>a.windLeft-b.windLeft)[0];
      const loadout=combatLoadout(hero);
      const discipline=loadout.discipline;
      const comboUntil=discipline?.id==='script'?runeReadyUntil:comboReadyUntil;
      const field=locked&&!hero.mounted?activeUtility('scales'):null;
      let linkHint='',secretTint='';
      const wandField=hero.weapon==='wand'&&!hero.mounted?activeUtility('wand'):null;
      if(field?.variant==='receiver-field')linkHint=receiverHint(field);
      else if(locked&&hero.weapon==='wand'&&spiritEcho?.target.hp>0&&spiritEcho.replyUntil>time)
        linkHint='응답 인장 · 완드로 직접 적중 '+Math.ceil(spiritEcho.replyUntil-time)+'초';
      else if(locked&&armedLink?.until>time)linkHint=armedLink.link.name+' · '+armedLink.link.next+' '+Math.ceil(armedLink.until-time)+'초';
      else if(locked&&!hero.mounted&&secretNote?.until>time&&hero.secret===secretNote.id){
        linkHint=secretNote.text;secretTint=secretNote.color;
      }
      else if(locked&&!hero.mounted&&techniqueNote?.until>time)linkHint=techniqueNote.text;
      else if(locked&&wandField?.variant==='gate-lantern'&&wandField.gateCharges)
        linkHint='기착 등불 · '+(wandField.refinement&&wandField.gateInside?'밖으로 대시':'밖에서 안으로 대시')+' · '+wandField.gateCharges+'회';
      else if(locked&&wandField?.technique==='spirit-haste'&&wandField.sparkReady)
        linkHint=wandField.spiritCharge?'격려 · 다음 모아치기 1단계':'격려 · 다음 공격이 근접 파동';
      else if(locked){
        linkHint=bowUtilityHint();
        if(!linkHint&&discipline&&comboUntil>time)linkHint=discipline.name+' · 공격 고유기 '+Math.ceil(comboUntil-time)+'초';
      }
      const chain=activeBladeChain();
      const bladeStep=chain&&!chain.opening?{name:bladeLinks[chain.id][chain.taps],number:chain.taps+2,
        fraction:(chain.until-time)/(chain.taps?1.55:1.9)}:null;
      const bladeStock=!hero.mounted&&hero.weapon==='greatsword'?kit.bladeStock:0;
      if(bladeStep)linkHint=!repeatAttack()&&bladeStep.number===3&&nextStrike()===3?
        '고유기로 '+bladeStep.name+' · 공격 꾹 눌러 모아치기':bladeStep.name+' · 고유기 한 번 더';
      else if(!linkHint&&bladeStock&&nextStrike()===3&&chargeStart===null&&
        enemies.some(e=>e.hp>0&&e.exposedUntil>time&&dist(hero,e)<=strikeReach(0,false,null)+(e.hurtRadius??.4)))
        linkHint='빈틈을 노려 평타 3타 · 직접 피해 +25%';
      else if(!linkHint&&bladeStock&&!repeatAttack())linkHint='검기 '+bladeStock+'/3 · 2단계 이상 모아치기로 발사';
      if(!linkHint&&locked&&lessonHint?.until>time)linkHint=lessonHint.text;
      const weaveStatus=weave?.hud()??null;
      if(weaveStatus&&!bladeStep&&!secretTint){
        const {ready,seconds,dash,shield,used,steps,empowered}=weaveStatus;
        const {follow,result,followDash,followGuard}=weaveStatus;
        if(follow){
          const {id,slot,rapid,steps,seconds}=follow;
          const finish=rapid?'평타 '+steps+'/3':'모아치기 2단';
          const partner=weaveStatus.slots.some((other,i)=>i!==slot&&i<skillReady.length&&
            artUnlocked(hero,i)&&fusionFor(id,other)&&skillReady[i]<time+seconds&&availableMana()>=loadout.skillCosts[i]);
          linkHint=finish+(partner?' / 합동기':' · '+finishers[id].name)+' · '+Math.ceil(seconds)+'초';
        }
        else if(followDash)linkHint=(result?.name||'합동기')+' · 대시 '+Math.ceil(followDash)+'초';
        else if(followGuard)linkHint=(result?.name||'합동기')+' · 방어 중';
        else if(result)linkHint=result.name+' 발동';
        else if(ready&&!linkHint){
          const choices=weaveStatus.slots.slice(0,skillReady.length).map((id,i)=>
            artUnlocked(hero,i)?weaveEffects[id].name:'').filter(Boolean);
          linkHint=(empowered?'집중 · ':'')+[...new Set(choices)].join(' / ')+' · '+Math.ceil(seconds)+'초';
        }
        else if(dash)linkHint='바람길 · 대시 '+Math.ceil(dash)+'초';
        else if(shield)linkHint='반격 방패 · 방어 중';
        else if(!linkHint&&used)linkHint=weaveEffects[used].name+' 발동';
        else if(!linkHint&&steps)linkHint='연타 '+steps+' / 3';
      }
      return {weave:weaveStatus,guardPercent,bossExposed:!!boss&&enemies.some(e=>e.boss&&e.hp>0&&e.exposedUntil>time),bladeStep,bladeStock,linkHint,secretTint:bladeStep?'':secretTint,bossTell:tell?bossTell(tell):'',stage:boss?.stage||1,poise:Math.floor(boss?.poise||0),lamp:!!sanctuary,hp:hero.hp,maxHp:hero.maxHp,wave:locked?Math.max(1,wave+1):0,
      antipasJoined:!!antipas,companionName:antipas?.name||'',rescuedGroups:rescue?.rescuedGroups||0,rescueBlocked:rescue?.blocked||false,
      waves:waves.length,skillCooldowns:skillReady.map((ready,i)=>Math.max(0,ready-time,(hero.skillPose===i+1&&attackMotion?.resolve)?.12:0)),dashCharges,charge:chargeLevel(),
      attackMode:repeatAttack()?'rapid':directDraw()?'draw':'chain',tempoStacks:currentTempo(),
      chargePrimed:!repeatAttack()&&chargePrimed(),nextStrike:heldStrike??nextStrike(),chargeStrike:directDraw()?0:chargeStrike(),charging:chargeStart!==null,autoChaining:!!autoChain,
      mana:availableMana(),castMana:availableMana()+treePowers.reserve,maxMana:maxMana(hero),mountUnlocked:hasMount(),mountCharge:hero.mountCharge,mountTime:hero.mountTime,mountDuration:mountDuration(hero),mountCooldown:mountCooldown(hero),mountFinisher:horseLoadout(hero.weapon)?.finale,canFinishRide:canFinishRide(),
      skillCosts:loadout.skillCosts,skillNames:loadout.artNames,skillDescriptions:loadout.artDescriptions,mountName:loadout.mountName,mountDescription:loadout.mountDescription,
      potionCooldown:Math.max(0,hero.draughtUntil-time,hero.potionWardUntil-time),
      potionWard:Math.max(0,hero.potionWardUntil-time),utilityTime:Math.max(0,(hero.utility?.until||0)-time),counterPending:enemies.some(e=>e.hp>0&&e.heldDamage>0),exposed:enemies.some(e=>e.hp>0&&e.exposedUntil>time),bossName:boss?bossName:'',bossHp:enemies.reduce((v,e)=>v+(e.boss?Math.max(0,e.hp):0),0),bossMax:boss?bossMax:0}},
    get songs(){return kit.songs},
    get elite(){return enemies.find(e=>e.title&&e.hp>0)},
    get betweenWaves(){return locked&&wave>=0&&spawnIn!==null},
    // Where the last blow of the room fell, while the room settles.
    get closing(){return locked&&finishIn!==null&&lastDeath?{x:lastDeath.x,z:lastDeath.z}:null},
    get locked(){return locked}
  };
}
