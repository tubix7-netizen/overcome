import {chapelIvy,cypressCanopy,roofCourse,vaultStone,templeColumnCapital,templeColumnShaft,brazierPlinth,castOilBowl,brazierHandle,oliveCrown,waterAmphora,dyersVat,saltUrn,clayJar} from './visual-meshes.js';
// The walkable floor and its model are built from the same room description.
// Y is vertical. Doors, actors, routes and interaction points use X/Z.
import {encounterDetails} from './encounters.js';
import {churchDesigns,buildChurch,animateChurch} from './church-environment.js';
import {churchCourt,paveCourt,encloseCourt,solidSegment} from './church-geometry.js';
import {antipasPalette,carveWitnessTablet,buildWitnessRefuge} from './antipas-geometry.js';
import {buildVillagePrep} from './village-prep.js';

const PALETTES = {
  village: {floor:'#647a58',tile:'#9b947d',edge:'#3b4c45',stone:'#c2ac88',shade:'#68755c',metal:'#aa8852',accent:'#367770',roof:'#85564a',glow:'#ffd5a0'},
  ephesus: {floor:'#455c61',tile:'#718587',edge:'#293b46',stone:'#babcb0',shade:'#5b7071',metal:'#a08558',accent:'#3d7770',roof:'#3c6068',glow:'#b5e3ce'},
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
const ROOMS = {entry:'입구',normal:'순례길',elite:'강한 적',mid:'중간 보스',rest:'로뎀나무',treasure:'보물 창고',boss:'보스전',shop:'상인',workshop:'브살렐의 공방',event:'발견할 일',village:'쉼터',antipasTrial:'증인의 피난처',waterworks:'물길의 방',ordeal:'파수의 시험'};
const between = (n,a,b) => Math.max(a,Math.min(b,n));
const districtProps={
  ephesus:{jar:'#9f9373',rim:'#d1bc90',wood:'#754f3b',strap:'#c0a276'},
  smyrna:{jar:'#6e9699',rim:'#adc4ba',wood:'#5e685c',strap:'#bcad81',round:true,form:'amphora'},
  pergamum:{jar:'#a15e57',rim:'#d3a37a',wood:'#68473d',strap:'#b48b72',form:'urn'},
  thyatira:{jar:'#9a5b74',rim:'#d296a8',wood:'#6b4d66',strap:'#b78e7a',form:'vat'},
  sardis:{jar:'#849179',rim:'#b9bca2',wood:'#646153',strap:'#a79d77',form:'urn'},
  philadelphia:{jar:'#bd9c73',rim:'#e3c38c',wood:'#725e59',strap:'#c3a16c',form:'amphora'},
  laodicea:{jar:'#64918a',rim:'#b7c7a9',wood:'#67636e',strap:'#bead89',round:true},
  inner:{jar:'#7c8ca9',rim:'#becce2',wood:'#536078',strap:'#a5aec5',form:'urn'},
  babylon:{jar:'#9a5f68',rim:'#e0b38f',wood:'#72505c',strap:'#c79d65',form:'amphora'},
  spirit:{jar:'#69739f',rim:'#b5c5ea',wood:'#515472',strap:'#9ca8d2',form:'urn'}
};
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
  const result={play(g){
    for(const [method,args] of commands){
      if(method==='markCombatOccluder')g.markCombatOccluder?.(...args);
      else g[method](...args);
    }
  }};
  result.markCombatOccluder=active=>commands.push(['markCombatOccluder',[active]]);
  for (const fn of ['push','pop','translate','scale','rotateX','rotateY','rotateZ','box','ball','taper','tri','beam','mesh']) {
    result[fn]=(...args)=>commands.push([fn,args]);
  }
  return result;
}

const villageMeadow=[
  [-3.69,4.58],[-3.96,5.14],[-3.58,5.95],[-3.22,6.28],[3.61,4.55],[3.74,5.14],
  [3.27,5.79],[3.62,6.52],[-4.63,-.52],[-4.81,.20],[-3.83,.18],[-3.41,-.58],
  [3.64,-8.72],[3.83,-8.91],[4.32,-8.62],[-3.63,-8.04],[-3.91,-8.49],[-4.27,-8.01],
  [-3.25,6.92],[-2.48,7.44],[-2.56,8.66],[2.58,7.84],[2.90,8.23],[2.33,9.31],
  [-5.50,9.2],[-5.92,10.05],[-6.43,10.85],[-7.24,12.07],[3.11,13.45],[3.68,13.80],
  [9.12,-1.69],[10.22,-1.91],[13.47,-1.92],[13.93,-1.71],[14.22,-6.44],[13.56,-6.48],
  [18.70,-1.48],[19.31,-.98],[18.49,-7.26],[19.17,-7.41],[-3.86,-10.53],[4.37,-10.94],
].map(([x,z],index)=>{
  const blades=Array.from({length:5+(index*13)%5},(_,i)=>{
    const angle=i*2.399+index*.54,reach=.16+.045*((index+i*7)%5);
    return {x:x+Math.sin(angle)*reach,z:z+Math.cos(angle)*reach,
      xSide:Math.cos(angle)*.033,zSide:-Math.sin(angle)*.033,
      height:.17+.053*((i*3+index)%6),angle,
      color:['#5b755b','#729169','#7e986a','#8a9c6a'][(i+index)%4],
      flower:i===0&&index%3===1?(index%2?'#d8ba73':'#d1c8a6'):null};
  });
  return {x,z,blades};
});
const meadowPlane={
  positions:new Float32Array([-.5,0,-.5,-.5,0,.5,.5,0,.5,.5,0,-.5]),
  normals:new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),
  indices:new Uint16Array([0,1,2,0,2,3])
};

function brushInWind(g,t,reducedMotion){
  for(const patch of villageMeadow){
    if(g.inView&&!g.inView(patch.x,patch.z,1.05,.35))continue;
    const wind=reducedMotion?.075:.075+.061*Math.sin(t*1.62-patch.x*.36+patch.z*.29);
    for(const {x,z,xSide,zSide,height,angle,color,flower} of patch.blades){
      const tipX=x+.13*Math.sin(angle)+wind,tipZ=z+.10*Math.cos(angle)-wind*.37;
      const midX=x+(tipX-x)*.29,midZ=z+(tipZ-z)*.29,midY=height*.61;
      const a=[x-xSide,.041,z-zSide],b=[x+xSide,.041,z+zSide];
      const c=[midX+xSide*.63,midY,midZ+zSide*.63],d=[midX-xSide*.63,midY,midZ-zSide*.63];
      g.tri([a,b,c],color);g.tri([a,c,d],color);g.tri([d,c,[tipX,height,tipZ]],color);
      if(flower){
        g.tri([tipX-.033,height+.005,tipZ,tipX,height+.026,tipZ+.031,tipX+.036,height+.008,tipZ],flower);
        g.tri([tipX-.033,height+.005,tipZ,tipX+.036,height+.008,tipZ,tipX+.003,height+.022,tipZ-.033],flower);
      }
    }
  }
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
function arch(g,x,z,dx,dz,p,large=false) {
  const k=large ? 1.24 : 1, r=1.04*k, h=1.89*k;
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
  g.push();g.translate(0,h,0);g.scale(k,k,k);
  for(let i=0;i<13;i++){
    g.push();g.rotateZ(PI*(i+.5)/13);
    g.mesh(vaultStone.positions,vaultStone.normals,vaultStone.indices,
      i===6?p.metal:i%4===0?p.tile:p.stone,'stone');
    g.pop();
  }
  g.pop();
  g.box(0,.026,0,2.06*k,.055,.87*k,p.edge);
  g.box(0,.059,0,1.99*k,.016,.71*k,p.tile);
  for(const side of [-1,1])g.box(0,.071,side*.30*k,1.94*k,.015,.036,p.metal);
  g.pop();
}

function column(g,x,z,height,p,broken=false) {
  hardShadow(g,x,z,.68,.68,height,p);
  g.taper(x,.08,z,.60,.59,.16,p.edge,24);
  g.taper(x,.195,z,.54,.51,.09,p.shade,24);
  g.taper(x,.31,z,.49,.40,.18,p.stone,24);
  g.push();g.translate(x,.40,z);g.scale(1,height-.41,1);
  g.mesh(templeColumnShaft.positions,templeColumnShaft.normals,templeColumnShaft.indices,p.stone,'stone');
  g.pop();
  g.taper(x,.465,z,.40,.375,.065,p.tile,24);
  if (!broken) {
    g.taper(x,height-.036,z,.311,.36,.079,p.shade,24);
    g.push();g.translate(x,height-.025,z);
    g.mesh(templeColumnCapital.positions,templeColumnCapital.normals,templeColumnCapital.indices,p.tile,'stone');
    g.pop();
  } else {
    g.taper(x,height+.038,z,.301,.28,.089,p.shade,7);
    const ridge=[x-.18,height+.144,z+.11,x+.233,height+.096,z+.05,x+.058,height+.10,z-.24];
    g.tri(ridge,p.tile);
  }
}

function cypress(g,x,z,h,p) {
  hardShadow(g,x,z,.77,.69,h,p);
  g.taper(x,h*.25,z,.16,.12,h*.5,'#615746',7);
  for(const [offset,height,scale,angle,color] of [
    [.0,0,1,.1,'#3e6356'],[-.16,-.035,.72,-.46,'#375a50'],[.12,.045,.78,.47,'#537865']
  ]){
    g.push();g.translate(x+offset*h,height*h,z);g.rotateY(angle);
    g.scale(h*.73*scale,h*scale,h*.71*scale);
    g.mesh(cypressCanopy.positions,cypressCanopy.normals,cypressCanopy.indices,color,'cloth');
    g.pop();
  }
}

function limestoneFacing(g,span,doorway,p) {
  const courses=3;
  const width=span/Math.ceil(span/.96);
  for(let row=0;row<courses;row++){
    const y=.29+row*.15;
    const start=-span/2+(row%2?width*.48:0);
    for(let left=start-(row%2?width:0);left<span/2;left+=width){
      const a=Math.max(left,-span/2),b=Math.min(left+width,span/2);
      if(b-a<.10)continue;
      if(doorway&&a<.42&&b>-.42)continue;
      const tone=(row+Math.floor(left/width)+20)%3;
      g.box((a+b)/2,y,.018,b-a-.024,.126,.055,[p.shade,p.tile,p.stone][tone]);
    }
  }
}

function shutter(g,x,y,z,width,height,p) {
  g.box(x,y,z,width+.13,height+.14,.090,p.stone);
  g.box(x,y,z+.053,width,height,.04,p.edge);
  g.box(x,y-.02,z+.074,width*.78,height*.74,.018,'#3f514c');
  for(const side of [-1,1]){
    g.box(x+side*width*.25,y,z+.089,.026,height*.77,.031,'#6f7054');
    g.box(x+side*width*.43,y,z+.072,.044,height+.052,.051,p.shade);
  }
  for(let i=-1;i<=1;i++)g.box(x,y+i*height*.21,z+.094,width*.81,.035,.024,'#777254');
  g.box(x,y-height*.54,z+.024,width+.21,.053,.15,p.tile);
}

function timberDoor(g,z,p) {
  g.box(0,.88,z,.86,1.54,.064,p.edge);
  for(let i=-2;i<=2;i++){
    const x=i*.124;
    g.box(x,.897,z+.042,.121,1.33,.054,i%2?'#604d3e':'#755941');
    g.box(x-.047,.829,z+.071,.011,1.12,.009,'#8c6c4f');
  }
  for(const h of [.59,1.18]){
    g.box(0,h,z+.075,.65,.066,.028,'#425250');
    for(const x of [-.252,.253])g.ball(x,h,z+.096,.024,.026,.014,p.metal);
  }
  g.box(.16,.87,z+.088,.094,.107,.028,p.metal);
  g.ball(.16,.86,z+.113,.022,.024,.016,p.edge);
  for(const x of [-.40,.40])g.box(x,.94,z+.024,.125,1.55,.084,p.stone);
  g.box(0,1.72,z+.029,.99,.131,.103,p.stone);
  g.box(0,1.82,z+.030,.92,.069,.119,p.tile);
  g.box(0,.166,z+.039,1.01,.090,.155,p.stone);
}

function dwelling(g,x,z,w,d,h,p,shade) {
  hardShadow(g,x,z,w+.20,d+.20,h+.55,p);
  g.box(x,.062,z,w+.47,.12,d+.47,p.shade);
  g.box(x,.1,z,w+.3,.2,d+.3,p.edge);
  g.box(x,h/2+.2,z,w,h,d,shade||p.stone);
  g.box(x,h+.13,z,w+.22,.17,d+.30,p.metal);
  const roofRun=d*.56, roofRise=.80;
  const slope=Math.atan2(roofRise,roofRun), courseLength=Math.hypot(roofRise,roofRun)/4;
  for(const side of [-1,1]){
    for(let row=0;row<4;row++){
      const portion=(row+.5)/4;
      g.push();g.translate(x,h+1.05-portion*roofRise,z+side*portion*roofRun);
      g.rotateX(side*slope);g.scale(w*1.12,1,courseLength*1.09);
      g.mesh(roofCourse.positions,roofCourse.normals,roofCourse.indices,
        side===1?(row%2?'#995c47':'#ab6851'):p.roof,'stone');
      g.pop();
    }
    const end=x+side*w*.55;
    g.tri([end,h+.25,z-roofRun,end,h+.25,z+roofRun,end,h+1.05,z],p.tile);
  }
  g.beam(x-w*.56,h+1.067,z,x+w*.56,h+1.067,z,.057,'#955a4d');
  for(const side of [-1,1]){
    for(let tile=-4;tile<=4;tile++){
      const u=x+w*.123*tile;
      g.beam(u,h+1.085,z,u,h+.295,z+side*roofRun,.018+w*.004,
        side>0?(tile%2?'#b77b62':'#a46552'):p.roof);
    }
  }

  for(let side=0;side<4;side++){
    const front=side%2===0,depth=front?d/2:w/2,span=front?w:d;
    g.push();g.translate(x,0,z);g.rotateY(side*PI/2);g.translate(0,0,depth);
    limestoneFacing(g,span,side===0,p);
    g.box(0,.68,.020,span,.067,.057,'#ae9b7c');
    const lintel=h+.018,brackets=Math.max(3,Math.floor(span/.53));
    g.box(0,lintel,.031,span,.095,.077,p.shade);
    for(let i=0;i<brackets;i++)g.box((i+.5)*span/brackets-span/2,lintel+.076,.053,.106,.118,.121,p.stone);
    if(side===0){
      timberDoor(g,.036,p);
      for(const sign of [-1,1])shutter(g,sign*w*.30,h*.56+.14,.034,.41,.51,p);
    }else if(side===1||side===3){
      shutter(g,0,h*.62+.15,.034,.42,.57,p);
    }
    g.pop();
  }
}

function chapelPortico(g,p){
  // Low stairs and a framed relief catch the sides of the dusk light.
  for(let i=0;i<3;i++)
    g.box(0,.034+i*.043,-6.76-i*.135,5.75-i*.22,.062+i*.087,.34,p.stone);
  g.box(0,3.005,-7.44,6.31,.14,.92,p.shade);
  g.box(0,3.12,-7.43,6.43,.144,1.01,p.stone);
  g.box(0,3.207,-7.44,6.54,.065,1.08,p.metal);
  for(let i=-9;i<=9;i++)g.box(i*.334,3.061,-6.91,.117,.080,.109,p.tile);
  for(const [z,reverse] of [[-6.985,false],[-7.61,true]]){
    const left=[-3.1,3.23,z],right=[3.1,3.23,z],top=[0,4.54,z];
    g.tri(reverse?[left,top,right]:[left,right,top],p.tile);
    g.beam(...left,...top,.125,p.stone);g.beam(...top,...right,.125,p.stone);
  }
  for(const side of [-1,1]){
    // Fill the raking cornice so the side reads as carved stone at an angle.
    const left=[0,4.54,-6.985],right=[side*3.1,3.23,-6.985];
    const back=[0,4.54,-7.61],lower=[side*3.1,3.23,-7.61];
    g.tri([left,right,back],p.shade);g.tri([right,lower,back],p.shade);
    g.beam(side*.08,3.57,-6.94,side*.81,3.84,-6.94,.033,'#84937b');
    for(let i=0;i<4;i++){
      const x=side*(.20+i*.156),y=3.62+i*.057;
      g.ball(x,y+.081,-6.918,.123,.041,.037,'#a2a087');
      g.ball(x+side*.077,y-.055,-6.919,.112,.041,.036,'#647969');
    }
  }
  g.ball(0,3.827,-6.939,.218,.216,.061,p.shade);
  g.ball(0,3.827,-6.892,.165,.168,.061,p.metal);
  for(let i=0;i<8;i++){
    const an=i*PI*.25;
    g.ball(Math.cos(an)*.096,3.827+Math.sin(an)*.096,-6.837,.041,.043,.016,p.stone);
  }
  g.ball(0,3.826,-6.824,.043,.043,.021,p.accent);
}

function lowTree(g,x,z,h,p) {
  hardShadow(g,x,z,1.4,.85,h,p);
  pavementPatch(g,x+.50,z-.40,1.30,.69,.062,p.shade);
  g.taper(x,h*.32,z,.25,.14,h*.62,'#655345',7);
  for(const [dx,dz,s] of [[-.73,.03,.83],[.60,.26,.92],[.03,-.53,1.0],[.02,.04,1.11]]) {
    g.beam(x,h*.45,z,x+dx,h*.82,z+dz,.09,'#75614b');
    g.push();g.translate(x+dx,h*(.79+s*.10),z+dz);g.scale(.90*s,.82*s,.86*s);
    g.mesh(oliveCrown.positions,oliveCrown.normals,oliveCrown.indices,dx>0?'#63835d':'#4c725e','cloth');
    g.pop();
  }
}

function brazier(g,x,z,p) {
  g.push();g.translate(x,0,z);
  g.mesh(brazierPlinth.positions,brazierPlinth.normals,brazierPlinth.indices,p.shade,'stone');
  g.mesh(castOilBowl.positions,castOilBowl.normals,castOilBowl.indices,'#685141','metal');
  g.taper(0,.736,0,.497,.497,.019,p.metal,32);
  g.taper(0,.510,0,.287,.308,.014,'#7e614b',24);
  for(let i=0;i<3;i++){
    const angle=i*2*PI/3+.31;
    g.push();g.rotateY(angle);
    g.mesh(brazierHandle.positions,brazierHandle.normals,brazierHandle.indices,'#b18959','metal');
    g.ball(0,.722,.469,.044,.035,.028,p.metal);
    g.pop();
  }
  for(let i=0;i<7;i++){
    const angle=i*2.399, radius=.055+.024*i;
    const coalX=radius*Math.sin(angle), coalZ=radius*Math.cos(angle);
    g.ball(coalX,.574+.009*(i%3),coalZ,.078,.048,.066,i%3?'#684139':'#9e5741');
  }
  g.pop();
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
const sluiceLanes=[-1.05,0,1.05];
function buildSluices(g,p){
  const z=-2.15;
  g.box(0,.14,z,3.72,.28,1.91,p.edge);
  g.box(0,.30,z,3.47,.065,1.62,'#254d59');
  for(const side of [-1,1]){
    g.box(side*1.70,.37,z,.27,.46,1.93,p.shade);
    g.box(side*1.70,.64,z,.35,.10,1.97,p.stone);
    g.box(side*1.11,.54,z+.92,.93,.23,.22,p.tile);
  }
  g.box(0,.46,z-.79,3.33,.47,.26,p.shade);
  g.box(0,.74,z-.81,3.48,.11,.34,p.stone);
  for(const x of sluiceLanes){
    g.box(x,.36,z+.78,.82,.11,.22,p.edge);
    g.box(x,.79,z-.36,.76,.10,.33,p.stone);
    for(const side of [-1,1]){
      g.box(x+side*.33,.54,z-.37,.12,.44,.23,p.tile);
      g.box(x+side*.28,.49,z+.67,.078,.25,.25,p.metal);
    }
    // Show three individual gates and their screw handles above the water.
    g.box(x,.52,z-.31,.48,.38,.073,'#937651');
    g.box(x,.70,z-.267,.51,.055,.021,'#c3a775');
    g.beam(x,.67,z-.31,x,.99,z-.31,.044,'#897050');
    g.beam(x-.141,.96,z-.31,x+.141,.96,z-.31,.057,'#bf9f6b');
    g.box(x,.034,z+1.64,.49,.042,1.55,'#37494e');
    g.box(x,.061,z+1.64,.24,.014,1.53,'#45727c');
    for(const side of [-1,1])g.box(x+side*.19,.061,z+1.64,.035,.016,1.49,'#899991');
  }
  g.box(0,.055,.37,2.68,.054,.43,p.edge);
  g.box(0,.083,.37,2.47,.012,.21,'#56777b');
}

function buildOrdealBell(g,x,z,p){
  g.box(x,.14,z,1.61,.28,1.23,p.edge);
  g.box(x,.29,z,1.67,.10,1.28,p.stone);
  for(const side of [-1,1]){
    g.box(x+side*.63,.92,z,.24,1.25,.32,p.shade);
    g.box(x+side*.63,.55,z,.30,.22,.37,p.stone);
    g.beam(x+side*.54,1.40,z+.067,x+side*.36,1.59,z+.067,.053,p.metal);
  }
  g.box(x,1.57,z,1.67,.18,.54,p.edge);
  g.box(x,1.71,z,1.76,.10,.57,p.stone);
  g.beam(x,1.48,z,x,1.28,z,.080,'#8e7450');
  const profile=[[.94,1.03,.72],[1.03,.72,.55],[1.16,.55,.48],[1.29,.48,.33]];
  for(const [y,bottom,top] of profile)g.taper(x,y,z,bottom,top,.13,'#8e6d4a',14);
  g.taper(x,.897,z,1.02,1.04,.069,'#b49056',14);
  g.taper(x,.855,z,.81,.94,.028,'#4b413e',14);
  g.beam(x,.83,z,x,.70,z,.045,'#614a3c');
  g.ball(x,.70,z,.079,.088,.079,'#b08b56');
}

export function makeWorld({kind='village',church='ephesus',id=0,neighbors=[],cleared=false,omen=null,brokenProps=[],layoutSeed,shapeIndex,decorVariant,event,wrath=false,hiddenPassage=null}={}) {
  const village=kind==='village',witness=kind==='antipasTrial';
  const p=witness?antipasPalette:PALETTES[village?'village':church]||PALETTES.ephesus;
  const g=recorder(), random=seedRandom(church+'-'+id+'-'+kind+(layoutSeed===undefined?'':'-'+layoutSeed));
  const combat=witness||['normal','elite','mid','boss'].includes(kind);
  const rolledShape=village?0:Math.floor(random()*chambers.length);
  const shape=village?0:Number.isInteger(shapeIndex)&&shapeIndex>=0&&shapeIndex<chambers.length?shapeIndex:rolledShape;
  const design=!village&&Object.hasOwn(churchDesigns,church)?churchDesigns[church]:null;
  const court=design?churchCourt(design,kind,shape,decorVariant??Math.floor(random()*4)):null;
  const [halfX,halfZ]=court?[court.halfX,court.halfZ]:village?[23.7,18.4]:kind==='boss'?[15.5,12.5]:combat?chambers[shape]:kind==='entry'?[7.4,8.6]:[7.6,6.6];
  const spawn={x:0,z:village?6.6:3.85};
  const approach=village?{x:-5.6,z:14.1}:null;
  const canal=village?{west:14.8,east:17.6,bridgeZ:-4.15,bridgeHalf:1.7}:null;
  const obstacles=[], pits=[], doors=[], objects=[], hazards=[], surfaces=[], folk=[], wrathMarks=[];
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
  // New masonry is installed a mirrored pair at a time. Keep the centre
  // and every approach lane clear even when the current map lacks that door.
  function raiseStructures(){
    const pair=(u,v,w,d,build)=>{
      const x=u*halfX,z=v*halfZ;
      const clear=(cx,cz)=>[-.5,0,.5].every(dx=>[-.5,0,.5].every(dz=>{
        const sx=cx+dx*w,sz=cz+dz*d;
        return Math.abs(sx)>2.0&&Math.abs(sz)>1.50&&canWalk(sx,sz,.46);
      }));
      if(clear(-x,z)&&clear(x,z)){
        build(-x,z,w,d);
        build(x,z,w,d);
      }
    };
    const post=(u,v,h)=>pair(u,v,1.1,1.1,(x,z)=>pillar(x,z,h));
    const bench=(u,v,w,d,h)=>pair(u,v,w,d,(x,z)=>wall(x,z,w,d,h));
    const beds=(u,v)=>pair(u,v,1.63,.80,(x,z,w,d)=>{
      rect(x,z,w,d);
      g.box(x,.16,z,w,.32,d,p.edge);
      g.box(x,.34,z,w-.14,.05,d-.14,'#51453c');
      for(const dx of [-.51,0,.51]){
        g.ball(x+dx,.45,z,.25,.17,.25,'#5c765c');
        g.ball(x+dx,.53,z+.09,.18,.15,.15,'#729276');
      }
    });
    const plinth=(u,v)=>pair(u,v,1.68,1.34,(x,z,w,d)=>{
      rect(x,z,w,d);
      g.box(x,.17,z,w,.34,d,p.shade);
      g.box(x,.37,z,w+.08,.07,d+.08,p.stone);
      g.box(x,.44,z,w*.64,.08,d*.64,p.tile);
    });
    if(kind==='mid'){
      for(const z of [-.63,.58])post(.67,z,2.20);
      return;
    }
    if(kind==='elite'){
      for(const z of [-.53,.54])bench(.32,z,.57,2.00,.72);
      return;
    }
    for(const z of [-.52,.52]){
      switch(shape){
        case 0: post(.30,z,2.24);post(.30,z*1.27,1.87);break;
        case 1: bench(.35,z,2.05,.60,.62);break;
        case 2: bench(.33,z,.53,2.18,.86);post(.40,z*1.16,2.07);break;
        case 3: plinth(.38,z);break;
        case 4: beds(.33,z);break;
        case 5: bench(.30,z,1.82,.45,.52);post(.44,z,1.79);break;
      }
    }
  }

  // The floor's processional axes remain legible underneath the fight.
  function roomInlay(){
    const W=Math.min(halfX*.36,5.55),Z=Math.min(halfZ*.40,5.55);
    function line(x,z,u,v,tint,width=.07){
      const length=Math.hypot(u-x,v-z);
      if(![0,.2,.4,.6,.8,1].every(n=>canWalk(x+(u-x)*n,z+(v-z)*n,.16)))return;
      g.push();g.translate((x+u)/2,.037,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
      g.box(0,0,0,width,.019,length,tint);g.pop();
    }
    const pattern={
      ephesus:'stepped',smyrna:'causeway',pergamum:'chevron',thyatira:'woven',sardis:'rampart',
      philadelphia:'gates',laodicea:'channel',inner:'split',babylon:'stepped',spirit:'diamond'
    }[church];
    for(const side of [-1,1]){
      const x=side*W;
      if(pattern==='causeway'||pattern==='channel'){
        line(side*.78,-Z,side*.78,Z,p.tile,.18);
        line(side*1.04,-Z,side*1.04,Z,p.metal);
        for(const z of [-Z,-Z*.48,Z*.48,Z])line(side*1.04,z,x,z,p.tile,.13);
      }else if(pattern==='chevron'||pattern==='diamond'){
        line(0,-Z,x,0,p.metal,.12);line(x,0,0,Z,p.metal,.12);
        for(const z of [-1,1])line(0,z*Z*.76,x*.75,0,p.tile,.055);
      }else if(pattern==='gates'){
        for(const z of [-Z,-Z*.47,Z*.47,Z]){
          line(side*1.28,z,x,z,p.metal,.13);
          line(side*1.28,z+.19,side*1.28,z-.19,p.tile,.22);
        }
      }else if(pattern==='split'||pattern==='woven'){
        for(const z of [-Z,Z]){
          line(x,z,side*.48,z,p.metal,.10);
          line(x,z,side*.48,0,p.tile,.09);
          line(x,0,side*.48,z,p.tile,.09);
        }
      }else{
        for(const z of [-1,1]){
          line(0,z*Z,side*W*.61,z*Z,p.metal,.115);
          line(side*W*.61,z*Z,side*W*.61,z*Z*.64,p.metal,.115);
          line(side*W*.61,z*Z*.64,x,z*Z*.64,p.metal,.115);
        }
        line(x,-Z*.64,x,Z*.64,p.metal,.115);
        line(x*.86,-Z*.49,x*.86,Z*.49,p.tile,.065);
      }
    }
    const boss=kind==='boss',mid=kind==='mid';
    const A=boss?1.66:mid?1.18:.94,B=boss?.74:.49;
    for(const side of [-1,1]){
      line(side*A,-B,side*A,B,p.metal,.11);
      line(-A,side*B,A,side*B,p.metal,.11);
    }
    g.box(0,.022,0,A*1.85,.012,B*1.84,p.accent);
    g.box(0,.047,0,.13,.012,B*1.22,p.tile);
  }
  function lamp(x,z,reach=6.2){
    if(!canWalk(x,z,.40)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.0))return;
    brazier(g,x,z,p);lightSpots.push({x,z,y:.95,radius:reach,brazier:true});disk(x,z,.34);
  }
  function gate(x,z,dx,dz,target,label,theme=p,sealed=false){
    const door={x,z,dx,dz,target,label,tint:theme.glow,sealed};
    doors.push(door);
    arch(g,x,z,dx,dz,theme,village);
    // The pedestal footprints correspond to the jambs. The middle stays open.
    const r=village?1.47:1.19;
    disk(x+dz*r,z-dx*r,.24);disk(x-dz*r,z+dx*r,.24);
    return door;
  }

  if(village){
    const {west,east,bridgeZ,bridgeHalf}=canal;
    for(const [a,b] of [[-halfX,west],[east,halfX]]){
      g.box((a+b)/2,-.39,0,b-a,.74,halfZ*2,p.edge);
      g.push();g.translate((a+b)/2,0,0);g.scale(b-a,1,halfZ*2);
      g.mesh(meadowPlane.positions,meadowPlane.normals,meadowPlane.indices,p.floor,'earth');
      g.pop();
    }
    const north=bridgeZ-bridgeHalf,south=bridgeZ+bridgeHalf,span=east-west,middle=(west+east)/2;
    for(const [a,b] of [[-halfZ,north],[south,halfZ]])waterHole(middle,(a+b)/2,span,b-a,
      {bed:'#294651',surface:'#426874',foam:'#97c2c5'});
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
    // The southwest lane opens onto the plaza road.
    const approachX=spawn.x-approach.x,approachZ=spawn.z-approach.z;
    const approachLength=Math.hypot(approachX,approachZ),facing=Math.atan2(approachX,approachZ);
    const laneLampX=approach.x+approachX*.22,laneLampZ=approach.z+approachZ*.22;
    g.push();g.translate((approach.x+spawn.x)/2,0,(approach.z+spawn.z)/2);g.rotateY(facing);
    g.box(0,.013,0,2.7,.022,approachLength+3.3,p.tile);
    for(let z=-approachLength/2-1.15;z<approachLength/2-1.6;z+=1.17)g.box(0,.029,z,2.62,.010,.046,p.floor);
    g.pop();
    for(const side of [-1,1])
      lamp(laneLampX+side*Math.cos(facing)*2.05,laneLampZ-side*Math.sin(facing)*2.05);
    seal(g,0,1,p,2.45);
    // Raised northern chapel with alternating shafts and a tiled pediment.
    dwelling(g,0,-10.3,6.4,3.6,3.25,p,'#d2c2a4');
    rect(0,-10.3,6.4,3.6);
    g.box(0,.13,-7.6,6.2,.25,1.65,p.stone);
    for(const x of [-2.5,-.9,.9,2.5])pillar(x,-7.45,2.8);
    chapelPortico(g,p);
    // Shallow foliage is held against the chapel masonry, clear of the path.
    for(const [wall,z,height,scale,color] of [
      [1,-10.97,.23,1,'#49644c'],[1,-11.34,.24,.82,'#657756'],
      [1,-9.77,.17,.62,'#4c6950'],[-1,-9.18,.40,1.05,'#4f6b4a']
    ]){
      g.push();g.translate(wall*3.225,height,z);g.rotateY(wall*PI/2);g.scale(scale,scale*1.32,scale);
      g.mesh(chapelIvy.positions,chapelIvy.normals,chapelIvy.indices,color,'cloth');
      g.pop();
    }
    // The bell loggia sits on the chapel roof, visible above the road to either gate.
    const bx=-1.93,bz=-10.40;
    g.box(bx,4.55,bz,1.55,1.13,1.45,p.tile);
    g.box(bx,5.10,bz,1.76,.16,1.65,p.metal);
    for(const ox of [-.59,.59])for(const oz of [-.54,.54]){
      g.taper(bx+ox,5.59,bz+oz,.142,.113,.95,p.stone,12);
      for(const y of [5.24,5.99])g.box(bx+ox,y,bz+oz,.284,.093,.254,p.tile);
    }
    g.box(bx,5.96,bz,1.43,.105,.119,'#614b39');
    g.beam(bx,5.72,bz,bx,5.94,bz,.04,p.metal);
    for(const [y,w1,w2,h] of [[5.62,.22,.148,.173],[5.459,.335,.22,.145],[5.348,.418,.335,.085]])
      g.taper(bx,y,bz,w1,w2,h,'#ab8249',16);
    g.taper(bx,5.299,bz,.423,.419,.049,'#6c523b',20);
    g.ball(bx,5.19,bz,.057,.093,.057,'#594838');
    g.box(bx,6.052,bz,1.74,.081,1.58,p.shade);
    g.push();g.translate(bx,0,bz);g.rotateY(PI/4);
    g.taper(0,6.125,0,1.10,1.04,.12,'#864d3d',4);
    g.taper(0,6.39,0,1.04,.10,.45,'#a16f55',4);
    g.pop();
    g.taper(bx,6.83,bz,.10,.01,.40,p.metal,6);
    folk.push({role:'villager',appearance:'reader',x:1.43,z:-6.81,angle:.36,modelScale:.95});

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
    const finalSeal=PALETTES.spirit;
    doors.push({x:0,z:southGate,dx:0,dz:1,target:'finale',label:'마지막 문',tint:finalSeal.glow,floorSeal:true});
    seal(g,0,southGate,finalSeal,1.54);
    for(const side of [-1,1]){
      lamp(west-.72,bridgeZ+side*2.12,6.4);
      lamp(east+1.18,bridgeZ+side*2.1,6.5);
      lamp(side*1.98,southGate-1.40);
    }
    for(let q=0;q<7;q++){
      const a=.25+q*(PI-.50)/6,x=Math.cos(a)*1.14,z=southGate+.64*Math.sin(a);
      g.taper(x,.085,z,.086,.064,.023,finalSeal.glow,4);
    }
    for(const s of [-1,1])lamp(s*10.4,-6.34);
    // Forge: bellows, glowing coals, anvil, shade and a rack of tools.
    g.box(-7.6,.32,2.2,2.6,.64,1.5,p.shade);rect(-7.6,2.2,2.6,1.5);
    g.taper(-8.05,.72,2.2,.5,.43,.23,'#824732',7);
    g.taper(-8.05,.89,2.2,.35,.10,.28,'#ffbb56',7);
    g.box(-7.15,.90,2.15,.76,.23,.40,'#43515a');g.taper(-7.2,.67,2.15,.26,.19,.4,'#4e534e',6);
    for(const x of [-9.15,-6.05])g.beam(x,0,2.72,x,2.52,2.72,.085,'#6b5240');
    g.box(-7.58,2.48,2.35,3.45,.14,1.32,'#954e3e');
    function resident(role,x,z,angle,label,service,appearance){
      const person={role,x,z,angle,label,type:'resident',service,appearance};
      folk.push(person);
      objects.push(person);
    }
    resident('elder',.85,3.75,-.45,'길잡이 에스라','guide');
    resident('smith',-7.45,3.55,.55,'대장장이 우리','forge');
    // Flat reading desk keeps the chronicle visible from the central avenue.
    g.box(2.1,.44,-5.85,.95,.88,.77,p.shade);g.box(2.1,.94,-5.85,1.20,.12,.88,p.metal);
    g.box(2.05,1.04,-5.85,.79,.09,.59,'#e0c99f');rect(2.1,-5.85,.9,.75);
    objects.push({x:2.15,z:-4.88,type:'journal',label:'여정 기록'});
    buildVillagePrep(g,{objects,folk,rect});
    const tx=7.15,tz=.45;
    g.taper(tx,.055,tz,1.58,1.58,.11,p.edge,12);g.taper(tx,.12,tz,1.43,1.43,.07,'#aa8e70',12);
    g.beam(tx,.14,tz,tx,2.01,tz,.11,'#74593f');g.beam(tx-.63,1.49,tz,tx+.63,1.49,tz,.13,'#8d7252');
    g.ball(tx,1.96,tz,.25,.30,.25,'#b79360');g.taper(tx,1.22,tz,.33,.4,.80,'#ac8053',8);disk(tx,tz,.30);
    resident('villager',tx-.90,tz+1.24,-.65,'수련지기 하나냐','training','trainer');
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
    folk.push({role:'villager',appearance:'merchant',x:-19.0,z:3.5,angle:1.3},
      {role:'villager',appearance:'traveller',x:-7.8,z:-13.2,angle:.74},
      {role:'villager',appearance:'watchman',x:19.45,z:4.75,angle:-1});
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
      if(witness)buildWitnessRefuge(g,court,{disk,canWalk});
      else if(kind!=='waterworks'&&kind!=='ordeal'){
        districtMotion=buildChurch(design,g,p,court,wrath,{rect,disk,segment,waterHole});
        if(combat&&kind!=='boss')raiseStructures();
      }
    }else if(combat){
      if(shape===0){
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
    if(combat&&!witness){
      roomInlay();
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
        const witnessDoor=witness||neighbor.kind==='antipasTrial';
        const door=gate(dx*(halfX-.67),dz*(halfZ-.67),dx,dz,neighbor.id,neighbor.label||ROOMS[neighbor.kind]||'다음 방',witnessDoor?antipasPalette:p,neighbor.sealed);
        if(witnessDoor)door.antipas=true;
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
    if(church==='pergamum'&&hiddenPassage){
      const {dx,dz}=hiddenPassage;
      if(Math.abs(dx)+Math.abs(dz)===1&&!doors.some(door=>door.dx===dx&&door.dz===dz)){
        const tablet={x:dx*(halfX-.56),z:dz*(halfZ-.56)};
        carveWitnessTablet(g,tablet.x,tablet.z,dx,dz);
        for(const depth of [1.57,1.95,2.30,2.65]){
          const x=dx*(halfX-depth),z=dz*(halfZ-depth);
          if(!canWalk(x,z,.42))continue;
          objects.push({x,z,type:'antipasClue',label:'희미한 석판',tablet,dx,dz});
          break;
        }
      }
    }
    for(const d of doors){
      for(let i=0;i<5;i++){
        const x=d.x-d.dx*(1.9+i*.72),z=d.z-d.dz*(1.9+i*.72);
        if(canWalk(x,z,.78))g.box(x,.041,z,d.dx?.15:1.22,.023,d.dx?1.22:.15,i%2?p.tile:p.metal);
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
    if(kind==='waterworks'){
      buildSluices(g,p);
      rect(0,-2.15,3.72,1.91);
      objects.push({x:0,z:-.53,type:'waterworks',label:'수로 살피기'});
      for(const x of [-3.15,3.15])lamp(x,-2.15,5.1);
    }else if(kind==='ordeal'){
      const x=-2.7,z=-3.55;
      buildOrdealBell(g,x,z,p);
      rect(x,z,1.76,1.28);
      objects.push({x,z:z+1.14,type:'event',mapKind:'ordeal',label:'시험 선택'});
      for(const side of [-1,1]){
        const edge=side*2.76;
        lamp(edge,2.78,4.85);
        for(const distance of [-1.88,1.57]){
          // Broken brass L marks are low-contrast floor ornament, not an attack radius.
          g.box(edge,.031,distance,.094,.024,.84,p.metal);
          g.box(edge-side*.32,.031,distance+Math.sign(distance)*.4,.68,.024,.088,p.metal);
          g.box(edge-side*.21,.036,distance,.12,.02,.12,p.stone);
        }
      }
    }else if(kind==='rest'){
      g.taper(0,.13,-2.2,2.18,2.1,.26,p.shade,10);
      lowTree(g,0,-2.2,3.5,p);disk(0,-2.2,.43);
      const x=1.12,z=-1.46;
      if(canWalk(x,z,.62)){
        pavementPatch(g,x,z,.69,.56,.046,'#494342',10);
        for(let i=0;i<7;i++){
          const a=i*PI*2/7,u=x+.43*Math.sin(a),v=z+.36*Math.cos(a);
          g.taper(u,.102,v,.135,.113,.15,i%2?'#96826d':'#625d59',5);
        }
        g.taper(x,.22,z,.34,.25,.21,'#664c3e',8);
        g.beam(x-.23,.34,z-.17,x+.19,.34,z+.12,.078,'#956042');
        g.beam(x+.18,.39,z-.16,x-.19,.39,z+.17,.065,'#b1764b');
        g.taper(x,.422,z,.18,0,.081,'#fa9b50',6);
        lightSpots.push({x,z,y:.54,radius:4.2});disk(x,z,.40);
        for(let i=0;i<3;i++)g.beam(x+.43+i*.13,.18,z-.42,x+.52+i*.13,.18,z-.76,.084,'#85654a');
      }
      objects.push({x:0,z:-.8,type:'rest',label:'로뎀나무 쉼터'});
    }else if(kind==='shop'||kind==='workshop'){
      const shop=kind==='shop',z=-2.75;
      g.box(0,.52,z,3.20,1.04,1.05,shop?p.shade:p.edge);
      g.box(0,1.09,z,3.42,.17,1.25,p.stone);rect(0,z,3.2,1.05);
      for(const x of [-1.42,1.42])g.beam(x,0,z-.4,x,2.89,z-.4,.10,'#765b45');
      if(shop){
        g.box(0,2.95,z-.13,3.54,.20,1.70,p.accent);
        for(let i=0;i<6;i++)g.box(-1.40+i*.54,2.82,z+.64,.25,.24,.22,p.stone);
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
      folk.push({role:'villager',appearance:shop?'merchant':'artisan',x:0,z:z-1.12,angle:.18,modelScale:.96});
      objects.push({x:0,z:-.88,type:kind,label:shop?'상인과 거래':'브살렐의 공방'});
    }else if(kind==='treasure'){
      pavementPatch(g,0,-2,1.30,1.12,.042,p.stone,26);
      disk(0,-2,.43);
      objects.push({x:0,z:-2,type:'treasure',label:'보물 상자'});
    }else if(kind==='event'){
      const info=encounterDetails(event?.id);
      if (info) {
        const z=event.id==='snare'?-2.45:-2.78;
        const x=event.id==='snare'?[-4.25,4.25,0].find(u=>canWalk(u,z,1)&&canWalk(u,z+.95,.60))??0:0;
        const traveller=event.id==='traveller',snare=event.id==='snare';
        const ash=event.id==='ashAltar',sealedForge=event.id==='sealedForge';
        const cloth=traveller?'#576e7c':snare||ash?'#6f483e':sealedForge?'#64614e':'#695475';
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
          folk.push({role:'villager',appearance:'traveller',x,z:z-.28,angle:.25,event});
          g.taper(x+.64,.24,z+.06,.30,.25,.46,'#715d4b',7);
          g.box(x+.13,.087,z+.45,1.34,.036,.78,'#7c6049');
        }else{
          const lampRoom=event.id==='lamp';
          seal(g,x,z,p,1.34);
          if(lampRoom){lamp(x,z);}
          else if(ash){
            g.taper(x,.19,z,.75,.59,.33,'#614942',9);
            g.taper(x,.48,z,.42,.57,.24,'#6e4e43',9);
            g.taper(x,.60,z,.56,.61,.08,'#b57b5c',9);
            g.taper(x,.67,z,.36,.27,.09,'#332739',9);
            for(const [dx,dz] of [[-.25,-.05],[.14,-.16],[.19,.17]])
              g.taper(x+dx,.74,z+dz,.16,.08,.18,'#a8654d',5);
            lightSpots.push({x,y:.70,z,radius:4.1});disk(x,z,.51);
          }else if(sealedForge){
            g.box(x,.21,z,1.14,.42,.89,'#60574f');
            g.taper(x,.55,z,.44,.29,.40,'#784f53',8);
            g.box(x,.79,z,1.24,.16,.58,'#81796f');
            g.box(x,.90,z,.53,.065,.44,'#d9ac67');
            for(const side of [-1,1])g.beam(x+side*.28,.95,z,x,.46,z+side*.29,.038,'#be9c6a');
            disk(x,z,.54);
          }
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
  if(wrath&&combat){
    const scars=seedRandom(church+'/'+id+'/'+layoutSeed+'/scars');
    for(let i=0;i<14&&wrathMarks.length<6;i++){
      const a=(i+scars()*.55)*2.39996, radius=.30+scars()*.48;
      const x=Math.sin(a)*halfX*radius,z=Math.cos(a)*halfZ*radius;
      if(!canWalk(x,z,.47)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.07)||
        hazards.some(h=>Math.hypot(h.x-x,h.z-z)<h.r+.65)||
        wrathMarks.some(mark=>Math.hypot(mark.x-x,mark.z-z)<2.2))continue;
      const heading=a+scars()*Math.PI,length=1.45+scars()*1.25;
      const direction=[Math.sin(heading),Math.cos(heading)], side=[direction[1],-direction[0]];
      const trail=[[x,z]];
      for(let n=1;n<=5;n++){
        const distance=length*n/5,bend=(scars()-.5)*.64;
        const px=x+direction[0]*distance+side[0]*bend,pz=z+direction[1]*distance+side[1]*bend;
        if(!canWalk(px,pz,.24))break;
        trail.push([px,pz]);
      }
      if(trail.length<2)continue;
      for(let n=1;n<trail.length;n++){
        const [px,pz]=trail[n-1],[qx,qz]=trail[n];
        const width=.10*(1-(n-1)/6),sy=.027+n*.001;
        g.tri([[px-side[0]*width,sy,pz-side[1]*width],[qx,sy,qz],[px+side[0]*width,sy,pz+side[1]*width]],'#2d2034');
        g.tri([[px,sy+.004,pz],[qx,sy+.004,qz],[px+side[0]*width*.24,sy+.004,pz+side[1]*width*.24]],'#77505f');
        if(n%2===1){
          const reach=.22+scars()*.46;
          const end=[px+side[0]*reach,sy,pz+side[1]*reach];
          if(canWalk(end[0],end[2],.15))g.tri([[px,sy,pz],end,[qx,sy,qz]],'#3f2b40');
        }
      }
      wrathMarks.push({x,z,angle:heading});
    }
  }
  const enemySpawns=[];
  for(const [x,z] of [[-3.45,-4.6],[3.45,-4.6],[-6.6,.5],[6.6,-.5],[0,-5.6],[-3.1,5.3],[3.1,5.3],[-7,-5.2],[7,5.2],[-3.8,.45],[3.8,-.45],[0,5.7],[0,-9.1]]){
    if(canWalk(x,z,.59)&&!hazards.some(h=>Math.hypot(h.x-x,h.z-z)<h.r+.50))enemySpawns.push({x,z});
  }

  // Share a goal-oriented flow field between enemies pursuing the same actor.
  const step=.65,cols=Math.floor(halfX*2/step),rows=Math.floor(halfZ*2/step);
  const grid=new Uint8Array(cols*rows);
  const pos=i=>({x:-halfX+(i%cols+.5)*step,z:-halfZ+(Math.floor(i/cols)+.5)*step});
  for(let i=0;i<grid.length;i++){const v=pos(i);grid[i]=canWalk(v.x,v.z,kind==='boss'||witness ? .68 : .45)?1:0;}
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
  const dress=districtProps[church]||districtProps.ephesus;
  const props=[];
  if(!village){
    const cluster=[[-7.7,3.7],[-7.05,4.16],[-7.33,4.87],[6.72,-3.39],[7.42,-3.04],[6.79,5.59],[-2.1,4.96],[-2.67,5.32]];
    let i=0;
    for(const [baseX,baseZ] of cluster){
      const index=i++;
      const x=baseX*(decorVariant&1?-1:1),z=baseZ*(decorVariant&2?-1:1);
      if(!canWalk(x,z,.42)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2.0))continue;
      const crate=index===2||index===5,material=crate?'wood':index%4===0?'oil':'ceramic';
      props.push({id:index,x,z,crate,material,tint:crate?dress.wood:material==='oil'?'#80604b':dress.jar});
    }
  }
  if(['normal','elite','mid','boss'].includes(kind)&&random()<.76){
    const candidates=[
      [-6.12,-1.1],[.13,-3.35],[6.10,-.18],[-3.44,4.91],[3.39,4.86],[-7.20,4.16],[7.41,-4.67],[-3.09,-5.95],[4.2,-5.48]
    ];
    // Puddles share the same footprint for elemental reactions and rendering.
    const available=candidates.map(([x,z])=>[x,z,random()]).sort((a,b)=>a[2]-b[2]);
    for(const [x,z] of available){
      const r=.69+random()*.37;
      if(!canWalk(x,z,r)||doors.some(d=>Math.hypot(d.x-x,d.z-z)<2)||
        props.some(q=>Math.hypot(q.x-x,q.z-z)<r+.55)||hazards.some(h=>Math.hypot(h.x-x,h.z-z)<r+h.r+.2))continue;
      const type=surfaces.length%2===0?'water':'oil';
      const liquid=type==='water'&&['thyatira','babylon'].includes(church)?'wine':type;
      surfaces.push({id:surfaces.length,type,liquid,x,z,r});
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
      if(crate&&dress.round){
        r.taper(x,.20,z,.29,.35,.29,tint,9);r.taper(x,.44,z,.35,.29,.23,tint,9);
        r.taper(x,.56,z,.296,.275,.033,dress.rim,9);
        for(const y of [.155,.419])r.taper(x,y,z,.333,.339,.052,dress.strap,9);
      }else if(crate){
        r.box(x,.29,z,.61,.48,.51,tint);
        for(const s of [-1,1]){
          r.box(x+s*.245,.30,z,.065,.52,.54,dress.strap);
          r.beam(x-.25,.104,z+s*.26,x+.25,.51,z+s*.26,.026,dress.rim);
          r.box(x,.49,z+s*.23,.60,.041,.083,dress.strap);
        }
      }else{
        const form=obj.material==='oil'?'jar':dress.form;
        const clay={amphora:waterAmphora,vat:dyersVat,urn:saltUrn}[form]||clayJar;
        r.push();r.translate(x,0,z);
        r.mesh(clay.positions,clay.normals,clay.indices,tint,'leather');
        if(form==='amphora'){
          for(const side of [-1,1]){
            r.beam(side*.179,.48,0,side*.224,.615,0,.024,dress.rim);
            r.beam(side*.224,.615,0,side*.087,.709,0,.025,dress.rim);
          }
        }else if(obj.material==='oil'){
          r.taper(0,.476,0,.281,.280,.017,'#be9964',20);
        }
        r.pop();
      }
    }
    for(const q of rubble){
      const a=q.age,f=Math.min(.77,a),y=Math.max(.075,.43+q.vy*f-4.05*f*f);
      const x=q.x+q.vx*f,z=q.z+q.vz*f,sz=.087*(1-Math.max(0,a-.9));
      if(r.inView&&!r.inView(x,z,.3,y))continue;
      r.tri([x-sz,y,z-.034,x+sz*.84,y+.052,z+.018,x,y+.032,z+.068],q.color);
    }
  }
  function draw(renderer,t=0,locked=false) {
    g.play(renderer);
    for(const door of doors){
      if(door.floorSeal)continue;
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
  function drawDynamic(renderer,t=0,locked=false,simulationTime=0,reducedMotion=false) {
    drawProps(renderer);
    if(districtMotion)animateChurch(renderer,districtMotion,t,wrath,reducedMotion);
    const tablet=objects.find(o=>o.type==='antipasClue');
    if(tablet&&!locked&&(!renderer.inView||renderer.inView(tablet.x,tablet.z,2))){
      const pulse=reducedMotion ? .5 : .5+.5*Math.sin(t*1.29);
      renderer.ball(tablet.tablet.x-tablet.dx*.24,1.19+pulse*.08,tablet.tablet.z-tablet.dz*.24,.022+.019*pulse,.027,.025,'#c7a8cb');
    }
    if(kind==='waterworks'&&(!renderer.inView||renderer.inView(0,-2.15,2.1,.72))){
      for(const [i,x] of sluiceLanes.entries()){
        const ripple=reducedMotion?.47:(t*.34+i*.31)%1;
        renderer.box(x,.342,-2.65+ripple*1.24,.34-.12*ripple,.012,.019,'#70a3a4');
      }
    }
    if(event?.status==='ready'&&kind==='ordeal'&&!locked&&(!renderer.inView||renderer.inView(-2.7,-3.55,1.5,1.8))){
      renderer.ball(-2.7,1.73,-3.242,.063,.052,.035,'#e5be7e');
    }else if(event?.status==='ready'&&kind!=='ordeal'){
      for(const o of objects.filter(item=>item.type==='event'||item.type==='event-trigger')){
        const radius=o.type==='event-trigger'?o.radius:.39,glow=o.type==='event-trigger'?'#e18052':'#eac08b';
        const angle=t*.85;
        pavementPatch(renderer,o.x,o.z,radius,radius,.056,glow,12);
        pavementPatch(renderer,o.x,o.z,radius*.82,radius*.82,.063,p.edge,12);
        renderer.ball(o.x+radius*Math.sin(angle),.12,o.z+radius*Math.cos(angle),.076,.087,.076,glow);
      }
    }
    for(const h of hazards){
      if(renderer.inView&&!renderer.inView(h.x,h.z,(h.r||1)+1,1))continue;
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
      if(!h.omen||!locked)continue;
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
      brushInWind(renderer,t,reducedMotion);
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
  const waterBasins=pits.filter(pit=>pit.water);
  const dyeVats=(districtMotion||[]).filter(detail=>detail.form==='dye');
  return {kind,church,id,cleared,omen,wrath:Boolean(wrath),wrathMarks,court,layoutSeed,bounds:{halfX,halfZ},canal,props,breakProps,updateProps,get brokenProps(){return [...broken]},get brokenPropCount(){return broken.size},canWalk,isPit,findPath,spawn,approach,enemySpawns,doors,objects,hazards,surfaces,waterBasins,dyeVats,folk,lights:lightSpots,draw,drawDynamic};
}
