// Every weapon carries three attack skills and three utility skills. Each one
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
        ranks:['검기가 2m 더 멀리 날아갑니다.','검기가 커지고 위력이 15% 오릅니다.','0.25초 뒤 두 번째 검기(50%)가 따라 날아갑니다.','검기에 베인 적에게 빛의 칼자국이 남아 0.6초 뒤 터집니다(35%).']}),
      skill('flash-thrust',{name:'섬광 돌파',style:'돌진 암살',art:'stone-step',cost:20,cooldown:5.5,instant:true,
        description:'바라보는 방향으로 번개처럼 돌진해 지나간 길의 적을 모두 벱니다. 돌진 중에는 피해를 받지 않고, 적을 처치하면 재사용 대기 시간이 초기화됩니다.',
        icon:'M3 12h13m-4-5 5 5-5 5M3 6l4 2M3 18l4-2M18 4l3 8-3 8',
        ranks:['돌진 거리가 1.2m 늘어납니다.','돌진 베기 위력이 20% 오릅니다.','지나간 길에 잔상이 남아 0.45초 뒤 한 번 더 베어집니다(55%).','한 번에 적 둘 이상을 베면 재사용 대기 시간이 절반으로 줄어듭니다.']}),
      skill('host-blades',{name:'천군의 검',style:'근접 난전',art:'crosscut',cost:26,cooldown:10,
        description:'빛의 검 네 자루를 불러 6초 동안 몸 주위를 돌게 합니다. 검은 닿는 적을 계속 베고, 시간이 끝나면 가까운 적에게 날아가 꽂힙니다.',
        icon:'M12 2v6m0 8v6M2 12h6m8 0h6M5 5l4 4m6 6 4 4M19 5l-4 4m-6 6-4 4',
        ranks:['검이 한 자루 늘어납니다.','지속 시간이 2초 늘어납니다.','검의 회전 반경과 위력이 20% 커집니다.','회전하는 검이 적을 벨 때마다 마나를 1 회복합니다.']})
    ],
    second:[
      origin({style:'근접 강화',cost:16,cooldown:12,
        ranks:['2초 더 타오르고 첫 베기에 불꽃 검기가 날아갑니다.','불타는 적이 받는 피해가 10% 늘고 기본 3타로 옆 적에게 불을 옮깁니다.','켜는 순간 주위에 화염 폭발(80%)이 일어납니다.','3단계 화염베기가 앞으로 불꽃 파도를 보냅니다.']}),
      skill('parry',{name:'되받는 방패',style:'반격 방어',art:'pilgrim-guard',cost:12,cooldown:7,instant:true,
        description:'0.7초 동안 방패를 들어 모든 공격을 막습니다. 막아 내면 탄환을 되돌려 보내고 주변을 크게 베어 반격하며, 공격 고유기의 재사용 대기 시간이 초기화됩니다.',
        icon:'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zM8 12l3 3 5-6',
        ranks:['0.2초 더 막고 반격 뒤 1.5초 동안 발걸음이 빨라집니다.','반격 위력이 30% 오르고 검기가 날아갑니다.','반격에 맞은 적이 1초 동안 기절합니다.','막아 내면 최대 생명의 4%를 회복하고 대시를 한 번 충전합니다.']}),
      skill('afterimage',{name:'빛의 분신',style:'분신 협공',art:'watchful-step',cost:14,cooldown:12,instant:true,
        description:'6초 동안 곁에 빛의 분신을 세웁니다. 분신은 순례자를 따라다니며 기본 공격을 할 때마다 같은 베기를 따라 하고(62%), 모아치기에는 한 바퀴를 돌며 벱니다. 순례자는 자리를 옮기지 않습니다.',
        icon:'M8 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 21l2-11 2 11m4 0 2-11 2 11M4 12l4-2m12 2-4-2',
        ranks:['분신이 2초 더 머물고 대시 공격에 맞춰 길게 찌릅니다.','분신이 35% 강해지고 기본 3타에 검기를 쏩니다.','분신의 회전 베기에 맞은 적이 1.2초 동안 기절합니다.','분신이 사라질 때 가까운 적에게 돌격해 폭발합니다(120%).']})
    ]
  },
  greatsword:{
    first:[
      origin({style:'3연계 · 검기 방출',cost:24,cooldown:5,
        ranks:['균열이 두 번 더 이어집니다.','균열 폭발 위력이 20% 오릅니다.','마지막 폭발 자리에 용암이 남아 3초 동안 적을 태웁니다.','균열이 세 갈래 부채꼴로 갈라집니다.']}),
      skill('cyclone',{name:'진홍 회오리',style:'돌격 광역',art:'wheel-cleave',cost:26,cooldown:8,
        description:'1.8초 동안 움직이며 주위 적을 끌어당겨 벱니다. 한 번 더 누르면 회전이 끝날 때 홍월참으로 사방을 베고 모은 검기를 쏩니다.',
        icon:'M20 8a8 8 0 1 0 0 8m-4-8h4V4m-8 2v10m-3-4h6',
        ranks:['회전 시간이 0.5초 늘어납니다.','회전 반경이 0.4m 넓어지고 위력이 12% 오릅니다.','회전이 끝날 때 불꽃 충격파(100%)가 퍼집니다.','회전하는 동안 받는 피해가 40% 줄어듭니다.']}),
      skill('skyfall-leap',{name:'천벌 낙하',style:'도약 진입',art:'bell-breaker',cost:24,cooldown:7,
        description:'피해를 피하며 뛰어올라 내려찍고 1초 동안 기절시킵니다. 한 번 더 누르면 착지 뒤 홍월참으로 모은 검기를 쏩니다.',
        icon:'M12 3v10m-4-5 4 5 4-5M5 21l2-5 3 2 2-3 2 3 3-2 2 5',
        ranks:['도약 거리가 1.5m 늘어납니다.','착지 충격 반경이 0.6m 넓어집니다.','착지 0.5초 뒤 여진(60%)이 한 번 더 퍼집니다.','보스에게 경직을 두 배로 쌓습니다.']})
    ],
    second:[
      origin({style:'돌진 · 진지 구축',cost:18,cooldown:10,instant:true,
        ranks:['불기둥이 2초 더 타오르고 지나온 길에 불길이 한 번 더 솟습니다.','착지할 때 적을 끌어당기고 불기둥 범위가 0.6m 넓어집니다.','기둥 곁에서 기본 공격이 20% 강해지고 3타와 2단계 이상 모아치기에 불꽃 검기가 날아갑니다.','불기둥이 꺼질 때 크게 폭발합니다(150%).']}),
      skill('iron-stance',{name:'철벽 반격',style:'받아치기',art:'iron-stance',cost:14,cooldown:8,instant:true,
        description:'방향을 누르고 쓰면 최대 2.5m 이동하며 버팁니다. 1.2초간 밀려나지 않고 피해를 80% 줄인 뒤 막은 만큼 강하게 반격합니다.',
        icon:'M12 2 5 5v7c0 4 3 8 7 10 4-2 7-6 7-10V5zM13 6l-4 6h4l-2 6 5-7h-4',
        ranks:['3.6m까지 걸으며 0.3초 더 버팁니다.','반격 베기가 30% 강해지고 공격을 막았다면 대시를 충전합니다.','반격 베기가 정면으로 충격파를 보냅니다.','자세 중 공격을 받을 때마다 마나 5와 대시 1회를 즉시 회복합니다.']}),
      skill('war-cry',{name:'전쟁의 함성',style:'광폭 강화',art:'gathering-standard',cost:16,cooldown:14,
        description:'대시를 한 번 충전하고 주위 일반 적을 1.2초 기절시킵니다. 6초 동안 공격과 이동이 25% 빨라집니다.',
        icon:'M4 9v6h4l5 4V5L8 9zm12 0c1 1 1 5 0 6m3-9c3 3 3 9 0 12',
        ranks:['함성을 외칠 때 0.32초간 피해를 피하고 강화가 2초 더 갑니다.','함성 반경이 1m 넓어지고 기절 시간이 0.4초 늘어납니다.','기본 공격이 20% 강해지고 기본 3타에 주위 적을 잠시 기절시킵니다.','강화 중 적을 쓰러뜨리면 생명을 2 회복합니다.']})
    ]
  },
  bow:{
    first:[
      origin({style:'근거리 산탄',cost:20,cooldown:4.5,
        ranks:['부채 양쪽에 화살을 한 발씩 더합니다.','후퇴를 마치며 앞에 남은 적에게 화살 두 발을 모아 쏩니다.','후퇴 직후 1초 동안 이동이 40% 빨라지고 첫 기본 사격에 관통 화살이 따라갑니다.','부채살이 적을 한 명 더 꿰뚫고 약점 두 칸을 채웁니다. 기본 사격으로 터뜨리세요.']}),
      skill('sky-piercer',{name:'천공의 화살',style:'저격 관통',art:'needle',cost:24,cooldown:6.5,
        description:'잠깐 시위를 당겨 거대한 빛의 화살을 쏩니다. 일직선의 모든 적을 꿰뚫고, 멀리 있는 적일수록 더 큰 피해(최대 +80%)를 줍니다.',
        icon:'M3 21 20 4m-6 0h6v6M4 15l5 5M4 11l9 9',
        ranks:['위력이 15% 오르고 꿰뚫은 적마다 약점 한 칸을 새깁니다.','화살이 지나간 자리가 1.5초 동안 빛나며 적을 느리게 합니다.','처치하면 주변 적에게 화살 한 발이 튀고 처치한 수만큼 재사용 대기가 1초씩 줄어듭니다.','가장 멀리서 맞은 적의 자리에 빛이 터져 주위에도 피해를 줍니다(55%).']}),
      skill('arrow-rain',{name:'하늘 화살비',style:'범위 제압',art:'skyfall',cost:24,cooldown:8,
        description:'표적 지역에 2초 동안 화살비를 쏟아붓습니다. 범위 안의 적은 계속 피해를 받고 35% 느려집니다.',
        icon:'M6 3v11m-3-3 3 3 3-3m9-8v11m-3-3 3 3 3-3m-9-4v14m-3-3 3 3 3-3',
        ranks:['범위가 0.6m 넓어지고 첫 명중에 약점 한 칸을 새깁니다. 덫에 묶인 적은 두 칸입니다.','화살비가 1초 더 이어지고 마지막 1초 동안 일반 적의 발을 묶습니다.','화살비가 끝날 때 큰 화살이 꽂혀 폭발합니다(100%).','범위 안의 적이 받는 피해가 15% 늘고 그 안에서 약점을 터뜨리면 화살비가 집중됩니다.']})
    ],
    second:[
      origin({style:'기동 사격',cost:14,cooldown:9,instant:true,
        ranks:['도약 거리가 1m 늘고 지나간 적마다 약점 한 칸을 새깁니다.','양옆 화살을 중앙으로 좁혀 쏘고 강화 사격 시간이 1.5초 늘어납니다.','도약한 자리에 깃털 폭발(70%)이 일어나 적을 밀어냅니다.','착지 후 이동 속도가 30% 오르고, 도약했던 자리에서 첫 기본 사격을 따라 관통 화살을 쏩니다.']}),
      skill('snare',{name:'올가미 덫',style:'함정 제어',art:'snare',cost:12,cooldown:6,
        description:'발밑에 덫을 놓습니다(최대 2개). 적이 밟으면 터지면서 주변 적을 2초 동안 묶고 피해를 줍니다.',
        icon:'M3 18 12 4l9 14zM7 18l5-8 5 8m-9-4h8M2 21h20',
        ranks:['묶는 시간이 0.6초 늘고 약점 한 칸을 새깁니다.','범위가 0.5m 넓어지고 일반 적을 덫의 중심으로 끌어당깁니다.','덫을 3개까지 놓습니다. 발동 0.65초 뒤 덫이 한 번 더 조여 적을 기절시킵니다.','덫에 걸리면 약점 두 칸이 차고 받는 피해가 25% 늘어납니다.']}),
      skill('hunter-mark',{name:'사냥꾼의 표식',style:'집중 사냥',art:'hunter-mark',cost:10,cooldown:10,
        description:'가장 강한 적에게 8초 동안 표식을 새깁니다. 표식된 적은 받는 피해가 30% 늘고 화살이 그 적에게 휘어 날아갑니다. 표식된 적을 쓰러뜨리면 두 고유기의 재사용 대기 시간이 초기화됩니다.',
        icon:'M12 3v5m0 8v5M3 12h5m8 0h5M7 7l5-2 5 2 2 5-2 5-5 2-5-2-2-5zM12 10v4m-2-2h4',
        ranks:['표식과 함께 약점 두 칸을 새기고 받는 피해가 10%p 더 늘어납니다.','표식이 3초 더 유지되고 약점을 터뜨릴 때마다 공격 고유기 대기가 1초 줄어듭니다.','표식 적을 맞히면 마나를 2 회복하고 약점을 터뜨리면 옆 적에게 화살이 튀어 약점 한 칸을 새깁니다.','표식된 적이 쓰러지면 가까운 다른 적에게 표식이 옮겨 갑니다.']})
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
        description:'파리 떼를 부릅니다(역량 2). 약하지만 조금 떨어져서 독침을 쉴 새 없이 쏩니다. 출 8:24',
        icon:'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 8 4 5m12 3 4-3M8 16l-4 3m12-3 4 3M5 12h3m8 0h3',
        ranks:['독침 발사 간격이 20% 줄고 세 번째 독침마다 적 하나를 더 꿰뚫습니다.','독침에 맞은 적이 2초 동안 15% 느려집니다.','파리가 쓰러질 때 작은 역병 구름(220%)을 남깁니다.','황충 떼가 됩니다. 독침이 두 갈래로 날고, 적을 쓰러뜨리면 역량이 남을 때 그 자리에 파리 떼가 하나 더 생깁니다.']}),
      skill('plague-field',{name:'개구리 떼',style:'소환 · 근접 · 약함',art:'spirit-bloom',cost:12,cooldown:1.8,
        description:'개구리를 부릅니다(역량 2). 약하지만 적에게 뛰어들어 부딪히고, 맞은 적을 느리게 합니다. 출 8:6',
        icon:'M6 14c0-4 3-6 6-6s6 2 6 6-3 5-6 5-6-1-6-5zM8 8a2 2 0 1 0 0-4M16 8a2 2 0 1 1 0-4M4 19l3-2m13 2-3-2',
        ranks:['뛰어내린 곳에 파문이 퍼져 주변 적을 칩니다(40%).','파문에 닿은 적도 45% 느려집니다.','개구리가 표적을 쓰러뜨리면 순례자의 생명을 1 회복합니다.','왕개구리가 됩니다. 위력과 생명이 40% 늘고 넓어진 파문이 주변의 일반 적을 잠시 기절시킵니다.']}),
      skill('hail-cloud',{name:'우박 구름',style:'소환 · 원거리 포격',art:'hail-cloud',cost:18,cooldown:3,
        description:'뒤편 하늘에 우박 구름을 띄웁니다(역량 3). 구름은 순례자 곁에 머물며 멀리 있는 적에게 표시를 그린 뒤 우박을 퍼붓습니다. 출 9:23',
        icon:'M7 14a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1 0 6zM8 18l-1 2m5-2-1 2m5-2-1 2',
        ranks:['포격 범위가 0.4m 넓어지고 바깥의 적 하나에게 우박 조각이 튑니다(45%).','우박에 맞은 적이 냉각됩니다.','떨어져 있는 적이 있으면 두 곳을 동시에 포격합니다.','불우박 구름이 됩니다. 적을 태우는 불덩이가 섞여 내리고(출 9:24), 쓰러질 때 큰 우박이 떨어집니다.']}),
      skill('flock-sheep',{name:'양',style:'소환 · 지원',art:'flock-sheep',cost:16,cooldown:3,
        description:'순례자 곁을 따르는 양을 부릅니다(역량 3). 양은 싸우지 않지만, 곁(3.6m)에 있는 순례자는 받는 피해가 6% 줄고 소환수는 위력이 18%, 공격 속도가 12% 오릅니다. 양이 여럿이면 셋까지 함께 쌓입니다. 요 10:27',
        icon:'M6 13a3 3 0 0 1 2-5 3 3 0 0 1 5-1 3 3 0 0 1 4 3 3 3 0 0 1-1 6H8a3 3 0 0 1-2-3zM17 12h3l1 2-2 1M9 16v4m5-4v4',
        ranks:['축복의 반경이 1m 넓어지고, 등장할 때 곁의 소환수들이 2초간 피해를 절반만 받습니다.','곁에 있는 순례자가 2초마다 마나를 1 회복합니다.','곁에 있는 다른 소환수가 1초마다 생명을 2% 회복합니다.','숫양이 됩니다(창 22:13). 축복이 두 배 가까이 강해지고, 8초마다 우렁차게 울어 곁의 소환수를 고무합니다.']}),
      skill('archangel',{name:'천사장',style:'소환 · 근접·원거리 · 최강',art:'archangel',cost:40,cooldown:12,
        description:'천사장을 부릅니다(역량 10). 가까운 적은 검으로 베고, 먼 적에게는 빛의 창을 던지며, 7초마다 적 셋 위에 심판의 빛을 내립니다. 계 12:7',
        icon:'M12 3v6m-3-3h6M5 10c2 0 4 2 7 2s5-2 7-2l-2 5c-2 1-3 2-5 2s-3-1-5-2zM9 17l3 4 3-4',
        ranks:['빛의 창이 적을 하나 더 꿰뚫습니다.','날개 방패: 8초마다 날개를 펼쳐 순례자를 1초 동안 보호하고 소환수의 생명을 10% 회복합니다.','심판의 빛이 다섯 줄기로 늘어납니다.','천사장 미가엘이 됩니다. 불타는 검으로 더 넓게 베고, 심판의 빛 뒤에 나팔 충격파(150%)가 퍼집니다.']})
    ],
    second:[
      origin({style:'소환 지원',cost:16,cooldown:13,
        ranks:['장막 반경이 0.6m 넓어지고 펼칠 때 적을 밀쳐 냅니다.','2초 더 유지되고, 3초마다 안에 있는 소환수가 1.5초간 받는 피해가 절반이 됩니다.','장막을 펼칠 때 선택한 소환수 하나를 부릅니다. 자리가 없으면 약한 소환수를 회복합니다.','장막 안에서 1초마다 순례자의 생명을 1 회복합니다.']}),
      skill('spirit-burst',{name:'영혼 폭발',style:'소환 폭파',art:'spirit-haste',cost:14,cooldown:8,
        description:'전투 소환수들이 생명 30%를 써서 가까운 적에게 폭발하는 분신을 보냅니다. 이 기술로 소환수는 쓰러지지 않습니다. 전투 소환수가 없으면 선택한 종류 하나를 부릅니다.',
        icon:'M5 19V9m-3 3 3-3 3 3m4 2V4m-3 3 3-3 3 3m4 12V9m-3 3 3-3 3 3',
        ranks:['폭발 위력이 25% 오르고 분신을 보낸 소환수가 즉시 다시 공격할 수 있습니다.','폭발 반경이 0.5m 넓어지고 적이 1.5초간 35% 느려집니다.','폭발 뒤 선택한 소환수를 부릅니다. 자리가 없으면 약한 소환수를 회복합니다.','폭발에 맞은 일반 적이 1초 동안 기절합니다.']}),
      skill('healing-lantern',{name:'생명의 등불',style:'회복 지원',art:'spirit-lantern',cost:18,cooldown:15,
        description:'적에게 빛살을 쏘는 등불을 6초간 놓습니다. 곁에서는 매초 순례자의 생명이 2%, 소환수의 생명이 7% 회복되고 소환수가 30% 더 빨리 공격합니다.',
        icon:'M10 3h4l1 4H9zm-2 4h8l3 5-3 7H8l-3-7zm4 3-2 4 2 3 2-3zm-5 11h10',
        ranks:['2초 더 타오르고 켜는 순간 곁의 소환수들이 생명 20%를 회복합니다.','빛살이 30% 강해져 한 명 더 꿰뚫고, 곁의 소환수는 매초 생명 10%를 회복합니다.','순례자가 매초 생명 3%를 회복합니다. 3초마다 범위 밖 12m 이내의 다친 소환수 하나를 빛으로 이어 25% 회복시킵니다.','등불이 꺼질 때 주변 적을 밀쳐 내며 폭발합니다(100%).']})
    ]
  }
};

// Melee mastery also changes the basic moves shared by all three loadouts.
const swordTraining={
  sword:['기본 3타 끝에 짧은 검기가 날아갑니다.','대시 공격에 긴 찌르기가 이어집니다.',
    '기본 2타 뒤에 반대로 한 번 더 벱니다.','최대 모아치기에 두 줄기 검기가 교차합니다.'],
  greatsword:['대시 공격 후 되돌려 벱니다.','검기를 5개까지 모을 수 있습니다.',
    '검기 3개 이상이면 기본 3타와 2단계 이상 모아치기에 불꽃 검기가 나갑니다.','검기 5개를 쏘면 돌아오는 참격이 한 번 더 가릅니다.']
};
for(const [weapon,extras] of Object.entries(swordTraining)){
  catalogue[weapon].first=catalogue[weapon].first.map(entry=>skill(entry.id,{...entry,
    ranks:entry.ranks.map((description,i)=>extras[i]+' '+description)}));
}

export function techniquePair(){
  return [];
}

const swordOpening=['origin','flash-thrust','host-blades'];
export function openingTechniques(){
  return catalogue.sword.first.filter(entry=>swordOpening.includes(entry.id));
}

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
  if(run.weapon!=='sword'||run.artUnlocks?.first!==false||!openingTechniques().some(entry=>entry.id===id))return false;
  run.artUnlocks={...run.artUnlocks,first:true};
  if(id==='origin')delete run.swordAttackOrigin;
  else{
    run.swordAttackOrigin=false;
    unlockTechnique(run,0,id);
  }
  return equipTechnique(run,0,id);
}

export function normalizeTechniques(run){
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
