// Short world-space bursts and coin flight follow the hero independently of combat effects.
const gold='#ffd683',cream='#fff5ce';
export function coinsAt(anchor, amount){
  const count=Math.min(12,amount);
  return Array.from({length:count},(_,i)=>{
    const angle=i*2.39996,spread=.42+(i%4)*.17;
    return {x:anchor.x+Math.sin(angle)*spread,z:anchor.z+Math.cos(angle)*spread,age:0,delay:i*.026};
  });
}
export function updateCoins(coins,hero,dt){
  for(const coin of coins){
    coin.age+=dt;
    const t=Math.max(0,coin.age-coin.delay-.24),accel=1-Math.exp(-dt*(6+12*t));
    if(t>0){
      coin.x+=(hero.x-coin.x)*accel;coin.z+=(hero.z-coin.z)*accel;
      if(t>.12&&Math.hypot(hero.x-coin.x,hero.z-coin.z)<.38)coin.caught=true;
    }
  }
  return coins.filter(coin=>!coin.caught);
}
export function drawCoins(g,coins){
  for(const {x,z,age,delay} of coins){
    const t=Math.max(0,age-delay),y=.21+.77*Math.sin(Math.PI*Math.min(1,t/.48));
    g.push();g.translate(x,y,z);g.rotateY(age*8);
    g.box(0,0,0,.18,.19,.065,gold);
    g.box(0,.012,0,.095,.10,.073,cream);g.pop();
  }
}
export function drawCollect(g,bursts){
  for(const {x,z,age,style} of bursts){
    const p=Math.min(1,age/(style==='event'?1.16:.56)),event=style==='event';
    const col=event?'#a3f5cc':gold, radius=(event?2.3:1.2)*p;
    for(let i=0;i<(event?16:10);i++){
      const a=i*2.39996,t=radius*(.60+i%3*.2);
      const sx=x+Math.sin(a)*t,sz=z+Math.cos(a)*t;
      const y=.16+Math.sin(Math.PI*p)*(.74+(i%5)*.17);
      const size=.11*(1-p)+.02;
      g.beam(sx,y,sz,sx-Math.sin(a)*size*2,y-size*2,sz-Math.cos(a)*size*2,size*.38,col);
    }
    if(event&&p<.87){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+p*.45,sx=x+Math.sin(a)*radius,sz=z+Math.cos(a)*radius;
        g.beam(sx,.15,sz,sx,.32+2.3*Math.sin(Math.PI*p),sz,.025,col);
      }
    }
  }
}

export function drawCollectLight(g,coins,bursts){
  for(const coin of coins){
    if(coin.age<coin.delay+.24)continue;
    const y=.31;
    g.glowMesh([[coin.x-.33,y,coin.z],[coin.x,y+.10,coin.z],[coin.x+.33,y,coin.z],
      [coin.x-.33,y,coin.z],[coin.x+.33,y,coin.z],[coin.x,y-.10,coin.z]],
      [0,.86,0,0,0,.60],gold);
  }
  for(const {x,z,age,style} of bursts){
    const p=Math.min(1,age/(style==='event'?1.16:.56));
    const r=(style==='event'?2.65:1.21)*(.38+p*.62);
    const color=style==='event'?'#87edbe':gold;
    const verts=[],light=[];
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
      verts.push([x,.074,z],[x+Math.sin(a)*r,.074,z+Math.cos(a)*r],[x+Math.sin(b)*r,.074,z+Math.cos(b)*r]);
      light.push((1-p)*.82,0,0);
    }
    g.glowMesh(verts,light,color);
  }
}
export function drawGear(g,drop,t){
  const y=.68+Math.sin(t*2.5)*.12;
  const color={legend:'#ffbe6a',epic:'#d6b3f2',rare:'#a7e9fa',set:'#b6e7a6'}[drop.rar]||'#e4dfc2';
  g.taper(drop.x,.052,drop.z,.41,.38,.069,'#463c42',8);
  const height={rare:1.2,epic:2.5,set:3.8,legend:6}[drop.rar]||0;
  if(height){
    g.beam(drop.x,.12,drop.z,drop.x,height,drop.z,.027+height*.008,color);
    if(height>2)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6,r=.40+(drop.rar==='legend'?(t%1.2)*.31:.12);
      g.beam(drop.x+r*Math.sin(a),.11,drop.z+r*Math.cos(a),drop.x+r*Math.sin(b),.11,drop.z+r*Math.cos(b),.025,color);
    }
  }
  g.push();g.translate(drop.x,y,drop.z);g.rotateY(t*1.4);
  g.box(0,0,0,.36,.27,.26,color);g.box(0,.11,0,.39,.072,.29,'#ffe5b4');
  for(const side of [-1,1])g.box(side*.10,0,0,.021,.292,.275,'#82605b');
  g.box(0,0,.147,.077,.091,.025,'#fff1cc');
  g.pop();
}
