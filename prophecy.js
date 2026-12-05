import {DIFFICULTIES} from './campaign.js';
import {potionCount} from './potions.js';

export const maxProphecies=6;
export const prophecyNameLimit=24;

const list=state=>Array.isArray(state?.prophecies)?state.prophecies:[];
const record=value=>value!=null&&typeof value==='object'&&!Array.isArray(value);
const validTime=value=>Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000;
const validId=value=>typeof value==='string'&&/^[a-z\d-]{1,40}$/i.test(value);
const currentRoom=run=>Array.isArray(run.map?.rooms)?run.map.rooms.find(q=>q?.id===run.map.current):null;
const cleanName=name=>[...String(name??'').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim()]
  .slice(0,prophecyNameLimit).join('');

export function canWriteProphecy(state){
  const run=state?.run;
  if(!run||!Number.isFinite(run.hp)||run.hp<=0)return false;
  if((run.phase==='hub'||run.phase==='complete')&&!run.map)return true;
  if(run.phase!=='map'||!run.map||run.map.current!==(run.map.checkpoint??0))return false;
  const room=currentRoom(run);
  return room?.cleared===true&&room.event?.status!=='active';
}

// Everything earned, spent, or changed during a journey belongs to its
// timeline. Keep the book, device guidance, and original import outside it.
function timeline(state){
  const {prophecies,firstGuidesSeen,villageBridgeReached,prologueRead,legacySource,...snapshot}=state;
  delete snapshot.__proto__;
  return snapshot;
}

export function prophecyResources(run,hp=run.hp){
  return {hp:Math.max(0,Math.ceil(hp||0)),heal:potionCount(run,'heal'),ward:potionCount(run,'ward'),
    gold:Math.max(0,Math.floor(run.gold||0))};
}

function details(entry){
  const {id,name,savedAt,snapshot}=entry,run=snapshot.run,room=currentRoom(run);
  return {id,name,savedAt,weapon:run.weapon,level:Math.max(1,Number(run.level)||1),phase:run.phase,
    difficulty:snapshot.difficulty,church:run.church||null,churches:run.clearedChurches.length,
    finals:run.clearedFinals?.length||0,roomKind:room?.kind||null,
    clearedRooms:run.map?.rooms.filter(room=>room.cleared).length||0,resources:prophecyResources(run)};
}

export function prophecyEntries(state){
  return list(state).map(details).sort((a,b)=>b.savedAt-a.savedAt);
}

function nextName(book){
  let number=1;
  while(book.some(entry=>entry.name==='순례 기록 '+number))number++;
  return '순례 기록 '+number;
}

export function writeProphecy(state,name='',now=Date.now()){
  const book=list(state);
  if(!canWriteProphecy(state)||book.length>=maxProphecies)return null;
  const savedAt=validTime(now)?now:Date.now();
  const prefix=savedAt.toString(36);
  let index=1;
  while(book.some(entry=>entry.id===prefix+'-'+index))index++;
  let snapshot;
  try{snapshot=JSON.parse(JSON.stringify(timeline(state)))}catch{return null;}
  const entry={id:prefix+'-'+index,name:cleanName(name)||nextName(book),savedAt,snapshot};
  state.prophecies=[entry,...book];
  return details(entry);
}

export function restoreProphecy(state,id){
  const book=list(state),entry=book.find(q=>q.id===id);
  if(!entry||!canWriteProphecy(entry.snapshot))return false;
  const snapshot=JSON.parse(JSON.stringify(timeline(entry.snapshot)));
  const opened=Math.max(1,...[state.unlockedDifficulty,snapshot.unlockedDifficulty,snapshot.difficulty].map(id=>DIFFICULTIES.indexOf(id)));
  const preferences={prophecies:book,unlockedDifficulty:DIFFICULTIES[opened]};
  for(const key of ['firstGuidesSeen','villageBridgeReached','prologueRead','legacySource'])if(Object.hasOwn(state,key))preferences[key]=state[key];
  for(const key of Object.keys(state))delete state[key];
  Object.assign(state,snapshot,preferences);
  return true;
}

export function deleteProphecy(state,id){
  const before=list(state),after=before.filter(entry=>entry.id!==id);
  if(after.length===before.length)return false;
  state.prophecies=after;
  return true;
}

// The ordinary slot reader validates maps and migrates old data. The input
// snapshot goes through it without the parent book, so depth is always one.
export function normalizeProphecies(value,normalize){
  if(!Array.isArray(value))return [];
  const book=[],ids=new Set();
  for(const entry of value){
    if(book.length>=maxProphecies)break;
    if(!record(entry)||!validId(entry.id)||ids.has(entry.id)||!validTime(entry.savedAt)||
      !record(entry.snapshot)||!canWriteProphecy(entry.snapshot))continue;
    let snapshot;
    try{snapshot=normalize(timeline(entry.snapshot))}catch{continue;}
    if(!snapshot||!canWriteProphecy(snapshot))continue;
    ids.add(entry.id);
    book.push({id:entry.id,name:cleanName(entry.name)||nextName(book),savedAt:entry.savedAt,snapshot});
  }
  return book;
}
