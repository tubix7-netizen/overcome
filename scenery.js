// Static environment dressing. Everything outside the play bounds is a continuous
// landscape at or below the foot of the retaining wall. Use with the static GPU batch.
import {dressSanctuary} from './sanctuary-light.js';
import {witnessBackdrop} from './antipas-geometry.js';

const TAU=Math.PI*2;
function rng(key){
  let state=2637;
  for(const ch of String(key))state=Math.imul(state^ch.charCodeAt(0),16777619);
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
const choose=(list,r)=>list[Math.floor(r()*list.length)];
const point=(x,y,z)=>[x,y,z];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function triangle(g,a,b,c,color){g.tri([...a,...b,...c],color)}
// Clockwise in X/Z coordinates when seen from below, so top faces point up.
function patch(g,x,y,z,rx,rz,colors,r,count=8,distortion=.20) {
  const points=[];
  const angle=r()*2;
  for(let i=0;i<count;i++) {
    const a=angle+TAU*i/count, n=1+(r()-.5)*distortion;
    points.push(point(x+Math.sin(a)*rx*n,y,z+Math.cos(a)*rz*n));
  }
  const c=typeof colors==='string'?colors:choose(colors,r);
  for(let i=0;i<count;i++)triangle(g,point(x,y,z),points[i],points[(i+1)%count],c);
}
function gridSurface(g,xCoords,zCoords,height,color,r,jitter){
  const rows=zCoords.map((z,j)=>xCoords.map((x,i)=>{
    const px=x+(i>0&&i<xCoords.length-1?(r()-.5)*jitter:0);
    const pz=z+(j>0&&j<zCoords.length-1?(r()-.5)*jitter:0);
    return point(px,height(px,pz),pz);
  }));
  for(let iz=1;iz<rows.length;iz++)for(let ix=1;ix<xCoords.length;ix++){
    const a=rows[iz-1][ix-1],b=rows[iz-1][ix],c=rows[iz][ix],d=rows[iz][ix-1];
    const tint=color((a[0]+c[0])*.5,(a[2]+c[2])*.5);
    triangle(g,a,d,b,tint);triangle(g,b,d,c,tint);
  }
}
const range=(a,b,step)=>{const out=[];for(let x=a;x<b;x+=step)out.push(x);return [...out,b]};
function rock(g,x,y,z,size,colors,r){
  const n=5+Math.floor(r()*3), low=[],high=[],rot=r()*2,stretch=.56+r()*.36;
  for(let i=0;i<n;i++){
    const a=rot+TAU*i/n,rad=size*(.78+r()*.28);
    low.push(point(x+Math.sin(a)*rad,y,z+Math.cos(a)*rad*stretch));
    high.push(point(x+Math.sin(a)*rad*.70+size*.16,y+size*(.28+r()*.39),z+Math.cos(a)*rad*stretch*.70));
  }
  const cap=point(x+size*.10,y+size*.61,z-.04);
  for(let i=0;i<n;i++){
    const j=(i+1)%n, side=choose(colors,r);
    triangle(g,low[i],low[j],high[j],side);triangle(g,low[i],high[j],high[i],side);
    triangle(g,high[i],high[j],cap,colors[1]);
  }
}
function herbs(g,x,y,z,r,count,color,scale) {
  for(let i=0;i<count;i++){
    const x0=x+(r()-.5)*.58*scale,z0=z+(r()-.5)*.38*scale,h=(.19+r()*.46)*scale,w=.04*scale;
    triangle(g,[x0-w,y,z0],[x0+(r()-.20)*.17*scale,y+h,z0-.06],[x0+w,y,z0+.02],choose(color,r));
  }
}
function pine(g,x,y,z,h,r,colors){
  const sway=.10+r()*.20;
  g.taper(x,y+h*.31,z,.085*h,.025*h,h*.62,'#514e43',6);
  for(let i=0;i<3;i++){
    const b=h*(.18-i*.038),level=.52+i*.15;
    g.ball(x+sway*i,y+h*level,z-i*.07,b,h*(.31-i*.027),b*.86,colors[i]);
    g.taper(x+sway*i,y+h*(level+.14),z-i*.07,b*.70,b*.09,h*(.31-i*.035),colors[i],9);
  }
}
function olive(g,x,y,z,h,r,colors) {
  const limbs=[[-.50,-.06],[.45,.10],[.04,-.44],[.08,.36]];
  g.taper(x,y+h*.24,z,.12*h,.07*h,h*.48,'#635747',7);
  for(let i=0;i<limbs.length;i++){
    const [dx,dz]=limbs[i],u=x+dx*h*.68,v=z+dz*h*.67;
    g.beam(x,y+h*.33,z,u,y+h*.66,v,h*.048,'#766750');
    g.ball(u,y+h*(.69+r()*.09),v,h*.32,h*.22,h*.29,colors[i%3]);
  }
}
const cypress=['#264549','#345751','#46695e'], olives=['#466764','#618377','#53736a'];
const rocks=['#465761','#7d969a','#647e86','#677c82'];
const herb=['#4f655f','#727f68','#89946e'];
function outsideHeight(x,z,wx,wz,village){
  const off=Math.max(Math.abs(x)-wx,Math.abs(z)-wz,0);
  const shore=(Math.sin(x*.19+z*.09)+Math.cos(z*.22-x*.13))*.52;
  if(!village)return -1.0-Math.min(off*.55,3.8)+shore*.20;
  const highlands=clamp((-z-8)/22,0,1)*clamp((off-3)/10,0,1);
  return -.36-Math.min(off*.27,2.2)+shore*clamp(off*.2,0,1)+highlands*(5.5+1.6*Math.sin(x*.27));
}
const districtGround={
  ephesus:['#435954','#4a6258','#576c62'],smyrna:['#254c61','#29566b','#305e71'],
  pergamum:['#514552','#604b53','#695359'],thyatira:['#55434c','#655051','#705652'],
  sardis:['#3b5047','#495b4a','#576451'],philadelphia:['#575263','#665d6c','#726675'],
  laodicea:['#58716e','#74827a','#7b9184'],inner:['#263448','#34455d','#40536d'],
  babylon:['#503640','#61444a','#71554e'],spirit:['#1f2e45','#2b405b','#3e536d']
};
function foundation(g,w,r,village){
  const wx=w.bounds.halfX+(village?.20:.05),wz=w.bounds.halfZ+(village?.20:.05);
  const altitude=(x,z)=>outsideHeight(x,z,wx,wz,village);
  const land=['#435c62','#526c6b','#4a6669','#60776f','#49636a','#567476'];
  const deep=['#20334b','#2a4157','#253b51','#25354d'];
  const continent=(x,z)=> {
    if(village && x>wx+2+Math.sin(z*.23)*1.9 && z>3)return choose(deep,r);
    if(w.court)return choose(w.wrath?['#483940','#563d43','#62474b']:districtGround[w.church],r);
    if(!village)return choose(w.church==='pergamum'?['#34364e','#3d3b54','#343c50','#38445a']:deep,r);
    const h=clamp(Math.floor(2.6+1.3*Math.sin(.18*x)-1.1*Math.cos(.31*z)),0,5);
    return land[h];
  };
  gridSurface(g,range(-58,58,3.7),range(-53,53,3.7),altitude,continent,r,1.3);
  if(w.court)return altitude;
  // The stone face overlays the existing vertical foundation, transitioning into talus.
  for(let side=0;side<4;side++){
    const along=side<2,sgn=side%2===0?-1:1,length=along?wx:wz;
    const at=(u,offset,y)=>along?point(u,y,sgn*(wz+offset)):point(sgn*(wx+offset),y,u);
    const crest=[],shelf=[],toe=[];
    for(let u=-length;u<length+1.1;u+=1.04){
      const a=Math.min(u,length),d=.58+r()*1.02;
      crest.push(at(a,.02,-.12-r()*.11));shelf.push(at(a,.19+r()*.26,-.40-r()*.23));
      toe.push(at(a,d,-.72-r()*.31));
    }
    for(let i=1;i<crest.length;i++){
      const tint=choose(village?rocks:deep,r);
      triangle(g,crest[i-1],crest[i],shelf[i],tint);triangle(g,crest[i-1],shelf[i],shelf[i-1],tint);
      triangle(g,shelf[i-1],shelf[i],toe[i],deep[i%deep.length]);triangle(g,shelf[i-1],toe[i],toe[i-1],deep[i%deep.length]);
    }
  }
  // Clustered silhouette with different height bands. Foreground stays below knee height.
  const clusters=village?[
    [-28,-18,5],[-22,-23,6],[-12,-24,5],[-2,-24,4],[10,-24,6],[25,-23,4],
    [-29,-10,6],[-29,6,4],[28,-2,4],[-23,23,3],[-6,23,3],[15,23,1],[-32,-29,4],[28,-26,5]
  ]:[[-14,-10,3],[-6,-13,2],[5,-14,2],[14,-11,3],[-14,3,2],[14,3,1]];
  for(const [cx,cz,n] of clusters){
    for(let i=0;i<n;i++){
      const x=cx*1.5+(r()-.5)*4.4,z=cz*1.5+(r()-.5)*3.3;
      if(Math.abs(x)<wx+.8&&Math.abs(z)<wz+.8)continue;
      const y=altitude(x,z),front=clamp((x*.50+z*.86-7)/10,0,1);
      const h=(village?2.5+r()*3.8:2.0+r()*1.9)*(1-front*.83);
      if(i%3===0)olive(g,x,y,z,h,r,olives);else pine(g,x,y,z,h,r,cypress);
      if(i%2===0)rock(g,x-.6,y-.1,z+.48,.48+r()*.7,rocks,r);
    }
  }
  return altitude;
}
function oldStoneRoad(g,x,z,w,d,r){
  const cols=Math.ceil(w/.85),rows=Math.ceil(d/.59),unit=w/cols,depth=d/rows;
  const tints=['#909c97','#869891','#a2a99e','#acada0','#8b9e9e','#a6aba0'];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const xx=x-w/2+(i+.5)*unit,zz=z-d/2+(j+.5)*depth;
    const offset=j%2?.18:-.18;
    if(Math.abs(xx+offset-x)>w/2-unit*.36||r()<.17)continue;
    patch(g,xx+offset,.056,zz,.44*unit,.41*depth,tints,r,6,.13);
  }
}

function villageFootpath(g,r,from,to){
  const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz);
  const acrossX=dz/length,acrossZ=-dx/length;
  const cobbles=['#8a8975','#9a947c','#aba08b','#858b77'];
  const stations=Math.ceil(length/.46);
  for(let i=0;i<stations;i++){
    const p=(i+.5)/stations,x=from[0]+p*dx,z=from[1]+p*dz;
    patch(g,x,.046,z,.50,.38,'#8c846a',r,7,.15);
    for(const side of [-1,1]){
      const rim=side*(.45+r()*.12);
      if(r()<.16)continue;
      patch(g,x+acrossX*rim,.050,z+acrossZ*rim,.16+r()*.06,.13+r()*.06,cobbles,r,5,.23);
    }
    if(i%2===0)patch(g,x,.052,z,.25,.16,cobbles,r,6,.20);
  }
}

function villageLand(g,r,altitude,{bounds,canal}) {
  // Keep the stone on paths and let the outdoor earth material show between them.
  const {halfX}=bounds;
  oldStoneRoad(g,0,-1.45,3.40,32.6,r);
  const crossing=canal.east+2.85;
  oldStoneRoad(g,(crossing-17)/2,-4.15,crossing+17,3.03,r);
  oldStoneRoad(g,-17,1.6,2.38,13.2,r);oldStoneRoad(g,19.36,-4.15,2.3,6.22,r);
  oldStoneRoad(g,-8.2,-15.4,2.12,4.2,r);oldStoneRoad(g,8.6,-14.0,2.28,5.4,r);
  oldStoneRoad(g,-9.6,13.3,1.98,4.4,r);oldStoneRoad(g,9.9,11.9,7.12,2.1,r);
  // The twinned runs of cobbles distinguish the orchard, apothecary,
  // chapel garden, press and the pilgrim's front step from open grass.
  const lane=rng('village station footpaths'),quayZ=canal.footbridgeZ;
  const lanes=[
    [[-1.72,3.4],[-5.6,3.86],[-7.58,3.68],[-10.8,3.20],[-14.45,3.18],[-16.93,2.58]],
    [[1.72,2.24],[5.75,1.88],[8.56,1.63],[10.19,.47],[12.22,-.26],[13.49,-.43],[14.27,-2.96]],
    [[-4.61,-5.38],[-5.32,-7.64]],
    [[5.34,-5.36],[5.96,-7.68],[5.86,-10.68],[5.64,-12.64]],
    [[-2.90,10.25],[-5.44,10.08],[-8.43,11.65],[-10.24,11.80],[-13.0,11.94],[-15.39,11.83],[-17.95,11.18],[-18.86,9.08],[-17.32,7.25]],
    [[1.61,9.51],[3.66,10.75],[5.44,11.29],[6.46,10.99]],
    [[1.6,11.9],[5.4,12.8],[8.4,11.93]],
    [[10.07,11.63],[11.26,10.13],[12.22,10.10]],
    [[13.15,11.85],[14.8,quayZ]],[[17.68,quayZ],[19.18,quayZ],[19.38,-1.94]]
  ];
  for(const road of lanes){
    for(let i=1;i<road.length;i++)villageFootpath(g,lane,road[i-1],road[i]);
  }
  // Crescent of herringbone inlay at the central plaza, defining a place to gather.
  for(let i=0;i<48;i++){
    const angle=i*TAU/48,rr=2.60+(i%2)*.19;
    const x=Math.sin(angle)*rr,z=1+Math.cos(angle)*rr;
    patch(g,x,.068,z,.15,.12,i%5===0?'#c39d62':'#84938a',r,4,.05);
  }
  for(const [x,z,rx,rz] of [[-4.2,-.3,2.3,1.36],[-11,6.5,3.1,2.6],[6.9,5.22,2.12,.95],[9.85,4.3,.83,1.38],[-10,-9.5,3.7,1.7],[-14,9,1.84,1.03],[13,-10,2.8,1.92],[-7,-8.6,1.52,1.16],[-21.7,-14.4,2.85,2.8],[-21.3,14.6,2.5,2.3],[7.2,16.2,3.4,2.05],[20.2,-10.0,2.7,2.05],[15.7,-17,2.38,1.7]]){
    patch(g,x,.02,z,rx,rz,'#647752',r,11,.38);
    for(let j=0;j<6;j++){
      const a=r()*TAU,u=x+Math.sin(a)*rx*.90,v=z+Math.cos(a)*rz*.85;
      herbs(g,u,.035,v,r,4,herb,.65+r()*.4);
    }
  }
  // Herbs grow along the garden walls and the outer lanes.
  for(const [x,z] of [[-4.9,7.65],[3.8,6.35],[-10.3,-1.8],[8,-6.5],[-12.63,10.08],[9.12,8.86],[-17.67,-8.42],[6.04,-15.51]]){
    patch(g,x,.027,z,1.65,.69,'#606d4b',r,12,.28);
    for(let j=0;j<9;j++){
      const u=x+(r()-.5)*2.90,v=z+(r()-.5)*.97;
      herbs(g,u,.034,v,r,5,['#718061','#879976','#929b73'],.67);
      if(j%3===0)rock(g,u,.022,v,.17+r()*.12,rocks,r);
    }
  }
  // Terraced rows of vines mark the agricultural land beyond the chapel.
  for(let row=0;row<3;row++){
    const z=-19.25-row*1.70;
    for(let i=-5;i<=4;i++){
      const x=i*1.18+2,y=altitude(x,z);
      g.beam(x,y,z,x,y+.94,z,.07,'#76654d');
      if(i<4){
        const y2=altitude(x+1.18,z);
        g.beam(x,y+.64,z,x+1.18,y2+.64,z,.04,'#796447');
        g.ball(x+.61,(y+y2)*.5+.62,z,.66,.31,.33,choose(olives,r));
      }
    }
  }
  // Quay and sunlit wakes on the part of the coast visible from the eastern gate.
  const waves=['#527579','#628088','#7a9393','#4b6d77'];
  for(let i=0;i<46;i++){
    const x=halfX+3+r()*18,z=3+r()*29,y=altitude(x,z)+.12;
    g.tri([x,y,z,x+1.2+r()*1.1,y,z+.09,x+.35,y,z+.14],choose(waves,r));
  }
}
function dungeonRuins(g,w,r,altitude){
  const red=['pergamum','babylon','thyatira'].includes(w.church),dark=red?'#524757':'#3d5266',stone=red?'#897478':'#647f87';
  // A sunken colonnade continues beyond the room. Its broken bays frame the arena.
  for(let i=0;i<8;i++){
    const x=-16.5+i*4.65,z=-w.bounds.halfZ-5.7+Math.sin(i*.65)*.80;
    const y=altitude(x,z),h=(i===3||i===5?1.95:4.5+r()*1.2);
    g.box(x,y+.18,z,1.84,.36,1.73,dark);
    g.taper(x,y+h*.48,z,.63,.45,h,stone,9);
    if(h>3){
      g.box(x,y+h,z,1.50,.32,1.41,stone);
      g.box(x,y+h+.27,z,1.72,.23,1.55,dark);
      if(i===0||i===6)g.box(x+2.32,y+h+.57,z,5.65,.63,1.48,stone);
    }
    rock(g,x+.83,y,z+1.1,.71+r()*.65,rocks,r);
  }
  // Worn washes collect beside wall footings; the combat floor holds quieter values.
  const patina=red?['#554b59','#65545e','#594856']:['#425762','#4a6268','#3b5263'];
  const {halfX,halfZ}=w.bounds;
  for(let i=0;i<38;i++){
    const edge=i%4,side=edge%2?1:-1,offset=.70+r()*.23;
    const x=edge<2?side*halfX*offset:(r()-.5)*halfX*1.90;
    const z=edge<2?(r()-.5)*halfZ*1.90:side*halfZ*offset;
    const rx=.36+r()*.83,rz=.20+r()*.47;
    if(!w.canWalk(x,z,Math.max(rx,rz)+.09))continue;
    patch(g,x,.014,z,rx,rz,patina,r,10,.38);
    if(i%3===0)herbs(g,x,.021,z,r,3,herb,.33);
  }
  // Threshold mosaics are flush with the floor; a dark stone socket outlines the brass center.
  for(const door of w.doors){
    const tx=-door.dz,tz=door.dx;
    for(let side of [-1,1])for(let i=0;i<4;i++){
      const d=1.24+i*.38;
      const x=door.x-door.dx*d+tx*side*.86,z=door.z-door.dz*d+tz*side*.86;
      if(!w.canWalk(x,z,.20))continue;
      patch(g,x,.029,z,.126,.126,i===0?'#a58d5c':stone,r,4,.03);
    }
    const x=door.x-door.dx*2.32,z=door.z-door.dz*2.32;
    if(w.canWalk(x,z,.40))patch(g,x,.035,z,.30,.30,'#a58d5c',r,4,.02);
  }
}
// The skyline continues the building trade of each city beyond its playable
// contour. Keep high forms to the back of the camera and away from the gates.
function districtHorizon(g,w,r,altitude){
  const {halfX,halfZ}=w.bounds,hot=w.wrath;
  for(let i=0;i<8;i++){
    const x=(i-3.5)*3.86,z=-halfZ-4.6-Math.cos(i*.91)*2.1,y=altitude(x,z);
    if(w.church==='ephesus'){
      // A second theatre terrace cut into the hillside.
      for(let j=0;j<3;j++){
        g.box(x,y+.42+j*.68,z-j*.82,3.91,.82,.91,j%2?'#758784':'#9a9f90');
        g.box(x,y+.85+j*.68,z-j*.82,3.96,.16,1.09,'#bdbaa5');
      }
      if(i%3!==1)pine(g,x+.59,y+1.94,z-2.1,2.3+r()*1.9,r,hot?['#554143','#735047','#845c46']:cypress);
    }else if(w.church==='smyrna'){
      // Trading boats ride low between the crane jibs.
      const h=1.95+r()*1.2;
      g.taper(x,y+.32,z,.86,1.13,.58,'#715a48',7);
      g.beam(x,y+.58,z,x,y+h+.83,z,.069,'#80684e');
      g.tri([[x-.86,y+1.11,z+.55],[x,y+h+.62,z],[x+.72,y+1.08,z+.14]],hot?'#955a4b':'#c8bea3');
      for(let j=0;j<3;j++)g.box(x-1.4+r(),y+.08,z+1+r(),1.8+r(),.05,.067,'#87a9aa');
    }else if(w.church==='pergamum'){
      // The knife-edged ridge climbs to a small torch citadel.
      const h=2.2+1.9*Math.sin(i*1.29)**2;
      g.taper(x,y+h*.46,z,2.56,1.44,h,'#74626a',5);
      g.taper(x,y+h,z,1.54,1.38,.38,'#a08d80',5);
      if(i%3===1){
        g.box(x,y+h+.80,z,1.42,1.6,1.23,'#937a74');
        g.taper(x,y+h+1.93,z,1.03,.05,.83,'#b08160',4);
      }
    }else if(w.church==='thyatira'){
      const h=2.5+Math.sin(i*1.3)*.65;
      g.box(x,y+.77,z,3.59,1.55,2.54,'#8d6d63');
      g.taper(x,y+1.72,z,1.92,1.35,.55,'#976b60',4);
      g.taper(x-.82,y+1.7+h*.5,z,.44,.29,h,'#b0876e',7);
      g.taper(x-.82,y+1.7+h,z,.35,.39,.22,'#6a5354',7);
    }else if(w.church==='sardis'){
      const h=1.3+.6*Math.cos(i*1.8);
      g.box(x,y+h/2,z,3.94,h,1.22,'#718073');
      for(const a of [-1.46,-.43,.65])g.box(x+a,y+h+.22,z,.47,.47,1.25,'#99a18b');
      if(i%2===0)olive(g,x+.8,y,z-1.9,3.4+r()*1.5,r,hot?['#654943','#8c584a','#664c45']:olives);
    }else if(w.church==='philadelphia'){
      const h=2.5+.38*(i%2);
      for(const a of [-1.48,1.48]){
        g.taper(x+a,y+h*.5,z,.31,.20,h,'#a39a98',8);
        g.beam(x+a,y+h,z,x,y+h+.93,z,.205,'#b9aa99');
      }
      if(i%2===0)g.taper(x,y+h+1.04,z,.26,.18,.47,'#aa8b64',5);
    }else if(w.church==='inner'){
      const h=3.14+.19*(i%3);
      g.box(x,y+h*.5,z,2.72,h,.43,'#415370');
      g.box(x,y+h*.54,z+.226,2.11,h*.73,.04,'#687f98');
      g.beam(x-.76,y+h*.22,z+.26,x+.79,y+h*.76,z+.26,.028,'#94a7be');
    }else if(w.church==='babylon'){
      for(let tier=0;tier<4;tier++){
        const width=4.1-tier*.38;
        g.box(x,y+.45+tier*.85,z-tier*.34,width,.91,2.85-tier*.46,tier%2?'#8b6f62':'#71554e');
        g.box(x,y+.94+tier*.85,z-tier*.34,width+.06,.09,2.89-tier*.46,'#a6876a');
      }
    }else if(w.church==='spirit'){
      const h=3.2+1.1*Math.cos(i*.91)**2;
      g.taper(x,y+h*.51,z,.81,.30,h,'#536482',4);
      g.taper(x,y+h+.22,z,.31,.02,.61,'#9aadc6',4);
    }else{
      const h=3.44+i*.075;
      g.box(x,y+h*.48,z,.89,h,1.28,'#9bada1');
      for(const s of [-1,1])g.beam(x+s*.31,y+h-.81,z,x+s*1.94,y+h+.16,z,.29,'#acb9a7');
      g.box(x,y+h+.36,z,3.92,.46,1.33,'#c7c7ae');
      g.box(x,y+h+.65,z,3.92,.12,1.39,'#8d9f95');
    }
  }
}

function groundLine(g,x,z,u,v,width,tint,y=.021){
  g.push();g.translate((x+u)/2,y,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
  g.box(0,0,0,width,.013,Math.hypot(u-x,v-z),tint);g.pop();
}
function districtPaving(g,w,r){
  const {halfX,halfZ}=w.bounds;
  const combat=['normal','elite','mid','boss'].includes(w.kind);
  const stone=({ephesus:'#8d9b89',smyrna:'#80969a',pergamum:'#aa8b76',thyatira:'#9b7d76',sardis:'#849178',
    philadelphia:'#b1a28d',laodicea:'#92b5a6',inner:'#7890ac',babylon:'#a17d69',spirit:'#a2b9d0'})[w.church];
  // Flush patterns can run through doors and under moving actors. Clip small
  // pieces against their entire length so flat decoration never bridges a pit.
  const line=(x,z,u,v,width=.065,col=stone,y=.021)=>{
    // On battle floors the larger processional inlay already occupies the centre.
    if(combat&&y<.07&&Math.abs((x+u)/2)<halfX*.39&&Math.abs((z+v)/2)<halfZ*.44)return;
    const d=Math.hypot(u-x,v-z);
    for(let i=0,n=Math.max(1,Math.ceil(d/.58));i<=n;i++){
      const f=i/n;
      if(!w.canWalk(x+(u-x)*f,z+(v-z)*f,width*.53+.02))return;
    }
    groundLine(g,x,z,u,v,width,col,y);
  };
  if(w.roomPlan||w.kind==='entry'){
    // These rooms already have continuous inlays following their own axes.
  }else if(w.church==='ephesus'){
    for(const side of [-1,1])for(let i=-7;i<=7;i++){
      const z=i*.94,x=side*1.42;
      line(x,z,x,z+.82,.080);
      line(x,z,side*2.14,z,.11);
      if(i%2===0)line(side*2.14,z,side*2.14,z+.82,.045);
    }
  }else if(w.church==='smyrna'){
    for(let i=-11;i<=11;i++){
      const z=i*.82;
      for(const s of [-1,1]){
        line(s*1.48,z,s*1.48,z+.82,.14,'#806f5b');
        line(s*1.47,z,s*.05,z+.13,.16,i%3?'#837768':'#948372');
      }
    }
  }else if(w.church==='pergamum'){
    for(let i=-7;i<=7;i++)for(const s of [-1,1]){
      const z=i*1.43;
      line(0,z+.53,s*1.50,z-.42,.10,i%3===0?'#bc986f':stone);
      line(s*1.50,z-.42,s*2.14,z-.42,.07);
    }
  }else if(w.church==='thyatira'){
    for(let i=-5;i<=5;i++)for(const s of [-1,1]){
      const x=i*1.83,z=s*1.42;
      line(x,z,x+1.34,z,.15,'#945e63');
      line(x+.3,z+.22,x+1.51,z+.22,.08,stone);
      for(const off of [.12,.39,.66])line(x+off,z-.21,x+off+.47,z+.35,.046,'#b38e66');
    }
  }else if(w.church==='sardis'){
    for(let i=0;i<65;i++){
      const x=(r()-.5)*halfX*1.67,z=(r()-.5)*halfZ*1.81;
      const size=.35+r()*.65;
      if(w.canWalk(x,z,size+.04))patch(g,x,.021,z,size,size*.48,i%3?'#687968':'#829078',r,5,.5);
    }
  }else if(w.church==='philadelphia'){
    for(let z=-halfZ+1;z<halfZ-1;z+=1.20)for(const s of [-1,1]){
      line(s*1.34,z,s*1.34,z+.92,.10);
      line(s*1.34,z+.75,s*1.72,z+.75,.09);
      line(s*1.72,z+.39,s*1.72,z+.75,.085);
    }
  }else if(w.church==='laodicea'){
    for(let i=-10;i<=10;i++)for(const n of [-1,1]){
      const x=i*.96,z=n*(1.02+.22*Math.cos(x));
      line(x,z,x+.94,n*(1.02+.22*Math.cos(x+.94)),.095);
      line(x,z+n*.38,x+.94,n*(1.40+.22*Math.cos(x+.94)),.06,'#6e9f9a');
    }
  }else{
    for(const side of [-1,1])for(let i=-6;i<=6;i++){
      const z=i*1.12,x=side*(w.church==='spirit'?1.70:1.27);
      line(x,z,x,z+.84,.085);
      line(x,z,x+side*.62,z,.086,stone);
      if(w.church==='babylon')line(x+side*.62,z,x+side*.62,z+.35,.11);
    }
  }
  if(w.wrath){
    // Charred fissures have a thin incandescent seam. They are flush, with no
    // collision or damage volume; timed combat hazards keep their raised grates.
    for(const side of [-1,1]){
      let x=side*halfX*.77,z=side*halfZ*.52;
      for(let i=0;i<12;i++){
        const u=x-side*(.45+r()*.48),v=z-side*(.23+r()*.61)+(i%2?.27:-.27);
        line(x,z,u,v,.17,'#483238',.073);line(x,z,u,v,.045,'#ce7e55',.085);
        if(i%3===1)line(u,v,u+side*.24,v-side*.52,.075,'#a56350',.073);
        x=u;z=v;
      }
    }
  }
}
const roomInlays={
  rest:{type:'rest', radius:1.13, ground:'#324b46', edge:'#95a884', leaf:true},
  shop:{type:'shop', radius:1.27, ground:'#4b4260', edge:'#bd9a76'},
  workshop:{type:'workshop', radius:1.27, ground:'#584443', edge:'#c9956e'},
  treasure:{type:'treasure', radius:1.49, ground:'#5a4841', edge:'#bc9766'}
};
function roomInlay(g,w){
  const style=roomInlays[w.kind];
  const mark=style&&w.objects.find(o=>o.type===style.type);
  if(!mark)return;
  for(let i=0;i<12;i++){
    const a=i*TAU/12,dx=Math.sin(a),dz=Math.cos(a);
    const x=mark.x+dx*style.radius,z=mark.z+dz*style.radius;
    if(!w.canWalk(x,z,.28))continue;
    const y=.06,extent=style.leaf?.29:.25;
    g.push();g.translate(x,y,z);g.rotateY(a+Math.PI/4);
    g.box(0,0,0,extent,.018,extent,style.ground);
    g.box(0,.010,0,extent*.62,.009,extent*.62,style.edge);
    if(style.leaf){
      g.tri([-.04,.025,0,.04,.025,0,0,.025,.14],'#dde3a5');
    }else{
      g.box(0,.020,0,.047,.009,.047,'#ebcca1');
    }
    g.pop();
  }
}

export function drawScenery(g,world){
  if(!world)return;
  const village=world.kind==='village',r=rng((village?'harbour':world.church)+'/'+world.id+'/'+world.kind+'/'+(world.layoutSeed??'classic'));
  const altitude=foundation(g,world,r,village);
  if(village)villageLand(g,r,altitude,world);
  else if(world.kind==='antipasTrial')witnessBackdrop(g,world);
  else if(world.court){
    districtHorizon(g,world,r,altitude);districtPaving(g,world,r);
    dressSanctuary(g,world);
  }else dungeonRuins(g,world,r,altitude);
  if(!village&&world.kind!=='antipasTrial')roomInlay(g,world);
}
