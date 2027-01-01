import {hasSpells,spellAt,spellKeys,spellRoles} from './spellbook.js';

// 스킬 카드: no skill is ever bought or chosen from a list. Every won fight lays
// out cards drawn by lot, and the build grows out of what the road offers.
// Foes that fall fill the bar of 단련 (욥 23:10); a full bar brings one more draw,
// and that draw is gold. All of it belongs to this journey.
export const masteryLore={name:'내 스킬',ref:'욥 23:10',verse:'그가 나를 단련하신 후에는 내가 정금 같이 나오리라'};
export const lotLore={ref:'잠 16:33',verse:'사람이 제비는 뽑으나 일을 작정하기는 여호와께 있느니라'};
export const bondLore={name:'맺음',ref:'전 4:12',verse:'삼겹 줄은 쉽게 끊어지지 아니하느니라'};
export const lotGrades=['일반','희귀','영웅','전설'];
export const cardRankCap=10,gearCap=15,maxPerkLevel=3,burdenCap=4,burdenCost=.05;
const percent=n=>Math.round(n*100)+'%';
// Each power has three depths; {} in its words is read from the same numbers
// the fight uses, so a card can never promise something else.
const power=(id,name,words,icon,by=[100,135,170])=>({id,name,words,icon,by});
const skill=(id,name,color,icon,step,line,low,high)=>({id,name,color,icon,step,line,
  perks:[...low.map(p=>({...p,tool:id,grade:2})),...high.map(p=>({...p,tool:id,grade:3}))]});
export const masterySkills=[
  skill('strike','평타','#ffd98a','skill:weapon',.025,n=>'평타 피해 +'+percent(n),
    [power('wave','바람 칼날','평타를 세 번 휘두를 때마다 앞으로 바람 칼날이 날아가 적을 꿰뚫습니다. 위력 {}%.','awaken:major-rift'),
     power('rush','몰아치기','평타가 적중할 때마다 2초 동안 공격 속도 +{}%, 열 겹까지 쌓입니다.','skill:tempo',[2,2.6,3.2])],
    [power('fell','끊어 내기','생명이 {}% 이하로 남는 일반 적은 평타에 그대로 쓰러지고, 두 배 세게 날아가 부딪칩니다.','skill:burst',[12,15,18]),
     power('gleam','번뜩임','치명타가 나면 빛의 칼날이 한 번 더 벱니다. 위력 {}%, 0.4초마다.','skill:light')]),
  skill('charge','모아치기','#ff9a5c','awaken:major-stars',.03,n=>'모아치기 피해 +'+percent(n),
    [power('rift','갈라지는 땅','2단계 이상 모아치면 앞으로 땅이 세 번 잇달아 솟습니다. 위력 {}%.','awaken:major-rift'),
     power('breath','깊은 숨','힘을 모으는 속도가 {}% 빨라집니다.','skill:focus',[22,28,34])],
    [power('storm','사방의 바람','3단계 모아치기가 여덟 방향으로 칼바람을 날립니다. 위력 {}%, 2초마다.','skill:split'),
     power('answer','되울리는 함성','모아치기로 적을 쓰러뜨리면 모든 고유기를 {}초 앞당깁니다.','skill:echo',[1.2,1.6,2])]),
  skill('art','공격 고유기','#c9a4ff','skill:fire',.03,n=>'공격 고유기 피해 +'+percent(n),
    [power('ember','남은 불씨','공격 고유기를 쓰면 가까운 적의 자리가 0.5초 뒤 한 번 더 터집니다. 위력 {}%.','awaken:link-collapse'),
     power('well','솟는 샘','공격 고유기가 적중하면 마나 {}를 되찾습니다. 한 번 쓸 때 한 번.','skill:river',[9,12,15])],
    [power('third','세 번째 외침','공격 고유기를 세 번 쓸 때마다 둘레 전체가 크게 울립니다. 위력 {}%.','relic:ramHorn'),
     power('seek','쫓아가는 빛','공격 고유기를 쓰면 빛줄기 {}발이 적을 찾아 날아갑니다.','skill:pierce',[4,5,6])]),
  skill('step','유틸기','#8fe3c8','skill:shield',.02,n=>'유틸기 재사용 시간 −'+percent(n),
    [power('guard','굳센 방패','유틸기를 쓰면 3초 동안 받는 피해가 {}% 줄어듭니다.','relic:shield',[20,25,30]),
     power('haste','불붙은 걸음','유틸기를 쓰면 3초 동안 공격 속도가 {}% 빨라집니다.','skill:dash',[16,21,26])],
    [power('burst','터지는 은혜','유틸기를 쓰면 둘레의 적을 밀어내며 크게 칩니다. 위력 {}%.','skill:burst'),
     power('hone','벼리는 숨','유틸기를 쓰면 3초 동안 주는 피해가 {}% 늘어납니다.','awaken:discipline-counter',[14,18,22])]),
  skill('dash','대시','#8fd6ff','relic:sandal',.02,n=>'대시 충전 '+percent(n)+' 빠르게',
    [power('wake','불길 자취','대시한 길을 따라 불길이 솟아 적을 태웁니다. 위력 {}%, 1.5초마다.','relic:brazier'),
     power('light','가벼운 발','적 {}명을 쓰러뜨릴 때마다 대시 1회를 되찾습니다.','relic:wings',[4,3,2])],
    [power('land','내리찍기','대시가 끝난 자리에 충격이 퍼집니다. 위력 {}%, 1.5초마다.','awaken:link-fault'),
     power('slip','스치는 그림자','대시 뒤 2초 안의 첫 평타는 반드시 치명타입니다. {}초마다.','awaken:major-reprisal',[3,2.2,1.5])])
];
// 맺음: when both halves of a pair are held, a third card can come that binds them.
const bond=(id,name,a,b,color,icon,words)=>({id,name,pair:[a,b],color,icon,words});
export const masteryBonds=[
  bond('firewind','불바람','wave','wake','#ffae6b','skill:fire','바람 칼날이 지나간 자리마다 불길이 솟습니다.'),
  bond('cascade','무너지는 땅','rift','land','#ff9a5c','awaken:link-fault','갈라지는 땅이 한 걸음 더 나아가 크게 무너집니다.'),
  bond('starfall','쏟아지는 별','gleam','seek','#d9c2ff','relic:star','치명타가 나면 빛줄기 두 발이 적을 쫓아갑니다. 1초마다.'),
  bond('stormheart','폭풍의 한가운데','storm','burst','#a7f0dc','awaken:link-orbit','유틸기를 써도 사방의 바람이 입니다. 4초마다.'),
  bond('blazing','타오르는 검','rush','haste','#ffd27a','skill:weapon','몰아치기가 열 겹이면 평타 피해가 15% 늘어납니다.'),
  bond('emberwell','마르지 않는 불씨','ember','well','#c9a4ff','relic:lamp','남은 불씨가 적 셋에게 옮겨붙고, 붙을 때마다 마나 3을 되찾습니다.'),
  bond('unbroken','꺾이지 않는 방패','guard','hone','#8fe3c8','relic:mace','굳센 방패가 켜진 동안 맞으면 둘레의 적에게 되돌려 줍니다. 0.6초마다.'),
  bond('relentless','멈추지 않는 발','light','fell','#8fd6ff','skill:saddle','평타로 적을 쓰러뜨리면 마나 4를 되찾고, 가벼운 발이 두 명으로 셉니다.'),
  bond('echoing','온 땅의 외침','third','answer','#e2b6ff','relic:trumpet','세 번째 외침이 더 멀리 울리고 유틸기를 3초 앞당깁니다.'),
  bond('shadowcut','그림자 속의 숨','slip','breath','#b9c8ff','awaken:major-gravity','대시한 뒤 2초 동안 힘을 모으는 속도가 40% 더 빨라집니다.'),
  // 64차: every power has a second partner from another tool.
  bond('threefold','세 갈래 바람','wave','storm','#ffd98a','skill:split','바람 칼날이 세 갈래로 퍼져 날아갑니다.'),
  bond('ambush','덮치는 그림자','rush','slip','#b9c8ff','skill:tempo','스치는 그림자의 치명타가 몰아치기를 단번에 열 겹으로 채웁니다.'),
  bond('cinderfall','재가 되는 자리','fell','ember','#ff9a5c','skill:fire','평타로 쓰러뜨린 적의 자리가 터져 둘레를 칩니다. 0.5초마다.'),
  bond('whetted','벼린 빛','gleam','hone','#fff1b8','skill:light','벼리는 숨이 켜진 동안에는 번뜩임이 쉬지 않고 납니다.'),
  bond('quake','사방이 갈라지다','rift','third','#e2b6ff','awaken:major-rift','세 번째 외침이 울리면 네 방향으로 땅이 솟습니다.'),
  bond('wellspring','샘 곁의 숨','breath','well','#8fd6ff','skill:river','솟는 샘이 마나를 되찾으면 3초 동안 힘이 두 배 빨리 모입니다.'),
  bond('fleet','함성을 탄 발','answer','light','#8fd6ff','relic:wings','되울리는 함성이 울릴 때마다 대시 1회를 되찾습니다.'),
  bond('comet','꼬리 긴 별','seek','wake','#d9c2ff','relic:star','불길 자취를 남길 때 빛줄기 두 발이 적을 찾아 날아갑니다.'),
  bond('bulwark','내려앉는 방패','guard','land','#8fe3c8','relic:shield','내리찍기가 굳센 방패를 2초 동안 켭니다.'),
  bond('gathering','모여드는 은혜','haste','burst','#a7f0dc','awaken:link-orbit','터지는 은혜가 적을 밀어내지 않고 끌어모으며, 불붙은 걸음이 5초 동안 이어집니다.')
];
const catalog=new Map(masterySkills.map(s=>[s.id,s])),perks=new Map(masterySkills.flatMap(s=>s.perks).map(p=>[p.id,p])),bonds=new Map(masteryBonds.map(b=>[b.id,b]));
export const masterySkill=id=>catalog.get(id),masteryPerk=id=>perks.get(id),masteryBond=id=>bonds.get(id);
export const bondOf=id=>masteryBonds.find(b=>b.pair.includes(id));
export const twinOf=id=>bondOf(id).pair.find(p=>p!==id);
// Every power can be bound two ways.
export const bondsOf=id=>masteryBonds.filter(b=>b.pair.includes(id));
export const twinsOf=id=>bondsOf(id).map(b=>b.pair.find(p=>p!==id));
export const perkValue=(id,level)=>perks.get(id).by[Math.max(1,Math.min(maxPerkLevel,level))-1];
export const perkWords=(id,level=1)=>perks.get(id).words.replace('{}',perkValue(id,level));
export const shortLine=(id,rank)=>masteryLine(id,rank).replace(catalog.get(id).name+' ','');
export function masteryLine(id,rank){const s=catalog.get(id);return s.line(s.step*Math.min(gearCap,rank))}

const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const whole=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
// How many foes turn a draw to gold: about two draws in each church.
export const goldGoal=filled=>Math.min(110,55+4*filled);
const worth={normal:1,elite:5,mid:7,boss:12};
export const temperFrom=(enemy,kind)=>enemy.boss||enemy.midBoss||enemy.title||enemy.elite?worth[kind]||worth.elite:worth.normal;

export function normalizeMastery(run){
  const saved=plain(run.mastery)?run.mastery:{},ranks={},held={};
  for(const {id} of masterySkills){const n=whole(saved.ranks?.[id],cardRankCap);if(n)ranks[id]=n}
  if(plain(saved.perks))for(const id of perks.keys()){const n=whole(saved.perks[id],maxPerkLevel);if(n)held[id]=n}
  const bound=(Array.isArray(saved.bonds)?[...new Set(saved.bonds)]:[]).filter(id=>bonds.has(id)&&bonds.get(id).pair.every(p=>held[p]));
  const filled=whole(saved.filled,999);
  // A journey begun before the cards existed opens with a few of them.
  const due=run.mastery?whole(saved.due,9):run.kills>0?Math.min(5,1+Math.floor(run.kills/50)):0;
  return run.mastery={ranks,perks:held,bonds:bound,burden:whole(saved.burden,burdenCap),
    xp:whole(saved.xp,goldGoal(filled)-1),filled,wins:whole(saved.wins,9999),golden:whole(saved.golden,9),due,drawn:whole(saved.drawn,9999),roll:whole(saved.roll,9999)};
}
const store=run=>run.mastery||normalizeMastery(run);
export const masteryProgress=run=>{const m=store(run);return {xp:m.xp,goal:goldGoal(m.filled),golden:m.golden,filled:m.filled,drawn:m.drawn}};
// Returns true when this foe filled the bar: one more draw, and a golden one.
export function temper(run,enemy,kind,bonus=0){
  const m=store(run);
  m.xp+=temperFrom(enemy,kind)+bonus;
  if(m.xp<goldGoal(m.filled))return false;
  m.xp-=goldGoal(m.filled);m.filled++;m.golden=Math.min(9,m.golden+1);
  m.xp=Math.min(m.xp,goldGoal(m.filled)-1);
  if(!dealLot(run)){m.golden=0;return false}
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
export const lotRandom=seed=>{let turn=0;return ()=>hash(seed+'|'+turn++)/4294967296};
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
export const cardRank=(run,id)=>store(run).ranks[id]||0;
export const rankOf=(run,id,extra={})=>Math.min(gearCap,cardRank(run,id)+(extra[id]||0));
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

export const perkLevel=(run,id)=>store(run).perks[id]||0;
export const hasBond=(run,id)=>store(run).bonds.includes(id);
export const readyBonds=run=>masteryBonds.filter(b=>!hasBond(run,b.id)&&b.pair.every(p=>perkLevel(run,p)));
export const lotDue=run=>store(run).due>0&&lotOptions(run).length>0;
export const lotGolden=run=>store(run).golden>0;
// A won fight. Every second ordinary room deals three cards, beginning with
// the first; an elite, a mid-boss or a church lord always does.
export function winLot(run,kind){
  const m=store(run);
  if(kind==='elite'||kind==='mid'||kind==='boss')return dealLot(run);
  return m.wins++%2===0&&dealLot(run);
}
export function dealLot(run,count=1){
  const m=store(run);m.due=Math.min(9,m.due+count);
  if(!lotOptions(run).length)m.due=0;
  return m.due>0;
}
// Three cards. They stay the same after a reload; only a drawn lot changes them.
export function lotOptions(run){
  const m=store(run);
  if(!m.due)return [];
  const golden=m.golden>0,random=lotRandom([run.graceSeed||run.map?.seed||'road',m.drawn,m.roll,golden?'gold':''].join('/'));
  const cards=[],pick=list=>list[Math.floor(random()*list.length)],room=id=>cardRankCap-cardRank(run,id);
  const weighed=(list,weigh)=>{
    let left=random()*list.reduce((sum,x)=>sum+weigh(x),0);
    return list.find(x=>(left-=weigh(x))<0)||list.at(-1);
  };
  const tools=()=>masterySkills.filter(s=>room(s.id)>0&&!cards.some(c=>c.gives?.some(([id])=>id===s.id)));
  const raise=(mine,luck)=>{
    let list=tools();if(!list.length)return null;
    if(mine){const known=list.filter(s=>m.ranks[s.id]||s.perks.some(p=>m.perks[p.id]));if(known.length)list=known}
    const tool=pick(list),others=list.filter(s=>s!==tool),n=Math.min(room(tool.id),2*(luck>1?3:luck+1));
    if(luck===1&&m.burden<burdenCap&&room(tool.id)>4&&random()<.20&&!cards.some(c=>c.kind==='narrow'))return {kind:'narrow',grade:1,gives:[[tool.id,Math.min(6,room(tool.id))]]};
    if(luck===1&&others.length&&random()<.40){const other=pick(others);return {kind:'pair',grade:1,gives:[[tool.id,Math.min(2,room(tool.id))],[other.id,Math.min(2,room(other.id))]]}}
    return {kind:'rank',grade:Math.min(2,luck),gives:[[tool.id,n]]};
  };
  const strengthen=luck=>{
    const free=[...perks.values()].filter(p=>(m.perks[p.id]||0)<maxPerkLevel&&!cards.some(c=>c.perk===p.id));
    const list=free.filter(p=>m.perks[p.id]||p.grade<=luck&&(luck<3||p.grade===3));
    if(!list.length)return null;
    // A power already held, or the missing half of a pair, comes a little sooner.
    const p=weighed(list,q=>m.perks[q.id]?1.5:twinsOf(q.id).some(t=>m.perks[t])?2.2:1);
    return {kind:'perk',grade:Math.max(2,luck,m.perks[p.id]?2:p.grade),perk:p.id,level:(m.perks[p.id]||0)+1};
  };
  const bind=()=>{
    const list=readyBonds(run).filter(b=>!cards.some(c=>c.bond===b.id));
    return list.length?{kind:'bond',grade:3,bond:pick(list).id}:null;
  };
  const turn=()=>{
    if(!hasSpells(run)||cards.some(c=>c.kind==='verse'))return null;
    const slot=Math.floor(random()*3),now=run.spells[slot].role,role=(now+1+Math.floor(random()*2))%3;
    return {kind:'verse',grade:1,slot,role};
  };
  for(let i=0;i<3;i++){
    const roll=random();
    let luck=roll>.90?3:roll>.62?2:roll>.30?1:0;
    if(golden)luck=Math.max(i===1?2:1,roll>.84?3:roll>.45?2:1);
    else if(i===2&&cards.every(c=>!c.grade))luck=Math.max(1,luck);
    let card=null;
    if((luck>1||i===1)&&random()<(luck>2?.8:.34))card=bind();
    if(!card&&luck>1)card=strengthen(luck)||strengthen(2);
    if(!card&&luck===1&&random()<.22)card=turn();
    // One card speaks to the build already begun.
    card||=raise(i===0,luck)||strengthen(3)||strengthen(2)||bind();
    if(card)cards.push(card);
  }
  return cards.map(c=>({...c,id:c.perk||c.bond||(c.kind==='verse'?'verse:'+c.slot+':'+c.role:c.kind+':'+c.gives.map(g=>g.join('+')).join(','))}));
}
export function chooseLot(run,id){
  const card=lotOptions(run).find(c=>c.id===id),m=store(run);
  if(!card)return null;
  if(card.perk)m.perks[card.perk]=card.level;
  else if(card.bond)m.bonds.push(card.bond);
  else if(card.kind==='verse')run.spells[card.slot].role=card.role;
  else for(const [tool,n] of card.gives)m.ranks[tool]=Math.min(cardRankCap,(m.ranks[tool]||0)+n);
  if(card.kind==='narrow')m.burden++;
  if(m.golden)m.golden--;
  m.due--;m.drawn++;m.roll=0;
  return card;
}
export function redrawLot(run){
  if(!lotDue(run)||!(run.rerolls>0))return false;
  run.rerolls--;store(run).roll++;return true;
}
export function cardName(run,card){
  if(card.perk)return perks.get(card.perk).name;
  if(card.bond)return bonds.get(card.bond).name;
  if(card.kind==='verse')return spellKeys[card.slot]+' 주문 · '+spellRoles[card.role];
  return card.gives.map(([id,n])=>catalog.get(id).name+' +'+n).join(' · ');
}
export const verseChange=(run,card)=>{const from=spellAt(run,card.slot);return from.label+' 주문을 '+spellRoles[from.role]+'에서 '+spellRoles[card.role]+(card.role?'로 바꿉니다.':'으로 바꿉니다.')};

export function masteryBuild(run,items=[]){
  const m=store(run),extra=gearRanks(items),ranks={},held={...m.perks},bound={};let total=0,powers=0;
  for(const {id} of masterySkills){const rank=rankOf(run,id,extra);if(rank){ranks[id]=rank;total+=rank}}
  for(const id in held)powers+=1+.4*(held[id]-1);
  for(const id of m.bonds){bound[id]=true;powers+=1.2}
  return total||powers||m.burden?{ranks,perks:held,bonds:bound,burden:m.burden,answer:masteryAnswer(total,powers)}:null;
}
// The road grows as hard as the pilgrim does. A scattered build only keeps up;
// a sharpened one runs ahead.
export const masteryAnswer=(total,powers)=>({life:1+.0075*total+.013*powers,damage:1+.0104*total+.010*powers});
