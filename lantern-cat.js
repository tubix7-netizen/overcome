// Follow the pilgrim's footsteps around corners without reserving a combat
// actor, touching loot, or looking beyond a door. Play stays in this scene.
const kittenSize=.74;
export function villageCatMode(world,bag){
  if(world?.kind!=='village'||!bag)return null;
  if(!bag.claimed.includes('loaf'))return world.interior?null:'porch';
  return bag.follow?'walk':world.interior?'rest':'yard';
}
const tau=Math.PI*2,clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=({x,z})=>({x,z});
export function makeCat(){
  return {x:0,z:0,angle:0,phase:0,move:0,sit:0,greet:0,speed:0,idle:0,run:0,
    world:null,escape:null,trail:[],near:false,stuck:0,play:null};
}
export function greetCat(cat){cat.greet=1}

function open(w,p){
  return w.canWalk(p.x,p.z,.21)&&!w.isPit?.(p.x,p.z,.19);
}
function clear(w,a,b){
  const steps=Math.ceil(distance(a,b)/.16);
  for(let i=1;i<=steps;i++){
    const k=i/steps;
    if(!open(w,{x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k}))return false;
  }
  return true;
}
const toys={stroke:2.4,leaf:2.8,wool:2.6};
function still(h){
  // skillPose records the last skill even once its animation is over.
  return !h.mounted&&!h.dash&&!h.attackStage&&!(h.attack>.02)&&!(h.charge>.02)&&!(h.move>.07);
}
export function canVisitCat(c,w,h,bag){
  if(!h||!still(h)||w!==c.world||w?.interior||!bag?.claimed.includes('loaf')||c.play||c.idle<.23)return false;
  const d=distance(c,h);
  return w?.kind==='village'&&d>=.73&&d<=1.8&&clear(w,c,h);
}
export function playWithCat(c,w,h,bag,id){
  if(!Object.hasOwn(toys,id)||!canVisitCat(c,w,h,bag))return false;
  c.play={id,time:0,duration:toys[id],hero:point(h),gap:distance(c,h)};
  c.angle=Math.atan2(h.x-c.x,h.z-c.z);
  c.greet=0;
  return true;
}
function playing(c,h,dt){
  const a=c.play;
  if(!a)return false;
  if(!still(h)||distance(a.hero,h)>.13||(a.time+=dt)>=a.duration){c.play=null;return false}
  return true;
}
// A cat resting at home can be visited on the doorstep from outside. It
// stays here until explicitly invited on a walk, even after playing.
export function stepYardCat(c,w,h,home,dt){
  if(c.world!==w)Object.assign(c,makeCat(),{world:w,x:home.x-1.18,z:home.z+.79,sit:1,idle:1});
  if(!playing(c,h,dt))c.angle=Math.atan2(h.x-c.x,h.z-c.z);
}
function beside(w,hero,angle){
  for(const turn of [0,1.45,-1.45,Math.PI,.72,-.72,2.3,-2.3]){
    const p={x:hero.x+Math.sin(angle+turn)*1.04,z:hero.z+Math.cos(angle+turn)*1.04};
    if(clear(w,hero,p))return p;
  }
  return point(hero);
}
function arrive(c,w,hero){
  const p=beside(w,hero,(hero.angle||0)+1.97);
  Object.assign(c,makeCat(),p,{world:w,angle:Math.atan2(hero.x-p.x,hero.z-p.z),last:point(hero),near:true});
}
export function stepCat(c,w,h,dt,{reduced=false,rest=false}={}){
  if(!w||!h)return;
  dt=clamp(dt,0,.10);
  if(w!==c.world||!c.last||distance(c.last,h)>5||!open(w,c))arrive(c,w,h);
  if(playing(c,h,dt))return;
  const d=distance(c,h),trail=c.trail;
  if(!c.near&&d<1.15&&!reduced)greetCat(c);
  if(d>1.9)c.near=false;
  else if(d<1.15)c.near=true;
  if(reduced)c.greet=0;
  else c.greet=Math.max(0,c.greet-dt);
  if(distance(c.last,h)>.21){
    trail.push(c.last);c.last=point(h);
    // A large discontinuity means a skipped scene or a fast travel.
    if(trail.length>72){arrive(c,w,h);return}
  }
  if(d<(w.interior?.50:.81)&&!c.escape)c.escape=beside(w,h,Math.atan2(c.x-h.x,c.z-h.z));
  // When the player stops, step out from behind the player's silhouette.
  // Both paths must be open, including at corners and on the two bridges.
  if(c.idle>.13&&!w.interior&&!c.escape&&d<1.4&&still(h)){
    const x=c.x-h.x,z=c.z-h.z,u=.865*x-.502*z;
    if(Math.abs(u)<.69&&.502*x+.865*z<.1){
      for(const sign of u<0?[-1,1]:[1,-1]){
        const seat={x:h.x+sign*.91+.14,z:h.z-sign*.53+.24};
        if(clear(w,c,seat)&&clear(w,h,seat)){c.escape=seat;break}
      }
    }
  }
  if(c.escape&&(distance(c,c.escape)<.08||d>1.65||!clear(w,c,c.escape)))c.escape=null;
  // Skip redundant points on straight roads, retaining the last safe bend.
  if(trail.length&&clear(w,c,h))trail.length=0;
  while(trail.length>1&&clear(w,c,trail[1]))trail.shift();
  const target=c.escape||trail[0]||h;
  const span=distance(c,target),gap=target===h?(h.mounted?1.45:1.02):0;
  const wanted=Math.max(0,span-gap);
  const speed=c.escape?2.6:Math.min(15,4.8*Math.max(wanted,trail.length*.18));
  c.speed+=(speed-c.speed)*(1-Math.exp(-dt*13));
  const travel=Math.min(wanted,dt*c.speed);
  let moved=0;
  if(travel>.0001){
    const next={x:c.x+(target.x-c.x)*travel/span,z:c.z+(target.z-c.z)*travel/span};
    if(clear(w,c,next)){c.x=next.x;c.z=next.z;moved=travel}
  }
  if(target===trail[0]&&span-moved<.06)trail.shift();
  c.stuck=wanted>.2&&moved<.0001?c.stuck+dt:0;
  if(c.stuck>.35){
    c.stuck=0;c.escape=null;
    const path=w.findPath?.(c.x,c.z,h.x,h.z);
    if(path?.length)trail.splice(0,trail.length,...path.slice(0,-1));
  }
  const pace=dt?moved/dt:0;
  c.move+=(clamp(pace/1.48)-c.move)*(1-Math.exp(-dt*18));
  c.run+=(clamp((pace-2)/4)-c.run)*(1-Math.exp(-dt*10));
  c.phase=(c.phase+Math.min(dt*5.8,moved/(kittenSize*(.88+c.run*.59))))%1;
  c.idle=pace>.12?0:c.idle+dt;
  const settle=c.idle>(rest?.08:3.1);
  c.sit+=(Number(settle)-c.sit)*(1-Math.exp(-dt*(settle?5:15)));
  const face=pace>.18?target:h;
  if(distance(c,face)>.06){
    const turn=Math.atan2(face.x-c.x,face.z-c.z)-c.angle;
    c.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*(pace>.18?14:5)));
  }
}

const coats={
  ginger:['#ef9745','#a95029','#177874','#bcad52'],
  snow:['#f3eddc','#9ca9c4','#bf473e','#64a1bc'],
  night:['#3c4462','#20253e','#dc5a77','#f1bf61']
};
const cream='#fff1d6',ink='#221e31',gold='#ffc450',rose='#ff9994';
const sides=[-1,1];
function part(g,x,y,z,rx,ry,rz,draw){
  g.push();g.translate(x,y,z);
  if(ry)g.rotateY(ry);
  if(rx)g.rotateX(rx);
  if(rz)g.rotateZ(rz);
  draw();g.pop();
}
// Soft ring profiles with a swept centre line for the pointed ears.
// Angles near zero face the viewer. Extra narrow rings taper the tabby marks.
function profile(rows,n=20){
  const points=[],normals=[],indices=[];
  for(const [y,w,d,x=0,z=0] of rows){
    for(let i=0;i<n;i++)points.push(x+w*Math.sin(i*tau/n),y,z+d*Math.cos(i*tau/n));
  }
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n,u=3*(a+(j<rows.length-1?n:0)),v=3*(a-(j?n:0));
    const dx=points[u]-points[v],dy=points[u+1]-points[v+1],dz=points[u+2]-points[v+2];
    const nx=rows[j][2]*Math.sin(i*tau/n),nz=rows[j][1]*Math.cos(i*tau/n);
    normals.push(nx*dy,-nx*dx-nz*dz,nz*dy);
    if(j<rows.length-1)indices.push(a,b,b+n,a,b+n,a+n);
  }
  return (g,color)=>g.mesh(points,normals,indices,color,'plain');
}
const crown=profile([[-.183,.008,.008],[-.178,.111,.092],[-.144,.187,.144],[-.09,.247,.184],
  [-.022,.263,.204],[.048,.249,.198],[.112,.216,.176],[.163,.162,.133],[.194,.093,.079],[.208,.004,.004]],24);
const blaze=profile([[.082,.004,.004,0,.187],[.098,.014,.008,0,.179],[.112,.018,.009,0,.175],
  [.163,.022,.009,0,.132],[.184,.015,.011,0,.095],[.191,.004,.008,0,.070]],10);
const brow=profile([[.109,.004,.004,.056,.171],[.12,.014,.007,.058,.161],[.146,.02,.009,.068,.136],
  [.163,.02,.01,.072,.117],[.176,.013,.009,.077,.092],[.182,.003,.005,.078,.074]],10);
const ear=profile([[-.023,.113,.068],[.039,.112,.061],[.11,.075,.047,.02],[.187,.032,.026,.05,-.017],[.209,.013,.014,.06,-.02],[.214,.002,.002,.06,-.02]],12);
const lining=profile([[.018,.049,.011,.003,.060],[.048,.074,.019,.008,.053],[.104,.047,.016,.024,.039],
  [.152,.012,.009,.046,.022],[.159,.003,.003,.046,.021]],10);

function head(g,p,t,hello,walk){
  const [fur,stripe,,iris]=p;
  crown(g,fur);
  const blink=Math.pow(Math.max(0,Math.cos(t*1.68-2)),130);
  const eyes=1-.94*Math.max(blink,hello);
  g.ball(0,-.112,.122,.169,.081,.082,cream);
  for(const s of sides){
    const flick=Math.pow(Math.max(0,Math.sin(t*2.34+s)),13);
    part(g,s*.151,.094,-.003,-.03,.18*s,s*(.07-flick*.32-.1*walk),()=>{
      g.scale(s,1,1);ear(g,fur);lining(g,rose);
    });
    part(g,s*.108,.008,.182,0,s*.31,0,()=>{
      g.ball(0,0,0,.044,.058*eyes,.021,ink);
      if(eyes>.32){
        g.ball(0,-.023*eyes,.012,.033,.026*eyes,.012,iris);
        g.ball(0,.004*eyes,.019,.022,.039*eyes,.009,ink);
        g.ball(-.011,.026*eyes,.025,.011,.012,.008,'#fffbee');
      }
    });
    g.ball(s*.048,-.077,.186,.082,.059,.048,cream);
    g.ball(s*.153,-.060,.151,.032,.013,.012,rose);
    for(const k of [-1,1])g.beam(s*.108,-.077+.012*k,.215,s*(.293+.018*k),-.086+.046*k,.199,.0047,cream);
    g.beam(0,-.075,.233,s*.022,-.095,.236,.005,ink);
    g.beam(s*.022,-.095,.236,s*.045,-.085,.236,.005,ink);
    part(g,0,0,0,0,0,0,()=>{g.scale(s,1,1);brow(g,stripe)});
  }
  g.ball(0,-.051,.234,.027,.021,.016,'#b65454');
  g.beam(0,-.063,.231,0,-.078,.234,.005,ink);
  blaze(g,stripe);
}

// One continuous tube. The bands share each seam so the tail stays round
// while curling from an upright question mark to a wrap around the paws.
const rings=18,slices=9,positions=new Float32Array((rings+1)*slices*3),
  normals=new Float32Array(positions.length),bands=[[],[],[]];
for(let j=0;j<rings;j++)for(let i=0;i<slices;i++){
  const a=j*slices+i,b=j*slices+(i+1)%slices;
  bands[j>14?2:j%5>=3?1:0].push(a,b,b+slices,a,b+slices,a+slices);
}
function tail(g,p,sit,wag,run){
  let x=0,y=.37-sit*.14,z=-.21,xx=1,xy=0,xz=0;
  for(let j=0;j<=rings;j++){
    const u=j/rings;
    const bend=.12+2.54*u+Math.sin(u*4.1)*.51+.14*wag-run*.91;
    const curl=u*3.30;
    let dx=(.54+wag*.20)*Math.sin(u*4.24)*(1-sit)+Math.cos(curl)*sit;
    let dy=Math.sin(bend)*(1-sit)-.35*sit*Math.max(0,1-u*2);
    let dz=-Math.cos(bend)*(1-sit)+Math.sin(curl-.54)*sit;
    const len=Math.hypot(dx,dy,dz)||1;dx/=len;dy/=len;dz/=len;
    if(j){
      const step=(.83+sit*.12)/rings;
      x+=dx*step;y+=dy*step;z+=dz*step;
    }
    const dot=dx*xx+dy*xy+dz*xz;
    xx-=dot*dx;xy-=dot*dy;xz-=dot*dz;
    const l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
    const yx=dy*xz-dz*xy,yy=dz*xx-dx*xz,yz=dx*xy-dy*xx;
    const r=.063+.013*Math.sin(u*3);
    for(let i=0;i<slices;i++){
      const a=Math.cos(i*tau/slices),b=Math.sin(i*tau/slices),k=(j*slices+i)*3;
      positions[k]=x+r*(normals[k]=a*xx+b*yx);
      positions[k+1]=y+r*(normals[k+1]=a*xy+b*yy);
      positions[k+2]=z+r*(normals[k+2]=a*xz+b*yz);
    }
  }
  for(let k=0;k<bands.length;k++)g.mesh(positions,normals,bands[k],k===2?cream:p[k],'plain');
  g.ball(x,y,z,.064,.064,.064,cream);
}
// All reach happens on the inspected paving between the two characters.
// The local +Z axis points from the cat to the pilgrim. Neither moving a
// toy nor reaching for it changes the path used for following the player.
function playPose(play,reduced){
  const {id,gap}=play;
  const u=reduced?.37:play.time/play.duration;
  const beat=Math.sin(u*tau*2),sway=Math.sin(u*tau*1.5);
  const k=clamp(Math.min(u,1-u)*5),strength=k*k*(3-2*k);
  const stroke=id==='stroke'?strength:0,leaf=id==='leaf'?strength:0,wool=id==='wool'?strength:0;
  const pad=Math.max(0,gap-.84);
  return {u,beat,sway,stroke,leaf,wool,gap,strength,
    advance:reduced?0:pad*(stroke*.86+wool*(.44+.32*beat)),
    step:reduced?0:clamp(pad*2)*strength*(stroke?(1-strength)*2.7:wool*.36*Math.abs(Math.cos(u*tau*2)))};
}
// The pilgrim turns and crouches for the visit. This is a render pose only,
// leaving equipped items, attack facing, movement and loot state untouched.
export function greetPose(hero,cat){
  const {strength,beat,stroke,leaf}=playPose(cat.play,hero.reducedMotion);
  const turn=cat.angle+Math.PI-hero.angle;
  const angle=hero.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*clamp(strength*1.5);
  return {...hero,angle,peaceful:true,
    pickupPose:strength*.65+stroke*(.18+.09*beat)-leaf*.12};
}
function playProp(g,a,angle){
  if(a.strength<.02)return;
  if(a.stroke){
    // A small rose-coloured heart, built out of the same meshes as the cat.
    part(g,0,1.04+.23*a.u,-.11,0,.53-angle,0,()=>{
      g.scale(a.stroke,a.stroke,a.stroke);
      for(const s of sides)part(g,.051*s,0,0,0,0,-s*.63,()=>{
        g.ball(0,0,0,.077,.129,.055,'#f36277');
      });
      g.taper(0,-.064,0,.005,.111,.15,'#f36277');
      g.ball(-.084,.049,.048,.021,.018,.009,'#ffedcf');
    });
  }else if(a.leaf){
    // The pilgrim oscillates a thin olive sprig. Its tip passes each paw
    // in turn, dropping just as the cat reaches up.
    const x=.187*a.sway,y=.32+.17*(1-Math.abs(a.sway)),z=.395;
    g.beam(0,.72,Math.max(z,a.gap-.21),x,y,z,.013*a.leaf,'#92613c');
    part(g,x,y,z,.31,0,-a.sway*.63,()=>{
      g.scale(a.leaf,a.leaf,a.leaf);
      for(const s of sides)part(g,s*.068,-.024,0,0,0,s*.92,()=>{
        g.ball(0,0,0,.055,.128,.029,s<0?'#557d31':'#739934');
        g.beam(0,-.104,.024,0,.104,.024,.007,'#d7df77');
      });
      g.ball(0,-.067,0,.041,.058,.042,'#433348');
    });
  }else if(a.wool){
    // A wound, naturally dyed ball rolls back and forth between both paws.
    const z=.4+(a.gap-a.advance-.51)*(.5-.5*a.beat);
    const x=.127*a.sway;
    part(g,x,.103*a.wool,z,1.1-a.beat*4,0,-a.sway,()=>{
      g.scale(a.wool,a.wool,a.wool);
      g.ball(0,0,0,.118,.118,.118,'#b1423d');
      for(let i=-1;i<=1;i++)part(g,0,0,0,0,.52*i,.6+i*.38,()=>{
        g.ball(0,0,0,.125,.02,.125,i?'#fc9e5d':'#ffda9c');
      });
    });
  }
}
function kitten(g,c,t,p,reduced,a){
  const [fur,stripe,cloth]=p;
  const {leaf=0,wool=0,stroke=0,sway=0,beat=0,step=0}=a||{};
  const sit=(c.sit||0)*(1-(a?.strength||0))+leaf;
  const move=step||(c.move||0)*(1-sit),run=(c.run||0)*(1-sit);
  const phase=(step?a.u*5:c.phase||0)*tau;
  const hello=stroke||(reduced?0:Math.sin((c.greet||0)*Math.PI)**2*(1-move));
  const breath=.011*Math.sin(t*2.75)*(1-move),bob=move*(.022+.023*run)*Math.cos(phase*2);
  const wag=Math.sin(t*2.1)+hello*.4+beat*(wool+leaf),front=.21-.07*sit;
  const lift=.356+bob+breath-.032*sit+.055*leaf-.076*wool;
  tail(g,p,sit,wag,run);
  part(g,0,lift,-.004,-sit*.36+run*.12*Math.sin(phase),0,0,()=>{
    g.ball(0,0,0,.187,.194+breath,.334,fur);
    for(let i=-1;i<=1;i++)g.ball(0,.115-.012*Math.abs(i),.089*i-.03,.145,.084,.026,stripe);
  });
  g.ball(0,lift+.019,front+.011,.139,.173,.129,cream);
  for(const s of sides)for(const fore of [false,true]){
    // A walk is four beats. The rear pairs close together at a bound.
    const phaseOffset=(s>0?Math.PI:0)*(1-.76*run)+(fore?0:Math.PI*(.75+run*.25));
    const cycle=phase+phaseOffset;
    const swat=fore?clamp(.34+.9*sway*s):0;
    const paw=fore?(s===1?hello*.9:0)+swat*(1.36*leaf+.49*wool):0;
    const reach=Math.sin(cycle)*(.14+.047*run)*move+swat*(.153*leaf+.211*wool);
    const x=s*(fore?.102:.125),hip=fore?front:-.18;
    const z=hip+reach+(fore?.02+.111*paw:.014+sit*.178);
    const y=.061+Math.max(0,Math.cos(cycle))*(.098+.027*run)*move+.228*paw;
    const bend=fore?-.026-.064*paw:.066;
    const knee=(hip+z)*.5+bend,height=(lift+y)*.5-(fore?0:.081*sit);
    g.ball(x,lift-.028-(fore?0:.093*sit),hip,fore?.072:.093,fore?.092:.128,fore?.082:.121,fur);
    g.beam(x,lift,hip,x,height,knee,.057,fur);
    g.ball(x,height,knee,.057,.061,.059,fur);
    g.beam(x,height,knee,x,y,z,.049,fur);
    g.ball(x,y+.021,z,.052,.047,.056,cream);
    g.ball(x,y,z+.017,.065,.050,.078,cream);
    if(paw>.4)g.ball(x,y,z+.092,.031,.023,.01,rose);
  }
  const collar=lift+.132+sit*.009+.024*hello;
  part(g,0,collar,front-.029,.02+Math.sin(phase)*.05*move,0,0,()=>{
    g.ball(0,0,0,.189,.082,.19,cloth);
    g.ball(-.154,.002,-.081,.071,.062,.064,cloth);
    for(const s of sides){
      const flutter=.16*Math.sin(phase+s)*move;
      part(g,-.169,.004,-.097,.1+s*.32+flutter,.27+.28*run,0,()=>{
        g.ball(0,0,-.114,.064,.032,.156,cloth);
        g.ball(0,0,-.204,.053,.034,.019,gold);
      });
    }
    part(g,0,-.042,.174,0,0,.2*move*Math.cos(phase)+.1*wag,()=>{
      g.taper(0,0,0,.021,.022,.044,gold);
      g.ball(0,-.056,0,.057,.057,.057,gold);
      g.taper(0,-.062,0,.059,.059,.014,'#d38a36',12);
      g.ball(0,-.076,.054,.011,.01,.005,'#874330');
      g.ball(-.012,-.025,.042,.013,.011,.009,cream);
    });
  });
  part(g,.055*beat*stroke,collar+.157-.06*wool,front+.043-.044*sit,-.15-.16*sit-.09*hello+.062*move*Math.sin(phase)+.64*wool-.18*leaf,
    .093*Math.sin(t*1.25)*(1-move)+.44*sway*(leaf+wool),
    .03*Math.sin(phase)*move+.22*hello+.35*stroke*beat,()=>{g.scale(1.08,1.08,1.08);head(g,p,t,hello,move)});
}
export function drawCat(g,cat,time=0,reduced=false,coat='ginger'){
  const a=cat.play&&playPose(cat.play,reduced),angle=cat.angle||0;
  const x=(cat.x||0)+Math.sin(angle)*(a?.advance||0),z=(cat.z||0)+Math.cos(angle)*(a?.advance||0);
  if(g.inView&&!g.inView(x,z,1.32))return;
  g.contactShadow?.(x,z,.337*kittenSize,.493*kittenSize,angle,.53);
  const p=Object.hasOwn(coats,coat)?coats[coat]:coats.ginger;
  const draw=()=>part(g,x,.031,z,0,angle,0,()=>{
    if(a)playProp(g,a,angle);
    g.scale(kittenSize,kittenSize,kittenSize);
    kitten(g,cat,reduced?0:time,p,reduced,a);
  });
  if(g.illustrated)g.illustrated(draw);
  else draw();
}
