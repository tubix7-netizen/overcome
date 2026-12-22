// 야곱의 사다리 (창 28:10–22). An endless climb with the pilgrim's own build.
// Every rung is one court. A grace is chosen after each, and at every fifth
// rung, Bethel, a burden is taken up together with the strength made perfect
// in it. Nothing gained on the way is taken back by a fall.
import {CAMPAIGN} from './campaign.js';
import {gainStone} from './foundation.js';
import {roomRandom} from './pilgrimage-economy.js';
import {giveWater} from './tree.js';

export const bethelEvery=5;
const whole=v=>Math.round(v*100);
const grace=(id,name,icon,ref,values,say)=>({id,name,icon,ref,values,text:rank=>say(values[Math.max(0,rank-1)])});
export const graces=[
  grace('edge','좌우에 날 선 말씀','weapon','히 4:12',[.08,.15,.21],v=>`주는 피해 +${whole(v)}%`),
  grace('life','내 잔이 넘치나이다','chalice','시 23:5',[.1,.18,.25],v=>`최대 생명 +${whole(v)}%`),
  grace('fort','나의 요새','shield','시 18:2',[.06,.11,.15],v=>`받는 피해 −${whole(v)}%`),
  grace('pillow','돌베개','heart','창 28:11',[.05,.09,.13],v=>`층을 오를 때마다 생명 ${whole(v)}% 더 회복`),
  grace('stride','곤비치 않는 걸음','dash','사 40:31',[.06,.11,.15],v=>`이동 속도 +${whole(v)}% · 대시 뒤 2초간 공격속도 +${whole(v*2)}%`),
  grace('voice','화염을 가르는 소리','tempo','시 29:7',[.07,.12,.16],v=>`고유기 재사용 −${whole(v)}%`),
  grace('wrestle','놓지 않는 씨름','focus','창 32:26',[.1,.18,.25],v=>`2.6미터 안의 적에게 주는 피해 +${whole(v)}%`),
  grace('sling','멀리 나는 물맷돌','pierce','삼상 17:49',[.1,.18,.25],v=>`5미터 밖의 적에게 주는 피해 +${whole(v)}%`),
  grace('fire','하늘에서 내린 불','fire','왕상 18:38',[7,5.5,4],v=>`${v}초마다 가까운 적에게 불기둥이 떨어짐`),
  grace('host','명하신 사자들','light','시 91:11',[1,2,3],v=>`빛의 사자 ${v}이 함께 오르며 번갈아 빛을 쏨`),
  grace('rock','갈라진 반석','burst','시 105:41',[.7,1,1.3],v=>`2단계 이상 모아치기가 적중하면 반석이 솟아 둘레 2미터에 공격력 ${whole(v)}% 피해`),
  grace('dew','헐몬의 이슬','river','시 133:3',[3,5,7],v=>`적을 쓰러뜨릴 때마다 마나 ${v} 회복`)
];
export const graceRanks=3;
export const graceById=Object.fromEntries(graces.map(g=>[g.id,g]));

const burden=(id,name,icon,ref,weight,strength)=>({id,name,icon,ref,weight,strength});
export const burdens=[
  burden('thorn','육체의 가시','split','고후 12:7','적이 주는 피해 +25%','다치면 6초간 주는 피해 +40%'),
  burden('chase','쫓는 자들','tempo','시 7:1','적의 이동·공격 속도 +20%','대시 뒤 2초간 주는 피해 +35%'),
  burden('neck','곧은 목','anchor','출 32:9','적 생명 +35%','맞힐 때마다 그 적에게 주는 피해 +3% (최대 45%)'),
  burden('brook','마른 시내','river','왕상 17:7','마나 자연 회복 −70%','적을 쓰러뜨릴 때마다 마나 9 회복'),
  burden('many','많은 대적','echo','시 3:1','무리마다 적 넷이 더 나타남','쓰러진 적이 빛으로 터져 둘레에 피해'),
  burden('sealed','닫힌 문','unlock','계 3:7','모든 적이 첫 타격을 막음','막이 깨지면 폭발하고 2초간 빈틈이 생김'),
  burden('furnace','풀무 불','fire','단 3:25','4초마다 발밑에 불 표식이 떨어짐','표식 둘레의 적은 큰 피해를 받음'),
  burden('mire','깊은 수렁','control','시 69:2','대시 충전 시간 +60%','대시를 마친 자리에 충격파'),
  burden('night','다가오는 밤','frost','요 9:4','40초가 지나면 생명이 조금씩 줄어듦','층에 들어선 뒤 15초간 주는 피해 +40%')
];
export const burdenById=Object.fromEntries(burdens.map(b=>[b.id,b]));

const route=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea','inner','babylon','spirit'];
export const isBethel=rung=>rung>0&&rung%bethelEvery===0;
// Foes come from the ten districts in turn. After the twentieth rung the
// climb keeps growing, a little on each step and without an end.
export function rungPlan(rung,seed=1){
  const kind=isBethel(rung)?'boss':rung%5===3?'elite':'normal';
  const church=kind==='boss'?route[(rung/bethelEvery-1)%route.length]:route[(rung-1)%7];
  const over=Math.max(0,rung-20);
  return {rung,kind,church,rank:Math.min(7,Math.floor((rung-1)*.35)),cycle:Math.floor(over/5),
    // The keepers stand as gates; the rungs between them must also cost something.
    health:(1+.06*over)*(kind==='boss'?.92:1.12),damage:(1+.022*over)*(kind==='boss'?.88:1.2),
    layoutSeed:(Math.imul(seed>>>0,31)+rung*7919)>>>0,form:(rung+(seed>>>0))%5};
}
export const foeName=church=>CAMPAIGN[church]?.foe||'파수꾼';

const count=(value,max=9999)=>{const n=Math.floor(Number(value));return n>0?Math.min(max,n):0};
const share=(value,fallback=1)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):fallback;
function normalizeClimb(raw){
  if(!raw||typeof raw!=='object'||!count(raw.rung)||!Number.isSafeInteger(raw.seed))return null;
  const climb={seed:raw.seed>>>0,rung:count(raw.rung),from:Math.max(1,Math.min(count(raw.rung),count(raw.from)||1)),
    life:Math.max(.05,share(raw.life)),mana:share(raw.mana),seconds:count(raw.seconds,1e6),mark:count(raw.mark),graces:{},burdens:[],
    stage:['fight','grace','bethel'].includes(raw.stage)?raw.stage:'fight'};
  for(const {id} of graces){const rank=count(raw.graces?.[id],graceRanks);if(rank)climb.graces[id]=rank}
  climb.burdens=[...new Set(Array.isArray(raw.burdens)?raw.burdens:[])].filter(id=>burdenById[id]);
  for(const key of ['revived','secondLife'])if(raw[key]===true)climb[key]=true;
  climb.gains={gold:count(raw.gains?.gold,1e6),dust:count(raw.gains?.dust,1e4),water:count(raw.gains?.water,99),
    stones:(Array.isArray(raw.gains?.stones)?raw.gains.stones:[]).filter(id=>typeof id==='string').slice(0,99)};
  return climb;
}
export function normalizeLadder(state){
  const raw=state.ladder&&typeof state.ladder==='object'&&!Array.isArray(state.ladder)?state.ladder:{};
  const best={};
  for(const weapon of ['sword','greatsword','bow','scales','wand']){const n=count(raw.best?.[weapon]);if(n)best[weapon]=n}
  state.ladder={best,bethel:count(raw.bethel),climb:normalizeClimb(raw.climb)};
  return state.ladder;
}
const store=state=>state.ladder?.best?state.ladder:normalizeLadder(state);
export const ladderRecord=state=>Math.max(0,...Object.values(store(state).best));
export const ladderOpen=state=>(state.run?.clearedChurches?.length||0)>0||(state.cycle||0)>0||ladderRecord(state)>0||(state.promises||[]).includes('last_victory');
// A pilgrim may set out from the Bethel before their furthest one.
export const ladderStarts=state=>Array.from({length:Math.max(1,store(state).bethel)},(_,i)=>i*bethelEvery+1);
export const headStart=rung=>Math.floor((rung-1)/bethelEvery)*3;

export function beginClimb(state,{rung=1,seed=1}={}){
  if(!ladderStarts(state).includes(rung))return null;
  const climb={seed:seed>>>0,rung,from:rung,life:1,mana:1,seconds:0,mark:ladderRecord(state),graces:{},burdens:[],stage:'fight',gains:{gold:0,dust:0,water:0,stones:[]}};
  const random=roomRandom(climb.seed,'ladder head start');
  for(let i=0;i<headStart(rung);i++){
    const open=graces.filter(g=>(climb.graces[g.id]||0)<graceRanks),g=open[Math.floor(random()*open.length)];
    if(g)climb.graces[g.id]=(climb.graces[g.id]||0)+1;
  }
  store(state).climb=climb;
  return climb;
}
function sample(pool,n,random){
  const left=[...pool],out=[];
  while(left.length&&out.length<n)out.push(left.splice(Math.floor(random()*left.length),1)[0]);
  return out;
}
// Both drafts are fixed by the climb's seed, so leaving and returning at a
// choice always shows the same three hands.
export function graceOffer(climb){
  const random=roomRandom(climb.seed,'ladder grace '+climb.rung),open=graces.filter(g=>(climb.graces[g.id]||0)<graceRanks);
  const held=open.filter(g=>climb.graces[g.id]),first=held.length&&random()<.6?sample(held,1,random):[];
  return [...first,...sample(open.filter(g=>!first.includes(g)),3-first.length,random)];
}
export function burdenOffer(climb){
  return sample(burdens.filter(b=>!climb.burdens.includes(b.id)),3,roomRandom(climb.seed,'ladder burden '+climb.rung));
}
export function takeGrace(climb,id){
  if(climb.stage!=='grace'||!graceOffer(climb).some(g=>g.id===id))return false;
  climb.graces[id]=(climb.graces[id]||0)+1;climb.stage='fight';climb.rung++;return true;
}
export function takeBurden(climb,id){
  const open=burdenOffer(climb);
  if(climb.stage!=='bethel'||open.length&&!open.some(b=>b.id===id))return false;
  if(open.length)climb.burdens.push(id);
  climb.stage='fight';climb.rung++;return true;
}
export const skipGrace=climb=>{if(climb.stage!=='grace'||graceOffer(climb).length)return false;climb.stage='fight';climb.rung++;return true};

export const restHeal=(climb,rung)=>(isBethel(rung)?.4:.08)+(climb.graces.pillow?graceById.pillow.values[climb.graces.pillow-1]:0);
// The victory of one rung. A Bethel gives its great gift the first time and a
// smaller one whenever it is climbed to again.
export function clearRung(state,weapon,{life=1,mana=1,seconds=0}={}){
  const ladder=store(state),climb=ladder.climb;
  if(!climb||climb.stage!=='fight')return null;
  const rung=climb.rung,run=state.run,gains=climb.gains;
  climb.seconds+=Math.max(0,Math.round(seconds));
  climb.life=Math.min(1,Math.max(.05,life)+restHeal(climb,rung));
  climb.mana=isBethel(rung)?1:Math.min(1,share(mana)+.35);
  const record=rung>(ladder.best[weapon]||0);
  if(record)ladder.best[weapon]=rung;
  const gold=12+2*Math.min(40,rung);
  run.gold=(run.gold||0)+gold;gains.gold+=gold;
  const won={rung,record,gold,stones:[]};
  climb.stage=isBethel(rung)?'bethel':'grace';
  if(!isBethel(rung))return won;
  const level=rung/bethelEvery,random=roomRandom(climb.seed,'ladder bethel '+rung);
  won.first=level>ladder.bethel;
  if(won.first){
    ladder.bethel=level;const {water,talents}=giveWater(state,2);
    won.water=water;won.talents=talents;
    won.stones.push(gainStone(state,random,level%2?1:2));
  }else if(random()<.6)won.stones.push(gainStone(state,random));
  won.dust=2+Math.min(4,level);
  run.goldDust=(run.goldDust||0)+won.dust;
  gains.dust+=won.dust;gains.water+=won.water||0;
  gains.stones.push(...won.stones.map(s=>s.id));
  return won;
}
export function endClimb(state){
  const climb=store(state).climb;state.ladder.climb=null;
  return climb;
}
// The hero as they stand on this climb. No number is written to the journey.
export function ladderStats(climb,stats){
  const v=id=>climb.graces[id]?graceById[id].values[climb.graces[id]-1]:0;
  return {maxHp:Math.round(stats.maxHp*(1+v('life'))),speedBonus:(stats.speedBonus||0)+v('stride'),
    cooldownReduction:(stats.cooldownReduction||0)+v('voice'),damageMultiplier:(stats.damageMultiplier||1)*(1+v('edge')),
    incomingDamageMultiplier:(stats.incomingDamageMultiplier??1)*(1-v('fort')),
    vows:{},tribulation:0,cycle:0,ladder:{graces:climb.graces,burdens:climb.burdens}};
}
// What the court itself carries into the fight.
export function ladderFoes(climb){
  const plan=rungPlan(climb.rung,climb.seed),has=id=>climb.burdens.includes(id);
  return {...plan,health:plan.health*(has('neck')?1.35:1),damage:plan.damage*(has('thorn')?1.25:1),
    haste:has('chase')?1.2:1,extra:has('many')?4:0,sealed:has('sealed')};
}
