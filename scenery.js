// Static environment dressing. Everything outside the play bounds is a continuous
// landscape at or below the foot of the retaining wall. Use with the static GPU batch.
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
function foundation(g,w,r,village){
  const wx=w.bounds.halfX+(village?.20:.05),wz=w.bounds.halfZ+(village?.20:.05);
  const altitude=(x,z)=>outsideHeight(x,z,wx,wz,village);
  const land=['#435c62','#526c6b','#4a6669','#60776f','#49636a','#567476'];
  const deep=['#20334b','#2a4157','#253b51','#25354d'];
  const continent=(x,z)=> {
    if(village && x>wx+2+Math.sin(z*.23)*1.9 && z>3)return choose(deep,r);
    if(!village)return choose(w.church==='pergamum'?['#34364e','#3d3b54','#343c50','#38445a']:deep,r);
    const h=clamp(Math.floor(2.6+1.3*Math.sin(.18*x)-1.1*Math.cos(.31*z)),0,5);
    return land[h];
  };
  gridSurface(g,range(-58,58,3.7),range(-53,53,3.7),altitude,continent,r,1.3);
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
function villageLand(g,r,altitude,{bounds,canal}) {
  // Ochre paving survives on raised roads; the ground between them is cool earth.
  const dirt=['#4e6764','#56706a','#5d7370','#677d76','#6c8277','#748779'];
  const tint=(x,z)=>{
    const v=Math.sin(x*.28+z*.17)+.7*Math.sin(z*.51-x*.10);
    return dirt[clamp(Math.round((v+1.70)*1.42),0,5)];
  };
  const {halfX,halfZ}=bounds;
  const banks=canal?[[-halfX,canal.west],[canal.east,halfX]]:[[-halfX,halfX]];
  for(const [from,to] of banks){
    gridSurface(g,range(from,to,2.15),range(-halfZ,halfZ,2.05),()=>.010,tint,r,.49);
  }
  oldStoneRoad(g,0,-1.45,3.40,32.6,r);
  const crossing=canal.east+2.85;
  oldStoneRoad(g,(crossing-17)/2,-4.15,crossing+17,3.03,r);
  oldStoneRoad(g,-17,1.6,2.38,13.2,r);oldStoneRoad(g,19.36,-4.15,2.3,6.22,r);
  oldStoneRoad(g,-8.2,-15.4,2.12,4.2,r);oldStoneRoad(g,8.6,-14.0,2.28,5.4,r);
  oldStoneRoad(g,-9.6,13.3,1.98,4.4,r);oldStoneRoad(g,9.9,11.9,7.12,2.1,r);
  // Crescent of herringbone inlay at the central plaza, defining a place to gather.
  for(let i=0;i<48;i++){
    const angle=i*TAU/48,rr=2.60+(i%2)*.19;
    const x=Math.sin(angle)*rr,z=1+Math.cos(angle)*rr;
    patch(g,x,.068,z,.15,.12,i%5===0?'#c39d62':'#84938a',r,4,.05);
  }
  for(const [x,z,rx,rz] of [[-4.2,-.3,2.3,1.36],[-11,6.5,3.1,2.6],[7.5,9,2.8,1.95],[12.5,4.3,2.7,2.45],[-10,-9.5,3.7,1.7],[-14,9,1.84,1.03],[13,-10,2.8,1.92],[-7,-8.6,1.52,1.16],[-21.7,-14.4,2.85,2.8],[-21.3,14.6,2.5,2.3],[7.2,16.2,3.4,2.05],[20.2,-10.0,2.7,2.05],[15.7,-17,2.38,1.7]]){
    patch(g,x,.02,z,rx,rz,'#51665b',r,13,.35);
    for(let j=0;j<6;j++){
      const a=r()*TAU,u=x+Math.sin(a)*rx*.90,v=z+Math.cos(a)*rz*.85;
      herbs(g,u,.035,v,r,4,herb,.65+r()*.4);
    }
  }
  // Two planting beds break up the empty space on either side of the long avenue.
  for(const [x,z] of [[-3.8,7.65],[3.8,6.35],[-10.3,-1.8],[8,-6.5]]){
    patch(g,x,.027,z,1.65,.69,'#4e6054',r,12,.28);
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
export function drawScenery(g,world){
  if(!world)return;
  const village=world.kind==='village',r=rng((village?'harbour':world.church)+'/'+world.id+'/'+world.kind+'/'+(world.layoutSeed??'classic'));
  const altitude=foundation(g,world,r,village);
  if(village)villageLand(g,r,altitude,world);
  else dungeonRuins(g,world,r,altitude);
}
