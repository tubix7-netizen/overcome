import {drawAegisModel} from './blade-model.js';
import {drawArrowModel} from './spell-model.js';
import {drawFaultModel} from './earth-model.js';
import {TAU,GOLD,CREAM,CYAN,RED,clamp,sat,splitmix,palettes,colors,point,strokeShape,strikePhase} from './fx-shape.js';
export {drawFxSprites,stepFx,screenFlash,resetFx} from './skill-vfx.js';
// World-space combat cues share the movement plane and the actual hit radii.
// Opaque geometry here carries the readable silhouettes: warnings, numbers,
// arrows, ice and stone. Light, sparks and smoke live in skill-vfx.js.
function tri(g,a,b,c,col){g.tri([a,b,c],col);}
function quad(g,a,b,c,d,col){tri(g,a,b,c,col);tri(g,c,d,a,col);}
function arc(g,x,y,z,r,w,from,to,col,steps=18){
  const point=(rr,aa)=>[x+Math.sin(aa)*rr,y,z+Math.cos(aa)*rr];
  let outer=point(r,from),inner=point(r-w,from);
  for(let i=0;i<steps;i++){
    const b=from+(to-from)*(i+1)/steps,next=point(r,b),inside=point(r-w,b);
    quad(g,outer,next,inside,inner,col);
    outer=next;inner=inside;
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
    if(a.charge>.025)arc(g,a.x,.147,a.z,a.mounted?1.40:.84,.09,Math.PI,Math.PI+TAU*clamp(a.charge),GOLD,24);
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
    if(fx.reflected){
      const arrow=[[-.72,.35],[-.47,.67],[-.21,.67],[-.40,.88]];
      for(let i=1;i<arrow.length;i++)billboardStroke(g,...arrow[i-1],...arrow[i],.075,'#75fff0');
      billboardStroke(g,-.21,.67,-.40,.46,.075,'#75fff0');
    }
    for(const digit of text){
      const path=glyphs[Number(digit)];
      for(let i=1;i<path.length;i++)billboardStroke(g,...path[i-1],...path[i],.095,'#201b31');
      g.translate(0,0,.027);
      for(let i=1;i<path.length;i++)billboardStroke(g,...path[i-1],...path[i],.056,fx.reflected?'#a1fff0':fx.critical?'#ffac4f':'#fff2da');
      g.translate(.76,0,-.027);
    }
  }else{
    // A sharply flared crown marks boss enrage above the weapon silhouette.
    tri(g,[-.59,.21,0],[-.80,1.2,0],[-.31,.74,0],RED);
    tri(g,[-.53,.25,0],[0,1.50,0],[.49,.25,0],RED);
    tri(g,[.54,.21,0],[.79,1.2,0],[.30,.74,0],RED);
  }g.pop();
}
// Enemy swings keep a solid red smear so threats read against hero light.
function slash(g,f){
  const q=strokeShape(f),pal=colors(f);
  if(q.head<=q.tail||q.hero)return;
  const section=(q.head-q.tail),origin=(f.angle||0)-q.direction*q.sweep*.5;
  const across=u=>f.blade?q.reach:q.reach*(.93+.085*Math.sin(u*Math.PI));
  const rise=u=>q.height+.76*u+.16*Math.sin(u*Math.PI)+(f.combo===3?.92*u*u:0);
  const blade=(u,r,dy=0)=>point(f.x,rise(u)+dy,f.z,r,origin+q.direction*q.sweep*u);
  const width=u=>{
    const t=(u-q.tail)/section;
    return Math.min(q.reach*.77,Math.pow(Math.max(0,Math.sin(t*Math.PI)),.53)*(.38+q.weight*.78+q.charge*.14)*(1-q.p*.86)+.028);
  };
  const steps=22;
  for(let i=0;i<steps;i++){
    const a=q.tail+section*i/steps,b=q.tail+section*(i+1)/steps;
    const wa=width(a),wb=width(b),ra=across(a),rb=across(b);
    const spineA=blade(a,ra-wa*.19,-wa*.055),spineB=blade(b,rb-wb*.19,-wb*.055);
    const lipA=blade(a,ra-wa*.64,-wa*.14),lipB=blade(b,rb-wb*.64,-wb*.14);
    const tone=i/steps>q.p*.60?4:3;
    quad(g,blade(a,ra),blade(b,rb),spineB,spineA,pal[q.p>.78?2:tone]);
    quad(g,spineA,spineB,lipB,lipA,pal[q.p>.68?1:3]);
    quad(g,lipA,lipB,blade(b,rb-wb,-wb*.30),blade(a,ra-wa,-wa*.30),pal[q.p>.64?0:2]);
  }
}
const edgeLevels=[1,1,0,0,0,1];
// A unit ring mesh keeps warning light independent of hazard size.
function ringMesh(inner,segments){
  const points=[],levels=[];
  for(let i=0;i<segments;i++){
    const a=TAU*i/segments,b=TAU*(i+1)/segments;
    const outer=point(0,0,0,1,a),next=point(0,0,0,1,b),left=point(0,0,0,inner,a),right=point(0,0,0,inner,b);
    points.push(outer,next,right,right,left,outer);levels.push(...edgeLevels);
  }
  return {points,levels};
}
const warningRim=ringMesh(.89,32);
function halo(g,x,y,z,r,col,power,mesh=warningRim){
  if(power<=.005||r<=0)return;
  g.push();g.translate(x,y,z);g.scale(r,1,r);
  g.glowMesh(mesh.points,mesh.levels,col,power);g.pop();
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
function crystal(g,f,fall=false){
  const p=f.persistent?.50:clamp(f.progress),r=sat(f.radius||.65,.25,5),pal=fall?palettes.gold:palettes.cyan;
  const count=fall?9:13;
  if(p<.90)arc(g,f.x,.14,f.z,r*(.52+p*.52),.038,0,TAU,pal[2],20);
  for(let i=0;i<count;i++){
    const a=i*TAU/count+.31*splitmix(f.x+i+f.z),d=r*(.36+p*.60)*(.20+splitmix(i*7.19));
    const size=!fall&&!f.persistent?1.72:1;
    const h=(.09+Math.abs(Math.sin(i*2.17))*.2+(fall?.3:.46)*(1-p))*size,w=(.04+.07*splitmix(i+f.x))*(1-p*.58)*size;
    const [x,y,z]=point(f.x,h,f.z,d,a);
    g.taper(x,y,z,w,.012,h*.92,i%4===0?pal[2]:pal[fall?1:3],4);
  }
}
function fissure(g,f){
  const remaining=strikePhase(f,.25),hit=clamp(-remaining/(1-f.strikeAt/f.duration));
  const lift=Math.sin(Math.PI*hit);
  g.push();g.translate(f.x,.18,f.z);g.rotateY(f.angle);
  drawFaultModel(g,lift);
  g.pop();
}
function fallingArrows(g,f,p,pal){
  const {x,z,radius:r}=f,count=f.evolved?7:5;
  for(let j=0;j<count;j++){
    const t=(p*(f.duration||.72)/.24+.25+j*.025)%1,a=j*2.40,d=r*Math.sqrt((j+.5)/count);
    const [tx,,tz]=point(x,0,z,d,a),y=.14+5.1*(1-t);
    const head=[tx+y*.29,y,tz+y*.12];
    const width=.13+.09*splitmix(j+3);
    g.push();g.translate(...head);drawArrowModel(g,width,pal);g.pop();
  }
}
function spell(g,f){
  const p=clamp(f.progress),pal=colors(f);
  if(f.fissure){fissure(g,f);return}
  if(f.type==='arrowfall'){fallingArrows(g,f,p,pal);return}
  if(f.type==='aegis'){g.push();g.translate(f.x,0,f.z);drawAegisModel(g,f.radius,pal,p);g.pop()}
}
export function drawWarningFill(g,effects){
  for(const f of effects){
    if(f.type==='dangerZone'||f.interruptible){
      const center=[f.x,.13,f.z],half=f.halfAngle??Math.PI,start=(f.angle||0)-half;
      const color=f.interruptible?'#47cdb3':'#ea424d';
      for(let i=0;i<32;i++)tri(g,center,point(f.x,.13,f.z,f.radius,start+2*half*i/32),point(f.x,.13,f.z,f.radius,start+2*half*(i+1)/32),color);
    }else if(f.type==='dangerLane'){
      flatLine(g,f.x,f.z,f.x+Math.sin(f.angle)*f.range,f.z+Math.cos(f.angle)*f.range,.13,2*f.radius,'#ea424d');
    }
  }
}
// Keep the opaque boundary above floor bloom so it retains contrast during a blast.
const warningHeight=.205;
function bindingSeal(g,f){
  const {x,z,radius:r}=f,p=clamp(f.progress),y=warningHeight;
  arc(g,x,y,z,r,.13,0,TAU,'#245757',32);
  arc(g,x,y+.003,z,r,.054,0,TAU,'#b1f3d9',32);
  arc(g,x,y+.008,z,r-.09,.062,-Math.PI/2,-Math.PI/2+TAU*p,'#fff3c5',Math.max(1,Math.ceil(28*p)));
  for(let i=0;i<4;i++){
    const a=TAU*i/4,tip=point(x,y+.013,z,r*(.43-.15*p),a);
    for(const sign of [-1,1]){
      const end=point(x,y,z,r*.70,a+sign*.30);
      flatLine(g,tip[0],tip[2],end[0],end[2],y+.013,.065,'#b1f3d9');
    }
  }
}
function warningGlow(g,f){
  const {x,z,radius:r}=f,y=warningHeight+.014,a=f.angle||0,power=.14+.12*clamp(f.progress)**2;
  const color='#ff6465';
  const edge=(a,b,innerA,innerB)=>g.glowMesh([a,b,innerB,innerB,innerA,a],edgeLevels,color,power);
  if(f.type==='dangerLane'){
    const end=point(x,y,z,f.range,a),sideX=Math.cos(a),sideZ=-Math.sin(a);
    const at=(origin,d)=>[origin[0]+sideX*d,y,origin[2]+sideZ*d];
    const start=[x,y,z],inside=Math.max(0,r-Math.min(.23,r*.36));
    for(const sign of [-1,1])edge(at(start,sign*r),at(end,sign*r),at(start,sign*inside),at(end,sign*inside));
    const back=point(x,y,z,Math.max(0,f.range-.16),a);
    edge(at(end,-r),at(end,r),at(back,-r),at(back,r));
    return;
  }
  const half=f.halfAngle??Math.PI;
  if(half>=Math.PI){halo(g,x,y,z,r,color,power,warningRim);return}
  const start=a-half,end=a+half,steps=20;
  let outer=point(x,y,z,r,start),inner=point(x,y,z,r*.89,start);
  for(let i=1;i<=steps;i++){
    const angle=start+(end-start)*i/steps;
    const next=point(x,y,z,r,angle),inside=point(x,y,z,r*.89,angle);
    edge(outer,next,inner,inside);outer=next;inner=inside;
  }
  for(const sign of [-1,1]){
    const angle=a+sign*half,corner=point(x,y,z,r,angle);
    edge([x,y,z],corner,[x,y,z],point(x,y,z,r,angle-sign*Math.min(half,.10)));
  }
}
function danger(g,f){
  const {x,z,radius:r}=f,p=clamp(f.progress),y=warningHeight;
  const core=p>.80?'#f39a97':'#cd676a',ink='#703747';
  if(f.type==='dangerZone'){
    if(f.halfAngle<Math.PI){
      const a=f.angle-f.halfAngle,b=f.angle+f.halfAngle;
      for(const edge of [a,b])flatLine(g,x,z,x+r*Math.sin(edge),z+r*Math.cos(edge),y,.065,core);
      arc(g,x,y,z,r,.09,a,b,core,20);
      arc(g,x,y+.006,z,r-.10,.048,a,a+(b-a)*p,'#ef9293',18);
      return;
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      arc(g,x,y,z,r*.87,.036,a-.15,a+.15,'#be959a',3);
    }
    arc(g,x,y,z,r,.17,0,TAU,ink,32);
    arc(g,x,y+.003,z,r,.085,0,TAU,core,32);
    arc(g,x,y+.007,z,r-.105,.055,-Math.PI/2,-Math.PI/2+TAU*p,'#ef9293',Math.ceil(24*p)||1);
    return;
  }
  const sx=Math.sin(f.angle),sz=Math.cos(f.angle),tx=x+sx*f.range,tz=z+sz*f.range;
  const px=sz*r,pz=-sx*r;
  for(const sign of [-1,1])flatLine(g,x+sign*px,z+sign*pz,tx+sign*px,tz+sign*pz,y,.17,ink);
  flatLine(g,tx-px,tz-pz,tx+px,tz+pz,y+.005,.038,core);
  flatLine(g,x+px,z+pz,tx+px,tz+pz,y+.005,.078,core);
  flatLine(g,x-px,z-pz,tx-px,tz-pz,y+.005,.078,core);
  const leadX=x+(tx-x)*p,leadZ=z+(tz-z)*p;
  flatLine(g,leadX-px,leadZ-pz,leadX+px,leadZ+pz,y+.008,.10,'#ef9293');
}
const isDanger=f=>f.type==='dangerLane'||f.type==='dangerZone';
function oneFx(g,f,t){
  const x=f.x,z=f.z,ang=f.angle||0,r=f.radius||.5,p=clamp(f.progress),col=f.color||GOLD;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  if(f.interruptible){bindingSeal(g,f);return}
  switch(f.type){
    case 'dangerLane':case 'dangerZone':danger(g,f);break;
    case 'ring':{
      // Outer line holds the exact hazard boundary through the entire warning.
      arc(g,x,.104,z,r,Math.min(.081,r*.12),0,TAU,col,26);
      arc(g,x,.110,z,r-.015,.074,-Math.PI/2,-Math.PI/2+TAU*p,'#ffe3ab',Math.max(1,Math.ceil(24*p)));
      break;
    }
    case 'eruption': case 'arrowfall': case 'aegis':spell(g,f);break;
    case 'slash':slash(g,f);break;
    case 'bolt':
    case 'arrow':{
      // Hero bolts are pure light; enemy bolts keep a solid, readable dart.
      if(f.type==='bolt'&&f.side!=='enemy')break;
      g.push();g.translate(x,.96,z);g.rotateY(ang);
      if(f.type==='arrow'&&f.water&&f.side==='hero'){
        g.rotateX(-Math.PI/2-Math.atan(.12/Math.hypot(1,.29)));g.rotateZ(Math.atan(.29));
        drawArrowModel(g,.18,colors(f));
      }else if(f.type==='arrow'){
        const size=f.side==='hero'?sat(r/.24,1,1.85):1;
        g.scale(size,size,size);
        // Crossed shaft faces keep dense volleys legible at any heading.
        const tail=f.needle?-1.3:-.72,w=f.needle?.042:.032;
        quad(g,[-w,0,tail],[w,0,tail],[w,0,.28],[-w,0,.28],f.needle||f.fragment?col:'#f1d59e');
        quad(g,[0,-w,tail],[0,w,tail],[0,w,.28],[0,-w,.28],CREAM);
        if(f.needle||f.fragment)for(const side of [-1,1]){
          const wing=f.fragment?.24:.09;
          tri(g,[0,0,.34],[side*wing,.015,-.34],[0,.025,f.needle?-1.46:-.70],col);
        }
        for(const s of [-1,1]){
          tri(g,[0,.02,.44],[s*.14,0,.14],[0,-.035,.258],CREAM);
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
    case 'fire':arc(g,x,.132,z,sat(r,.23,5),.093,0,TAU,palettes.red[1],17);break;
    case 'water':
    case 'oil':ripple(g,f,t);break;
    case 'frost':crystal(g,f);break;
    case 'fall':crystal(g,f,true);break;
    case 'text':digits(g,f);break;
  }
}
function visibleEffects(fx){
  if(!Array.isArray(fx))return fx?[fx]:[];
  if(fx.length<=86)return fx;
  const warnings=[],attacks=[],details=[];
  for(const f of fx){
    if(isDanger(f)||f.interruptible||f.type==='sanctuary'||f.side==='enemy'&&(f.type==='bolt'||f.type==='arrow'))warnings.push(f);
    else if(brightSkills.has(f.type)||f.type==='slash')attacks.push(f);
    else details.push(f);
  }
  const slots=Math.max(0,86-warnings.length),n=Math.min(slots,attacks.length);
  return warnings.concat(attacks.slice(attacks.length-n),details.slice(Math.max(0,details.length-(slots-n))));
}
export function drawFx(g,fx,t=0){for(const f of visibleEffects(fx))oneFx(g,f,t);}
const spells=new Set(['arrowfall','aegis','summonSeal','eruption','judgment','crescent','bladeWind','starfall']);
const brightSkills=new Set([...spells,'shock','burst']);
// Effect lights rise fast and fall smoothly, so lamps never pop as the
// brightest few sources change from frame to frame.
const lightMemory=new Map();
let lightTime=null;
export function resetCombatLights(){lightMemory.clear();lightTime=null}
export function combatLights(fx,hero,time=0){
  if(lightTime!==null&&time<lightTime-1e-6)lightMemory.clear();
  const dt=lightTime===null||time<lightTime?0:Math.min(.1,time-lightTime);lightTime=time;
  const targets=new Map();
  const cast=(key,point,y,radius,color,intensity)=>{
    if(!(intensity>.04)||!Number.isFinite(point.x)||!Number.isFinite(point.z))return;
    const previous=targets.get(key);
    if(!previous||previous.intensity<intensity)targets.set(key,{x:point.x,y,z:point.z,radius,color,intensity});
  };
  if(hero?.charge>.08)cast('charge',hero,hero.mounted?2.3:1.25,3.5+1.65*hero.charge,'#ffc173',.21+.51*hero.charge);
  if(hero&&hero.aegisUntil>time)cast('aegis',hero,1.2,3.4,hero.weapon==='greatsword'?'#ff9e60':'#ffdc8f',.42);
  for(const f of Array.isArray(fx)?fx:[]){
    const p=clamp(f.progress);
    if(f.type==='bladeWind'||f.side==='enemy'||f.type==='text')continue;
    const color=f.color||GOLD,scale=f.radius||1;
    if(f.shot){
      if(f.type==='crescent')cast('shot'+f.id,f,1.1,2.6+scale*1.6,color,.62+scale*.3);
      else if(f.type==='bolt')cast('shot'+f.id,f,1,2.2,color,.32);
      continue;
    }
    if(f.persistent){
      if(f.type==='fire')cast('patch'+f.x.toFixed(1)+','+f.z.toFixed(1),f,.9,2.4+scale,'#ff9852',.42+.06*Math.sin(time*13+f.x*3));
      continue;
    }
    if(p>.94)continue;
    if(brightSkills.has(f.type)){
      const pulse=f.type==='starfall'||f.type==='eruption'?1-Math.min(1,Math.abs(strikePhase(f,f.type==='starfall'?.73:.17))*1.88):1-p*.82;
      const y=f.type==='starfall'?1.94:f.type==='eruption'?1.24:.67;
      cast(f,f,y,3.65+Math.min(3.3,scale*.95),color,pulse*(f.type==='summonSeal'?.44:.93));
    }else if(f.type==='slash'){
      const amid=(f.angle||0)+.42*p*(f.direction||1);
      const swing={x:f.x+Math.sin(amid)*scale*.51,z:f.z+Math.cos(amid)*scale*.51};
      cast(f,swing,f.mounted?2.28:1.02,2.75+scale*.69,color,(.34+.52*clamp(f.weight)+.11*(f.charge||0))*(1-p)**1.65);
    }else if(f.type==='impact'&&(f.weight>.5||f.critical)){
      cast(f,f,1.04,3.45,f.critical?'#ffd27a':color,(f.critical?.5:f.weight*.42)*(1-p)**2.3);
    }else if(f.type==='vanish'&&scale>1.4){
      cast(f,f,1.4,5.5,'#fff0c4',1.2*(1-p));
    }
  }
  for(const [key,target] of targets){
    const shown=lightMemory.get(key);
    if(shown){Object.assign(shown,{x:target.x,y:target.y,z:target.z,radius:target.radius,color:target.color});shown.target=target.intensity}
    else lightMemory.set(key,{...target,target:target.intensity,shown:dt?target.intensity*.55:target.intensity});
  }
  const lights=[];
  for(const [key,light] of lightMemory){
    if(!targets.has(key))light.target=0;
    const rate=light.target>light.shown?28:8;
    light.shown+=(light.target-light.shown)*(dt?1-Math.exp(-rate*dt):1);
    if(light.target===0&&light.shown<.03){lightMemory.delete(key);continue}
    lights.push({x:light.x,y:light.y,z:light.z,radius:light.radius,color:light.color,intensity:light.shown});
  }
  const origin=hero||{x:0,z:0};
  const score=p=>p.intensity/(1+.037*((p.x-origin.x)**2+(p.z-origin.z)**2));
  return lights.sort((a,b)=>score(b)-score(a)).slice(0,6);
}

export function drawLightFx(g,fx){
  if(!g.glowMesh)return;
  for(const f of visibleEffects(fx)){
    if(isDanger(f))warningGlow(g,f);
    if(f.interruptible)halo(g,f.x,warningHeight+.02,f.z,f.radius,'#7ef2d5',.42+.25*clamp(f.progress));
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
  }else if(kind==='resident'){
    pointPath(c,[[-.9,-.68],[.9,-.68],[.9,.31],[-.12,.31],[-.64,.81],[-.58,.31],[-.9,.31]],col,dark,.15);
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
