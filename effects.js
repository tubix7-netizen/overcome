// World-space combat cues share the movement plane and the actual hit radii.
const TAU = Math.PI * 2;
const GOLD='#f4ca7e', CREAM='#fff4da', CYAN='#a9f1df', RED='#ec917c';
const clamp=v=>Math.max(0,Math.min(1,v||0));
const sat=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const splitmix=n=>{n=Math.sin(n*17.81+.67)*7153.179;return n-Math.floor(n)};
const palettes={
  gold:['#513245','#a73f2a','#f59e45','#ffe4a0','#fffbea'],
  cyan:['#23394e','#246b88','#5bc9d9','#afeff4','#f2ffff'],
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
  const r=a.mounted?.53:shadowSizes[a.role]||.38;
  g.push();g.translate(a.x||0,.082,a.z||0);g.rotateY(a.angle||0);
  g.scale(r,.018,r*(a.mounted?2.6:a.role==='shade'?1.48:.86));g.taper(0,0,0,1,1,.12,'#363b3f',12);
  g.pop();
  if(a.role==='hero'){
    // The head of the foot-ring gives the player an unobtrusive facing indicator.
    arc(g,a.x,.101,a.z,a.mounted?1.16:.445,.032,a.angle-.71,a.angle+.71,a.mounted?GOLD:CYAN,8);
    if(a.charge>.025)arc(g,a.x,.107,a.z,.517,.052,Math.PI,Math.PI+TAU*clamp(a.charge),GOLD,20);
  }
}
const bars={
  '0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc',
  '5':'afgcd','6':'afgecd','7':'abc','8':'abcdefg','9':'abfgcd'
};
const segments={a:[0,1,.54,1],b:[.54,1,.54,.53],c:[.54,.47,.54,0],d:[0,0,.54,0],e:[0,0,0,.47],f:[0,.53,0,1],g:[0,.50,.54,.50]};
function billboardStroke(g,x1,y1,x2,y2,w,col){
  const dx=x2-x1,dy=y2-y1,h=Math.hypot(dx,dy)||1,px=-dy*w/h,py=dx*w/h;
  quad(g,[x1+px,y1+py,0],[x1-px,y1-py,0],[x2-px,y2-py,0],[x2+px,y2+py,0],col);
}
function digits(g,fx){
  const text=String(fx.text||''),p=clamp(fx.progress);
  g.push();g.translate(fx.x,2.16+.65*p,fx.z);g.rotateY(.525);g.rotateX(-.40);
  const scale=.35+(fx.critical?.10:0)+Math.sin(Math.min(1,p*4)*Math.PI)*.115;g.scale(scale,scale,scale);
  if(/^[0-9]+$/.test(text)){
    g.translate(-(text.length*.78-.22)/2,0,0);
    for(const digit of text){
      for(const k of bars[digit])billboardStroke(g,...segments[k],.067,fx.color||GOLD);
      g.translate(.78,0,0);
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
  const p=clamp(f.progress),weight=clamp(f.weight??(f.radius>3?.75:.30));
  const charge=sat(f.charge??0,0,3),reach=sat(f.radius||.5,.5,7);
  const sweep=f.sweep??((f.side==="hero"?.99:0)+(f.combo===3?2.68:f.combo===2?2.23:2.52)+charge*.22+(f.dash?.44:0));
  const direction=f.direction===-1||f.direction===undefined&&f.combo===2?-1:1;
  const head=clamp(.24+p*2.0),tail=clamp((p-.36)*1.21);
  const low=(f.combo===3||charge)? .50:.78;
  const impact=clamp((.25+weight*.68+charge*.13)*(1.18-p*.58));
  return {p,weight,charge,reach,sweep,direction,head,tail,low,impact};
}
function slash(g,f,light=false){
  const q=strokeShape(f),pal=colors(f),walk=(f.angle||0)-q.direction*q.sweep*.5;
  if(q.head<=q.tail)return;
  const y=s=>q.low+.64*s+(q.charge?.31*Math.sin(s*Math.PI):.07*s);
  const loc=(s,r,offset=0)=>point(f.x,y(s)+offset,f.z,r,walk+q.direction*q.sweep*s);
  const R=s=>q.reach*(.86+.135*Math.sin(s*Math.PI));
  const thickness=s=>q.impact*(.20+.67*Math.sin(Math.PI*(s-q.tail)/(q.head-q.tail)))*(1-q.p*.72);
  const steps=light?12:18;
  for(let i=0;i<steps;i++){
    const a=q.tail+(q.head-q.tail)*i/steps,b=q.tail+(q.head-q.tail)*(i+1)/steps;
    const ra=R(a),rb=R(b),wa=thickness(a),wb=thickness(b);
    if(light){
      const bright=(.22+q.weight*.26)*(1-q.p*.81);
      softRibbon(g,loc(a,ra+wa*1.02,.015),loc(b,rb+wb*1.02,.015),
        loc(a,ra-wa*1.67,-wa*.21),loc(b,rb-wb*1.67,-wb*.21),pal[2],bright);
      continue;
    }
    const aOut=loc(a,ra),bOut=loc(b,rb);
    const aIn=loc(a,ra-wa,-wa*.18),bIn=loc(b,rb-wb,-wb*.18);
    const aMiddle=loc(a,ra-wa*.25,-wa*.05),bMiddle=loc(b,rb-wb*.25,-wb*.05);
    const head=i>steps*.66&&q.p<.7;
    quad(g,aOut,bOut,bMiddle,aMiddle,head?pal[4]:pal[3]);
    quad(g,aMiddle,bMiddle,bIn,aIn,q.p>.64?pal[1]:pal[2]);
    if(f.side==='hero'&&q.p<.72){
      quad(g,loc(a,ra*.79,.10),loc(b,rb*.79,.10),loc(b,rb*.79-wb*.29,.08),loc(a,ra*.79-wa*.29,.08),pal[3]);
    }
    if((i+1)%2&&q.p<.74&&(q.charge||q.weight>.6)){
      quad(g,loc(a,ra-wa*1.32,-wa*.22),loc(b,rb-wb*1.32,-wb*.22),
        loc(b,rb-wb*1.51,-wb*.36),loc(a,ra-wa*1.51,-wa*.36),pal[1]);
    }
  }
  if(!light&&q.p>.12&&q.p<.68){
    for(let j=0;j<(q.weight>.57?12:7);j++){
      const seed=(f.x+f.z)*31+j*4.3;
      const u=q.tail+(q.head-q.tail)*splitmix(seed);
      const r=R(u)*(1+q.p*.12)+.05*splitmix(seed+2);
      const a=loc(u,r,-.075+splitmix(seed+1)*.33*q.p),b=loc(u+.023,r-.15*(1-q.p));
      const c=[a[0],a[1]+.041*(1-q.p),a[2]+.04];
      tri(g,a,b,c,j%3?pal[2]:pal[4]);
    }
  }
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
  const r=sat(f.radius||.7,.40,4.55),spread=r*(.28+p*.90);
  if(p<.43){
    const y=f.wall?.45:.93,spike=(1-p/.43)*(.19+weight*.44);
    g.taper(f.x,y-spike*.38,f.z,spike,0,spike*.58,pal[3],6);
    g.taper(f.x,y+spike*.32,f.z,spike,0,spike*1.48,pal[4],6);
  }
  if(weight>.47||r>1.3){
    const bits=weight>.72?18:13;
    arc(g,f.x,.154,f.z,spread,.06*(1-p),0,TAU,p<.35?pal[3]:pal[1],bits);
    if(p<.73)arc(g,f.x,.149,f.z,spread*.78,.032,0,TAU,pal[2],bits);
  }
  sparks(g,f,pal,weight>.67?17:11);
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
      else g.beam(...last,...now,w,i%2?'#bcf5ff':'#dcd1ff');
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
function spell(g,f,light=false){
  const {x,z,radius:r,type}=f,p=clamp(f.progress),pal=colors(f);
  if(type==='crescent'){
    const heading=f.angle||0;
    for(let j=0;j<12;j++){
      const left=heading-1.44+j*.24,right=left+.24;
      const a=point(x,.92,z,r,left),b=point(x,.92,z,r,right);
      const c=point(x,.89,z,r*(.8-.2*Math.sin((j+.5)*Math.PI/12)),right);
      const d=point(x,.89,z,r*.76,left);
      if(light)softRibbon(g,a,b,d,c,pal[2],.83);
      else quad(g,a,b,c,d,j%3?pal[3]:pal[4]);
    }
    return;
  }
  if(type==='starfall'){
    const height=Math.max(.12,4.7*(1-p/.78));
    for(let j=0;j<6;j++){
      const a=j*TAU/6+p*2.4;
      const tip=point(x,height,z,r*.33,a);
      tri(g,[x,height+.48,z],tip,point(x,height,z,r*.11,a+.52),pal[j%2?2:4]);
      if(light)softRibbon(g,[x-.17,height,z],[x-.04,height+1.4,z], [x+.17,height,z],[x+.04,height+1.4,z],pal[2],.36);
    }
    return;
  }
  if(type==='invocation'){
    const count=f.evolved?8:4;
    for(let j=0;j<count;j++){
      const a=j*TAU/count+(f.angle||0)+p*1.4;
      const radius=r*(.48+p*.67),h=.16+Math.sin(p*Math.PI)*(.65+.10*(f.pattern||0));
      const tail=point(x,.14,z,radius*.69,a-.57),tip=point(x,h,z,radius,a);
      const inner=point(x,h*.75,z,radius*.82,a-.13),base=point(x,.16,z,radius*.56,a-.46);
      if(light)softRibbon(g,tail,tip,base,inner,pal[2],.65*(1-p));
      else quad(g,tail,tip,inner,base,j%2?pal[2]:pal[3]);
      if(f.evolved)arc(g,x,.18,z,radius*1.14,.05,a,a+.39,pal[3],4);
    }
    return;
  }
  if(light&&type!=='arrowfall'){
    halo(g,x,.16,z,r*(.65+.33*p),pal[2],.34*(1-p));
    return;
  }
  if(type==='sigil'){
    const y=2.15+.09*Math.sin(p*TAU);
    for(const side of [-1,1]){
      g.beam(x,y+.28,z,x+side*.16,y,z,.035,pal[3]);
      g.beam(x+side*.16,y,z,x,y-.25,z,.035,pal[2]);
    }
    return;
  }
  if(type==='aegis'||type==='summonSeal'){
    for(let j=0;j<6;j++){
      const a=p*TAU+j*TAU/6,h=type==='aegis'?.97:(1-p)*1.6;
      arc(g,x,.14,z,r*(type==='aegis'?1:.52+p*.48),.08,a,a+.76,pal[2],5);
      const base=point(x,.24,z,r,a),tip=point(x,h+.42,z,r*.89,a+.28);
      tri(g,base,tip,point(x,.31,z,r,a+.48),j%2?pal[1]:pal[2]);
      g.beam(...base,...tip,.031,pal[4]);
    }
    return;
  }
  if(type==='arrowfall'){
    for(let j=0;j<17;j++){
      const t=(p*2.3+splitmix(j*2.73))%1,a=j*2.40,d=r*Math.sqrt((j+.5)/17);
      const [tx,,tz]=point(x,0,z,d,a),y=.12+4*(1-t);
      const head=[tx+y*.24,y,tz],tail=[tx+(y+1.35)*.24,y+1.35,tz];
      if(light){
        const spread=.17*(1-t*.45);
        softRibbon(g,[head[0]-spread,head[1],tz], [tail[0]-.016,tail[1],tz],
          [head[0]+spread,head[1],tz],[tail[0]+.016,tail[1],tz],pal[2],.59);
        if(t>.67)halo(g,tx,.16,tz,.28+(t-.67)*2.4,pal[2],.45*(1-t));
        continue;
      }
      tri(g,[head[0]-.070,y+.17,tz],head,[tail[0],tail[1],tz],pal[2]);
      g.beam(...head,...tail,.023,pal[4]);
      for(const side of [-1,1])
        tri(g,head,[head[0]+side*.11,y+.23,tz],[head[0]+.052,y+.16,tz],pal[3]);
      if(t>.75)arc(g,tx,.12,tz,(t-.75)*1.8,.035,0,TAU,pal[2],8);
    }
    return;
  }
  const height=Math.sin(Math.PI*p)**.65;
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.21,d=r*(.30+.56*splitmix(j+2));
    const base=point(x,.12,z,d,a);
    const h=height*(type==='judgment'?4.2:2.5)*(.55+splitmix(j)*.62);
    const tip=point(x,.14+h,z,d+(type==='eruption'?h*.36:0),a);
    const w=.11+.20*height;
    tri(g,[base[0]-w,.12,base[2]],tip,[base[0]+w,.12,base[2]],pal[2]);
    g.beam(...base,...tip,.038+.028*height,pal[4]);
  }
  arc(g,x,.145,z,r*(.36+p*.64),.11*(1-p)+.02,0,TAU,pal[2],24);
}
function danger(g,f,light=false){
  const {x,z,radius:r}=f,p=clamp(f.progress);
  const core=p>.80?'#f56555':'#d9504b';
  if(f.type==='dangerZone'){
    if(light){
      halo(g,x,.141,z,r,'#ff4f45',.24+p*.21);
      return;
    }
    arc(g,x,.126,z,r,r,0,TAU,p>.83?'#a53d37':'#653036',24);
    arc(g,x,.139,z,r,.065,0,TAU,core,24);
    arc(g,x,.143,z,r*.97,.062,-Math.PI/2,-Math.PI/2+TAU*p,'#ffb28c',Math.ceil(24*p)||1);
    return;
  }
  const sx=Math.sin(f.angle),sz=Math.cos(f.angle),tx=x+sx*f.range,tz=z+sz*f.range;
  const px=sz*r,pz=-sx*r;
  if(light){
    softRibbon(g,[x+px,.141,z+pz],[tx+px,.141,tz+pz],[x-px,.141,z-pz],[tx-px,.141,tz-pz],'#ff3c37',.33+p*.24);
    return;
  }
  flatLine(g,x,z,tx,tz,.126,r*2,p>.83?'#963534':'#622c33');
  flatLine(g,x+px,z+pz,tx+px,tz+pz,.143,.056,core);
  flatLine(g,x-px,z-pz,tx-px,tz-pz,.143,.056,core);
  const leadX=x+(tx-x)*p,leadZ=z+(tz-z)*p;
  flatLine(g,leadX-px,leadZ-pz,leadX+px,leadZ+pz,.145,.075,'#ffa58a');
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
const isDanger=f=>f.type==='dangerLane'||f.type==='dangerZone';
function oneFx(g,f,t){
  const x=f.x,z=f.z,ang=f.angle||0,r=f.radius||.5,p=clamp(f.progress),col=f.color||GOLD;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  switch(f.type){
    case 'dangerLane':case 'dangerZone':danger(g,f);break;
    case 'hooves':hoofDust(g,f);break;
    case 'ring':{
      // Outer line holds the exact hazard boundary through the entire warning.
      arc(g,x,.104,z,r,Math.min(.081,r*.12),0,TAU,col,26);
      arc(g,x,.110,z,r-.015,.074,-Math.PI/2,-Math.PI/2+TAU*p,'#ffe3ab',Math.max(1,Math.ceil(24*p)));
      break;
    }
    case 'crescent': case 'invocation': case 'starfall': case 'aegis': case 'sigil': case 'summonSeal': case 'eruption': case 'arrowfall': case 'judgment':spell(g,f);break;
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
export function drawLightFx(g,fx,t=0,hero){
  if(!g.glowMesh)return;
  if(hero?.charge>.05){
    const charge=clamp(hero.charge),r=.46+charge*.63;
    halo(g,hero.x,.142,hero.z,r,'#ffbc5f',.12+charge*(.17+.048*Math.sin(t*18)));
  }
  const visible=visibleEffects(fx);
  for(const f of visible.filter(isDanger).slice(0,36))danger(g,f,true);
  const list=visible.filter(f=>['slash','impact','burst','fire','shock','steam','frost','bolt','arrow','aegis','summonSeal','eruption','arrowfall','judgment','crescent','invocation','starfall'].includes(f.type)).slice(-25);
  for(const f of list){
    const p=clamp(f.progress),r=sat(f.radius||.55,.20,4.2),pal=colors(f);
    if(!Number.isFinite(f.x)||!Number.isFinite(f.z))continue;
    if(['arrowfall','aegis','summonSeal','eruption','judgment','crescent','invocation','starfall'].includes(f.type)){spell(g,f,true);continue}
    if(f.type==='slash'){slash(g,f,true);continue}
    if(f.type==='shock'){shock(g,f,t,true);continue}
    const transient=f.type==='impact'||f.type==='burst';
    const intensity=transient?.55*(1-p)*(1-p)*(.60+.49*clamp(f.weight)):
      f.type==='fire'?.29+.084*Math.sin(f.x*12+t*11):f.type==='bolt'||f.type==='arrow'?.11:.14*(1-p);
    halo(g,f.x,.151,f.z,r*(transient?.85+p*.59:f.type==='bolt'?2.4:1.20),pal[2],intensity);
    if(transient&&p<.27){
      const size=r*(.71+p*.68),offset=.06+p*.25;
      softRibbon(g,[f.x-size,offset+.59,f.z-size*.35],[f.x-size,offset+.85,f.z-size*.35],
        [f.x+size,offset+.59,f.z+size*.35],[f.x+size,offset+.85,f.z+size*.35],pal[3],intensity*.64);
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
function graphMap(c,map,left,top,w,h){
  const node=(room)=>[left+w*.50+(room.x-room.y)*w*.135,top+h*.89-(room.x+room.y)*h*.13];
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
