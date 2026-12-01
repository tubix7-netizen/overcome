import {bladeFront} from './arts.js';
// World-space combat cues share the movement plane and the actual hit radii.
const TAU = Math.PI * 2;
const GOLD='#f4ca7e', CREAM='#fff4da', CYAN='#a9f1df', RED='#ec917c';
const clamp=v=>Math.max(0,Math.min(1,v||0));
const sat=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const splitmix=n=>{n=Math.sin(n*17.81+.67)*7153.179;return n-Math.floor(n)};
const palettes={
  gold:['#362635','#8f4b36','#eea65c','#ffe1a5','#fff7df'],
  cyan:['#1b3247','#32677a','#63c5c9','#bce9e5','#effbf6'],
  red:['#4f233c','#91374a','#fc5b49','#ffc090','#fff0c2'],
  violet:['#34264b','#693c8f','#a67afa','#efd6ff','#fff1ff']
};
function colors(f){
  const c=f.color?.slice(1)||'';
  if(f.side==='enemy')return palettes.red;
  if(c.length===6){
    const r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16);
    if(b>g+15)return palettes.violet;
    if(b+g>r*2+22)return palettes.cyan;
    if(r>g+52)return palettes.red;
  }
  return palettes.gold;
}
function tri(g,a,b,c,col){g.tri([...a,...b,...c],col);}
function quad(g,a,b,c,d,col){tri(g,a,b,c,col);tri(g,c,d,a,col);}
function arc(g,x,y,z,r,w,from,to,col,steps=18){
  const point=(rr,aa)=>[x+Math.sin(aa)*rr,y,z+Math.cos(aa)*rr];
  for(let i=0;i<steps;i++){
    const a=from+(to-from)*i/steps,b=from+(to-from)*(i+1)/steps;
    quad(g,point(r,a),point(r,b),point(r-w,b),point(r-w,a),col);
  }
}
function flatLine(g,x,z,tx,tz,y,thick,col){
  const dx=tx-x,dz=tz-z,h=Math.hypot(dx,dz);
  if(h<.001)return;const nx=dz*thick*.5/h,nz=-dx*thick*.5/h;
  quad(g,[x+nx,y,z+nz],[tx+nx,y,tz+nz],[tx-nx,y,tz-nz],[x-nx,y,z-nz],col);
}
const shadowSizes={dragon:1.28,serpent:1.07,sin:.80,congregation:.83,fallen_angel:.65,eighth_king:.63,ten_kings:.72,familiar:.19,harlot:.53,jezebel:.52,warden:.63,balak:.55,nicolas:.55,balaam:.55,shade:.46};
export function shadow(g,a){
  const r=(a.mounted?.53:shadowSizes[a.role]||.38)*(a.modelScale||1);
  const depth=r*(a.mounted?2.6:a.role==='shade'?1.48:.86);
  if(g.contactShadow)g.contactShadow(a.x||0,a.z||0,r*1.46,depth*1.22,a.angle||0,.52);
  else{
    g.push();g.translate(a.x||0,.082,a.z||0);g.rotateY(a.angle||0);
    g.scale(r,.018,depth);g.taper(0,0,0,1,1,.12,'#363b3f',12);g.pop();
  }
  if(a.role==='hero'){
    // The head of the foot-ring gives the player an unobtrusive facing indicator.
    arc(g,a.x,.101,a.z,a.mounted?1.16:.445,.032,a.angle-.71,a.angle+.71,a.mounted?GOLD:CYAN,8);
    if(a.charge>.025)arc(g,a.x,.107,a.z,.517,.052,Math.PI,Math.PI+TAU*clamp(a.charge),GOLD,20);
  }
}
const glyphs=[
  [[.14,.95],[.42,.95],[.55,.8],[.55,.21],[.42,.06],[.14,.06],[.03,.21],[.03,.8],[.14,.95]],
  [[.08,.76],[.31,.96],[.31,.06]],
  [[.03,.78],[.14,.95],[.43,.95],[.56,.79],[.52,.61],[.03,.09],[.57,.09]],
  [[.04,.93],[.48,.93],[.52,.81],[.31,.54],[.46,.49],[.56,.36],[.52,.17],[.37,.06],[.13,.07],[.02,.18]],
  [[.41,.06],[.41,.95],[.02,.32],[.58,.32]],
  [[.55,.94],[.11,.94],[.07,.54],[.38,.57],[.55,.44],[.55,.23],[.42,.07],[.15,.07],[.02,.17]],
  [[.48,.92],[.26,.94],[.09,.79],[.04,.52],[.04,.21],[.16,.07],[.43,.07],[.55,.22],[.55,.39],[.42,.53],[.17,.53],[.04,.40]],
  [[.02,.93],[.56,.93],[.44,.67],[.25,.41],[.17,.07]],
  [[.28,.52],[.09,.63],[.06,.81],[.17,.94],[.42,.94],[.53,.81],[.50,.65],[.28,.52],[.07,.39],[.03,.23],[.15,.07],[.43,.07],[.56,.22],[.53,.39],[.28,.52]],
  [[.09,.09],[.32,.07],[.48,.24],[.54,.50],[.54,.79],[.43,.94],[.16,.94],[.03,.79],[.03,.61],[.16,.49],[.41,.49],[.54,.59]]
];
function billboardStroke(g,x1,y1,x2,y2,w,col){
  const dx=x2-x1,dy=y2-y1,h=Math.hypot(dx,dy)||1,px=-dy*w/h,py=dx*w/h;
  quad(g,[x1+px,y1+py,0],[x1-px,y1-py,0],[x2-px,y2-py,0],[x2+px,y2+py,0],col);
}
function digits(g,fx){
  const text=String(fx.text||''),p=clamp(fx.progress);
  g.push();g.translate(fx.x,1.76+(fx.lift||0)+.88*p,fx.z);g.rotateY(.525);g.rotateX(-.40);
  const scale=.35+(fx.critical?.10:0)+Math.sin(Math.min(1,p*4)*Math.PI)*.115;g.scale(scale,scale,scale);
  if(/^[0-9]+$/.test(text)){
    g.translate(-(text.length*.78-.22)/2,0,0);
    for(const digit of text){
      const path=glyphs[Number(digit)];
      for(let i=1;i<path.length;i++)billboardStroke(g,...path[i-1],...path[i],.095,'#201b31');
      g.translate(0,0,.027);
      for(let i=1;i<path.length;i++)billboardStroke(g,...path[i-1],...path[i],.056,fx.critical?'#ffac4f':'#fff2da');
      g.translate(.76,0,-.027);
    }
  }else{
    // A sharply flared crown marks boss enrage above the weapon silhouette.
    tri(g,[-.59,.21,0],[-.80,1.2,0],[-.31,.74,0],RED);
    tri(g,[-.53,.25,0],[0,1.50,0],[.49,.25,0],RED);
    tri(g,[.54,.21,0],[.79,1.2,0],[.30,.74,0],RED);
  }g.pop();
}
function point(x,y,z,r,a){return [x+Math.sin(a)*r,y,z+Math.cos(a)*r]}
function strokeShape(f){
  const p=clamp(f.progress),hero=f.side==='hero',weight=clamp(f.weight??.54);
  const charge=sat(f.charge??0,0,3),reach=sat(f.radius||.5,.5,7);
  const sweep=f.sweep??((hero?1.04:0)+(f.combo===3?2.82:2.51)+charge*.22+(f.dash?.44:0));
  const direction=f.direction===-1||f.direction===undefined&&f.combo===2?-1:1;
  const head=bladeFront(p),tail=clamp((p-.32)*1.34);
  const mounted=f.mounted?1.04:0;
  const height=mounted+(f.combo===3||charge?.54:.74);
  return {p,hero,weight,charge,reach,sweep,direction,head,tail,height};
}
function slash(g,f,light=false){
  const q=strokeShape(f),pal=colors(f);
  if(q.head<=q.tail)return;
  const section=(q.head-q.tail),origin=(f.angle||0)-q.direction*q.sweep*.5;
  const across=u=>f.blade?q.reach:q.reach*(.93+.085*Math.sin(u*Math.PI));
  const rise=u=>q.height+.76*u+.36*Math.sin(u*Math.PI)*(q.charge?1:.42)+(f.combo===3?.92*u*u:0);
  const blade=(u,r,dy=0)=>point(f.x,(rise(u)+dy)*(q.hero?(f.modelScale||1):1),f.z,r,origin+q.direction*q.sweep*u);
  const width=u=>{
    const f=(u-q.tail)/section;
    return Math.pow(Math.max(0,Math.sin(f*Math.PI)),.53)*(.38+q.weight*.78+q.charge*.14)*(1-q.p*.86)+.028;
  };
  const steps=light?18:22;
  for(let i=0;i<steps;i++){
    const a=q.tail+section*i/steps,b=q.tail+section*(i+1)/steps;
    const wa=width(a),wb=width(b),ra=across(a),rb=across(b);
    if(light){
      const amount=(q.hero?.86:.28)*(1-q.p*.84)*(.24+.76*i/steps);
      softRibbon(g,blade(a,ra+wa*.57,.03),blade(b,rb+wb*.57,.03),
        blade(a,ra-wa*1.85,-wa*.18),blade(b,rb-wb*1.85,-wb*.18),pal[2],amount);
      glowStrip(g,blade(a,ra-wa*.14,.035),blade(b,rb-wb*.14,.035),blade(a,ra-wa*.28,.055),blade(b,rb-wb*.28,.055),
        pal[4],amount*.53);
      continue;
    }
    const spineA=blade(a,ra-wa*.19,-wa*.055),spineB=blade(b,rb-wb*.19,-wb*.055);
    const lipA=blade(a,ra-wa*.64,-wa*.14),lipB=blade(b,rb-wb*.64,-wb*.14);
    const tone=i/steps>q.p*.60?4:3;
    quad(g,blade(a,ra),blade(b,rb),spineB,spineA,pal[q.p>.78?2:tone]);
    quad(g,spineA,spineB,lipB,lipA,pal[q.p>.68?1:3]);
    quad(g,lipA,lipB,blade(b,rb-wb,-wb*.30),blade(a,ra-wa,-wa*.30),pal[q.p>.64?0:2]);
    if(q.hero&&q.p<.55&&i>1&&i<steps-1)
      quad(g,blade(a,ra-wa*1.04,-wa*.33),blade(b,rb-wb*1.04,-wb*.33),
        blade(b,rb-wb*1.13,-wb*.38),blade(a,ra-wa*1.13,-wa*.38),pal[0]);
    if(q.hero&&q.p<.81&&i>2&&i<steps-2){
      const offset=1.10+.24*Math.sin(i*Math.PI/steps);
      quad(g,blade(a,ra-wa*offset,wa*.16),blade(b,rb-wb*offset,wb*.16),
        blade(b,rb-wb*(offset+.16),wb*.14),blade(a,ra-wa*(offset+.16),wa*.14),pal[i%5===0?4:3]);
    }
  }
  if(!light&&q.hero&&q.p>.09&&q.p<.82){
    for(let j=0;j<(q.charge?18:10);j++){
      const seed=(f.x+f.z)*31+j*4.3;
      const u=q.tail+section*splitmix(seed),drift=(.15+splitmix(seed+8)*.36)*q.p;
      const r=across(u)+drift;
      const particle=blade(u,r,splitmix(seed+1)*.29*q.p);
      const tip=blade(u-.016-q.p*.051,r-.09);
      tri(g,particle,tip,[particle[0],particle[1]+.058*(1-q.p),particle[2]+.032],pal[j%3?2:4]);
    }
  }
}
function glowStrip(g,a,b,c,d,color,power){
  g.glowMesh([a,b,d,d,c,a],[power,power,power,power,power,power],color);
}
function softRibbon(g,a,b,c,d,col,power){
  const m=[(a[0]+c[0])*.5,(a[1]+c[1])*.5,(a[2]+c[2])*.5];
  const n=[(b[0]+d[0])*.5,(b[1]+d[1])*.5,(b[2]+d[2])*.5];
  g.glowMesh([a,b,n,n,m,a,m,n,d,d,c,m],[0,0,power,power,power,0,power,power,0,0,0,power],col);
}
function halo(g,x,y,z,r,col,power){
  const from=[x,y,z],points=[],levels=[],segments=14;
  for(let i=0;i<segments;i++){
    points.push(from,point(x,y,z,r,TAU*i/segments),point(x,y,z,r,TAU*(i+1)/segments));
    levels.push(power,0,0);
  }
  g.glowMesh(points,levels,col);
}
function sparks(g,f,pal,n,height=1){
  const p=clamp(f.progress),x=f.x,z=f.z,weight=clamp(f.weight??.32),r=sat(f.radius||.8,.3,4.3);
  const seed=x*70.043+z*39.31+(f.angle||0)*2.11;
  for(let i=0;i<n;i++){
    const a=TAU*i/n+.47*splitmix(seed+i)-(f.angle||0)*.31;
    const speed=.45+splitmix(seed+i*2.41)*1.13+weight*.36;
    const d=r*(.10+p*.88)*speed;
    const h=.42+height*(.14+splitmix(seed+i*.82)*.63)+p*(1-p)*.8*speed;
    const width=(.029+weight*.032)*(1-p*.73);
    const spread=j=>point(x,h+j*.085,z,d+r*j*.21,a);
    const a1=spread(1),b=spread(-1);
    tri(g,a1,[b[0]+Math.cos(a)*width,b[1],b[2]-Math.sin(a)*width],
      [b[0]-Math.cos(a)*width,b[1]-.012,b[2]+Math.sin(a)*width],pal[i%5===0?4:i%3===0?1:2]);
  }
}
function impact(g,f){
  const p=clamp(f.progress),weight=clamp(f.weight??.34),pal=colors(f);
  const r=sat(f.radius||.7,.40,4.55),spread=r*(.27+p*1.02);
  if(p<.36&&f.type==='impact'){
    const y=f.wall?.45:1.06,strength=(1-p/.36)*(.25+weight*.58);
    flare(g,f.x,y,f.z,strength,pal,f.angle||0);
  }
  if(weight>.47||r>1.3){
    const bits=weight>.72?20:14;
    arc(g,f.x,.160,f.z,spread,.094*(1-p),0,TAU,p<.35?pal[3]:pal[1],bits);
    if(p<.72)arc(g,f.x,.154,f.z,spread*.82,.055*(1-p),.14,TAU+.14,pal[2],bits);
  }
  if(p<.89)sparks(g,f,pal,weight>.65?18:9,1.22);
}
function flare(g,x,y,z,r,pal,angle){
  // Two angled planes keep the hit sparkle visible from the isometric camera.
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.31+angle*.27,rx=Math.cos(a)*r,ry=Math.sin(a)*r;
    const origin=[x,y,z],tip=[x+rx*.86,y+ry,z-rx*.50];
    const a1=[x-ry*.15,y+rx*.16,z+ry*.09],b1=[x+ry*.12,y-rx*.13,z-ry*.08];
    tri(g,origin,a1,tip,pal[4]);tri(g,origin,tip,b1,pal[3]);
  }
}
function dashTrail(g,f){
  if(!Number.isFinite(f.toX)||!Number.isFinite(f.toZ))return;
  const p=clamp(f.progress),a=f.angle||0,k=1-p,px=Math.cos(a),pz=-Math.sin(a);
  const dx=f.toX-f.x,dz=f.toZ-f.z,dist=Math.hypot(dx,dz);
  if(dist<.02)return;
  const palette=colors(f);
  for(let i=-2;i<=2;i++){
    const s=i/2,spread=.31*(Math.abs(s)+p*.4);
    const x=f.x+px*spread*Math.sign(s),z=f.z+pz*spread*Math.sign(s);
    const head=f.toX+px*.21*s,end=f.toZ+pz*.21*s;
    const step=.12+.12*Math.abs(i);
    tri(g,[x-dx*p*.5,.22+step,z-dz*p*.5],
      [head+px*.078*k,.13+step,end+pz*.078*k],
      [head-px*.078*k,.19+step,end-pz*.078*k],i===0?palette[3]:palette[1+(Math.abs(i)%2)]);
  }
}
function ripple(g,f,t){
  const r=sat(f.radius||.6,.18,6),p=clamp(f.progress),phase=(t*.63+f.x*.21+f.z*.35)%1;
  const isWater=f.type==='water',a=isWater?['#568d9c','#8ac2cf']:['#9c7555','#c89f67'];
  const surface=isWater?'#365e6c':'#493542';
  const seed=f.x*37.1+f.z*87.31,steps=16;
  const banks=[];
  for(let i=0;i<steps;i++){
    const a=i*TAU/steps,uneven=1-.08*splitmix(seed+i)-.09*Math.sin(a*3);
    banks.push(point(f.x,.122,f.z,r*uneven,a));
  }
  for(let i=0;i<steps;i++){
    const n=(i+1)%steps;
    tri(g,[f.x,.122,f.z],banks[i],banks[n],surface);
    if(i%5!==2)tri(g,banks[i],banks[n],point(f.x,.123,f.z,r*.72,(i+.5)*TAU/steps),a[0]);
  }
  for(let i=0;i<3;i++){
    const wave=(Math.abs(phase)+i/3)%1,R=r*(.28+.59*wave);
    const heading=t*.17+i*2.1+p*.14;
    arc(g,f.x,.125+i*.003,f.z,R,.023,heading,heading+2.1-.75*wave,a[i%2],9);
  }
}
function flames(g,f,t){
  const r=sat(f.radius||.55,.23,5),x=f.x,z=f.z,p=clamp(f.progress);
  const fire=palettes.gold;
  arc(g,x,.132,z,r,.093,0,TAU,palettes.red[1],17);
  // Separate tongues evade the static ideal cone. Their roots remain inside the burning material.
  const n=Math.ceil(8+r*2);
  for(let i=0;i<n;i++){
    const seed=i*17.3+x*.41+z*.19;
    const a=splitmix(seed)*TAU,d=splitmix(seed+.7)*r*.89;
    const phase=(i*.390+t*(1.3+splitmix(seed+1)*.57))%1;
    const width=(.04+.08*splitmix(seed+3))*(1-phase*.70);
    const h=.20+.28*splitmix(seed-1)+Math.sin(phase*Math.PI)*(.42+Math.min(.27,r*.11));
    const bx=x+Math.sin(a)*d,bz=z+Math.cos(a)*d;
    tri(g,[bx-width,.14,bz-width*.41],[bx+width,.15,bz+width*.41],
      [bx+Math.sin(seed+phase*3)*.16,h,bz+Math.cos(seed+phase*3)*.09],fire[i%3===2?3:2]);
    if(i%3===0)g.taper(bx+.08*phase,.22+h*.80+phase*.28,bz,width*.39,0,width*.95,fire[3],4);
  }
  if(p<.21)sparks(g,f,fire,8,.34);
}
function steam(g,f,t){
  const p=clamp(f.progress),r=sat(f.radius||.7,.30,5),x=f.x,z=f.z,grow=Math.sin(p*Math.PI*.71);
  if(p>.83)return;
  arc(g,x,.138,z,r*(.4+.51*p),.05*(1-p),0,TAU,'#d7c8b1',18);
  for(let i=0;i<7;i++){
    const a=i*2.39996+t*.57,d=.1+r*grow*(.18+splitmix(x*i+z)*.32);
    const y=.32+p*1.32+(i%3)*.18;
    const w=r*(.13+.16*p)*(1-p*.38);
    const bx=x+Math.sin(a)*d,bz=z+Math.cos(a)*d;
    g.taper(bx,y,bz,w,w*1.36,w*1.9,i%2?'#9babb1':'#d0d7d7',5);
  }
}
function shock(g,f,t,light=false){
  const p=clamp(f.progress),r=sat(f.radius||1,.20,5);
  const TX=Number.isFinite(f.toX)?f.toX:f.x,TZ=Number.isFinite(f.toZ)?f.toZ:f.z;
  const len=Math.hypot(TX-f.x,TZ-f.z),n=len>.16?1:5;
  const seed=Math.floor(t*29)+f.x*641+f.z*187;
  for(let arm=0;arm<n;arm++){
    const a=TAU*arm/n+splitmix(seed+arm)*.4,step=8;
    const endX=len>.16?TX:f.x+Math.sin(a)*r;
    const endZ=len>.16?TZ:f.z+Math.cos(a)*r;
    const dir=Math.atan2(endX-f.x,endZ-f.z),dx=Math.cos(dir),dz=-Math.sin(dir);
    let last=[f.x,.49+p*.14,f.z];
    for(let i=1;i<=step;i++){
      const k=i/step,jig=(splitmix(seed+i*2.37+arm)-.5)*Math.sin(Math.PI*k)*(.38+r*.15);
      const x=f.x+(endX-f.x)*k+dx*jig,z=f.z+(endZ-f.z)*k+dz*jig;
      const now=[x,.19+splitmix(seed+i*6.17+arm)*.44+Math.sin(k*Math.PI)*.56,z];
      const w=.036*(1-p*.78);
      if(light)softRibbon(g,[last[0]-dx*.13,last[1]-.029,last[2]-dz*.13],[now[0]-dx*.13,now[1]-.029,now[2]-dz*.13],
        [last[0]+dx*.13,last[1]+.029,last[2]+dz*.13],[now[0]+dx*.13,now[1]+.029,now[2]+dz*.13],'#8acbff',.42*(1-p));
      else{
        g.beam(...last,...now,w*1.22,i%2?'#99e6ff':'#dcc1ff');
        if(i===2||i===5){
          const branch=(i===2?.40:-.48)*(1-p*.72);
          const edge=[now[0]+dx*branch,now[1]-.22,now[2]+dz*branch],fork=[edge[0]+dx*branch*.69,edge[1]-.06,edge[2]+dz*branch*.69];
          g.beam(...last,...edge,w*.62,'#ab84fa');g.beam(...edge,...fork,w*.42,'#b5d9ff');
        }
      }
      last=now;
    }
  }
}
function crystal(g,f,fall=false){
  const p=f.persistent?.50:clamp(f.progress),r=sat(f.radius||.65,.25,5),pal=fall?palettes.gold:palettes.cyan;
  const count=fall?9:13;
  if(p<.90)arc(g,f.x,.14,f.z,r*(.52+p*.52),.038,0,TAU,pal[2],20);
  for(let i=0;i<count;i++){
    const a=i*TAU/count+.31*splitmix(f.x+i+f.z),d=r*(.36+p*.60)*(.20+splitmix(i*7.19));
    const h=.09+Math.abs(Math.sin(i*2.17))*.2+(fall?.3:.46)*(1-p),w=(.04+.07*splitmix(i+f.x))*(1-p*.58);
    const [x,y,z]=point(f.x,h,f.z,d,a);
    g.taper(x,y,z,w,.012,h*.92,i%4===0?pal[2]:pal[fall?1:3],4);
  }
}
function strikePhase(f,fallback){
  const frame=clamp(f.progress);
  return sat(f.strikeAt==null?fallback:f.strikeAt/(f.duration||1),0,.9) - frame;
}
function runeCircle(g,x,z,r,p,pal,legs){
  const angle=p*.74;
  for(let i=0;i<legs;i++){
    const a=TAU*i/legs+angle,b=a+TAU/legs*.82;
    arc(g,x,.162,z,r,.039,a,b,pal[3],4);
    const corner=point(x,.172,z,r*.91,a),next=point(x,.172,z,r*.72,a+TAU/legs*.48);
    flatLine(g,corner[0],corner[2],next[0],next[2],.17,.062,pal[2]);
    if(p<.74){
      const head=point(x,.178,z,r*1.12,a);
      tri(g,head,point(x,.178,z,r*1.02,a-.08),point(x,.178,z,r*1.02,a+.08),pal[4]);
    }
  }
}
function invocation(g,f,p,pal,light){
  const {x,z,weapon,skill}=f,r=f.radius||1.1;
  const counts={sword:6,greatsword:4,bow:5,scales:8,wand:7};
  const count=(counts[weapon]||5)+(f.evolved?2:0);
  if(light){
    halo(g,x,.178,z,r*(1.32+p*.65),pal[2],.66*(1-p));
    return;
  }
  if(p<.82)runeCircle(g,x,z,r*(.86+.50*p),p,pal,count);
  const burst=Math.sin(p*Math.PI);
  for(let j=0;j<count;j++){
    const a=j*TAU/count+(f.angle||0)+p*(skill===1?-1.2:1.6);
    const radius=r*(.60+p*.87),h=.22+burst*(.84+.13*(f.pattern||0));
    const bend=weapon==='bow'?.52:weapon==='greatsword'?.14:.32;
    const tail=point(x,.14,z,radius*.62,a-bend),tip=point(x,h,z,radius,a);
    const outer=point(x,h*.55,z,radius*.96,a-.14),inner=point(x,.18,z,radius*.47,a-bend);
    tri(g,tail,tip,outer,pal[3]);tri(g,tail,inner,tip,pal[j%2?1:2]);
  }
}
function fallingStar(g,f,p,pal,light){
  const {x,z,radius:r}=f;
  const remaining=strikePhase(f,.73),after=Math.max(0,-remaining);
  if(remaining>0){
    const y=.24+4.65*clamp(remaining/.72)**1.04,spin=p*4.1;
    const radius=.27+Math.min(.91,r*.21);
    if(light){
      softRibbon(g,[x-.64,y,z],[x-.18,y+2.6,z],[x+.64,y,z],[x+.18,y+2.6,z],pal[2],.86);
      halo(g,x,.195,z,r,pal[2],.28+p*.47);
      return;
    }
    for(let i=0;i<8;i++){
      const a=spin+i*TAU/8;
      const tip=point(x,y,z,radius,a),inside=point(x,y+.09,z,radius*.42,a+TAU/16);
      tri(g,[x,y+.44,z],tip,inside,pal[i%2?3:4]);
      tri(g,[x,y-.33,z],inside,tip,pal[i%3?2:3]);
    }
    runeCircle(g,x,z,r*.87,p,pal,8);
  }else if(light){
    halo(g,x,.186,z,r*(.83+after),pal[3],.76*clamp(1-after*3.55));
    if(after<.15)softRibbon(g,[x-.58,.17,z],[x-.11,3.9,z],[x+.58,.17,z],[x+.11,3.9,z],pal[4],.66*(1-after*6));
  }else{
    const flash=clamp(1-after*3.4);
    for(let n=0;n<8;n++){
      const a=n*TAU/8+p*1.2;
      const rim=point(x,.18,z,r*(.58+after*.86),a);
      tri(g,point(x,.26,z,r*.28,a-.10),[x,.25+flash*3.1,z],rim,pal[n%2?3:2]);
    }
    arc(g,x,.185,z,r*(.59+after*1.46),.10*flash,0,TAU,pal[4],24);
  }
}
function risingFire(g,f,p,pal,light){
  const {x,z,radius:r}=f;
  const remaining=strikePhase(f,.02),phase=clamp(Math.max(0,-remaining)/(1-Math.max(.02,remaining+p)));
  if(remaining>0){
    if(light)halo(g,x,.165,z,r*.9,pal[2],.26);
    else runeCircle(g,x,z,r*.67,p,pal,5);
    return;
  }
  const lift=Math.sin(Math.PI*Math.min(1,phase*1.1))**.63;
  const height=(2.48+Math.min(1.65,r*.62))*lift;
  if(light){
    halo(g,x,.170,z,r*(.78+.62*phase),pal[2],.83*(1-phase));
    softRibbon(g,[x-r*.47,.21,z],[x-.075,height+.45,z],[x+r*.47,.21,z],[x+.075,height+.45,z],pal[2],.61*lift);
    return;
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6+.32,seed=x+z+i;
    const offset=r*(.31+.27*splitmix(seed)),h=height*(.61+.39*splitmix(i+z));
    const twist=(i%2?1:-1)*(.54+.36*splitmix(seed+6));
    const spiral=(u,spread)=>{
      const turn=a+twist*u+phase*.82;
      const width=Math.sin(Math.PI*(.08+.92*u))**.68*(.15+r*.081)*(1-phase*.61);
      const start=point(x,.175+h*u,z,offset*(1-u*.56)+.25*u*u,turn);
      return [start[0]+Math.cos(turn)*width*spread,start[1],start[2]-Math.sin(turn)*width*spread];
    };
    for(let k=0;k<6;k++){
      const a=k/6,b=(k+1)/6;
      quad(g,spiral(a,-1),spiral(b,-1),spiral(b,.99),spiral(a,.99),pal[k<3?1:2]);
      quad(g,spiral(a,-.52),spiral(b,-.40),spiral(b,.24),spiral(a,.40),pal[k<5?3:2]);
    }
    if(i%2===0){
      const tip=point(x,.16,z,offset+r*.37,a);
      const crack=point(x,.168,z,offset*.69,a+.27);
      flatLine(g,x,z,crack[0],crack[2],.17,.08*(1-phase),pal[3]);
      flatLine(g,crack[0],crack[2],tip[0],tip[2],.169,.052*(1-phase),pal[2]);
    }
  }
  if(phase<.75)arc(g,x,.176,z,r*(.52+phase*.56),.082*(1-phase),0,TAU,pal[3],18);
  sparks(g,{...f,progress:phase,weight:.56},pal,10,1.18);
}
function fallingArrows(g,f,p,pal,light){
  const {x,z,radius:r}=f,count=f.evolved?22:17;
  for(let j=0;j<count;j++){
    if(light&&j%2)continue;
    const t=(p*(f.evolved?4.4:2.72)+splitmix(j*2.73)*.56)%1,a=j*2.40,d=r*Math.sqrt((j+.5)/count);
    const [tx,,tz]=point(x,0,z,d,a),y=.14+5.1*(1-t);
    const head=[tx+y*.29,y,tz+y*.12],tail=[tx+(y+1.56)*.29,y+1.56,tz+(y+1.56)*.12];
    const width=.14+.10*splitmix(j+3);
    if(light){
      softRibbon(g,[head[0]-width,head[1],head[2]], [tail[0]-.016,tail[1],tail[2]],
        [head[0]+width,head[1],head[2]], [tail[0]+.016,tail[1],tail[2]],pal[2],.62*(1-p*.58));
      continue;
    }
    tri(g,[head[0]-width*.62,y+.23,head[2]],head,tail,pal[2]);
    tri(g,head,[head[0]+width*.33,y+.13,head[2]],tail,pal[4]);
    if(t>.86){
      const size=(t-.86)*3.6;
      arc(g,tx,.174,tz,size,.040,0,TAU,pal[3],7);
      flare(g,tx,.34,tz,size*.43,pal,j);
    }
  }
  if(light)halo(g,x,.177,z,r*(.92+p*.34),pal[2],.43*(1-p));
  else if(p<.90)runeCircle(g,x,z,r*.98,p,pal,6);
}
function spell(g,f,light=false){
  const {x,z,radius:r,type}=f,p=clamp(f.progress),pal=colors(f);
  if(type==='invocation'){invocation(g,f,p,pal,light);return}
  if(type==='starfall'){fallingStar(g,f,p,pal,light);return}
  if(type==='arrowfall'){fallingArrows(g,f,p,pal,light);return}
  if(type==='eruption'||type==='judgment'){risingFire(g,f,p,pal,light);return}
  if(type==='crescent'){
    const heading=f.angle||0,reach=r;
    const head=Math.min(1,.14+p*2.4),tail=Math.max(0,(p-.46)/.54);
    if(head<=tail)return;
    const start=heading-1.44+tail*2.88,step=(head-tail)*2.88/14;
    for(let j=0;j<14;j++){
      const a=start+j*step,b=a+step,thick=.14+.52*Math.sin((j+.5)*Math.PI/14);
      const tip=point(x,1.01,z,reach,a),edge=point(x,1.02,z,reach,b);
      const exit=point(x,.96,z,reach*(1-thick),b),base=point(x,.95,z,reach*(1-thick),a);
      if(light)softRibbon(g,tip,edge,base,exit,pal[2],.80*(1-p));
      else{quad(g,tip,edge,exit,base,pal[j%4?3:4]);tri(g,tip,base,point(x,.78,z,reach*(.36-thick*.27),a+.22),pal[2]);}
    }
    return;
  }
  if(light){halo(g,x,.16,z,r*(.84+.31*p),pal[2],.48*(1-p));return}
  if(type==='aegis'||type==='summonSeal'){
    const shield=type==='aegis',count=shield?6:9;
    runeCircle(g,x,z,r*(shield?1.13:.65+.48*p),p,pal,count);
    for(let j=0;j<count;j++){
      const a=p*TAU+j*TAU/count,h=shield?1.36:1.81*Math.sin(p*Math.PI);
      const base=point(x,.26,z,r,a),tip=point(x,h+.42,z,r*.79,a+.24);
      const next=point(x,.17,z,r,a+.45),fold=point(x,h*.42+.41,z,r*1.05,a+.29);
      tri(g,base,tip,fold,pal[3]);tri(g,fold,tip,next,pal[j%3===0?4:2]);
    }
  }
}
export function drawWarningFill(g,effects){
  for(const f of effects){
    if(f.type==='dangerZone'){
      const center=[f.x,.13,f.z],half=f.halfAngle??Math.PI,start=(f.angle||0)-half;
      for(let i=0;i<32;i++)tri(g,center,point(f.x,.13,f.z,f.radius,start+2*half*i/32),point(f.x,.13,f.z,f.radius,start+2*half*(i+1)/32),'#ea424d');
    }else if(f.type==='dangerLane'){
      flatLine(g,f.x,f.z,f.x+Math.sin(f.angle)*f.range,f.z+Math.cos(f.angle)*f.range,.13,2*f.radius,'#ea424d');
    }
  }
}
function danger(g,f){
  const {x,z,radius:r}=f,p=clamp(f.progress);
  const core=p>.80?'#f39a97':'#cd676a',ink='#703747';
  if(f.type==='dangerZone'){
    if(f.halfAngle<Math.PI){
      const a=f.angle-f.halfAngle,b=f.angle+f.halfAngle;
      for(const edge of [a,b])flatLine(g,x,z,x+r*Math.sin(edge),z+r*Math.cos(edge),.14,.065,core);
      arc(g,x,.14,z,r,.09,a,b,core,20);
      arc(g,x,.145,z,r-.10,.048,a,a+(b-a)*p,'#ef9293',18);
      return;
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      arc(g,x,.135,z,r*.87,.036,a-.15,a+.15,'#be959a',3);
    }
    arc(g,x,.137,z,r,.17,0,TAU,ink,32);
    arc(g,x,.139,z,r,.085,0,TAU,core,32);
    arc(g,x,.143,z,r-.105,.055,-Math.PI/2,-Math.PI/2+TAU*p,'#ef9293',Math.ceil(24*p)||1);
    return;
  }
  const sx=Math.sin(f.angle),sz=Math.cos(f.angle),tx=x+sx*f.range,tz=z+sz*f.range;
  const px=sz*r,pz=-sx*r;
  for(const sign of [-1,1])flatLine(g,x+sign*px,z+sign*pz,tx+sign*px,tz+sign*pz,.138,.17,ink);
  flatLine(g,tx-px,tz-pz,tx+px,tz+pz,.143,.038,core);
  flatLine(g,x+px,z+pz,tx+px,tz+pz,.143,.078,core);
  flatLine(g,x-px,z-pz,tx-px,tz-pz,.143,.078,core);
  const leadX=x+(tx-x)*p,leadZ=z+(tz-z)*p;
  flatLine(g,leadX-px,leadZ-pz,leadX+px,leadZ+pz,.145,.10,'#ef9293');
}
function hoofDust(g,f){
  const p=clamp(f.progress),r=f.radius*(.46+p*.85),a=f.angle||0;
  for(let i=0;i<6;i++){
    const angle=a+Math.PI+1.23*(i/2.5-1);
    const lift=Math.sin(Math.PI*p)*(.13+i%3*.08);
    const base=point(f.x,.14+lift,f.z,r*(.52+splitmix(i+f.x)*.61),angle);
    const left=[base[0]-.045,base[1],base[2]-.045],right=[base[0]+.063,base[1]+.038*(1-p),base[2]+.012];
    tri(g,left,right,point(f.x,.15+lift+.10*(1-p),f.z,r*1.24,angle+.11),f.color);
  }
}
function arrival(g,f){
  const p=clamp(f.progress),r=f.radius||1.08;
  const lift=Math.sin(Math.PI*p);
  const pal=colors(f);
  for(let j=0;j<7;j++){
    const a=j*TAU/7+p*.87;
    const base=point(f.x,.145,f.z,r*(.92-.42*p),a);
    const tip=point(f.x,.16+lift*(.21+.23*splitmix(j+f.x)),f.z,r*(.73-.48*p),a-.26);
    tri(g,base,tip,point(f.x,.16,f.z,r*(.70-.37*p),a+.20),p>.61?pal[1]:pal[2]);
  }
}
const isDanger=f=>f.type==='dangerLane'||f.type==='dangerZone';
function oneFx(g,f,t){
  const x=f.x,z=f.z,ang=f.angle||0,r=f.radius||.5,p=clamp(f.progress),col=f.color||GOLD;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  switch(f.type){
    case 'dangerLane':case 'dangerZone':danger(g,f);break;
    case 'hooves':hoofDust(g,f);break;
    case 'arrival':arrival(g,f);break;
    case 'ring':{
      // Outer line holds the exact hazard boundary through the entire warning.
      arc(g,x,.104,z,r,Math.min(.081,r*.12),0,TAU,col,26);
      arc(g,x,.110,z,r-.015,.074,-Math.PI/2,-Math.PI/2+TAU*p,'#ffe3ab',Math.max(1,Math.ceil(24*p)));
      break;
    }
    case 'crescent': case 'invocation': case 'starfall': case 'aegis': case 'summonSeal': case 'eruption': case 'arrowfall': case 'judgment':spell(g,f);break;
    case 'slash':slash(g,f);break;
    case 'bolt':
    case 'arrow':{
      g.push();g.translate(x,.96,z);g.rotateY(ang);
      if(f.type==='arrow'){
        g.beam(0,0,f.needle?-1.3:-.49,0,0,.28,f.needle?.042:.026,f.needle||f.fragment?col:'#f1d59e');
        if(f.needle||f.fragment)for(const side of [-1,1]){
          const wing=f.fragment?.24:.09;
          tri(g,[0,0,.34],[side*wing,.015,-.34],[0,.025,f.needle?-1.46:-.70],col);
        }
        for(const s of [-1,1]){
          tri(g,[0,.02,.44],[s*.086,0,.231],[0,-.035,.258],CREAM);
          tri(g,[0,0,-.38],[s*.081,.009,-.52],[0,.011,-.47],col);
        }
      }else{
        const R=Math.max(.12,Math.min(.26,r*.73));
        g.taper(0,.016,0,R*.71,0,R*1.5,CREAM,6);
        g.taper(0,-.03,0,R,0,R*.63,col,7);
        for(const s of [-1,1]){
          tri(g,[s*R,0,.04],[0,R*.54,-.05],[0,-.01,-.65],col);
          tri(g,[s*R*.46,R*.43,-.16],[s*R*.61,.02,-.26],[s*R*.15,0,-.82],col);
        }
      }g.pop();break;
    }
    case 'sanctuary':
      arc(g,f.x,.145,f.z,f.radius,.095,0,TAU,'#d6ad74',48);
      arc(g,f.x,.15,f.z,f.radius-.16,.074,0,TAU*f.progress,'#fff0ad',36);
      for(let i=0;i<6;i++){
        const a=i*TAU/6;g.taper(f.x+Math.sin(a)*f.radius,.26,f.z+Math.cos(a)*f.radius,.09,0,.39,'#ffcf8c',5);
      }
      break;
    case 'impact':
    case 'burst':impact(g,f);break;
    case 'trail':dashTrail(g,f);break;
    case 'fire':flames(g,f,t);break;
    case 'water':
    case 'oil':ripple(g,f,t);break;
    case 'steam':steam(g,f,t);break;
    case 'shock':shock(g,f,t);break;
    case 'frost':crystal(g,f);break;
    case 'fall':crystal(g,f,true);break;
    case 'block':sparks(g,f,palettes.cyan,11,.65);break;
    case 'text':digits(g,f);break;
  }
}
function visibleEffects(fx){
  if(!Array.isArray(fx))return fx?[fx]:[];
  if(fx.length<=86)return fx;
  const warning=fx.filter(isDanger);
  const detailLimit=Math.max(1,86-warning.length);
  const detail=fx.filter(f=>!isDanger(f)).slice(-detailLimit);
  return [...warning,...detail];
}
export function drawFx(g,fx,t=0){for(const f of visibleEffects(fx))oneFx(g,f,t);}
const spells=new Set(['arrowfall','aegis','summonSeal','eruption','judgment','crescent','invocation','starfall']);
const luminous=new Set(['slash','impact','burst','fire','shock','steam','frost','bolt','arrow',...spells]);
const brightSkills=new Set(['arrowfall','eruption','invocation','starfall','shock','summonSeal','burst']);

export function combatLights(fx,hero){
  const lights=[];
  const cast=(point,y,radius,color,intensity)=>{
    if(intensity>.07&&Number.isFinite(point.x)&&Number.isFinite(point.z))lights.push({x:point.x,y,z:point.z,radius,color,intensity});
  };
  if(hero?.charge>.08)cast(hero,hero.mounted?2.3:1.25,3.5+1.65*hero.charge,'#ffc173',.21+ .51*hero.charge);
  for(const f of Array.isArray(fx)?fx:[]){
    const p=clamp(f.progress);
    if(f.side==='enemy'||p>.91)continue;
    const color=f.color||GOLD,scale=f.radius||1;
    if(brightSkills.has(f.type)){
      const pulse=f.type==='starfall'||f.type==='eruption'?1-Math.min(1,Math.abs(strikePhase(f,f.type==='starfall'?.73:.17))*1.88):1-p*.82;
      const y=f.type==='starfall'?1.94:f.type==='eruption'?1.24:.67;
      cast(f,y,3.65+Math.min(3.3,scale*.95),color,pulse*(f.type==='summonSeal'?.44:.93));
    }else if(f.type==='slash'){
      const amid=(f.angle||0)+.42*p*(f.direction||1);
      const swing={x:f.x+Math.sin(amid)*scale*.51,z:f.z+Math.cos(amid)*scale*.51};
      cast(swing,f.mounted?2.28:1.02,2.75+scale*.69,color,(.34+.52*clamp(f.weight)+.11*(f.charge||0))*(1-p)**1.65);
    }else if(f.type==='impact'&&f.weight>.65){
      cast(f,1.04,3.45,color,f.weight*.57*(1-p)**2.3);
    }
  }
  const origin=hero||{x:0,z:0};
  const score=p=>p.intensity/(1+.037*((p.x-origin.x)**2+(p.z-origin.z)**2));
  return lights.sort((a,b)=>score(b)-score(a)).slice(0,5);
}

export function drawLightFx(g,fx,t=0,hero){
  if(!g.glowMesh)return;
  if(hero?.charge>.05){
    const charge=clamp(hero.charge),r=.61+charge*.86;
    halo(g,hero.x,.162,hero.z,r,'#ffbc5f',.24+charge*(.34+.048*Math.sin(t*18)));
    const y=hero.mounted?1.90:.92;
    for(let i=0;i<3+Math.ceil(charge*4);i++){
      const a=i*2.4-t*2.7,d=r*(.75+splitmix(i)*.26),phase=(t*1.3+i*.31)%1;
      const from=point(hero.x,y+.56*phase,hero.z,d,a),to=point(hero.x,y+.54*phase+.14,hero.z,d*.89,a+.2);
      softRibbon(g,[from[0]-.045,from[1],from[2]],[to[0]-.012,to[1],to[2]],
        [from[0]+.045,from[1],from[2]],[to[0]+.012,to[1],to[2]],'#ffd399',charge*.58);
    }
  }
  const visible=visibleEffects(fx);
  const list=visible.filter(f=>luminous.has(f.type)).reverse();
  const active=list.filter(f=>brightSkills.has(f.type)||f.type==='slash').slice(0,16);
  const accents=list.filter(f=>!active.includes(f)).slice(0,13);
  for(const f of [...accents,...active]){
    const p=clamp(f.progress),r=sat(f.radius||.55,.20,4.2),pal=colors(f);
    if(!Number.isFinite(f.x)||!Number.isFinite(f.z))continue;
    if(spells.has(f.type)){spell(g,f,true);continue}
    if(f.type==='slash'){slash(g,f,true);continue}
    if(f.type==='shock'){shock(g,f,t,true);continue}
    const transient=f.type==='impact'||f.type==='burst';
    const intensity=transient?.90*(1-p)*(1-p)*(.60+.49*clamp(f.weight)):
      f.type==='fire'?.32+.084*Math.sin(f.x*12+t*11):f.type==='bolt'||f.type==='arrow'?.17:.14*(1-p);
    halo(g,f.x,.189,f.z,r*(transient?.91+p*.92:f.type==='bolt'?3.0:1.34),pal[2],intensity);
    if(transient&&p<.34){
      const size=r*(.70+p*.57),offset=f.wall?.38:.96;
      const a=[f.x-size,offset-size*.34,f.z-size*.15],b=[f.x+size,offset+size*.34,f.z+size*.15];
      const c=[f.x-size,offset+size*.34,f.z-size*.15],d=[f.x+size,offset-size*.34,f.z+size*.15];
      softRibbon(g,a,b,c,d,pal[3],intensity*.71);
    }
  }

}
const itemColors={echo:'#c3a5eb',prism:'#abeee1',cinder:'#ffa46b',white_stone:'#f6efda',wings:'#daeede',fruit:'#e9ab75',manna:'#f3da9e',treasure:GOLD};
export function drawLoot(g,x,z,id,t=0){
  const key=typeof id==='object'?id.id:id, col=itemColors[key]||GOLD;
  const y=.72+Math.sin(t*2.3)*.095;
  arc(g,x,.118,z,.43,.030,0,TAU,col,16);
  g.push();g.translate(x,y,z);g.rotateY(t*.87);
  if(key==='wings'){
    for(const s of [-1,1]){
      tri(g,[s*.008,-.055,0],[s*.405,.332,-.02],[s*.236,-.068,.04],CREAM);
      tri(g,[s*.053,-.111,0],[s*.414,.179,-.10],[s*.198,-.126,.041],CYAN);
    }
  }else{
    g.taper(0,-.068,0,.009,.19,.25,col,5);g.taper(0,.133,0,.19,.02,.15,CREAM,5);
  }
  g.pop();
}
// Screen-right is cross(worldUp, eye). Screen-down is the horizontal part
// of the camera's viewing direction, so the arrow and gate bearings match play.
function projection(direction){
  const [ex,ey,ez]=direction||[.58,1.06,1], flat=Math.hypot(ex,ez)||1;
  const s=ex/flat,c=ez/flat,tilt=Math.max(.34,Math.abs(ey)/(Math.hypot(ex,ey,ez)||1));
  return (x,z)=>[c*x-s*z,tilt*(s*x+c*z)];
}
function pointPath(c,points,col,outline,w=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();
  if(col){c.fillStyle=col;c.fill();}if(outline){c.lineWidth=w;c.strokeStyle=outline;c.stroke();}
}
function line(c,points,col,w=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function dot(c,x,y,r,col,border){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
  if(border){c.lineWidth=1;c.strokeStyle=border;c.stroke();}
}
function marker(c,kind,x,y,r,col,back='#1f333a'){
  c.save();c.translate(x,y);c.scale(r,r);c.lineCap='round';c.lineJoin='round';
  const dark=back;
  if(kind==='boss'||kind==='mid'||kind==='elite'){
    pointPath(c,[[-.83,.52],[-1,-.48],[-.47,-.12],[0,-.83],[.47,-.12],[1,-.48],[.83,.52]],col,dark,.16);
  }else if(kind==='ephesus'||kind==='pergamum'||kind==='entry'||kind==='gate'){
    pointPath(c,[[-.90,.75],[-.90,-.15],[-.48,-.68],[0,-.91],[.48,-.68],[.90,-.15],[.90,.75],[.39,.75],[.39,-.15],[0,-.41],[-.39,-.15],[-.39,.75]],col,dark,.13);
  }else if(kind==='rest'){
    line(c,[[0,.82],[0,-.69]],col,.37);pointPath(c,[[0,-.95],[.84,-.02],[.41,.02],[.75,.34],[-.75,.34],[-.41,.02],[-.84,-.02]],col,dark,.11);
  }else if(kind==='seal'){
    pointPath(c,[[0,-1.03],[.92,0],[0,1.03],[-.92,0]],col,dark,.16);
    pointPath(c,[[0,-.56],[.53,0],[0,.57],[-.53,0]],dark,null);
    dot(c,0,0,.20,col);
  }else if(kind==='event'){
    pointPath(c,[[.02,-1.02],[.18,-.30],[.62,-.49],[.85,.16],[.43,.76],[-.05,.87],[-.53,.63],[-.64,.07],[-.21,-.54],[-.13,-.16]],col,dark,.16);
    pointPath(c,[[.03,.05],[.18,.41],[.01,.65],[-.21,.47]],dark,null);
  }else if(kind==='treasure'){
    pointPath(c,[[-.9,.55],[-.9,-.24],[-.6,-.6],[.62,-.6],[.92,-.24],[.92,.55]],col,dark,.13);
    line(c,[[-.82,-.07],[.82,-.07]],dark,.17);line(c,[[0,-.15],[0,.19]],dark,.20);
  }else if(kind==='forge'||kind==='workshop'){
    line(c,[[-.49,.66],[.35,-.27]],col,.33);line(c,[[-.16,-.66],[.79,.15]],col,.44);
  }else if(kind==='journal'){
    pointPath(c,[[-1,-.64],[-.12,-.54],[0,-.37],[.12,-.54],[1,-.64],[1,.49],[.11,.60],[0,.75],[-.12,.60],[-1,.49]],col,dark,.16);
    line(c,[[0,-.35],[0,.51]],dark,.11);
  }else if(kind==='training'){
    line(c,[[-.54,.60],[.63,-.69]],col,.29);line(c,[[-.54,-.56],[.59,.64]],col,.29);
    line(c,[[-.74,.17],[-.14,.74]],col,.17);line(c,[[.14,.74],[.69,.20]],col,.17);
  }else if(kind==='shop'||kind==='merchant'){
    pointPath(c,[[0,-.90],[.78,-.18],[.60,.72],[-.60,.72],[-.78,-.18]],col,dark,.12);
  }else dot(c,0,0,.52,col);c.restore();
}
const floors=new WeakMap();
function floorTiles(world){
  let f=floors.get(world);if(f)return f;
  const village=world.kind==='village',hx=world.bounds?.halfX??(village?17:10.5),hz=world.bounds?.halfZ??(village?13.3:8.5),step=village?.9:.72;
  const runs=[];
  for(let z=-hz;z<hz;z+=step){
    let start=null;
    for(let x=-hx;x<hx;x+=step){
      const open=!world.canWalk||world.canWalk(x+step*.5,z+step*.5,.11);
      if(open&&start===null)start=x;
      if((!open||x+step>=hx)&&start!==null){runs.push([start,z,open?Math.min(hx,x+step):x,Math.min(hz,z+step)]);start=null;}
    }
  }
  f={runs,hx,hz};floors.set(world,f);return f;
}
function heroArrow(c,at,look,r){
  const dx=look[0]-at[0],dy=look[1]-at[1],n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  const v=(d,s)=>[at[0]+(ux*d-uy*s)*r,at[1]+(uy*d+ux*s)*r];
  pointPath(c,[v(1.28,0),v(-.8,-.82),v(-.32,0),v(-.8,.82)],'#fff6ca','#273538',1.1);
}
function floorMap(c,world,run,hero,left,top,w,h,project){
  const {runs,hx,hz}=floorTiles(world);
  const v=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([x,z])=>project(x,z));
  const mx=Math.max(...v.map(p=>Math.abs(p[0]))),my=Math.max(...v.map(p=>Math.abs(p[1])));
  const scale=Math.min((w-8)/(2*mx),(h-7)/(2*my));
  const pt=(x,z)=>{const [a,b]=project(x,z);return[left+w*.5+a*scale,top+h*.5+b*scale];};
  pointPath(c,[pt(-hx,-hz),pt(hx,-hz),pt(hx,hz),pt(-hx,hz)],'#15252c','#8b8876',.9);
  c.fillStyle='#3e5150';c.beginPath();
  for(const [x,z,xx,zz] of runs){c.moveTo(...pt(x,z));c.lineTo(...pt(xx,z));c.lineTo(...pt(xx,zz));c.lineTo(...pt(x,zz));c.closePath();}
  c.fill();const village=world.kind==='village';
  if(village){
    line(c,[pt(0,-6.8),pt(0,10.2)],'#746c58',1);line(c,[pt(-12.7,-4.15),pt(12.7,-4.15)],'#746c58',1);
  }
  const r=Math.max(2.5,Math.min(5.2,Math.min(w,h)*.051));
  for(const o of world.objects||[]){const [x,y]=pt(o.x,o.z);marker(c,o.type,x,y,r*.93,'#d1bd92');}
  for(const d of world.doors||[]){
    const [x,y]=pt(d.x,d.z),isSeal=run?.map?.sealRoomId===d.target;
    const room=run?.map?.rooms?.find(a=>a.id===d.target);
    const kind=village?d.target:isSeal?'seal':room?.kind;
    const col=d.sealed?'#a45e62':kind==='event'?'#d9a3e8':
      kind==='seal'?(room?.cleared?'#aad0b8':'#ffd580'):
      kind==='pergamum'||kind==='boss'||kind==='mid'?RED:
      kind==='ephesus'||kind==='rest'?CYAN:kind==='elite'?GOLD:'#dccda2';
    marker(c,village?'gate':kind==='normal'?'gate':kind||'gate',x,y,r*1.15,col);
  }
  if(hero&&Number.isFinite(hero.x)&&Number.isFinite(hero.z)){
    const at=pt(hero.x,hero.z),f=hero.angle||0;
    heroArrow(c,at,pt(hero.x+Math.sin(f),hero.z+Math.cos(f)),r*1.06);
  }
}
function graphPoint(room,left,top,w,h){
  return [left+w*.50+(room.x-room.y)*w*.135,top+h*.89-(room.x+room.y)*h*.13];
}
export function mapDestination(canvas,map,x,y){
  const w=canvas.clientWidth,h=canvas.clientHeight,graph=Math.round(w*.39);
  if(x<w-graph)return null;
  let nearest=null,best=Math.min(14,graph*.12);
  for(const room of map.rooms){
    const [nx,ny]=graphPoint(room,w-graph+1,1,graph-2,h-2);
    const d=Math.hypot(x-nx,y-ny);
    if(d<best){best=d;nearest=room}
  }
  return nearest;
}
function graphMap(c,map,left,top,w,h){
  const node=room=>graphPoint(room,left,top,w,h);
  const byId=new Map(map.rooms.map(r=>[r.id,r])), current=byId.get(map.current);
  const seal=byId.get(map.sealRoomId),sealed=seal&&!seal.cleared;
  const dotR=Math.max(1.5,Math.min(4.0,Math.min(w/9.7,h/11)));
  for(const room of map.rooms){
    for(const id of room.neighbors||[]){
      const b=byId.get(id);if(!b||room.id>=id)continue;
      const highlight=(room===current||b===current);
      line(c,[node(room),node(b)],highlight?'#d3b679':'#566466',highlight?1.4:1);
    }
  }
  for(const room of map.rooms){
    const [x,y]=node(room),active=room===current;
    if(active)dot(c,x,y,dotR+1.9,'#273a3d','#f5db91');
    if(room.kind==='normal')dot(c,x,y,dotR*.70,active?'#fff1c8':room.cleared?'#aad0b8':'#53646b',room.cleared?'#acc3b4':null);
    else {
      const kind=room===seal?'seal':room.kind;
      const col=active?'#fff1c8':room.cleared?'#a9cbbb':kind==='seal'?'#ffd580':
        kind==='event'?'#d9a3e8':kind==='boss'?(sealed?'#96565f':'#eaa08a'):'#d6c18f';
      marker(c,kind,x,y,dotR,col);
    }
  }
}
export function paintMap(canvas,run,world,hero,cameraDirection){
  if(!canvas||!world)return;
  const width=canvas.clientWidth||canvas.width||144,height=canvas.clientHeight||canvas.height||96;
  if(width<2||height<2)return;const dpr=Math.min(2,globalThis.devicePixelRatio||1);
  const w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const c=canvas.getContext('2d');if(!c)return;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
  const village=world.kind==='village',map=run?.map,project=projection(cameraDirection);
  const hasGraph=!village&&map?.rooms?.length;
  const graphW=hasGraph?Math.round(width*.39):0;
  c.fillStyle='#15232bdd';c.fillRect(0,0,width,height);
  floorMap(c,world,run,hero,0,0,width-graphW,height,project);
  if(hasGraph){
    line(c,[[width-graphW,4],[width-graphW,height-4]],'#4a5351',1);
    graphMap(c,map,width-graphW+1,1,graphW-2,height-2);
  }
}
