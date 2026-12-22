// The far walls of a court: panelled stone, painted frieze, banners and fire.
// Only what stands behind everyone is raised, so no fighter is ever hidden,
// and nothing here touches the collision that the fights are balanced on.
const away=[-.5017,-.8650]; // from the camera across the ground
const styles={
  ephesus:{top:'cap',mark:'flame'},smyrna:{top:'ball',mark:'wave'},pergamum:{top:'spike',mark:'blade'},
  thyatira:{top:'ball',mark:'weave'},sardis:{top:'merlon',mark:'key'},philadelphia:{top:'cap',mark:'key'},
  laodicea:{top:'ball',mark:'wave'},inner:{top:'spike',mark:'blade'},babylon:{top:'merlon',mark:'weave'},spirit:{top:'spike',mark:'star'}
};
// Beyond the wall there must be nothing to hide: no floor within its shadow.
export function mayRise(court,x,z,u,v,h=1.4){
  for(let i=0;i<=4;i++)for(let far=.35;far<=h*1.25+.45;far+=.3)
    if(court.contains(x+(u-x)*i/4+away[0]*far,z+(v-z)*i/4+away[1]*far))return false;
  return true;
}
export function panelWall(g,length,h,p,course){
  g.box(-.02,h*.5,0,.32,h,length+.026,p.shade);
  g.box(.10,.09,0,.20,.18,length+.02,p.edge);g.box(.13,.195,0,.13,.035,length,p.tile);
  const n=Math.max(1,Math.round(length/course)),w=length/n;
  for(let i=0;i<n;i++){
    const o=(i+.5)*w-length/2;
    if(w>.42){
      g.box(.142,h*.445,o,.022,h*.45,w*.80,p.tile);g.box(.150,h*.445,o,.022,h*.45-.07,w*.80-.08,p.edge);
      g.box(.158,h*.445,o,.020,h*.45-.20,w*.80-.24,p.shade);
    }
    g.box(-.192,h*.47,o,.066,h*.49,w*.91,p.tile);
  }
  g.box(.147,h*.785,0,.020,.135,length+.01,p.accent);
  for(const y of [h*.785-.082,h*.785+.082])g.box(.152,y,0,.024,.026,length+.012,p.metal);
  g.box(.02,h+.012,0,.46,.075,length+.05,p.stone);g.box(-.01,h+.078,0,.36,.055,length+.04,p.tile);
}
function crown(g,h,p,top){
  if(top==='spike'){g.taper(0,h+.30,0,.115,.012,.36,p.metal,6);g.ball(0,h+.13,0,.10,.07,.10,p.stone)}
  else if(top==='ball'){g.taper(0,h+.115,0,.10,.07,.07,p.metal,10);g.ball(0,h+.24,0,.125,.125,.125,p.stone)}
  else if(top==='merlon'){g.box(0,h+.20,0,.42,.26,.40,p.tile);g.box(0,h+.35,0,.48,.05,.46,p.stone)}
  else{g.taper(0,h+.16,0,.25,.09,.16,p.stone,4);g.ball(0,h+.27,0,.06,.06,.06,p.metal)}
}
function pilaster(g,h,p,top){
  g.box(.02,.13,0,.56,.26,.54,p.edge);g.box(.02,.285,0,.52,.06,.50,p.stone);
  g.box(.01,h*.5+.1,0,.42,h-.2,.40,p.tile);g.box(.226,h*.5+.08,0,.016,h-.62,.16,p.shade);
  g.box(.02,h-.03,0,.50,.05,.48,p.metal);g.box(.02,h+.05,0,.56,.11,.54,p.stone);
  crown(g,h+.03,p,top);
}
function sconce(g,h,p){
  const y=h*.74;
  g.box(.25,y-.10,0,.05,.34,.15,'#4a4038');g.beam(.26,y-.18,0,.47,y-.04,0,.026,'#6b5638');
  g.taper(.50,y,0,.085,.165,.12,'#5b4a3a',10);g.taper(.50,y+.065,0,.172,.172,.022,p.metal,12);
}
function banner(g,h,p,mark,wide){
  const w=Math.min(.86,wide*.5),y=h*.70,low=.30,x=.185;
  g.beam(x,y+.03,-w/2-.10,x,y+.03,w/2+.10,.022,p.metal);
  g.box(x,(y+low+.12)/2,0,.016,y-low-.12,w,p.accent);
  g.tri([[x+.008,low+.12,w/2],[x+.008,low+.12,-w/2],[x+.008,low-.06,0]],p.accent);
  for(const s of [-1,1])g.box(x+.010,(y+low+.14)/2,s*(w/2-.045),.010,y-low-.16,.026,p.metal);
  const c=(y+low)/2+.07,r=.13,f=x+.014,tone=p.glow;
  const face=(...q)=>{g.tri(q.map(([a,b])=>[f,c+b*r,-a*r]),tone)};
  if(mark==='flame'){face([-.6,-.8],[.6,-.8],[0,1.3])}
  else if(mark==='wave')for(const b of [-.55,.25]){face([-1,b],[0,b],[-.5,b+.7]);face([0,b],[1,b],[.5,b+.7])}
  else if(mark==='blade'){face([-.22,-1],[.22,-1],[0,1.3]);face([-.7,-.35],[.7,-.35],[0,-.05])}
  else if(mark==='weave'){face([-.9,0],[0,-.9],[0,.9]);face([.9,0],[0,.9],[0,-.9])}
  else if(mark==='star'){face([-.28,-.28],[.28,-.28],[0,1.3]);face([.28,.28],[-.28,.28],[0,-1.3]);face([.28,-.28],[.28,.28],[1.1,0]);face([-.28,.28],[-.28,-.28],[-1.1,0])}
  else{face([-.5,.2],[.5,.2],[0,1]);face([-.13,.3],[-.13,-1],[.13,-1]);face([-.13,.3],[.13,-1],[.13,.3])}
}
// Walk along the joined runs, setting a pier every few paces. Fire and cloth
// take turns between them, keeping clear of the braziers at the doors.
export function dressWalls(g,runs,p,church,h,lamps){
  const style=styles[church]||styles.ephesus,piers=[],flames=[];
  const chains=[];
  for(const run of runs){
    const last=chains.at(-1)?.at(-1);
    if(last&&Math.hypot(last.u-run.x,last.v-run.z)<.02)chains.at(-1).push(run);else chains.push([run]);
  }
  for(const chain of chains){
    const total=chain.reduce((n,r)=>n+Math.hypot(r.u-r.x,r.v-r.z),0);
    if(total<1.1)continue;
    const bays=Math.max(1,Math.round(total/2.9)),step=total/bays;
    const at=d=>{
      for(const r of chain){const l=Math.hypot(r.u-r.x,r.v-r.z);if(d<=l+.001||r===chain.at(-1)){const k=Math.min(1,d/l);return {x:r.x+(r.u-r.x)*k,z:r.z+(r.v-r.z)*k,turn:Math.atan2(r.u-r.x,r.v-r.z),length:l,off:Math.min(d,l-d)}}d-=l}
    };
    for(let i=0;i<=bays;i++)piers.push({...at(i*step),i,bays});
    for(let i=0;i<bays;i++){
      const mid=at((i+.5)*step);
      if(mid.length<1.15||mid.off<.42)continue;
      g.push();g.translate(mid.x,0,mid.z);g.rotateY(mid.turn);banner(g,h,p,style.mark,Math.min(step,mid.length));g.pop();
    }
  }
  for(const q of piers){
    g.push();g.translate(q.x,0,q.z);g.rotateY(q.turn);pilaster(g,h,p,style.top);
    const x=q.x+.52*Math.cos(q.turn),z=q.z-.52*Math.sin(q.turn);
    const clear=q.i>0&&q.i<q.bays&&lamps.every(l=>Math.hypot(l.x-x,l.z-z)>3.4)&&flames.every(l=>Math.hypot(l.x-x,l.z-z)>4.6);
    if(clear){sconce(g,h,p);flames.push({x,z,y:h*.74+.16,radius:6.6,torch:true})}
    g.pop();
  }
  return flames;
}
// The shader carries eight lights. Torches fill what the braziers leave, the
// loneliest corner first; the others keep their flame without casting light.
export function kindle(lights,torches,limit=7){
  const lit=[...lights],rest=[...torches];
  for(const t of torches)Object.defineProperty(t,'extinguished',{get:()=>lights.some(l=>l.extinguished)});
  const lone=t=>lit.reduce((n,l)=>Math.min(n,Math.hypot(l.x-t.x,l.z-t.z)),99);
  while(lit.length<limit&&rest.length){
    let best=0;rest.forEach((t,i)=>{if(lone(t)>lone(rest[best]))best=i});
    lit.push(rest.splice(best,1)[0]);
  }
  return lit;
}
// The air over the lower town. It stays dim and close to each church's own
// colour; the open sky belongs to the ladder.
const air=(deep,mist,light,cloud=.62,shine=.42,stars=-.55)=>({deep,mist,light,cloud,shine,stars});
export const courtSkies={
  neutral:air([.022,.034,.052],[.10,.14,.19],[.86,.80,.62]),
  ephesus:air([.016,.036,.058],[.09,.16,.21],[1,.80,.52]),
  smyrna:air([.012,.044,.060],[.07,.20,.25],[.62,.94,1],.70,.40,-.35),
  pergamum:air([.050,.022,.034],[.25,.12,.13],[1,.58,.40],.66,.46),
  thyatira:air([.045,.018,.050],[.22,.11,.24],[1,.60,.84],.60,.40),
  sardis:air([.020,.038,.026],[.12,.19,.14],[.86,1,.66],.70,.34,-.30),
  philadelphia:air([.050,.036,.028],[.27,.20,.14],[1,.80,.48],.62,.52),
  laodicea:air([.014,.040,.046],[.09,.18,.19],[.74,1,.94],.66,.36,-.30),
  inner:air([.014,.020,.052],[.08,.11,.24],[.62,.76,1],.56,.34,.45),
  babylon:air([.070,.018,.018],[.32,.11,.08],[1,.44,.24],.74,.56),
  spirit:air([.018,.028,.075],[.13,.19,.36],[.70,.88,1],.64,.50,.75)
};
export const wrathSkies=[null,air([.075,.010,.014],[.30,.06,.05],[1,.36,.22],.80,.56,0),air([.030,.010,.062],[.17,.07,.30],[.76,.48,1],.80,.50,0)];
