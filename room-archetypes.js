import {rareSites} from './rare-sites.js';
// Half-extents in actor units. A station is [north-to-south depth, half-width,
// optional centre offset]. Two stations at one depth form a square return.
// Both the art and the collision mesh use these measurements.
function outline(x,z,...stations){
  return {size:[x,z],sections:stations.map(([v,w,c=0])=>[v,c-w,c+w])};
}
function reflected(x,z,...north){
  return outline(x,z,...north,...north.slice().reverse().map(([v,w,c=0])=>[-v,w,-c]));
}
const shapes={
  orrery:reflected(10.9,10.9,[-1,.29],[-.90,.53],[-.69,.78],[-.43,.94],[-.25,1]),
  arbour:reflected(11.8,10.4,[-1,.5],[-.75,.5],[-.75,.86],[-.58,1],[-.42,1],[-.42,.76],[-.32,.76],[-.32,1]),
  lyre:outline(10.7,12.6,[-1,.91],[-.69,.91],[-.50,.59],[-.27,.84],[.31,.87],[.52,.74],[.78,.56],[1,.29]),
  jewel:reflected(12,10.4,[-1,.31],[-.70,.54],[-.70,.74],[-.30,1]),
  grove:reflected(8.8,8.3,[-1,.57],[-.68,.89],[-.48,.89],[-.31,1]),
  forge:outline(10.4,9.1,[-1,.75],[-.76,.75],[-.76,1],[.36,1],[.36,.72],[.78,.72],[1,.51]),
  forumSteps:outline(9.8,9,[-1,.63],[-.60,1],[.45,1],[.45,.6],[1,.60]),
  bazaar:reflected(11.6,7.6,[-1,.91],[-.82,1],[-.66,1],[-.66,.76],[-.42,.76],[-.42,1]),
  strongbox:reflected(9.4,9.3,[-1,.70],[-.75,.70],[-.75,1],[-.45,1],[-.45,.85]),
  sluice:reflected(9.5,10.7,[-1,.62],[-.86,.62],[-.86,1],[-.62,1],[-.62,.72],[-.35,.72]),
  belfry:outline(10.3,10,[-1,.38],[-.61,.92],[-.34,1],[.38,1],[.58,.75],[.85,.75],[1,.49]),
  refuge:reflected(12.1,9.5,[-1,.46],[-.76,.46],[-.52,.94],[-.28,1]),
  diamond:reflected(12,11.8,[-1,.20]),
  gallery:reflected(15.2,6.65,[-1,1]),
  nave:reflected(6.65,15.1,[-1,1]),
  crossing:reflected(12.7,12.6,[-1,.35],[-.28,.35],[-.28,1]),
  forum:reflected(11.3,10.4,[-1,.39],[-.93,.64],[-.70,.85],[-.44,.97]),
  bridge:reflected(9,14.5,[-1,.82],[-.68,1],[-.49,1],[-.49,.38],[-.205,.38],[-.205,1]),
  steps:reflected(11.6,11.2,[-1,.29],[-.76,.29],[-.76,.54],[-.52,.54],[-.52,.78],[-.30,.78],[-.30,1]),
  fortress:reflected(11.8,10.8,[-1,.98],[-.66,.98],[-.66,.47],[-.38,.47],[-.38,1]),
  wharf:reflected(8.9,13.4,[-1,.67,-.33],[-.51,.67,-.33],[-.51,.65,.18],[-.26,.65,.18]),
  spindle:reflected(14.5,8.5,[-1,.22],[-.53,.39],[-.36,.78]),
  bow:reflected(13,8.6,[-1,.91],[-.58,.48],[-.35,.48],[-.35,1]),
  stair:reflected(11.9,11.8,[-1,.62,-.38],[-.57,.62,-.38],[-.57,.46,-.14],[-.31,.46,-.14]),
  star:reflected(13.2,12.6,[-1,.20],[-.51,.32],[-.51,.71],[-.30,.55]),
  hexagon:reflected(12.6,9.8,[-1,.48],[-.36,1]),
  wings:reflected(14.6,8.9,[-1,.34],[-.59,.34],[-.59,.87],[-.35,1]),
  shield:outline(10.7,12.3,[-1,.90],[-.62,1],[.31,1],[.78,.50],[1,.23]),
  theatre:outline(13.4,10.7,[-1,.37],[-.82,.75],[-.58,.95],[-.33,1],[.36,.86],[.55,.41],[1,.41]),
  delta:outline(12.2,11.2,[-1,.22],[-.31,.71],[.36,1],[.80,1],[1,.87]),
  hammer:outline(12.4,12.1,[-1,.97],[-.54,.97],[-.54,.49],[-.27,.49],[.26,1],[.26,.32],[1,.32]),
  canal:reflected(8.2,14.1,[-1,.43],[-.81,.43],[-.81,.95],[-.55,.95],[-.55,.63],[-.25,.63]),
  vault:reflected(10.5,11.2,[-1,.78],[-.66,.78],[-.66,.94],[-.42,.94]),
  chalice:outline(11.7,12,[-1,1],[-.65,1],[-.34,.60],[.38,.36],[.70,.36],[.70,.76],[1,.76]),
  cleft:reflected(13.3,9.3,[-1,.50],[-.53,.50],[-.53,.78,-.22],[-.32,.78,-.22]),
  crown:reflected(11.4,12.6,[-1,.42],[-.72,.42],[-.72,.95],[-.40,.70],[-.27,.70])
};

// One itinerary per district, indexed by the saved 4 × 4 map cell. Cells 1
// and 4 are always the two exits from the entrance. No random decoration
// choices, room rewards or visit order can change a previously seen outline.
// Each record specifies the Korean place name, contour and landmark grouping.
const districts={
  ephesus:[
    ['첫사랑의 문','diamond'],['동쪽 열주랑','gallery','quiet'],['찬양의 객석','theatre','choir'],['기름 저장고','vault','votive'],
    ['일곱 불꽃의 길','nave','relic'],['메아리 원극장','forum','flank'],['편지의 갈림길','crossing','sentinel'],['등불의 층계','steps','relic'],
    ['깨진 무대','cleft','turn'],['침묵의 정원','hexagon','quiet'],['두 증인의 뜰','wings','choir'],['옛 수로','canal','quiet'],
    ['돌아보는 길','stair','turn'],['금빛 성배','chalice','relic'],['생명나무 광장','crown','votive']
  ],
  smyrna:[
    ['면류관 부두','canal'],['소금 나루','bridge','choir'],['북방 정박지','wharf','turn'],['바닷바람 길','spindle','sentinel'],
    ['난파선 만','wings','flank'],['작은 등대','nave','relic'],['바위 여울','cleft','turn'],['선박 수리소','hammer','choir'],
    ['항구의 성벽','fortress','votive'],['닻 광장','forum','relic'],['두 물길','bow','quiet'],['비단 창고','gallery','votive'],
    ['진주 뜰','diamond','quiet'],['선원의 계단','steps','choir'],['생명의 닻','shield','flank']
  ],
  pergamum:[
    ['흰 돌의 성문','steps'],['증인의 방패','shield','flank'],['대리석 층계','stair','turn'],['산등성이','nave','votive'],
    ['흰 돌 광장','diamond','relic'],['판결의 법정','theatre','choir'],['바위 투기장','hexagon','quiet'],['무너진 성문','cleft','turn'],
    ['망루 사이','bridge','votive'],['쌍검의 전당','gallery','flank'],['증언의 단','delta','relic'],['서쪽 병영','fortress','choir'],
    ['석공의 마당','hammer','quiet'],['칼날 능선','spindle','sentinel'],['새 이름의 길','crossing','relic']
  ],
  thyatira:[
    ['자줏빛 직조장','wings'],['물레의 축','spindle','flank'],['북실 통로','cleft','turn'],['염료 수로','canal','choir'],
    ['베틀 골목','gallery','choir'],['방직공의 뜰','vault','votive'],['홍색 물감터','chalice','relic'],['흰 실 다리','bridge','quiet'],
    ['옷감 시장','bow','sentinel'],['청동 주조장','hammer','choir'],['꼬인 실길','stair','turn'],['자줏실 제단','diamond','relic'],
    ['대장간 앞길','nave','quiet'],['철장의 마당','fortress','flank'],['새벽별 단','star','sentinel']
  ],
  sardis:[
    ['파수의 성문','fortress'],['야경꾼의 길','stair','turn'],['경종 광장','hexagon','relic'],['무너진 성루','cleft','turn'],
    ['북쪽 보루','hammer','choir'],['수비대 회랑','gallery','votive'],['빈 감시소','shield','quiet'],['동문 초소','crossing','sentinel'],
    ['횃불 언덕','delta','choir'],['잊힌 성벽','bridge','votive'],['해자 건널목','canal','quiet'],['기록의 방','vault','relic'],
    ['깨어난 병사들','theatre','flank'],['흰 옷의 길','nave','quiet'],['생명책의 단','steps','relic']
  ],
  philadelphia:[
    ['열린 문','crossing'],['형제의 뜰','bow','sentinel'],['나란한 문','gallery','flank'],['계단식 문루','steps','votive'],
    ['연결 회랑','bridge','quiet'],['다윗의 열쇠','hammer','relic'],['성전의 기둥','nave','choir'],['인내의 길','stair','turn'],
    ['기록의 문','shield','votive'],['두 이름의 길','wings','flank'],['도성의 빛','star','sentinel'],['새 성전 앞길','crown','choir'],
    ['돌아가는 문','wharf','turn'],['세 이름의 뜰','forum','relic'],['봉인 광장','diamond','quiet']
  ],
  laodicea:[
    ['두 샘의 문','bridge'],['차가운 샘','diamond','sentinel'],['수문 관제소','fortress','choir'],['넘치는 잔','chalice','relic'],
    ['온천 수로','canal','choir'],['교차 수문','crossing','votive'],['원형 목욕탕','forum','flank'],['상수도교','nave','quiet'],
    ['정금 제련소','hammer','choir'],['갈라진 샘','cleft','turn'],['포도주 저장고','vault','relic'],['범람원','delta','quiet'],
    ['동쪽 물시장','gallery','sentinel'],['두 물의 합류','wharf','turn'],['보좌의 뜰','theatre','flank']
  ],
  inner:[
    ['고요한 거울','forum'],['고백의 길','nave','choir'],['잔상의 문','crossing','votive'],['빈 무대','theatre','quiet'],
    ['마음의 눈','spindle','relic'],['두 얼굴','stair','turn'],['비친 하늘','diamond','sentinel'],['갈라진 마음','bow','flank'],
    ['내려놓는 길','steps','quiet'],['옛 사람의 방','vault','relic'],['잊힌 조각','cleft','turn'],['지난 발자국','wharf','turn'],
    ['새 마음','shield','choir'],['마지막 질문','bridge','votive'],['메아리','gallery','flank']
  ],
  babylon:[
    ['황금 성벽','hexagon'],['탐욕의 잔','chalice','relic'],['왕의 대로','nave','flank'],['상인의 길','gallery','votive'],
    ['무너진 탑','fortress','choir'],['황금 계단','steps','choir'],['붉은 광장','theatre','flank'],['검은 물길','canal','quiet'],
    ['교역 부두','wharf','turn'],['왕관의 무게','crown','sentinel'],['나뉜 길','crossing','votive'],['폐허의 길','cleft','turn'],
    ['저무는 성','delta','quiet'],['금고의 문','vault','relic'],['마지막 연회','forum','choir']
  ],
  spirit:[
    ['별빛의 문','star'],['동쪽 나팔','wings','flank'],['강의 시작','canal','choir'],['침묵의 뜰','diamond','quiet'],
    ['구름의 계단','steps','relic'],['빛의 다리','bridge','votive'],['깊은 물','wharf','turn'],['나팔의 길','gallery','choir'],
    ['하늘 길','nave','quiet'],['네 바람','crossing','sentinel'],['새벽의 문','hexagon','flank'],['저녁 별','spindle','relic'],
    ['승리의 관','crown','votive'],['심판의 단','theatre','choir'],['갈라진 땅','cleft','turn']
  ]
};

// District proportions also carry through to service rooms. Quays run deep,
// the loom district spreads east to west and the ramparts are almost square.
const proportions={
  ephesus:[1.04,.98],smyrna:[.94,1.10],pergamum:[1,1.03],thyatira:[1.12,.93],
  sardis:[.98,.98],philadelphia:[.97,1.08],laodicea:[1.06,1.06],
  inner:[.94,1],babylon:[1.08,1],spirit:[1.03,1.10]
};
const services={
  ...Object.fromEntries(Object.entries(rareSites).map(([id,v])=>[id,[v.title,v.shape]])),
  rest:['로뎀나무 뜰','grove'],
  workshop:['모루의 안뜰','forge'],
  event:['발견의 뜰','forumSteps'],
  shop:['교역 회랑','bazaar'],
  treasure:['보물 금고','strongbox'],
  waterworks:['수문의 방','sluice'],
  ordeal:['파수의 초소','belfry'],
  antipasTrial:['증인의 피난처','refuge']
};

// The same sort of room was built differently on a quay, on a rampart and
// inside a vineyard. These profiles describe the local masonry, in fractions
// of the north/south run. Adjacent stations at one depth make a square turn.
// Each is blended into the actual banks, keeping offsets such as a broken
// wharf's and leaving the central landing and both gate axes free.
const banks={
  ephesus:[], // keep the theatre district's straight colonnades and diamond
  smyrna:[[.47,.55],[.72,.55],[.72,1],[1,1]], // piers and outer moorings
  pergamum:[[.53,.98],[.8,.67],[1,.23]], // slopes of the acropolis
  thyatira:[[.44,.62],[.72,1],[1,.44]], // a spindle swelling at each end
  sardis:[[.5,1],[.5,.55],[.73,.55],[.73,.94],[1,.94]], // towers and parapets
  philadelphia:[[.52,1],[.52,.49],[1,.49]], // transverse hall with long doors
  laodicea:[[.43,.66],[.60,.67],[.76,.92],[.89,.82],[1,.38]], // two lobes
  inner:[[.53,.57],[.53,.97],[.84,.97],[1,.52]], // facing mirror galleries
  babylon:[[.43,1],[.43,.78],[.66,.78],[.66,.54],[.86,.54],[.86,.32],[1,.32]],
  spirit:[[.46,.50],[.61,1],[.74,.56],[1,.27]] // points of a star
};

// Merge profiles in their own order. When a square turn appears in one
// profile, sample the other exactly there instead of rounding the corner.
function combineBanks(base,profile,strength){
  if(!profile.length)return base;
  const stops=new Set([...base,...profile].map(row=>row[0]));
  function slice(rows,z){
    const same=rows.filter(row=>row[0]===z);
    if(same.length)return same;
    const i=rows.findIndex(row=>row[0]>z);
    const a=rows[i-1],b=rows[i],t=(z-a[0])/(b[0]-a[0]);
    return [[z,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]];
  }
  const sections=[];
  for(const z of [...stops].sort((a,b)=>a-b)){
    const old=slice(base,z),next=slice(profile,z);
    for(let i=0;i<Math.max(old.length,next.length);i++){
      const [,l,r]=old[i]||old[0],[,u,v]=next[i]||next[0];
      sections.push([z,l+(u-l)*strength,r+(v-r)*strength]);
    }
  }
  return sections;
}
function battleBanks(sections,church,kind){
  const local=banks[church];
  if(local?.length){
    const profile=local.map(([z,r])=>[z,-r,r]);
    const rear=profile.slice().reverse().map(([z,l,r])=>[-z,l,r]);
    sections=combineBanks(sections,[...rear,...profile],.49);
  }
  // Strong enemies guard a second terrace through a narrow neck. Lieutenants
  // instead get a wide central arena, with sheltered alcoves at the rear.
  if(kind==='elite')return combineBanks(sections,[
    [-1,-.81,.81],[-.71,-1,1],[-.71,-.35,.35],[-.46,-.35,.35],
    [-.46,-1,1],[.55,-1,1],[1,-.32,.32]
  ],.46);
  if(kind==='mid')return combineBanks(sections,[
    [-1,-.28,.28],[-.86,-.56,.56],[-.86,-1,1],[-.49,-1,1],
    [.51,-1,1],[.75,-.73,.73],[.75,-.44,.44],[1,-.44,.44]
  ],.55);
  return sections;
}
// Each cell has two authored alternatives, with contrasting silhouettes
// and different approaches. Pairing the plan by map cell keeps entrances,
// landmarks and flank paths consistent on revisits and saved runs.
const districtsByEdition={
  ephesus:[
    'lobes bastion courtyard lantern relay ribbon lock causeway fins canted terraces fan span fish'.split(' '),
    'lantern fins terraces lobes courtyard canted fish bastion lock ribbon fan span causeway relay'.split(' '),
  ],
  smyrna:[
    'lantern terraces ribbon lobes span causeway fish relay lock fan bastion fins courtyard canted'.split(' '),
    'courtyard canted lobes fan lantern bastion causeway fins span ribbon terraces lock relay fish'.split(' '),
  ],
  pergamum:[
    'canted lock lantern span courtyard relay lobes terraces bastion fins fish ribbon fan causeway'.split(' '),
    'courtyard terraces bastion fish lock lobes fan canted lantern causeway relay fins ribbon span'.split(' '),
  ],
  thyatira:[
    'bastion causeway courtyard relay ribbon span lantern lobes terraces canted lock fan fins fish'.split(' '),
    'fan bastion terraces lobes fish ribbon span canted lock courtyard fins lantern causeway relay'.split(' '),
  ],
  sardis:[
    'fish relay lobes bastion causeway fins canted lock ribbon lantern span courtyard terraces fan'.split(' '),
    'relay lobes fan span lantern canted fish fins terraces bastion causeway ribbon courtyard lock'.split(' '),
  ],
  philadelphia:[
    'relay fan fins lantern courtyard terraces lock bastion causeway fish canted ribbon lobes span'.split(' '),
    'fan lantern causeway canted relay ribbon span courtyard bastion lock fish terraces fins lobes'.split(' '),
  ],
  laodicea:[
    'span fins canted terraces lock causeway lantern courtyard lobes ribbon fan bastion fish relay'.split(' '),
    'courtyard causeway fish fan span fins bastion relay ribbon terraces lock lantern canted lobes'.split(' '),
  ],
  inner:[
    'terraces relay lobes bastion fins fish ribbon lock causeway span lantern courtyard canted fan'.split(' '),
    'courtyard fish span lock causeway relay fan bastion fins lobes ribbon canted terraces lantern'.split(' '),
  ],
  babylon:[
    'lock lantern causeway courtyard relay lobes bastion fins terraces canted ribbon fan span fish'.split(' '),
    'fish bastion terraces relay lobes ribbon span lantern canted courtyard fan fins causeway lock'.split(' '),
  ],
  spirit:[
    'lobes courtyard ribbon bastion span lantern fish terraces lock causeway fan fins canted relay'.split(' '),
    'canted terraces fish ribbon lantern fins lobes courtyard span bastion lock causeway relay fan'.split(' '),
  ],
};
const extensions={
  lock:[reflected(9.2,16,[-1,.44],[-.85,.75],[-.85,1],[-.61,1],[-.61,.32],[-.29,.32],[-.29,.71]),'votive'],
  terraces:[outline(14.6,11.7,[-1,.28],[-.75,.28],[-.75,.57],[-.50,.57],[-.50,1],[.35,1],[.35,.72],[.58,.72],[.58,.32],[1,.32]),'relic'],
  fins:[reflected(15.7,9,[-1,.30],[-.71,.30],[-.71,.94],[-.45,.57],[-.34,.57],[-.34,1]),'votive'],
  causeway:[reflected(8.8,15.5,[-1,.77],[-.67,.77],[-.67,.54],[-.26,.54],[-.26,1]),'relic'],
  lobes:[reflected(11.8,14.8,[-1,.22],[-.88,.65],[-.68,.89],[-.50,.78],[-.36,.32],[-.30,.32]),'relic'],
  canted:[reflected(14.1,11.4,[-1,.54,-.46],[-.59,.54,-.46],[-.59,.77,-.23],[-.39,.77,-.23],[-.39,.39,.02]),'turn'],
  fish:[outline(15.7,10.1,[-1,.21],[-.69,.57],[-.28,1],[.32,1],[.53,.25],[.67,.25],[1,.67]),'flank'],
  span:[reflected(17.3,7.6,[-1,.36],[-.79,.36],[-.79,.82],[-.54,1],[-.4,1]),'sentinel'],
  fan:[outline(13.2,14.1,[-1,.41],[-.79,.84],[-.52,1],[-.4,.81],[.24,.89],[.24,.51],[.45,.43],[1,.23]),'choir'],
  relay:[reflected(9.3,16.6,[-1,.28],[-.79,.94],[-.63,.94],[-.63,.42],[-.46,.42],[-.46,.8],[-.31,.8],[-.31,.43]),'relic'],
  courtyard:[reflected(16.2,8.7,[-1,.82],[-.65,.82],[-.65,.41],[-.41,.41],[-.41,1]),'votive'],
  lantern:[reflected(14,11.6,[-1,.21],[-.77,.21],[-.77,.55],[-.55,.76],[-.26,1]),'relic'],
  bastion:[outline(11.4,13.5,[-1,.29],[-.70,.29],[-.70,.91],[-.47,.91],[-.47,.46],[-.34,.46],[.29,1],[.29,.58],[.7,.58],[.7,.94],[1,.94]),'flank'],
  ribbon:[reflected(10.8,15.6,[-1,.64,.36],[-.65,.64,.36],[-.65,.32,.03],[-.54,.32,.03],[-.39,.64,-.36],[-.28,.64,-.36]),'turn']
};
// Carry a set between the combat rooms of a single journey. The original
// itinerary has a unique profile for every cell and shares none with the
// extensions, so even the last room is guaranteed at least one choice.
export function chooseCourtEdition(church,id,random,usedShapes){
  const rows=districts[church]||districts.ephesus;
  const itineraries=districtsByEdition[church]||districtsByEdition.ephesus;
  const profiles=[rows[id][1],...itineraries.map(row=>row[id-1])];
  const available=[0,1,2].filter(i=>!usedShapes.has(profiles[i]));
  const edition=available[Math.floor(random()*available.length)];
  usedShapes.add(profiles[edition]);
  return edition;
}

function extendCourt(originalShape,church,cell,kind,edition){
  const original=shapes[originalShape];
  const itineraries=districtsByEdition[church]||districtsByEdition.ephesus;
  const shape=itineraries[edition-1][cell-1];
  const [pattern,motif]=extensions[shape];
  // Carry the silhouette of the original site through to each cut. A
  // small share of the old masonry preserves e.g. Smyrna's quays while
  // keeping the new necks, wings and square returns easy to read.
  const banks=combineBanks(pattern.sections,battleBanks(original.sections,church,kind),.32);
  const breadth=kind==='mid'?.94:kind==='elite'?1.08:1;
  const size=pattern.size.map((side,k)=>(side*.82+original.size[k]*.18)*(k?1/breadth:breadth));
  // The tall looms would close the outside of each fin at Thyatira.
  // A single axial loom leaves both flanking approaches open.
  const grouping=shape==='fins'&&church==='thyatira'?'relic':motif;
  return {shape,size,sections:banks,motif:grouping,edition,originalShape};
}

export function pilgrimagePlan(church,kind,id,layoutEdition=0){
  const rows=districts[church]||districts.ephesus;
  const [fx,fz]=proportions[church]||[1,1];
  const service=services[kind];
  const cell=kind==='entry'?0:Number.isInteger(id)&&id>0?1+(id-1)%14:1;
  const [name,shape,motif]=service||rows[cell];
  const scale=kind==='mid'?1.11:kind==='elite'?1.06:1;
  const original=shapes[shape];
  const extra=(layoutEdition===1||layoutEdition===2)&&['normal','elite','mid'].includes(kind);
  const plan=extra?extendCourt(shape,church,cell,kind,layoutEdition):{
    shape,motif:service?undefined:motif,size:original.size,
    sections:service||kind==='entry'?original.sections:battleBanks(original.sections,church,kind)
  };
  return {...plan,name,church,size:[plan.size[0]*fx*scale,plan.size[1]*fz*scale]};
}
