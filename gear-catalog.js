// Base pieces give every slot a handful of distinct items. Each base carries a
// fixed implicit option; sturdier bases only appear after more churches are cleared.
// tier = churches cleared before the base can drop.
export const weaponBases={
  sword:[
    {id:'dagger',name:'목자의 단검',tier:0,implicit:{crit:.015}},
    {id:'ehud',name:'에훗의 양날 칼',tier:0,implicit:{atk:.02},ref:'삿 3:16'},
    {id:'longsword',name:'쇠 장검',tier:1,implicit:{atk:.035}},
    {id:'damascus',name:'다메섹 강철 검',tier:2,implicit:{atk:.03,critDmg:.10},ref:'겔 27:18'},
    {id:'legion',name:'로마 군단의 검',tier:3,implicit:{atk:.045,aspd:.03},ref:'롬 13:4'}
  ],
  greatsword:[
    {id:'great',name:'큰 칼',tier:0,implicit:{atk:.025},ref:'계 6:4'},
    {id:'twohand',name:'양손 큰 칼',tier:1,implicit:{atk:.04}},
    {id:'philistine',name:'블레셋 철검',tier:2,implicit:{atk:.035,finisher:.08},ref:'삼상 13:19'},
    {id:'goliath',name:'골리앗의 칼',tier:3,implicit:{atk:.05,poisePower:.03},ref:'삼상 21:9'}
  ],
  bow:[
    {id:'hunting',name:'사냥꾼의 활',tier:0,implicit:{aspd:.02},ref:'창 27:3'},
    {id:'jonathan',name:'요나단의 활',tier:0,implicit:{atk:.02},ref:'삼상 18:4'},
    {id:'benjamin',name:'베냐민 용사의 활',tier:1,implicit:{aspd:.04},ref:'대상 12:2'},
    {id:'bronze',name:'놋 활',tier:2,implicit:{atk:.035,crit:.015},ref:'삼하 22:35'},
    {id:'jehu',name:'예후의 강궁',tier:3,implicit:{atk:.05,critDmg:.10},ref:'왕하 9:24'}
  ],
  wand:[
    {id:'shepherd',name:'목자의 지팡이',tier:0,implicit:{manaRegen:.15},ref:'시 23:4'},
    {id:'moses',name:'모세의 지팡이',tier:0,implicit:{skill:.03},ref:'출 14:16'},
    {id:'almond',name:'살구나무 지팡이',tier:1,implicit:{skill:.05},ref:'민 17:8'},
    {id:'elisha',name:'엘리사의 지팡이',tier:2,implicit:{skill:.04,cdr:.03},ref:'왕하 4:29'},
    {id:'serpentPole',name:'놋뱀 장대',tier:3,implicit:{skill:.06,manaCapacity:6},ref:'민 21:9'}
  ],
  scales:[
    {id:'just',name:'공평한 저울',tier:0,implicit:{crit:.015},ref:'레 19:36'},
    {id:'merchant',name:'상인의 놋 저울',tier:1,implicit:{atk:.02,gold:.06},ref:'호 12:7'},
    {id:'shekel',name:'성소의 세겔 저울',tier:2,implicit:{atk:.03,skill:.04},ref:'출 30:13'},
    {id:'belshazzar',name:'벨사살을 단 저울',tier:3,implicit:{atk:.04,critDmg:.12},ref:'단 5:27'}
  ]
};
export const armorBases={
  helm:[
    {id:'hood',name:'가죽 두건',tier:0,implicit:{hp:6}},
    {id:'bronze',name:'놋 투구',tier:0,implicit:{hp:9},ref:'삼상 17:38'},
    {id:'iron',name:'철 투구',tier:1,implicit:{hp:8,dr:.012}},
    {id:'levite',name:'레위인의 세마포 관',tier:1,implicit:{manaCapacity:6},ref:'출 28:40'},
    {id:'plume',name:'블레셋 깃 투구',tier:2,implicit:{hp:6,crit:.02}},
    {id:'centurion',name:'로마 백부장 투구',tier:3,implicit:{hp:16,dr:.02},ref:'엡 6:17'}
  ],
  armor:[
    {id:'quilted',name:'누빈 겉옷',tier:0,implicit:{hp:8}},
    {id:'coat',name:'갑옷',tier:0,implicit:{dr:.015},ref:'대하 26:14'},
    {id:'leather',name:'가죽 흉갑',tier:1,implicit:{dr:.01,spd:.02}},
    {id:'scale',name:'비늘 갑옷',tier:1,implicit:{dr:.025},ref:'삼상 17:5'},
    {id:'ephod',name:'제사장의 에봇',tier:2,implicit:{skill:.05,manaRegen:.2},ref:'출 28:6'},
    {id:'chain',name:'쇠사슬 갑옷',tier:2,implicit:{dr:.02,hp:10}},
    {id:'ironplate',name:'철 흉갑',tier:3,implicit:{dr:.035,hp:12},ref:'계 9:9'}
  ],
  belt:[
    {id:'linen',name:'베 띠',tier:0,implicit:{crit:.01},ref:'렘 13:1–2'},
    {id:'leather',name:'가죽 띠',tier:0,implicit:{hp:6}},
    {id:'silver',name:'은 고리 띠',tier:1,implicit:{gold:.08}},
    {id:'sword',name:'칼 찬 띠',tier:1,implicit:{atk:.015},ref:'삼상 25:13'},
    {id:'purple',name:'자색 실로 짠 띠',tier:2,implicit:{skill:.04},ref:'출 39:29'},
    {id:'golden',name:'금 띠',tier:3,implicit:{critDmg:.12},ref:'계 1:13'}
  ],
  boots:[
    {id:'sandal',name:'가죽 샌들',tier:0,implicit:{spd:.015}},
    {id:'disciple',name:'열두 제자의 신',tier:0,implicit:{spd:.01,hp:4},ref:'막 6:7–9'},
    {id:'boot',name:'가죽 장화',tier:1,implicit:{hp:6,spd:.015}},
    {id:'soldier',name:'군인의 신',tier:2,implicit:{dr:.015,spd:.01},ref:'사 9:5'},
    {id:'badger',name:'해달 가죽 신',tier:3,implicit:{spd:.03,rushSpeed:.06},ref:'겔 16:10'}
  ],
  shield:[
    {id:'buckler',name:'작은 방패',tier:0,implicit:{dr:.01,spd:.01},ref:'대하 23:9'},
    {id:'great',name:'큰 방패',tier:0,implicit:{dr:.02},ref:'대하 14:8'},
    {id:'bronze',name:'놋 방패',tier:1,implicit:{dr:.02,hp:8},ref:'왕상 14:27'},
    {id:'anointed',name:'기름 바른 방패',tier:1,implicit:{dr:.015,manaCapacity:4},ref:'사 21:5'},
    {id:'tower',name:'망대에 건 방패',tier:2,implicit:{dr:.025,hp:10},ref:'아 4:4'},
    {id:'golden',name:'금 방패',tier:3,implicit:{dr:.025,poisePower:.03},ref:'왕상 10:17'}
  ]
};
export function gearBases(slot,weapon){
  if(slot==='weapon')return weaponBases[weapon]||weaponBases.sword;
  return armorBases[slot]||[];
}
export function gearBase(item){
  if(!item?.base)return null;
  return gearBases(item.slot,item.motifWeapon).find(base=>base.id===item.base)||null;
}
// Newer, sturdier bases are likelier once they are available.
export function chooseBase(slot,weapon,depth,random){
  const pool=gearBases(slot,weapon).filter(base=>base.tier<=depth);
  if(!pool.length)return null;
  const weights=pool.map(base=>1+base.tier*.8);
  let roll=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<0)return pool[i];}
  return pool.at(-1);
}

// Sets are named after the saints who wore them. Each piece carries fixed options,
// and wearing several pieces of one set opens its set bonuses.
// The Armor of God keeps its own long-standing bonuses (see equipment.js).
export const gearSets={
  armorOfGod:{name:'전신갑주',ref:'엡 6:13',weight:1.4,pieces:{
    belt:['진리의 허리띠',{crit:.08,critDmg:.2},'엡 6:14'],armor:['의의 흉배',{dr:.1,hp:30},'엡 6:14'],
    boots:['평안의 복음의 신',{spd:.1,cdr:.08},'엡 6:15'],shield:['믿음의 방패',{dr:.06,faith:1},'엡 6:16'],
    helm:['구원의 투구',{hp:45,ls:.01},'엡 6:17'],weapon:['성령의 검',{atk:.2,aspd:.08},'엡 6:17']},
    bonuses:[{pieces:2,text:'최대 생명 +25'},{pieces:4,text:'공격력 +2 · 피해 감소 +10%'},
      {pieces:6,text:'최대 생명 ×1.15 · 공격력 +3 · 공격·이동 속도 증가 · 피격 시 20% 확률로 방어'}]},
  david:{name:'목동 다윗',ref:'삼상 17:40',pieces:{
    weapon:['골리앗을 벤 칼',{atk:.14,crit:.04},'삼상 17:51'],
    belt:['물맷돌 주머니 띠',{crit:.05,critDmg:.15},'삼상 17:40'],
    boots:['시냇가 목동의 신',{spd:.07,rushSpeed:.12},'삼상 17:40']},
    bonuses:[{pieces:2,stats:{crit:.06,critDmg:.25}},{pieces:3,stats:{atk:.15,spd:.06}}]},
  samson:{name:'나실인 삼손',ref:'삿 13:5',pieces:{
    helm:['일곱 가닥 땋은 머리 두건',{hp:30,atk:.06},'삿 16:13'],
    armor:['딤나의 사자 가죽',{dr:.06,hp:28},'삿 14:6'],
    belt:['새 밧줄을 끊은 띠',{atk:.08,finisher:.12},'삿 15:14']},
    bonuses:[{pieces:2,stats:{atk:.12,hp:20}},{pieces:3,stats:{ls:.015,finisher:.2}}]},
  gideon:{name:'기드온의 삼백 용사',ref:'삿 7:7',pieces:{
    weapon:['여호와와 기드온의 칼',{atk:.13,aspd:.06},'삿 7:20'],
    helm:['나팔 부는 자의 투구',{hp:24,cdr:.06},'삿 7:20'],
    shield:['횃불을 품은 항아리 방패',{dr:.05,nova:.08},'삿 7:16']},
    bonuses:[{pieces:2,stats:{aspd:.08,cdr:.06}},{pieces:3,stats:{skill:.15,nova:.12}}]},
  elijah:{name:'광야의 엘리야',ref:'왕상 19:4',pieces:{
    armor:['엘리야의 털옷',{dr:.05,manaRegen:.5},'왕하 1:8'],
    boots:['호렙까지 걸은 신',{spd:.06,manaCapacity:8},'왕상 19:8'],
    helm:['얼굴을 가린 겉옷 두건',{hp:22,skill:.08},'왕상 19:13']},
    bonuses:[{pieces:2,stats:{manaRegen:.5,manaCapacity:10}},{pieces:3,stats:{cdr:.10,skill:.12}}]},
  joshua:{name:'여리고의 여호수아',ref:'수 6:20',pieces:{
    weapon:['군대 장관의 칼',{atk:.15,poisePower:.05},'수 5:13'],
    armor:['여리고를 돈 갑옷',{dr:.07,hp:24},'수 6:15'],
    shield:['일곱째 날의 방패',{dr:.06,hp:20},'수 6:15'],
    boots:['요단을 건넌 신',{spd:.06,dr:.02},'수 3:13']},
    bonuses:[{pieces:2,stats:{dr:.05,hp:20}},{pieces:4,stats:{poisePower:.12,atk:.12,dr:.05}}]},
  ruth:{name:'룻의 추수',ref:'룻 2:8',pieces:{
    belt:['이삭의 매듭',{crit:.045,manaRegen:.4}],boots:['보리밭의 신',{spd:.075,ls:.008}],armor:['추수의 겉옷',{hp:32,dr:.06}]},
    bonuses:[{pieces:2,stats:{hp:25,manaRegen:.50}},{pieces:3,stats:{ls:.012,skill:.12}}]},
  esther:{name:'에스더의 용기',ref:'에 4:16',pieces:{
    helm:['왕후의 관',{hp:28,cdr:.05}],armor:['용기의 예복',{dr:.06,skill:.10}],shield:['금홀의 방패',{dr:.055,manaCapacity:12}]},
    bonuses:[{pieces:2,stats:{skill:.10,manaCapacity:10}},{pieces:3,stats:{cdr:.09,dr:.04}}]},
  nehemiah:{name:'느헤미야의 성벽',ref:'느 4:17',pieces:{
    weapon:['한 손의 칼',{atk:.14,finisher:.12}],armor:['성벽의 판갑',{hp:32,dr:.07}],shield:['재건의 방패',{dr:.06,poisePower:.08}]},
    bonuses:[{pieces:2,stats:{finisher:.15,dr:.035}},{pieces:3,stats:{poisePower:.15,atk:.11}}]},
  deborah:{name:'드보라의 노래',ref:'삿 5:12',pieces:{
    weapon:['깨어나는 노래',{atk:.14,skill:.10}],helm:['노래의 관',{hp:22,manaCapacity:10}],belt:['승리의 띠',{cdr:.06,crit:.04}]},
    bonuses:[{pieces:2,stats:{cdr:.07,manaRegen:.5}},{pieces:3,stats:{skill:.17,nova:.12}}]},
  paul:{name:'바울의 순례',ref:'행 20:24',pieces:{
    weapon:['달려갈 길',{atk:.13,evadeSkill:.075}],boots:['여정의 신',{spd:.08,rushSpeed:.14}],belt:['경주의 띠',{aspd:.08,crit:.04}]},
    bonuses:[{pieces:2,stats:{spd:.06,rushSpeed:.14}},{pieces:3,stats:{evadeSkill:.12,aspd:.09}}]}
};
// Old saves carried only the Armor of God and stored no set id.
export const gearSetOf=item=>item?.rar==='set'?(Object.hasOwn(gearSets,item.set)?item.set:'armorOfGod'):null;
export function chooseSet(slots,random){
  const choices=Object.entries(gearSets).filter(([,set])=>slots.some(slot=>Object.hasOwn(set.pieces,slot)));
  if(!choices.length)return null;
  const weights=choices.map(([,set])=>set.weight||1);
  let roll=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<choices.length;i++){roll-=weights[i];if(roll<0)return choices[i][0];}
  return choices.at(-1)[0];
}
