// The pilgrim's house, gardens and workshops all face a walkable lane.
// Rigid details go into the village batch; only cloth and moving water
// visible from the current camera are rebuilt as the player travels.
const pine='#285c58',wood='#75513a',cedar='#ae7650',gold='#dda957',cream='#f1dbad';
const leaves=['#435e46','#658450','#819b59'];
const petals=['#e99482','#f7c469','#f5e8c4','#c38bb0'];

// Radial ridges catch the light on each scored loaf. The eight sections
// share their edges, so there are no seams at the lower detail setting.
function loaf(g,x,z,crust){
  const y=1.186;
  g.taper(x,1.14,z,.19,.228,.092,'#ad5727',16);
  const point=(a,r,h)=>[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r];
  const center=[x,y+.062,z];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const left=point(a,.20,0),right=point(a+Math.PI/4,.20,0);
    const rim=point(a+Math.PI/8,.228,0),crown=point(a+Math.PI/8,.115,.073);
    g.tri([center,left,crown],crust);
    g.tri([center,crown,right],'#ffd07a');
    g.tri([crown,left,rim],'#de8736');
    g.tri([crown,rim,right],crust);
  }
}
function bread(g,x,z){
  g.box(x-.50,1.075,z,1.19,.043,1.077,'#784133');
  for(let row=0;row<2;row++)for(let j=0;j<2;j++)
    loaf(g,x-.77+.533*j,z-.217+.53*row,(row+j)%2?'#efac51':'#ec953b');
  // Keep the flour sacks, grain and clay jug inside the stall footprint.
  for(const [dx,dz,r,tied] of [[.817,-.175,.318,true],[.316,.305,.27,false]]){
    const u=x+dx,v=z+dz;
    g.taper(u,1.169,v,r*.74,r,.23,'#b78657');
    g.taper(u,1.424,v,r,tied?.112:r*.84,.282,'#d8b37c');
    if(tied){
      g.taper(u,1.576,v,.125,.112,.065,'#8d412b');
      g.taper(u,1.665,v,.112,.196,.12,'#f4ce8a');
    }else{
      g.taper(u,1.563,v,r*.95,r,.095,'#f4ce8a');
      g.taper(u,1.625,v,r*.85,.055,.078,'#e2a244',10);
      g.beam(u+.095,1.633,v,u+.168,1.79,v-.057,.034,wood);
    }
  }
  const a=x+.756,b=z+.359;
  g.taper(a,1.18,b,.12,.18,.255,'#ac4626');
  g.taper(a,1.36,b,.184,.078,.116,'#d67542');
  g.taper(a,1.48,b,.079,.085,.13,'#aa4128');
  g.taper(a,1.55,b,.1,.115,.05,cream);
  g.taper(a,1.576,b,.074,.074,.006,'#442a26');
  g.beam(a-.086,1.47,b,a-.236,1.437,b,.027,'#9f4024');
  g.beam(a-.236,1.437,b,a-.152,1.24,b,.027,'#9f4024');
}
function press(g,x,z){
  for(const side of [-1,1]){
    g.taper(x+side*.69,1.16,z,.21,.28,.21,'#916937',10);
    g.taper(x+side*.69,1.27,z,.29,.29,.045,'#c59a62',10);
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)
      g.ball(x+side*.69+i*.126,1.30+(i===0?.06:0),z+j*.126,.081,.083,.072,side<0?'#6d4574':'#a5b25c');
  }
  for(let j=-1;j<2;j++){
    const a=x+j*.216,b=z+(j===0?-.26:.023),paint=j===0?'#8f5539':'#416861';
    g.taper(a,1.23,b,.091,.112,.35,paint,10);
    g.taper(a,1.45,b,.11,.042,.096,paint,10);
    g.taper(a,1.54,b,.045,.048,.104,gold,10);
    g.taper(a,1.23,b,.113,.113,.11,cream,10);
  }
}
export const villageMarkets=[
  {x:-18.3,z:.75,paint:'#a24e40',trim:'#e7bd7d',keeper:[-19.16,2.57,1.36,'merchant'],
    service:'spices',label:'향료 시장',message:'“오늘 아침에 갓 짠 기름입니다. 먼 길을 떠나기 전에 한 병 챙겨 가세요.”'},
  {x:-15.7,z:10.22,paint:'#bc7436',trim:'#ffe0a1',keeper:[-16.48,12.14,.72,'artisan'],produce:bread,
    service:'bakery',label:'새벽 빵집',message:'“오늘 첫 빵이 방금 나왔어요. 여기서 따뜻할 때 드시고, 집에 가져갈 몫도 챙기세요.”'},
  {x:5.5,z:-14.13,paint:'#75517a',trim:'#e9caa7',keeper:[4.78,-12.22,1.04,'traveller'],produce:press,
    service:'vineyard',label:'포도원 가판대',message:'“마을 북쪽 포도원에서 직접 빚었지요. 길에서 새지 않도록 부대 입구를 단단히 묶어 드릴게요.”'}
];

function garden(g,x,z,width,depth,tone){
  g.box(x,.122,z,width,.206,depth,'#92775c');
  g.box(x,.227,z,width-.09,.015,depth-.07,'#735035');
  for(const sign of [-1,1])g.box(x,.229,z+sign*depth*.47,width+.02,.072,.056,'#c6a27c');
  const groups=Math.ceil(width/.235);
  for(let i=0;i<groups;i++){
    const u=x+width*((i+.5)/groups-.5),v=z+Math.sin(i*2.7)*.15*depth;
    const y=.37+.037*Math.sin(1.75*i+.4);
    g.taper(u,y-.064,v,.09,.164,.19,leaves[(i+tone)%3],6);
    // Clusters of star petals and little pale centres read at game scale.
    for(let j=0;j<2;j++){
      const a=u+(j-.5)*.102,b=v+(j-.5)*.138,h=y+.045*j+.054;
      for(let k=0;k<5;k++){
        const angle=(k+i*.34)*Math.PI*.4,s=Math.sin(angle),c=Math.cos(angle);
        g.tri([a,h,b,a+.073*s-.031*c,h+.026,b+.073*c+.031*s,
          a+.073*s+.031*c,h+.024,b+.073*c-.031*s],petals[(tone+j)%4]);
      }
      g.taper(a,h+.009,b,.018,.023,.022,'#ffe298',5);
    }
  }
}
function lantern(g,x,z,y){
  g.taper(x,y,z,.098,.134,.265,'#ffcd72',8);
  g.taper(x,y+.18,z,.187,.056,.111,pine,8);
  g.taper(x,y-.155,z,.078,.136,.095,'#795532',8);
  for(const side of [-1,1])g.beam(x+side*.086,y-.139,z+.055,x+side*.112,y+.13,z+.058,.012,'#906342');
}
function vine(g,x,y,z,length,tone){
  const count=Math.floor(length/.25);
  for(let i=0;i<count;i++){
    const u=x+length*((i+.5)/count-.5),h=y+.056*Math.cos(i*2.1);
    g.taper(u,h,z,.112,.178,.17,leaves[(i+tone)%3],6);
    if(i%3===0){
      g.beam(u,h,z,u+.046,h-.31,z+.09,.012,leaves[0]);
      for(let j=0;j<3;j++)g.taper(u+.024*j,h-.104*j,z+.115,.036,.081-j*.013,.109,
        tone===3?'#98618b':petals[(tone+j%2)%4],6);
    }
  }
}

const houseX=6.45,houseZ=8.02;
function buildHome(g,p,{objects,rect,lightSpots,dwelling}){
  const x=houseX,z=houseZ,front=z+1.61;
  // Deep blue glazed tiles and the amber sun above the door are unique
  // to the player's house, even when labels are hidden.
  const glaze={...p,roof:'#365761',frontRoof:['#437e82','#4c8b8f'],ridge:'#80b4ad',shade:'#8c7865',tile:'#c69768'};
  g.markCombatOccluder?.(true);
  dwelling(g,x,z,4.42,3.22,2.59,glaze,'#efd9af');
  rect(x,z,4.50,3.32);
  const chimney=x-1.43;
  g.box(chimney,3.57,z-.43,.51,1.13,.51,'#cfa280');
  for(let i=0;i<4;i++)g.box(chimney,3.60+i*.141,z-.17,.453,.015,.017,'#926353');
  g.box(chimney,4.13,z-.43,.64,.105,.62,'#874b36');
  for(const dx of [-.19,.19])g.box(chimney+dx,4.27,z-.43,.069,.19,.34,'#cd9764');
  g.box(chimney,4.40,z-.43,.69,.105,.61,pine);
  // Open shutters and light spilling through the leaded window panes.
  for(const sign of [-1,1]){
    const u=x+sign*1.36;
    for(const dx of [-.43,.43]){
      g.box(u+dx,1.54,front+.122,.25,.91,.075,pine);
      for(const off of [-.30,.3])g.box(u+dx,1.54+off,front+.172,.221,.045,.05,'#4c8881');
    }
    g.box(u,1.54,front+.168,.67,.944,.13,cedar);
    g.box(u,1.54,front+.241,.54,.807,.021,'#ffcf77');
    g.box(u,1.54,front+.26,.041,.835,.03,wood);
    g.box(u,1.62,front+.26,.56,.044,.03,wood);
    g.box(u,1.06,front+.23,.88,.144,.37,wood);
    vine(g,u,1.163,front+.327,.92,sign>0?1:0);
    const a=x+sign*.73;
    g.box(a,1.094,front+.232,.107,2.17,.113,pine);
    g.box(a,.255,front+.232,.23,.49,.238,p.tile);
    g.beam(a,1.93,front+.232,a,2.242,front+.698,.043,cedar);
    g.beam(a,2.25,front+.62,a,1.944,front+.62,.013,wood);
    lantern(g,a,front+.62,1.72);
    lightSpots.push({x:a,z:front+.62,y:1.52,radius:2.68});
    garden(g,u,front+.55,1.15,.48,sign>0?0:2);
    rect(u,front+.55,1.15,.48);
  }
  g.box(x,2.277,front+.41,1.90,.135,.91,pine);
  g.box(x,2.33,front+.41,2.01,.048,.96,gold);
  g.tri([x-.95,2.33,front+.83,x+.95,2.33,front+.83,x,2.966,front+.83],pine);
  for(const side of [-1,1])g.beam(x+side*.99,2.33,front+.84,x,2.99,front+.84,.052,cream);
  const sunY=2.589;
  g.ball(x,sunY,front+.872,.11,.11,.038,'#ffe3a1');
  for(let i=0;i<8;i++){
    const dx=Math.sin(i*Math.PI*.25),dy=Math.cos(i*Math.PI*.25);
    g.beam(x+dx*.134,sunY+dy*.134,front+.87,x+dx*.211,sunY+dy*.211,front+.87,.018,gold);
  }
  g.markCombatOccluder?.(false);
  for(let i=0;i<3;i++)g.box(x,.142-.041*i,front+.21+i*.242,1.26+i*.17,.138-i*.024,.35,i%2?'#b69168':'#d7c296');
  g.box(x,.069,front+1.15,1.11,.03,.65,pine);
  for(const side of [-1,1])g.box(x+side*.47,.088,front+1.15,.032,.01,.62,cream);
  objects.push({type:'home',label:'내 집',x,z:10.75,signHeight:2.35});
  // Separate planters leave room for both the western path and cistern lane.
  for(const side of [-1,1]){
    const u=x+side*2.50;
    g.box(u,.319,z+.36,.17,.59,2.68,'#a18d6c');
    g.box(u,.632,z+.36,.234,.111,2.69,'#e3c598');
    for(const dz of [-1,0,1])g.taper(u,.77,z+.36+dz,.13,.179,.23,'#c2724e',8);
    rect(u,z+.36,.23,2.69);
  }
}

function trellis(g,x,z,rect){
  for(const sign of [-1,1]){
    const u=x+sign*1.60;
    g.box(u,1.25,z,.113,2.39,.126,wood);
    g.box(u,.195,z,.294,.36,.32,'#a08d71');
    g.beam(u,1.97,z,u-sign*.47,2.416,z,.043,cedar);
    rect(u,z,.30,.32);
  }
  g.box(x,2.47,z,3.64,.14,.16,cedar);
  vine(g,x,2.62,z,3.54,3);
}

export function buildNeighborhoods(g,p,tools){
  const {rect,lightSpots}=tools;
  buildHome(g,p,tools);
  // A limestone plinth supports the writing table. Keep only the western
  // end planted and preserve the original collision boundary.
  garden(g,-5.331,5.39,.60,.63,0);
  g.box(-4.267,.119,5.39,1.519,.229,.63,'#b49775');
  g.box(-4.267,.233,5.39,1.539,.048,.642,'#e2ca9e');
  rect(-4.57,5.39,2.12,.63);
  // Local garden beds frame the central road instead of a ring of shops.
  for(const [x,z,w,d,tone] of [
    [4.64,5.17,2.07,.63,2],[-4.96,1.37,1.27,.58,1],
    [-5.35,-10.45,2.08,.69,3],[-12.13,10.44,1.29,.7,2],[4.57,-9.18,1.61,.60,1],
    [13.97,.74,1.14,.60,2],[-20.5,4.25,2.18,.68,0],[-18.98,-1.81,1.88,.58,1]
  ]){
    garden(g,x,z,w,d,tone);rect(x,z,w,d);
  }
  // Braided vines lead the eye from the vineyard stall to the press.
  trellis(g,6.09,-8.49,rect);
  for(const u of [3.8,5.55,7.3]){
    const z=-16.72;
    for(const sign of [-1,1])g.box(u+sign*.77,.69,z,.095,1.29,.095,wood);
    g.box(u,1.28,z,1.80,.079,.128,cedar);vine(g,u,1.36,z,1.82,3);
  }
  rect(5.55,-16.72,5.20,.29);
  // Along the canal, drying herbs signal the apothecary from a distance.
  for(const side of [-1,1]){
    const x=12.2+side*1.86;
    g.box(x,1.14,-2.17,.09,2.26,.09,wood);rect(x,-2.17,.14,.14);
  }
  g.box(12.2,2.222,-2.17,3.94,.073,.09,cedar);
  for(let i=0;i<6;i++){
    const x=10.72+.582*i;
    g.beam(x,2.20,-2.17,x+.034,1.98,-2.16,.024,wood);
    g.taper(x+.034,1.81,-2.16,.12,.032,.37,i%2?'#808b5b':'#9a86a4',6);
  }
  for(const {x,z,service} of villageMarkets){
    // Suspend one lamp from the valance, clear of the walking lane.
    const u=x+(service==='bakery'?-1.011:1.026),v=z+1.064;
    g.beam(u,2.32,v,u,2.139,v,.018,wood);
    lantern(g,u,v,1.90);
    lightSpots.push({x:u,z:v,y:1.70,radius:3.3});
  }
  g.box(-6.72,.886,-8.44,.08,1.772,.08,wood);
  lantern(g,-6.72,-8.44,1.86);rect(-6.72,-8.44,.14,.14);
  lightSpots.push({x:-6.72,z:-8.44,y:1.66,radius:3.3});
  // Both ends of the bunting are fixed to the new garden posts.
  for(const side of [-1,1]){
    const u=side*4.8;
    g.box(u,2.02,5.25,.094,4.02,.089,wood);
    g.taper(u,4.134,5.25,.108,.009,.229,gold,8);
  }
}

export function animateNeighborhoods(g,t,reducedMotion){
  const clock=reducedMotion?0:t;
  if(!g.inView||g.inView(0,1.02,3.4,.58)){
    waterJets(g,clock);
    for(const [x,z,phase] of feedingDoves)drawDove(g,x,z,clock+phase);
  }
  if(!g.inView||g.inView(0,5.25,5.1,2.9)){
    // Project the wave onto the cloth only. The supporting rope hangs
    // between the same two posts irrespective of wind or frame rate.
    const rope=u=>[(u-.5)*9.6,3.99-1.96*u*(1-u),5.25];
    const n=19;
    for(let i=0;i<n;i++){
      const a=rope(i/n),b=rope((i+1)/n),u=(i+.5)/n;
      g.beam(...a,...b,.012,wood);
      if(Math.abs(u-.5)<.10)continue;
      const wind=.093*Math.sin(clock*2.73+i*.64);
      const [x,y,z]=rope(u);
      const c=[x+wind,y-.329+Math.abs(wind)*.14,z+.052+wind*.72];
      g.tri([[a[0]+.049,a[1],a[2]],c,[b[0]-.049,b[1],b[2]]],[pine,'#e6ab58','#b25d4c','#f0ddb0'][i%4]);
    }
  }
  if(!g.inView||g.inView(houseX,houseZ,3.95,2.5)){
    for(let i=0;i<4;i++){
      const life=(clock*.46+i*.25)%1;
      const drift=.54*life*life+.036*Math.sin(clock*2+i*1.57);
      const r=.131*Math.sin(Math.PI*life);
      if(r>.005)g.ball(houseX-1.43+drift,4.19+life*1.53,houseZ-.43,r*1.16,r*.69,r,'#cebdad');
    }
  }
}

// Four narrow arcs drop from the brass spouts to the decagonal basin.
// Travel accelerates toward the surface, and the impact spreads outward.
function waterJets(g,t){
  for(let i=0;i<4;i++){
    const angle=i*Math.PI*.5,c=Math.cos(angle),s=Math.sin(angle);
    const point=(u,offset=0)=>{
      const r=.40+.339*u;
      return [s*r+c*offset,.69+.175*u-.539*u*u,1.02+c*r-s*offset];
    };
    const u=(t*1.89+i*.39)%1;
    for(let j=0;j<5;j++){
      const start=j/5,end=(j+1)/5;
      const a=point(start,-.028),b=point(end,-.023),d=point(start,.028),e=point(end,.023);
      g.tri([a,b,d],'#8ad1d1');
      g.tri([b,e,d],Math.abs(u-end)<.165?'#ecffff':'#b1dfd8');
    }
    const [x,y,z]=point(1);
    const r=.041+.091*u;
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,b=a+.82;
      g.tri([x+Math.cos(a)*r,y,z+Math.sin(a)*r,x+Math.cos(b)*r,y,z+Math.sin(b)*r,
        x+Math.cos(b)*(r-.024),y,z+Math.sin(b)*(r-.024)],u>.67?'#7bb3b0':'#cbefde');
    }
  }
}

const feedingDoves=[[-2.22,1.76,.31],[-1.71,2.33,4.3],[1.94,1.43,2.7],[2.48,1.88,1.18]];
function drawDove(g,x,z,t){
  // Alternate two short hops with pecking. While feeding, the feet stay
  // in place and the upper body rotates about the leg attachments.
  const turn=Math.floor(t/2.42),phase=t/2.42-turn;
  const hop=Math.min(1,phase/.21),arc=Math.sin(Math.PI*hop);
  const yaw=.907*(turn+hop*hop*(3-2*hop));
  const peck=phase>.36&&phase<.86?Math.sin((phase-.36)*Math.PI*4)**4:0;
  const feather=x<0?'#f2e6cb':'#bacad4';
  g.push();
  g.translate(x+.195*Math.sin(yaw),.090+.128*arc,z+.195*Math.cos(yaw));
  g.rotateY(yaw+Math.PI*.5);
  for(const side of [-1,1])g.beam(.044*side,.004,.017,.044*side,.087,0,.012,'#b47d4d');
  g.translate(0,.089,0);g.rotateX(.74*peck-.18*arc);
  g.ball(0,.026,0,.103,.102,.172,feather);
  g.ball(0,.143,.116,.076,.081,.075,feather);
  g.tri([-.029,.134,.172,0,.111,.252,.029,.134,.172],'#cc8945');
  g.tri([-.029,.134,.172,0,.111,.252,0,.158,.180],'#db994e');
  for(const side of [-1,1]){
    g.ball(.060*side,.156,.147,.012,.013,.012,'#2c3232');
    const tip=[side*(.117+.194*arc),.044+.19*arc,-.114];
    g.tri([[.077*side,.075,.117],tip,[.035*side,.103,-.158]],'#fffbeb');
    g.tri([[.077*side,.075,.117],[.086*side,.017,.061],tip],'#a0afae');
    g.tri([[0,.07,-.12],[side*.074,.103,-.29],[0,.118,-.275]],feather);
  }
  g.pop();
}
