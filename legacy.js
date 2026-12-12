import {newGame, loadSlot, normalizeState} from './journey.js';
import {CHURCH_IDS, FINAL_IDS, EVOLUTION, PROMISES} from './campaign.js';
import {relics} from './treasures.js';

const slots = [1, 2, 3];
const key = n => 'wao.pilgrimage.slot.' + n;
const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const count = (x, limit = Number.MAX_SAFE_INTEGER) => Number.isFinite(x) ? Math.min(limit, Math.max(0, Math.floor(x))) : 0;
const diff = ['normal', 'hard', 'truth'];
const weapons = {base:'sword', red:'greatsword', white:'bow', black:'scales', pale:'wand'};
const gifts = {tree:'fruit', whitestone:'white_stone', ironrod:'iron_rod', star:'morning_star', lifebook:'life_book', robe:'white_robe', godseal:'seal', newman:'new_person', exodus:'fall_of_babylon'};
const roomKinds = {start:'entry', fight:'normal', elite:'elite', shrine:'elite', mini:'mid', boss:'boss', spring:'rest', shop:'shop', forge:'workshop', vault:'treasure'};
const stages = new Set([...CHURCH_IDS, ...FINAL_IDS]);
const stageId = id => id === 'heaven' ? 'spirit' : id;
const invalid = () => new Error('백업 형식이나 기록 내용이 올바르지 않습니다. 기존 기록을 유지합니다.');

function readOldMap(old) {
  const L = old.lat;
  if (!L || L.stage !== old.at?.stage || !Array.isArray(L.T) ||
      L.T.length !== 4 || !L.T.every(row => Array.isArray(row) && row.length === 4 && row.every(k => Object.hasOwn(roomKinds,k)))) return null;
  const completed = new Set(L.done || []);
  const rooms = [];
  for (let x=0;x<4;x++) for (let y=0;y<4;y++) {
    const id = x+4*y, kind=roomKinds[L.T[x][y]], cleared=id===0 || completed.has(x+','+y);
    const neighbors=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>a>=0&&a<4&&b>=0&&b<4).map(([a,b])=>a+b*4);
    rooms.push({id,x,y,kind,neighbors,cleared});
  }
  const [cx,cy] = Array.isArray(L.cur) ? L.cur : [0,0];
  const prev=rooms.filter(q=>q.cleared).sort((a,b)=>(Math.abs(a.x-cx)+Math.abs(a.y-cy))-(Math.abs(b.x-cx)+Math.abs(b.y-cy)))[0];
  return {rooms, current:prev.id,checkpoint:prev.id};
}

function upgradeMap(state, source) {
  const old = source.meta.up || {};
  const caps = {hp:5,atk:5,potion:2,gold:3,reroll:3,luck:3,wisdom:3,dash:1,hope:1};
  state.upgrades = Object.fromEntries(Object.entries(caps).map(([k,max])=>[k,count(old[k],max)]));
  return state.upgrades;
}

export function convertLegacySlot(source) {
  if (!isObject(source) || !isObject(source.meta) || !Object.hasOwn(source,'run') ||
      (source.run !== null && (!isObject(source.run) || !isObject(source.run.build) || !Array.isArray(source.run.cleared)))) throw invalid();
  const state = newGame(), run=state.run, meta=source.meta, old=source.run, b=old?.build || {};
  state.legacySource = source; // Original item rolls, codex, statistics and timestamp stay available in backups.
  state.talents = count(meta.talents);
  state.prologueRead = Boolean(meta.seenPrologue || old);
  const up = upgradeMap(state, source);
  const collected = [...(Array.isArray(b.promises)?b.promises:[]), ...Object.keys(meta.promiseGot || {}).filter(id=>meta.promiseGot[id]), ...Object.keys(meta.codex?.promises || {}).filter(id=>meta.codex.promises[id])];
  const known = new Set(Object.values(PROMISES).flat().map(p=>p.id));
  state.promises=[...new Set(collected.map(id=>gifts[id]||id).filter(id=>known.has(id)))];
  const lifeBonus={fruit:10,crown:15,white_robe:12,pillar:18,new_person:15};
  run.maxHp += (old ? up.hp*10 : 0) + state.promises.reduce((sum,id)=>sum+(lifeBonus[id]||0),0);
  run.hp = old ? Math.max(1,Math.min(run.maxHp,count(b.hp ?? run.maxHp))) : run.maxHp;
  run.attackBonus += (state.promises.includes('throne')?5:0) + (state.promises.includes('seal')?3:0);
  run.growthStarted = Boolean(old);
  const current=diff.includes(old?.diff) ? old.diff : diff.includes(meta.diff)?meta.diff:'normal';
  const maxIndex=Math.max(diff.indexOf(current),diff.indexOf(meta.canRaise),meta.clears?.hard?2:meta.clears?.normal?1:0);
  state.difficulty=current;
  state.unlockedDifficulty=diff[maxIndex];
  if (!old) return state;
  delete run.artUnlocks;
  const cleared=new Set(old.cleared.map(stageId));
  run.clearedChurches = [...cleared].filter(id=>CHURCH_IDS.includes(id));
  run.clearedFinals = FINAL_IDS.filter(id=>cleared.has(id));
  run.weapon = weapons[b.cls] || 'sword';
  run.wings = Boolean(b.dash);
  run.evolved = (b.evolved===true || old.evolved===true) && state.promises.includes(EVOLUTION[run.weapon]);
  run.gold=count(b.gold); run.potions=count(b.potions);
  run.level=Math.max(1,count(b.level)); run.xp=count(b.xp); run.rerolls=count(b.rerolls); run.reviveUsed=count(b.reviveUsed);
  run.battleWins=count(old.stats?.bosses)+count(old.lat?.done?.length);
  const map=readOldMap(old), stage=stageId(old.at?.stage);
  if (map && stages.has(stage) && !run.clearedChurches.includes(stage)) {
    run.map=map; run.church=stage; run.phase=map.rooms.find(q=>q.id===15)?.cleared?'reward':'map';
  } else if (run.weapon==='sword' && !old.classPicked && run.clearedChurches.length>=2) run.phase='class';
  const normalized=normalizeState(state);
  if(!normalized)throw invalid();
  return normalized;
}

function validatedSlot(source) {
  const r=source?.run;
  if (!isObject(source) || !isObject(r) || !Array.isArray(source.promises) ||
      !Number.isFinite(source.talents) || !Array.isArray(r.clearedChurches)) throw invalid();
  const knownRelic=id=>typeof id==='string'&&Object.hasOwn(relics,id);
  if ((r.items !== undefined && (!Array.isArray(r.items) || !r.items.every(knownRelic))) ||
      (r.graces !== undefined && (!Array.isArray(r.graces) || !r.graces.every(id=>typeof id==='string'))) ||
      (source.upgrades !== undefined && !isObject(source.upgrades)) ||
      (r.map?.rooms && (!Array.isArray(r.map.rooms) || r.map.rooms.some(q=>!isObject(q) || (q.relicDrop && !knownRelic(q.relicDrop)))))) throw invalid();
  const normalized=normalizeState(source);
  if (!normalized)throw invalid();
  return normalized;
}

function writeBatch(entries) {
  const before = new Map();
  try {
    for (const [k,value] of entries) {
      before.set(k,localStorage.getItem(k));
      localStorage.setItem(k,value);
    }
  } catch {
    for (const [k,old] of [...before].reverse()) {
      try {if (old===null) localStorage.removeItem(k); else localStorage.setItem(k,old);} catch {}
    }
    throw new Error('저장 공간을 사용할 수 없습니다. 백업 파일을 보관해 주세요.');
  }
}

export function migrateLegacySlots() {
  let migrated=0;
  for(const n of slots) {
    try {
      if(localStorage.getItem(key(n))!==null||localStorage.getItem(key(n)+'.deleted')==='1')continue;
      const old = JSON.parse(localStorage.getItem('wao_slot'+n) || 'null');
      if (!old) continue;
      writeBatch([[key(n),JSON.stringify(convertLegacySlot(old))]]);
      migrated++;
    }catch{/* Another slot can still be restored independently. */}
  }
  try {
    const last=Number(localStorage.getItem('wao_lastSlot'));
    if(!localStorage.getItem('wao-active') && slots.includes(last) && loadSlot(last)) localStorage.setItem('wao-active',String(last));
    const settings=JSON.parse(localStorage.getItem('wao_settings') || 'null');
    if(settings?.mute === true && localStorage.getItem('wao-sound')===null)localStorage.setItem('wao-sound','off');
  }catch{}
  return migrated;
}

export function exportBackup() {
  const records=Object.fromEntries(slots.map(n=>[n,loadSlot(n)]));
  let active=1,sound='on';
  try {active=Number(localStorage.getItem('wao-active'))||1;sound=localStorage.getItem('wao-sound')||'on';}catch{}
  return JSON.stringify({game:'WeAreOvercomers',v:2,slots:records,active,sound,at:Date.now()});
}

export function importBackup(text) {
  let j;
  try {j=JSON.parse(text);}catch{throw invalid();}
  const old=j?.game==='WeAreOvercome' && j.v===1;
  if((!old && !(j?.game==='WeAreOvercomers'&&j.v===2)) || !isObject(j.slots))throw invalid();
  const entries=[];
  for(const n of slots) {
    if(j.slots[n]==null)continue;
    const state=old?convertLegacySlot(j.slots[n]):validatedSlot(j.slots[n]);
    entries.push([key(n),JSON.stringify(state)]);
  }
  const num=entries.length;
  if(!num)throw new Error('백업에 복원할 기록이 없습니다.');
  if(slots.includes(j.active)&&j.slots[j.active])entries.push(['wao-active',String(j.active)]);
  if(['on','off'].includes(j.sound))entries.push(['wao-sound',j.sound]);
  else if(old && typeof j.settings?.mute==='boolean')entries.push(['wao-sound',j.settings.mute?'off':'on']);
  writeBatch(entries);
  return num;
}
