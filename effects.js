import {sizeOf,watchSize} from './view-size.js';
import {impactTint,impactPoint,preferContact} from './hit-vfx.js';
import {drawNumeral,damageOpacity,digitStep as advance} from './damage-type.js';
import {dangerGroundColor,playerGroundColor} from './ground-cues.js';
import {skillLight} from './skill-fx.js';
import {chartedRooms,doorKind,explored,pathToObjective,pathToService} from './service-route.js';
import {drawAegisModel} from './blade-model.js';
import {drawArrowModel} from './spell-model.js';
import {drawFaultModel} from './earth-model.js';
import {huntTarget} from './hunt.js';
import {specialRoomMark} from './direction.js';
import {TAU,GOLD,CREAM,CYAN,RED,clamp,sat,splitmix,palettes,colors,point,strokeShape,strikePhase,lightBladeSwing,enemySlashPoint,shotHeight} from './fx-shape.js';
export {drawFxSprites,drawContacts,stepFx,screenFlash,resetFx,captureBladePose} from './skill-vfx.js';
export {drawTelegraphs,drawHostileOutlines} from './telegraph.js';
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
export function shadow(g,a,opacity=1){
  if(opacity<=0)return;
  const r=(a.mounted?.53:shadowSizes[a.role]||.38)*(a.modelScale||1);
  const depth=r*(a.mounted?2.6:a.role==='shade'?1.48:.86);
  if(g.contactShadow)g.contactShadow(a.x||0,a.z||0,r*1.46,depth*1.22,a.angle||0,.52*opacity);
  else{
    g.push();g.translate(a.x||0,.082,a.z||0);g.rotateY(a.angle||0);
    g.scale(r,.018,depth);g.taper(0,0,0,1,1,.12,'#363b3f',12);g.pop();
  }
  if(a.role==='hero'){
    // The head of the foot-ring gives the player an unobtrusive facing indicator.
    arc(g,a.x,.101,a.z,a.mounted?1.16:.445,.032,a.angle-.71,a.angle+.71,a.mounted?GOLD:CYAN,8);
  }
}
function billboardStroke(g,x1,y1,x2,y2,w,col,slant=0){
  x1+=y1*slant;x2+=y2*slant;
  const dx=x2-x1,dy=y2-y1,h=Math.hypot(dx,dy)||1,px=-dy*w/h,py=dx*w/h;
  // Extend the ends to close hairline gaps where thick strokes turn.
  x1-=py*.46;y1+=px*.46;x2+=py*.46;y2-=px*.46;
  quad(g,[x1+px,y1+py,0],[x1-px,y1-py,0],[x2-px,y2-py,0],[x2+px,y2+py,0],col);
}
// Two gold rays stay attached to critical totals, even after the hit spark
// has died. Place them outside the digits, opposite the reflection glyph.
function gild(g,x){
  for(const [w,color] of [[.28,'#201b31'],[.20,'#ffb542']]){
    for(const sign of [-1,1]){
      tri(g,[x-w,.52,0],[x,.52+w*1.92*sign,0],[x+w,.52,0],color);
    }
    g.translate(0,0,.020);
  }
  billboardStroke(g,x-.28,.52,x+.28,.52,.031,'#fff3ad');
  billboardStroke(g,x,.29,x,.75,.037,'#fff3ad');
  g.translate(0,0,-.040);
}
// Project the same point used for the target's health bar. Numbers follow
// recoil, including the last part of the fall after a killing blow. The HUD
// is not a collision surface: only clip at the physical edge of the screen.
function queueDigits(g,fx,slots){
  const text=String(fx.text||''),p=clamp(fx.progress);
  const numeric=/^[0-9]+$/.test(text);
  if(numeric)g=g.damageLabels||g;
  const owner=fx.numberOwner||fx,view=g.viewport;
  const height=(fx.healthHeight??2.53)+.18;
  const x=.865*owner.x-.502*owner.z,y=.737*height-.676*(.502*owner.x+.865*owner.z);
  if(view&&(Math.abs(x-view.x)>view.halfWidth+.35||Math.abs(y-view.y)>view.halfHeight+2.75))return;
  const bold=fx.critical||fx.heavy;
  // Leave the struck shoulder and the wind-up telegraph visible at close range.
  const base=numeric?(fx.critical?.44:fx.heavy?.37:.31):.44;
  const size=Math.max(base,Math.min(base*1.7,(view?.pixel||0)*(fx.critical?21:fx.heavy?18:16)));
  const width=numeric?text.length*advance+(bold?.18:.10)+(fx.critical?.82:0)+(fx.reflected?.82:0):1.65;
  const age=p*(fx.duration||(bold?.82:.64));
  slots.push({g,fx,owner,text,numeric,age,opacity:damageOpacity(p),width,size,height,x,y});
}
function layoutDigits(slots){
  // Reserve space for the newest hit first near the screen edge.
  // In combat each total keeps its own row for its entire lifetime.
  if(slots.length>1)slots.sort((a,b)=>Number(a.numeric)-Number(b.numeric)||
    (a.fx.duration&&b.fx.duration?Math.round(b.age*1000)-Math.round(a.age*1000):0));
  for(let i=slots.length-1;i>=0;i--){
    const a=slots[i],view=a.g.viewport;
    let fit=Infinity;
    // Allow neighbouring totals to condense horizontally without
    // changing height every time the gap between enemies changes.
    if(a.numeric)for(let j=0;j<slots.length;j++){
      const b=slots[j];
      if(!b.numeric)continue;
      if(a.fx.target===b.fx.target)continue;
      if(Math.abs(a.y-b.y)<1.15)fit=Math.min(fit,(Math.abs(a.x-b.x)-.08)/a.width);
    }
    a.sx=Math.min(a.size,Math.max(a.size*.67,fit));
    a.sy=a.size;
    a.w=a.width*a.sx*.5+.035;
    a.h=a.sy*(a.numeric?1.13:1.55);
    const margin=view?Math.max(0,view.halfWidth-a.w-.06):Infinity;
    a.dx=view?sat(a.x-view.x,-margin,margin)+view.x-a.x:0;
    const top=view?view.y+view.halfHeight-a.h-.05:Infinity;
    const base=a.y+(a.fx.lane?Math.max(.76,Math.min(.98,(view?.pixel||0)*30)):0);
    a.bottom=Math.min(top,base);
    for(let j=slots.length-1;j>i;j--){
      const b=slots[j];
      if(b.hidden||Math.abs(b.x+b.dx-a.x-a.dx)>=a.w+b.w)continue;
      const gap=.10*Math.max(a.sy,b.sy)+.03;
      if(a.bottom+a.h+gap<=b.bottom||a.bottom>=b.bottom+b.h+gap)continue;
      // A cluster may need one extra row. Keep other targets' totals
      // close to their own anchor even in a dense crowd.
      const next=b.bottom+b.h+gap;
      if(a.numeric&&b.fx.target===a.fx.target){
        // Discard an older row if there is no space above the newest hit.
        if(next>top){a.hidden=true;break}
        a.bottom=next;
      }else if(next-base<=1.20&&next<=top)a.bottom=next;
    }
  }
}
function digits(row){
  const {g,fx,owner,text,numeric,width,size,height,dx}=row;
  const style=fx.reflected?'reflected':fx.critical?'critical':fx.heavy?'heavy':'basic';
  g.push();g.translate(owner.x+.865*dx,height+(row.bottom-row.y)/.737,owner.z-.502*dx);
  g.rotateY(.525);g.rotateX(-.742);
  if(numeric)g.labelOpacity?.(row.opacity);
  g.scale(row.sx,row.sy,size);
  if(numeric){
    g.translate(-width/2+.06+(fx.reflected?.82:0),0,0);
    if(fx.critical)gild(g,text.length*advance+.4);
    if(fx.reflected){
      const arrow=[[-.72,.35],[-.47,.67],[-.21,.67],[-.40,.88]];
      for(const [weight,tint] of [[.14,'#100e20'],[.083,'#75fff0']]){
        for(let i=1;i<arrow.length;i++)billboardStroke(g,...arrow[i-1],...arrow[i],weight,tint);
        billboardStroke(g,-.21,.67,-.40,.46,weight,tint);
      }
    }
    for(let i=0;i<text.length;i++){
      if(i)g.translate(advance,0,0);
      drawNumeral(g,style,text[i]);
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
  const section=q.head-q.tail;
  const blade=(u,r,dy=0)=>enemySlashPoint(f,q,u,r,dy);
  const width=u=>{
    const t=(u-q.tail)/section;
    return Math.min(q.reach*.77,Math.pow(Math.max(0,Math.sin(t*Math.PI)),.53)*(.38+q.weight*.78+q.charge*.14)*(1-q.p*.86)+.028);
  };
  const steps=22;
  for(let i=0;i<steps;i++){
    const a=q.tail+section*i/steps,b=q.tail+section*(i+1)/steps;
    const wa=width(a),wb=width(b),ra=q.reach,rb=q.reach;
    const spineA=blade(a,ra-wa*.19,-wa*.055),spineB=blade(b,rb-wb*.19,-wb*.055);
    const lipA=blade(a,ra-wa*.64,-wa*.14),lipB=blade(b,rb-wb*.64,-wb*.14);
    const tone=i/steps>q.p*.60?4:3;
    quad(g,blade(a,ra),blade(b,rb),spineB,spineA,pal[q.p>.78?2:tone]);
    quad(g,spineA,spineB,lipB,lipA,pal[q.p>.68?1:3]);
    quad(g,lipA,lipB,blade(b,rb-wb,-wb*.30),blade(a,ra-wa,-wa*.30),pal[q.p>.64?0:2]);
  }
}
function crystal(g,f,fall=false){
  const p=f.persistent?.50:clamp(f.progress),r=sat(f.radius||.65,.25,5),pal=fall?palettes.gold:palettes.cyan;
  const count=fall?9:13;
  const footprint=f.side==='enemy'?dangerGroundColor:f.side==='hero'?playerGroundColor:pal[2];
  if(p<.90&&f.trail!=='frostDash')arc(g,f.x,.14,f.z,r*(.52+p*.52),.038,0,TAU,footprint,20);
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
const isDanger=f=>f.type==='dangerLane'||f.type==='dangerZone';
function oneFx(g,f,t,reduced,slots){
  const x=f.x,z=f.z,ang=f.angle||0,r=f.radius||.5,col=f.color||GOLD;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  // Warnings and delayed-blast rings are drawn as floor light in telegraph.js.
  if(f.interruptible)return;
  switch(f.type){
    case 'eruption': case 'arrowfall': case 'aegis':spell(g,f);break;
    case 'slash':slash(g,f);break;
    case 'bolt':
    case 'arrow':{
      // Hero bolts are pure light; enemy bolts keep a solid, readable dart.
      if(f.type==='bolt'&&f.side!=='enemy')break;
      g.push();g.translate(x,shotHeight(f),z);g.rotateY(ang);
      if(f.type==='arrow'&&f.water&&f.side==='hero'){
        g.rotateX(-Math.PI/2-Math.atan(.12/Math.hypot(1,.29)));g.rotateZ(Math.atan(.29));
        drawArrowModel(g,.18,colors(f));
      }else if(f.type==='arrow'){
        const size=f.side==='hero'?sat(r/.24,1,1.85):1;
        // The point is .44 along the model. Align it to the forward edge
        // of the collision circle, including scaled and charged arrows.
        if(f.side==='hero'&&f.radius>0)g.translate(0,0,r-.44*size);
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
    case 'frost':if(!f.persistent)crystal(g,f);break;
    case 'fall':crystal(g,f,true);break;
    case 'text':
      // A crown means the boss changed phases. Gear, healing and dodge
      // messages must not show the same red warning on the player.
      if(f.bossPhase||/^[0-9]+$/.test(f.text))
        queueDigits(g,f,slots);
      break;
  }
}
function visibleEffects(fx){
  if(!Array.isArray(fx))return fx?[fx]:[];
  if(fx.length<=86)return fx;
  const warnings=[],attacks=[],totals=[],details=[];
  for(const f of fx){
    if(isDanger(f)||f.bossPhase||f.interruptible||f.type==='sanctuary'||f.side==='enemy'&&(f.type==='bolt'||f.type==='arrow'))warnings.push(f);
    else if(f.type==='text'&&f.target!==undefined)totals.push(f);
    else if(brightSkills.has(f.type)||f.type==='slash')attacks.push(f);
    else details.push(f);
  }
  const slots=Math.max(0,86-warnings.length),n=Math.min(slots,attacks.length);
  const count=Math.min(slots-n,totals.length);
  return warnings.concat(attacks.slice(attacks.length-n),totals.slice(totals.length-count),
    details.slice(Math.max(0,details.length-(slots-n-count))));
}
export function drawFx(g,fx,t=0,deferShell=false,reduced=false,compact=false){
  const slots=[];
  for(const f of visibleEffects(fx))if(!deferShell||f.type!=='aegis')oneFx(g,f,t,reduced,slots);
  if(compact){
    // Keep big finishing hits legible, quiet the overlapping normal hits.
    for(const row of slots)if(row.numeric){
      row.size*=(row.fx.critical||row.fx.heavy) ? .82 : .68;
      if(!row.fx.critical&&!row.fx.heavy)row.opacity*=.86;
    }
  }
  layoutDigits(slots);
  for(const row of slots)if(!row.hidden)digits(row);
}
export function drawDefenseShells(g,fx){
  for(const f of fx)if(f.type==='aegis'&&Number.isFinite(f.x)&&Number.isFinite(f.z)&&
    (!g.inView||g.inView(f.x,f.z,f.radius+1,.8)))spell(g,f);
}
const spells=new Set(['arrowfall','aegis','summonSeal','eruption','judgment','crescent','bladeWind','starfall','radiance']);
const brightSkills=new Set([...spells,'shock','burst']);
const chargeLight={sword:'#ffc173',greatsword:'#ffb070',bow:'#a9ebe2',scales:'#c8a5f0',wand:'#a9ebce'};
// Effect lights rise fast and fall smoothly, so lamps never pop as the
// brightest few sources change from frame to frame.
const lightMemory=new Map();
let lightTime=null;
export function resetCombatLights(){lightMemory.clear();lightTime=null}
export function combatLights(fx,hero,time=0,lamp){
  if(lightTime!==null&&time<lightTime-1e-6)lightMemory.clear();
  const dt=lightTime===null||time<lightTime?0:Math.min(.1,time-lightTime);lightTime=time;
  const targets=new Map();
  let contacts;
  const cast=(key,point,y,radius,color,intensity,contact=false)=>{
    if(!(intensity>.04)||!Number.isFinite(point.x)||!Number.isFinite(point.z))return;
    const previous=targets.get(key);
    if(!previous||previous.intensity<intensity)targets.set(key,{x:point.x,y,z:point.z,radius,color,intensity,contact});
  };
  if(lamp&&hero?.hp>0&&!hero.reducedMotion){
    cast('lamp',hero,.48,2.18,lamp.color,lamp.ready?.44:.11*lamp.count);
  }
  if(hero?.skillPose&&hero.attackStage&&!hero.reducedMotion){
    const t=clamp(hero.attackPhase);
    const light=hero.attackStage==='gather'?t*t:hero.attackStage==='strike'?1-.34*t:.66*(1-t)**2;
    cast('calling',hero,(hero.y||0)+(hero.mounted?1.95:1.08),2.75,chargeLight[hero.weapon]||GOLD,light*.46);
  }
  if(hero?.charge>.08){
    const bell=hero.weapon==='sword'&&hero.secret==='fourth-bell'&&!hero.mounted;
    cast('charge',hero,hero.mounted?2.3:1.25,3.3,bell?'#83eaff':chargeLight[hero.weapon]||chargeLight.sword,.21+.51*hero.charge);
  }
  if(hero&&hero.aegisUntil>time)cast('aegis',hero,1.2,3.4,hero.weapon==='greatsword'?'#ff9e60':'#ffdc8f',.42);
  const utility=hero?.utility;
  if(utility?.until>time){
    if(utility.kind==='sword')cast('imbue',hero,.98,2.7,utility.color,.43);
    else if(utility.kind==='bow')cast('wind',hero,.47,2.8,utility.color,.34);
    else if(utility.radius)cast('field',utility,.38,utility.radius+1,utility.color,.40);
  }
  for(const f of Array.isArray(fx)?fx:[]){
    const p=clamp(f.progress);
    if(f.shotEnd&&f.shotId!=null)lightMemory.delete('shot'+f.shotId);
    if(f.kit){
      const light=skillLight(f);
      if(light)cast(f.id!==undefined?'kit'+f.id:'kitfx'+f.x.toFixed(1)+','+f.z.toFixed(1),f,light.y,light.radius,f.color||GOLD,light.intensity);
      continue;
    }
    if(f.heroHit){
      if(!hero?.reducedMotion)cast('hurt',f,f.height??.95,2.6,'#ff7752',.54*(1-p)**3);
      continue;
    }
    if(f.type==='bladeWind'||(f.side==='enemy'&&f.type!=='fire')||f.type==='text')continue;
    const color=f.color||GOLD,scale=f.radius||1;
    if(f.shot){
      if(f.type==='crescent')cast('shot'+f.id,f,1.1,2.6+scale*1.6,color,.62+scale*.3);
      else if(f.type==='bolt')cast('shot'+f.id,f,shotHeight(f),2.65,color,.54);
      else if(f.type==='arrow'&&f.side==='hero'){
        cast('shot'+f.id,f,shotHeight(f),f.awakened?2.85:2.18,f.color||'#64f7eb',f.awakened?.63:.47);
      }
      continue;
    }
    if(f.persistent){
      if(f.type==='fire')cast('patch'+f.x.toFixed(1)+','+f.z.toFixed(1),f,.9,2.4+scale,'#ff9852',.42+.06*Math.sin(time*13+f.x*3));
      continue;
    }
    if(p>.94)continue;
    if(f.type==='chargeBurst'||f.type==='wandPulse'){
      if(f.type==='chargeBurst'&&strikePhase(f,0)>0)continue;
      const charge=clamp(f.charge/3);
      cast(f,f,.85,1.8+charge,chargeLight[f.weapon]||color,(.32+.38*charge)*(1-p)**2);
    }else if(f.type==='utilityCast'||f.type==='utilityBlock'){
      cast(f,f,f.mounted?1.75:.79,4+Math.min(scale,3),color,.56*(1-p)**2);
    }else if(brightSkills.has(f.type)){
      const pulse=f.type==='starfall'||f.type==='eruption'?1-Math.min(1,Math.abs(strikePhase(f,f.type==='starfall'?.73:.17))*1.88):1-p*.82;
      const y=f.type==='starfall'?1.94:f.type==='eruption'?1.24:.67;
      cast(f,f,y,3.65+Math.min(3.3,scale*.95),f.type==='radiance'?'#bfe0ff':color,pulse*(f.type==='summonSeal'?.44:.93));
    }else if(f.type==='slash'){
      const stroke=strokeShape(f),blade=f.blade&&!f.skill&&stroke.hero;
      const head=f.contactInstant?1:stroke.head;
      const angle=(f.angle||0)+stroke.direction*(blade?stroke.sweep*(head-.5):.42*p);
      const offset=scale*(blade?.72:.51);
      const swing={x:f.x+Math.sin(angle)*offset,z:f.z+Math.cos(angle)*offset};
      const intensity=(.34+.52*stroke.weight+.11*stroke.charge)*(1-p)**1.65;
      const bell=blade&&f.weapon==='sword'&&f.combo===4&&f.charge===3;
      // Follow the moving edge without relighting the full reach of a hit.
      const radius=blade?1.85+scale*.48:2.75+scale*.69;
      cast(f,swing,f.mounted?2.28:1.02,radius,bell?'#83eaff':color,intensity*(lightBladeSwing(f)?.87:blade?.96:1));
    }else if(f.type==='impact'&&!f.periodicHit&&!f.tick&&!f.wall&&!hero?.reducedMotion){
      const weight=clamp(f.weight??.4),heavy=f.critical||f.finisher||f.charge>=3;
      const narrow=f.impactStyle==='pierce'||f.weapon==='bow';
      const radius=(heavy?2.76:2.04)*(narrow?.71:1);
      const intensity=(heavy?.68+.19*weight:.43+.17*weight)*(narrow?.82:1)*(1-p)**2.2;
      const key=f.targetId==null?f:'body'+f.targetId;
      contacts??=new Map();
      if(!preferContact(f,contacts.get(key)))continue;
      contacts.set(key,f);
      targets.delete(key);
      const point=impactPoint(f);
      cast(key,point,point.y,radius,f.impactStyle?impactTint(f):color,intensity,true);
    }else if(f.type==='block'){
      cast(f,f,.88,2.15,color,.28*(1-p)**3);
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
    if(light.contact&&hero?.reducedMotion){lightMemory.delete(key);continue}
    if(!targets.has(key))light.target=0;
    // Dispel contact light quickly between rapid hits. Passive light and
    // incoming damage keep their slower release.
    const rate=light.target>light.shown?28:light.contact?22:8;
    light.shown+=(light.target-light.shown)*(dt?1-Math.exp(-rate*dt):1);
    if(light.target===0&&light.shown<.03){lightMemory.delete(key);continue}
    lights.push(light);
  }
  const origin=hero||{x:0,z:0};
  const score=p=>p.shown/(1+.037*((p.x-origin.x)**2+(p.z-origin.z)**2));
  const chosen=lights.sort((a,b)=>score(b)-score(a)).slice(0,6);
  // Normalize the light reaching each struck surface. The six brightest
  // samples are enough to account for overlaps even in a packed room.
  return chosen.map(a=>{
    let spill=0;
    if(a.contact)for(const b of chosen){
      if(b===a)continue;
      const d2=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
      spill+=b.shown*clamp(1-d2/(b.radius*b.radius))**2;
    }
    return {x:a.x,y:a.y,z:a.z,radius:a.radius,color:a.color,intensity:a.shown/(1+spill*1.4)};
  });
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
  // Without an explicit camera the chart is a plain overhead plan: walls stay square, north stays up.
  if(!direction)return (x,z)=>[x,z];
  const [ex,ey,ez]=direction, flat=Math.hypot(ex,ez)||1;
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
  if(kind==='home'||kind==='homeExit'){
    pointPath(c,[[-1.1,-.05],[0,-1.04],[1.1,-.05],[.82,-.05],[.82,.89],[-.82,.89],[-.82,-.05]],col,dark,.14);
    line(c,[[0,.72],[0,.22]],dark,.42);
  }else if(['spices','bakery','vineyard'].includes(kind)){
    pointPath(c,[[-1,-.16],[-.71,-.84],[.71,-.84],[1,-.16]],col,dark,.12);
    line(c,[[-.66,.04],[-.66,.69],[.66,.69],[.66,.04]],col,.22);
  }else if(kind==='unknown'){
    // A single silhouette for every unexplored door. Vector strokes also
    // stay readable on the small compass independently of installed fonts.
    dot(c,0,0,1.14,'#172830');
    c.strokeStyle=col;c.lineWidth=.13;c.stroke();
    c.beginPath();c.arc(0,-.285,.34,Math.PI,Math.PI*2.38);c.lineTo(0,.18);c.strokeStyle=col;c.lineWidth=.23;c.stroke();
    dot(c,0,.57,.135,col);
  }else if(kind==='boss'||kind==='mid'||kind==='elite'){
    pointPath(c,[[-.83,.52],[-1,-.48],[-.47,-.12],[0,-.83],[.47,-.12],[1,-.48],[.83,.52]],col,dark,.16);
  }else if(kind==='antipasTrial'){
    pointPath(c,[[0,-1.05],[.82,0],[0,1.05],[-.82,0]],col,dark,.17);
    line(c,[[0,-.59],[0,.61]],dark,.15);line(c,[[-.33,-.08],[.33,-.08]],dark,.15);
  }else if(kind==='ephesus'||kind==='pergamum'||kind==='entry'||kind==='gate'){
    pointPath(c,[[-.90,.75],[-.90,-.15],[-.48,-.68],[0,-.91],[.48,-.68],[.90,-.15],[.90,.75],[.39,.75],[.39,-.15],[0,-.41],[-.39,-.15],[-.39,.75]],col,dark,.13);
  }else if(kind==='rest'||kind==='villageRest'){
    line(c,[[0,.82],[0,-.69]],col,.37);pointPath(c,[[0,-.95],[.84,-.02],[.41,.02],[.75,.34],[-.75,.34],[-.41,.02],[-.84,-.02]],col,dark,.11);
  }else if(kind==='seal'){
    pointPath(c,[[0,-1.03],[.92,0],[0,1.03],[-.92,0]],col,dark,.16);
    pointPath(c,[[0,-.56],[.53,0],[0,.57],[-.53,0]],dark,null);
    dot(c,0,0,.20,col);
  }else if(kind==='observatory'){
    pointPath(c,[[0,-1.14],[.23,-.32],[1,0],[.23,.29],[0,1.14],[-.23,.29],[-1,0],[-.23,-.32]],col,dark,.11);
    dot(c,0,0,.17,dark);
  }else if(kind==='orchard'){
    dot(c,0,.24,.75,col,dark);
    pointPath(c,[[0,-.35],[.14,-.97],[.85,-1],[.65,-.49]],col,dark,.12);
    dot(c,-.27,.10,.15,dark);
  }else if(kind==='echoHall'){
    for(let j=-1;j<=1;j++)line(c,[[j*.59,-.91+Math.abs(j)*.36],[j*.59,.91-Math.abs(j)*.36]],col,.35);
  }else if(kind==='vault'){
    pointPath(c,[[-1,-.22],[-.52,-.83],[.52,-.83],[1,-.22],[0,1.04]],col,dark,.14);
    line(c,[[-.97,-.21],[.97,-.21]],dark,.14);line(c,[[-.42,-.21],[0,.95],[.42,-.21]],dark,.13);
  }else if(kind==='waterworks'){
    pointPath(c,[[0,-1.03],[-.30,-.51],[-.75,.09],[-.61,.63],[-.28,.91],[.28,.91],[.61,.63],[.75,.09],[.30,-.51]],col,dark,.13);
    line(c,[[-.35,.39],[-.12,.61],[.12,.57]],dark,.14);
  }else if(kind==='ordeal'){
    pointPath(c,[[-.89,.43],[-.58,.13],[-.48,-.55],[-.17,-.82],[.17,-.82],[.48,-.55],[.58,.13],[.89,.43]],col,dark,.14);
    dot(c,0,.71,.21,col);
  }else if(kind==='event'){
    pointPath(c,[[.02,-1.02],[.18,-.30],[.62,-.49],[.85,.16],[.43,.76],[-.05,.87],[-.53,.63],[-.64,.07],[-.21,-.54],[-.13,-.16]],col,dark,.16);
    pointPath(c,[[.03,.05],[.18,.41],[.01,.65],[-.21,.47]],dark,null);
  }else if(kind==='treasure'){
    pointPath(c,[[-.9,.55],[-.9,-.24],[-.6,-.6],[.62,-.6],[.92,-.24],[.92,.55]],col,dark,.13);
    line(c,[[-.82,-.07],[.82,-.07]],dark,.17);line(c,[[0,-.15],[0,.19]],dark,.20);
  }else if(kind==='forge'||kind==='workshop'){
    line(c,[[-.49,.66],[.35,-.27]],col,.33);line(c,[[-.16,-.66],[.79,.15]],col,.44);
  }else if(kind==='mailbox'){
    // Unrolled letter with a dark cord and a seal.
    pointPath(c,[[-.84,-.65],[.84,-.65],[.84,.65],[-.84,.65]],col,dark,.18);
    for(const y of [-.72,.72])line(c,[[-1,y],[1,y]],col,.29);
    line(c,[[-.55,-.21],[.42,-.21]],dark,.14);
    line(c,[[-.55,.11],[.10,.11]],dark,.14);dot(c,.47,.26,.24,'#aa4234');
  }else if(kind==='resident'){
    pointPath(c,[[-.9,-.68],[.9,-.68],[.9,.31],[-.12,.31],[-.64,.81],[-.58,.31],[-.9,.31]],col,dark,.15);
  }else if(kind==='journal'||kind==='prophecyBook'){
    pointPath(c,[[-1,-.64],[-.12,-.54],[0,-.37],[.12,-.54],[1,-.64],[1,.49],[.11,.60],[0,.75],[-.12,.60],[-1,.49]],col,dark,.16);
    line(c,[[0,-.35],[0,.51]],dark,.11);
  }else if(kind==='villageSupply'){
    pointPath(c,[[-.29,-.96],[.29,-.96],[.29,-.39],[.68,-.05],[.68,.64],[.38,.86],[-.38,.86],[-.68,.64],[-.68,-.05],[-.29,-.39]],col,dark,.14);
    line(c,[[-.58,.29],[.58,.29]],dark,.17);
  }else if(kind==='lifeTree'){
    line(c,[[0,.95],[0,-.1]],col,.27);dot(c,-.42,-.12,.46,col,dark);dot(c,.42,-.12,.46,col,dark);dot(c,0,-.52,.54,col,dark);
    for(const [x,y] of [[-.38,-.12],[.38,-.1],[0,-.55]])dot(c,x,y,.15,dark);
  }else if(kind==='ladder'){
    line(c,[[-.42,.95],[-.24,-.95]],col,.17);line(c,[[.42,.95],[.24,-.95]],col,.17);
    for(const y of [.55,.12,-.31,-.7])line(c,[[-.36,y],[.36,y]],col,.17);
  }else if(kind==='talentShop'){
    dot(c,0,0,.86,col,dark);dot(c,0,0,.52,dark);line(c,[[0,-.36],[0,.36]],col,.2);
  }else if(kind==='villageProvision'){
    line(c,[[-.82,.65],[.82,.65]],col,.25);
    line(c,[[0,-.91],[0,.65]],col,.26);line(c,[[-.48,-.38],[.48,-.38]],col,.25);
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
function heroArrow(c,at,look,r,compact){
  const dx=look[0]-at[0],dy=look[1]-at[1],n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  const v=(d,s)=>[at[0]+(ux*d-uy*s)*r,at[1]+(uy*d+ux*s)*r];
  if(compact)dot(c,...at,r*1.13,'#092a36','#79dbeb');
  pointPath(c,[v(1.28,0),v(-.8,-.82),v(-.32,0),v(-.8,.82)],compact?'#cefbff':'#fff6ca','#142730',1.2);
}
function floorMap(c,world,run,left,top,w,h,project,compact,destination,route,routeColor,villagePath){
  const {runs,hx,hz}=floorTiles(world);
  const v=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([x,z])=>project(x,z));
  const mx=Math.max(...v.map(p=>Math.abs(p[0]))),my=Math.max(...v.map(p=>Math.abs(p[1])));
  const inset=compact?16:8;
  const scale=Math.min((w-inset)/(2*mx),(h-inset)/(2*my));
  const pt=(x,z)=>{const [a,b]=project(x,z);return[left+w*.5+a*scale,top+h*.5+b*scale];};
  const edges=world.court?.edges;
  const outline=edges?.map(({x,z})=>pt(x,z))??[pt(-hx,-hz),pt(hx,-hz),pt(hx,hz),pt(-hx,hz)];
  pointPath(c,outline,world.wrath?'#291e30':'#1b2c34');
  c.save();c.clip();
  const floor=c.createLinearGradient(0,top,0,top+h);
  const tones=world.wrath?['#66515e','#3a2c47']:['#596866','#2e464c'];
  floor.addColorStop(0,tones[0]);floor.addColorStop(1,tones[1]);
  c.fillStyle=floor;c.beginPath();
  for(const [x,z,xx,zz] of runs){c.moveTo(...pt(x,z));c.lineTo(...pt(xx,z));c.lineTo(...pt(xx,zz));c.lineTo(...pt(x,zz));c.closePath();}
  c.fill();c.restore();
  pointPath(c,outline,null,world.wrath?'#d38d96':'#afbdac',compact?.95:1.25);
  const village=world.kind==='village';
  if(village&&!world.interior){
    line(c,[pt(0,-6.8),pt(0,10.2)],'#746c58',1);line(c,[pt(-12.7,-4.15),pt(12.7,-4.15)],'#746c58',1);
    if(world.canal?.footbridgeZ!==undefined){
      const {west,east,footbridgeZ}=world.canal;
      line(c,[pt(10.3,11.9),pt(west,footbridgeZ),pt(east,footbridgeZ),pt(19.2,footbridgeZ),pt(19.4,-2)],'#746c58',1);
    }
    if(villagePath?.length>1){
      const guide=villagePath.map(({x,z})=>pt(x,z));
      line(c,guide,'#232321',4.5);
      line(c,guide,routeColor,2);
    }
  }else{
    for(const pool of world.waterBasins||[]){
      const {x,z,w,d}=pool;
      pointPath(c,[pt(x-w/2,z-d/2),pt(x+w/2,z-d/2),pt(x+w/2,z+d/2),pt(x-w/2,z+d/2)],
        world.wrath?'#63374c':pool.water?.warm?'#516967':'#204f61',world.wrath?'#916273':'#619c9a',.65);
    }
    for(const q of world.hazards||[]){
      const r=q.r??.63;
      pointPath(c,[pt(q.x-r,q.z),pt(q.x,q.z-r),pt(q.x+r,q.z),pt(q.x,q.z+r)],'#763e48','#f38672',.72);
    }
  }
  const r=compact?4.2:Math.max(2.5,Math.min(5.2,Math.min(w,h)*.051));
  for(const o of world.objects||[]){
    if(o.type==='antipasClue'||o.type==='tideShell')continue;
    const [x,y]=pt(o.x,o.z),kind=o.mapKind||(village&&o.service)||o.type;
    const special=Object.hasOwn(specialRoomMark,kind)?specialRoomMark[kind]:null;
    if(kind==='home'&&destination!=='home'){
      dot(c,x,y,r*1.38,'#26373d','#bbe0ba');
      marker(c,kind,x,y,r,'#ffce79');
    }else if(village&&kind===destination){
      dot(c,x,y,r*1.65,'#232d33',routeColor);
      marker(c,kind,x,y,r*1.14,routeColor);
    }else marker(c,kind,x,y,r*(compact?(special?.78:.65):.93),special||(compact?'#a6aca1':'#d1bd92'));
  }
  for(const d of world.doors||[]){
    const [x,y]=pt(d.x,d.z),isSeal=run?.map?.sealRoomId===d.target;
    const room=run?.map?.rooms?.find(a=>a.id===d.target);
    const target=huntTarget(run?.map,room),cache=room?.surveyedCache&&!room.cleared;
    const kind=village?d.target:d.antipas?'antipasTrial':isSeal||target?'seal':cache?'treasure':doorKind(run?.map,room);
    const goal=d.target!==undefined&&d.target===(village?destination:route?.path[1]);
    const special=Object.hasOwn(specialRoomMark,kind)?specialRoomMark[kind]:null;
    const col=goal?routeColor:d.sealed?'#a45e62':target?'#8ff1ed':cache||kind==='antipasTrial'?'#d5bbfa':kind==='event'?'#d9a3e8':special||(
      kind==='seal'?(room?.cleared?'#aad0b8':'#ffd580'):
      kind==='pergamum'||kind==='boss'||kind==='mid'?RED:
      kind==='ephesus'||kind==='rest'?CYAN:kind==='elite'?GOLD:'#dccda2');
    if(compact){
      if(goal)dot(c,x,y,r*1.65,'#232d33',col);
      const gateColor=goal?col:d.sealed?'#ee8d91':special||(d.target==='village'?'#a2d5bd':'#f2edda');
      const icon=!village&&kind&&kind!=='normal'?kind:'gate';
      marker(c,icon,x,y,r*(kind==='unknown'?1.21:goal?1.16:.98),gateColor);
    }else{
      line(c,[pt(d.x-d.dx*1.85,d.z-d.dz*1.85),[x,y]],col,goal?1.6:.8);
      marker(c,village?'gate':kind==='normal'?'gate':kind||'gate',x,y,r*1.15,col);
    }
  }
  // The large map has room for words: name the services and where each door leads.
  if(w>=230){
    const names={mailbox:'편지 탁자',guide:'길잡이',forge:'대장간',training:'수련장',journal:'기록',shop:'교역소',workshop:'공방',rest:'쉼터',
      home:'내 집',bakery:'새벽 빵집',vineyard:'포도원',spices:'향료 시장',homeRest:'침대',homeDecor:'직물대',homeExit:'마을로',homeLights:'등잔',
      villageRest:'쉼터',villageSupply:'물약 보급',villageProvision:'장비 각인',talentShop:'달란트 상점',prophecyBook:'예언서',lifeTree:'생명나무',ladder:'사다리',
      observatory:'천체 관측기',orchard:'석류나무',echoHall:'황금 수금',vault:'유리 성물함',waterworks:'물길 제어대',ordeal:'시험의 종'};
    const tags=[];
    for(const o of world.objects||[]){
      const name=names[o.service]||names[o.mapKind||o.type];
      if(village&&name&&(o.service||o.type)===destination)tags.unshift([pt(o.x,o.z),name,routeColor]);
      else if(name)tags.push([pt(o.x,o.z),name,'#f0e2bf']);
    }
    for(const d of world.doors||[]){
      if(!village&&doorKind(run?.map,run?.map?.rooms.find(room=>room.id===d.target))==='unknown')continue;
      const name=d.target==='journey'?'동쪽 다리':d.target==='finale'?'마지막 문':d.label;
      // Ordinary fight rooms are the default; only name doors that lead somewhere special.
      if(name&&!(typeof d.target==='number'&&['순례길','다음 방'].includes(name))){
        const tag=[pt(d.x-d.dx*.9,d.z-d.dz*.9),name,d.target===destination?routeColor:'#bfe6da'];
        if(village&&d.target===destination)tags.unshift(tag);else tags.push(tag);
      }
    }
    c.save();c.font='600 11px system-ui,sans-serif';c.textAlign='center';c.textBaseline='bottom';c.lineJoin='round';
    const placed=[];
    for(const [[x,y],name,col] of tags){
      const half=c.measureText(name).width/2+3,tx=Math.min(left+w-half,Math.max(left+half,x));
      const baseline=Math.max(top+13,y-r*1.3);
      let ty=baseline;
      if(village){
        const slot=[0,-12,12,-24,24,-36,36].map(d=>baseline+d).find(candidate=>
          candidate>=top+13&&candidate<=top+h-3&&
          placed.every(p=>Math.abs(tx-p.x)>half+p.half||Math.abs(candidate-p.y)>=13));
        if(slot===undefined)continue;
        ty=slot;
        placed.push({x:tx,y:ty,half});
        if(Math.abs(ty-baseline)>=12)line(c,[[x,y-r],[tx,ty<baseline?ty+2:ty-12]],'#ceb87c80',.65);
      }
      c.lineWidth=3;c.strokeStyle='#0d171ddd';c.strokeText(name,tx,ty);c.fillStyle=col;c.fillText(name,tx,ty);
    }
    c.restore();
  }
  if(compact){
    c.save();c.font='bold 9px system-ui,sans-serif';c.fillStyle='#e8e6d8';
    c.fillText('N',5,13);c.restore();
    line(c,[[8,17],[8,22]],'#9cabae',1);
  }
  return {pt,r:compact?5.6:r*1.06};
}
function graphPoint(room,left,top,w,h,grid){
  // Use the district grid even when most of it is unknown. Discovering
  // another fork will never shift the nodes under a finger.
  const cols=grid?.width||4,rows=grid?.height||4;
  const cell=Math.min(w/(cols+.35),h/(rows+.35));
  return [left+w*.5+(room.x-(cols-1)/2)*cell,top+h*.5+((rows-1)/2-room.y)*cell];
}
function graphMap(c,map,left,top,w,h,route,routeColor){
  const node=room=>graphPoint(room,left,top,w,h,map.grid);
  const pins=chartedRooms(map);
  const byId=new Map(map.rooms.map(r=>[r.id,r])), current=byId.get(map.current);
  const seal=byId.get(map.sealRoomId),sealed=seal&&!seal.cleared;
  const dotR=Math.max(1.5,Math.min(w>120?6.5:4.0,Math.min(w/9.7,h/11)));
  for(const room of map.rooms){
    for(const id of room.neighbors||[]){
      const b=byId.get(id);if(!b||room.id>=id)continue;
      const here=explored(map,room),there=explored(map,b);
      if(!here&&!there)continue;
      const highlight=(room===current||b===current),litPath=room.cleared&&b.cleared;
      if(b.kind==='antipasTrial'){
        c.save();c.setLineDash([2,2]);line(c,[node(room),node(b)],'#c0a9e2',1);c.restore();
      }else if(!here||!there){
        c.save();c.setLineDash([3,3]);line(c,[node(room),node(b)],highlight?'#b3aea2':'#718990',1.3);c.restore();
      }else line(c,[node(room),node(b)],highlight?'#d3b679':litPath?'#819e97':'#46545a',highlight?1.5:1);
    }
  }
  if(route?.path.length>1)line(c,route.path.map(id=>node(byId.get(id))),routeColor,Math.max(1.7,dotR*.74));
  for(const room of map.rooms){
    if(!pins.has(room.id))continue;
    const [x,y]=node(room),active=room===current;
    if(doorKind(map,room)==='unknown'){
      marker(c,'unknown',x,y,dotR,route?.id===room.id?routeColor:'#b5c7d0');
      continue;
    }
    if(active)dot(c,x,y,dotR+1.9,'#273a3d','#f5db91');
    const target=huntTarget(map,room);
    if(target)marker(c,'seal',x,y,dotR*(target==='captain'?1.35:1.10),'#8ff1ed');
    else if(room.surveyedCache&&!room.cleared)marker(c,'treasure',x,y,dotR,'#d5bbfa');
    else if(room.kind==='normal')dot(c,x,y,dotR*.70,active?'#fff1c8':room.cleared?'#aad0b8':'#53646b',room.cleared?'#acc3b4':null);
    else {
      const kind=room===seal?'seal':room.kind;
      const special=Object.hasOwn(specialRoomMark,kind)?specialRoomMark[kind]:null;
      const col=active?'#fff1c8':special&&room.offeringAvailable?special:room.cleared?'#a9cbbb':special||(kind==='antipasTrial'?'#d5bbfa':kind==='seal'?'#ffd580':
        kind==='event'?'#d9a3e8':kind==='boss'?(sealed?'#96565f':'#eaa08a'):'#d6c18f');
      marker(c,kind,x,y,dotR,col);
    }
  }
}
const mapBackdrops=new WeakMap(),mapSizes=new WeakMap();
export function paintMap(canvas,run,world,hero,cameraDirection,{compact=false,destination,villagePath,actors}={}){
  if(!canvas||!world)return;
  // The small map is painted with the readings; asking its size there would lay the page out.
  let box=canvas;
  if(compact&&typeof ResizeObserver==='function'){
    let size=mapSizes.get(canvas);if(!size)mapSizes.set(canvas,size=watchSize(canvas));
    size=sizeOf(size);box={clientWidth:size.width,clientHeight:size.height};
  }
  const width=box.clientWidth||canvas.width||144,height=box.clientHeight||canvas.height||96;
  if(width<2||height<2)return;const dpr=Math.min(2,globalThis.devicePixelRatio||1);
  const w=Math.round(width*dpr),h=Math.round(height*dpr);
  const resized=canvas.width!==w||canvas.height!==h;
  if(resized){canvas.width=w;canvas.height=h;}
  const c=canvas.getContext('2d');if(!c)return;
  const map=world.kind==='village'?null:run?.map,direction=cameraDirection?.join(',')??'';
  const witness=map?.antipas?.discovered===true;
  const progress=map?.rooms?.reduce((bits,room)=>bits|(room.cleared?1<<room.id:0),0)??0;
  const visited=map?.rooms?.reduce((bits,room)=>bits|(room.visited?1<<room.id:0),0)??0;
  const survey=map?.rooms?.reduce((bits,room)=>bits|(room.surveyedCache?1<<room.id:0),0)??0;
  let backdrop=mapBackdrops.get(canvas);
  const changed=!backdrop||backdrop.world!==world||backdrop.map!==map||backdrop.width!==width||backdrop.height!==height||
    backdrop.dpr!==dpr||backdrop.compact!==compact||backdrop.destination!==destination||backdrop.villagePath!==villagePath||
    backdrop.direction!==direction||backdrop.progress!==progress||backdrop.visited!==visited||
    backdrop.routeService!==map?.routeService||backdrop.current!==map?.current||backdrop.seal!==map?.sealRoomId||backdrop.hunt!==map?.hunt||backdrop.survey!==survey||backdrop.witness!==witness;
  if(changed){
    const layer=backdrop?.layer??canvas.ownerDocument.createElement('canvas');
    layer.width=w;layer.height=h;
    const bg=layer.getContext('2d'),graphW=!compact&&map?.rooms?.length?Math.round(width*.39):0;
    bg.setTransform(dpr,0,0,dpr,0,0);
    const chart=bg.createLinearGradient(0,0,width,height);
    chart.addColorStop(0,world.wrath?'#241a29':'#192830');
    chart.addColorStop(1,world.wrath?'#130f20':'#101c25');
    bg.fillStyle=chart;bg.fillRect(0,0,width,height);
    const service=pathToService(map,map?.routeService);
    const route=service?.path.length>1?service:pathToObjective(map);
    const routeColor=route&&route===service?'#92e1c7':'#ffdf8d';
    const {pt,r}=floorMap(bg,world,run,0,0,width-graphW,height,projection(cameraDirection),compact,destination,route,routeColor,villagePath);
    if(graphW){
      line(bg,[[width-graphW,4],[width-graphW,height-4]],'#4a5351',1);
      graphMap(bg,map,width-graphW+1,1,graphW-2,height-2,route,routeColor);
    }
    backdrop={layer,world,map,width,height,dpr,direction,compact,destination,villagePath,progress,visited,
      routeService:map?.routeService,current:map?.current,seal:map?.sealRoomId,hunt:map?.hunt,survey,witness,pt,r};
    mapBackdrops.set(canvas,backdrop);
  }
  const hx=hero?.x,hz=hero?.z,angle=hero?.angle||0;
  if(!resized&&!changed&&!actors&&!backdrop.hasActors&&hx===backdrop.x&&hz===backdrop.z&&angle===backdrop.angle)return;
  backdrop.hasActors=!!actors;
  backdrop.x=hx;backdrop.z=hz;backdrop.angle=angle;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.drawImage(backdrop.layer,0,0);
  if(Number.isFinite(hx)&&Number.isFinite(hz)){
    c.setTransform(dpr,0,0,dpr,0,0);
    const {pt,r}=backdrop;
    const village=world.kind==='village'&&!compact;
    // Keep distant enemies legible when the camera only shows one arm of
    // a crossing. They move independently of the cached chart and player.
    if(actors)for(const enemy of actors){
      if(enemy===hero||enemy.role==='hero'||enemy.ally||enemy.hp<=0||enemy.fall)continue;
      const [x,y]=pt(enemy.x,enemy.z);
      if(enemy.boss){
        const d=compact?4.1:5.7;
        dot(c,x,y,d+.5,'#9f3430','#ffe4a7');
        marker(c,'boss',x,y,d,'#ffdf86','#6b2822');
      }else dot(c,x,y,compact?1.9:2.7,'#ff8f79','#391e25');
    }
    heroArrow(c,pt(hx,hz),pt(hx+Math.sin(angle),hz+Math.cos(angle)),village?r*1.35:r,compact||village);
  }
}
