import {lightLamp,normalizeLamp,settleTrial} from './lamp-journey.js';
import {firstDeparture,recordRetreat,deliverSupplies,normalizeLegacy} from './pilgrimage-legacy.js';
import {normalizeHonors} from './pilgrim-honors.js';
import {trainingFor} from './legacy-training.js';
import {chooseCourtEdition} from './room-archetypes.js';
import {makeLayout,gridPoint,validGrid} from './dungeon-layout.js';
import {detourAt,rareSites,rareId} from './rare-sites.js';
import {normalizePost,recordVisit,recordVictory} from './village-post.js';
import { CAMPAIGN, CHURCH_IDS, FINAL_IDS, DIFFICULTIES, pilgrimBuild, EVOLUTION, PROMISES, weaponLabels, promotionWeapons, churchBlessings } from './campaign.js';
import {artUnlocked,deepenTraining,rideSeconds,trainingRank} from './arts.js';
import {currentSecret} from './secrets.js';
import { applyStartingGrowth, grantRoomGrowth, migrateSkillRework, promotionTalents, promoteSwordTraining, rollOmen, skillReworkVersion } from './growth.js';
import { grantPotion, inheritOil, normalizeOil, roomPotion } from './potions.js';
import {ensureGear,grantEventGear,refreshEngravings,restoreEngravings} from './equipment.js';
import {awardAntipasVictory} from './antipas-record.js';
import {restoreTrophyCollection,sanitizeFieldLoot,trophyCatalog} from './loot.js';
import {drawRelic,relics,claimScriptureChapter,preferredScriptures,scriptureBonuses,scriptureChapterIds,scriptureSelection,starterScriptureId} from './treasures.js';
import {awardScriptureMilestones} from './scripture-milestones.js';
import {roomRandom} from './pilgrimage-economy.js';
import {recordHuntClear,sanitizeHunt} from './hunt.js';
import {pathToService} from './service-route.js';
import {antipasComplete} from './antipas-record.js';
import {antipasEvacuationGoal} from './pergamum-trial.js';
import { awardAmbush, chooseEncounter, committedEncounterChoice, encounterBattle, encounterDetails, encounterIds, encounterOptions, ordealEncounterId } from './encounters.js';
import {normalizeProphecies} from './prophecy.js';
import {normalizeTechniques} from './techniques.js';
import {normalizeTechniqueForms} from './technique-forms.js';
import {normalizeTechniqueTraining} from './technique-training.js';
import {normalizeWaterworksTurns,turnWaterworks,waterworksProgress,waterworksReward} from './waterworks.js';
import {chestSpawnVersion,grantCombatChestKeys,normalizeChestKeys,refundChurchChestKeys,renewChestKeyMilestones} from './chest-keys.js';
export { PROMISES };

export const hpGifts = {second_life:12,fruit:10,crown:15,white_robe:12,pillar:18,new_person:15};
export const powerGifts = {seal:3,throne:5};
const allGifts = new Set(Object.values(PROMISES).flat().map(g => g.id));
const sumGifts = (promises, values) => promises.reduce((n,id) => n+(values[id] || 0),0);
const validPhases = new Set(['hub','map','combat','reward','class','complete','defeat']);
const validKinds = new Set([...Object.keys(rareSites),'entry','normal','elite','mid','rest','treasure','shop','workshop','event','waterworks','ordeal','boss','antipasTrial']);
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const clampInt = (n, min, max, fallback=min) => Number.isFinite(n) ? Math.max(min,Math.min(max,Math.floor(n))) : fallback;

const combatKinds = new Set(['normal', 'elite', 'mid', 'boss','antipasTrial']);
const antipasId=16;
const cardinalExits=[[1,0],[-1,0],[0,1],[0,-1]];
const ownsSaddle=run=>run.celestialSaddle===true||(!Object.hasOwn(run,'celestialSaddle')&&
  new Set((Array.isArray(run.clearedChurches)?run.clearedChurches:[]).filter(id=>CHURCH_IDS.includes(id))).size>=5);
const slotKeys = new Map([1, 2, 3].map(n => [n, 'wao.pilgrimage.slot.' + n]));
const sessionSlots = new Map();

export const vows={
  endurance:['인내의 서원','적 최대 생명 +20%'],fasting:['금식의 서원','이번 순례에서 물약 사용 제한']
};
export function canSetVows(run){return run.phase==='hub'&&!run.map&&!run.battleWins&&!run.clearedChurches.length}
export function setVow(state,id){
  const run=state.run;
  if(!canSetVows(run)||!Object.hasOwn(vows,id))return false;
  run.vows??={};run.vows[id]=!run.vows[id];return true;
}
export function setTribulation(state,tier){
  if(!canSetVows(state.run)||!state.promises.includes('last_victory')||!Number.isInteger(tier)||tier<0||tier>10)return false;
  state.run.tribulation=tier;return true;
}
// Repeat journeys: the pilgrimage starts on normal. Three normal clears open hard
// and five hard clears open truth; every clear (the cycle) makes the next one harder.
export const cycleSteps={normal:3,hard:5};
function normalizeClears(raw){
  const clears=record(raw)?raw:{};
  return Object.fromEntries(DIFFICULTIES.map(id=>[id,clampInt(clears[id],0,9999)]));
}
export function cycleTier(clears){
  if(clears.hard>=cycleSteps.hard)return 'truth';
  if(clears.normal>=cycleSteps.normal)return 'hard';
  return 'normal';
}
export function cycleInfo(state){
  const clears=normalizeClears(state.clears),difficulty=DIFFICULTIES.includes(state.difficulty)?state.difficulty:'normal';
  const cycle=clampInt(state.cycle,0,9999);
  const next=difficulty==='normal'?'hard':difficulty==='hard'?'truth':null;
  const needed=next?cycleSteps[difficulty]:0;
  return {difficulty,cycle,round:cycle+1,clears,next,needed,progress:next?Math.min(needed,clears[difficulty]):0};
}
// One finished pilgrimage: count it, and move to the next tier once enough are behind.
export function recordCycleClear(state){
  state.clears=normalizeClears(state.clears);
  if(!DIFFICULTIES.includes(state.difficulty))state.difficulty='normal';
  state.clears[state.difficulty]++;
  state.cycle=clampInt(state.cycle,0,9998)+1;
  const tier=cycleTier(state.clears),advanced=DIFFICULTIES.indexOf(tier)>DIFFICULTIES.indexOf(state.difficulty);
  if(advanced)state.difficulty=tier;
  state.unlockedDifficulty=DIFFICULTIES[Math.max(DIFFICULTIES.indexOf(state.difficulty),DIFFICULTIES.indexOf(state.unlockedDifficulty))];
  return advanced?tier:null;
}
// A victory keeps all milestones already earned before the last battle.
const journeyMerit=run=>run.battleWins+2*run.clearedChurches.length;
function bankJourney(state,base){
  refreshEngravings(state);
  const run=state.run,count=Object.keys(vows).filter(id=>run.vows?.[id]).length;
  run.earnedTalents=Math.max(1,Math.ceil(base*(1+.25*count))+(run.talentCache||0));
  state.talents+=run.earnedTalents;
  state.extracted=[...new Set([...(state.extracted||[]),...(run.extracted||[])])];
  rememberFinds(state);
  state.totalKills=(state.totalKills||0)+(run.kills||0);
}
function rememberFinds(state){
  const run=state.run;
  for(const [book,values] of [['bestiary',run.encountered],['collectedCards',run.cardNames]]){
    state[book]=[...new Set([...(state[book]||[]),...(values||[])])];
  }
}
function applyBuildHealth(run,gender){
  if(!gender||run.pilgrimBuild===gender)return;
  const difference=pilgrimBuild(gender).health-pilgrimBuild(run.pilgrimBuild).health;
  run.maxHp=Math.max(1,run.maxHp+difference);
  if(run.hp>0)run.hp=Math.min(run.maxHp,Math.max(1,run.hp+difference));
  run.pilgrimBuild=gender;
}
function freshRun(state) {
  const maxHp = 100 + pilgrimBuild(state.pilgrim?.gender).health + 12 * state.upgradeLevel + sumGifts(state.promises,hpGifts);
  return {
    pilgrimBuild:state.pilgrim?.gender,hp: maxHp, maxHp, attackBonus: 2 * state.upgradeLevel + sumGifts(state.promises,powerGifts),
    wings: false, weapon: 'sword', evolved: false, mounted: false, celestialSaddle:false, ...inheritOil(state.run),
    clearedChurches: [], clearedFinals: [], ending: null, church: null, map: null, phase: 'hub',
    extracted:[...(state.extracted||[])],artTraining:state.totalKills>=1000?{focus:1}:{},
    legacyStart:{kills:state.totalKills||0,bosses:state.bossKills||0,deaths:state.deaths||0},
    battleWins: 0, earnedTalents: 0, artUnlocks:{first:false,second:false},skillReworkVersion
  };
}

// The pilgrim chooses a name at the start, but it stays unspoken. It is
// written in the book of life when the inner self is purified, and only then
// do others call the pilgrim by it.
export const PILGRIM_NAME_LIMIT=10;
export function cleanPilgrimName(value){
  return String(value??'').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,PILGRIM_NAME_LIMIT);
}
function normalizePilgrim(raw){
  if(!record(raw))return null;
  const name=cleanPilgrimName(raw.name);
  if(!name)return null;
  return {gender:raw.gender==='female'?'female':'male',name,written:raw.written===true};
}
function grantStarterScripture(state){
  const id=starterScriptureId(state.pilgrim?.gender);
  if(!id)return null;
  claimScriptureChapter(state,id);
  // Matthew 24 can already be in an older archive. Track the gift separately
  // so an empty selection made after receiving it stays empty.
  if(state.starterScripture===id)return null;
  state.starterScripture=id;
  if(!preferredScriptures(state).length)state.scripturePreference=[id];
  return id;
}
export function setPilgrim(state,{gender,name}){
  const pilgrim=normalizePilgrim({gender,name,written:state.pilgrim?.written===true});
  if(!pilgrim)return false;
  state.pilgrim=pilgrim;
  applyBuildHealth(state.run,pilgrim.gender);
  grantStarterScripture(state);
  return true;
}
// The name others use: '성도' until the name is written in the book of life.
export function pilgrimName(state){
  return state?.pilgrim?.written&&state.pilgrim.name?state.pilgrim.name:'성도';
}
export function newGame() {
  const state = {version: 2, difficulty:'normal', unlockedDifficulty:'normal', talents: 0, upgradeLevel: 0, promises: [], scriptureChapters: [],
    totalKills:0,bossKills:0,deaths:0,facilities:{},cycle:0, clears:normalizeClears(), covenant:[]};
  state.run = freshRun(state);
  applyStartingGrowth(state);
  normalizeChestKeys(state);
  normalizePost(state);
  return state;
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function seeded(seed) {
  let value=seed;
  return () => ((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
}

function unusedExit(map,room,dx,dz){
  if(room.id===0&&dz===1)return false;
  const at=gridPoint(map,room);
  return !room.neighbors.some(id=>{
    if(id===antipasId)return false;
    const other=map.rooms.find(q=>q.id===id);
    if(!other)return false;
    const p=gridPoint(map,other);
    return p.x===at.x+dx&&p.y===at.y-dz;
  });
}

function validAntipasPassage(map,passage){
  const host=map.rooms.find(room=>room.id===passage?.host&&room.id!==antipasId&&room.kind!=='boss');
  return !!host&&cardinalExits.some(([dx,dz])=>passage.dx===dx&&passage.dz===dz&&unusedExit(map,host,dx,dz));
}

function initializeAntipas(map){
  if(validAntipasPassage(map,map.antipas)){
    const {host,dx,dz}=map.antipas;
    map.antipas={host,dx,dz,discovered:map.rooms.some(room=>room.id===antipasId)};
    return;
  }
  const options=map.rooms.filter(room=>room.kind!=='boss').flatMap(room=>
    cardinalExits.filter(([dx,dz])=>unusedExit(map,room,dx,dz)).map(([dx,dz])=>({host:room.id,dx,dz,kind:room.kind})));
  const normal=options.filter(option=>option.kind==='normal');
  const choices=normal.length?normal:options;
  const seed=roomRandom(map.seed,'antipas memorial passage');
  const {host,dx,dz}=choices[Math.floor(seed()*choices.length)];
  map.antipas={host,dx,dz,discovered:false};
}

function retireAntipas(state){
  const map=state.run.map,passage=map?.antipas;
  if(!passage||!antipasComplete(state)||map.current===antipasId)return;
  const host=map.rooms.find(room=>room.id===passage.host);
  if(host)host.neighbors=host.neighbors.filter(id=>id!==antipasId);
  map.rooms=map.rooms.filter(room=>room.id!==antipasId);
  if(map.checkpoint===antipasId)map.checkpoint=host?.id??0;
  delete map.antipas;
}

function antipasPosition(map){
  const passage=map.antipas,host=gridPoint(map,map.rooms.find(q=>q.id===passage.host));
  // The side passage uses a short dotted spur rather than taking a campaign room's grid square.
  return {x:host.x+passage.dx*.46,y:host.y-passage.dz*.46};
}

export function antipasExit(map,from,to){
  const passage=map?.antipas;
  if(!passage?.discovered)return null;
  const {host,dx,dz}=passage;
  if(from===host&&to===antipasId)return {dx,dz};
  if(from===antipasId&&to===host)return {dx:-dx||0,dz:-dz||0};
  return null;
}

export function discoverAntipas(state){
  const run=state.run,map=run.map,passage=map?.antipas;
  if(run.church!=='pergamum'||run.phase!=='map'||antipasComplete(state)||!passage||passage.discovered||map.current!==passage.host)return null;
  const host=currentRoom(run);
  if(!host?.cleared)return null;
  const random=roomRandom(map.seed,'antipas memorial court');
  const room={id:antipasId,...antipasPosition(map),kind:'antipasTrial',cleared:false,neighbors:[host.id],
    layoutSeed:Math.floor(random()*0x100000000),shapeIndex:2,decorVariant:0};
  passage.discovered=true;
  host.neighbors.push(room.id);map.rooms.push(room);
  return room;
}

// The route, the exceptional detour and the floor editions use independent
// random streams. Discoveries never alter the unopened part of a journey.
function makeMap(rank,seed,church) {
  const random=seeded(seed);
  const {grid,graph,positions,spine,distance}=makeLayout(church,seed);
  const kinds=new Map([[0,'entry'],[15,'boss']]);
  for(const id of graph.get(0))kinds.set(id,'normal');
  const sealRoomId=spine[2+Math.floor(random()*2)];
  kinds.set(sealRoomId,'elite');
  if(rank>0)kinds.set(spine.at(-2),'mid');
  const pool=shuffle([...graph.keys()].filter(id=>!kinds.has(id)&&!spine.includes(id)),random);
  function place(kind,depth){
    const i=pool.findIndex(id=>distance.get(id)>=depth);
    kinds.set(pool.splice(i<0?0:i,1)[0],kind);
  }
  const roll=roomRandom(seed,'district detour')();
  const extra=detourAt(roll);
  if(extra)place(extra==='rareEvent'?'event':extra,3);
  // Trading and forging are ordinary services. Neither consumes a lucky draw.
  place('shop',2);place('workshop',2);
  const sideStory=!extra&&['ephesus','smyrna','thyatira'].includes(church)&&roll<.36;
  const layouts=roomRandom(seed,'floor editions'),usedShapes=new Set();
  const eventDeck=encounterIds.filter(id=>!encounterDetails(id).rare);
  const rareDeck=encounterIds.filter(id=>encounterDetails(id).rare);
  const eventRandom=roomRandom(seed,'special events');
  const rooms=[...graph.keys()].sort((a,b)=>a-b).map(id=>{
    const kind=kinds.get(id)||'normal';
    let event;
    if(kind==='event'){
      const deck=extra==='rareEvent'?rareDeck:eventDeck;
      event={id:deck[Math.floor(eventRandom()*deck.length)],status:'ready'};
    }else if(kind==='ordeal')event={id:ordealEncounterId,status:'ready'};
    return {
      id,...positions.get(id),kind,
      layoutEdition:['normal','elite','mid'].includes(kind)?chooseCourtEdition(church,id,layouts,usedShapes):0,
      omen:rollOmen(kind,random),
      layoutSeed:Math.floor(random()*0x100000000),
      ...(event?{event}:{}),
      cleared:id===0,neighbors:[...graph.get(id)]
    };
  });
  const byId=new Map(rooms.map(q=>[q.id,q]));
  for(const room of rooms){
    const adjacent=room.neighbors.map(id=>byId.get(id));
    const forms=[0,1,2,3,4,5].filter(shape=>adjacent.every(q=>q.shapeIndex!==shape));
    room.decorVariant=room.layoutSeed%4;
    room.shapeIndex=forms[Math.floor(random()*forms.length)];
    if(room.kind==='normal'){
      const siblings=adjacent.flatMap(q=>q.neighbors.map(id=>byId.get(id).doorReward));
      const rewards=shuffle(['shard','gold','potion','gear','oil','talent'],random);
      room.doorReward=rewards.find(r=>!siblings.includes(r))||rewards[0];
      if(!spine.includes(room.id)&&room.doorReward!=='gear'&&roomRandom(room.layoutSeed,'sealed cache')()<.07)room.hiddenCache=true;
    }
  }
  return {seed,grid,sideStory,rooms,sealRoomId,current:0,checkpoint:0,chestSpawnVersion};
}

export {churchBlessings};

const promotionChurches=3;
const readyForClass=run=>run.weapon==='sword'&&!run.swordPath&&run.clearedChurches.length>=promotionChurches;
export const awaitingPromotion=run=>run.phase==='reward'&&run.weapon==='sword'&&
  run.clearedChurches.length===promotionChurches-1&&CHURCH_IDS.includes(run.church)&&!run.clearedChurches.includes(run.church);

export function availableAreas(state) {
  const run = state.run;
  if (run.phase !== 'hub') return [];
  const churches = CHURCH_IDS.filter(id => !run.clearedChurches.includes(id));
  // Keep story destinations first. Even a fully blessed church can be replayed.
  const revisits = run.clearedChurches.filter(id => CHURCH_IDS.includes(id));
  if (churches.length) return [...churches,...revisits];
  const next = FINAL_IDS.find(id => !run.clearedFinals.includes(id));
  return next ? [next,...revisits] : revisits;
}

// Resource caps travel with the active church. Keep a ledger so loading or
// restoring a checkpoint can reconcile them without granting the bonuses again.
function setScriptureLoadout(state,ids,run=state.run){
  if(ids===undefined)delete run.scriptureLoadout;
  else run.scriptureLoadout=scriptureSelection(state,ids);
  const {maxHp,maxMana}=scriptureBonuses({...state,run});
  const health=maxHp-clampInt(run.scriptureHealth,0,1000);
  const mana=maxMana-clampInt(run.scriptureMana,0,1000);
  if(health){
    run.maxHp=Math.max(1,run.maxHp+health);
    if(run.hp>0)run.hp=Math.min(run.maxHp,Math.max(1,run.hp+health));
  }
  if(mana&&Number.isFinite(run.mana))run.mana=Math.max(0,run.mana+mana);
  if(maxHp)run.scriptureHealth=maxHp;else delete run.scriptureHealth;
  if(maxMana)run.scriptureMana=maxMana;else delete run.scriptureMana;
}

export function startChurch(state, church, random = Math.random, scriptureLoadout, lamp) {
  const run = state.run;
  if (!availableAreas(state).includes(church)) return false;
  const seed=Math.floor(random()*0x100000000)>>>0;
  if(lamp!==undefined&&!lightLamp(run,lamp))return false;
  firstDeparture(state);
  run.entryLoadout=JSON.parse(JSON.stringify(run));
  // A new map may reuse a room id. Its merchant must not reuse sold stock.
  // Loading the current map skips startChurch and keeps its original stock.
  run.gearVendors={};
  run.church=church;
  run.map=makeMap(run.clearedChurches.length,seed===run.lastChurchSeed?(seed+1)>>>0:seed,church);
  if(church==='pergamum'&&!antipasComplete(state))initializeAntipas(run.map);
  run.phase = 'map';
  setScriptureLoadout(state,scriptureLoadout===undefined?preferredScriptures(state):scriptureLoadout);
  if(scriptureLoadout!==undefined)state.scripturePreference=[...run.scriptureLoadout];
  return true;
}

export function abandonChurch(state){
  const run=state.run;
  if(!run.map||!run.entryLoadout||!['map','combat','reward'].includes(run.phase))return false;
  recordRetreat(state);
  refundChurchChestKeys(state);
  state.run={...run.entryLoadout,mounted:false,celestialSaddle:ownsSaddle(run.entryLoadout),lastChurchSeed:run.map.seed,church:null,map:null,phase:'hub',visitingVillage:false};
  // Hope is once per journey, even when restoring a pre-revival loadout.
  if(run.reviveUsed)state.run.reviveUsed=true;
  setScriptureLoadout(state);
  return true;
}

function currentRoom(run) {
  return run.map?.rooms.find(room => room.id === run.map.current);
}

export function bossSealStatus(state) {
  const map=state.run.map;
  const room=map?.rooms.find(item=>item.id===map.sealRoomId);
  return {roomId:room?.id,locked:!!room&&!room.cleared,left:room&&!room.cleared?1:0};
}

export function availableRooms(state) {
  const run = state.run;
  const current = currentRoom(run);
  if (!current || run.phase !== 'map') return [];
  const {locked}=bossSealStatus(state);
  const complete=antipasComplete(state);
  return run.map.rooms.filter(room => current.neighbors.includes(room.id)&&(!locked||room.kind!=='boss')&&(!complete||room.id!==antipasId));
}

export function clearedTravel(state,id){
  const run=state.run,m=run.map;
  if(run.phase!=='map'||!m||m.current===id)return false;
  if(antipasComplete(state)&&(id===antipasId||m.current===antipasId&&id!==m.antipas?.host))return false;
  const byId=new Map(m.rooms.filter(q=>q.cleared&&q.event?.status!=='active').map(q=>[q.id,q]));
  if(!byId.has(id)||!byId.has(m.current))return false;
  const seen=new Set([m.current]);
  for(const at of seen){
    if(at===id){m.current=m.checkpoint=id;retireAntipas(state);return true}
    for(const next of byId.get(at).neighbors)if(byId.has(next))seen.add(next);
  }
  return false;
}
export function eventOptions(state) {
  const run=state.run,room=currentRoom(run);
  return run.phase==='map' ? encounterOptions(run,room?.event,room?.layoutSeed??run.map?.seed) : null;
}

function availableWaterworks(run){
  if(run.phase!=='map')return null;
  const room=currentRoom(run);
  return room?.kind==='waterworks'&&room.offeringAvailable===true?room:null;
}

export function turnWaterworksRoom(state,index){
  const run=state.run,room=availableWaterworks(run);
  if(!room)return null;
  const next=turnWaterworks(waterworksProgress(room,room.layoutSeed??run.map.seed),index);
  if(next)room.waterworksTurns=next.turns;
  return next;
}

export function claimWaterworksRoom(state,choice){
  const run=state.run,room=availableWaterworks(run);
  const reward=waterworksReward(run.maxHp,choice);
  if(!room||!reward||!waterworksProgress(room,room.layoutSeed??run.map.seed).complete)return null;
  const before=run.hp;
  run.hp=Math.min(run.maxHp,before+reward.heal);
  for(let i=0;i<reward.potions;i++)grantPotion(run,'heal');
  for(let i=0;i<reward.wards;i++)grantPotion(run,'ward');
  if(reward.dust)run.goldDust=(run.goldDust||0)+reward.dust;
  room.offeringAvailable=false;
  delete room.waterworksTurns;
  return {...reward,heal:run.hp-before};
}

export function resolveEvent(state,choice) {
  const run=state.run;
  if(run.phase!=='map')return null;
  const room=currentRoom(run),result=chooseEncounter(run,room?.event,choice,room?.layoutSeed??run.map?.seed);
  if(!result)return null;
  if(result.gear){
    const gear=typeof result.gear==='string'?{quality:result.gear}:result.gear;
    result.item=grantEventGear(state,room,gear.quality,gear);
  }
  if(result.relicDraw){
    if(!Array.isArray(run.items))run.items=[];
    const relic=drawRelic(run.items,roomRandom(room.layoutSeed,'archive relic'));
    if(relic){run.items.push(relic);result.message+=' '+relics[relic][0]+' 획득'}
    else{run.gold=(run.gold||0)+40;result.message+=' 40 골드 획득'}
  }
  return result;
}

export function visitRoom(state, id) {
  const run = state.run;
  const next = availableRooms(state).find(room => room.id === id);
  if (!next) return false;
  run.map.current = id;
  next.visited = true;
  recordVisit(state,next);
  if(run.map.routeService===next.kind)delete run.map.routeService;
  retireAntipas(state);
  if (!next.cleared && combatKinds.has(next.kind)) {
    // Keep the same enemy keys if an older save had already started the first fight.
    const fought=next.maxHit>0||next.shardClaims?.length||next.fieldLootClaims?.some(key=>!key.startsWith('prop:'));
    if(next.kind==='normal'&&state.difficulty==='normal'&&!run.battleWins&&!run.clearedChurches.length&&!fought)
      next.openingDrill=true;
    run.phase = 'combat';
    return true;
  }
  if (!next.cleared) {
    if (rareId(next.kind)||['rest','treasure','shop','workshop','waterworks'].includes(next.kind)) next.offeringAvailable = true;
    next.cleared = true;
  }
  run.map.checkpoint = id;
  return true;
}

export function clearRoom(state, remainingHp, outcome) {
  const run = state.run;
  if (run.phase !== 'combat' || !Number.isFinite(remainingHp) || remainingHp <= 0) return false;
  const room = currentRoom(run);
  if (room.kind==='antipasTrial'&&outcome?.rescuedGroups!==antipasEvacuationGoal) return false;
  const heal = (state.promises.includes('manna') ? Math.ceil(run.maxHp*.20) : 0) + scriptureBonuses(state).roomHeal;
  run.hp = Math.min(run.maxHp, Math.ceil(remainingHp) + heal);
  const ember=settleTrial(run,room,outcome?.lampTrial===true);
  if(ember)room.emberReceipt=ember;
  if(room.kind==='boss'&&!room.cleared)state.bossKills=(state.bossKills||0)+1;
  room.cleared = true;
  run.map.checkpoint = room.id;
  run.battleWins++;
  recordVictory(state,room);
  delete run.villagePrayer;
  if (room.event?.status==='active') {
    const battle=encounterBattle(room.event);
    room.eventResult=awardAmbush(run,room);
    const gear=battle?.gear;
    if(gear)grantEventGear(state,room,gear.quality,{...gear,defer:true});
    if (!room.growthClaimed) {
      grantRoomGrowth(state,{...room,kind:battle?.growthKind||'elite'});
      room.growthClaimed=true;
    }
  } else grantRoomGrowth(state,room);
  if(room.doorReward==='oil'){
    // Anointing oil deepens a card the pilgrim already trained.
    const path=deepenTraining(run,room.layoutSeed||0);
    if(path)room.oiledPath=path;
    else grantPotion(run,'ward');
  }
  if(room.doorReward==='talent')run.talentCache=(run.talentCache||0)+2;
  if(room.doorReward==='potion')grantPotion(run,roomPotion(room));
  if(room.doorReward==='gold')room.goldDrop=(room.goldDrop||0)+32;
  if(room.kind==='antipasTrial'){
    awardAntipasVictory(state,room);
    awardScriptureMilestones(state);
  }
  recordHuntClear(state,room);
  grantCombatChestKeys(state,room);
  if (['elite', 'mid', 'boss'].includes(room.kind)) run.wings = true;
  run.phase = room.kind === 'boss' ? 'reward' : 'map';
  return true;
}

const misses=(state,id)=>clampInt(state.blessingMisses?.[id],0,3);

// Only the seven churches have collectible blessings. A collected id is
// permanent within its save slot, even across new pilgrimages.
export function remainingBlessings(state,id){
  if(!CHURCH_IDS.includes(id))return [];
  return PROMISES[id].filter(gift=>!state.promises.includes(gift.id));
}

export function blessingChance(state,id){
  if(!remainingBlessings(state,id).length)return 0;
  return 45+15*misses(state,id);
}

export function rewardOptions(state) {
  const {phase,church,map}=state.run;
  if(phase!=='reward'||!map)return [];
  if(FINAL_IDS.includes(church))return PROMISES[church];
  // The same boss always yields the same result, including after a reload.
  const random=roomRandom(map.seed,'church blessing');
  if(random()*100>=blessingChance(state,church))return [];
  const pool=remainingBlessings(state,church);
  return [pool[Math.floor(random()*pool.length)]];
}

// A null id seals the sanctuary only when no blessing dropped.
export function claimPromise(state, id) {
  const run=state.run;
  if(run.phase!=='reward'||!run.map||!Object.hasOwn(CAMPAIGN,run.church))return false;
  const [drop]=rewardOptions(state);
  if(id!==(drop?.id??null))return false;
  if(CHURCH_IDS.includes(run.church)){
    state.blessingMisses??={};
    state.blessingMisses[run.church]=drop||!blessingChance(state,run.church)?0:Math.min(3,misses(state,run.church)+1);
  }
  if (drop&&!state.promises.includes(id)) {
    state.promises.push(id);
    const hp = hpGifts[id] || 0;
    run.hp += hp;
    run.maxHp += hp;
    run.attackBonus += powerGifts[id] || 0;
  }
  state.extracted=[...new Set([...(state.extracted||[]),...(run.extracted||[])])];
  delete run.entryLoadout;
  rememberFinds(state);
  const area = run.church;
  const isChurch = CHURCH_IDS.includes(area);
  const firstClear=isChurch&&!run.clearedChurches.includes(area);
  if(isChurch)state.postbag.church=true;
  if(firstClear)state.letters=(state.letters||0)+1;
  if(area==='inner'&&state.pilgrim&&!state.pilgrim.written){state.pilgrim.written=true;run.nameRevealPending=true;}
  if(firstClear)run.clearedChurches.push(area);
  run.villageSupplies=firstClear?deliverSupplies(state):[];
  if(!isChurch)run.clearedFinals.push(area);
  if(firstClear && run.clearedChurches.length===promotionChurches)run.thirdBellPending=true;
  setScriptureLoadout(state);
  run.church = null;
  run.map = null;
  delete run.mountTime;
  run.visitingVillage = false;
  if(isChurch)awardScriptureMilestones(state);
  if (area === 'spirit') {
    run.phase = 'complete';
    run.ending = state.difficulty === 'truth' ? 'true' : 'standard';
    run.endingSeen = false;
    // Later cycles pay more talents for the harder road.
    bankJourney(state,Math.round((journeyMerit(run)+10)*(1+.15*clampInt(state.cycle,0,20))));
    run.cycleAdvance=recordCycleClear(state);
  } else {
    run.phase = isChurch && readyForClass(run) ? 'class' : 'hub';
  }
  return true;
}

export function chooseClass(state, weapon) {
  const run = state.run;
  if (run.phase !== 'class' || !readyForClass(run) || !promotionWeapons.includes(weapon)) return false;
  ensureGear(state);
  state.talents+=promotionTalents(run);
  promoteSwordTraining(run,weapon);
  run.weapon = weapon;
  run.awaitingSecret=true;
  ensureGear(state);
  run.artUnlocks={first:true,second:true};
  normalizeTechniques(run);
  normalizeTechniqueForms(run);
  run.evolved = false;
  run.phase = 'hub';
  return true;
}

export function canEvolve({run,promises}){
  const village=run.phase==='hub'&&!run.map||run.phase==='map'&&run.visitingVillage===true;
  return village&&run.hp>0&&!run.evolved&&Object.hasOwn(EVOLUTION,run.weapon)&&promises.includes(EVOLUTION[run.weapon]);
}

export function evolveAtAltar(state){
  if(!canEvolve(state))return false;
  const {run}=state;
  run.evolved=true;
  // Returning to the village mid-church must survive a later retreat.
  if(run.entryLoadout?.weapon===run.weapon)run.entryLoadout.evolved=true;
  return true;
}

export function selectDifficulty(state, id) {
  const index = DIFFICULTIES.indexOf(id);
  if (index < 0 || index > DIFFICULTIES.indexOf(state.unlockedDifficulty)) return false;
  const run = state.run;
  if (['complete','defeat'].includes(run.phase)) {
    state.difficulty = id;
    return newRun(state);
  }
  if (run.phase !== 'hub' || run.clearedChurches.length || run.battleWins) return false;
  state.difficulty = id;
  return true;
}

export function nextDifficulty(state) {
  const index = DIFFICULTIES.indexOf(state.difficulty);
  return state.run.phase === 'complete' && index < 2 && selectDifficulty(state,DIFFICULTIES[index+1]);
}

export function die(state) {
  const run = state.run;
  if (!['combat','map','reward'].includes(run.phase)) return 0;
  state.deaths=(state.deaths||0)+1;
  run.hp = 0;
  setScriptureLoadout(state);
  bankJourney(state,journeyMerit(run));
  run.phase = 'defeat';
  return run.earnedTalents;
}

// A finished journey leaves a card: the build that walked it and how far it went.
export function runRecord(run,outcome=run.phase){
  const inventory=Array.isArray(run.inventory)?run.inventory:[],equipment=record(run.equipment)?run.equipment:{};
  const worn=inventory.filter(item=>item&&equipment[item.slot]===item.id);
  return {
    outcome:outcome==='complete'?'complete':'rest',weapon:run.weapon,level:clampInt(run.level,1,999),
    churches:Array.isArray(run.clearedChurches)?run.clearedChurches.length:0,
    finals:Array.isArray(run.clearedFinals)?run.clearedFinals.length:0,
    kills:clampInt(run.kills,0,1e7),rooms:clampInt(run.battleWins,0,1e7),
    gear:worn.map(item=>({slot:item.slot,name:String(item.name).slice(0,40),rar:item.rar,level:clampInt(item.level,0,9),
      legend:typeof item.legend==='string'?item.legend:undefined,imprint:typeof item.imprint==='string'?item.imprint:undefined})).slice(0,6),
    relics:Array.isArray(run.items)?run.items.filter(id=>typeof id==='string').slice(0,12):[],
    tribulation:clampInt(run.tribulation,0,99),at:Date.now()
  };
}
export function newRun(state) {
  if (!['complete', 'defeat'].includes(state.run.phase)) return false;
  state.runRecords=[runRecord(state.run),...(Array.isArray(state.runRecords)?state.runRecords:[])].slice(0,6);
  if(state.run.phase==='complete')renewChestKeyMilestones(state);
  state.run = freshRun(state);
  applyStartingGrowth(state);
  restoreEngravings(state);
  return true;
}

export function upgradeCost(state) {
  return 3 + 2 * state.upgradeLevel;
}

export function upgrade(state) {
  const cost = upgradeCost(state);
  if (!['hub','defeat','complete'].includes(state.run.phase) || state.talents < cost) return false;
  state.talents -= cost;
  state.upgradeLevel++;
  state.run.maxHp += 12;
  if (state.run.hp > 0) state.run.hp += 12;
  state.run.attackBonus += 2;
  return true;
}

// Saved games can contain an interrupted fight from an older client. Restore the last safe room.
function validMap(map,church) {
  if (!record(map) || !Array.isArray(map.rooms) || map.rooms.length < 2 || map.rooms.length > antipasId+1 || !validGrid(map)) return false;
  const cells = new Set();
  for (const room of map.rooms) {
    if (!record(room) || !Number.isInteger(room.id) || room.id < 0 || room.id > antipasId || cells.has(room.id)
       || !validKinds.has(room.kind) || !Array.isArray(room.neighbors)) return false;
    if((room.id===antipasId)!==(room.kind==='antipasTrial'))return false;
    cells.add(room.id);
  }
  if(cells.has(antipasId)){
    const secret=map.rooms.find(room=>room.id===antipasId),passage=map.antipas;
    if(church!=='pergamum'||passage?.discovered!==true||!validAntipasPassage(map,passage)||
      secret.neighbors.length!==1||secret.neighbors[0]!==passage.host)return false;
  }
  if (!cells.has(0) || !cells.has(15) || !cells.has(map.current) || !cells.has(map.checkpoint ?? 0)) return false;
  if (!map.rooms.some(q=>q.id===0&&q.kind==='entry') || !map.rooms.some(q=>q.id===15&&q.kind==='boss')) return false;
  const byId = new Map(map.rooms.map(q=>[q.id,q]));
  const seen = new Set([0]), queue = [0];
  for (const id of queue) {
    for (const n of byId.get(id).neighbors) {
      if (!cells.has(n)||!byId.get(n).neighbors.includes(id))return false;
      const a=gridPoint(map,byId.get(id)),b=gridPoint(map,byId.get(n));
      if(!antipasExit(map,id,n)&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1)return false;
      if (!seen.has(n)) {seen.add(n); queue.push(n);}
    }
  }
  return seen.size===cells.size;
}

function normalizeSecret(run){
  const unlocked=artUnlocked(run,0);
  if(!unlocked||!currentSecret(run))delete run.secret;
  if(!unlocked||run.secret||run.awaitingSecret!==true)delete run.awaitingSecret;
}

export function normalizeState(raw) {
  if (!record(raw) || ![1,2].includes(raw.version) || !record(raw.run) || !Array.isArray(raw.promises)
     || !Array.isArray(raw.run.clearedChurches) || !validPhases.has(raw.run.phase)
     || !Number.isFinite(raw.run.hp) || !Number.isFinite(raw.run.maxHp) || raw.run.maxHp<=0) return null;
  const state = {...raw};
  state.version=2;
  state.pilgrim=normalizePilgrim(raw.pilgrim);
  state.talents=clampInt(state.talents,0,1e8);
  state.upgradeLevel=clampInt(state.upgradeLevel,0,1000);
  state.promises=[...new Set(raw.promises.filter(id=>allGifts.has(id)))];
  state.blessingMisses=Object.fromEntries(CHURCH_IDS.filter(id=>misses(raw,id)).map(id=>[id,misses(raw,id)]));
  state.scriptureChapters=scriptureChapterIds(raw.scriptureChapters);
  state.scripturePreference=preferredScriptures(state);
  const grantedStarter=grantStarterScripture(state);
  state.readLetters=[...new Set((Array.isArray(raw.readLetters)?raw.readLetters:[]).filter(id=>CHURCH_IDS.includes(id)))];
  state.bossIntroductions=[...new Set((Array.isArray(raw.bossIntroductions)?raw.bossIntroductions:[]).filter(id=>Object.hasOwn(CAMPAIGN,id)))];
  const trophyIds=new Set(trophyCatalog({}).map(entry=>entry.id));
  state.trophies=Array.isArray(raw.trophies)?[...new Set(raw.trophies.filter(id=>trophyIds.has(id)))]:[];
  state.trophyPity=Object.fromEntries(Object.entries(record(raw.trophyPity)?raw.trophyPity:{})
    .filter(([id])=>trophyIds.has(id)).map(([id,n])=>[id,clampInt(n,0,50)]));
  state.runRecords=Array.isArray(raw.runRecords)?raw.runRecords.filter(entry=>record(entry)&&typeof entry.weapon==='string').slice(0,6):[];
  state.difficulty=DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : 'normal';
  state.unlockedDifficulty=DIFFICULTIES[Math.max(0,DIFFICULTIES.indexOf(state.difficulty),DIFFICULTIES.indexOf(raw.unlockedDifficulty))];
  state.clears=normalizeClears(raw.clears);
  state.cycle=clampInt(raw.cycle,0,9999);
  if(!Array.isArray(raw.covenant))state.covenant=[];
  const old=raw.run, run=state.run={...freshRun(state),...old};
  normalizeOil(run,old);
  // Existing journeys already had access to both arts.
  if(!record(old.artUnlocks))delete run.artUnlocks;
  run.clearedChurches=[...new Set(old.clearedChurches.filter(id=>CHURCH_IDS.includes(id)))];
  const late=new Set([...(Array.isArray(old.clearedFinals)?old.clearedFinals:[]),...old.clearedChurches]);
  run.clearedFinals=[];
  if (run.clearedChurches.length===7) {
    for (const id of FINAL_IDS) {
      if (!late.has(id)) break;
      run.clearedFinals.push(id);
    }
  }
  run.weapon=Object.hasOwn(weaponLabels,old.weapon)?old.weapon:'sword';
  // A swordsman who already chose to stay in an earlier release keeps that choice.
  run.swordPath=run.weapon==='sword'&&old.swordPath===true&&run.clearedChurches.length>=promotionChurches;
  migrateSkillRework(run,old);
  normalizeSecret(run);
  normalizeTechniqueTraining(run);
  normalizeTechniques(run);
  normalizeTechniqueForms(run);
  // Keep already transformed heroes, including saves from before the altar.
  run.evolved=old.evolved===true&&state.promises.includes(EVOLUTION[run.weapon]);
  run.secondLifeUsed=old.secondLifeUsed===true;
  run.mounted=false;
  run.celestialSaddle=ownsSaddle(old);
  // A combat reload returns to the checkpoint. Do not replay the full
  // transformation that was saved on the first press.
  if(old.mountTime>0&&Number.isFinite(old.mountTime)&&run.celestialSaddle){
    run.mountCharge=0;
    if(old.phase==='map'&&old.map&&!old.visitingVillage)
      run.mountTime=Math.min(old.mountTime,rideSeconds(trainingRank(run,'saddle')));
    else delete run.mountTime;
  }else delete run.mountTime;
  run.maxHp=clampInt(old.maxHp,1,1e6);
  run.hp=clampInt(old.hp,run.phase==='defeat'?0:1,run.maxHp);
  run.attackBonus=clampInt(run.attackBonus,0,1e6);
  run.battleWins=clampInt(run.battleWins,0,1e7);
  // Older saves may be waiting at the former two-church choice. Keep the
  // original sword build until the third church, and honour completed choices.
  if (run.phase==='complete' && !run.clearedFinals.includes('spirit')) {
    run.phase='hub';
    run.ending=null;run.endingSeen=false;
  }
  if(run.phase==='class'||run.phase==='hub')run.phase=readyForClass(run)?'class':'hub';
  if (['map','reward','combat'].includes(run.phase)) {
    if (!Object.hasOwn(CAMPAIGN,run.church) || !validMap(run.map,run.church)) return null;
    const savedLoadout=scriptureSelection(state,Array.isArray(old.scriptureLoadout)?old.scriptureLoadout:raw.scriptureChapters);
    setScriptureLoadout(state,grantedStarter&&!savedLoadout.length?[grantedStarter]:savedLoadout);
    run.map={...run.map,checkpoint:run.map.checkpoint??0,rooms:run.map.rooms.map(q=>{
      const at=q.id===antipasId?antipasPosition(run.map):gridPoint(run.map,q);
      const room={...q,...at};
      if(![0,1,2].includes(room.layoutEdition))delete room.layoutEdition;
      if(rareId(room.kind)){
        room.offeringAvailable=room.cleared===true&&room.offeringAvailable===true;
        const n=room.kind==='observatory'?3:room.kind==='echoHall'?4:0;
        if(!n||!room.offeringAvailable||!Array.isArray(room.tones)||room.tones.length!==n||
          !room.tones.every(v=>Number.isInteger(v)&&v>=0&&v<7-n))delete room.tones;
      }
      if(q.visited!==true)delete room.visited;
      if (!Number.isSafeInteger(room.layoutSeed) || room.layoutSeed<0 || room.layoutSeed>0xffffffff) delete room.layoutSeed;
      sanitizeFieldLoot(room);
      if (room.kind==='event'||room.kind==='ordeal') {
        const id=room.kind==='ordeal'?ordealEncounterId:encounterIds.includes(q.event?.id)?q.event.id:'lamp';
        const committed=committedEncounterChoice(id,q.event?.committed);
        room.event={id,status:q.event?.status==='spent'?'spent':'ready',...(committed?{committed}:{})};
      } else delete room.event;
      if(room.kind==='waterworks'&&q.offeringAvailable===true&&q.cleared&&q.waterworksTurns!==undefined){
        const turns=normalizeWaterworksTurns(q.waterworksTurns);
        if(turns)room.waterworksTurns=turns;
        else delete room.waterworksTurns;
      }else delete room.waterworksTurns;
      return room;
    })};
    if(run.church==='pergamum'){
      if(!antipasComplete(state))initializeAntipas(run.map);
    }else delete run.map.antipas;
    sanitizeHunt(run.map);
    if (!run.map.rooms.some(q=>q.id===run.map.sealRoomId&&q.kind==='elite')) delete run.map.sealRoomId;
    if (run.phase==='combat') {run.map.current=run.map.checkpoint;run.phase='map';}
    retireAntipas(state);
    // Previous versions could pin an unvisited or now exhausted facility.
    if(!pathToService(run.map,run.map.routeService))delete run.map.routeService;
    if (run.phase==='reward' && !run.map.rooms.some(q=>q.id===run.map.current&&q.kind==='boss'&&q.cleared)) return null;
    run.visitingVillage=old.phase==='map'&&old.visitingVillage===true&&run.map.current===run.map.checkpoint&&currentRoom(run)?.cleared===true;
    // Old saves have no entry inventory. Protect what was already saved on migration.
    if(!record(run.entryLoadout)){
      run.entryLoadout=JSON.parse(JSON.stringify({...run,entryLoadout:undefined,map:null,church:null,phase:'hub'}));
    }else run.entryLoadout={...run.entryLoadout,celestialSaddle:ownsSaddle(run.entryLoadout)};
  } else {run.church=null;run.map=null;delete run.entryLoadout;setScriptureLoadout(state);}
  run.pilgrimBuild=old.pilgrimBuild;
  applyBuildHealth(run,state.pilgrim?.gender);
  if(run.entryLoadout){
    normalizeOil(run.entryLoadout);
    run.entryLoadout.evolved=run.evolved&&run.entryLoadout.weapon===run.weapon;
    run.entryLoadout.secondLifeUsed=run.secondLifeUsed;
    setScriptureLoadout(state,undefined,run.entryLoadout);
    migrateSkillRework(run.entryLoadout);
    normalizeSecret(run.entryLoadout);
    normalizeTechniqueTraining(run.entryLoadout);
    normalizeTechniques(run.entryLoadout);
    normalizeTechniqueForms(run.entryLoadout);
    run.entryLoadout.pilgrimBuild=old.entryLoadout?.pilgrimBuild;
    applyBuildHealth(run.entryLoadout,state.pilgrim?.gender);
  }
  restoreTrophyCollection(state);
  normalizeChestKeys(state);
  awardScriptureMilestones(state);
  normalizePost(state);
  normalizeLamp(run);
  if(run.entryLoadout){
    run.entryLoadout.lamp=run.lamp;
    normalizeLamp(run.entryLoadout);
  }
  normalizeLegacy(state);
  normalizeHonors(state);
  state.training=trainingFor(state);
  if(!record(old.legacyStart))run.legacyStart={kills:state.totalKills,bosses:state.bossKills,deaths:state.deaths};
  const prophecies=normalizeProphecies(raw.prophecies,normalizeState);
  if(prophecies.length)state.prophecies=prophecies;
  else delete state.prophecies;
  return state;
}

export function saveSlot(slot, state) {
  const key = slotKeys.get(slot);
  if (!key) return false;
  // Serialize a checkpoint, never a fight without its actors and timers.
  let saved=state;
  if (state.run.phase === 'combat') {
    const run=JSON.parse(JSON.stringify(state.run));
    const room=currentRoom(run);
    if (room.event?.status==='active') room.event.status='ready';
    run.map.current=run.map.checkpoint;
    run.phase='map';
    saved={...state,run};
  }
  const json = JSON.stringify(saved);
  sessionSlots.set(key, json);
  try {
    globalThis.localStorage.setItem(key, json);
    sessionSlots.delete(key);
    return true;
  } catch {
    return false;
  }
}

export function loadSlot(slot) {
  const key = slotKeys.get(slot);
  if (!key) return null;
  let json = sessionSlots.get(key);
  try {
    json ??= globalThis.localStorage.getItem(key);
  } catch {
    // Storage may be disabled. Use the current tab's checkpoint if available.
  }
  try {
    const state = JSON.parse(json ?? 'null');
    return normalizeState(state);
  } catch {
    return null;
  }
}

export function deleteSlot(slot) {
  const key = slotKeys.get(slot);
  if (!key) return false;
  try {
    const store = globalThis.localStorage;
    // Remember this deletion so a save from an older release cannot return.
    store.setItem(key + '.deleted', '1');
    store.removeItem('wao_slot' + slot);
    store.removeItem(key);
    sessionSlots.delete(key);
    return true;
  } catch {
    return false;
  }
}
