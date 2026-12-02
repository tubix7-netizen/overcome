// The three lamps stay lit. The movement comes from underneath the stone.
const stop = x => Math.max(0, Math.min(1, x));
const lamps = [-2.25, 0, 2.25];
export const bellLength = 7.8;

function crypt(g) {
  g.box(0,-.36,0,32,.5,26,'#302c3c');
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const z=4-i*3.4, x=side*4.4;
      g.taper(x,2.2,z,.55,.42,4.6,'#5c5359',8);
      g.box(x,4.5,z,1.1,.32,1.1,'#867467');
      g.beam(x,4.65,z,side*2.9,6,z,.26,'#675b60');
    }
  }
  g.box(0,4.6,-2.6,8.9,.32,.38,'#73594c');
  for (const x of lamps) {
    g.taper(x,.19,1,.47,.36,.42,'#947c67',8);
    g.taper(x,.70,1,.31,.22,.65,'#6f6262',8);
    g.taper(x,1.12,1,.27,.58,.23,'#b48b60',10);
  }
}
export function renderThirdBell(gl,t,still) {
  const split=stop((t-2.5)/2.0), wake=stop((t-4.6)/2.5);
  const view={x:0,y:2.05,z:still?-.65:-.45-split*.4,size:still?8.4:7.9+split*1.25,
    direction:[.28,.62,1],setting:2,lights:lamps.map(x=>({x,y:1.5,z:1,radius:5}))};
  gl.render(view,'third-bell',crypt,g=>{
    // Hollow bell mouth, separate clapper and iron suspension.
    g.push();g.translate(0,4.42,-2.6);g.rotateZ(still?0:Math.sin(t*3.4)*(.10+.15*split));
    g.beam(0,0,0,0,-.58,0,.06,'#443e49');
    g.taper(0,-.68,0,.51,.19,.30,'#ac8a5f',12);
    g.taper(0,-1.16,0,.68,.51,.69,'#987048',12);
    g.taper(0,-1.60,0,.91,.68,.21,'#b28f60',12);
    g.taper(0,-1.73,0,.75,.75,.05,'#382c35',12);
    g.ball(0,-1.82,0,.16,.2,.16,'#c59866');g.pop();
    for(const x of lamps){
      const tilt=still?0:Math.sin(t*7+x)*.07;
      g.push();g.translate(x,1.21,1);g.rotateZ(tilt);
      g.taper(0,.18,0,.18,.045,.42,'#ed9151',7);
      g.taper(0,.39,0,.09,.004,.42,'#ffe4a0',6);g.pop();
    }
    for(let i=0;i<9;i++){
      const a=i*2.40;
      let x=0,z=-1.1;
      for(let j=0;j<4;j++){
        const progress=stop(split*4-j);
        if(!progress)break;
        const angle=a+Math.sin(i+j*2)*.46;
        const nx=x+Math.sin(angle)*progress,nz=z+Math.cos(angle)*progress;
        g.beam(x,-.085,z,nx,-.085,nz,.046,'#e77359');x=nx;z=nz;
      }
    }
    // The broken stone rises towards the bell in two hooked jaws.
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const h=wake*(1.8-j*.27);
      if(h<=0)continue;
      g.push();g.translate(side*(1.26+j*.47),-.12,-1.6+j*.55);
      g.rotateZ(-side*.31);g.taper(0,h*.46,0,.32,.16,h,'#4d384c',5);
      g.rotateZ(side*.76);g.taper(side*.20*h,h*.93,0,.17,.002,h*.60,'#9d5760',5);g.pop();
    }
  });
  return t<2.5?'세 번째 등불이 켜졌다.':t<4.6?'아무도 치지 않은 종이 울렸다.':'돌바닥 아래서, 무언가 종소리에 응답했다.';
}
