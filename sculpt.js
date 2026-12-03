import {pilgrimFace as face,pilgrimWomanFace,pilgrimHair as hair,pilgrimTiedHair,pilgrimHairKnot,pilgrimMantle,mantleGrid,guardianVisor,guardianPlate,pilgrimCuirass,forgedShoulder} from './visual-meshes.js';
import {travelTunic,travelJerkin,travelHarness,travelShoulderWrap,splitLinenPanel,vestBinding,linenHemBorder} from './visual-meshes.js';
import {pilgrimBlade,pilgrimBladeBevel,pilgrimBootUpper,pilgrimBootSole,pilgrimSatchel,
  pilgrimHairRidges,pilgrimTiedHairRidges} from './visual-meshes.js';
import {pilgrimHeads,courierFringe,scholarFringe,scholarBraid} from './visual-meshes.js';
// Closed, smooth-shaded surfaces for the common combat actors. The loft rings
// follow anatomical landmarks so the geometry can deform between joint poses.
const tau = Math.PI * 2;
const clamp = (x, lo=0, hi=1) => Math.min(hi, Math.max(lo, x || 0));
const mix = (a, b, x) => a+(b-a)*x;
const ease = t => { const u=clamp(t); return u*u*(3-2*u); };
const between = (t, from, until) => ease((t-from)/(until-from));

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
  g.push();
  if(x||y||z)g.translate(x,y,z);
  if(sx!==1||sy!==1||sz!==1)g.scale(sx,sy,sz);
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
const sleeveProfile=[
  [-.266,.071,.075,.009],[-.250,.080,.078,.008],[-.241,.088,.085],
  [-.207,.090,.093],[-.173,.101,.098],[-.124,.110,.106],[-.062,.119,.107],
  [.014,.104,.095],[.06,.047,.049]
];
function sleeveFold(p,a,i){
  const crease=.006*Math.sin(a*3+i*.82)*Math.sin(Math.PI*i/9);
  p[0]+=crease*Math.sin(a);p[2]+=crease*Math.cos(a);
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
    [joint-down*.78,.078,.082,.008],[joint-down*.64,.083,.086,.011],
    [joint-down*.42,.086,.089,.012],[joint-down*.19,.096,.097,.012],
    [joint-.019,.097,.103,.011],[joint+.028,.092,.099,.008],
    [joint+up*.28,.104,.110,.004],[-up*.39,.126,.123,.005],[-up*.13,.125,.120],
    [.012,.108,.105],[.046,.068,.072]
  ],16,joint,.087,(p,a,i)=>{
    const pleat=.0055*Math.cos(a*4+i*.61);
    p[0]+=pleat*Math.sin(a);p[2]+=pleat*Math.cos(a);
    return p;
  });
  mesh.joint=joint;
  trouserSkins.set(key,mesh);
  return mesh;
}

const waist=loft([[-.10,.214,.160],[-.075,.226,.174],[.034,.208,.165],[.06,.199,.150]],12);
const topSleeve=loft([[-1,.78,.82],[-.82,1.04,.98],[-.43,1.03,1],[-.10,.83,.87],[.08,.54,.63]],10);
const lowerSleeve=loft([[-1,.62,.66],[-.88,.67,.73],[-.42,.93,1],[.02,.83,.84]],10);
const forearm=loft([[-.221,.037,.044,.012],[-.198,.049,.051,.009],[-.148,.056,.069,.008],[-.088,.071,.076,.005],[-.043,.068,.067],[-.018,.050,.049],[.008,.032,.036]],18);
const handShape=loft([[-.106,.036,.043,.018],[-.066,.066,.050,.012],[-.010,.067,.054],[.040,.049,.043],[.057,.036,.034]],10);
const palm=loft([[-.071,.031,.023,.012],[-.050,.049,.032,.008],[-.014,.045,.036],[.016,.036,.032],[.034,.030,.029]],16);
const longBoot=loft([[-.13,.069,.072,.010],[-.105,.092,.092,.013],[.015,.106,.102],[.24,.097,.112,.012],[.29,.077,.085,.005]],18);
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
const leaderPalettes={
  nicolas:{coat:'#aea084',sleeve:'#c5b898',pants:'#463b46',dark:'#54443f',metal:'#95704e',mantle:'#774756',cloth:'#922f42',scarf:'#94384b',inner:'#6d3d49',hair:'#28243a',hairLight:'#453749'},
  balak:{coat:'#87413c',sleeve:'#a36550',pants:'#343245',dark:'#362a34',metal:'#ad814f',mantle:'#69435f',cloth:'#d4ae6e',scarf:'#87363c',inner:'#6d4946',hair:'#332730',hairLight:'#463d48'},
  balaam:{coat:'#665976',sleeve:'#85748c',pants:'#403c42',dark:'#423c52',metal:'#897556',mantle:'#8e7c6a',cloth:'#a59a84',scarf:'#674458',inner:'#625346',hair:'#493c3c',hairLight:'#70625b'}
};
const bossColors=Object.fromEntries(Object.entries(leaderPalettes).map(([id,tints])=>[id,{...colors.hero,...tints}]));

// Each region's armor preserves its family palette and the rarity of its metal.
const rarityMetal={common:['#8f6c48','#c49c6c'],rare:['#9fb0bb','#e6eef2'],epic:['#8193e0','#d6deff'],
  legend:['#e0ad52','#fff0bd'],set:['#efcd78','#fffbea']};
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
  watchman:{coat:'#38536a',sleeve:'#4d6a80',pants:'#232c3c',dark:'#1a2634',scarf:'#8f3d3a',cloth:'#d9c9a6',mantle:'#7a5a44',inner:'#806558'},
  scout:{coat:'#3f5f43',sleeve:'#56785a',pants:'#2e3326',dark:'#1f2a1e',scarf:'#b0743c',cloth:'#9fae86',mantle:'#6c5034',inner:'#6d5a3e'},
  cantor:{coat:'#5a4a86',sleeve:'#d9cfe9',pants:'#2d2a40',dark:'#2a2340',scarf:'#c7a24a',cloth:'#f1ead8',mantle:'#6c5a8a',inner:'#8a76a6'},
  warder:{coat:'#60434d',sleeve:'#855d66',pants:'#2e2836',dark:'#271f2a',scarf:'#c06c58',cloth:'#c9a5a1',mantle:'#75606b',inner:'#533942'},
  kindler:{coat:'#303e57',sleeve:'#554b5a',pants:'#2e2a3b',dark:'#242336',scarf:'#cf8e40',cloth:'#d8b46e',mantle:'#80617d',inner:'#b28154'},
  wayfarer:{coat:'#32635d',sleeve:'#547d6d',pants:'#273b3b',dark:'#1d3131',scarf:'#ccab72',cloth:'#abcdb5',mantle:'#4d786a',inner:'#5d6952'},
  set:{coat:'#ece5cf',sleeve:'#d8cfb8',pants:'#4a4458',dark:'#5a5040',scarf:'#d9a441',cloth:'#fff6dc',mantle:'#c9a25a',inner:'#b8a27a'}
};
const bootLeather={watchman:'#3b3a44',scout:'#6b4a30',cantor:'#7a6650',warder:'#492e3c',kindler:'#58434d',wayfarer:'#38514b',set:'#e8dcc0'};
const beltLeather={watchman:'#3f3036',scout:'#6b4a30',cantor:'#5a3f5e',warder:'#543746',kindler:'#725140',wayfarer:'#475947',set:'#d9a441'};
const familySigils={watchman:'#86c1e5',scout:'#a8d78a',cantor:'#c7a1ed',warder:'#ef9b9b',kindler:'#f9a95d',wayfarer:'#79ceb9',set:'#fff0b7'};
const prestige={common:0,rare:1,epic:2,legend:3,set:3};
const gearKind=piece=>piece?(piece.rar==='set'?'set':Object.hasOwn(garb,piece.family)?piece.family:'watchman'):null;
const metalOf=piece=>rarityMetal[piece?.rar]||rarityMetal.common;
function heroPalette(a){
  const look=a.look||{},p={...colors.hero,...(a.gender==='female'?lagoonTravel:ochreTravel)};
  const armor=gearKind(look.armor),boots=gearKind(look.boots),belt=gearKind(look.belt);
  if(armor){
    const [metal,light]=metalOf(look.armor);
    Object.assign(p,garb[armor],{gold:metal,goldLight:light,edge:light,metal:armor==='scout'?'#6e5238':metal,binding:null});
    if(look.armor.legend==='mantle')Object.assign(p,{cloth:'#976d8f',scarf:'#77486f',inner:'#ce9696'});
  }
  if(boots){
    p.hide=bootLeather[boots];p.wrapping=boots==='set'?'#fff4d8':'#b9ad98';p.bootTrim=metalOf(look.boots)[0];
    p.bootMark=familySigils[boots];p.bootGrade=prestige[look.boots.rar]||0;
    if(boots==='watchman'||boots==='warder'||boots==='set')p.greave=metalOf(look.boots)[0];
  }
  if(belt){p.belt=beltLeather[belt];p.beltClasp=metalOf(look.belt)[1];}
  p.skin='#bc846b';p.skinLight='#e0ac83';p.hair='#2f2422';p.iris='#48342d';
  if(a.gender==='female')Object.assign(p,{skin:'#a86d57',skinLight:'#d39772',hair:'#2b221f',iris:'#3b4233',lips:'#854b43'});
  return p;
}
const shieldFace=loft([[-.04,.86,.86],[-.022,1,1],[.018,1,1],[.036,.90,.90],[.044,.70,.70]],14);

function stroke(a) {
  const attack = clamp(a.attack);
  const segment=clamp(a.attackPhase??a.attackProgress);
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
  const actionWeight=(.72+.28*force)*follow;
  const turnWithStroke=a.strikeDash?1.28:1;
  return {
    power:actionWeight,
    sweep:actionWeight*direction*mix(-.82,1.28,impact)*turnWithStroke,
    lift:actionWeight*(a.skillPose?mix(-.84,-1.38,impact):
      combo===3?mix(-1.95,-.10,impact):mix(-1.16,.08+force*.15,impact)),
    follow:Math.sin(Math.PI*clamp(p*1.18))*follow
  };
}

function footMotion(phase, m, side) {
  const p=(phase+ (side>0?.5:0))%1;
  if(p<.58) return {lift:0,z:mix(.52,-.50,p/.58)*m,rock:mix(-.13,.21,p/.58)*m};
  const swing=(p-.58)/.42;
  return {lift:Math.sin(swing*Math.PI)*.31*m,z:mix(-.50,.52,ease(swing))*m,rock:Math.sin(swing*Math.PI)*-.29*m};
}

function pilgrimFootMotion(phase,m,side,run){
  const clock=phase+(side>0?.5:0),step=clock-Math.floor(clock);
  const contact=mix(.64,.46,run),reach=mix(.55,.64,run);
  if(step<contact){
    const planted=step/contact;
    const heel=-.16*(1-between(planted,0,.24));
    const toe=mix(.27,.41,run)*between(planted,.66,1);
    return {z:mix(reach,-reach,planted)*m,lift:toe*.10*m,rock:(heel+toe)*m};
  }
  const swing=(step-contact)/(1-contact);
  const arc=Math.sin(swing*Math.PI);
  return {
    z:mix(-reach,reach,ease(swing))*m,
    lift:(arc**1.2*mix(.20,.36,run)+mix(.027,.041,run)*(1-swing))*m,
    rock:(mix(.27,.41,run)*(1-between(swing,0,.38))-.16*between(swing,.38,1))*m
  };
}

function leg(g,p,s,hip,phase,m,dash,recoil,pose,mounted,gait) {
  const foot=mounted?{z:.17,lift:0,rock:.13}:gait?pilgrimFootMotion(phase,m,s,gait.run):footMotion(phase,m,s);
  const hipX=s*(.143+.041*m);
  const footX=mounted?s*.49:hipX;
  const dashLift=gait?(s<0?.035:.225)*gait.dashDrive:.13*dash;
  const y=mounted?hip-.66:.112+foot.lift+dashLift;
  const z=mounted?-.16:foot.z+(s<0?.18:-.14)*(1-m)+s*(.18+pose.follow*.2)*pose.power-s*(gait?.dashDrive??dash)*.32;
  const hY=hip-.01;
  const dy=y-hY,dz=z,span=Math.hypot(dy,dz)||1;
  const bend=Math.sqrt(Math.max(.008,.459*.459-span*span/4));
  const knee=[mounted?s*.49:hipX+s*.015,hY+.5*dy+dz/span*bend,dz*.5-dy/span*bend];
  const upper=Math.atan2(-knee[2],hY-knee[1]);
  const lower=Math.atan2(knee[2]-z,knee[1]-y);
  const thighRoll=mounted?Math.atan2(knee[0]-hipX,Math.hypot(knee[1]-hY,knee[2])):s*.025;
  const shinLength=Math.hypot(knee[1]-y,z-knee[2]);
  const thighLength=Math.hypot(knee[0]-hipX,knee[1]-hY,knee[2]);
  const pants=trousers(thighLength,shinLength);
  node(g,[hipX,hY,0],()=>{
    bendSkin(g,pants,p.pants,pants.joint,lower-upper);
    if(!mounted){
      const y=-.035+.033*Math.sin(phase*tau+s)*m;
      const height=s<0 ? .62 : p.binding ? .79 : .70;
      draw(g,splitLinenPanel,s<0?p.dark:p.coat,-s*.031,y,.134,s*.85,height,1,'cloth');
      if(p.binding)draw(g,linenHemBorder,p.binding,-s*.031,y,.144,s*.85,height,1,'cloth');
      else if(s>0)draw(g,seam,p.inner,.048,y-.01,.182,.40,.58,.72,'cloth');
    }
  },upper,0,thighRoll);
  node(g,knee,()=>{
    draw(g,longBoot,p.hide,0,-shinLength+.103,0,.96,.91,1,'leather');
    if(p.greave)draw(g,longBoot,p.greave,0,-shinLength+.15,.012,1.04,.66,1.07,'metal');
    draw(g,bevel,p.wrapping,0,-shinLength+.19,0,.093,.21,.095);
    draw(g,bevel,p.bootTrim||p.gold,0,-shinLength+.213,0,.097,.096,.103,'metal');
    if(p.bootMark){
      const length=.115+p.bootGrade*.034;
      g.beam(0,-shinLength+.19-length*.60,.091,0,-shinLength+.19+length*.40,.103,.023+p.bootGrade*.005,p.bootMark);
      if(p.bootGrade>=2)g.beam(-.061,-shinLength+.212,.093,.061,-shinLength+.212,.093,.014,p.bootTrim);
    }
  },lower,0,0);
  node(g,[footX,y,z],()=>{
    draw(g,pilgrimBootSole,p.dark,0,0,0,1,1,1,'leather');
    draw(g,pilgrimBootUpper,p.hide,0,0,0,1,1,1,'leather');
    for(const offset of [-.015,.014]){
      g.beam(-.040,.076+offset*.63,.066-offset,.040,.079+offset*.63,.069-offset,.006,p.wrapping);
    }
  },foot.rock-pose.follow*s*.11-dash*(gait&&s<0?.08:.31)+recoil*.12,.12*s+pose.sweep*.23);
}

const guard=loft([[-.156,.021,.027],[-.08,.028,.034],[0,.036,.041],[.079,.026,.032],[.143,.012,.021]],8);
const handle=loft([[-.185,.031,.029],[-.119,.028,.027],[.001,.024,.023],[.037,.033,.030]],8);
const bowBranch=loft([[.008,.026,.027],[.173,.029,.026,.030],[.31,.024,.023,.038],[.442,.018,.017,-.027],[.54,.009,.010,-.109]],8);
const finger=loft([[-.058,.014,.019],[-.032,.023,.026],[.020,.021,.021],[.048,.009,.010,.007]],8);

const bladeTints={rare:['#b8c8d2','#eef6fa'],epic:['#8fa6f0','#e4eaff'],
  legend:['#e3bc72','#fff2c8'],set:['#f0ece0','#ffffff']};
const imbueTints={fire:['#ff9b56','#fff3ad'],frost:['#9cdeff','#edffff']};
function weapon(g,p,a,pose) {
  const evolved=a.evolved, edge=evolved?'#f4d6a4':'#cfe2dd';
  const piece=a.look?.weapon, family=gearKind(piece), grade=prestige[piece?.rar]||0;
  const [metal,bright]=metalOf(piece), badge=familySigils[family];
  if(a.weapon==='bow'){
    const drawDistance=.20*clamp(a.charge)+.055*pose.power;
    for(const side of [-1,1]){
      node(g,[0,0,0],()=>{
        draw(g,bowBranch,piece?metal:p.mantle,0,0,0,1+grade*.14,1,1+grade*.2);
        if(piece){
          g.beam(0,.25,.049,0,.45,-.004,.018+grade*.004,bright);
          g.beam(0,.47,-.052,0,.54+grade*.032,-.11,.017+grade*.003,badge);
        }
      },0,0,side===1?0:Math.PI);
      g.beam(0,.54*side,-.109,0,0,-.113-drawDistance,.0054,edge);
    }
    if(drawDistance>.040){
      g.beam(0,.004,-.11-drawDistance,0,.004,.34,.008,edge);
      g.beam(-.017,.004,.333,0,.004,.391,.007,edge);
      g.beam(.017,.004,.333,0,.004,.391,.007,edge);
    }
    return;
  }
  if(a.weapon==='wand'||a.weapon==='scales'||a.role==='seer'){
    const scales=a.weapon==='scales';
    draw(g,handle,p.hide,0,.09,0,scales?1.3:1,2.75,1);
    draw(g,bevel,piece?metal:p.gold,0,.30,0,.050,.18,.050);
    if(scales){
      const span=.30+grade*.023;
      g.beam(-span,.369,0,span,.369,0,.018+grade*.004,piece?bright:p.goldLight);
      for(const s of [-1,1]){
        const x=s*(span-.037),z=s*pose.follow*.095,pan=piece?metal:p.gold;
        g.beam(x,.365,0,x-.088,.15,z,.006,piece?bright:p.goldLight);
        g.beam(x,.365,0,x+.088,.15,z,.006,piece?bright:p.goldLight);
        draw(g,mantle,pan,x,.158,z,.113+grade*.013,.53,.109);
        if(piece)draw(g,bevel,badge,x,.157,z,.113+grade*.013,.17,.109,'metal');
      }
    } else {
      const col=badge||(evolved?'#b9f9d1':'#b6c8e2');
      draw(g,mantle,piece?bright:p.goldLight,0,.348,0,.065,.50,.063);
      draw(g,sphere,col,0,.431,0,.062+grade*.016,.102+grade*.017,.057+grade*.015);
      for(const s of [-1,1])g.beam(0,.337,0,s*(.070+grade*.028),.458+grade*.037,0,.012,piece?metal:p.gold);
    }
    return;
  }
  const heavy=a.weapon==='greatsword', w=heavy?1.55:1;
  draw(g,handle,p.hide,0,0,0,w,w,w);
  draw(g,sphere,p.goldLight,0,-.164*w,0,.033*w,.042*w,.034*w);
  node(g,[0,.051,0],()=>draw(g,guard,piece?metal:p.gold,0,0,0,1,(heavy?1.62:1)+grade*.13,1,'metal'),0,.12,Math.PI*.55);
  const length=(heavy?1.86:1.38)+grade*.045;
  const width=w*(heavy?1.06:.83)*(1+grade*.10);
  const imbue=a.utility?.kind==='sword'&&imbueTints[a.utility.frost?'frost':'fire'];
  const tint=imbue||bladeTints[a.look?.weapon?.rar];
  draw(g,pilgrimBlade,tint?.[0]||(evolved?'#b78960':'#708a9b'),0,0,0,width,length,1.23,'metal');
  draw(g,pilgrimBladeBevel,tint?.[1]||edge,0,0,0,width,length,1.23,'metal');
  if(imbue){
    const glint=()=>{
      g.beam(.12*width,.15*length,.032,.045*width,.93*length,.022,.025,imbue[1]);
      for(const side of [-1,1]){
        const drift=Math.sin((a.phase||0)*Math.PI*2)*.037;
        g.tri([-.064*width,.13*length,0,
          (side*.183+drift)*width,.47*length,.052, .026*width,.90*length,0],imbue[0]);
        g.tri([.018*width,.37*length,.027,
          side*.127*width,.71*length,.076,.045*width,1.075*length,.011],imbue[1]);
        if(a.utility.frost){
          g.tri([0,.50*length,0,side*.21*width,.61*length,.048,side*.10*width,.68*length,0],imbue[1]);
        }
      }
    };
    if(g.unink)g.unink(glint);else glint();
  }
  draw(g,bevel,p.dark,0,.046,0,.046,.32,.049,'metal');
  draw(g,clasp,badge||(evolved?'#f9eaab':p.goldLight),0,.052,.052,.36+grade*.13,.43+grade*.09,.40,'metal');
}

const shoulder=loft([[-.122,.40,.54],[-.081,.87,.93],[-.016,1,1],[.058,.88,.89],[.112,.49,.58],[.122,.244,.30]],10);
function cutPlate(p,a){
  const facet=1-.069*(.5-.5*Math.cos(a*6));
  p[0]*=facet;p[2]*=facet;
  p[1]+=.014*Math.cos(3*a)+.018*Math.sin(a);
  return p;
}
const pauldronHem=loft([[-.068,.124,.123,-.006],[-.056,.144,.139,0],
  [-.040,.158,.149,.004],[-.027,.155,.149,.004]],12,cutPlate);
const armorInlay=loft([
  [-.058,.017,.004],[-.026,.058,.009],[.019,.064,.012],
  [.053,.028,.012],[.070,.007,.004]
],6);
const brace=loft([[-.189,.062,.072],[-.130,.072,.081],[-.067,.088,.085],[-.042,.072,.072]],10);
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
function arm(g,p,a,s,m,cycle,pose,dash,gait){
  const bow=a.weapon==='bow',caster=a.weapon==='scales'||a.weapon==='wand'||a.role==='seer';
  const c=clamp(a.charge), armed=!a.peaceful, equipped=armed&&(bow?s<0:s>0);
  let up=-.18+.58*cycle, elbow=-.66-.24*cycle;
  let spread=s*(.16+m*.13), yaw=.0;
  if(gait){
    up=-.14+cycle*mix(.53,.74,gait.run)+gait.breath*.045;
    elbow=-.31-gait.run*.62-.22*cycle;
    spread=s*(.092+m*.088+gait.run*.034);
  }
  if(armed&&bow){
    up=-1.12-c*.13-pose.follow*.09;
    elbow=s<0?-.23:-.81-c*1.05+pose.follow*.61;
    spread=s*(.16+(s>0?c*.49:.045));yaw=(s<0?.21:-.24)-s*.30*pose.follow;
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
  if(a.mounted&&!equipped&&!pose.power&&!bow){
    up=-.95;
    elbow=-.54;
    spread=s*.035;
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
  const armor=a.role==='hero'?gearKind(a.look?.armor):null;
  const grade=prestige[a.look?.armor?.rar]||0;
  const plated=a.role==='hero'?armor==='watchman'||armor==='warder'||armor==='set'||(armor==='scout'||armor==='wayfarer')&&s<0:s<0;
  node(g,[s*.273,.565,.006],()=>{
    bendSkin(g,a.role==='hero'?pilgrimSleeve:sleeveSkin,p.sleeve,-.226,elbow,.016,s*.012);
    if(plated) {
      node(g,[s*.021,.018,.002],()=>{
        const bulk=.88+grade*.070+(armor==='warder'?.15:0);
        const leather=a.role==='hero'&&(armor==='scout'||armor==='wayfarer');
        draw(g,forgedShoulder,leather?p.hide:p.metal,0,0,0,bulk,1.03*bulk,bulk,leather?'leather':'metal');
        draw(g,pauldronHem,p.gold,0,-.028,0,1.045*bulk,.81,1.05*bulk,'metal');
        node(g,[s*.015,.039,.137],()=>draw(g,armorInlay,p.goldLight,0,0,0,.47,.53,.50,'metal'),.22,0,s*.32);
        if(grade>=2){
          const favor=familySigils[armor];
          g.beam(s*.05,.11,.11,s*.16,.063,.115,.019,favor);
          g.beam(s*.05,.068,.145,s*.16,.031,.132,.016,favor);
        }
      },0,0,s*.12);
    } else if(a.role!=='hero'){
      draw(g,shoulder,p.sleeve,s*.011,-.016,-.004,.109,.84,.116);
    }
    node(g,[s*.012,-.226,.016],()=>{
      draw(g,forearm,p.skin,0,0,0,1,1,1,'skin');
      const travel=a.role==='hero'&&!armor;
      draw(g,brace,p.hide,0,0,.006,travel?.99:1.12,1,travel?1.03:1.12,'leather');
      draw(g,bevel,p.wrapping,0,-.156,.003,travel?.078:.091,travel?.13:.23,travel?.083:.096,'cloth');
      if(!travel)draw(g,bevel,p.gold,0,-.086,.008,.105,.14,.106,'leather');
      node(g,[0,-.217,.008],()=>{
        if(a.role==='hero'){
          g.push();pilgrimHand(g,p,a,s,equipped?1:.26+.42*m);g.pop();
        }else{
          draw(g,handShape,p.skin,0,0,0,.88,.96,.93,'skin');
          node(g,[s*.043,-.011,.035],()=>draw(g,finger,p.skinLight,0,0,0,.84,.93,.89,'skin'),-.33,0,-s*.38);
        }
        if(equipped){
          const bladeTilt=bow?-.07:caster?.2:mix(1.05-.94*pose.follow,-.59,c);
          const bladeRoll=caster?.13:.14+pose.sweep*.33-.77*pose.follow;
          node(g,[0,-.043,.033],()=>weapon(g,p,a,pose),bladeTilt-up-elbow,-yaw*.24,s*bladeRoll);
        }
      },pose.follow*s*.17);
    },elbow,.11*s,0);
  },up,yaw,spread);
}

const clasp=loft([[-.07,.031,.025],[-.04,.060,.027],[.023,.064,.029],[.068,.027,.022]],8);
const eyeShape=loft([[-.013,.005,.003],[-.009,.021,.009],[0,.049,.016],[.011,.028,.011],[.015,.006,.004]],8);
const hoodShape=loft([
  [.039,.095,.095,-.017],[.101,.188,.156,-.020],[.214,.183,.177,-.036],
  [.348,.192,.185,-.021],[.437,.180,.158,-.013],[.516,.093,.095,-.026],[.548,.012,.009,-.037]
],14,(p,a,i)=>{
  const front=Math.max(0,Math.cos(a));
  p[2]-=.083*front*(i>1&&i<5?1:.30);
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
const scarfSurface=cloth(loft(sashRings,9),9,sashRings.length);
const capeBands=(()=>{
  const indices=pilgrimMantle.indices, hemEnd=mantleGrid.sides*6;
  const cloth=[], motif=[];
  // The hem is the first ring of quads. Alternating half-quads form an
  // angled border in the next ring and keep its stitches on the fabric.
  for(let i=hemEnd;i<indices.length;i+=3){
    const triangle=indices.subarray(i,i+3);
    const half=(i-hemEnd)/3;
    const chevron=i<2*hemEnd&&(half%8===3||half%8===4);
    (chevron?motif:cloth).push(...triangle);
  }
  return {hem:indices.subarray(0,hemEnd),cloth:Uint16Array.from(cloth),motif:Uint16Array.from(motif),
    plain:indices.subarray(hemEnd)};
})();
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
function mantleCloth(g,p,a,t,m,dash,pose){
  const curl=pose.sweep*.16+clamp(a.turn,-1,1)*.24;
  const drift=.29*m+.41*dash+pose.follow*.16;
  flex(capeSurface,t,drift,curl,m,dash);
  const armor=gearKind(a.look?.armor), grade=prestige[a.look?.armor?.rar]||0;
  const mantle=a.look?.armor?.legend==='mantle';
  const travelCut=a.gender==='female'?[.92,.84]:[1.04,1.07];
  const cut=mantle?[1.24,1.17]:armor==='scout'?[.83,.82]:armor==='warder'?[1.11,.92]:
    armor==='cantor'||armor==='set'?[1.16,1.15]:p.binding?travelCut:[1,1];
  node(g,[0,.44*(1-cut[1]),0],()=>{
    g.scale(cut[0]*(1+.035*grade),cut[1],1);
    const drawCloth=(indices,color)=>g.mesh(capeSurface.positions,capeSurface.normals,indices,color,'cloth',capeSurface.rest.positions);
    if(a.role!=='hero')drawCloth(capeSurface.rest.indices,p.cloth);
    else{
      const hemColor=mantle?'#efca84':p.edge||p.gold;
      drawCloth(p.binding?capeBands.cloth:capeBands.plain,p.cloth);
      drawCloth(capeBands.hem,hemColor);
      if(p.binding)drawCloth(capeBands.motif,hemColor);
    }
  });
  const hem=.18+.11*Math.abs(curl);
  for(const side of [-1,1]){
    flex(scarfSurface,t,drift,curl,m,dash,side);
    node(g,[side*.073,.586-side*.031,-.139],()=>{
      g.scale(1,hem+(side>0?.77:.89),1);
      g.mesh(scarfSurface.positions,scarfSurface.normals,scarfSurface.rest.indices,p.scarf,'cloth',scarfSurface.rest.positions);
    });
  }
}

// Head pieces by family: a nasal helm, a feathered cap, a cantor's circlet,
// and the winged helmet of salvation for the full armor.
function helm(g,p,piece){
  const kind=gearKind(piece),[metal,light]=metalOf(piece),grade=prestige[piece.rar]||0;
  if(kind==='scout'||kind==='wayfarer'){
    draw(g,hair,kind==='scout'?'#56704a':garb.wayfarer.coat,0,.018,-.006,1.09,1.03,1.1);
    draw(g,crownBand,beltLeather[kind],0,.405,0,1.05,.7,1.05,'leather');
    node(g,[.13,.47,-.09],()=>draw(g,lock,light,0,0,0,1.1,3.4,.8),-.75,.3,-.55);
    if(grade>=1)node(g,[.12,.42,-.02],()=>draw(g,lock,familySigils[kind],0,0,0,1.4,3.2,.8),-.92,.45,-.78);
  }else if(kind==='cantor'||kind==='kindler'){
    draw(g,crownBand,metal,0,.415,0,1.02,.55,1.02,'metal');
    draw(g,clasp,light,0,.43,.162,.36,.42,.4,'metal');
    if(kind==='kindler')draw(g,clasp,garb.kindler.scarf,0,.445,.168,.25,.65,.31,'metal');
    for(let i=-1;i<=1;i++){
      if(i!==0&&grade<2)continue;
      draw(g,crownPoint,i===0?familySigils[kind]:metal,i*.112,.428,.105-.035*Math.abs(i),.54,.37+grade*.24,.65,'metal');
    }
  }else{
    draw(g,hair,metal,0,.016,0,1.08,1.0,1.08,'metal');
    draw(g,crownBand,light,0,.398,0,1.07,.8,1.07,'metal');
    draw(g,bevel,metal,0,.34,.17,.018,.95,.016,'metal');
    if(kind==='set'){
      for(const s of [-1,1])node(g,[s*.16,.40,-.04],()=>draw(g,lock,'#fffaf0',0,0,0,1.1,2.1,.8),-1.05,s*.35,-s*.85);
      draw(g,clasp,'#ffffff',0,.455,.165,.4,.46,.42,'metal');
    }else{
      node(g,[0,.53,-.04],()=>draw(g,crestLock,familySigils[kind],0,0,0,1.6,1.8+grade*.28,1.3),-1.3,0,0);
      for(const s of [-1,1])g.beam(s*.156,.403,.077,s*.155,.263,.095,.023+grade*.003,metal);
    }
  }
}
function shieldOnBack(g,p,piece){
  const kind=gearKind(piece),[metal,light]=metalOf(piece);
  const face={watchman:'#4f6378',scout:'#7a5a3a',cantor:'#5a4a86',warder:'#6e4356',kindler:'#6a546c',wayfarer:'#437469',set:'#f3eedf'}[kind]||'#4f6378';
  const grade=prestige[piece.rar]||0,extra=1+grade*.075;
  const [w,h]=(kind==='scout'||kind==='wayfarer'?[.22,.22]:kind==='cantor'||kind==='kindler'?[.25,.25]:[.27,.36]).map(v=>v*extra);
  node(g,[0,.33,-.34],()=>{
    draw(g,shieldFace,metal,0,0,0,w*1.08,1,h*1.08,'metal');
    draw(g,shieldFace,face,0,.012,0,w,1,h);
    if(kind==='set'||kind==='cantor'||kind==='kindler'){
      g.box(0,.05,0,.04,.02,h*1.3,light);g.box(0,.05,h*.18,w*1.1,.02,.04,familySigils[kind]);
    }else draw(g,sphere,light,0,.05,0,.05,.03,.05,'metal');
    if(kind==='set')for(const s of [-1,1]){
      g.beam(s*w*.30,.064,h*.32,s*w*.71,.061,h*.52,.027,'#dba770');
      g.beam(s*w*.34,.062,h*.09,s*w*.73,.058,h*.31,.021,'#f3d18b');
    }
    if(grade>=2){
      for(const s of [-1,1])g.beam(s*w*.56,.050,h*.47,s*w*.34,.050,-h*.46,.018,familySigils[kind]);
    }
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

function pilgrimExpression(g,features,female,blink){
  const line=female?'#573b3b':'#513831';
  const add=(shape,color)=>draw(g,shape,color,0,0,0,1,1,1,'faceDetail');
  if(blink<.45){
    add(features.closedLid,line);
  }else{
    add(features.sclera,'#e3d5c0');
    add(features.iris,female?'#42746d':'#765443');
    add(features.pupil,'#312827');
    add(features.lid,line);
  }
  add(features.brow,female?'#624137':'#543c32');
  add(features.mouth,female?'#87524b':'#784a42');
}

function drawHead(g,p,a,caster,t,pose,m,gait) {
  const gaze=clamp(a.turn,-1,1)*.20;
  const breathing=a.reducedMotion?0:.036*Math.sin(t*2.3)*(1-m);
  const mood=expressionPose(a.expression), female=a.gender==='female';
  node(g,[0,.677,.006],()=>{
    const illustrated=a.role==='hero',pilgrim=illustrated||a.role==='old_self';
    const features=pilgrimHeads[female?'female':'male'];
    if(illustrated)draw(g,pilgrimNeck,p.skinLight,0,0,0,female?.90:1,1,1,'skin');
    else draw(g,neck,p.skin,0,0,0,.89,pilgrim?.72:1,.90,'skin');
    if(pilgrim){g.translate(0,-.026,0);g.scale(.88,.88,.91)}
    if(caster){
      draw(g,hoodShape,p.coat);
      draw(g,face,p.dark,0,0,.013,.94,1,1);
      for(const s of [-1,1]){
        node(g,[s*.12,.229,.055],()=>draw(g,lock,p.sleeve,0,0,0,.7,1.8,.6),-.38,0,s*.18);
      }
    }else{
      const helmet=illustrated?gearKind(a.look?.helm):null;
      const showFringe=illustrated&&(!helmet||helmet==='cantor'||helmet==='kindler');
      const head=illustrated?features.head:female?pilgrimWomanFace:face;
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
        draw(g,pilgrimTiedHairRidges,pilgrim?'#44312c':p.hair,0,0,0,1,1,1,'hair');
        draw(g,pilgrimHairKnot,p.hair,.084,.046,-.031,1.12,1.02,1.07,'hair');
        draw(g,clasp,p.scarf,.084,.302,-.299,.56,.46,.38,'cloth');
        node(g,[-.142,.294,.060],()=>draw(g,lock,p.hair,0,0,0,.47,1.25,.56),-.26,.12,-.19);
      }else{
        draw(g,hair,p.hair,0,0,0,1,1,1,'hair');
        draw(g,pilgrimHairRidges,pilgrim?'#49342b':p.hair,0,0,0,1,1,1,'hair');
      }
      for(const s of [-1,1])node(g,[s*.148,.233,-.013],()=>{
        draw(g,ear,illustrated?p.skinLight:p.skin,0,0,0,.82,.89,.90,'skin');
      },.13,0,-s*.26);
      if(a.role==='hero'&&a.look?.helm)helm(g,p,a.look.helm);
      if(a.role==='balak'){
        draw(g,crownBand,p.gold,0,.432,0,1,1,1,'metal');
        for(const s of [-1,0,1]){
          draw(g,crownPoint,p.goldLight,s*.102,.441,.106-.03*Math.abs(s),1,.94,1,'metal');
          draw(g,clasp,s?'#b26051':'#4f949b',s*.092,.456,.151-.029*Math.abs(s),.34,.38,.36,'metal');
        }
      }else if(a.role==='balaam'){
        // The cloth wrap and short pointed beard frame the diviner's face.
        g.ball(0,.40,-.027,.210,.132,.167,p.cloth);
        g.beam(-.158,.394,.102,.147,.430,.122,.035,p.mantle);
        g.beam(-.153,.432,.089,.133,.471,.086,.027,p.cloth);
        draw(g,lock,p.hairLight,.015,.131,.143,.90,.79,.73);
      }
    }
    const expression=()=>{
      const blink=Math.max(.11,1-(Math.max(0,Math.sin(t*1.51+1.1))**180)*.89)*mood.eyes;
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
  },-.035+m*.109+breathing+pose.lift*.091+mood.pitch-(gait?.headPitch||0),
    gaze-pose.sweep*.39+(gait?.headTurn||0),pose.follow*.064+(gait?.headRoll||0));
}

function clothingDetails(g,p,caster,a,t){
  draw(g,travelTunic,p.coat,0,0,0,1,1,1,'cloth');
  const armor=gearKind(a.look?.armor), grade=prestige[a.look?.armor?.rar]||0;
  if(armor){
    const [metal,light]=metalOf(a.look.armor), insignia=familySigils[armor];
    if(armor==='warder'||armor==='watchman'||armor==='set'){
      draw(g,pilgrimCuirass,metal,0,0,.022,1.06+grade*.035,1,1,'metal');
      for(const side of [-1,1]){
        g.beam(side*.034,.229,.223,side*.152,.293,.225,.011,light);
        g.beam(side*.152,.293,.225,side*.213,.414,.205,.011,light);
      }
    }else{
      const seam=armor==='cantor'?-.16:.15;
      g.beam(seam,.17,.17,-seam,.45,.172,.027+grade*.004,insignia);
    }
    draw(g,clasp,insignia,0,.36,.256,.62+grade*.07,.73,.50,'metal');
  }else if(a.role==='hero'){
    draw(g,travelJerkin,p.overcoat,0,0,0,1,1,1,a.gender==='female'?'cloth':'leather');
    draw(g,vestBinding,p.binding,0,0,0,1,1,1,'cloth');
    draw(g,travelHarness,p.harness,0,0,.027,1,1,1,'leather');
    node(g,[-.09,.435,.252],()=>{
      g.beam(-.025,-.024,0,-.025,.024,0,.007,p.goldLight);
      g.beam(.025,-.024,0,.025,.024,0,.007,p.gold);
      g.beam(-.025,.024,0,.025,.024,0,.007,p.goldLight);
      g.beam(-.025,-.024,0,.025,-.024,0,.007,p.gold);
      g.beam(-.023,0,.004,.025,0,.004,.006,p.goldLight);
    },-.15,-.04,.67);
  }else if(a.role==='balak'){
    draw(g,pilgrimCuirass,p.metal,0,.003,.019,1.17,1,1,'metal');
    for(const side of [-1,1]){
      g.beam(side*.055,.264,.231,side*.173,.382,.239,.010,p.gold);
      g.ball(side*.185,.42,.223,.019,.020,.016,p.gold);
    }
  }
  if(a.role==='nicolas'){
    // Dyed clavi and a low Roman lamp with a ring handle.
    for(const s of [-1,1])g.beam(s*.148,.48,.166,s*.126,.12,.197,.023,p.cloth);
    node(g,[-.240,-.008,.173],()=>{
      g.ball(0,0,0,.087,.042,.053,'#ac7547');
      g.beam(.037,.004,.007,.116,.012,.019,.029,'#c49455');
      g.ball(.112,.032,.019,.013,.026+.01*Math.sin(t*8),.012,'#ffce71');
      g.beam(-.048,.010,0,-.099,.051,0,.011,'#c69a61');
      g.beam(-.099,.051,0,-.083,.080,0,.011,'#c69a61');
      g.beam(-.083,.080,0,-.043,.058,0,.011,'#c69a61');
    },0,.16,-.08);
  }
  draw(g,waist,p.belt||p.hide,0,.035,0,1,1,1,'leather');
  draw(g,chestLeather,p.belt||p.hide,0,.094,0,1,.68,1.04);
  draw(g,clasp,p.beltClasp||p.gold,.015,.107,.171,.75,.58,.77,'metal');
  if(a.look?.belt){
    const tint=familySigils[gearKind(a.look.belt)],ring=prestige[a.look.belt.rar]||0;
    for(const s of [-1,1])g.beam(s*.04,.106,.186,s*.177,.106,.121,.017,tint);
    if(ring>=1)draw(g,clasp,tint,0,.107,.196,.46,.49+ring*.11,.44,'metal');
  }
  if(caster) draw(g,mantle,p.cloth,0,-.060,0,.24,3,.17);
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
  if(a.role==='old_self'){
    // A round bronze mirror in the manner of Roman hand mirrors.
    g.ball(0,.309,.191,.097,.097,.024,'#9c8170');
    g.ball(0,.309,.209,.075,.075,.017,'#666d86');
    g.beam(-.038,.368,.232,0,.322,.235,.008,'#d2bfad');
    g.beam(0,.322,.235,-.013,.296,.237,.008,'#d2bfad');
    g.beam(-.013,.296,.237,.041,.261,.231,.008,'#d2bfad');
  }
  if(a.role==='hero'){
    const lining=p.binding?p.mantle:p.cloth;
    draw(g,collar,lining,0,.634,.003,1,.94,1.05,'cloth');
    draw(g,travelShoulderWrap,p.cloth,0,0,0,1,1,1,'cloth');
    draw(g,clasp,p.goldLight,-.208,.592,.158,.60,.55,.49,'metal');
    if(p.binding)draw(g,clasp,p.overcoat,-.208,.591,.174,.30,.28,.31,'metal');
  }else{
    draw(g,collar,p.scarf,0,.636,.012,1.04,1.14,1.13);
    node(g,[-.103,.563,.149],()=>draw(g,scarfKnot,p.scarf),.12,-.23,-.42);
    node(g,[.071,.466,.153],()=>draw(g,collarFold,p.cloth),-.47,.30,-.59);
    node(g,[-.117,.432,.169],()=>draw(g,collarFold,p.inner,0,0,0,.71,.86,.84),-.27,-.14,.62);
    draw(g,clasp,p.goldLight,-.226,.501,.090,.72,.64,.63,'metal');
  }
}

function feathers(g,t,dash){
  for(const side of [-1,1]){
    const flutter=.17*Math.sin(t*17+side)*(.4+dash);
    node(g,[side*.166,.42,-.12],()=>{
      for(let i=0;i<5;i++){
        node(g,[side*(.18+i*.071),.13-i*.038,-.01-i*.023],()=>{
          draw(g,lock,i%2?'#c1e5d4':'#ede5be',0,0,0,1.16,3.3+i*.32,.78);
        },-.52,side*.15,side*(-1.19+i*.157));
      }
    },.14,side*(.37+flutter),side*(.23+dash*.33));
  }
}

export function drawAdventurer(g,a,t){
  const base=a.role==='hero'?heroPalette(a):bossColors[a.role]||colors[a.role==='old_self'?'shadow':a.role==='seer'?'oracle':'hero'];
  const p=a.tint?{...base,cloth:a.tint,iris:a.tint}:base;
  const caster=a.role==='seer';
  if(bossColors[a.role]){const bulk=a.role==='balak'?1.24:1.14;g.scale(bulk,bulk,bulk)}
  const phase=a.phase||0, m=clamp(a.move), dash=clamp(a.dash), hit=clamp(a.hit);
  const pose=stroke(a);
  const wind=clamp(a.windup), charge=clamp(a.charge);
  const recoil=Math.max(hit,clamp(a.recoil),clamp(a.stagger)*.68);
  const turn=clamp(a.turn,-1,1), cycles=Math.sin(phase*tau);
  const fall=clamp(a.fall);
  const mounted=!!a.mounted, pickup=clamp(a.pickupPose)*(1-pose.power);
  const rest=a.role==='hero'&&!a.reducedMotion?(1-m)*(1-dash)*(1-pose.power)*(1-wind)*(1-charge)*(1-recoil)*(1-pickup):0;
  const breath=rest*Math.sin(t*2.38);
  const gait=a.role==='hero'&&!mounted?{run:a.sprint?between(m,.24,.92):0,dashDrive:between(dash,0,.55),breath}:null;
  const stride=m*(1-(gait?.dashDrive||0))*(1-.65*pose.power);
  const step=Math.cos(phase*tau-.13), load=Math.cos(phase*tau*2+.36);
  const footfall=load*(gait?stride:m);
  const shift=gait?Math.sin(t*.83+.48)*rest:0;
  const crouch=.114*charge+.145*wind+.062*pose.power+.115*dash+.1*fall+(mounted?.10:.33)*pickup;
  const hipBob=gait?footfall*mix(.047,.079,gait.run)+.012*breath:footfall*.065+.010*Math.sin(t*2.8)*(1-m);
  const hip=1.011+hipBob-crouch;
  const lowerYaw=pose.sweep*.23+turn*.097+(gait?step*stride*mix(.054,.089,gait.run):0);
  const travelPitch=gait?stride*mix(.105,.29,gait.run)+gait.dashDrive*.55:(m*.24+dash*.62)*.78;
  const root=travelPitch*(1-.60*pose.power)-hit*.19+wind*.18+pose.follow*.19+pickup*.61;
  const offset=.080*pose.follow-.064*charge;
  const recoilYaw=(a.recoilAngle||0)-(a.angle||0);
  const transfer=gait?stride*cycles*mix(.040,.031,gait.run)+shift*.022:m*cycles*.025;
  const sway=transfer-pose.sweep*.062+.075*recoil*Math.sin(recoilYaw);
  const raising=caster?.12+Math.sin(t*2.3)*.087:0;
  const torsoSquash=clamp(.041+wind*.105+charge*.077+hit*.082-footfall*.051-pose.follow*.046,0,.19);
  const shoulderTurn=gait?-step*stride*mix(.13,.22,gait.run)+shift*.023:0;
  const shoulderRoll=gait?stride*cycles*mix(.065,.095,gait.run)-shift*.029:.10*cycles*m;
  if(gait){
    // Head counter-rotates with the hips and shoulders to keep the eyes forward.
    gait.headPitch=travelPitch*.40+footfall*.027;
    gait.headTurn=-shoulderTurn*.62;
    gait.headRoll=-shoulderRoll*.58;
  }
  node(g,[sway,raising,offset],()=>{
    node(g,[0,hip,0],()=>{
      node(g,[0,-hip,0],()=>{
        leg(g,p,-1,hip,phase,stride,dash,recoil,pose,mounted,gait);
        leg(g,p,1,hip,phase,stride,dash,recoil,pose,mounted,gait);
      },0,lowerYaw,0);
      node(g,[0,.023*breath,0],()=>{
        const slim=a.gender==='female'?.93:1;
        g.scale((1+torsoSquash*.56+.018*breath)*slim,1-torsoSquash+.019*breath,(1+torsoSquash*.42+.031*breath)*(a.gender==='female'?.96:1));
        clothingDetails(g,p,caster,a,t);
        mantleCloth(g,p,a,t,m,dash,pose);
        if(a.look?.shield)shieldOnBack(g,p,a.look.shield);
        if(a.wings&&(dash>.035||a.showWings))feathers(g,t,dash);
        drawHead(g,p,a,caster,t,pose,m,gait);
        const armPhase=gait?-step*stride*(1-pose.power):cycles*m*(1-pose.power);
        for(const s of [-1,1])arm(g,p,a,s,m,s*armPhase,pose,dash,gait);
      },root,pose.sweep*.60-turn*.24+shoulderTurn,shoulderRoll-.19*turn+.20*recoil-.21*pickup);
    },fall*.86,0,fall*.89);
  });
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
  greatsword:{hide:'#9c5244',light:'#b6745d',mane:'#443044',blanket:'#963e3d',trim:'#e2b279'},
  wand:{hide:'#918a64',light:'#b8b38b',mane:'#625b48',blanket:'#426d64',trim:'#e8d0a2'},
  scales:{hide:'#303140',light:'#484a5d',mane:'#221f2c',blanket:'#5a4774',trim:'#c4a7cd'},
  bow:{hide:'#c9c3b1',light:'#e7dfcb',mane:'#a49987',blanket:'#3d646c',trim:'#dfc293'}
};

function horseLeg(g,p,side,front,m,gait,dash,bob){
  const hoofPhase=(gait+(side>0?.22:0)+(front?.55:0))%1;
  const swing=clamp((hoofPhase-.48)/.52);
  const airborne=Math.sin(Math.PI*swing)*m;
  const stride=hoofPhase<.48?mix(.45,-.43,hoofPhase/.48):mix(-.43,.45,ease(swing));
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
  const motion=clamp(a.move), dash=clamp(a.dash), turn=clamp(a.turn,-1,1);
  const gait=((a.phase||0)+dash*.4)%1;
  const wave=Math.sin(gait*tau), weight=clamp(.78*motion+.35*dash);
  const bob=weight*(.045+wave*.105), sway=weight*.043*Math.sin(gait*tau+.4);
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
      },-1.18+wave*weight*.16,-turn*.18);
    },.44-wave*weight*.11,-turn*.13);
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
    }
    node(g,[0,-.46,-.06],()=>{
      drawAdventurer(g,{...a,move:motion*.27,dash:dash*.26},t);
    },-.058+wave*weight*.077,0,-turn*.141);
  },weight*wave*.116+dash*.025,0,-turn*.14);
  g.pop();
}

// The snout, brows and cranium share a continuous head surface.
const houndHead=loft([
  [-.14,.068,.077,-.040],[-.112,.127,.161,-.019],
  [-.072,.153,.242,.024],[-.034,.171,.259,.043],
  [.028,.184,.217,.031],[.092,.149,.139,-.019],[.137,.108,.098,-.041],[.160,.026,.032,-.045]
],16,(p,a,i)=>{
  const nose=Math.max(0,Math.cos(a));
  p[2]+=.012*Math.sin(a*4)*(1-nose)*(i===3||i===4?1:.3);
  p[1]+=.014*nose**4;
  return p;
});
const houndRuff=loft([
  [-.15,.032,.023,.029],[-.103,.083,.044,.013],[-.042,.096,.059,.002],
  [.073,.081,.052,-.017],[.16,.049,.035,-.034],[.21,.007,.011,-.071]
],9,(p,a,i)=>[p[0]+.014*Math.sin(i*.72),p[1],p[2]]);
const jaw=loft([[-.045,.044,.019],[-.023,.064,.027],[.080,.075,.030],[.195,.105,.039]],10);
const horn=loft([[-.01,.031,.040],[.02,.061,.043],[.099,.048,.027,-.033],[.201,.028,.02,-.061],[.27,.002,.003,-.089]],8);
const tail=loft([[-.04,.071,.073],[.13,.10,.076],[.27,.072,.057,-.033],[.49,.055,.045,-.083],[.67,.023,.026,-.158],[.77,.004,.006,-.211]],9);
const houndRib=loft([
  [-.53,.055,.078,-.017],[-.38,.172,.176,-.013],[-.10,.204,.188,.034],
  [.20,.248,.222,.019],[.39,.213,.195,.016],[.61,.126,.147,.007]
],14);
const houndMane=loft([[-.22,.127,.136],[-.083,.211,.225,.048],[.059,.239,.229,.017],[.16,.187,.175,-.021],[.24,.129,.137,-.025]],12);

export function drawSpectralHound(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, dash=clamp(a.dash), wind=clamp(a.windup);
  const hit=Math.max(clamp(a.hit),clamp(a.recoil));
  const leap=Math.max(0,Math.sin((1-clamp(a.attack))*Math.PI))*clamp(a.attack*2);
  const crouch=.154*wind;
  const altitude=Math.cos(phase*tau*2)*m*.035+leap*.15-crouch;
  const hide=a.tint||'#3f4059',stripe='#696580',hollow='#252b3d',warm='#f3a273';
  node(g,[0,altitude,0],()=>{
    node(g,[0,.57,0],()=>draw(g,houndRib,hide),Math.PI*.5);
    node(g,[0,.633,.201],()=>draw(g,houndMane,stripe),Math.PI*.45);
    for(const s of [-1,1])for(const front of [-1,1]){
      const hipZ=front*.30;
      const d=footMotion((phase+(front<0?.5:0)+.062)%1,m,s);
      const up=(d.z+dash*.24+.18*leap)*(front>0?.91:1.14);
      const tucked=d.lift*.95+leap*(front>0?.23:.55);
      node(g,[s*(front>0?.179:.145),.57,hipZ],()=>{
        draw(g,topSleeve,front>0?hide:stripe,0,0,0,.092,.241,.106);
        node(g,[s*.015,-.200,-.016],()=>{
          draw(g,lowerSleeve,hollow,0,0,0,.061,.278,.074);
          draw(g,footShape,hide,0,-.26,.042,.73,.78,.63);
          for(let i=-1;i<=1;i++)draw(g,finger,warm,i*.036,-.255,.099,.56,.43,.56);
        },.31+tucked*(front>0?-1.64:1.48));
      },-up,front*.08*s,front*s*.13);
    }
    node(g,[0,.824,.476],()=>{
      draw(g,houndHead,hide,0,0,0,1,1,1,'leather');
      for(const s of [-1,1]){
        node(g,[s*.140,-.041,-.025],()=>draw(g,houndRuff,stripe),-1.52,s*.28,s*.35);
        node(g,[s*.148,.026,-.046],()=>draw(g,houndRuff,hollow,0,0,0,.84,.86,.90),-1.20,s*.22,s*.40);
      }
      node(g,[0,-.141,.249],()=>draw(g,jaw,hollow),-Math.PI*.51-leap*.54-wind*.18);
      draw(g,sphere,hollow,0,-.049,.282,.089,.049,.051,'leather');
      for(const s of [-1,1]){
        node(g,[s*.102,.095,-.047],()=>draw(g,horn,hollow),-.15-.1*wind,0,s*-.39);
        node(g,[s*.114,.094,-.019],()=>draw(g,horn,stripe,0,0,0,.58,.83,.5),-.12-.1*wind,0,s*-.38);
        node(g,[s*.117,.015,.184],()=>draw(g,eyeShape,warm,0,0,.0,.94,1.15,.81),0,s*.48,-s*.22);
        node(g,[s*.066,-.112,.252],()=>draw(g,horn,'#e0cbbb',0,0,0,.44,.25,.54),0,0,Math.PI);
      }
    },wind*.24-leap*.46+hit*.29,Math.sin(t*1.8)*.08*(1-m),0);
    node(g,[0,.613,-.43],()=>draw(g,tail,stripe),-1.25-dash*.40,Math.sin(t*5.7)*(.32+m*.21),0);
  },-.14*m-leap*.28+hit*.14,0,.11*hit+.32*clamp(a.fall));
}

const guardBody=loft([
  [-.17,.304,.215],[-.09,.304,.223],[.09,.337,.222],[.34,.45,.276,.018],
  [.54,.492,.286,.016],[.635,.393,.242,-.008],[.72,.298,.229,-.008],[.755,.134,.142,.005]
],12);
const gauntlet=loft([
  [-.44,.078,.086,.041],[-.390,.135,.124,.031],[-.298,.149,.128,.012],
  [-.223,.139,.126,.006],[-.17,.121,.105],[-.025,.103,.092]
],12);
const guardMetal={rock:'#48546a',rune:'#db955d',ion:'#f8cb81',dark:'#222b41',silver:'#838fa1',bronze:'#a8754d'};
const churchGuardMetal={
  sardis:{...guardMetal,rock:'#535660',silver:'#83817f',bronze:'#927559',rune:'#a6a18b',ion:'#e9dfb5'},
  philadelphia:{...guardMetal,rock:'#395768',silver:'#7193a1',bronze:'#c39a58',rune:'#d8ac65',ion:'#ffe5a4'},
  laodicea:{...guardMetal,rock:'#485a4d',silver:'#a38557',bronze:'#6a9182',rune:'#bd8354',ion:'#ffc98a'}
};

function guardInsignia(g,church,p,t){
  if(church==='philadelphia'){
    // Ring bow and raised, asymmetric teeth of a Roman bronze key.
    const ring=[[-.065,.065],[0,.105],[.065,.065],[.065,.005],[0,-.033],[-.065,.005]];
    for(let i=0;i<ring.length;i++){
      const [x,y]=ring[i],[u,v]=ring[(i+1)%ring.length];
      g.beam(x,y,.081,u,v,.081,.018,p.ion);
    }
    g.beam(0,-.025,.081,0,-.151,.081,.023,p.rune);
    g.box(.042,-.124,.081,.080,.022,.039,p.ion);
    g.box(.063,-.086,.081,.027,.062,.038,p.ion);
  }else if(church==='laodicea'){
    // Verdigris on a bronze lion-head water spout.
    g.ball(0,.013,.075,.124,.112,.047,p.bronze);
    for(const s of [-1,1]){
      g.ball(s*.086,.075,.087,.036,.044,.026,p.rune);
      g.ball(s*.047,.040,.112,.026,.016,.018,p.ion);
    }
    g.taper(0,-.025,.113,.054,.042,.077,p.silver,6);
    g.box(0,-.053,.141,.061,.021,.04,p.dark);
  }else{
    draw(g,sphere,p.rune,0,0,.045,.065,.080,.031);
    draw(g,sphere,p.ion,0,.013,.067,.031+.009*Math.sin(t*5),.052,.014);
  }
}

export function drawStoneGuard(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, pose=stroke(a);
  const mood=expressionPose(a.expression);
  const wind=clamp(a.windup),hit=clamp(a.hit), recoil=Math.max(clamp(a.recoil),hit);
  const p=churchGuardMetal[a.church]||guardMetal, y=.86-wind*.073-pose.power*.027;
  const gait=phase*tau,lean=m*.166+pose.follow*.28-.18*recoil;
  node(g,[0,0,.12*pose.follow],()=>{
    for(const s of [-1,1]){
      const foot=footMotion(phase,m,s),z=foot.z*.70-s*.18*(1-m);
      node(g,[s*.228,y-.033,0],()=>{
        draw(g,topSleeve,p.dark,0,0,0,.158,.36,.172);
        node(g,[0,-.291,0],()=>{
          draw(g,longBoot,p.rock,0,-.23,0,1.40,1.14,1.41);
          draw(g,footShape,p.silver,0,-.39,.026,1.81,1.19,1.5);
          draw(g,bevel,p.bronze,0,-.09,.008,.138,.38,.143);
        },.14+foot.lift);
      },-z*1.55,0,s*.10);
    }
    node(g,[0,y,.0],()=>{
      draw(g,guardBody,p.rock);
      draw(g,guardianPlate,p.silver,0,0,.049,1,1,1,'metal');
      for(const s of [-1,1]){
        node(g,[s*.447,.523,.018],()=>{
          draw(g,forgedShoulder,p.silver,s*.019,.043,-.009,1.34,1.31,1.28,'metal');
          draw(g,pauldronHem,p.bronze,s*.019,.005,-.009,1.39,1.11,1.36,'metal');
          draw(g,armorInlay,p.dark,0,.053,.179,.85,.86,.63,'metal');
          draw(g,topSleeve,p.dark,0,-.09,0,.139,.304,.136);
          node(g,[s*.018,-.31,.014],()=>{
            draw(g,gauntlet,p.rock);
            draw(g,bevel,p.bronze,0,-.21,.008,.134,.61,.132);
            for(let i=0;i<3;i++)draw(g,bevel,i===1?p.ion:p.rune,(i-1)*.056,-.341,.118,.023,.32,.021);
          },-.35-pose.follow*.44);
        },Math.sin(gait)*.25*m*s-(s>0?wind*1.22+pose.lift:pose.follow*.84),pose.sweep*.52,s*(.20+wind*.21+pose.power*.24));
      }
      node(g,[0,.237,.302],()=>{
        draw(g,clasp,p.dark,0,0,0,1.56,1.47,1.22);
        guardInsignia(g,a.church,p,t);
      });
      node(g,[0,.645,.031],()=>{
        draw(g,guardianVisor,p.silver,0,0,0,1,1,1,'metal');
        draw(g,eyeShape,p.dark,0,.217,.174,3.14,1.44,.95,'metal');
        draw(g,eyeShape,p.rune,0,.214+mood.brow*.4,.185,2.73,.71*mood.eyes,.86);
        draw(g,eyeShape,p.ion,0,.218+mood.brow*.4,.194,1.97,.47*mood.eyes,.71);
        for (const s of [-1,1]){
          if(a.church==='sardis'){
            g.beam(s*.045,.354,.096,s*.143,.194,.125,.026,p.bronze);
            g.tri([s*.091,.237,.185,s*.181,.263,.110,s*.153,.100,.124],p.bronze);
          }else node(g,[s*.161,.306,-.027],()=>draw(g,horn,p.bronze,0,0,0,1,.86,1),-.35,0,s*-.46);
        }
      },-.13*wind+pose.follow*.22+mood.pitch,-pose.sweep*.32,.08*recoil+mood.smirk*.28);
    },lean,pose.sweep*.41,.055*Math.sin(gait)*m+.28*recoil);
  },clamp(a.fall)*.51,0,clamp(a.fall)*.60);
}
