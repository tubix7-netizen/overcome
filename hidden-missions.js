import {roomRandom} from './pilgrimage-economy.js';
import {drawModel} from './models.js';
import {awardScriptureMilestones} from './scripture-milestones.js';

const stories={
  lamps:{
    title:'골목 끝의 등불',speaker:'등잔지기',clue:'그을린 등잔받침',start:'등불을 잇기',reward:'정금 조각 2개',
    opening:[
      ['guide','바람이 불 때 불씨를 한 곳에 모았더니, 저 골목 끝에서 오는 이들이 길을 잃었어.'],
      ['hero','받침마다 심지 자국이 다르군요. 어느 쪽부터 옮길까요?'],
      ['guide','한 줄, 두 줄, 세 줄 순서야. 받침 곁에서 불을 붙여 줘. 순서가 엇나가면 첫 등잔부터 다시 켜면 돼.']
    ],
    closing:[
      ['hero','마지막 심지를 켰어요. 골목 끝에서 길을 보고 돌아온 사람이 있네요.'],
      ['guide','보여! 이제 돌아오는 사람에게도 길이 보이겠어. 공방에서 쓸 조각이야. 받아 줘.']
    ]
  },
  water:{
    title:'성벽 아래의 물동이',speaker:'물을 긷는 이',clue:'돌 틈의 물동이',start:'물동이 들기',reward:'골드 35',
    opening:[
      ['hero','누가 돌 틈에 빈 물동이를 놓아두었네요.'],
      ['guide','성벽 아래 기다리는 이들에게 물을 좀 전해 주겠니? 샘에서 채우고 맞은편 돌상까지 가져가면 돼.'],
      ['hero','잿바람이 어디로 도는지 보이네요. 대시하면 물을 쏟을 테니 천천히 돌아갈게요.']
    ],
    closing:[
      ['guide','물이 도착했구나! 이 컵으로 가장 먼 길을 온 사람부터 나누자.'],
      ['hero','다음 사람도 샘을 찾도록 빈 물동이는 잘 보이는 곳에 놓아둘게요.']
    ]
  },
  loom:{
    title:'자줏빛 베틀',speaker:'대장장이 우리',clue:'고쳐 놓은 베틀',start:'천 짜기',reward:'정금 조각 3개',
    opening:[
      ['guide','쉼터에 보낼 천을 짜려는데 발판이 부러졌다지 뭐야. 쇠고리는 고쳤어. 무늬 좀 맞춰 주겠나?'],
      ['hero','견본 조각에 세 칸이 있네요. 어느 발판을 밟아야 하죠?'],
      ['guide','왼발판은 왼쪽 두 칸, 오른발판은 오른쪽 두 칸, 가운데는 세 칸 모두 흰실과 자줏실을 뒤집지. 한 번 더 밟으면 돌아와.'],
      ['hero','견본과 같은 무늬가 되면 북이 지나가겠군요. 한 줄 짜 볼게요!']
    ],
    closing:[
      ['hero','북이 쏙 지나갔어요! 이 폭이면 작은 담요 한 장은 나오겠죠?'],
      ['guide','넉넉하지. 오늘 밤은 문간에 앉은 파수꾼도 무릎을 덮겠네. 자, 남은 정금 조각은 자네 몫이야.']
    ]
  }
};

const station=(point,index,label,action)=>({...point,index,type:'missionStation',label,action});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const missionByChurch={ephesus:'lamps',smyrna:'water',thyatira:'loom'};
// Bits run from the left edge of the cloth to the right. Each treadle lifts its own heddles.
const threads=[4,2,1];
const treadles=[
  {label:'왼발판',mask:6},{label:'가운데 발판',mask:7},{label:'오른발판',mask:3}
];
const loomSamples=[1,2,4,5]; // Each sample needs at least two different treadles.
const clothNames=Array.from({length:8},(_,mask)=>threads.map(bit=>mask&bit?'자주':'흰').join('·'));

export function hiddenMissionFor(church,map,room){
  const id=missionByChurch[church];
  if(!id||!map||room.kind!=='normal')return null;
  const draw=roomRandom(map.seed,'side chamber '+id);
  // Preserve the original draw sequence for pre-update saves.
  if(map.grid?!map.sideStory:draw()>=.46)return null;
  const eligible=map.rooms.filter(q=>q.kind==='normal'&&!q.hiddenCache).sort((a,b)=>a.id-b.id);
  return eligible[Math.floor(draw()*eligible.length)]?.id===room.id?id:null;
}

// Select distinct, walk-connected positions with clearance from thresholds and scenery.
function missionSites(world,room,clustered){
  const rand=roomRandom(room.layoutSeed,'mission stations'),sites=[];
  for(let z=-world.bounds.halfZ+1;z<world.bounds.halfZ-1;z+=1.15){
    for(let x=-world.bounds.halfX+1;x<world.bounds.halfX-1;x+=1.15){
      const spot={x,z};
      if(world.canWalk(x,z,.66)&&world.doors.every(d=>distance(spot,d)>2.5)&&
        world.hazards.every(h=>distance(spot,h)>(h.r||1)+.85)&&
        world.props.every(p=>distance(spot,p)>(p.radius||.45)+.8)&&
        world.objects.every(p=>distance(spot,p)>1.6))sites.push(spot);
    }
  }
  // Shuffle first so the same seed can select different corners in repeated room shapes.
  for(let i=sites.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [sites[i],sites[j]]=[sites[j],sites[i]];
  }
  const chosen=[];
  while(chosen.length<4&&sites.length){
    const origin=chosen.length?chosen:[world.spawn];
    if(clustered&&chosen.length)sites.sort((a,b)=>distance(chosen[0],a)-distance(chosen[0],b));
    else sites.sort((a,b)=>Math.min(...origin.map(q=>distance(q,b)))-Math.min(...origin.map(q=>distance(q,a))));
    const candidate=sites.shift();
    if(!chosen.every(p=>distance(p,candidate)>2.8)){
      if(clustered)continue;
      break;
    }
    if(world.findPath(world.spawn.x,world.spawn.z,candidate.x,candidate.z).length)chosen.push(candidate);
  }
  return chosen.length===4?chosen:null;
}

export function prepareHiddenMission(state,room,world){
  const id=hiddenMissionFor(state.run.church,state.run.map,room);
  const litRoute=id==='lamps'&&room.hiddenMission?.step===3;
  if(!id||(state.completedSideMissions?.[id]===true&&!litRoute))return null;
  const sites=missionSites(world,room,id==='loom');
  if(!sites)return null;
  const story=stories[id],stations=[station(sites[0],0,story.clue,'살피기')];
  if(id==='lamps'){
    ['한 줄','두 줄','세 줄'].forEach((mark,i)=>stations.push(station(sites[i+1],i+1,mark+' 등잔','불 붙이기')));
  }else if(id==='loom'){
    // The field camera views the room diagonally. Name the treadles from the player's left.
    const pedals=sites.slice(1).sort((a,b)=>.865*(a.x-b.x)-.502*(a.z-b.z));
    treadles.forEach(({label},i)=>stations.push(station(pedals[i],i+1,label,label+' 밟기')));
    const draw=roomRandom(state.run.map.seed,'loom sample');
    return {id,story,stations,sample:loomSamples[Math.floor(draw()*loomSamples.length)]};
  }else{
    stations.push(station(sites[1],1,'성벽의 샘','물 채우기'),station(sites[2],2,'물을 기다리는 돌상','물 건네기'));
  }
  return {id,story,stations};
}

export function missionProgress(room){
  const data=room?.hiddenMission;
  return {active:data?.active===true,step:Number.isInteger(data?.step)?Math.max(0,Math.min(2,data.step)):0,filled:data?.filled===true};
}

export function missionObjectVisible(state,room,mission,object){
  if(!mission||!room?.cleared||state.completedSideMissions?.[mission.id]===true)return false;
  const data=missionProgress(room);
  if(!data.active)return object.index===0;
  if(object.index===0)return false;
  if(mission.id==='loom')return true;
  return mission.id==='lamps'?object.index>data.step:object.index===(data.filled?2:1);
}

export function beginSideMission(state,room,mission){
  if(!missionObjectVisible(state,room,mission,mission?.stations[0]))return false;
  room.hiddenMission={active:true,step:0,filled:false};
  if(mission.id==='loom')room.hiddenMission.cloth=0;
  return true;
}

export function useMissionStation(state,room,mission,object){
  if(!mission?.stations.includes(object)||!missionObjectVisible(state,room,mission,object)||!object.index)return null;
  const progress=room.hiddenMission;
  if(mission.id==='lamps'){
    if(object.index!==progress.step+1){
      progress.step=0;
      return '순서가 어긋나 불이 꺼졌습니다. 한 줄 등잔부터 다시 켜세요.';
    }
    if(object.index<3){
      progress.step=object.index;
      return object.label+'에 불을 붙였습니다.';
    }
    progress.step=3;
  }else if(mission.id==='loom'){
    progress.cloth=(progress.cloth^treadles[object.index-1].mask)&7;
    if(progress.cloth!==mission.sample)return '베틀 무늬가 '+clothNames[progress.cloth]+'로 바뀌었습니다.';
  }else if(object.index===1){
    progress.filled=true;
    return '물을 채웠습니다. 잿바람을 피해 돌상까지 걸어가세요.';
  }
  state.completedSideMissions??={};
  state.completedSideMissions[mission.id]=true;
  progress.active=false;progress.filled=false;
  const key=mission.id==='water'?'gold':'goldDust',amount={lamps:2,water:35,loom:3}[mission.id];
  for(const run of [state.run,state.run.entryLoadout].filter(Boolean))run[key]=(run[key]||0)+amount;
  if(mission.id==='lamps')awardScriptureMilestones(state);
  return 'complete';
}

function crossing(mission,time){
  const from=mission.stations[1],to=mission.stations[2],dx=to.x-from.x,dz=to.z-from.z;
  const length=Math.hypot(dx,dz)||1,offset=Math.sin(time*1.15)*Math.min(2.4,length*.22);
  return {x:(from.x+to.x)/2+dz/length*offset,z:(from.z+to.z)/2-dx/length*offset};
}
export function spillMissionWater(room,mission,hero,time){
  if(mission?.id!=='water'||!room.hiddenMission?.filled)return null;
  if(hero.dash<=0&&distance(crossing(mission,time),hero)>.85)return null;
  room.hiddenMission.filled=false;
  return hero.dash>0?'물동이가 기울어 물을 쏟았습니다. 샘에서 다시 채우세요.':'잿바람에 물이 쏟아졌습니다. 샘에서 다시 채우세요.';
}

export function sideMissionHint(room,mission){
  if(!mission||!room?.hiddenMission?.active)return '';
  const progress=missionProgress(room);
  if(mission.id==='lamps')return ['한 줄','두 줄','세 줄'][progress.step]+' 등잔에 불 붙이기 · '+progress.step+' / 3';
  if(mission.id==='loom')return '견본 '+clothNames[mission.sample]+' / 현재 '+clothNames[room.hiddenMission.cloth&7];
  return progress.filled?'잿바람을 피해 돌상까지 걷기':'성벽의 샘에서 물 채우기';
}

function jar(g,x,z,y,filled){
  g.taper(x,y+.18,z,.16,.26,.34,'#a56b53',8);
  g.taper(x,y+.42,z,.26,.13,.17,'#cc9670',8);
  g.taper(x,y+.54,z,.13,.16,.08,'#b77d5e',8);
  g.taper(x,y+.585,z,.11,.11,.012,filled?'#8ad8de':'#382a28',8);
  g.beam(x+.14,y+.47,z,x+.32,y+.39,z,.045,'#b67a5f');
  g.beam(x+.32,y+.39,z,x+.23,y+.25,z,.045,'#b67a5f');
}

function drawLoom(g,obj,sample,cloth){
  const {x,z,index}=obj,wood='#91654a',rim='#d2a56f',linen='#fff1cd',purple='#9f569a';
  if(index){
    g.box(x,.08,z,.72,.14,.65,wood);
    g.box(x,.18,z,.62,.09,.58,rim);
    threads.forEach((bit,i)=>g.box(x+(i-1)*.18,.24,z,.12,.04,.35,treadles[index-1].mask&bit?purple:linen));
    return;
  }
  for(const side of [-.48,.48]){
    g.box(x+side,.54,z,.10,1.08,.15,wood);
    g.box(x+side,.08,z,.19,.14,.65,wood);
  }
  for(const height of [.26,.88,1.10])g.box(x,height,z,1.12,.10,.16,rim);
  threads.forEach((bit,i)=>{
    const at=x+(i-1)*.27;
    g.box(at,.99,z+.02,.24,.14,.08,sample&bit?purple:linen);
    g.box(at,.56,z+.02,.24,.51,.08,cloth&bit?purple:linen);
    for(const y of [.38,.51,.64,.77])g.box(at,y,z+.065,.23,.015,.015,rim);
  });
}

export function drawSideMission(g,state,room,mission,hero,time){
  if(!mission||!room?.cleared)return;
  const completed=state.completedSideMissions?.[mission.id]===true;
  const litRoute=completed&&mission.id==='lamps'&&room.hiddenMission?.step===3;
  if(completed&&!litRoute)return;
  const {active,step,filled}=missionProgress(room);
  for(const obj of mission.stations){
    const {x,z,index}=obj;
    if(!active&&!litRoute&&index!==0)continue;
    if(mission.id==='loom')drawLoom(g,obj,mission.sample,room.hiddenMission?.cloth||0);
    else if(mission.id==='lamps'){
      const lit=index>0&&(litRoute||index<=step);
      g.taper(x,.12,z,.40,.32,.22,'#6e5d50',6);
      g.taper(x,.28,z,.23,.35,.13,'#947a5d',8);
      g.taper(x,.35,z,.25,.25,.02,'#352d29',8);
      for(let mark=0;mark<Math.max(1,index);mark++){
        const offset=(mark-(Math.max(1,index)-1)*.5)*.14;
        g.ball(x+offset,.38,z,.035,.065,.035,'#cdaf87');
        if(lit)g.ball(x+offset,.51,z,.072,.13+.025*Math.sin(time*6+index),.066,'#ffbc62');
      }
    }else if(index===0)jar(g,x,z,.035,false);
    else if(index===1){
      g.taper(x,.19,z,.52,.55,.33,'#847a6e',10);
      g.taper(x,.36,z,.42,.42,.025,'#72bdcb',10);
    }else{
      g.box(x,.34,z,.95,.13,.70,'#918773');g.box(x,.16,z,.59,.30,.48,'#635f57');
      g.taper(x,.49,z,.08,.14,.17,'#b18465',7);
    }
  }
  if(litRoute){
    const lamp=mission.stations[3],face=Math.atan2(hero.x-lamp.x,hero.z-lamp.z);
    drawModel(g,{role:'villager',appearance:'traveller',detail:'field',x:lamp.x+.48,z:lamp.z+.38,angle:face,move:0,phase:0},time);
  }
  if(mission.id==='water'&&active){
    const gust=crossing(mission,time);
    for(let i=0;i<9;i++){
      const angle=i*2.4+time*2.3,radius=.63+.18*Math.sin(i);
      g.ball(gust.x+radius*Math.sin(angle),.08+i*.06,gust.z+radius*Math.cos(angle),.075,.044,.12,'#d7ab92');
    }
    if(filled)jar(g,hero.x+.37*Math.cos(hero.angle),hero.z-.37*Math.sin(hero.angle),.35,true);
  }
}
