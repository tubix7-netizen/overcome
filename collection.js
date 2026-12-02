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
export function drawGear(g,drop,t){
  const y=.68+Math.sin(t*2.5)*.12;
  const color={legend:'#ffbe6a',epic:'#d6b3f2',rare:'#a7e9fa',set:'#b6e7a6'}[drop.rar]||'#e4dfc2';
  g.taper(drop.x,.052,drop.z,.41,.38,.069,'#463c42',8);
  // Rarity beams and seals are light, drawn in world-vfx.js.
  g.push();g.translate(drop.x,y,drop.z);g.rotateY(t*1.4);
  g.box(0,0,0,.36,.27,.26,color);g.box(0,.11,0,.39,.072,.29,'#ffe5b4');
  for(const side of [-1,1])g.box(side*.10,0,0,.021,.292,.275,'#82605b');
  g.box(0,0,.147,.077,.091,.025,'#fff1cc');
  g.pop();
}
