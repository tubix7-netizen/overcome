// The chest is drawn at a fixed resolution so the same illustration works offline.
export function paintSealedChest(root){
  const canvas=document.createElement('canvas');
  canvas.className='sealed-chest-illustration';
  canvas.width=720;canvas.height=300;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','십자 사슬과 푸른 밀랍 봉인이 감긴 나무 상자');
  root.append(canvas);
  const c=canvas.getContext('2d');
  if(!c)return;

  function path(points,paint,edge,width=1,close=true){
    c.beginPath();
    c.moveTo(...points[0]);
    for(const point of points.slice(1))c.lineTo(...point);
    if(close)c.closePath();
    if(paint){c.fillStyle=paint;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  function gradient(x,y,toX,toY,colors){
    const paint=c.createLinearGradient(x,y,toX,toY);
    colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color));
    return paint;
  }
  function circle(x,y,r,paint,edge,width=1){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(paint){c.fillStyle=paint;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }

  const alcove=c.createRadialGradient(347,92,2,360,151,350);
  alcove.addColorStop(0,'#476367');alcove.addColorStop(.48,'#293b42');alcove.addColorStop(1,'#0d1119');
  c.fillStyle=alcove;c.fillRect(0,0,720,300);
  for(const [x,w] of [[66,91],[525,108]]){
    c.beginPath();c.moveTo(x,231);c.lineTo(x,111);c.quadraticCurveTo(x,62,x+w/2,19);c.quadraticCurveTo(x+w,62,x+w,111);c.lineTo(x+w,231);
    c.strokeStyle='#9bb9af23';c.lineWidth=4;c.stroke();
    c.lineTo(x,231);c.fillStyle='#121d286e';c.fill();
  }
  const floor=gradient(0,166,0,300,['#28383800','#151e25','#0c1019']);
  c.fillStyle=floor;c.fillRect(0,166,720,134);
  for(let i=0;i<81;i++){
    const x=(i*173+43)%720,y=(i*73+9)%287;
    circle(x,y,i%7===0?1.55:.72,i%3?'#bf955861':'#c5e3d25b');
  }
  c.save();c.translate(378,231);c.scale(1,.27);
  const shadow=c.createRadialGradient(0,0,37,0,0,192);
  shadow.addColorStop(0,'#06080e');shadow.addColorStop(1,'#06080e00');
  circle(0,0,192,shadow);c.restore();

  c.lineJoin='round';c.lineCap='round';
  const edge='#231c1a',front=[[227,121],[478,156],[478,242],[227,203]],side=[[478,156],[533,112],[533,199],[478,242]];
  path(front,gradient(224,115,386,224,['#8e593e','#604038','#3c292c']),edge,4);
  path(side,gradient(476,159,537,205,['#593b31','#301f26']),edge,4);
  for(let i=0;i<4;i++){
    const y=137+i*20;
    path([[232,y],[350,y+15],[472,y+32]],null,'#332320ba',2,false);
    path([[234,y+2],[299,y+11],[420,y+28],[473,y+34]],null,'#b1825362',1,false);
  }
  path([[228,105],[285,63],[529,91],[478,138]],gradient(240,69,502,143,['#bd8e56','#805037','#5d372d']),edge,4);
  path([[229,103],[478,138],[478,156],[227,121]],gradient(222,103,478,165,['#a97b4c','#6c4935','#3f2a2b']),edge,4);
  path([[478,138],[529,91],[533,112],[478,156]],gradient(495,118,525,134,['#825839','#523529']),edge,4);
  for(const [x,y] of [[249,109],[437,135]]){
    const bronze=gradient(x,y,x+20,y+86,['#ffc879','#95704c','#d2a067','#624335']);
    path([[x-2,y],[x+59,y-43],[x+79,y-39],[x+19,y+4],[x+19,y+98],[x-2,y+94]],bronze,edge,3);
    path([[x+3,y+6],[x+3,y+89]],null,'#f1c98791',1.6,false);
    for(const dy of [11,44,84])circle(x+10,y+dy,3.2,'#513827','#e2ae6a');
  }
  path([[230,119],[476,154],[532,110]],null,'#eac98a9e',2,false);
  path([[230,200],[478,239],[531,198]],null,'#8d634c',3,false);

  function chain(points){
    path(points,null,'#100f14c4',9,false);
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[toX,toZ]=points[i];
      const angle=Math.atan2(toZ-z,toX-x),n=Math.round(Math.hypot(toZ-z,toX-x)/8);
      for(let j=0;j<n;j++){
        const t=j/n;
        c.beginPath();c.ellipse(x+(toX-x)*t,z+(toZ-z)*t,6,j%2===0?3.25:1.8,angle,0,Math.PI*2);
        c.lineWidth=2.6;c.strokeStyle=j%2===0?'#b4b0a0':'#726e62';c.stroke();
      }
    }
  }
  chain([[253,89],[310,112],[379,179],[426,212],[472,230],[510,203]]);
  chain([[477,94],[443,122],[379,179],[326,190],[269,202]]);

  const wax=c.createRadialGradient(376,176,3,379,181,26);
  wax.addColorStop(0,'#738d9b');wax.addColorStop(.78,'#38566d');wax.addColorStop(1,'#263c56');
  const scallop=Array.from({length:36},(_,i)=>{
    const a=i*Math.PI/18,r=26+Math.cos(a*9)*2.4;
    return [379+Math.cos(a)*r,180+Math.sin(a)*r];
  });
  path(scallop,wax,'#152332',3);
  circle(379,180,19,null,'#adc0ba',1.4);
  path([[379,165],[389,179],[379,194],[369,179]],null,'#bbd5ca',1.6);
  path([[379,169],[379,190]],null,'#d0e0cf',1.4,false);
  path([[372,180],[386,180]],null,'#d0e0cf',1.4,false);
}
