// All four landmarks share a south-facing interaction point. Their side
// pieces are paired so the two door approaches are equally wide.
const tau=2*Math.PI,side=[-1,1],gold='#edb852',rim='#ffe5a2',bronze='#9f603c';
const dark='#283248',blue='#256789',ivory='#f4daac',pine='#206366';
const center=-.65;
const signs={
  observatory:'천체 관측기',orchard:'석류나무',echoHall:'황금 수금',vault:'유리 성물함'
};
function at(g,x,y,z,angle,draw){
  g.push();g.translate(x,y,z);if(angle)g.rotateY(angle);
  draw();g.pop();
}
function disk(g,y,r,c,n=24,h=.042){g.taper(0,y,0,r,r,h,c,n)}
function trim(g,y,r,c,n=24){
  const d=tau/n;
  for(let i=0;i<n;i++)at(g,0,y,0,i*d,()=>g.box(0,0,r,i%3?.027:.055,.012,i%3?.092:.15,c));
}
// A shared, smooth brass hoop. The cross-section is round even edge-on.
function castHoop(){
  const p=[],v=[],index=[],n=36,m=6;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=tau*i/n,b=tau*j/m,s=Math.sin(a),c=Math.cos(a),r=1+.036*Math.cos(b);
    p.push(r*s,.036*Math.sin(b),r*c);
    v.push(s*Math.cos(b),Math.sin(b),c*Math.cos(b));
    const u=i*m+j,w=(i+1)%n*m+j,f=i*m+(j+1)%m,e=(i+1)%n*m+(j+1)%m;
    index.push(u,w,e,u,e,f);
  }
  return [p,v,index];
}
const hoop=castHoop();
function ring(g,r,c){
  g.push();g.scale(r,r,r);g.mesh(...hoop,c,'metal');g.pop();
}
function facet(g,r,h,colors){
  const point=(i,r,y)=>[Math.sin(i*tau/6)*r,y,Math.cos(i*tau/6)*r];
  for(let i=0;i<6;i++){
    const a=point(i,r,-.19*h),b=point(i+1,r,-.19*h),c=point(i+.50,r*.91,.22*h),d=point(i+1.5,r*.91,.22*h);
    const tint=j=>colors[(i+j)%colors.length];
    g.tri([[0,-h*.52,0],b,a],tint(2));g.tri([a,b,c],tint(1));
    g.tri([c,b,d],tint(0));g.tri([c,d,[0,h*.53,0]],tint(3));
  }
}
const ice=['#43abbc','#9ceae2','#4692ad','#ddfbfb','#70c6d4','#cff5ec'];
const honey=['#ec8a27',gold,'#ffd472','#fff5bb','#c17a36','#fff0a1'];
function gem(g,x,y,z,r,h,colors=ice,angle=0){
  at(g,x,y,z,angle,()=>facet(g,r,h,colors));
}
function glints(g,t,colors){
  for(let i=0;i<7;i++){
    const k=(t*.23+i/7)%1,a=t*.38+i*2.4;
    const r=.042*Math.sin(k*Math.PI),x=Math.sin(a)*1.45,z=Math.cos(a)*1.45;
    if(r<.001)continue;
    const y=.66+2.72*k;
    g.taper(x,y+r,z,r,0,r*2,colors[i%2],4);g.taper(x,y-r,z,0,r,r*2,colors[i%2],4);
  }
}

// The four approaches have a narrow border of matching inlays. Leave
// side aisles unobstructed and stop short of each gate's raised threshold.
function paths(g,kind,doors,canWalk){
  for(const d of doors){
    const end=Math.hypot(d.x,d.z)-1.90;
    const start=d.dx?4.78:d.dz<0?4.04:3.52;
    for(let u=start;u<end;u+=1.07)for(const s of side){
      const x=d.dx*u+d.dz*s*1.21,z=d.dz*u-d.dx*s*1.21;
      if(!canWalk(x,z,.44))continue;
      at(g,x,.064,z,Math.atan2(d.dx,d.dz),()=>{
        g.box(0,0,0,.026,.01,1.06,bronze);
        if(kind==='observatory'){
          g.taper(0,.012,0,.174,.174,.009,blue,8);
          for(let i=0;i<4;i++)at(g,0,.021,0,i*tau/4,()=>{
            g.tri([[-.076,0,0],[0,0,.243],[.076,0,0]],rim);
          });
        }else if(kind==='echoHall'){
          g.taper(0,.016,0,.107,.107,.021,gold,8);
          g.box(.104,.014,-.132,.032,.019,.31,rim);
          g.box(.169,.014,-.269,.16,.019,.063,gold);
        }else if(kind==='vault'){
          at(g,0,.012,0,Math.PI/4,()=>{
            g.box(0,0,0,.332,.012,.332,gold);g.box(0,.012,0,.268,.011,.268,pine);
            g.box(0,.021,0,.139,.011,.139,ice[3]);
          });
        }else{
          for(const k of side){
            const leaf=[.262*k,.014,-.298],outer=[.227*k,.014,-.09],inner=[.06*k,.014,-.11];
            g.tri([[0,.014,.18],...(k<0?[leaf,outer]:[outer,leaf])],'#8eab5d');
            g.tri([[0,.014,.18],...(k<0?[inner,leaf]:[leaf,inner])],'#78914f');
          }
          g.taper(0,.015,0,.095,.095,.012,'#e57245',7);
        }
      });
    }
  }
}

export function buildRareRoom(g,kind,{objects,rect,disk:obstacle,lightSpots,canWalk,doors=[]}){
  if(!Object.hasOwn(signs,kind))return;
  const hub=kind==='vault'?1.25:kind==='observatory'?1.18:1.06;
  const wing=kind==='echoHall'?3.13:kind==='orchard'?3.77:3.52;
  const back=kind==='orchard'?-.19:-1.94;
  const free=side.every(s=>canWalk(wing*s,back,1.62));
  g.markCombatOccluder?.(true);
  at(g,0,0,center,0,()=>{
    if(kind==='observatory')orrery(g);
    if(kind==='orchard')grove(g);
    if(kind==='echoHall')harp(g);
    if(kind==='vault')chalice(g);
  });
  obstacle(0,center,hub);
  paths(g,kind,doors,canWalk);
  if(free)for(const s of side){
    const x=wing*s;
    at(g,x,0,back,0,()=>{
      if(kind==='observatory'){sundial(g);obstacle(x,back,.64)}
      if(kind==='orchard'){garden(g);rect(x,back,1.36,3.12)}
      if(kind==='echoHall'){organ(g,s);rect(x,back,1.85,1.10)}
      if(kind==='vault'){shards(g,s);obstacle(x,back,.78)}
    });
    lightSpots.push({x,z:back,y:1.5,radius:4.1});
  }
  g.markCombatOccluder?.(false);
  lightSpots.push({x:0,z:center+.67,y:2.3,radius:5.24});
  objects.push({x:0,z:center+hub+.72,type:kind,label:signs[kind],signHeight:1.09});
}
export function animateRareRoom(g,kind,t,reduced,spent){
  if(!Object.hasOwn(signs,kind)||g.inView&&!g.inView(0,center,4.25,3.9))return;
  const clock=reduced||spent?0:t;
  g.markCombatOccluder?.(true);
  at(g,0,0,center,0,()=>{
    if(kind==='observatory')orbits(g,clock,spent);
    if(kind==='orchard'&&!spent)fruit(g,clock);
    if(kind==='echoHall'&&!spent)resonate(g,clock);
    if(kind==='vault'&&!spent)treasure(g,clock);
  });
  g.markCombatOccluder?.(false);
}

function orrery(g){
  for(const [y,r,c] of [[.051,2.74,bronze],[.059,2.67,dark],[.067,2.56,gold],[.073,2.53,'#193b62'],[.081,2.18,bronze],[.087,2.14,blue]])
    disk(g,y,r,c,48,.012);
  trim(g,.086,2.39,gold,48);
  for(let i=0;i<8;i++)at(g,0,.105,0,tau*(i+.5)/8,()=>{
    g.taper(0,0,1.91,.079,.079,.013,ivory,6);
    g.taper(.17,0,2.04,.029,.029,.013,'#acd7ef',6);
    g.taper(-.13,0,1.74,.03,.03,.013,'#acd7ef',6);
  });
  for(let i=0;i<16;i++)at(g,0,.10,0,tau*i/16,()=>{
    const r=i%4===0?2.49:i%2?1.74:2.16;
    g.tri([[-.35,0,.9],[0,0,r],[0,0,.96]],i%2?dark:rim);
    g.tri([[0,0,.96],[0,0,r],[.35,0,.9]],i%2?ivory:bronze);
  });
  for(const [y,r,h,c] of [[.176,1.18,.158,dark],[.29,1.05,.09,gold],[.43,.92,.20,blue],[.55,.98,.051,rim],[.61,.79,.076,bronze]])
    disk(g,y,r,c,16,h);
  for(let i=0;i<6;i++)at(g,0,0,0,i*tau/6,()=>{
    g.beam(0,.56,.58,0,1.25,1.08,.08,gold);
    g.box(0,.42,.91,.15,.186,.072,ivory);
  });
  at(g,0,1.23,0,0,()=>ring(g,1.08,gold));
  g.taper(0,.80,0,.44,.14,.41,dark,12);
  g.taper(0,1.02,0,.22,.22,.11,rim,12);
}
function sundial(g){
  disk(g,.14,.69,dark,10,.21);disk(g,.278,.59,gold,10,.067);
  g.taper(0,.675,0,.471,.31,.78,blue,10);
  for(let i=0;i<5;i++)at(g,0,0,0,i*tau/5,()=>g.beam(0,.26,.451,0,1.02,.335,.031,gold));
  disk(g,1.09,.51,bronze,12,.113);disk(g,1.17,.604,rim,24,.049);
  disk(g,1.193,.544,dark,24,.02);trim(g,1.209,.424,gold,12);
  g.tri([[-.23,1.21,.14],[0,1.56,-.06],[.07,1.21,-.21]],gold);
  g.beam(-.23,1.22,.14,0,1.56,-.06,.025,rim);
}
function orbits(g,t,spent){
  at(g,0,2.21,0,.36+t*.18,()=>{
    const c=spent?'#977964':gold;
    g.beam(0,-1.23,0,0,1.64,0,.035,c);
    g.ball(0,0,0,.457,.457,.457,spent?'#6b7b8b':'#ffc143');
    g.ball(0,1.59,0,.102,.102,.102,rim);
    for(const [i,tilt] of [Math.PI*.50,.42,-.75].entries()){
      const r=1.41-i*.233;
      g.push();g.rotateY(i*(.77+t*.194));g.rotateX(tilt);
      ring(g,r,spent?bronze:[gold,rim,'#76d9ec'][i]);
      g.rotateY(t*(.78+.18*i)+i*2);
      const a=.157-i*.022;
      g.ball(0,0,r,a,a,a,[ivory,'#55b9db','#eb7b42'][i]);
      g.ball(0,0,-r,a*.43,a*.43,a*.43,c);
      g.pop();
    }
  });
  if(!spent)glints(g,t,[rim,'#a1ebfa']);
}

// An old tree with a divided, curved trunk. Each branch ends in its own
// leaf cluster with an exposed fruit on the underside toward the player.
const olives=['#3a7d57','#65934c','#9db047','#2e6747'];
const wood='#7d482f',terra='#bd6940';
const limbs=[
  [-1.27,2.22,.20],[-.92,2.62,-.71],[.26,2.65,-.95],
  [1.17,2.51,-.32],[1.26,2.03,.64],[-.14,2.06,.86],
  [-.64,3.0,.34],[.62,3.22,.21],[.06,3.51,-.37]
];
function grove(g){
  for(const [y,r,c] of [[.052,2.75,wood],[.061,2.67,'#57784a'],[.072,2.54,'#2f6850'],[.08,1.68,'#5a8142']])
    disk(g,y,r,c,12,.013);
  for(let i=0;i<12;i++)at(g,0,.089,0,tau*i/12,()=>{
    g.tri([[0,.008,2.53],[.197,.008,1.93],[0,.008,1.51]],'#b5bc61');
    g.tri([[0,.008,2.53],[0,.008,1.51],[-.197,.008,1.93]],'#90a756');
    g.box(0,.014,2.24,.029,.015,.68,ivory);
  });
  for(const [y,r,c,h] of [[.162,1.12,terra,.14],[.29,1.008,wood,.12],[.39,1.095,ivory,.10],[.443,1.016,'#674431',.04]])
    disk(g,y,r,c,12,h);
  for(let i=0;i<7;i++)at(g,0,0,0,i*2.4,()=>{
    g.beam(0,.72,.08,0,.44,.88,.084,wood);g.ball(.32,.50,.72,.145,.10,.24,olives[i%4]);
  });
  g.taper(-.07,.67,0,.38,.22,.55,wood,9);
  g.beam(-.07,.74,0,-.21,1.36,.08,.226,wood);
  g.beam(-.21,1.36,.08,.16,1.82,-.06,.191,wood);
  g.beam(.16,1.82,-.06,-.07,2.66,-.18,.144,wood);
  for(const [i,[x,y,z]] of limbs.entries()){
    const start=i>5?[-.07,2.36,-.18]:[-.16,1.24,.065];
    const joint=[x*.82,y-.48,z*.56];
    g.beam(...start,...joint,.113,wood);g.beam(...joint,x,y,z,.086,wood);
    g.ball(x,y,z,.723,.468,.596,olives[i%2===0?0:3]);
    for(let j=0;j<5;j++){
      const a=tau*j/5+i;
      g.ball(x+Math.sin(a)*.428,y+.14+.103*Math.sin(a*2),z+Math.cos(a)*.307,
        .413,.31,.391,olives[(i+j+(j===2?1:0))%3]);
    }
    g.ball(x,y+.322,z,.486,.316,.392,olives[1+i%2]);
    // Narrow folded leaves keep a readable outline on the distant camera.
    for(let j=0;j<6;j++){
      const a=j*tau/6+i,h=.40+.088*Math.sin(3*i+j);
      at(g,x+.395*Math.sin(a),y+h,z+.38*Math.cos(a),a,()=>{
        g.rotateZ(.44);
        g.tri([[0,.07,0],[0,-.053,.44],[.16,.03,.21]],'#b8c854');
        g.tri([[0,.07,0],[-.15,.015,.21],[0,-.053,.44]],'#78a238');
      });
    }
  }
}
function garden(g){
  g.box(0,.186,0,1.36,.35,3.13,wood);g.box(0,.416,0,1.29,.19,3.05,terra);
  g.box(0,.54,0,1.398,.095,3.16,ivory);g.box(0,.59,0,1.17,.03,2.94,'#53372b');
  for(const s of side)for(let i=-2;i<=2;i++){
    const x=s*(.24+.048*Math.cos(i)),z=i*.56;
    g.ball(x,.70,z,.28,.194,.308,olives[(i+5+s)%4]);
    g.beam(x,.79,z,x+.08,.98,z,.025,pine);
    for(let j=0;j<5;j++){
      const a=tau*j/5,u=Math.sin(a),v=Math.cos(a);
      g.tri([[x+.08,.97,z],[x+.08+u*.17,1.08,z+v*.17],[x+.08+u*.14+v*.1,1.04,z+v*.14-u*.1]],i%2?'#fa9678':'#ffe6b7');
    }
    g.taper(x+.08,1.015,z,.029,.068,.083,gold,5);
  }
}
function fruit(g,t){
  for(const [i,[x,y,z]] of limbs.entries()){
    const sway=.05*Math.sin(t*1.62+i);
    at(g,x+.389,y+.245,z+.471,0,()=>{
      g.rotateZ(sway);
      g.beam(0,.123,0,0,-.21,0,.022,wood);
      g.ball(0,-.274,0,.176,.195,.18,i%2?'#ec4428':'#e94447');
      g.taper(0,-.473,0,.082,.044,.095,'#cb4626',5);
      g.ball(.075,-.221,.137,.038,.038,.029,'#ffbb69');
      g.tri([[0,-.10,0],[.188,-.128,.155],[.233,-.11,.04]],'#b8c854');
    });
    const a=t*.46+i*2.4,k=(i/9+t*.21)%1;
    at(g,x+Math.sin(a)*.59,y*(1-k)+.12,z+.68+Math.cos(a)*.44,a*3,()=>{
      g.rotateZ(Math.sin(i+t*3)*.51);
      g.tri([[-.07,0,.021],[0,.026,.125],[.062,0,-.018]],'#ffe4a4');
    });
  }
}

const purple='#614381',wine='#843b51',maple='#b04f32';
function harp(g){
  g.box(0,.052,.58,3.44,.023,5.98,wine);
  g.box(0,.069,.58,3.29,.018,5.88,gold);
  g.box(0,.086,.58,3.21,.018,5.82,purple);
  for(const s of side){
    g.box(s*1.446,.097,.57,.033,.012,5.82,ivory);
    for(let i=0;i<9;i++)at(g,s*1.24,.099,i*.608-1.906,Math.PI/4,()=>{
      g.box(0,0,0,.21,.012,.21,i%2?wine:gold);g.box(0,.01,0,.122,.012,.122,purple);
    });
  }
  for(const [y,r,h,c] of [[.144,1.06,.066,bronze],[.244,.936,.14,dark],[.344,.885,.061,gold]])
    disk(g,y,r,c,12,h);
  // The soundbox leans to the right. The neck bends around the strings.
  at(g,0,0,0,.43,()=>{
    const path=[[-1.06,3.38],[-.74,3.58],[-.31,3.39],[.09,3.05],[.52,2.90],[1.0,2.98],[1.35,3.25]];
    for(const s of side){
      for(let j=1;j<path.length;j++){
        const [x,y]=path[j-1],[u,v]=path[j];
        g.beam(x,y,s*.094,u,v,s*.094,.118,maple);
        g.beam(x,y+.043,s*.20,u,v+.043,s*.20,.031,gold);
      }
      g.beam(-.858,.49,s*.114,1.25,3.16,s*.114,.156,maple);
      g.beam(-.858,.49,s*.274,1.25,3.16,s*.274,.031,gold);
    }
    g.taper(-.90,1.94,0,.116,.144,2.96,bronze,12);
    for(const y of [.73,.91,3.07,3.28,3.56])g.taper(-.90,y,0,.205,.19,.069,gold,10);
    gem(g,-.9,3.84,0,.135,.476,honey);
    gem(g,1.31,3.25,0,.201,.482,honey);
    for(const s of side){
      g.beam(-.859,.584,s*.253,1.245,3.18,s*.253,.046,gold);
      for(let j=0;j<7;j++){
        const x=-.688+j*.278;
        gem(g,x,.54+(x+.86)*1.25,.291*s,.04,.16,honey,.31);
      }
    }
    g.box(-.456,.506,0,1.21,.249,.67,bronze);
    g.box(-.456,.57,0,1.24,.074,.698,gold);
    for(let i=0;i<11;i++){
      const x=-.68+i*.161,[u,v]=path.find(k=>k[0]>x),[a,b]=path[path.findIndex(k=>k[0]===u)-1];
      const top=b+(v-b)*(x-a)/(u-a),bottom=.49+(x+.858)*1.26;
      g.beam(x,bottom,0,x,top,0,i%3?.015:.023,i%3?ivory:gold);
      g.ball(x,top,.208,.046,.046,.05,gold);
    }
  });
}
function organ(g,s){
  g.box(0,.124,0,1.85,.241,1.10,bronze);g.box(0,.424,0,1.68,.37,.93,wine);
  g.box(0,.634,0,1.79,.119,1.041,ivory);
  for(let i=-2;i<=2;i++){
    const x=s*i*.31,h=2.22+i*.428;
    g.taper(x,.68+h*.5,0,.139,.139,h,gold,10);
    for(const y of [1.34,h+.6])g.taper(x,y,0,.157,.157,.085,bronze,10);
    g.taper(x,h+.69,0,.139,.161,.075,rim,10);g.taper(x,h+.732,0,.112,.112,.008,dark,10);
    g.box(x,1.51,.13,.12,.128,.029,dark);
    g.box(x,.412,.478,.214,.21,.032,purple);
  }
}
function resonate(g,t){
  at(g,0,0,0,.43,()=>{
    const k=(t*.57)%1;
    g.ball(-.68+1.57*k,2.90-.252*k,.056,.076,.076,.076,rim);
    for(let i=0;i<5;i++){
      const p=(t*.46+i*.2)%1;
      at(g,1.52+.568*Math.sin(i*11+t),1.12+p*2.54,.17,0,()=>{
        g.rotateZ(-.26);const h=.121*Math.sin(p*Math.PI);
        if(h<.004)return;
        g.box(0,0,0,h,h,.06,i%2?gold:'#ecb2eb');
        g.box(h*.39,h*.775,0,h*.19,h*1.52,.035,ivory);
      });
    }
  });
}
function chalice(g){
  at(g,0,0,0,Math.PI/4,()=>{
    for(const [y,r,c] of [[.05,4.66,dark],[.066,4.45,gold],[.075,4.39,pine],[.084,3.92,'#85d2c4'],[.091,3.83,dark]])
      g.box(0,y,0,r,.014,r,c);
    for(const s of side)for(const q of side){
      g.box(1.65*s,.107,1.65*q,.334,.013,.334,bronze);
      g.box(1.65*s,.12,1.65*q,.20,.012,.20,rim);
    }
  });
  for(let i=0;i<8;i++)at(g,0,.123,0,tau*i/8,()=>{
    const tip=i%2?1.72:2.38;
    g.tri([[0,0,1],[0,0,tip],[.338,0,1.26]],'#399ea2');
    g.tri([[0,0,1],[-.338,0,1.26],[0,0,tip]],'#7bc9c2');
    g.box(0,.009,.5+tip*.5,.018,.01,tip-1,gold);
  });
  for(const [y,r,h,c] of [[.21,1.23,.20,pine],[.345,1.18,.064,gold],[.459,.94,.168,blue],[.572,.965,.08,rim]])
    disk(g,y,r,c,8,h);
  g.taper(0,.853,0,.676,.52,.49,pine,10);
  g.taper(0,1.22,0,.52,.94,.307,blue,10);
  disk(g,1.388,.977,gold,10,.099);disk(g,1.443,.821,dark,10,.033);
  for(let i=0;i<8;i++)at(g,0,0,0,i*tau/8,()=>{
    g.beam(0,.52,.84,0,1.37,.89,.05,bronze);
    g.beam(0,.65,.78,0,1.37,1.06,.042,rim);
    g.push();g.translate(0,1.13,.987);g.rotateX(.45);facet(g,.165,1.14,ice);g.pop();
  });
}
function shards(g,s){
  disk(g,.189,.805,dark,8,.308);disk(g,.371,.779,gold,8,.067);disk(g,.473,.68,pine,8,.15);
  for(const [x,z,r,h] of [[0,-.1,.402,2.76],[-.40,.13,.289,1.58],[.38,.227,.272,1.129]]){
    g.push();g.translate(s*x,.403+h*.403,z);g.rotateZ(-s*x*.95);facet(g,r,h,ice);g.pop();
  }
  for(let i=0;i<8;i++)at(g,0,0,0,tau*i/8,()=>g.taper(0,.58,.67,.07,.03,.253,gold,6));
}
function treasure(g,t){
  const y=2.56+.108*Math.cos(1.88*t);
  gem(g,0,y,0,.712,1.912,honey,t*.58);
  at(g,0,y,0,t*.58,()=>{
    g.rotateZ(.24);ring(g,.937,ivory);
    for(let i=0;i<3;i++)gem(g,Math.sin(i*tau/3)*.94,0,Math.cos(i*tau/3)*.94,.107,.309,honey);
  });
  glints(g,t,[ivory,'#bcf7ff']);
}
