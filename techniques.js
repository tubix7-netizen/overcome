import {spellAt,hasSpells} from './spellbook.js';
import {linkedArts} from './linked-arts.js';
import {lotRandom} from './mastery.js';
// The new options share the existing attack or utility slot. Each one
// plays differently and grows through four plain, visible mastery steps.
// `origin` is the weapon's base skill; its name and summary live in arts.js.
// `instant` skills (dodges, guards, dashes) skip the casting wind-up.
const skill=(id,{name,style,description,icon,art,cost,cooldown,ranks,instant=false})=>
  Object.freeze({id,name,style,description,icon,art,cost,cooldown,instant,ranks:Object.freeze(ranks),manaDelta:0,cooldownScale:1});
const origin=(spec)=>skill('origin',spec);

const catalogue={
  sword:{
    first:[
      origin({style:'원거리 견제',cost:22,cooldown:4,
        ranks:['평타 3타에 작은 검기를 날립니다. 고유기 사거리도 2m 늘어납니다.','평타 2타에 엇베기가 이어집니다. 고유기 검기가 커지고 15% 강해집니다.','대시 공격에 찌르기를 더합니다. 고유기는 0.25초 뒤 검기를 한 번 더 날립니다(50%).','3단계 모아치기에 세 갈래 검기를 날립니다. 고유기의 칼자국이 0.6초 뒤 터집니다(35%).']}),
      skill('flash-thrust',{name:'섬광 돌파',style:'돌진 암살',art:'stone-step',cost:20,cooldown:5.5,instant:true,
        description:'바라보는 방향으로 번개처럼 돌진해 지나간 길의 적을 모두 벱니다. 돌진 중에는 피해를 받지 않고, 적을 처치하면 재사용 대기 시간이 초기화됩니다.',
        icon:'M3 12h13m-4-5 5 5-5 5M3 6l4 2M3 18l4-2M18 4l3 8-3 8',
        ranks:['평타 3타에 섬광 찌르기를 더합니다. 돌진 거리도 1.2m 늘어납니다.','평타 2타에 엇베기가 이어집니다. 돌진 베기가 20% 강해집니다.','대시 공격에 찌르기를 더합니다. 돌진한 길을 0.45초 뒤 다시 벱니다(55%).','3단계 모아치기에 기절 찌르기를 더합니다. 돌진으로 둘 이상을 베면 대기 시간이 절반이 됩니다.']}),
      skill('host-blades',{name:'천군의 검',style:'근접 난전',art:'crosscut',cost:26,cooldown:10,
        description:'빛의 검 네 자루를 불러 6초 동안 몸 주위를 돌게 합니다. 검은 닿는 적을 계속 베고, 시간이 끝나면 가까운 적에게 날아가 꽂힙니다.',
        icon:'M12 2v6m0 8v6M2 12h6m8 0h6M5 5l4 4m6 6 4 4M19 5l-4 4m-6 6-4 4',
        ranks:['평타 3타에 양옆에서 검기를 교차시킵니다. 회전검도 한 자루 늘어납니다.','평타 2타에 엇베기가 이어집니다. 회전검이 2초 더 머뭅니다.','대시 공격에 찌르기를 더합니다. 회전검의 반경과 위력이 20% 커집니다.','3단계 모아치기에 교차 검기와 회전 베기를 더합니다. 회전검 적중 시 마나를 1 회복합니다.']})
    ],
    second:[
      origin({style:'근접 강화',cost:16,cooldown:12,
        ranks:['대시 공격에 불꽃 고리가 터집니다. 화염검 지속 시간도 2초 늘어납니다.','불타는 적이 받는 피해가 10% 늘고 쓰러질 때 폭발합니다.','켜는 순간 주위에 화염 폭발(80%)이 일어납니다.','3단계 화염베기가 앞으로 불꽃 파도를 보냅니다.']}),
      skill('parry',{name:'되받는 방패',style:'반격 방어',art:'pilgrim-guard',cost:12,cooldown:7,instant:true,
        description:'0.7초 동안 방패를 들어 모든 공격을 막습니다. 막아 내면 탄환을 되돌려 보내고 주변을 크게 베어 반격하며, 공격 고유기의 재사용 대기 시간이 초기화됩니다.',
        icon:'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zM8 12l3 3 5-6',
        ranks:['방어가 0.2초 늘고 막으면 대시 1회를 얻습니다.','반격 베기가 30% 강해지고 공격이 온 방향으로 검기를 날립니다.','반격에 맞은 적이 1초 동안 기절합니다.','막아 낼 때마다 최대 생명의 4%를 회복합니다.']}),
      skill('afterimage',{name:'빛의 분신',style:'분신 협공',art:'watchful-step',cost:14,cooldown:12,instant:true,
        description:'6초 동안 곁에 빛의 분신을 세웁니다. 분신은 순례자를 따라다니며 기본 공격을 할 때마다 같은 베기를 따라 하고(62%), 모아치기에는 한 바퀴를 돌며 벱니다. 순례자는 자리를 옮기지 않습니다.',
        icon:'M8 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 21l2-11 2 11m4 0 2-11 2 11M4 12l4-2m12 2-4-2',
        ranks:['분신이 소환 즉시 한 번 베고 2초 더 머뭅니다.','분신이 평타 2타에 적의 뒤를 노립니다. 베기가 35% 강해집니다.','분신의 회전 베기에 맞은 적이 1.2초 동안 기절합니다.','분신이 사라질 때 가까운 적에게 돌격해 폭발합니다(120%).']})
    ]
  },
  greatsword:{
    first:[
      origin({style:'3연참 · 관통',cost:24,cooldown:5,
        ranks:['고유기 2타에 검기를 날립니다. 균열도 두 번 더 이어집니다.','고유기 2타에 엇베기가 이어집니다. 균열이 20% 강해집니다.','마지막 폭발 자리에 용암이 남아 3초 동안 적을 태웁니다.','균열과 마지막 일섬이 세 갈래로 갈라집니다.']}),
      skill('cyclone',{name:'진홍 회오리',style:'돌격 광역',art:'wheel-cleave',cost:26,cooldown:8,
        description:'1.8초간 이동하며 주변 적을 끌어당겨 벱니다. 회전으로 적을 맞히면 0.8초마다 검기를 모읍니다. 2단계 이상 모아치기로 발사하세요.',
        icon:'M20 8a8 8 0 1 0 0 8m-4-8h4V4m-8 2v10m-3-4h6',
        ranks:['회전이 0.5초 늘고 끝나면 대시 1회를 얻습니다.','회전 중 가까운 적에게 검기를 날립니다. 반경이 0.4m 늘고 12% 강해집니다.','회전이 끝날 때 불꽃 충격파(100%)가 퍼집니다.','회전 중 받는 피해가 40% 줄고 끝나면 바로 모아칠 수 있습니다.']}),
      skill('skyfall-leap',{name:'천벌 낙하',style:'3연참 · 도약',art:'bell-breaker',cost:24,cooldown:7,
        description:'무적으로 도약해 착지한 곳의 적을 1초간 기절시킵니다. 고유기를 두 번 더 누르면 적을 끌어모은 뒤 낙성 베기로 마무리합니다. 추가 마나는 들지 않습니다.',
        icon:'M12 3v10m-4-5 4 5 4-5M5 21l2-5 3 2 2-3 2 3 3-2 2 5',
        ranks:['고유기 2타에 검기를 날립니다. 도약 거리도 1.5m 늘어납니다.','고유기 2타가 두 번 회전해 벱니다. 착지 반경도 0.6m 넓어집니다.','착지 0.5초 뒤 여진(60%)이 한 번 더 퍼집니다.','경직을 두 배로 쌓고 낙성 베기로 검기 1개를 얻습니다.']})
    ],
    second:[
      origin({style:'돌진 방어',cost:18,cooldown:10,instant:true,
        ranks:['돌진 경로의 적을 태웁니다. 불기둥도 2초 더 타오릅니다.','도착하며 한 바퀴 베고 불기둥 범위가 0.6m 넓어집니다.','도착 시 대시 1회를 얻고 기둥 곁에서 평타가 20% 강해집니다.','불기둥이 꺼질 때 크게 폭발합니다(150%).']}),
      skill('iron-stance',{name:'철벽 반격',style:'받아치기',art:'iron-stance',cost:14,cooldown:8,instant:true,
        description:'이동 방향으로 미끄러지며 1.2초간 받는 피해를 80% 줄입니다. 방향을 놓으면 물러납니다. 막으면 검기 1개와 더 강한 반격을 얻습니다.',
        icon:'M12 2 5 5v7c0 4 3 8 7 10 4-2 7-6 7-10V5zM13 6l-4 6h4l-2 6 5-7h-4',
        ranks:['막으면 대시 1회를 얻습니다. 방어가 0.3초 더 이어집니다.','반격이 30% 강해지고 막으면 바로 모아칠 수 있습니다.','반격 베기가 정면으로 충격파를 보냅니다.','막으면 검기가 가득 차고 막은 타격마다 마나를 5 회복합니다.']}),
      skill('war-cry',{name:'전쟁의 함성',style:'광폭 강화',art:'gathering-standard',cost:16,cooldown:14,
        description:'주변 일반 적을 1.2초간 기절시키고 대시 1회를 채웁니다. 6초간 이동과 공격이 25% 빨라지며 대시 공격에 회전 베기가 이어집니다.',
        icon:'M4 9v6h4l5 4V5L8 9zm12 0c1 1 1 5 0 6m3-9c3 3 3 9 0 12',
        ranks:['대시를 2회 채우고 강화가 2초 더 이어집니다.','함성 반경이 1m 넓어지고 기절 시간이 0.4초 늘어납니다.','평타가 20% 강해지고 대시 공격으로 검기를 하나 더 모읍니다.','강화 중 적을 쓰러뜨리면 생명을 2 회복합니다.']})
    ]
  },
  bow:{
    first:[
      origin({style:'근거리 산탄',cost:20,cooldown:4.5,
        ranks:['화살이 두 발 늘어납니다.','위력이 20% 오르고 깃을 터뜨린 화살이 다른 적에게 튕깁니다.','반동 뒤 1.2초간 이동 속도가 40% 오르고 1.5초간 속사가 빨라집니다.','화살이 적을 한 명 더 관통합니다.']}),
      skill('sky-piercer',{name:'천공의 화살',style:'저격 관통',art:'needle',cost:24,cooldown:6.5,
        description:'사냥꾼의 표식을 먼저 겨냥해 일직선의 적을 꿰뚫습니다. 멀수록 강해지고(최대 +80%) 적의 깃을 모두 터뜨려 하나당 피해가 30% 늘어납니다.',
        icon:'M3 21 20 4m-6 0h6v6M4 15l5 5M4 11l9 9',
        ranks:['위력이 15% 오르고 속사 가속 중에는 시위를 0.1초 만에 당깁니다.','화살이 지나간 자리가 1.5초 동안 빛나며 적을 느리게 합니다.','적을 쓰러뜨릴 때마다 재사용 대기 시간이 1초 줄어듭니다.','마지막으로 꿰뚫은 적에게서 빛이 폭발합니다(70%).']}),
      skill('arrow-rain',{name:'하늘 화살비',style:'범위 제압',art:'skyfall',cost:24,cooldown:8,
        description:'표적 지역에 2초 동안 화살비를 쏟아붓습니다. 맞은 적에게 깃 하나를 유지하고 이동을 35% 늦춥니다. 사냥꾼의 표식을 우선합니다.',
        icon:'M6 3v11m-3-3 3 3 3-3m9-8v11m-3-3 3 3 3-3m-9-4v14m-3-3 3 3 3-3',
        ranks:['화살비 범위가 0.6m 넓어집니다.','화살비가 1초 더 이어지고 깃을 둘씩 유지합니다.','화살비가 끝날 때 큰 화살이 꽂혀 폭발합니다(100%).','범위 안의 적이 받는 모든 피해가 15% 늘어납니다.']})
    ],
    second:[
      origin({style:'기동 사격',cost:14,cooldown:9,instant:true,
        ranks:['도약 거리가 1m 늘고 착지할 때 가까운 적에게 관통하는 깃 화살을 쏩니다.','강화 사격이 1.5초 더 이어지고 착지 사격이 깃 둘을 새깁니다.','도약한 자리에 깃털 폭발(70%)이 일어나 적을 밀어냅니다.','강화 사격 중 이동 속도가 30% 빨라집니다.']}),
      skill('snare',{name:'올가미 덫',style:'함정 제어',art:'snare',cost:12,cooldown:6,
        description:'발밑에 덫을 놓습니다(최대 2개). 적이 밟으면 터지면서 깃을 새기고 주변 일반 적을 2초 묶습니다.',
        icon:'M3 18 12 4l9 14zM7 18l5-8 5 8m-9-4h8M2 21h20',
        ranks:['묶는 시간이 0.6초 늘고 발동 시 대시를 1회 채웁니다.','폭발 범위가 0.5m 넓어지고 깃 둘을 새깁니다.','덫을 3개까지 놓을 수 있습니다.','덫에 맞은 적이 받는 피해가 25% 늘어납니다.']}),
      skill('hunter-mark',{name:'사냥꾼의 표식',style:'집중 사냥',art:'hunter-mark',cost:10,cooldown:10,
        description:'가장 강한 적에게 깃 하나와 8초짜리 표식을 새깁니다. 표적은 받는 피해가 30% 늘고 화살이 그 적을 향해 휩니다. 표적을 쓰러뜨리면 두 고유기를 즉시 쓸 수 있습니다.',
        icon:'M12 3v5m0 8v5M3 12h5m8 0h5M7 7l5-2 5 2 2 5-2 5-5 2-5-2-2-5zM12 10v4m-2-2h4',
        ranks:['받는 피해가 10%p 더 늘어나고 깃 둘을 새깁니다.','표식이 3초 더 유지되고 깃을 터뜨리면 0.5초씩 연장됩니다.','표식된 적을 맞힐 때마다 마나를 2 회복합니다.','표식된 적이 쓰러지면 가까운 다른 적에게 표식이 옮겨 갑니다.']})
    ]
  },
  scales:{
    first:[
      origin({style:'연쇄 번개',cost:22,cooldown:4.5,
        ranks:['번개가 두 명 더 건너갑니다.','번개 위력이 20% 오릅니다.','감전된 적은 2초 동안 번개 피해를 20% 더 받습니다.','마지막 적에게서 번개가 폭발합니다(80%).']}),
      skill('ball-lightning',{name:'천둥 구체',style:'지속 제압',art:'verdict',cost:26,cooldown:8,
        description:'천천히 굴러가는 번개 구체를 날립니다. 구체는 3.5초 동안 벽에 튕기며 가까운 적들에게 계속 번개를 뿜습니다.',
        icon:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 4-4 6h4l-2 4',
        ranks:['구체가 1초 더 머뭅니다.','번개가 닿는 거리가 0.8m 늘어납니다.','구체가 동시에 세 명까지 공격합니다(기본 두 명).','구체가 사라질 때 크게 폭발합니다(140%).']}),
      skill('thunderfall',{name:'낙뢰 심판',style:'한방 폭딜',art:'confluence',cost:26,cooldown:7,
        description:'표적 위에 0.6초 뒤 거대한 낙뢰를 떨어뜨립니다. 중심의 적에게 큰 피해를 주고 1.2초 동안 기절시킵니다.',
        icon:'M14 2 5 13h7l-2 9 9-12h-7zM3 22h18',
        ranks:['낙뢰 위력이 20% 오릅니다.','낙뢰 범위가 0.5m 넓어집니다.','1초 뒤 같은 자리에 작은 낙뢰 두 줄기가 더 떨어집니다(40%).','보스에게 주는 낙뢰 피해가 35% 늘어납니다.']})
    ],
    second:[
      origin({style:'감속 장판',cost:16,cooldown:12,
        ranks:['인장 범위가 0.6m 넓어집니다.','인장이 3초 더 유지됩니다.','인장 안의 적에게 1초마다 작은 번개가 떨어집니다(25%).','인장 안에 서 있으면 마나가 두 배 빠르게 찹니다.']}),
      skill('storm-step',{name:'번개 이동',style:'순간 이동',art:'forked-verdict',cost:14,cooldown:7,instant:true,
        description:'번개가 되어 이동 방향으로 6m 순간이동합니다. 출발점과 도착점에서 번개가 터지고, 지나간 길의 적은 감전됩니다.',
        icon:'M3 18h5l4-12 4 12h5M12 6V2',
        ranks:['이동 거리가 1.5m 늘어납니다.','번개 폭발 위력이 30% 오릅니다.','도착 뒤 2초 동안 기본 공격이 가까운 적에게 번개를 튕깁니다.','사용할 때 대시를 1회 충전합니다.']}),
      skill('static-shield',{name:'정전기 보호막',style:'전투 마법사',art:'grounding',cost:18,cooldown:13,
        description:'5초 동안 최대 생명의 30%만큼 피해를 흡수하는 보호막을 두릅니다. 보호막이 있는 동안 가까운 적에게 번개가 튀고, 깨지거나 끝나면 전격 폭발이 일어납니다.',
        icon:'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zm1 5-3 5h3l-1 4',
        ranks:['흡수량이 최대 생명의 10%만큼 늘어납니다.','번개가 더 자주 튑니다.','전격 폭발 위력이 50% 오르고 범위가 1m 넓어집니다.','보호막이 깨지면 2초 동안 이동 속도가 40% 빨라집니다.']})
    ]
  },
  wand:{
    // The attack slot is the summoner's call: every learned kind joins the
    // rotation. Tap the button to turn to the next kind, hold it to call.
    first:[
      origin({style:'소환 · 근접',cost:20,cooldown:3,
        ranks:['창에 찔린 일반 적이 0.4초 동안 경직합니다.','생명이 25% 늘고, 창이 둘레의 적도 휩씁니다(50%).','천군 기마병이 됩니다. 불말을 타고 더 빨리 달리며 4초마다 적진을 꿰뚫는 돌격을 합니다(150%).','돌격이 지나간 길에 불길이 남고, 쓰러질 때 불병거가 앞을 휩씁니다(200%).']}),
      skill('soul-swarm',{name:'파리 떼',style:'소환 · 원거리 · 약함',art:'relay',cost:12,cooldown:1.6,
        description:'떼 하나당 역량 2. 파리가 없고 역량이 충분하면 두 떼를 부릅니다. 멀리서 독침을 연사합니다. 출 8:24',
        icon:'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 8 4 5m12 3 4-3M8 16l-4 3m12-3 4 3M5 12h3m8 0h3',
        ranks:['독침을 20% 더 빨리 쏩니다.','독침에 맞은 적이 2초 동안 15% 느려집니다.','파리가 쓰러질 때 작은 역병 구름(220%)을 남깁니다.','황충 떼가 됩니다. 독침이 두 갈래로 날고, 적을 쓰러뜨리면 역량이 남을 때 그 자리에 파리 떼가 하나 더 생깁니다.']}),
      skill('plague-field',{name:'개구리 떼',style:'소환 · 근접 · 약함',art:'spirit-bloom',cost:12,cooldown:1.8,
        description:'한 마리당 역량 2. 개구리가 없고 역량이 충분하면 두 마리를 부릅니다. 적에게 뛰어들어 느리게 합니다. 출 8:6',
        icon:'M6 14c0-4 3-6 6-6s6 2 6 6-3 5-6 5-6-1-6-5zM8 8a2 2 0 1 0 0-4M16 8a2 2 0 1 1 0-4M4 19l3-2m13 2-3-2',
        ranks:['개구리가 착지할 때 둘레의 적도 칩니다(40%).','느리게 하는 힘이 45%로 오릅니다.','개구리가 적을 쓰러뜨리면 생명을 1 회복합니다.','왕개구리가 됩니다. 몸이 커지고 위력과 생명이 40% 늘어납니다.']}),
      skill('hail-cloud',{name:'우박 구름',style:'소환 · 원거리 포격',art:'hail-cloud',cost:18,cooldown:3,
        description:'뒤편 하늘에 우박 구름을 띄웁니다(역량 3). 적을 표시한 뒤 우박을 퍼붓습니다. 지팡이로 지목한 적에게는 0.2초 더 빨리 떨어집니다. 출 9:23',
        icon:'M7 14a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1 0 6zM8 18l-1 2m5-2-1 2m5-2-1 2',
        ranks:['포격 범위가 0.4m 넓어집니다.','우박에 맞은 적이 냉각됩니다.','포격이 한 번에 두 곳에 떨어집니다.','불우박 구름이 됩니다. 불덩이 섞인 우박이 적을 태우고(출 9:24), 흩어질 때 큰 우박(150%)을 떨어뜨립니다.']}),
      skill('flock-sheep',{name:'양',style:'소환 · 지원',art:'flock-sheep',cost:16,cooldown:3,
        description:'순례자 곁을 따르는 양을 부릅니다(역량 3). 양은 싸우지 않지만, 곁(3.6m)에 있는 순례자는 받는 피해가 6% 줄고 소환수는 위력이 18%, 공격 속도가 12% 오릅니다. 양이 여럿이면 셋까지 함께 쌓입니다. 요 10:27',
        icon:'M6 13a3 3 0 0 1 2-5 3 3 0 0 1 5-1 3 3 0 0 1 4 3 3 3 0 0 1-1 6H8a3 3 0 0 1-2-3zM17 12h3l1 2-2 1M9 16v4m5-4v4',
        ranks:['양의 곁이 1m 더 넓어집니다.','곁에 있는 순례자가 2초마다 마나를 1 회복합니다.','곁에 있는 소환수가 1초마다 생명을 2% 회복합니다.','숫양이 됩니다(창 22:13). 축복이 두 배 가까이 강해지고, 8초마다 우렁차게 울어 곁의 소환수를 고무합니다.']}),
      skill('archangel',{name:'천사장',style:'소환 · 근접·원거리 · 최강',art:'archangel',cost:40,cooldown:12,
        description:'천사장을 부릅니다(역량 10). 가까운 적은 검으로 베고, 먼 적에게는 빛의 창을 던지며, 7초마다 적 셋 위로 심판의 빛을 내립니다. 빛이 겹쳐도 적마다 한 번만 맞습니다. 계 12:7',
        icon:'M12 3v6m-3-3h6M5 10c2 0 4 2 7 2s5-2 7-2l-2 5c-2 1-3 2-5 2s-3-1-5-2zM9 17l3 4 3-4',
        ranks:['빛의 창이 적을 하나 더 꿰뚫습니다.','날개 방패: 8초마다 날개를 펼쳐 순례자를 1초 동안 보호하고 소환수의 생명을 10% 회복합니다.','심판의 빛이 다섯 줄기로 늘어납니다.','천사장 미가엘이 됩니다. 불타는 검으로 더 넓게 베고, 심판의 빛 뒤에 나팔 충격파(150%)가 퍼집니다.']})
    ],
    second:[
      origin({style:'소환 지원',cost:16,cooldown:13,
        ranks:['장막 범위가 0.6m 넓어집니다.','장막이 2초 더 유지됩니다.','장막을 펼칠 때 지금 고른 소환수 하나를 부릅니다.','장막 안에서 1초마다 생명을 1 회복합니다.']}),
      skill('spirit-burst',{name:'영혼 폭발',style:'소환 폭파',art:'spirit-haste',cost:14,cooldown:8,
        description:'양을 제외한 전투 소환수가 최대 생명의 30%를 써서 적에게 폭발하는 분신을 보냅니다. 생명은 1 이상 남습니다. 전투 소환수가 없으면 현재 종류 하나를 부릅니다.',
        icon:'M5 19V9m-3 3 3-3 3 3m4 2V4m-3 3 3-3 3 3m4 12V9m-3 3 3-3 3 3',
        ranks:['폭발 위력이 25% 오릅니다.','폭발 범위가 0.5m 넓어집니다.','폭발 뒤 공격령 하나를 다시 부릅니다.','폭발에 맞은 적이 1초 동안 기절합니다.']}),
      skill('healing-lantern',{name:'생명의 등불',style:'회복 지원',art:'spirit-lantern',cost:18,cooldown:15,
        description:'6초간 빛살을 쏘는 등불을 하나 놓습니다. 다시 쓰면 새 등불로 교체합니다. 곁에 있으면 매초 최대 생명의 2%를 회복하고 소환수는 생명을 7%씩 회복하며 공격 속도가 30% 오릅니다.',
        icon:'M10 3h4l1 4H9zm-2 4h8l3 5-3 7H8l-3-7zm4 3-2 4 2 3 2-3zm-5 11h10',
        ranks:['등불이 2초 더 타오릅니다.','등불의 빛살 위력이 30% 오릅니다.','회복량이 1%p 늘어납니다.','등불이 꺼질 때 주변 적을 밀쳐 내며 폭발합니다(100%).']})
    ]
  }
};

for(const spec of linkedArts){
  catalogue[spec.weapon][spec.slot?'second':'first'].push(skill(spec.id,spec));
}
export function techniquePair(){
  return [];
}

// The first arts are drawn by lot as well: three of every sword skill, the
// same three until the room is left.
export function drawTechniques(run,slot,count=3){
  const pool=[...catalogue.sword[slotKey(slot)]],random=lotRandom([run?.map?.seed??run?.graceSeed??'road',run?.church||'',slotKey(slot)].join('/'));
  return Array.from({length:count},()=>pool.splice(Math.floor(random()*pool.length),1)[0]);
}
export const openingTechniques=run=>drawTechniques(run,0);

const slots=['first','second'];
const swordOrigins={first:'swordAttackOrigin',second:'swordUtilityOrigin'};
const slotKey=slot=>slots.includes(slot)?slot:Number.isInteger(slot)?slots[slot]:undefined;
const alternateIds=new Set(Object.values(catalogue).flatMap(group=>
  slots.flatMap(slot=>group[slot].slice(1).map(entry=>entry.id))));
const learned=run=>Array.isArray(run.learnedTechniques)?run.learnedTechniques:[];
const slotOpen=(run,key)=>run.artUnlocks==null||run.artUnlocks[key]===true;

// Retired skills with a counterpart move to that slot's closest new role.
// A saved choice without a counterpart is repaid as a new card.
const legacyTechniques={
  sword:[{'crosscut':'flash-thrust','dawn-reprisal':'origin'},{'pilgrim-guard':'parry','watchful-step':'afterimage'}],
  greatsword:[{'bell-breaker':'skyfall-leap','wheel-cleave':'cyclone','fault-hammer':'origin'},
    {'stone-step':null,anchor:'origin','gathering-standard':'war-cry'}],
  bow:[{needle:'sky-piercer',skyfall:'arrow-rain','crosswind-volley':'origin'},
    {'feather-step':'origin','trail-mark':'hunter-mark'}],
  scales:[{verdict:'ball-lightning',confluence:'thunderfall','forked-verdict':'origin'},
    {grounding:'static-shield',condenser:'origin',repulse:'storm-step','weighing-field':'origin'}],
  wand:[{'guardian-spirit':'origin','spirit-bloom':'plague-field','echo-seal':'soul-swarm','staff-serpent':'flock-sheep'},
    {attendant:'origin',relay:'spirit-burst','spirit-haste':'spirit-burst','spirit-lantern':'healing-lantern'}]
};

export function legacyTechniqueReplacement(weapon,slot,id){
  const mapping=Object.hasOwn(legacyTechniques,weapon)?legacyTechniques[weapon][slots.indexOf(slotKey(slot))]:null;
  return mapping&&Object.hasOwn(mapping,id)?mapping[id]:undefined;
}

export function migrateLegacyTechniques(run){
  const owned=new Set(learned(run).filter(id=>alternateIds.has(id)));
  const selected={...run.techniques};
  for(const key of slots){
    for(const old of new Set([...learned(run),selected[key]])){
      const replacement=legacyTechniqueReplacement(run.weapon,key,old);
      if(replacement===undefined)continue;
      if(replacement==='origin'&&run.weapon==='sword')delete run[swordOrigins[key]];
      else if(replacement)owned.add(replacement);
      if(old===selected[key]){
        if(replacement&&replacement!=='origin')selected[key]=replacement;
        else delete selected[key];
      }
    }
  }
  run.learnedTechniques=[...owned];
  run.techniques=selected;
}

export function techniqueChoices(weapon='sword',slot){
  return Object.hasOwn(catalogue,weapon)?catalogue[weapon][slotKey(slot)]||[]:[];
}

export function findTechnique(weapon,slot,id){
  return techniqueChoices(weapon,slot).find(entry=>entry.id===id)||null;
}

export function discoverableTechniques(run,slot){
  if(hasSpells(run))return [];
  return techniqueChoices(run.weapon,slot);
}

export function availableTechniqueChoices(run,slot){
  return techniqueChoices(run.weapon,slot);
}

export function techniqueOwned(run,slot,id){
  const key=slotKey(slot);
  if(!slotOpen(run,key)||!techniqueChoices(run.weapon,key).some(entry=>entry.id===id))return false;
  if(id!=='origin')return learned(run).includes(id);
  return run.weapon!=='sword'||run[swordOrigins[key]]!==false;
}

export function selectedTechnique(run,slot){
  if(hasSpells(run))return spellAt(run,Number.isInteger(slot)?slot:slots.indexOf(slot));
  const key=slotKey(slot), options=techniqueChoices(run.weapon,key);
  const selected=run.techniques?.[key];
  if(selected&&techniqueOwned(run,key,selected))return options.find(entry=>entry.id===selected);
  return options.find(entry=>techniqueOwned(run,key,entry.id))||options[0];
}

export function unlockTechnique(run,slot,id){
  const key=slotKey(slot);
  if(!slotOpen(run,key)||!techniqueChoices(run.weapon,key).some(entry=>entry.id===id)||techniqueOwned(run,key,id))return false;
  if(id==='origin')delete run[swordOrigins[key]];
  else run.learnedTechniques=[...learned(run),id];
  return true;
}

export function equipTechnique(run,slot,id){
  const key=slotKey(slot);
  if(!techniqueOwned(run,key,id))return false;
  const techniques={...run.techniques};
  if(id==='origin')delete techniques[key];
  else techniques[key]=id;
  if(Object.keys(techniques).length)run.techniques=techniques;
  else delete run.techniques;
  return true;
}

export function learnOpeningTechnique(run,id){
  if(run.weapon!=='sword'||run.artUnlocks?.first!==false||!openingTechniques(run).some(entry=>entry.id===id))return false;
  run.artUnlocks={...run.artUnlocks,first:true};
  if(id==='origin')delete run.swordAttackOrigin;
  else{
    run.swordAttackOrigin=false;
    unlockTechnique(run,0,id);
  }
  return equipTechnique(run,0,id);
}

export function normalizeTechniques(run){
  if(hasSpells(run)){delete run.techniques;return run}
  const owned=[...new Set(learned(run).filter(id=>alternateIds.has(id)))];
  if(owned.length)run.learnedTechniques=owned;
  else delete run.learnedTechniques;
  const swordOwned=slot=>catalogue.sword[slot].slice(1).some(entry=>owned.includes(entry.id));
  if(run.swordAttackOrigin!==false||!swordOwned('first'))delete run.swordAttackOrigin;
  if(run.swordUtilityOrigin!==false||!swordOwned('second'))delete run.swordUtilityOrigin;
  const techniques={};
  for(const key of slots){
    const selected=selectedTechnique(run,key);
    if(selected&&selected.id!=='origin')techniques[key]=selected.id;
  }
  if(Object.keys(techniques).length)run.techniques=techniques;
  else delete run.techniques;
  return run;
}
