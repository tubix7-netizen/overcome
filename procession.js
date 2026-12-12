// A row is one indivisible unit. Never slide the missing half of an arcade
// into another aisle. The authored positions leave both gate axes open.
const signs=[-1,1];
export function dressProcession(g,court,p,{pillar,waterHole,wall,canWalk}){
  const {halfX:X,halfZ:Z,plan:{shape,motif},landmarks=[]}=court;
  const clear=(x,z,w,d)=>court.fits(x,z,w+1.5,d+1.5)&&
    landmarks.every(a=>Math.abs(a.x-x)>(w+a.w)/2+1.65||Math.abs(a.z-z)>(d+a.d)/2+1.65);
  function row(x,z,height){
    if(!signs.every(s=>clear(x*s,z,1.2,1.2)&&canWalk(x*s,z,1.05)))return;
    g.markCombatOccluder?.(true);
    for(const side of signs){
      pillar(x*side,z,height);
      g.box(x*side,.037,z,1.39,.065,1.39,p.metal);
      g.box(x*side,.072,z,1.25,.022,1.25,p.edge);
    }
    g.markCombatOccluder?.(false);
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
  }else if(motif==='relic'&&shape!=='crossing'){
    row(Math.min(4.25,X*.36),Z*.33,1.72);
  }
}

const finishes={
  ephesus:['#3a7070','#d6b777',7],smyrna:['#346782','#93bec1',8],
  pergamum:['#7e4246','#d3a579',4],thyatira:['#843e59','#d59c76',8],
  sardis:['#385e52','#c3c095',4],philadelphia:['#544468','#dfbb73',6],
  laodicea:['#466876','#d0b2a7',12],inner:['#374c75','#b6c5e4',4],
  babylon:['#713549','#d9a65e',8],spirit:['#3b5193','#b1d2ff',12]
};

// Low stone or woven runners lead through the clear parts of the actual
// room. Each interval is checked across its full width before it is drawn.
export function paveProcession(g,court,p,church,canWalk){
  const {halfX:X,halfZ:Z,plan:{shape,motif},kind}=court;
  const [ground,trim,count]=finishes[church];
  const horizontal=['gallery','wings','spindle','bow','cleft'].includes(shape);
  const radial=['forum','theatre','diamond','hexagon','star'].includes(shape);
  const cross=['crossing','fortress','crown','hammer','steps'].includes(shape);
  const radius=(kind==='mid'?1.72:kind==='elite'?1.61:radial?1.68:1.33);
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
  // The number of rays and contrasting stone are district signatures.
  // A second band denotes an elite. Mid bosses get the full outer wreath.
  const sides=shape==='diamond'||shape==='spindle'?4:radial?32:cross?8:12;
  g.taper(0,.034,0,radius,radius,.016,p.edge,sides);
  for(const [i,[r,color]] of [[.96,trim],[.90,ground],[.68,p.shade],[.64,p.floor]].entries())
    g.taper(0,.044+i*.008,0,r*radius,r*radius,.009,color,sides);
  for(let i=0;i<count;i++){
    g.push();g.rotateY(i*Math.PI*2/count);
    const r=radius;
    g.tri([[0,.076,r*.59],[r*.099,.076,r*.29],[0,.076,r*.12]],trim);
    g.tri([[0,.076,r*.59],[0,.076,r*.12],[-r*.099,.076,r*.29]],p.metal);
    g.box(0,.064,r*.788,.105,.009,.105,p.stone);
    g.pop();
  }
  g.taper(0,.077,0,.17,.17,.009,trim,8);
  if(kind!=='normal'){
    const n=kind==='mid'?24:12;
    for(let i=0;i<n;i++){
      g.push();g.rotateY(i*Math.PI*2/n);
      g.box(0,.045,radius+.24,.19,.014,i%3?.18:.43,trim);g.pop();
    }
  }
}
