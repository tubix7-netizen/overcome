import { affinities, chapters, ordinaryRelics, roomTypes } from './content.js';
import { layouts } from './engine.js';

export const clamp = (n, a, b) => Math.max(a,Math.min(n,b));
export const newSlot = () => ({difficulty:0,unlocked:0,intro:false,archive:[],visited:[],victories:[],run:null});
export function newRun() {
  return {seed:Math.floor(Math.random()*2**31),phase:'shelter',chapter:0,depth:0,job:'pilgrim',
    hp:100,maxHp:100,coins:12,clears:[],history:[],relics:[],focus:'',rerolls:0,forge:0,armor:0,level:1,kills:0,revived:false,rested:-1};
}

export function random(seed) {
  let state=seed>>>0;
  return () => {
    state=(state+0x6D2B79F5)>>>0;
    let n=Math.imul(state^(state>>>15),1|state);
    n^=n+Math.imul(n^(n>>>7),61|n);
    return ((n^(n>>>14))>>>0)/4294967296;
  };
}

function roll(run, salt) {
  return random(run.seed+run.chapter*67531+run.depth*5303+salt*179);
}
export function draft(run,count=3,salt=11) {
  const dice=roll(run,salt);
  const bag=ordinaryRelics.filter(id=>!run.relics.includes(id));
  const result=[];
  const focus=affinities[run.focus];
  const favored=focus ? bag.filter(id=>focus.items.includes(id)) : [];
  if(favored.length&&count>=3){
    const chosen=favored[Math.floor(dice()*favored.length)];
    result.push(chosen);
    bag.splice(bag.indexOf(chosen),1);
  }
  while(bag.length&&result.length<count)result.push(bag.splice(Math.floor(dice()*bag.length),1)[0]);
  return result;
}
export function branches(run) {
  const d=roll(run,3);
  const pools=[
    ['entry'], ['battle','event','elite'], ['merchant','chest','event'],
    ['rest','forge','trial'], [run.chapter?'mini':'elite','event','battle'],
    ['chest','merchant','rest','forge'], ['boss']
  ];
  const table=pools[run.depth+1]??['boss'];
  if(table.length<2)return table;
  const first=table[0];
  const second=table[1+Math.floor(d()*(table.length-1))];
  return d()<.5?[first,second]:[second,first];
}
export function stageAvailable(run,index) {
  if(index===0)return true;
  if(!run || index<0 || index>=chapters.length)return false;
  if(index<7)return run.clears.includes(index-1);
  const churchesCleared=chapters.slice(0,7).every((_,i)=>run.clears.includes(i));
  return churchesCleared && (index===7 || run.clears.includes(7) && (index===8 || run.clears.includes(8)));
}
export function roomTitle(type) { return roomTypes[type][0]; }

const mobNames={guard:'폐허의 파수병',caster:'장막의 주술사',raider:'흩어진 추격자'};
function mob(kind,run,tier=0,name=mobNames[kind]) {
  const strength=1+.115*run.chapter+.024*run.depth;
  return {name,kind,hp:Math.round((kind==='caster'?34:kind==='raider'?36:49)*strength*(1+tier*.46)),
    damage:Math.round((kind==='caster'?7:8)*strength*(1+tier*.27)),
    speed:(kind==='caster'?64:kind==='raider'?121:98)*(1+tier*.10),boss:false};
}
function boss(name,run,i,count) {
  const old=name==='옛 사람';
  const dragon=name==='큰 붉은 용';
  const serpent=name==='옛 뱀'||name==='죄의 근원';
  const ranged=/이세벨|바리새인|발람|천사|음녀|닫는 자|눈먼 자|심문관/.test(name) || (old && /mage|ranger|summoner/.test(run.job));
  const strength=1+run.chapter*.13;
  const big=dragon||serpent;
  return {name,kind:dragon?'dragon':serpent?'serpent':ranged?'caster':'guard',boss:true,
    hp:Math.round((big?274:name==='니골라'?198:name==='거짓 목자'?68:count===1?172:count===2?111:count>3?63:87)*strength),
    damage:Math.round((big?14:ranged?10:11)*strength),speed:(big?80:ranged?63:105)*(old&&run.job==='warrior'?.85:1),
    pattern:dragon?'ring':serpent?'fan':ranged?(i%2?'fan':'ring'):'lunge'};
}
export function makeRoom(run,difficulty) {
  const type=run.room;
  const dice=roll(run,9);
  const chapter=chapters[run.chapter];
  const opening=type==='entry'&&run.chapter===0;
  const layout=opening?0:1+Math.floor(dice()*(layouts.length-1));
  let waves=[];
  if(type==='boss'){
    const sequence=chapter.waves?.map(wave=>[...wave])??[chapter.boss];
    if(run.chapter===9&&difficulty===2)sequence.push(['죄의 근원']);
    waves=sequence.map(names=>names.map((name,i)=>boss(name,run,i,names.length)));
  }else if(type==='mini'){
    const guardians=['금 촛대의 수문장','환난의 망령','둘로 갈린 파수꾼','황동의 간수'];
    waves=[[boss(guardians[run.chapter%guardians.length],run,0,1),mob('caster',run)]];
  }else if(opening){
    waves=[
      [{...mob('guard',run),hp:44,damage:5,spawn:[398,394]}],
      [{...mob('raider',run),hp:39,damage:6,spawn:[602,356]},{...mob('caster',run),spawn:[744,268]}]
    ];
  }else if(['entry','battle','elite','trial'].includes(type)||run.challenge){
    const strong=['elite','trial'].includes(type)||run.challenge;
    const count=type==='entry' ? (run.chapter===0 ? 3:4) : strong?5:4;
    const kinds=['guard','caster','raider'];
    waves=[Array.from({length:count},(_,i)=>mob(i===0?'guard':i===1?'caster':kinds[Math.floor(dice()*3)],run,strong?1:0))];
    if(type==='trial')waves.push([mob('guard',run,2),mob('raider',run,1),mob('caster',run,1)]);
  }
  return {type,layout,waves,difficulty,opening,transform:run.chapter===9&&type==='boss'};
}
export function encounterIndex(run) {return Math.floor(roll(run,21)()*4);}
export function applyRelic(run,id) {
  if(run.relics.includes(id))return;
  run.relics.push(id);
  const points={fruit:[18,35],book:[12,12],pillar:[26,26],spring:[12,20],locket:[10,10],renewal:[0,run.maxHp]}[id];
  if(points){run.maxHp+=points[0];run.hp=Math.min(run.maxHp,run.hp+points[1]);}
}
