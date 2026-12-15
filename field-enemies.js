import {midBossFor} from './mid-bosses.js';
// Profiles supply different enemies and squad compositions to generated rooms.
export const fieldEnemies={
  demetrius:{
    name:'은장색 데메드리오',visual:'warden',body:[64,1.52,6.3,5.5,.95,1.78],moves:['guard','swing','rain'],
    color:'#d0b28a',aid:true,rally:true,rain:'line',radius:1.18,sweep:.78,
    memory:{place:'에베소의 극장',reference:'행 19:23–29',
      account:'에베소에서 은으로 아데미의 신당 모형을 만들던 데메드리오는 바울의 가르침으로 생업이 위태롭다며 직공들을 모았습니다. 소란은 극장까지 번졌습니다.',
      tactic:'전투에서는 망치로 박자를 찍어 가까운 호위병을 불러 모읍니다. 금빛 고리가 번지기 전에 그를 비틀거리게 하거나 호위병을 떼어 놓으세요.'}
  },
  elymas:{
    name:'박수 엘루마',visual:'seer',body:[57,1.81,6.3,8.4,.98,1.58],moves:['rain','fan','bolt'],
    color:'#b6a1eb',ranged:true,rain:'fork',radius:1.28,element:'frost',chill:true,fan:5,
    memory:{place:'내면의 거울 · 바보(파포스)의 기억',reference:'행 13:6–12',
      account:'구브로 섬의 바보에서 총독 서기오 바울이 말씀을 듣고자 하자 엘루마가 가로막았습니다. 내면의 거울은 그 방해의 순간을 비춥니다.',
      tactic:'전투에서는 발밑 양옆에 갈라진 서리 표식을 새깁니다. 두 표식 사이에서 버틴 뒤 부채꼴 탄막이 날아올 때 옆으로 빠지세요.'}
  },
  opening_archer:{name:'재의 궁수',visual:'seer',body:[12,1.7,6.1,8.6,1.14,1.78],moves:['bolt'],color:'#e4935d',ranged:true,boltSpeed:4.1},
  cinder_keeper:{name:'그을음 등불지기',visual:'seer',body:[48,1.44,5.6,6.6,.85,1.55],moves:['rain','bolt'],wrathMove:{pattern:'fan',reach:7.2},color:'#e4935d',ranged:true,rain:'twin',radius:1.46},
  chain_hound:{name:'쇠사슬 추격견',visual:'shade',body:[50,2.64,6.2,4.7,.60,1.36],moves:['rush','swing'],wrathMove:{pattern:'rush',reach:5.4},color:'#a9cadf',rushTime:.39,rushSpeed:12.7,chill:true},
  spring_archer:{name:'샘의 궁수',visual:'seer',body:[39,1.65,5.5,9.1,.95,1.38],moves:['fan','bolt'],wrathMove:{pattern:'rain',reach:8},color:'#a8dcb6',ranged:true,fan:5,arrow:true,rain:'twin',radius:1.35,element:'water'},
  furnace_keeper:{name:'풀무 망치지기',visual:'warden',body:[75,1.45,7.6,6,.95,1.55],moves:['rain','swing'],wrathMove:{pattern:'rush',reach:4.7},color:'#e7906b',rain:'line',radius:1.26,sweep:.94,rushTime:.41},
  bell_keeper:{name:'새벽종 복사',visual:'seer',body:[56,1.42,5.6,6.9,.80,1.58],moves:['guard','bolt'],wrathMove:{pattern:'circle',reach:5.3},color:'#cbbaeb',ranged:true,aid:true},
  gate_lancer:{name:'은빛 문지기',visual:'warden',body:[77,1.80,7.6,5.45,.78,1.51],moves:['rush','guard','swing'],wrathMove:{pattern:'fan',reach:6.1},color:'#cae2d0',rushTime:.40,rushSpeed:12.8,sweep:.65},
  steam_oracle:{name:'증기의 예언자',visual:'seer',body:[49,1.57,6.7,7.6,.89,1.42],moves:['rain','fan'],wrathMove:{pattern:'circle',reach:5.5},color:'#9ed8d6',ranged:true,rain:'twin',radius:1.54,element:'water',chill:true},
  mirror_echo:{name:'거울의 잔상',visual:'seer',body:[52,2.04,5.9,6.6,.70,1.33],moves:['mirror'],color:'#c7bde5',ranged:true},
  gilded_guard:{name:'금관 창위병',visual:'warden',body:[76,1.57,8.1,3.9,.79,1.52],moves:['guard','swing'],color:'#f0c58a',aid:true,plated:true,sweep:.90},
  // Rare: a tax collector clutching a purse runs from the pilgrim and slips away if not caught in time.
  publican:{name:'금화 자루를 든 세리',visual:'seer',body:[64,3.4,0,0,1,1],moves:[],color:'#f2c26b',flee:true,escape:11},
  abyss_lantern:{name:'무저갱의 등불',visual:'wisp',body:[31,2.40,6,7.5,.93,1.67],moves:['circle','bolt'],color:'#c2aaff',ranged:true,fan:6}
};
// Only named field captains use these rotations. After a quick pair,
// leave a normal recovery and a separate third beat before repeating.
const captainMoves={
  cinder_keeper:['rain','fan','bolt'],
  chain_hound:['rush','swing','fan'],
  spring_archer:['fan','bolt','rain'],
  furnace_keeper:['rain','rush','swing'],
  bell_keeper:['guard','fan','bolt'],
  gate_lancer:['rush','swing','guard'],
  steam_oracle:['rain','circle','fan'],
  gilded_guard:['guard','rush','swing'],
  abyss_lantern:['circle','bolt','fan']
};
export function eliteRotation(role,weapon){
  if(role==='mirror_echo')return ['bow','scales','wand'].includes(weapon)
    ?['fan','rain','bolt']:['rush','swing','circle'];
  return captainMoves[role]||['rush','swing','guard'];
}
const squads={
  ephesus:{elite:'demetrius',captain:'cinder_keeper',members:['shade','wisp','wisp','seer'],base:[5,7,8],variance:2},
  smyrna:{captain:'chain_hound',members:['shade','shade','wisp','warden'],base:[6,7,7],variance:2},
  pergamum:{captain:'spring_archer',members:['seer','shade','wisp','wisp'],base:[5,6,7],variance:2},
  thyatira:{captain:'furnace_keeper',members:['shade','wisp','wisp','warden'],base:[4,6,7],variance:2},
  sardis:{captain:'bell_keeper',members:['warden','wisp','wisp','shade'],base:[6,7,8],variance:2},
  philadelphia:{captain:'gate_lancer',members:['shade','warden','wisp','wisp'],base:[4,5,7],variance:2},
  laodicea:{captain:'steam_oracle',members:['seer','shade','wisp','wisp'],base:[6,6,7],variance:2},
  inner:{elite:'elymas',captain:'mirror_echo',members:['shade','seer','wisp'],base:[4,5,7],variance:2},
  babylon:{captain:'gilded_guard',members:['warden','shade','wisp','seer'],base:[5,6,8],variance:2},
  spirit:{captain:'abyss_lantern',members:['seer','shade','wisp','wisp'],base:[5,7,8],variance:3}
};
export function fieldWaves(room,area,kind,rank,difficulty,wrath=false,cycle=0){
  if(!['normal','elite','mid'].includes(kind)||(!Number.isSafeInteger(room.layoutSeed)&&!Number.isSafeInteger(room.id)))return null;
  // Guardian rooms hold one strong mid-boss and nothing else.
  if(kind==='elite'||kind==='mid')return [[midBossFor(area,kind)]];
  const profile=squads[area]||squads.ephesus;
  let seed=(room.layoutSeed??room.id*17713)>>>0;
  for(const ch of area)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  const roll=limit=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*limit);
  const standard=kind==='normal';
  const span=standard?2+roll(2):(difficulty==='truth'&&roll(2)===0?4:3);
  const plans=Array.from({length:span},(_,wave)=>{
    const final=wave===span-1;
    const size=profile.base[Math.min(wave,2)]+roll(profile.variance)+Number(!standard)+
      Number(difficulty!=='normal')+Number(rank>=3&&final)+Number(standard&&span===2)+Number(wrath&&final);
    const captain=kind==='elite'&&final&&profile.elite?profile.elite:profile.captain;
    const plan=[kind==='mid'&&final?'warden':captain];
    if(kind==='mid'&&final||final&&rank>0||wave>0&&roll(3)===0)plan.push(profile.captain);
    if(wrath&&final)plan.push(wave%2===0?'shade':'seer');
    while(plan.length<Math.min(14,size))plan.push(profile.members[roll(profile.members.length)]);
    return plan;
  });
  // Repeat journeys: more foes, drawn from other districts' squads as well, and later an extra wave.
  if(cycle>0){
    const captains=Object.values(squads).map(squad=>squad.captain).filter(id=>id!==profile.captain);
    for(const plan of plans){
      for(let i=0;i<Math.min(6,cycle);i++){
        if(plan.length>=18)break;
        plan.push(roll(100)<Math.min(55,10*cycle)?captains[roll(captains.length)]:profile.members[roll(profile.members.length)]);
      }
    }
    if(cycle>=3&&standard&&roll(100)<Math.min(70,12*cycle)){
      plans.push([captains[roll(captains.length)],captains[roll(captains.length)],...Array.from({length:4+Math.min(4,cycle)},()=>profile.members[roll(profile.members.length)])]);
    }
  }
  // Low-chance surprises drawn after the squads, so the usual rooms keep their exact make-up.
  if(standard){
    const opening=room.openingDrill===true&&difficulty==='normal'&&rank===0;
    if(opening)plans[0]=['opening_archer','shade','shade'];
    // A seed could fill every slot with wardens or shooters right after the
    // parry lesson. Keep each captain, reward slot and random draw intact.
    if(difficulty==='normal'&&cycle===0){
      for(const plan of plans){
        const remaining={warden:opening?0:rank<3?1:3,seer:opening?1:rank<3?2:3};
        for(let i=0;i<plan.length;i++){
          const role=plan[i];
          if(role in remaining&&remaining[role]--<=0)plan[i]='shade';
        }
      }
    }
    if(roll(100)<5)plans[Math.max(roll(span),opening?1:0)].push('publican');
    // A marked door promises the captain's gear. Defeat the last wave's
    // champion to earn it, even when extra waves are added on repeat journeys.
    if(room.doorReward==='gear'||roll(100)<7)plans.at(-1).champion=true;
  }
  return plans;
}
