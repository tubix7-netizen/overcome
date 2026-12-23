// 단련 (욥 23:10): every foe that falls tempers the pilgrim. A full bar is one
// point, spent at once on one of five tools. The third and the seventh rank of
// a tool open a fork: one of two powers, exchanged freely between fights.
// It belongs to this journey, so each road can be walked with another build.
export const masteryLore={name:'단련',ref:'욥 23:10',verse:'그가 나를 단련하신 후에는 내가 정금 같이 나오리라'};
export const maxRank=10,gearCap=15,forks=[3,7];
const percent=n=>Math.round(n*100)+'%';
const perk=(id,name,words,icon)=>({id,name,words,icon});
const skill=(id,name,color,icon,step,line,...tiers)=>({id,name,color,icon,step,line,tiers});
export const masterySkills=[
  skill('strike','평타','#ffd98a','skill:weapon',.025,n=>'평타 피해 +'+percent(n),
    [perk('wave','바람을 가르는 날','평타를 세 번 휘두를 때마다 앞으로 바람 칼날이 날아가 적을 꿰뚫습니다.','awaken:major-rift'),
     perk('rush','몰아치기','평타가 적중할 때마다 2초 동안 공격 속도 +2%, 열 겹까지 쌓입니다.','skill:tempo')],
    [perk('fell','끊어 내기','생명이 12% 이하로 남는 일반 적은 평타에 그대로 쓰러지고, 두 배 세게 날아가 부딪칩니다.','skill:burst'),
     perk('gleam','번뜩임','치명타가 나면 빛의 칼날이 한 번 더 벱니다. 0.4초마다.','skill:light')]),
  skill('charge','모아치기','#ff9a5c','awaken:major-stars',.03,n=>'모아치기 피해 +'+percent(n),
    [perk('rift','갈라지는 땅','2단계 이상 모아치면 앞으로 땅이 세 번 잇달아 솟습니다.','awaken:major-rift'),
     perk('breath','깊은 숨','힘을 모으는 속도가 22% 빨라집니다.','skill:focus')],
    [perk('storm','사방의 바람','3단계 모아치기가 여덟 방향으로 칼바람을 날립니다. 2초마다.','skill:split'),
     perk('answer','되울리는 함성','모아치기로 적을 쓰러뜨리면 모든 고유기를 1.2초 앞당깁니다.','skill:echo')]),
  skill('art','공격 고유기','#c9a4ff','skill:fire',.03,n=>'공격 고유기 피해 +'+percent(n),
    [perk('ember','남은 불씨','공격 고유기를 쓰면 가까운 적의 자리가 0.5초 뒤 한 번 더 터집니다.','awaken:link-collapse'),
     perk('well','솟는 샘','공격 고유기가 적중하면 마나 9를 되찾습니다. 한 번 쓸 때 한 번.','skill:river')],
    [perk('third','세 번째 외침','공격 고유기를 세 번 쓸 때마다 둘레 전체가 크게 울립니다.','relic:ramHorn'),
     perk('seek','쫓아가는 빛','공격 고유기를 쓰면 빛줄기 네 발이 적을 찾아 날아갑니다.','skill:pierce')]),
  skill('step','유틸기','#8fe3c8','skill:shield',.02,n=>'유틸기 재사용 시간 −'+percent(n),
    [perk('guard','굳센 방패','유틸기를 쓰면 3초 동안 받는 피해가 20% 줄어듭니다.','relic:shield'),
     perk('haste','불붙은 걸음','유틸기를 쓰면 3초 동안 공격 속도가 16% 빨라집니다.','skill:dash')],
    [perk('burst','터지는 은혜','유틸기를 쓰면 둘레의 적을 밀어내며 크게 칩니다.','skill:burst'),
     perk('hone','벼리는 숨','유틸기를 쓰면 3초 동안 주는 피해가 14% 늘어납니다.','awaken:discipline-counter')]),
  skill('dash','대시','#8fd6ff','relic:sandal',.02,n=>'대시 충전 '+percent(n)+' 빠르게',
    [perk('wake','불길 자취','대시한 길을 따라 불길이 솟아 적을 태웁니다. 1.5초마다.','relic:brazier'),
     perk('light','가벼운 발','적 셋을 쓰러뜨릴 때마다 대시 1회를 되찾습니다.','relic:wings')],
    [perk('land','내리찍기','대시가 끝난 자리에 충격이 퍼집니다. 1.5초마다.','awaken:link-fault'),
     perk('slip','스치는 그림자','대시 뒤 2초 안의 첫 평타는 반드시 치명타입니다. 3초마다.','awaken:major-reprisal')])
];
const catalog=new Map(masterySkills.map(s=>[s.id,s]));
export const masterySkill=id=>catalog.get(id);
const whole=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
export const maxPoints=masterySkills.length*maxRank;
// The first point falls in the first room; later ones take a little longer.
export const goalFor=level=>7+level;
const worth={normal:1,elite:5,mid:7,boss:12};
export const temperFrom=(enemy,kind)=>enemy.boss||enemy.midBoss||enemy.title||enemy.elite?worth[kind]||worth.elite:worth.normal;

export function normalizeMastery(run){
  const saved=run.mastery&&typeof run.mastery==='object'&&!Array.isArray(run.mastery)?run.mastery:{};
  // A journey begun before 단련 existed is given what its victories were worth.
  if(!run.mastery&&run.kills>0){
    let xp=Math.round(Math.min(9999,run.kills)*1.15),level=0;
    while(level<maxPoints&&xp>=goalFor(level))xp-=goalFor(level++);
    return run.mastery={level,xp:level<maxPoints?xp:0,ranks:{},forks:{},lots:normalizeLots()};
  }
  const level=whole(saved.level,maxPoints),ranks={},forksKept={};
  let left=level;
  for(const {id} of masterySkills){
    const rank=Math.min(left,whole(saved.ranks?.[id],maxRank));
    if(rank){ranks[id]=rank;left-=rank}
  }
  for(const {id,tiers} of masterySkills)for(const [i,pair] of tiers.entries()){
    const pick=saved.forks?.[id+i];
    if(pair.some(p=>p.id===pick))forksKept[id+i]=pick;
  }
  return run.mastery={level,xp:level<maxPoints?whole(saved.xp,goalFor(level)-1):0,ranks,forks:forksKept,lots:normalizeLots(saved.lots)};
}
const store=run=>{
  if(!run.mastery)return normalizeMastery(run);
  run.mastery.lots??=normalizeLots();return run.mastery;
};
export const spentPoints=run=>Object.values(store(run).ranks).reduce((a,b)=>a+b,0);
export const freePoints=run=>store(run).level-spentPoints(run);
export const masteryProgress=run=>{const m=store(run),full=m.level>=maxPoints;return {level:m.level,xp:full?1:m.xp,goal:full?1:goalFor(m.level),full,points:freePoints(run)}};
// Returns how many points this foe brought.
export function temper(run,enemy,kind,bonus=0){
  const m=store(run);let won=0;
  if(m.level>=maxPoints)return 0;
  m.xp+=temperFrom(enemy,kind)+bonus;
  while(m.level<maxPoints&&m.xp>=goalFor(m.level)){m.xp-=goalFor(m.level);m.level++;won++}
  if(m.level>=maxPoints)m.xp=0;
  return won;
}
export function raiseMastery(run,id){
  const m=store(run);
  if(!catalog.has(id)||freePoints(run)<1||(m.ranks[id]||0)>=maxRank)return false;
  m.ranks[id]=(m.ranks[id]||0)+1;
  return true;
}
export function resetMastery(run){
  if(!spentPoints(run))return false;
  store(run).ranks={};
  return true;
}
export function chooseFork(run,id,tier,pick,extra={}){
  const pair=catalog.get(id)?.tiers[tier];
  if(!pair?.some(p=>p.id===pick)||rankOf(run,id,extra)<forks[tier])return false;
  store(run).forks[id+tier]=pick;
  return true;
}

// 단련의 결: rare and finer gear raises one or two tools past the tenth rank.
// It is read from the piece itself, so older finds already carry it.
const grain={rare:[1],epic:[2],set:[2],legend:[2,1],transcend:[3,1],origin:[3,2]};
function hash(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);
  return (h^h>>>16)>>>0;
}
export function gearMastery(item){
  const raise=grain[item?.rar];
  if(!raise||typeof item.id!=='string')return [];
  let k=hash('temper|'+item.id+'|'+item.slot)%masterySkills.length;
  return raise.map((n,i)=>{
    if(i)k=(k+1+hash(item.slot+'#'+item.id)%(masterySkills.length-1))%masterySkills.length;
    return {id:masterySkills[k].id,n};
  });
}
export function gearRanks(items=[]){
  const extra={};
  for(const item of items)for(const {id,n} of gearMastery(item))extra[id]=(extra[id]||0)+n;
  return extra;
}
export const gearMasteryText=item=>gearMastery(item).map(({id,n})=>catalog.get(id).name+' +'+n).join(' · ');
export const rankOf=(run,id,extra={})=>Math.min(gearCap,(store(run).ranks[id]||0)+(store(run).lots.ranks[id]||0)+(extra[id]||0));
// How much a set of worn pieces helps the tools this pilgrim really uses.
export function masteryWorth(run,items){
  const extra=gearRanks(items),ranks=run.mastery?.ranks||{};
  return Object.entries(extra).reduce((sum,[id,n])=>sum+Math.min(n,gearCap-(ranks[id]||0))*(.004+.002*(ranks[id]||0)),0);
}
// 한 번에: several foes felled by one stroke temper the pilgrim further.
export function createSweepCount(){
  let at=-9,count=0;
  return {
    add(time){count=time-at<.30?count+1:1;at=time;return count},
    reset(){at=-9;count=0}
  };
}
export const sweepWords=['','','','한 번에 셋','한 번에 넷','한 번에 다섯'];
export const sweepBonus=count=>count===3?2:count>3?1:0;
// Forks that are open and still wait for a choice.
export const openForks=(run,extra={})=>masterySkills.flatMap(s=>forks.flatMap((at,i)=>rankOf(run,s.id,extra)>=at&&!store(run).forks[s.id+i]?[{id:s.id,tier:i}]:[]));

export function masteryBuild(run,items=[]){
  const extra=gearRanks(items),ranks={},perks={};let total=0;
  for(const id of store(run).lots.perks)perks[id]=true;
  for(const {id} of masterySkills){
    const rank=rankOf(run,id,extra);
    if(!rank)continue;
    ranks[id]=rank;total+=rank;
    forks.forEach((at,i)=>{const pick=store(run).forks[id+i];if(pick&&rank>=at)perks[pick]=true});
  }
  return total||store(run).lots.perks.length?{ranks,perks,answer:masteryAnswer(total,Object.keys(perks).length)}:null;
}

// 제비 뽑기: a room that brings no level still brings three cards, drawn by lot.
// They raise a tool, two tools at once, or bring a power without its fork, so
// both sides of a fork can meet in one build.
export const lotLore={ref:'잠 16:33',verse:'사람이 제비는 뽑으나 일을 작정하기는 여호와께 있느니라'};
export const lotGrades=['일반','희귀','영웅','전설'];
const lotRankCap=6,lotPerkCap=6,allPerks=masterySkills.flatMap(s=>s.tiers.flatMap((pair,tier)=>pair.map(p=>({...p,tool:s.id,tier}))));
export const masteryPerk=id=>allPerks.find(p=>p.id===id);
function normalizeLots(saved){
  saved=saved&&typeof saved==='object'?saved:{};
  const ranks={};
  for(const {id} of masterySkills){const n=whole(saved.ranks?.[id],lotRankCap);if(n)ranks[id]=n}
  const perks=Array.isArray(saved.perks)?[...new Set(saved.perks)].filter(masteryPerk).slice(0,lotPerkCap):[];
  return {due:saved.due===true,drawn:whole(saved.drawn,9999),roll:whole(saved.roll,9999),ranks,perks};
}
export const lotRank=(run,id)=>store(run).lots.ranks[id]||0;
export const lotPerk=(run,id)=>store(run).lots.perks.includes(id);
export const lotDue=run=>store(run).lots.due;
export function dealLot(run){
  const lots=store(run).lots;
  lots.due=true;if(!lotOptions(run).length)lots.due=false;
  return lots.due;
}
// The same three cards after a reload; only a drawn lot changes them.
export function lotOptions(run){
  const m=store(run),lots=m.lots;
  if(!lots.due)return [];
  let turn=0;const seed=[run.graceSeed||run.map?.seed||'road',lots.drawn,lots.roll].join('/');
  const random=()=>hash(seed+'|'+turn++)/4294967296;
  const room=id=>lotRankCap-lotRank(run,id),open=()=>masterySkills.filter(s=>room(s.id)>0&&!cards.some(c=>c.kind==='rank'&&c.gives[0][0]===s.id));
  const cards=[],pick=list=>list[Math.floor(random()*list.length)];
  const used=masterySkills.filter(s=>rankOf(run,s.id)>0).map(s=>s.id);
  const rankCard=(tool,n)=>({kind:'rank',grade:n-1,gives:[[tool.id,Math.min(n,room(tool.id))]]});
  for(let i=0;i<3;i++){
    // and one is always better than common, so there is something to weigh.
    const roll=random(),luck=Math.max(i===2&&cards.every(c=>!c.grade)?1:0,roll>.95?3:roll>.80?2:roll>.50?1:0);
    const perks=allPerks.filter(p=>!lots.perks.includes(p.id)&&m.forks[p.tool+p.tier]!==p.id&&!cards.some(c=>c.perk===p.id));
    if(luck>1&&lots.perks.length<lotPerkCap&&perks.length&&!cards.some(c=>c.perk)){cards.push({kind:'perk',grade:luck===3&&perks.some(p=>p.tier)?3:2,perk:pick(luck===3&&perks.some(p=>p.tier)?perks.filter(p=>p.tier):perks.filter(p=>!p.tier).length?perks.filter(p=>!p.tier):perks).id});continue}
    // One card always speaks to the build already begun.
    const list=open();if(!list.length)break;
    const mine=i===0&&list.filter(s=>used.includes(s.id)),tool=pick(mine&&mine.length?mine:list);
    const other=list.filter(s=>s!==tool);
    if(luck===1&&other.length&&random()<.45){cards.push({kind:'pair',grade:1,gives:[[tool.id,1],[pick(other).id,1]]});continue}
    cards.push(rankCard(tool,luck+1>3?3:luck+1));
  }
  return cards.map(c=>({...c,id:c.perk||c.kind+':'+c.gives.map(g=>g.join('+')).join(',')}));
}
export function chooseLot(run,id){
  const card=lotOptions(run).find(c=>c.id===id),lots=store(run).lots;
  if(!card)return null;
  if(card.perk)lots.perks.push(card.perk);
  else for(const [tool,n] of card.gives)lots.ranks[tool]=Math.min(lotRankCap,(lots.ranks[tool]||0)+n);
  lots.due=false;lots.drawn++;lots.roll=0;
  return card;
}
export function redrawLot(run){
  if(!lotDue(run)||!(run.rerolls>0))return false;
  run.rerolls--;store(run).lots.roll++;return true;
}
// The road grows as hard as the pilgrim does. A scattered build only keeps up;
// a sharpened one runs ahead.
export const masteryAnswer=(total,powers)=>({life:1+.0068*total+.012*powers,damage:1+.0078*total+.006*powers});
export function masteryLine(id,rank){const s=catalog.get(id);return s.line(s.step*Math.min(gearCap,rank))}
