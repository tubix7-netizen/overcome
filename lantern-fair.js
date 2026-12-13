// Seasonal dressing shares the raised beds, bridge rails and canopy posts of
// the village. The paths and service entrances stay open at every stage.
import {villageMarkets} from './village-life.js';

const oak='#68412e', brass='#e7ac50', gold='#ffda7a', green='#276057';
const postX=-4.03,postZ=5.39,postYaw=.39;
const palette=['#cf5844','#e89748','#fcde99','#40978a'];
const plaza=w=>w?.kind==='village'&&w.canal&&!w.interior;

export function mailPoint(world){
  if(!plaza(world))return null;
  // Stand in the lane, a step in front of the box mounted in the flowerbed.
  return {x:-3.46,z:6.28,signHeight:2.98};
}

function mailbox(g){
  g.push();g.translate(postX,0,postZ);g.rotateY(postYaw);
  g.box(0,.66,0,.17,.91,.16,oak);
  g.box(0,.57,0,.21,.073,.20,brass);
  for(const side of [-1,1])g.beam(0,.70,0,side*.36,.98,0,.044,oak);
  g.box(0,.99,0,1.05,.095,.64,oak);
  g.box(0,1.05,0,1.04,.044,.62,brass);
  g.box(0,1.354,0,.93,.59,.538,green);
  for(const side of [-1,1]){
    g.box(side*.428,1.349,.275,.049,.575,.059,brass);
    g.tri([[side*.47,1.64,.266],[0,1.906,.266],[0,1.64,.266]],oak);
    g.push();g.translate(side*.275,1.775,0);g.rotateZ(-side*.478);
    g.box(0,0,0,.644,.09,.718,'#8a3c2d');
    g.box(0,.054,0,.639,.045,.74,'#c75d3f');
    g.box(0,0,.365,.649,.089,.05,brass);g.pop();
  }
  g.box(0,1.94,0,.083,.078,.802,brass);
  g.box(0,1.565,.281,.744,.112,.045,oak);
  g.box(0,1.616,.301,.783,.027,.069,gold);
  // Folded envelope with a wax seal, hanging from the brass lip.
  g.push();g.translate(0,1.562,.307);g.rotateX(-.53);
  g.box(0,-.194,0,.648,.388,.025,'#ffefc4');
  for(const sign of [-1,1])g.beam(sign*.31,-.025,.016,0,-.225,.016,.014,'#9b6435');
  g.ball(0,-.225,.034,.070,.070,.034,'#bb3420');
  g.pop();
  g.beam(-.484,1.25,.08,-.484,2.077,.08,.032,brass);
  g.taper(-.484,2.114,.08,.057,.008,.119,gold,6);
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
  mailbox(g);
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
    const curl=Math.sin(t*3.36)*.092;
    g.tri([[-.491,1.79,.082],[-.491,2.055,.082],[-.97,1.96+curl*.43,.11+curl]],'#e3412b');
    g.tri([[-.491,1.79,.082],[-.97,1.96+curl*.43,.11+curl],[-.773,1.753+curl*.31,.11+curl*.67]],'#c13026');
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
