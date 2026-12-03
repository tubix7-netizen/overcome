export function bazaarArt(){
  const canvas=document.createElement('canvas');
  canvas.className='bazaar-illustration';canvas.width=420;canvas.height=144;
  canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  if(!c)return canvas;

  function shape(points,color,stroke){
    c.beginPath();c.moveTo(...points[0]);for(const point of points.slice(1))c.lineTo(...point);
    c.closePath();c.fillStyle=color;c.fill();
    if(stroke){c.lineWidth=1.5;c.strokeStyle=stroke;c.stroke()}
  }
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  const dusk=c.createRadialGradient(128,98,8,165,44,313);
  dusk.addColorStop(0,'#82604b');dusk.addColorStop(.38,'#4a3b3c');dusk.addColorStop(1,'#1d252c');
  fill(0,0,420,144,dusk);
  for(const x of [42,181,290,378]){
    c.beginPath();c.moveTo(x,125);c.lineTo(x,61);c.quadraticCurveTo(x+19,27,x+38,61);c.lineTo(x+38,125);
    c.strokeStyle='#aa806847';c.lineWidth=3;c.stroke();
  }
  fill(7,0,9,133,'#372621');fill(403,0,10,133,'#372621');
  for(let i=0;i<12;i++){
    const x=11+i*33,w=33;
    shape([[x,1],[x+w,1],[x+w+9,24],[x+w+5,36],[x+15,39],[x+6,34]],i%2?'#a86b56':'#d4a174','#4d3434');
    shape([[x+6,28],[x+w+8,24],[x+w+5,36],[x+12,38]],i%2?'#68434a':'#a47857');
  }
  const lamp=c.createRadialGradient(30,71,3,30,71,51);
  lamp.addColorStop(0,'#ffda78a6');lamp.addColorStop(1,'#ffda7800');
  fill(0,30,84,99,lamp);
  shape([[23,55],[36,55],[39,64],[37,82],[22,82],[20,64]],'#bd8b57','#4e3833');
  fill(24,65,10,12,'#ffe199');fill(27,42,4,15,'#5f4740');

  shape([[114,81],[123,66],[149,65],[165,82],[185,104],[185,129],[96,129],[97,104]],'#354c50','#2a282b');
  shape([[119,76],[129,72],[147,87],[166,77],[177,103],[143,118],[98,109]],'#647572');
  shape([[123,43],[141,41],[156,49],[154,73],[141,85],[127,75],[120,59]],'#a26855','#4b3435');
  shape([[128,49],[151,49],[150,70],[140,77],[132,69]],'#c48662');
  shape([[123,61],[122,65],[130,78],[141,85],[151,77],[154,67],[146,72],[140,73],[132,70]],'#4c3535');
  fill(128,56,5,1.5,'#51332f');fill(143,56,5,1.5,'#51332f');
  shape([[114,43],[120,34],[141,28],[158,37],[160,52],[147,45],[128,43],[121,54]],'#b3afa1','#544842');
  shape([[119,34],[146,30],[157,37],[126,42],[114,46]],'#d1c1a3');
  shape([[106,98],[118,97],[129,105],[119,113],[102,109]],'#b98062');
  shape([[163,99],[174,99],[180,108],[170,113],[160,107]],'#b98062');

  for(const [x,y,w,pot,lip] of [[63,85,18,'#856055','#c49164'],[206,95,25,'#667c76','#aeba99'],[243,83,20,'#96614a','#d6a879'],[278,99,18,'#825451','#b58257'],[358,92,23,'#62755a','#9b9c71']]){
    shape([[x+4,y],[x+w-4,y],[x+w-5,y+6],[x+w,y+15],[x+w-2,115],[x+2,115],[x,104],[x+5,y+6]],pot,'#392c32');
    fill(x+3,y,w-6,4,lip);
    fill(x+3,107,w-6,2,lip);
  }
  shape([[15,112],[410,112],[408,123],[15,125]],'#c89a66','#573c36');
  fill(18,125,391,19,'#67413a');fill(25,141,374,3,'#362d32');
  for(const x of [30,81,131,183,235,288,341,391])fill(x,127,2,15,'#92624b');

  // Let the panel's background continue across the edge of the drawing.
  const feather=c.createLinearGradient(285,0,420,0);feather.addColorStop(0,'#00000000');feather.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-out';fill(285,0,135,144,feather);
  return canvas;
}
