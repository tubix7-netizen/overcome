// Seasonal dressing shares the raised beds, bridge rails and canopy posts of
// the village. The paths and service entrances stay open at every stage.
import {villageMarkets} from './village-life.js';

const oak='#68412e', brass='#e7ac50', gold='#ffda7a', green='#276057';
const postX=-4.25,postZ=5.39,postYaw=.07;
const palette=['#cf5844','#e89748','#fcde99','#40978a'];
const plaza=w=>w?.kind==='village'&&w.canal&&!w.interior;

export function mailPoint(world){
  if(!plaza(world))return null;
  // The reader stands in the lane, just in front of the writing table.
  return {x:-3.46,z:6.28,signHeight:2.98};
}

// Keep the legs within the limestone plinth. A loose length of papyrus
// over the front rail makes the table recognizable from down the street.
function letterTable(g){
  const papyrus='#ffebba',cord='#ae3725',ink='#543125';
  g.push();g.translate(postX,0,postZ);g.rotateY(postYaw);
  for(const sign of [-1,1]){
    const x=sign*.54;
    for(const z of [-.19,.19])g.box(x,.686,z,.105,.91,.095,oak);
    g.box(x,.55,0,.118,.079,.52,'#af713e');
    g.box(x,.955,0,.156,.122,.59,'#a76b3e');
  }
  g.box(0,.54,0,1.19,.08,.075,oak);
  g.box(0,.94,.218,1.1,.17,.08,oak);
  g.box(0,1.035,0,1.49,.11,.75,'#a36842');
  g.box(0,1.065,.367,1.49,.04,.036,brass);
  g.box(0,1.10,.009,1.35,.023,.72,green);

  // Cord-bound rolls and a sheet spread out beneath a clay seal.
  for(const [x,y] of [[-.565,1.18],[-.415,1.18],[-.49,1.305]]){
    g.beam(x,y,-.285,x,y,.327,.078,papyrus);
    g.beam(x,y,-.042,x,y,.022,.085,cord);
    g.beam(x,y,.327,x,y,.335,.043,'#ab7545');
  }
  g.box(.03,1.122,.1,.542,.018,.605,papyrus);
  g.box(.03,.914,.394,.542,.42,.021,papyrus);
  for(let i=0;i<4;i++){
    const w=i===3?.26:.39;
    g.box(-.165+w*.5,1.135,-.046+i*.079,w,.01,.023,ink);
  }
  g.beam(-.286,1.17,-.213,.346,1.17,-.213,.062,'#f7d384');
  g.beam(-.286,.708,.395,.346,.708,.395,.057,'#f7d384');
  for(const dx of [-.186,.186])g.box(.03+dx,.913,.409,.027,.38,.012,cord);
  g.ball(.03,.943,.421,.098,.101,.032,cord);
  g.box(.03,.94,.451,.066,.019,.01,gold);

  // Cut reed pens and an ink well set behind the low pottery lamp.
  g.taper(.48,1.195,-.185,.108,.133,.174,'#ac5138');
  g.taper(.48,1.31,-.185,.134,.085,.063,'#e29f5c');
  g.taper(.48,1.345,-.185,.068,.068,.012,'#372a2a');
  for(const side of [-1,1]){
    const x=.48+side*.15,y=1.76+side*.07;
    g.beam(.48,1.33,-.185,x,y,-.215,.021,gold);
    g.beam(x,y,-.215,x+side*.018,y+.047,-.22,.016,ink);
  }
  g.taper(.49,1.165,.143,.106,.167,.104,'#b95d36');
  g.taper(.49,1.24,.143,.167,.079,.053,'#e78747');
  g.taper(.49,1.268,.143,.045,.045,.008,ink);
  g.beam(.486,1.178,.19,.55,1.254,.33,.056,'#cc7340');
  g.pop();
}

// The two pairs hang from the existing rope above the arrival lane.
const lamps=[-2.93,-.53,.53,2.93].map(x=>{
  const u=.5+x/9.6,top=3.99-1.96*u*(1-u);
  return {x,z:5.25,top,y:top-.69};
});

export function setFairLights(world,count){
  if(!plaza(world))return;
  const lights=world.lights.filter(l=>!l.fair);
  if(count>=1)for(const {x,y,z} of lamps){
    if(Math.abs(x)>2)lights.push({x,z,y:y-.12,radius:3.1,fair:true});
  }
  if(count>=2)lights.push({x:11.27,z:8.83,y:.38,radius:2.6,fair:true});
  if(count>=7)lights.push({x:0,z:1.02,y:1.65,radius:4.2,fair:true});
  world.lights=lights;
}

function paperLantern(g,{x,y,z,top}){
  const color=Math.abs(x)>2?'#f3794f':'#ffce68';
  g.beam(x,top,z,x,y+.24,z,.014,oak);
  g.taper(x,y+.235,z,.147,.072,.087,green);
  g.taper(x,y+.11,z,.207,.129,.193,color);
  g.taper(x,y-.079,z,.123,.207,.186,color);
  g.taper(x,y+.017,z,.209,.209,.059,'#fff1a4');
  g.taper(x,y-.186,z,.088,.133,.052,green);
  g.taper(x,y-.261,z,.051,.025,.128,brass,6);
}

function lotus(g,x,y,z,size){
  g.push();g.translate(x,y,z);g.scale(size,size,size);
  for(let i=0;i<8;i++){
    const tip=[0,i%2?.19:.26,.29],base=[0,.013,0],a=[-.119,.054,.16],b=[.119,.054,.16];
    g.tri([base,a,tip],i%2?'#f29576':'#fcc8ab');
    g.tri([base,tip,b],i%2?'#ffc76b':'#ffeab1');
    g.rotateY(Math.PI/4);
  }
  g.taper(0,.15,0,.084,.095,.23,'#ffdb76',6);
  g.taper(0,.322,0,.067,.008,.153,'#fff2bb',6);
  g.pop();
}

function waterLights(g){
  for(const dx of [-.404,.404])for(const dz of [-.404,.404])lotus(g,dx,.323,1.02+dz,.64);
  for(const [x,z,k] of [[11.27,8.83,1.21],[12.6,7.56,.95],[12.98,8.75,.84],[11.56,7.61,.75]])
    lotus(g,x,.203,z,k);
}

// Folded paper blossoms face out and slightly up toward the field camera.
function flower(g,x,y,z,r,color){
  g.push();g.translate(x,y,z);g.rotateX(-.55);g.scale(r,r,r);
  for(let i=0;i<6;i++){
    g.tri([[0,0,0],[.41,.61,.18],[0,1,.34]],color);
    g.tri([[0,0,0],[0,1,.34],[-.41,.61,.18]],color);
    g.rotateZ(Math.PI/3);
  }
  g.tri([[-.33,-.19,.19],[.33,-.19,.19],[0,.39,.19]],gold);
  g.pop();
}

function garland(g,x,y,z,length,arch){
  const n=Math.ceil(length/.21);
  const point=i=>[x+length*(i/n-.5),y+4*arch*i*(n-i)/(n*n),z];
  for(let i=0;i<n;i++){
    const [u,v]=point(i+.5);
    g.beam(...point(i),...point(i+1),.062,green);
    for(const side of [-1,1])g.tri([[u-.136,v,z],[u+.102,v+.191*side,z+.022],[u+.085,v,z+.086]],
      side===1?'#86a657':'#52854c');
    if(i%2===0)flower(g,u,v,z+.097,.192,['#fc967d','#ffcf67','#fff3c4'][i%3]);
  }
}

function marketCrowns(g){
  for(const {x,z,paint} of villageMarkets){
    // Gold-edged ribbons follow the awning slope, ending in a rosette.
    for(const side of [-1,1]){
      g.beam(x+side*1.23,2.79,z-.663,x+side*1.25,2.436,z+1.03,.033,gold);
      g.beam(x+side*.25,2.456,z+1.055,x+side*.25,2.027,z+1.103,.047,green);
      g.tri([[x+side*.235,2.37,z+1.13],[x+side*.414,1.91,z+1.16],[x+side*.164,2.011,z+1.16]],brass);
    }
    flower(g,x,2.39,z+1.115,.372,paint);
    flower(g,x,2.422,z+1.184,.298,'#ffdf8b');
  }
  for(const side of [-1,1])g.beam(6.09+side*1.60,2.45,-8.49,6.09+side*1.60,2.84,-8.49,.054,oak);
  garland(g,6.09,2.84,-8.49,3.20,.64);
}

function plazaArches(g){
  // Arch uprights rise out of the planted beds and tie to the bunting poles.
  for(const [x,z] of [[-4.96,1.37],[4.94,.28]]){
    const end=Math.sign(x)*4.8,span=Math.hypot(end-x,5.25-z);
    g.beam(x,.23,z,x,3.75,z,.064,oak);
    g.taper(x,3.83,z,.117,.009,.228,brass);
    for(const h of [.98,1.045,3.14,3.205])g.taper(x,h,z,.084,.084,.045,brass,6);
    g.push();g.translate((x+end)/2,0,(z+5.25)/2);g.rotateY(Math.atan2(5.25-z,x-end));
    garland(g,0,3.18,0,span,.94);
    for(const sign of [-1,1])g.beam(sign*span*.5,2.66,0,sign*(span*.5-.58),3.546,0,.037,brass);
    g.pop();
  }
}

function bridgeFlags(g,wave,canal,t){
  const {west,east,bridgeZ,bridgeHalf,footbridgeZ,footbridgeHalf}=canal;
  for(const [z,d] of [[footbridgeZ,footbridgeHalf+.01],[bridgeZ,bridgeHalf]]){
    if(wave&&g.inView&&!g.inView((west+east)/2,z,3.4,2.1))continue;
    for(const side of [-1,1]){
      const a=z+side*d;
      const at=u=>[west-.19+u*(east-west+.38),2.92-1.12*u*(1-u),a];
      if(!wave)for(const x of [west-.19,east+.19]){
        g.beam(x,.57,a,x,2.97,a,.044,oak);
        g.taper(x,3.035,a,.091,.013,.217,gold,6);
      }
      for(let i=0;i<7;i++){
        const p=at(i/7),q=at((i+1)/7);
        if(!wave){g.beam(...p,...q,.013,oak);continue}
        const [u,v]=at((i+.5)/7),wind=.082*Math.sin(2.96*t+i*.64+side);
        const tip=[u+wind,v-.43+.24*Math.abs(wind),a+.06+wind];
        g.tri([[p[0]+.038,p[1],a],tip,[q[0]-.038,q[1],a]],palette[(i+3)%4]);
        g.tri([[u-.077,v-.052,a+.017],[u,v-.228,a+.064+wind*.52],[u+.077,v-.052,a+.017]],'#fff2ac');
      }
    }
  }
}

function wreaths(g){
  for(const side of [-1,1]){
    garland(g,1.52*side,3.205,-6.766,3.04,-.39);
    garland(g,6.45+side*1.35,2.75,9.94,1.87,-.31);
  }
}

function starLantern(g){
  g.push();g.translate(0,0,1.02);g.rotateY(.53);
  g.taper(0,.762,0,.316,.16,.114,green);
  g.taper(0,.86,0,.162,.095,.128,brass);
  g.taper(0,1.27,0,.092,.042,.81,oak);
  g.translate(0,1.712,0);g.rotateX(-.46);
  for(let i=0;i<16;i++){
    const angle=Math.PI/8;
    g.rotateZ(angle);
    g.beam(0,.563,0,.563*Math.sin(angle),.563*Math.cos(angle),0,.023,brass);
    const r=i%2?.31:.437;
    g.tri([[0,0,.126],[.099,.174,0],[0,r,0]],'#ffd05e');
    g.tri([[0,0,.126],[0,r,0],[-.099,.174,0]],'#fff3b7');
  }
  g.ball(0,0,.093,.154,.154,.108,'#ffeb96');
  g.pop();
}

export function drawFair(g,world,count){
  if(!plaza(world))return;
  g.markCombatOccluder?.(true);
  letterTable(g);
  if(count>=1)for(const lamp of lamps)paperLantern(g,lamp);
  if(count>=2)waterLights(g);
  if(count>=3)marketCrowns(g);
  if(count>=4)bridgeFlags(g,false,world.canal,0);
  if(count>=5)plazaArches(g);
  if(count>=6)wreaths(g);
  if(count>=7)starLantern(g);
  g.markCombatOccluder?.(false);
}

export function animateFair(g,world,count,time,reduced){
  if(!plaza(world))return;
  const t=reduced?0:time;
  if(!g.inView||g.inView(postX,postZ,1.38,1.88)){
    g.push();g.translate(postX,0,postZ);g.rotateY(postYaw);
    // Tiny flickering wick. Motion reduction keeps the flame perfectly still.
    const sway=.019*Math.sin(t*5.8),tip=[.55+sway,1.518+.022*Math.sin(t*7.3),.33];
    g.tri([[.485,1.282,.352],[.615,1.282,.302],tip],'#ffb638');
    g.tri([[.504,1.298,.376],[.592,1.298,.34],[.55+sway,1.456,.355]],'#fff4a2');
    g.pop();
  }
  if(count>=4)bridgeFlags(g,true,world.canal,t);
  if(count>=7&&(!g.inView||g.inView(0,1.02,3.68,1.65))){
    for(let i=0;i<18;i++){
      const orbit=t*.32+i*2.40;
      const r=1.02+.51*(i%4)+.22*Math.sin(1.19*t+i);
      const x=r*Math.cos(orbit),z=1.02+r*Math.sin(orbit);
      const y=1.19+.62*Math.sin(t+i*3.02)+.21*Math.cos(2.4*t+i);
      const size=.046+.025*Math.cos(3*t+i);
      // Two little facets read as glints at field scale, without a sphere mesh.
      const a=[x-size,y,z+.58*size],b=[x+size,y,z-.58*size];
      g.tri([a,[x,y-size,z+size],b],'#ffd86f');
      g.tri([a,b,[x,y+size,z-size]],'#fffce3');
    }
  }
}
