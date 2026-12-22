import {pilgrimFace as face,pilgrimWomanFace,pilgrimHair as hair,pilgrimTiedHair,pilgrimHairKnot,pilgrimMantle,mantleGrid,guardianVisor,guardianPlate,pilgrimCuirass,forgedShoulder} from './visual-meshes.js';
import {travelTunic,travelJerkin,travelHarness,travelShoulderWrap,splitLinenPanel,vestBinding,linenHemBorder} from './visual-meshes.js';
import {pilgrimBlade,pilgrimBladeBevel,pilgrimBootUpper,pilgrimBootSole,pilgrimSatchel,
  pilgrimHairRidges,pilgrimTiedHairRidges} from './visual-meshes.js';
import {pilgrimHeads,courierFringe,scholarFringe,scholarBraid,guardianVisorField,guardianPlateField} from './visual-meshes.js';
import {drawWorkshopHead,drawWorkshopOutfit,hasWorkshopHead,workshopSkin} from './wao-character-runtime.js';
import {armorAppearanceFamily as armorKind} from './gear-appearance.js';
import {legendPalette} from './legend-light.js';
import {drawEdenBlade,edenTipOffset} from './blade-model.js';
import {momentGuard} from './hero-moments.js';
import {dressFoes,houndTone,guardTone,seerTone,tone} from './foe-dress.js';
// Closed, smooth-shaded surfaces for the common combat actors. The loft rings
// follow anatomical landmarks so the geometry can deform between joint poses.
const tau = Math.PI * 2;
const clamp = (x, lo=0, hi=1) => Math.min(hi, Math.max(lo, x || 0));
const mix = (a, b, x) => a+(b-a)*x;
const ease = t => { const u=clamp(t); return u*u*(3-2*u); };
const between = (t, from, until) => ease((t-from)/(until-from));

const neutralFlinch={weight:0,side:0,depth:0,rattle:0,sink:0};
export function enemyFlinch(a){
  if(a.reaction)return a.reaction;
  if(a.role==='hero'||a.ally||a.peaceful)return neutralFlinch;
  const contact=clamp(a.hit), recoil=clamp(a.recoil);
  if(!contact&&!recoil)return neutralFlinch;
  const angle=a.angle??0;
  const heading=(a.hitAngle??a.recoilAngle??angle+Math.PI)-angle;
  const force=mix(.54,1,clamp(a.hitWeight??.68));
  const committed=Boolean(a.cast)||clamp(a.windup)>.10||clamp(a.attack)>.15;
  // Keep an active tell legible and ease the posture away as the actor falls.
  const weight=Math.max(contact*(.46+.54*contact),recoil*.55)*force*
    (committed?.60:1)*(a.boss?.65:1)*(1-clamp(a.fall));
  return {weight,side:Math.sin(heading)*weight,depth:Math.cos(heading)*weight,sink:0,
    rattle:Math.sin((1-contact)*Math.PI*2.5)*contact*weight};
}

function node(g, point, fn, x=0, y=0, z=0) {
  g.push();
  g.translate(...point);
  if (z) g.rotateZ(z);
  if (y) g.rotateY(y);
  if (x) g.rotateX(x);
  fn();
  g.pop();
}

function loft(profile, count=12, contour=null) {
  const positions=[], indices=[];
  for (let ring=0;ring<profile.length;ring++) {
    const [y,rx,rz,z=0,x=0]=profile[ring];
    for (let j=0;j<count;j++) {
      const angle=tau*j/count;
      const p=[x+rx*Math.sin(angle),y,z+rz*Math.cos(angle)];
      positions.push(...(contour ? contour(p,angle,ring) : p));
    }
  }
  for (let i=0;i<profile.length-1;i++) for(let j=0;j<count;j++) {
    const a=i*count+j,b=i*count+(j+1)%count;
    indices.push(a,b,a+count,b,b+count,a+count);
  }
  const top=(profile.length-1)*count;
  for (let i=1;i<count-1;i++) indices.push(0,i+1,i,top,top+i,top+i+1);
  const normals=new Float32Array(positions.length);
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    const u=positions[b]-positions[a],v=positions[b+1]-positions[a+1],w=positions[b+2]-positions[a+2];
    const x=positions[c]-positions[a],y=positions[c+1]-positions[a+1],z=positions[c+2]-positions[a+2];
    const normal=[v*z-w*y,w*x-u*z,u*y-v*x];
    for(let n=0;n<3;n++)for(const k of [a,b,c])normals[k+n]+=normal[n];
  }
  for (let i=0;i<normals.length;i+=3) {
    const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
    for(let j=0;j<3;j++) normals[i+j]/=length;
  }
  return {positions:new Float32Array(positions),normals,indices:new Uint16Array(indices)};
}

const sphere=loft([
  [-1,.008,.008],[-.866,.5,.5],[-.50,.866,.866],[0,1,1],[.50,.866,.866],[.866,.5,.5],[1,.008,.008]
],12);
function draw(g, shape, color, x=0,y=0,z=0,sx=1,sy=1,sz=1,material=shape.material) {
  const moved=x||y||z, scaled=sx!==1||sy!==1||sz!==1;
  if(!moved&&!scaled){
    g.mesh(shape.positions,shape.normals,shape.indices,color,material);
    return;
  }
  g.push();
  if(moved)g.translate(x,y,z);
  if(scaled)g.scale(sx,sy,sz);
  g.mesh(shape.positions,shape.normals,shape.indices,color,material);
  g.pop();
}

// Each limb starts as one sewn surface. Adjacent joints share vertex weights
// so the elbow and knee compress and stretch through a pose without seams.
function skin(profile, sides, joint, band, contour) {
  const base=loft(profile,sides,contour);
  const positions=new Float32Array(base.positions.length);
  const normals=new Float32Array(base.normals.length);
  const weights=new Float32Array(base.positions.length/3);
  for(let i=0;i<weights.length;i++)weights[i]=between(joint-base.positions[i*3+1],-band,band);
  return {...base,positions,normals,weights,source:base.positions,restNormals:base.normals};
}
function bendSkin(g,mesh,color,joint,angle,lowerShift=.0,lowerX=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  const {positions,normals,weights,source,restNormals,indices}=mesh;
  for(let n=0,i=0;i<source.length;n++,i+=3){
    const w=weights[n],y=source[i+1]-joint,z=source[i+2];
    positions[i]=source[i]+w*lowerX;
    positions[i+1]=joint+mix(y,c*y-s*z,w);
    positions[i+2]=mix(z,s*y+c*z+lowerShift,w);
    normals[i]=restNormals[i];
    normals[i+1]=mix(restNormals[i+1],c*restNormals[i+1]-s*restNormals[i+2],w);
    normals[i+2]=mix(restNormals[i+2],s*restNormals[i+1]+c*restNormals[i+2],w);
  }
  g.mesh(positions,normals,indices,color,'cloth',source);
}
// The cuff bunches above the elbow. A softer, continuous shoulder cap leaves
// room for the breastplate and the swinging upper arm to overlap naturally.
const sleeveProfile=[
  [-.266,.069,.071,.009],[-.254,.079,.080,.009],[-.236,.081,.083,.006],
  [-.212,.092,.094,.002],[-.182,.086,.090,.002],[-.127,.102,.104,.005],
  [-.065,.110,.108,.001],[-.009,.106,.101,-.003],[.033,.084,.079,-.005],[.061,.039,.040]
];
function sleeveFold(p,a,i){
  const gathered=Math.sin(Math.PI*i/9)**2;
  const crease=gathered*(.006*Math.sin(4*a+i*.36)+.003*Math.sin(6*a-i*.24));
  p[0]+=crease*Math.sin(a);
  p[1]+=.013*gathered*Math.sin(a+.25*i);
  p[2]+=crease*Math.cos(a);
  return p;
}
const sleeveSkin=skin(sleeveProfile,18,-.226,.071,sleeveFold);
const pilgrimSleeve=skin(sleeveProfile.map(([y,x,z,front])=>[y,x*.88,z*.93,front]),18,-.226,.071,sleeveFold);
const trouserSkins=new Map();
function trousers(upper,lower){
  const up=Math.max(.19,Math.round(upper*16)/16),down=Math.max(.16,Math.round(lower*16)/16);
  const key=up+' '+down;
  if(trouserSkins.has(key))return trouserSkins.get(key);
  const joint=-up;
  const mesh=skin([
    [joint-down*.78,.066,.069,-.003],[joint-down*.64,.071,.077,-.005],
    [joint-down*.42,.088,.094,-.008],[joint-down*.19,.083,.087,.001],
    [joint-.019,.088,.098,.013],[joint+.028,.084,.094,.011],
    [joint+up*.28,.097,.107,.009],[-up*.39,.118,.123,.006],[-up*.13,.122,.121,-.002],
    [.012,.108,.105],[.046,.068,.072]
  ],16,joint,.087,(p,a,i)=>{
    // Keep the kneecap smooth. Most of the folds collect behind the bend.
    const front=Math.cos(a),fold=i===4||i===5?(1-front)*.5:1;
    const pleat=fold*(.004*Math.cos(4*a+i*.38)+.002*Math.sin(6*a-i*.16));
    p[0]+=pleat*Math.sin(a);p[2]+=pleat*front;
    if(i>=3&&i<=6)p[1]+=fold*.012*Math.sin(a+i*.73);
    return p;
  });
  mesh.joint=joint;
  trouserSkins.set(key,mesh);
  return mesh;
}

const waist=loft([[-.040,.209,.161],[-.030,.222,.174],[.034,.214,.171],[.061,.204,.157]],16);
const topSleeve=loft([[-1,.78,.82],[-.82,1.04,.98],[-.43,1.03,1],[-.10,.83,.87],[.08,.54,.63]],10);
const lowerSleeve=loft([[-1,.62,.66],[-.88,.67,.73],[-.42,.93,1],[.02,.83,.84]],10);
const forearm=loft([[-.221,.036,.039,.010],[-.199,.045,.043,.008],[-.150,.053,.059,.006],
  [-.096,.066,.072,.004],[-.060,.067,.071],[-.021,.056,.056,-.006],[.008,.036,.041,-.004]],18);
const handShape=loft([[-.106,.036,.043,.018],[-.066,.066,.050,.012],[-.010,.067,.054],[.040,.049,.043],[.057,.036,.034]],10);
const palm=loft([[-.071,.031,.023,.012],[-.050,.049,.032,.008],[-.014,.045,.036],[.016,.036,.032],[.034,.030,.029]],16);
// Fitted ankle, arched instep and a higher tongue. The shaft is sculpted
// separately from the moving foot to leave the heel's contact patch intact.
function bootCut(p,a,i){
  const toe=Math.cos(a);
  if(i===1||i===2)p[1]+=.011*toe;
  if(i>4)p[1]+=Math.min(i-4,2)*(.011*toe+.008*Math.max(0,toe)**4);
  return p;
}
const longBoot=loft([[-.124,.064,.073,.009],[-.085,.081,.091,.012],[-.022,.076,.077,-.001],
  [.065,.089,.093,-.003],[.156,.101,.104,-.007],[.225,.100,.105,.002],[.264,.094,.095,.006]],16,bootCut);
const courierBoot=loft([[-.112,.065,.074,.005],[-.074,.081,.090,.007],[-.018,.075,.075,-.004],
  [.096,.092,.094,-.004],[.185,.100,.105,-.007],[.236,.111,.108,.007],[.251,.104,.098,.009]],16,bootCut);
const scholarBoot=loft([[-.104,.063,.070,.003],[-.067,.082,.090,.009],[-.021,.074,.075,.002],
  [.040,.083,.084,-.004],[.086,.095,.094,.001],[.105,.091,.088,.004]],16,bootCut);
const dressStocking=loft([[.04,.066,.070],[.091,.061,.063],[.176,.062,.064],
  [.251,.056,.056],[.281,.034,.039]],12);
const wovenGaiter=loft([[.066,.096,.090,.004],[.096,.105,.098,.008],[.142,.113,.104,.006],
  [.200,.119,.114,.007],[.221,.111,.106,.008]],16,
  (p,a,i)=>[p[0],p[1]+(i/4)*.018*Math.cos(a),p[2]]);
const footShape=loft([[-.086,.045,.080,.044],[-.061,.092,.152,.050],[-.013,.095,.159,.047],[.042,.082,.133,.025],[.088,.065,.073,.002]],18);
const bevel=loft([[-.10,.60,.60],[-.066,.89,.87],[-.018,1,.98],[.020,1,1],[.064,.87,.86],[.105,.56,.58]],12);
const mantle=loft([[-.073,.81,.74],[-.039,1,.97],[.030,1,1],[.102,.79,.82],[.149,.40,.43],[.170,.01,.01]],12);
const pouch=loft([[-.11,.051,.037],[-.080,.075,.060],[.033,.081,.063],[.085,.059,.051],[.105,.048,.036]],10);
const neck=loft([[-.015,.089,.085],[.051,.083,.079],[.122,.088,.081],[.143,.104,.093]],10);
const pilgrimNeck=loft([[-.017,.077,.072,-.010],[.023,.070,.064,-.016],[.067,.057,.057,-.023],[.108,.046,.045,-.013],[.119,.036,.034,-.008]],20);
const lock=loft([[-.067,.014,.012,.013],[-.016,.049,.036,.022],[.044,.063,.040,.008],[.093,.047,.043,-.016],[.115,.012,.014,-.018]],8);
const crestLock=loft([
  [-.074,.002,.004,.042],[-.048,.025,.015,.041],[-.001,.047,.031,.030],
  [.053,.062,.046,.009],[.089,.051,.041,-.035],[.110,.022,.021,-.066],[.112,.002,.004,-.087]
],12,(p,a,i)=>{
  p[0]+=.043*Math.sin(i*.49);p[2]+=.008*Math.cos(a*2+i*.7);
  return p;
});
const ear=loft([[-.049,.013,.011,.008],[-.025,.026,.015,.003],[.011,.030,.019],
  [.035,.023,.017,-.005],[.056,.010,.008,-.009]],10);
const brow=loft([[-.042,.004,.004],[-.024,.013,.011],[.003,.016,.012],[.030,.010,.008],[.045,.003,.004]],8,
  (p,a)=>[p[0],p[1],p[2]+.01*Math.sin(p[1]*40)]);
const seam=loft([[-.48,.022,.009,.018],[-.34,.020,.009,.028],[-.13,.021,.009,.035],[.04,.027,.011,.021]],8);
const irisLens=loft([[-.017,.006,.001],[-.012,.013,.004],[.001,.017,.009],
  [.012,.012,.005],[.016,.005,.001]],10);
const scarfKnot=loft([[-.058,.021,.019],[-.043,.047,.031],[-.018,.062,.029],
  [.009,.055,.035],[.037,.042,.023],[.060,.016,.015]],12,
  (p,a,i)=>[p[0]+.019*Math.sin(i*.60),p[1],p[2]+.008*Math.sin(a*3+i)]);
const collarFold=loft([[-.046,.018,.008],[-.011,.035,.012],[.037,.041,.016],
  [.092,.037,.023],[.129,.032,.016],[.154,.014,.010]],10,
  (p,a,i)=>[p[0]+.019*Math.sin(i*.61),p[1],p[2]+.018*Math.sin(i*.75)]);



const colors = {
  hero: {coat:'#265d66',pants:'#222e45',sleeve:'#467178',gold:'#aa8056',goldLight:'#edc997',hide:'#343144',wrapping:'#b0aba4',metal:'#7facae',dark:'#142939',mantle:'#956747',scarf:'#9e463f',edge:'#ecbd7d',cloth:'#dfc9a8',inner:'#806558',skin:'#c88565',skinLight:'#db9d76',hair:'#202738',hairLight:'#363e50',iris:'#21484e'},
  shadow: {coat:'#4f4d66',pants:'#353344',sleeve:'#807b94',gold:'#9d889b',goldLight:'#d2b2c5',hide:'#483e4d',wrapping:'#ada4b4',metal:'#9a8ba0',dark:'#362f42',mantle:'#80728a',scarf:'#9a627e',edge:'#c8a0b8',cloth:'#8c7d91',inner:'#55485f',skin:'#a48791',skinLight:'#c9a1ad',hair:'#332c3d',hairLight:'#514356',iris:'#d4a6c7'},
  oracle: {coat:'#6d5076',pants:'#40334e',sleeve:'#8e6d99',gold:'#bea183',goldLight:'#eac7b4',hide:'#594551',wrapping:'#a396a5',metal:'#9b87a2',dark:'#382d46',mantle:'#9981a2',scarf:'#83657b',edge:'#e8af9b',cloth:'#956683',inner:'#524059',skin:'#98768d',skinLight:'#d6a2ad',hair:'#3a2a45',hairLight:'#625073',iris:'#ffcba2'}
};
const leaderStyles = {
  nicolas: {
    body:[1.14,1.14,1.14], shoulders:.94, cape:[.91,.88],
    colors:{coat:'#c4b194',sleeve:'#ddd0ad',pants:'#3b3542',dark:'#483344',metal:'#997650',
      mantle:'#713649',cloth:'#81394e',scarf:'#a7585e',inner:'#5e3344',hair:'#3b2b34',hairLight:'#584048',
      skin:'#ac765a',skinLight:'#d09674',iris:'#71503b'}
  },
  balak: {
    body:[1.24,1.24,1.24], shoulders:1.13, cape:[1.14,.82],
    colors:{coat:'#711f29',sleeve:'#8c4650',pants:'#3f343c',dark:'#352b35',metal:'#95734d',
      gold:'#ba9760',goldLight:'#ddba78',mantle:'#663340',cloth:'#a65554',scarf:'#a6504b',inner:'#64363e',
      hair:'#33282d',hairLight:'#523939',skin:'#926148',skinLight:'#b88766',iris:'#634b39',greave:'#8b704f'}
  },
  balaam: {
    body:[1.14,1.14,1.14], shoulders:.89, cape:[1.01,1.14],
    colors:{coat:'#4a6864',sleeve:'#799185',pants:'#373d43',dark:'#35444a',metal:'#a08457',
      gold:'#a98855',goldLight:'#dec39a',mantle:'#576963',cloth:'#a09476',scarf:'#6e8072',inner:'#536964',
      hair:'#654940',hairLight:'#8b6755',skin:'#a67153',skinLight:'#c79772',iris:'#6d6444'}
  },
  old_self: {body:[1,1,1],shoulders:.98,cape:[.98,.93],colors:colors.shadow},
  seer: {body:[1,1,1],shoulders:.92,cape:[1.10,1.13],colors:colors.oracle}
};
const seerCaptainStyles={
  elymas:{head:'astrologer',body:[.98,1.07,1],shoulders:1.04,cape:[1.13,1.15],apron:[1.05,1.07],
    colors:{coat:'#50435f',sleeve:'#8e7c9d',mantle:'#4c455e',scarf:'#8685a0',hair:'#55404d',hairLight:'#7b596a',
      pants:'#3d374a',skin:'#967360',skinLight:'#bd9379',gold:'#8f8278',goldLight:'#c9bec2'}},
  cinder_keeper:{head:'cowl',body:[1,1.02,1],shoulders:1.07,cape:[.91,.88],apron:[.73,.83],
    colors:{coat:'#725043',sleeve:'#a97d60',mantle:'#674237',scarf:'#98624c',hair:'#492e2a',pants:'#483940'}},
  spring_archer:{head:'tie',body:[.94,1,1],shoulders:.86,cape:[.80,.59],apron:[.58,.72],
    colors:{coat:'#4e6c57',sleeve:'#879478',mantle:'#506954',scarf:'#9b9563',hair:'#453630',hairLight:'#654c39',pants:'#3d4d45'}},
  bell_keeper:{head:'cap',body:[1.03,.98,1],shoulders:1.04,cape:[1.14,.72],apron:[1.04,.75],
    colors:{coat:'#71684c',sleeve:'#a69768',mantle:'#5b5345',scarf:'#938355',hair:'#53443c',hairLight:'#6a5549',pants:'#51453e'}},
  steam_oracle:{head:'hood',body:[.95,1.03,.97],shoulders:.89,cape:[.98,1.20],apron:[.82,1.03],
    colors:{coat:'#4e7384',sleeve:'#94beba',mantle:'#4d6b74',scarf:'#6c9292',hair:'#4a535f',pants:'#3d4b59'}},
  mirror_echo:{head:'fillet',body:[.95,1.02,.97],shoulders:.94,cape:[.99,.96],apron:[.86,.90],
    colors:{coat:'#6c7790',sleeve:'#a3adc3',mantle:'#525d78',scarf:'#9395b0',hair:'#4a536d',hairLight:'#78839b',pants:'#45495e'}}
};
const seerChurchColors={
  ephesus:{coat:'#654d67',sleeve:'#a08296',mantle:'#654456',scarf:'#8e6370',cloth:'#a37577'},
  smyrna:{coat:'#51576e',sleeve:'#7e899f',mantle:'#4b5268',scarf:'#7a788f',cloth:'#777d92'},
  pergamum:{coat:'#4d6b61',sleeve:'#729080',mantle:'#516963',scarf:'#609184',cloth:'#78957b'},
  thyatira:{coat:'#76534e',sleeve:'#a58171',mantle:'#704c4d',scarf:'#87645f',cloth:'#9a7163'},
  sardis:{coat:'#66614d',sleeve:'#9a9172',mantle:'#6c6551',scarf:'#888163',cloth:'#978b65'},
  philadelphia:{coat:'#445e67',sleeve:'#788c91',mantle:'#495e6a',scarf:'#6a828a',cloth:'#839da2'},
  laodicea:{coat:'#566770',sleeve:'#779296',mantle:'#54626a',scarf:'#6b8786',cloth:'#819693'},
  inner:{coat:'#596078',sleeve:'#8994a7',mantle:'#60647c',scarf:'#81859d',cloth:'#8f95af'},
  babylon:{coat:'#715157',sleeve:'#ad7e78',mantle:'#724d56',scarf:'#8c6068',cloth:'#a37370'},
  spirit:{coat:'#564e6c',sleeve:'#827698',mantle:'#524967',scarf:'#78678f',cloth:'#817395'}
};
const seerChurchStyles=dressFoes(seerChurchColors,(colors,church)=>
  ({...leaderStyles.seer,colors:seerTone({...leaderStyles.seer.colors,...colors},church)}));
const leaderStyle=a=>seerCaptainStyles[a.fieldRole]||(a.role==='seer'&&seerChurchStyles[a.church])||leaderStyles[a.role];

// Each region's armor preserves its family palette and the rarity of its metal.
const rarityMetal={common:['#8f6c48','#c49c6c'],rare:['#9fb0bb','#e6eef2'],epic:['#8193e0','#d6deff'],
  legend:['#e0ad52','#fff0bd'],set:['#efcd78','#fffbea'],transcend:['#a8343f','#ffc2b4'],origin:['#e8f6ff','#a6f6ff']};
const ochreTravel={
  coat:'#f4dfac',sleeve:'#dec997',pants:'#334663',hide:'#603d36',belt:'#65414a',wrapping:'#e0ba78',
  gold:'#b7814c',goldLight:'#f7c676',metal:'#769f9f',dark:'#6786a7',mantle:'#254566',scarf:'#b95536',
  edge:'#f2bf6c',cloth:'#396d96',inner:'#769b9d',overcoat:'#b77542',binding:'#ecc077',harness:'#613b37'
};
const lagoonTravel={
  ...ochreTravel,coat:'#f4e5c4',sleeve:'#e7d9b4',pants:'#283a59',hide:'#54394a',belt:'#704452',
  wrapping:'#d9a961',dark:'#659ba9',mantle:'#215577',scarf:'#bb6541',edge:'#f3c35a',
  cloth:'#278e9f',inner:'#5aa8b4',overcoat:'#24889a',binding:'#f3b85d',harness:'#493747'
};
const garb={
  watchman:{coat:'#4c3d39',sleeve:'#675045',pants:'#282a34',dark:'#282329',scarf:'#aa5546',cloth:'#bda07c',mantle:'#735140',inner:'#9e704e'},
  scout:{coat:'#3f5f43',sleeve:'#56785a',pants:'#2e3326',dark:'#1f2a1e',scarf:'#b0743c',cloth:'#9fae86',mantle:'#6c5034',inner:'#6d5a3e'},
  cantor:{coat:'#5a4a86',sleeve:'#d9cfe9',pants:'#2d2a40',dark:'#2a2340',scarf:'#aaa0d1',cloth:'#f1ead8',mantle:'#6c5a8a',inner:'#8a76a6'},
  warder:{coat:'#343b66',sleeve:'#495988',pants:'#252948',dark:'#202437',scarf:'#b3bfd4',cloth:'#8b9bc5',mantle:'#384b7f',inner:'#596593'},
  kindler:{coat:'#703a2d',sleeve:'#834635',pants:'#342c30',dark:'#282329',scarf:'#cf8e40',cloth:'#d8b46e',mantle:'#843b34',inner:'#bb7955'},
  wayfarer:{coat:'#c5b68f',sleeve:'#b5baa0',pants:'#273b3b',dark:'#1d3131',scarf:'#ccab72',cloth:'#abcdb5',mantle:'#4d786a',inner:'#5d6952'},
  set:{coat:'#ece5cf',sleeve:'#d8cfb8',pants:'#4a4458',dark:'#5a5040',scarf:'#d9a441',cloth:'#fff6dc',mantle:'#c9a25a',inner:'#b8a27a'}
};
const bootLeather={watchman:'#50403a',scout:'#6b4a30',cantor:'#5d4b7a',warder:'#303952',kindler:'#6f3d32',wayfarer:'#767458',set:'#e8dcc0'};
const beltLeather={watchman:'#614832',scout:'#6b4a30',cantor:'#595080',warder:'#414c73',kindler:'#793f31',wayfarer:'#8f8367',set:'#d9a441'};
const familySigils={watchman:'#d8a06c',scout:'#a8d78a',cantor:'#c7b4ed',warder:'#9ebeef',kindler:'#f9a95d',wayfarer:'#79ceb9',set:'#fff0b7'};
const prestige={common:0,rare:1,epic:2,legend:3,set:3,transcend:3,origin:3};
const gearKind=piece=>piece?(piece.rar==='set'?'set':Object.hasOwn(garb,piece.family)?piece.family:'watchman'):null;
const distinctArmors={
  pilgrimCoat:{kind:'wayfarer',coat:'#217774',sleeve:'#28575f',pants:'#26394c',cloth:'#32887c',mantle:'#367a72',inner:'#7b7546',scarf:'#d0a450'},
  reedMail:{kind:'scout',coat:'#596144',sleeve:'#8c7958',pants:'#3b4330',cloth:'#566a42',mantle:'#494b31',inner:'#816944',scarf:'#b78b56'}
};
const metalOf=piece=>piece?.metal&&piece?.trim?[piece.metal,piece.trim]:rarityMetal[piece?.rar]||rarityMetal.common;
const accentOf=piece=>piece?.accent||familySigils[gearKind(piece)];
const gradeOf=piece=>piece?.grade??prestige[piece?.rar]??0;
const adornment=piece=>piece?.level>=5?2:piece?.level>=1?1:0;

// Low relief marks use one static mesh per design so a full kit stays inexpensive
// to render while moving. The raised center of each stroke catches the metal light.
function gearRelief(paths){
  const positions=[],normals=[],indices=[];
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i];
    const span=Math.hypot(bx-ax,by-ay),dx=(bx-ax)/span,dy=(by-ay)/span;
    const nx=-dy,ny=dx,base=positions.length/3;
    for(const [x,y] of [[ax-.03*dx,ay-.03*dy],[bx+.03*dx,by+.03*dy]]){
      for(const side of [-1,0,1]){
        positions.push(x+side*nx*.085,y+side*ny*.085,side===0?.085:0);
        normals.push(.36*side*nx,.36*side*ny,side===0?1:.93295);
      }
    }
    indices.push(base,base+3,base+4,base,base+4,base+1,
      base+1,base+4,base+5,base+1,base+5,base+2);
  }
  return {positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint16Array(indices)};
}

const brandSeals={
  mantle:gearRelief([[[-.77,-.75],[-.60,.49],[0,.81],[.60,.49],[.77,-.75],[.32,-.55],[0,-.77],[-.35,-.57],[-.77,-.75]],
    [[-.23,.50],[0,.24],[.25,.50]],[[0,.24],[0,-.47]]]),
  jaw:gearRelief([[[-.80,-.35],[-.53,-.67],[.16,-.56],[.58,-.27],[.76,.58]],
    [[-.38,-.61],[-.31,-.14]],[[.01,-.57],[.14,-.01]],[[.36,-.43],[.43,.18]]]),
  flint:gearRelief([[[-.81,-.76],[-.07,-.55],[.70,.76],[.15,.50],[-.81,-.76]],
    [[-.50,-.46],[.45,.50]]]),
  brazier:gearRelief([[[-.74,.05],[.74,.05],[.43,-.40],[-.43,-.40],[-.74,.05]],
    [[-.34,.28],[-.17,.67],[.05,.44],[.22,.79],[.40,.30]],[[0,-.40],[0,-.73]],[[-.50,-.73],[.50,-.73]]]),
  psalm:gearRelief([[[-.62,.73],[-.62,.34],[-.47,-.26],[0,-.64],[.47,-.26],[.62,.34],[.62,.73]],
    [[-.62,.52],[.62,.52]],[[-.27,.52],[-.27,-.34]],[[0,.52],[0,-.59]],[[.27,.52],[.27,-.34]]]),
  hail:gearRelief([[[-.67,-.76],[.50,.56]],[[-.18,.49],[.78,.49]],[[.30,.12],[.30,.89]],
    [[.01,.21],[.61,.76]],[[.03,.73],[.60,.19]]]),
  star:gearRelief([[[0,.89],[.22,.24],[.81,0],[.22,-.24],[0,-.89],[-.22,-.24],[-.81,0],[-.22,.24],[0,.89]]]),
  watch:gearRelief([[[-.83,.63],[-.67,-.43],[.67,-.43],[.83,.63],[.40,.16],[0,.69],[-.40,.16],[-.83,.63]],
    [[-.62,-.74],[.62,-.74]]]),
  reed:gearRelief([[[0,-.84],[0,.84]],[[-.48,-.59],[.29,-.59]],[[-.24,-.22],[.54,-.22]],
    [[-.48,.15],[.29,.15]],[[-.24,.52],[.54,.52]]]),
  kiln:gearRelief([[[-.58,-.74],[.32,.42]],[[.12,.70],[.50,.85],[.73,.62],[.48,.25],[.12,.70]],
    [[-.61,-.24],[-.24,-.51]]]),
  spirit:gearRelief(Array.from({length:7},(_,i)=>{
    const a=i*tau/7,x=.61*Math.sin(a),y=.61*Math.cos(a);
    return [[x-.11,y],[x,y+.13],[x+.11,y],[x,y-.13],[x-.11,y]];
  })),
  balm:gearRelief([[[-.21,.72],[.21,.72],[.21,.37],[.59,.07],[.52,-.63],[-.52,-.63],
    [-.59,.07],[-.21,.37],[-.21,.72]],[[-.37,.10],[.37,.10]],[[-.14,-.22],[.14,-.22]]])
};
const familySeals={
  watchman:gearRelief([[[-.59,-.68],[-.59,.09],[0,.66],[.59,.09],[.59,-.68]],
    [[-.61,-.25],[.61,-.25]],[[0,.08],[0,-.65]]]),
  scout:gearRelief([[[0,-.80],[0,.81]],[[-.60,.19],[0,.81],[.60,.19]],
    [[-.39,-.25],[0,-.52],[.39,-.25]]]),
  cantor:gearRelief([[[-.58,.27],[-.17,.69],[.28,.52],[.61,.20]],[[.61,.19],[.51,-.22],[0,-.66],[-.52,-.22]],
    [[-.22,.27],[-.22,-.34]],[[0,.24],[0,-.53]],[[.24,.18],[.24,-.35]]]),
  warder:gearRelief([[[0,.73],[.73,.27],[.49,-.41],[0,-.76],[-.49,-.41],[-.73,.27],[0,.73]],
    [[-.36,.11],[.36,.11]],[[0,.49],[0,-.39]]]),
  kindler:gearRelief([[[0,.83],[.37,.31],[.58,-.17],[.28,-.65],[-.32,-.65],[-.58,-.21],[-.28,.30],[0,.83]],
    [[-.17,-.57],[.13,-.28],[.05,.24]]]),
  wayfarer:gearRelief([[[-.70,-.63],[-.28,-.63],[.29,-.34],[.47,-.07],[.20,.23],[-.18,.23],[-.42,.50],[-.20,.72],[.56,.72]]]),
  set:brandSeals.star
};
const masterworkSeal=gearRelief(Array.from({length:3},(_,i)=>{
  const x=(i-1)*.46;
  return [[x-.11,0],[x,.19],[x+.11,0],[x,-.19],[x-.11,0]];
}));

// Open, faceted jewelry: the rim has real thickness and a visible center.
function filigreeRing(sides,inner=.76){
  const positions=[],normals=[],indices=[];
  for(const [radius,z] of [[inner,-.10],[1,-.10],[1,.10],[inner,.10]]){
    for(let i=0;i<sides;i++){
      const angle=tau*i/sides;
      positions.push(Math.sin(angle)*radius,Math.cos(angle)*radius,z);
      normals.push(Math.sin(angle)*(radius===1?1:-1)*.61,Math.cos(angle)*(radius===1?1:-1)*.61,z>0?.79:-.79);
    }
  }
  for(let j=0;j<4;j++)for(let i=0;i<sides;i++){
    const a=j*sides+i,b=j*sides+(i+1)%sides,c=((j+1)%4)*sides+i,d=((j+1)%4)*sides+(i+1)%sides;
    indices.push(a,b,c,b,d,c);
  }
  return {positions:Float32Array.from(positions),normals:Float32Array.from(normals),indices:Uint16Array.from(indices)};
}
const filigreeFrames=[filigreeRing(4),filigreeRing(6),filigreeRing(10),filigreeRing(12,.85)];
function gearMark(g,p,piece,x,y,z,size){
  if(!piece)return;
  const family=gearKind(piece),inscription=piece.legend||piece.imprint;
  const seal=(Object.hasOwn(brandSeals,inscription)?brandSeals[inscription]:null)||
    (p.gearPairs?.[family]>=2?familySeals[family]:null);
  const [,light]=metalOf(piece);
  if(seal)draw(g,seal,light,x,y,z,size,size,size,'metal');
  if(piece.rar==='legend'||piece.rar==='transcend'||piece.rar==='origin'||piece.rar==='epic'){
    const grand=piece.rar!=='epic',accent=accentOf(piece),id=piece.unique||piece.legend||piece.trophy||family;
    let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;
    const scale=size*(grand?1.05:.78),n=grand?3+hash%3:2;
    draw(g,filigreeFrames[hash%4],light,x,y,z+.009,scale*1.32,scale*1.52,scale*.64,'metal');
    if(grand)draw(g,filigreeFrames[(hash+1)%4],metalOf(piece)[0],x,y,z+.005,scale*1.63,scale*1.77,scale*.68,'metal');
    // Faceted relief with restrained self-lit accents, no additional sprite pass.
    for(let i=0;i<n;i++){
      const angle=(i/n)*tau+hash%5*.31;
      draw(g,wandGem,light,x+Math.sin(angle)*scale*.88,y+Math.cos(angle)*scale*.88,z+.009,scale*7,scale*7,scale*4,'metal');
    }
    draw(g,wandGem,accent,x,y,z+.014,scale*12,scale*13,scale*5,grand?'jewel':'metal');
  }
  if(piece.greater)draw(g,masterworkSeal,'#ffe5a4',x,y-(seal?size*.97:0),z+.002,size,size,size,'metal');
}

const honorDyes={
  tide:{cloth:'#146ca3',mantle:'#184878',scarf:'#37b4b0',edge:'#ceffff'},
  dawn:{cloth:'#4e337f',mantle:'#382655',scarf:'#a94c82',edge:'#ffce6d'}
};
function heroPalette(a){
  const look=a.look||{},p={...colors.hero,...(a.gender==='female'?lagoonTravel:ochreTravel)};
  const armor=armorKind(look.armor),boots=gearKind(look.boots),belt=gearKind(look.belt);
  const gearPairs={};
  for(const piece of Object.values(look))if(piece){
    const family=gearKind(piece);
    gearPairs[family]=(gearPairs[family]||0)+1;
  }
  p.gearPairs=gearPairs;
  if(!armor){
    const linen=a.gender==='female'?'#dcc099':'#d3b184';
    Object.assign(p,{coat:linen,sleeve:linen,pants:'#3f4948',wrapping:'#b79570'});
  }
  if(!boots)p.travelBoot=a.gender==='female'?'wrap':'tall';
  if(armor){
    const [metal,light]=metalOf(look.armor);
    Object.assign(p,garb[armor],{gold:metal,goldLight:light,edge:light,metal:armor==='scout'?'#6e5238':metal,binding:null});
    if(Object.hasOwn(distinctArmors,look.armor.unique))Object.assign(p,distinctArmors[look.armor.unique]);
    if(look.armor.trophy==='balak'||look.armor.legend==='mantle')Object.assign(p,{
      coat:'#874968',sleeve:'#a76181',cloth:'#a6698e',scarf:'#77486f',mantle:'#72415d',inner:'#ce9696'
    });
    if(look.armor.trophy==='ten_kings')Object.assign(p,{coat:'#51423c',sleeve:'#975346',mantle:'#743f36',metal});
  }
  if(boots){
    p.boot=boots;p.bootPiece=look.boots;p.bootTrophy=look.boots.trophy;p.bootUnique=look.boots.unique;p.bootLevel=adornment(look.boots);
    p.bootLeather=p.bootTrophy==='jezebel'?'#594035':p.bootTrophy==='dragon'?'#93683f':bootLeather[boots];
    [p.bootTrim,p.bootLight]=metalOf(look.boots);
    p.bootMark=accentOf(look.boots);p.bootGrade=gradeOf(look.boots);
  }
  if(belt)p.belt=beltLeather[belt];
  if(a.role==='hero'&&Object.hasOwn(honorDyes,a.honorLook)){
    Object.assign(p,honorDyes[a.honorLook],{honorLook:a.honorLook});
  }
  p.skin='#bc846b';p.skinLight='#e0ac83';p.hair='#2f2422';p.iris='#48342d';
  if(a.gender==='female')Object.assign(p,{skin:'#a86d57',skinLight:'#d39772',hair:'#2b221f',iris:'#3b4233',lips:'#854b43'});
  return p;
}
function shieldPanel(outline){
  const profile=[[-.04,.88,.88],[-.023,1,1],[.017,1,1],[.038,.92,.92]];
  return loft(profile,outline.length,([,depth],angle,ring)=>{
    const [x,z]=outline[Math.round(angle*outline.length/tau)];
    return [x*profile[ring][1],depth,z*profile[ring][2]];
  });
}
const shieldRound=loft([[-.04,.88,.88],[-.023,1,1],[.017,1,1],[.038,.92,.92]],14);
const shieldTower=shieldPanel([[.69,1],[1,.82],[1,-.82],[.69,-1],[-.69,-1],[-1,-.82],[-1,.82],[-.69,1]]);
const shieldHex=shieldPanel([[0,1],[.83,.58],[1,-.32],[.54,-1],[-.54,-1],[-1,-.32],[-.83,.58]]);
const shieldKite=shieldPanel([[0,1],[.58,.62],[.89,.08],[1,-.55],[.62,-.94],[0,-1],[-.62,-.94],[-1,-.55],[-.89,.08],[-.58,.62]]);
const shieldAlmond=shieldPanel([[0,1],[.58,.71],[.89,.24],[1,-.23],[.68,-.69],[0,-1],[-.68,-.69],[-1,-.23],[-.89,.24],[-.58,.71]]);
const shieldPatterns={
  watchman:[shieldTower,.265,.38,'#755540'],
  scout:[shieldRound,.224,.224,'#67452d'],
  cantor:[shieldHex,.233,.266,'#51466b'],
  warder:[shieldKite,.280,.355,'#354b77'],
  kindler:[shieldRound,.245,.245,'#9b5938'],
  wayfarer:[shieldAlmond,.24,.325,'#93896f'],
  set:[shieldAlmond,.295,.382,'#eee5cf']
};

// Each cut has a raised or drawn-back silhouette, a reach pose, and a clear
// endpoint the next cut can pick up. Arm keys are [pitch, elbow, yaw, spread].
const swordCuts={
  first:{edge:[.68,.09,-.38],turn:[-.44,.19,.55],
    hand:[[-1.47,-1.22,-.75,.28],[-1.19,-.26,.04,.29],[-.83,-.49,.54,.35]],
    off:[[-.57,-.83,.15,-.22],[-.30,-.57,-.17,-.34],[-.60,-.78,-.36,-.43]]},
  second:{edge:[-.48,-.13,.57],turn:[.48,-.14,-.56],
    hand:[[-.83,-.91,.68,.32],[-1.09,-.36,-.17,.40],[-1.48,-.81,-.63,.19]],
    off:[[-.55,-.63,-.31,-.33],[-.57,-.63,.17,-.40],[-.94,-.96,.41,-.09]]},
  dash:{edge:[.28,.03,-.22],turn:[-.17,.22,.44],
    hand:[[-1.19,-1.08,-.52,.18],[-1.04,-.20,-.08,.15],[-.73,-.54,.45,.38]],
    off:[[-.79,-.76,-.12,-.18],[-.62,-.79,.17,-.24],[-.43,-.46,-.14,-.39]]},
  charged:{edge:[.69,.15,-.38],turn:[-.60,.18,.69],
    hand:[[-1.68,-1.29,-.73,.24],[-1.16,-.30,-.08,.39],[-.79,-.57,.59,.48]],
    off:[[-.63,-.94,.16,-.24],[-.34,-.52,-.17,-.42],[-.55,-.73,-.35,-.47]]},
  round:{edge:[.43,.12,-.29],turn:[-1.18,.47,2.45],
    hand:[[-1.48,-1.22,-.44,.23],[-1.13,-.28,.10,.41],[-.80,-.51,.51,.43]],
    off:[[-.59,-.83,.13,-.25],[-.29,-.61,.30,-.46],[-.66,-.79,-.35,-.29]]}
};
const greatswordCuts={
  first:{edge:[.52,.11,-.25],turn:[-.40,.18,.46],
    hand:[[-1.45,-1.35,-.56,.08],[-1.11,-.45,-.04,.03],[-.88,-.62,.36,.16]],
    off:[[-1.40,-1.42,.35,.18],[-1.25,-.74,.11,.29],[-1.02,-.89,.15,.44]]},
  second:{edge:[-.31,-.05,.43],turn:[.43,-.12,-.49],
    hand:[[-.80,-.87,.46,.18],[-1.05,-.62,-.10,.10],[-1.49,-1.05,-.43,-.11]],
    off:[[-1.01,-1.07,.15,.47],[-1.21,-.82,.09,.27],[-1.50,-1.28,.28,.13]]},
  dash:{edge:[.20,.03,-.27],turn:[-.23,.17,.37],
    hand:[[-1.24,-1.17,-.31,.00],[-1.03,-.46,.03,.03],[-.76,-.62,.30,.14]],
    off:[[-1.24,-1.21,.20,.26],[-1.15,-.91,.12,.34],[-.93,-.78,.17,.41]]},
  charged:{edge:[.89,.29,-.44],turn:[-.56,.22,.58],
    hand:[[-1.72,-1.38,-.55,.02],[-1.33,-.58,-.05,.11],[-.85,-.65,.41,.23]],
    off:[[-1.65,-1.54,.39,.19],[-1.44,-.92,.16,.28],[-1.01,-.95,.17,.48]]}
};

// Preserve velocity through the middle key. A change of direction, such
// as a bent elbow opening and closing, still comes to rest at that key.
function joint(start,middle,end,drive){
  const a=(middle-start)/.53,b=(end-middle)/.47;
  const slope=a*b>0?2*a*b/(a+b):0;
  if(drive<.53){
    const t=drive/.53;
    return mix(start,middle,ease(t))-.53*slope*t*t*(1-t);
  }
  const t=(drive-.53)/.47;
  return mix(middle,end,ease(t))+.47*slope*t*(1-t)*(1-t);
}
function cutValue([start,middle,end],drive){return joint(start,middle,end,drive)}
function cutArm([start,middle,end],drive){
  const at=k=>joint(start[k],middle[k],end[k],drive);
  return {pitch:at(0),elbow:at(1),yaw:at(2),spread:at(3)};
}

function swordStroke(a,segment) {
  const gather=a.attackStage==='gather', recovering=a.attackStage==='recover';
  const heavy=a.weapon==='greatsword', combo=a.combo||1, charge=a.strikeCharge||0, full=charge===3&&!heavy;
  const {bladeDirection:direction,bladeSweep:span,bladeAngle:aim}=a;
  const cut=full?'round':charge?'charged':a.strikeDash?'dash':combo===2?'second':'first';
  const profile=(heavy?greatswordCuts:swordCuts)[cut];
  // The contact front is authoritative. Lead the edge with the hips,
  // then let the arms follow through during the first part of recovery.
  const head=gather?.18*between(segment,.53,1):clamp(a.bladeProgress);
  const drive=clamp((head-.18)/.82);
  const release=recovering?between(segment,heavy?.09:.035,1):0;
  const loaded=gather?between(segment,0,.85):1;
  const weight=loaded*(1-release);
  const arc=direction*(head-.5)*span;
  const follow=recovering?between(segment,0,.35):0;
  const hips=clamp(.15*between(head,0,.18)+.74*drive+.11*follow);
  const hands=clamp(.065*between(head,0,.18)+.79*drive+.145*follow);
  const twist=cutValue(profile.turn,hips);
  // Cross the end of the circle with forward momentum. Never interpolate
  // the hips backwards to zero, even when the next ready stance is left.
  const spinFinish=3.30;
  const unwind=recovering?1-(1-segment)**2.25:0;
  const spin=direction*(mix(-.88,spinFinish,.055*between(head,0,.18)+.945*drive)*loaded+
    (tau-spinFinish)*unwind);
  const pivot=full?spin:twist*weight*.76;
  const turnSinceRelease=(a.angle??aim)-aim;
  const recoveryHeading=Math.atan2(Math.sin(turnSinceRelease),Math.cos(turnSinceRelease))*release;
  // Pass above the shoulder while circling from the third bell guard.
  const over=full&&combo===4&&gather?Math.sin(Math.PI*segment)**2:0;
  // Let a heavy cut run past the wrist, then catch its weight while
  // returning to guard. Keep the horizontal sweep locked to the hit clock.
  const catchEdge=recovering&&heavy&&!a.reducedMotion?
    Math.sin(segment*tau)*(.055+.071*clamp(charge/3))*(combo===2?-1:1):0;
  const elevation=mix(cutValue(profile.edge,hands),1.32,over)-catchEdge;
  const opposition=full?direction*mix(-.29,.25,hips):twist;
  // During anticipation keep the blade near the incoming guard. Only the
  // last part of the gather carries it to the live strike's initial angle.
  const approach=gather?direction*span*.102*(1-between(segment,.48,1)):0;
  return {
    power:weight, sweep:opposition*.48*weight, lift:-.46*weight, follow:hips*weight,
    sword:{weight,load:loaded,drive:hands,recovery:release,pivot,heading:aim+arc+approach+recoveryHeading,elevation,
      spin:full,unwind,hips,over,step:0,
      ...cutArm(profile.hand,hands),offArm:cutArm(profile.off,hands)}
  };
}

function bladeFinisher(a,segment){
  const heavy=a.weapon==='greatsword', gather=a.attackStage==='gather';
  const {bladeAngle:aim,bladeDirection:direction,bladeSweep:span}=a;
  const head=gather?.18*between(segment,.82,1):clamp(a.bladeProgress);
  const wind=gather?between(segment,0,.85):1;
  const step=gather?between(segment,.40,.91):1;
  const drive=between(head,.12,.86);
  // Lower the edge from its overhead hold as the lead sole comes down.
  const edge=gather?.27*between(segment,.83,1):mix(.27,1,between(head,.18,.86));
  const release=a.attackStage==='recover'?between(segment,.09,1):0;
  const weight=wind*(1-release);
  const arc=direction*(head-.5)*span;
  const turn=(a.angle??aim)-aim;
  const turnSinceContact=Math.atan2(Math.sin(turn),Math.cos(turn));
  const pivot=direction*mix(heavy?-.53:-.44,heavy?.68:.54,drive)*weight;
  const rise=heavy?1.13:1.24, drop=heavy?-.46:-.57;
  return {
    power:weight,sweep:direction*mix(-.70,.64,drive)*weight,lift:-.65*weight,follow:drive*weight,
    sword:{weight,load:wind,drive,recovery:release,pivot,heading:aim+arc+turnSinceContact*release,elevation:mix(rise,drop,edge),
      yaw:direction*mix(-.56,.52,drive),pitch:mix(heavy?-2.06:-2.28,heavy?-.96:-.78,drive),
      elbow:mix(heavy?-1.24:-.98,heavy?-.66:-.42,drive),spread:mix(heavy?.11:.24,heavy?.25:.33,drive)},
    finisher:{weight,step,stanceYaw:-turnSinceContact-direction*.16,
      crouch:mix(.034,heavy?.153:.119,drive)*weight,
      torsoPitch:mix(-.13,heavy?.32:.26,drive)*weight,
      torsoAdvance:mix(-.035,heavy?.115:.106,drive)*weight,
      offArm:{pitch:mix(heavy?-1.79:-.92,heavy?-1.09:-.42,drive),
        elbow:mix(heavy?-1.48:-1.12,heavy?-.93:-.51,drive),yaw:mix(heavy?.41:.25,heavy?.18:-.42,drive),
        spread:mix(heavy?.20:-.24,heavy?.46:-.49,drive)}}
  };
}

function readyBlade(a,m,cycle){
  const heavy=a.weapon==='greatsword';
  if(a.role!=='hero'||a.mounted||a.peaceful||a.unarmed||!heavy&&a.weapon!=='sword')return null;
  // An impact moves the ribcage. Both hands remain on the same hilt.
  const weight=1-clamp(a.pickupPose);
  if(!weight)return null;
  const walk=ease(m), run=walk*(a.sprintBlend??Number(Boolean(a.sprint)));
  const swing=cycle*walk, heading=a.angle||0, dash=clamp(a.dash);
  const stagger=clamp(a.hit)*(a.reducedMotion?.29:1);
  const landing=Math.sin(Math.PI*clamp(a.dashLand));
  if(heavy)return {
    weight,rotation:.12-walk*.06,
    heading:heading+mix(-.43,-.15,walk)+run*.16-.22*dash,
    elevation:mix(.53,.28,walk)-run*.15-dash*.26+.23*stagger-.17*landing,
    pitch:mix(-.79,-.62,walk)+swing*.031,elbow:mix(-.92,-.72,walk),yaw:-.43,spread:.19,
    offPitch:mix(-.76,-.59,walk)-swing*.043,offElbow:mix(-.91,-.69,walk),offYaw:.61,offSpread:.21,
    shoulder:[-.012,.013,.027]
  };
  return {
    weight,rotation:-.14+walk*.045,
    heading:heading+mix(-.62,-.27,walk)+run*.19+swing*.05-.48*dash-.17*landing,
    elevation:mix(.34,.09,walk)-run*.14-dash*.18+.35*stagger-.21*landing,
    pitch:mix(-.55,-.26,walk)+swing*.11,elbow:mix(-.70,-.49,walk),yaw:-.15,spread:mix(.22,.29,walk),
    offPitch:mix(-.26,-.14,walk)-swing*.39,offElbow:mix(-.43,-.49,walk)+swing*.12,offYaw:.12,offSpread:-.10,
    shoulder:[.008,-.01,.013]
  };
}

function chainGuard(a,m,cycle){
  const wand=a.weapon==='wand';
  if(a.role!=='hero'||a.mounted||a.dash||(a.skillPose&&a.attackStage)||a.peaceful||a.unarmed||
    (!wand&&a.weapon!=='sword'&&a.weapon!=='greatsword'))return null;
  let strike=a.bladeGuard, weight=clamp(a.bladeGuardWeight);
  if(a.attackStage==='strike'||a.attackStage&&a.strikeDash)return null;
  if(a.attackStage==='gather'){
    strike=a.combo;
    weight=clamp(a.bladeGuardFrom??(a.bladeGuard===strike?a.bladeGuardWeight:1));
  }else if(a.attackStage==='recover'){
    if(a.strikeCharge||strike!==a.combo+1)return null;
    if(wand)weight*=between(a.attackPhase,.15,.88);
  }
  const bell=a.weapon==='sword'&&a.secret==='fourth-bell';
  // The third bell beat is another quick cut. Stay on the side where the
  // backhand finished and save the lifted, charged guard for beat four.
  if(bell&&strike===3&&weight)return {
    weight,lead:-1,rotation:-.14,heading:(a.angle||0)-1.06,elevation:.26,
    pitch:-.92,elbow:-.74,yaw:-.46,spread:.21,
    offPitch:-.48,offElbow:-.62,offYaw:.15,offSpread:-.23,shoulder:[-.017,.013,.04]
  };
  // Finish the third bell cut on the right. The following wind-up carries
  // the blade behind the shoulder for the full turn.
  if(bell&&strike===4&&weight)return {
    weight,lead:-1,rotation:.18,heading:(a.angle||0)+1.75,
    elevation:.22+(a.reducedMotion?0:.40*between(chargePose(a),.08,1)),
    pitch:-.9,elbow:-.65,yaw:.51,spread:.44,
    offPitch:-.52,offElbow:-.53,offYaw:-.07,offSpread:-.25,shoulder:[.014,.012,.019]
  };
  const high=strike===(bell?4:3);
  if((strike!==2&&!high)||!weight)return null;
  if(wand){
    if(strike!==2)return null;
    if(a.attackStage==='gather')weight*=1-between(a.attackPhase,.04,.92);
    return {weight,lead:1,rotation:.11,pitch:-.82,elbow:-.86,yaw:.21,spread:.21,
      offPitch:-.46,offElbow:-.99};
  }
  const heavy=a.weapon==='greatsword';
  const charge=high?chargePose(a):0;
  const walk=ease(m), swing=cycle*walk;
  return {
    weight,lead:-1,rotation:high?-.21:.24,
    heading:(a.angle||0)+(high?(heavy?-.74:-1.14)+walk*.17:(heavy?.75:1.28)-walk*.09),
    elevation:high?.82+charge*.22-walk*.18:(heavy?-.13:-.21)+walk*.09,
    pitch:(high?(heavy?-1.56:-1.72)-charge*.14+walk*.20:heavy?-.92:-.81)+swing*.038,
    elbow:high?(heavy?-1.19:-.98)+walk*.12:heavy?-.59:-.46,
    yaw:high?-.48:(heavy?.26:.44),spread:high?(heavy?.32:.39)-walk*.061:heavy?.41:.56,
    offPitch:(high?heavy?-1.17:-.59:heavy?-.76:-.39)-swing*(heavy?.085:.19),
    offElbow:high?(heavy?-1.14:-.84)+walk*.11:heavy?-.92:-.52,
    offYaw:heavy?(high?.60:.49):(high?.14:-.12),offSpread:heavy?(high?.125:.10):-.21,
    shoulder:[high?-.015:.016,high?.025:-.01,heavy?.027:.020]
  };
}

function bladeHeading(stroke,guard){
  if(!Number.isFinite(guard?.heading))return stroke;
  if(!stroke?.weight)return guard;
  const weight=stroke.weight+guard.weight*(1-stroke.weight);
  const advance=stroke.weight/weight;
  const angle=stroke.heading-guard.heading;
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  // A spin starts behind the right shoulder and exits towards the left.
  // Choose the same continuous branch throughout each half of the move.
  const turn=stroke.spin&&stroke.recovery?Math.min(0,delta>0?delta-tau:delta):delta;
  const blend=stroke.spin&&stroke.recovery?1-stroke.unwind:advance;
  return {weight,heading:guard.heading+turn*blend,
    elevation:mix(guard.elevation,stroke.elevation,advance)};
}

// All casts use the real release clock. Plant the lead heel just before
// release, pivot on the rear toe, then bring the foot home on a small arc.
// While moving, the stride takes over so the cast doesn't freeze both feet.
const castSteps={
  // lead reach, rear reach, stance width, heel arc, toe pitch
  sword:      [.49,-.24,.217,.132,.32],
  greatsword: [.54,-.29,.252,.145,.38],
  bow:        [.31,-.23,.247,.082,.11],
  wand:       [.38,-.22,.190,.105,.18],
  scales:     [.29,-.25,.239,.104,.21]
};
function attackFootwork(a,move,dash){
  if(a.role!=='hero'||a.mounted||!a.attackStage||a.peaceful||a.unarmed)return null;
  const style=castSteps[a.weapon];
  if(!style)return null;
  const [front,rear,width,high,toe]=style;
  const gather=a.attackStage==='gather',recover=a.attackStage==='recover',phase=clamp(a.attackPhase);
  const cast=!!a.skillPose,utility=a.skillPose===2;
  const load=gather?between(phase,.01,.91):1;
  const withdraw=recover?between(phase,.10,.96):0;
  const strength=(1-between(move,.04,.92))*(1-dash);
  const weight=load*(1-withdraw)*strength;
  const push=gather?between(phase,.46,1):recover?1-between(phase,0,.70):1;
  const arc=(gather?Math.sin(Math.PI*load):recover?.54*Math.sin(Math.PI*withdraw):0)*strength;
  const brace=utility||a.weapon==='bow'&&a.strikeCharge;
  const reach=brace?.31:cast||a.strikeCharge||a.strikeDash?front:front*.87;
  const tailored=a.gender==='female';
  return {weight,step:push,lead:-1,length:(reach-.19)*(tailored?.84:1),rear:rear*(tailored?.89:1),
    width:width+(brace?.033:0)-(tailored?.021:0),
    arc,high:high*(cast?1:.74),toe:toe*(brace?.35:1),turn:brace?-.11:a.weapon==='bow'?.19:-.12};
}

// Offsets from the common travelling pose. The catch is the fraction of
// dashLand spent loading the leading foot. Keep the heavy blade low, fold
// the bow over the opposite shoulder and let the two casters step lightly.
const dashStances={
  sword:      {lean: .04,dip: .008,turn: .23,roll:-.085,step: .040,width: .004,lift: .010,catchAt:.27},
  greatsword: {lean: .07,dip: .062,turn: .12,roll: .061,step:-.046,width: .068,lift:-.080,catchAt:.44},
  bow:        {lean:-.10,dip:-.021,turn:-.24,roll: .149,step:-.016,width:-.014,lift: .060,catchAt:.34},
  scales:     {lean:-.35,dip:-.072,turn:-.10,roll: .093,step:-.125,width: .037,lift:-.021,catchAt:.39},
  wand:       {lean:-.21,dip:-.052,turn: .19,roll:-.102,step:-.077,width:-.025,lift: .038,catchAt:.30}
};

// The animation can face a locked target while the actual motion points
// elsewhere. Project the filtered world velocity into the displayed basis.
// Components smoothly pass through zero on a reversal (no 180° yaw jump).
function footDrive(a,m,dash,power){
  const x=a.travelX||0,z=a.travelZ||0;
  const speed=Math.hypot(x,z),amount=between(speed,.015,.31);
  const heading=a.angle||0,s=Math.sin(heading),c=Math.cos(heading);
  const side=(x*c-z*s)*amount/Math.max(.15,speed);
  const forward=mix(1,(x*s+z*c)/Math.max(.15,speed),amount);
  const catching=clamp(a.dashLand);
  const stance=(dash||catching)&&!a.peaceful&&!a.unarmed&&!a.reducedMotion?dashStances[a.weapon]:null;
  const load=stance?mix(stance.catchAt,.30,power):.30;
  const land=(1-between(1-catching,.18,1))*between(1-catching,0,load);
  const easeIn=clamp((a.move||0)-m,-1,1)*(1-dash)*(1-power)*(.89-.42*amount);
  const action=(a.reducedMotion?.33:1)*(1-.62*power);
  // Keep the push off separate from the last frames of dash recovery.
  const push=easeIn*action*(1-clamp(catching*3))*(1-between(dash,0,.15));
  return {side,forward,bank:side*m*(1-dash)*action,stance,slip:stance?dash*(1-power):0,
    push,launch:easeIn*action,land:land*action,settle:Math.sin(Math.PI*catching)*action};
}

// Carry the impact into the spine along the actual incoming bearing.
// The head lags the shoulder and the rear knee absorbs the push. Poses are
// analytical so pausing at contact or scrubbing the replay is stable.
function braceImpact(a,power){
  const hit=clamp(a.hit);
  if(!hit||a.role!=='hero')return neutralFlinch;
  const direction=(a.hitAngle??a.recoilAngle??(a.angle||0)+Math.PI)-(a.angle||0);
  const age=1-hit,limit=(a.reducedMotion?.39:1)*(1-.64*power)*(a.mounted?.68:1);
  const force=limit*(.50+.50*clamp(a.hitWeight??.64));
  const recoil=(.30+.70*between(age,0,.24))*(1-between(age,.24,.86));
  const rebound=between(age,.39,.71)*(1-between(age,.71,1));
  const amount=force*(recoil-.22*rebound);
  return {weight:force*recoil,side:Math.sin(direction)*amount,depth:Math.cos(direction)*amount,
    rattle:force*(recoil-.71*rebound),compression:force*(1-between(age,.05,.46))};
}

function bladeFootwork(a,pose,move,dash){
  const heavy=a.weapon==='greatsword';
  if(a.role!=='hero'||a.mounted||a.peaceful||a.unarmed||
    (!heavy&&a.weapon!=='sword')||(a.attackStage&&(a.skillPose||a.strikeDash)))return null;
  const active=Boolean(a.attackStage), gather=a.attackStage==='gather', recover=a.attackStage==='recover';
  const charged=active?clamp(a.strikeCharge/3):clamp(a.charge);
  if(!active&&!charged&&!pose.guard)return null;
  const phase=clamp(a.attackPhase), finisher=Boolean(a.attackFinisher);
  // Keep a single planted lead through a combo. Pushing out of the loaded
  // stance transfers weight to that leg without swapping the two boots.
  const lead=-1;
  const turning=pose.sword?.spin;
  const load=active?pose.sword?.load??(gather?ease(phase):1):0;
  const drive=pose.sword?.hips??pose.sword?.drive??0;
  const release=recover?pose.sword?.recovery??between(phase,.09,1):0;
  const held=between(chargePose(a),.03,.85);
  const guard=pose.guard?.weight||0;
  const activeWeight=load*(1-release);
  const readyWeight=mix(guard*.57,1,held);
  const weight=mix(readyWeight,1,activeWeight)*(1-.93*move)*(1-dash);
  const plant=gather?between(phase,0,.98):active?1:0;
  const rise=Math.sin(plant*Math.PI)*(1-readyWeight);
  const push=drive*activeWeight;
  const turnSinceStart=active?(a.bladeAngle??a.angle??0)-(a.angle??0):0;
  // Sink before take-off. On landing the supporting knee takes the
  // weight a little after the heel, then springs back before the guard.
  const force=active&&!a.reducedMotion ? .42+.58*charged : 0;
  const brace=gather?Math.sin(Math.PI*phase)**2*force:0;
  const land=recover?between(phase,.12,.50)*(1-between(phase,.50,.88))*force:0;
  const plantDrive=heavy?(gather?0:recover?1-between(phase,.11,.73):between(phase,.06,.74))*force:0;
  const extraLoad=turning?.086*brace+.111*land:
    heavy?.043*brace+.046*plantDrive-.029*land:.031*brace+.022*land;
  const advance=(-.045+push*(heavy?.167:.144)-.025*held-.052*brace+.055*plantDrive)*weight;
  const lateral=lead*mix(-.023,.052,push)*weight;
  const wind=turning?pose.sword.unwind:0;
  // Unweight the feet before turning. Draw the free knee in, then
  // extend the leading leg to catch the body as it faces forward.
  const airborne=turning?(recover?1-between(wind,.28,.91):gather?between(phase,.61,1):1):0;
  const spin=turning?pose.sword.pivot*(gather?between(phase,.61,1):1):0;
  // Trace a shallow apex rather than holding a constant height until
  // landing. Lift both boots with the pelvis to keep the knee bend.
  const apex=turning&&a.attackStage==='strike'?.071*force*Math.sin(Math.PI*phase):0;
  return {
    weight,lead,advance,lateral,crouch:(.075+(heavy?.075:.06)*push+.021*held+extraLoad-.078*airborne-apex)*weight,
    swayYaw:(-.08+.11*push+Math.sin(turnSinceStart)*.72*activeWeight)*weight,
    spin,
    front:.34+(heavy?.093:finisher?.105:.065)*activeWeight*plant-.268*airborne,
    rear:-.19-.023*activeWeight+.083*airborne,
    frontWidth:heavy?.214:.191,rearWidth:heavy?.20:.184,
    frontLift:rise*(heavy?.079:.069)+airborne*.118+apex,
    rearLift:airborne*(.067+.15*Math.sin(clamp(drive/.95)*Math.PI))+apex,
    frontRock:-.18*rise, rearRock:mix(.018,heavy?.31:.23,push)
  };
}

// Three poses per gesture: loaded, contact, follow-through. Angles are
// shoulder pitch, elbow flexion, shoulder yaw and spread in that order.
const gestures={
  archery:{
    hand:[[-1.01,-.44,.49,-.10],[-1.73,-.16,.32,-.09],[-1.64,-.21,.33,-.12]],
    off:[[-.65,-1.26,-.85,.21],[-.89,-1.68,-.64,1.23],[-.73,-1.72,-.56,1.38]]},
  bowShock:{
    hand:[[-1.08,-.65,.27,-.19],[-1.44,-.11,.15,-.28],[-1.09,-.38,-.18,-.62]],
    off:[[-.78,-1.73,-.68,.31],[-1.35,-.17,-.14,.22],[-.98,-.48,.21,.58]]},
  scales:{
    hand:[[-.69,-1.05,.04,.28],[-1.27,-.43,-.24,.10],[-1.17,-.36,-.32,.09]],
    off:[[-.42,-.94,.45,-.18],[-.92,-.83,.24,-.28],[-.76,-.59,.12,-.52]]},
  fallingWeight:{
    hand:[[-1.12,-1.05,.04,.25],[-1.75,-.59,-.23,.13],[-1.07,-.45,-.27,.12]],
    off:[[-.62,-1.02,.35,-.18],[-1.18,-.65,.29,-.22],[-.81,-.42,.22,-.37]]},
  wand:{
    hand:[[-.63,-1.17,-.16,.27],[-1.19,-.48,-.42,.13],[-.92,-.39,-.17,.31]],
    off:[[-.47,-.87,.36,-.19],[-.59,-.78,.06,-.31],[-.39,-.70,-.26,-.44]]},
  invoke:{
    hand:[[-.93,-.97,-.22,.23],[-1.75,-.56,.02,.23],[-1.42,-.46,.12,.49]],
    off:[[-.63,-.91,.32,-.23],[-1.25,-.71,-.14,-.48],[-.95,-.57,-.28,-.64]]},
  guard:{
    hand:[[-.96,-.93,-.25,.22],[-1.24,-.80,-.58,.24],[-.89,-.76,-.25,.42]],
    off:[[-.65,-.75,.30,-.22],[-1.21,-.46,.02,-.15],[-.81,-.62,-.13,-.50]]}
};
function heroGesture(a,phase){
  const bow=a.weapon==='bow',staff=a.weapon==='wand',scales=a.weapon==='scales';
  const heavy=a.weapon==='greatsword',blade=heavy||a.weapon==='sword';
  const utility=a.skillPose===2,skill=!!a.skillPose,shock=bow&&!skill&&!a.mounted&&a.strikeCharge>0;
  const charging=clamp(a.strikeCharge/3),gather=a.attackStage==='gather',recover=a.attackStage==='recover';
  // Ranged attacks release at the gather/strike boundary. The following
  // short strike interval is recoil, not a second windup.
  const ranged=bow||staff||scales,archery=bow&&!utility&&!shock;
  // These windups can last only three frames. Use the full interval and
  // let the joint curves ease the movement just once.
  const load=archery?1-(1-phase)**1.4:ranged?phase:between(phase,.08,1);
  const drive=gather?.53*load:recover?1:.53+.47*phase;
  const weight=gather?between(phase,0,archery?.84:ranged?.97:.87):recover?1-between(phase,.06,.94):1;
  const counter=a.combo===2&&(!skill||heavy&&!utility);
  const contact=between(drive,.09,.72),sweep=(counter?-1:1)*mix(-.8,1.04,contact);
  const profile=utility?(blade?gestures.guard:gestures.invoke):
    shock?gestures.bowShock:bow?gestures.archery:staff&&(skill||charging>=.66)?gestures.invoke:
    staff?gestures.wand:scales?(charging>=.66&&!a.mounted?gestures.fallingWeight:gestures.scales):
    (heavy?greatswordCuts:swordCuts)[a.attackFinisher?'charged':'first'];
  const gesture={weight,drive,hand:cutArm(profile.hand,drive),off:cutArm(profile.off,drive)};
  if((staff||scales)&&skill&&!utility){
    // Articulate each job's off hand differently. The wand traces an arc
    // high past the temple, the balance drops into a two-handed push.
    const snap=between(drive,.28,.69);
    gesture.hand.pitch+=scales?-.36+.39*snap:-.32+.41*snap;
    gesture.hand.yaw+=scales?.28-.34*snap:.50-.54*snap;
    gesture.hand.spread+=scales?.26*(1-snap):.36-.25*snap;
    gesture.hand.elbow+=.12*between(drive,.61,.98);
  }
  if(archery){
    // The string springs forward at release. The drawing fingers stay
    // beside the cheek, brush past it and only then lower to the guard.
    const tension=gather?between(phase,.09,1):1;
    const recoil=between(drive,.53,.98);
    gesture.aim=gather?between(phase,0,.70):weight;
    gesture.anchor=tension+.13*recoil;
    gesture.pull=gather?between(phase,.03,.72):recover?1-between(phase,.02,.82):1;
    gesture.draw=gather?tension:1-between(drive,.53,.72);
    gesture.arrow=gather&&gesture.pull===1;
  }else if(staff||scales){
    // Start the throw with the free hand and let the wrist turn last.
    const lead=drive+.075*Math.sin(Math.PI*drive);
    gesture.off=cutArm(profile.off,lead);
    const flick=between(drive,.33,.78);
    gesture.tilt=weight*((scales?.14:.48)*flick-.19*Math.sin(Math.PI*drive));
    gesture.roll=weight*(scales?-.10:.18)*(1-2*flick);
    if(skill&&!utility){
      gesture.off.spread-=.28*Math.sin(Math.PI*drive);
      gesture.off.elbow+=scales?.24*flick:-.18*flick;
      gesture.tilt+=weight*(scales?-.18:.32)*(flick-.31);
    }
    if(scales)gesture.swing=weight*(a.reducedMotion?0:.32)*Math.sin(Math.PI*(drive*1.72+(recover?phase:0)));
  }
  if(ranged&&!a.reducedMotion&&!a.mounted){
    // The free elbow counters the release. The bow holds its sightline,
    // while a heavy cast drives down and the wand follows a lateral arc.
    const kick=gather?0:recover?1-between(phase,.06,.70):between(phase,0,.84);
    const returnArc=recover?Math.sin(phase*Math.PI):0;
    if(archery){
      gesture.off.spread+=.18*kick;
      gesture.off.elbow-=.12*returnArc;
      gesture.hand.pitch+=.081*returnArc;
    }else if(shock){
      gesture.hand.spread-=.24*kick;
      gesture.off.spread+=.21*kick;
    }else if(scales){
      gesture.hand.pitch+=(charging>=.66?.25:.078)*kick;
      gesture.off.pitch-=(charging>=.66?.26:.095)*kick;
      gesture.swing+=weight*(-.16*kick+.25*returnArc);
    }else if(staff){
      const flick=(counter?-1:1)*(.38*kick-.26*returnArc);
      gesture.hand.yaw+=flick;
      gesture.off.spread-=.22*kick;
      gesture.roll-=weight*.97*flick;
      gesture.tilt+=weight*(.32*kick-.44*returnArc);
    }
  }
  if(blade){
    // Keep the released edge on the casting line. The heavy blade drops
    // from an overhead guard. A short blade clears the flank in a low arc.
    const direction=counter?-1:1;
    const slash=heavy?joint(-.69,0,.94,drive):joint(-1.52,0,1.45,drive);
    const height=heavy?joint(1.09,.26,-.38,drive):joint(.46,.09,-.13,drive);
    gesture.edge={weight,heading:(a.angle||0)+(utility?-.52:direction*slash),
      elevation:utility?.88:height};
  }
  return {gesture,power:weight,follow:weight*contact*(bow?.28:staff||scales?.62:1),
    lift:-weight*(utility?.58:bow?.22:.66),
    sweep:weight*(utility?-.26:shock?-.21:bow?.84:scales?-.18*sweep:staff?.25*sweep:sweep*.77)};
}

// Added to the authored limb poses. The pelvis starts the shift, followed
// by the chest and the drawing shoulder. Cloth trails the change in direction.
function actionTransfer(a,pose){
  if(a.role!=='hero'||!a.attackStage||!pose.power)return null;
  const drive=pose.sword?.drive??pose.gesture?.drive??0;
  const side=a.combo===2&&(!a.skillPose||a.weapon==='greatsword'&&a.skillPose===1)?-1:1;
  const recover=a.attackStage==='recover',p=clamp(a.attackPhase);
  const weight=pose.power,wide=a.weapon==='greatsword'||a.attackFinisher;
  const impulse=weight*(wide?1.22:1)*(1+.24*clamp(a.strikeCharge/3))*(a.reducedMotion?.48:1);
  const load=impulse*(1-between(drive,.03,.49));
  const release=impulse*between(drive,.03,.79);
  const strike=Math.sin(Math.PI*drive)*impulse;
  const rebound=recover?Math.sin(p*Math.PI)*impulse:0;
  const bow=a.weapon==='bow',magic=a.weapon==='scales',casting=magic||a.weapon==='wand'&&a.skillPose;
  // A short loading arc at contact rolls up the torso and arrives at the
  // wrist a few frames later. Continue the arc as the heel releases.
  const active=a.attackStage==='strike';
  // Weight starts moving before the damaging edge reaches the target.
  // Stay extended on the hit frame and unwind through the elbow and scarf.
  const spring=pose.sword&&!pose.sword.spin?
    (active?1-between(p,.38,1):recover?0:between(p,.62,1)):
    active?Math.sin(Math.PI*p):0;
  const impact=impulse*(spring-.45*rebound);
  const accent=impulse*(active?between(p,.21,1):recover?1-between(p,0,.56):0);
  // The cutting edge leads the body. Catch the weight on the front knee
  // just past contact, then let the shoulder and scarf unwind in sequence.
  // Ranged releases start sooner and have a shorter recoil.
  const basic=!a.reducedMotion&&!a.mounted&&!a.strikeCharge&&!a.strikeDash&&!a.skillPose&&!a.attackFinisher;
  const catchWeight=basic?weight*(active?between(p,pose.sword?.26:0,pose.sword?.94:.68):
    recover?1-between(p,0,pose.sword?.56:.39):0):0;
  if(pose.sword){
    // Keep the rib cage back while the knees load. The cape still
    // travels outwards after the blade has started coming home.
    const secondary=a.reducedMotion?0:impulse;
    const coil=a.attackStage==='gather'?Math.sin(Math.PI*p)*secondary:0;
    const springBack=recover?Math.sin(tau*p)*secondary:0;
    const spin=pose.sword.spin;
    const fan=spin?(active?between(p,.04,.85):recover?1-between(p,.10,.82):0)*secondary:0;
    // Most of the turn already comes from the pelvis. Let the chest and
    // shoulder trail it instead of multiplying the same arc three times.
    return {
      pitch:-load*.088+release*.052-rebound*.073+.083*impact-.072*coil+.055*springBack+.079*catchWeight,
      roll:side*(load*.082-strike*.021-release*.071+rebound*.045-.037*impact-.045*catchWeight),
      yaw:side*(release*.071-load*.073+.045*impact+.095*springBack),dip:load*.02+release*.015-rebound*.019+.024*accent+.042*catchWeight,
      reach:.025*strike+.015*release-.023*load+.066*impact-.027*coil+.033*catchWeight,
      shoulder:.021*strike-.012*load,rise:.014*load-.009*release,
      trail:side*(release*.102-strike*.058+rebound*.073+.22*accent+.21*fan-.09*springBack)
    };
  }
  // Keep the bow hand steady as the drawing shoulder opens. A balance
  // follows its pans downwards, loading the lead foot instead.
  const castWeight=magic?catchWeight:0,loose=bow?catchWeight:0;
  const brace=bow||a.skillPose===2,step=brace?-.56:casting?.62:1;
  const wave=(a.skillPose||a.strikeCharge)?impact:impact*.44;
  const settle=(a.skillPose||a.strikeCharge)?accent:accent*.48;
  return {
    pitch:-load*.11+step*(release*.115+strike*.04+.086*wave)-rebound*.16+.060*castWeight-.021*loose,
    roll:side*(load*.087-strike*.061-release*.068+rebound*.061-.052*wave),
    yaw:side*(release*.155-load*.126)*(bow?.47:1)+.043*loose,
    dip:load*.044-strike*.029+release*.019-rebound*.035+.042*settle+.042*castWeight+.013*loose,
    reach:step*(release*.062+strike*.058+.048*wave)-.058*load-.036*rebound+.030*castWeight,
    shoulder:step*(strike*.046+release*.028)-.041*load,
    rise:load*.026+strike*.023-release*.011,
    trail:side*(release*.102-strike*.058+rebound*.073+.103*settle)
  };
}

// All enemies share the same combat clock. Sample different shoulder paths
// for the telling pose, the instant damage resolves and the trailing wrist.
function opponentStroke(a){
  const m=a.opponent,{gather,strike,trail,power,side}=m;
  const bow=a.weapon==='bow',blade=a.weapon==='sword'||a.weapon==='greatsword';
  const profile=bow?gestures.archery:blade?(a.weapon==='greatsword'?greatswordCuts:swordCuts)
    [m.invoke?'charged':side<0?'second':'first']:m.invoke?gestures.invoke:
    a.weapon==='scales'?gestures.scales:gestures.wand;
  const hold=bow?between(m.progress,.09,.92):0;
  const release=bow?between(m.age,0,.075):0;
  const drive=bow?(m.preRelease?.53*hold:.53+.47*release):clamp(.53*strike+.47*trail);
  const gesture={weight:power,drive,hand:cutArm(profile.hand,drive),off:cutArm(profile.off,drive)};
  if(bow){
    const fingers=m.preRelease?hold:(1-between(m.age,.04,.216))*power;
    gesture.anchor=m.preRelease?hold:1+.08*release;
    gesture.draw=m.preRelease?hold:0;
    gesture.aim=m.preRelease?between(m.progress,.02,.54):power;
    gesture.pull=m.preRelease?between(m.progress,.07,.47):fingers;
    gesture.arrow=m.preRelease&&gesture.pull===1;
  }else if(blade){
    gesture.edge={weight:power,heading:a.angle+side*(-1.23*gather+.05*strike+1.06*trail),
      elevation:cutValue(profile.edge,drive)};
  }else{
    gesture.tilt=-.25*gather+.45*strike+.34*trail;
    gesture.roll=side*(.14*gather-.17*strike);
    if(a.weapon==='scales')gesture.swing=.28*(gather-.76*strike+.46*trail);
  }
  return {power,opponent:m,follow:bow?.23*strike:strike,lift:-.36*gather,
    sweep:bow?.57*power:m.turn,gesture};
}

function stroke(a) {
  if(a.opponent)return opponentStroke(a);
  const attack = clamp(a.attack);
  const segment=clamp(a.attackPhase??a.attackProgress);
  if(attack&&a.attackStage&&a.bladeSweep>0&&a.role==='hero'&&!a.mounted&&!a.skillPose&&!a.peaceful&&!a.unarmed){
    if(a.attackFinisher)return bladeFinisher(a,segment);
    if(a.weapon==='sword'||a.weapon==='greatsword')return swordStroke(a,segment);
  }
  if(attack&&a.attackStage&&a.role==='hero'&&!a.peaceful&&!a.unarmed)return heroGesture(a,segment);
  // Windup stays loaded, contact crosses the target, and follow-through eases out.
  let p=1-attack;
  if(a.attackStage==='gather')p=mix(.01,.125,segment);
  if(a.attackStage==='strike')p=mix(.125,.46,segment);
  if(a.attackStage==='recover')p=mix(.46,1,segment);
  if(!attack)return {power:0,sweep:0,lift:0,follow:0};
  const force=clamp((a.strikeCharge||0)/3);
  const combo=a.combo||1;
  const direction=combo%2===0?-1:1;
  const impact=between(p,.13,.37);
  const follow=1-between(p,.54,1);
  const gather=a.role==='hero'&&a.attackStage==='gather'?between(segment,0,.80):1;
  const actionWeight=(.72+.28*force)*follow*gather;
  const turnWithStroke=a.strikeDash?1.28:1;
  return {
    power:actionWeight,
    sweep:actionWeight*direction*mix(-.82,1.28,impact)*turnWithStroke,
    lift:actionWeight*(a.skillPose?mix(-.84,-1.38,impact):
      combo===3?mix(-1.95,-.10,impact):mix(-1.16,.08+force*.15,impact)),
    follow:Math.sin(Math.PI*clamp(p*1.18))*follow*gather
  };
}

function chargePose(a){
  const charge=clamp(a.charge);
  if(a.role!=='hero'||a.attackStage!=='gather'||!a.strikeCharge)return charge;
  // Beat four always deals a full charge. The pose must blend out of
  // the actual held stance, including an automatic beat with no hold.
  const bell=a.secret==='fourth-bell'&&a.weapon==='sword'&&a.combo===4;
  const held=bell?a.bellDraw:a.strikeCharge;
  return Math.max(charge,clamp(held/3)*(1-ease(a.attackPhase)));
}

function footMotion(phase, m, side) {
  const p=(phase+ (side>0?.5:0))%1;
  if(p<.58) return {lift:0,z:mix(.52,-.50,p/.58)*m,rock:mix(-.13,.21,p/.58)*m};
  const swing=(p-.58)/.42;
  return {lift:Math.sin(swing*Math.PI)*.31*m,z:mix(-.50,.52,ease(swing))*m,rock:Math.sin(swing*Math.PI)*-.29*m};
}

const shinPlate=loft([[-.105,.019,.010,-.014],[-.064,.053,.017,-.009],[.065,.074,.025,-.004],
  [.146,.076,.023],[.177,.064,.018],[.202,.022,.009]],12,([x,y,z],a)=>
  [x,y+.009*Math.cos(a),z-.026*Math.sin(a)**2+.006*Math.max(0,Math.cos(a))**6]);
function bootEquipment(g,p,base,s){
  const {boot,bootTrophy:trophy,bootUnique:unique,bootLeather:leather,
    bootTrim:trim,bootLight:light,bootMark:accent,bootGrade:grade,bootLevel:level}=p;
  if(unique==='stormSandals'){
    draw(g,scholarBoot,'#333454',0,base+.011,0,1,1.28,1.04,'leather');
    draw(g,bevel,trim,0,base+.169,.003,.103,.29,.104,'metal');
    g.beam(-s*.045,base+.171,.103,s*.015,base+.098,.108,.031,light);
    g.beam(s*.015,base+.098,.108,-s*.020,base+.096,.108,.030,light);
    g.beam(-s*.020,base+.096,.108,s*.036,base+.029,.098,.030,light);
  }else if(unique==='swiftSoles'){
    draw(g,scholarBoot,p.skin,0,base,0,.91,.78,.91,'skin');
    g.beam(-s*.073,base+.05,.081,s*.072,base+.128,.091,.031,'#5eb5a3');
    for(const [height,reach] of [[.085,1.24],[.123,1.53],[.157,1.82]]){
      node(g,[s*.090,base+height,.015],()=>draw(g,lock,light,0,0,0,.49,reach,.61,'metal'),-.35,0,-s*.71);
    }
  }else if(trophy==='jezebel'||trophy==='dragon'||boot==='set'){
    draw(g,scholarBoot,p.skin,0,base,0,.91,.71,.91,'skin');
    const band=trophy==='jezebel'?'#719d97':trophy==='dragon'?'#a65543':'#f3e2ad';
    g.beam(-s*.075,base+.032,.080,s*.067,base+.118,.094,.024,band);
    g.beam(s*.074,base+.030,.077,-s*.064,base+.121,.088,.024,band);
    if(trophy==='dragon'){
      for(const [rise,kick] of [[.058,.079],[.088,.096],[.117,.110]]){
        node(g,[s*.075,base+rise,.025],()=>draw(g,lock,light,s*.023,.017,-.010,.44,1.21+kick*4,.50,'metal'),-.49,0,-s*.67);
      }
    }else{
      draw(g,clasp,trim,s*.040,base+.116,.093,.38,.51,.48,'metal');
      if(boot==='set')g.beam(-s*.070,base+.150,.060,s*.074,base+.150,.058,.018,light);
    }
  }else if(boot==='scout'){
    draw(g,scholarBoot,leather,0,base,0,.97,.78,.96,'leather');
    g.beam(-s*.071,base+.094,.072,s*.064,base+.161,.092,.025,accent);
  }else{
    const plated=boot==='watchman'||boot==='warder';
    draw(g,longBoot,leather,0,base,0,.96,boot==='cantor'?1.07:.93,1,'leather');
    if(plated)draw(g,shinPlate,trim,0,base+.026,.103,boot==='warder'?1.25:1,.94+grade*.04,1,'metal');
    if(boot==='wayfarer'){
      draw(g,wovenGaiter,'#bcad88',0,base+.009,0,1,.93,1,'cloth');
      g.beam(-s*.072,base+.21,.073,s*.066,base+.13,.111,.022,trim);
    }else if(boot==='cantor'){
      draw(g,bevel,accent,0,base+.130,.003,.103,.23,.103,'cloth');
      draw(g,clasp,light,s*.015,base+.131,.105,.45,.52,.40,'metal');
    }else if(boot==='kindler'){
      draw(g,shinPlate,trim,0,base+.041,.100,.75,.84,1,'metal');
      draw(g,clasp,light,0,base+.130,.127,.36,.46,.35,'metal');
    }
    draw(g,bevel,light,0,base+.214,.006,.104,.18+grade*.040,.111,'metal');
  }
  if(level)g.beam(-.044,base+.055,.112,.044,base+.078,.112,.018,accent);
  if(level===2)draw(g,shinPlate,light,0,base+.133,.119,.36,.32,.47,'metal');
  if(grade>=3&&boot!=='set')node(g,[s*.075,base+.121,.04],()=>draw(g,plume,light,0,0,0,s*.40,.59,.63,'metal'),-.36,0,-s*.56);
  gearMark(g,p,p.bootPiece,s*.038,base+.064,.122,.030);
}

function pilgrimFootMotion(phase,m,side,run,gait,skirt){
  const clock=phase+(side>0?.5:0),step=clock-Math.floor(clock);
  // Stride length already accounts for stick pressure and model scale.
  // Stance velocity must cancel the entire distance clock in fight.js.
  const contact=gait?.contact??mix(.64,.46,run);
  const reach=gait?contact*.5*gait.length:mix(.55,.64,run)*m;
  const toeAngle=mix(.27,.41,run);
  if(step<contact){
    const planted=step/contact;
    const heel=-.16*(1-between(planted,0,.24));
    const toe=toeAngle*between(planted,.66,1);
    return {z:mix(reach,-reach,planted),lift:gait?0:toe*.10*m,rock:(heel+toe)*m};
  }
  const swing=(step-contact)/(1-contact);
  const arc=Math.sin((swing+.10*Math.sin(swing*Math.PI))*Math.PI);
  // Match ground velocity at both ends without overstretching the knee
  // during the longer flight phase of a run.
  // A long hem limits the rear arc. Ease towards the next contact from
  // toe-off instead of pulling a fully extended boot inwards mid-swing.
  const rear=skirt?0:(1-swing)**6*swing;
  const carry=gait?gait.length*(1-contact)*(swing**6*(1-swing)-rear):0;
  const recovery=gait?.drive||0;
  return {
    z:mix(-reach,reach,ease(swing))+carry,
    lift:(arc**1.55*mix(.24,.37,recovery)+(gait?0:toeAngle*.1*(1-swing)))*m,
    rock:(toeAngle*(1-between(swing,.06,.54))+.36*recovery*arc**2-.16*between(swing,.54,1))*m
  };
}

function bootGroundLift(pitch){
  // The sole rolls over the heel and toe. Keep that contact at floor height
  // instead of rotating the ankle through the floor during a planted step.
  const height=Math.cos(pitch),offset=Math.sin(pitch);
  return Math.max(.098*height+.189*offset,.091*height+.223*offset,
    .083*height+.236*offset,.098*height-.069*offset,.091*height-.101*offset)-.098;
}

function leg(g,p,s,hip,phase,m,dash,recoil,pose,mounted,gait,skirt) {
  const foot=mounted?{z:.17,lift:0,rock:.13}:gait?pilgrimFootMotion(phase,m,s,gait.run,gait,skirt):footMotion(phase,m,s);
  if(skirt&&gait&&foot.lift>0){
    // During the free swing only, draw the heel inside the trailing hem.
    // The planted part of the stride remains exactly distance-matched.
    foot.lift*=1-.55*between(-foot.z,.23,.49);
  }
  if(gait&&gait.weight<1){
    // The unloaded boot settles first. Give the supporting boot a short
    // step back to neutral instead of dragging both soles across the floor.
    const support=s*Math.cos((phase-gait.contact*.5)*tau);
    // Bound the first step as stride length catches up with acceleration.
    // A fast phase change must not move the support window under the ankle.
    const weight=mix(gait.weight,ease(gait.weight),.42)-support*.16*gait.weight*(1-gait.weight);
    foot.lift+=.065*Math.sin(Math.PI*weight)*Math.min(1,Math.abs(foot.z)*3);
    foot.z*=weight;
  }
  const hipX=s*(.143+.041*m);
  const dashLift=gait?(s<0?.035:skirt?.166:.225)*gait.dashDrive+
    (s>0&&gait.stance?gait.slip*gait.stance.lift*(skirt?.64:1):0):.13*dash;
  const blade=gait?.bladeFeet, bladeLead=s===blade?.lead;
  let footX=mounted?s*.49:blade?mix(hipX,s*(bladeLead?blade.frontWidth:blade.rearWidth),blade.weight)-blade.lateral:hipX;
  const step=gait?.attackStep;
  const stance=blade?null:pose.finisher||step;
  const guard=pose.guard, guardWeight=blade?0:(guard?.weight||0)*(1-.86*m)*(1-(pose.sword?.weight||0));
  const guardLead=s===guard?.lead;
  const leading=s===(step?.lead??-1);
  const stepArc=stance&&leading?(step?.arc??Math.sin(Math.PI*stance.step)):0;
  const pitch=mix(foot.rock-pose.follow*s*.11-dash*(gait&&s<0?.08:.31)+recoil*.12,guardLead?0:.09,guardWeight);
  const solePitch=blade?mix(pitch,bladeLead?blade.frontRock:blade.rearRock,blade.weight):
    stance?mix(pitch,leading?-.18*stepArc:(step?.toe??.13)*stance.step,stance.weight):pitch;
  // The long garment allows a broad step with a lower knee lift.
  const pivotStep=!blade&&s>0?(pose.sword?.step||0):0;
  const stepLift=foot.lift*(skirt?.58:1)*(1-guardWeight)+pivotStep*(skirt?.58:1);
  const lift=blade?mix(stepLift+dashLift,(bladeLead?blade.frontLift:blade.rearLift)*(skirt?.67:1),blade.weight):
    step?stepLift+dashLift+stepArc*step.high*(skirt?.65:1):
    stance?mix(stepLift+dashLift,stepArc*(skirt?.095:.15),stance.weight):stepLift+dashLift;
  let y=mounted?hip-.66:.112+lift+(gait?bootGroundLift(solePitch):0);
  // Keep the boots apart on lateral and backward steps. Compress the
  // inward stride and take a wider outward step without crossing knees.
  if(gait){
    const shift=s*foot.z*gait.side*(1-dash);
    const lateral=shift>=0?.67*shift:.076*Math.tanh(shift/.15);
    footX+=s*(lateral+Math.abs(gait.side)*m*.072+gait.land*.053);
    if(gait.stance)footX+=s*gait.stance.width*(gait.slip+gait.land*.64);
    if(step)footX=mix(footX,s*step.width,step.weight);
  }
  const dashStep=(gait?.dashDrive??dash)*.32+(gait?.stance?gait.stance.step*gait.slip:0);
  const walkZ=mix(foot.z*(gait?.forward??1)+(s<0?.18:-.14)*(1-m)+
    s*(.18+pose.follow*.2)*pose.power*(blade||pose.opponent||step?0:1)-
    s*dashStep-s*(gait?.land||0)*.096+pivotStep*.64,guardLead?.39:-.19,guardWeight);
  let z=mounted?-.16:blade?mix(walkZ,bladeLead?blade.front:blade.rear,blade.weight)-blade.advance:
    stance?mix(walkZ,leading?.19+(step?.length??.365)*stance.step:(step?.rear??-.265),stance.weight):walkZ;
  let bootYaw=s*.12+pose.sweep*.23*(1-(blade?.weight||0))+(gait?.bank||0)*.27+
    (step?step.turn*step.weight*(leading?.18:1):0);
  if(gait){
    // Undo just the pelvis sway and twist. The hip and knee are free to
    // move over a planted boot. Keep scripted attack steps independent.
    const weight=(1-(blade?.weight||stance?.weight||0))*(1-guardWeight)*(1-gait.dashDrive)*
      (1-pose.power*(1-gait.walkingAttack));
    const angle=gait.hipTurn*weight, c=Math.cos(angle),sn=Math.sin(angle);
    const roll=(.098*Math.sin(solePitch)+(solePitch<0?-.069:.189)*(1-Math.cos(solePitch)))*weight;
    const x=footX-(gait.shift+s*.070*m)*weight+roll*Math.sin(bootYaw);
    z+=roll*Math.cos(bootYaw);
    footX=c*x-sn*z;
    z=sn*x+c*z;
    bootYaw-=angle;
  }
  // An optional scripted kick lifts the right foot to hip height.
  const kickWeight=s===1&&!mounted?clamp(pose.kick||0):0;
  if(kickWeight){y=mix(y,hip-.10,kickWeight);z=mix(z,.64,kickWeight)}
  const hY=hip-.01;
  const dy=y-hY,dz=z,span=Math.hypot(dy,dz)||1,dx=gait?footX-hipX:0;
  const slack=.459*.459-(span*span+dx*dx)/4;
  // Ease into extension instead of snapping to a rigid knee at full reach.
  const bend=Math.sqrt(gait&&!blade ? .004+.5*(slack+Math.hypot(slack,.012)) : Math.max(.008,slack));
  const knee=[mounted?s*.49:hipX+s*.015+dx*.52,hY+.5*dy+dz/span*bend,dz*.5-dy/span*bend];
  const thighSpread=knee[0]-hipX;
  const shinSpread=gait?footX-knee[0]:0;
  const upper=Math.atan2(-knee[2],gait?Math.hypot(hY-knee[1],thighSpread):hY-knee[1]);
  const lower=Math.atan2(knee[2]-z,gait?Math.hypot(knee[1]-y,shinSpread):knee[1]-y);
  const thighRoll=gait?Math.atan2(thighSpread,hY-knee[1]):
    mounted?Math.atan2(thighSpread,Math.hypot(knee[1]-hY,knee[2])):s*.025;
  const shinLength=Math.hypot(knee[1]-y,z-knee[2],shinSpread);
  const shinRoll=gait?Math.atan2(shinSpread,knee[1]-y):0;
  if(!skirt){
    const thighLength=Math.hypot(knee[0]-hipX,knee[1]-hY,knee[2]);
    const pants=trousers(thighLength,shinLength);
    node(g,[hipX,hY,0],()=>{
      bendSkin(g,pants,p.pants,pants.joint,lower-upper,0,gait?Math.sin(shinRoll-thighRoll)*shinLength*.64:0);
      if(!mounted){
        const y=-.035+.033*Math.sin(phase*tau+s)*m;
        const height=s<0 ? .62 : p.binding ? .79 : .70;
        draw(g,splitLinenPanel,s<0?p.dark:p.coat,-s*.031,y,.134,s*.85,height,1,'cloth');
        if(p.binding)draw(g,linenHemBorder,p.binding,-s*.031,y,.144,s*.85,height,1,'cloth');
        else if(s>0)draw(g,seam,p.inner,.048,y-.01,.182,.40,.58,.72,'cloth');
      }
    },upper,0,thighRoll);
  }
  node(g,knee,()=>{
    const base=-shinLength+.103;
    if(skirt)draw(g,dressStocking,p.pants,0,base,0,1,Math.min(.60,shinLength/.46),1,'cloth');
    if(p.travelBoot==='tall'){
      draw(g,courierBoot,p.hide,0,base,0,1,1,1,'leather');
      draw(g,bevel,p.belt,0,base+.226,.009,.114,.19,.109,'leather');
      draw(g,clasp,p.gold,s*.078,base+.224,.087,.35,.35,.28,'metal');
    }else if(p.travelBoot==='wrap'){
      const height=skirt?.71:1;
      if(!skirt)draw(g,wovenGaiter,'#ac9b79',0,base,0,1,1,1,'cloth');
      draw(g,scholarBoot,p.hide,0,base,0,1,height,1,'leather');
      if(!skirt)g.beam(-s*.078,base+.124,.069,s*.073,base+.181,.077,.019,'#7d6c58');
    }else if(p.boot)bootEquipment(g,p,base,s);
    else{
      draw(g,longBoot,p.hide,0,base,0,.96,.91,1,'leather');
      if(p.greave)draw(g,longBoot,p.greave,0,base+.047,.012,1.04,.66,1.07,'metal');
      draw(g,bevel,p.wrapping,0,base+.087,0,.093,.21,.095);
      draw(g,bevel,p.bootTrim||p.gold,0,base+.110,0,.097,.096,.103,'metal');
    }
  },lower,0,shinRoll);
  node(g,[footX,y,z],()=>{
    const bootWidth=p.travelBoot==='wrap'?.94:1;
    const sandal=p.boot==='set'||p.bootTrophy==='jezebel'||p.bootTrophy==='dragon'||p.bootUnique==='swiftSoles';
    const upper=p.bootUnique==='stormSandals'?'#343857':p.bootLeather||p.hide;
    draw(g,pilgrimBootSole,p.travelBoot?p.belt:p.dark,0,0,0,bootWidth,1,1,'leather');
    draw(g,pilgrimBootUpper,sandal?p.skin:upper,0,0,0,bootWidth,sandal?.70:1,1,sandal?'skin':'leather');
    if(p.boot==='warder'&&!sandal&&!p.bootUnique)
      draw(g,pilgrimBootUpper,p.bootTrim,0,.013,.037,bootWidth*.86,.99,.72,'metal');
    for(const offset of [-.015,.014]){
      g.beam(-.040,.076+offset*.63,.066-offset,.040,.079+offset*.63,.069-offset,p.boot?.012:.006,p.bootLight||p.wrapping);
    }
  },solePitch,bootYaw);
}

const guard=loft([[-.156,.021,.027],[-.08,.028,.034],[0,.036,.041],[.079,.026,.032],[.143,.012,.021]],8);
const handle=loft([[-.185,.031,.029],[-.119,.028,.027],[.001,.024,.023],[.037,.033,.030]],8);
const bowBranch=loft([[.008,.026,.027],[.173,.029,.026,.030],[.31,.024,.023,.038],[.442,.018,.017,-.027],[.54,.009,.010,-.109]],8);
const bowRecurve=loft([[.008,.027,.026],[.158,.025,.030,-.011],[.307,.029,.028,.068],[.413,.022,.022,.042],[.493,.017,.018,-.127],[.54,.009,.010,-.109]],8);
const bowLimb=loft([[.008,.032,.028],[.156,.034,.033,.066],[.313,.031,.024,.071],[.424,.024,.023,-.028],[.54,.009,.010,-.109]],8);
const swordWidths={watchman:1,scout:.77,cantor:.87,warder:1.14,kindler:1.02,wayfarer:.86,set:1.07};
const swordGuard={watchman:.025,scout:.015,cantor:.045,warder:-.021,kindler:.065,wayfarer:-.034,set:.044};
const wandGem=loft([[-.116,.004,.004],[-.050,.065,.055],[.036,.069,.060],[.116,.004,.004]],5);
const lampBlade=loft([
  [.030,.027,.016],[.122,.078,.027],[.321,.114,.027,.016],[.571,.103,.021,.064],
  [.746,.071,.016,.112],[.898,.044,.010,.152],[.961,.003,.002,.155]
],6);
const splitBlade=loft([
  [.028,.034,.017],[.154,.114,.024],[.363,.114,.025],[.584,.119,.027],[.673,.114,.018]
],6);
const splitTip=loft([
  [.587,.055,.023],[.668,.047,.022,.005],[.743,.037,.018,.022],
  [.881,.022,.013,.033],[.964,.002,.002,.035]
],6);
const finger=loft([[-.058,.014,.019],[-.032,.023,.026],[.020,.021,.021],[.048,.009,.010,.007]],8);

// The groove down the middle of the blade, sunk in shadow on either face.
const bladeFuller=loft([[.115,.004,.0225],[.150,.021,.0232],[.30,.022,.0236],[.46,.019,.0232,.006],
  [.60,.013,.0206,.014],[.70,.003,.0170,.021]].map(([y,w,d,x=0])=>[y,w,d,0,x]),8);
const bladeTints={rare:['#587083','#c2d6e0'],epic:['#4456b4','#b9c7ff'],
  legend:['#a87732','#ffe2a0'],set:['#a89a76','#fff6dc'],transcend:['#8c2430','#ffb6a4'],origin:['#86b8c8','#c4f8ff']};
const weaponMakers={
  sword:brandSeals.flint,greatsword:brandSeals.kiln,bow:familySeals.scout,wand:brandSeals.hail,
  scales:gearRelief([[[-.77,.45],[.77,.45]],[[0,.67],[0,-.73]],
    [[-.58,.45],[-.80,-.35],[-.35,-.35],[-.58,.45]],[[.58,.45],[.35,-.35],[.80,-.35],[.58,.45]]])
};

function weaponMarks(g,p,piece,weapon,y,z,size){
  gearMark(g,p,piece,0,y,z,size);
  const motif=piece?.motifWeapon;
  if(motif!==weapon&&Object.hasOwn(weaponMakers,motif)){
    // A class change keeps its weapon silhouette and the item's original maker's seal.
    draw(g,weaponMakers[motif],accentOf(piece),0,y-size*2.30,z-.001,size*.75,size*.75,size*.75,'metal');
  }
}

function drawNamedBlade(g,kind,width,length,metal,bright,badge){
  if(kind==='lampblade'){
    draw(g,lampBlade,metal,0,0,0,width,length,1,'metal');
    g.beam(.102*width,.18*length,.034,.175*width,.55*length,.025,.024,bright);
    g.beam(.175*width,.55*length,.025,.189*width,.81*length,.014,.024,bright);
    for(const [x,y] of [[-.16,.112],[-.194,.176],[-.177,.239]]){
      node(g,[x*width,y*length,.015],()=>draw(g,wandGem,badge,0,0,0,.47,.38,.48,'metal'),0,0,.48);
    }
  }else{
    draw(g,splitBlade,metal,0,0,0,width,length,1,'metal');
    for(const s of [-1,1]){
      draw(g,splitTip,bright,s*.062*width,0,0,s*width,length,1,'metal');
      g.beam(s*.065*width,.16*length,.028,s*.094*width,.61*length,.030,.017,badge);
    }
  }
}

// Separate, closed inlays let the edges catch the key light on either face.
// Each profile runs from the guard to the existing tip. The cut, reach and
// hand animation therefore continue to use the same physical landmarks.
const regaliaEdges={
  crown:[[0,.042],[.10,.138],[.17,.098],[.22,.119],[.68,.103],[.83,.081],[1,.002]],
  flame:[[0,.039],[.13,.123],[.23,.151],[.31,.103],[.58,.115],[.80,.082],[.92,.047],[1,.002]],
  leaf:[[0,.042],[.13,.131],[.24,.076],[.44,.089],[.71,.141],[.83,.123],[1,.002]],
  spear:[[0,.038],[.07,.11],[.18,.058],[.32,.132],[.62,.146],[.84,.063],[1,.002]],
  saw:[[0,.04],[.13,.119],[.24,.155],[.29,.087],[.40,.139],[.45,.082],[.57,.127],[.63,.085],[.80,.076],[1,.002]],
  fork:[[0,.039],[.16,.137],[.23,.106],[.66,.086],[.82,.044],[1,.002]]
};
function forgedEdge(name){
  const bands=[[1,.037],[.83,.046],[.58,.062],[.24,.079]];
  return bands.map(([width,depth])=>loft(regaliaEdges[name].map(([y,w])=>{
    const z=name==='flame'?.155*y*y:0;
    return [y,w*width,depth*(y===1?.04:y>.8?.66:1),z];
  }),4));
}
const regaliaBlades=Object.fromEntries(Object.keys(regaliaEdges).map(k=>[k,forgedEdge(k)]));
// Curved, tapering plumes are reused on the guard, bow limbs and scepter.
const plume=loft([[0,.012,.009],[.060,.045,.028,0,.027],[.140,.048,.022,0,.074],
  [.237,.024,.013,0,.120],[.322,.002,.002,0,.137]],4);
const crest=loft([[-.137,.002,.002],[-.011,.083,.067],[.047,.062,.056],[.155,.002,.002]],5);
const bowCrest=loft([[.07,.019,.012,.013],[.224,.066,.046,.082],[.34,.061,.052,.127],
  [.474,.045,.042,.04],[.547,.039,.042,-.079],[.61,.027,.025,-.126],[.704,.002,.002,-.093]],5);

function radiantBlade(g,piece,pal,heavy,tip){
  const {kind,hue,core,trim,shadow}=pal;
  const curved=piece.unique==='lampblade';
  const fork=kind==='dawn'||kind==='star';
  const profile=curved?'flame':kind==='ember'?'saw':kind==='sun'?'spear':fork?'fork':kind==='leaf'||kind==='tide'?'leaf':'crown';
  const width=(heavy?1.81:1.18)*(pal.heroic?.77:1);
  const shades=[trim,shadow,hue,core];
  regaliaBlades[profile].forEach((mesh,i)=>draw(g,mesh,shades[i],0,.061,0,width,tip-.061,1,i>1?'jewel':'metal'));
  const spikes=fork||kind==='frost'||kind==='sun';
  if(spikes&&!pal.heroic)for(const side of [-1,1]){
    const scale=side*width;
    const y=tip*(fork?.53:.15),length=tip*(fork?1.28:.88);
    draw(g,plume,trim,.057*scale,y,0,.72*scale,length,1.35,'metal');
    draw(g,plume,hue,.057*scale,y,0,.65*scale,length*.96,1.95,'jewel');
  }
  draw(g,crest,trim,0,tip*.215,.007,width*.87,heavy?1.15:.91,1.27,'metal');
  draw(g,crest,hue,0,tip*.215,.007,width*.58,heavy?.94:.66,1.57,'jewel');
  const group=kind==='star'||kind==='dawn'?0:kind==='tide'||kind==='leaf'?1:2;
  const scale=(heavy?.17:.125)*(pal.heroic?.72:1);
  for(const side of [-1,1]){
    node(g,[side*width*.072,tip*.30,.044],()=>draw(g,filigreeFrames[group],trim,0,0,0,scale,scale*(group===1?1.48:1.16),scale*.62,'metal'),0,0,side*.26);
    if(!pal.heroic)for(const f of [.40,.58]){
      node(g,[side*width*.061,f*tip,.052],()=>draw(g,crest,f>.5?core:trim,0,0,0,.32,.36,.42,'metal'),0,0,side*.34);
    }
  }
}

function radiantGuard(g,pal,heavy){
  const w=(heavy?1.4:1)*(pal.heroic?.72:1);
  for(const s of [-1,1]){
    node(g,[s*.073*w,.057,0],()=>{
      draw(g,plume,pal.trim,0,0,0,s*w,w,1.3,'metal');
      draw(g,plume,pal.hue,0,.047,0,s*w*.82,w*.87,1.5,'jewel');
    },0,0,-s*.48);
  }
}

function radiantCrown(g,pal,scales){
  const {hue,trim,core,kind}=pal;
  const y=scales?.491:.545;
  const petal=kind==='leaf'||kind==='tide';
  for(const s of [-1,1]){
    draw(g,plume,trim,s*.045,.338,0,s*(petal?1.42:1.20),1.19,1.25,'metal');
    node(g,[s*.118,.389,.006],()=>{
      draw(g,plume,hue,0,0,0,s*.68,.72,1.6,'jewel');
    },0,0,-s*(petal?.54:.26));
  }
  draw(g,crest,hue,0,y,0,1.35,1.28,1.58,'jewel');
  draw(g,crest,core,0,y,0,.73,.88,1.91,'jewel');
  const scale=pal.heroic?.13:.165,style=kind==='star'?0:kind==='leaf'?1:kind==='ember'?2:3;
  draw(g,filigreeFrames[style],trim,0,y,.015,scale,scale*1.15,scale*.68,'metal');
  if(!pal.heroic)for(const side of [-1,1]){
    node(g,[side*.13,y,.004],()=>draw(g,filigreeFrames[(style+1)%4],trim,0,0,0,.074,.105,.046,'metal'),0,0,side*.38);
  }
}

function weapon(g,p,a,pose) {
  const evolved=a.evolved, edge=evolved?'#e9c078':'#a9bdc6';
  const piece=a.look?.weapon, family=gearKind(piece), grade=gradeOf(piece);
  const [metal,bright]=metalOf(piece), badge=accentOf(piece),level=adornment(piece);
  const named=piece?.unique==='lampblade'||piece?.unique==='splitEdge';
  const legend=a.role==='hero'&&piece?legendPalette(piece):null;
  if(a.weapon==='bow'){
    // The bow's charged shock spreads the hands apart. Only a shot
    // with fingers at the nock can pull the string back.
    const drawDistance=a.role==='hero'||a.opponent?.28*(pose.gesture?.draw||0):
      .20*chargePose(a)+.055*pose.power;
    if(pose.gesture?.aim&&g.worldPoint){
      // Aim along the bow's +Z axis. The drawing arm is rendered second,
      // so it can reach the exact nock even on a turning or mounted actor.
      g.rotateX(Math.PI*.5);
      steerBlade(g,{heading:a.angle||0,elevation:0,weight:pose.gesture.aim});
      g.rotateX(-Math.PI*.5);
      pose.nock=g.worldPoint(0,.004,-.113-.28*pose.gesture.anchor);
    }
    const branch=family==='scout'||family==='cantor'||family==='wayfarer'?bowRecurve:
      family==='warder'||family==='set'?bowLimb:bowBranch;
    for(const side of [-1,1]){
      node(g,[0,0,0],()=>{
        if(legend){
          draw(g,bowCrest,legend.trim,0,0,0,1.06,1,1.15,'metal');
          draw(g,bowCrest,legend.hue,0,.006,.01,legend.heroic?1:1.38,.97,.93,'jewel');
          draw(g,filigreeFrames[legend.kind==='star'?0:2],legend.trim,0,.31,.149,.063,.087,.053,'metal');
          if(!legend.heroic)node(g,[0,.224,.085],()=>{
            draw(g,plume,legend.trim,0,0,0,1.14,1.12,1.53,'metal');
            draw(g,plume,legend.core,0,.015,0,.92,1,1.87,'jewel');
          },.34,-Math.PI/2);
        }
        draw(g,branch,piece?metal:p.mantle,0,0,0,1+grade*.14,1,1+grade*.2,piece?'metal':undefined);
        if(piece){
          draw(g,bevel,badge,0,.176,.036,.044+grade*.006,.42,.038,'leather');
          g.beam(0,.47,-.052,0,.54+grade*.032,-.11,.017+grade*.007,bright);
          if(level)draw(g,wandGem,level===2?bright:badge,0,.295,.072,.36,.37,.40,'metal');
          if(family==='kindler'){
            node(g,[0,.386,.029],()=>draw(g,lock,badge,0,0,0,.75,1.07,.53,'metal'),.48,0,.16);
          }else if(family==='cantor'||family==='wayfarer'){
            g.beam(-.035,.24,.048,.033,.220,.047,.013,bright);
            g.beam(-.030,.272,.060,.031,.253,.061,.011,bright);
          }
        }
      },0,0,side===1?0:Math.PI);
      g.beam(0,.54*side,-.109,0,0,-.113-drawDistance,.0054,edge);
    }
    if(a.role==='hero')draw(g,bevel,p.belt||'#664733',0,0,0,.031,.56,.031,'leather');
    if(piece?.unique==='lampblade')draw(g,wandGem,badge,0,0,.052,.64,.56,.63,'metal');
    if(piece?.unique==='splitEdge')for(const s of [-1,1]){
      draw(g,wandGem,bright,0,s*.102,.042,.42,.48,.51,'metal');
    }
    weaponMarks(g,p,piece,a.weapon,.087,.062,.025);
    if(legend)g.legendSocket?.(a,[0,0,.055],[0,.704,-.093],[0,-.704,-.093]);
    if(a.role==='hero'||a.opponent?pose.gesture?.arrow&&drawDistance>.16:drawDistance>.04){
      g.beam(0,.004,-.11-drawDistance,0,.004,.34,.008,edge);
      g.beam(-.017,.004,.333,0,.004,.391,.007,edge);
      g.beam(.017,.004,.333,0,.004,.391,.007,edge);
    }
    return;
  }
  if(a.weapon==='wand'||a.weapon==='scales'||a.role==='seer'&&!a.weapon){
    const scales=a.weapon==='scales';
    draw(g,handle,p.hide,0,.09,0,scales?1.3:1,2.75,1);
    if(a.role==='hero')draw(g,bevel,p.belt||'#6d4d37',0,-.028,0,scales?.043:.037,.64,.036,'leather');
    draw(g,bevel,piece?metal:p.gold,0,.30,0,.050,.18,.050);
    if(scales){
      const span=(family==='warder'||family==='set'?.352:.295)+grade*.023;
      g.beam(-span,.369,0,span,.369,0,.018+grade*.004,piece?bright:p.goldLight);
      if(piece)draw(g,wandGem,badge,0,.391,0,.44,grade>=2?.65:.43,.37,'metal');
      // Pendulums trail the cast. Shorten the vertical projection to
      // preserve chain length as both pans swing forward together.
      const swing=pose.gesture?.swing||0;
      const panY=.365-.215*Math.cos(swing);
      for(const s of [-1,1]){
        const x=s*(span-.037),z=a.role==='hero'?.215*Math.sin(swing):s*(pose.follow*.095-(pose.transfer?.trail||0)),pan=piece?metal:p.gold;
        if(family==='watchman'||family==='warder'){
          g.beam(s*.062,.361,0,s*.204,.315,0,.022,metal);
          g.beam(s*.204,.315,0,s*.283,.369,0,.022,bright);
        }
        g.beam(x,.365,0,x-.088,panY,z,.006,piece?bright:p.goldLight);
        g.beam(x,.365,0,x+.088,panY,z,.006,piece?bright:p.goldLight);
        draw(g,mantle,pan,x,panY+.008,z,.113+grade*.013,.53,.109);
        if(legend){
          draw(g,crest,legend.hue,x,panY+.062,z,.87,.67,1.06,'jewel');
          draw(g,crest,legend.core,x,panY+.057,z,.43,.56,1.35,'jewel');
        }
        if(piece)draw(g,bevel,badge,x,panY+.007,z,.113+grade*.013,.17+level*.09,.109,'metal');
        if(level===2)draw(g,wandGem,bright,x,panY-.038,z,.27,.36,.27,'metal');
      }
      if(legend){
        const x=span-.037,z=.215*Math.sin(swing);
        radiantCrown(g,legend,true);
        g.legendSocket?.(a,[0,.491,0],[x,panY+.062,z],[-x,panY+.062,z]);
      }
      if(piece?.unique==='lampblade')draw(g,wandGem,badge,0,.446,0,.48,.56,.56,'metal');
      if(piece?.unique==='splitEdge')for(const s of [-1,1]){
        draw(g,wandGem,bright,s*.043,.428,0,.36,.53,.37,'metal');
      }
    } else {
      if(legend){
        radiantCrown(g,legend,false);
        g.legendSocket?.(a,[0,.285,0],[0,.545,0],[.216,.718,0]);
      }
      const col=badge||(evolved?'#b9f9d1':'#b6c8e2');
      draw(g,mantle,piece?bright:p.goldLight,0,.348,0,.065,.50,.063);
      if(family==='wayfarer'||family==='scout'){
        node(g,[.020,.407,0],()=>draw(g,bowRecurve,metal,0,0,0,1.4,.32,1.12,'metal'),0,0,-1.24);
        draw(g,sphere,col,0,.459,0,.070,.083,.072,'metal');
      }else{
        const faceted=family==='cantor'||family==='warder'||family==='set';
        if(faceted)draw(g,wandGem,col,0,.457,0,1+grade*.15,1+grade*.16,1+grade*.15,'metal');
        else draw(g,sphere,col,0,.431,0,.062+grade*.016,.102+grade*.017,.057+grade*.015);
        for(const s of [-1,1])g.beam(0,.337,0,s*(.070+grade*.028),.458+grade*.037,0,.012,piece?metal:p.gold);
        if(family==='kindler'){
          draw(g,mantle,metal,0,.391,0,.112,.39,.104,'metal');
          for(const s of [-1,1])node(g,[s*.070,.403,.035],
            ()=>draw(g,lock,bright,0,0,0,.46,1.12,.49,'metal'),-.18,0,-s*.48);
        }
      }
      if(level)draw(g,bevel,bright,0,.302,0,.062,.27+level*.13,.063,'metal');
      if(piece?.unique==='lampblade')draw(g,bevel,badge,0,.339,0,.081,.26,.081,'metal');
      if(piece?.unique==='splitEdge')for(const s of [-1,1]){
        draw(g,wandGem,bright,s*.086,.367,0,.28,.64,.40,'metal');
      }
    }
    weaponMarks(g,p,piece,a.weapon,.291,.057,.023);
    return;
  }
  const heavy=a.weapon==='greatsword', w=heavy?1.55:1;
  draw(g,handle,p.hide,0,0,0,w,w,w);
  if(a.role==='hero'){
    draw(g,bevel,p.belt||'#694936',0,-.074*w,0,.031*w,.60*w,.030*w,'leather');
    for(const y of [-.122,.014])draw(g,bevel,p.gold,0,y*w,0,.033*w,.069*w,.031*w,'metal');
  }
  draw(g,sphere,piece?.trophy==='sin'?'#4566a5':piece?bright:p.goldLight,0,-.164*w,0,.033*w,.042*w,.034*w);
  if(piece){
    const sweep=swordGuard[family],width=(heavy?.250:.159)+grade*.019;
    for(const s of [-1,1]){
      g.beam(0,.061,0,s*width,.061+sweep,0,.048+grade*.008,metal);
      draw(g,wandGem,bright,s*width,.061+sweep,.005,.32,.30+grade*.08,.43,'metal');
    }
  }else node(g,[0,.051,0],()=>draw(g,guard,p.gold,0,0,0,1,heavy?1.62:1,1,'metal'),0,.12,Math.PI*.55);
  const length=(heavy?1.86:1.38)+grade*.045;
  const width=w*(heavy?1.06:.83)*(swordWidths[family]||1)*(1+grade*.10);
  const activeEden=a.utility?.kind==='sword'&&a.utility.bladeReachScale?a.utility:null;
  const imbue=a.weapon==='sword'&&(a.edenBlade??activeEden);
  const tip=length*(named?.962:.942);
  const endY=imbue ? .061+(tip-.061)*(imbue.bladeReachScale??1) : tip;
  const endX=imbue?edenTipOffset(imbue.frost)*width:0;
  const endZ=!imbue&&piece?.unique==='lampblade' ? .155 : 0;
  a.captureBlade?.(g,a,.061,endY,endZ,endX);
  if(imbue){
    drawEdenBlade(g,width,endY,imbue.frost,a.reducedMotion?0:(a.phase||0)*tau);
  }else if(legend){
    radiantBlade(g,piece,legend,heavy,tip);
  }else if(named){
    drawNamedBlade(g,piece.unique,width,length,metal,bright,badge);
  }else{
    const tint=piece?.trophy==='sin'?[metal,bright]:bladeTints[piece?.rar];
    draw(g,pilgrimBlade,tint?.[0]||(evolved?'#8a5c38':'#435668'),0,0,0,width,length,1.23,'metal');
    draw(g,pilgrimBladeBevel,tint?.[1]||edge,0,0,0,width,length,1.23,'metal');
    draw(g,bladeFuller,tone(tint?.[0]||(evolved?'#8a5c38':'#435668'),.42,1.2),0,0,0,width,length,1.23,'leather');
  }
  if(legend){
    radiantGuard(g,legend,heavy);
    const guardScale=heavy?1.4:1;
    g.legendSocket?.(a,[0,.061,0],[endX,endY,endZ],[.343*guardScale,.057+.222*guardScale,0]);
  }
  if(level||piece?.trophy==='sin'||family==='set'){
    const inset=piece?.trophy==='sin'||family==='set';
    g.beam(0,.16*length,.030,0,(inset?.82:.54)*length,.025,.015+level*.006,inset?bright:badge);
    if(level===2)draw(g,wandGem,bright,0,.222,.04,.44,.52,.4,'metal');
  }
  weaponMarks(g,p,piece,a.weapon,.252*length,legend ? .084 : .041,heavy?.043:.031);
  draw(g,bevel,p.dark,0,.046,0,.046,.32,.049,'metal');
  draw(g,clasp,badge||(evolved?'#f9eaab':p.goldLight),0,.052,.052,.36+grade*.13,.43+grade*.09,.40,'metal');
}

const shoulder=loft([[-.122,.40,.54],[-.081,.87,.93],[-.016,1,1],[.058,.88,.89],[.112,.49,.58],[.122,.244,.30]],10);
function cutPlate(p,a){
  const facet=1-.036*(.5-.5*Math.cos(a*6));
  p[0]*=facet;p[2]*=facet;
  p[1]+=.013*Math.sin(a)-.029*Math.max(0,Math.cos(a))**4;
  return p;
}
const pauldronHem=loft([[-.067,.126,.121,-.004],[-.056,.146,.140,0],
  [-.042,.156,.148,.004],[-.030,.151,.143,.004]],16,cutPlate);
const armorInlay=loft([
  [-.058,.007,.003],[-.026,.050,.009],[.010,.060,.013],
  [.046,.038,.010],[.070,.005,.003]
],8,([x,y,z],a)=>[x,y,z+.006*Math.max(0,Math.cos(a))**4]);
const brace=loft([[-.190,.054,.059],[-.181,.059,.066],[-.132,.065,.071],
  [-.079,.079,.079],[-.058,.081,.082],[-.042,.073,.074]],12,([x,y,z],a,i)=>
  [x,y+(i<2?-.012:.010)*Math.cos(a),z]);
const armCuffs={travel:[.073,.10,.078],cloth:[.078,.13,.083],armored:[.091,.23,.096]};
function pilgrimHand(g,p,a,side,grip){
  const scale=a.gender==='female'?.94:1;
  g.scale(scale,scale,scale);
  draw(g,palm,p.skin,0,0,0,1,1,1,'skin');
  for(let i=0;i<4;i++){
    const x=side*(i-1.5)*.021, length=[.74,.79,.72,.59][i];
    node(g,[x,-.066+Math.abs(x)*.11,.017],()=>{
      draw(g,finger,p.skin,0,-.011,0,.49,length,.52,'skin');
    },-grip*.80-.10,0,-x*.62);
  }
  node(g,[-side*.036,-.024,.026],()=>draw(g,finger,p.skin,0,0,0,.72,.86,.74,'skin'),-.30,0,-side*.29);
}
function travelHand(g,p,a,side,curl){
  const size=a.gender==='female'?.94:1;
  g.scale(size,size,size);
  draw(g,palm,p.skin,0,0,0,.96,1,.96,'skin');
  for(const [digit,length] of [.92,1,.91,.70].entries()){
    const x=side*(digit-1.5)*.020;
    node(g,[x,-.058+Math.abs(x)*.18,.018],()=>{
      draw(g,finger,p.skin,0,-.009,0,.44,.59*length,.48,'skin');
      node(g,[0,-.033*length,.006],()=>draw(g,finger,p.skin,0,-.007,0,.39,.43*length,.43,'skin'),-.15-.60*curl);
    },-.17-.72*curl,0,-x*(1-curl));
  }
  node(g,[-side*.034,-.020,.024],()=>draw(g,finger,p.skin,0,-.008,0,.67,.68,.70,'skin'),-.44-.22*curl,0,-side*(.30+.32*curl));
}
function fieldHand(g,p,a,side){
  const size=a.gender==='female'?.94:1;
  draw(g,handShape,p.skin,0,-.008,0,.79*size,.89*size,.83*size,'skin');
  node(g,[-side*.032,-.029,.028],()=>draw(g,finger,p.skin,0,0,0,.66,.70,.70,'skin'),-.38,0,side*.32);
}
// Convert a world direction or point to the current joint's local space,
// accounting for the non-uniform scale of the torso under compression.
function localVector(g,dx,dy,dz,point=false){
  const origin=g.worldPoint(0,0,0);
  const axis=(x,y,z)=>g.worldPoint(x,y,z).map((value,index)=>value-origin[index]);
  const x=axis(1,0,0),y=axis(0,1,0),z=axis(0,0,1);
  if(point){dx-=origin[0];dy-=origin[1];dz-=origin[2]}
  const local=(a,b)=>dx*(a[1]*b[2]-a[2]*b[1])+dy*(a[2]*b[0]-a[0]*b[2])+dz*(a[0]*b[1]-a[1]*b[0]);
  const det=point?x[0]*(y[1]*z[2]-y[2]*z[1])+x[1]*(y[2]*z[0]-y[0]*z[2])+x[2]*(y[0]*z[1]-y[1]*z[0]):1;
  const divisor=Math.abs(det)>1e-9?det:1;
  return [local(y,z)/divisor,local(z,x)/divisor,local(x,y)/divisor];
}
function steerBlade(g,sword){
  if(!sword?.weight||!g.worldPoint)return;
  const flat=Math.cos(sword.elevation);
  const [lx,ly,lz]=localVector(g,Math.sin(sword.heading)*flat,Math.sin(sword.elevation),Math.cos(sword.heading)*flat);
  const heading=Math.atan2(lx,lz);
  g.rotateY(heading);
  g.rotateX(Math.atan2(Math.hypot(lx,lz),ly)*sword.weight);
  g.rotateY(-heading);
}
// Align the upper arm's local wrist/elbow frame with the desired frame.
// The elbow points out and back as the hand draws to the cheek. Blending
// positions before solving avoids a hinge flip when the wrist passes
// directly in front of the shoulder.
function solveArm(target,socket,pose,up,yaw,spread,elbow,side,grip){
  const pull=grip?pose.grips.edge.weight:pose.gesture.pull;
  const wrist=.17*pose.follow*side,c=Math.cos(.11),s=side*Math.sin(.11);
  const upper=[side*.012,-.226,.016];
  const [bx,height,depth]=grip?[side*.003,-.045,.029]:[0,-.035,.009];
  const by=-.217+height*Math.cos(wrist)-depth*Math.sin(wrist);
  const bz=.008+height*Math.sin(wrist)+depth*Math.cos(wrist);
  function fingers(bend){
    const reach=by*Math.sin(bend)+bz*Math.cos(bend);
    return [upper[0]+c*bx+s*reach,-.226+by*Math.cos(bend)-bz*Math.sin(bend),.016+c*reach-s*bx];
  }
  function posed([x,y,z]){
    const height=y*Math.cos(up)-z*Math.sin(up),depth=y*Math.sin(up)+z*Math.cos(up);
    const width=x*Math.cos(yaw)+depth*Math.sin(yaw);
    return [width*Math.cos(spread)-height*Math.sin(spread),width*Math.sin(spread)+height*Math.cos(spread),
      depth*Math.cos(yaw)-x*Math.sin(yaw)];
  }
  const hand=posed(fingers(elbow)).map((v,i)=>mix(v,target[i]-socket[i],pull));
  const pole=posed(upper),lift=pose.gesture?.anchor||0;
  // A low, outward elbow keeps both forearms clear of the breastplate.
  pole[0]=mix(pole[0],grip?side*.122:.22,pull);
  pole[1]=mix(pole[1],grip?-.21:-.17+.20*lift,pull);
  pole[2]=mix(pole[2],grip?-.043:.11,pull);
  const ax=upper[0]*c-.016*s+bx,ay=-.226,az=upper[0]*s+.016*c;
  const aLen=Math.hypot(ay,az),bLen=Math.hypot(by,bz);
  const cosB=(Math.hypot(...hand)**2-ax*ax-aLen*aLen-bLen*bLen)/(2*aLen*bLen);
  const bend=-Math.acos(clamp(cosB,-1,1))-Math.atan2(ay*bz-az*by,ay*by+az*bz);
  // Yaw/pitch align a frame's +Z axis to the hand. Its remaining roll is
  // the projected elbow direction around that axis.
  function frame([x,y,z],[px,py,pz]){
    const heading=Math.atan2(x,z),pitch=-Math.atan2(y,Math.hypot(x,z));
    const right=px*Math.cos(heading)-pz*Math.sin(heading);
    const forward=px*Math.sin(heading)+pz*Math.cos(heading);
    return {heading,pitch,roll:Math.atan2(py*Math.cos(pitch)+forward*Math.sin(pitch),right)};
  }
  return {bend,from:frame(fingers(bend),upper),to:frame(hand,pole)};
}

// Author the hand path in chest space. The two fists of a greatsword
// share one hilt, including during the change of guard between cuts.
function bladeGrips(g,a,pose,m,cycle){
  if(!g.worldPoint||!pose.carry)return null;
  const edge=bladeHeading(pose.sword??pose.gesture?.edge,bladeHeading(pose.guard,pose.carry));
  if(!edge?.weight)return null;
  const flat=Math.cos(edge.elevation);
  const axis=localVector(g,Math.sin(edge.heading)*flat,Math.sin(edge.elevation),Math.cos(edge.heading)*flat);
  const scale=Math.hypot(...axis)||1;
  const [x,y,z]=axis.map(v=>v/scale);
  const drive=pose.sword?.drive??pose.gesture?.drive??0;
  const reach=Math.sin(Math.PI*drive)*pose.power;
  const move=m*(1-pose.power)*(1-(pose.guard?.weight||0));
  const lift=(pose.sword?.load??0)*(1-drive)*pose.power;
  const over=pose.sword?.over||0;
  const high=(pose.guard?.lift||0)*(pose.guard?.weight||0);
  const heavy=a.weapon==='greatsword';
  if(!heavy)return {
    edge,right:[.194+.188*x+.018*move+.16*over+.10*high,.405+.32*y+.064*lift-.11*move+.12*over+.64*high,
      .348+.113*reach+.054*z-.132*move+.067*cycle*move-.62*high]
  };
  // Leave room for flexion even with the cross-guard almost horizontal.
  // Restrict the shared centre first, so neither hand lets go at full reach.
  const gap=.073, cx=.024+.036*x,cy=.438+.209*y+.019*lift-.067*move+high;
  const reachLimit=side=>Math.sqrt(Math.max(.05,
    .473**2-(cx+side*(gap*x-.273))**2-(cy+side*gap*y-.565)**2))-side*gap*z;
  const cz=Math.min(.283+.038*reach-.027*move,reachLimit(1),reachLimit(-1));
  const grip=side=>[cx+side*gap*x,cy+side*gap*y,cz+side*gap*z];
  return {edge,left:grip(-1),right:grip(1)};
}

function arm(g,p,a,s,m,cycle,pose,dash,gait,flinch){
  const bow=a.weapon==='bow',caster=a.weapon==='scales'||a.weapon==='wand'||a.role==='seer'&&!a.weapon;
  const c=chargePose(a), armed=!a.peaceful&&!a.unarmed, equipped=armed&&(bow?s<0:s>0);
  let up=-.18+.58*cycle, elbow=-.66-.24*cycle;
  let spread=s*(.16+m*.13), yaw=.0;
  if(gait){
    up=-.14+cycle*mix(.53,.74,gait.run)+gait.breath*.045;
    elbow=-.31-gait.run*.62-.22*cycle;
    spread=s*(.092+m*.088+gait.run*.034);
  }
  if(armed&&bow){
    const travel=gait?Math.max(between(m,0,.86),gait.dashDrive)*.76*(1-c)*(1-pose.power):0;
    up=mix(-1.12-c*.13-pose.follow*.09,up-.32,travel);
    elbow=mix(s<0?-.23:-.81-c*1.05+pose.follow*.61,elbow,travel);
    spread=mix(s*(.16+(s>0?c*.49:.045)),spread,travel);
    yaw=mix((s<0?.21:-.24)-s*.30*pose.follow,0,travel);
    if(a.role==='hero'){
      const ready=1-travel;
      up=mix(up,s<0?-.90-.18*c:-.64-.14*c,ready);
      elbow=mix(elbow,s<0?-.54-.11*c:-1.13-.60*c,ready);
      yaw=mix(yaw,s<0?.52-.25*c:-.80+.12*c,ready);
      spread=mix(spread,s<0?-.09-.10*c:.09+.22*c,ready);
    }
  }else if(equipped){
    up=-.32+(gait?mix(.31,.46,gait.run):.26)*cycle+pose.lift+c*(caster?-.36:-.93)+dash*.74;
    elbow=-.61-c*.57+.27*pose.follow-(gait?.run||0)*.19;
    yaw=pose.sweep*(caster?.71:1.65)-c*.36;
    spread=.21+pose.power*(.33+.36*pose.follow)+c*.29;
  }else{
    up-=pose.follow*(caster?1.02:.42)+c*.36-dash*.51;
    yaw=pose.sweep*.48;spread+=s*pose.power*.33;
    if(a.weapon==='greatsword'&&c>.02){
      up-=c*.57;
      elbow-=c*.63;
      spread+=c*.32;
    }
  }
  if(gait){
    const kick=(gait.launch*.28+gait.land*.43)*(1-pose.power);
    up+=s*kick;
    spread+=s*(.26*gait.land+.084*Math.abs(gait.bank));
    elbow-=.15*gait.settle;
  }
  // In the equipment preview keep the glowing crown clear of the face.
  if(equipped&&a.showcase&&(bow||caster)){
    yaw+=a.showcase.armYaw;up+=a.showcase.pitch;spread+=a.showcase.spread;
  }
  const guard=pose.guard, carry=pose.carry;
  let shoulderX=0,shoulderY=0,shoulderZ=0;
  for(const hold of [carry,guard]){
    if(!hold)continue;
    const weight=equipped?hold.weight:hold.weight*(1-(pose.sword?.weight||0));
    up=mix(up,equipped?hold.pitch:hold.offPitch,weight);
    elbow=mix(elbow,equipped?hold.elbow:hold.offElbow,weight);
    yaw=mix(yaw,equipped?hold.yaw:hold.offYaw??-hold.yaw*.28,weight);
    spread=mix(spread,equipped?hold.spread:hold.offSpread??-.21,weight);
    if(hold.shoulder){
      const [x,y,z]=hold.shoulder,blend=weight*(equipped?1:.64);
      shoulderX=mix(shoulderX,s*x,blend);
      shoulderY=mix(shoulderY,y,blend);
      shoulderZ=mix(shoulderZ,z,blend);
    }
  }
  const bladeArm=equipped?pose.sword:pose.sword?.offArm??pose.finisher?.offArm;
  if(bladeArm){
    const {pitch,elbow:bend,yaw:aim,spread:reach}=bladeArm;
    const weight=pose.sword.weight;
    up=mix(up,pitch,weight);
    elbow=mix(elbow,bend,weight);
    yaw=mix(yaw,aim,weight);
    spread=mix(spread,reach,weight);
  }
  if(a.mounted&&!equipped&&!bow){
    up=-.95;
    elbow=-.54;
    spread=s*.035;
  }
  const action=pose.gesture;
  if(action){
    const target=equipped?action.hand:action.off;
    up=mix(up,target.pitch,action.weight);
    elbow=mix(elbow,target.elbow,action.weight);
    yaw=mix(yaw,target.yaw,action.weight);
    spread=mix(spread,target.spread,action.weight);
  }
  const moment=pose.moment;
  if(moment&&armed&&!pose.carry){
    // Bow, staff and scales: one arm carries the weapon up, the other rests.
    const {raise,inspect}=moment,to=(v,w,k)=>mix(v,w,k);
    if(equipped){
      up=to(to(up,-1.18,inspect),-2.52,raise);elbow=to(to(elbow,-.98,inspect),-.26,raise);
      yaw=to(to(yaw,-s*.42,inspect),0,raise);spread=to(to(spread,s*.10,inspect),s*.20,raise);
    }else{
      up=to(up,.12,raise);elbow=to(elbow,-1.34,raise);yaw=to(yaw,s*.2,raise);spread=to(spread,s*.48,raise);
    }
  }
  const pickup=clamp(a.pickupPose)*(1-pose.power);
  if(s>0&&pickup){
    up=mix(up,.46,pickup);
    elbow=mix(elbow,-.10,pickup);
    spread=mix(spread,.21,pickup);
  }
  if(a.peaceful){
    const receive=clamp(a.receive);
    up=gait?mix(up,-.93,receive):-.11-receive*.82;
    elbow=gait?mix(elbow,-.85,receive):-.28-receive*.57;
  }
  if(gait&&s<0&&a.weapon==='sword'&&armed){
    const freeArm=(1-pose.power)*(1-c);
    up+=freeArm*(.41*dash-.26*gait.land);
    elbow-=freeArm*(.49*dash+.23*gait.land);
    spread-=freeArm*(.22*dash+.26*gait.land);
  }
  const heldGuard=gait?.brace||0;
  if(armed&&!bow&&heldGuard){
    up-=heldGuard*(equipped?.17:.27);
    elbow-=heldGuard*(equipped?.13:.36);
    spread-=s*heldGuard*.09;
  }
  if(flinch.weight&&!equipped){
    up-=flinch.weight*.45;
    elbow-=flinch.weight*.28;
    spread+=s*flinch.weight*.15;
  }
  if(a.reaction){
    // Socket, elbow and weapon all travel with the struck shoulder. The
    // other arm fans out a fraction later to recover balance.
    const near=Math.max(0,s*flinch.shoulder)+flinch.brace*.52;
    const trail=flinch.drag*(.73-.27*s*flinch.shoulder);
    shoulderY-=near*.085+trail*.038;
    shoulderZ-=near*.092-trail*.032;
    up+=near*.22-trail*(equipped?.47:.21);
    spread+=s*(trail*.52-near*.12);
    yaw-=s*near*.27+flinch.tilt*.46;
    elbow-=near*.55+flinch.catch*.31;
  }
  const armor=a.role==='hero'?armorKind(a.look?.armor):null;
  const leader=leaderStyle(a);
  const grade=gradeOf(a.look?.armor);
  const plated=leader?a.role==='balak'||a.role==='nicolas'&&s<0:
    a.role==='hero'?armor==='watchman'||armor==='warder'||armor==='set'||armor==='kindler'||(armor==='scout'||armor==='wayfarer')&&s<0:s<0;
  const shoulderBlend=1-(pose.sword?.weight||0);
  const extension=equipped?1:bow?-.85:a.weapon==='greatsword'?.69:-.53;
  const shrug=(pose.transfer?.rise||0)*extension;
  const thrust=(pose.transfer?.shoulder||0)*extension;
  const socket=[s*.273+shoulderX*shoulderBlend,.565+shoulderY*shoulderBlend+shrug,.006+shoulderZ*shoulderBlend+thrust];
  const grip=s>0?pose.grips?.right:pose.grips?.left;
  let drawArm;
  if(grip||s>0&&pose.nock&&action.pull){
    drawArm=solveArm(grip||localVector(g,...pose.nock,true),socket,pose,up,yaw,spread,elbow,s,grip);
    up=yaw=spread=0;
    elbow=drawArm.bend;
  }
  node(g,socket,()=>{
    if(drawArm){
      const {from,to}=drawArm;
      g.rotateY(to.heading);g.rotateX(to.pitch);
      g.rotateZ(to.roll-from.roll);
      g.rotateX(-from.pitch);g.rotateY(-from.heading);
    }
    const fitted=a.role==='hero'||leader&&a.role!=='balak';
    bendSkin(g,fitted?pilgrimSleeve:sleeveSkin,p.sleeve,-.226,elbow,.016,s*.012);
    if(plated) {
      node(g,[s*.021,.018,.002],()=>{
        const bulk=a.role==='balak'?(s<0?1.25:1.04):a.role==='nicolas'?.97:
          .88+grade*.070+(armor==='warder'?.23:armor==='set'?.13:armor==='kindler'?-.12:0);
        const leather=a.role==='hero'&&(armor==='scout'||armor==='wayfarer');
        draw(g,forgedShoulder,leather?p.hide:p.metal,0,0,0,bulk,1.03*bulk,bulk,leather?'leather':'metal');
        draw(g,pauldronHem,p.gold,0,-.028,0,1.045*bulk,.81,1.05*bulk,'metal');
        if(a.role==='balak'||armor==='warder'||armor==='set'){
          draw(g,pauldronHem,p.metal,s*.016,-.080,0,.88*bulk,.90,.90*bulk,'metal');
          draw(g,armorInlay,p.gold,s*.047,.069,.13,.96,.86,.74,'metal');
        }
        node(g,[s*.015,.039,.137],()=>draw(g,armorInlay,p.goldLight,0,0,0,.47,.53,.50,'metal'),.22,0,s*.32);
        if(grade>=2||adornment(a.look?.armor)){
          const favor=accentOf(a.look.armor);
          g.beam(s*.05,.11,.11,s*.16,.063,.115,.019,favor);
          g.beam(s*.05,.068,.145,s*.16,.031,.132,.016,favor);
        }
      },0,0,s*.12);
    } else if(a.role!=='hero'&&!leader){
      draw(g,shoulder,p.sleeve,s*.011,-.016,-.004,.109,.84,.116);
    }
    node(g,[s*.012,-.226,.016],()=>{
      const hero=a.role==='hero', travel=hero&&!armor||leader&&a.role!=='balak';
      const cuff=travel?hero?armCuffs.travel:armCuffs.cloth:armCuffs.armored;
      draw(g,forearm,p.skin,0,0,0,hero?.95:1,hero?.97:1,hero?.94:1,'skin');
      draw(g,brace,p.hide,0,0,.006,travel?.99:1.12,1,travel?1.03:1.12,'leather');
      draw(g,bevel,p.wrapping,0,-.156,.003,...cuff,'cloth');
      if(!travel)draw(g,bevel,p.gold,0,-.086,.008,hero?.099:.105,hero?.11:.14,hero?.098:.106,'leather');
      node(g,[0,-.217,.008],()=>{
        if(a.detail==='field'){
          fieldHand(g,p,a,s);
        }else if(hero){
          g.push();travelHand(g,p,a,s,(equipped||grip)?.87:armed&&bow?.68:.26+.42*m);g.pop();
        }else if(leader){
          g.push();pilgrimHand(g,p,a,s,equipped?1:.26+.42*m);g.pop();
        }else{
          draw(g,handShape,p.skin,0,0,0,.88,.96,.93,'skin');
          node(g,[s*.043,-.011,.035],()=>draw(g,finger,p.skinLight,0,0,0,.84,.93,.89,'skin'),-.33,0,-s*.38);
        }
        if(a.equipment&&!equipped)a.equipment(s,up+elbow+pose.follow*s*.17);
        if(equipped){
          const bladeTilt=bow?-.07:caster?.2+(action?.tilt??(pose.follow*.47-(pose.transfer?.rise||0)*9)):mix(1.05-.94*pose.follow,-.59,c);
          const bladeRoll=caster?.13+(action?.roll??-(pose.transfer?.trail||0)*1.5):bow?.14-.21*pose.power:.14+pose.sweep*.33-.77*pose.follow;
          node(g,hero?[s*.003,-.045,.029]:[0,-.043,.033],()=>{
            steerBlade(g,pose.grips?.edge??bladeHeading(pose.sword??action?.edge,bladeHeading(guard,carry)));
            if(a.showcase?.roll)g.rotateZ(a.showcase.roll);
            weapon(g,p,a,pose);
          },bladeTilt-up-elbow,-yaw*.24,s*bladeRoll);
        }
      },pose.follow*s*.17);
    },elbow,.11*s,0);
  },up,yaw,spread);
}

const clasp=loft([[-.07,.031,.025],[-.04,.060,.027],[.023,.064,.029],[.068,.027,.022]],8);
const eyeShape=loft([[-.013,.005,.003],[-.009,.021,.009],[0,.049,.016],[.011,.028,.011],[.015,.006,.004]],8);
const hoodShape=loft([
  [.039,.095,.095,-.017],[.101,.188,.156,-.020],[.214,.183,.177,-.036],
  [.348,.192,.185,-.021],[.437,.180,.166,-.013],[.516,.093,.102,-.012],[.548,.012,.009,-.037]
],14,(p,a,i)=>{
  const front=Math.max(0,Math.cos(a));
  // Recess the eye opening while keeping the upper cloth over the scalp.
  p[2]-=.083*front*(i===2||i===3?1:.24);
  p[1]+=.023*Math.sin(3*a);
  return p;
});
const crownBand=loft([[-.060,.154,.123,-.015],[-.041,.172,.142,-.010],
  [-.014,.178,.146,-.010],[.021,.170,.137,-.010]],18,(p,a,i)=>{
  const t=Math.max(0,Math.cos(a));
  p[1]+=.047*t**7+i*.007*Math.cos(a*4);
  return p;
});
const crownPoint=loft([[0,.031,.019],[.048,.031,.021],[.084,.022,.018,-.009],
  [.122,.016,.008,-.018],[.152,.002,.002,-.030]],7);
const collar=loft([[-.047,.144,.114],[-.022,.154,.124],[.027,.167,.136],[.049,.147,.111]],14,
    (p,a,i)=>[p[0],p[1]+.017*Math.sin(a*2+i*.8),p[2]]);
const chestLeather=loft([[-.081,.210,.157],[-.052,.208,.160],[.016,.216,.166],[.047,.200,.159]],14,
    (p,a)=>[p[0],p[1]+.030*Math.sin(a),p[2]]);
const sashRings=[
  [-.73,.032,.005,-.27],[-.58,.060,.012,-.237],[-.38,.081,.015,-.188],
  [-.24,.088,.019,-.137],[-.12,.072,.022,-.085],[.025,.060,.025,-.044]
];
// The cloth reuses its rest surface and topology. Refit positions and tangent
// normals in place as the shoulders and lower hem move at different rates.
function cloth(rest,sides,rings){
  return {rest,sides,rings,positions:new Float32Array(rest.positions.length),
    normals:new Float32Array(rest.normals.length)};
}
const capeSurface=cloth(pilgrimMantle,mantleGrid.sides,mantleGrid.rings);
const scarfSurface=cloth(loft(sashRings,10,([x,y,z],a,i)=>
  [x,i?y:y+.067*Math.abs(Math.sin(a)),z+.006*Math.cos(4*a)]),10,sashRings.length);
// Cut the lower panels of the same mantle pattern for each profession. The
// yoke, vertex count and weights remain identical in every action pose.
function tailorCape(width,hemline,stitches,pattern){
  const {sides,rings}=mantleGrid,positions=pilgrimMantle.positions.slice();
  const {indices}=pilgrimMantle,trim=[],body=[];
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const k=3*(i*sides+j),side=Math.sin(j*tau/sides),t=i/(rings-1),fall=(1-t)**1.6;
    positions[k]*=1+fall*(width-.89)-.115*Math.sin(t*Math.PI);
    positions[k+1]+=fall*(hemline(side)-.125*side);
    positions[k+2]+=.021*(1-t)*Math.cos(j*tau*6/sides);
    if(pattern==='tide'&&(i===2||i===3))positions[k+1]+=.057*Math.sin(j*tau*4/sides);
    if(pattern==='dawn'&&Math.abs(j-sides/2)===1&&Math.abs(i-4)===1){
      // Pull in the four notches between the rays.
      positions[k]+=.052*Math.sign(j-sides/2);
      positions[k+1]-=.074*Math.sign(i-4);
    }
  }
  // The turned edge and its triangular inlays share the cloth's topology.
  for(let i=0;i<indices.length;i+=3){
    const half=i/3-2*sides,stitch=half<0||half<2*sides&&stitches.includes(half%sides);
    const row=Math.floor(i/(6*sides));
    let woven=pattern==='tide'&&row===2;
    if(pattern==='dawn'){
      // Mirror the diagonals around the star, so each point tapers evenly.
      // The gold thread shares the same moving cloth and draw call as the hem.
      const x=Math.floor(i/6)%sides+.5-sides/2,y=row+.5-4;
      const distance=Math.abs(x)+Math.abs(y);
      woven=distance===1;
      if(distance===2){
        const start=indices[i]+(x<0?1:0)+(y<0?sides:0);
        const dx=Math.sign(x),dy=Math.sign(y)*sides;
        const [u,v]=x*y>0?[dx,dy]:[dy,dx];
        trim.push(start,start+u,start+v);
        body.push(start+u,start+u+v,start+v);
        i+=3;
        continue;
      }
    }
    (stitch||woven?trim:body).push(indices[i],indices[i+1],indices[i+2]);
  }
  return {...cloth({...pilgrimMantle,positions},sides,rings),
    trim:Uint16Array.from(trim),body:Uint16Array.from(body)};
}
const tailoredCapes={
  sword:tailorCape(1,x=>.185*Math.abs(x)-.028,[1,18,19]),
  greatsword:tailorCape(1.09,x=>.085*(1-x*x)**4,[0,6,13,19]),
  bow:tailorCape(.84,x=>.165+.208*x,[4,9,14,19]),
  wand:tailorCape(1.05,x=>.068*Math.cos(2*Math.PI*x)+.083*x*x,[3,7,11,15,19]),
  scales:tailorCape(.98,x=>.18*(1-Math.abs(x))-.04,[4,5,14,15])
};
const honorCapes={
  tide:tailorCape(.98,x=>.105+.108*x+.065*Math.cos(2*Math.PI*x),[],'tide'),
  dawn:tailorCape(1.15,x=>.26*Math.abs(x)-.055,[],'dawn')
};
// Paint the shadows of sewn folds once per garment dye. Keep the rest-space
// shading fixed to the weave while the animated normals catch the light.
const clothDyes=new WeakMap();
const walkingTunic={...travelTunic};
function dyedCloth(shape,dye){
  let palette=clothDyes.get(shape);
  if(!palette){palette=new Map();clothDyes.set(shape,palette)}
  if(palette.has(dye))return palette.get(dye);
  if(!/^#[\da-f]{6}$/i.test(dye)||palette.size>=24)return dye;
  const rgb=parseInt(dye.slice(1),16),p=shape.positions,paint=new Uint32Array(p.length/3);
  const tunic=shape===travelTunic||shape===walkingTunic;
  for(let i=0,k=0;i<paint.length;i++,k+=3){
    const x=p[k],y=p[k+1];
    const shade=tunic?
      .84+.18*between(y,.11,.37)-.15*between(y,.39,.56)+.040*Math.sin(42*x+4*y):
      .70+.35*between(y,-.74,.35)+.077*Math.cos(35*x-1.4*y)-.13*between(y,.32,.55);
    const channel=c=>Math.min(255,Math.round((c&255)*shade));
    // Beneath the belt the unarmored tunic closes with a gusset in the
    // trouser dye. The front panels remain separate to follow each stride.
    const base=shape===walkingTunic&&y<.01?0x465052:rgb;
    paint[i]=channel(base>>16)|channel(base>>8)<<8|channel(base)<<16;
  }
  palette.set(dye,paint);
  return paint;
}
function flex(surface,t,drift,curl,m,dash,side=0) {
  const {rest,sides,rings,positions,normals}=surface;
  for(let i=0;i<rings;i++){
    const falloff=1-i/(rings-1);
    for(let j=0;j<sides;j++){
      const k=3*(i*sides+j),angle=j*tau/sides;
      if(side){
        positions[k]=rest.positions[k]+falloff*(side*.11+curl+.083*Math.sin(t*6.2+i*.68+side));
        positions[k+1]=rest.positions[k+1]+falloff*(.19*m+.26*dash-side*.036);
        positions[k+2]=rest.positions[k+2]-falloff*(drift+.07*Math.sin(t*4.1+i*.9+side));
      }else{
        const fade=falloff**1.4;
        positions[k]=rest.positions[k]+fade*(curl+.046*Math.sin(t*4.2-i*.53+angle)*(.5+m));
        positions[k+1]=rest.positions[k+1]+fade*(.06*m+.30*dash+.085*Math.cos(angle*2+t*3.6+i*.43));
        positions[k+2]=rest.positions[k+2]-fade*(drift+.034*Math.sin(angle*5+i*.76));
      }
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const k=3*(i*sides+j);
    const before=3*(i*sides+(j+sides-1)%sides),after=3*(i*sides+(j+1)%sides);
    const bottom=3*(Math.max(0,i-1)*sides+j),top=3*(Math.min(rings-1,i+1)*sides+j);
    const ux=positions[after]-positions[before],uy=positions[after+1]-positions[before+1],uz=positions[after+2]-positions[before+2];
    const vx=positions[top]-positions[bottom],vy=positions[top+1]-positions[bottom+1],vz=positions[top+2]-positions[bottom+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.hypot(nx,ny,nz)||1;
    normals[k]=nx/length;normals[k+1]=ny/length;normals[k+2]=nz/length;
  }
}
function skirtDye(p){
  const c=p.cloth||p.coat||p.mantle;
  return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c:null;
}
function mantleCloth(g,p,a,t,m,dash,pose){
  const land=a.reducedMotion?0:Math.sin(Math.PI*clamp(a.dashLand));
  const curl=pose.sweep*.16+clamp(a.turn,-1,1)*.24+(pose.transfer?.trail||0)-land*.13;
  const drift=.29*m+.41*dash+pose.follow*.16+Math.abs(pose.transfer?.trail||0)*.71+.27*land;
  const cape=p.honorLook?honorCapes[p.honorLook]:a.role==='hero'?tailoredCapes[a.weapon]||tailoredCapes.sword:capeSurface;
  flex(cape,t,drift,curl,m,dash);
  const armor=armorKind(a.look?.armor), grade=gradeOf(a.look?.armor);
  const mantle=a.look?.armor?.legend==='mantle';
  const unique=a.look?.armor?.unique;
  const leader=leaderStyle(a);
  const travelCut=a.gender==='female'?[.92,.84]:[1.04,1.07];
  const cut=unique==='pilgrimCoat'?[1.22,1.18]:unique==='reedMail'?[.76,.67]:
    mantle?[1.24,1.17]:armor==='scout'?[.83,.82]:armor==='warder'?[1.11,.92]:
    armor==='cantor'||armor==='set'?[1.16,1.15]:p.binding?travelCut:leader?.cape||[1,1];
  node(g,[0,.44*(1-cut[1]),0],()=>{
    g.scale(cut[0]*(1+.035*grade),cut[1],1);
    const drawCloth=(indices,color,finish='cloth')=>g.mesh(cape.positions,cape.normals,indices,color,finish,cape.rest.positions);
    if(a.role!=='hero'&&!leader)drawCloth(cape.rest.indices,p.cloth);
    else{
      const hemColor=mantle&&!p.honorLook?'#efca84':p.edge||p.gold;
      drawCloth(cape.body||tailoredCapes.sword.body,dyedCloth(cape.rest,p.cloth));
      drawCloth(cape.trim||tailoredCapes.sword.trim,hemColor,'satin');
    }
  });
  const hem=.18+.11*Math.abs(curl);
  for(const side of leader?[-1]:[-1,1]){
    flex(scarfSurface,t,drift,curl,m,dash,side);
    node(g,[side*.066,.645-side*.017,-.096],()=>{
      g.scale(1,hem+(side>0?.77:.89),1);
      g.mesh(scarfSurface.positions,scarfSurface.normals,scarfSurface.rest.indices,
        dyedCloth(scarfSurface.rest,p.scarf),'satin',scarfSurface.rest.positions);
    });
  }
}

const helmDome=loft([
  [.373,.181,.160,-.029],[.412,.186,.165,-.028],[.465,.173,.148,-.030],
  [.511,.134,.111,-.033],[.537,.067,.055,-.041],[.549,.009,.008,-.043]
],14);
const cheekPlate=loft([[-.104,.015,.012],[-.082,.040,.016],[-.018,.054,.017],[.035,.049,.018],[.063,.031,.012]],5);
const chinGuard=loft([[.158,.065,.039,.084],[.184,.120,.058,.068],[.255,.160,.067,.054],[.276,.154,.066,.043]],10);
function helm(g,piece,p){
  const {trophy,unique}=piece,kind=gearKind(piece),[metal,light]=metalOf(piece),accent=accentOf(piece);
  const grade=gradeOf(piece),level=adornment(piece);
  if(unique==='thunderCrown'){
    draw(g,crownBand,metal,0,.405,.006,1.14,.82,1.18,'metal');
    for(const side of [-1,1]){
      node(g,[side*.134,.475,.071],()=>{
        draw(g,wandGem,accent,0,0,0,.69,1.25,.87,'metal');
        draw(g,wandGem,light,side*.060,.054,-.022,.44,.68,.46,'metal');
      },-.18,side*.17,-side*.34);
    }
    draw(g,wandGem,light,0,.498,.142,.61,.89,.73,'metal');
    draw(g,clasp,accent,0,.420,.167,.48,.48,.56,'metal');
  }else if(unique==='dewHood'){
    draw(g,hoodShape,'#457b92',0,.018,0,1.055,1.026,1.09,'cloth');
    draw(g,crownBand,light,0,.405,.016,1.14,.45,1.16,'metal');
    draw(g,wandGem,'#d0f5f5',0,.384,.176,.42,.53,.52,'metal');
    for(const s of [-1,1]){
      node(g,[s*.115,.228,.091],()=>draw(g,lock,'#568da2',0,0,0,1.13,2.04,.77,'cloth'),-.26,0,s*.37);
    }
  }else if(trophy==='eighth_king'||kind==='wayfarer'&&!trophy){
    const cloth=trophy?'#e5d6ae':'#b5a27f';
    draw(g,helmDome,cloth,0,-.027,0,1.04,1.04,1.11,'cloth');
    for(const i of [-1,0,1]){
      node(g,[0,.424+i*.038,0],()=>draw(g,crownBand,i===0&&trophy?light:cloth,0,0,0,1.115-i*.105,.61,1.12-i*.083,'cloth'),.09,0,-.20);
    }
  }else if(kind==='scout'&&!trophy){
    draw(g,helmDome,'#584f36',0,.066,-.006,1.02,.83,1.05,'leather');
    draw(g,crownBand,metal,0,.389,.019,1.08,.45,1.23,'metal');
    node(g,[.132,.453,-.071],()=>draw(g,lock,accent,0,0,0,.66,2.4+grade*.28,.62),-.79,.3,-.64);
  }else if(kind==='cantor'&&!trophy){
    draw(g,hoodShape,'#53517a',0,.011,.012,1.02,1.02,1.07,'cloth');
    draw(g,crownBand,light,0,.400,.014,1.075,.49,1.140,'metal');
    draw(g,crownPoint,metal,0,.42,.147,.62,.84+grade*.15,.72,'metal');
  }else{
    draw(g,helmDome,metal,0,0,0,1.048+grade*.015,1.02,1.06,'metal');
    draw(g,crownBand,light,0,.403,0,1.11,.63,1.13,'metal');
    if(kind==='warder'&&!trophy){
      draw(g,chinGuard,metal,0,.003,.036,1,1,1,'metal');
      draw(g,bevel,'#242b46',0,.301,.157,.161,.17,.029,'metal');
      g.beam(-.104,.267,.172,.104,.267,.172,.019,light);
    }else{
      draw(g,cheekPlate,metal,0,.347,.168,.35,.93,.62,'metal');
      for(const side of [-1,1]){
        node(g,[side*.164,.323,.060],()=>draw(g,cheekPlate,metal,0,0,0,1.06,1+grade*.04,1,'metal'),0,side*.53,-side*.13);
      }
    }
    if(trophy==='congregation'||kind==='watchman'&&!trophy||kind==='set'){
      const plume=kind==='set'?'#fff4d7':trophy?'#aa413f':'#8e493c';
      node(g,[0,.540,-.054],()=>draw(g,crestLock,plume,0,0,0,1.20,1.32+grade*.22,1.44,'cloth'),-1.30,0,0);
      if(kind==='set')for(const s of [-1,1]){
        node(g,[s*.169,.413,-.040],()=>draw(g,lock,light,0,0,0,.82,2.28,.76,'metal'),-.9,s*.34,-s*.79);
      }
    }else if(trophy==='sardis'){
      for(const s of [-1,1])draw(g,cheekPlate,'#42597f',s*.145,.25,-.076,.89,1.36,1.40,'cloth');
    }else if(kind==='kindler'){
      node(g,[0,.533,-.026],()=>draw(g,crestLock,accent,0,0,0,1,1.7,1.35,'metal'),-.70,0,0);
    }
  }
  if(grade>=3&&piece.rar!=='set'){
    for(const side of [-1,1])node(g,[side*.145,.454,.026],()=>draw(g,plume,light,0,0,0,side*.45,.44,.60,'metal'),-.22,0,-side*.48);
  }
  if(grade>=2||level)draw(g,clasp,level===2?light:accent,0,.414,.158,.41+level*.13,.51+level*.12,.49,'metal');
  gearMark(g,p,piece,0,.438,.185,.031);
}
function shieldOnBack(g,piece,p){
  const kind=gearKind(piece),[metal,light]=metalOf(piece),accent=accentOf(piece);
  const grade=gradeOf(piece),level=adornment(piece),extra=1+grade*.06;
  const {trophy,unique}=piece;
  const pattern=unique==='dawnMirror'?[shieldRound,.277,.277,'#d79a7c']:
    unique==='stoneGate'?[shieldTower,.29,.393,'#494b51']:
    trophy==='philadelphia'?[shieldTower,.29,.39,'#375983']:
    trophy==='old_self'?[shieldRound,.272,.272,'#8a9aaa']:shieldPatterns[kind];
  const [panel,width,height,face]=pattern,w=width*extra,h=height*extra;
  node(g,[0,.34,-.37],()=>{
    draw(g,panel,metal,0,0,0,w*1.07,1,h*1.07,'metal');
    draw(g,panel,face,0,.020,0,w*.96,1,h*.96,trophy==='old_self'?'metal':'leather');
    draw(g,sphere,light,0,.064,0,.064+grade*.008,.030,.064+grade*.008,'metal');
    if(unique==='dawnMirror'){
      draw(g,sphere,'#eeb7a0',0,.050,0,w*.755,.019,h*.755,'metal');
      draw(g,sphere,'#f8e8cb',0,.063,0,w*.274,.031,h*.274,'metal');
      g.beam(-w*.55,.069,-h*.20,w*.10,.074,-h*.53,.020,light);
      for(let i=0;i<8;i++){
        const angle=tau*i/8;
        draw(g,sphere,light,Math.sin(angle)*w*.84,.061,Math.cos(angle)*h*.84,.019,.014,.019,'metal');
      }
    }else if(unique==='stoneGate'){
      for(const side of [-1,1]){
        g.beam(side*w*.71,.080,-h*.78,side*w*.71,.072,h*.74,.049,metal);
        g.beam(side*w*.42,.076,-h*.53,side*w*.42,.073,h*.49,.033,light);
        g.beam(side*w*.42,.076,-h*.53,0,.082,-h*.72,.033,light);
      }
      for(const step of [-.30,-.02,.25,.52]){
        g.beam(-w*.50,.064,h*step,w*.50,.064,h*step,.020,'#28262b');
      }
    }else if(trophy==='old_self'){
      g.beam(-.14,.063,-.16,.02,.066,.01,.030,'#4b546d');
      g.beam(.02,.066,.01,-.08,.064,.18,.024,'#4b546d');
      g.beam(.02,.066,.01,.10,.064,.087,.022,'#c3d6df');
    }else if(kind==='watchman'||kind==='warder'||trophy==='philadelphia'){
      for(const side of [-1,1])g.beam(side*w*.66,.062,-h*.67,side*w*.46,.060,h*.54,.025,accent);
    }else if(kind==='set'||kind==='kindler'){
      for(let i=0;i<6;i++){
        const angle=tau*i/6,x=Math.sin(angle),z=Math.cos(angle);
        g.beam(x*.078,.063,z*.078,x*w*.71,.064,z*w*.71,.028,accent);
      }
    }else for(const side of [-1,1])g.beam(side*w*.27,.062,-h*.35,side*w*.64,.062,h*.31,.025,accent);
    if(grade>=2||level){
      for(const s of [-1,1])for(const y of [-1,1]){
        draw(g,sphere,light,s*w*.47,.066,y*h*.39,.023+level*.004,.016,.023+level*.004,'metal');
      }
    }
    if(grade>=3&&piece.rar!=='set'){
      node(g,[0,.075,0],()=>{
        draw(g,filigreeFrames[2],light,0,0,0,w*.81,h*.81,.11,'metal');
        draw(g,filigreeFrames[1],accent,0,0,.009,w*.51,h*.51,.10,'jewel');
      },Math.PI/2);
    }
    if(level===2)draw(g,sphere,accent,0,.086,0,.055,.022,.055,'metal');
    node(g,[0,.074,h*.31],()=>gearMark(g,p,piece,0,0,0,.067),-Math.PI/2);
  },Math.PI/2+.08,Math.PI,0);
}
const neutralExpression={eyes:1,brow:0,tilt:0,mouthWidth:1,mouthOpen:1,smirk:0,pitch:0};
const dialogueExpressions={
  alert:{...neutralExpression,eyes:1.22,brow:.012,tilt:.07,mouthOpen:1.22,pitch:-.025},
  resolved:{...neutralExpression,eyes:.92,brow:-.005,tilt:.14,mouthOpen:.69,pitch:.032},
  taunt:{...neutralExpression,eyes:.78,brow:-.004,tilt:.19,mouthWidth:1.24,mouthOpen:.87,smirk:.19,pitch:-.033},
  lure:{...neutralExpression,eyes:.89,brow:.008,tilt:-.11,mouthWidth:1.14,mouthOpen:.83,smirk:.13,pitch:-.041},
  startled:{...neutralExpression,eyes:1.42,brow:.025,tilt:-.08,mouthWidth:.77,mouthOpen:2.34,pitch:-.088},
  anger:{...neutralExpression,eyes:.72,brow:-.012,tilt:.33,mouthWidth:1.09,mouthOpen:.82,smirk:-.09,pitch:.058}
};
export function expressionPose(expression){
  return Object.hasOwn(dialogueExpressions,expression)?dialogueExpressions[expression]:neutralExpression;
}

function pilgrimExpression(g,features,female,blink,tones){
  const line=tones?.line||(female?'#573b3b':'#513831');
  const add=(shape,color)=>draw(g,shape,color,0,0,0,1,1,1,'faceDetail');
  if(blink<.45){
    add(features.closedLid,line);
  }else{
    add(features.sclera,tones?.sclera||'#e3d5c0');
    add(features.iris,tones?.iris||(female?'#42746d':'#765443'));
    add(features.pupil,'#312827');
    add(features.lid,line);
  }
  add(features.brow,tones?.brow||(female?'#624137':'#543c32'));
  add(features.mouth,tones?.mouth||(female?'#87524b':'#784a42'));
}

const beardShape=loft([
  [.045,.011,.012,.130],[.088,.035,.023,.130],[.121,.056,.024,.127],
  [.159,.084,.028,.116],[.184,.081,.021,.110]
],18,(p,angle,i)=>{
  p[1]+=.006*Math.sin(angle*3+i*.4);
  p[2]+=.003*Math.cos(angle*5)*Math.sin(i*.55);
  return p;
});
const divinerWrap=loft([
  [.333,.141,.135,-.023],[.358,.175,.148,-.023],[.390,.184,.160,-.032],
  [.437,.166,.142,-.048],[.476,.102,.109,-.043],[.498,.030,.065,-.045]
],20,(p,angle,i)=>{
  p[1]+=(i<3?.022:.009)*Math.sin(angle);
  p[2]+=.005*Math.sin(angle*3);
  return p;
});
// Cut the wrapped cloth around the Workshop cranium. The old turban sat
// lower and intersected the wider crown and the character's brow.
const workshopWrap=loft([
  [.393,.158,.165,-.017],[.423,.179,.176,-.017],[.452,.178,.166,-.018],
  [.483,.154,.146,-.021],[.511,.116,.112,-.028],[.536,.066,.070,-.032],
  [.549,.014,.014,-.036]
],22,(p,angle,i)=>[p[0],p[1]+.012*Math.sin(angle+i*.42),p[2]+.007*Math.sin(angle*3+i*.66)]);
const veilEdge=loft([
  [.131,.159,.106,.041],[.219,.177,.117,.041],[.337,.184,.106,.049],[.424,.148,.091,.045],
  [.484,.087,.073,.016],[.507,.027,.032,-.019]
],24,(p,angle,i)=>{
  p[2]-=Math.max(0,Math.cos(angle))**2*(i<4?.092:.016);
  return p;
});
const leaderHeadShapes={nicolas:[.97,1.01,.94],balak:[1.09,.99,1.03],balaam:[.96,1.05,1],seer:[.94,1.02,.98],old_self:[1,1,1]};
const coveredHair=['scalp','fringe','long'];
const headBlink=(a,t,mood)=>a.reducedMotion?mood.eyes:
  Math.max(.11,1-(Math.max(0,Math.sin(t*1.51+1.1))**180)*.89)*mood.eyes;
const headSway=(a,t,m,pose)=>a.reducedMotion?0:.022*Math.sin(t*3.4)+.030*m+.048*pose.follow+
  .048*clamp(a.dash)+.032*Math.sin(Math.PI*clamp(a.dashLand))+.039*Math.abs(pose.transfer?.trail||0);

function leaderHead(g,p,a,features,female,t,m,pose,mood){
  const id=a.role;
  const isEcho=id==='old_self';
  const seer=id==='seer';
  const headpiece=seerCaptainStyles[a.fieldRole]?.head;
  const shape=leaderHeadShapes[id];
  const imported=hasWorkshopHead(a);
  if(!imported)draw(g,pilgrimNeck,p.skin,0,0,0,id==='balak'?1.05:.89,1,.97,'skin');
  g.translate(0,-.026,0);
  g.scale(.88*shape[0],.88*shape[1],.91*shape[2]);
  const hooded=seer&&(!headpiece||headpiece==='hood'||headpiece==='cowl');
  const blink=headBlink(a,t,mood);
  if(imported){
    const coversHair=hooded||id==='balaam'||headpiece==='astrologer'||headpiece==='cap';
    drawWorkshopHead(g,a,{hide:coversHair?coveredHair:undefined,blink,sway:headSway(a,t,m,pose)});
  }else{
    draw(g,features.head,p.skinLight,0,0,0,1,1,1,'skin');
  }
  if(hooded){
    const cowl=headpiece==='cowl';
    const tailoredCowl=imported&&cowl;
    draw(g,hoodShape,p.coat,0,cowl?tailoredCowl?.006:-.008:.010,
      tailoredCowl?.018:imported?-.003:-.026,cowl?1.16:1.08,cowl?tailoredCowl?1:.96:1.01,1,'cloth');
    draw(g,veilEdge,p.sleeve,0,cowl?-.040:0,-.024,cowl?1.12:1,1,1,'cloth');
  }else{
    if(!imported)draw(g,female?pilgrimTiedHair:hair,p.hair,0,0,0,1,1,1,'hair');
    if(id==='balaam'){
      draw(g,imported?workshopWrap:divinerWrap,p.cloth,0,0,0,1,1,1,'cloth');
      node(g,[0,imported?.425:.365,imported?.025:-.010],()=>draw(g,crownBand,p.mantle,0,0,0,imported?1.13:1.01,.51,imported?1.09:1.03,'cloth'),-.12,0,-.16);
      draw(g,clasp,p.goldLight,-.090,imported?.418:.345,imported?.165:.130,.39,.37,.32,'metal');
      if(!imported)draw(g,beardShape,p.hair,0,.012,0,1,1,1,'hair');
    }else if(id==='balak'){
      if(!imported)draw(g,beardShape,p.hair,0,.087,.021,1.38,.54,.96,'hair');
      draw(g,crownBand,p.gold,0,.440,0,1.05,1.16,1,'metal');
      for(const side of [-1,1]){
        node(g,[side*.115,.437,.078],()=>draw(g,crownPoint,p.goldLight,0,0,0,.76,1.32,.83,'metal'),-.24,0,-side*.33);
      }
      draw(g,crownPoint,p.goldLight,0,.451,.151,.78,1.14,.71,'metal');
      draw(g,clasp,'#59736b',0,.464,.171,.54,.58,.45,'metal');
    }else if(headpiece==='astrologer'){
      draw(g,imported?workshopWrap:divinerWrap,p.cloth,0,imported?.004:.018,imported?0:-.015,1.03,1.02,1,'cloth');
      draw(g,crownBand,p.gold,0,imported?.428:.404,imported?.024:0,imported?1.12:1.06,.57,1.07,'metal');
      draw(g,clasp,'#a1bacc',0,imported?.450:.412,imported?.189:.173,.53,.75,.35,'metal');
      for(const side of [-1,1]){
        node(g,[side*.092,imported?.442:.412,imported?.119:.098],()=>draw(g,crownPoint,p.goldLight,0,0,0,.44,.61,.61,'metal'),-.17,0,-side*.29);
      }
      if(!imported)draw(g,beardShape,p.hair,0,.074,.004,1.07,.64,1,'hair');
    }else if(headpiece==='cap'){
      draw(g,imported?workshopWrap:divinerWrap,p.mantle,0,.007,0,1.01,.99,1,'cloth');
      draw(g,crownBand,p.sleeve,0,imported?.425:.377,imported?.020:0,imported?1.12:1.04,.70,1.05,'leather');
    }else{
      if(!imported){
        const fringe=female?scholarFringe:courierFringe;
        node(g,[0,0,id==='nicolas'?-.009:0],()=>draw(g,fringe,p.hairLight,0,0,0,1,1,1,'hair'),0,id==='nicolas'?-.16:0);
        if(female)node(g,[.089,.313,-.185],()=>draw(g,scholarBraid,p.hair,0,0,0,1,1,1,'hair'),.08+.10*Math.sin(t*3.4)+.19*m+.25*pose.follow,0,-.23);
      }
      if(headpiece==='tie'){
        if(!imported)draw(g,pilgrimHairKnot,p.hair,.043,.028,-.012,.86,.95,.91,'hair');
        draw(g,clasp,p.scarf,.077,.294,-.239,.37,.38,.49,'cloth');
      }else if(headpiece==='fillet'){
        draw(g,crownBand,p.sleeve,0,.357,.007,1.02,.32,1.05,'metal');
        draw(g,clasp,'#bdd0d2',0,.381,.161,.44,.52,.32,'metal');
      }
    }
    if(!imported)for(const side of [-1,1]){
      node(g,[side*.148,.233,-.013],()=>draw(g,ear,p.skinLight,0,0,0,.82,.89,.90,'skin'),.13,0,-side*.26);
    }
  }
  if(imported)return;
  const tones={line:isEcho?'#503d52':p.hair,sclera:isEcho?'#cabac8':seer?'#c1b1a5':'#e4c9ad',
    iris:isEcho?'#946c8f':seer?'#b38c5e':p.iris,brow:seer?'#62485f':p.hair,mouth:isEcho?'#735361':'#794f43'};
  const expression=()=>pilgrimExpression(g,features,female,blink,tones);
  if(g.unink)g.unink(expression);else expression();
}

function drawHead(g,p,a,caster,t,pose,m,gait,flinch) {
  const gaze=clamp(a.turn,-1,1)*.20;
  const breathing=a.reducedMotion?0:.036*Math.sin(t*2.3)*(1-m);
  const mood=expressionPose(a.expression), female=a.gender==='female';
  node(g,[0,.677,.006],()=>{
    const illustrated=a.role==='hero';
    const features=pilgrimHeads[female?'female':'male'];
    if(leaderStyles[a.role]){
      leaderHead(g,p,a,features,female,t,m,pose,mood);
      return;
    }
    const imported=hasWorkshopHead(a);
    if(!imported){
      if(illustrated)draw(g,pilgrimNeck,p.skinLight,0,-.012,-.004,female?.89:.97,1.12,.95,'skin');
      else draw(g,neck,p.skin,0,0,0,.89,1,.90,'skin');
    }
    if(illustrated){g.translate(0,-.026,0);g.scale(.88,.88,.91)}
    const equipment=illustrated?a.look?.helm:null;
    const blink=headBlink(a,t,mood)*(illustrated&&!a.reducedMotion?
      1-.62*between(flinch.weight,.02,.70)-.09*pose.power:1);
    if(imported){
      const hidesHair=equipment&&equipment.unique!=='thunderCrown';
      drawWorkshopHead(g,a,{hide:hidesHair?coveredHair:undefined,blink,sway:headSway(a,t,m,pose)});
      if(equipment)helm(g,equipment,p);
      return;
    }
    if(caster){
      draw(g,hoodShape,p.coat);
      draw(g,face,p.dark,0,0,.013,.94,1,1);
      for(const s of [-1,1]){
        node(g,[s*.12,.229,.055],()=>draw(g,lock,p.sleeve,0,0,0,.7,1.8,.6),-.38,0,s*.18);
      }
    }else{
      const helmet=illustrated?gearKind(a.look?.helm):null;
      const showFringe=illustrated&&(!helmet||helmet==='cantor'||helmet==='kindler');
      const head=illustrated?(a.detail==='field'?features.headField:features.head):female?pilgrimWomanFace:face;
      draw(g,head,p.skinLight,0,0,0,1,1,1,'skin');
      if(illustrated){
        const hairColor=female?'#743d34':'#513830';
        draw(g,female?pilgrimTiedHair:hair,hairColor,0,0,0,1,1,1,'hair');
        if(showFringe){
          draw(g,female?scholarFringe:courierFringe,female?'#7e4336':'#5a3d32',0,0,0,1,1,1,'hair');
          if(female){
            const sway=a.reducedMotion?0:.10*Math.sin(t*3.4)+.19*m+.25*pose.follow;
            node(g,[.089,.313,-.185],()=>draw(g,scholarBraid,hairColor,0,0,0,1,1,1,'hair'),.08+sway,0,-.23);
            draw(g,clasp,p.gold,.093,.309,-.221,.58,.45,.44,'metal');
          }
        }
      }else if(female){
        draw(g,pilgrimTiedHair,p.hair,0,0,0,1,1,1,'hair');
        draw(g,pilgrimTiedHairRidges,p.hair,0,0,0,1,1,1,'hair');
        draw(g,pilgrimHairKnot,p.hair,.084,.046,-.031,1.12,1.02,1.07,'hair');
        draw(g,clasp,p.scarf,.084,.302,-.299,.56,.46,.38,'cloth');
        node(g,[-.142,.294,.060],()=>draw(g,lock,p.hair,0,0,0,.47,1.25,.56),-.26,.12,-.19);
      }else{
        draw(g,hair,p.hair,0,0,0,1,1,1,'hair');
        draw(g,pilgrimHairRidges,p.hair,0,0,0,1,1,1,'hair');
      }
      for(const s of [-1,1])node(g,[s*.148,.233,-.013],()=>{
        draw(g,ear,illustrated?p.skinLight:p.skin,0,0,0,.82,.89,.90,'skin');
      },.13,0,-s*.26);
      if(a.role==='hero'&&a.look?.helm)helm(g,a.look.helm,p);
    }
    const expression=()=>{
      if(illustrated){pilgrimExpression(g,features,female,blink);return;}
      for(const side of [-1,1]){
        const eyeX=side*.064, tilt=side*(.11+pose.power*.08+mood.tilt);
        node(g,[eyeX,.320,caster?.165:female?.122:.128],()=>{
          if(caster){
            draw(g,eyeShape,p.iris,0,0,0,.80,.42*mood.eyes,.76);
          }else{
            draw(g,eyeShape,'#594036',0,0,0,.78,blink*.58,.64);
            draw(g,eyeShape,'#c9b9a6',0,-.001,.005,.66,blink*.40,.53);
            draw(g,irisLens,p.iris,side*-.003,-.001,.012,.69,blink*.58,.61);
            draw(g,irisLens,'#211d1a',side*-.003,-.001,.015,.35,blink*.43,.48);
          }
        },0,side*.40,tilt);
        if(!caster)node(g,[eyeX,.351+mood.brow+side*mood.smirk*.016,female?.125:.131],()=>{
          draw(g,brow,'#4c3830',0,0,0,.48,.87,.43);
        },0,side*.29,Math.PI*.5+tilt);
      }
      if(!caster)node(g,[.001,.204,.141],()=>{
        draw(g,eyeShape,p.lips||'#754d42',0,.002,0,.70*mood.mouthWidth,.23*mood.mouthOpen,.29,'skin');
        draw(g,eyeShape,'#593935',0,0,.004,.67*mood.mouthWidth,.10*mood.mouthOpen,.22);
      },0,0,mood.smirk);

    };
    if(g.unink)g.unink(expression);else expression();
  },-.035+m*.109+breathing+pose.lift*.091+mood.pitch-(gait?.headPitch||0)+(flinch.neckDepth??flinch.depth)*.17+.25*(flinch.catch||0),
    gaze-pose.sweep*.39+(gait?.headTurn||0)-(flinch.neckSide??flinch.side)*.21-(flinch.twist||0)*.51,
    pose.follow*.064+(gait?.headRoll||0)-(flinch.neckSide??flinch.side)*.10+.32*(flinch.tilt||0));
}

const nicolasSash=loft([
  [.081,.073,.017,.194,.068],[.156,.087,.036,.196,.061],[.253,.091,.033,.201,.029],
  [.382,.080,.034,.199,-.031],[.484,.073,.029,.183,-.096],[.570,.062,.027,.144,-.156],
  [.638,.066,.045,.048,-.181],[.661,.054,.041,-.029,-.181]
],14,(p,angle,i)=>{
  p[1]+=.019*Math.sin(angle);
  p[2]+=.006*Math.cos(angle*3+i*.31);
  return p;
});
const divinerApron=loft([
  [-.57,.024,.011,.211],[-.53,.071,.018,.213],[-.40,.105,.028,.203],
  [-.19,.130,.040,.200],[.025,.132,.032,.184],[.10,.110,.029,.176]
],16,(p,angle,i)=>{
  p[1]+=.038*Math.sin(angle)*(1-i/5);
  p[2]+=.009*Math.cos(angle*4+i*.47);
  return p;
});
const leaderMantle=loft([
  [.443,.266,.137,-.018],[.474,.315,.191,-.024],[.523,.318,.179,-.036],
  [.561,.279,.169,-.025],[.611,.201,.144,-.020],[.641,.138,.119,-.012]
],24,(p,angle,i)=>{
  p[1]+=(.028-.003*i)*Math.sin(angle*2+.45);
  p[2]+=.008*Math.sin(angle*6+i*.4);
  return p;
});
function leaderClothing(g,p,a,t){
  const id=a.role;
  if(id==='nicolas'){
    draw(g,nicolasSash,p.mantle,0,0,0,1,1,1,'cloth');
    draw(g,clasp,p.goldLight,-.203,.580,.181,.76,.69,.53,'metal');
    draw(g,armorInlay,p.cloth,-.201,.583,.214,.51,.52,.55,'cloth');
    // The short hand lamp is fixed to its belt loop, away from active spell effects.
    node(g,[-.218,.004,.190],()=>{
      draw(g,mantle,p.metal,0,0,0,.083,.58,.068,'metal');
      draw(g,clasp,p.gold,.037,.014,.046,.74,.56,.52,'metal');
      draw(g,sphere,'#dbaa68',.074,.045,.072,.020,.028+.003*Math.sin(t*7),.017,'metal');
    },0,.2,-.27);
  }else if(id==='balak'){
    draw(g,pilgrimCuirass,p.metal,0,.012,.031,1.19,1,1.07,'metal');
    draw(g,armorInlay,'#433b43',0,.322,.265,1.5,1.58,.91,'leather');
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=side*(.143-i*.024),y=.217+i*.062,z=.238+i*.010;
        node(g,[x,y,z],()=>draw(g,armorInlay,i===1?p.metal:p.gold,0,0,0,1,.48,.7,'metal'),.18,side*.27,-side*.34);
      }
    }
    draw(g,clasp,p.goldLight,0,.417,.275,.82,.68,.64,'metal');
    draw(g,clasp,'#596d66',0,.420,.306,.40,.39,.28,'metal');
  }else if(id==='balaam'||id==='seer'){
    const angle=id==='balaam'?.06:-.08;
    const style=seerCaptainStyles[a.fieldRole];
    const [width,length]=style?.apron||[.91,1];
    node(g,[0,0,0],()=>{
      draw(g,leaderMantle,p.cloth,0,0,0,style?style.shoulders+.07:1,1,1,'cloth');
      if(style?.head!=='tie')draw(g,leaderMantle,p.mantle,0,.039,.002,.90,.98,.98,'cloth');
    },0,0,angle);
    node(g,[id==='balaam'?-.045:.057,0,0],()=>{
      draw(g,divinerApron,p.scarf,0,0,0,width,length,1,'cloth');
      draw(g,seam,p.inner,0,-.075,.201,.47,.92*length,.62,'cloth');
    },-.05-clamp(a.move)*.14,0,angle);
    draw(g,clasp,p.goldLight,-.098,.513,.230,.58,.58,.46,'metal');
  }else{
    draw(g,travelJerkin,p.mantle,0,0,0,1,1,1,'leather');
    draw(g,vestBinding,p.edge,0,0,0,1,1,1,'cloth');
    draw(g,travelHarness,p.hide,0,0,.026,1,1,1,'leather');
    // A dark reflection set into an oxidized hand mirror.
    draw(g,sphere,'#8b776f',0,.329,.237,.107,.097,.028,'metal');
    draw(g,sphere,'#474c68',0,.329,.258,.085,.076,.020,'metal');
    g.beam(-.038,.388,.277,0,.340,.281,.005,'#d9b9b8');
    g.beam(0,.340,.281,-.012,.317,.282,.005,'#d9b9b8');
    g.beam(-.012,.317,.282,.037,.280,.274,.005,'#d9b9b8');
  }
}

// A continuous band of cloth folds over the shoulder and returns over the back.
function shoulderDrape(path,strap=false){
  const pleats=strap?[[-1,0],[-.80,.005],[0,.008],[.80,.005],[1,0]]:
    [[-1,.003],[-.84,.010],[-.51,.024],[-.15,.018],[.24,.028],[.68,.020],[1,.002]];
  const columns=pleats.length,positions=[],normals=[],cloth=[],hem=[];
  for(let i=0;i<path.length;i++){
    const [x,y,z,width]=path[i],before=path[Math.max(0,i-1)],after=path[Math.min(path.length-1,i+1)];
    const dx=after[0]-before[0],dz=after[2]-before[2],span=Math.hypot(dx,dz)||1;
    for(const [side,depth] of pleats)positions.push(x-dz*depth/span,y+side*width,z+dx*depth/span);
  }
  for(let i=0;i<path.length;i++)for(let j=0;j<columns;j++){
    const a=3*(Math.max(i-1,0)*columns+j),b=3*(Math.min(i+1,path.length-1)*columns+j);
    const c=3*(i*columns+Math.max(j-1,0)),d=3*(i*columns+Math.min(j+1,columns-1));
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
    const vx=positions[d]-positions[c],vy=positions[d+1]-positions[c+1],vz=positions[d+2]-positions[c+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,span=Math.hypot(nx,ny,nz)||1;
    normals.push(nx/span,ny/span,nz/span);
    if(i<path.length-1&&j<columns-1){
      const vertex=i*columns+j;
      (j===0||strap&&j===columns-2?hem:cloth).push(vertex,vertex+columns,vertex+1,vertex+1,vertex+columns,vertex+columns+1);
    }
  }
  const points=new Float32Array(positions),slope=new Float32Array(normals);
  return {cloth:{positions:points,normals:slope,indices:new Uint16Array(cloth)},
    hem:{positions:points,normals:slope,indices:new Uint16Array(hem)}};
}
// The satchel strap follows the breastbone under the scarf and wraps around
// the ribs to the bag. Rolled edges share the strap vertices, with no overlay.
const pilgrimStrap=shoulderDrape([
  [-.180,.528,.154,.034],[-.151,.463,.175,.039],[-.114,.404,.194,.041],
  [-.058,.344,.205,.040],[.002,.287,.206,.040],[.067,.231,.193,.039],
  [.120,.190,.175,.034],[.167,.152,.149,.030],[.217,.102,.109,.025]
],true);
const pilgrimPins={
  sword:gearRelief([[[-.38,.02],[0,.79],[.38,.02],[0,-.68],[-.38,.02]],[[-.65,-.17],[.65,-.17]]]),
  greatsword:gearRelief([[[-.71,.60],[0,-.08],[.71,.60]],[[-.71,.05],[0,-.63],[.71,.05]]]),
  bow:familySeals.scout,
  wand:brandSeals.star,
  scales:gearRelief([[[0,-.65],[0,.73]],[[-.70,.32],[.70,.32]],[[-.74,-.11],[-.48,-.39],[-.23,-.11]],[[.23,-.11],[.48,-.39],[.74,-.11]]])
};
const courierDrape=shoulderDrape([
  [-.079,.571,-.181,.034],[-.187,.598,-.161,.061],[-.285,.591,-.082,.078],[-.309,.573,.012,.076],
  [-.271,.560,.133,.080],[-.184,.531,.187,.078],[-.077,.475,.220,.064],[.044,.421,.220,.050],[.149,.400,.186,.028]
]);
const scholarDrape=shoulderDrape([
  [-.182,.542,.153,.031],[-.100,.506,.200,.040],[-.010,.474,.222,.048],[.096,.470,.215,.068],
  [.194,.518,.163,.064],[.286,.558,.104,.068],[.307,.581,.012,.061],[.245,.598,-.111,.070],[.157,.614,-.164,.037]
]);
const scholarCoat=loft([
  [-.063,.209,.154,.012],[-.034,.224,.168,.013],[.053,.224,.176,.014],[.153,.222,.180,.012],
  [.254,.241,.184,.010],[.365,.263,.198,.008],[.461,.282,.187,.005],[.548,.291,.172,-.006],[.587,.268,.145,-.006]
],24,(p,a,i)=>{
  const low=1-i/8,front=Math.max(0,Math.cos(a)),fold=.005*Math.sin(a*8+low*3);
  return [p[0]+fold*Math.sin(a),p[1]+low*.064*Math.sin(a)-front**5*Math.max(0,(i-5)/3)*.101,p[2]+fold*Math.cos(a)];
});
const scholarFacing=shoulderDrape([
  [-.151,.413,.166,.026],[-.091,.366,.202,.028],[-.024,.303,.219,.026],[.042,.235,.208,.021],
  [.107,.159,.185,.019],[.161,.107,.158,.011]
]);

const bodyLames=loft([
  [.163,.200,.168,.021],[.193,.216,.174,.024],[.228,.222,.181,.025],
  [.261,.225,.180,.023],[.277,.223,.177,.021]
],14,([x,y,z],angle)=>[x,y+.035*Math.cos(angle*2),z]);
const beltWrap=loft([[-.048,.222,.173],[-.041,.233,.181],[.035,.225,.179],[.046,.219,.171]],20,
  (p,a)=>[p[0],p[1]-.007*Math.cos(a)+.005*Math.sin(a),p[2]]);
function chestEquipment(g,p,piece,weapon){
  const armor=armorKind(piece),[metal,light]=metalOf(piece),accent=accentOf(piece);
  const grade=gradeOf(piece),level=adornment(piece);
  if(piece.unique==='pilgrimCoat'){
    draw(g,scholarCoat,p.coat,0,0,.019,1.04,1.03,1.04,'cloth');
    draw(g,scholarFacing.cloth,'#397e7e',0,0,.056,1.03,1.04,1,'cloth');
    draw(g,scholarFacing.hem,light,0,0,.056,1.03,1.04,1,'cloth');
    for(const y of [.190,.282,.374]){
      g.beam(-.083,y,.229,-.025,y+.037,.247,.017,light);
      g.beam(-.025,y+.037,.247,.033,y+.029,.251,.017,light);
      g.beam(.033,y+.029,.251,.084,y+.059,.238,.017,light);
    }
  }else if(piece.unique==='reedMail'){
    draw(g,travelJerkin,'#687152',0,.081,.022,1.03,.865,.99,'leather');
    for(const y of [.007,.078,.149]){
      draw(g,bodyLames,'#797653',0,y,.030,1.02,.94,1.02,'leather');
      g.beam(-.146,y+.181,.207,.148,y+.181,.207,.019,metal);
    }
    for(const s of [-1,1]){
      node(g,[s*.115,.399,.225],()=>draw(g,armorInlay,metal,0,0,0,1.14,1.22,.83,'metal'),.07,s*.18,-s*.40);
    }
  }else if(armor==='watchman'||armor==='warder'||armor==='set'||armor==='kindler'){
    const bulk=armor==='warder'?1.16:1.04;
    const steel=piece.trophy==='ten_kings'?'#96633d':armor==='kindler'?'#914b35':metal;
    draw(g,pilgrimCuirass,steel,0,0,.024,bulk+grade*.036,1.02,1,'metal');
    if(armor==='watchman'||piece.trophy==='ten_kings'){
      for(const y of [.069,.114,.159])draw(g,bodyLames,light,0,y,.021,1.02,.42,1,'metal');
    }else if(armor==='set'||armor==='kindler'){
      for(let i=0;i<7;i++){
        const angle=tau*i/7,x=Math.sin(angle),y=Math.cos(angle);
        g.beam(x*.046,.39+y*.045,.257,x*.110,.39+y*.103,.230,.021,i%2?accent:light);
      }
    }else{
      for(const s of [-1,1]){
        node(g,[s*.115,.416,.220],()=>draw(g,armorInlay,light,0,0,0,1.23,1.56,.74,'metal'),.04,s*.14,-s*.70);
      }
    }
  }else if(armor==='scout'){
    draw(g,travelJerkin,'#604d36',0,.081,.023,1.01,.83,1.06,'leather');
    for(const y of [.013,.081,.149])draw(g,bodyLames,p.coat,0,y,0,1,.85,1.09,'leather');
  }else if(armor==='cantor'){
    const sash=piece.trophy==='balak'?'#e5b582':light;
    if(piece.trophy==='balak'){
      draw(g,scholarCoat,p.coat,0,-.018,.024,1.058,1.035,1.06,'cloth');
      draw(g,scholarFacing.hem,sash,0,-.008,.064,1.03,1.0,1.0,'cloth');
    }
    const rise=piece.trophy==='balak'?.046:.011;
    draw(g,pilgrimStrap.cloth,sash,0,0,rise,1,1,1,'satin');
    draw(g,pilgrimStrap.hem,accent,0,0,rise,1,1,1,'satin');
    if(piece.trophy==='balak'){
      for(const s of [-1,1])draw(g,armorInlay,metal,s*.121,.426,.208,1.06,.87,.8,'metal');
    }
  }else{
    for(const s of [-1,1]){
      const rise=s<0?.005:.016;
      draw(g,pilgrimStrap.cloth,p.mantle,0,0,rise,s,1,1,'cloth');
      draw(g,pilgrimStrap.hem,accent,0,0,rise,s,1,1,'satin');
    }
  }
  draw(g,clasp,light,0,.39,.255,.76+grade*.09,.86,.52,'metal');
  draw(g,clasp,p.dark,0,.39,.267,.60+grade*.07,.68,.32,'metal');
  draw(g,pilgrimPins[weapon]||pilgrimPins.sword,accent,0,.39,.278,.041,.046,.050,'metal');
  if(level)for(const s of [-1,1])draw(g,clasp,light,s*.131,.286,.215,.37+level*.11,.39,.52,'metal');
  if(grade>=3&&piece.rar!=='set')for(const side of [-1,1]){
    node(g,[side*.142,.407,.204],()=>draw(g,plume,light,0,0,0,side*.63,.63,.79,'metal'),.12,0,-side*.95);
    draw(g,wandGem,accent,side*.153,.334,.23,.35,.56,.35,'jewel');
  }
  gearMark(g,p,piece,0,.297,.251,.049);
}

function waistEquipment(g,p,piece){
  const kind=gearKind(piece),[metal,light]=metalOf(piece),accent=accentOf(piece);
  const {trophy,unique}=piece,grade=gradeOf(piece),level=adornment(piece);
  const cloth=trophy==='nicolas'||trophy==='serpent'||trophy==='fallen_angel'||!trophy&&
    (kind==='set'||kind==='cantor'||kind==='wayfarer');
  if(unique==='patientGirdle'||unique==='cinderKnot'){
    const patient=unique==='patientGirdle',fabric=patient?'#594875':'#a74334';
    draw(g,beltWrap,fabric,0,.109,.018,1,patient?1.29:1.07,1,'cloth');
    for(const [y,band] of [[.081,accent],[.104,fabric],[.129,accent]]){
      node(g,[0,y,.025],()=>draw(g,beltWrap,band,0,0,0,1.012,.21,1.015,'cloth'),0,0,.05);
    }
    if(patient){
      g.tri([[-.058,.157,.228],[.058,.157,.228],[0,.106,.242]],light);
      g.tri([[-.055,.055,.228],[.055,.055,.228],[0,.106,.242]],light);
      for(const y of [.050,.160])g.beam(-.068,y,.225,.068,y,.225,.025,metal);
    }else{
      draw(g,wandGem,light,0,.110,.224,.87,.57,.64,'metal');
      draw(g,sphere,'#f29152',0,.107,.248,.051,.045,.015,'metal');
      for(const s of [-1,1]){
        g.beam(s*.042,.088,.240,s*.082,.040,.221,.025,fabric);
        g.beam(s*.082,.040,.221,s*.09,-.012,.208,.024,accent);
      }
    }
    if(level)draw(g,clasp,level===2?light:metal,.113,.106,.190,.40,.35,.47,'metal');
    gearMark(g,p,piece,-.103,.112,.209,.028);
    return;
  }
  const cover=trophy==='fallen_angel'?'#874943':trophy==='harlot'?'#574030':trophy==='balaam'?'#67462d':
    trophy==='serpent'?'#b3a288':trophy==='laodicea'?'#ad5949':kind==='set'?'#e2d1ac':trophy==='nicolas'?'#874d66':p.belt;
  const width=kind==='set'||kind==='warder'||trophy==='nicolas'||trophy==='balaam'?1.42:
    trophy==='fallen_angel'||kind==='scout'&&!trophy?.76:kind==='cantor'&&!trophy?1.29:1.07;
  draw(g,beltWrap,cover,0,.109,.016,1,width,1,cloth?'cloth':'leather');
  if(trophy==='fallen_angel'||trophy==='serpent'){
    for(const y of [.080,.109,.136])draw(g,beltWrap,light,0,y,.021,1.011,.19,1.015,'cloth');
    draw(g,lock,cover,.099,.060,.191,.47,1.91,1,'cloth');
  }else if(kind==='set'||kind==='kindler'||trophy==='laodicea'){
    draw(g,sphere,metal,.006,.103,.203,.068+grade*.011,.063+grade*.009,.019,'metal');
    draw(g,sphere,trophy==='laodicea'?'#719dd0':light,.006,.103,.222,.041,.042,.015,'metal');
  }else{
    draw(g,clasp,metal,0,.104,.201,kind==='watchman'?1.36:1.09,.77+grade*.17,.74,'metal');
    if(cloth||grade)draw(g,clasp,accent,0,.107,.220,.47,.47,.48,'metal');
  }
  if(trophy==='nicolas'||kind==='cantor'&&!trophy){
    for(const s of [-1,1]){
      g.beam(s*.077,.086,.200,s*.114,.128,.191,.011,light);
      g.beam(s*.114,.128,.191,s*.158,.089,.171,.011,light);
      draw(g,sphere,accent,s*.156,.088,.177,.013,.014,.010,'metal');
    }
  }else if(kind==='wayfarer'&&!trophy){
    node(g,[-.121,.082,.174],()=>draw(g,lock,cover,0,-.023,.015,.65,1.53,.58,'cloth'),-.26,0,-.20);
    g.beam(-.065,.132,.201,-.144,.069,.178,.020,accent);
  }else if(kind==='warder'&&!trophy){
    for(const s of [-1,1])draw(g,clasp,metal,s*.119,.115,.191,.54,.69,.51,'metal');
  }else if(kind==='scout'&&!trophy){
    g.beam(.032,.104,.219,.135,.105,.188,.017,light);
  }
  if(grade>=2||level){
    for(const s of [-1,1])g.beam(s*.093,.112,.193,s*.161,.112,.147,.025+level*.008,light);
  }
  if(level===2)draw(g,wandGem,accent,0,.106,.239,.30,.34,.39,'metal');
  gearMark(g,p,piece,-.088,.122,.211,.028);
}

function clothingDetails(g,p,caster,a,t,pose,gait){
  const armor=armorKind(a.look?.armor);
  const tunic=a.role==='hero'&&!armor?walkingTunic:travelTunic;
  draw(g,tunic,dyedCloth(tunic,p.coat),0,0,0,1,1,1,'cloth');
  const leader=leaderStyle(a);
  const scholar=a.role==='hero'&&a.gender==='female';
  // Fit the scarf around the sleeve caps, not the narrower chest. The
  // sister's asymmetric knot needs a little more ease over the right arm.
  const flutter=!a.reducedMotion&&!armor&&gait?{
    side:-.30*gait.bank-.25*clamp(a.turn,-1,1)-.62*(pose.transfer?.trail||0)+.041*Math.sin(t*3.6),
    back:.041+.24*clamp(a.gaitMove)+.58*gait.dashDrive+.27*gait.settle+.16*pose.follow+
      .036*Math.sin(t*4.9+(a.phase||0)*tau)
  }:null;
  const workshopMantle=!armor&&!p.honorLook&&a.role==='hero'&&drawWorkshopOutfit(g,a,'mantle',{flutter,
    x:scholar?.020:.010,y:scholar?.129:.107,z:.002,scale:scholar?[1.75,1.02,1.56]:[1.56,1,1.50]
  });
  if(armor)chestEquipment(g,p,a.look.armor,a.weapon);
  else if(workshopMantle){
    draw(g,collar,p.mantle,0,.690,-.006,.85,.91,.91,'cloth');
    draw(g,pilgrimStrap.cloth,p.harness,0,0,0,1,1,1,'leather');
    draw(g,pilgrimStrap.hem,p.wrapping,0,0,0,1,1,1,'leather');
    draw(g,clasp,p.gold,-.057,.345,.218,.68,.70,.42,'metal');
    draw(g,clasp,p.mantle,-.057,.345,.229,.56,.56,.25,'metal');
    draw(g,pilgrimPins[a.weapon]||pilgrimPins.sword,p.goldLight,-.057,.345,.237,.031,.034,.044,'metal');
  }
  else if(a.role==='hero'&&!workshopMantle){
    if(scholar){
      draw(g,scholarCoat,p.overcoat,0,0,0,1,1,1,'cloth');
      draw(g,scholarFacing.cloth,p.mantle,0,0,.030,1,1,1,'cloth');
      draw(g,scholarFacing.hem,p.binding,0,0,.030,1,1,1,'cloth');
      draw(g,clasp,p.goldLight,.035,.241,.265,.38,.38,.30,'metal');
    }else{
      draw(g,travelJerkin,p.overcoat,0,0,0,1,1,1,'leather');
      draw(g,vestBinding,p.binding,0,0,0,1,1,1,'cloth');
      draw(g,travelHarness,p.harness,0,0,.027,1,1,1,'leather');
      node(g,[-.067,.402,.258],()=>{
        g.beam(-.025,-.024,0,-.025,.024,0,.007,p.goldLight);
        g.beam(.025,-.024,0,.025,.024,0,.007,p.gold);
        g.beam(-.025,.024,0,.025,.024,0,.007,p.goldLight);
        g.beam(-.025,-.024,0,.025,-.024,0,.007,p.gold);
        g.beam(-.023,0,.004,.025,0,.004,.006,p.goldLight);
      },-.15,-.04,.67);
    }
  }else if(leader)leaderClothing(g,p,a,t);
  draw(g,waist,p.belt||p.hide,0,scholar?.061:.035,0,1,scholar?.67:1,1,'leather');
  if(a.look?.belt)waistEquipment(g,p,a.look.belt);
  else if(a.role==='hero'){
    draw(g,beltWrap,p.belt,0,.100,.013,1.016,.88,1.03,'leather');
    draw(g,clasp,p.gold,.006,.098,.211,.96,.62,.48,'metal');
    draw(g,clasp,p.harness,.006,.098,.222,.69,.42,.27,'leather');
    draw(g,armorInlay,p.goldLight,.006,.098,.229,.28,.39,.39,'metal');
  }else{
    draw(g,chestLeather,p.belt||p.hide,0,.094,0,1,.68,1.04);
    draw(g,clasp,p.gold,.015,.107,.171,.75,.58,.77,'metal');
  }
  if(caster&&!leader) draw(g,mantle,p.cloth,0,-.060,0,.24,3,.17);
  else{
    node(g,[.213,.074,.083],()=>{
      if(a.role!=='hero'){draw(g,pouch,p.hide);return;}
      draw(g,pilgrimSatchel,'#5d4234',0,0,0,1,1,1,'leather');
      g.beam(-.077,.006,.046,.077,.006,.046,.008,'#836653');
      g.beam(0,.043,.050,0,-.078,.061,.009,'#30251f');
      draw(g,clasp,p.goldLight,0,-.042,.064,.31,.38,.30,'metal');
    },0,.39,-.19);
    draw(g,clasp,p.gold,-.086,.101,.170,.31,.40,.46);
  }
  if(a.role==='hero'&&!workshopMantle){
    const lining=p.binding?p.mantle:p.cloth;
    draw(g,collar,lining,0,.641,-.002,.93,.79,1,'cloth');
    if(armor){
      draw(g,travelShoulderWrap,p.cloth,0,0,0,1,1,1,'cloth');
      draw(g,clasp,p.goldLight,-.208,.592,.158,.60,.55,.49,'metal');
    }else{
      const drape=scholar?scholarDrape:courierDrape;
      draw(g,drape.cloth,p.cloth,0,0,0,1,1,1,'cloth');
      draw(g,drape.hem,p.binding,0,0,0,1,1,1,'cloth');
      const pin=scholar?[.202,.536,.193]:[-.216,.558,.178];
      draw(g,clasp,p.goldLight,...pin,.62,.53,.46,'metal');
      draw(g,clasp,p.overcoat,pin[0],pin[1],pin[2]+.016,.31,.27,.29,'metal');
    }
  }else if(leader){
    draw(g,collar,p.scarf,0,.612,.009,.97,.73,1,'cloth');
  }else if(!workshopMantle){
    draw(g,collar,p.scarf,0,.636,.012,1.04,1.14,1.13);
    node(g,[-.103,.563,.149],()=>draw(g,scarfKnot,p.scarf),.12,-.23,-.42);
    node(g,[.071,.466,.153],()=>draw(g,collarFold,p.cloth),-.47,.30,-.59);
    node(g,[-.117,.432,.169],()=>draw(g,collarFold,p.inner,0,0,0,.71,.86,.84),-.27,-.14,.62);
    draw(g,clasp,p.goldLight,-.226,.501,.090,.72,.64,.63,'metal');
  }
  return workshopMantle;
}

function feathers(g,t,dash,field){
  for(const side of [-1,1]){
    const flutter=.17*Math.sin(t*17+side)*(.4+dash);
    node(g,[side*.166,.42,-.12],()=>{
      for(let i=0;i<5;i++){
        if(field&&i===2)continue;
        node(g,[side*(.18+i*.071),.13-i*.038,-.01-i*.023],()=>{
          draw(g,lock,i%2?'#c1e5d4':'#ede5be',0,0,0,1.16,3.3+i*.32,.78);
        },-.52,side*.15,side*(-1.19+i*.157));
      }
    },.14,side*(.37+flutter),side*(.23+dash*.33));
  }
}

// The first impulse travels through the chest. Transfer part of the
// delayed load into both legs while the feet still support the target.
function kneeLoad(a,hit){
  if(a.reducedMotion)return 0;
  return .62*(hit.sink||0)+.047*Math.max(0,hit.weight-Math.max(0,hit.compression||0))+.048*(hit.catch||0);
}

// The outer model already tips about the floor. First buckle the knees,
// then let the hips turn in that same direction, without a fixed diagonal.
function fallPose(a,fall){
  const yaw=a.angle??0;
  const bearing=(a.recoilAngle??a.hitAngle??yaw)-yaw;
  const amount=between(fall,.16,.94)*(a.reducedMotion?.38:1);
  return {pitch:Math.cos(bearing)*amount,roll:-Math.sin(bearing)*amount,
    drop:.105*between(fall,0,.51)*(a.reducedMotion?.38:1)};
}

export function drawAdventurer(g,a,t){
  const leader=leaderStyle(a);
  const base=a.role==='hero'?heroPalette(a):leader?{...colors.hero,...leader.colors}:colors.hero;
  const skin=workshopSkin(a);
  const p=skin||a.tint?{...base,...(skin&&{skin,skinLight:skin}),...(a.tint&&{cloth:a.tint,iris:a.tint})}:base;
  const caster=a.role==='seer';
  if(leader)g.scale(...leader.body);
  const isFootHero=a.role==='hero'&&!a.mounted;
  const phase=a.phase||0, m=clamp(isFootHero?a.gaitMove??a.move:a.move), dash=clamp(a.dash), hit=clamp(a.hit);
  const pose=stroke(a),enemy=a.opponent;
  const action=pose.transfer=actionTransfer(a,pose);
  pose.kick=a.role==='hero'&&!a.mounted?clamp(a.kickPose||0):0;
  const poseCycle=Math.cos(phase*tau-.28);
  pose.carry=readyBlade(a,m,poseCycle);
  if(pose.carry&&a.showcase)pose.carry.elevation=a.showcase.elevation;
  pose.guard=chainGuard(a,m,poseCycle);
  const moment=isFootHero&&!a.reducedMotion&&a.moment||null;
  pose.moment=moment;
  if(moment?.weary&&pose.carry){
    // Too tired to hold the point up between two breaths.
    const drop=moment.weary*(1-m)*(1-dash);
    pose.carry.elevation-=(a.weapon==='greatsword'?.78:.62)*drop+.05*drop*Math.sin(moment.pant);
  }
  if(moment&&pose.carry&&!pose.guard?.weight)pose.guard=momentGuard(moment,a.weapon,a.angle||0)||pose.guard;
  const guardWeight=(pose.guard?.weight||0)*(1-pose.power);
  const finisher=pose.finisher;
  const wind=clamp(a.windup), charge=chargePose(a);
  const recoil=Math.max(hit,clamp(a.recoil),clamp(a.stagger)*.68);
  const flinch=a.role==='hero'?braceImpact(a,pose.power):enemyFlinch(a);
  const turn=clamp(a.turn,-1,1), cycles=Math.sin(phase*tau);
  const fall=clamp(a.fall);
  const collapse=enemy&&fall?fallPose(a,fall):null;
  const mounted=!!a.mounted, pickup=clamp(a.pickupPose)*(1-pose.power);
  const rest=a.role==='hero'&&!a.reducedMotion?(1-m)*(1-dash)*(1-pose.power)*(1-wind)*(1-charge)*(1-recoil)*(1-pickup)*(1-.60*guardWeight):0;
  const weary=rest*(moment?.weary||0);
  const breath=rest*(weary?mix(Math.sin(t*2.38),Math.sin(moment.pant),moment.weary):Math.sin(t*2.38))*(1+1.5*weary);
  const brace=isFootHero?between(charge,.10,.74)*between(m,.10,.78)*(1-dash)*(1-pose.power):0;
  const bladeFeet=bladeFootwork(a,pose,m,dash);
  const attackStep=bladeFeet?null:attackFootwork(a,m,dash);
  const gait=isFootHero?{run:(a.sprintBlend??Number(!!a.sprint))*between(m,.24,.92)*(1-.38*brace),
    dashDrive:dash,breath,brace,attackStep,bladeFeet,...footDrive(a,m,dash,pose.power)}:null;
  if(gait){
    gait.weight=a.strideWeight??1;
    gait.length=a.strideLength??m/(.42-.065*gait.run);
    gait.drive=between(gait.length,1.48,4.28);
    // Slow walks have double support. At speed, shorten ground contact
    // while preserving leg reach and let the body fly between steps.
    gait.contact=Math.min(.61,mix(.95,1.13,gait.drive)/Math.max(.01,gait.length));
  }
  const travel=m*(1-(gait?.dashDrive||0))*(1-.08*brace);
  const stride=travel*(1-.65*pose.power);
  // Keep the upper body steady for aim without choking off the boot
  // lift or dragging the trailing foot back to idle during a running cast.
  const walkingAttack=bladeFeet||attackStep?between(m,.25,.92):0;
  const legStride=mix(stride,travel,walkingAttack);
  if(gait)gait.walkingAttack=walkingAttack;
  const step=poseCycle, load=gait?-Math.cos((phase-mix(.052,gait.contact*.52,gait.drive))*tau*2):Math.cos(phase*tau*2+.36);
  const footfall=load*(gait?legStride:m);
  const shift=gait?Math.sin(t*.83+.48)*rest:0;
  const stepLoad=attackStep?attackStep.step*attackStep.weight:0;
  const stanceWeight=bladeFeet?.weight||0, legTravel=1-stanceWeight;
  // Compress into the final third of the hold. Keep both hands and the
  // weapon in a single moving frame, including the transition to release.
  const coil=isFootHero&&!a.reducedMotion?between(charge,.62,1)*(1-pose.power):0;
  const bend=.046*coil+(.114*charge+.062*pose.power)*legTravel+(bladeFeet?.crouch??(finisher?.crouch||0));
  const dodge=gait?.stance;
  const crouch=bend+.145*wind+.115*dash+(dodge?dodge.dip*gait.slip:0)+.1*fall+(mounted?.10:.33)*pickup+.048*stepLoad+.045*guardWeight+
    (action?.dip||0)*(mounted?.25:1)+(gait?.land||0)*.101+Math.abs(gait?.launch||0)*.054+
    (a.role==='hero'?flinch.weight*.066:0)+.072*weary-.022*(moment?.raise||0);
  const hipBob=gait?footfall*mix(.031,.049,gait.drive)+.012*breath-legStride*legTravel*.054:footfall*.065+.010*Math.sin(t*2.8)*(1-m);
  const hip=1.011+hipBob-crouch-(enemy?.sag||0)*.09-
    (enemy?kneeLoad(a,flinch):0)-(collapse?.drop||0);
  const guardYaw=(pose.guard?.rotation||0)*guardWeight;
  if(gait)gait.hipTurn=step*stride*mix(.054,.089,gait.run);
  const walkingYaw=pose.sweep*.23*(1-walkingAttack)+turn*.097+(gait?.hipTurn||0)+guardYaw*.45;
  const weaponPivot=pose.sword?.pivot||0;
  // Square the feet independently of an upper-body turn. The full spinning
  // charge turns both together as the rear foot releases.
  const lowerYaw=bladeFeet?walkingYaw*legTravel+bladeFeet.swayYaw+bladeFeet.spin-weaponPivot:
    finisher?mix(walkingYaw,finisher.stanceYaw-weaponPivot,finisher.weight):walkingYaw;
  const stanceHeading=lowerYaw+weaponPivot;
  const lungeX=bladeFeet?bladeFeet.lateral*Math.cos(stanceHeading)+bladeFeet.advance*Math.sin(stanceHeading):0;
  const lungeZ=bladeFeet?bladeFeet.advance*Math.cos(stanceHeading)-bladeFeet.lateral*Math.sin(stanceHeading):0;
  const travelPitch=gait?stride*mix(.105,.29,gait.run)*mix(.35,1,gait.forward)+gait.dashDrive*.55+
    gait.launch*.23+gait.push*.11+gait.land*.16-gait.settle*.051+(dodge?dodge.lean*gait.slip:0):
    (m*.24+dash*.62)*.78+(enemy?.lean||0)*.115;
  const impactPitch=a.role==='hero'?flinch.depth*.34+flinch.weight*.045:flinch.depth*.44+flinch.weight*.06+
    (enemy?.sag||0)*.32*(1-fall)-(enemy?.gather||0)*.28+.22*(flinch.catch||0);
  const impactRoll=-flinch.side*(a.role==='hero'?.33:.39)-.15*(flinch.shoulder||0);
  const root=-.085*coil+travelPitch*(1-.60*pose.power)+impactPitch+wind*.18+(finisher?.torsoPitch??pose.follow*(pose.sword?.119:.19))+pickup*.61+brace*.075+
    (action?.pitch||0)+.27*weary-.075*(moment?.raise||0);
  const offset=(.080*pose.follow*(1-(finisher?.weight||0))-.064*charge)*legTravel+lungeZ;
  const transfer=gait?-stride*Math.cos((phase-.5*gait.contact)*tau)*mix(.043,.025,gait.drive)+shift*.022:m*cycles*.025;
  if(gait)gait.shift=transfer;
  // Carry most lateral recoil above the hips so planted boots stay put.
  const hipShift=enemy?.022*clamp(flinch.side,-.8,.8):.075*flinch.side;
  const sway=(transfer-pose.sweep*.062)*(1-(finisher?.weight||0))*legTravel+lungeX+hipShift;
  const raising=caster&&(!enemy||a.weapon==='wand'||a.weapon==='scales'||!a.weapon)?.12+Math.sin(t*2.3)*.087:0;
  const torsoSquash=clamp(.041+wind*(enemy?.038:.105)+charge*.077+
    (enemy?flinch.compression*.048:hit*.082)-footfall*.051-pose.follow*.046,0,.19);
  const carryWeight=(pose.carry?.weight||0)*(1-guardWeight)*(1-pose.power);
  const carryTwist=(pose.carry?.rotation||0)*carryWeight;
  const shoulderTurn=(gait?-step*stride*mix(.13,.22,gait.run)*(1-.72*brace)*(1-.42*carryWeight)+shift*.023+guardYaw+carryTwist:0)+
    (dodge?dodge.turn*gait.slip:0)+(action?.yaw||0)+(moment?.look||0)*.20*rest;
  const shoulderRoll=.065*coil+(gait?stride*cycles*mix(.065,.095,gait.run)*(1-.28*carryWeight)-shift*.029
    -.18*gait.bank+.063*gait.land-.093*dash:.10*cycles*m)+(dodge?dodge.roll*gait.slip:0)+(action?.roll||0);
  if(gait){
    // Head counter-rotates with the hips and shoulders to keep the eyes forward.
    gait.headPitch=travelPitch*.40+footfall*.027+(action?.pitch||0)*.63+.062*flinch.rattle;
    gait.headTurn=-shoulderTurn*.62-.21*Math.sin(weaponPivot)+.12*turn*(1-pose.power);
    gait.headRoll=-shoulderRoll*.58;
    if(moment){
      gait.headPitch+=.23*moment.raise-.14*moment.inspect-.13*weary;
      gait.headTurn+=moment.look*rest+.30*moment.inspect;
    }
  }
  const chestX=enemy?.181*flinch.side-hipShift:.064*flinch.side;
  const chestY=.023*breath-flinch.weight*.032-(flinch.sink||0)*.61;
  const chestZ=(finisher?.torsoAdvance||0)+flinch.depth*(enemy?.124:.077)+.054*stepLoad+(action?.reach||0)+(enemy?.reach||0)*.53;
  node(g,[sway,raising,offset],()=>{
    node(g,[0,hip,0],()=>{
      node(g,[0,-hip,0],()=>{
        let skirt=false;
        // A sister always wears a skirt; armor dyes it in the armor's colors.
        if(a.role==='hero'&&a.gender==='female'&&!mounted){
          // Follow the torso socket in pelvis space, tapering this shift
          // down to zero at the hem so a deep lunge cannot open the waist.
          const cs=Math.cos(lowerYaw),sn=Math.sin(lowerYaw);
          const waistX=cs*chestX-sn*chestZ,waistZ=sn*chestX+cs*chestZ;
          node(g,[waistX,hip-.076+chestY,waistZ],()=>{
            const load=gait.weight*between(gait.length,.35,2.8);
            // The boot travels furthest just after toe-off. The lower
            // folds trail that motion while the waistband stays anchored.
            const contact=Math.cos((phase-gait.contact-.044)*tau*2);
            const hemSpread=clamp(load*(.96+.155*contact)+dash*.43+gait.land*.18+gait.settle*.12+pose.power*.99,0,1.48);
            const tint=a.look?.armor?skirtDye(p):null;
            // One hem follows both knees. Lift the fabric above the
            // advancing leg and stream the loose edge away from a turn.
            const swing=Math.cos((phase-gait.contact*.42)*tau)*load;
            const flutter=a.reducedMotion?{side:0,drag:0}:{
              side:-.063*gait.bank-.026*swing-.043*pose.sweep,
              drag:-.083*dash-.032*gait.settle-.013*load+.012*pose.follow,
              lift:.094*dash+.029*gait.land+.022*load+.019*pose.power,
              bank:.129*swing+.062*turn*m-.080*pose.power,
              rake:.166*dash-.059*gait.settle+.105*pose.power+.05*load*contact
            };
            flutter.side-=waistX/1.52;flutter.drag-=waistZ/1.36;
            skirt=drawWorkshopOutfit(g,a,'skirt',{scale:[1.52,1.07,1.36],hemSpread,tint,flutter});
          },-stride*.038-dash*.055,cycles*stride*.092,cycles*stride*.028);
        }
        leg(g,p,-1,hip,phase,legStride,dash,recoil,pose,mounted,gait,skirt);
        leg(g,p,1,hip,phase,legStride,dash,recoil,pose,mounted,gait,skirt);
      },0,lowerYaw,0);
      node(g,[chestX,chestY,chestZ],()=>{
        const slim=(a.gender==='female'?.93:1)*(leader?.shoulders||1);
        g.scale((1+torsoSquash*.56+.018*breath)*slim,1-torsoSquash+.019*breath,(1+torsoSquash*.42+.031*breath)*(a.gender==='female'?.96:1));
        if(a.equipment)node(g,[0,-1,0],()=>a.equipment('back'));
        const workshopMantle=clothingDetails(g,p,caster,a,t,pose,gait);
        if(!workshopMantle)mantleCloth(g,p,a,a.reducedMotion?0:t,m,dash,pose);
        if(a.look?.shield)shieldOnBack(g,a.look.shield,p);
        if(a.wings&&(dash>.035||a.showWings))feathers(g,t,dash,a.detail==='field');
        drawHead(g,p,a,caster,t,pose,m,gait,flinch);
        const armPhase=gait?-step*stride*(1-pose.power)*(1-.78*brace):cycles*m*(1-pose.power);
        pose.grips=bladeGrips(g,a,pose,m,poseCycle);
        for(const s of [-1,1])arm(g,p,a,s,m,s*armPhase,pose,dash,gait,flinch);
      },root+(collapse?.pitch||0)*.69,pose.sweep*(enemy?.81:.60)-turn*.24+shoulderTurn-flinch.side*.22+(flinch.twist||0),
        shoulderRoll-.19*turn+impactRoll-.21*pickup+(enemy?.turn||0)*.11+(collapse?.roll||0)*.69);
    },collapse?collapse.pitch*.31:fall*.86,0,collapse?collapse.roll*.31:fall*.89);
  },0,pose.sword?.pivot);
}

const horseBody=loft([
  [-.84,.052,.090,.06],[-.78,.254,.235,.012],[-.63,.368,.344,.034],
  [-.42,.392,.389,.057],[-.10,.324,.371,.068],[.24,.356,.393,.046],
  [.53,.380,.392,-.017],[.69,.263,.271,-.086],[.77,.065,.142,-.05]
],12);
const horseNeck=loft([
  [-.25,.280,.256,.00],[-.09,.276,.277,.022],[.13,.244,.269,.023],
  [.33,.195,.227,.035],[.51,.158,.207,.033],[.64,.121,.143,.045]
],10);
const horseFace=loft([
  [-.33,.116,.134,.033],[-.27,.152,.146,.018],[-.14,.134,.132,.017],
  [.02,.147,.165,.015],[.19,.194,.197,.006],[.33,.158,.156,-.004],
  [.39,.096,.096,-.016]
],12);
const horseSock=loft([
  [-1.06,.074,.082,.026],[-.92,.078,.078,.009],[-.44,.057,.061,.010],
  [-.09,.088,.094,.004],[.045,.093,.096,0]
],8);
const horseHoof=loft([
  [-.063,.089,.112,.022],[-.038,.104,.115,.023],[.042,.090,.100,.013],
  [.078,.071,.085,.007]
],8);
const horseEar=loft([
  [-.025,.066,.042,0],[.038,.064,.042,.017],[.127,.045,.026,.005],[.223,.010,.013,-.016]
],7);
const horseHair=loft([
  [-.05,.059,.067],[.065,.112,.066,.025],[.22,.105,.057,.023],
  [.39,.079,.050,-.015],[.57,.047,.038,-.064],[.75,.002,.003,-.143]
],8);
const horsePad=loft([
  [-.37,.240,.027,-.017],[-.26,.285,.082,-.004],[-.05,.320,.091,.003],
  [.161,.290,.077,.012],[.292,.211,.051,-.019]
],10);
const tack={
  sword:{hide:'#93abc2',light:'#d5e5ed',mane:'#335678',blanket:'#18456b',trim:'#b5f4ff'},
  greatsword:{hide:'#9c5244',light:'#b6745d',mane:'#443044',blanket:'#963e3d',trim:'#e2b279'},
  wand:{hide:'#918a64',light:'#b8b38b',mane:'#625b48',blanket:'#426d64',trim:'#e8d0a2'},
  scales:{hide:'#303140',light:'#484a5d',mane:'#221f2c',blanket:'#5a4774',trim:'#c4a7cd'},
  bow:{hide:'#c9c3b1',light:'#e7dfcb',mane:'#a49987',blanket:'#3d646c',trim:'#dfc293'}
};

function horseLeg(g,p,side,front,m,gait,dash,bob){
  const hoofPhase=(gait+(side>0?.22:0)+(front?.55:0))%1;
  const swing=clamp((hoofPhase-.48)/.52);
  const airborne=Math.sin(Math.PI*swing)**1.45*m;
  const stride=hoofPhase<.48?mix(.57,-.51,hoofPhase/.48):
    mix(-.51,.57,ease(swing))+swing*(1-swing)*(2*swing-1);
  const x=side*(front?.241:.259),z=front?.49:-.55;
  const y=.99, ankleY=.087+airborne*(front?.34:.42)-bob;
  const ankleZ=z+stride*m*(.76+dash*.26);
  const kneeY=mix(y,ankleY,.46)+airborne*.08;
  const kneeZ=mix(z,ankleZ,.42)+(front?.07:-.24)+airborne*(front?-.22:.14);
  const thighLength=Math.hypot(y-kneeY,z-kneeZ), shinLength=Math.hypot(kneeY-ankleY,kneeZ-ankleZ);
  node(g,[x,y,z],()=>{
    draw(g,topSleeve,p.hide,0,0,0,front?.13:.171,thighLength,.163);
    draw(g,sphere,p.light,0,-.103,.005,front?.115:.152,.23,.160);
  },Math.atan2(z-kneeZ,y-kneeY));
  node(g,[x,kneeY,kneeZ],()=>{
    draw(g,sphere,p.hide,0,0,0,.092,.116,.100);
    draw(g,horseSock,p.light,0,0,0,1,shinLength,1);
  },Math.atan2(kneeZ-ankleZ,kneeY-ankleY));
  node(g,[x,ankleY,ankleZ],()=>draw(g,horseHoof,p.mane),airborne*.44);
}

export function drawMountedAdventurer(g,a,t){
  const p=tack[a.weapon]||tack.bow;
  const silver=a.weapon==='sword';
  const motion=clamp(a.gaitMove??a.move), dash=clamp(a.dash), turn=clamp(a.turn,-1,1);
  const gait=(a.phase||0)%1;
  const wave=Math.sin(gait*tau), weight=clamp(.87*motion+.21*dash);
  const spring=Math.sin(gait*tau-.48)*weight,calm=a.reducedMotion?.42:1;
  const bob=weight*(.042+wave*.091*calm), sway=weight*.039*Math.sin(gait*tau+.4)*calm;
  if(a.reducedMotion)t=0;
  g.push();
  g.translate(sway,bob,0);
  for(const s of [-1,1])for(const f of [true,false])horseLeg(g,p,s,f,weight,gait,dash,bob);
  node(g,[0,1.11,0],()=>{
    node(g,[0,0,0],()=>draw(g,horseBody,p.hide),Math.PI*.5);
    node(g,[0,.18,.49],()=>{
      draw(g,horseNeck,p.light);
      for(let j=0;j<4;j++){
        node(g,[(j%2?.058:-.074),.13+j*.145,-.20],()=>draw(g,horseHair,p.mane,0,0,0,.88,.54,.83),
          -1.95-wave*.12,-.35-Math.sin(t*5+j)*.17,.26);
      }
      node(g,[0,.597,.132],()=>{
        draw(g,horseFace,p.hide);
        draw(g,sphere,p.light,0,-.243,.066,.149,.108,.149);
        node(g,[.021,.258,.137],()=>draw(g,horseHair,p.mane,0,0,0,.72,.41,.67),1.92,0,.42);
        for(const s of [-1,1]){
          node(g,[s*.109,.334,-.062],()=>{
            draw(g,horseEar,p.hide);
            draw(g,horseEar,p.blanket,0,.021,.029,.63,.81,.54);
          },-.18+Math.sin(t*2.6+s)*.15+.20*weight,0,-s*.21);
          draw(g,sphere,'#25293d',s*.157,.168,.092,.035,.041,.040);
          draw(g,sphere,'#f4e6c4',s*.173,.178,.107,.011,.011,.009);
          draw(g,sphere,p.mane,s*.109,-.214,.175,.031,.023,.021);
          g.beam(s*.151,-.143,.070,s*.145,.19,-.030,.029,p.blanket);
          draw(g,sphere,p.trim,s*.152,-.145,.075,.035,.035,.035);
        }
        g.beam(-.154,-.113,.114,.154,-.113,.114,.018,p.blanket);
        node(g,[0,.098,.187],()=>draw(g,armorInlay,p.trim,0,0,0,.47,.57,1,'metal'),.18);
        if(silver)draw(g,armorInlay,'#257fba',0,.096,.207,.27,.36,.75,'metal');
      },-1.18+spring*.16*calm,-turn*.18);
    },.44-wave*weight*.11*calm,-turn*.13);
    node(g,[0,.10,-.745],()=>{
      draw(g,horseHair,p.mane,0,0,0,1.42,1.37,1.07);
      draw(g,horseHair,p.light,.022,.094,-.045,.51,.92,.58);
    },-2.34+weight*.83,Math.sin(t*4)*.28+turn*.29,-.067);
    draw(g,sphere,'#372e40',0,.392,-.078,.309,.126,.407,'leather');
    draw(g,horsePad,p.blanket,0,.438,-.096,.82,.29,1.36);
    for(const s of [-1,1]){
      node(g,[s*.338,.114,-.088],()=>{
        draw(g,horsePad,p.blanket);
        g.beam(-.228,-.30,.035,.228,-.30,.035,.028,p.trim);
        draw(g,armorInlay,p.trim,0,-.055,.105,.72,.97,1,'metal');
        g.beam(-.197,-.245,.047,.197,-.245,.047,.010,'#ffdeb1');
      },s*.08,s*Math.PI*.5,s*.079);
      g.beam(s*.32,.295,-.18,s*.48,-.182,-.253,.036,'#54434b');
      g.beam(s*.48,-.184,-.226,s*.48,-.198,-.092,.023,p.trim);
      g.beam(s*.16,.82,1.012,s*.26,.49,.30,.020,p.trim);
      // Three swept silver plumes on each rear saddle plate flare out
      // as the rider lands a cut and settle with the recovery.
      if(silver){
        const flare=a.reducedMotion||!a.attackStage||a.attackStage==='gather'?0:
          a.attackStage==='strike'?1:1-ease(a.attackPhase);
        node(g,[s*.34,.17,-.36],()=>{
          for(let i=0;i<3;i++){
            node(g,[s*.017*i,.06-.072*i,0],()=>{
              draw(g,horseHair,['#e5faff','#71c6ed','#c7e9ff'][i],0,0,0,.94,1.19-i*.14,.65,'metal');
            },-.98-i*.31,-s*(.36+.12*i),-s*.56);
          }
        },.09*spring*calm,-s*(.18+.48*flare),-s*.12);
      }
    }
    // The rider yields at the hips just behind the saddle's rise. Counter
    // the horse's pitch so the head and aiming hand remain steady.
    node(g,[0,-.46-.027*spring*calm,-.06],()=>{
      drawAdventurer(g,{...a,move:motion*.27,dash:dash*.26},t);
    },-.058+(.035*spring-.081*wave*weight)*calm+.11*dash,0,-turn*.105);
  },weight*wave*.116*calm+dash*.025,0,-turn*.14);
  g.pop();
}

// The snout, brows and cranium share a continuous head surface.
const houndHead=loft([
  [-.129,.079,.126,.003],[-.108,.135,.173,-.006],[-.071,.156,.211,.013],
  [-.028,.159,.221,.023],[.018,.158,.202,.017],[.061,.142,.153,-.019],
  [.104,.127,.113,-.044],[.137,.102,.092,-.052],[.151,.046,.047,-.055]
],24,(p,a)=>{
  const front=Math.max(0,Math.cos(a));
  p[0]*=1-.37*front**5;
  p[2]+=.034*front**9*Math.exp(-((p[1]+.077)**2)/.0031);
  p[1]+=.021*front**6;
  return p;
});
const houndRuff=loft([
  [-.15,.036,.018,.025],[-.110,.092,.041,.021],[-.040,.106,.049,.001],
  [.032,.081,.041,-.030],[.110,.053,.026,-.051],[.181,.006,.009,-.093]
],12,(p,a,i)=>[p[0]+.023*Math.sin(i*.57),p[1]+.012*Math.cos(a*3),p[2]]);
const jaw=loft([[-.038,.040,.019],[-.012,.062,.026],[.035,.070,.030],
  [.087,.079,.033],[.140,.087,.036],[.184,.064,.024]],12);
const horn=loft([[-.01,.031,.040],[.02,.061,.043],[.099,.048,.027,-.033],[.201,.028,.02,-.061],[.27,.002,.003,-.089]],8);
const houndTail=loft([[-.041,.071,.063],[.067,.086,.071],[.173,.093,.066,-.013],
  [.285,.077,.059,-.030],[.431,.059,.048,-.083],[.550,.031,.028,-.136],[.626,.004,.006,-.168]],12);
const houndRib=loft([
  [-.60,.047,.063,-.039],[-.535,.139,.132,-.030],[-.396,.178,.176,-.018],
  [-.212,.162,.146,-.026],[-.061,.177,.166,.007],[.118,.221,.219,.025],
  [.260,.229,.237,.017],[.414,.187,.204,-.010],[.535,.131,.149,-.044]
],18);
const houndMane=loft([[-.23,.109,.123,.007],[-.135,.180,.177,.023],[-.009,.216,.215,.025],
  [.09,.212,.192,-.008],[.19,.157,.147,-.041],[.273,.114,.111,-.048]],16);
const houndThigh=loft([[-.240,.045,.053],[-.187,.066,.062,.011],[-.131,.095,.082,.015],
  [-.062,.110,.091,.013],[.011,.099,.095,-.012],[.068,.061,.066,-.021],[.102,.017,.018,-.016]],12);
const houndShin=loft([[-.297,.052,.062,.021],[-.272,.063,.068,.021],[-.208,.037,.039,-.021],
  [-.139,.039,.042,-.020],[-.043,.052,.057,-.012],[.025,.062,.065,.008],[.068,.044,.047]],14);
const houndPaw=loft([[-.040,.053,.079,.032],[-.027,.067,.092,.036],[-.010,.068,.094,.032],
  [.023,.054,.061,.010],[.048,.037,.036,-.021]],12);
const houndEar=loft([[-.008,.044,.035],[.042,.046,.025],[.096,.034,.019,-.018],
  [.147,.019,.012,-.032],[.187,.003,.005,-.047]],12);
const houndCoats=dressFoes({
  ephesus:['#6d4f45','#7a5a4c','#b98b72','#2b2529','#f0b56a'],
  smyrna:['#6e6152','#7f7060','#bdae95','#302c2b','#f0d99a'],
  pergamum:['#4c625a','#70887a','#99a68b','#293b39','#efe0ac'],
  thyatira:['#654b54','#956173','#ba967a','#362b38','#ffc08f'],
  sardis:['#5a5963','#80797a','#ac9f91','#333139','#e7cf9a'],
  philadelphia:['#4c596c','#697d97','#a4acc1','#273747','#d0ddd5'],
  laodicea:['#506661','#718b7a','#9fb2a2','#293734','#e8c686'],
  inner:['#575270','#7c7896','#b5a7c2','#29283f','#e2c1f6'],
  babylon:['#625659','#8d6963','#b0937a','#352c34','#f0cb92'],
  spirit:['#534867','#756285','#a98bb8','#2b243e','#e7b9e6']
},houndTone);

export function drawSpectralHound(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, dash=clamp(a.dash), wind=clamp(a.windup);
  const flinch=enemyFlinch(a), fall=clamp(a.fall);
  const neckSide=flinch.neckSide??flinch.side,neckDepth=flinch.neckDepth??flinch.depth;
  const twist=flinch.twist||0;
  const drag=flinch.drag||0,brace=flinch.brace||0,buckle=flinch.catch||0;
  const action=a.opponent;
  const leap=action?Math.max(action.strike,dash*.63):Math.max(0,Math.sin((1-clamp(a.attack))*Math.PI))*clamp(a.attack*2);
  const landing=action?.trail||0;
  const crouch=.12*wind+.083*landing+.079*(action?.sag||0);
  const altitude=Math.cos(phase*tau*2)*m*.025+leap*.147-crouch;
  const hitPitch=flinch.depth*.13;
  const pitch=-.095*m-.065*(action?.lean||0)-.19*leap+.17*landing+hitPitch;
  const thrust=.215*leap-.082*wind;
  // Transfer the blow into the front legs. The sternum moves first, then
  // the muzzle follows; the pelvis and paws stay near their contact points.
  const loadX=.176*flinch.side,loadZ=.156*flinch.depth;
  // The ribcage can travel farther than the paw's supporting leg can
  // reach. Let the shoulder roll over its socket on a hard shove.
  const frontTravel=.84/Math.max(1,Math.hypot(loadX,loadZ)/.118);
  const dip=.046*flinch.weight+flinch.sink*.76+.023*drag;
  const [coat,back,chest,hollow,eye]=houndCoats[a.church]||houndCoats.ephesus;
  const hide=a.wrath&&a.tint?a.tint:coat;
  const field=a.detail==='field';
  node(g,[0,altitude,thrust],()=>{
    node(g,[loadX*.63,.568-dip*.76,loadZ*.65],()=>draw(g,houndRib,hide,0,0,0,1,1,1,'hair'),
      Math.PI*.5+dip*.55,loadX*.91);
    node(g,[loadX,.622-dip,.234+loadZ],
      ()=>draw(g,houndMane,back,0,0,0,1,1,1,'hair'),Math.PI*.42+flinch.depth*.18,flinch.side*.12+twist,-flinch.side*.29);
    if(a.equipment)node(g,[loadX,-dip,loadZ],()=>a.equipment('collar'));
    for(const s of [-1,1])for(const front of [-1,1]){
      // Opposite paws alternate during a trot; pairs gather for a bound.
      const clock=phase+(front<0?.5:0)+.062;
      const d=footMotion(clock%1,m,s);
      // One foreleg folds and the other catches the weight on a lateral
      // slash. Solve the paw target after shifting its shoulder.
      const brace=front>0?frontTravel:.15,shift=brace*loadZ;
      const bendY=(front>0?.84:.15)*(dip+(front>0?.048*s*(flinch.shoulder||0):0));
      // The paw socket sits .085 above ground. Cancel the corresponding
      // fore/aft travel when the ribcage pitches around the floor pivot.
      const reach=d.z*.68+(front>0?.23:-.13)*leap-thrust*(1-leap)-shift-.085*hitPitch;
      const jointZ=(front>0?.269:-.368)+shift;
      const clearance=d.lift*.54+leap*(front>0?.19:.32);
      const down=.458+altitude-pitch*jointZ-clearance-bendY;
      const displaced=brace*loadX;
      const bank=displaced?Math.atan2(displaced,Math.max(.17,down)):0;
      const {angle,bend}=limbBend(.191,.284,reach,displaced?Math.hypot(down,displaced):down,front>0?1:-1);
      node(g,[s*(front>0?.157:.126)+brace*loadX,.543-bendY,jointZ],()=>{
        draw(g,houndThigh,front>0?back:hide,0,0,0,front>0?.91:1.10,1,1,'hair');
        node(g,[s*.019,-.191,front>0?.008:.017],()=>{
          draw(g,houndShin,hide,0,0,0,1,1,1,'hair');
          node(g,[0,-.284,.024],()=>{
            draw(g,houndPaw,hide,0,0,0,1,1,1,'hair');
            if(!field)for(const toe of [-1,0,1])draw(g,horn,chest,toe*.029,-.015,.101,.18,.070,.37,'leather');
          },-angle-bend-pitch+d.rock*.52+leap*front*.18);
        },bend);
      },angle,front*.08*s,front*s*.095-bank);
    }
    node(g,[loadX+neckSide*.123+twist*.16,.784-dip-flinch.weight*.025-fall*.12+.072*drag-.084*buckle,.481+loadZ+neckDepth*.124],()=>{
      draw(g,houndHead,hide,0,0,0,1,1,1,'hair');
      for(const s of [-1,1]){
        node(g,[s*.110,-.035,-.027],()=>draw(g,houndRuff,chest,0,0,0,.83,.87,.87,'hair'),-1.12,s*.29,s*.28);
        node(g,[s*.099,.090,-.070],()=>{
          draw(g,houndEar,back,0,0,0,1,1,1,'hair');
          draw(g,houndEar,hollow,0,.015,.022,.66,.74,.52,'hair');
        },-.28-.15*wind-flinch.weight*.37-.17*landing-.55*Math.max(0,s*(flinch.shoulder||0))-.33*brace,0,-s*(.40+.42*drag));
        node(g,[s*.115,.038,.137],()=>{
          draw(g,eyeShape,hollow,0,0,0,.72,.77,.55,'faceDetail');
          draw(g,eyeShape,eye,-s*.003,-.002,.006,.46,.46,.36,'faceDetail');
          draw(g,irisLens,hollow,-s*.004,-.002,.014,.18,.37,.36,'faceDetail');
        },0,s*.49,-s*.22);
        if(!field)node(g,[s*.055,-.096,.221],()=>draw(g,horn,'#cbb796',0,0,0,.30,.135,.30,'leather'),0,0,Math.PI);
      }
      node(g,[0,-.086,.069],()=>draw(g,jaw,hollow,0,0,0,.97,1,1,'leather'),Math.PI*.52+leap*.31+wind*.15+.36*drag);
      draw(g,sphere,hollow,0,-.037,.265,.064,.032,.031,'leather');
    },wind*.21+leap*.18+neckDepth*.43-.13*brace+.29*buckle,
      Math.sin(t*1.8)*.08*(1-m)+neckSide*.40+twist*.92,-neckSide*.42-.21*(flinch.shoulder||0));
    node(g,[0,.650,-.48],()=>draw(g,houndTail,back,0,0,0,1,1,1,'hair'),
      -1.43-dash*.34+flinch.weight*.23+.24*landing-.32*drag+.42*buckle,
      Math.sin(t*5.7)*(.25+m*.21)-neckSide*.33-(action?.turn||0)*.55-twist*.65,0);
  },pitch,(action?.turn||0)*.16,.15*fall);
}

const guardBody=loft([
  [-.172,.253,.184],[-.083,.281,.206],[.067,.290,.213,.004],
  [.188,.335,.237,.013],[.338,.390,.266,.019],[.489,.433,.259,-.002],
  [.564,.381,.235,-.016],[.641,.295,.205,-.011],[.678,.161,.143,.009]
],16,(p,a,i)=>{
  const edge=.009*Math.cos(a*6+i*.36);
  return [p[0]+Math.sin(a)*edge,p[1],p[2]+Math.cos(a)*edge];
});
const guardShoulder=loft([
  [-.114,.071,.086,-.002],[-.088,.132,.113,-.006],[-.033,.161,.145,-.005],
  [.028,.174,.157,-.009],[.074,.151,.138,-.031],[.112,.107,.098,-.044],[.132,.057,.075,-.053]
],14,(p,a)=>[p[0],p[1]+.027*Math.cos(a*2),p[2]]);
const guardGreave=loft([
  [-.226,.078,.086,.013],[-.199,.107,.116,.023],[-.089,.104,.116,.011],
  [.061,.114,.124,.014],[.148,.120,.132,.025],[.187,.100,.110,.021],[.211,.066,.080,.006]
],14,(p,a)=>[p[0],p[1],p[2]+.020*Math.max(0,Math.cos(a))**6]);
const guardKnee=loft([[-.090,.080,.088],[-.062,.101,.102],
  [.008,.112,.109],[.062,.092,.098,-.014],[.088,.067,.072,-.014]],12);
const guardNeck=loft([[-.055,.124,.110],[.002,.112,.100],
  [.058,.104,.092],[.087,.087,.071,-.008]],14);
const gauntlet=loft([
  [-.431,.056,.064,.045],[-.408,.105,.099,.038],[-.350,.111,.110,.024],
  [-.301,.090,.088,.023],[-.256,.083,.088,.012],[-.162,.112,.107,.005],
  [-.068,.114,.103,-.008],[-.025,.089,.085,-.003]
],14);
const guardWard=loft([
  [-.177,.028,.027,.002],[-.149,.109,.030,.001],[-.091,.155,.034,.004],
  [.035,.161,.040,.003],[.133,.119,.041,.007],[.177,.056,.035,.006],[.184,.024,.026,.004]
],16);
const guardLappet=loft([
  [-.323,.043,.018,.031],[-.304,.081,.026,.025],[-.184,.096,.032,.004],
  [-.098,.102,.030,-.016],[.010,.088,.022,-.027],[.047,.072,.017,-.031]
],12,(p,a,i)=>[p[0],p[1]+.038*Math.sin(a)*(1-i/5),p[2]]);
const guardLooks=dressFoes({
  ephesus:{rock:'#526176',shell:'#6c8290',alloy:'#b39771',lit:'#eac892',dark:'#303a4b',body:[1.04,.99,1,1],crest:'olive'},
  smyrna:{rock:'#69525c',shell:'#947981',alloy:'#b78367',lit:'#f5c09b',dark:'#3d2e3a',body:[1.10,.93,.95,1.04],crest:'cloth'},
  pergamum:{rock:'#475f55',shell:'#6b8470',alloy:'#bcab79',lit:'#e6d49f',dark:'#293d37',body:[.91,1.03,1.09,.88],crest:'spine'},
  thyatira:{rock:'#583f46',shell:'#7d6262',alloy:'#ba7864',lit:'#f1b18c',dark:'#352a35',body:[1.10,.96,1,1.27],crest:'forge'},
  sardis:{rock:'#545964',shell:'#81868d',alloy:'#a0917a',lit:'#dccead',dark:'#333946',body:[.95,.92,.97,.96],crest:'shroud'},
  philadelphia:{rock:'#415d70',shell:'#7794a4',alloy:'#bb9a62',lit:'#f3dca5',dark:'#283d4d',body:[1.0,1.02,1.10,.97],crest:'key'},
  laodicea:{rock:'#43665f',shell:'#6b8d7f',alloy:'#a98e62',lit:'#e5c297',dark:'#304843',body:[1.03,.99,.91,1.05],crest:'spout'},
  inner:{rock:'#514a68',shell:'#7b7593',alloy:'#a496ba',lit:'#e8d5f0',dark:'#302a44',body:[.92,1.02,1.05,.93],crest:'mirror'},
  babylon:{rock:'#64505b',shell:'#8b6f73',alloy:'#c3a473',lit:'#f9dba1',dark:'#3b2d3a',body:[1.04,1.03,1.11,1.06],crest:'crown'},
  spirit:{rock:'#59495d',shell:'#826983',alloy:'#ba94a3',lit:'#ead2df',dark:'#352b42',body:[.99,1.02,.98,1.03],crest:'spine'}
},guardTone);
const silverWarden={...guardLooks.ephesus,rock:'#596374',shell:'#818f9c',alloy:'#bac0bf',lit:'#ebe0ca'};
const openGuardCap=loft([[.286,.166,.153,-.012],[.306,.175,.158,-.015],
  [.351,.165,.148,-.022],[.402,.127,.114,-.026],[.436,.059,.058,-.028],[.449,.007,.012,-.028]],14,
  (p,a,i)=>[p[0],p[1]+.028*Math.max(0,Math.cos(a))*(1-i/5),p[2]]);
const openGuardHeadLayers=['neck','scalp','fringe'];

function guardInsignia(g,p,t){
  if(p.crest==='key'){
    // Ring bow and raised, asymmetric teeth of a Roman bronze key.
    const ring=[[-.065,.065],[0,.105],[.065,.065],[.065,.005],[0,-.033],[-.065,.005]];
    for(let i=0;i<ring.length;i++){
      const [x,y]=ring[i],[u,v]=ring[(i+1)%ring.length];
      g.beam(x,y,.081,u,v,.081,.018,p.lit);
    }
    g.beam(0,-.025,.081,0,-.151,.081,.023,p.alloy);
    g.beam(.003,-.114,.081,.060,-.114,.081,.024,p.lit);
    g.beam(.059,-.114,.081,.059,-.074,.081,.021,p.lit);
  }else if(p.crest==='spout'){
    // The same curved socket and cheeks that frame the old stone spouts.
    draw(g,guardWard,p.alloy,0,.013,.068,.81,.59,1,'metal');
    for(const s of [-1,1]){
      draw(g,sphere,p.shell,s*.075,.064,.101,.029,.034,.018,'stone');
      draw(g,eyeShape,p.dark,s*.048,.035,.121,.46,.88,.51,'faceDetail');
    }
    draw(g,clasp,p.lit,0,-.052,.099,.77,.50,.68,'metal');
  }else if(p.crest==='olive'||p.crest==='spine'){
    for(const s of [-1,1])node(g,[s*.047,-.010,.082],()=>{
      draw(g,armorInlay,p.alloy,0,0,0,.67,1.12,.45,'metal');
    },0,0,s*-.39);
  }else if(p.crest==='mirror'){
    draw(g,guardWard,p.lit,0,0,.057,.45,.57,.50,'metal');
    draw(g,guardWard,p.shell,0,0,.076,.36,.46,.35,'metal');
  }else{
    draw(g,armorInlay,p.alloy,0,0,.058,1.27,1.42,.73,'metal');
    draw(g,armorInlay,p.lit,0,.002,.072,.63,.72+.06*Math.sin(t*5),.47,'metal');
  }
}

function guardCrest(g,p,boss){
  if(p.crest==='olive'||p.crest==='crown'||p.crest==='spine'){
    const height=p.crest==='spine'?1.26:boss?.97:.76;
    draw(g,crownPoint,p.alloy,0,.359,.144,.94,height,.77,'metal');
    for(const s of [-1,1])node(g,[s*.123,.31,.101],()=>{
      draw(g,armorInlay,p.alloy,0,0,0,.55,1.75,.58,'metal');
    },0,s*.28,-s*.42);
  }else if(p.crest==='shroud'||p.crest==='cloth'){
    for(const s of [-1,1])node(g,[s*.143,.157,.034],()=>{
      draw(g,houndRuff,p.alloy,0,0,0,.58,.78,.66,'cloth');
    },0,s*.61,s*.15);
  }else if(p.crest==='forge'||p.crest==='spout'){
    const taper=p.crest==='forge'?1.01:.62;
    for(const s of [-1,1])node(g,[s*.152,.320,-.018],()=>{
      draw(g,horn,p.alloy,0,0,0,.82,taper,1,'metal');
    },-.37,0,-s*.52);
  }else{
    draw(g,armorInlay,p.alloy,0,.338,.147,.76,1.32,.61,'metal');
  }
}

function guardSkirt(g,p,a){
  const metal=p.crest==='forge'||p.crest==='olive'||p.crest==='crown';
  const length=p.crest==='shroud'||p.crest==='cloth'||p.crest==='key'?1.12:.72;
  for(const s of [-1,1]){
    const pitch=.10+s*.12*Math.sin((a.phase||0)*tau)*clamp(a.move);
    node(g,[s*.177,.013,.184],()=>{
      draw(g,guardLappet,metal?p.shell:p.dark,0,0,0,1,length,1,metal?'stone':'cloth');
      draw(g,armorInlay,p.alloy,0,-.069,.021,.49,.78,.63,'metal');
    },pitch,s*.23,s*.109);
  }
  if(p.crest==='spine'||p.crest==='spout'||p.crest==='shroud'){
    node(g,[0,.008,.209],()=>{
      draw(g,guardLappet,p.shell,0,0,0,.73,1.27,1,'cloth');
      draw(g,armorInlay,p.alloy,0,-.047,.037,.52,.95,.80,'metal');
    },.062);
  }
}

// Two unequal links solve to the current ankle height. A grounded leg
// bends under the weight of a heavy blow rather than sinking into the floor.
function limbBend(upper,lower,reach,down,sign=1){
  const length=clamp(Math.hypot(reach,down),Math.abs(upper-lower)+.001,upper+lower-.0001);
  const shoulder=Math.acos(clamp((upper**2+length**2-lower**2)/(2*upper*length),-1,1));
  const joint=Math.acos(clamp((length**2-upper**2-lower**2)/(2*upper*lower),-1,1));
  return {angle:-Math.atan2(reach,down)-sign*shoulder,bend:sign*joint};
}

export function drawStoneGuard(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, pose=stroke(a);
  const mood=expressionPose(a.expression);
  const wind=clamp(a.windup),flinch=enemyFlinch(a);
  const p=a.fieldRole==='demetrius'?silverWarden:(guardLooks[a.church]||guardLooks.ephesus);
  const motion=a.opponent,fall=clamp(a.fall);
  const collapse=motion&&fall?fallPose(a,fall):null;
  const y=.791-(motion?kneeLoad(a,flinch)*.58:0)-(collapse?.drop||0)*.75-
    (motion?.dip??(wind*.073+pose.power*.027))-.025*flinch.weight-flinch.sink*.83+
    (.019*Math.cos(phase*tau*2)-.021)*m;
  const [width,height,helmHeight,fist]=p.body;
  const field=a.detail==='field';
  const drag=flinch.drag||0,buckle=flinch.catch||0;
  const gait=phase*tau,lean=m*.127+pose.follow*.23+.34*flinch.depth-.115*wind+.25*buckle+
    (motion?.sag||0)*.31*(1-fall)+.16*clamp(a.dash)+.11*(motion?.lean||0);
  const drive=motion?.reach??.12*pose.follow;
  node(g,[0,0,0],()=>{
    for(const s of [-1,1]){
      const foot=footMotion(phase,m,s),z=foot.z*.68-s*.152*(1-m);
      const height=.101+foot.lift*.51+(s>0?.053*pose.follow:0);
      const {angle,bend}=limbBend(.291,.38,z,y-.044-height);
      node(g,[s*.215*width,y-.044,0],()=>{
        draw(g,topSleeve,p.dark,0,0,0,.139,.36,.145,'leather');
        node(g,[0,-.291,0],()=>{
          draw(g,guardKnee,p.dark,0,-.009,.014,1,1,1,'leather');
          draw(g,guardGreave,p.rock,0,-.19,0,width,1,1,'stone');
          draw(g,guardWard,p.shell,0,-.119,.090,.65,.91,.73,'stone');
          node(g,[0,-.38,.026],()=>draw(g,footShape,p.dark,0,0,0,1.35,1.06,1.21,'leather'),
            -angle-bend+foot.rock*.46+.16*pose.follow*(s>0));
          draw(g,armorInlay,p.alloy,0,-.064,.145,.55,.63,.67,'metal');
        },bend);
      },angle,0,s*.066);
    }
    node(g,[flinch.side*.146,y-flinch.weight*.045,flinch.depth*.152+drive],()=>{
      g.scale(width,height,1);
      if(a.equipment)node(g,[0,-.8,0],()=>a.equipment('back'));
      draw(g,guardBody,p.rock,0,0,0,1,1,1,'stone');
      draw(g,field?guardianPlateField:guardianPlate,p.shell,0,-.024,.041,.93,1.05,1.09,'stone');
      if(a.fieldRole!=='demetrius')guardSkirt(g,p,a);
      for(const s of [-1,1])node(g,[s*.128,.362,.278],()=>{
        draw(g,armorInlay,p.alloy,0,0,0,.61,1.69,.65,'metal');
      },.20,s*.25,s*.65);
      for(const s of [-1,1]){
        const weapon=a.fieldRole==='gate_lancer'||a.fieldRole==='demetrius'||a.fieldRole==='furnace_keeper';
        const lead=weapon?s>0:s===(motion?.side||1);
        const stamp=motion?.invoke||motion?.combo===3;
        const follow=motion?.trail||0;
        const high=lead?(stamp?1.86:1.30):stamp?.94:.37;
        const pitch=Math.sin(gait)*.26*m*s-.185-high*wind-
          (lead?1.05:.51)*pose.follow+.24*follow-flinch.weight*(lead?.13:.37)-drag*(lead?.34:.19);
        const near=Math.max(0,s*(flinch.shoulder||0))+.55*(flinch.brace||0);
        const elbow=-.37-wind*(lead?.65:.35)+pose.follow*(lead?.17:-.12)-.12*follow-.50*near-.21*buckle;
        node(g,[s*.372,.471-.071*near,-.003-.077*near],()=>{
          draw(g,topSleeve,p.dark,0,-.049,0,.121,.31,.129,'leather');
          const oldPlate=p.crest==='shroud'&&s>0;
          const highPlate=(p.crest==='key'&&s<0)||p.crest==='forge';
          draw(g,guardShoulder,p.shell,s*.028,.053,-.009,oldPlate?.81:1.03,highPlate?1.33:1.10,1.10,'stone');
          node(g,[s*.023,.020,.132],()=>{
            draw(g,armorInlay,p.alloy,0,0,0,.58,1.02,.73,'metal');
          },0,s*.27,-s*.30);
          node(g,[s*.018,-.31,.014],()=>{
            draw(g,gauntlet,p.rock,0,0,0,fist,1,fist,'stone');
            draw(g,guardWard,p.shell,0,-.138,.094*fist,.61*fist,.63,.52,'stone');
            draw(g,armorInlay,p.alloy,0,-.144,.117*fist,.48,.78,.55,'metal');
            if(a.equipment)node(g,[0,-.146,.068],()=>a.equipment(s,pitch+elbow));
          },elbow);
        },pitch,pose.sweep*(lead?.61:-.38),s*(.19+wind*.23+follow*.16+flinch.weight*.17+.32*drag));
      }
      node(g,[0,.244,.315],()=>{
        draw(g,guardWard,p.dark,0,0,0,1.04,.94,.91,'stone');
        guardInsignia(g,p,t);
      });
      draw(g,guardNeck,p.dark,0,.608,.028,1,1,1,'leather');
      node(g,[0,.614,.042],()=>{
        g.scale(.94,helmHeight,.92);
        const namedHuman=a.fieldRole==='demetrius'||a.fieldRole==='gilded_guard';
        if(namedHuman&&drawWorkshopHead(g,a,{role:'warden',y:.205,z:.064,scale:1.27,
          hide:openGuardHeadLayers,blink:mood.eyes})){
          draw(g,openGuardCap,p.shell,0,0,0,1,1,1,'metal');
          for(const s of [-1,1])node(g,[s*.155,.177,.015],()=>{
            draw(g,guardWard,p.alloy,0,0,0,.34,.62,.66,'metal');
          },-.28,s*.35,s*.11);
          guardCrest(g,p,a.boss);
          return;
        }
        draw(g,field?guardianVisorField:guardianVisor,p.shell,0,0,0,1,1,1,'stone');
        draw(g,eyeShape,p.dark,0,.218,.175,2.96,1.45,.93,'faceDetail');
        for(const s of [-1,1])node(g,[s*.060,.216+mood.brow*.28,.189],()=>{
          draw(g,eyeShape,p.lit,0,0,0,.81,.54*mood.eyes,.41,'faceDetail');
        },0,s*.21,-s*.065);
        draw(g,armorInlay,p.alloy,0,.158,.165,.60,1.27,.82,'metal');
        guardCrest(g,p,a.boss);
        if(a.boss){
          // The elevated brow and raised neck plate remain legible at boss size.
          draw(g,armorInlay,p.alloy,0,.275,.161,1.46,.51,.63,'metal');
          node(g,[0,.068,-.014],()=>draw(g,guardWard,p.alloy,0,0,.019,1.19,.34,.94,'metal'),Math.PI*.48);
        }
      },-.13*wind+pose.follow*.22+mood.pitch+(flinch.neckDepth??flinch.depth)*.16+.33*buckle,
        -pose.sweep*.32-(flinch.neckSide??flinch.side)*.14-(flinch.twist||0)*.45,
        -.12*(flinch.neckSide??flinch.side)+.09*flinch.rattle+mood.smirk*.28);
    },lean+(collapse?.pitch||0)*.62,pose.sweep*.74-.21*flinch.side+(flinch.twist||0),
      .055*Math.sin(gait)*m-.33*flinch.side-.058*pose.sweep+(collapse?.roll||0)*.62);
  },collapse?collapse.pitch*.11:fall*.51,0,collapse?collapse.roll*.11:fall*.60);
}

export const residentLooks={
  elder:{coat:'#566554', pants:'#48483b', wrap:'#c4ac82', edge:'#e5cda0', skin:'#bd865f',
    hair:'#c6b4a0', brow:'#837366', iris:'#5d6151', beard:1, head:[1.01,1.04,1],
    size:[.96,.98,1], hem:1.27, lean:.105, stance:.018, shawl:true},
  smith:{coat:'#476577', pants:'#3e4b53', wrap:'#945637', edge:'#b87e54', skin:'#af7556',
    hair:'#423129', brow:'#52372e', iris:'#62483a', beard:.66, head:[1.08,.99,1.07],
    size:[1.15,1.04,1.07], hem:.66, lean:.034, stance:.053},
  villager:{coat:'#92563f', pants:'#5f5247', wrap:'#50676e', edge:'#c8a374', skin:'#bd8760',
    hair:'#543827', brow:'#664331', iris:'#62563d', beard:0, head:[.96,1,.98],
    size:[.92,1.01,.98], hem:.65, lean:-.03, stance:.025},
  john:{coat:'#426181', pants:'#454750', wrap:'#a8534b', edge:'#d58d69', skin:'#c1906e',
    hair:'#d6c8b6', brow:'#9a8374', iris:'#676965', beard:.82, head:[1.02,1.055,1.02],
    size:[1,1.02,1], hem:1.30, lean:.025, stance:.014, shawl:true},
  radiant:{coat:'#f3e3bb', pants:'#d8c8a9', wrap:'#f1d39c', edge:'#d6a363', skin:'#d2a077',
    hair:'#e2c8a5', brow:'#a78970', iris:'#845c38', beard:.6, head:[.98,1.03,1.04],
    size:[1.05,1.13,1.03], hem:1.34, lean:0, stance:.013, shawl:true}
};
const residentVariants={
  trainer:residentLooks.villager,
  reader:{...residentLooks.elder,coat:'#697c68',pants:'#39483e',wrap:'#a3a784',edge:'#d0c598',
    hair:'#625145',brow:'#654a3e',iris:'#524431',beard:0,head:[.92,.97,.94],size:[.90,.97,.94],cap:'#68716e'},
  merchant:{...residentLooks.villager,coat:'#6d5067',wrap:'#885043',edge:'#d2ad74',skin:'#bd8b67',
    hair:'#4b3432',brow:'#643e34',beard:.32,head:[1.04,.96,1.07],size:[1.10,.97,1.04],hem:.91,shawl:true,cap:'#927960'},
  artisan:{...residentLooks.smith,coat:'#506d77',wrap:'#71614f',edge:'#c09d72',
    beard:0,hair:'#724f37',brow:'#685041',size:[1.03,.99,1],stance:.036},
  traveller:{...residentLooks.villager,coat:'#61695a',wrap:'#486b6e',edge:'#a7b5a3',skin:'#aa755a',
    hair:'#4b3736',brow:'#634341',head:[.96,1.03,1.03],size:[.91,.98,.94],hem:.76,female:true},
  watchman:{...residentLooks.villager,coat:'#596773',wrap:'#4f5660',edge:'#bdaf8c',skin:'#bd8c6e',
    hair:'#4f3c35',brow:'#60483b',beard:.30,head:[1.05,.99,1.04],size:[1.12,1.04,1.06],stance:.050,cap:'#424e53'}
};
const residentHem=loft([
  [-.59,.291,.213,.034],[-.568,.298,.22,.034],[-.50,.294,.216,.03],[-.36,.278,.192,.023],
  [-.21,.25,.175,.013],[-.043,.225,.165,.006],[.078,.212,.159]
],24,(p,a,i)=>{
  const drop=(6-i)/6,fold=drop*(.009*Math.sin(7*a-.70*i)+.021*Math.cos(a*3));
  return [p[0]+Math.sin(a)*fold,p[1]+drop*(.018*Math.sin(a*4)+.030*Math.sin(a)),p[2]+Math.cos(a)*fold];
});
const residentWrap=loft([
  [.326,.262,.193,.014],[.368,.291,.218,.014],[.417,.326,.221,.008],
  [.478,.342,.213,.004],[.533,.322,.194,-.005],[.584,.302,.169,-.005],
  [.635,.238,.141,.001],[.696,.111,.099,.005]
],24,(p,a,i)=>{
  const weight=Math.sin(Math.PI*i/7),fold=weight*(.012*Math.sin(6*a+i*.8)+.005*Math.cos(12*a));
  return [p[0]+Math.sin(a)*fold,p[1]+.063*Math.sin(a)*weight-.027*Math.cos(a),p[2]+Math.cos(a)*fold];
});
const residentDrape=loft([
  [-.34,.064,.018,.003],[-.32,.092,.022,.009],[-.25,.111,.029,.025],[-.095,.118,.026,.024],
  [.019,.110,.025,.016],[.127,.093,.021,-.008],[.227,.070,.016,-.033]
],16,(p,a,i)=>[p[0]+.017*Math.sin(i*.68),p[1]+.017*Math.sin(a),p[2]+.009*Math.cos(a*5+i)]);
const residentApron=loft([
  [-.38,.228,.030,.177],[-.35,.238,.045,.176,.008],[-.19,.228,.054,.161,.004],
  [-.022,.218,.056,.164],[.09,.214,.060,.164],[.24,.18,.046,.178],
  [.39,.158,.046,.159],[.43,.147,.032,.158]
],22,(p,a,i)=>[p[0],p[1]+(1-i/7)*.018*Math.sin(a*4+.5),p[2]+.009*Math.cos(5*a+i*.7)]);
const residentBeard=loft([
  [.086,.014,.013,.091,.004],[.098,.046,.026,.099,.002],[.126,.087,.037,.095],
  [.161,.112,.043,.089],[.194,.127,.030,.087],[.223,.137,.025,.071],[.252,.127,.021,.056]
],20,(p,a,i)=>[p[0],p[1]+.007*Math.cos(5*a)*((6-i)/6)+.025*Math.sin(a)**2,p[2]+.002*Math.cos(9*a+i*.42)]);
const residentBinding=loft([[.007,.215,.167],[.019,.232,.180],[.055,.228,.177],[.068,.217,.166]],20);
const residentCuff=loft([[-.029,.069,.075],[-.020,.076,.077],[.025,.075,.077],[.030,.067,.070]],16);

function residentFace(g,a,p,t,role){
  const elder=p===residentLooks.elder, john=p===residentLooks.john, smith=p===residentLooks.smith;
  const old=elder||john;
  const features=p.female?pilgrimHeads.female:pilgrimHeads.male,mood=expressionPose(a.expression);
  const blink=!a.reducedMotion&&Math.max(0,Math.sin(t*1.62+p.head[0]*9))**145>.66;
  const imported=hasWorkshopHead(a,role);
  if(!imported)draw(g,pilgrimNeck,p.skin,0,-.025,-.01,1.03,1,1,'skin');
  g.scale(p.head[0]*.95,p.head[1]*.97,p.head[2]*.95);
  if(imported){
    drawWorkshopHead(g,a,{role,hide:p.cap?coveredHair:undefined,blink:blink?.14:mood.eyes});
    if(p.cap){
      draw(g,workshopWrap,p.cap,0,0,0,1,1,1,'cloth');
      draw(g,crownBand,p.edge,0,.424,.024,1.12,.23,1.06,'cloth');
    }
    return;
  }
  draw(g,a.detail==='field'?features.headField:features.head,p.skin,0,0,0,1,1,1,'skin');
  draw(g,p.female?pilgrimTiedHair:hair,p.hair,0,smith?.039:0,old?-.027:-.020,1.025,smith?.92:1,1.044,'hair');
  if(p.female){
    draw(g,scholarFringe,p.hair,0,0,-.010,1,1,1,'hair');
    draw(g,pilgrimHairKnot,p.hair,.084,.041,-.035,1.03,.98,1,'hair');
  }else if(p.cap){
    draw(g,hair,p.cap,0,.012,-.011,1.08,1.025,1.08,'cloth');
    draw(g,crownBand,p.edge,0,.399,-.014,1.023,.23,1.020,'cloth');
  }else if(elder){
    draw(g,pilgrimHairRidges,'#cfc0aa',-.008,.003,-.031,1.034,1.006,1.052,'hair');
  }else{
    draw(g,courierFringe,p.hair,john?.007:-.005,smith?.041:john?.013:.009,-.020,1.01,smith?.94:1,1,'hair');
  }
  for(const side of [-1,1]){
    node(g,[side*.15,.226,-.016],()=>draw(g,ear,p.skin,0,0,0,.80,.85,.93,'skin'),.13,0,-side*.26);
    if(old){
      node(g,[side*.139,.220,-.106],()=>draw(g,crestLock,p.hair,0,0,0,.86,john?1.29:1.06,.84,'hair'),.16,side*.29,side*.27);
    }
  }
  if(p.beard){
    const lift=(1-p.beard)*.083;
    const hairTone=elder?'#a89d8e':john?'#c4b7a5':p.hair;
    draw(g,residentBeard,hairTone,0,lift,.004,elder?.94:1,p.beard,p.beard>.6?1:.93,'hair');
    for(const side of [-1,1]){
      node(g,[side*.028,.220,.123],()=>draw(g,eyeShape,hairTone,0,0,0,.69,.36,.40,'hair'),0,side*.34,side*.12);
    }
  }
  const details=()=>{
    const flat=(shape,color)=>draw(g,shape,color,0,0,0,1,1,1,'faceDetail');
    if(blink){
      flat(features.closedLid,p.brow);
    }else{
      flat(features.sclera,'#bdae97');
      flat(features.iris,p.iris);
      flat(features.pupil,'#382c27');
      flat(features.lid,p.brow);
    }
    flat(features.brow,p.brow);
    if(!p.beard||p.beard<.7)flat(features.mouth,'#8c5b4c');
    else node(g,[0,.203,.128],()=>draw(g,eyeShape,'#775f51',0,0,0,.55,.14,.18,'faceDetail'),0,0,mood.smirk*.4);
  };
  if(g.unink)g.unink(details);else details();
}

function residentBoot(g,p,s,pose,stance){
  const x=s*(.139+stance), z=pose.z+s*.070;
  const kneeZ=z*.39+.083,shoeY=.112+pose.lift;
  const upper=Math.atan2(-kneeZ,.429),lower=Math.atan2(kneeZ-z,.873-shoeY-.429);
  if(p.hem<1){
    const pants=trousers(.429,Math.hypot(.873-shoeY-.429,kneeZ-z));
    node(g,[x,.873,0],()=>bendSkin(g,pants,p.pants,pants.joint,lower-upper),upper,0,s*.039);
  }
  node(g,[x,shoeY,z],()=>{
    draw(g,longBoot,'#594539',0,0,0,.91,.87,.94,'leather');
    draw(g,pilgrimBootUpper,'#66503a',0,0,0,1.02,1,.99,'leather');
    draw(g,pilgrimBootSole,'#40362d',0,0,0,1.05,1,1.01,'leather');
    draw(g,residentCuff,p.edge,0,.171,0,1.19,.51,1.16,'cloth');
  },pose.rock*.78,s*.08);
}

function residentTool(g,role,side){
  if(role==='reader'){
    node(g,[.061,.016,.020],()=>{
      g.box(0,.006,0,.212,.043,.248,'#59473d');
      g.box(0,.034,0,.203,.025,.236,'#dabf96');
      for(const x of [-1,1]){
        node(g,[x*.046,.05,0],()=>g.box(0,0,0,.096,.013,.226,'#e8d6b2'),0,0,-x*.11);
        for(const z of [-.051,.008,.061])g.beam(x*.021,.061,z,x*.082,.057,z,.004,'#856f58');
      }
    },-.44,.08,-.08);
  }else if(role==='elder'&&side>0){
    const points=[[0,-1.07,.015],[.023,-.71,.007],[.014,-.33,0],[0,.055,0],[-.013,.220,.019],
      [-.01,.306,.012],[.037,.346,.004],[.101,.331,.002],[.126,.275,-.004],[.105,.231,-.007]];
    for(let i=1;i<points.length;i++)g.beam(...points[i-1],...points[i],i>4?.026:.021,'#74523b');
    draw(g,residentCuff,'#a98155',0,.083,0,.40,.80,.41,'leather');
  }else if(role==='smith'&&side>0){
    g.beam(0,-.19,0,0,.23,0,.026,'#805539');
    node(g,[0,.238,0],()=>{
      draw(g,bevel,'#526168',0,0,0,.091,1.40,.077,'metal');
      draw(g,bevel,'#869393',0,.090,0,.096,.33,.080,'metal');
      draw(g,clasp,'#617579',0,-.085,0,1,.94,2.35,'metal');
    },0,0,Math.PI/2);
  }else if(role==='john'){
    if(side>0){
      g.beam(0,-.027,0,.042,.239,.009,.008,'#c8ae85');
      g.tri([.014,.050,.002,.034,.257,-.014,.064,.205,.013],'#f1e6cc');
      g.tri([.014,.050,.002,.065,.208,.013,.056,.112,.017],'#d6c6a4');
    }else{
      g.beam(0,-.115,0,0,.138,0,.084,'#d9be91');
      g.beam(0,-.126,0,0,-.110,0,.091,'#eddebb');
      g.beam(0,.134,0,0,.15,0,.092,'#eddebb');
      draw(g,residentCuff,'#9b6347',0,.032,0,1.04,.34,1.05,'leather');
    }
  }
}

function residentArm(g,a,p,role,side,cycle,idle){
  const smith=role==='smith'||role==='artisan',rec=clamp(a.receive);
  let pitch=-.074+cycle*.36-rec*.64,elbow=-.32+idle*.028-rec*.51,flare=side*(.101+rec*.083);
  if(role==='elder'&&side>0){pitch=-.28+cycle*.2-rec*.28;elbow=-.61-rec*.24;flare=.19;}
  if(role==='john'){pitch=-.37+cycle*.20;elbow=side>0?-.90:-1.12;flare=side*.19;}
  if(role==='smith'&&side>0){pitch=-.37+idle*.085;elbow=-.72+idle*.105;flare=.29;}
  if(role==='reader'){pitch=-.526+idle*.022;elbow=-.66;flare=side*.078;}
  if(role==='merchant'&&side<0){pitch=-.26;elbow=-.85+idle*.036;flare=-.14;}
  if(role==='watchman'){pitch=-.14;elbow=side<0?-.62:-.28;flare=side*.21;}
  if(role==='radiant'){pitch=-.20;elbow=-.29;flare=side*.41;}
  node(g,[side*.267,.542,-.018],()=>{
    bendSkin(g,pilgrimSleeve,p.shawl?p.wrap:p.coat,-.226,elbow,.016,side*.012);
    if(side<0&&(role==='trainer'||role==='villager'||role==='traveller'||role==='watchman')){
      draw(g,shoulder,p.wrap,-.010,-.015,-.005,.128,.77,.137,'cloth');
    }
    node(g,[side*.012,-.226,.016],()=>{
      if(smith){
        draw(g,forearm,p.skin,0,0,0,1.10,1.08,1.10,'skin');
        draw(g,residentCuff,'#ae9b82',0,-.021,.005,1.30,1.16,1.28,'cloth');
      }else{
        draw(g,lowerSleeve,p.coat,0,-.012,0,.086,.202,.089,'cloth');
        draw(g,residentCuff,p.edge,0,-.183,0,.89,.45,.89,'cloth');
      }
      const tool=role==='john'||role==='reader'&&side<0||side>0&&(role==='smith'||role==='elder');
      node(g,[0,-.208,.012],()=>{
        if(a.detail==='field')fieldHand(g,p,a,side);
        else{
          g.push();travelHand(g,p,a,side,tool&&role!=='reader'?.89:.29+rec*.38);g.pop();
        }
        if(a.modelId==='publican'&&side<0)a.purse?.(pitch+elbow);
        if(tool)node(g,[side*.003,-.055,.031],()=>residentTool(g,role,side),-pitch-elbow+(smith?.34:0),side*.09,-flare*.76);
      });
    },elbow,side*.12);
  },pitch,side*(role==='john'?-.095:.045),flare);
}

function residentClothes(g,role,p,t,m){
  const long=p.hem>1;
  draw(g,travelTunic,p.coat,0,0,0,1,.97,1,'cloth');
  draw(g,residentHem,p.coat,0,.044,long?.004:-.010,long?1.07:.96,p.hem,long?1.24:1,'cloth');
  draw(g,residentBinding,'#75523d',0,.049,.004,1,.94,1,'leather');
  if(role==='smith'||role==='artisan'){
    draw(g,residentApron,p.wrap,0,0,.040,1,1,1,'leather');
    for(const side of [-1,1]){
      g.beam(side*.131,.388,.243,side*.197,.540,.159,.022,'#704735');
      draw(g,clasp,p.edge,side*.141,.389,.246,.32,.29,.35,'metal');
      g.beam(side*.095,-.125,.269,side*.183,-.119,.247,.008,p.edge);
    }
    draw(g,residentBinding,'#694431',0,.083,.006,1.04,.59,1.31,'leather');
    return;
  }
  if(role==='villager'||role==='trainer'||role==='watchman'||role==='traveller'){
    draw(g,travelHarness,'#755645',0,0,-.001,1,.97,1,'leather');
    draw(g,clasp,p.edge,-.155,.493,.187,.53,.46,.47,'metal');
    draw(g,pilgrimSatchel,'#77503b',.236,-.026,.028,.79,.87,.83,'leather');
    if(role==='watchman')node(g,[.252,.532,.013],()=>draw(g,forgedShoulder,p.wrap,0,0,0,.77,.78,.76,'leather'),0,0,-.17);
  }else{
    draw(g,residentWrap,p.wrap,0,.008,0,1.045,1,1.09,'cloth');
    const swing=.039*Math.sin(t*1.9)*(1-m)+m*.055;
    node(g,[role==='john'?-.113:.087,.371,.203],()=>{
      draw(g,residentDrape,p.wrap,0,0,0,.68,.85,1,'cloth');
      g.beam(-.041,-.257,.017,.058,-.244,.021,.009,p.edge);
    },-.06+swing,role==='john'?.13:-.13,role==='john'?-.33:.23);
    if(role!=='elder')draw(g,clasp,p.edge,-.174,.433,.181,.65,.59,.63,'metal');
    if(role==='merchant')draw(g,pilgrimSatchel,'#6c443d',-.237,-.023,.085,1.03,1,1,'leather');
  }
  draw(g,clasp,p.edge,.036,.078,.183,.56,.52,.62,'metal');
}

export function drawResident(g,a,t){
  const variant=Object.hasOwn(residentVariants,a.appearance)?a.appearance:null;
  const role=variant||a.role, base=variant?residentVariants[variant]:residentLooks[role];
  const skin=workshopSkin(a,role),p=skin?{...base,skin}:base;
  const m=clamp(a.move), phase=a.phase||0;
  const time=a.reducedMotion?0:t,idle=Math.sin(time*1.73+.86);
  const step=Math.sin(phase*tau)*m;
  g.scale(...p.size);
  for(const side of [-1,1])residentBoot(g,p,side,pilgrimFootMotion(phase,m,side,0),p.stance);
  node(g,[step*.022,.871+Math.cos(phase*tau*2)*.024*m+idle*.008,0],()=>{
    residentClothes(g,role,p,time,m);
    for(const side of [-1,1])residentArm(g,a,p,role,side,step*side,idle);
    node(g,[0,.603,.005],()=>residentFace(g,a,p,time,role),-.048-idle*.028+expressionPose(a.expression).pitch+(role==='reader'?.17:0),-.045*idle,.021*idle);
    if(role==='radiant'){
      for(let i=0;i<28;i++){
        const u=i*tau/28,v=(i+1)*tau/28;
        g.beam(Math.sin(u)*.272,.883+Math.cos(u)*.303,-.164,Math.sin(v)*.272,.883+Math.cos(v)*.303,-.164,.009,'#eecb84');
      }
    }
  },p.lean+m*.077+(a.reaction?.depth||0)*.41,-step*.08,step*.024+idle*.013-(a.reaction?.side||0)*.38);
}
