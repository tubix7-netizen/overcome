// The walkable floor and its model are built from the same room description.
// Y is vertical. Doors, actors, routes and interaction points use X/Z.
import {encounterDetails} from './encounters.js';
import {churchDesigns,buildChurch,animateChurch} from './church-environment.js';
import {churchCourt,paveCourt,encloseCourt,solidSegment} from './church-geometry.js';

const PALETTES = {
  village: {floor:'#576a69',tile:'#8c9990',edge:'#293d46',stone:'#bbac91',shade:'#647370',metal:'#a68656',accent:'#34726f',roof:'#6c4c4e',glow:'#ffd5a0'},
  ephesus: {floor:'#3e5260',tile:'#66818d',edge:'#253447',stone:'#aab2ae',shade:'#526777',metal:'#9e8153',accent:'#326c6c',roof:'#375b64',glow:'#b5e3ce'},
  pergamum: {floor:'#504754',tile:'#776574',edge:'#302c3d',stone:'#b7a699',shade:'#635767',metal:'#a88759',accent:'#914953',roof:'#663e47',glow:'#ffd0a0'}
};
// Slate and old brass unify the campaign; each district keeps its own stone and glaze.
const themes={
  smyrna:['#415562','#6c8793','#273b4c','#a6bdbe','#556f80','#9b7e56','#3e728a','#3c5469','#c4e3dd'],
  thyatira:['#52484e','#816c6b','#332c3e','#bbab9b','#6b5c68','#a98a57','#834756','#614657','#ffc391'],
  sardis:['#465553','#6f8381','#2a3a43','#a9b29e','#596e69','#978556','#427367','#3b5962','#d1e0b0'],
  philadelphia:['#545958','#818781','#2f3944','#c0b09b','#687374','#a98c5b','#694d63','#4e4b63','#f0d8a6'],
  laodicea:['#505262','#7d7b8e','#322f45','#b5aabd','#65677a','#a68665','#755573','#545773','#e8d2ec'],
  inner:['#3a4561','#5d728d','#212c44','#a1adc1','#506582','#8d7e68','#4e608e','#334862','#b8d1fa'],
  babylon:['#55464e','#806776','#322b40','#bca796','#705c69','#aa8653','#8e4c52','#6b4450','#f6b989'],
  spirit:['#3c4e69','#647b9b','#26324f','#b1bfd3','#536a89','#9aa7b4','#4c70a1','#3a547a','#d6eaff']
};
for(const [city,v] of Object.entries(themes)){
  const [floor,tile,edge,stone,shade,metal,accent,roof,glow]=v;
  PALETTES[city]={floor,tile,edge,stone,shade,metal,accent,roof,glow};
}
const PI = Math.PI;
const ROOMS = {entry:'입구',normal:'순례길',elite:'강한 적',mid:'중간 보스',rest:'로뎀나무',treasure:'보물 창고',boss:'보스전',shop:'상인',workshop:'브살렐의 공방',event:'발견할 일',village:'쉼터'};
const between = (n,a,b) => Math.max(a,Math.min(b,n));
const chambers = [
  [7.9,11.3],  // Aqueduct, with a clear center bridge.
  [11.8,7.3],  // Broad gallery with colonnaded bays.
  [8.5,7.6],   // Tight offset cloister.
  [9.1,10.2], // Two-way cistern.
  [7.9,10.5],  // Narrow chancel with crossing lanes.
  [11.1,8.5]   // Broken side courts.
];

function seedRandom(seed) {
  let value = 2166136261;
  for (const c of String(seed)) value = Math.imul(value ^ c.charCodeAt(0),16777619);
  return () => ((value = (Math.imul(1664525,value) + 1013904223) >>> 0) / 4294967296);
}

// Static commands are generated once. The renderer may also batch their meshes.
function recorder() {
  const commands=[];
  const result={play(g){ for (const [method,args] of commands) g[method](...args); }};
  for (const fn of ['push','pop','translate','rotateY','rotateZ','box','ball','taper','tri','beam']) {
    result[fn]=(...args)=>commands.push([fn,args]);
  }
  return result;
}

function hardShadow(g,x,z,w,d,height,p) {
  const c=p===PALETTES.village?'#546260':p.edge;
  const dx=height*.25,dz=-height*.17,level=.032;
  // Silhouette of an extruded footprint in late-afternoon sun.
  const ring=[
    [x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2+dx,z+d/2+dz],
    [x+w/2+dx,z-d/2+dz],[x-w/2+dx,z-d/2+dz],[x-w/2,z-d/2]
  ];
  for(let i=1;i<ring.length-1;i++) {
    const coords=[ring[0],ring[i],ring[i+1]].flatMap(([u,v])=>[u,level,v]);
    g.tri(coords,c);
  }
}
function pavementPatch(g,x,z,rx,rz,level,color,n=9) {
  for(let i=0;i<n;i++) {
    const a=2*PI*i/n,b=2*PI*(i+1)/n;
    g.tri([x,level,z,x+Math.sin(a)*rx,level,z+Math.cos(a)*rz,x+Math.sin(b)*rx,level,z+Math.cos(b)*rz],color);
  }
}
function worker(g,x,z,robe,skin,headwrap) {
  g.taper(x,.39,z,.30,.20,.73,robe,7);
  g.taper(x,.81,z,.20,.27,.30,robe,7);
  g.box(x,.69,z,.43,.07,.38,'#685443');
  g.ball(x,1.12,z,.145,.183,.145,skin);
  g.taper(x,1.22,z,.158,.14,.12,headwrap,8);
  g.beam(x-.18,.87,z,x-.30,.65,z+.19,.078,robe);
}

function arch(g,x,z,dx,dz,p,large=false) {
  const k=large ? 1.24 : 1, r=1.04*k, outer=r+.30*k, h=1.89*k;
  g.push();g.translate(x,0,z);g.rotateY(Math.atan2(dx,dz));
  for (const sign of [-1,1]) {
    const u=sign*(r+.15*k);
    g.box(u,.085,0,.71*k,.17,.84*k,p.edge);
    g.taper(u,.24,0,.46*k,.32*k,.21*k,p.shade,4);
    g.box(u,h/2+.08,0,.38*k,h-.22,.55*k,p.stone);
    for(const face of [-1,1]){
      g.box(u,h*.56,face*.278*k,.235*k,h*.57,.023,p.shade);
      g.box(u,h*.55,face*.294*k,.112*k,h*.49,.024,p.accent);
      g.box(u+sign*.12*k,h*.57,face*.293*k,.026,h*.57,.023,p.tile);
      g.ball(u,h*.72,face*.309*k,.047,.048,.021,p.metal);
    }
    g.taper(u,h-.14*k,0,.29*k,.42*k,.22*k,p.tile,4);
    g.box(u,h-.04,0,.63*k,.10,.72*k,p.metal);
  }
  // Wedge stones of the vault, complete from both sides.
  const n=13, front=.29*k;
  for(let i=0;i<n;i++){
    const a=PI*i/n+.008, b=PI*(i+1)/n-.008;
    const radial=(v,t,f)=>[Math.cos(t)*v,h+Math.sin(t)*v,f];
    const points=(f)=>[radial(r,a,f),radial(outer,a,f),radial(outer,b,f),radial(r,b,f)];
    const quad=(a,b,c,d,col)=>{g.tri([...a,...b,...c],col);g.tri([...a,...c,...d],col);};
    const [a1,b1,c1,d1]=points(front),[a2,b2,c2,d2]=points(-front);
    const color=i===6?p.metal:(i%5===0?p.tile:p.stone);
    quad(a1,b1,c1,d1,color);quad(d2,c2,b2,a2,color);
    quad(b1,b2,c2,c1,p.shade);quad(d1,d2,a2,a1,p.edge);
    for(const face of [-1,1]){
      const f=face*(front+.014),lip=r+.08*k;
      quad(radial(r,a,f),radial(lip,a,f),radial(lip,b,f),radial(r,b,f),i===6?p.metal:p.edge);
      quad(radial(outer-.038*k,a,f),radial(outer,a,f),radial(outer,b,f),radial(outer-.038*k,b,f),p.tile);
    }
  }
  g.box(0,.026,0,2.06*k,.055,.87*k,p.edge);
  g.box(0,.059,0,1.99*k,.016,.71*k,p.tile);
  for(const side of [-1,1])g.box(0,.071,side*.30*k,1.94*k,.015,.036,p.metal);
  g.pop();
}

function column(g,x,z,height,p,broken=false) {
  hardShadow(g,x,z,.68,.68,height,p);
  g.taper(x,.08,z,.60,.59,.16,p.edge,8);
  g.taper(x,.195,z,.54,.51,.09,p.shade,8);
  g.taper(x,.31,z,.49,.40,.18,p.stone,10);
  g.taper(x,height/2+.2,z,.385,.285,height-.38,p.stone,12);
  for(let i=0;i<5;i++){
    const a=(i-2)*.74;
    const start=.368,end=.291;
    g.beam(x+Math.sin(a)*start,.43,z+Math.cos(a)*start,
      x+Math.sin(a)*end,height-.05,z+Math.cos(a)*end,.025,p.shade);
  }
  g.taper(x,.465,z,.40,.375,.065,p.tile,12);
  if (!broken) {
    g.taper(x,height-.075,z,.30,.32,.095,p.shade,10);
    g.taper(x,height+.03,z,.32,.53,.17,p.tile,8);
    g.box(x,height+.15,z,1.02,.105,1.02,p.edge);
    g.box(x,height+.23,z,1.07,.102,1.07,p.stone);
  } else {
    g.taper(x,height+.038,z,.301,.28,.089,p.shade,7);
    const ridge=[x-.18,height+.144,z+.11,x+.233,height+.096,z+.05,x+.058,height+.10,z-.24];
    g.tri(ridge,p.tile);
  }
}

function cypress(g,x,z,h,p) {
  hardShadow(g,x,z,.77,.69,h,p);
  g.taper(x,h*.25,z,.16,.12,h*.5,'#615746',7);
  g.taper(x,h*.55,z,.62,.31,h*.65,'#284c48',7);
  g.taper(x-.05,h*.78,z,.44,.02,h*.54,'#39645a',7);
  g.taper(x+.12,h*.63,z-.08,.31,.01,h*.46,'#457463',6);
}

function dwelling(g,x,z,w,d,h,p,shade) {
  hardShadow(g,x,z,w+.20,d+.20,h+.55,p);
  g.box(x,.062,z,w+.47,.12,d+.47,p.shade);
  g.box(x,.1,z,w+.3,.2,d+.3,p.edge);
  g.box(x,h/2+.2,z,w,h,d,shade||p.stone);
  g.box(x,h+.13,z,w+.22,.17,d+.30,p.metal);
  const a=[x-w*.55,h+.25,z-d*.56],b=[x+w*.55,h+.25,z-d*.56],
        c=[x+w*.55,h+.25,z+d*.56],e=[x-w*.55,h+.25,z+d*.56],
        ridge1=[x-w*.55,h+1.05,z],ridge2=[x+w*.55,h+1.05,z];
  g.tri([...a,...ridge2,...b],p.roof);g.tri([...a,...ridge1,...ridge2],p.roof);
  g.tri([...e,...c,...ridge2],'#ae7560');g.tri([...e,...ridge2,...ridge1],'#ae7560');
  g.tri([...a,...e,...ridge1],p.tile);g.tri([...b,...ridge2,...c],p.tile);
  for (let i=1;i<=4;i++) {
    const u=x+w*(i/5-.5);
    g.beam(u,h+1.06,z,u,h+.23,z+d*.56,.035,'#b37b62');
  }
  g.box(x,.84,z+d/2+.018,.78,1.52,.045,p.edge);
  g.box(x,.83,z+d/2+.05,.57,1.42,.04,'#66503f');
  g.box(x+w*.30,h*.57,z+d/2+.03,.47,.65,.06,'#435654');
  g.box(x+w/2+.03,h*.57,z,.05,.60,.47,'#435654');
  g.box(x+w*.30,h*.57,z+d/2+.067,.34,.43,.035,'#dcab69');
  g.box(x+w*.30,h*.57,z+d/2+.091,.045,.47,.028,p.shade);
  // Warm stones and exposed brick below the plaster, placed along existing walls.
  for(let i=0;i<4;i++){
    const xx=x-w*.42+(i%2)*.40;
    g.box(xx,.40+Math.floor(i/2)*.17,z+d/2+.025,.34,.12,.035,p.shade);
  }
}

function lowTree(g,x,z,h,p) {
  hardShadow(g,x,z,1.4,.85,h,p);
  pavementPatch(g,x+.50,z-.40,1.30,.69,.062,p.shade);
  g.taper(x,h*.32,z,.25,.14,h*.62,'#655345',7);
  for(const [dx,dz,s] of [[-.73,.03,.83],[.60,.26,.92],[.03,-.53,1.0],[.02,.04,1.11]]) {
    g.beam(x,h*.45,z,x+dx,h*.82,z+dz,.09,'#75614b');
    g.ball(x+dx,h*(.79+s*.10),z+dz,.88*s,.56*s,.78*s,dx>0?'#63835d':'#4c725e');
  }
}

function brazier(g,x,z,p) {
  g.taper(x,.058,z,.46,.43,.09,p.edge,8);
  g.taper(x,.16,z,.36,.28,.12,p.shade,8);
  g.taper(x,.34,z,.24,.16,.26,p.metal,9);
  g.taper(x,.50,z,.19,.35,.16,p.edge,10);
  g.taper(x,.63,z,.35,.48,.14,p.metal,10);
  g.taper(x,.699,z,.466,.435,.039,p.edge,10);
  g.taper(x,.726,z,.32,.32,.025,'#763e38',9);
  g.taper(x,.748,z,.19,.13,.047,'#db8e54',8);
}
function inlayBand(g,x,z,r,w,color,n=12,offset=.13){
  const at=(a,rr)=>[x+rr*Math.sin(a),.065,z+rr*Math.cos(a)];
  for(let i=0;i<n;i++){
    const a=offset+2*PI*i/n,b=offset+2*PI*(i+1)/n;
    const p=at(a,r),q=at(b,r),u=at(a,r-w),v=at(b,r-w);
    g.tri([...p,...q,...v],color);g.tri([...p,...v,...u],color);
  }
}
function seal(g,x,z,p,r=1.5) {
  pavementPatch(g,x,z,r,r,.064,p.edge,12);
  inlayBand(g,x,z,r*.93,.048,p.tile);
  inlayBand(g,x,z,r*.82,.056,p.metal);
  pavementPatch(g,x,z,r*.68,r*.68,.070,p.shade,12);
  pavementPatch(g,x,z,r*.215,r*.215,.079,p.accent,8);
  for(let i=0;i<8;i++){
    const a=i*PI/4,size=i%2?.44:.66;
    g.tri([x+Math.sin(a)*r*size,.081,z+Math.cos(a)*r*size,
      x+Math.sin(a+.34)*r*.16,.081,z+Math.cos(a+.34)*r*.16,
      x+Math.sin(a-.34)*r*.16,.081,z+Math.cos(a-.34)*r*.16],i%2?p.tile:p.metal);
  }
}

// Landmarks live beyond the collision walls; door and combat approach lanes stay clear.
function cityMonument(g,church,p) {
  const x=-5.90,z=-9.60;
  g.push();g.translate(x,0,z);
  g.box(0,.28,0,5.05,.56,1.95,p.edge);
  if(church==='inner'){
    // Reflecting surfaces face one another in a chamber of doubles.
    for(const u of [-1.42,1.42]){
      g.push();g.translate(u,0,0);g.rotateY(u*.34);
      g.box(0,2.10,0,1.61,3.36,.31,p.metal);g.box(0,2.10,.18,1.36,3.05,.05,'#839ba8');
      g.tri([-.52,1.2,.22,-.08,2.96,.22,.31,3.44,.22],'#b4c7ce');g.pop();
    }
  }else if(church==='babylon'){
    // Broad, tiered brick tower punctuated by paired lapis door recesses.
    for(let i=0;i<4;i++){
      const w=5.02-i*1.05,h=.82+i*.05,y=.77+i*.87;
      g.box(0,y,0,w,h,2.23-i*.33,p.shade);g.box(0,y+h*.55,0,w+.19,.15,2.32-i*.33,p.metal);
      for(const side of [-1,1])g.box(side*w*.22,y,.022+(2.23-i*.33)/2,.33,.55,.047,p.accent);
    }
  }else{
    // Constellation spires, suspended luminous facets and a midnight causeway.
    for(let i=0;i<5;i++){
      const u=-2.0+i*.99,h=2.18+2.38*Math.sin(i*Math.PI/4);
      g.taper(u,h*.49,0,.37,.12,h,p.shade,5);
      g.taper(u,h+.44,0,.29,0,.83,p.glow,5);g.taper(u,h+.02,0,.07,.29,.23,p.metal,5);
    }
  }
  g.pop();
}
// Furnished wall bays frame the playable aisles. The low floor work stays traversable.
function furnishBay(g,x,z,kind,p){
  g.push();g.translate(x,0,z);
  g.box(0,.09,0,2.45,.18,1.18,p.edge);
  if(kind==='archive'){
    for(const u of [-1.05,1.05])g.box(u,.88,-.16,.13,1.6,.66,p.roof);
    for(const y of [.28,.93,1.57]){
      g.box(0,y,-.16,2.25,.11,.78,p.metal);
      if(y>1.5)continue;
      for(let n=0;n<6;n++){
        const a=-.82+n*.31;
        g.beam(a,y+.19,-.37,a+.05,y+.20,.16,.105,n%2?p.stone:'#b4916c');
      }
    }
  }else if(kind==='cistern'){
    g.taper(0,.42,0,.46,.62,.62,p.stone,10);
    g.taper(0,.91,0,.69,1.04,.42,p.tile,12);
    g.taper(0,1.13,0,.91,.91,.025,'#4a9499',12);
    g.beam(-.85,.22,-.25,-.85,1.60,-.25,.10,p.metal);
    g.beam(-.85,1.60,-.25,-.36,1.60,-.25,.10,p.metal);
    g.beam(-.36,1.56,-.25,-.36,1.13,-.25,.035,'#9fc8c4');
  }else if(kind==='armory'){
    for(const u of [-.92,.92])g.box(u,.83,0,.14,1.47,.26,p.roof);
    for(const y of [.52,1.24])g.box(0,y,0,2.17,.16,.23,p.metal);
    for(const u of [-.65,0,.65]){
      g.beam(u-.14,.18,.30,u+.13,1.84,.18,.046,p.stone);
      g.taper(u+.13,1.96,.18,.12,0,.32,p.metal,4);
    }
  }else if(kind==='throne'){
    g.box(0,.39,0,1.76,.43,1.08,p.stone);g.box(0,.65,0,1.57,.13,.9,p.accent);
    g.box(0,1.44,-.42,1.67,1.72,.22,p.stone);
    g.box(0,1.48,-.28,1.27,1.36,.10,p.accent);
    for(const u of [-.84,.84]){g.box(u,.85,0,.19,.54,1.02,p.metal);g.taper(u,2.32,-.42,.17,0,.48,p.metal,4)}
  }else{
    g.box(0,.48,0,1.76,.63,.78,p.roof);
    g.box(0,.86,0,1.97,.14,.92,p.tile);
    for(const [u,h] of [[-.53,.42],[.04,.68],[.59,.33]]){
      g.taper(u,.95+h*.26,0,.14,.25,h*.52,p.accent,9);
      g.taper(u,.95+h*.72,0,.25,.10,h*.4,p.accent,9);
      g.taper(u,.95+h,0,.12,.14,.10,p.metal,9);
    }
  }
  g.pop();
}
export function makeWorld({kind='village',church='ephesus',id=0,neighbors=[],cleared=false,omen=null,brokenProps=[],layoutSeed,shapeIndex,decorVariant,event,wrath=false}={}) {
  const village=kind==='village', p=PALETTES[village?'village':church]||PALETTES.ephesus;
  const g=recorder(), random=seedRandom(church+'-'+id+'-'+kind+(layoutSeed===undefined?'':'-'+layoutSeed));
  const combat=['normal','elite','mid','boss'].includes(kind);
  const rolledShape=village?0:Math.floor(random()*chambers.length);
  const shape=village?0:Number.isInteger(shapeIndex)&&shapeIndex>=0&&shapeIndex<chambers.length?shapeIndex:rolledShape;
  const design=!village&&Object.hasOwn(churchDesigns,church)?churchDesigns[church]:null;
  const court=design?churchCourt(design,kind,shape,decorVariant??Math.floor(random()*4)):null;
  const [halfX,halfZ]=court?[court.halfX,court.halfZ]:village?[23.7,18.4]:kind==='boss'?[15.5,12.5]:combat?chambers[shape]:kind==='entry'?[7.4,8.6]:[7.6,6.6];
  const canal=village?{west:14.8,east:17.6,bridgeZ:-4.15,bridgeHalf:1.7}:null;
  const obstacles=[], pits=[], doors=[], objects=[], hazards=[], surfaces=[], folk=[];
  const rect=(x,z,w,d)=>obstacles.push({x,z,w,d});
  const disk=(x,z,r)=>obstacles.push({x,z,r});
  const segment=(x,z,u,v,r)=>obstacles.push(solidSegment(x,z,u,v,r));
  const wall=(x,z,w,d,h)=>{
    g.box(x,h/2,z,w,h,d,p.shade);
    const longX=w>=d,length=longX?w:d;
    g.box(x,.10,z,w+.04,.18,d+.04,p.edge);
    g.box(x,h+.012,z,w+.11,.16,d+.11,p.edge);
    g.box(x,h+.11,z,w+.16,.09,d+.16,p.stone);
    for(const sign of [-1,1]){
      const face=sign*((longX?d:w)*.5+.012);
      const band=(y,height,width,tint,offset=0)=>g.box(x+(longX?offset:face),y,z+(longX?face:offset),
        longX?width:.019,height,longX?.019:width,tint);
      band(h*.65,.048,length*.98,p.metal);
      if(h>.68){
        const sections=Math.ceil(length/1.68),span=length/sections;
        for(let i=0;i<sections;i++){
          const offset=(i+.5)*span-length/2;
          band(h*.38,h*.32,span*.76,p.edge,offset);
          band(h*.39,h*.18,span*.61,p.tile,offset);
        }
      }
    }
    rect(x,z,w,d);
  };
  const pillar=(x,z,h,broken=false)=>{column(g,x,z,h,p,broken);disk(x,z,.55);};
  const waterHole=(x,z,w,d,water)=>{
    pits.push({x,z,w,d,water});rect(x,z,w,d);
    const deepBed=({inner:'#242a43',babylon:'#523339',spirit:'#212b4b',smyrna:'#214457'})[church]||'#193539';
    g.box(x,-.58,z,w,.06,d,water?.bed||deepBed);
    if(water)g.box(x,-.39,z,w,.028,d,water.surface);
    for(let i=0;i<3;i++) g.box(x+w*(random()-.5)*.50,-.52,z+d*(random()-.5)*.6,w*.28,.02,.07,'#3c6060');
    for(const side of [-1,1]){
      g.box(x+side*w/2,-.27,z,.13,.55,d,p.edge);
      g.box(x,-.27,z+side*d/2,w,.55,.13,p.edge);
    }
  };
  const lightSpots=[];
  let districtMotion;
  // Every combat room inside a church raises its own floor plan around the
  // district landmark: colonnades, cloister walls, pools, chasms and cover.
  // Each piece is tested first; it is kept only if the doors, the center and
  // the arrival point stay connected and clear.
  function raiseStructures(){
    const pick=seedRandom(church+'-'+id+'-'+kind+'-'+(layoutSeed??'fixed')+'-plan');
    const lanes=neighbors.map(n=>({x:n.dx*(halfX-.67),z:n.dz*(halfZ-.67)}));
    const keep=(x,z)=>Math.hypot(x,z)<1.9||Math.hypot(x-0,z-3.85)<1.6||lanes.some(d=>{
      const len2=d.x*d.x+d.z*d.z,t=Math.max(0,Math.min(1,(x*d.x+z*d.z)/len2));
      return Math.hypot(x-d.x*t,z-d.z*t)<1.25;
    });
    const free=(x,z)=>!keep(x,z)&&canWalk(x,z,.32);
    function area(x,z,w,d){
      for(let u=-w/2;u<=w/2+1e-6;u+=Math.max(.3,w/4))for(let v=-d/2;v<=d/2+1e-6;v+=Math.max(.3,d/4))if(!free(x+u,z+v))return false;
      return true;
    }
    function connected(){
      const s=.5,nx=Math.ceil(halfX*2/s),nz=Math.ceil(halfZ*2/s),seen=new Uint8Array(nx*nz);
      const cell=(x,z)=>{const i=Math.floor((x+halfX)/s),j=Math.floor((z+halfZ)/s);return i<0||j<0||i>=nx||j>=nz?-1:j*nx+i};
      const open=c=>canWalk(-halfX+(c%nx+.5)*s,-halfZ+(Math.floor(c/nx)+.5)*s,.42);
      const start=cell(0,3.85);if(start<0||!open(start))return false;
      const queue=[start];seen[start]=1;
      while(queue.length){
        const c=queue.pop(),i=c%nx,j=Math.floor(c/nx);
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=nx||jj>=nz)continue;
          const k=jj*nx+ii;if(!seen[k]&&open(k)){seen[k]=1;queue.push(k)}
        }
      }
      const reach=(x,z)=>{for(const [a,b] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){const c=cell(x+a,z+b);if(c>=0&&seen[c])return true}return false};
      return reach(0,0)&&neighbors.every(n=>reach(n.dx*(halfX-1.7),n.dz*(halfZ-1.7)));
    }
    // Footprints are registered for the test, then rolled back and rebuilt for real.
    function attempt(footprints,build){
      for(const f of footprints)if(f.r!==undefined?!area(f.x,f.z,f.r*2,f.r*2):!area(f.x,f.z,f.w,f.d))return false;
      const before=obstacles.length;
      for(const f of footprints)obstacles.push(f.r!==undefined?{x:f.x,z:f.z,r:f.r}:{x:f.x,z:f.z,w:f.w,d:f.d});
      const ok=connected();
      obstacles.length=before;
      if(ok)build();
      return ok;
    }
    const X=halfX,Z=halfZ,mirror=pick()<.5?-1:1;
    const quads=[[1,1],[1,-1],[-1,1],[-1,-1]].sort(()=>pick()-.5);
    const post=(x,z,h=1.6+pick()*1.1,broken=pick()<.3)=>attempt([{x,z,r:.6}],()=>pillar(x,z,h,broken));
    const low=(x,z,w,d,h=.62)=>attempt([{x,z,w,d}],()=>wall(x,z,w,d,h));
    const pool=(x,z,w,d,deep=pick()<.45)=>attempt([{x,z,w:w+.3,d:d+.3}],()=>{
      waterHole(x,z,w,d,deep?null:{bed:p.edge,surface:'#2f6d7a',foam:'#9fd2d0'});
      for(const s of [-1,1])if(pick()<.6)g.taper(x+s*(w/2+.18),.32,z-d/2-.12,.14,.1,.62,p.metal,6);
    });
    // A raised stone platform; low enough that actors behind it stay in view.
    const massif=(x,z,w,d)=>attempt([{x,z,w,d}],()=>{
      const h=.85+pick()*.45;rect(x,z,w,d);
      g.box(x,.08,z,w+.16,.16,d+.16,p.edge);g.box(x,h/2,z,w,h,d,p.shade);
      g.box(x,h+.05,z,w+.14,.1,d+.14,p.stone);g.box(x,h*.62,z,w+.02,.05,d+.02,p.metal);
      for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])g.box(x+u*(w/2-.08),h*.5,z+v*(d/2-.08),.2,h+.02,.2,p.edge);
      const top=pick();
      if(top<.35)column(g,x,z,1+pick()*1.2,p,true);
      else if(top<.7){g.taper(x,h+.25,z,.45,.36,.3,p.metal,8);g.taper(x,h+.55,z,.32,.08,.55,p.glow,6)}
      else for(let k=0;k<3;k++)g.tri([x-.4+k*.4,h+.1,z-.2,x-.2+k*.4,h+.65+pick()*.3,z,x+k*.4,h+.1,z+.2],'#6f8a63');
    });
    const plans={
      colonnade(){
        const axisX=X>Z;
        for(const s of [-1,1])for(let k=-2;k<=2;k++){
          if(axisX)post(k*X*.27,s*Z*.38,2.2+pick()*.6,false);else post(s*X*.38,k*Z*.27,2.2+pick()*.6,false);
        }
        if(axisX)g.box(0,.03,0,X*1.3,.02,1.15,p.accent);else g.box(0,.03,0,1.15,.02,Z*1.3,p.accent);
      },
      cloister(){
        for(const [sx,sz] of quads){
          const cx=sx*X*.44,cz=sz*Z*.44;
          low(cx,cz-sz*1.05,.5,2.4,1.0);low(cx-sx*1.05,cz,2.4,.5,1.0);
          post(cx,cz,2.3,false);
        }
      },
      massifs(){
        for(const [sx,sz] of quads.slice(0,2+Math.floor(pick()*2))){
          const w=1.9+pick()*1.3,d=1.7+pick()*1.2;
          massif(sx*X*(.42+pick()*.12),sz*Z*(.4+pick()*.12),w,d);
        }
      },
      pools(){
        for(const [sx,sz] of quads.slice(0,2+Math.floor(pick()*2)))
          pool(sx*X*(.44+pick()*.1),sz*Z*(.4+pick()*.1),X*(.2+pick()*.1),Z*(.17+pick()*.1));
      },
      ring(){
        const n=10;
        for(let k=0;k<n;k++){const a=k*Math.PI*2/n+.31;post(Math.sin(a)*X*.54,Math.cos(a)*Z*.54,1.4+pick()*1.4)}
        for(let k=0;k<24;k++){
          const a=k*Math.PI/12,x=Math.sin(a)*X*.54,z=Math.cos(a)*Z*.54;
          if(!keep(x,z)&&canWalk(x,z,.2))g.box(x,.028,z,.42,.016,.12,p.metal);
        }
      },
      split(){
        // Two long walls cut the floor into bands joined through the door lanes.
        const along=X>Z;
        for(const s of [-1,1]){
          const at=s*(along?Z:X)*(.3+pick()*.08);
          for(const t of [-.62,-.38,.38,.62]){
            const u=t*(along?X:Z);
            if(along)low(u,at,(along?X:Z)*.24,.5,.9);else low(at,u,.5,(along?X:Z)*.24,.9);
          }
        }
      },
      pitfield(){
        for(let k=0;k<7;k++){
          const [sx,sz]=quads[k%4],w=1.1+pick()*.8,d=1+pick()*.8;
          pool(sx*X*(.3+pick()*.35),sz*Z*(.3+pick()*.35),w,d,true);
        }
      },
      diagonal(){
        for(const [sx,sz] of quads.slice(0,2+Math.floor(pick()*3))){
          const cx=sx*X*.42,cz=sz*Z*.42,len=Math.min(X,Z)*.55,ang=Math.atan2(sx*X,sz*Z)+Math.PI/2*(pick()<.5?0:1);
          const ux=Math.sin(ang)*len/2,uz=Math.cos(ang)*len/2;
          const points=[-1,-.5,0,.5,1].map(t=>({x:cx+ux*t,z:cz+uz*t,r:.42}));
          attempt(points,()=>{
            segment(cx-ux,cz-uz,cx+ux,cz+uz,.32);
            g.push();g.translate(cx,0,cz);g.rotateY(ang);
            g.box(0,.45,0,.5,.9,len,p.shade);g.box(0,.94,0,.62,.1,len+.1,p.stone);g.box(0,.6,0,.52,.05,len*.98,p.metal);
            g.pop();
          });
        }
      },
      barricades(){
        for(let k=0;k<7;k++){
          const [sx,sz]=quads[k%4],x=sx*X*(.25+pick()*.4),z=sz*Z*(.25+pick()*.4);
          if(pick()<.5)low(x,z,1.6+pick()*.9,.45,.55+pick()*.25);else low(x,z,.45,1.6+pick()*.9,.55+pick()*.25);
        }
        for(let k=0;k<4;k++){
          const [sx,sz]=quads[k],x=sx*X*(.3+pick()*.35),z=sz*Z*(.3+pick()*.35);
          attempt([{x,z,w:.62,d:.52}],()=>{rect(x,z,.62,.52);g.box(x,.27,z,.6,.5,.5,'#5a4338');g.box(x,.53,z,.64,.05,.54,'#8a6a4e')});
        }
      },
      garden(){
        for(const [sx,sz] of quads){
          const x=sx*X*(.36+pick()*.18),z=sz*Z*(.36+pick()*.18),w=1.8+pick()*.8,d=.8;
          attempt([{x,z,w,d}],()=>{
            rect(x,z,w,d);g.box(x,.2,z,w,.4,d,p.edge);g.box(x,.41,z,w-.12,.04,d-.12,'#4a3a2c');
            for(let k=0;k<5;k++){const u=x-w/2+.2+k*(w-.4)/4;g.tri([u-.16,.42,z,u,.82+pick()*.4,z+.05,u+.16,.42,z],k%2?'#6f8a63':'#87a06c')}
          });
        }
      },
      obelisks(){
        for(const [sx,sz] of quads){
          const x=sx*X*.5,z=sz*Z*.46;
          attempt([{x,z,r:.62}],()=>{
            disk(x,z,.55);
            g.taper(x,.16,z,.62,.55,.32,p.stone,4);g.taper(x,1.45,z,.34,.16,2.3,p.shade,4);
            g.taper(x,2.72,z,.17,.01,.42,p.glow,4);
          });
          if(pick()<.5)lamp(x*.6,z*.6,5.4);
        }
      }
    };
    // Mid-boss floors keep wide lanes for the warden; only light motifs stand there.
    const majors=kind==='mid'?['ring','obelisks','garden']:['colonnade','cloister','massifs','pools','ring','split','pitfield','diagonal'];
    const minors=['barricades','obelisks','garden','pitfield','ring'];
    const first=majors[Math.floor(pick()*majors.length)];
    plans[first]();
    // Most rooms add a lighter second motif in the remaining space.
    if(kind!=='mid'&&pick()<.75){
      const extras=minors.filter(n=>n!==first);
      plans[extras[Math.floor(pick()*extras.length)]]();
    }
  }
  function lamp(x,z,reach=6.2){
    if(!canWalk(x,z,.40)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.0))return;
    brazier(g,x,z,p);lightSpots.push({x,z,y:.95,radius:reach});disk(x,z,.34);
  }
  function gate(x,z,dx,dz,target,label,theme=p,sealed=false){
    doors.push({x,z,dx,dz,target,label,tint:theme.glow,sealed});
    arch(g,x,z,dx,dz,theme,village);
    // The pedestal footprints correspond to the jambs. The middle stays open.
    const r=village?1.47:1.19;
    disk(x+dz*r,z-dx*r,.24);disk(x-dz*r,z+dx*r,.24);
  }

  if(village){
    const {west,east,bridgeZ,bridgeHalf}=canal;
    for(const [a,b] of [[-halfX,west],[east,halfX]]){
      g.box((a+b)/2,-.39,0,b-a,.74,halfZ*2,p.edge);
      g.box((a+b)/2,-.08,0,b-a,.16,halfZ*2,p.floor);
    }
    const north=bridgeZ-bridgeHalf,south=bridgeZ+bridgeHalf,span=east-west,middle=(west+east)/2;
    for(const [a,b] of [[-halfZ,north],[south,halfZ]])waterHole(middle,(a+b)/2,span,b-a);
    g.box(middle,-.18,bridgeZ,span+.3,.36,bridgeHalf*2,p.shade);
    for(const z of [north,south]){
      wall(middle,z,span+.45,.23,.61);
      for(const x of [west-.20,middle,east+.20])g.box(x,.48,z,.24,.94,.38,p.stone);
    }
    // Long stone roads intersect at the plaza. Their darker joints show motion.
    const roadStart=-17,roadEnd=east+2.85,roadZ=-4.15,southGate=14.30;
    g.box(0,.017,-1.45,3.5,.03,32.6,p.tile);
    g.box((roadStart+roadEnd)/2,.027,roadZ,roadEnd-roadStart,.03,3.2,p.tile);
    for(let i=-17;i<=15;i+=1.2)g.box(i%2*.09,.047,i,3.4,.012,.045,p.floor);
    for(let i=roadStart+.35;i<roadEnd;i+=1.25)g.box(i,.049,roadZ,.045,.012,3.15,p.floor);
    seal(g,0,1,p,2.45);
    // Raised northern chapel with alternating shafts and a tiled pediment.
    dwelling(g,0,-10.3,6.4,3.6,3.25,p,'#d2c2a4');
    rect(0,-10.3,6.4,3.6);
    g.box(0,.13,-7.6,6.2,.25,1.65,p.stone);
    for(const x of [-2.5,-.9,.9,2.5])pillar(x,-7.45,2.8);
    g.box(0,3.05,-7.45,6.30,.31,.83,p.stone);
    g.tri([-3.1,3.20,-7.0,3.1,3.20,-7.0,0,4.48,-7.0],p.tile);
    g.box(0,3.18,-7.0,6.4,.16,.19,p.metal);
    // The bell loggia sits on the chapel roof, visible above the road to either gate.
    const bx=-1.93,bz=-10.40;
    g.box(bx,4.55,bz,1.55,1.13,1.45,p.tile);
    g.box(bx,5.10,bz,1.76,.16,1.65,p.metal);
    for(const ox of [-.59,.59])for(const oz of [-.54,.54])
      g.taper(bx+ox,5.57,bz+oz,.14,.11,.97,p.stone,6);
    g.taper(bx,5.51,bz,.39,.16,.58,'#98743f',8);
    g.ball(bx,5.17,bz,.12,.09,.12,'#614c37');
    g.taper(bx,6.35,bz,1.23,.06,.77,p.roof,4);
    g.taper(bx,6.83,bz,.10,.01,.40,p.metal,6);
    // A seated reader under the portico. A smith rolls up a sleeve at the forge.
    worker(g,1.45,-7.62,'#91909d','#ab7a55','#cfb792');
    g.box(1.45,.76,-7.40,.42,.06,.27,'#ead5ab');

    for(const [x,z] of [[-6.5,2.0],[-6.9,2.6],[1.08,-8.12]]){
      g.taper(x,.23,z,.19,.24,.44,'#9d6949',7);
      g.taper(x,.50,z,.23,.13,.13,'#af7959',7);
      g.taper(x,.58,z,.13,.16,.08,'#a87354',7);
    }
    for(const [x,z,w,d,h] of [[-12,-9.5,4.7,3.2,2.8],[12,-9.9,4.3,3.4,2.5],[-13,.7,4.1,3.0,2.3],[-10,6.7,4.7,3.6,2.35],[12.7,3.8,4.8,3.7,2.4],[6.8,9.5,3.3,2.5,1.8]]) {
      dwelling(g,x,z,w,d,h,p);rect(x,z,w,d);
    }
    for(const [x,z] of [[-14,9.4],[-7,-9.5],[7,-10.5],[15,-6.6],[14,9.0],[-15,-6.0],[-6.45,9]]){
      cypress(g,x,z,3.4+random()*1.2,p);disk(x,z,.32);
    }
    // The long outer streets fold into a west square and the bridge landings.
    g.box(-17,.025,1.6,2.6,.035,13.8,p.tile);
    g.box(19.36,.025,-4.15,2.85,.036,6.36,p.tile);
    for(const [x,z,w,d,h] of [[-21.4,-7.8,3.1,2.6,2.4],[-21.2,7.4,3.8,2.8,2.25],[21.1,-10.5,3.1,2.6,2.55],[21.03,2.2,3.8,2.75,2.35]]){
      dwelling(g,x,z,w,d,h,p);rect(x,z,w,d);
    }
    for(const [x,z] of [[-20.7,-12],[-20.1,-.1],[-18.9,13.5],[21.5,-6.8],[20.65,7.4],[12.8,15.95]]){
      lowTree(g,x,z,3.3,p);disk(x,z,.38);
    }
    gate(east+.48,bridgeZ,1,0,'journey','순례길로 나가는 다리');
    gate(0,southGate,0,1,'finale','마지막 문',PALETTES.spirit);
    for(const side of [-1,1]){
      lamp(west-.72,bridgeZ+side*2.12,6.4);
      lamp(east+1.18,bridgeZ+side*2.1,6.5);
      lamp(side*1.98,southGate-1.40);
    }
    for(let q=0;q<7;q++){
      const a=.25+q*(PI-.50)/6;
      g.ball(Math.cos(a)*1.15,2.33+Math.sin(a)*1.34,southGate+.37,.11,.12,.11,PALETTES.spirit.glow);
    }
    for(const s of [-1,1])lamp(s*10.4,-6.34);
    // Forge: bellows, glowing coals, anvil, shade and a rack of tools.
    g.box(-7.6,.32,2.2,2.6,.64,1.5,p.shade);rect(-7.6,2.2,2.6,1.5);
    g.taper(-8.05,.72,2.2,.5,.43,.23,'#824732',7);
    g.taper(-8.05,.89,2.2,.35,.10,.28,'#ffbb56',7);
    g.box(-7.15,.90,2.15,.76,.23,.40,'#43515a');g.taper(-7.2,.67,2.15,.26,.19,.4,'#4e534e',6);
    for(const x of [-9.15,-6.05])g.beam(x,0,2.72,x,2.52,2.72,.085,'#6b5240');
    g.box(-7.58,2.48,2.35,3.45,.14,1.32,'#954e3e');
    function resident(role,x,z,angle,label,service){
      const person={role,x,z,angle,label,type:'resident',service};
      folk.push(person);
      objects.push(person);
    }
    resident('elder',.85,3.75,-.45,'길잡이 에스라','guide');
    resident('smith',-7.45,3.55,.55,'대장장이 우리','forge');
    // Flat reading desk keeps the chronicle visible from the central avenue.
    g.box(2.1,.44,-5.85,.95,.88,.77,p.shade);g.box(2.1,.94,-5.85,1.20,.12,.88,p.metal);
    g.box(2.05,1.04,-5.85,.79,.09,.59,'#e0c99f');rect(2.1,-5.85,.9,.75);
    objects.push({x:2.15,z:-4.88,type:'journal',label:'여정 기록'});
    const tx=7.15,tz=.45;
    g.taper(tx,.055,tz,1.58,1.58,.11,p.edge,12);g.taper(tx,.12,tz,1.43,1.43,.07,'#aa8e70',12);
    g.beam(tx,.14,tz,tx,2.01,tz,.11,'#74593f');g.beam(tx-.63,1.49,tz,tx+.63,1.49,tz,.13,'#8d7252');
    g.ball(tx,1.96,tz,.25,.30,.25,'#b79360');g.taper(tx,1.22,tz,.33,.4,.80,'#ac8053',8);disk(tx,tz,.30);
    resident('villager',tx-.90,tz+1.24,-.65,'수련지기 하나냐','training');
    lowTree(g,-4.15,-.4,3.3,p);disk(-4.15,-.4,.44);
    for(const x of [-3.0,3.0])lamp(x,4.9);
    // Spice market branches off the western road. Rounded columns leave passage under the awnings.
    for(const [x,z,paint] of [[-18.3,.75,'#885b58'],[-16.9,4.8,'#537572'],[-21.2,2.0,'#65516b']]){
      const w=2.4,d=1.22,t=.98;
      g.box(x,t*.5,z,w,t,d,p.shade);g.box(x,t,z,w+.22,.11,d+.12,p.stone);
      rect(x,z,w,d);
      for(const dx of [-1.04,1.04])g.beam(x+dx,0,z-.52,x+dx,2.62,z-.52,.066,'#77583c');
      g.tri([x-1.25,2.63,z-.62,x+1.25,2.63,z-.62,x+1.30,2.21,z+.94],paint);
      g.tri([x-1.25,2.63,z-.62,x+1.30,2.21,z+.94,x-1.30,2.21,z+.94],paint);
      for(let i=-2;i<=2;i++){
        const u=x+i*.38;
        g.box(u,2.15,z+.92,.24,.13,.07,i%2?paint:'#d4b28e');
        g.taper(u,1.20,z,.12,.20,.32,i%2?'#b47853':'#7b8790',7);
      }
    }
    lamp(-17.5,-2.12);lamp(-18.1,9.7);
    folk.push({role:'villager',x:-19.0,z:3.5,angle:1.3},{role:'elder',x:-7.8,z:-13.2,angle:.74},{role:'villager',x:19.45,z:4.75,angle:-1});
    objects.push({x:-18.0,z:2.23,type:'lore',label:'향료 시장',message:'길 위의 상인들이 저녁 등불 아래에 향료와 기름을 펼쳐 놓았습니다.'});
    // Water cistern and vine trellises mark the eastern and northern districts.
    const wellX=12.1, wellZ=8.2;
    rect(wellX,wellZ,3.6,2.65);
    g.box(wellX,.083,wellZ,3.75,.18,2.8,p.stone);
    g.box(wellX,.189,wellZ,3.07,.027,2.18,'#385e65');
    for(const sign of [-1,1]){
      g.box(wellX+sign*1.73,.36,wellZ,.31,.55,2.79,p.tile);
      g.box(wellX,.36,wellZ+sign*1.24,3.10,.55,.28,p.stone);
    }
    for(let i=0;i<5;i++)pavementPatch(g,wellX-1.1+i*.49,wellZ+(i%2)*.33,.28,.46,.207,i%2?'#547c81':'#497278',6);
    lamp(10.9,10.84);lamp(12.8,12.2);
    objects.push({x:wellX,z:wellZ+1.85,type:'lore',label:'동쪽 저수조',message:'저수조를 타고 내려온 물소리가 동쪽 회랑에 울립니다.'});
    for(const [x,z] of [[-13.25,-14.25],[10.6,-13.1],[10.6,-16.42],[20.1,-14.6]]){
      lowTree(g,x,z,3.2+random(),p);disk(x,z,.43);
    }
    for(const [x,z,w,d,h] of [[-18,-13.4,4.3,2.8,2.4],[20.4,-13.3,3.4,2.05,2.5],[-15,14.6,4.9,2.9,2.2],[9.8,15.5,4.6,3.1,2.1]]){
      dwelling(g,x,z,w,d,h,p);rect(x,z,w,d);
    }
    for(const [x,z] of [[-7.3,-14.45],[7.3,-14.65],[-8.2,13.6],[2.3,11.15]])lamp(x,z);
  } else {
    if(court){
      districtMotion=buildChurch(design,g,p,court,wrath,{rect,disk,segment,waterHole});
      if(combat&&kind!=='boss')raiseStructures();
    }else if(combat){
      if(church==='inner'&&(layoutSeed===undefined||kind==='boss'||shape%2===0)){
        // Mirrored recesses form a double corridor, preserving outward axial routes.
        for(const side of [-1,1]){
          waterHole(side*4.2,-2.55,2.2,2.8);waterHole(side*4.2,2.55,2.2,2.8);
          pillar(side*6.3,1.42,1.45,true);
        }
      }else if(church==='babylon'&&(layoutSeed===undefined||kind==='boss'||shape%2===1)){
        // An offset processional street beneath the stepped bastion.
        for(const side of [-1,1]){
          wall(side*3.65,side*2.38,4.25,.72,.82);
          pillar(side*5.68,side*2.38,2.22);waterHole(-side*5.15,side*2.65,2.75,1.75);
        }
      }else if(church==='spirit'&&(layoutSeed===undefined||kind==='boss'||shape%2===0)){
        // Narrow light paths cross four dark expanses.
        for(const x of [-4.72,4.72])for(const z of [-3.10,3.10]){
          waterHole(x,z,3.68,2.54);
          const outside=x+Math.sign(x)*1.56;
          g.taper(outside,1.16,z,.31,.08,2.32,p.shade,5);disk(outside,z,.34);
          g.taper(outside,2.64,z,.22,.01,.56,p.glow,5);
        }
      }else if(shape===0){
        // An axial aqueduct with breaks for side approaches.
        for(const x of [-4.6,4.6])for(const z of [-5.0,5.0])waterHole(x,z,3.85,6.4);
      } else if(shape===1){
        for(const x of [-4.65,4.65])for(const z of [-3.3,3.3])pillar(x,z,1.45+random()*1.30,random()<.4);
        wall(-6.12,-3.3,2.35,.65,1.05);wall(6.12,3.3,2.35,.65,1.05);
      } else if(shape===2){
        wall(-4.0,-2.45,5.6,.68,1.05);wall(4,2.45,5.6,.68,1.05);
        pillar(-6.72,-2.45,2.12);pillar(6.72,2.45,1.20,true);
      } else if(shape===3){
        waterHole(-5.5,2.35,3.2,2.3);waterHole(5.5,-2.35,3.2,2.3);
        pillar(-5.5,-2.9,1.45,true);pillar(5.5,2.9,2.35);
      }else if(shape===4){
        // A split chancel provides a wide center lane and narrow flanking routes.
        const side=random()<.5?-1:1;
        for(const u of [-1,1]){
          wall(u*4.3,side*u*1.55,.68,3.2,.82);
          pillar(u*4.3,side*u*1.55+1.72,2.15);
          pillar(u*7.3,-side*u*3.3,1.65,true);
        }
      }else{
        // Broken cistern. The center bridges separate close combat from the outside aisle.
        const offset=random()<.5?1:-1;
        for(const u of [-1,1]){
          waterHole(u*4.70,u*offset*3.07,3.65,2.5);
          wall(u*5.25,-u*offset*2.20,2.52,.70,.88);
          pillar(u*7.11,-u*offset*2.20,2.05,true);
        }
      }
    }
    // Inset benches and fallen stones leave the main routes open.
    if(combat&&!court)for(const side of [-1,1]){
      const x=side*(halfX-1.45);
      for(const z of [-halfZ*.70,halfZ*.70]){
        if(!canWalk(x,z,.87))continue;
        pillar(x,z,1.65,side*z>0);
        const inward=x-side*1.4;
        if(halfX>8.15&&canWalk(inward,z,.65))wall(inward,z,1.24,.55,.44);
      }
    }
    // Partition the floor at the holes' edges. The abyss is open geometry.
    const insidePit=(x,z,margin=0)=>pits.some(q=>Math.abs(x-q.x)<q.w/2+margin&&Math.abs(z-q.z)<q.d/2+margin);
    if(court)paveCourt(g,court,pits,p.floor);
    else{
      const xs=[...new Set([-halfX,halfX,...pits.flatMap(q=>[q.x-q.w/2,q.x+q.w/2])])].sort((a,b)=>a-b);
      const zs=[...new Set([-halfZ,halfZ,...pits.flatMap(q=>[q.z-q.d/2,q.z+q.d/2])])].sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
        const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;
        if(!insidePit(x,z))g.box(x,-.27,z,xs[i]-xs[i-1],.54,zs[j]-zs[j-1],p.floor);
      }
    }
    for(let iz=-Math.floor(halfZ/2.1);iz<=halfZ/2.1;iz++)for(let ix=-Math.floor(halfX/2.1);ix<=halfX/2.1;ix++){
      const x=ix*2.05+(iz%2)*.34,z=iz*2.05;
      if(random()<.36&&!insidePit(x,z,.7)&&(!court||court.contains(x-.86,z)&&court.contains(x+.86,z))){
        const width=.86+random()*.68;
        if(Math.abs(x)>halfX*.64||Math.abs(z)>halfZ*.64)g.box(x,.005,z,width,.012,.035,p.shade);
      }
    }
    if(kind==='boss'||kind==='elite'||kind==='mid'){
      seal(g,0,0,p,kind==='boss'?2.55:1.38);
    }else if(kind==='shop'||kind==='event'||kind==='treasure'){
      // Split-diamond woven carpet leading up to the counter or offering.
      g.box(0,.034,.85,2.46,.022,3.65,p.accent);
      for(const u of [-1.08,1.08])g.box(u,.052,.85,.055,.014,3.51,p.metal);
      for(let i=0;i<4;i++){
        const z=-.42+i*.84;
        pavementPatch(g,0,z,.54,.37,.062,p.metal,4);
        pavementPatch(g,0,z,.38,.25,.066,p.roof,4);
      }
    }else if(kind==='rest'){
      // Low planting beds around the existing tree leave the approach open.
      for(const side of [-1,1])for(let n=0;n<5;n++){
        const x=side*(1.49+.22*Math.sin(n)),z=-3.45+n*.58;
        pavementPatch(g,x,z,.52,.43,.045,'#58694e',8);
        for(let j=0;j<3;j++)g.tri([x-.16,.053,z+j*.09,x+.12,.06,z+.08+j*.09,x+(j-1)*.17,.36+j*.03,z+.16],'#819770');
      }
    }else if(kind==='workshop'){
      for(const x of [-1.68,1.68]){
        g.box(x,.041,.12,.69,.038,3.15,p.edge);
        for(let i=0;i<9;i++)g.box(x,.072,-1.25+i*.34,.63,.026,.085,p.metal);
      }
    }else if(kind==='entry'){
      for(let i=0;i<7;i++){
        const x=(i-3)*.59,z=.31*Math.abs(i-3);
        pavementPatch(g,x,z,.23,.34,.049,p.metal,4);
        pavementPatch(g,x,z,.12,.21,.054,p.accent,4);
      }
    }
    // Monumental far wall. Front rail is low to preserve sight of actors.
    for(const [dx,dz] of [[0,-1],[-1,0],[1,0],[0,1]]){
      const alongX=dx===0, length=alongX?halfX:halfZ;
      const neighbor=neighbors.find(n=>n.dx===dx&&n.dz===dz);
      const far=dx<0||dz<0;
      const wx=dx*halfX,wz=dz*halfZ,h=far?1.32:.47;
      if(!court)for(const sign of [-1,1]){
        const gap=1.66, span=length-gap, off=sign*(gap+span/2);
        wall(wx+(alongX?off:0),wz+(alongX?0:off),alongX?span:.38,alongX?.38:span,h);
      }
      if(neighbor){
        gate(dx*(halfX-.67),dz*(halfZ-.67),dx,dz,neighbor.id,neighbor.label||ROOMS[neighbor.kind]||'다음 방',p,neighbor.sealed);
        for(const side of [-1,1]){
          lamp(dx*(halfX-1.50)+dz*side*1.84,dz*(halfZ-1.50)-dx*side*1.84);
        }
      } else if(!court){
        wall(wx,wz,alongX?3.35:.38,alongX?.38:3.35,h);
      }
    }
    if(court)encloseCourt(g,court,doors,p,segment);
    else{
      const furnishing={entry:'archive',elite:'armory',mid:'armory',boss:'throne',rest:'cistern',
        shop:'pottery',workshop:'armory',treasure:'archive',event:'pottery'}[kind]||
        ['cistern','archive','armory','cistern','pottery','archive'][shape];
      for(const side of [-1,1]){
        const x=side*halfX*.53,z=-halfZ+1.15;
        if(canWalk(x,z,1.28)){
          furnishBay(g,x,z,furnishing,p);rect(x,z,2.45,1.18);
        }
      }
    }
    if(kind==='boss'){
      // A processional pavement and a broken double ring mark the duelling floor.
      for(let i=0;i<40;i++){
        const a=i*PI/20,x=4.5*Math.sin(a),z=4.5*Math.cos(a);
        if(!canWalk(x,z,.45))continue;
        g.push();g.translate(x,.043,z);g.rotateY(a);
        g.box(0,0,0,.58,.028,.13,p.metal);g.box(0,0,.29,.45,.028,.10,p.tile);g.pop();
      }
    }else{
      for(const d of doors){
        for(let i=0;i<5;i++){
          const x=d.x-d.dx*(1.9+i*.72),z=d.z-d.dz*(1.9+i*.72);
          if(canWalk(x,z,.78))g.box(x,.041,z,d.dx?.15:1.22,.023,d.dx?1.22:.15,i%2?p.tile:p.metal);
        }
      }
    }
    for(const side of [-1,1])lamp(side*halfX*.53,-halfZ+2.43,7.4);
    if(!court){
      g.push();g.translate(0,0,8.5-halfZ);
      cityMonument(g,church,p);
      for(const x of [-6,5.9]){
        g.box(x,1.63,-8.20,1.28,2.4,.10,p.accent);
        g.tri([x-.64,.48,-8.13,x+.64,.48,-8.13,x,.03,-8.13],p.accent);
        g.beam(x-.83,2.92,-8.20,x+.83,2.92,-8.20,.065,p.metal);
        g.box(x,1.64,-8.12,.12,1.13,.05,p.metal);
      }
      g.pop();
    }
    if(kind==='elite'||kind==='mid'||(kind==='normal'&&(shape===2||shape===4))){
      const type=['pergamum','thyatira','babylon','laodicea'].includes(church)?'embers':'thorns';
      for(const [x,z] of [[-2.4,0],[2.4,0],[1.55,-3.15]]){
        if(!canWalk(x,z,1.0))continue;
        const period=3.2,offset=x<0?1.0:2.0;
        hazards.push({x,z,r:.76,type,period,offset});
        g.box(x,.055,z,1.52,.048,1.52,p.edge);
        g.box(x,.084,z,1.29,.022,1.29,type==='embers'?'#7f4638':'#6b736c');
        for(const dx of [-.42,0,.42])for(const dz of [-.42,0,.42])
          g.taper(x+dx,.098,z+dz,.093,.093,.023,'#332c38',6);
      }
    }
    if(['fire_rain','quake','locust'].includes(omen)){
      const variants={
        fire_rain:{type:'embers',stone:'#805845',center:'#c8804d'},
        quake:{type:'thorns',stone:'#615751',center:'#a59377'},
        locust:{type:'thorns',stone:'#626441',center:'#919355'}
      };
      const hazard=variants[omen],candidates=[[-3.05,.65],[3.15,-.52],[.88,-3.53],[-.79,5.15],[-6.30,-4.36],[5.95,4.26]];
      for(const [x,z] of candidates){
        if(!canWalk(x,z,.87)||hazards.some(h=>Math.hypot(h.x-x,h.z-z)<1.55))continue;
        hazards.push({x,z,r:.75,type:hazard.type,omen});
        pavementPatch(g,x,z,.94,.68,.072,hazard.stone,8);
        for(let i=0;i<5;i++){
          const a=i*2.40;
          g.tri([x+.25*Math.sin(a),.083,z+.15*Math.cos(a),x+.55*Math.sin(a+.3),.083,z+.46*Math.cos(a+.3),x+.48*Math.sin(a+.42),.083,z+.42*Math.cos(a+.42)],hazard.center);
        }
        if(hazards.filter(h=>h.omen===omen).length===3)break;
      }
    }
    if(kind==='rest'){
      g.taper(0,.13,-2.2,2.18,2.1,.26,p.shade,10);
      lowTree(g,0,-2.2,3.5,p);disk(0,-2.2,.43);
      objects.push({x:0,z:-.8,type:'rest',label:'로뎀나무 쉼터'});
    }else if(kind==='shop'||kind==='workshop'){
      const shop=kind==='shop',z=-2.75;
      g.box(0,.52,z,3.20,1.04,1.05,shop?p.shade:p.edge);
      g.box(0,1.09,z,3.42,.17,1.25,p.stone);rect(0,z,3.2,1.05);
      for(const x of [-1.42,1.42])g.beam(x,0,z-.4,x,2.89,z-.4,.10,'#765b45');
      if(shop){
        g.box(0,2.95,z-.13,3.54,.20,1.70,p.accent);
        for(let i=0;i<6;i++)g.box(-1.40+i*.54,2.82,z+.64,.25,.24,.22,p.stone);
        worker(g,0,z-.90,p.roof,'#b78c69','#d2bea2');
        for(const [x,c] of [[-1.03,'#b77851'],[-.42,'#61929a'],[.71,'#a18657']]){
          g.taper(x,1.39,z,.22,.25,.39,c,7);g.taper(x,1.66,z,.22,.11,.18,c,7);
          g.taper(x,1.77,z,.12,.14,.07,p.metal,7);
        }
      }else{
        g.box(0,2.82,z-.40,3.25,.18,.26,p.metal);
        g.taper(-.74,1.47,z,.41,.26,.55,'#4f555a',6);
        g.box(-.69,1.76,z,.95,.20,.50,'#68777a');
        g.taper(.73,1.29,z,.43,.50,.30,p.edge,8);g.taper(.73,1.53,z,.34,.12,.32,'#e69849',6);
        g.beam(-.03,1.20,z+.28,.42,1.22,z+.43,.053,'#815c44');
        g.box(.41,1.23,z+.44,.21,.15,.29,'#62666a');
      }
      objects.push({x:0,z:-.88,type:kind,label:shop?'상인과 거래':'브살렐의 공방'});
    }else if(kind==='treasure'){
      g.taper(0,.13,-2,1.30,1.2,.26,p.stone,8);
      g.box(0,.58,-2,1.32,.65,.80,'#885e43');g.box(0,.95,-2,1.39,.15,.88,p.metal);
      g.box(-.37,.64,-2,.13,.72,.85,p.metal);g.box(.37,.64,-2,.13,.72,.85,p.metal);disk(0,-2,.43);
      objects.push({x:0,z:-.85,type:'treasure',label:'보물 창고'});
    }else if(kind==='event'){
      const info=encounterDetails(event?.id);
      if (info) {
        const z=event.id==='snare'?-2.45:-2.78;
        const x=event.id==='snare'?[-4.25,4.25,0].find(u=>canWalk(u,z,1)&&canWalk(u,z+.95,.60))??0:0;
        const traveller=event.id==='traveller',snare=event.id==='snare';
        const cloth=traveller?'#576e7c':snare?'#6f483e':'#695475';
        g.box(x,.039,z+1.45,3.78,.023,4.12,cloth);
        for(const side of [-1,1]){
          g.box(x+side*1.78,.057,z+1.45,.048,.014,4.0,'#c5a478');
          for(let n=0;n<5;n++){
            const q=z-.05+.56*n;
            g.tri([x+side*1.46,.067,q,x+side*1.14,.067,q+.19,x+side*1.49,.067,q+.39],'#c5a478');
          }
          const px=x+2.55*side,pz=z-.55;
          if(canWalk(px,pz,.65)){
            column(g,px,pz,2.25,p,snare);
            disk(px,pz,.56);
            if(!snare){
              g.box(px,1.59,pz+.39,.65,1.27,.07,cloth);
              g.beam(px-.42,2.24,pz+.39,px+.42,2.24,pz+.39,.042,p.metal);
              g.tri([px-.33,.95,pz+.43,px+.33,.95,pz+.43,px,.67,pz+.43],cloth);
            }
          }
          lamp(px,z+1.2,snare?4.65:5.1);
          if(!snare&&canWalk(px,z-1.85,.53)){
            g.box(px,.27,z-1.85,.64,.49,.62,p.shade);
            g.taper(px,.66,z-1.85,.22,.12,.32,side<0?'#a46f55':'#68928c',7);
            disk(px,z-1.85,.36);
          }
        }
        if(event.id==='snare'){
          seal(g,x,z,p,1.02);
          g.box(x,.15,z,1.16,.13,1.14,'#6c635e');
          g.box(x,.23,z,.81,.055,.83,'#b69b66');
          for(const u of [-.34,.34])g.box(x+u,.264,z,.034,.025,.62,'#54433a');
          objects.push({x,z,type:'event-trigger',label:info.trigger,radius:.72});
        }else if(event.id==='traveller'){
          g.box(x,.24,z,.73,.43,.58,p.shade);disk(x,z,.43);
          folk.push({role:'villager',x,z:z-.28,angle:.25,event});
          g.taper(x+.64,.24,z+.06,.30,.25,.46,'#715d4b',7);
          g.box(x+.13,.087,z+.45,1.34,.036,.78,'#7c6049');
        }else{
          const lampRoom=event.id==='lamp';
          seal(g,x,z,p,1.34);
          if(lampRoom){lamp(x,z);}
          else{
            g.taper(x,.175,z,.58,.47,.30,p.edge,7);
            g.taper(x,.59,z,.42,.34,.53,p.stone,7);
            g.box(x,.86,z,.85,.20,.62,p.metal);disk(x,z,.46);
          }
        }
        objects.push({x,z:z+.95,type:'event',label:info.label});
      }
    }
  }

  function canWalk(x,z,r=.35) {
    if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)+r>halfX||Math.abs(z)+r>halfZ)return false;
    if(court&&!court.contains(x,z))return false;
    for(const q of obstacles){
      const ax=Math.abs(x-q.x),az=Math.abs(z-q.z);
      if(q.r!==undefined){if(ax*ax+az*az<(q.r+r)**2)return false;}
      else if(q.thickness!==undefined){
        if(ax>q.w/2+r||az>q.d/2+r)continue;
        const t=between(((x-q.ax)*q.dx+(z-q.az)*q.dz)*q.inverse,0,1);
        if((x-q.ax-t*q.dx)**2+(z-q.az-t*q.dz)**2<=(q.thickness+r)**2)return false;
      }else {
        const dx=Math.max(0,ax-q.w/2),dz=Math.max(0,az-q.d/2);
        if(dx*dx+dz*dz<=r*r)return false;
      }
    }
    return true;
  }
  // Walking, including dashing, is bounded by the ledge; only a forced enemy
  // displacement tests footprint contact with a pit and can cause a fall.
  function isPit(x,z,r=0){
    return pits.some(q=>Math.abs(x-q.x)<q.w/2+r&&Math.abs(z-q.z)<q.d/2+r);
  }
  const spawn={x:0,z:village?6.6:3.85};
  const enemySpawns=[];
  for(const [x,z] of [[-3.45,-4.6],[3.45,-4.6],[-6.6,.5],[6.6,-.5],[0,-5.6],[-3.1,5.3],[3.1,5.3],[-7,-5.2],[7,5.2],[-3.8,.45],[3.8,-.45],[0,5.7],[0,-9.1]]){
    if(canWalk(x,z,.59)&&!hazards.some(h=>Math.hypot(h.x-x,h.z-z)<h.r+.50))enemySpawns.push({x,z});
  }

  // Share a goal-oriented flow field between enemies pursuing the same actor.
  const step=.65,cols=Math.floor(halfX*2/step),rows=Math.floor(halfZ*2/step);
  const grid=new Uint8Array(cols*rows);
  const pos=i=>({x:-halfX+(i%cols+.5)*step,z:-halfZ+(Math.floor(i/cols)+.5)*step});
  for(let i=0;i<grid.length;i++){const v=pos(i);grid[i]=canWalk(v.x,v.z,kind==='boss' ? .68 : .45)?1:0;}
  function nearest(x,z) {
    const cx=between(Math.round((x+halfX)/step-.5),0,cols-1);
    const cz=between(Math.round((z+halfZ)/step-.5),0,rows-1);
    let found=-1,best=Infinity;
    for(let iz=Math.max(0,cz-2);iz<=Math.min(rows-1,cz+2);iz++){
      for(let ix=Math.max(0,cx-2);ix<=Math.min(cols-1,cx+2);ix++){
        const i=iz*cols+ix;
        if(!grid[i])continue;
        const v=pos(i),d=(x-v.x)**2+(z-v.z)**2;
        if(d<best){best=d;found=i;}
      }
    }return found;
  }
  const field=new Int16Array(grid.length);
  let lastGoal=-1;
  function findPath(ax,az,bx,bz) {
    if(!canWalk(ax,az,.20)||!canWalk(bx,bz,.20))return [];
    const start=nearest(ax,az),goal=nearest(bx,bz);
    if(start<0||goal<0)return [];
    if(goal!==lastGoal){
      field.fill(-1);lastGoal=goal;field[goal]=goal;
      const queue=[goal];
      for(let i=0;i<queue.length;i++){
        const q=queue[i],x=q%cols;
        for(const n of [x>0?q-1:-1,x<cols-1?q+1:-1,q-cols,q+cols]){
          if(n>=0&&n<grid.length&&grid[n]&&field[n]===-1){field[n]=q;queue.push(n);}
        }
      }
    }
    if(field[start]===-1)return [];
    // The actor can enter from either side of a jamb. Follow the first grid
    // centre before a long straight run so the approach cannot clip a corner.
    const path=court?[pos(start)]:[];let cell=start,prevStep=0;
    while(cell!==goal){
      const next=field[cell],dir=next-cell;
      if(prevStep&&prevStep!==dir)path.push(pos(cell));
      prevStep=dir;cell=next;
    }
    path.push(pos(goal));path.push({x:bx,z:bz});
    return path;
  }

  // These shoulder-high props are placed just off the routes and break only once.
  // Their stable template index survives returning to a cleared room and reloads.
  const broken=new Set(Array.isArray(brokenProps)?brokenProps:[]), rubble=[];
  const props=[];
  if(!village){
    const cluster=[[-7.7,3.7],[-7.05,4.16],[-7.33,4.87],[6.72,-3.39],[7.42,-3.04],[6.79,5.59],[-2.1,4.96],[-2.67,5.32]];
    let i=0;
    for(const [baseX,baseZ] of cluster){
      const index=i++;
      const x=baseX*(decorVariant&1?-1:1),z=baseZ*(decorVariant&2?-1:1);
      if(!canWalk(x,z,.42)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.0))continue;
      const crate=index===2||index===5,material=crate?'wood':index%4===0?'oil':'ceramic';
      props.push({id:index,x,z,crate,material,tint:material==='oil'?'#80604b':['#87675a','#9c7663','#71675d','#745958'][index%4]});
    }
  }
  if(['normal','elite','mid','boss'].includes(kind)&&random()<.76){
    const candidates=[
      [-6.12,-1.1],[.13,-3.35],[6.10,-.18],[-3.44,4.91],[3.39,4.86],[-7.20,4.16],[7.41,-4.67],[-3.09,-5.95],[4.2,-5.48]
    ];
    // Each small puddle is shallow enough to cross; its visible contour and collision footprint agree.
    const available=candidates.map(([x,z])=>[x,z,random()]).sort((a,b)=>a[2]-b[2]);
    for(const [x,z] of available){
      const r=.69+random()*.37;
      if(!canWalk(x,z,r)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2)||
        props.some(q=>Math.hypot(q.x-x,q.z-z)<r+.55)||hazards.some(h=>Math.hypot(h.x-x,h.z-z)<r+h.r+.2))continue;
      const type=surfaces.length%2===0?'water':'oil';
      surfaces.push({id:surfaces.length,type,x,z,r});
      const edge=type==='water'?'#5f8793':'#927454',inside=type==='water'?'#334f64':'#54403b';
      pavementPatch(g,x,z,r,r*.95,.046,p.edge,13);
      pavementPatch(g,x,z,r*.89,r*.83,.050,inside,13);
      inlayBand(g,x,z,r*.895,.028,edge,13);
      for(let i=0;i<3;i++)pavementPatch(g,x+(random()-.5)*r,z+(random()-.5)*r,.12+r*.22,.035,.056,edge,6);
      if(surfaces.length>=3)break;
    }
  }
  function breakProps(x,z,r,angle=0,arc=Math.PI){
    let count=0;
    for(const prop of props){
      if(broken.has(prop.id))continue;
      const dx=prop.x-x,dz=prop.z-z,dist=Math.hypot(dx,dz);
      if(dist>r+.25||Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-angle),Math.cos(Math.atan2(dx,dz)-angle)))>arc)continue;
      let blocked=false;
      for(let k=.31;k<dist-.11;k+=.31)if(!canWalk(x+dx*k/dist,z+dz*k/dist,.025)){blocked=true;break;}
      if(blocked)continue;
      broken.add(prop.id);count++;
      for(let i=0;i<7;i++){
        const a=i*2.4+angle+prop.id*.37;
        rubble.push({x:prop.x,z:prop.z,vx:Math.sin(a)*(.62+i*.12)+Math.sin(angle)*.23,vz:Math.cos(a)*(.62+i*.12)+Math.cos(angle)*.23,
          vy:1.37+(i%3)*.37,age:0,color:i%3?prop.tint:p.edge,id:i});
      }
    }
    return count;
  }
  function updateProps(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    for(let i=rubble.length-1;i>=0;i--){
      rubble[i].age+=dt;if(rubble[i].age>1.55)rubble.splice(i,1);
    }
  }
  function drawProps(r){
    for(const obj of props){
      const {x,z,tint,crate}=obj;
      if(r.inView&&!r.inView(x,z,1))continue;
      if(broken.has(obj.id)){
        r.tri([x-.21,.063,z-.08,x+.045,.067,z-.11,x-.11,.088,z+.09],tint);
        r.tri([x+.21,.067,z+.12,x+.1,.13,z+.23,x+.32,.061,z+.19],tint);
        continue;
      }
      if(crate){
        r.box(x,.29,z,.61,.48,.51,'#543d3b');
        for(const s of [-1,1]){
          r.box(x+s*.245,.30,z,.065,.52,.54,'#775b4d');
          r.beam(x-.25,.104,z+s*.26,x+.25,.51,z+s*.26,.026,'#a28262');
          r.box(x,.49,z+s*.23,.60,.041,.083,'#938060');
        }
      }else{
        r.taper(x,.085,z,.18,.22,.13,'#483d43',9);
        r.taper(x,.22,z,.21,.31,.20,tint,11);r.taper(x,.425,z,.31,.26,.22,tint,11);
        r.taper(x,.59,z,.26,.145,.13,tint,11);r.taper(x,.67,z,.145,.17,.052,tint,11);
        r.taper(x,.714,z,.179,.158,.044,'#be9376',11);r.taper(x,.738,z,.112,.112,.009,'#3a3845',11);
        const band=obj.material==='oil'?'#be9964':'#9a7972';
        r.taper(x,.476,z,.308,.286,.024,band,11);
      }
    }
    for(const q of rubble){
      const a=q.age,f=Math.min(.77,a),y=Math.max(.075,.43+q.vy*f-4.05*f*f);
      const x=q.x+q.vx*f,z=q.z+q.vz*f,sz=.087*(1-Math.max(0,a-.9));
      r.tri([x-sz,y,z-.034,x+sz*.84,y+.052,z+.018,x,y+.032,z+.068],q.color);
    }
  }
  function draw(renderer,t=0,locked=false) {
    g.play(renderer);
    for(const door of doors){
      const alongX=door.dx===0;
      const blocked=locked||door.sealed,paint=blocked?'#ae4a49':(door.tint||p.glow);
      for(const side of [-1,1]) renderer.ball(door.x+(alongX?side:0)*1.17,2.03,door.z+(alongX?0:side)*1.17,.10,.12,.10,paint);
      if(blocked){
        for(const side of [-1,1]){
          renderer.beam(door.x+(alongX?side:0)*.84,.38,door.z+(alongX?0:side)*.84,
            door.x-(alongX?side:0)*.84,1.95,door.z-(alongX?0:side)*.84,.065,paint);
        }
      }
    }
  }
  function drawDynamic(renderer,t=0,locked=false,simulationTime=0) {
    drawProps(renderer);
    if(districtMotion)animateChurch(renderer,districtMotion,t,wrath);
    if(event?.status==='ready'){
      for(const o of objects.filter(item=>item.type==='event'||item.type==='event-trigger')){
        const radius=o.type==='event-trigger'?o.radius:.39,glow=o.type==='event-trigger'?'#e18052':'#eac08b';
        const angle=t*.85;
        pavementPatch(renderer,o.x,o.z,radius,radius,.056,glow,12);
        pavementPatch(renderer,o.x,o.z,radius*.82,radius*.82,.063,p.edge,12);
        renderer.ball(o.x+radius*Math.sin(angle),.12,o.z+radius*Math.cos(angle),.076,.087,.076,glow);
      }
    }
    for(const pit of pits){
      const wave=.5+.5*Math.sin(t*1.6+pit.z);
      renderer.box(pit.x+.21*Math.sin(t*.85+pit.x),pit.water?-.36:-.48,pit.z+.29*wave,
        .37+.41*wave,.012,.027,pit.water?.foam||'#86a9a2');
    }
    for(const h of hazards){
      if(h.period){
        const phase=((simulationTime+h.offset)%h.period)/h.period;
        if(phase>.44){
          const high=phase>=.64?.33+Math.min(.40,(phase-.64)*5):.033;
          const hot=h.type==='embers';
          const tint=phase>=.64?'#ffac75':'#ff645c';
          for(const d of [-.48,-.16,.16,.48])renderer.box(h.x+d,.112,h.z,.11,.025,1.15,tint);
          for(const dx of [-.42,0,.42])for(const dz of [-.42,0,.42]){
            if(phase<.64)continue;
            renderer.taper(h.x+dx,.10+high*.5,h.z+dz,.091,0,high,hot?'#ff844e':'#d1c2a7',4);
          }
        }
        continue;
      }
      if(!h.omen)continue;
      if(h.omen==='fire_rain'){
        const drop=(t*.74+h.x*.13)%1,py=(1-(drop+1)%1)*1.75+.05;
        renderer.beam(h.x,py,h.z,h.x+.08,py+.23,h.z-.04,.045,'#ec9a5e');
      }else if(h.omen==='quake'){
        const high=.07+Math.pow(.5+.5*Math.sin(t*3+h.z),3)*.35;
        renderer.taper(h.x,high*.5+.09,h.z,.18,.015,high,'#c8b9a3',4);
      }else{
        for(let k=0;k<2;k++){
          const a=t*(1.8+k*.24)+h.x+k*2.2,x=h.x+.39*Math.sin(a),z=h.z+.27*Math.cos(a);
          renderer.tri([x-.12,.40,z-.05,x,.44+.065*Math.sin(t*11+k),z+.095,x+.13,.40,z-.04],'#c5b16c');
        }
      }
    }
    if(village){
      const lift=.16+.15*Math.sin(t*2.7);
      renderer.beam(-7.07,.91,2.19,-7.01,1.09+lift,2.34,.070,'#ad7752');
      renderer.beam(-7.01,1.09+lift,2.34,-6.91,1.24+lift,2.39,.045,'#73583e');
      renderer.box(-6.91,1.25+lift,2.39,.25,.12,.15,'#515758');
      // Linen suspended between upper windows in the southern residential alley.
      renderer.beam(-12.6,2.18,2.2,-10.9,2.34,5.1,.028,'#75684e');
      for(const [x,z,col] of [[-12.25,2.85,'#d9c6aa'],[-11.65,3.79,'#9ca99d']]){
        const sway=.11*Math.sin(t*1.4+z);
        renderer.tri([x,2.20,z,x+.36,2.23,z+.61,x+.36+sway,1.65,z+.61],col);
        renderer.tri([x,2.20,z,x+.36+sway,1.65,z+.61,x+sway,1.62,z],col);
      }
    }else if(!court){
      // The front of the pennant lifts toward the viewer and reveals its hem.
      for(const x of [-6,5.9]){
        const sway=.13*Math.sin(t*1.8+x);
        renderer.tri([x-.63,.66,-halfZ+.395,x+.63,.66,-halfZ+.395,x+sway,.16,-halfZ+.52+sway],p.accent);
        renderer.tri([x-.22,.48,-halfZ+.455,x+.22,.48,-halfZ+.455,x+sway,.19,-halfZ+.56+sway],p.metal);
      }
    }
  }
  return {kind,church,id,cleared,omen,wrath:Boolean(wrath),court,layoutSeed,bounds:{halfX,halfZ},canal,props,breakProps,updateProps,get brokenProps(){return [...broken]},canWalk,isPit,findPath,spawn,enemySpawns,doors,objects,hazards,surfaces,folk,lights:lightSpots,draw,drawDynamic};
}
