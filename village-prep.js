import {clayJar} from './visual-meshes.js';

const limestone='#bdab8d',cutStone='#898571';
const walnut='#6e4f37',cedar='#a3754d',gold='#bc934e';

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

function prophecyLectern(g){
  slab(g,.083,1.19,.16,.98);
  slab(g,.203,.94,.088,.76);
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
    {type:'villageRest',label:'쉼터',x:-4.9,z:6.9,signHeight:1.76,px:-4.9,pz:5.70,w:2.35,d:1.24,draw:restBench},
    {type:'villageSupply',label:'물약 보급소',x:4.55,z:5.4,signHeight:2.28,px:4.55,pz:4.13,w:2.45,d:1.31,draw:supplyBench},
    {type:'villageProvision',label:'기도 제단',x:-4.74,z:2.55,signHeight:1.76,px:-4.74,pz:1.37,w:1.99,d:1.20,draw:prayerAltar},
    {type:'prophecyBook',label:'예언서',x:-2.8,z:-4.55,signHeight:1.69,px:-2.8,pz:-5.66,w:1.36,d:1.05,draw:prophecyLectern}
  ];
  for(const {type,label,x,z,signHeight,px,pz,w,d,draw} of stations){
    place(g,px,pz,()=>draw(g));
    rect(px,pz,w,d);
    objects.push({type,label,x,z,signHeight});
  }
  folk.push({role:'villager',appearance:'merchant',x:5.27,z:3.09,angle:-.23,modelScale:.98});
}
