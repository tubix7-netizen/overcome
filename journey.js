import { CAMPAIGN, CHURCH_IDS, FINAL_IDS, DIFFICULTIES, EVOLUTION, PROMISES, weaponLabels } from './campaign.js';
import { applyStartingGrowth, grantRoomGrowth, rollOmen } from './growth.js';
export { PROMISES };

const hpGifts = {fruit:10,crown:15,white_robe:12,pillar:18,new_person:15};
const powerGifts = {seal:3,throne:5};
const allGifts = new Set(Object.values(PROMISES).flat().map(g => g.id));
const sumGifts = (promises, values) => promises.reduce((n,id) => n+(values[id] || 0),0);
const validPhases = new Set(['hub','map','combat','reward','class','complete','defeat']);
const validKinds = new Set(['entry','normal','elite','mid','rest','treasure','shop','workshop','boss']);
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const clampInt = (n, min, max, fallback=min) => Number.isFinite(n) ? Math.max(min,Math.min(max,Math.floor(n))) : fallback;

const combatKinds = new Set(['normal', 'elite', 'mid', 'boss']);
const slotKeys = new Map([1, 2, 3].map(n => [n, 'wao.pilgrimage.slot.' + n]));
const sessionSlots = new Map();

function freshRun(state) {
  const maxHp = 100 + 12 * state.upgradeLevel + sumGifts(state.promises,hpGifts);
  return {
    hp: maxHp, maxHp, attackBonus: 2 * state.upgradeLevel + sumGifts(state.promises,powerGifts),
    wings: false, weapon: 'sword', evolved: false,
    clearedChurches: [], clearedFinals: [], ending: null, church: null, map: null, phase: 'hub',
    battleWins: 0, earnedTalents: 0
  };
}

export function newGame() {
  const state = {version: 2, difficulty:'normal', unlockedDifficulty:'normal', talents: 0, upgradeLevel: 0, promises: []};
  state.run = freshRun(state);
  applyStartingGrowth(state);
  return state;
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function adjacent(id) {
  const x = id % 4;
  const y = Math.floor(id / 4);
  const result = [];
  if (x > 0) result.push(id - 1);
  if (x < 3) result.push(id + 1);
  if (y > 0) result.push(id - 4);
  if (y < 3) result.push(id + 4);
  return result;
}

function connected(cells) {
  const seen = new Set([0]);
  const queue = [0];
  for (let i = 0; i < queue.length; i++) {
    for (const id of adjacent(queue[i])) {
      if (cells.has(id) && !seen.has(id)) {
        seen.add(id);
        queue.push(id);
      }
    }
  }
  return seen.size === cells.size;
}

// x+y gives distance along the bottom-to-top diagonal of the pilgrimage map.
function makeMap(rank, random) {
  const cells = new Set(Array.from({length: 16}, (_, id) => id));
  const candidates = shuffle([...cells].filter(id => ![0, 1, 4, 15].includes(id)), random);
  const size = 11 + Math.floor(random() * 6);
  for (const id of candidates) {
    if (cells.size <= size) break;
    cells.delete(id);
    if (!connected(cells)) cells.add(id);
  }
  const pool = shuffle([...cells].filter(id => id !== 0 && id !== 15), random);
  const kinds = new Map([[0, 'entry'], [15, 'boss']]);
  function place(kind, condition) {
    const index = pool.findIndex(condition);
    const id = pool.splice(index < 0 ? 0 : index, 1)[0];
    kinds.set(id, kind);
  }
  const depth = id => id % 4 + Math.floor(id / 4);
  place('elite', id => depth(id) === 2);
  if (rank > 0) place('mid', id => depth(id) >= 3 && depth(id) <= 5);
  place('rest', id => depth(id) >= 3);
  place('treasure', id => depth(id) >= 2);
  place('shop', id => depth(id) >= 2);
  place('workshop', id => depth(id) >= 2);
  const rooms = [...cells].sort((a,b) => a-b).map(id => ({
    id, x: id % 4, y: Math.floor(id / 4), kind: kinds.get(id) || 'normal',
    omen: rollOmen(kinds.get(id) || 'normal',random),
    cleared: id === 0, neighbors: adjacent(id).filter(n => cells.has(n))
  }));
  return {rooms, current: 0, checkpoint: 0};
}

export function availableAreas(state) {
  const run = state.run;
  if (run.phase !== 'hub') return [];
  const churches = CHURCH_IDS.filter(id => !run.clearedChurches.includes(id));
  if (churches.length) return churches;
  const next = FINAL_IDS.find(id => !run.clearedFinals.includes(id));
  return next ? [next] : [];
}

export function startChurch(state, church, random = Math.random) {
  const run = state.run;
  if (!availableAreas(state).includes(church)) return false;
  run.church = church;
  run.map = makeMap(run.clearedChurches.length, random);
  run.phase = 'map';
  return true;
}

function currentRoom(run) {
  return run.map?.rooms.find(room => room.id === run.map.current);
}

export function availableRooms(state) {
  const run = state.run;
  const current = currentRoom(run);
  if (!current || run.phase !== 'map') return [];
  return run.map.rooms.filter(room => current.neighbors.includes(room.id));
}

export function visitRoom(state, id) {
  const run = state.run;
  const next = availableRooms(state).find(room => room.id === id);
  if (!next) return false;
  run.map.current = id;
  if (!next.cleared && combatKinds.has(next.kind)) {
    run.phase = 'combat';
    return true;
  }
  if (!next.cleared) {
    if (['rest','treasure','shop','workshop'].includes(next.kind)) next.offeringAvailable = true;
    next.cleared = true;
  }
  run.map.checkpoint = id;
  return true;
}

export function clearRoom(state, remainingHp) {
  const run = state.run;
  if (run.phase !== 'combat' || !Number.isFinite(remainingHp) || remainingHp <= 0) return false;
  const room = currentRoom(run);
  const heal = state.promises.includes('manna') ? 3 : 0;
  run.hp = Math.min(run.maxHp, Math.ceil(remainingHp) + heal);
  room.cleared = true;
  run.map.checkpoint = room.id;
  run.battleWins++;
  grantRoomGrowth(state,room);
  if (['elite', 'mid', 'boss'].includes(room.kind)) run.wings = true;
  run.phase = room.kind === 'boss' ? 'reward' : 'map';
  return true;
}

export function rewardOptions(state) {
  if (state.run.phase !== 'reward') return [];
  const options = PROMISES[state.run.church];
  const unclaimed = options.filter(option => !state.promises.includes(option.id));
  return unclaimed.length ? unclaimed : options;
}

export function claimPromise(state, id) {
  if (!rewardOptions(state).some(option => option.id === id)) return false;
  const run = state.run;
  if (!state.promises.includes(id)) {
    state.promises.push(id);
    const hp = hpGifts[id] || 0;
    run.hp += hp;
    run.maxHp += hp;
    run.attackBonus += powerGifts[id] || 0;
    run.evolved = state.promises.includes(EVOLUTION[run.weapon]);
  }
  const area = run.church;
  const isChurch = CHURCH_IDS.includes(area);
  (isChurch ? run.clearedChurches : run.clearedFinals).push(area);
  run.church = null;
  run.map = null;
  run.visitingVillage = false;
  if (area === 'spirit') {
    run.phase = 'complete';
    run.ending = state.difficulty === 'truth' ? 'true' : 'standard';
    run.endingSeen = false;
    run.earnedTalents = Math.max(1,run.battleWins + 10);
    state.talents += run.earnedTalents;
    const unlocked = Math.min(DIFFICULTIES.indexOf(state.difficulty)+1,2);
    state.unlockedDifficulty = DIFFICULTIES[Math.max(unlocked,DIFFICULTIES.indexOf(state.unlockedDifficulty))];
  } else {
    run.phase = isChurch && run.clearedChurches.length === 2 && run.weapon === 'sword' ? 'class' : 'hub';
  }
  return true;
}

export function chooseClass(state, weapon) {
  const run = state.run;
  if (run.phase !== 'class' || !Object.hasOwn(EVOLUTION, weapon)) return false;
  run.weapon = weapon;
  run.evolved = state.promises.includes(EVOLUTION[weapon]);
  run.phase = 'hub';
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
  if (run.phase !== 'combat') return 0;
  run.hp = 0;
  run.earnedTalents = Math.max(1, run.battleWins + 2 * run.clearedChurches.length);
  state.talents += run.earnedTalents;
  run.phase = 'defeat';
  return run.earnedTalents;
}

export function newRun(state) {
  if (!['complete', 'defeat'].includes(state.run.phase)) return false;
  state.run = freshRun(state);
  applyStartingGrowth(state);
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
function validMap(map) {
  if (!record(map) || !Array.isArray(map.rooms) || map.rooms.length < 2 || map.rooms.length > 16) return false;
  const cells = new Set();
  for (const room of map.rooms) {
    if (!record(room) || !Number.isInteger(room.id) || room.id < 0 || room.id >= 16 || cells.has(room.id)
       || !validKinds.has(room.kind) || !Array.isArray(room.neighbors)) return false;
    cells.add(room.id);
  }
  if (!cells.has(0) || !cells.has(15) || !cells.has(map.current) || !cells.has(map.checkpoint ?? 0)) return false;
  if (!map.rooms.some(q=>q.id===0&&q.kind==='entry') || !map.rooms.some(q=>q.id===15&&q.kind==='boss')) return false;
  const byId = new Map(map.rooms.map(q=>[q.id,q]));
  const seen = new Set([0]), queue = [0];
  for (const id of queue) {
    for (const n of byId.get(id).neighbors) {
      if (!cells.has(n) || !adjacent(id).includes(n) || !byId.get(n).neighbors.includes(id)) return false;
      if (!seen.has(n)) {seen.add(n); queue.push(n);}
    }
  }
  return seen.size===cells.size;
}

export function normalizeState(raw) {
  if (!record(raw) || ![1,2].includes(raw.version) || !record(raw.run) || !Array.isArray(raw.promises)
     || !Array.isArray(raw.run.clearedChurches) || !validPhases.has(raw.run.phase)
     || !Number.isFinite(raw.run.hp) || !Number.isFinite(raw.run.maxHp) || raw.run.maxHp<=0) return null;
  const state = {...raw};
  state.version=2;
  state.talents=clampInt(state.talents,0,1e8);
  state.upgradeLevel=clampInt(state.upgradeLevel,0,1000);
  state.promises=[...new Set(raw.promises.filter(id=>allGifts.has(id)))];
  state.difficulty=DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : 'normal';
  state.unlockedDifficulty=DIFFICULTIES[Math.max(DIFFICULTIES.indexOf(state.difficulty),DIFFICULTIES.indexOf(raw.unlockedDifficulty))];
  const old=raw.run, run=state.run={...freshRun(state),...old};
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
  run.evolved=state.promises.includes(EVOLUTION[run.weapon]);
  run.maxHp=clampInt(old.maxHp,1,1e6);
  run.hp=clampInt(old.hp,run.phase==='defeat'?0:1,run.maxHp);
  run.attackBonus=clampInt(run.attackBonus,0,1e6);
  run.battleWins=clampInt(run.battleWins,0,1e7);
  // The two-church preview ended after class selection. Carry that hero into the full campaign.
  if (run.phase==='complete' && !run.clearedFinals.includes('spirit')) {
    run.phase=run.clearedChurches.length>=2 && run.weapon==='sword'?'class':'hub';
    run.ending=null;run.endingSeen=false;
  }
  if (['map','reward','combat'].includes(run.phase)) {
    if (!Object.hasOwn(CAMPAIGN,run.church) || !validMap(run.map)) return null;
    run.map={...run.map,checkpoint:run.map.checkpoint??0,rooms:run.map.rooms.map(q=>({...q,x:q.id%4,y:Math.floor(q.id/4)}))};
    if (run.phase==='combat') {run.map.current=run.map.checkpoint;run.phase='map';}
    if (run.phase==='reward' && !run.map.rooms.some(q=>q.id===run.map.current&&q.kind==='boss'&&q.cleared)) return null;
  } else {run.church=null;run.map=null;}
  return state;
}

export function saveSlot(slot, state) {
  const key = slotKeys.get(slot);
  if (!key) return false;
  // Serialize a checkpoint, never a fight without its actors and timers.
  const saved = JSON.parse(JSON.stringify(state));
  if (saved.run.phase === 'combat') {
    saved.run.map.current = saved.run.map.checkpoint;
    saved.run.phase = 'map';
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
