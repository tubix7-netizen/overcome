const paths = {
  swords:'<path d="m3 3 6.5 1.5L19 14l-5 5L4.5 9.5 3 3Zm9 13 4-4m-2 7 5-5m-2 3 3 3m-2 1 3-3M14 5l7-2-1.5 6-4 4M8 15l-4 4m-1-1 3 3"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  book:'<path d="M12 6C9 3 5 3 2.5 4v14.5c3-.8 6.5-.8 9.5 2 3-2.8 6.5-2.8 9.5-2V4C19 3 15 3 12 6Zm0 0v14m-6-12 3 1m6 0 3-1"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9m-10 4h6"/>',
  settings:'<path d="m9 3-.6 2.3-2 .9-2.2-.7L2.7 8l1.7 1.7v2.6l-1.7 1.7 1.5 2.5 2.2-.7 2 .9.6 2.3h3l.6-2.3 2-.9 2.2.7 1.5-2.5-1.7-1.7V9.7L18.3 8l-1.5-2.5-2.2.7-2-.9L12 3H9Z" transform="translate(1 1)"/><circle cx="11.5" cy="12" r="3"/>',
  help:'<circle cx="12" cy="12" r="8.8"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .2c0 1.7-2.5 2-2.5 3.8m0 3.2h.01"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="2.5"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  flag:'<path d="M5 21V4c4-4 9 4 14 0v10c-5 4-10-4-14 0"/>',
  flame:'<path d="M13 2c3 4 1 5.5 3 8 .7-1 1-2 1-3 3 3 4 6 3 9a8 8 0 0 1-16-1c0-3.5 1.5-5.5 4-8 .1 2 1 3 2 3.5C8.7 7 12 5 13 2Z"/><path d="M12 12c-.5 2-3.7 3.5-3.7 5.7a3.7 3.7 0 0 0 7.4 0c0-2.2-2.3-3.7-3.7-5.7Z"/>',
  arrow:'<path d="M4 12h15m-6-5 6 5-6 5"/>',
  target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  gamepad:'<path d="M7 6h10c3 0 4 2.5 4.5 6l.4 3.5a2.6 2.6 0 0 1-4.5 2.1L15 15H9l-2.4 2.6a2.6 2.6 0 0 1-4.5-2.1l.4-3.5C3 8.5 4 6 7 6Z"/><path d="M7.5 8.5v5m-2.5-2.5h5m5 .5h.01m3-2h.01"/>',
  compass:'<circle cx="12" cy="12" r="8"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3m-6-5-2.5 7.5L7 17l2.5-7.5L17 7Z"/>',
  lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  cross:'<path d="M12 2v20M5 8h14"/>',
  shield:'<path d="M12 3 4 6v6c0 5 4.5 8 8 10 3.5-2 8-5 8-10V6l-8-3Z"/><path d="M12 7v10m-4-7h8"/>',
  scales:'<path d="M12 3v17m-6 1h12M3 7l9-2 9 2M5 7l-3 8h6L5 7Zm14 0-3 8h6l-3-8Z"/>',
  candle:'<path d="M9 10h6v11H9zM6 21h12m-6-13c-2 0-3-2-1-4 1-.8 1.5-1.8 1.5-2.5 2 2 3 6.5-.5 6.5Z"/>',
  eye:'<path d="M2 12c3-4 6.3-6 10-6s7 2 10 6c-3 4-6.3 6-10 6S5 16 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  key:'<circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-4-4 2-2m0 4 2-2"/>',
  crown:'<path d="m3 7 5 3 4-6 4 6 5-3-2 11H5L3 7Zm3 14h12"/>',
  star:'<path d="m12 2 2.4 7.6H22l-6 4.5 2.1 7.2-6.1-4.6-6.1 4.6L8 14.1 2 9.6h7.6L12 2Z"/>',
  tree:'<path d="M12 21V9m-4 2 4 4 4-4M4 15C1 12 3 8 6 7c0-3 2-5 6-5s6 2 6 5c3 1 5 5 2 8-2 1-5 1-8 0-3 1-6 1-8 0Z"/>',
  wind:'<path d="M2 8h13a2.5 2.5 0 1 0-2.5-2.5M2 12h18a2 2 0 1 1-2 2m-16 2h9a2.5 2.5 0 1 1-2.5 2.5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  rotate:'<rect x="7" y="4" width="10" height="16" rx="2" transform="rotate(35 12 12)"/><path d="M3 9a8 8 0 0 1 7-7M3 5v4h4m14 6a8 8 0 0 1-7 7m7-3v-4h-4"/>',
  chest:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 11h18m-11-1h4v4h-4z"/>',
  hammer:'<path d="m4 20 9-9m-3-6 4-3 7 7-3 4zM8 19l-2-2"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 5-4 5-4-5 4-5Z"/>',
  scroll:'<path d="M6 3h12a2 2 0 0 1 2 2v2h-4V5a2 2 0 0 0-2-2H6Zm0 0a2 2 0 0 0 0 4h1v12a2 2 0 0 0 2 2h10v-4H9v2m1-11h3m-3 4h4"/>',
  bow:'<path d="M5 19 19 5M6 4c8-1 15 6 14 14L6 4Zm10 1h3v3"/>',
  wand:'<path d="m4 20 11-11m0-6v6m-3-3h6m2 6v4m-2-2h4M5 4v4M3 6h4"/>',
  heart:'<path d="M12 21S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12Z"/>'
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.star}</svg>`;
}

export const chapters = [
  {name:'에베소', subtitle:'첫 사랑의 폐허', ref:'2:1–7', vref:'2:7', scene:'ephesus', symbol:'flame', praise:'수고하며 인내했고, 거짓된 가르침을 분별하였다.', rebuke:'처음 사랑을 떠났다. 어디서 떨어졌는지 기억하고 처음에 하던 일을 행하라.', verse:'이기는 자에게는 하나님의 낙원에 있는 생명나무의 열매를 주어 먹게 하리라.', reward:['fruit'], boss:['니골라','거짓 목자'], line:'네가 처음 품었던 사랑은 여기서 아무 힘도 없어.'},
  {name:'서머나', subtitle:'환난의 골짜기', ref:'2:8–11', vref:'2:10–11', scene:'coast', symbol:'shield', praise:'환난과 가난을 견뎠으나 실상은 부요하다.', rebuke:'다가올 고난을 두려워하지 말고 죽기까지 신실하라.', verse:'죽기까지 충성하라. 내가 생명의 면류관을 네게 주리라.', reward:['crown'], boss:['회당장','서기관','바리새인'], line:'오늘 밤, 너의 믿음이 무엇을 견디는지 보겠다.'},
  {name:'버가모', subtitle:'두 마음의 성소', ref:'2:12–17', vref:'2:17', scene:'temple', symbol:'scales', praise:'위협 속에서도 주의 이름을 붙들고 믿음을 버리지 않았다.', rebuke:'올무를 놓는 발람의 가르침에 매인 자들이 있으니 돌이키라.', verse:'이기는 자에게는 감추었던 만나와 새 이름을 쓴 흰 돌을 주리라.', reward:['manna','stone'], boss:['발람','발락'], line:'네가 이미 아는 길 말고, 더 쉬운 길을 보여 주지.'},
  {name:'두아디라', subtitle:'미혹의 불꽃', ref:'2:18–29', vref:'2:26–28', scene:'babylon', symbol:'candle', praise:'사랑과 섬김, 믿음과 인내가 있고 나중 행위가 처음보다 많다.', rebuke:'스스로 예언자라 하는 이세벨의 미혹을 허용하였다. 가진 것을 굳게 붙들라.', verse:'이기는 자에게는 여러 나라를 다스리는 권세와 새벽별을 주리라.', reward:['rod','morning'], boss:['이세벨'], line:'네가 지키려는 경계는 네가 만든 감옥일 뿐이야.'},
  {name:'사데', subtitle:'잠든 파수꾼', ref:'3:1–6', vref:'3:5', scene:'coast', symbol:'eye', praise:'옷을 더럽히지 않은 몇 사람이 남아 있다.', rebuke:'살았다 하는 이름은 있으나 죽었다. 깨어 남은 것을 굳게 하라.', verse:'이기는 자는 흰 옷을 입을 것이다. 그의 이름을 생명책에서 지우지 않으리라.', reward:['robe','book'], waves:[['잠든 파수꾼'],['잊힌 문지기','잠든 파수꾼'],['깨어난 심문관']], line:'우린 오랫동안 이 이름으로 살아왔어. 정말 깨어 있어야 할까?'},
  {name:'빌라델비아', subtitle:'열린 문의 빛', ref:'3:7–13', vref:'3:12', scene:'temple', symbol:'key', praise:'적은 능력으로도 말씀을 지키고 주의 이름을 부인하지 않았다.', rebuke:'가진 것을 굳게 잡아 아무도 면류관을 빼앗지 못하게 하라.', verse:'이기는 자를 내 하나님의 성전 기둥으로 삼고 그 위에 새 이름을 쓰리라.', reward:['pillar','seal'], waves:[['문턱의 파수병'],['닫는 자','문턱의 파수병'],['열쇠를 삼킨 자']], line:'힘이 적은 네가 이 문을 지나리라 믿느냐?'},
  {name:'라오디게아', subtitle:'미지근한 보좌', ref:'3:14–22', vref:'3:21', scene:'ephesus', symbol:'crown', praise:'사랑하는 이들을 책망하고 징계한다. 문을 열면 함께 먹으리라.', rebuke:'부족함이 없다 여기나 영혼은 가난하다. 열심을 내고 돌이키라.', verse:'이기는 자에게는 내가 내 보좌에 함께 앉게 하여 주리라.', reward:['throne'], waves:[['재물의 수문장'],['무딘 자','눈먼 자'],['미지근한 왕좌']], line:'가진 것으로 충분해. 무엇을 더 찾아 헤매느냐?'},
  {name:'나의 내면', subtitle:'거울 속의 순례자', ref:'', vref:'', scene:'coast', symbol:'eye', verse:'지켜 온 길 끝에서 자신의 그림자와 마주합니다.', boss:['옛 사람'], reward:['renewal'], line:'내가 네게 힘을 주었는데, 이제 나를 버리려 하느냐?'},
  {name:'바벨론', subtitle:'무너지는 큰 성', ref:'17–18장', vref:'18:2', scene:'babylon', symbol:'crown', verse:'크고 영화로웠던 성이 무너지고, 그 빛이 사라진다.', waves:[['큰 음녀'],['열 왕 Ⅰ','열 왕 Ⅱ','열 왕 Ⅲ','열 왕 Ⅳ','열 왕 Ⅴ'],['열 왕 Ⅵ','열 왕 Ⅶ','열 왕 Ⅷ','열 왕 Ⅸ','열 왕 Ⅹ'],['여덟째 왕']], reward:['seal'], line:'이 성의 빛이 사라지면 네 앞에 무엇이 남겠느냐?'},
  {name:'영계', subtitle:'별들이 떨어진 자리', ref:'20–21장', vref:'21:1', scene:'heaven', symbol:'star', verse:'처음 하늘과 처음 땅이 지나가고 새 하늘과 새 땅을 보았다.', waves:[['범죄한 천사 Ⅰ','범죄한 천사 Ⅱ','범죄한 천사 Ⅲ','범죄한 천사 Ⅳ'],['큰 붉은 용'],['옛 뱀']], reward:[], line:'네가 지키려 한 이름은 처음부터 없었다.'}
];

export function hasEarnedArmor(run) {
  return (run?.clears.filter(stage=>stage>=0&&stage<7).length??0)>=2;
}

export const classes = {
  pilgrim:{name:'성도', icon:'swords', weapon:'검', damage:26, range:.153, cooldown:.27, color:'#ffd88c', detail:'균형 잡힌 연격. 세 번째 공격의 범위가 넓어집니다.'},
  warrior:{name:'전사', icon:'hammer', weapon:'큰 칼', damage:34, range:.178, cooldown:.42, color:'#ffa974', evolution:'rod', detail:'느린 광역 베기. 모아 치면 적을 크게 밀어냅니다.'},
  summoner:{name:'소환술사', icon:'wand', weapon:'완드', damage:22, range:.136, cooldown:.27, color:'#a7f4be', evolution:'book', detail:'완드로 근접 공격하며 영체가 주기적으로 적을 공격합니다.'},
  mage:{name:'마법사', icon:'scales', weapon:'저울', damage:18, range:.27, cooldown:.34, color:'#c6a4fa', evolution:'morning', detail:'정해진 거리에 마법을 투사하고, 모으기로 무리를 타격합니다.'},
  ranger:{name:'궁수', icon:'bow', weapon:'활', damage:14, range:.44, cooldown:.22, color:'#8bdbfe', evolution:'stone', detail:'가장 먼 사거리. 모으기 공격으로 적을 관통합니다.'}
};

export const relics = {
  fruit:['생명나무의 열매','tree','최대 생명력 +18. 획득할 때 생명력 +35.'],
  crown:['생명의 면류관','crown','한 여정에 한 번, 쓰러질 때 생명력 38%로 일어납니다.'],
  manna:['감추었던 만나','chest','적을 쓰러뜨릴 때 생명력 +2. 전투방 정화 시 +5.'],
  stone:['흰 돌','bow','공격력 +8%. 궁수의 활이 진화하고 모든 화살이 관통합니다.'],
  rod:['철장','hammer','공격력 +10%. 전사의 큰 칼이 진화해 모으기 충격파가 생깁니다.'],
  morning:['새벽별','star','모으기 공격력 +25%. 마법사의 저울이 진화해 폭발 범위가 넓어집니다.'],
  robe:['흰 옷','shield','받는 피해 -20%.'],
  book:['생명책 녹명','book','최대 생명력 +12. 소환술사의 완드가 진화해 영체가 둘이 됩니다.'],
  pillar:['성전의 기둥','shield','최대 생명력 +26.'],
  seal:['하나님의 인','check','받는 피해 -12%. 새 전투방에서 생명력 +6.'],
  throne:['보좌에 함께 앉음','crown','공격력 +15%.'],
  renewal:['새 사람','flame','대시 재사용 시간이 30% 짧아지고 생명력이 모두 회복됩니다.'],
  ember:['촛대의 불씨','flame','세 번째 연격의 피해 +35%.'],
  wing:['새벽의 깃','wind','이동 속도 +13%. 대시 재사용 시간이 16% 짧아집니다.'],
  spring:['샘의 물병','heart','최대 생명력 +12. 획득할 때 생명력 +20.'],
  oil:['기름병','candle','모으기 시간이 0.16초 빨라집니다.'],
  bronze:['단련한 청동','hammer','모든 무기 피해 +12%.'],
  ash:['정화의 재','star','모으기 공격이 주변 적에게 추가 피해를 줍니다.'],
  veil:['파수꾼의 망토','shield','받는 피해 -13%. 대시 뒤 잠시 피해를 입지 않습니다.'],
  token:['여행자의 은화','coin','전투로 얻는 은화가 두 배가 됩니다.'],
  prayer:['순례자의 기도','heart','모으기 공격으로 적을 맞히면 생명력 +3.'],
  echo:['울림의 인장','swords','세 번째 연격 뒤 같은 방향으로 작은 검기가 나아갑니다.'],
  flint:['불꽃 부싯돌','flame','세 번째 연격을 맞힌 적에게 불씨를 남겨 추가 피해를 줍니다.'],
  warmth:['손 안의 불꽃','candle','모으기 공격력 +18%.'],
  shard:['새벽의 파편','star','모아 치기에 맞은 적의 다음 피격 피해 +20%.'],
  horizon:['길잡이 별','wind','대시 거리가 20% 늘어납니다.'],
  thorns:['가시나무 가지','tree','대시가 최초로 관통한 적에게 피해를 줍니다.'],
  linen:['여행자의 천','shield','받는 피해 −9%. 회복 효과 +10%.'],
  vigilant:['파수꾼의 잔불','eye','생명력이 절반 아래일 때 공격력 +20%.'],
  locket:['봉인된 펜던트','lock','최대 생명력 +10. 다음 방에 들어갈 때마다 생명력 +4.']
};

export const roomTypes = {
  entry:['입구','flag','첫 전투'],
  battle:['무너진 회랑','swords','전투에서 이겨 다른 길을 엽니다.'],
  elite:['강한 적','shield','위험이 큰 대신 은화와 유물을 얻습니다.'],
  mini:['중간 보스','crown','강력한 수문장이 통로를 막고 있습니다.'],
  merchant:['떠돌이 상인','coin','은화를 주고 유물이나 치유를 얻습니다.'],
  rest:['로뎀나무 쉼터','tree','체력을 회복하거나 기도를 새깁니다.'],
  forge:['브살렐의 공방','hammer','은화로 무기 또는 갑옷을 강화합니다.'],
  chest:['보물 창고','chest','봉인을 거두거나 상자를 강제로 엽니다.'],
  event:['길 위의 만남','scroll','선택에 따라 도움, 유물, 매복이 기다립니다.'],
  trial:['촛대의 시련','candle','추가 전투를 치르고 은화와 좋은 유물을 얻습니다.'],
  boss:['마지막 방','crown','교회의 싸움을 끝내고 약속을 받습니다.']
};

export const prologue = [
  ['나팔 소리 같은 음성','주의 날, 목자 요한은 성령에 감동되어 뒤에서 나팔 소리 같은 큰 음성을 들었습니다.','요한계시록 1:10'],
  ['일곱 금 촛대','그가 돌아보니 일곱 금 촛대 사이에 인자 같은 이가 계셨습니다. 그분은 요한이 본 것을 기록하여 일곱 교회에 보내도록 말씀하셨습니다.','요한계시록 1:11–13'],
  ['편지를 듣는 사람','에베소의 작은 집에서 두루마리가 펼쳐졌습니다. 이름 없는 한 성도가 둘러앉은 이들과 함께 이기는 자에게 주시는 약속을 들었습니다.','요한계시록 2:1–7'],
  ['지키러 가는 길','모임이 끝난 뒤, 성도는 등불을 들어 문을 나섰습니다. 어제 들었던 말씀을 오늘 지키러 가는 길이었습니다.','']
];

export const encounters = [
  {name:'넘어진 순례자', text:'무너진 담 아래에 지친 순례자가 앉아 있습니다. 그는 붕대와 물을 구합니다.', choices:[['물과 붕대를 건넨다','은화 12개로 「순례자의 기도」 획득','mercy'],['빈 물통을 받아 든다','샘을 찾아 생명력 12 회복','water']]},
  {name:'지워진 두루마리', text:'바람에 날리던 편지가 돌 사이에 걸렸습니다. 밀랍 봉인이 반쯤 뜯겨 있습니다.', choices:[['여기서 편지를 읽는다','말씀을 간직해 「촛대의 불씨」 획득','scroll'],['길잡이에게 가져간다','은화 21개 획득','sale']]},
  {name:'꺼져가는 촛대', text:'갈림길 한가운데 촛대가 흔들립니다. 언덕 아래에서 발소리가 들립니다.', choices:[['불을 지킨다','매복을 물리치고 「정화의 재」 획득','ambush'],['남은 기름을 담는다','「기름병」 획득','oil']]},
  {name:'부서진 문 너머의 지름길', text:'벽이 무너져 좁은 통로가 생겼습니다. 건너편에서 은빛 물건이 반짝입니다.', choices:[['돌더미를 넘어간다','생명력 10을 써서 「새벽의 깃」 획득','wing'],['옆의 작은 샘을 찾는다','생명력 12 회복','water']]}
];
export const affinities = {
  combo:{name:'연격',icon:'swords',color:'#ffd285',items:['ember','bronze','echo','flint'],
    bonuses:['일반 공격 재사용 시간 −15%','세 번째 공격 후 추가 검기']},
  charge:{name:'모아 치기',icon:'star',color:'#d7aeff',items:['oil','ash','warmth','shard','prayer'],
    bonuses:['모으기 공격 피해 +14%','모으기 공격 뒤 빛의 파동']},
  dash:{name:'기동',icon:'wind',color:'#89e5d9',items:['wing','horizon','thorns'],
    bonuses:['대시 재사용 시간 −20%','대시 경로에 남는 타격']},
  guard:{name:'생존',icon:'shield',color:'#b3d9a5',items:['spring','veil','linen','locket','vigilant'],
    bonuses:['받는 피해 −10%','생명력이 절반 아래면 피해 감소 효과 두 배']}
};
export const ordinaryRelics = [...Object.values(affinities).flatMap(a=>a.items),'token'];
export const affinityFor = (id) => Object.keys(affinities).find(a=>affinities[a].items.includes(id));
export const resonance = (run,id) => affinities[id].items.filter(item=>run.relics.includes(item)).length;
export const difficultyNames = ['기본','하드','진리'];
