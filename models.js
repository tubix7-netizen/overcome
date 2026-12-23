// Y is up and each character faces +Z at rest.
import {drawAdventurer,drawMountedAdventurer,drawSpectralHound,drawStoneGuard,enemyFlinch,expressionPose} from './sculpt.js';
import {drawResident, residentLooks} from './sculpt.js';
import {linenRobe,drakeSkull,drakeHorn,drakeWing,drakeBody,drakeTail,drakeLimb,pilgrimHeads,
  pilgrimHair,pilgrimTiedHair,scholarFringe} from './visual-meshes.js';
import {drawWorkshopHead,workshopSkin} from './wao-character-runtime.js';
import {posedEnemy,bodyCompression,lanternLift,lanternShift} from './enemy-motion.js';
const TAU = Math.PI * 2;
const INK = '#252834';
const GOLD = '#e7bc69';
const IVORY = '#f8edce';
const skin = {base:'#c99168',light:'#e8ad7a',shadow:'#aa7054'};
const silver = {base:'#ab805f',light:'#d5a17c',shadow:'#89644e'};
const styles = {
  hero:    {tunic:'#275c69', light:'#42858a', dark:'#203b47', cloak:'#e9d8ae', shaded:'#b7a783', hair:'#322b32', trim:GOLD, skin},
  john:    {tunic:'#384c69', light:'#526b80', dark:'#2c344b', cloak:'#9e5a45', shaded:'#70423f', hair:'#d7c6a8', trim:'#e9c58d', skin:silver},
  radiant: {tunic:'#fff2cb', light:'#fff8df', dark:'#cba979', cloak:'#fff1c8', shaded:'#e3c893', hair:'#fff5dd', trim:'#ffc65b', skin:{base:'#dea56f',light:'#f2c996',shadow:'#b2835e'}},
  elder:   {tunic:'#5a6b60', light:'#86907a', dark:'#394e49', cloak:'#c2b291', shaded:'#968c72', hair:'#c7beb0', trim:'#cab781', skin:silver},
  antipas: {tunic:'#415364', light:'#667c85', dark:'#313b49', cloak:'#f1dca5', shaded:'#bc915c', hair:'#605c62', trim:'#e0b477',
    skin:{base:'#ab775b',light:'#cd9875',shadow:'#865e51'}},
  smith:   {tunic:'#485b63', light:'#779190', dark:'#2d4047', cloak:'#985b3b', shaded:'#704631', hair:'#473937', trim:'#c59055', skin:{base:'#b47c54',light:'#d69663',shadow:'#915d49'}},
  villager:{tunic:'#826247', light:'#ab8c66', dark:'#584e43', cloak:'#71918a', shaded:'#54716d', hair:'#43312c', trim:'#d2b779', skin},
  seer:    {tunic:'#65507e', light:'#91769d', dark:'#3c334f', cloak:'#7a668d', shaded:'#524661', hair:'#463844', trim:'#f1aa76', skin},
  nicolas: {tunic:'#8c3848', light:'#b35c63', dark:'#482a3a', cloak:'#d7c39b', shaded:'#9c876d', hair:'#514246', trim:'#e9b964', skin:{base:'#ae806a',light:'#d3a180',shadow:'#8e6358'}},
  balaam:  {tunic:'#6c4269', light:'#a76585', dark:'#472e4a', cloak:'#a9a7a7', shaded:'#767685', hair:'#573b3e', trim:'#f0bd7c', skin:{base:'#a77a5b',light:'#cb9873',shadow:'#845e50'}},
  balak:   {tunic:'#9e4738', light:'#c76c4c', dark:'#613731', cloak:'#8c4542', shaded:'#653541', hair:'#492f34', trim:'#eab96b', skin:{base:'#bc8761',light:'#dbac7d',shadow:'#935f4e'}}
};
const clamp = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const smooth=u=>u*u*(3-2*u);
const arc=u=>16*u*u*(1-u)*(1-u);
const beat=a=>TAU*(a.phase||0);
const offset=a=>Number.isFinite(a.id)?a.id*2.39996:0;
// The fight clears windup as it starts swingTime. Carry the gathered pose
// through that frame, then give way to the strike and ease back to rest.
function gesture(a){
  if(a.opponent)return a.opponent;
  const remaining=clamp(Math.max(a.attack||0,(a.swingTime||0)/.26));
  const gather=Math.max(clamp(a.windup),clamp((remaining-.50)*2));
  return {gather:smooth(gather),strike:arc(remaining)};
}
function node(g,x,y,z,fn,rx=0,ry=0,rz=0){
  g.push();g.translate(x,y,z);
  if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);if(rx)g.rotateX(rx);
  fn();g.pop();
}
// Polygon ring vertices are CCW looking down the vertical axis. Use broad,
// asymmetrical planes instead of tiny overlapping ellipsoids for the cloth.
const circles=new Map();
function circle(n){
  if(!circles.has(n)){
    const a=[];for(let i=0;i<n;i++){const t=(i+.5)*TAU/n;a.push([Math.sin(t),Math.cos(t)]);}
    circles.set(n,a);
  }return circles.get(n);
}
function ringMesh(g,rows,color,n=8){
  const pts=circle(n);
  let prev=null;
  for(const [y,rx,rz,cx=0,cz=0] of rows){
    const next=pts.map(([x,z])=>[cx+x*rx,y,cz+z*rz]);
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;g.tri([...prev[i],...prev[j],...next[i]],color);
      g.tri([...prev[j],...next[j],...next[i]],color);
    }
    prev=next;
  }
}
function kite(g,x,y,z,w,h,col){
  g.tri([x,y+h,z,x-w,y,z,x,y-h,z],col);
  g.tri([x,y+h,z,x,y-h,z,x+w,y,z],col);
}
function cape(g,p,t,m,short=false,side=0){
  // Constrained to the shoulder line; lower folds flare with movement.
  const length=short?.63:1.08, flutter=.045*Math.sin(t*5.2)*m;
  const a=[-.31,1.61,-.085],b=[.31,1.60,-.085];
  const c=[-.34+side,1.17,-.245],d=[.33+side,1.14,-.248];
  const e=[-.40+side,1.6-length+.07+flutter,-.24-m*.19];
  const f=[-.17+side,1.6-length-.016,-.30-m*.21];
  const h=[.10+side,1.60-length+.025-flutter,-.33-m*.23];
  const k=[.38+side,1.6-length+.115,-.27-m*.17];
  for(const [u,v,w,col] of [[a,c,b,p.cloak],[b,c,d,p.cloak],[c,e,f,p.shaded],[c,f,d,p.cloak],[d,f,h,p.cloak],[d,h,k,p.shaded]])
    g.tri([...u,...v,...w],col);
  g.beam(...e,...f,.013,p.trim);g.beam(...f,...h,.013,p.trim);g.beam(...h,...k,.013,p.trim);
  for(const s of [-1,1]){
    g.tri([s*.07,1.66,.045,s*.33,1.58,-.105,s*.30,1.42,.14],p.cloak);
    g.tri([s*.07,1.66,.045,s*.30,1.42,.14,s*.15,1.44,.191],p.cloak);
  }
}
function leg(g,p,side,phase,m,bob,heavy,covered){
  // Trace a flat stance and a lifted return. Solve the two equal leg
  // segments together so breathing and torso motion leave the heel planted.
  const lift=m*Math.max(0,-side*Math.cos(phase))**2;
  const depth=-side*(.061*(1-m)+.225*m*Math.sin(phase)),down=.778+bob-.128*lift;
  const bend=Math.acos(clamp(Math.hypot(depth,down)/.876));
  const swing=-Math.atan2(depth,down)-bend;
  node(g,side*.13,.86,0,()=>{
    if(!covered)g.beam(0,-.02,0,0,-.442,0,heavy?.113:.093,p.dark);
    node(g,0,-.438,0,()=>{
      // A floor-length dress covers the knee even as the fabric turns.
      if(!covered){
        g.beam(0,0,0,0,-.438,0,heavy?.100:.078,heavy?'#777977':p.dark);
        g.taper(0,-.336,0,.09,.083,.25,'#60473d',6);
        g.box(0,-.239,0,.175,.042,.153,p.trim);
      }
      node(g,0,-.438,0,()=>g.ball(0,0,.065,.103,.075,.166,'#493c37'),-swing-2*bend+.21*lift);
    },2*bend);
  },swing);
}
function robe(g,p,long,heavy){
  g.push();g.translate(0,long?.19:.72,0);
  g.scale(heavy?1.09:long?1:.88,long?1:.635,long?1:.89);
  g.mesh(linenRobe.positions,linenRobe.normals,linenRobe.indices,p.tunic,'cloth');
  g.pop();
  const hem=long?.20:.73;
  g.tri([-.18,hem,.174,-.065,1.10,.158,-.05,hem-.047,.229],p.dark);
  g.tri([.025,hem-.013,.232,.05,1.14,.164,.16,hem+.022,.213],p.light);
  g.taper(0,1.10,0,.256,.248,.083,p.dark,8);
  g.box(.025,1.10,.165,.10,.072,.034,p.trim);
}
function beard(g,p,long){
  // Cheek-to-chin contour with one tapered, forward-projecting central point.
  g.tri([-.168,1.866,.112,-.08,1.732,.200,0,1.766,.216],p.hair);
  g.tri([.168,1.866,.112,0,1.766,.216,.08,1.732,.200],p.hair);
  g.tri([-.08,1.732,.200,0,long?1.563:1.669,.199,.08,1.732,.200],p.hair);
  g.tri([-.08,1.732,.200,.08,1.732,.200,0,1.766,.216],p.hair);
}
const hideNeck=['neck'];
const hideCapHair=['neck','scalp','fringe'];
const workshopBlink=(t,eyes=1)=>eyes*(1-.86*Math.max(0,Math.sin(t*1.57+1.9))**180);
function head(g,p,a,t){
  const role=a.role,old=['john','elder','radiant','nicolas','balaam'].includes(role);
  const mood=expressionPose(a.expression);
  g.taper(0,1.64,0,.09,.095,.19,workshopSkin(a)||p.skin.shadow,7);
  const cap=['elder','villager','balaam'].includes(role);
  if(drawWorkshopHead(g,a,{y:1.895,z:.025,scale:1.63,hide:cap?hideCapHair:hideNeck,
    blink:workshopBlink(t,mood.eyes)}))return;
  ringMesh(g,[[1.71,.071,.076,0,.036],[1.766,.143,.141,0,.026],[1.92,.194,.177],[2.045,.179,.156],[2.089,.115,.096]],p.skin.base,9);
  for(const s of [-1,1]){
    g.ball(s*.172,1.865,.004,.037,.057,.034,p.skin.base);
    const ex=s*.069,brow=1.954+mood.brow+s*mood.smirk*.029,slant=s*(.008-mood.tilt*.072);
    const eyeHeight=.031*mood.eyes;
    g.box(ex,1.912,.158,.078,eyeHeight,.018,IVORY);
    g.box(ex+s*.002,1.911,.170,.031,.033*mood.eyes,.013,INK);
    if(p.eyePaint)g.beam(ex-.043,1.914+eyeHeight*.45+s*.004,.171,ex+.043,1.914+eyeHeight*.45-s*.004,.171,.009,p.eyePaint);
    g.beam(ex-.042,brow+slant,.151,ex+.042,brow-slant,.151,.013,p.hair);
  }
  g.tri([-.019,1.924,.165,-.033,1.851,.197,.026,1.855,.185],p.skin.light);
  if(mood.mouthOpen>1.2)g.ball(.003,1.814,.165,.035*mood.mouthWidth,.008*mood.mouthOpen,.011,p.skin.shadow);
  else g.beam(-.034*mood.mouthWidth,1.814-mood.smirk*.026,.164,.040*mood.mouthWidth,1.815+mood.smirk*.026,.165,.009,p.skin.shadow);
  // Hair cap and tapered locks.
  g.ball(0,2.014,-.017,.199,.116,.184,p.hair);
  g.ball(0,1.914,-.099,.178,.139,.096,p.hair);
  if(old)beard(g,p,role==='john'||role==='radiant'||role==='balaam');
  if(old||role==='hero'){
    for(const s of [-1,1]){
      g.tri([s*.144,2.044,.105,s*.201,1.94,-.028,s*.172,old?1.699:1.85,.061],p.hair);
      if(old)g.tri([s*.181,1.944,-.04,s*.144,1.743,-.148,s*.216,1.673,-.093],p.hair);
    }
  }
  if(role==='hero'||role==='smith'){
    g.tri([-.173,1.983,.104,-.065,2.093,.13,.074,1.99,.158],p.hair);
    g.tri([-.065,2.093,.13,.097,2.067,.11,.017,1.965,.178],p.hair);
    g.beam(-.141,2.025,-.114,-.177,1.995,.067,.029,p.trim);
  }
}
function crown(g,p,role){
  g.taper(0,2.046,-.012,.201,.203,.09,p.trim,9);
  const n=role==='balak'?6:4;
  for(let i=0;i<n;i++){
    const a=i*TAU/n, x=Math.sin(a)*.166,z=Math.cos(a)*.149;
    g.taper(x,2.127,z,.052,0,i%2?.15:.20,p.trim,4);
  }
  kite(g,0,2.048,.193,.032,.048,role==='nicolas'?'#d46e51':'#5e7f81');
}
function hood(g,p){
  g.ball(0,1.946,-.048,.235,.229,.203,p.cloak);
  g.taper(0,2.129,-.041,.162,.013,.174,p.cloak,5);
  g.ball(0,1.912,.102,.147,.148,.069,p.dark);
  g.beam(-.111,1.936,.155,-.040,1.923,.171,.016,'#f1ba78');
  g.beam(.111,1.936,.155,.040,1.923,.171,.016,'#f1ba78');
  for(const s of [-1,1])g.tri([s*.166,2.002,.091,s*.218,1.862,.004,s*.166,1.745,.107],p.cloak);
}
function halo(g,t){
  const n=18;
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    g.beam(Math.sin(a)*.33,1.976+Math.cos(a)*.345,-.196,Math.sin(b)*.33,1.976+Math.cos(b)*.345,-.196,.012,'#ffdc82');
  }
  for(let i=0;i<7;i++){
    const a=(i-3)*.34;g.beam(Math.sin(a)*.365,1.98+Math.cos(a)*.365,-.196,Math.sin(a)*.412,1.98+Math.cos(a)*.412,-.196,.008,'#f6cd75');
  }
}
function sword(g,p,big,evolved){
  const L=big?.92:.70,W=big?.101:.059,edge=evolved?'#f6dfa0':'#b3c9ca',bright=evolved?'#fff6c3':'#eaf1e5';
  g.beam(0,-.13,0,0,.072,0,.029,'#604339');g.ball(0,-.142,0,.042,.043,.042,p.trim);
  g.beam(-W*1.55,.065,0,W*1.55,.065,0,.025,p.trim);
  const y=.09,tip=L+.076;
  for(const d of [-1,1]){
    const D=.024*d;
    g.tri([-W,y,0,0,y,D,-W,L-.15,0],edge);g.tri([0,y,D,0,L-.063,D,-W,L-.15,0],edge);
    g.tri([0,y,D,W,y,0,W,L-.15,0],bright);g.tri([0,y,D,W,L-.15,0,0,L-.063,D],bright);
    g.tri([-W,L-.15,0,0,L-.063,D,0,tip,0],edge);g.tri([0,L-.063,D,W,L-.15,0,0,tip,0],bright);
  }
}
function bow(g,p,evolved,charge){
  const branch=evolved?'#edd282':'#a5754c';
  for(const s of [-1,1]){
    g.beam(0,0,0,0,s*.224,.054,.027,branch);
    g.beam(0,s*.224,.054,0,s*.423,-.05,.021,branch);
    g.beam(0,s*.423,-.05,0,s*.48,-.125,.015,p.trim);
    g.beam(0,s*.48,-.125,0,0,-.128-charge*.13,.0058,IVORY);
  }
}
function staff(g,p,crook,arcane){
  g.beam(0,-.63,0,0,.70,0,.025,arcane?'#72576c':'#886642');
  g.taper(0,-.61,0,.038,.024,.077,p.trim,6);
  if(crook){
    const path=[[0,.66],[.005,.79],[.095,.854],[.19,.804],[.19,.703],[.14,.682]];
    for(let i=1;i<path.length;i++)g.beam(...path[i-1],0,...path[i],0,.029,p.trim);
  }else if(arcane){
    g.taper(0,.76,0,.016,.111,.18,p.trim,4);g.taper(0,.91,0,.111,0,.13,'#f3ab91',4);
  }else g.ball(0,.70,0,.057,.080,.057,p.trim);
}
function shield(g,p){
  const ring=[[-.12,.224],[-.197,.116],[-.171,-.113],[0,-.272],[.171,-.113],[.197,.116],[.12,.224]];
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length; g.tri([...ring[i],.058,...ring[j],.058,0,0,.149],i%2?p.tunic:p.dark);
    g.beam(...ring[i],.058,...ring[j],.058,.017,p.trim);
  }
  g.ball(0,0,.147,.05,.05,.025,p.trim);
}
function wings(g,power){
  for(const s of [-1,1]){
    const a=[s*.12,1.50,-.14],b=[s*.52,1.76+power*.12,-.25],c=[s*.67,1.73+power*.18,-.40];
    g.tri([...a,...b,...c],'#b6d7cd');
    for(let i=0;i<3;i++){
      const q=i*.105;g.tri([...a,s*(.48+q),1.74+power*.13-q,-.26,s*(.65+q),1.59+power*.1-q,-.40-q],'#e0ede1');
    }
  }
}
function arms(g,p,a,s,step,t){
  const R=a.role, armed=!a.peaceful&&(R==='hero'||R==='balak'||R==='antipas'), attack=clamp(a.attack), charge=clamp(a.charge);
  const {gather:wind,strike:swing,trail=0,turn=0,invoke}=gesture(a),reach=wind*.48+swing;
  const cupHand=a.court==='harlot'&&s===1;
  const carryingStaff=!a.peaceful&&['nicolas','balaam','elder','seer'].includes(R)&&s===1;
  const heldBow=!a.peaceful&&R==='hero'&&a.weapon==='bow', hammer=R==='smith'&&s===1;
  let up=step*.42, elbow=-.11-Math.max(0,-step)*.37, spread=s*.105, yaw=0;
  if(armed&&s===1){
    up=-.24+step*.18-wind*.97-charge*.48-reach*.82;
    elbow=-.43-charge*.45+reach*.30;spread=.21+swing*.20;
    yaw=-.22+Math.sin((attack-.3)*Math.PI)*swing*.99;
  }
  if(R==='antipas'&&armed&&s===1){
    up-=wind*.36;
    if(a.combo===3){up-=swing*.31;yaw+=swing*.30}
  }
  if(heldBow){
    up=s<0?-1.12-charge*.13:-.78-charge*.30;
    elbow=s<0?-.064:-.58-charge*.66;spread=s*.25;
  }
  if(carryingStaff){up=-.29+step*.12-reach*.43;elbow=-.73;spread=.16;}
  if(R==='john'){
    up=s===1?-.66:-.32;
    elbow=s===1?-.98:-1.22;spread=s*.17;
  }
  if(R==='radiant'){up=-.22;elbow=-.23+Math.sin(t*1.4+s)*.035;spread=s*.39;}
  if(R==='balaam'&&s<0){up=-.54-reach*.33;elbow=-.58;spread=-.43;}
  if(cupHand){up=-.36-reach*.51;elbow=-.77-wind*.26;spread=.19;}
  if(a.court==='jezebel'||(a.court==='harlot'&&s<0)){
    up-=.24+wind*.43+swing*.69;elbow-=.51+.42*wind;
    spread+=s*(.21+.42*wind+.06*Math.sin(t*2.14+s));
  }
  if(a.opponent){
    const hit=a.reaction,armSide=s*(a.opponent.side||1);
    // The supporting arm braces against a cut. A spell opens both palms,
    // with the casting hand leading and the other following on the release.
    if(armed&&s>0){
      up=-.35+step*.18-wind*(invoke?1.38:.92)-swing*.94+.20*trail;
      elbow=-.48-.61*wind+.31*swing;
      spread=.22+.31*wind+.15*swing;
      yaw=turn*.93;
    }else if(armed){
      up-=.40+.39*wind+.27*swing;
      elbow-=.53-.15*swing;
      spread+=s*(.13+.19*swing);
      yaw=-turn*.42;
    }else{
      up-=wind*(invoke?.68:.29)+swing*(armSide>0?.29:.04)-.26*trail;
      yaw=turn*.69+armSide*(.10*wind-.16*swing);
      elbow+=.46*swing;
      spread+=s*(.18*wind-.14*swing+.06*trail);
    }
    const near=Math.max(0,s*hit.shoulder)+hit.brace*.5;
    up-=hit.weight*.28+hit.drag*.22;
    spread+=s*(hit.weight*.18+hit.drag*.39-near*.16);
    elbow-=hit.weight*.23+near*.38+hit.catch*.2;
    yaw-=hit.tilt*.36;
  }
  if(hammer){up=-.31-.19*Math.sin(t*1.8);elbow=-.85-.09*Math.sin(t*1.8);spread=.23;}
  if(a.peaceful){const r=clamp(a.receive);up=-.15-r*.90;elbow=-.23-r*.58;spread=s*(.14-r*.20);}
  node(g,s*.274,1.535,.012,()=>{
    g.beam(0,0,0,s*.025,-.224,0,.086,p.tunic);
    if(a.court==='jezebel'||a.court==='harlot'){
      bossPiece(g,courtSleeve,a.court==='jezebel'?p.cloak:p.light,0,-.073,.009,1.25,1,1.06);
    }else if(a.court&&R==='balak'){
      bossPiece(g,courtArmor,p.shaded,0,-.028,0,1,.91,1.12,'metal');
      bossPiece(g,courtArmor,p.trim,0,-.069,.013,.93,.64,1,'metal');
    }else if(R==='balak'||R==='nicolas'){
      g.ball(0,-.024,0,.125,.104,.122,R==='balak'?'#9c815f':p.cloak);
      g.taper(0,-.084,0,.114,.115,.027,p.trim,7);
    }
    node(g,s*.025,-.22,0,()=>{
      g.beam(0,0,0,0,-.202,0,.061,R==='smith'||R==='hero'||R==='antipas'?p.skin.base:p.light);
      g.taper(0,-.148,0,.064,.070,.072,R==='balak'?'#a19272':p.shaded,6);
      if(R==='antipas')g.taper(0,-.181,0,.067,.069,.043,p.cloak,7);
      if(a.court||R==='antipas'){
        const gripping=cupHand||armed&&s===1;
        bossPiece(g,courtHand,p.skin.base,0,-.230,.013,1,1,1,'skin');
        const thumb=gripping?-.025:-s*.032;
        node(g,thumb,-.248,.035,()=>bossPiece(g,courtFinger,p.skin.base,0,0,0,.74,.74,.61,'skin'),.28,0,-s*.49);
        bossPiece(g,courtFinger,p.skin.base,s*.017,-.284,gripping?.027:.009,gripping?1:1.39,gripping?.61:.90,1,'skin');
      }else g.ball(0,-.219,.006,.060,.072,.057,p.skin.base);
      node(g,0,-.229,.012,()=>{
        if(armed&&R==='hero'&&s===1&&(a.weapon==='wand'||a.weapon==='scales')){
          node(g,0,0,0,()=>{
            const col=a.evolved?'#ffe59c':p.trim;
            g.beam(0,-.13,0,0,.43,0,.029,'#684e48');
            if(a.weapon==='scales'){
              g.beam(-.32,.36,0,.32,.39,0,.026,col);
              g.taper(0,.49,0,.05,.008,.15,col,4);
              for(const s of [-1,1]){
                g.beam(s*.29,.38,0,s*.29-.09,.16,0,.009,col);
                g.beam(s*.29,.38,0,s*.29+.09,.16,0,.009,col);
                g.taper(s*.29,.14,0,.045,.123,.078,col,7);
              }
            }else{
              const tip=a.evolved?'#adedcd':'#a5bdd6';
              for(const s of [-1,1])g.beam(0,.36,0,s*.084,.51,.016,.022,col);
              g.taper(0,.50,0,.008,.069,.123,tip,5);g.taper(0,.594,0,.069,0,.084,tip,5);
            }
          },.16-up-elbow-(swing*.83));
        }else if(armed&&s===1&&!heldBow){
          node(g,0,0,0,()=>sword(g,p,a.weapon==='greatsword'||R==='balak',a.evolved||R==='antipas'),
            a.opponent?1.05-up-elbow-wind*.97+swing*.51+.21*trail:1.24-up-elbow-swing*1.75,
            0,-.14);
        }else if(heldBow&&s<0){
          node(g,0,0,0,()=>bow(g,p,a.evolved,charge),-up-elbow,0,-.16);
        }else if(carryingStaff){
          node(g,0,0,0,()=>staff(g,p,R==='nicolas',R==='balaam'||R==='seer'),-up-elbow+.08,0,-.1);
        }else if(R==='balak'&&s<0){node(g,.01,-.009,.07,()=>shield(g,p),-up-elbow);}
        else if(cupHand){
          node(g,-.009,-.018,.048,()=>bossPiece(g,courtCup,p.trim,0,.043,0,1,1,1,'metal'),-up-elbow-.28);
        }
        else if(R==='smith'&&s===1){
          node(g,0,0,0,()=>{
            g.beam(0,-.105,0,0,.25,0,.026,'#745239');
            g.box(0,.266,0,.252,.115,.116,'#768187');g.box(-.119,.267,0,.034,.123,.123,'#aab6b6');
          },.26-up-elbow);
        }else if(R==='john'){
          if(s===1){
            // Quill with a split, asymmetric feather.
            g.beam(0,-.064,0,.064,.21,0,.009,'#d6b88d');
            g.tri([.03,.105,0,.051,.201,-.02,.103,.237,0],IVORY);
            g.tri([.03,.105,0,.103,.237,0,.078,.135,.017],'#d3c6a8');
          }else{
            node(g,0,.005,.045,()=>{
              g.box(0,0,0,.215,.026,.254,'#d8bd8b');
              g.beam(-.118,.014,-.13,.118,.014,-.13,.030,IVORY);
              g.beam(-.118,.014,.13,.118,.014,.13,.028,IVORY);
              for(let i=0;i<3;i++)g.box(0,.017,-.071+i*.044,.128-i*.009,.007,.007,'#937852');
            },-.40-up-elbow,0,-.12);
          }
        }
      });
    },elbow);
  },up,yaw,spread);
}
function humanoid(g,a,t){
  const p=a.palette||styles[a.role]||styles.villager, role=a.role;
  const m=clamp(a.move),dash=clamp(a.dash),{gather:wind,strike}=gesture(a);
  const flinch=enemyFlinch(a);
  const impactPitch=a.ally||a.peaceful?-.06*clamp(a.hit):flinch.depth*.36+(flinch.catch||0)*.17;
  const gait=Math.sin(beat(a))*m,sway=Math.sin(t*2.1)*.018;
  const idle=.010*(1+Math.sin(t*2.5));
  const long=['john','radiant','elder','seer','nicolas','balaam'].includes(role);
  const heavy=role==='balak';const caster=role==='seer'||role==='balaam';
  const magnify={nicolas:1.15,balak:1.25,balaam:1.13,elder:.94,smith:1.07,seer:1.04,radiant:1.18,antipas:1.08}[role]||1;
  g.scale(magnify,magnify,magnify);
  if(caster&&role==='seer')g.translate(0,.095+Math.sin(t*2.3)*.044,0);
  const body=a.opponent;
  const bob=idle+gait*gait*.042-dash*.095-(body?.dip||0);
  g.translate(0,bob,0);
  const covered=a.court==='harlot'||a.court==='jezebel';
  for(const side of [-1,1])leg(g,p,side,beat(a),m,bob,heavy,covered);
  node(g,flinch.side*.12,.92-flinch.weight*.036-flinch.sink*.65,flinch.depth*.133+(body?.reach||0),()=>{
    g.translate(0,-.92,0);
    if(a.court==='fallen_angel'){
      for(const side of [-1,1]){
        angelWing(g,side,t,(a.rotationOffset||0)%angelPlumage.length,wind,strike);
        node(g,side*.28,1.03,.116,()=>{
          chainLink(g,0,0,0,.053,.089,'#cda381');
          chainLink(g,0,-.135,0,.038,.080,'#94909d');
        },-.10+gait*.24+strike*.44,0,side*(.06+wind*.22));
      }
    }
    if(a.court)courtAttire(g,p,a.court,t,m+dash*.7+wind*.36+strike*.9);
    else robe(g,p,long,heavy);
    if(role==='antipas'){
      node(g,0,1.46,-.06,()=>bossPiece(g,courtCape,p.cloak,0,-1.46,.06,.87,.93,1),-.04-m*.13,-gait*.07);
    }else if(!a.court&&role!=='smith'){
      cape(g,p,t,m+dash*.6,role==='hero'||role==='villager',-.024*gait);
      if(role==='hero'&&a.wings&&(dash>.035||a.showWings))wings(g,dash);
      g.ball(-.206,1.504,.162,.045,.045,.022,p.trim);
    }else if(role==='smith'){
      g.box(0,1.12,.172,.381,.63,.039,p.cloak);
      g.box(.004,.86,.2,.319,.119,.018,p.shaded);
      g.beam(-.109,1.38,.192,-.183,1.589,.117,.023,'#7b5039');
      g.beam(.109,1.38,.192,.183,1.589,.117,.023,'#7b5039');
    }
    if(role==='hero'||role==='balaam'||role==='radiant'){
      const belt=role==='radiant'?p.trim:role==='hero'?'#8f6544':p.trim;
      g.beam(-.212,1.552,.157,.207,role==='radiant'?1.39:1.124,.170,.044,belt);
      if(role==='hero'){g.box(.207,1.068,.099,.108,.137,.122,'#8b684a');}
    }
    if(role==='antipas'){
      // A broad unbleached sash and the bronze scroll case read from the field camera.
      bossPiece(g,antipasSash,p.cloak,0,0,0,1,1,1,'satin');
      bossPiece(g,antipasSashEdge,p.shaded);
      bossPiece(g,courtArmor,p.cloak,-.228,1.604,.028,.92,.74,1.07);
      bossPiece(g,courtJewel,p.trim,-.153,1.545,.193,.87,.89,.73,'metal');
      bossPiece(g,courtJewel,'#467878',-.153,1.545,.215,.55,.56,.39,'metal');
      node(g,.257,1.027,-.047,()=>{
        bossPiece(g,antipasScroll,'#885b49',0,0,0,1,1,1,'leather');
        for(const side of [-1,1])bossPiece(g,antipasScrollBand,p.trim,0,side*.125,0,1,1,1,'metal');
      },-.27,0,.18);
    }
    if(role==='balak'&&!a.court){
      g.ball(0,1.395,.012,.319,.176,.207,'#907757');
      kite(g,0,1.40,.225,.102,.15,p.trim);
    }
    if(role==='balaam'||role==='nicolas'){
      g.box(0,1.345,.189,.104,.342,.025,p.tunic);
      kite(g,0,1.373,.211,.052,.067,p.trim);
    }
    node(g,0,1.66,0,()=>{
      g.translate(0,-1.66,0);
      if(a.court||role==='antipas')courtHead(g,p,a,t);
      else if(role==='seer')hood(g,p);else head(g,p,a,t);
      if((role==='nicolas'||role==='balak')&&!a.court)crown(g,p,role);
      if(role==='radiant')halo(g,t);
      if((role==='elder'||role==='villager')&&!a.court){
        g.taper(0,2.04,-.02,.203,.176,.094,p.cloak,9);
        g.tri([-.132,2.04,-.115,-.197,1.91,-.078,-.158,1.68,-.146],p.cloak);
      }
      if(role==='balaam'){
        g.taper(0,2.055,-.02,.209,.162,.10,p.cloak,8);
        kite(g,0,2.043,.193,.036,.058,p.trim);
      }
    },(role==='john'?.105:0)+(flinch.neckDepth??flinch.depth)*.17+.19*(flinch.catch||0)+.12*wind-.10*strike,
      Math.sin(t*1.18)*.062*(1-m)-(flinch.neckSide??flinch.side)*.22-(flinch.twist||0)*.51+
      (body?-body.turn*.46:.19*strike)-gait*.085);
    arms(g,p,a,-1,gait,t);arms(g,p,a,1,-gait,t);
  },m*.080+dash*.29+impactPitch-.128*wind+.17*strike+(body?.sag||0)*.32,
    gait*.11+(body?body.turn:wind*.18-strike*.36)-flinch.side*.19+(flinch.twist||0),
    sway*(1-m)+gait*.04+wind*.047-flinch.side*.34);
}
function antipas(g,a,t){
  if(a.ally&&a.hp>0){
    // Open chevrons give his boots their own profile without a filled danger area.
    for(const side of [-1,1]){
      const x=.51*side,tip=.64*side,y=.117;
      g.tri([[x,y,-.23],[tip,y,0],[x,y,.23]],'#d7c484');
      g.tri([[x,y+.003,-.14],[tip,y+.003,0],[x,y+.003,.14]],'#f4deb1');
    }
  }
  humanoid(g,a,t);
}

// Smooth, authored sections used by the ceremonial garments and ornaments.
// Closed and open surfaces share the same sampled ring frames.
function bossLoft(rows,sides=16,contour){
  const positions=[],indices=[];
  for(const [ring,[y,rx,rz,z=0,x=0]] of rows.entries())for(const [dx,dz] of circle(sides)){
    const p=[x+dx*rx,y,z+dz*rz];
    positions.push(...(contour?contour(p,dx,dz,ring):p));
  }
  for(let row=0;row<rows.length-1;row++)for(let i=0;i<sides;i++){
    const a=row*sides+i,b=row*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const normals=new Float32Array(positions.length);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
    const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
    for(const v of [a,b,c]){
      normals[v]+=uy*vz-uz*vy;
      normals[v+1]+=uz*vx-ux*vz;
      normals[v+2]+=ux*vy-uy*vx;
    }
  }
  for(let i=0;i<normals.length;i+=3){
    const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
    normals[i]/=length;normals[i+1]/=length;normals[i+2]/=length;
  }
  return {positions:Float32Array.from(positions),normals,indices:Uint16Array.from(indices)};
}
function bossPiece(g,mesh,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,material='cloth'){
  g.push();g.translate(x,y,z);g.scale(sx,sy,sz);
  g.mesh(mesh.positions,mesh.normals,mesh.indices,color,material);
  g.pop();
}

const courtNeck=bossLoft([[-.046,.093,.075],[.02,.074,.068],[.15,.064,.059],[.17,.050,.051]],12);
const courtJewel=bossLoft([[-.066,.003,.005],[-.04,.026,.020],[0,.043,.025],[.041,.025,.018],[.064,.003,.004]],10);
const courtSleeve=bossLoft([[-.16,.112,.103],[-.135,.133,.114],[-.076,.103,.100],[.019,.099,.096],[.093,.058,.053]],14,
  (p,x,z,row)=>[p[0],p[1]+.032*x*Math.cos(row*.63),p[2]+.008*z*Math.cos(x*9+row*.79)]);
const courtArmor=bossLoft([[-.102,.085,.079],[-.070,.115,.119],[-.027,.148,.131],[.027,.141,.143],[.073,.091,.104],[.089,.024,.027]],12);
const courtCup=bossLoft([[-.10,.042,.042],[-.083,.045,.045],[-.066,.023,.023],[-.039,.018,.018],[.003,.048,.048],
  [.060,.056,.056],[.076,.057,.057],[.077,.049,.049],[.054,.049,.049],[.016,.044,.044],[-.008,.01,.01]],16);
const courtHand=bossLoft([[-.069,.020,.014,.003],[-.041,.039,.027,.005],[-.008,.043,.033],[.016,.033,.028],[.035,.027,.022]],12);
const courtFinger=bossLoft([[-.033,.009,.009,.006],[-.019,.020,.015,.005],[.009,.021,.015],[.029,.014,.012]],8);
const courtHair=bossLoft([[-.474,.004,.007,-.034,.037],[-.416,.036,.025,-.041,.028],[-.302,.051,.037,-.031,.012],
  [-.173,.043,.051,-.014,-.014],[-.04,.054,.053], [.062,.028,.030,.003,.019],[.081,.005,.005,.017,.026]],12);
const antipasBeard=bossLoft([[-.108,.007,.006,.147],[-.076,.055,.019,.148],[-.009,.083,.047,.147],
  [.047,.077,.041,.140],[.071,.043,.018,.154]],14,
  (p,x,z,row)=>[p[0],p[1]+.012*x*x*row,p[2]+.006*Math.cos(x*14)*z]);
const antipasSash=bossLoft([[1.106,.011,.018,.211,.161],[1.171,.058,.030,.229,.122],[1.314,.087,.031,.244,.004],
  [1.477,.096,.032,.219,-.118],[1.559,.088,.041,.172,-.171],[1.611,.060,.045,.077,-.213],[1.628,.048,.029,-.010,-.212]],14,
  (p,x,z,row)=>[p[0],p[1]+.056*x,p[2]+.005*Math.sin(x*6+row)*z]);
const antipasSashEdge=bossLoft([[1.122,.008,.009,.218,.171],[1.179,.013,.011,.244,.159],[1.318,.014,.012,.257,.064],
  [1.479,.012,.010,.239,-.047],[1.574,.013,.010,.181,-.104],[1.634,.010,.010,.075,-.170]],8);
const antipasScroll=bossLoft([[-.143,.069,.069],[-.116,.072,.072],[.116,.071,.071],[.144,.071,.071]],12);
const antipasScrollBand=bossLoft([[-.016,.071,.071],[-.009,.077,.077],[.012,.077,.077],[.017,.073,.073]],12);

const dressRows=[[.12,.45,.266],[.17,.439,.255],[.43,.374,.218],[.63,.314,.191],
  [.79,.245,.170],[.94,.199,.148],[1.09,.207,.151]];
function dressPleat(p,x,z,row){
  const pleat=(.016+.012*(1-row/(dressRows.length-1)))*Math.sin(Math.atan2(x,z)*7+row*.41);
  return [p[0]+x*pleat,p[1]+.028*x*(1-row/(dressRows.length-1)),p[2]+z*pleat];
}
const courtDress=bossLoft(dressRows,21,dressPleat);
const courtDressHem=bossLoft([[.141,.446,.266],[.192,.432,.256]],21,
  (p,x,z,r)=>dressPleat(p,x,z,r+1));
const courtBodice=bossLoft([[1.03,.200,.158],[1.19,.206,.164],[1.34,.237,.184,.010],[1.48,.235,.188],
  [1.56,.218,.139],[1.613,.135,.104],[1.633,.104,.085]],16);
const courtBelt=bossLoft([[1.002,.199,.158],[1.052,.207,.163],[1.104,.211,.166]],16);
const royalCuirass=bossLoft([[.88,.200,.140],[1.02,.231,.173],[1.17,.258,.194],[1.38,.309,.216],
  [1.52,.308,.197,-.016],[1.60,.244,.154,-.022],[1.635,.111,.087]],16);
const royalSkirt=bossLoft([[.411,.313,.223],[.455,.321,.243],[.72,.27,.200],[.98,.22,.158],[1.12,.216,.157]],16,
  (p,x,z,row)=>[p[0]+.010*x*Math.sin(z*11),p[1]+.043*x*(1-row/4),p[2]+.026*z*Math.cos(x*14)]);
const courtCape=bossLoft([[.24,.385,.038,-.247,.033],[.33,.366,.055,-.270,.05],
  [.78,.350,.098,-.217,.041],[1.18,.305,.115,-.150,.018],[1.48,.28,.121,-.074],[1.61,.262,.079,-.033]],16,
  (p,x,z,row)=>[p[0],p[1]+.07*x*(1-row/5),p[2]+.025*Math.cos(x*15+row*.5)*z]);
const courtCollar=bossLoft([[1.029,.096,.081],[1.057,.100,.091],[1.105,.105,.095],[1.119,.108,.098]],14,
  (p,x,z)=>[p[0],p[1]+.026*Math.abs(x)-.030*z,p[2]]);
const courtFillet=bossLoft([[.367,.165,.145,-.012],[.386,.171,.151,-.008],[.409,.165,.137,-.015]],18,
  (p,x,z)=>[p[0],p[1]+.021*x*x,p[2]]);

function courtAttire(g,p,role,t,m){
  const woman=role==='jezebel'||role==='harlot';
  // The cape reads behind the shoulders and never covers the weapon hand.
  node(g,0,1.46,-.06,()=>bossPiece(g,courtCape,p.cloak,0,-1.46,.06,woman?.90:1,1,1,'satin'),
    .04+m*.14+.027*Math.sin(t*2.6),.044*Math.sin(t*2.6),.032*Math.sin(t*2.1));
  if(woman){
    node(g,0,1.03,0,()=>{
      g.translate(0,-1.03,0);
      bossPiece(g,courtDress,p.tunic,0,0,0,role==='harlot'?1.13:1,1,1,'satin');
      bossPiece(g,courtDressHem,p.trim,0,0,0,role==='harlot'?1.13:1,1,1,'metal');
    },.055*m,.087*Math.sin(t*2.08),.026*Math.sin(t*2.26));
    bossPiece(g,courtBodice,p.dark);
    bossPiece(g,courtBelt,p.shaded);
    for(const s of [-1,1]){
      node(g,s*.20,1.54,.057,()=>bossPiece(g,courtArmor,role==='jezebel'?p.cloak:p.light,0,0,0,1.06,.56,.88),
        .14,0,-s*.28);
      g.beam(s*.069,1.12,.169,s*.151,1.48,.172,.012,p.trim);
    }
    bossPiece(g,courtJewel,role==='jezebel'?'#69b3b0':'#e2aa7f',0,1.382,.204,.92,1.27,.53,'metal');
  }else{
    bossPiece(g,royalSkirt,p.dark,0,0,0,role==='fallen_angel'?.88:1,1,1);
    bossPiece(g,royalCuirass,p.tunic,0,0,0,1,1,1,'metal');
    bossPiece(g,courtBelt,p.shaded,0,-.085,0,1.13,.98,1.12,'leather');
    if(role==='fallen_angel'){
      for(const s of [-1,1])g.beam(s*.20,1.50,.144,s*.066,1.21,.212,.020,p.light);
    }else{
      g.beam(-.214,1.551,.148,.144,1.137,.211,role==='ten_kings'?.037:.060,p.cloak);
      for(const s of [-1,1])g.beam(s*.187,1.47,.174,s*.080,1.22,.206,.012,p.trim);
      if(role==='eighth_king')for(const s of [-1,1]){
        node(g,s*.239,1.562,-.048,()=>bossPiece(g,crownLeaf,p.trim,0,0,0,s*1.39,1.39,1.05,'metal'),
          -.41,0,-s*.35);
      }
    }
    bossPiece(g,courtJewel,p.trim,0,1.32,.215,1.72,1.48,.66,'metal');
  }
}

function courtHead(g,p,a,t){
  const role=a.court||a.role,woman=role==='jezebel'||role==='harlot',antipas=role==='antipas';
  bossPiece(g,courtNeck,workshopSkin(a,role)||p.skin.base,0,1.628,.01,woman?.84:1,1,1,'skin');
  node(g,0,1.599,.015,()=>{
    g.scale(woman?1.04:1.07,antipas?1.08:1,woman?1.02:1.08);
    if(!drawWorkshopHead(g,a,{role,hide:hideNeck,blink:workshopBlink(t,expressionPose(a.expression).eyes)}))
      courtFallbackFace(g,p,role,t,woman,antipas);
    if(woman&&!antipas){
      for(const s of [-1,1])bossPiece(g,courtJewel,p.trim,s*.168,.215,.024,.34,.68,.5,'metal');
      bossPiece(g,courtFillet,p.trim,0,0,0,1.03,1,1.02,'metal');
      bossPiece(g,courtJewel,role==='jezebel'?'#58a3aa':'#b25c60',0,.389,.157,.52,.64,.41,'metal');
    }
  });
  if(woman)bossPiece(g,courtCollar,p.trim,0,.533,.012,1,1,1,'metal');
  if(role==='harlot'||role==='eighth_king'||role==='ten_kings')diadem(g,p,role);
}
function courtFallbackFace(g,p,role,t,woman,antipas){
  const face=pilgrimHeads[woman?'female':'male'];
  const skin=role==='fallen_angel'?'#bda394':p.skin.light;
  const hair=antipas?'#8f817c':p.hair;
  bossPiece(g,face.head,skin,0,0,0,1,1,1,'skin');
  bossPiece(g,woman?pilgrimTiedHair:pilgrimHair,hair,0,0,0,1,1,1,'hair');
  if(woman)bossPiece(g,scholarFringe,p.hair,0,0,-.018,.94,.99,.92,'hair');
  if(antipas)bossPiece(g,antipasBeard,'#a1998e',0,.173,0,1,1,1,'hair');
  if(role==='eighth_king'||role==='ten_kings')bossPiece(g,antipasBeard,p.hair,0,.172,0,.90,.74,1,'hair');
  if(woman||role==='fallen_angel')for(const s of [-1,1]){
    node(g,s*.164,.345,-.023,()=>bossPiece(g,courtHair,hair,0,0,0,.90,role==='harlot'?1.20:.96,1,'hair'),
      .12+.05*Math.sin(t*2+s),s*.35,s*.10);
  }
  const drawFace=()=>{
    const paint=(mesh,color)=>bossPiece(g,mesh,color,0,0,0,1,1,1,'faceDetail');
    if(Math.sin(t*1.57+1.9)>.9996)paint(face.closedLid,'#49363a');
    else{
      paint(face.sclera,'#dccbb6');paint(face.iris,role==='jezebel'?'#418079':'#715047');
      paint(face.pupil,'#29262b');paint(face.lid,'#463239');
    }
    paint(face.brow,antipas?'#67524d':p.hair);
    paint(face.mouth,woman?'#915956':'#7e5049');
  };
  if(g.unink)g.unink(drawFace);else drawFace();
}
// Splintered growths keep the empowered silhouette visible during a charge.
function wrathGrowth(g,a,t){
  const form=a.visualRole||a.role,hound=form==='shade',wisp=form==='wisp';
  const shoulder=wisp?.49+.09*Math.sin(t*7+offset(a)):hound?.63:1.48;
  const spread=wisp?.13:hound?.17:.29;
  const length=wisp?.24:hound?.34:.46;
  // Keep the paired shards on the shoulders during the sideways snap.
  const h=enemyFlinch(a),dx=wisp?lanternShift:hound?.176:.32,dz=wisp?lanternShift:hound?.156:.28;
  const lift=wisp?lanternLift(h):-.055*h.weight-(hound?.76:1.20)*h.sink;
  for(const side of [-1,1]){
    node(g,side*spread+h.side*dx,shoulder+lift,-.12+h.depth*dz,()=>{
      bossPiece(g,sinShard,'#663947',0,-.04,0,.89,length*2.33,1,'leather');
      bossPiece(g,sinShard,a.windup?'#eabc81':'#bf6e65',side*.015,length*.20,.013,.52,length*1.97,.59,'metal');
    },-.6,0,-side*.54);
  }
}
const fieldOutfits={
  demetrius:{base:'warden',cloth:'#677875',gold:'#d0cabc'},
  elymas:{base:'seer',weapon:'wand',cloth:'#61597b',gold:'#b9b4da'},
  cinder_keeper:{base:'seer',weapon:'wand',cloth:'#865b4c',gold:'#eeb159'},
  chain_hound:{base:'shade',cloth:'#48596c',gold:'#c2b393'},
  opening_archer:{base:'seer',weapon:'bow',cloth:'#865b4c',gold:'#eeb159'},
  spring_archer:{base:'seer',weapon:'bow',cloth:'#547f6d',gold:'#d4d98d'},
  furnace_keeper:{base:'warden',cloth:'#865449',gold:'#e6a275'},
  bell_keeper:{base:'seer',weapon:'sword',cloth:'#706d49',gold:'#d4b980'},
  gate_lancer:{base:'warden',cloth:'#495d80',gold:'#c0d1e9'},
  steam_oracle:{base:'seer',weapon:'wand',cloth:'#5a819a',gold:'#c2e8df'},
  mirror_echo:{base:'seer',weapon:'scales',cloth:'#707caa',gold:'#cddfff'},
  gilded_guard:{base:'warden',cloth:'#8d6554',gold:'#edc66d'},
  abyss_lantern:{base:'wisp',cloth:'#544a87',gold:'#dbc7fc'},
  // Mid-boss guardians: their own cloth, trim and weapon over the shared bodies.
  mb_false_apostle:{base:'seer',weapon:'sword',cloth:'#8a6a3e',gold:'#f1d08a'},
  mb_lamp_keeper:{base:'warden',cloth:'#7d4e36',gold:'#f0b56f'},
  mb_ten_day_jailer:{base:'warden',cloth:'#3f5566',gold:'#b7cbd6'},
  mb_slanderer:{base:'seer',weapon:'scales',cloth:'#5c4c78',gold:'#cdb9ef'},
  mb_throne_guard:{base:'warden',cloth:'#45603f',gold:'#c4d79a'},
  mb_idol_priest:{base:'seer',weapon:'wand',cloth:'#7b4a33',gold:'#efa86b'},
  mb_deep_things:{base:'wisp',cloth:'#3e2f63',gold:'#b598f0'},
  mb_jezebel_disciple:{base:'seer',weapon:'wand',cloth:'#7a3d44',gold:'#f0a39a'},
  mb_hollow_name:{base:'seer',weapon:'sword',cloth:'#4a3a58',gold:'#e3cfa2'},
  mb_soiled_garment:{base:'shade',cloth:'#5d5a49',gold:'#b6b08a'},
  mb_door_shutter:{base:'shade',cloth:'#6f5f3a',gold:'#efd99a'},
  mb_hour_of_trial:{base:'wisp',cloth:'#6c6338',gold:'#f3e7a8'},
  mb_self_rich:{base:'seer',weapon:'scales',cloth:'#7d6127',gold:'#ffd977'},
  mb_lukewarm:{base:'seer',weapon:'wand',cloth:'#3f7175',gold:'#bfe9e6'},
  mb_double_mind:{base:'seer',weapon:'scales',cloth:'#5d6292',gold:'#d6dcff'},
  mb_merchant:{base:'warden',cloth:'#8d6554',gold:'#edc66d'},
  mb_locust:{base:'shade',cloth:'#4a3d70',gold:'#d6c2ff'}
};
function wispSurface(profile,contour){
  const sections=12,points=[],indices=[];
  for(const ring of profile)for(let i=0;i<sections;i++){
    points.push(contour(ring,i*TAU/sections));
  }
  const normals=points.map((p,k)=>{
    const i=k%sections, row=k-i, last=points.length-sections;
    const before=points[row+(i+sections-1)%sections], after=points[row+(i+1)%sections];
    const low=points[Math.max(0,row-sections)+i], high=points[Math.min(last,row+sections)+i];
    const [u,v,w]=after.map((n,j)=>n-before[j]),[x,y,z]=high.map((n,j)=>n-low[j]);
    return [v*z-w*y,w*x-u*z,u*y-v*x];
  });
  for(let k=0;k<points.length-sections;k++){
    const next=k%sections===sections-1?k-sections+1:k+1;
    indices.push(k,next,k+sections,next,next+sections,k+sections);
  }
  return {positions:Float32Array.from(points.flat()),normals:Float32Array.from(normals.flat()),
    indices:Uint16Array.from(indices)};
}
function castShape(profile){
  return wispSurface(profile,([y,r,depth=1],angle)=>[r*Math.sin(angle),y,r*depth*Math.cos(angle)]);
}
function shaped(g,shape,color,material){
  g.mesh(shape.positions,shape.normals,shape.indices,color,material);
}
const wispCup=wispSurface([
  [-.24,.008],[-.23,.044],[-.18,.071],[-.15,.110],[-.11,.155],[-.061,.183],
  [-.028,.188],[-.012,.173],[-.027,.145],[-.063,.130],[-.086,.089],[-.087,.009]
],([y,r],turn)=>{
  const flute=r*(1+.047*Math.cos(6*turn));
  return [flute*Math.sin(turn),y,flute*Math.cos(turn)*.89];
});
const wispFin=wispSurface([
  [.047,-.068,.061,.018,.016],[.110,-.059,.044,.056,.027],[.192,-.024,.027,.093,.033],
  [.286,.022,-.006,.105,.033],[.379,.087,-.054,.089,.023],[.462,.163,-.102,.065,.015],
  [.519,.231,-.126,.035,.012],[.553,.291,-.129,.004,.004]
],([x,y,z,width,depth],turn)=>[x,y-width*Math.sin(turn),z+depth*Math.cos(turn)]);
const wispFlame=wispSurface([
  [-.043,.012,.010],[-.031,.068,.058],[.010,.097,.084],[.067,.113,.093],
  [.128,.091,.077],[.175,.054,.056],[.214,.029,.032],[.256,.003,.004]
],([y,width,depth],turn)=>{
  const tip=Math.max(0,y/.256);
  return [width*Math.sin(turn)+.058*tip**2,y,depth*Math.cos(turn)-.055*tip**2];
});
const lampCrown=castShape([[0,.221],[.021,.237],[.066,.192],[.112,.115],[.153,.049],[.179,.011]]);
const lanternBezel=castShape([[-.021,.105],[-.013,.133],[.008,.135],[.021,.122],[.012,.097],[-.008,.096]]);
const lampFrame=bossLoft([[-.189,.024,.024],[-.102,.099,.099],[-.012,.115,.115],
  [.064,.090,.090],[.134,.062,.062],[.174,.016,.016]],8);
const hangingLamp=castShape([[-.20,.001],[-.16,.072],[-.11,.125],[-.07,.154],[-.038,.157],[-.016,.13],[-.028,.106],[-.073,.087],[-.098,.001]]);
const watchBell=castShape([[-.19,.161],[-.152,.168],[-.13,.132],[-.055,.107],[.035,.091],[.099,.072],[.124,.038],[.139,.016]]);
const furnaceMaul=castShape([[-.32,.06,.71],[-.29,.195,.69],[-.23,.22,.67],[-.15,.177,.68],[.13,.177,.68],[.23,.22,.67],[.29,.195,.69],[.32,.06,.71]]);
const oracleBottle=castShape([[-.14,.007],[-.12,.116],[-.073,.158],[.061,.162],[.123,.121],[.164,.062],[.223,.056],[.234,.072],[.251,.07],[.262,.011]]);
const wispColors={
  ephesus:['#4d736b','#c29868','#719f98','#d9ead1'],
  smyrna:['#3f6476','#b8aba0','#72abc0','#d5eced'],
  pergamum:['#614653','#ca9d71','#b58ca1','#e9cfbe'],
  thyatira:['#704d5b','#bf9077','#ba7996','#f4dccc'],
  sardis:['#4f6a61','#a3a382','#85a38d','#deebcc'],
  philadelphia:['#555775','#aa9386','#94a4bf','#e2e8ed'],
  laodicea:['#535475','#c39175','#8ea8bb','#e0e9e1'],
  inner:['#465d83','#b7bad5','#799ac9','#d6eeff'],
  babylon:['#674650','#d4a170','#be7490','#f9d1af'],
  spirit:['#4c497e','#c5adce','#9473c6','#e7d9ff']
};
// Profile variations also read when the lanterns have the same combat tint.
const wispProfiles={
  ephesus:[1.10,.91,.88], smyrna:[.84,1.22,.65], pergamum:[.97,1.17,.95],
  thyatira:[1.12,.86,1.02], sardis:[.96,.94,.64], philadelphia:[.86,1.22,1.03],
  laodicea:[1.09,.96,.77], inner:[.87,1.17,1.02], babylon:[1.08,1.05,.88], spirit:[.93,1.19,1.08]
};

function lanternWisp(g,a,t,variant){
  const abyss=!!variant,phase=t*(abyss?5:7)+offset(a),{gather:wind,strike}=gesture(a);
  const flinch=enemyFlinch(a), fall=clamp(a.fall);
  const bob=(abyss?.60:.43)+(abyss?.041:.068)*Math.sin(phase)+lanternLift(flinch)-fall*.16+.10*wind-.038*strike-.14*(a.opponent?.buckle||0);
  const drag=flinch.drag||0;
  const district=abyss?'spirit':a.church;
  const [metal,edge,light,heart]=wispColors[district]||wispColors.ephesus;
  const [breadth,height,fin]=wispProfiles[district]||wispProfiles.ephesus;
  const patina=a.tint||variant?.cloth||metal,copper=variant?.gold||edge;
  const core=wind>.05?'#ffe3ad':heart,mist=wind>.05?'#c78160':light;
  const flare=.93+.073*Math.sin(phase*1.17)+.42*strike-.14*(a.opponent?.trail||0),ember=1-flinch.weight*.47-fall*.42+drag*.29;
  node(g,flinch.side*lanternShift+.041*Math.sin(phase*.68),bob,flinch.depth*lanternShift-.107*wind+.24*strike+.17*(a.opponent?.rush||0),()=>{
    g.scale(breadth*(abyss?1.24:1.02),height*(abyss?1.17:1.06),abyss?1.15:1.02);
    shaped(g,wispCup,patina,'metal');
    bossPiece(g,lanternBezel,copper,0,-.044,0,1.65,1.2,1.50,'metal');
    g.taper(0,-.155,0,.105,.100,.022,copper,14);
    node(g,0,.251+wind*.07,0,()=>shaped(g,lampCrown,patina,'metal'));
    g.taper(0,.26+wind*.07,0,.222,.220,.022,copper,18);
    for(let i=0;i<3;i++){
      const angle=.98+i*TAU/3;
      const x=Math.sin(angle),z=Math.cos(angle);
      node(g,x*.205,.105,z*.205,()=>{
        bossPiece(g,lampFrame,patina,0,0,0,.30,1+wind*.17,.40,'metal');
        if(abyss)bossPiece(g,courtJewel,copper,0,.007,.051,.43,.69,.38,'metal');
      },.10,angle,.10);
    }
    // The cage takes the hit first. The flame trails it, then catches up.
    const lagX=((flinch.neckSide??flinch.side)-flinch.side)*.098;
    const lagZ=((flinch.neckDepth??flinch.depth)-flinch.depth)*.098;
    node(g,lagX,.023+wind*.043,.008+lagZ,()=>{
      g.scale(flare,(.97+wind*.42)*ember,flare);
      shaped(g,wispFlame,mist,'faceDetail');
    },0,phase*.17,.10*Math.sin(phase));
    // The warmer lobe stays visible through the front of the cage while the
    // outer flame turns. It sits above the cup and clear of the brass roof.
    node(g,-.012+lagX,.025+wind*.038,.073+lagZ,()=>bossPiece(g,wispFlame,core,0,0,0,.54,(.76+wind*.14)*ember,.46,'faceDetail'),
      .08,.13,.14*Math.sin(phase));
    for(const side of [-1,1]){
      node(g,side*.025,-.014,-.015,()=>{
        g.scale(side,1,1);
        g.scale(fin*(abyss?1.09:.82),fin*(abyss?1.09:.86),1);
        shaped(g,wispFin,patina,'metal');
        g.beam(.143,-.013,.069,.306,.068,.043,.015,copper);
        g.beam(.306,.068,.043,.450,.197,-.070,.010,copper);
      },-.06+wind*.17-drag*.41,-side*(.12+wind*.23+.42*drag),
        side*(.23+.14*Math.sin(phase-.7)+wind*.31-strike*.32+flinch.weight*.25-.58*drag)+.42*(flinch.shoulder||0));
    }
  },.048*Math.sin(t*2.7)+flinch.depth*.49-.25*wind+.28*strike,
    .10*Math.sin(phase*.52)+flinch.rattle*.22+(a.opponent?.turn||0)*.68+(flinch.twist||0),
    .06*Math.sin(phase*.60)-flinch.side*.58+flinch.rattle*.20+fall*.43);
}

function fieldQuiver(g,green,trim){
  node(g,.30,1.31,-.32,()=>{
    bossPiece(g,oracleBottle,green?'#536656':'#70453e',0,0,0,.62,1.62,.46,'leather');
    g.taper(0,.372,0,.062,.062,.026,trim,12);
    for(const [i,x] of [-.052,.012,.050].entries()){
      g.beam(x,.24,0,x*1.40,.468+i*.031,0,.008,'#b9a27b');
      const tip=.446+i*.031;
      g.tri([x*1.4,tip-.027,0,x*1.4,tip,.045,x*1.4,tip+.039,0],green?'#d4d8a0':'#c48864');
    }
  },-.24,.20,-.33);
}
function fieldEnemy(g,a,t,outfit){
  const {base,weapon,cloth,gold}=outfit;
  const tint=a.tint||cloth,breath=.017*Math.sin(t*2.6+offset(a)),{gather:wind,strike}=gesture(a);
  if(base==='wisp'){
    lanternWisp(g,a,t,outfit);
    return;
  }
  // Equipment belongs to an actual socket, so the quiver, greaves, club
  // and shield stay attached while the model recoils, turns or crouches.
  const costume={...a,role:base,fieldRole:a.role,weapon:weapon||a.weapon,tint,
    equipment:(joint,tilt=0)=>fieldEquipment(g,a,joint,gold,t,wind,strike,breath,tilt)};
  if(base==='warden')drawStoneGuard(g,costume,t);
  else if(base==='shade')drawSpectralHound(g,costume,t);
  else drawAdventurer(g,costume,t);
}
function fieldEquipment(g,a,joint,gold,t,wind,strike,breath,tilt){
  const trail=a.opponent?.trail||0;
  const hand=joint===1,free=joint===-1,back=joint==='back';
  const y=1.13+breath;
  switch(a.role){
    case 'demetrius':
      if(!hand)return;
      node(g,0,.26,.02,()=>{
        g.beam(0,-.39,0,0,.09,0,.049,'#6b523f');
        node(g,0,.072,0,()=>{
          bossPiece(g,furnaceMaul,'#a6b5b6',0,0,0,.68,.77,.68,'metal');
          for(const end of [-1,1])bossPiece(g,lanternBezel,gold,0,end*.203,0,.92,.68,.57,'metal');
        },0,0,Math.PI*.5);
        g.taper(0,-.36,0,.048,.048,.042,gold,12);
      },.16-wind*.65+strike*1.17+.34*trail-tilt,0,.13);
      break;
    case 'elymas':
      if(!free)return;
      // A suspended bronze seal distinguishes his curse from the wand's glow.
      node(g,0,.11,.16,()=>{
        bossPiece(g,lanternBezel,gold,0,0,0,1.12,1,1.12,'metal');
        bossPiece(g,courtJewel,'#77658e',0,.006,.016,1.65,1.42,.91,'metal');
        for(const s of [-1,1])kite(g,s*.045,.001,.047,.022,.040,'#baaddb');
      },1.23-.17*wind-tilt,t*.48,-.13);
      break;
    case 'cinder_keeper':
      if(!free)return;
      node(g,-.15,-.36,.08,()=>{
        g.beam(.15,.36,-.08,0,.14,0,.026,gold);
        g.beam(0,.14,0,-.12,-.03,-.064,.018,gold);
        g.beam(0,.14,0,.12,-.03,.064,.018,gold);
        shaped(g,hangingLamp,'#795347','metal');
        g.taper(0,-.035,0,.158,.158,.023,gold,16);
        bossPiece(g,lampCrown,'#957064',0,.081,0,.60,.54,.60,'metal');
        node(g,0,-.028,0,()=>{g.scale(.68,.81+wind*.25,.68);shaped(g,wispFlame,'#feb066','faceDetail')});
      },.14+breath-tilt-.19*strike+.25*trail,0,-.10-wind*.18);
      break;
    case 'chain_hound':
      if(joint!=='collar')return;
      ringMesh(g,[[.59,.23,.198,0,.29],[.666,.268,.23,0,.30],[.716,.22,.19,0,.33]],gold,8);
      for(let i=0;i<4;i++)chainLink(g,-.245-i*.034,.63-i*.108,.28-i*.127,.035,.058,gold);
      bossPiece(g,courtJewel,'#667788',0,.634,.532,1.55,1.07,.87,'metal');
      break;
    case 'opening_archer':
      if(!back)return;
      fieldQuiver(g,false,gold);
      break;
    case 'spring_archer':
      if(!back)return;
      fieldQuiver(g,true,gold);
      break;
    case 'furnace_keeper':
      if(!hand)return;
      node(g,0,0,0,()=>{
        g.translate(.063,.66,-.043);
        g.beam(-.11,-1.04,.08,0,0,0,.066,'#61473d');
        node(g,0,0,0,()=>{
          shaped(g,furnaceMaul,'#70565a','metal');
          for(const end of [-1,1])g.taper(0,end*.261,0,.205,.205,.023,gold,12);
          bossPiece(g,courtJewel,'#bd6e53',0,0,.126,1.17,2.10,.84,'metal');
        },0,0,Math.PI*.5);
      },.22-.84*wind+1.15*strike+.30*trail-tilt,0,-.13);
      break;
    case 'bell_keeper':
      if(!free)return;
      node(g,-.18,.03,.05,()=>{
        g.beam(.18,-.03,-.05,.06,.22,0,.031,'#6b4d3e');
        g.beam(.06,.22,0,0,.123,0,.022,gold);
        shaped(g,watchBell,'#a77b4e','metal');
        g.taper(0,-.158,0,.167,.168,.025,gold,18);
        bossPiece(g,lanternBezel,'#cfac73',0,-.086,0,1.08,.56,1.08,'metal');
        g.beam(0,-.08,0,-.025,-.205,.035,.025,'#654b46');
        g.ball(-.025,-.211,.035,.039,.040,.042,'#c39c67');
      },.10*Math.sin(t*5)-tilt-.24*strike+.39*trail,0,-.18-wind*.20);
      break;
    case 'gate_lancer':
      if(hand)node(g,0,0,0,()=>{
        g.beam(0,-.61,0,0,.74,0,.051,'#715940');
        g.taper(0,.762,0,.052,.052,.124,'#897154',8);
        bossPiece(g,crownLeaf,gold,0,.86,0,2.62,1.57,.72,'metal');
      },.44+.25*wind+1.04*Math.max(strike,a.dash)-tilt,0,-.10);
      if(free)node(g,0,0,.145,()=>{
        node(g,0,0,0,()=>g.taper(0,0,0,.29,.35,.12,'#536783',6),Math.PI/2);
        g.beam(0,-.24,.07,0,.22,.07,.049,gold);
        g.beam(-.20,.038,.07,.22,.038,.07,.034,'#d2a874');
      },-tilt);
      break;
    case 'steam_oracle':
      if(!back)return;
      for(const s of [-1,1]){
        node(g,s*.30,1.10,-.285,()=>{
          shaped(g,oracleBottle,'#568383','metal');
          g.taper(0,.221,0,.068,.068,.032,gold,16);
          bossPiece(g,lanternBezel,gold,0,-.033,0,1.11,.63,1.11,'metal');
          node(g,0,.248,-.018,()=>{g.scale(.4,.55+wind*.2,.49);shaped(g,wispFlame,'#9bc9bd','faceDetail')});
        },-.26,0,-s*.24);
      }
      break;
    case 'mirror_echo':
      if(!back)return;
      for(const s of [-1,1]){
        node(g,s*.15,1.42,-.24,()=>{
          g.scale(s*.99,.84,.69);shaped(g,wispFin,'#8b9fc8','metal');
          g.beam(.102,-.045,.087,.342,.116,.017,.015,gold);
        },-.66,0,-s*(1.47+wind*.12));
      }
      bossPiece(g,courtJewel,'#b0c1e6',0,y+.17,.306,2.08,1.83,.73,'metal');
      break;
    case 'gilded_guard':
      if(!back)return;
      for(const x of [-.48,.48]){
        g.taper(x,1.51,.10,.17,.12,.25,gold,5);
        g.taper(x,1.68,.10,.13,.017,.09,'#ffe4a2',4);
      }
      kite(g,0,1.24,.34,.235,.31,gold);kite(g,0,1.24,.352,.169,.24,'#94625a');
      bossPiece(g,courtJewel,'#dfb45f',0,1.256,.376,1.36,1.43,.69,'metal');
      break;
  }
}
const coinPouch=castShape([[-.15,.024],[-.127,.102],[-.079,.153],[.020,.154],[.111,.113],[.172,.050],[.216,.081],[.233,.075]]);
function taxCollector(g,a,t){
  const purse=tilt=>node(g,-.031,-.153,.037,()=>{
    shaped(g,coinPouch,'#b58c51','leather');
    g.taper(0,.165,0,.056,.057,.026,'#78553c',14);
    bossPiece(g,lanternBezel,'#dbc68e',0,.145,0,.57,.63,.63,'metal');
    bossPiece(g,courtJewel,'#a47848',-.017,.038,.146,.73,.83,.36,'leather');
    g.beam(.048,.169,.028,.103,.098,.036,.013,'#ceaa6c');
  },-tilt-.12*Math.sin(beat(a)),0,.17);
  drawResident(g,{...a,role:'villager',appearance:'merchant',modelId:'publican',purse},t);
}
function drawActor(g,a,t){
  const yaw=Number.isFinite(a.angle)?a.angle:0;
  node(g,a.x||0,a.y||0,a.z||0,()=>{
    if(a.modelScale&&a.modelScale!==1)g.scale(a.modelScale,a.modelScale,a.modelScale);
    // Keep the feet near the actual contact point. Most displacement is
    // carried by the spine and head instead of stretching the full model.
    const hit=a.reaction;
    if(hit?.compression){
      const amount=bodyCompression(a);
      g.scale(1+amount*.39,1-amount,1+amount*.39);
    }
    if(a.tumble&&!a.reducedMotion){
      // Turn about the waist, along the line of the blow that threw it.
      const line=(a.tumbleAngle||0)-yaw;
      g.translate(0,.74,0);g.rotateY(line);g.rotateX(a.tumble);g.rotateY(-line);g.translate(0,-.74,0);
    }else if(a.opponent&&a.fall){
      const collapse=smooth(clamp(a.fall))*(a.reducedMotion?.38:1);
      const bearing=(a.recoilAngle??a.hitAngle??yaw)-yaw;
      g.translate(0,-collapse*(a.pitFall?.35:.18),0);
      g.rotateZ(-Math.sin(bearing)*collapse*.53);
      g.rotateX(Math.cos(bearing)*collapse*.52);
    }
    if(a.frozen>0&&!a.reducedMotion)g.translate(Math.sin(t*47)*.012*a.frozen,0,0);
    if(a.wrath&&!a.boss)wrathGrowth(g,a,t);
    if(Object.hasOwn(fieldOutfits,a.role))fieldEnemy(g,a,t,fieldOutfits[a.role]);
    else if(a.role==='publican')taxCollector(g,a,t);
    else if(a.role==='wisp')lanternWisp(g,a,t);
    else if(a.role==='shade')drawSpectralHound(g,a,t);
    else if(a.role==='warden')drawStoneGuard(g,a,t);
    else if(a.role==='antipas')antipas(g,a,t);
    else if(a.role==='hero'&&a.mounted)drawMountedAdventurer(g,a,t);
    else if(['hero','seer','old_self'].includes(a.role))drawAdventurer(g,a,t);
    else if(a.role==='nicolas'||a.role==='balak'||a.role==='balaam'){
      const weapon={nicolas:'sword',balak:'greatsword',balaam:'scales'}[a.role];
      drawAdventurer(g,{...a,weapon},t);
    }
    else if(a.role==='dragon')dragon(g,a,t);
    else if(a.role==='serpent')serpent(g,a,t);
    else if(a.role==='sin')sinCore(g,a,t);
    else if(a.role==='congregation')congregation(g,a,t);
    else if(a.role==='familiar')(summonDrawings[a.kind]||familiar)(g,a,t);
    else if(Object.hasOwn(regal,a.role))courtModel(g,a,t);
    else if(Object.hasOwn(residentLooks,a.role))drawResident(g,a,t);
    else humanoid(g,a,t);
  },0,yaw);
}

const enemyRoles=new Set(['seer','warden','wisp','shade','publican','nicolas','balak','balaam',
  'old_self','dragon','serpent','sin','congregation',...Object.keys(fieldOutfits)]);
export function drawModel(g,a,t=0){
  if(!a.ally&&!a.peaceful&&(enemyRoles.has(a.role)||Object.hasOwn(regal,a.role)))a=posedEnemy(a);
  if(a.reducedMotion)t=0;
  if(a.role==='hero'&&!a.mounted&&(a.poseTurn||a.dashBlend!=null&&a.dash)){
    const turn=a.poseTurn||0,drive=a.dashBlend;
    a={...a,angle:(a.angle||0)+turn,bladeAngle:(a.bladeAngle??a.angle??0)+turn,
      dash:drive==null?a.dash:drive*drive*(3-2*drive)};
  }
  if(a.role==='wisp'||a.role==='abyss_lantern')return drawActor(g,a,t);
  const draw=()=>g.ink?g.ink(()=>drawActor(g,a,t)):drawActor(g,a,t);
  if(g.illustrated)return g.illustrated(draw);
  return draw();
}

function chainLink(g,x,y,z,rx,ry,color){
  const points=circle(8);
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
    g.beam(x+a*rx,y+b*ry,z,x+c*rx,y+d*ry,z,.018,color);
  }
}

function talonWing(g,s,y,angle,sweep){
  node(g,s*.31,y,-.11,()=>{
    g.push();g.scale(s*2,1,1);
    g.mesh(drakeWing.positions,drakeWing.normals,drakeWing.indices,'#794552','leather');
    g.pop();
    const elbow=[s*1.02,1.02,-.25],root=[0,.13,0];
    const fingers=[[s*.62,.11,-.55],[s*1.25,.24,-.77],[s*1.76,.30,-.57],[s*2.19,.82,-.35]];
    drakeJoint(g,root,elbow,.085,'#a76d60');
    for(const [i,tip] of fingers.entries()){
      const joint=tip.map((n,k)=>elbow[k]+(n-elbow[k])*.65);
      joint[2]+=.022;
      drakeJoint(g,elbow,joint,i===3?.055:.039,'#9e615a');
      drakeJoint(g,joint,tip,i===3?.039:.025,'#b5866e');
    }
    bossPiece(g,drakeHorn,'#c99772',s*1.02,1.065,-.25,.92,.68,.81,'leather');
  },angle,s*sweep,s*(.09+.42*angle));
}
const angelFeather=bossLoft([[0,.026,.021], [.12,.077,.032,.008], [.39,.093,.036,.023],
  [.63,.076,.025,.039,.034],[.82,.049,.021,.024,.064],[1,.004,.007,-.003,.098]],9);
const angelPlumage=[['#817d91','#aaa2ab'],['#746e85','#958b9b'],['#718490','#96a3ad'],['#796987','#aa9aaf']];
function angelWing(g,s,t,variant,wind,strike){
  const [dark,light]=angelPlumage[variant];
  node(g,s*.27,1.48,-.14,()=>{
    drakeJoint(g,[.035*s,0,-.01],[s*.74,.76,-.28],.093,'#696c80');
    for(let i=0;i<8;i++){
      const f=i/7,x=s*(.11+.65*f),y=.09+.77*f,z=-.035-.23*f;
      const broken=i===4+variant%3&&s===(variant%2?1:-1);
      const flex=Math.sin(t*2.32-f*1.25)*.08;
      node(g,x,y,z,()=>bossPiece(g,angelFeather,i%2?light:dark,0,0,0,s*1.22,(.52+.54*f)*(broken?.57:1),1.17),
        -.46+flex,s*.24,-s*(1.82+.76*f+flex-.31*wind+.20*strike));
      if(i>1)node(g,x*.94,y*.90,z-.031,()=>bossPiece(g,angelFeather,'#60647b',0,0,0,s*.86,.38+.25*f,1.17),
        -.56,s*.22,-s*(1.58+.92*f));
    }
  },Math.sin(t*2.32)*.11+.27*wind-.26*strike,s*.08,s*(.072*Math.sin(t*2.32)+.22*wind-.32*strike));
}
const drakeDigit=bossLoft([[-.049,.51,.52],[.10,.94,.91],[.43,.88,.92],
  [.77,.72,.76],[1.033,.48,.52]],8);
function drakeJoint(g,from,to,radius,color){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
  node(g,x,y,z,()=>{
    g.scale(radius,Math.hypot(dx,dy,dz),radius);
    const mesh=radius<=.06?drakeDigit:drakeLimb;
    g.mesh(mesh.positions,mesh.normals,mesh.indices,color,'leather');
  },Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
}

const wyrmJaw=bossLoft([[.039,.057,.038,.159],[.12,.192,.066,.158],[.244,.169,.061,.176],
  [.370,.129,.051,.181],[.502,.087,.041,.164],[.565,.051,.029,.156]],14);
const wyrmPlate=bossLoft([[0,.018,.012],[.043,.088,.026],[.122,.109,.027,-.011],
  [.20,.073,.022,-.019],[.261,.004,.008,-.053]],12);
const wyrmScute=bossLoft([[-.068,.038,.029,-.070],[-.044,.166,.107,-.057],
  [.016,.218,.135,-.082],[.073,.179,.090,-.098],[.105,.044,.029,-.101]],12,
  (p,x,z)=>[p[0],p[1]+.042*Math.abs(x),p[2]-.016*x*x]);
const wyrmFang=bossLoft([[0,.056,.057],[.066,.050,.053,-.008],[.169,.039,.039,-.039,.025],
  [.275,.019,.022,-.105,.058],[.355,.003,.004,-.181,.081]],8);
// A short upper lid reads as a clear line at combat distance. Keep the small
// eye inlays cheaper than the surrounding skull across the dragon's seven heads.
const wyrmEye=bossLoft([[-.023,.004,.004],[-.015,.034,.011],[-.003,.053,.016],
  [.011,.040,.012],[.020,.005,.004]],8,
  (p,x,z)=>[p[0],p[1]+.007*x,p[2]+.004*z]);
function wyrmGaze(g,s,x,y,z,yaw,tilt,scale,iris){
  node(g,s*x,y,z,()=>{
    g.scale(s*scale,scale,scale);
    bossPiece(g,wyrmEye,'#493837',0,0,0,1,.96,.68,'faceDetail');
    bossPiece(g,wyrmEye,iris,-.002,-.003,.009,.74,.54,.42,'faceDetail');
    bossPiece(g,wyrmEye,'#36292b',-.004,-.004,.014,.17,.53,.28,'faceDetail');
  },-.28,s*yaw,s*tilt);
}

function dragonHead(g,x,y,z,size,yaw,n,neckFrom,wind,strike){
  const shoulder=[x*.71,y*.66+.73,z*.78], base=[x,y-.06*size,z-.20*size];
  drakeJoint(g,neckFrom,shoulder,.251*size,'#945154');
  drakeJoint(g,shoulder,base,.204*size,'#995454');
  node(g,x,y,z,()=>{
    g.scale(size,size,size);
    bossPiece(g,drakeSkull,n===3?'#b46b59':'#9c514c',0,0,0,1,1,1,'leather');
    node(g,0,-.009,-.015,()=>bossPiece(g,wyrmJaw,'#763b43',0,0,0,1,1,1,'leather'),Math.PI/2+.24*wind+.41*strike);
    bossPiece(g,wyrmScute,'#bb7b60',0,.174,.309,.77,.96,1,'leather');
    for(const s of [-1,1]){
      g.beam(s*.049,-.016,.558,s*.089,-.012,.531,.012,'#54323b');
      node(g,s*.198,.029,.023,()=>bossPiece(g,wyrmPlate,'#a9685a',0,0,0,.58,1.13,1,'leather'),
        1.17,-s*.37,0);
    }
    // One gold diadem on each of the seven heads.
    bossPiece(g,courtFillet,'#b98a5f',0,-.156,.012,1.34,.89,1.74,'metal');
    bossPiece(g,courtJewel,n===3?'#edce90':'#c69965',0,.208,.274,.68,.93,.42,'metal');
    for(const s of [-1,1]){
      node(g,s*.119,-.130,.411,()=>bossPiece(g,wyrmFang,'#e0c19a',0,0,0,s*.55,.38,.62,'leather'),
        Math.PI*.95,0,s*.14);
      if(n<3||s>0){
        node(g,s*.153,.177,-.096,()=>{
          g.scale(s,1,1);
          g.mesh(drakeHorn.positions,drakeHorn.normals,drakeHorn.indices,'#cba886','leather');
        },-.19,0,-s*.23);
      }
    }
    const eyes=()=>{
      for(const s of [-1,1])wyrmGaze(g,s,.157,.131,.260,.57,.20,1.14,'#ffda76');
    };
    if(g.unink)g.unink(eyes);else eyes();
  },-.03-wind*.21+strike*.18,yaw);
}
const dragonHeadHeight=[2.95,2.67,2.64,2.29],dragonHeadReach=[1.22,1.14,.76,.46];
// A travelling bend starts at zero displacement and slope at the hip.
// Reuse the buffers and keep texture coordinates in the original rest pose.
const tailSkin=new Float32Array(drakeTail.positions.length),tailNormals=new Float32Array(tailSkin.length);
function sweepTail(g,t,amplitude){
  const {positions:v,normals:n,indices}=drakeTail;
  const length=1.79;
  for(let j=0;j<v.length;j+=3){
    const u=-v[j+2]/length,p=t*2.33-u*2.8,s=Math.sin(p),c=Math.cos(p);
    const xSlope=amplitude*u*(2*s-2.8*u*c)/length,ySlope=.15*u*(2*c+2.8*u*s)/length;
    tailSkin[j]=v[j]+amplitude*u*u*s;
    tailSkin[j+1]=v[j+1]+.15*u*u*c;tailSkin[j+2]=v[j+2];
    tailNormals[j]=n[j];tailNormals[j+1]=n[j+1];
    tailNormals[j+2]=n[j+2]+xSlope*n[j]+ySlope*n[j+1];
  }
  g.mesh(tailSkin,tailNormals,indices,'#94505a','leather',v);
}
function dragon(g,a,t){
  const m=clamp(a.move),phase=beat(a),wave=Math.sin(phase)*m,{gather:fire,strike}=gesture(a);
  const flinch=enemyFlinch(a);
  const bob=.042*wave*wave+.022*Math.sin(t*2.42)-.085*fire+.057*strike;
  g.translate(0,bob,0);
  bossPiece(g,drakeBody,'#914b50',0,1.245,0,1,1,1,'leather');
  // Overlapping throat scales throw the light forward as the seven necks rise.
  bossPiece(g,wyrmScute,'#c69373',0,1.46,1.228,1.37,1.29,1,'leather');
  bossPiece(g,wyrmScute,'#b77e63',0,1.34,1.211,1.24,1.21,1,'leather');
  bossPiece(g,wyrmScute,'#ae715c',0,1.22,1.101,1.12,1.14,1,'leather');
  bossPiece(g,wyrmScute,'#995c52',0,1.11,1.011,.87,1.08,.97,'leather');
  for(let i=0;i<6;i++){
    const front=i/5,z=-.78+front*1.58,top=1.62+(1-Math.abs(front-.56)*1.50)*.32;
    node(g,0,top,z,()=>bossPiece(g,wyrmPlate,front>.5?'#b07862':'#a26b60',0,0,0,.96,.87,.94,'leather'),.36);
  }
  for(const s of [-1,1]){
    talonWing(g,s,1.69,Math.sin(t*2.2+s*.12)*.15+fire*.38-strike*.47,.12*fire+.25*strike);
    for(const front of [-1,1]){
      const x=s*(front>0?.46:.52),stride=s*front*wave*.24,z=front*.57+stride;
      const lift=.19*m*Math.max(0,s*front*Math.cos(phase))**2-bob;
      const hip=[x,1.29,front*.57],knee=[x+s*(.20+.06*fire),.57+lift*.72,z-.19-stride*.5],ankle=[x+s*.19,.18+lift,z+.02];
      drakeJoint(g,hip,knee,.235,'#81464e');
      drakeJoint(g,knee,ankle,.158,'#a16059');
      g.ball(x+s*.19,.137+lift,z+.12,.166,.105,.252,'#874b4c');
      for(const c of [-1,0,1])node(g,x+s*.19+c*.074,.113+lift,z+.205,()=>
        bossPiece(g,wyrmFang,'#dabe96',0,0,0,.41,.52,.56,'leather'),1.54,c*.17);
    }
  }
  node(g,0,1.19,-.79,()=>sweepTail(g,t,.45+.20*m+.36*strike),.065*Math.sin(t*1.48),-.07*wave-.28*(a.opponent?.turn||0));
  for(let i=0;i<7;i++){
    const n=i-3,row=Math.abs(n),x=n*.407;
    // Stagger the heads in depth and height so the silhouettes stay legible
    // from the field camera when the central head leads a breath.
    const sway=Math.sin(t*2.1+i*.62),lead=1-row*.19;
    // Central head snaps first. The outer necks close over the next
    // few beats while the wings check the lunge and the tail counterturns.
    const tail=a.opponent?.trail||0;
    const bite=strike*(1-.14*row)+tail*.18*row;
    const y=dragonHeadHeight[row]+sway*.079+lead*(fire*.29-bite*.39)-.08*tail-.43*(a.opponent?.buckle||0);
    const z=dragonHeadReach[row]+lead*(bite*.62-fire*.21)+sway*.047+.22*a.dash;
    // Let the neck at the struck edge recoil first. Neighbouring heads
    // pull in behind it after the fire has cleared.
    const near=Math.max(0,Math.sign(n)*(flinch.shoulder||0));
    const react=(row===0?1:.64)+.37*near;
    dragonHead(g,x*(1+.16*fire)+sway*.062+flinch.side*.21*react,y-(flinch.weight*.12+flinch.sink)*react,z+flinch.depth*.24*react,
      1.02-.107*row,n*(.176-.10*bite)+sway*.061+flinch.side*.14*react+.42*(flinch.tilt||0)-.17*n*(flinch.drag||0),i,[n*.127,1.66,.52],fire,bite);
  }
}

const serpentRings=29,serpentSides=16;
const serpentHood=bossLoft([[-.36,.027,.022,-.235,-.044],[-.28,.100,.033,-.184,-.009],
  [-.16,.141,.046,-.131,.042],[-.025,.123,.050,-.040,.082],[.069,.091,.038,-.015,.060],
  [.107,.035,.025,-.013,.005]],10);
const serpentSkull=bossLoft([[-.237,.068,.057,-.030],[-.157,.165,.094,-.038],[-.045,.217,.106,-.054],
  [.112,.193,.105,-.052],[.242,.151,.079,-.033],[.366,.123,.055,-.014],[.475,.098,.039,-.003],
  [.522,.065,.026,.004],[.545,.025,.012,.007]],18);
const serpentJaw=bossLoft([[-.062,.071,.030,.061],[.058,.149,.042,.087],[.180,.135,.030,.091],
  [.337,.112,.020,.079],[.461,.086,.019,.066],[.513,.041,.011,.064]],16);
const serpentSkin=new Float32Array((serpentRings+1)*serpentSides*3);
const serpentNormals=new Float32Array(serpentSkin.length);
const serpentIndices=(()=>{
  const flank=[],belly=[],spine=[],chevron=[];
  for(let row=0;row<serpentRings;row++)for(let i=0;i<serpentSides;i++){
    const a=row*serpentSides+i,b=row*serpentSides+(i+1)%serpentSides;
    const surface=i>=5&&i<11?belly:(row+Math.min(i,15-i))%5===2?chevron:i<2||i>=13?spine:flank;
    surface.push(a,a+serpentSides,b,b,a+serpentSides,b+serpentSides);
  }
  return [flank,belly,spine,chevron].map(values=>Uint16Array.from(values));
})();
function serpentCoil(g,points){
  // Transport a radial frame along the spine so the underside follows the
  // coil all the way to the head instead of stepping between individual tubes.
  const ring=circle(serpentSides);
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i],from=points[Math.max(0,i-1)],to=points[Math.min(points.length-1,i+1)];
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
    const horizontal=Math.hypot(dx,dz)||1,length=Math.hypot(dx,dy,dz)||1;
    const rx=dz/horizontal,rz=-dx/horizontal,ux=dy*rz/length,uy=horizontal/length,uz=-dy*rx/length;
    const f=i/serpentRings,r=.027+.210*Math.sin(f*Math.PI*.74);
    for(let j=0;j<serpentSides;j++){
      const [sn,cs]=ring[j],p=(i*serpentSides+j)*3;
      const nx=rx*sn+ux*cs,ny=uy*cs,nz=rz*sn+uz*cs;
      const relief=r*(1+.028*Math.cos(j*2.36+i*1.97));
      serpentSkin[p]=x+nx*relief;
      serpentSkin[p+1]=y+ny*relief*.93;
      serpentSkin[p+2]=z+nz*relief;
      serpentNormals[p]=nx;
      serpentNormals[p+1]=ny;
      serpentNormals[p+2]=nz;
    }
  }
  g.mesh(serpentSkin,serpentNormals,serpentIndices[0],'#438778','leather');
  g.mesh(serpentSkin,serpentNormals,serpentIndices[1],'#c5ad78','leather');
  g.mesh(serpentSkin,serpentNormals,serpentIndices[2],'#214b52','leather');
  g.mesh(serpentSkin,serpentNormals,serpentIndices[3],'#b49c61','metal');
}
function serpent(g,a,t){
  const {gather:wind,strike:lunge}=gesture(a),phase=t*1.71,m=clamp(a.move);
  const flinch=enemyFlinch(a);
  const body=[];
  const twist=a.opponent?.turn||0,trail=a.opponent?.trail||0;
  const neckStart=serpentRings-8;
  for(let i=0;i<=neckStart;i++){
    const s=i/(serpentRings-1),u=s*Math.PI*2.13+.72;
    const undulate=Math.sin(phase+i*.27)*.083+m*.097*Math.sin(beat(a)+i*.28);
    body.push([Math.sin(u)*(1.00-.41*s)+undulate+twist*s*s*.26,.16+.48*s+.96*s**4+wind*s*s*.125,Math.cos(u)*(.78-.33*s)+s*.25+.23*lunge*s*s]);
  }
  const start=body[neckStart],prev=body[neckStart-1],endAngle=Math.PI*2.13+.72;
  const head=[(Math.sin(endAngle)*.59+Math.sin(phase+(serpentRings-1)*.27)*.06)*.94+flinch.side*.27+twist*.33,
    1.69+.31*wind+.06*Math.sin(phase)-.31*lunge-flinch.weight*.14-flinch.sink-.19*trail-.35*(a.opponent?.buckle||0),.90+.72*lunge-.28*wind+flinch.depth*.27];
  const departure=start.map((component,axis)=>component+2.65*(component-prev[axis]));
  const approach=[head[0]-.105,head[1]-.245,head[2]-.22];
  for(let i=neckStart+1;i<=serpentRings;i++){
    const u=(i-neckStart)/(serpentRings-neckStart),v=1-u;
    body.push(start.map((component,axis)=>v*v*v*component+3*v*v*u*departure[axis]+
      3*v*u*u*approach[axis]+u*u*u*head[axis]));
  }
  serpentCoil(g,body);
  for(let i=6;i<serpentRings-1;i+=2){
    const [x,y,z]=body[i],r=.027+.210*Math.sin(i/serpentRings*Math.PI*.74),previous=body[i-1];
    node(g,x,y+r*.77,z,()=>bossPiece(g,wyrmPlate,i%4===0?'#829278':'#758875',0,0,0,.49,.44,.68,'leather'),
      Math.PI/3.15,Math.atan2(x-previous[0],z-previous[2]));
  }
  // Broken lengths of the chain trail the coiled body near the abyss.
  for(let i=0;i<4;i++){
    const [x,y,z]=body[3+i*2];
    chainLink(g,x,y+.043,z+.10,i%2?.049:.105,.123,'#b49b77');
  }
  const [x,y,z]=body.at(-1);
  node(g,x,y,z,()=>{
    node(g,0,.018,.005,()=>bossPiece(g,serpentSkull,'#718775',0,0,0,1,1,1,'leather'),Math.PI/2);
    node(g,0,0,0,()=>bossPiece(g,serpentJaw,'#c3af78',0,0,0,1,1,1,'leather'),Math.PI/2+.29*wind+.53*lunge-.23*trail);
    bossPiece(g,wyrmScute,'#718174',0,.128,.184,.78,.95,.78,'leather');
    bossPiece(g,wyrmScute,'#8b9376',0,.096,.305,.59,.63,.68,'leather');
    const fork=.51+.076*wind+.12*lunge+.095*Math.max(0,Math.sin(t*3.6))**8;
    g.beam(0,-.048,.36,0,-.055,fork,.012,'#a4495d');
    for(const s of [-1,1]){
      node(g,s*.126,-.043,.004,()=>{
        bossPiece(g,serpentHood,'#35766a',0,0,0,s*(.94+.62*wind),1,1,'leather');
        bossPiece(g,courtJewel,'#e9bb70',s*(.119+.081*wind),-.069,-.025,.68,1.28,.45,'metal');
      },-.02,s*.29,-s*wind*.17);
      g.beam(s*.046,.030,.512,s*.063,.035,.492,.007,'#4d665c');
      node(g,s*.109,-.046,.303,()=>bossPiece(g,wyrmFang,'#d5c6a1',0,0,0,s*.32,.29,.34,'leather'),Math.PI*.94);
      g.beam(0,-.055,fork,s*.037,-.066,fork+.067,.008,'#e06c79');
    }
    const eyes=()=>{
      for(const s of [-1,1])wyrmGaze(g,s,.141,.099,.221,.76,.14,.94,'#d7b17e');
    };
    if(g.unink)g.unink(eyes);else eyes();
  },-.12+.19*wind+flinch.depth*.28,Math.sin(t*1.35)*.18+flinch.side*.25,-flinch.side*.20);
}
const sinVessel=bossLoft([[-.56,.018,.018],[-.44,.194,.181],[-.23,.397,.378],[-.018,.497,.469],
  [.23,.418,.382],[.447,.218,.191],[.554,.026,.022]],12,
  (p,x,z,row)=>[p[0]*(1+.10*Math.cos(x*7+row*.8)),p[1]+.061*z*Math.sin(row*.77),p[2]]);
const sinShard=bossLoft([[0,.006,.009],[.073,.059,.044],[.21,.105,.066,-.026],
  [.38,.078,.046,-.048],[.55,.012,.011,-.080]],7);
const sinRib=bossLoft([[-.38,.019,.017,-.015],[-.25,.084,.044,.047],[0,.106,.063,.113],
  [.20,.081,.050,.100],[.40,.035,.024,.023],[.53,.005,.008,-.045]],10);
const sinSeed=bossLoft([[-.272,.017,.014],[-.18,.079,.061],[-.045,.122,.086],
  [.112,.103,.081],[.216,.055,.049],[.277,.008,.012]],8,
  (p,x,z,row)=>[p[0]+.017*z*Math.sin(row),p[1]+.037*x,p[2]+.018*x*x]);
const vesselCrack=[[-.021,.411,.238],[-.104,.235,.391],[-.050,.075,.472],[-.119,-.041,.464],
  [-.049,-.178,.434],[-.104,-.304,.295],[-.045,-.419,.196]];
function vesselSeam(g,mirror,color){
  for(let i=1;i<vesselCrack.length;i++){
    const [x,y,z]=vesselCrack[i-1],[u,v,w]=vesselCrack[i];
    g.tri([[x*mirror,y,z],[(x+.024)*mirror,y-.014,z],[u*mirror,v,w]],color);
    g.tri([[(x+.024)*mirror,y-.014,z],[(u+.020)*mirror,v-.011,w],[u*mirror,v,w]],color);
  }
}
function sinCore(g,a,t){
  const flinch=enemyFlinch(a),{gather,strike}=gesture(a);
  const trail=a.opponent?.trail||0,invoke=a.opponent?.invoke;
  const pulse=.5+.5*Math.sin(t*3.81),open=.10*pulse+(invoke?.31:.13)*gather+.48*strike-.13*trail;
  const y=1.31+Math.sin(t*2.15)*.13-flinch.weight*.12-flinch.sink+.18*gather-.14*strike-.28*(a.opponent?.buckle||0);
  node(g,flinch.side*.21,y,flinch.depth*.22,()=>{
    g.rotateY(t*.63-.43*gather+.51*strike+.19*trail);
    if(a.falseIncarnation){
      // A hollow husk. The two halves separate as its last health drains away.
      const mood=expressionPose(a.expression);
      const gap=.10+.28*(1-clamp(a.hp/a.maxHp))+.09*(1-mood.eyes);
      for(const side of [-1,1])node(g,side*gap,0,0,()=>{
        bossPiece(g,sinRib,'#937166',side*.13,0,.046,1.33,1.09,1.28,'stone');
        bossPiece(g,sinRib,'#4e4053',side*.14,-.089,-.046,.94,.88,1.11,'stone');
        bossPiece(g,sinRib,'#be9b87',side*.044,.031,.096,.77,.84,1.06,'stone');
        kite(g,side*.113,.133,.223,.050,.069,'#473e4d');
      },0,0,-side*.18);
      for(let i=0;i<4;i++){
        const an=i*TAU/4+t*.45;
        node(g,Math.sin(an)*.64,Math.cos(an*2)*.20,Math.cos(an)*.64,()=>
          bossPiece(g,sinShard,'#b88a73',0,0,0,.77,.72,.73,'metal'),.21,an,.25);
      }
      if(a.expression)bossPiece(g,courtJewel,'#e0a58a',0,.043,.156,.63,1.33*mood.eyes,.41,'metal');
      return;
    }
    bossPiece(g,sinVessel,'#562f54',0,0,0,.94,.94,.94,'metal');
    for(const side of [-1,1]){
      node(g,0,0,0,()=>{
        bossPiece(g,sinSeed,'#d36588',0,.039,.421,.90,.94,.56,'metal');
        bossPiece(g,courtJewel,'#ffe2a3',0,.057,.47,.88,1.61+.64*pulse,.77,'faceDetail');
        vesselSeam(g,1,'#ffc7a0');vesselSeam(g,-1,'#e08e9a');
      },0,side===1?0:Math.PI);
    }
    for(let i=0;i<7;i++){
      const an=i*TAU/7,rad=.43+open*.54+.036*Math.sin(t*2.4+i)+.085*trail*Math.cos(i);
      node(g,Math.sin(an)*rad,.024*Math.sin(t+i),Math.cos(an)*rad,()=>{
        bossPiece(g,sinRib,i%2?'#614354':'#9b6c6c',0,0,0,1.14,.97,1,'metal');
        if(i%2===0)bossPiece(g,courtJewel,'#d3a18b',0,.084,.155,.47,.83,.38,'metal');
      },.09+open,an);
    }
    for(let i=0;i<5;i++){
      const an=i*TAU/5-t*1.23,rad=.73+(i%2)*.10+.61*open;
      const x=Math.sin(an)*rad,z=Math.cos(an)*rad,h=Math.sin(an*2+t)*.42;
      node(g,x,h-.11,z,()=>bossPiece(g,sinShard,i%2?'#bd6684':'#e29b7e',0,0,0,1,.68,1,'metal'),.53,an,.42*Math.sin(an+t));
    }
  },flinch.depth*.26,flinch.rattle*.20,-flinch.side*.30);
}
const royalCrown=bossLoft([[0,.169,.143],[.008,.184,.156],[.035,.185,.161],
  [.055,.179,.154],[.064,.172,.148],[.055,.164,.137]],18);
const crownLeaf=bossLoft([[0,.024,.014],[.027,.033,.017],[.076,.033,.016,-.008],
  [.129,.023,.014,-.021],[.172,.012,.009,-.042,.010],[.196,.004,.004,-.055,.017]],9);
function diadem(g,p,role){
  const woman=role==='harlot',count=role==='ten_kings'?10:role==='eighth_king'?8:5,y=2.043;
  bossPiece(g,royalCrown,p.trim,0,y,-.006,woman?.99:1.06,1,1.15,'metal');
  for(let i=0;i<count;i++){
    const angle=woman?(i-2)*.54:i*TAU/count,x=Math.sin(angle)*.171,z=Math.cos(angle)*.144;
    const height=woman?.51+.25*(1-Math.abs(i-2)/2):i%2?.59:.88;
    node(g,x,y+.032,z-.009,()=>bossPiece(g,crownLeaf,p.trim,0,0,0,.98,height,.77,'metal'),
      -.17,angle,.09*Math.sin(angle));
  }
  bossPiece(g,courtJewel,woman?'#ba665e':'#83a39c',0,y+.038,.179,.61,.55,.41,'metal');
}
const regal={
  jezebel:{...styles.balaam,tunic:'#79376c',light:'#b46f9b',dark:'#482e52',cloak:'#ccc6ad',shaded:'#938b7b',hair:'#32272f',trim:'#efc780',eyePaint:'#3a2333'},
  harlot:{...styles.balak,tunic:'#ad3e50',light:'#d26a70',dark:'#652e46',cloak:'#8f5176',shaded:'#62435c',hair:'#4b3139',trim:'#efc878'},
  eighth_king:{...styles.balak,tunic:'#4d445f',light:'#786584',dark:'#322d40',cloak:'#a35b55',shaded:'#794749',trim:'#e3bd83'},
  fallen_angel:{...styles.nicolas,tunic:'#677089',light:'#99a3a9',dark:'#424154',cloak:'#828398',shaded:'#5a566b',hair:'#d8cdb6',trim:'#ceb283'},
  ten_kings:{...styles.balak,tunic:'#6c5146',light:'#a88b67',dark:'#493c3d',cloak:'#71515a',trim:'#edc684'}
};
function courtModel(g,a,t){
  const R=a.role;
  if(R==='jezebel'||R==='harlot'){
    humanoid(g,{...a,role:'villager',court:R,palette:regal[R]},t);
    return;
  }
  humanoid(g,{...a,role:'balak',court:R,palette:regal[R]},t);
}
const accuserRobe=bossLoft([[.09,.168,.130],[.18,.273,.193],[.49,.225,.182],[.83,.184,.150],
  [1.17,.224,.159],[1.32,.256,.174],[1.45,.174,.125],[1.51,.117,.101]],15,
  (p,x,z,row)=>[p[0]+.044*x*(1-row/7),p[1]+.036*Math.sin(x*10)*(1-row/7),p[2]+z*.024*Math.sin(x*14+row*.4)]);
const accuserHood=bossLoft([[1.398,.134,.105,-.024],[1.431,.165,.151,-.014],[1.54,.215,.187,-.021],
  [1.66,.198,.183,-.031],[1.757,.138,.123,-.070],[1.839,.060,.065,-.115],[1.876,.009,.013,-.123]],16,
  (p,x,z,row)=>[p[0]+.017*Math.sin(row*.59),p[1]+.022*Math.sin(row*.70)*z,p[2]-.038*z*(Math.abs(x)<.65&&row===2)]);
const accuserVoid=bossLoft([[-.125,.045,.022],[-.077,.086,.038],[.027,.115,.054],
  [.081,.095,.045],[.126,.045,.023],[.135,.019,.013]],12,
  (p,x,z,row)=>[p[0]+.008*Math.sin(row*.71),p[1]+.022*x*x,p[2]]);
const accuserDrape=bossLoft([[.213,.048,.028,.018],[.32,.089,.039,.008],[.52,.102,.044],
  [.77,.095,.049,-.026],[.929,.039,.025,-.030]],10,
  (p,x,z,row)=>[p[0]-.037*(1-row/4),p[1]+.038*x,p[2]+.012*z*Math.sin(row)]);
function congregation(g,a,t){
  const mood=expressionPose(a.expression),flinch=enemyFlinch(a),{gather,strike}=gesture(a);
  for(let i=0;i<3;i++){
    const x=[0,-.48,.48][i],z=[.24,-.18,-.25][i],scale=[1.00,.73,.80][i];
    const react=i===0?1:.63,chant=Math.sin(t*2.18-i*.83);
    const raise=gather*(1-.09*i),echo=(a.opponent?.trail||0)*i*.35;
    const call=strike*(1-.18*i)+echo;
    // Pitch each figure above its own hem. The outer two lean less
    // and their robes stay anchored through the leader's larger bend.
    node(g,x*(1+.27*gather)+flinch.side*.031*react,.10+chant*.055-flinch.weight*.025+.14*raise,z+flinch.depth*.031*react+.26*call,()=>{
      g.scale(scale,scale*(1-flinch.sink*.65),scale);
      const high=i===0?'#82778b':'#605c72',low=i===0?'#515064':'#42465c';
      bossPiece(g,accuserRobe,low);
      bossPiece(g,accuserHood,high);
      for(const s of [-1,1]){
        node(g,s*.19,1.219,.062,()=>{
          bossPiece(g,courtSleeve,high,0,0,0,.98,1.28,.91);
          bossPiece(g,courtHand,'#3f3951',0,-.24,.01,.89,1.14,.94,'leather');
        },-.49-raise*1.17-call*.92+.19*echo,s*.26*call,s*(.24+.49*raise+.06*chant));
        node(g,s*.123,.223,.121,()=>bossPiece(g,accuserDrape,high,0,0,0,.89,1,1,'satin'),-.11-.12*chant,s*.17,s*.091);
      }
      chainLink(g,-.153,1.05,.177,.057,.086,'#a09aa6');
      chainLink(g,.147,1.05,.177,.057,.086,'#a09aa6');
      for(let k=0;k<3;k++)chainLink(g,(k-1)*.078,.90+Math.abs(k-1)*.035,.165,k%2?.039:.065,.042,'#676779');
      bossPiece(g,accuserVoid,'#292c3f',.009,1.594,.145,1,1,1,'faceDetail');
      if(a.expression){
        const slit=1.60+mood.brow*.5;
        for(const side of [-1,1])g.beam(side*.012,slit-mood.tilt*.028,.207,side*.073,slit+mood.tilt*.028,.198,.011*mood.eyes,'#e2ac91');
      }else for(const side of [-1,1])g.beam(side*.018,1.59,.207,side*.078,1.61,.198,.012+.007*raise,'#ffce94');
    },flinch.depth*.32*react-.083*raise+.091*strike+.29*(a.opponent?.buckle||0),-x*.26+.079*chant,-flinch.side*.32*react);
  }
}
const familiarWing=wispSurface([
  [0,0,-.012,.138,.045],[.084,.019,-.024,.157,.048],[.192,.041,-.063,.142,.038],
  [.317,.044,-.113,.108,.027],[.426,.050,-.172,.060,.019],[.508,.065,-.220,.003,.003]
],([x,y,z,width,depth],angle)=>[x,y+depth*Math.cos(angle),z+width*Math.sin(angle)]);
const flightFeather=wispSurface([
  [0,.018,.012],[.068,.045,.019],[.139,.052,.018],[.230,.040,.013],[.340,.019,.008],[.404,.002,.002]
],([length,width,depth],angle)=>[width*Math.sin(angle)+length*.16,depth*Math.cos(angle),-length]);
const familiarBeak=wispSurface([
  [.162,.054,.036,.069],[.208,.045,.028,.067],[.247,.023,.019,.056],[.270,.002,.003,.043]
],([z,width,depth,y],angle)=>[width*Math.sin(angle),y-depth*Math.cos(angle),z]);
const familiarBody=wispSurface([
  [-.214,.010,.014,.023],[-.171,.057,.058,.027],[-.115,.091,.077,.028],[-.041,.118,.101,.031],
  [.042,.115,.115,.040],[.103,.084,.085,.053],[.161,.040,.046,.060],[.177,.009,.011,.067]
],([z,width,depth,y],angle)=>[width*Math.sin(angle),y-depth*Math.cos(angle),z]);
// Small companion details have their own low-cost meshes. The same soft
// capsule works for feet, eyes, wing covers and the animal's muzzle.
const bead=bossLoft([[-1,.04,.04],[-.61,.81,.81],[0,1,1],[.61,.81,.81],[1,.04,.04]],7);
const insectWing=bossLoft([[0,.005,.004],[.04,.018,.007],[.082,.029,.006],[.13,.021,.005],[.15,.002,.002]],6);
function flySwarm(g,a,t){
  const seed=offset(a),strike=arc(clamp(a.attack)),locust=a.upgraded;
  if(a.hostStage)hostPinions(g,a,t,.68+.07*Math.sin(t*5+seed),-.16,.18,.51);
  for(let i=0;i<(locust?6:4);i++){
    const k=seed+i*2.31,lift=.57+.13*Math.sin(t*5+k)+i*.047;
    const x=(.25-.10*strike)*Math.sin(t*3.1+k),z=.22*Math.cos(t*2.7+k*1.3)+.10*strike;
    node(g,x,lift,z,()=>{
      bossPiece(g,bead,locust?'#9b6029':'#354c38',0,0,-.021,.057,.046,locust?.119:.086,'leather');
      bossPiece(g,bead,locust?'#ffcd58':'#adbd71',0,.014,.060,.044,.034,.041,'metal');
      for(const side of [-1,1]){
        node(g,side*.022,.031,.009,()=>shaped(g,insectWing,locust?'#fff2ad':'#c4e1ce','satin'),
          -.42,side*.32,-side*(.95+.59*Math.sin(beat(a)+k)));
        if(locust)g.beam(side*.019,.034,.081,side*.043,.082,.11,.006,'#ffbd54');
      }
    },.17*Math.sin(t*3+k),.48*Math.cos(t*3.1+k),-.24*Math.sin(t*3.1+k));
  }
}
const frogSkin=bossLoft([[-.10,.056,.080],[-.057,.154,.182],[.025,.187,.226],[.097,.168,.194,.051],
  [.143,.153,.137,.10],[.169,.12,.106,.113],[.193,.036,.027,.12]],12);
function frog(g,a,t){
  const jump=Math.sin(clamp(a.hop)*Math.PI),stride=clamp(a.move)*(.5-.5*Math.cos(beat(a)));
  const rise=jump+.46*stride,reach=rise*.11,green=a.upgraded?'#72b94e':'#509551';
  node(g,0,.124+.31*jump+.13*stride,.067*jump,()=>{
    node(g,0,0,0,()=>{
      shaped(g,frogSkin,green,'skin');
      if(a.hostStage)hostPinions(g,a,t,.094,-.092,.088,.38);
      bossPiece(g,bead,'#ebe3a0',0,-.012,.089,.158,.086+.007*Math.sin(t*5),.145,'skin');
      g.beam(-.085,.083,.23,0,.076,.248,.006,'#304539');
      g.beam(0,.076,.248,.085,.083,.23,.006,'#304539');
      if(a.upgraded){
        bossPiece(g,royalCrown,'#edb847',0,.18,.064,.51,.54,.43,'metal');
        for(let i=-1;i<=1;i++)node(g,i*.05,.196,.106,()=>
          bossPiece(g,crownLeaf,'#ffe185',0,0,0,.62,i?.28:.48,.56,'metal'),0,0,-i*.38);
      }
      for(const side of [-1,1]){
        bossPiece(g,bead,green,side*.095,.175,.15,.059,.061,.067,'skin');
        bossPiece(g,bead,'#ffdf76',side*.096,.187,.191,.045,.041,.034,'faceDetail');
        bossPiece(g,bead,'#193731',side*.097,.192,.214,.031,.023,.018,'faceDetail');
        bossPiece(g,bead,IVORY,side*.086,.206,.229,.009,.009,.007,'faceDetail');
      }
    },-.20*jump*Math.sin(TAU*(a.hop||0)));
    for(const side of [-1,1]){
      const x=side*.157;
      node(g,x,.01,-.10,()=>bossPiece(g,bead,'#47874c',0,0,0,.088,.074,.16,'skin'),-.61*rise);
      g.beam(x,-.024,-.133,x*1.09,-.076-reach,-.01-reach*2,.034,'#4e9153');
      g.beam(x*.78,.046,.10,x,-.077+reach*.63,.156+reach,.028,'#65a553');
      bossPiece(g,bead,'#8bbf67',x,-.082+reach*.63,.172+reach,.041,.021,.058,'skin');
      bossPiece(g,bead,'#60994b',x*1.09,-.082-reach,.026-reach*2,.053,.025,.092,'skin');
    }
  });
}
const fleece=bossLoft([[-.18,.067,.096],[-.12,.163,.175],[-.039,.193,.243],[.065,.212,.26],
  [.143,.166,.19],[.191,.092,.13],[.203,.034,.058]],16,
  (p,x,z,row)=>[p[0]*(1+.057*Math.sin(12*z+row)),p[1]+.016*Math.cos(x*10+row),p[2]]);
const curlHorn=bossLoft([[-.049,.008,.008,-.015],[-.057,.020,.021,-.066],[-.019,.025,.027,-.092],
  [.038,.03,.033,-.087],[.078,.033,.037,-.039],[.069,.033,.039,.012],[.037,.023,.026,.029]],8,
  (p,x,z,row)=>[p[0]+.035-.005*row,p[1],p[2]]);
// The sheep's attack flag marks its call of blessing. It never lunges.
function sheep(g,a,t){
  const ram=a.upgraded,m=clamp(a.move),step=beat(a),call=arc(clamp(a.attack));
  const wool=ram?'#ffedb6':'#f4f1e8',shade=ram?'#e0bf80':'#dedad0',face='#403638';
  const bob=.029*m*Math.cos(step)**2+.006*Math.sin(t*3+offset(a));
  for(const side of [-1,1])for(const front of [-1,1]){
    const k=side*front,stepZ=k*m*.13*Math.sin(step),lift=.065*m*Math.max(0,k*Math.cos(step))**2;
    const x=side*.091,z=.132*front;
    g.beam(x,.29+bob,z,x,.13+lift,z+stepZ*.38,.042,shade);
    g.beam(x,.14+lift,z+stepZ*.38,x,.025+lift,z+stepZ,.026,face);
    bossPiece(g,bead,'#342b31',x,.025+lift,z+stepZ+.012,.032,.023,.041,'leather');
  }
  node(g,0,bob,0,()=>{
    bossPiece(g,fleece,shade,0,.357);
    for(const side of [-1,1])for(let i=-1;i<=1;i++){
      bossPiece(g,bead,wool,side*.115,.418+(i===0?.056:0),i*.143,.114,.116,.126);
    }
    bossPiece(g,bead,wool,0,.502,0,.128,.098,.184);
    if(a.hostStage)hostPinions(g,a,t,.48,-.070,.14,.48);
    bossPiece(g,bead,wool,.039*Math.sin(t*5),.386,-.236,.068,.074,.096);
    bossPiece(g,lanternBezel,ram?'#e7b05d':'#589e9e',0,.398,.209,.99,1,.92,'metal');
    bossPiece(g,courtJewel,'#ffcb66',0,.329,.31,.70,.78,.80,'metal');
    node(g,0,.469,.255,()=>{
      bossPiece(g,bead,face,0,-.008,.041,.095,.106,.115,'skin');
      bossPiece(g,bead,'#685045',0,-.048,.113,.069,.047,.055,'skin');
      bossPiece(g,bead,wool,0,.067,.008,.104,.060,.084);
      for(const side of [-1,1]){
        node(g,side*.072,.014,0,()=>bossPiece(g,bead,face,side*.049,0,0,.073,.024,.036,'skin'),0,.22*side,-side*(.22+.15*Math.cos(t*4)));
        bossPiece(g,bead,IVORY,side*.051,.017,.132,.018,.021,.013,'faceDetail');
        bossPiece(g,bead,'#271d24',side*.052,.014,.139,.010,.015,.008,'faceDetail');
        if(ram)bossPiece(g,curlHorn,'#c18946',side*.074,.038,.046,side*1.13,1.23,1.26,'leather');
      }
    },.13*Math.sin(t*2)*(1-m)-.44*call+.10*m*Math.cos(step),.12*Math.sin(t*1.31)*(1-m));
  });
}
function hailCloud(g,a,t){
  const cast=arc(clamp(a.attack)),lift=2.3+.12*Math.sin(t*1.8+offset(a))-.15*cast;
  node(g,0,lift,0,()=>{
    for(const [x,y,z,r] of [[0,0,0,.42],[.34,-.04,.05,.3],[-.33,-.03,-.04,.32],[.1,.14,-.18,.3],[-.12,.1,.2,.28]])
      g.ball(x,y+.058*Math.sin(t*3+x*6+z*7),z,r,r*(.7+.15*cast),r,a.upgraded?'#baa7bd':'#c9d6e4');
    g.ball(0,-.18,0,.5,.12,.4,a.upgraded?'#6a4a48':'#8ea2b8');
    if(a.hostStage)hostPinions(g,a,t,.05,0,.41,.57);
    if(a.upgraded)for(let i=0;i<3;i++)g.ball(Math.sin(t*3+i*2)*.3,-.2,Math.cos(t*3+i*2)*.25,.07,.05,.07,'#ff8a3c');
  });
  const drop=(t*2.3)%1;
  for(let i=0;i<3;i++){
    const k=(drop+i/3)%1;
    const r=.95*Math.sin(k*Math.PI)**.4;
    bossPiece(g,courtJewel,a.upgraded?'#ff9953':'#e1f6ff',Math.sin(i*2.1)*.25,lift-.28-k*k*2,
      Math.cos(i*2.1)*.25,r,1.47*r,r,'metal');
  }
}
// 천군 (왕하 6:17): a soldier of the heavenly host with spear and shield;
// trained to rank 3 he rides a horse of fire as cavalry.
const hostChest=bossLoft([[.16,.137,.091],[.22,.105,.077],[.29,.089,.076],
  [.39,.139,.107],[.45,.138,.086],[.47,.085,.072]],10);
const hostHelm=bossLoft([[-.058,.099,.104],[-.043,.104,.111],[.014,.106,.11],
  [.071,.073,.084],[.09,.032,.032],[.094,.003,.003]],10);
const hostFeather=bossLoft([[0,.024,.015],[.18,.066,.023],[.52,.072,.019,-.04,.045],
  [.78,.047,.014,-.06,.085],[1,.003,.003,-.115,.12]],7);
// A second fan of feathers is attached to each creature's own moving
// shoulder, including the rider, the leaping frog and the floating cloud.
const jadePlumes=['#20b39c','#fff2ac','#65f3d8'];
const emberPlumes=['#d74524','#eb6035','#ff9941','#fff4bd','#ffb63b'];
function hostPinions(g,a,t,y,z,root,span){
  const mounted=a.hostStage===2,plumes=mounted?emberPlumes:jadePlumes;
  const phase=t*4.3+offset(a),strike=a.reducedMotion?0:arc(clamp(a.attack));
  const length=span*(mounted?1.22:1)*(1+.18*strike);
  for(const side of [-1,1]){
    node(g,side*root,y,z,()=>{
      g.scale(side,1,1);
      for(let i=0;i<plumes.length;i++){
        const u=i/(plumes.length-1),lag=.12*Math.sin(phase-.32*i);
        const tilt=-1.59+u*(mounted?1.08:.78)+lag-.21*strike;
        node(g,u*length*.17,.04*u,-.016*i,()=>
          bossPiece(g,hostFeather,plumes[i],0,0,0,length*1.93,length*(.66+.34*u),1.32,i?'jewel':'satin'),
          -.32+lag,.06,tilt);
      }
    },-.07,side*.065,side*.15*Math.sin(phase));
  }
}
function hostHead(g,y,scale,trim,plume){
  node(g,0,y,.013,()=>{
    g.scale(scale,scale,scale);
    bossPiece(g,bead,'#513e48',0,-.064,.01,.081,.086,.091,'skin');
    shaped(g,hostHelm,trim,'metal');
    bossPiece(g,crownLeaf,plume,0,.063,-.028,1.18,.89,1,'satin');
    bossPiece(g,courtJewel,IVORY,0,-.021,.114,.55,.84,.36,'metal');
    for(const side of [-1,1]){
      g.beam(side*.019,-.069,.103,side*.059,-.056,.087,.009,'#fff6ce');
      bossPiece(g,bead,trim,side*.076,-.066,.036,.022,.067,.046,'metal');
    }
  });
}
function heavenlyRider(g,a,t,lift){
  const thrust=arc(clamp(a.attack)),reach=.22*thrust;
  node(g,0,lift+.18,0,()=>{
    g.translate(0,-.18,0);
    shaped(g,hostChest,'#e4b760','metal');
    if(a.hostStage)hostPinions(g,a,t,.414,-.083,.088,.60);
    bossPiece(g,lanternBezel,'#fff1ac',0,.262,0,.86,.67,.76,'metal');
    bossPiece(g,courtJewel,IVORY,0,.391,.109,.64,.73,.33,'metal');
    hostHead(g,.59,1,'#f9d476','#f4613a');
    for(const side of [-1,1]){
      bossPiece(g,bead,'#fff0cb',side*.132,.425,0,.066,.064,.092,'metal');
      const z=side>0?reach+.07:.096;
      g.beam(side*.127,.41,.01,side*.169,.32,z,.034,'#b57639');
    }
    node(g,0,.44,-.053,()=>bossPiece(g,accuserDrape,'#f8eed6',0,-.414,0,1.55,.47,1.15,'satin'),
      .42+.46*clamp(a.move)+.16*Math.sin(t*4.1));
    node(g,-.187,.338,.10,()=>{
      bossPiece(g,bead,'#dfac48',0,0,0,.035,.16,.14,'metal');
      bossPiece(g,bead,'#fff1bb',-.026,0,0,.019,.100,.088,'metal');
    },0,.56);
    g.beam(.15,.3,-.25+reach,.15,.42,.55+reach,.014,'#c9a46a');
    node(g,.15,.41,.52+reach,()=>bossPiece(g,crownLeaf,'#fff6d8',0,0,0,.81,.77,.75,'metal'),1.43);
  },.15*thrust+(a.rush?.22:0),-.18*thrust);
}
const fireSteed=bossLoft([[-.18,.054,.12],[-.14,.119,.252],[-.057,.158,.351],
  [.071,.165,.362],[.156,.118,.289],[.177,.031,.143]],11);
function heavenlyHost(g,a,t){
  // During rush combat holds phase still and supplies the remaining distance.
  const m=clamp(a.move),phase=beat(a)-(a.rush?.left||0)*1.72,bob=.039*m*Math.cos(phase)**2;
  if(a.upgraded){
    node(g,0,bob,0,()=>{
      bossPiece(g,fireSteed,'#cd4931',0,.485,0,1,1,1,'leather');
      bossPiece(g,bead,'#ef9958',0,.569,-.01,.161,.103,.247,'leather');
      node(g,0,.535,.234,()=>{
        g.beam(0,0,0,0,.257,.128,.095,'#dc572a');
        bossPiece(g,bead,'#f48038',0,.26,.16,.093,.117,.128,'leather');
        bossPiece(g,bead,'#e2682d',0,.193,.253,.077,.064,.113,'leather');
        for(const side of [-1,1]){
          bossPiece(g,crownLeaf,'#fff1ac',side*.058,.325,.11,.63,.58,.85,'metal');
          bossPiece(g,bead,'#fff5c4',side*.075,.274,.203,.019,.019,.031,'faceDetail');
        }
      },m*.15*Math.cos(phase)+(a.rush?.25:0));
      for(let i=0;i<4;i++)node(g,0,.789-.061*i,.303-.069*i,()=>
        bossPiece(g,crownLeaf,i%2?'#ff863c':'#ffdb76',0,0,0,1.38,1.10+.17*Math.sin(t*9+i),1.92),-.75);
      node(g,0,.544,-.295,()=>bossPiece(g,wispFlame,'#ff9c42',0,0,0,.61,1.69,.76,'satin'),
        -2.35+.47*m,.12*Math.cos(t*4.21));
    });
    for(const side of [-1,1])for(const front of [-1,1]){
      const x=side*.092,z=front*.226,k=side*front,step=k*m*.197*Math.sin(phase);
      const lift=.14*m*Math.max(0,k*Math.cos(phase))**2;
      const knee=.245+.56*lift,mid=z+.061*front+.51*step;
      g.beam(x,.47+bob,z,x,knee,mid,.046,'#b7492d');
      g.beam(x,knee,mid,x,.04+lift,z+step,.031,'#f5803c');
      bossPiece(g,bead,'#ffdc7a',x,.039+lift,z+step+.008,.044,.037,.062,'metal');
      if(front===1)g.beam(side*.08,.68+bob,0,side*.175,.475+bob,.011,.041,'#684350');
    }
    heavenlyRider(g,a,t,.435+bob);
  }else{
    for(const side of [-1,1]){
      const step=Math.sin(phase)*m*side*.126,lift=.065*m*Math.max(0,side*Math.cos(phase))**2;
      g.beam(side*.056,.22+bob,0,side*.069,.029+lift,step,.039,'#e9e2cc');
      bossPiece(g,bead,'#9c6136',side*.069,.025+lift,step+.02,.048,.029,.076,'leather');
    }
    heavenlyRider(g,a,t,bob);
  }
}
// The wing opens from the shoulder first. The overlapping flight feathers
// follow a fraction of a beat later, then fold on the recovery stroke.
function archangelFigure(g,a,t){
  const michael=a.upgraded,phase=t*3.41+offset(a),flap=Math.sin(phase),swing=arc(clamp(a.attack));
  const blade=michael?'#ff8a3c':'#fff6d8',glow=michael?'#ffd27a':'#fff1c2';
  node(g,0,.12+.065*Math.sin(phase-.8),.10*swing,()=>{
    bossPiece(g,royalSkirt,'#ded7c9',0,-.239,0,.62,.67,.53,'satin');
    bossPiece(g,hostChest,'#f4edd4',0,.181,0,1.43,1.24,1.14);
    bossPiece(g,lanternBezel,'#d6a640',0,.518,0,1.14,1.26,1,'metal');
    bossPiece(g,courtJewel,glow,0,.673,.141,1.05,1.39,.71,'metal');
    hostHead(g,.914,1.16,'#e9b969',blade);
    if(a.hostStage)hostPinions(g,a,t,.80,-.162,.17,.83);
    node(g,0,1.12,-.044,()=>bossPiece(g,lanternBezel,glow,0,0,0,1.51,.39,1.51,'metal'),.21+.048*flap);
    for(const side of [-1,1]){
      bossPiece(g,courtArmor,'#f8c764',side*.19,.70,0,.64,.72,.60,'metal');
      node(g,side*.13,.707,-.091,()=>{
        g.scale(side,1,1);
        for(let i=0;i<7;i++){
          const lag=.13*Math.sin(phase-.19*i);
          node(g,.016*i,.019*i,0,()=>bossPiece(g,hostFeather,i%2?'#ede2cc':'#fff9e3',0,0,0,1.61,.427+i*.056,1.58),
            -.29+lag,.09,-2.48+i*.243+lag);
        }
        node(g,0,.025,.031,()=>bossPiece(g,hostFeather,glow,0,0,0,1,.56,1.18,'metal'),-.27,0,-1.04);
      },-.10+.18*flap,side*.20,side*(.12+.26*flap-.31*swing));
      g.beam(side*.19,.676,.018,side*.227,.49,.18,.043,'#c6ae86');
      bossPiece(g,bead,glow,side*.227,.475,.187,.053,.061,.050,'metal');
    }
    node(g,.227,.49,.18,()=>{
      g.beam(0,0,0,0,.08,.75,.028,blade);
      g.beam(-.08,0,.02,.08,0,.02,.02,'#d6a640');
      if(michael)for(let i=0;i<3;i++)bossPiece(g,bead,'#ffb04a',0,.08+.04*Math.sin(t*12+i),.25+i*.2,.04,.085,.085,'metal');
    },-.14-.48*swing,.22-1.23*swing,0);
  },.14*swing,0,-.06*swing);
}
const summonDrawings={fly:flySwarm,frog,sheep,hail:hailCloud,host:heavenlyHost,archangel:archangelFigure};
function familiar(g,a,t){
  const phase=t*8.4+offset(a),flap=Math.sin(phase),strike=arc(clamp(a.attack)),lift=.77+.10*Math.sin(phase*.5)-.105*strike;
  node(g,0,lift,0,()=>{
    shaped(g,familiarBody,'#69847e','cloth');
    if(a.hostStage)hostPinions(g,a,t,.066,-.085,.063,.57);
    g.ball(0,-.032,.039,.103,.085,.133,'#dfd8b5');
    g.ball(0,.092,.124,.101,.090,.108,'#ebe4ca');
    shaped(g,familiarBeak,'#b68d55','metal');
    node(g,0,.027,-.17,()=>bossPiece(g,flightFeather,'#b1b8a1',0,0,0,.73,.78,.81),0,-.13,-.09);
    for(const s of [-1,1]){
      g.ball(s*.078,.113,.188,.016,.020,.017,'#333a38');
      g.ball(s*.083,.120,.196,.004,.005,.005,'#f6e7be');
      node(g,s*.069,.071,.175,()=>bossPiece(g,wyrmEye,'#9ba697',0,0,0,.56,.60,.50,'hair'),.27,s*.47,s*.18);
      node(g,s*.066,.025,-.025,()=>{
        g.scale(s,1,1);
        for(let i=0;i<5;i++)node(g,.092+i*.075,.005+i*.006,-.035-i*.023,()=>{
          g.scale(1,1,.58+i*.102);shaped(g,flightFeather,i%2?'#9bb2a7':'#819f98','cloth');
        },.19*Math.sin(phase-i*.22),-.22-i*.12,.15);
        shaped(g,familiarWing,'#b3c5b3','cloth');
      },.09*Math.sin(phase+.8),s*.12,s*(flap*.55+.26*strike));
      node(g,s*.035,.028,-.157,()=>{
        g.scale(s*.89,.92,.64);shaped(g,flightFeather,'#96aaa1','cloth');
      },.18,-s*.29,.0);
      g.beam(s*.037,-.060,.017,s*.052,-.10,-.052,.012,'#9f8769');
    }
  },.11*Math.cos(phase)+.22*strike);
}
