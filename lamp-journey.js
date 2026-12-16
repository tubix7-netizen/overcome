// A lamp stays with the pilgrim for one journey. Only its choice and won
// trials persist. The live encounter, including the timer, starts at the door.
export const lamps={
  tide:{name:'물결의 등불',color:'#6ff6ed',sound:'lampTide',style:'연타와 돌파',
    action:'기본 공격 3회 적중 후 대시하면 적을 꿰뚫는 파도가 나갑니다.',ranks:['파도의 폭 확대','되돌아오는 파도']},
  echo:{name:'여명의 등불',color:'#ffb563',sound:'lampEcho',style:'회피와 반격',
    action:'완벽 회피나 대시 반사에 성공하면 남겨진 잔상이 폭발합니다.',ranks:['폭발 범위 확대','한 번 더 폭발']},
  star:{name:'별의 등불',color:'#ceb0ff',sound:'lampStar',style:'고유기와 유도탄',
    action:'고유기로 모은 별을 다음 기본 공격에 발사합니다. 고유기 해금 전엔 기본 4회 적중으로 충전합니다.',ranks:['별 최대 3개','첫 충전 때 별 2개']}
};
const validLamp=id=>typeof id==='string'&&Object.hasOwn(lamps,id);
export const hasLamp=run=>validLamp(run?.lamp);
export function normalizeLamp(run){
  if(!hasLamp(run)){delete run.lamp;delete run.lampTrials;return}
  run.lampTrials=Number.isSafeInteger(run.lampTrials)?Math.max(0,run.lampTrials):0;
}
export function lightLamp(run,id){
  if(!validLamp(id)||hasLamp(run)||run.phase!=='hub'||run.map)return false;
  run.lamp=id;
  run.lampTrials=0;
  return true;
}
export function lampRank(run){
  if(!hasLamp(run))return 0;
  const seals=run.clearedChurches.length;
  return seals>=3||run.lampTrials>=5?3:seals>=1||run.lampTrials>=2?2:1;
}
export function nextFlame(run){
  const rank=lampRank(run);
  if(!rank)return '';
  if(rank===3)return '등불 완성';
  const left=(rank===1?2:5)-run.lampTrials;
  const areas=(rank===1?1:3)-run.clearedChurches.length;
  return '불씨 '+left+'개 또는 교회 '+areas+'곳 더 정화';
}
export const trials={
  path:{name:'빛의 발자국',goal:'금빛 불씨 3개 밟기',radius:1.05},
  keep:{name:'등대지기',goal:'금빛 원 안에 총 4초 머물기',radius:1.95},
  rush:{name:'질풍',goal:'6초 안에 적 4명 처치'}
};

// At the first fork one entrance always has a challenge. Other signs are
// stable across reloads, without disclosing the types of unexplored rooms.
export function trialAt(run,room){
  if(!hasLamp(run)||!run.map||room?.kind!=='normal'||room.cleared)return null;
  const entry=run.map.rooms.find(q=>q.kind==='entry');
  const index=entry?.neighbors.indexOf(room.id)??-1;
  if(index>=0)return index===run.map.seed%entry.neighbors.length?'path':null;
  return ['keep','rush',null,'path',null,'rush','keep'][room.layoutSeed%7]||null;
}

function stationsFor(world,origin,seed,amount){
  const points=[];
  let previous=origin;
  for(let i=0;i<amount;i++){
    let best=null,bestScore=-Infinity;
    // Long halls put the entrance more than 13 units from the centre.
    // Start near the door and lead the player inward along traversable ground.
    for(let j=0;j<32;j++){
      const angle=(seed%100)/16+i*2.14+j*2.4;
      const radius=3.15+j%5*.52;
      const x=previous.x+Math.sin(angle)*radius,z=previous.z+Math.cos(angle)*radius;
      if(!world.canWalk(x,z,.56)||points.some(p=>Math.hypot(p.x-x,p.z-z)<2.65))continue;
      const gap=Math.hypot(x-previous.x,z-previous.z);
      const score=-Math.abs(gap-4.2)-Math.hypot(x,z)*.42-j*.026;
      if(score<=bestScore)continue;
      const path=world.findPath(previous.x,previous.z,x,z);
      if(!path.length||Math.hypot(path.at(-1).x-x,path.at(-1).z-z)>.75)continue;
      best={x,z};bestScore=score;
    }
    if(!best)break;
    points.push(best);previous=best;
  }
  return points;
}

export function beginTrial(run,room,world,hero){
  let id=trialAt(run,room);
  if(!id)return null;
  const count=id==='path'?3:id==='keep'?1:0;
  const stations=stationsFor(world,hero,room.layoutSeed,count);
  if(stations.length<count)id='rush';
  return {id,stations,step:0,kills:[],won:false};
}
export function trialKill(t,now){
  if(t?.id!=='rush'||t.won)return;
  t.kills=t.kills.filter(at=>now-at<=6);t.kills.push(now);
  t.won=t.kills.length>=4;
}
export function stepTrial(t,hero,dt){
  if(!t||t.won||t.id==='rush'||dt<=0)return;
  const p=t.stations[t.id==='keep'?0:t.step];
  if(Math.hypot(hero.x-p.x,hero.z-p.z)>trials[t.id].radius)return;
  if(t.id==='path'){t.won=++t.step>=3;return}
  t.step=Math.min(4,t.step+dt);t.won=t.step>=4;
}
export function trialProgress(t,now){
  if(t.won)return '불씨 확보 · 전투를 마치세요';
  if(t.id==='keep')return '금빛 원 지키기  '+Math.floor(t.step*10)/10+' / 4초';
  if(t.id==='path')return '금빛 불씨 밟기  '+t.step+' / 3';
  return '6초 안에 처치  '+t.kills.filter(at=>now-at<=6).length+' / 4';
}
// Award only on the room's first clear. A retreat restores the snapshot
// taken on entry, including both lamp progress and any earned rerolls.
export function settleTrial(run,room,won){
  if(!won||!trialAt(run,room)||room.emberClaimed)return '';
  room.emberClaimed=true;
  const before=lampRank(run);
  run.lampTrials++;
  if(before<lampRank(run))return lamps[run.lamp].ranks[before-1];
  if(before===3&&run.lampTrials%3===0){
    run.rerolls=(run.rerolls||0)+1;
    return '은혜 다시 뽑기 +1회';
  }
  return before===3?'불씨 누적 '+run.lampTrials+'개':'불씨 '+run.lampTrials+' / '+(before===1?2:5);
}
