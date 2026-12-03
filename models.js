// Y is up and each character faces +Z at rest.
import {drawAdventurer,drawMountedAdventurer,drawSpectralHound,drawStoneGuard,expressionPose} from './sculpt.js';
import {linenRobe,drakeSkull,drakeHorn,drakeWing,drakeBody,drakeTail,drakeLimb} from './visual-meshes.js';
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
function leg(g,p,side,step,heavy){
  const swing=step*.66, bend=Math.max(0,step)*.70;
  node(g,side*.13,.92,0,()=>{
    g.beam(0,-.02,0,0,-.395,0,heavy?.113:.093,p.dark);
    node(g,0,-.39,0,()=>{
      g.beam(0,0,0,0,-.38,0,heavy?.100:.078,heavy?'#777977':p.dark);
      g.taper(0,-.29,0,.09,.083,.25,'#60473d',6);
      g.box(0,-.21,0,.175,.042,.153,p.trim);
      g.ball(0,-.38,.065,.103,.075,.166,'#493c37');
    },bend);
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
function head(g,p,a){
  const role=a.role,old=['john','elder','radiant','nicolas','balaam','antipas'].includes(role);
  const mood=expressionPose(a.expression);
  g.taper(0,1.64,0,.09,.095,.19,p.skin.shadow,7);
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
  if(old)beard(g,p,role==='john'||role==='radiant'||role==='balaam'||role==='antipas');
  if(old||role==='hero'){
    for(const s of [-1,1]){
      g.tri([s*.144,2.044,.105,s*.201,1.94,-.028,s*.172,old?1.699:1.85,.061],p.hair);
      if(old&&role!=='antipas')g.tri([s*.181,1.944,-.04,s*.144,1.743,-.148,s*.216,1.673,-.093],p.hair);
    }
  }
  if(role==='hero'||role==='smith'){
    g.tri([-.173,1.983,.104,-.065,2.093,.13,.074,1.99,.158],p.hair);
    g.tri([-.065,2.093,.13,.097,2.067,.11,.017,1.965,.178],p.hair);
    g.beam(-.141,2.025,-.114,-.177,1.995,.067,.029,p.trim);
  }
  if(role==='antipas'){
    for(const s of [-1,1]){
      g.tri([s*.157,2.073,.064,s*.198,1.979,.034,s*.166,1.879,.108],'#a99d91');
      g.tri([s*.102,1.802,.186,s*.118,1.739,.158,s*.031,1.667,.169],'#9e938c');
      g.beam(s*.052,1.815,.182,s*.116,1.831,.175,.012,'#9c897c');
    }
    g.beam(-.122,2.061,.109,.048,2.086,.097,.027,'#b9ada0');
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
  const R=a.role, armed=!a.peaceful&&(R==='hero'||R==='balak'||R==='antipas'), attack=clamp(a.attack), wind=clamp(a.windup), charge=clamp(a.charge);
  const swing=Math.sin(attack*Math.PI), reach=wind*.48+swing;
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
  if(hammer){up=-.31-.19*Math.sin(t*1.8);elbow=-.85-.09*Math.sin(t*1.8);spread=.23;}
  if(a.peaceful){const r=clamp(a.receive);up=-.15-r*.90;elbow=-.23-r*.58;spread=s*(.14-r*.20);}
  node(g,s*.274,1.535,.012,()=>{
    g.beam(0,0,0,s*.025,-.224,0,.086,p.tunic);
    if(R==='balak'||R==='nicolas'){
      g.ball(0,-.024,0,.125,.104,.122,R==='balak'?'#9c815f':p.cloak);
      g.taper(0,-.084,0,.114,.115,.027,p.trim,7);
    }
    node(g,s*.025,-.22,0,()=>{
      g.beam(0,0,0,0,-.202,0,.061,R==='smith'||R==='hero'||R==='antipas'?p.skin.base:p.light);
      g.taper(0,-.148,0,.064,.070,.072,R==='balak'?'#a19272':p.shaded,6);
      if(R==='antipas')g.taper(0,-.181,0,.067,.069,.043,p.cloak,7);
      g.ball(0,-.219,.006,.060,.072,.057,p.skin.base);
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
            1.24-up-elbow-swing*1.75,0,-.14);
        }else if(heldBow&&s<0){
          node(g,0,0,0,()=>bow(g,p,a.evolved,charge),-up-elbow,0,-.16);
        }else if(carryingStaff){
          node(g,0,0,0,()=>staff(g,p,R==='nicolas',R==='balaam'||R==='seer'),-up-elbow+.08,0,-.1);
        }else if(R==='balak'&&s<0){node(g,.01,-.009,.07,()=>shield(g,p),-up-elbow);}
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
  const m=clamp(a.move), dash=clamp(a.dash), atk=clamp(a.attack), wind=clamp(a.windup);
  const gait=Math.sin((a.phase||0)*TAU)*m, sway=Math.sin(t*2.1)*.011;
  const idle=.006*(1+Math.sin(t*2.5));
  const long=['john','radiant','elder','seer','nicolas','balaam'].includes(role);
  const heavy=role==='balak';const caster=role==='seer'||role==='balaam';
  const magnify={nicolas:1.15,balak:1.25,balaam:1.13,elder:.94,smith:1.07,seer:1.04,radiant:1.18,antipas:1.08}[role]||1;
  g.scale(magnify,magnify,magnify);
  if(caster&&role==='seer')g.translate(0,.095+Math.sin(t*2.3)*.044,0);
  g.translate(0,idle+Math.abs(gait)*.047-dash*.12,0);
  leg(g,p,-1,gait,heavy);leg(g,p,1,-gait,heavy);
  node(g,0,.92,0,()=>{
    g.translate(0,-.92,0);
    robe(g,p,long,heavy);
    if(role!=='smith'){
      cape(g,p,t,m+dash*.6,role==='hero'||role==='villager',-.024*gait);
      if(role==='hero'&&a.wings&&(dash>.035||a.showWings))wings(g,dash);
      g.ball(-.206,1.504,.162,.045,.045,.022,p.trim);
    }else{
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
      const u=[-.303,1.619,.112],v=[-.157,1.654,.198],w=[.181,1.176,.233],x=[.095,1.114,.220];
      const fold=[-.027,1.397,.257];
      g.tri([u,v,fold],p.cloak);g.tri([v,w,fold],p.cloak);
      g.tri([w,x,fold],p.cloak);g.tri([x,u,fold],p.cloak);
      g.ball(-.228,1.559,.005,.144,.083,.181,p.cloak);
      g.beam(...u,...x,.017,p.shaded);g.beam(...v,...w,.013,p.trim);
      g.ball(-.155,1.553,.188,.066,.063,.028,p.trim);
      kite(g,-.155,1.553,.219,.037,.039,'#39595c');
      g.taper(.261,.998,-.041,.075,.073,.283,'#885b49',8);
      g.taper(.261,1.148,-.041,.082,.079,.038,p.trim,8);
      g.taper(.261,.854,-.041,.083,.074,.035,p.trim,8);
      g.beam(.219,1.158,.084,.265,1.078,.029,.021,p.shaded);
    }
    if(role==='balak'){
      g.ball(0,1.395,.012,.319,.176,.207,'#907757');
      kite(g,0,1.40,.225,.102,.15,p.trim);
    }
    if(role==='balaam'||role==='nicolas'){
      g.box(0,1.345,.189,.104,.342,.025,p.tunic);
      kite(g,0,1.373,.211,.052,.067,p.trim);
    }
    node(g,0,1.66,0,()=>{
      g.translate(0,-1.66,0);
      if(role==='seer')hood(g,p);else head(g,p,a);
      if(role==='nicolas'||role==='balak')crown(g,p,role);
      if(role==='radiant')halo(g,t);
      if(role==='elder'||role==='villager'){
        g.taper(0,2.04,-.02,.203,.176,.094,p.cloak,9);
        g.tri([-.132,2.04,-.115,-.197,1.91,-.078,-.158,1.68,-.146],p.cloak);
      }
      if(role==='balaam'){
        g.taper(0,2.055,-.02,.209,.162,.10,p.cloak,8);
        kite(g,0,2.043,.193,.036,.058,p.trim);
      }
    },role==='john'?.105:0,Math.sin(t*1.18)*.045*(1-m));
    arms(g,p,a,-1,gait,t);arms(g,p,a,1,-gait,t);
  },m*.080+dash*.35+clamp(a.hit)*-.06,Math.sin(atk*Math.PI)*-.34, sway*(1-m)+gait*.033+wind*.047);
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
// Splintered growths keep the empowered silhouette visible during a charge.
function wrathGrowth(g,a,t){
  const hound=a.role==='shade',wisp=a.role==='wisp';
  const shoulder=wisp?.49+.09*Math.sin(t*7+a.id):hound?.63:1.48;
  const spread=wisp?.13:hound?.17:.29;
  const length=wisp?.24:hound?.34:.46;
  for(const side of [-1,1]){
    node(g,side*spread,shoulder,-.12,()=>{
      g.taper(0,length*.5,0,.105,.054,length,'#513245',5);
      g.taper(0,length*1.16,0,.058,.005,length*.35,a.windup?'#ffbf88':'#db785f',5);
    },-.6,0,-side*.54);
  }
}
const fieldOutfits={
  cinder_keeper:{base:'seer',weapon:'wand',cloth:'#865b4c',gold:'#eeb159'},
  chain_hound:{base:'shade',cloth:'#48596c',gold:'#c2b393'},
  spring_archer:{base:'seer',weapon:'bow',cloth:'#547f6d',gold:'#d4d98d'},
  furnace_keeper:{base:'warden',cloth:'#865449',gold:'#e6a275'},
  bell_keeper:{base:'seer',weapon:'sword',cloth:'#706d49',gold:'#d4b980'},
  gate_lancer:{base:'warden',cloth:'#495d80',gold:'#c0d1e9'},
  steam_oracle:{base:'seer',weapon:'wand',cloth:'#5a819a',gold:'#c2e8df'},
  mirror_echo:{base:'seer',weapon:'scales',cloth:'#707caa',gold:'#cddfff'},
  gilded_guard:{base:'warden',cloth:'#8d6554',gold:'#edc66d'},
  abyss_lantern:{base:'wisp',cloth:'#544a87',gold:'#dbc7fc'}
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

function lanternWisp(g,a,t,variant){
  const abyss=!!variant, phase=t*(abyss?5:7)+(a.id||0), wind=clamp(a.windup);
  const bob=(abyss?.60:.43)+(abyss?.041:.080)*Math.sin(phase);
  const patina=a.hit?'#d1aa74':a.tint||variant?.cloth||'#506170';
  const copper=variant?.gold||'#b8875a';
  const core=wind>.05?'#ffd19a':abyss?'#dbc2ff':'#d1e7ed';
  const mist=wind>.05?'#b35a55':abyss?'#8d68b6':'#678bab';
  const flare=.93+.073*Math.sin(phase*1.17);
  node(g,0,bob,0,()=>{
    if(abyss)g.scale(1.24,1.11,1.16);
    g.mesh(wispCup.positions,wispCup.normals,wispCup.indices,patina,'metal');
    g.taper(0,-.029,0,.183,.190,.019,copper,18);
    g.taper(0,-.162,0,.087,.085,.022,copper,14);
    // Two nested tongues leave the curved tip visible when the cast rises.
    node(g,0,.023+wind*.043,.008,()=>{
      g.scale(flare,.97+wind*.42,flare);
      g.mesh(wispFlame.positions,wispFlame.normals,wispFlame.indices,mist,'cloth');
      node(g,-.009,.014,.056,()=>{
        g.scale(.64,.73,.62);
        g.mesh(wispFlame.positions,wispFlame.normals,wispFlame.indices,core,'cloth');
      });
    },0,phase*.17,.10*Math.sin(phase));
    for(const side of [-1,1]){
      node(g,side*.025,-.014,-.015,()=>{
        g.scale(side,1,1);
        g.mesh(wispFin.positions,wispFin.normals,wispFin.indices,patina,'metal');
        for(const [x,y,z] of [[.148,-.01,.080],[.251,.040,.060],[.346,.106,.019]]){
          g.ball(x,y,z,.020,.025,.016,copper);
        }
        g.beam(.149,-.012,.074,.268,.053,.046,.012,copper);
        g.beam(.268,.053,.046,.391,.139,-.012,.009,copper);
      },-.06+wind*.17,-side*(.12+wind*.23),side*(.10*Math.sin(phase+side)+wind*.14));
    }
  },.048*Math.sin(t*2.7),.10*Math.sin(phase*.52),.06*Math.sin(phase*.60));
}
function fieldEnemy(g,a,t,outfit){
  const {base,weapon,cloth,gold}=outfit;
  const tint=a.tint||cloth,breath=.035*Math.sin(t*7+(a.id||0)),wind=clamp(a.windup);
  if(base==='wisp'){
    lanternWisp(g,a,t,outfit);
    return;
  }
  const costume={...a,role:base,weapon:weapon||a.weapon,tint};
  if(base==='warden')drawStoneGuard(g,costume,t);
  else if(base==='shade')drawSpectralHound(g,costume,t);
  else drawAdventurer(g,costume,t);
  const y=(base==='warden'?1.30:1.13)-.15*wind+breath;
  switch(a.role){
    case 'cinder_keeper':
      g.beam(-.31,y+.24,.28,-.48,y-.04,.37,.034,gold);
      g.taper(-.48,y-.141,.37,.14,.11,.21,'#644658',7);
      for(let i=0;i<5;i++){
        const ang=i*TAU/5,x=-.48+Math.sin(ang)*.113,z=.37+Math.cos(ang)*.113;
        g.beam(x,y-.21,z,x,y+.017,z,.012,gold);
      }
      g.taper(-.48,y-.10,.37,.074,.012,.22,'#ffc066',5);
      break;
    case 'chain_hound':
      ringMesh(g,[[.59,.23,.198,0,.29],[.666,.268,.23,0,.30],[.716,.22,.19,0,.33]],gold,8);
      for(let i=0;i<4;i++)chainLink(g,-.245-i*.034,.63-i*.108,.28-i*.127,.035,.058,gold);
      break;
    case 'spring_archer':
      g.beam(.22,.82,-.27,.48,1.83,-.27,.11,'#665344');
      for(const x of [.34,.43,.52])g.beam(x,1.55,-.27,x+.10,2.10,-.31,.016,gold);
      g.beam(.41,1.96,-.30,.51,2.03,-.31,.034,'#bcb1a8');
      break;
    case 'furnace_keeper':
      g.beam(.47,y-.65,.35,.67,y+.59,.26,.061,'#5d4843');
      g.box(.67,y+.58,.29,.71,.33,.32,'#6e5963');
      for(const end of [-1,1])g.box(.67+end*.35,y+.58,.29,.091,.34,.34,gold);
      break;
    case 'bell_keeper':
      g.beam(-.32,y+.10,.24,-.43,y+.38,.24,.038,'#5e494f');
      g.beam(-.43,y+.38,.24,-.52,y+.23,.28,.020,gold);
      g.taper(-.52,y+.12,.28,.22,.059,.26,gold,8);
      g.taper(-.52,y+.01,.28,.223,.208,.04,'#f5c98a',8);
      g.ball(-.52,y-.014,.29,.047,.048,.042,'#6b4e4c');
      break;
    case 'gate_lancer':
      g.beam(.44,y-.64,.37,.52,y+.52,.97,.051,'#715940');
      g.beam(.52,y+.50,.94,.56,y+.80,1.24,.055,gold);
      g.taper(-.44,y,.46,.29,.35,.12,'#536783',6);
      g.beam(-.47,y-.24,.53,-.47,y+.22,.53,.049,gold);
      break;
    case 'steam_oracle':
      for(const x of [-.40,.40]){
        g.taper(x,.99,-.24,.13,.21,.27,'#477a7c',8);
        g.taper(x,1.18,-.24,.21,.087,.18,gold,8);
        g.beam(x,1.30,-.24,x-.03,1.45+breath,-.30,.032,'#afded4');
      }
      break;
    case 'mirror_echo':
      for(const s of [-1,1]){
        g.tri([s*.17,1.65,-.17,s*.69,1.06,-.34,s*.29,.55,-.36],'#8b9ac1');
        g.beam(s*.18,1.65,-.17,s*.68,1.07,-.34,.019,gold);
      }
      break;
    case 'gilded_guard':
      for(const x of [-.48,.48]){
        g.taper(x,1.51,.10,.17,.12,.25,gold,5);
        g.taper(x,1.68,.10,.13,.017,.09,'#ffe4a2',4);
      }
      kite(g,0,1.24,.34,.235,.31,gold);kite(g,0,1.24,.352,.169,.24,'#94625a');
      break;
  }
}
function drawActor(g,a,t){
  const yaw=Number.isFinite(a.angle)?a.angle:0;
  node(g,a.x||0,a.y||0,a.z||0,()=>{
    if(a.modelScale&&a.modelScale!==1)g.scale(a.modelScale,a.modelScale,a.modelScale);
    if(a.wrath&&!a.boss)wrathGrowth(g,a,t);
    if(Object.hasOwn(fieldOutfits,a.role))fieldEnemy(g,a,t,fieldOutfits[a.role]);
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
    else if(a.role==='familiar')familiar(g,a,t);
    else if(Object.hasOwn(regal,a.role))courtModel(g,a,t);
    else humanoid(g,a,t);
  },0,yaw);
}

export function drawModel(g,a,t=0){
  if(a.role==='wisp'||a.role==='abyss_lantern')return drawActor(g,a,t);
  const draw=()=>g.ink?g.ink(()=>drawActor(g,a,t)):drawActor(g,a,t);
  if(a.role==='hero'&&g.illustrated)return g.illustrated(draw);
  return draw();
}

function chainLink(g,x,y,z,rx,ry,color){
  const points=circle(8);
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
    g.beam(x+a*rx,y+b*ry,z,x+c*rx,y+d*ry,z,.018,color);
  }
}

function talonWing(g,s,y,angle){
  node(g,s*.31,y,-.11,()=>{
    g.push();g.scale(s*2,1,1);
    g.mesh(drakeWing.positions,drakeWing.normals,drakeWing.indices,'#914254','leather');
    g.pop();
    const elbow=[s*1.02,1.02,-.25],root=[0,.13,0];
    const fingers=[[s*.62,.11,-.55],[s*1.25,.24,-.77],[s*1.76,.30,-.57],[s*2.19,.82,-.35]];
    g.beam(...root,...elbow,.076,'#b3665e');
    for(const [i,tip] of fingers.entries()){
      const joint=tip.map((n,k)=>elbow[k]+(n-elbow[k])*.65);
      joint[2]+=.022;
      g.beam(...elbow,...joint,i===3?.046:.034,'#ae605e');
      g.beam(...joint,...tip,i===3?.027:.016,'#c67467');
    }
    g.taper(s*1.02,1.095,-.25,.067,0,.22,'#d5a783',6);
  },angle,0,-s*.08);
}
function angelWing(g,s,t){
  node(g,s*.27,1.48,-.14,()=>{
    g.tri([0,0,0,s*1.10,1.07,-.21,s*1.29,.32,-.39],'#656479');
    for(let i=0;i<7;i++){
      const x=s*(.16+i*.15),y=.12+i*.123,w=.15+i*.045;
      g.tri([x,y,-.14,x+s*.203,y+.086,-.17,x+s*w,y-.68+i*.025,-.38],i%2?'#9993a0':'#77798b');
      g.beam(x+s*.05,y,-.132,x+s*w*.91,y-.53+i*.02,-.32,.011,'#c4a28d');
    }
  },Math.sin(t*1.6)*.075,0,-s*.07);
}
function drakeJoint(g,from,to,radius,color){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
  node(g,x,y,z,()=>{
    g.scale(radius,Math.hypot(dx,dy,dz),radius);
    g.mesh(drakeLimb.positions,drakeLimb.normals,drakeLimb.indices,color,'leather');
  },Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
}

function dragonHead(g,x,y,z,size,yaw,n,neckFrom,wind){
  drakeJoint(g,neckFrom,[x,y-.08*size,z-.19*size],.235*size,'#945052');
  node(g,x,y,z,()=>{
    g.scale(size,size,size);
    g.mesh(drakeSkull.positions,drakeSkull.normals,drakeSkull.indices,'#9f514d','leather');
    g.ball(0,-.168-.059*wind,.346,.128,.064,.240,'#603641');
    for(const s of [-1,1]){
      g.beam(s*.046,-.018,.557,s*.092,-.013,.532,.016,'#562e3b');
      g.beam(s*.142,-.013,.36,s*.223,.039,.144,.025,'#b36a5b');
    }
    // One gold diadem on each of the seven heads.
    ringMesh(g,[[.154,.214,.254],[.198,.218,.257]],GOLD,9);
    kite(g,0,.225,.247,.045,.045,'#ffde8c');
    for(const s of [-1,1]){
      g.beam(s*.081,.112,.307,s*.207,.141,.204,.030,'#552e3c');
      g.beam(s*.103,.115,.289,s*.186,.145,.235,.013,'#ffe398');
      g.taper(s*.136,-.15,.42,0,.031,.144,'#eed1a8',4);
      if(n<3||s>0){
        node(g,s*.153,.177,-.096,()=>{
          g.scale(s,1,1);
          g.mesh(drakeHorn.positions,drakeHorn.normals,drakeHorn.indices,'#e3b590','cloth');
        },-.19,0,-s*.23);
      }
    }
  },-.03-wind*.21,yaw);
}
function dragon(g,a,t){
  const m=clamp(a.move),sway=Math.sin(t*2.4),wave=Math.sin((a.phase||0)*TAU)*m,fire=clamp(a.windup);
  g.translate(0,.05*Math.abs(wave),0);
  node(g,0,1.245,0,()=>g.mesh(drakeBody.positions,drakeBody.normals,drakeBody.indices,'#9d504d','leather'));
  for(const s of [-1,1]){
    talonWing(g,s,1.69,Math.sin(t*2.2+s*.12)*.127+fire*.31);
    for(const front of [-1,1]){
      const x=s*(front>0?.46:.52),z=front*(.57+wave*.14*s);
      const hip=[x,1.29,z], knee=[x+s*.18,.57,z-.19], ankle=[x+s*.19,.18,z+.02];
      drakeJoint(g,hip,knee,.235,'#8f4b50');
      drakeJoint(g,knee,ankle,.158,'#a55d55');
      g.ball(x+s*.19,.137,z+.12,.166,.105,.252,'#934d4d');
      for(const c of [-1,0,1])g.beam(x+s*.19+c*.072,.12,z+.22,x+s*.19+c*.11,.065,z+.39,.026,'#e9be86');
    }
  }
  node(g,0,1.19,-.79,()=>{
    g.mesh(drakeTail.positions,drakeTail.normals,drakeTail.indices,'#925053','leather');
  },.075*Math.sin(t*1.48),.21*Math.sin(t*1.53));
  for(let i=0;i<7;i++){
    const n=i-3,abs=Math.abs(n),x=n*.404,y=2.87-.18*abs+sway*.052+(i%2)*.09,z=1.26-.30*abs+fire*.14;
    dragonHead(g,x,y,z,1.02-.107*abs,n*.22,i,[n*.127,1.66,.52],fire);
  }
}
function serpent(g,a,t){
  const lunge=Math.sin(clamp(a.attack)*Math.PI),wind=clamp(a.windup),phase=t*(a.move?3:1.6);
  const body=[];
  for(let i=0;i<22;i++){
    const s=i/21,u=s*Math.PI*2.13+.72;
    body.push([Math.sin(u)*(1.00-.41*s)+Math.sin(phase+i*.27)*.06,.16+.48*s+.96*s**4,Math.cos(u)*(.78-.33*s)+s*.25]);
  }
  body.push([body.at(-1)[0]*.94,1.69+.18*wind,.90+.40*lunge]);
  for(let i=1;i<body.length;i++){
    const s=i/(body.length-1),q=body[i],p=body[i-1],r=.076+.160*Math.sin(s*Math.PI*.75);
    g.beam(...p,...q,r,i%4===0?'#9b996f':'#657a6b');
  }
  // Broken lengths of the chain trail the coiled body near the abyss.
  for(let i=0;i<4;i++){
    const [x,y,z]=body[3+i*2];
    chainLink(g,x,y+.043,z+.10,i%2?.049:.105,.123,'#b49b77');
  }
  const [x,y,z]=body.at(-1);
  node(g,x,y,z,()=>{
    node(g,0,.04,.024,()=>{
      g.scale(.86,.63,.82);
      g.mesh(drakeSkull.positions,drakeSkull.normals,drakeSkull.indices,'#9a9c78','leather');
    });
    for(const s of [-1,1]){
      g.beam(s*.051,.083,.331,s*.166,.112,.249,.021,'#ffcb72');
      g.taper(s*.115,-.055,.257,0,.022,.113,'#ece1b7',4);
      g.beam(0,-.016,.45,s*.054,-.035,.62,.009,'#aa6062');
    }
  },-.12+.19*wind,Math.sin(t*1.35)*.18);
}
function sinCore(g,a,t){
  const y=1.31+Math.sin(t*2.15)*.16;
  node(g,0,y,0,()=>{
    g.rotateY(t*.63);
    if(a.falseIncarnation){
      // A hollow husk. The two halves separate as its last health drains away.
      const mood=expressionPose(a.expression);
      const gap=.10+.28*(1-clamp(a.hp/a.maxHp))+.09*(1-mood.eyes);
      for(const side of [-1,1])node(g,side*gap,0,0,()=>{
        g.scale(.64,1,.87);
        g.taper(0,-.25,0,.035,.46,.59,'#513847',5);
        g.taper(0,.22,0,.46,.05,.42,'#b47569',5);
      },0,0,-side*.18);
      for(let i=0;i<4;i++){
        const an=i*TAU/4+t*.45;
        g.taper(Math.sin(an)*.72,Math.cos(an*2)*.20,Math.cos(an)*.72,.095,.005,.36,'#eca981',4);
      }
      if(a.expression)g.ball(0,.036,.19,.042,.095*mood.eyes,.022,'#f6bd9e');
      return;
    }
    g.taper(0,-.31,0,.028,.53,.62,'#583957',5);
    g.taper(0,.28,0,.53,.074,.57,'#926078',5);
    for(let i=0;i<9;i++){
      const an=i*TAU/9+t*.44,rad=.76+(i%2)*.13;
      const x=Math.sin(an)*rad,z=Math.cos(an)*rad,h=Math.sin(an*2+t)*.49;
      g.taper(x,h,z,.048,.107,.197,'#a58591',5);
      g.taper(x,h+.144,z,.107,.004,.111,'#f4ba91',5);
      if(i%2===0)g.beam(0,0,0,x,h,z,.019,'#955976');
    }
  });
}
function diadem(g,p){
  for(let i=0;i<5;i++){
    const a=(i-2)*.53,x=Math.sin(a)*.215,z=Math.cos(a)*.145;
    g.beam(x,2.01,z,x*1.46,2.30-.035*Math.abs(i-2),z-.05,.018,p.trim);
    g.ball(x*1.46,2.30-.035*Math.abs(i-2),z-.05,.039,.047,.031,'#d4b193');
  }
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
  if(R==='fallen_angel'){
    for(const s of [-1,1])angelWing(g,s,t);
    humanoid(g,{...a,role:'balak',palette:regal.fallen_angel},t);
    for(const s of [-1,1]){
      chainLink(g,s*.34,.98,.129,.071,.089,'#b39176');
      chainLink(g,s*.36,.846,.129,.047,.080,'#747884');
    }
    return;
  }
  if(R==='jezebel'||R==='harlot'){
    const p=regal[R];node(g,0,0,0,()=>{
      humanoid(g,{...a,role:'villager',palette:p},t);
      ringMesh(g,[[.14,.445,.27],[.74,.325,.202],[1.10,.224,.152]],p.tunic,9);
      for(const s of [-1,1]){
        g.beam(s*.17,1.96,-.036,s*.239,1.47,-.084,.074,p.hair);
        g.ball(s*.177,1.814,.036,.025,.059,.024,p.trim);
      }
      if(R==='harlot'){
        diadem(g,p);
        for(let i=-4;i<=4;i++){
          g.ball(i*.048,1.40+.012*Math.abs(i),.211,.025,.026,.022,i%2?'#f8e6cb':'#d2a074');
        }
        g.taper(.34,1.033,.27,.095,.049,.045,GOLD,8);
        g.beam(.34,1.05,.27,.34,1.20,.27,.034,GOLD);
        g.taper(.34,1.28,.27,.050,.137,.15,GOLD,8);
        g.taper(.34,1.351,.27,.134,.13,.03,'#ffdea1',8);
      }else{
        // Inlaid fillet and small pendants inspired by Levantine ivory carving.
        ringMesh(g,[[1.997,.187,.165],[2.058,.190,.167]],p.trim,10);
        for(let i=-2;i<=2;i++){
          const x=i*.063,z=.159-.013*Math.abs(i);
          g.ball(x,2.029,z,.022,.018,.016,'#338497');
          g.beam(x,2.008,z,x,1.981,z+.006,.008,p.trim);
          g.ball(x,1.974,z+.006,.011,.016,.010,p.trim);
        }
        for(const s of [-1,1])g.tri([s*.29,1.45,-.1,s*.56,1.20,-.13,s*.36,.74,-.14],p.cloak);
      }
    });return;
  }
  humanoid(g,{...a,role:'balak',palette:regal[R]},t);
  const n=R==='ten_kings'?10:8;
  for(let i=0;i<n;i++){
    const ang=TAU*i/n+t*.17,rad=R==='ten_kings'?1.03:.56;
    const x=Math.sin(ang)*rad,z=Math.cos(ang)*rad,y=(R==='ten_kings'?1.40:2.72)+.10*Math.cos(ang*2);
    if(R==='ten_kings'){
      g.taper(x,y,z,.103,.103,.069,GOLD,5);g.taper(x,y+.071,z,.094,.033,.087,'#a38368',4);
    }else g.taper(x,y,z,.069,.013,.22,'#d4b081',5);
  }
}
function congregation(g,a,t){
  const mood=expressionPose(a.expression);
  for(let i=0;i<3;i++){
    const x=[0,-.48,.48][i],z=[.24,-.18,-.25][i],scale=[1.00,.73,.80][i];
    node(g,x,.10+Math.sin(t*1.69+i)*.055,z,()=>{
      g.scale(scale,scale,scale);
      const high=i===0?'#777084':'#55546b',low=i===0?'#4b485c':'#343748';
      ringMesh(g,[[.14,.275,.19],[.85,.19,.15],[1.31,.27,.18],[1.48,.14,.10]],low,7);
      const shackle='#8c8b98';
      chainLink(g,-.153,1.05,.177,.057,.086,shackle);
      chainLink(g,.147,1.05,.177,.057,.086,shackle);
      for(let k=0;k<3;k++)chainLink(g,(k-1)*.078,.90+Math.abs(k-1)*.035,.165,k%2?.039:.065,.042,'#676779');
      g.taper(0,1.59,0,.23,.13,.31,high,6);g.taper(0,1.82,-.012,.14,.016,.16,high,5);
      g.ball(0,1.59,.141,.102,.102,.068,'#2c2b39');
      if(a.expression){
        const slit=1.60+mood.brow*.5;
        for(const side of [-1,1])g.beam(side*.012,slit-mood.tilt*.028,.207,side*.073,slit+mood.tilt*.028,.198,.011*mood.eyes,'#e2ac91');
      }else g.beam(-.065,1.60,.198,.065,1.60,.198,.011,'#e2ac91');
    });
  }
}
function familiar(g,a,t){
  const flap=Math.sin(t*8.4),lift=.77+.13*Math.sin(t*3.44);
  g.translate(0,lift,0);g.ball(0,0,0,.13,.12,.21,'#a9c4ba');
  g.ball(0,.10,.108,.116,.109,.116,'#ede3bd');
  g.beam(0,.074,.18,0,.07,.30,.036,GOLD);
  for(const s of [-1,1]){
    g.ball(s*.087,.119,.163,.021,.02,.021,INK);
    node(g,s*.093,0,0,()=>{g.tri([0,0,.06,s*.63,.13,-.17,s*.33,.01,-.28],'#b8d9d1');g.tri([0,0,.07,s*.32,.01,-.28,0,-.02,-.175],'#859f9d');},0,0,s*flap*.45);
  }
}
