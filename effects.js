// World-space combat cues share the movement plane and the actual hit radii.
const TAU = Math.PI * 2;
const GOLD='#f4ca7e', CREAM='#fff4da', CYAN='#a9f1df', RED='#ec917c';
const clamp=v=>Math.max(0,Math.min(1,v||0));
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
  const r=shadowSizes[a.role]||.38;
  g.push();g.translate(a.x||0,.082,a.z||0);g.rotateY(a.angle||0);
  g.scale(r,.018,r*(a.role==='shade'?1.48:.86));g.taper(0,0,0,1,1,.12,'#363b3f',12);
  g.pop();
  if(a.role==='hero'){
    // The head of the foot-ring gives the player an unobtrusive facing indicator.
    arc(g,a.x,.101,a.z,.445,.032,a.angle-.71,a.angle+.71,CYAN,8);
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
  const scale=.36+Math.sin(Math.min(1,p*4)*Math.PI)*.07;g.scale(scale,scale,scale);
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
function oneFx(g,f,t){
  const x=f.x,z=f.z,ang=f.angle||0,r=f.radius||.5,p=clamp(f.progress),col=f.color||GOLD;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  switch(f.type){
    case 'ring':{
      // Outer line holds the exact hazard boundary through the entire warning.
      arc(g,x,.104,z,r,Math.min(.081,r*.12),0,TAU,col,26);
      arc(g,x,.110,z,r-.015,.074,-Math.PI/2,-Math.PI/2+TAU*p,'#ffe3ab',Math.max(1,Math.ceil(24*p)));
      break;
    }
    case 'line':{
      const dx=f.toX-x,dz=f.toZ-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.52));
      if(!Number.isFinite(n))break;
      for(let i=0;i<n;i++){
        const a=i/n,b=Math.min(1,(i+.70)/n);
        flatLine(g,x+dx*a,z+dz*a,x+dx*b,z+dz*b,.113,.068+p*.045,i/n<p?'#ffd69d':col);
      }
      // Arrowhead points to the announced endpoint.
      const h=Math.hypot(dx,dz)||1,fx=dx/h,fz=dz/h;
      tri(g,[f.toX,.115,f.toZ],[f.toX-fx*.40+fz*.19,.115,f.toZ-fz*.40-fx*.19],[f.toX-fx*.40-fz*.19,.115,f.toZ-fz*.40+fx*.19],col);
      break;
    }
    case 'slash':{
      const start=ang-1.48+p*2.4,end=start+1.49*(1-p*.52);
      const coord=(rr,aa,y)=>[x+Math.sin(aa)*rr,y,z+Math.cos(aa)*rr];
      for(let i=0;i<12;i++){
        const a=i/12,b=(i+1)/12,aa=start+(end-start)*a,ab=start+(end-start)*b;
        const thick=s=>.032+.16*Math.sin(Math.PI*s)*(1-p);
        const y=s=>.71+s*.56+p*.11;
        quad(g,coord(r,aa,y(a)),coord(r,ab,y(b)),coord(r-thick(b),ab,y(b)-thick(b)),coord(r-thick(a),aa,y(a)-thick(a)),i>8?CREAM:col);
      }break;
    }
    case 'bolt':
    case 'arrow':{
      g.push();g.translate(x,.96,z);g.rotateY(ang);
      if(f.type==='arrow'){
        g.beam(0,0,-.49,0,0,.28,.026,'#f1d59e');
        for(const s of [-1,1]){
          tri(g,[0,.02,.44],[s*.086,0,.231],[0,-.035,.258],CREAM);
          tri(g,[0,0,-.38],[s*.081,.009,-.52],[0,.011,-.47],col);
        }
      }else{
        const R=Math.max(.12,Math.min(.26,r*.73));
        g.ball(0,0,0,R,R,R*1.22,col);g.ball(0,.016,.054,R*.68,R*.68,R,CREAM);
        for(const s of [-1,1])tri(g,[s*R,0,.01],[0,R*.54,-.05],[0,-.01,-.57],col);
      }g.pop();break;
    }
    case 'burst':{
      const dist=r*(.28+p*.79);
      for(let i=0;i<7;i++){
        const a=TAU*i/7+(x+z)*.67,dx=Math.sin(a),dz=Math.cos(a),y=.68+(i%3)*.24+p*.23;
        const w=.040*(1-p*.74);
        tri(g,[x+dx*dist,y+.095,z+dz*dist],[x+dx*dist*.57+dz*w,y,z+dz*dist*.57-dx*w],[x+dx*dist*.55-dz*w,y-.07,z+dz*dist*.55+dx*w],i%3?col:CREAM);
      }break;
    }
    case 'trail':{
      const dx=Math.cos(ang),dz=-Math.sin(ang);
      for(let i=-1;i<=1;i++)flatLine(g,x+dx*.13*i,z+dz*.13*i,f.toX+dx*.17*i,f.toZ+dz*.17*i,.14+Math.abs(i)*.09,.045*(1-p*.76),col);
      break;
    }
    case 'text':digits(g,f);break;
  }
}
export function drawFx(g,fx,t=0){if(Array.isArray(fx)){for(const f of fx)oneFx(g,f,t);}else if(fx)oneFx(g,fx,t);}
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
  }else if(kind==='treasure'){
    pointPath(c,[[-.9,.55],[-.9,-.24],[-.6,-.6],[.62,-.6],[.92,-.24],[.92,.55]],col,dark,.13);
    line(c,[[-.82,-.07],[.82,-.07]],dark,.17);line(c,[[0,-.15],[0,.19]],dark,.20);
  }else if(kind==='forge'){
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
  const village=world.kind==='village',hx=village?17:10.5,hz=village?13.3:8.5,step=village?.8:.72;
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
    const [x,y]=pt(d.x,d.z),kind=village?d.target:run?.map?.rooms?.find(a=>a.id===d.target)?.kind;
    marker(c,village?'gate':kind==='normal'?'gate':kind||'gate',x,y,r*1.15,
      kind==='pergamum'||kind==='boss'||kind==='mid'?RED:kind==='ephesus'||kind==='rest'?CYAN:kind==='elite'?GOLD:'#dccda2');
  }
  if(hero&&Number.isFinite(hero.x)&&Number.isFinite(hero.z)){
    const at=pt(hero.x,hero.z),f=hero.angle||0;
    heroArrow(c,at,pt(hero.x+Math.sin(f),hero.z+Math.cos(f)),r*1.06);
  }
}
function graphMap(c,map,left,top,w,h){
  const node=(room)=>[left+w*.50+(room.x-room.y)*w*.135,top+h*.89-(room.x+room.y)*h*.13];
  const byId=new Map(map.rooms.map(r=>[r.id,r])), current=byId.get(map.current);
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
    else marker(c,room.kind,x,y,dotR,active?'#fff1c8':room.kind==='boss'?'#eaa08a':room.cleared?'#a9cbbb':'#d6c18f');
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
