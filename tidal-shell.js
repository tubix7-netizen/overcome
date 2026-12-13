// A real point on the playable floor, never a mark on the dungeon map.
// Use the same checks as the hero and keep clear of doors and active tasks.
export function shellSite(world){
  if(world.kind!=='normal')return null;
  const base=(world.layoutSeed||0)%24;
  for(const radius of [2.75,4.5,1.5,6])for(let i=0;i<24;i++){
    const a=(base+i*7)*Math.PI/12;
    const x=Math.sin(a)*radius,z=Math.cos(a)*radius;
    const close=(p,d)=>Math.hypot(x-p.x,z-p.z)<d;
    if(!world.canWalk(x,z,.56)||world.isPit(x,z,.46)||!world.isReachable(x,z)||
      world.doors.some(p=>close(p,2.7))||world.objects.some(p=>close(p,2.28))||
      world.hazards.some(p=>close(p,(p.r||1)+.9)))continue;
    return {type:'tideShell',label:'파도가 든 조개',signHeight:1.06,x,z};
  }
  return null;
}
export function drawShell(g,spot,t){
  const {x,z}=spot;
  if(!g.inView(x,z,1.3))return;
  g.push();g.translate(x,.07,z);g.rotateY(.53);
  g.taper(0,.008,0,.36,.36,.025,'#337379',24);
  g.taper(0,.024,0,.339,.339,.014,'#fae096',24);
  g.taper(0,.034,0,.303,.303,.01,'#367981',24);
  g.translate(0,.106+.044*Math.sin(2.5*t),.129);g.rotateX(.92);
  for(let i=-4;i<=4;i++){
    g.push();g.rotateY(i*.271);
    g.ball(0,.01,-.20,.082,.054,.262-.018*Math.abs(i),i%2?'#fff6dc':'#e7a38c');
    g.ball(0,.049,-.23,.019,.014,.196-.018*Math.abs(i),'#ffe3ad');
    g.pop();
  }
  g.ball(0,.12,-.146,.096,.094,.092,'#cefff8');
  g.pop();
  for(let i=0;i<3;i++){
    const phase=(t*.49+i/3)%1,angle=i*2.4,dx=x+Math.cos(angle)*.34,dz=z+Math.sin(angle)*.3;
    const y=.32+phase*.58,k=.045*Math.sin(phase*Math.PI);
    g.ball(dx,y,dz,k,k*1.9,k,'#fff9ab');
  }
}
