// Patmos at sunset. Work in whole pixels on a 270-line stage. The horizon
// expands with the viewport so the sun stays round on phones and tablets.
const H=270, sea=158;
const ink='#10152d', night='#171d39';
const {round,abs,sin,cos,min,max,floor}=Math;

function stage(canvas,w){
  canvas.width=w;canvas.height=H;
  const c=canvas.getContext('2d');
  const rect=(x,y,b,h,color)=>{
    c.fillStyle=color;c.fillRect(round(x),round(y),round(b),round(h));
  };
  const dot=(x,y,color)=>rect(x,y,1,1,color);
  const line=(x,y,u,v,color)=>{
    const n=max(1,Math.ceil(max(abs(x-u),abs(y-v))));
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,color);
  };
  function oval(x,y,a,b,color){
    for(let j=-floor(b);j<=b;j++){
      const dx=round(a*Math.sqrt(1-j*j/(b*b)));
      rect(x-dx,y+j,2*dx+1,1,color);
    }
  }
  // Scanlines avoid antialiasing at the edges of the sprite and cliff.
  function poly(color,...p){
    const ys=p.filter((_,i)=>i%2);
    for(let y=Math.ceil(min(...ys));y<max(...ys);y++){
      const cuts=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],b=p[j+1];
        if((a>y)!==(b>y))cuts.push(round(p[i]+(p[j]-p[i])*(y-a)/(b-a)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2)rect(cuts[i],y,cuts[i+1]-cuts[i],1,color);
    }
  }
  function wash(from,to,...stops){
    const g=c.createLinearGradient(0,from,0,to);
    for(const [at,color] of stops)g.addColorStop(at,color);
    rect(0,from,w,to-from,g);
  }
  return {c,w,rect,dot,line,oval,poly,wash};
}

function landscape(p,sun,hero,shore){
  let {c,w,rect,dot,line,oval,poly,wash}=p;
  let seed=1931;
  function rand(n=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed*n/4294967296}
  function pick(palette){return palette[floor(rand(palette.length))]}
  wash(0,sea,[0,'#1e3056'],[.21,'#555689'],[.42,'#ae7299'],[.62,'#fa8b7c'],[.79,'#ffc37b'],[1,'#ffe7a6']);
  function glow(x,y,r,a,b){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,a);g.addColorStop(1,b);
    rect(0,0,w,H,g);
  }
  glow(sun,111,139,'#ffcc7dcc','#ff957000');
  for(let i=0;i<w*.35;i++)dot(rand(w),rand(73),pick(['#ffdea87a','#fff4bd66','#ffddcc44']));
  // Banks of high clouds. Trace the outer lip, then carve the shadow back
  // into it in long horizontal steps.
  function cloud(x,y,width,height,colors){
    const lumps=[[.35,.19,.47],[.52,.18,.65],[.61,.26,.38]];
    for(let i=0;i<13;i++){
      const t=rand();
      lumps.push([t,.065+rand(.115),(.19+rand(.77))*sin(t*Math.PI)]);
    }
    for(let i=0;i<width;i+=2){
      const t=i/width;
      let h=0;
      for(const [m,s,r] of lumps)h=max(h,r*Math.sqrt(max(0,1-((t-m)/s)**2)));
      const a=round(height*h+rand(1.6)),b=round(height*(.10*sin(11*t)+.13*sin(4*t)));
      rect(x+i,y-a,2,a+b,colors[0]);
      if(a>3)rect(x+i,y-a,2,a+b-1-floor(rand(3)),colors[1]);
      if(a>8){
        rect(x+i,y-a,2,a-6-floor(rand(4)),colors[2]);
        if(a>12)rect(x+i,y-a,2,1+rand(1.5),colors[1]);
      }
    }
    for(let i=0;i<width*.25;i++){
      const dx=rand(width);
      rect(x+dx-10,y+rand(7)-3,2+rand(17),1,pick(colors));
    }
  }
  const violet=['#ffaf8b','#c9778e','#915e8a'],rose=['#ffe2a2','#ffac79','#f38977'];
  cloud(w-114,52,162,38,violet);
  cloud(sun-188,86,146,26,['#ffc28d','#ec8e87','#bd718a']);
  cloud(w-73,92,115,25,rose);
  cloud(sun-225,111,157,25,rose);
  for(let i=0;i<70;i++){
    const x=rand(w),y=53+rand(81);
    rect(x,y,2+rand(39),1,pick(y<83?['#f7a38d','#febc94','#fa9287']:['#ffb772','#ffe694','#ffe6ae']));
  }
  glow(sun,112,74,'#fff599ed','#ffad5200');
  oval(sun,112,24,24,'#ffe792');
  oval(sun,112,23,23,'#fffac7');
  for(const [dx,y,n] of [[-48,119,33],[10,106,35],[-31,128,68],[-24,132,51],[-51,124,19]]){
    rect(sun+dx,y,n,1,'#ffda89');rect(sun+dx+5,y-1,n*.45,1,'#fff1aa');
  }
  // Hills in successive bands of atmospheric colour.
  function ridge(points,bottom,col,edge){
    let jitter=0;
    for(let i=2;i<points.length;i+=2){
      const x0=round(points[i-2]*w),x1=round(points[i]*w);
      for(let x=x0;x<x1;x++){
        jitter=.77*jitter+rand(2)-1;
        const y=round(points[i-1]+(points[i+1]-points[i-1])*(x-x0)/(x1-x0)+jitter);
        rect(x,y,1,bottom-y,col);
        if(rand()<.65)rect(x,y,1,rand(3),edge);
      }
    }
  }
  ridge([0,68,.40,86,.51,126,.59,113,.64,133,.68,126,.73,142,.79,153,.83,147,.90,123,1,109],sea,'#de8590','#f6a086');
  ridge([0,90,.43,112,.55,136,.60,130,.67,139,.71,149,.76,154,.81,158,.87,144,1,120],sea,'#a66888','#be778a');
  wash(sea,H,[0,'#ffa884'],[.22,'#c87786'],[.46,'#675883'],[.68,'#303e66'],[1,'#18213c']);
  rect(0,sea,w,1,'#ffda91');
  for(let i=0;i<1700;i++){
    const y=rand(88),x=rand(w);
    rect(x,sea+y,1+rand(8+y*.1),1,pick(['#ffc09266','#4e457955','#ffecad44','#452e6140']));
  }
  for(let i=0;i<220;i++){
    const y=rand(76),x=sun+(rand()-rand())*(18+y*.65);
    rect(x,sea+y,1+rand(13),1,pick(['#ffd27e','#ffb274','#ffebb1','#ffaf66']));
  }
  // Ripples are drawn between the sea and the shore, never onto the roofs.
  ({c,rect,dot,line,oval,poly,wash}=shore);
  ridge([0,105,.38,97,.48,121,.54,143,.58,142,.61,151,.66,154,.69,163],164,'#714e77','#995e7d');
  ridge([0,114,.39,125,.49,136,.55,157,.60,163,.63,171],172,'#413b66','#694573');
  // The distant port. Whitewashed facades catch the last sunlight.
  const port=w-min(45,round(w*.076));
  c.save();c.translate(port,0);
  poly('#694366',-41,171,-35,161,-22,156,-19,141,-8,133,5,127,18,105,46,96,46,171);
  for(let n=0;n<32;n++){
    const x=round(rand(73))-30,y=round(154-x*.66+rand(8)),height=1+rand(8);
    rect(x,y,rand(8)+2,height,pick(['#9c5470','#b76172','#684066','#854b6c']));
    line(x,y,x-3,y+6,'#ee906f');
  }
  function house(x,y,b,h,dome=false){
    rect(x,y-h,b,h,pick(['#dc7770','#bb6771','#91556e']));
    rect(x,y-h,Math.ceil(b*.36),h,'#ffbc7b');
    rect(x-1,y-h-1,b+2,1,'#ffe095');
    if(dome){
      oval(x+floor(b/2),y-h-2,floor(b/2),5,'#825471');
      rect(x,y-h-2,b,2,'#ad5967');
      line(x+1,y-h-4,x+3,y-h-6,'#ffd181');
      line(x+floor(b/2),y-h-10,x+floor(b/2),y-h-7,'#653f60');
      rect(x+floor(b/2)-1,y-h-9,3,1,'#653f60');
    }else poly('#a74f61',x-1,y-h-1,x+b*.5,y-h-4,x+b+1,y-h-1);
    for(let u=x+2;u<x+b-1;u+=3)for(let v=y-h+2;v<y-1;v+=4)rect(u,v,1,2,rand()>.48?'#ffeb99':'#794563');
  }
  house(14,123,8,26,true);house(23,120,14,18,true);house(4,127,8,12);
  for(let row=0;row<3;row++)for(let x=-8-row*8;x<42;x+=6+floor(rand(5))){
    house(x,round(133+row*10-x*.5+rand(5)),5+floor(rand(7)),4+floor(rand(9)));
  }
  for(let i=0;i<16;i++){
    const x=round(rand(68)-24),y=round(155-x*.52+rand(9));
    oval(x,y,1+rand(1.5),4+rand(6),'#553a60');
  }
  poly('#53395e',-49,175,-45,170,-23,168,-17,162,-4,156,6,144,22,141,40,126,45,128,45,175);
  for(let i=0;i<5;i++){
    const x=1+i*9;
    rect(x,146,9,19,'#ab5b69');oval(x+4,155,3,5,'#54375b');rect(x+1,155,7,10,'#54375b');
    rect(x,147,9,1,'#ffad73');rect(x,154,1,10,'#dc7b70');
  }
  for(let i=0;i<30;i++){
    const u=round(rand(63))-20;
    line(u,169,u+rand(7),161+rand(5),'#704265');
    rect(u,170+rand(5),2+rand(4),1,pick(['#bd6260','#a45463','#f58a68']));
  }
  rect(-45,174,88,1,'#ffaf72');
  c.restore();
  for(const [x,y,size] of [[sun-30,173,9],[sun+9,190,13],[sun-14,165,5]]){
    poly('#693e5c',x-size*.6,y,x+size*.55,y,x+size*.3,y+2,x-size*.4,y+2);
    rect(x,y-size,1,size,'#8e4964');
    poly('#fff3af',x-1,y-size,x-1,y-1,x-size*.5,y-1);
    poly('#ec8864',x+1,y-size+3,x+size*.4,y-2,x+1,y-2);
  }
  // Cut rock and a few sunlit seams running under the pilgrim's feet.
  c.save();c.translate(hero,0);
  poly(night,-w,165,-118,181,-43,194,-3,197,20,193,38,194,48,205,35,208,28,224,6,242,18,270,-w,270);
  poly('#463455',-84,194,-18,199,7,195,37,195,44,203,21,205,11,219,-14,218,-30,232,-71,211);
  poly('#975064',-50,195,-16,196,16,192,37,193,44,198,18,200,4,208,8,202,-30,202);
  poly('#f69963',-4,195,11,192,39,193,42,196,20,194,6,198);
  poly('#703f56',46,204,27,207,8,235,23,228,32,217,36,206);
  for(let i=0;i<100;i++){
    const x=round(rand(99)-69),y=round(197+rand(12));
    rect(x,y,1+rand(6),1,pick(['#402f4b','#703957','#b96359','#211e3b']));
  }
  for(const [x,y] of [[40,193],[28,199],[15,201],[-2,200],[-33,198]]){
    line(x,y,x-8,y+10,ink);line(x-8,y+10,x-10,y+19,ink);
    line(x-2,y,x-9,y+8,'#c77363');
  }
  c.restore();
  // A near headland frames the right bank.
  ridge([.79,249,.87,229,.9,216,.95,208,1,185],H,'#252445','#62405d');
  function leaves(x,y,a,b,palette){
    for(let i=0;i<a*1.8;i++){
      const dx=(rand(2)-1)*a,dy=(rand(2)-1)*b*Math.sqrt(max(0,1-(dx/a)**2));
      const k=2+rand(4),col=pick(palette);
      oval(x+dx,y+dy,k,k*.61,col);
      for(let n=0;n<4;n++)rect(x+dx+rand(9)-5,y+dy+rand(8)-4,rand(3)+1,1,col);
    }
  }
  // Dark pine boughs on the left give the title a natural backing.
  const foliage=[ink,'#191e3b','#222343','#312949'];
  poly(ink,0,0,w*.4,0,w*.31,49,w*.22,71,w*.17,125,w*.34,162,w*.5,177,w*.53,199,0,235);
  poly(ink,0,107,w*.24,46,w*.42,35,w*.48,15,w*.38,39,w*.25,56,0,168);
  // Branches meet even when the stage is wider than a phone.
  poly(ink,w*.2,32,w*.29,0,w*.54,0,w*.47,10,w*.38,8,w*.32,28);
  poly(ink,0,105,w*.11,89,w*.32,61,w*.19,83,w*.13,93,w*.08,119);
  for(let i=0;i<45;i++){
    const y=rand(200),x=(.15+.22*abs(cos(y*.015)))*w;
    leaves(x+rand(35)-16,y,rand(28)+10,rand(12)+6,foliage);
  }
  for(let i=0;i<24;i++){
    const x=(.29+i*.013)*w;
    leaves(x,3+rand(12),rand(18)+10,rand(11)+3,foliage);
  }
  for(let i=0;i<12;i++)leaves(w-rand(36),214+rand(22),11+rand(16),8+rand(9),foliage);
  // Broken clusters of grass, poppies and backlit seed heads.
  function grass(x,y,light){
    const stems=['#392944','#28304c','#422947','#693246'];
    const gold=['#e28750','#f2ac57','#ca6644','#fbd574'];
    for(let i=0;i<10;i++){
      const u=round(x+rand(16)),v=round(y+rand(5)),h=round(1+rand(9)),dx=round(rand(8)-5);
      const col=pick(stems);
      line(u,v,u+dx,v-h,col);
      if(light&&rand()<.4)line(u+dx,v-h,u+dx-2,v-h-2,pick(gold));
      if(i===1&&light){
        const petal=pick(['#da4340','#ffd473','#f47638','#fff1ae']);
        rect(u+dx-1,v-h-2,3,2,petal);rect(u+dx-2,v-h-3,2,1,petal);
        dot(u+dx,v-h-1,'#ffce6a');
      }
    }
  }
  const base=x=>round(193+9*sin(x/w*10)+4*sin(x*.071)+8*x/w);
  for(let x=0;x<hero-20;x++){
    const y=base(x)+floor(rand(4));
    rect(x,y,1,H-y,ink);
  }
  for(let i=0;i<68;i++){
    const x=rand(hero-41),y=base(x);
    grass(x,y+rand(14),x>w*.345&&rand()>.35);
  }
  for(let i=0;i<23;i++){
    const x=w-rand(101);grass(x,242-(x-w+100)*.41+rand(17),rand()>.25);
  }
  // A broken edge carries the grass down over the near rock face.
  poly(ink,hero-27,196,hero-21,197,hero-13,202,hero-5,208,hero-2,216,hero+5,221,hero-8,226,hero-24,234);
  for(let i=0;i<9;i++){
    const x=hero-38+rand(16);
    grass(x,201+rand(11),i<3);
  }
  // The small shadow binds both boots to the ledge.
  rect(hero-24,196,28,1,ink);rect(hero+1,195,14,1,ink);
  wash(211,H,[0,'#0d102600'],[.6,'#0d1026ed'],[1,'#0c1126']);
}

// Backlit traveller, facing the harbour. The travelling cloak is a row of
// fabric strips pinned at the neck; the gust reaches the split hem last.
function pilgrim({c,poly,rect,line,dot},x,t){
  const dark='#13122b',blue='#2a2644',leather='#603448',rim='#ffad5e',sunlit='#ffdc85';
  c.save();c.translate(x,195);
  // Boots, gaiters and the hem of the tunic.
  poly(dark,-14,-35,3,-37,10,-21,9,-13,12,-5,17,-3,18,0,4,0,2,-12,0,-16,-3,-21,-8,-12,-11,-3,-10,1,-23,1,-22,-2,-18,-5,-15,-19);
  poly(blue,-15,-25,-7,-23,-10,-17,-14,-12,-17,-12);
  poly(blue,0,-23,8,-30,10,-20,8,-12,4,-13);
  for(let i=0;i<3;i++){
    line(4+i,-11+i*3,9+i,-13+i*3,leather);
    line(-15-i,-12+i*3,-10-i,-11+i*3,leather);
  }
  line(8,-27,10,-20,rim);line(10,-19,9,-14,'#c96c49');line(10,-13,12,-5,rim);
  line(12,-4,16,-3,rim);
  poly(dark,-10,-61,7,-61,12,-50,7,-41,14,-28,7,-26,-1,-29,-8,-22,-25,-26,-14,-43);
  poly(blue,-4,-43,6,-48,6,-40,11,-29,2,-33,-5,-30);
  line(8,-40,13,-29,rim);line(6,-29,12,-28,'#dd7553');
  poly(leather,-7,-41,7,-46,8,-43,-9,-37);rect(4,-45,3,3,'#c78657');
  // Ash staff and the right arm.
  line(20,-65,22,-1,dark);line(21,-65,23,-1,'#773c42');line(22,-65,24,-2,rim);
  rect(19,-65,4,3,leather);rect(20,-65,3,1,sunlit);
  rect(20,-61,3,2,dark);rect(20,-58,3,1,'#e18d55');
  poly(dark,5,-59,13,-57,15,-53,14,-48,17,-45,20,-47,22,-44,20,-41,13,-39,8,-43);
  poly(blue,7,-55,14,-53,12,-48,15,-44,10,-46);
  poly(leather,16,-45,20,-48,22,-46,21,-43,17,-41);
  line(13,-56,15,-52,rim);line(14,-49,16,-46,rim);rect(19,-47,3,1,sunlit);
  // Head in three-quarter silhouette with a copper-lit cheek.
  poly('#a14f42',0,-75,10,-74,10,-69,12,-66,10,-65,9,-61,5,-61,4,-56,-5,-58,-6,-71);
  line(10,-71,10,-68,sunlit);line(11,-67,12,-66,rim);line(9,-64,9,-62,rim);
  poly(dark,-11,-73,-7,-77,-9,-79,0,-78,4,-81,4,-79,10,-77,13,-71,8,-73,6,-65,3,-67,2,-62,-4,-59,-12,-59,-9,-63,-15,-62,-11,-68,-16,-67);
  poly('#46263b',-11,-73,-4,-77,4,-78,10,-75,5,-75,3,-72,1,-75,-5,-71,-4,-74);
  line(5,-79,10,-77,rim);line(10,-76,13,-72,sunlit);line(7,-72,6,-69,'#e77e4c');
  for(let i=0;i<3;i++)line(-7,-74+i*4,-16-i,-73+i*4+round(sin(t*4+i)*1.6),dark);
  const length=round(min(64,x*.299)+3*sin(t*2.1));
  for(let i=0;i<=length;i++){
    const f=i/length,phase=9*f-t*3;
    const y=round(-60+25*f+f*(5*sin(phase)+2*cos(phase*1.6)));
    const h=round((8+26*sin(f*2.25))*(1-max(0,(f-.65)/.35)));
    const u=1-i;
    rect(u,y,1,h+1,'#661f38');
    rect(u,y,1,h*.76,'#a72a3a');
    rect(u,y,1,h*(.41+.18*cos(phase)),'#d93b32');
    rect(u,y,1,1+.11*h,'#ff6936');
    rect(u,y+h*.72,1,max(0,round(h*.09)),'#ce3930');
    if(i<length-5)dot(u,y+h*.85,'#fa6835');
    if(i>33)dot(u,y+h-1,dark);
    if(i>16&&i<length-3){
      const edge=y-6*min(1,(i-16)/9)-f*4*sin(phase*1.6);
      rect(u,edge,1,(1-f)*6+1,'#ed4631');
      dot(u,edge,'#ff9052');
    }
  }
  poly('#9c2637',-2,-58,7,-61,10,-56,5,-53,3,-38,-8,-26,-12,-26);
  poly('#f8552d',-14,-60,0,-61,7,-64,11,-59,3,-57,-9,-57);
  line(-2,-61,7,-64,'#ff9752');line(8,-63,11,-60,sunlit);
  line(8,-59,10,-57,rim);rect(4,-56,2,2,sunlit);
  c.restore();
}

function animate(p,back,near,sun,hero,t){
  const {c,w,line,rect,dot}=p;
  c.drawImage(back,0,0);
  // The bay's highlights and the little flight of birds keep separate time.
  for(let i=0;i<62;i++){
    const y=i*43%49,dx=sin(i*33.5)*(6+y*.48);
    const shine=sin(i*68+t*2.5);
    if(shine>0)rect(sun+dx+3*sin(i+t),sea+y,1+shine*7,1,'#fffacd');
  }
  for(let i=0;i<6;i++){
    const progress=(.18+(t*4+i*14)/(w*.57))%1;
    const x=w*(.43+progress*.57),y=63+sin(i*2)*11+sin(t*.68+i)*2-i*2;
    c.globalAlpha=min(1,progress*10,(1-progress)*10);
    const flap=round(sin(t*4+i)*2),color='#513850';
    for(const d of [-1,1]){
      line(x,y,x+d*2,y-2,color);line(x+d*2,y-2,x+d*(i%2?4:3),y-2+flap,color);
    }
  }
  c.globalAlpha=1;
  c.drawImage(near,0,0);
  pilgrim(p,hero,t);
  for(let i=1;i<51;i++){
    const x=(i*127)%w+5*sin(t*.47+i),y=197+i*97%39+8*cos(i+t*.65);
    const light=sin(t*1.7+i*2);
    if(light>.13)dot(x,y,light>.86?'#fff0a0':'#ffb15c');
    if(light>.8)rect(x-1,y-1,3,3,'#ff8c362e');
  }
}

export function titleScene(title){
  const canvas=title.querySelector('canvas'),back=document.createElement('canvas');
  const near=document.createElement('canvas');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame,p,hero,sun,last=-100,time=0;
  function render(){animate(p,back,near,sun,hero,time)}
  function resize(){
    const h=title.clientHeight;
    if(!h)return;
    const w=min(1080,round(H*title.clientWidth/h));
    if(!w||p?.w===w)return;
    p=stage(canvas,w);
    sun=round(w*.778);hero=round(w*.629);
    landscape(stage(back,w),sun,hero,stage(near,w));
    render();
  }
  function tick(t){
    if(t-last>=1000/15){
      time+=min(t-last,100)/1000;last=t;render();
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    resize();
    if(document.hidden||title.hidden||!p)return;
    if(motion.matches){time=0;render();return}
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(title);
  new MutationObserver(update).observe(title,{attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  update();
}
