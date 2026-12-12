// The name is flavour, the base supplies its fixed option, and a sigil adds
// a combat trigger. Neither the base nor the sigil changes at the forge.
export const gearSigils={
  dew:['아침 이슬','적을 처치하면 생명 2와 마나 6을 회복합니다. 재발동 4초.'],
  ember:['잿불','2단계 이상 모아치기가 적중한 자리에 불길이 터집니다. 재발동 3초.'],
  bell:['다섯째 종','공격을 5회 맞히면 마지막 적의 발밑에서 충격파가 퍼집니다.'],
  frost:['서리꽃','완벽 회피 또는 탄 되받아치기에 성공하면 주변 3m의 적을 냉각합니다. 재발동 3초.'],
  sun:['동틀 녘','적마다 첫 타격으로 약점을 열어 2초간 노출합니다.'],
  wind:['샛바람','대시 후 1.5초 안에 맞힌 첫 적을 1초간 기절시킵니다. 보스는 2초간 35% 느려집니다.'],
  well:['깊은 우물','마나가 30% 이하일 때 공격을 맞히면 대기 중인 모든 기술의 남은 시간이 1초 줄어듭니다. 재발동 5초.'],
  mirror:['거울못','투사체에 피해를 받으면 가장 가까운 적에게 빛의 탄을 돌려보냅니다. 재발동 4초.'],
  storm:['소나기','치명타를 입힌 자리에 벼락이 내립니다. 재발동 2.5초.'],
  refuge:['바위 그늘','피격 후 생명이 40% 이하이면 1.8초간 무적이 되고 냉각 고리가 퍼집니다. 재발동 18초.']
};
const sigils=Object.keys(gearSigils);
export const sigilOf=item=>item&&['rare','epic'].includes(item.rar)&&!item.unique&&
  typeof item.sigil==='string'&&Object.hasOwn(gearSigils,item.sigil)?item.sigil:null;

// Each row opens with one title per sigil in the same order as above.
// The last six are for the simpler pieces sold in the market.
const titles={
  sword:['이슬 맺힌 풀잎','숯불 속의 심지','종루의 파편','서리 가시','새날을 여는 검','바람의 혀','우물가의 맹세','비친 달의 날','번개가 쓴 글씨','절벽 틈의 백합',
    '첫 파수의 검','감람나무 손잡이','포도원지기의 단검','여행자의 벗','성문 너머의 빛','돌에 새긴 다짐'],
  greatsword:['젖은 들판을 가르는 날','화로의 송곳니','성벽을 울린 종','눈사태','동녘의 갈기','갈대밭을 누인 바람','마른 샘을 깨운 검','뒤집힌 수평선','먹구름의 등뼈','산등성이',
    '문지기의 양날검','일곱 번 벼린 칼','거인의 유품','골짜기의 침묵','해 질 녘의 파수','산길을 연 칼'],
  bow:['이슬을 털어낸 시위','불씨를 나르는 제비','다섯 줄의 노래','겨울산의 숨결','첫빛의 궤적','바람을 빚는 활','샘을 찾는 사슴','물결에 걸린 초승달','폭우의 전령','바위틈의 솔개',
    '들사슴의 뿔','백향목 활','과수원의 파수꾼','들판의 약속','무화과나무 가지','새잡이의 너울'],
  wand:['이슬을 마신 가지','화롯가의 싹','청동 방울 지팡이','눈꽃 핀 살구나무','먼동을 부르는 가지','철새의 길잡이','샘을 낸 지팡이','물거울의 갈대','벼락 맞은 상수리','굴 입구의 뿌리',
    '목동의 지팡이','무리의 첫걸음','석류나무 홀','나그네의 오랜 벗','골짜기를 건넌 가지','양 떼의 표지'],
  scales:['아침을 재는 저울','숯과 재의 무게','종소리의 무게','얼음 결정의 추','새벽의 두 접시','깃털 한 올의 값','샘물 한 방울','호수의 양면','우렛소리를 단 저울','반석의 기준',
    '장터의 놋쇠 추','한 데나리온','곡식과 겨','도량형의 주인','보리 한 되','성문 앞의 저울'],
  helm:['새벽 풀잎 두건','화로지기의 숯빛 관','종지기의 귀덮개','눈꽃 관식','동쪽 창의 금실관','샛바람 깃투구','물 긷는 이의 머릿수건','호수를 비춘 은관','비를 부르는 볏','벼랑 위의 보루',
    '나무 그늘 두건','모랫길의 머릿수건','대장장이의 이마받이','황혼의 테두리','파수 교대의 표식','무두장이의 솜두건'],
  armor:['아마포에 맺힌 이슬','꺼지지 않은 잿빛 옷','청동 울림갑','눈 덮인 포도원','여명에 물든 흉배','바람을 두른 망토','샘지기의 푸른 옷','유리 바다의 비늘','소나기 장막','바위 그늘 겉옷',
    '길손의 누비옷','북문 수비대의 갑옷','보리밭의 겉옷','해진 양털 외투','재봉사의 마지막 솔기','붉은 흙빛 흉갑'],
  belt:['풀잎을 꿴 띠','잉걸불 주머니','다섯 방울의 매듭','첫눈 내린 포도덩굴','동녘을 수놓은 띠','바람이 묶은 끈','두레박 밧줄','물빛 은고리','빗줄기 허리끈','돌산을 두른 띠',
    '감람빛 매듭','여분의 심지','베 짜는 이의 띠','포도 넝쿨 허리끈','무화과 잎 장식띠','나귀 몰이꾼의 고리'],
  boots:['아침 들녘의 발자국','불 위를 걷는 신','종탑의 오백 계단','서리 밟는 장화','해 뜨기 전 한 걸음','언덕을 넘는 바람','우물로 난 길','물 위의 두 달','비구름을 앞지른 신','벼랑의 산양',
    '먼지 묻은 샌들','순례 첫날의 신','들길의 동행','모래 언덕 장화','무화과 그늘 아래','옛길의 발자국'],
  shield:['아침 안개 방패','화로 덮개','성문을 울린 방패','겨울 호수','해를 받치는 손','바람막이 돛','깊은 샘의 문','은빛 물거울','우레의 메아리','숨은 바위굴',
    '상수리나무 원방패','양 우리의 문','언덕 위의 초소','빗금 낸 놋방패','낡은 성문짝','길목의 울타리']
};

export function nameGear(run,item,random){
  const row=titles[item.slot==='weapon'?item.motifWeapon:item.slot];
  const options=item.rar==='common'?row.slice(sigils.length):row.slice(0,sigils.length);
  const history=Array.isArray(run.recentGearNames)?run.recentGearNames:[];
  const owned=new Set(run.inventory.map(piece=>piece.name));
  const equipped=new Set(run.inventory.filter(piece=>run.equipment[piece.slot]===piece.id).map(sigilOf));
  // Prefer unseen names and powers that can add something to this loadout.
  // When the pool runs out, retire the oldest title first, even after a sale.
  const fresh=options.filter(name=>!history.includes(name)&&!owned.has(name));
  const pool=fresh.length?fresh:options.filter(name=>!history.includes(name));
  const useful=pool.filter(name=>!equipped.has(sigils[row.indexOf(name)]));
  const choices=useful.length?useful:pool;
  const name=choices.length?choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]:
    history.find(name=>options.includes(name));
  item.name=name;
  if(item.rar!=='common')item.sigil=sigils[row.indexOf(name)];
  run.recentGearNames=[...history.filter(old=>old!==name),name].slice(-48);
}

// Timers belong to the current fight. Sigils read the live loadout, so
// swapping a piece also removes its trigger. Identical sigils never stack.
export function createGearSigils({hero,skillReady,summonClocks,now,maxMana,recoverMana,protect,ring,frost,zone,flourish,nearestFoe,shoot,power}){
  const ready={},opened=new WeakSet();
  let hits=0,spentDash=-10;
  const has=id=>hero.gearSigils?.includes(id);
  function trigger(id,cooldown){
    if(!has(id)||ready[id]>now())return false;
    ready[id]=now()+cooldown;
    return true;
  }
  const pulse=(at,r,amount,color,element,delay)=>zone(at,r,power()*amount,delay,color,element,false,undefined,{gearEffect:true,terrainLineOfSight:true});
  function hit(enemy,kind,move,critical,dashAt,manaAtImpact){
    if(!hero.gearSigils?.length||move?.kitTick||move?.gearEffect||move?.shot?.gearEffect||move?.aug||
      !['weapon','deflect','skill'].includes(kind))return;
    if(has('sun')&&!opened.has(enemy)){
      opened.add(enemy);
      enemy.exposedUntil=Math.max(enemy.exposedUntil||0,now()+2);
      ring(enemy,1.1,'#ffe290',.38,'hero');
    }
    if(has('wind')&&dashAt>=0&&now()-dashAt<=1.5&&dashAt!==spentDash){
      spentDash=dashAt;
      if(enemy.boss){
        enemy.kitSlow=Math.max(enemy.kitSlowUntil>now()?enemy.kitSlow||0:0,.35);
        enemy.kitSlowUntil=Math.max(enemy.kitSlowUntil||0,now()+2);
      }else enemy.kitStunUntil=Math.max(enemy.kitStunUntil||0,now()+1);
      flourish('summonSeal',enemy,1.35,'#bafbe1',.45);
    }
    if((kind==='weapon'&&move?.level>=2||move?.kitChargeLevel>=2)&&trigger('ember',3)){
      flourish('eruption',enemy,1.85,'#ff9c57',.55,{strikeAt:.29});
      pulse(enemy,1.85,.52,'#ff9c57','fire',.29);
    }
    if(critical&&trigger('storm',2.5)){
      flourish('starfall',enemy,1.5,'#bcdcff',.5,{strikeAt:.18});
      pulse(enemy,1.5,.5,'#bcdcff','shock',.18);
    }
    if(has('bell')&&++hits%5===0)pulse(enemy,1.65,.36,'#ffe39d',null,.13);
    if(has('well')&&manaAtImpact<=maxMana(hero)*.3&&
      (skillReady.some(t=>t>now())||Object.values(summonClocks()).some(t=>t>now()))&&trigger('well',5)){
      for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.max(now(),skillReady[i]-1);
      const summons=summonClocks();
      for(const id of Object.keys(summons))summons[id]=Math.max(now(),summons[id]-1);
      ring(hero,1.25,'#91cbff',.48,'hero');
    }
  }
  function kill(){
    if(hero.hp>0&&trigger('dew',4)){
      hero.hp=Math.min(hero.maxHp,hero.hp+2);
      recoverMana(6);ring(hero,1.3,'#b2ffcf',.45,'hero');
    }
  }
  function evade(){
    if(trigger('frost',3))frost(hero,3,1);
  }
  function hurt(projectile){
    if(hero.hp<=0)return;
    if(hero.hp<=hero.maxHp*.4&&trigger('refuge',18)){
      protect(1.8);frost(hero,2.5,1);ring(hero,2,'#ffeead',.62,'hero');
    }
    if(projectile&&has('mirror')){
      const foe=nearestFoe(null,14);
      if(foe&&trigger('mirror',4)){
        const angle=Math.atan2(foe.x-hero.x,foe.z-hero.z);
        const shot=shoot(hero,angle,'hero',18,power()*.85,14,'#bdf4ff','bolt',.31,1);
        Object.assign(shot,{gearEffect:true,maneuver:{gearEffect:true}});
        ring(hero,1.35,'#bdf4ff',.46,'hero');
      }
    }
  }
  return {hit,kill,evade,hurt};
}
