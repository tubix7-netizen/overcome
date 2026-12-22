// One continuous painting: the river at the foot, three great limbs, the bough
// of the calling, and the crown before the city's light (계 22:1–2).
// Everything is drawn once per change. Only the light motes above it move.
import {boughs,fruits,limbs} from './tree.js';

const TAU=Math.PI*2;
function random(seed){let v=seed>>>0;return ()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296)}
const mix=(a,b,t)=>a+(b-a)*t;

// Section 0 is the trunk at the foot. Percentages match the node buttons.
const spot=(W,H,section,[x,y])=>({x:W*x/100,y:H*3-H*(section+y/100)});

function wood(g,points,from,to,{dark='#2b2430',mid='#5a4438',rim='#c79a63',light=1}={}){
  // Tapered limb along a smooth curve, lit from the upper left.
  const path=[];
  for(let i=0;i<points.length-1;i++){
    const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
    const steps=14;
    for(let k=i?1:0;k<=steps;k++){
      const t=k/steps,t2=t*t,t3=t2*t;
      const f=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t2+(3*b-a-3*c+d)*t3);
      path.push({x:f(p0.x,p1.x,p2.x,p3.x),y:f(p0.y,p1.y,p2.y,p3.y)});
    }
  }
  const n=path.length-1,left=[],right=[];
  path.forEach((p,i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(n,i+1)],len=Math.hypot(b.x-a.x,b.y-a.y)||1;
    const w=mix(from,to,(i/n)**.8)/2*(1+.05*Math.sin(i*1.7)),nx=-(b.y-a.y)/len,ny=(b.x-a.x)/len;
    left.push([p.x+nx*w,p.y+ny*w]);right.push([p.x-nx*w,p.y-ny*w]);
  });
  const outline=()=>{g.beginPath();left.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));right.reverse().forEach(([x,y])=>g.lineTo(x,y));right.reverse();g.closePath()};
  outline();g.fillStyle=dark;g.fill();
  g.save();outline();g.clip();
  // Long bark ridges follow the limb. The lit side carries the warm rim.
  g.lineCap='round';
  for(let ridge=0;ridge<5;ridge++){
    const at=(ridge+.5)/5;
    g.beginPath();
    path.forEach((p,i)=>{
      const [lx,ly]=left[i],[rx,ry]=right[i],s=at+.035*Math.sin(i*.9+ridge*2.1);
      const x=mix(lx,rx,s),y=mix(ly,ry,s);i?g.lineTo(x,y):g.moveTo(x,y);
    });
    g.lineWidth=Math.max(1,from*.13);g.globalAlpha=(.62-.09*ridge)*light;g.strokeStyle=ridge<2?mid:'#40323a';g.stroke();
  }
  g.globalAlpha=.8*light;g.strokeStyle=rim;g.lineWidth=Math.max(1.2,from*.07);
  const lit=left[n>>1][0]<right[n>>1][0]?left:right;
  g.beginPath();lit.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  g.restore();g.globalAlpha=1;
}
function leaf(g,x,y,size,angle,color){
  g.save();g.translate(x,y);g.rotate(angle);g.fillStyle=color;
  g.beginPath();g.moveTo(0,-size);g.quadraticCurveTo(size*.62,-size*.1,0,size);g.quadraticCurveTo(-size*.62,-size*.1,0,-size);g.fill();g.restore();
}
function foliage(g,rand,x,y,radius,count,palette,size=5){
  size*=Math.max(1,Math.min(2.2,radius/46));
  for(let i=0;i<count;i++){
    const a=rand()*TAU,r=Math.sqrt(rand())*radius,px=x+Math.cos(a)*r*1.35,py=y+Math.sin(a)*r*.8;
    // Upper leaves catch the light of the city, lower ones hold the night.
    const lift=.5-(py-y)/(radius*1.7),tone=Math.max(0,Math.min(palette.length-1,Math.floor((lift*.8+rand()*.35)*palette.length)));
    leaf(g,px,py,size*(.65+rand()*.7),a+rand(),palette[tone]);
  }
}
const greens=['#0e2f2f','#174438','#23604a','#3c8157','#69a663','#a9cd78','#e2e69a'];
const night=['#0a2229','#103138','#18453f','#22594a','#2f7055'];

function sap(g,a,b,color,strength,bend=0){
  const mx=(a.x+b.x)/2+bend,my=(a.y+b.y)/2;
  const line=()=>{g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(mx,my,b.x,b.y)};
  g.lineCap='round';
  line();g.strokeStyle='#1a1720';g.lineWidth=9;g.globalAlpha=.75;g.stroke();
  line();g.strokeStyle=strength?'#7a5c43':'#4d3f3c';g.lineWidth=6;g.globalAlpha=1;g.stroke();
  if(!strength)return;
  g.save();g.shadowColor=color;g.shadowBlur=14;
  line();g.strokeStyle=color;g.lineWidth=2+1.6*strength;g.globalAlpha=.55+.4*strength;g.stroke();
  line();g.strokeStyle='#fffbe0';g.lineWidth=1.1;g.globalAlpha=.85;g.stroke();
  g.restore();g.globalAlpha=1;
}

export function paintTree(canvas,{width:W,inner=W,height:H,rank,weapon,held=[],owned=[],ratio=1}){
  const total=H*3;
  canvas.width=Math.round(W*ratio);canvas.height=Math.round(total*ratio);
  const g=canvas.getContext('2d');
  g.setTransform(ratio,0,0,ratio,0,0);
  const rand=random(722);
  const sky=g.createLinearGradient(0,0,0,total);
  for(const [at,c] of [[0,'#7b6a52'],[.06,'#4d5560'],[.2,'#263f55'],[.42,'#142c43'],[.7,'#0c1f31'],[1,'#07222d']])sky.addColorStop(at,c);
  g.fillStyle=sky;g.fillRect(0,0,W,total);

  // The city's light, with twelve gates along the far wall.
  const glow=g.createRadialGradient(W/2,-H*.05,4,W/2,-H*.05,H*1.25);
  glow.addColorStop(0,'#fff3c6');glow.addColorStop(.16,'#f8d58fcc');glow.addColorStop(.45,'#c99b5f55');glow.addColorStop(1,'#c99b5f00');
  g.fillStyle=glow;g.fillRect(0,0,W,H*1.4);
  g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<13;i++){
    const a=Math.PI*(.08+.84*i/12)+.03*Math.sin(i*5),r=H*(1.05+.35*rand()),w=.018+.03*rand();
    const ray=g.createRadialGradient(W/2,0,0,W/2,0,r);ray.addColorStop(0,'#ffe9ae38');ray.addColorStop(1,'#ffe9ae00');
    g.fillStyle=ray;g.beginPath();g.moveTo(W/2,-6);g.lineTo(W/2+Math.cos(a-w)*r,Math.sin(a-w)*r);g.lineTo(W/2+Math.cos(a+w)*r,Math.sin(a+w)*r);g.fill();
  }
  g.restore();
  const wall=H*.29;
  g.globalAlpha=.4;g.fillStyle='#e6c48b';
  for(let i=0;i<12;i++){
    const x=W*(i+.5)/12,w=W/12,tall=H*(.10+.028*((i*7)%4));
    g.fillRect(x-w*.5,wall-H*.05,w,H*.055);g.fillRect(x-w*.24,wall-tall,w*.48,tall);
    g.beginPath();g.moveTo(x-w*.3,wall-tall);g.lineTo(x,wall-tall-H*.035);g.lineTo(x+w*.3,wall-tall);g.fill();
  }
  g.fillStyle='#fff6cf';g.globalAlpha=.75;
  for(let i=0;i<12;i++){const x=W*(i+.5)/12,w=W/12*.17;g.beginPath();g.moveTo(x-w,wall);g.lineTo(x-w,wall-H*.045);g.arc(x,wall-H*.045,w,Math.PI,0);g.lineTo(x+w,wall);g.fill()}
  g.globalAlpha=1;
  const haze=g.createLinearGradient(0,wall-H*.05,0,wall+H*.32);
  haze.addColorStop(0,'#d9b37c00');haze.addColorStop(.35,'#a5997b66');haze.addColorStop(1,'#26405500');
  g.fillStyle=haze;g.fillRect(0,wall-H*.05,W,H*.4);

  // Stars thin out toward the light above.
  for(let i=0;i<150;i++){
    const y=H*(.85+rand()*1.75);g.globalAlpha=.12+.5*rand();g.fillStyle=rand()<.2?'#ffe6ae':'#cfe6f5';
    g.fillRect(rand()*W,y,rand()<.12?2:1,rand()<.12?2:1);
  }
  g.globalAlpha=1;
  for(const [cx,cy,r] of [[.06,.92,.42],[.96,1.08,.4],[.02,1.62,.36],[.99,1.75,.4],[.08,2.3,.3],[.93,2.36,.3]])
    foliage(g,rand,W*cx,H*cy,H*r,200,night,8);

  // Banks and river of the water of life.
  const foot=total,shore=H*.13;
  g.fillStyle='#10302f';g.beginPath();g.moveTo(0,foot-shore*1.2);
  g.bezierCurveTo(W*.2,foot-shore*1.75,W*.36,foot-shore*1.2,W*.5,foot-shore*1.35);
  g.bezierCurveTo(W*.64,foot-shore*1.2,W*.8,foot-shore*1.75,W,foot-shore*1.2);g.lineTo(W,foot);g.lineTo(0,foot);g.fill();
  const stream=g.createLinearGradient(0,foot-shore,0,foot);
  stream.addColorStop(0,'#2a7d96');stream.addColorStop(.4,'#4fc4dc');stream.addColorStop(1,'#146078');
  g.fillStyle=stream;g.beginPath();g.moveTo(0,foot-shore*.42);
  g.bezierCurveTo(W*.24,foot-shore*.72,W*.4,foot-shore*.3,W*.5,foot-shore*.46);g.bezierCurveTo(W*.62,foot-shore*.66,W*.8,foot-shore*.26,W,foot-shore*.5);
  g.lineTo(W,foot);g.lineTo(0,foot);g.fill();
  g.lineCap='round';
  for(let i=0;i<54;i++){
    const x=rand()*W,y=foot-rand()*shore*.38,w=14+rand()*46;
    g.strokeStyle=rand()<.35?'#f2ffff':'#a2ecf6';g.globalAlpha=.16+rand()*.42;g.lineWidth=.8+rand()*1.3;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-2.4,x+w,y);g.stroke();
  }
  g.globalAlpha=1;
  for(let i=0;i<120;i++)leaf(g,rand()*W,foot-shore*(.5+rand()*.72),3+rand()*4,(rand()-.5)*.9,greens[1+Math.floor(rand()*3)]);

  // The living wood: roots, one trunk to the crown and three low limbs.
  const at=(x,y)=>({x:inner*x,y:total-H*y}),k=inner/480;
  for(const [x,y,w] of [[.3,.02,20],[.39,.0,17],[.62,.0,18],[.72,.02,19]])wood(g,[at(.5,.13),at(mix(.5,x,.55),.055),at(x,y)],w*k,3*k);
  wood(g,[at(.5,.1),at(.37,.1),at(.2,.2),at(.16,.5),at(.17,.95)],34*k,9*k);
  wood(g,[at(.5,.1),at(.63,.1),at(.8,.2),at(.84,.5),at(.83,.95)],34*k,9*k);
  wood(g,[at(.5,.0),at(.488,.34),at(.514,.8),at(.49,1.3),at(.505,1.85),at(.5,2.2)],62*k,25*k);
  for(const [x,y,w,dx] of [[.5,1.12,19,-.27],[.5,1.16,19,.27],[.5,1.62,16,-.36],[.5,1.68,16,.36],[.5,2.02,20,-.38],[.5,2.04,20,.38],[.5,2.12,17,-.24],[.5,2.14,17,.22],[.5,2.18,16,.02]])
    wood(g,[at(x,y),at(x+dx*.5,y+.16),at(x+dx,y+(Math.abs(dx)<.1?.6:.4))],w*k,4*k);
  for(const [x,y,r,n] of [[.18,.96,.11,120],[.82,.96,.11,120],[.13,1.58,.16,150],[.87,1.62,.16,150],[.2,1.93,.14,130],[.82,1.95,.14,130]])
    foliage(g,rand,W*x,total-H*y,H*r,n,greens.slice(0,5),6);
  // The crown is deep enough to frame the fruit without hiding the city.
  for(const [x,y,r,n] of [[.12,2.34,.2,250],[.88,2.34,.2,250],[.3,2.42,.23,300],[.7,2.42,.23,300],[.5,2.5,.25,330],[.13,2.66,.18,220],[.87,2.66,.18,220],[.34,2.74,.19,240],[.66,2.74,.19,240],[.5,2.83,.13,150]])
    foliage(g,rand,W*x,total-H*y,H*r,n,greens,6.4);

  // Sap lights only the wood that has been watered.
  const paths=(nodes,section,color)=>{
    for(const n of nodes)for(const need of n.needs){
      const from=nodes.find(m=>m.id===need),a=spot(inner,H,section,from.at),b=spot(inner,H,section,n.at);
      sap(g,a,b,color,rank(n.id)?1:rank(from.id)&&!(n.rival&&rank(n.rival))?.28:0,(b.x-a.x)*.22);
    }
  };
  // Both crowns of a bough open from any one of its three branches, so those
  // branches meet in one knot instead of crossing each other six times.
  const boughPaths=(nodes,color)=>{
    const p=nodes.map(n=>spot(inner,H,1,n.at)),knot=spot(inner,H,1,[50,55.5]),grown=nodes.slice(1,4).some(n=>rank(n.id));
    for(let i=1;i<4;i++){
      sap(g,p[0],p[i],color,rank(nodes[i].id)?1:rank(nodes[0].id)?.28:0,(p[i].x-p[0].x)*.22);
      if(i!==2)sap(g,p[i],knot,color,rank(nodes[i].id)?1:0,(knot.x-p[i].x)*.25);
    }
    sap(g,p[2],knot,color,rank(nodes[2].id)?1:0);
    for(let i=4;i<6;i++)sap(g,knot,p[i],color,rank(nodes[i].id)?1:grown&&!rank(nodes[i].rival)?.28:0,(p[i].x-knot.x)*.3);
    g.fillStyle=grown?color:'#5d4a43';g.strokeStyle='#1a1720';g.lineWidth=2.5;g.beginPath();g.arc(knot.x,knot.y,5.5,0,TAU);g.fill();g.stroke();
  };
  const rootAt={x:inner*.5,y:total-H*.055};
  for(const {nodes,color} of Object.values(limbs)){
    const first=spot(inner,H,0,nodes[0].at);
    sap(g,rootAt,first,color,rank(nodes[0].id)?1:0,(first.x-rootAt.x)*.2);
    paths(nodes,0,color);
  }
  const own=boughs[weapon];
  if(own){
    const first=spot(inner,H,1,own.nodes[0].at);
    sap(g,{x:inner*.5,y:total-H*1.01},first,own.color,rank(own.nodes[0].id)?1:0);
    boughPaths(own.nodes,own.color);
  }
  for(const f of fruits){
    const p=spot(inner,H,2,f.at),lit=held.includes(f.id),mine=owned.includes(f.id);
    const side=p.x<inner/2?1:-1,top={x:p.x+side*13,y:p.y-H*.118};
    g.lineCap='round';
    for(const [w,c] of [[5.5,'#1a2420'],[3,lit?'#ffe292':mine?'#b1cf7e':'#5f6d4c']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(top.x,top.y);g.quadraticCurveTo(p.x+side*2,p.y-H*.1,p.x,p.y-12);g.stroke()}
    leaf(g,top.x-side*10,top.y+3,11,side*1.15,'#1d4c38');leaf(g,top.x-side*10,top.y+2,9,side*1.15,lit?'#d7ea98':'#7db868');leaf(g,top.x+side*7,top.y+5,8,-side*.9,lit?'#b9d982':'#4f9560');
    if(!mine)continue;
    const halo=g.createRadialGradient(p.x,p.y,2,p.x,p.y,lit?46:30);
    halo.addColorStop(0,lit?'#ffeaa8b0':'#ffe2a04a');halo.addColorStop(1,'#ffe2a000');g.fillStyle=halo;g.fillRect(p.x-50,p.y-50,100,100);
  }
  // Keep the bottom and side edges quiet behind labels.
  const edge=g.createLinearGradient(0,0,W,0);edge.addColorStop(0,'#06131f99');edge.addColorStop(.12,'#06131f00');edge.addColorStop(.88,'#06131f00');edge.addColorStop(1,'#06131f99');
  g.fillStyle=edge;g.fillRect(0,0,W,total);
}

// A few drifting lights. The loop ends by itself once the panel is gone.
export function startMotes(canvas,still=false){
  const g=canvas.getContext('2d'),motes=[],rand=random(31);let last=0,running=false;
  const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}return [w,h]};
  for(let i=0;i<26;i++)motes.push({x:rand(),y:rand(),s:.6+rand()*1.5,v:.012+rand()*.03,p:rand()*TAU,c:rand()<.35?'#ffe9ac':'#b8f3c9'});
  const bursts=[];
  function frame(now){
    if(!canvas.isConnected){running=false;return}
    requestAnimationFrame(frame);
    const dt=Math.min(.05,(now-last)/1000);if(dt<.03)return;last=now;
    const [w,h]=size();g.clearRect(0,0,w,h);
    if(!still)for(const m of motes){
      m.y-=m.v*dt;m.p+=dt;if(m.y<-.03){m.y=1.03;m.x=rand()}
      g.globalAlpha=.22+.3*(.5+.5*Math.sin(m.p*1.7));g.fillStyle=m.c;g.beginPath();g.arc((m.x+.012*Math.sin(m.p))*w,m.y*h,m.s,0,TAU);g.fill();
    }
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=dt;if(b.life<=0){bursts.splice(i,1);continue}
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=90*dt;g.globalAlpha=Math.min(1,b.life*2.2);g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.s,0,TAU);g.fill();
    }
    g.globalAlpha=1;
  }
  function begin(){if(!running){running=true;last=performance.now();requestAnimationFrame(frame)}}
  if(!still)begin();
  return {splash(x,y,color){
    if(still)return;
    for(let i=0;i<22;i++){const a=rand()*TAU,v=30+rand()*80;bursts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-46,life:.45+rand()*.4,s:1+rand()*2,c:rand()<.4?'#ffffff':color})}
    begin();
  }};
}
