// 새 노래 (계 14:3): a skill the pilgrim writes. A song is one sentence,
// "when · in what light · what · how", and every word of it is a piece found
// on the road. Pieces and grown songs belong to the record, not the journey,
// so a fall never takes a melody away.
export const songLore={title:'새 노래',ref:'계 14:3',verse:'저희가 보좌와 네 생물과 장로들 앞에서 새 노래를 부르니'};
export const songKinds={when:'때',hue:'빛깔',form:'가락',add:'화음'};
export const songSeats=[['when','언제'],['hue','빛깔'],['form','무엇이'],['add','어떻게'],['add','어떻게']];
// How many of the same piece raise it to rank 1, 2 and 3.
export const pieceSteps=[1,3,7];
export const maxPieceRank=3,maxSungRank=5;
const at=(list,rank)=>list[Math.min(list.length,Math.max(1,rank))-1];
const pct=v=>Math.round(v*100)+'%';
const sec=v=>Number(v.toFixed(1))+'초';

// need: how many events one verse waits for. gap: seconds of rest.
// weight: rarer or riskier moments sing louder.
const when=(id,name,words,need,gap,weight,note,icon)=>({kind:'when',id,name,words,need,gap,weight,note,icon});
const whens=[
  when('strike','연타','평타를 여섯 번 맞히면',6,1.8,1.0,'소환수가 맞힌 것도 셋에 한 번씩 셉니다.','M4 18 14 8M9 20 19 10M3 12l7-7M16 4l4 4'),
  when('charge','모아치기','2단계 이상 모아치기를 맞히면',1,1.6,1.2,'한 번 휘두를 때 한 번 부릅니다.','M12 3v6m0 6v6M3 12h6m6 0h6M7 7l3 3m4 4 3 3M17 7l-3 3m-4 4-3 3'),
  when('art','공격 고유기','공격 고유기를 쓰면',1,1.6,1.35,'고유기를 자주 돌리는 빌드에 어울립니다.','M12 2l2.6 6.4L21 11l-6.400 2.600L12 20l-2.600-6.400L3 11l6.400-2.600z'),
  when('step','유틸기','유틸기를 쓰면',1,2,1.9,'드물게 쓰는 만큼 크게 부릅니다.','M5 18c4 0 4-12 8-12h6m-4-4 4 4-4 4M3 12h5'),
  when('dash','대시','대시를 마치면',1,2.2,.95,'도착한 자리에서 부릅니다.','M3 8h9M2 12h12M3 16h9M14 6l6 6-6 6'),
  when('evade','완벽 회피','공격을 아슬아슬하게 피하면',1,1.2,1.9,'위험할수록 크게 부릅니다.','M4 20c0-8 4-14 14-16-2 8-6 12-14 16Zm0 0 9-9M16 15l4 5'),
  when('fell','처치','적 셋을 쓰러뜨리면',3,1.4,1.25,'보스전에서는 보스 생명이 4% 줄 때마다 하나로 셉니다.','M5 5l14 14M19 5 5 19M12 2v3m0 14v3'),
  when('wound','피격','피해를 입으면',1,3,2.3,'맞은 자리에서 되갚습니다.','M12 21C5 16 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 16 12 21ZM13 8l-3 4h4l-3 4'),
  when('crit','치명타','치명타를 세 번 내면',3,1.4,1.05,'치명타 확률이 높은 장비와 함께 쓰세요.','M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM18 3v4m2-2h-4'),
  when('beat','박자','4초마다',1,4,1.0,'싸우는 동안 저절로 부릅니다.','M8 21h8M6 21 9 4h6l3 17M12 15l6-10'),
  when('answer','화답','다른 노래가 적을 맞히면',1,2.6,.8,'노래가 노래를 부릅니다. 다른 노래가 하나 이상 있어야 합니다.','M4 5h10v7H8l-4 3zM20 10v9l-4-3h-6v-2'),
  when('low','위기','생명이 40% 아래일 때 2초마다',1,2,1.45,'절반 넘게 다친 뒤에 켜지는 노래입니다.','M12 3 2.500 20h19zM12 10v5m0 2.500v.5')
];
// power: strength of one contact. fly: whether more voices add numbers.
const form=(id,name,verb,power,count,size,words,icon,extra={})=>({kind:'form',id,name,verb,power,count,size,words,icon,...extra});
const forms=[
  form('lance','창','날아갑니다',.58,3,1,'창 {n}자루가 어깨 위에 떠올랐다가 적을 찾아 날아가 꽂힙니다.','M4 20 18 6m-5-1 7-2-2 7M5 15l4 4',{fly:true}),
  form('ring','물결','퍼집니다',1.35,1,3.4,'발밑에서 물결이 둥글게 퍼지며 적을 밀어냅니다.','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0-3.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z'),
  form('pillar','기둥','솟습니다',.56,3,1.5,'적의 발밑에서 기둥이 솟아 {n}번 태웁니다.','M9 21V4h6v17M6 21h12M9 4c0-2 6-2 6 0M9 9h6m-6 5h6'),
  form('blade','칼날','돕니다',.27,3,1.95,'칼날 {n}자루가 4.5초 동안 몸을 돌며 닿는 적을 벱니다.','M12 4a8 8 0 0 1 8 8M12 20a8 8 0 0 1-8-8M17 4l3 8-7-3M7 20l-3-8 7 3',{fly:true}),
  form('star','별비','쏟아집니다',.41,6,1.15,'별 {n}개가 적들 위로 잇달아 떨어집니다.','M14 3l1.500 4L20 8l-4 2.500 1 4.500-4-2.500L9 15l1.500-4.500L7 8l4.500-.5zM5 14l-2 5m6-2-2 5',{fly:true}),
  form('wave','밀물','밀려갑니다',1.25,1,2.5,'앞으로 큰 물마루가 밀려가 길 위의 적을 모두 휩씁니다.','M2 16c3 0 3-6 7-9 4 0 6 3 5 6-1 2-4 1-4-1M2 20c4 0 5-2 8-2s5 2 12 2'),
  form('chain','사슬','이어집니다',.44,5,5.5,'빛이 적에게서 적에게로 {n}번 건너뜁니다. 혼자 있는 적에게는 세 번 꽂힙니다.','M3 12l5-6 2 7 5-8 1 8 5-5',{fly:true}),
  form('dove','비둘기','날아오릅니다',.32,5,1,'비둘기 {n}마리가 굽이쳐 날아 적을 치고, 한 마리마다 마나 1을 물고 돌아옵니다.','M3 12c4-1 6-5 6-8 4 3 5 6 5 8 3 0 5-1 7-3-1 6-5 10-11 10-3 0-5-1-7-3zM14 12l-4 3',{fly:true}),
  form('gale','회오리','몰아칩니다',.22,9,2.0,'회오리가 적을 끌어당기며 2.4초 동안 앞으로 나아갑니다.','M4 5h16M6 9h12M8 13h8M10 17h5m-3 4h2'),
  form('horn','나팔','울립니다',1.60,1,3.7,'눈앞을 넓게 울려 일반 적을 0.5초 멈추고 보스의 경직을 쌓습니다.','M3 10v4h3l12 6V4L6 10zM8 14v5h3v-3M21 9v6'),
  form('wing','날개','펼쳐집니다',1.50,1,2.8,'2.5초 동안 받는 피해를 25% 줄이고, 접힐 때 둘레를 칩니다.','M12 20C5 18 2 12 3 4c5 1 8 4 9 9 1-5 4-8 9-9 1 8-2 14-9 16zM12 13v7'),
  form('vine','포도나무','뻗습니다',.26,3,7,'덩굴이 적 {n}명을 0.8초 붙잡고 잠시 더 죕니다.','M12 22c0-8-6-7-6-13M12 14c0-5 6-4 6-9M6 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zm12-4a2 2 0 1 0 0-4M12 17c3 0 5 1 6 3',{fly:true})
];
const hue=(id,name,of,color,words,icon)=>({kind:'hue',id,name,of,color,words,icon});
const hues=[
  hue('fire','불','불의','#ff9a4a',r=>'맞은 적이 3초 동안 불탑니다(초당 '+pct(at([.09,.12,.15,.18,.21],r))+').','M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 1 1 2 2 2 4 2-2 3-5 2-10z'),
  hue('frost','서리','서리의','#8fe0ff',r=>'맞은 적을 '+sec(at([1.2,1.6,2,2.3,2.6],r))+' 냉각합니다. 번개와 불이 냉각된 적에게 반응합니다.','M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3l3 3 3-3M9 21l3-3 3 3'),
  hue('storm','우레','우레의','#c9a4ff',r=>pct(at([.35,.5,.65,.75,.85],r))+' 확률로 옆의 적에게 번개가 튑니다.','M13 2 5 14h6l-1 8 9-13h-6z'),
  hue('light','빛','빛의','#ffe08a',r=>'맞은 적은 3초 동안 순례자에게 받는 피해가 '+pct(at([.05,.07,.09,.11,.13],r))+' 늘어납니다.','M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2'),
  hue('spirit','영','영의','#8df5bd',r=>'0.5초 뒤 같은 자리에 '+pct(at([.26,.34,.42,.5,.58],r))+'의 메아리가 울립니다.','M12 3c5 0 7 4 7 8 0 6-4 10-7 10S5 17 5 11c0-4 2-8 7-8zM9 11v1m6-1v1M9 16c2 1 4 1 6 0'),
  hue('wind','바람','바람의','#a8f3ea',r=>'적을 더 밀어내고, 부를 때마다 2초 동안 '+pct(at([.08,.11,.14,.17,.2],r))+' 빨라집니다.','M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7')
];
const add=(id,name,adj,values,words,icon)=>({kind:'add',id,name,adj,values,words,icon});
const adds=[
  add('more','갈래','갈라지는',[1,2,3,4,5],v=>'날아가는 가락은 '+v+'만큼 수가 늘고, 다른 가락은 '+pct(.3+.1*v)+' 위력의 곁가지를 냅니다.','M12 21V11M12 11 5 4m7 7 7-7M12 11V3M4 8V3h5m11 5V3h-5'),
  add('wide','넓이','드넓은',[.25,.35,.45,.52,.6],v=>'크기와 닿는 거리가 '+pct(v)+' 커집니다.','M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4M12 5v14'),
  add('again','되풀이','되풀이되는',[.35,.45,.55,.63,.7],v=>'0.55초 뒤 '+pct(v)+' 위력으로 한 번 더 부릅니다.','M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'),
  add('linger','머묾','머무는',[.06,.08,.1,.12,.14],v=>'맞힌 자리에 2.4초 동안 빛이 남아 0.4초마다 '+pct(v)+'로 태웁니다.','M4 18c4-3 12-3 16 0M6 14c3-2 9-2 12 0M12 3v7m-3-3 3 3 3-3'),
  add('pull','모음','끌어모으는',[.08,.12,.16,.2,.24],v=>'먼저 둘레의 적을 끌어모으고 위력이 '+pct(v)+' 늘어납니다.','M12 12h.01M3 3l6 6M9 4v5H4M21 21l-6-6m0 5v-5h5M21 3l-6 6m5 0h-5V4M3 21l6-6m-5 0h5v5'),
  add('swift','잰걸음','재빠른',[.24,.31,.38,.43,.48],v=>'쉬는 시간이 '+pct(v)+' 짧아지고 위력이 10% 줄어듭니다.','M3 6l7 6-7 6M11 6l7 6-7 6M21 6v12'),
  add('heavy','무게','묵직한',[.4,.54,.68,.8,.92],v=>'위력이 '+pct(v)+' 늘고 쉬는 시간이 35% 길어집니다.','M7 9h10l3 12H4zM9 9a3 3 0 1 1 6 0'),
  add('sharp','날','날 선',[.22,.29,.36,.42,.48],v=>pct(v)+' 확률로 두 배의 피해를 줍니다.','M4 20 17 3l3 3L7 20zM4 20l3-4'),
  add('spring','샘','샘솟는',[.8,1.1,1.4,1.7,2],v=>'적을 맞힐 때마다 마나를 '+v+' 되찾습니다(한 번에 최대 8).','M12 3C9 8 6 10 6 14a6 6 0 0 0 12 0c0-4-3-6-6-11zM9 15a3 3 0 0 0 3 3'),
  add('hunt','사냥','사냥하는',[.2,.28,.36,.42,.48],v=>'정예와 보스에게 주는 피해가 '+pct(v)+' 늘어납니다.','M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v6m0 8v6M2 12h6m8 0h6'),
  add('spread','번짐','번지는',[.35,.45,.55,.65,.75],v=>'이 노래로 쓰러진 적이 터지며 둘레에 '+pct(v)+' 위력으로 번집니다.','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3'),
  add('swell','고조','커져 가는',[.08,.11,.14,.17,.2],v=>'8초 안에 다시 부를 때마다 '+pct(v)+'씩 강해집니다(다섯 번까지).','M3 19h3v-4h4v-4h4V7h4V3h3')
];
export const songPieces=Object.freeze([...whens,...hues,...forms,...adds].map(Object.freeze));
const byId=new Map(songPieces.map(p=>[p.id,p]));
export const songPiece=id=>typeof id==='string'&&byId.get(id)||null;
export const piecesOf=kind=>songPieces.filter(p=>p.kind===kind);

// A song grows by being sung: contacts and kills fill it, and four stages
// change what the pilgrim sees as much as what the foe feels.
export const songStages=[
  {name:'소절',at:0,power:1,words:'한 목소리로 부릅니다.'},
  {name:'화음',at:40,power:1.1,words:'둘째 화음 칸이 열리고 위력이 10% 늘어납니다.'},
  {name:'후렴',at:180,power:1.22,words:'네 번째마다 후렴이 터져 두 배 가까이 크고 강해집니다.'},
  {name:'합창',at:520,power:1.35,words:'세 번째마다 후렴이 터지고, 후렴이 다른 노래를 0.8초 앞당깁니다.'}
];
export const songStage=xp=>songStages.reduce((best,s,i)=>xp>=s.at?i:best,0);
export const songVoices=3;
const opening={strike:1,light:1,lance:1,more:1};
const empty=()=>({when:null,hue:null,form:null,add:[null,null]});
const whole=(n,max)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
const cleanTitle=v=>typeof v==='string'?v.replace(/[\u0000-\u001f<>&"]/g,'').trim().slice(0,12):'';

export function normalizeSongs(state){
  const raw=state.songs&&typeof state.songs==='object'&&!Array.isArray(state.songs)?state.songs:null;
  const have={};
  for(const p of songPieces){
    const n=whole(raw?.have?.[p.id],pieceSteps.at(-1));
    if(n)have[p.id]=n;
  }
  for(const id in opening)have[id]=Math.max(opening[id],have[id]||0);
  const cleared=Array.isArray(state.run?.clearedChurches)?state.run.clearedChurches.length:0;
  const finished=Object.values(state.clears||{}).some(n=>n>0);
  const opened=Math.max(1,Math.min(songVoices,whole(raw?.opened,songVoices)),finished?3:cleared>=3?3:cleared>=1?2:1);
  const list=Array.from({length:songVoices},(_,i)=>{
    const s=raw?.list?.[i]&&typeof raw.list[i]==='object'?raw.list[i]:{};
    const keep=(kind,id)=>have[id]&&songPiece(id)?.kind===kind?id:null;
    const first=keep('add',s.add?.[0]),second=keep('add',s.add?.[1]);
    const xp=whole(s.xp,1e6);
    return {when:keep('when',s.when),hue:keep('hue',s.hue),form:keep('form',s.form),
      add:[first,songStage(xp)>=1&&second!==first?second:null],xp,title:cleanTitle(s.title)};
  });
  // Every pilgrim starts with one finished song in the mouth (시 40:3).
  if(!raw)Object.assign(list[0],{when:'strike',hue:'light',form:'lance',add:['more',null]});
  // One moment and one melody belong to one song at a time.
  for(const kind of ['when','form']){
    const used=new Set();
    for(const s of list){if(used.has(s[kind]))s[kind]=null;if(s[kind])used.add(s[kind])}
  }
  const fresh=Array.isArray(raw?.fresh)?[...new Set(raw.fresh.filter(id=>have[id]))]:raw?[]:Object.keys(opening);
  state.songs={have,opened,list,fresh,seen:raw?.seen===true};
  return state.songs;
}
const store=state=>state.songs&&Array.isArray(state.songs.list)?state.songs:normalizeSongs(state);
export const songStore=store;
export const pieceCount=(state,id)=>store(state).have[id]||0;
export const pieceRankFor=n=>pieceSteps.filter(step=>n>=step).length;
export const pieceRank=(state,id)=>pieceRankFor(pieceCount(state,id));
export const ownedPieces=(state,kind)=>piecesOf(kind).filter(p=>pieceCount(state,p.id)>0);
export const songReady=song=>!!(song?.when&&song.hue&&song.form);
// Churches passed on the way open the second and the third voice for good.
export function openVoices(state){
  const songs=store(state),before=songs.opened,cleared=state.run?.clearedChurches?.length||0;
  songs.opened=Math.max(before,cleared>=3?3:cleared>=1?2:1);
  return songs.opened>before?songs.opened:0;
}

export function setPiece(state,index,seat,id){
  const songs=store(state),song=songs.list[index],[kind]=songSeats[seat]||[];
  if(!song||index>=songs.opened||!kind)return false;
  if(id!==null&&(songPiece(id)?.kind!==kind||!songs.have[id]))return false;
  if(kind==='add'){
    const slot=seat-3;
    if(slot===1&&songStage(song.xp)<1)return false;
    if(id&&song.add[1-slot]===id)song.add[1-slot]=song.add[slot];
    song.add[slot]=id;
  }else{
    // Taking a moment or melody from another song trades it for this one's.
    if(id&&(kind==='when'||kind==='form')){
      const other=songs.list.find((s,i)=>i!==index&&s[kind]===id);
      if(other)other[kind]=song[kind];
    }
    song[kind]=id;
  }
  if(id)songs.fresh=songs.fresh.filter(other=>other!==id);
  return true;
}
export function nameSong(state,index,title){
  const song=store(state).list[index];
  if(!song)return false;
  song.title=cleanTitle(title);
  return true;
}

// Pieces on the road -------------------------------------------------------
const kindWeight={when:.9,hue:.8,form:1.25,add:1};
export const spareDust=2;
export function gainPiece(state,random,times=1){
  const songs=store(state),{have}=songs,full=pieceSteps.at(-1);
  const pool=songPieces.filter(p=>(have[p.id]||0)<full);
  if(!pool.length){
    state.run.goldDust=(state.run.goldDust||0)+spareDust*times;
    return {dust:spareDust*times};
  }
  const missing=pool.filter(p=>!have[p.id]);
  // New words come first while the book is thin; later the known ones ripen.
  const deck=missing.length&&random()<.35+.4*missing.length/songPieces.length?missing:pool;
  let roll=random()*deck.reduce((n,p)=>n+kindWeight[p.kind],0),piece=deck.at(-1);
  for(const p of deck){roll-=kindWeight[p.kind];if(roll<0){piece=p;break}}
  const before=have[piece.id]||0;
  have[piece.id]=Math.min(full,before+times);
  const rank=pieceRankFor(have[piece.id]);
  if(!before&&!songs.fresh.includes(piece.id))songs.fresh.push(piece.id);
  return {id:piece.id,count:have[piece.id],rank,fresh:!before,raised:!!before&&rank>pieceRankFor(before)};
}
const roomChance={boss:1,mid:1,elite:.75,treasure:.6};
export function roomPiece(state,room,random){
  const chance=roomChance[room?.kind];
  if(!chance||room.pieceClaimed||random()>=chance)return null;
  room.pieceClaimed=true;
  return gainPiece(state,random,room.kind==='boss'?2:1);
}
export function pieceText(award){
  if(!award)return '';
  if(award.dust)return '노래 조각 · 정금 +'+award.dust;
  const p=songPiece(award.id);
  return songKinds[p.kind]+' '+p.name+(award.fresh?' 발견':award.raised?' · '+award.rank+'단계':' '+award.count+'/'+(pieceSteps[award.rank]??pieceSteps.at(-1)));
}

// 울림: heroic and finer gear remembers melodies. Worn, it raises pieces the
// pilgrim already knows, even past the third rank.
const attuned={epic:[1],set:[1],legend:[1,1],transcend:[2,1],origin:[2,2]};
function hash(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);
  return (h^h>>>16)>>>0;
}
export function attunement(item){
  const raise=attuned[item?.rar];
  if(!raise||typeof item.id!=='string')return [];
  const seed=[item.id,item.slot,item.base||item.set||'',item.family||''].join('|'),chosen=[];
  for(const [i,n] of raise.entries()){
    let k=hash(seed+'#'+i)%songPieces.length;
    while(chosen.some(c=>c.id===songPieces[k].id))k=(k+1)%songPieces.length;
    chosen.push({id:songPieces[k].id,n});
  }
  return chosen;
}
export function attunedRanks(items=[]){
  const ranks={};
  for(const item of items)for(const {id,n} of attunement(item))ranks[id]=(ranks[id]||0)+n;
  return ranks;
}
export const attuneText=item=>attunement(item).map(({id,n})=>songPiece(id).name+' +'+n).join(' · ');
export const sungRank=(state,id,ranks={})=>{const rank=pieceRank(state,id);return rank?Math.min(maxSungRank,rank+(ranks[id]||0)):0};
// Does this piece of gear speak to a song the pilgrim sings now?
export function attuneMatches(state,item){
  const songs=store(state),used=new Set(songs.list.slice(0,songs.opened).flatMap(s=>[s.when,s.hue,s.form,...s.add]));
  return attunement(item).filter(({id})=>used.has(id));
}

// What a song does, in numbers. The fight and the page read the same result.
export function compileSong(state,song,ranks={}){
  if(!songReady(song))return null;
  const rank=id=>sungRank(state,id,ranks)||1;
  const w=songPiece(song.when),h=songPiece(song.hue),f=songPiece(song.form),stage=songStage(song.xp);
  const kept=song.add.map((id,i)=>i&&stage<1?null:songPiece(id)).filter(Boolean),how={};
  for(const a of kept)how[a.id]=at(a.values,rank(a.id));
  const growth=[1,1.18,1.38,1.58,1.78][rank(f.id)-1];
  let power=f.power*growth*w.weight*songStages[stage].power,gap=w.gap*[1,.9,.8,.72,.65][rank(w.id)-1];
  if(how.pull)power*=1+how.pull;
  if(how.swift){power*=.9;gap*=1-how.swift}
  if(how.heavy){power*=1+how.heavy;gap*=1.35}
  if(h.id==='wind')gap*=.95;
  const count=f.count+(f.fly&&how.more?how.more:0);
  const size=f.size*(1+(how.wide||0));
  return {when:w.id,need:w.need,hue:h.id,hueRank:rank(h.id),form:f.id,formRank:rank(f.id),how,stage,power,gap,count,size,
    chorus:stage>=3?3:stage>=2?4:0,name:songName(song)};
}
export function songVoice(state,items=[]){
  const songs=store(state),ranks=attunedRanks(items);
  return songs.list.map((song,i)=>i<songs.opened?compileSong(state,song,ranks):null);
}
export function songName(song){
  if(song.title)return song.title;
  if(!song.form)return '빈 노래';
  const h=songPiece(song.hue),f=songPiece(song.form),a=songPiece(song.add.find(Boolean));
  return [a?.adj,h?.of,f.name].filter(Boolean).join(' ');
}
const closed=word=>{const c=word.charCodeAt(word.length-1)-44032;return c>=0&&c<11172&&c%28>0};
export const subject=word=>word+(closed(word)?'이':'가');
export function songSentence(song){
  const w=songPiece(song.when),h=songPiece(song.hue),f=songPiece(song.form);
  if(w&&h&&f)return w.words+' '+h.of+' '+subject(f.name)+' '+f.verb+'.';
  const wanted=[!w&&'때',!h&&'빛깔',!f&&'가락'].filter(Boolean);
  return (wanted.length===3?'':[w?.words,h?.of,f?.name].filter(Boolean).join(' ')+' … ')+wanted.join(', ')+'을 고르면 노래가 됩니다.';
}
export function pieceWords(id,rank=1){
  const p=songPiece(id);
  if(!p)return '';
  const r=Math.max(1,rank);
  if(p.kind==='when')return p.words+' 부릅니다. 쉬는 시간 '+sec(p.gap*[1,.9,.8,.72,.65][Math.min(5,r)-1])+'. '+p.note;
  if(p.kind==='hue')return p.words(r);
  if(p.kind==='add')return p.words(at(p.values,r));
  return p.words.replace('{n}',p.count)+(r>1?' 위력 +'+Math.round(([1,1.18,1.38,1.58,1.78][Math.min(5,r)-1]-1)*100)+'%.':'');
}
// Rough strength of one verse against one foe, for comparing two sentences.
const contacts={lance:v=>v.count,ring:()=>1,pillar:v=>v.count,blade:v=>Math.min(9,6+v.count),star:v=>v.count*.55,wave:()=>1,
  chain:()=>3,dove:v=>v.count,gale:v=>v.count,horn:()=>1,wing:()=>1,vine:()=>4};
export function verseStrength(voice){
  if(!voice)return 0;
  const {how}=voice;
  let n=voice.power*contacts[voice.form](voice);
  if(how.again)n*=1+how.again;
  if(how.sharp)n*=1+how.sharp;
  if(how.linger)n+=how.linger*6*.6;
  if(how.more&&!songPiece(voice.form).fly)n*=1+(.3+.1*how.more)*.5;
  if(voice.hue==='spirit')n*=1+[.26,.34,.42,.5,.58][voice.hueRank-1];
  if(voice.hue==='fire')n+=3*[.09,.12,.15,.18,.21][voice.hueRank-1];
  if(voice.chorus)n*=1+.8/voice.chorus;
  return n;
}
// Contacts sung in a fight ripen the song. Returns the stages it reached.
export function ripenSongs(state,earned){
  const songs=store(state),reached=[];
  for(const [i,n] of earned.entries()){
    const song=songs.list[i];
    if(!song||!(n>0))continue;
    const before=songStage(song.xp);song.xp=Math.min(1e6,song.xp+n);
    if(songStage(song.xp)>before)reached.push({index:i,stage:songStage(song.xp)});
  }
  return reached;
}
// 영광에서 영광으로 (고후 3:18): the pilgrim's own light, from every song together.
export function songGlory(state){
  const songs=store(state),sung=songs.list.slice(0,songs.opened).filter(songReady);
  const total=sung.reduce((n,s)=>n+songStage(s.xp),0);
  const level=total>=8?4:total>=5?3:total>=3?2:total>=1?1:0;
  const lead=[...sung].sort((a,b)=>b.xp-a.xp)[0];
  return {level,hue:lead?.hue||'light',total};
}
// How much a set of songs adds to a pilgrim's own strength, as a share of
// what the weapon does. The road answers it, so a stronger song is a richer
// fight and never an easier one. Waits are seconds measured in real fights.
const waits={strike:.7,charge:2.2,art:4.5,step:8,dash:3.5,evade:6,fell:1.6,wound:6,crit:2.4,beat:.3,answer:1.2,low:12};
export function songMight(voices=[]){
  let sum=0;
  for(const v of voices||[]){
    // An answer needs somebody to answer.
    if(!v||v.when==='answer'&&voices.filter(Boolean).length<2)continue;
    const many={lance:1.5,ring:1.27,pillar:1.3,blade:.7,star:2.08,wave:1.74,chain:1.67,dove:1.5,gale:1.03,horn:1.19,wing:1,vine:1.98}[v.form];
    sum+=verseStrength(v)*many*(v.hue==='light'?1.12:v.hue==='storm'?1.15:1)/(v.gap+waits[v.when]);
  }
  return sum/9.5;
}
// Life and damage of the foes on a road that hears these songs. A lord hears
// them better than a pack does: it stands in every verse.
export function songAnswer(voices,lord=false){
  const m=Math.min(1.7,songMight(voices));
  if(!m)return {life:1,damage:1};
  return {life:(lord?1.10:1.05)+(lord?.70:.52)*m,damage:(lord?1.04:1.01)+(lord?.32:.27)*m};
}
