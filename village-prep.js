import {clayJar} from './visual-meshes.js';

const limestone='#bdab8d',cutStone='#898571';
const walnut='#6e4f37',cedar='#a3754d',gold='#bc934e';

function awning(g,width,colors,height){
  const half=width*.5,back=-.54,front=.45;
  for(const side of [-1,1]){
    const x=side*(half-.093);
    g.box(x,.11,back,.22,.22,.23,cutStone);
    g.beam(x,.20,back,x,height+.04,back,.063,walnut);
    g.beam(x,height-.61,back,x,height-.20,front,.045,walnut);
    g.beam(x,height+.055,back,x,height-.16,front,.046,cedar);
  }
  g.beam(-half,height+.055,back,half,height+.055,back,.048,cedar);
  g.beam(-half,height-.16,front,half,height-.16,front,.037,cedar);
  const fold=x=>.026*Math.sin((x/half+1)*Math.PI*.5);
  for(let i=0;i<7;i++){
    const x=-half+width*i/7,nx=x+width/7;
    const color=colors[i%colors.length],hem=.17+(i%2)*.020;
    const upper=[x,height+.06,back],next=[nx,height+.06,back];
    const lower=[x,height-.157-fold(x),front],outer=[nx,height-.157-fold(nx),front];
    g.tri([...upper,...lower,...outer],color);
    g.tri([...upper,...outer,...next],color);
    const a=[x,lower[1]-hem,front+.038],b=[nx,outer[1]-hem,front+.038];
    g.tri([...lower,...a,...outer],color);
    g.tri([...a,...b,...outer],color);
    g.beam(...a,...b,.009,colors[1]);
  }
}

function place(g,x,z,draw,y=0,angle=0){
  g.push();
  g.translate(x,y,z);
  if(angle)g.rotateY(angle);
  draw();
  g.pop();
}

function slab(g,y,w,h,d){
  g.box(0,y-h*.08,0,w,h*.84,d,cutStone);
  g.box(0,y+h*.42,0,w+.045,h*.16,d+.035,limestone);
}

function jug(g,x,y,z,color,size){
  place(g,x,z,()=>{
    g.scale(size,size,size);
    g.mesh(clayJar.positions,clayJar.normals,clayJar.indices,color,'stone');
  },y);
}

function restBench(g){
  slab(g,.071,2.34,.15,1.26);
  awning(g,2.38,['#a39978','#c6b78d','#a39978','#aba584'],2.22);
  g.box(0,.191,.11,1.92,.017,1.00,'#776f59');
  for(const z of [-.32,.54])g.box(0,.204,z,1.91,.015,.038,'#c0a87a');
  for(const x of [-.86,.86])g.box(x,.319,.008,.25,.37,.68,cutStone);
  g.box(0,.55,0,2.17,.12,.84,cedar);
  g.box(0,.901,-.427,2.16,.48,.082,walnut);
  g.box(0,1.144,-.429,2.24,.091,.135,cedar);
  g.box(-.17,.638,.032,1.51,.09,.70,'#6c8372');
  g.box(-.17,.684,.032,1.49,.024,.67,'#819482');
  g.box(-.17,.642,.370,1.52,.028,.018,'#c6ad76');
  g.push();g.translate(-.69,.797,-.235);g.rotateZ(-.11);
  g.ball(0,0,0,.251,.117,.188,'#c79b6d');g.pop();
  g.push();g.translate(.650,.772,-.226);g.rotateZ(.075);
  g.ball(0,0,0,.233,.097,.171,'#ad8261');g.pop();
  jug(g,1.08,.152,.026,'#837d67',.63);
  g.box(.94,.685,.235,.27,.035,.25,'#ba9e77');
  g.taper(-.97,.728,.22,.051,.041,.11,'#b98762',8);
  g.box(-.42,.688,-.408,.49,.092,.16,'#9e8671');
  g.box(-.26,.752,-.410,.34,.049,.148,'#a59c81');
}

function bottle(g,x,z,color,h){
  g.taper(x,.979+h*.32,z,.092,.115,h*.63,color,10);
  g.taper(x,.979+h*.72,z,.115,.048,h*.20,color,10);
  g.taper(x,.979+h*.90,z,.044,.040,h*.21,color,10);
  g.taper(x,.994+h,z,.042,.047,.047,'#cda677',8);
  g.taper(x,.981+h*.47,z,.118,.118,.037,'#ead7ae',10);
}

function supplyBench(g){
  slab(g,.055,2.56,.115,1.37);
  g.markCombatOccluder?.(true);
  awning(g,2.63,['#63837c','#b4a079','#63837c'],2.40);
  g.markCombatOccluder?.(false);
  g.box(0,1.48,-.526,2.08,.07,.31,cedar);
  g.beam(-1.04,1.58,-.40,1.04,1.58,-.40,.016,cedar);
  g.box(-.88,.36,-.32,.37,.39,.47,'#ae815d');
  g.box(.81,.30,-.34,.50,.27,.35,'#7d603f');
  for(const x of [-.68,.07,.68]){
    const color=x<0?'#a98061':x>.2?'#a1a086':'#798e87';
    g.taper(x,1.66,-.51,.069,.102,.30,color,8);
    g.taper(x,1.84,-.51,.101,.035,.10,color,8);
  }
  for(const x of [-.91,.91])g.box(x,.46,-.015,.21,.83,.83,walnut);
  g.box(0,.483,-.24,2.16,.64,.099,walnut);
  g.box(0,.893,0,2.39,.171,1.04,cedar);
  g.box(0,.965,0,2.36,.031,1.00,'#c39261');
  g.tri([-.68,.979,.36,.74,.607,.532,.74,.979,.36],'#527e81');
  g.tri([-.68,.979,.36,-.68,.65,.532,.74,.607,.532],'#527e81');
  g.beam(-.68,.658,.532,.74,.615,.532,.012,'#cfb178');
  for(const [x,z,color,h] of [
    [-.79,.09,'#949862',.35],[-.49,-.12,'#bf8252',.43],[-.19,.105,'#977c9e',.31],
    [.124,-.15,'#7d978d',.42],[.417,.105,'#b07264',.36]
  ])bottle(g,x,z,color,h);
  jug(g,.862,.982,-.128,'#777c70',.67);
  g.box(.930,.996,.250,.33,.037,.31,'#b99768');
  g.beam(.87,1.036,.145,1.005,1.040,.345,.033,'#dfd0a5');
}

function candle(g,x,z,h){
  g.taper(x,.998,z,.124,.101,.038,gold,12);
  g.taper(x,1.017+h*.5,z,.039,.035,h,'#dbbc84',10);
  g.taper(x,1.025+h,z,.037,.031,.018,'#eed4a2',10);
  g.taper(x,1.078+h,z,.025,.004,.098,'#f7d596',8);
}

function prayerAltar(g){
  slab(g,.10,1.98,.21,1.22);
  slab(g,.245,1.64,.11,1.04);
  g.taper(0,.569,0,.371,.294,.555,cutStone,8);
  slab(g,.913,1.73,.142,.99);
  g.box(0,1.01,-.44,1.74,.28,.15,cutStone);
  g.box(0,1.165,-.429,1.82,.067,.18,limestone);
  for(const x of [-.75,.75]){
    g.box(x,1.435,-.46,.24,.63,.24,'#a7a08a');
    g.box(x,1.751,-.46,.32,.08,.33,limestone);
  }
  g.box(0,1.626,-.46,1.31,.10,.125,walnut);
  g.box(0,1.332,-.408,1.15,.488,.033,'#775d61');
  g.box(0,1.115,-.387,1.15,.051,.027,'#bfa67e');
  for(const side of [-1,1])g.box(side*.517,1.37,-.384,.038,.414,.024,'#b39873');
  g.box(0,.996,.068,.45,.023,.789,'#704f5a');
  g.tri([-.222,1.009,.463,0,.613,.558,.222,1.009,.463],'#805661');
  g.beam(-.222,.989,.474,0,.629,.558,.013,'#ceae76');
  g.beam(.222,.989,.474,0,.629,.558,.013,'#ceae76');
  g.beam(0,.873,.526,0,.697,.562,.026,gold);
  g.beam(-.076,.808,.541,.076,.808,.541,.021,gold);
  for(const [x,z,h] of [[-.56,-.129,.25],[.56,-.129,.25],[.39,.11,.16]])candle(g,x,z,h);
  g.box(0,.027,.955,.87,.040,.518,'#715759');
  for(const x of [-.399,.399])g.box(x,.050,.955,.022,.012,.489,'#b59162');
}

// 달란트 상점: scales, sealed purses and an open chest under a purple cloth.
function talentBench(g){
  slab(g,.055,2.42,.115,1.30);
  g.markCombatOccluder?.(true);
  awning(g,2.52,['#6b4a86','#d9b15f','#6b4a86'],2.36);
  g.markCombatOccluder?.(false);
  for(const x of [-.86,.86])g.box(x,.46,-.015,.21,.83,.78,walnut);
  g.box(0,.483,-.22,2.02,.64,.099,walnut);
  g.box(0,.893,0,2.24,.171,.98,cedar);
  g.box(0,.965,0,2.21,.031,.95,'#8d6a43');
  g.tri([-.52,.984,.34,.52,.62,.51,.52,.984,.34],'#5d3f78');g.tri([-.52,.984,.34,-.52,.62,.51,.52,.62,.51],'#5d3f78');
  // The balance.
  g.taper(-.62,1.02,-.05,.16,.12,.07,gold,10);g.beam(-.62,1.04,-.05,-.62,1.66,-.05,.028,gold);
  g.beam(-1.0,1.58,-.05,-.24,1.66,-.05,.02,gold);
  for(const [x,y] of [[-1.0,1.24],[-.24,1.32]]){g.beam(x,y+.34,-.05,x,y+.05,-.05,.008,'#c9a35a');g.taper(x,y,-.05,.13,.08,.05,'#e2bd6c',10)}
  // The chest, open, with coin heaped in it.
  g.box(.42,1.09,-.10,.56,.23,.36,'#7a4d2c');g.box(.42,1.31,-.31,.56,.30,.05,'#8d5b34');
  for(const x of [.19,.65])g.box(x,1.10,-.10,.045,.25,.375,gold);
  for(let i=0;i<9;i++)g.taper(.25+(i%3)*.17,1.215+.02*(i%2),-.20+Math.floor(i/3)*.10,.07,.07,.03,i%2?'#f0cb72':'#dcae52',8);
  for(const [x,z] of [[.95,.12],[.02,.18]]){g.ball(x,1.07,z,.105,.11,.10,'#a07c50');g.taper(x,1.19,z,.055,.035,.07,'#8a6942',8)}
}

function prophecyLectern(g){
  slab(g,.083,1.19,.16,.98);
  slab(g,.203,.94,.088,.76);
  g.box(0,.371,-.235,.85,.42,.38,'#775941');
  g.box(0,.596,-.222,.94,.079,.40,cedar);
  for(const x of [-.315,.315])g.box(x,.377,-.022,.08,.37,.043,'#ae8054');
  g.box(0,.427,-.021,.058,.049,.036,gold);
  g.taper(0,.539,0,.285,.226,.60,cutStone,8);
  g.taper(0,.811,0,.245,.315,.10,limestone,8);
  g.push();g.translate(0,.981,.005);g.rotateX(.30);
  g.box(0,0,0,1.40,.135,1.02,walnut);
  g.box(0,.056,0,1.51,.05,1.095,cedar);
  g.box(0,.103,.469,1.365,.098,.073,walnut);
  g.box(0,.095,-.015,1.24,.040,.847,'#603d40');
  const page=(x,y,z)=>[x,y,z-.012];
  for(const side of [-1,1]){
    const sheet=(inside,outside,high,color)=>{
      const innerX=side*inside,outerX=side*outside;
      const lowerY=high-.024;
      const a=page(innerX,lowerY,-.385),b=page(outerX,high,-.375);
      const c=page(outerX,high-.011,.367),d=page(innerX,lowerY-.007,.378);
      if(side<0){
        g.tri([...a,...b,...c],color);g.tri([...a,...c,...d],color);
      }else{
        g.tri([...a,...c,...b],color);g.tri([...a,...d,...c],color);
      }
    };
    sheet(.0,.595,.132,'#bfa77a');
    sheet(.009,.567,.152,'#e0c99e');
    sheet(.021,.548,.167,side<0?'#f0dfb7':'#ecd6a6');
    const edge=side*.547,mid=side*.217;
    g.beam(edge,.151,-.362,edge,.145,.355,.012,'#c2a77c');
    for(let i=0;i<5;i++){
      const z=-.163+i*.093;
      g.beam(side*.100,.157,z,side*(i===4?.373:.495),.171,z,.011,'#9e7e68');
    }
    g.beam(mid,.175,-.307,side*.491,.176,-.307,.018,'#a76f52');
  }
  // A ribbon leaves the central fold and drapes onto the reader's edge.
  g.beam(0,.146,-.352,0,.145,.363,.022,'#906247');
  g.beam(.004,.145,.363,.08,.099,.52,.025,'#98554c');
  g.beam(.08,.099,.52,.104,.024,.54,.025,'#98554c');
  g.pop();
}

export function buildVillagePrep(g,{objects,folk,rect}){
  const stations=[
    {type:'villageRest',label:'쉼터',x:-9.85,z:11.7,signHeight:1.76,px:-9.85,pz:10.5,w:2.35,d:1.24,draw:restBench},
    {type:'villageSupply',label:'물약 보급소',x:12.20,z:-.30,signHeight:2.28,px:12.20,pz:-1.57,w:2.45,d:1.31,draw:supplyBench},
    {type:'talentShop',label:'달란트 상점',x:7.60,z:-.45,signHeight:2.28,px:7.60,pz:-1.72,w:2.30,d:1.22,draw:talentBench},
    {type:'prophecyBook',label:'예언서',x:-2.8,z:-4.55,signHeight:1.69,px:-2.8,pz:-5.66,w:1.36,d:1.05,draw:prophecyLectern}
  ];
  for(const {type,label,x,z,signHeight,px,pz,w,d,draw} of stations){
    place(g,px,pz,()=>draw(g));
    rect(px,pz,w,d);
    objects.push({type,label,x,z,signHeight});
  }
  // The altar stays as a quiet place; nothing is traded there.
  place(g,-5.32,-8.81,()=>prayerAltar(g));
  rect(-5.32,-8.81,1.99,1.20);
  folk.push({role:'villager',appearance:'merchant',x:10.45,z:-1.40,angle:.82,modelScale:.98});
}
