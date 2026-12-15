// node tests/sanctuary-run.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS} from '../campaign.js';
import {newGame,saveSlot,loadSlot} from '../journey.js';
import {bellRoles,bellKey,bellRecords,freshBellStage} from '../bell-trial.js';
import {secretChoices} from '../secrets.js';
import {churchPowers} from '../church-powers.js';
import {sanctuaries,sanctuaryKey,beginSanctuaries,sanctuaryStats,sanctuaryOffers,sanctuaryGift,
  clearSanctuary,chooseBlessing,sanctuaryTotal,sanctuaryTime,sanctuaryRecords,recordSanctuaries} from '../sanctuary-run.js';

const pairs=[['fruit','crown'],['manna','white_stone'],['iron_rod','morning_star'],
  ['white_robe','life_book'],['pillar','seal'],['second_life','throne']];
const health={fruit:10,crown:15,white_robe:12,pillar:18,second_life:12};
const attack={seal:3,throne:5};
const start=()=>beginSanctuaries('sword',bellRoles.sword[1]);
assert.equal(sanctuaries,7);
assert.throws(()=>beginSanctuaries('__proto__','x'),RangeError);
assert.throws(()=>beginSanctuaries('sword',bellRoles.bow[1]),RangeError);
for(const id of pairs.flat())assert.doesNotMatch(sanctuaryGift(id).effect,/기도 제단|여정당|전투방/);
assert.match(sanctuaryGift('manna').effect,/선택 즉시/);
assert.match(sanctuaryGift('second_life').effect,/도전당 한 번/);

// A failed, malformed, or out-of-order encounter leaves the draft untouched.
{
  const run=start(),first=freshBellStage(run.route[0]),snapshot=structuredClone(run);
  for(const hp of [0,-1,Infinity,NaN,'100'])assert(!clearSanctuary(run,first,1,{hp}));
  for(const seconds of [0,-1,Infinity,NaN,'1',Number.MAX_VALUE])assert(!clearSanctuary(run,first,seconds,{hp:1}));
  for(const bad of [{church:'smyrna'},{wounds:-1},{wounds:2.5},{rings:NaN},{rings:-1},{rings:undefined}])
    assert(!clearSanctuary(run,{...first,...bad},1,{hp:1}));
  assert(!clearSanctuary(run,freshBellStage(run.route[1]),1,{hp:1}));
  assert(!first.finished);
  assert.deepEqual(run,snapshot);
  assert(clearSanctuary(run,first,.0001,{hp:500,secondLifeUsed:true}));
  assert.equal(run.clears[0].ms,1);
  assert.equal(run.hp,180);
  assert(chooseBlessing(run,'crown'));
  assert(clearSanctuary(run,freshBellStage(run.route[1]),1,{hp:194.2,secondLifeUsed:false}));
  assert(chooseBlessing(run,'manna'));
  assert.equal(run.hp,195);
  assert(sanctuaryStats(run).secondLifeUsed);
}

// Each set of six choices must build the next hero from persistent stats.
// Exercise the same extra-life handler used in combat on the last floor.
function complete(weapon,secret,mask){
  const run=beginSanctuaries(weapon,secret),chosen=[];
  assert.equal(run.trials.weapon,bellRoles[weapon][2]);
  assert.equal(run.secret,secret);
  assert.deepEqual(run.route.map(entry=>entry.church),CHURCH_IDS);
  assert(!chooseBlessing(run,'fruit'));
  let hp=180,maxHp=180,power=7;
  for(const [round,entry] of run.route.entries()){
    assert.equal(entry.kind,'boss');
    assert.equal(entry.rank,round);
    assert(!recordSanctuaries({},run));
    const stage=freshBellStage(entry),hero=sanctuaryStats(run);
    assert.deepEqual([hero.hp,hero.maxHp,hero.attackBonus,hero.churchBlessingCount],[hp,maxHp,power,round]);
    assert.deepEqual(hero.churchPowers,chosen);
    assert.notEqual(hero.churchPowers,run.blessings);
    assert(!hero.secondLifeUsed);
    if(chosen.includes('second_life')){
      const noop=()=>{};
      const powers=churchPowers({hero,recoverMana:noop,protect:noop,flourish:noop,ring:noop,effect:noop});
      hero.hp=0;
      assert(powers.revive());
      assert.equal(hero.hp,maxHp);
      assert(!powers.revive());
    }
    hero.hp=Math.max(1,hero.hp-52.25);
    stage.wounds=round%3;
    stage.rings=round%2;
    assert(clearSanctuary(run,stage,round+1.0006,hero));
    assert(!clearSanctuary(run,stage,1,hero));
    assert(!clearSanctuary(run,freshBellStage(entry),1,hero));
    assert.equal(run.clears[round].rings,round%2);
    assert.equal(sanctuaryStats(run).secondLifeUsed,chosen.includes('second_life'));
    hp=Math.min(maxHp,Math.ceil(hero.hp)+(chosen.includes('manna')?Math.ceil(maxHp/5):0));
    assert.equal(run.hp,hp);
    const options=sanctuaryOffers(run).map(item=>item.id);
    assert.deepEqual(options,pairs[round]||[]);
    if(round===6)break;
    assert(!clearSanctuary(run,freshBellStage(run.route[round+1]),1,hero));
    assert(!chooseBlessing(run,'new_person'));
    const id=options[(mask>>round)&1];
    assert(chooseBlessing(run,id));
    for(const duplicate of options)assert(!chooseBlessing(run,duplicate));
    assert.deepEqual(sanctuaryOffers(run),[]);
    chosen.push(id);
    maxHp+=health[id]||0;
    power+=attack[id]||0;
    hp=Math.min(maxHp,hp+(health[id]||0)+(id==='manna'?Math.ceil(maxHp/5):0));
    assert.deepEqual([run.hp,run.maxHp],[hp,maxHp]);
  }
  assert(!chooseBlessing(run,'throne'));
  assert.deepEqual(sanctuaryTotal(run),{ms:28007,wounds:6,perfect:3});
  return run;
}
const board={},completed={};
let courses=0;
for(const weapon of Object.keys(bellRoles)){
  const branches=new Set();
  for(const {id} of secretChoices(weapon)){
    for(let mask=0;mask<64;mask++){
      const run=complete(weapon,id,mask);
      branches.add(run.blessings.join('/'));
      const first=!completed[weapon];
      assert.equal(recordSanctuaries(board,run),first);
      completed[weapon]??=run;
      assert.equal(board[weapon].secret,completed[weapon].secret);
      courses++;
    }
  }
  assert.equal(branches.size,64);
}
assert.equal(courses,960);
assert.equal(sanctuaryTime(28007),'28.0초');
assert.deepEqual(sanctuaryRecords(JSON.stringify(board)),board);

// Time breaks ties first, then wounds. Identical records keep the original secret.
const challenger=structuredClone(completed.sword);
challenger.secret=secretChoices('sword')[1].id;
challenger.clears[1].wounds=0;
challenger.clears[0].ms++;
assert(!recordSanctuaries(board,challenger));
challenger.clears[0].ms--;
assert(recordSanctuaries(board,challenger));
assert.equal(board.sword.wounds,5);
assert.equal(board.sword.perfect,4);
challenger.clears[0].wounds=15;
assert(!recordSanctuaries(board,challenger));
challenger.clears[0].ms--;
assert(recordSanctuaries(board,challenger));
assert.equal(board.sword.ms,28006);
assert.equal(board.sword.wounds,20);

// Corruption in one role must never wipe a valid result for another.
for(const raw of [null,'{','null','[]','{"constructor":{},"__proto__":{}}'])
  assert.deepEqual(sanctuaryRecords(raw),{});
for(const bad of [{ms:6},{ms:'1234'},{ms:1e20},{wounds:1.2},{wounds:-1},{wounds:0},
  {perfect:-1},{perfect:8},{perfect:7},{wounds:1,perfect:3},{secret:board.bow.secret}]){
  const raw=JSON.stringify({sword:{...board.sword,...bad},bow:{...board.bow,hp:99}});
  assert.deepEqual(sanctuaryRecords(raw),{bow:board.bow});
}
const perfect={...board.bow,perfect:7,wounds:0};
assert.deepEqual(sanctuaryRecords(JSON.stringify({bow:perfect})),{bow:perfect});

// Exercise actual campaign save keys in an isolated store. The daily bell
// board and the sanctuary board reject one another's serialized formats.
const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
try{
  const data=new Map(),date='2026-12-15';
  const storage={setItem:(key,value)=>data.set(key,value),getItem:key=>data.get(key)??null};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  for(let slot=1;slot<=3;slot++)assert(saveSlot(slot,newGame()));
  storage.setItem(bellKey,JSON.stringify({date,best:{bow:{stars:9,seconds:50}}}));
  const before=new Map(data);
  assert(!data.has(sanctuaryKey));
  const separate=sanctuaryRecords(storage.getItem(bellKey));
  assert.deepEqual(separate,{});
  assert(recordSanctuaries(separate,complete('wand',bellRoles.wand[1],63)));
  assert.deepEqual(data,before);
  storage.setItem(sanctuaryKey,JSON.stringify(separate));
  assert.deepEqual(bellRecords(storage.getItem(sanctuaryKey),date).best,{});
  for(const [key,value] of before)assert.equal(storage.getItem(key),value);
  for(let slot=1;slot<=3;slot++)assert(loadSlot(slot));
}finally{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);
  else delete globalThis.localStorage;
}
console.log(`Sanctuaries passed ${courses} courses, healing, extra life, scoring, corruption and storage isolation.`);
