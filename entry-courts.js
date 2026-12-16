// The first view is from the south gate. Rows are [depth, half span] as
// fractions of the floor bounds. A row is always built as a complete pair.
const arrivals={
  ephesus:     {ink:'#72baa4',rows:[[.64,.24]],size:[1.36,1.32],aisle:1.08},
  smyrna:      {ink:'#73adbd',rows:[[.39,.44],[-.39,.44]],size:[1.26,1.75],aisle:1.26},
  pergamum:    {ink:'#dfb28d',rows:[[.33,.42]],size:[1.92,1.52],aisle:1.45},
  thyatira:    {ink:'#c46d89',rows:[[.38,.36],[-.38,.36]],size:[2.04,1.02],aisle:1.20},
  sardis:      {ink:'#d1dac6',rows:[[.36,.50]],size:[1.66,1.50],aisle:1.45},
  philadelphia:{ink:'#ddb970',rows:[[.41,.32],[-.38,.32]],size:[1.32,1.32],aisle:1.02},
  laodicea:    {ink:'#7ec5c1',rows:[[.65,.44]],size:[1.66,2.38],aisle:1.21},
  inner:       {ink:'#9bbce4',rows:[[.35,.31],[-.35,.31]],size:[1.80,.94],aisle:1.04},
  babylon:     {ink:'#dca457',rows:[[.34,.42]],size:[2.30,1.85],aisle:1.45},
  spirit:      {ink:'#aecdee',rows:[[.39,.31],[-.39,.41]],size:[1.72,1.02],aisle:1.28}
};
const sides=[-1,1];

function pillar(g,p,h){
  g.taper(0,.37,0,.51,.37,.22,p.tile,12);
  g.taper(0,h/2+.09,0,.34,.245,h-.76,p.stone,12);
  g.taper(0,h-.19,0,.26,.44,.22,p.tile,12);
  g.box(0,h-.045,0,.93,.12,.93,p.stone);
  for(const y of [.51,h-.30])g.taper(0,y,0,.36,.36,.08,p.metal,12);
}

// Seven bowls hang from one catenary. Only the supports block movement.
function lamps(g,p,span,z,court){
  const height=i=>2.74+.026*i*i;
  const step=span/4;
  for(let i=-4;i<4;i++){
    g.beam(step*i,height(i),z,step*(i+1),height(i+1),z,.035,p.metal);
    if(i===-4)continue;
    const x=step*i,y=height(i)-.39;
    (court.pendantLights??=[]).push({x,y:y+.12,z});
    for(const s of sides)g.beam(x,height(i),z,x+s*.195,y,z,.017,p.metal);
    g.taper(x,y-.07,z,.095,.227,.148,p.metal,10);
    g.taper(x,y+.006,z,.23,.23,.038,'#e3bb72',10);
    g.taper(x,y+.18,z,.13,.015,.34,'#ffae4d',8);
    g.ball(x,y+.10,z+.048,.081,.14,.081,'#fff4bb');
  }
}

function landmark(g,p,church,ink,side,w,d,front){
  g.box(0,.10,0,w,.20,d,p.edge);
  g.box(0,.225,0,w-.07,.095,d-.07,p.stone);
  if(church==='ephesus'){
    pillar(g,p,3.12);
    g.ball(0,3.19,0,.145,.145,.145,p.metal);
  }else if(church==='smyrna'){
    // Mooring posts and a hanging rope frame a boardwalk.
    for(let i=-2;i<=2;i++)g.box(0,.31,i*.317,1.13,.10,.30,i%2?'#856347':'#a1825c');
    for(const s of sides){
      const z=s*.60;
      g.taper(0,.80,z,.16,.137,1.02,'#674939',9);
      for(const y of [.94,1.04,1.14])g.taper(0,y,z,.19,.19,.075,'#c2a274',9);
      g.beam(0,1.07,z,0,.78,0,.048,'#d2b17a');
    }
  }else if(church==='pergamum'){
    // A white stone rests on a stepped plinth above the ascent.
    for(let i=0;i<3;i++)g.box(0,.39+i*.235,-i*.105,1.71-.27*i,.24,1.35-.25*i,i===1?p.tile:p.shade);
    g.taper(0,1.025,-.20,.50,.43,.11,p.metal,8);
    g.ball(0,1.33,-.20,.53,.42,.41,'#f4e7ce');
    g.box(0,1.35,.21,.30,.034,.02,p.metal);
  }else if(church==='thyatira'){
    const dye=front?ink:'#895791';
    for(const s of sides){
      g.box(s*.84,1.27,0,.15,2.04,.18,'#644338');
      g.beam(-.96,1.35+s*.75,0,.96,1.35+s*.75,0,.095,'#916042');
    }
    g.box(0,1.36,0,1.39,1.46,.055,dye);
    for(const x of [-.54,-.39,.39,.54])g.box(x,1.36,0,.053,1.46,.075,p.metal);
    for(let i=-3;i<=3;i++)g.beam(i*.20,.57,0,i*.20,.38,0,.026,p.stone);
  }else if(church==='sardis'){
    g.box(0,1.08,0,1.34,1.63,1.23,p.shade);
    g.box(0,1.92,0,1.57,.20,1.39,p.stone);
    for(const x of [-.57,0,.57])for(const s of sides)g.box(x,2.14,.51*s,.33,.32,.32,p.tile);
    g.box(0,1.16,.63,.56,1.05,.045,ink);
    g.box(0,1.34,.66,.39,.093,.024,p.metal);
  }else if(church==='philadelphia'){
    pillar(g,p,front?2.4:3.16);
    if(!front)g.taper(0,3.44,0,.29,.01,.57,p.metal,6);
  }else if(church==='laodicea'){
    // Two cisterns feed matching warm and cool floor channels.
    const water=side<0?ink:'#d18a6a';
    g.box(0,.315,0,1.38,.12,2.13,water);
    for(const s of sides){
      g.box(.72*s,.37,0,.15,.23,2.27,p.tile);
      g.box(0,.37,1.06*s,1.30,.23,.15,p.tile);
    }
    g.box(0,.79,-.79,.75,1.02,.40,p.shade);
    g.box(0,1.31,-.79,.89,.12,.52,p.stone);
    g.box(0,1.02,-.44,.32,.18,.55,p.metal);
    g.box(0,.66,-.17,.23,.57,.06,p.glow);
  }else if(church==='inner'){
    g.box(0,1.25,0,1.54,2,.23,p.metal);
    for(const s of sides){
      g.box(0,1.25,s*.12,1.36,1.78,.036,ink);
      g.beam(-side*.51,.72,s*.15,side*.51,1.85,s*.15,.048,p.glow);
    }
  }else if(church==='babylon'){
    for(let i=0;i<4;i++){
      const y=.53+i*.49,width=2.08-i*.40,depth=1.60-i*.28;
      g.box(0,y,0,width,.50,depth,p.shade);
      g.box(0,y+.21,0,width+.10,.105,depth+.10,ink);
      for(const s of sides)g.box(s*width*.21,y-.02,depth/2,.15,.29,.028,p.accent);
    }
  }else if(church==='spirit'){
    for(let i=-1;i<=1;i++){
      const h=i?1.15:front?1.86:2.4,x=i*.53;
      g.taper(x,.27+h/2,0,.26,.105,h,p.shade,6);
      g.taper(x,h+.46,0,.02,.213,.33,p.metal,5);
      g.taper(x,h+.92,0,.213,.008,.59,p.glow,5);
    }
  }
}

// Thin inlays sit below the directional steps drawn at active doors.
function stroke(g,x,z,u,v,color,width=.08,y=.029){
  g.push();g.translate((x+u)/2,y,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
  g.box(0,0,0,width,.009,Math.hypot(u-x,v-z),color);g.pop();
}

function procession(g,p,church,ink,w,length){
  const n=Math.ceil((length-1.1)/(church==='smyrna'?.39:.95)),step=(length-1.1)/n;
  for(const s of sides){
    for(let i=0;i<n;i++){
      const z=s*(1.1+(i+.5)*step);
      let color=i%2?p.shade:p.tile;
      if(church==='smyrna')color=i%2?'#86694e':'#997b5f';
      if(church==='thyatira'||church==='babylon')color=p.accent;
      g.box(0,.013,z,2*w,.013,step-.027,color);
      for(const hand of sides){
        const x=w*hand;
        if(church==='thyatira')stroke(g,x,z-step/2,-x,z+step/2,hand<0?ink:p.metal,.128,hand<0?.027:.038);
        if(church==='pergamum')stroke(g,x,z+.24,0,z-.24,ink,.12);
        if(church==='sardis')g.box(x,.026,z,.42,.012,step*.46,p.stone);
        if(church==='babylon')g.box(x*.70,.027,z,.48,.013,.12,p.metal);
        if(church==='spirit')g.taper(x*.61,.028,z,.11,.11,.016,ink,4);
      }
    }
    const rim=church==='laodicea'&&s===1?'#d18a6a':ink;
    g.box(s*w,.021,0,.105,.017,2*length,p.metal);
    g.box(s*(w-.15),.027,0,church==='laodicea'?.39:.13,.015,2*length,rim);
    if(church==='inner')g.box(s*w/2,.025,0,w-.48,.01,2*length,s<0?p.edge:ink);
  }
  // The promise at the crossing is a flat mosaic, never a solid obstacle.
  const edges={ephesus:16,smyrna:10,pergamum:4,thyatira:8,sardis:8,philadelphia:12,laodicea:20,inner:4,babylon:8,spirit:12}[church];
  g.taper(0,.042,0,1.85,1.85,.011,p.metal,edges);
  g.taper(0,.051,0,1.72,1.72,.011,p.edge,edges);
  const mark=(x,z,u,v,width=.12,color=ink)=>stroke(g,x,z,u,v,color,width,.064);
  if(church==='ephesus'){
    for(let i=-3;i<=3;i++){
      const a=i*.48;
      mark(0,.72,1.42*Math.sin(a),.45-1.86*Math.cos(a),.078,p.metal);
      g.taper(1.28*Math.sin(a),.072,.40-1.70*Math.cos(a),.146,.146,.02,p.glow,8);
    }
  }else if(church==='smyrna'){
    for(const s of sides){
      mark(0,-.95,s*.49,-.12,.17,p.metal);mark(s*.49,-.12,s*1.15,-.65,.17,p.metal);
      mark(s*1.15,-.65,s*.88,.65,.17,p.metal);
    }
    mark(-.92,.65,.92,.65,.20,p.metal);
  }else if(church==='sardis'){
    for(const s of sides){
      g.box(s*.56,.065,0,1,.016,1.48,ink);
      for(const z of [-.37,-.06,.25])g.box(s*.56,.079,z,.66,.011,.069,p.shade);
    }
  }else if(church==='philadelphia'){
    g.taper(0,.065,-.60,.52,.52,.014,p.metal,12);
    g.taper(0,.076,-.60,.30,.30,.013,p.edge,12);
    mark(0,-.16,0,1.21,.21,p.metal);
    for(const z of [.65,1.08])mark(0,z,.46,z,.17,p.metal);
  }else if(church==='laodicea'){
    for(const s of sides){
      const color=s<0?ink:'#d18a6a';
      mark(s*.87,-.96,s*.87,0,.28,color);mark(s*.87,0,0,.75,.28,color);
    }
    g.taper(0,.071,.75,.38,.38,.025,p.stone,16);
  }else{
    const rays=church==='thyatira'?8:church==='spirit'?12:4;
    for(let i=0;i<rays;i++){
      const a=i*2*Math.PI/rays,r=i%2?1:1.45;
      mark(0,0,r*Math.sin(a),r*Math.cos(a),i%2?.11:.19,i%2?ink:p.metal);
    }
    g.taper(0,.078,0,.41,.41,.023,church==='pergamum'?'#f4e7ce':ink,edges);
  }
}

export function buildEntryCourt(g,p,court,church,{canWalk,rect}){
  const {halfX,halfZ}=court;
  const {ink,rows,size:[w,d],aisle}=arrivals[church];
  court.inlayRadius=1.85;
  procession(g,p,church,ink,aisle,halfZ-1.25);
  for(const [depth,span] of rows){
    const z=depth*halfZ;
    const target=Math.max(2.7,span*halfX);
    // Tighten the whole gateway together on narrow wings. Keep both axes open.
    const x=[target,(target+2.6)/2,2.6].find(u=>sides.every(s=>
      court.fits(s*u,z,w+.75,d+.75)&&canWalk(s*u,z,Math.hypot(w,d)/2)));
    if(!x)continue;
    g.markCombatOccluder?.(true);
    for(const side of sides){
      g.push();g.translate(side*x,0,z);
      landmark(g,p,church,ink,side,w,d,z>0);
      g.pop();
      rect(side*x,z,w,d);
    }
    if(church==='ephesus')lamps(g,p,x,z,court);
    g.markCombatOccluder?.(false);
  }
}
