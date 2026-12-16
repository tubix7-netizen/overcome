// A row is one indivisible unit. Never slide the missing half of an arcade
// into another aisle. The authored positions leave both gate axes open.
const signs=[-1,1];
export function dressProcession(g,court,p,{pillar,waterHole,wall,canWalk}){
  const {halfX:X,halfZ:Z,plan:{shape,motif,church},landmarks=[]}=court;
  const channel=['smyrna','laodicea','spirit'].includes(church);
  const clear=(x,z,w,d)=>court.fits(x,z,w+1.5,d+1.5)&&
    landmarks.every(a=>Math.abs(a.x-x)>(w+a.w)/2+1.65||Math.abs(a.z-z)>(d+a.d)/2+1.65);
  function row(x,z,height){
    if(!signs.every(s=>clear(x*s,z,1.2,1.2)&&canWalk(x*s,z,1.05)))return;
    g.markCombatOccluder?.(true);
    for(const side of signs){
      pillar(x*side,z,height);
      (court.columns??=[]).push({x:x*side,z,height});
      g.box(x*side,.037,z,1.39,.065,1.39,p.metal);
      g.box(x*side,.072,z,1.25,.022,1.25,p.edge);
    }
    g.markCombatOccluder?.(false);
  }
  // A repeated court can have a narrow waist, a stepped pier or an offset
  // landing. Try the whole pair at each bay, then turn it by a quarter
  // turn before reducing the span. No gate, landmark or tile is moved.
  function alternateLanes(width,opposed){
    const fore=['lock','causeway','lobes','relay','terraces'].includes(shape);
    const tall=X<Z*.86,depthOrder=fore?[.71,.56,.41,.34]:[.45,.56,.34,.67];
    const length=court.kind==='mid'?5.26:court.kind==='elite'?4.64:4.02;
    const banks=opposed?[-1,1]:[1,-1];
    // 'turn' landmarks are a diagonally opposed pair. Prefer the other
    // diagonal for the channels. Both sit outside the central approach.
    for(const span of [length,length*.78,2.56])for(const along of [tall,!tall]){
      const w=along?width:span,d=along?span:width;
      for(const sign of banks)for(const b of depthOrder)for(const a of [.39,.51,.32,.63,.26]){
        const x=a*X,z=sign*b*Z;
        if(x<w/2+2.02||Math.abs(z)<d/2+2.02)continue;
        // Braziers sit 1.5 units inside the gate and 1.84 off axis.
        // Leave clearance at each end as well as along both edges.
        if((x-w/2<3.38&&Math.abs(z)+d/2>Z-3.15)||
           (Math.abs(z)-d/2<3.38&&x+w/2>X-3.15))continue;
        const leftZ=z,rightZ=opposed?-z:z;
        const fits=(x,z)=>clear(x,z,w,d)&&court.fits(x,z,w+3.4,d+3.4);
        if(fits(-x,leftZ)&&fits(x,rightZ))return [
          {x:-x,z:leftZ,w,d},{x,z:rightZ,w,d}
        ];
      }
    }
    return null;
  }
  // Make a fork around a pair of low structures. Unlike the high landmark
  // pair, these are seen over the shoulder in combat. Allow a continuous
  // outside bypass and leave the four approaches to the centre unobstructed.
  function sideAisles(){
    const longitudinal=X<Z*.91||shape==='crossing'||shape==='fortress';
    const opposed=motif==='turn';
    const length=court.kind==='mid'?4.45:court.kind==='elite'?3.9:3.35;
    const width=channel?1.62:.76;
    if(court.plan.edition)return alternateLanes(width,opposed);
    const w=longitudinal?width:length,d=longitudinal?length:width;
    const candidates=opposed?[[.43,.41],[.53,.4],[.35,.55]]:
      motif==='flank'||motif==='sentinel'?[[.35,-.55],[.37,.52],[.53,-.53]]:
      [[.43,.44],[.33,.56],[.52,.4]];
    for(const [a,b] of [...candidates,[.42,.37],[.49,.5]]){
      const sites=signs.map(side=>({x:side*a*X,z:b*Z*(opposed?-side:1),w,d}));
      if(!sites.every(({x,z})=>Math.abs(x)>w/2+2.02&&Math.abs(z)>d/2+2.02&&
          clear(x,z,w,d)&&court.fits(x,z,w+3.4,d+3.4)&&
          canWalk(x,z,Math.hypot(w,d)/2+1.47)))continue;
      return sites;
    }
  }
  function furnishLanes(sites){
    if(!sites)return;
    const {w,d}=sites[0],longitudinal=d>w;
    const length=Math.max(w,d),width=Math.min(w,d);
    court.aisles=sites;
    for(const {x,z} of sites){
      if(channel){
        const warm=church==='laodicea'&&x>0;
        waterHole(x,z,w,d,warm?{bed:'#573744',surface:'#996856',foam:'#f4cd98',warm}:
          {bed:'#152e41',surface:'#377781',foam:'#a2d5d3'});
      }else wall(x,z,w,d,church==='sardis'?.76:.51);
      g.push();g.translate(x,0,z);
      if(longitudinal)g.rotateY(Math.PI/2);
      for(const side of signs){
        // A transverse grille at each end of a channel, or masonry caps
        // at the ends of a bench. Everything stays inside its footprint.
        const u=side*(length/2-.22);
        if(channel){
          for(const f of [-1,0,1])g.box(u+f*.13,.03,0,.052,.074,width,p.metal);
          g.box(0,.042,side*width/2,length,.073,.134,p.stone);
        }else{
          const h=church==='sardis'?.96:.71;
          g.box(u,h,0,.34,.17,width,p.stone);
          g.box(u,h+.092,0,.26,.043,width*.73,p.metal);
          g.box(0,h-.015,side*(width/2-.07),length-.83,.043,.08,p.accent);
        }
      }
      g.pop();
    }
  }
  if(motif==='quiet'){
    if(shape==='gallery'){
      // Long cross-axis sight line with two continuous side aisles.
      for(const end of signs)for(const x of [.25,.53,.8])row(X*x,end*Z*.49,2.04);
    }else if(shape==='nave'){
      for(const end of signs)for(const z of [.23,.49,.75])row(X*.53,end*Z*z,2.27);
    }else if(['bridge','canal','bow'].includes(shape)){
      // Four cut-through pools form two landings and a real central bridge.
      for(const s of signs){
        const z=s*Z*(shape==='bow'?.76:shape==='canal'?.68:.69);
        const w=shape==='bow'?2.1:2.45,d=shape==='bow'?1.35:shape==='canal'?1.24:2.38;
        const x=shape==='bow'?X*.35:X*.393;
        if(signs.every(a=>court.fits(a*x,z,w+.92,d+.92)))
          for(const a of signs)waterHole(a*x,z,w,d,{bed:'#142f3b',surface:'#397c86',foam:'#9ad2c8'});
      }
    }else if(shape==='hexagon'||shape==='diamond'){
      for(const s of signs)for(const t of signs)waterHole(s*3.64,t*3.13,2.55,2.04);
    }else{
      for(const s of signs)for(const t of signs)wall(s*(shape==='hammer'?2.68:3.92),t*3.26,shape==='hammer'?.72:3.5,shape==='hammer'?3.6:.72,.82);
    }
  }else if(shape==='nave'){
    for(const z of [.23,.49,.75])row(X*.53,Z*z,2.03);
    if(motif==='relic')for(const z of [-.23,-.66])row(X*.53,Z*z,2.03);
  }else if(shape==='gallery'){
    for(const s of signs)row(X*.79,s*Z*.52,1.78);
  }else if(motif==='choir'&&shape==='theatre'){
    row(X*.23,Z*.33,1.4);
  }else if(!court.plan.edition&&motif==='relic'&&shape!=='crossing'){
    row(Math.min(4.25,X*.36),Z*.33,1.72);
  }
  if(motif!=='quiet'&&shape!=='nave')furnishLanes(sideAisles());
  if(court.plan.edition&&!court.aisles&&motif==='relic')row(Math.min(4.25,X*.36),Z*.33,1.72);
}

const finishes={
  ephesus:['#3a7070','#d6b777',7],smyrna:['#346782','#93bec1',8],
  pergamum:['#7e4246','#d3a579',4],thyatira:['#843e59','#d59c76',8],
  sardis:['#385e52','#c3c095',4],philadelphia:['#544468','#dfbb73',6],
  laodicea:['#466876','#d0b2a7',12],inner:['#374c75','#b6c5e4',4],
  babylon:['#713549','#d9a65e',8],spirit:['#3b5193','#b1d2ff',12]
};

// A flush mosaic identifies the district even at combat-camera scale.
// All lines are laid in the radius of the innermost disk. The important
// silhouettes stay broad and dark-grounded so warning circles read over them.
function mosaic(g,church,radius,metal,light,ground){
  g.push();g.scale(radius,1,radius);
  const line=(x,z,u,v,w=.073,c=light,y=.077)=>{
    g.push();g.translate((x+u)/2,y,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
    g.box(0,0,0,w,.005,Math.hypot(u-x,v-z)+.012,c);g.pop();
  };
  const path=(points,w,c,y)=>{
    for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],w,c,y);
  };
  const eye=(x,z,r,n=16)=>{
    g.taper(x,.077,z,r,r,.007,light,n);
    g.taper(x,.082,z,r*.54,r*.54,.005,ground,n);
  };
  if(church==='smyrna'){
    eye(0,-.31,.13);line(0,-.2,0,.395,.086);
    line(-.23,-.106,.23,-.106,.067,metal);
    for(const s of signs){
      path([[0,.4],[s*.26,.26],[s*.34,.085]]);
      g.tri([[s*.39,.081,0],[s*.19,.081,.135],[s*.4,.081,.18]],light);
    }
  }else if(church==='pergamum'){
    g.taper(0,.077,0,.43,.43,.005,metal,4);
    g.taper(0,.081,0,.36,.36,.005,'#f4e3bf',4);
    path([[-.15,0],[0,.105],[.15,-.085]],.055,ground,.086);
  }else if(church==='thyatira'){
    for(const s of signs)for(const x of [-.19,0,.19])
      line(x-s*.158,-.32,x+s*.158,.32,.058,s<0?metal:light,s<0?.076:.081);
    for(const s of signs)line(-.25,s*.327,.25,s*.327,.045);
  }else if(church==='sardis'){
    // Watchtower on the battlements.
    for(const s of signs){
      line(s*.12,-.06,s*.21,.27,.099);
      line(s*.22,-.21,s*.22,-.04,.095,metal);
    }
    line(0,-.21,0,-.04,.095,metal);
    line(-.26,-.05,.26,-.05,.078);
    line(-.29,.29,.29,.29,.078,metal);
  }else if(church==='philadelphia'){
    g.rotateY(.72);
    eye(0,-.23,.19,8);line(0,-.06,0,.39,.099);
    line(0,.18,.19,.18);line(0,.35,.19,.35);
  }else if(church==='laodicea'){
    for(const s of signs){
      const points=[];
      for(let i=0;i<=8;i++)points.push([i*.098-.392,.11*s+.073*Math.sin(i*Math.PI/4)]);
      path(points,.09,s>0?'#87d1d0':light);
    }
  }else if(church==='inner'){
    for(const s of signs)path([[s*.06,-.37],[s*.35,0],[s*.06,.37],[s*.06,-.37]],.06,s<0?metal:light);
  }else if(church==='babylon'){
    for(let i=0;i<4;i++){
      const w=.32-.058*i,z=.25-.15*i;
      line(-w,z,w,z,.094,i%2?light:metal);
    }
  }else{
    const n=church==='ephesus'?7:8;
    for(let i=0;i<n;i++){
      g.push();g.rotateY(i*Math.PI*2/n);
      const h=church==='spirit'&&i%2?.37:.55;
      g.tri([[0,.078,h],[.085,.078,.24],[0,.078,.08]],light);
      g.tri([[0,.078,h],[0,.078,.08],[-.085,.078,.24]],metal);
      g.pop();
    }
    g.taper(0,.08,0,.1,.1,.008,light,8);
  }
  g.pop();
}

// Trace the usable ledges with a broken course of stone. Clip each
// section to the bank, including both ends near a square return. Even on
// a narrow quay the trim cannot stick out above a channel or an abyss.
function bankCourse(g,court,canWalk,p,ground,trim){
  const tier=court.kind==='normal'?0:court.kind==='elite'?1:2;
  const width=tier===2?.38:.28;
  for(const {x,z,u,v} of court.edges){
    const dx=u-x,dz=v-z,length=Math.hypot(dx,dz);
    if(length<1.92)continue;
    const tx=dx/length,tz=dz/length;
    const px=x+tz*.84,pz=z-tx*.84;
    const n=Math.floor((length-.72)/1.12),span=(length-.72)/n;
    g.push();g.translate(px,0,pz);g.rotateY(Math.atan2(dx,dz));
    for(let i=0;i<n;i++){
      const at=.36+(i+.5)*span;
      const clear=t=>canWalk(px+tx*t,pz+tz*t,width*.63)&&
        (Math.abs(px+tx*t)>2.06&&Math.abs(pz+tz*t)>2.06);
      if(!clear(at)||!clear(at-span/2)||!clear(at+span/2))continue;
      g.box(0,.007,at,width,.013,span-.044,i%2?p.shade:ground);
      g.box(-width*.43,.017,at,.052,.009,span-.037,tier?trim:p.tile);
      if(tier&&i%2===0){
        g.box(.031,.017,at,.129,.009,.159,p.metal);
        if(tier===2)for(const s of signs)g.box(.031,.017,at+s*.22,.06,.009,.086,trim);
      }
    }
    g.pop();
  }
}

// Low stone or woven runners lead through the clear parts of the actual
// room. Each interval is checked across its full width before it is drawn.
export function paveProcession(g,court,p,church,canWalk){
  const {halfX:X,halfZ:Z,plan:{shape,motif},kind}=court;
  const [ground,trim,count]=finishes[church];
  bankCourse(g,court,canWalk,p,ground,trim);
  const horizontal=['gallery','wings','spindle','bow','cleft','span','courtyard','fins'].includes(shape);
  const radial=['forum','theatre','diamond','hexagon','star','lantern','lobes','fish','fan'].includes(shape);
  const cross=['crossing','fortress','crown','hammer','steps','terraces','bastion','relay'].includes(shape);
  const radius=kind==='mid'?1.72:kind==='elite'?1.61:radial?1.68:1.33;
  function track(x,z,u,v,width){
    const length=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z);
    const n=Math.ceil(length/1.22),span=length/n;
    g.push();g.translate(x,0,z);g.rotateY(a);
    for(let i=0;i<n;i++){
      if(![.1,.5,.9].every(t=>canWalk(x+(i+t)*(u-x)/n,z+(i+t)*(v-z)/n,width+.015)))continue;
      const at=(i+.5)*span;
      g.box(0,.008,at,width*2,.014,span-.022,i%2?p.floor:p.shade);
      for(const s of signs){
        g.box(s*width,.019,at,.105,.019,span,ground);
        g.box(s*(width-.125),.023,at,.048,.012,span-.025,trim);
        if(i%2===0)g.box(s*(width-.23),.021,at,.125,.012,.125,p.metal);
      }
    }
    g.pop();
  }
  if(radial){
    const x=X*.48,z=Z*.48;
    for(const s of signs)for(const t of signs)track(s*x,0,0,t*z,.38);
  }else if(motif==='turn'){
    for(const s of signs){
      track(0,0,s*2.15,-s*Z*.32,.57);
      track(s*2.15,-s*Z*.32,0,-s*Z*.81,.57);
    }
  }else{
    if(cross||horizontal)track(-X+1.3,0,X-1.3,0,cross?.68:1);
    if(cross||!horizontal)track(0,-Z+1.3,0,Z-1.3,cross?.68:.94);
  }
  // The tesserae count and contrasting stone are district signatures.
  // A second band denotes an elite. Mid bosses get the full outer wreath.
  const sides=shape==='diamond'||shape==='spindle'?4:radial?32:cross?8:12;
  court.inlayRadius=radius;
  g.taper(0,.034,0,radius,radius,.016,p.edge,sides);
  for(const [i,[r,color]] of [[.96,trim],[.90,ground],[.68,p.shade],[.64,p.floor]].entries())
    g.taper(0,.044+i*.008,0,r*radius,r*radius,.009,color,sides);
  for(let i=0;i<count;i++){
    g.push();g.rotateY(i*Math.PI*2/count);
    const r=radius;
    g.box(0,.064,r*.788,.105,.009,.105,p.stone);
    g.pop();
  }
  mosaic(g,church,radius,p.metal,trim,p.floor);
  if(kind!=='normal'){
    const n=kind==='mid'?24:12;
    for(let i=0;i<n;i++){
      g.push();g.rotateY(i*Math.PI*2/n);
      g.box(0,.045,radius+.24,.19,.014,i%3?.18:.43,trim);g.pop();
    }
  }
}
