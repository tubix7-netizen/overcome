const arrivalPlans={
  ephesus: {ink:'#7a9a8d',landmarks:[[-.57,-.40,'seating'],[.58,.25,'gate']],path:[[0,.72],[.18,.40],[.18,.03],[-.10,-.32],[0,-.74]]},
  smyrna: {ink:'#78a8ae',landmarks:[[-.58,-.31,'quay'],[.53,.38,'mooring']],path:[[0,.73],[.23,.40],[.23,-.24],[0,-.71]]},
  pergamum: {ink:'#ac8079',landmarks:[[-.58,.25,'rampart'],[.54,-.34,'rampart']],path:[[0,.74],[-.19,.43],[.18,-.29],[0,-.73]]},
  thyatira: {ink:'#a87382',landmarks:[[.59,.33,'loom'],[-.60,-.35,'loom']],path:[[0,.68],[-.19,.45],[-.19,-.11],[.16,-.40],[0,-.71]]},
  sardis: {ink:'#9baf8a',landmarks:[[-.59,-.27,'rampart'],[.59,.40,'seating']],path:[[0,.73],[.19,.44],[.12,.05],[-.15,-.41],[0,-.73]]},
  philadelphia: {ink:'#b49ab0',landmarks:[[-.53,.41,'gate'],[.53,-.39,'gate']],path:[[0,.72],[.17,.45],[.17,.13],[-.17,-.12],[-.17,-.45],[0,-.73]]},
  laodicea: {ink:'#8fb4ae',landmarks:[[.58,.29,'quay'],[-.58,-.34,'quay']],path:[[0,.71],[-.18,.48],[-.17,.11],[.18,-.25],[0,-.70]]},
  inner: {ink:'#8da3cd',landmarks:[[-.61,.37,'mirror'],[.58,-.30,'mirror']],path:[[0,.72],[-.13,.41],[.19,.18],[-.17,-.17],[.13,-.43],[0,-.70]]},
  babylon: {ink:'#b79068',landmarks:[[.58,.39,'rampart'],[-.59,-.37,'loom']],path:[[0,.74],[.15,.41],[.12,.05],[-.17,-.35],[0,-.71]]},
  spirit: {ink:'#a5c6dd',landmarks:[[-.58,-.28,'mirror'],[.58,.30,'gate']],path:[[0,.75],[.22,.34],[0,.05],[-.21,-.29],[0,-.72]]}
};

function buildLandmark(g,p,type,ink){
  if(type==='seating'){
    for(let i=0;i<4;i++){
      g.box(0,.12+i*.10,-.45+i*.29,1.85-i*.13,.22+i*.20,.28,i%2?p.stone:p.tile);
    }
    return;
  }
  if(type==='quay'||type==='mooring'){
    g.box(0,.14,0,1.86,.27,1.24,p.shade);
    g.box(0,.29,.13,1.61,.047,.82,type==='quay'?ink:'#99826c');
    for(const side of [-1,1]){
      g.box(side*.83,.28,0,.16,.29,1.33,p.stone);
      g.beam(side*.75,.27,-.40,side*.75,.78,-.40,.097,p.edge);
    }
    return;
  }
  g.box(0,.16,0,1.86,.31,1.18,p.edge);
  g.box(0,.336,0,1.78,.095,1.13,p.stone);
  if(type==='gate'||type==='loom'){
    for(const x of [-.77,.77])g.beam(x,.30,0,x,2.36,0,.13,type==='loom'?'#685245':p.stone);
    g.beam(-.86,2.37,0,.86,2.37,0,.15,type==='loom'?'#816750':p.tile);
    if(type==='loom'){
      g.box(0,1.54,.037,1.29,1.20,.046,ink);
      for(const x of [-.47,-.33,.25,.39])g.box(x,1.54,.071,.054,1.13,.029,p.metal);
    }else{
      g.taper(0,2.51,0,.46,.29,.30,p.stone,4);
      g.taper(0,2.80,0,.17,.036,.36,ink,6);
    }
  }else if(type==='mirror'){
    g.box(0,1.40,0,1.29,2.01,.30,p.shade);
    g.box(0,1.55,.17,1.04,1.46,.067,ink);
    g.beam(-.42,.95,.22,.42,2.09,.22,.034,p.stone);
    g.box(0,2.45,0,1.51,.16,.52,p.stone);
  }else{
    for(let i=0;i<3;i++)g.box(0,.59+i*.28,-.055*i,1.60-i*.19,.47,1.04-i*.16,i%2?p.stone:p.tile);
    for(const x of [-.42,.42])g.box(x,1.38,-.10,.37,.28,.69,p.stone);
  }
}

export function buildEntryCourt(g,p,court,church,{canWalk,rect}){
  const {halfX,halfZ,variant}=court;
  const {ink,landmarks,path}=arrivalPlans[church];
  const hand=variant&1?-1:1;
  for(const [fx,fz,type] of landmarks){
    const z=fz*halfZ;
    for(const scale of [1,.84,.69]){
      const x=fx*halfX*hand*scale;
      if(Math.abs(x)<2.66||!court.fits(x,z,2.2,1.72)||!canWalk(x,z,1.18))continue;
      g.push();g.translate(x,0,z);buildLandmark(g,p,type,ink);g.pop();
      rect(x,z,1.86,1.25);
      break;
    }
  }
  const route=path.map(([x,z])=>[x*halfX*hand,z*halfZ]);
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    const count=Math.ceil(len/.39);
    for(let j=0;j<count;j++){
      const at=(j+.5)/count,X=x+dx*at,Z=z+dz*at;
      if(!canWalk(X,Z,.66))continue;
      g.push();g.translate(X,.023,Z);g.rotateY(Math.atan2(dx,dz));
      g.box(0,0,0,1.13,.024,len/count*.98,j%4===0?p.stone:p.tile);
      for(const side of [-1,1])g.box(side*.63,.006,0,.078,.017,len/count*.95,ink);
      g.pop();
    }
  }
}
