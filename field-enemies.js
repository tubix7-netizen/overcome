// Profiles supply different enemies and squad compositions to generated rooms.
export const fieldEnemies={
  cinder_keeper:{name:'그을음 등불지기',visual:'seer',body:[48,1.44,5.6,6.6,.85,1.55],moves:['rain','bolt'],wrathMove:{pattern:'fan',reach:7.2},color:'#e4935d',ranged:true,rain:'twin',radius:1.46},
  chain_hound:{name:'쇠사슬 추격견',visual:'shade',body:[50,2.64,6.2,4.7,.60,1.36],moves:['rush','swing'],wrathMove:{pattern:'rush',reach:5.4},color:'#a9cadf',rushTime:.39,rushSpeed:12.7,chill:true},
  spring_archer:{name:'샘의 궁수',visual:'seer',body:[39,1.65,5.5,9.1,.95,1.38],moves:['fan','bolt'],wrathMove:{pattern:'rain',reach:8},color:'#a8dcb6',ranged:true,fan:5,arrow:true,rain:'twin',radius:1.35,element:'water'},
  furnace_keeper:{name:'풀무 망치지기',visual:'warden',body:[75,1.45,7.6,6,.95,1.55],moves:['rain','swing'],wrathMove:{pattern:'rush',reach:4.7},color:'#e7906b',rain:'line',radius:1.26,sweep:.94,rushTime:.41},
  bell_keeper:{name:'새벽종 복사',visual:'seer',body:[56,1.42,5.6,6.9,.80,1.58],moves:['guard','bolt'],wrathMove:{pattern:'circle',reach:5.3},color:'#cbbaeb',ranged:true,aid:true},
  gate_lancer:{name:'은빛 문지기',visual:'warden',body:[77,1.80,7.6,5.45,.78,1.51],moves:['rush','guard','swing'],wrathMove:{pattern:'fan',reach:6.1},color:'#cae2d0',rushTime:.40,rushSpeed:12.8,sweep:.65},
  steam_oracle:{name:'증기의 예언자',visual:'seer',body:[49,1.57,6.7,7.6,.89,1.42],moves:['rain','fan'],wrathMove:{pattern:'circle',reach:5.5},color:'#9ed8d6',ranged:true,rain:'twin',radius:1.54,element:'water',chill:true},
  mirror_echo:{name:'거울의 잔상',visual:'seer',body:[52,2.04,5.9,6.6,.70,1.33],moves:['mirror'],color:'#c7bde5',ranged:true},
  gilded_guard:{name:'금관 창위병',visual:'warden',body:[76,1.57,8.1,3.9,.79,1.52],moves:['guard','swing'],color:'#f0c58a',aid:true,plated:true,sweep:.90},
  abyss_lantern:{name:'무저갱의 등불',visual:'wisp',body:[31,2.40,6,7.5,.93,1.67],moves:['circle','bolt'],color:'#c2aaff',ranged:true,fan:6}
};
const squads={
  ephesus:{captain:'cinder_keeper',members:['shade','wisp','wisp','seer'],base:[5,7,8],variance:2},
  smyrna:{captain:'chain_hound',members:['shade','shade','wisp','warden'],base:[6,7,7],variance:2},
  pergamum:{captain:'spring_archer',members:['seer','shade','wisp','wisp'],base:[5,6,7],variance:2},
  thyatira:{captain:'furnace_keeper',members:['shade','wisp','wisp','warden'],base:[4,6,7],variance:2},
  sardis:{captain:'bell_keeper',members:['warden','wisp','wisp','shade'],base:[6,7,8],variance:2},
  philadelphia:{captain:'gate_lancer',members:['shade','warden','wisp','wisp'],base:[4,5,7],variance:2},
  laodicea:{captain:'steam_oracle',members:['seer','shade','wisp','wisp'],base:[6,6,7],variance:2},
  inner:{captain:'mirror_echo',members:['shade','seer','wisp'],base:[4,5,7],variance:2},
  babylon:{captain:'gilded_guard',members:['warden','shade','wisp','seer'],base:[5,6,8],variance:2},
  spirit:{captain:'abyss_lantern',members:['seer','shade','wisp','wisp'],base:[5,7,8],variance:3}
};
export function fieldWaves(room,area,kind,rank,difficulty,wrath=false){
  if(!['normal','elite','mid'].includes(kind)||(!Number.isSafeInteger(room.layoutSeed)&&!Number.isSafeInteger(room.id)))return null;
  const profile=squads[area]||squads.ephesus;
  let seed=(room.layoutSeed??room.id*17713)>>>0;
  for(const ch of area)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  const roll=limit=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*limit);
  const standard=kind==='normal';
  const span=standard?2+roll(2):(difficulty==='truth'&&roll(2)===0?4:3);
  return Array.from({length:span},(_,wave)=>{
    const final=wave===span-1;
    const size=profile.base[Math.min(wave,2)]+roll(profile.variance)+Number(!standard)+
      Number(difficulty!=='normal')+Number(rank>=3&&final)+Number(standard&&span===2)+Number(wrath&&final);
    const plan=[kind==='mid'&&final?'warden':profile.captain];
    if(kind==='mid'&&final||final&&rank>0||wave>0&&roll(3)===0)plan.push(profile.captain);
    if(wrath&&final)plan.push(wave%2===0?'shade':'seer');
    while(plan.length<Math.min(14,size))plan.push(profile.members[roll(profile.members.length)]);
    return plan;
  });
}
