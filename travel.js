// Schematic route across the western coast of Roman Asia.
const cities={
  pergamum:[38,14],thyatira:[51,28],smyrna:[34,43],sardis:[60,47],
  ephesus:[40,69],philadelphia:[73,62],laodicea:[88,83]
};
const route=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'];
export function travelMap(names, status, select){
  const map=document.createElement('div');
  map.className='travel-map';
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=400;canvas.setAttribute('aria-hidden','true');
  map.append(canvas);
  const ink=canvas.getContext('2d');
  const points=route.map(id=>cities[id].map((v,i)=>v*[9.6,4][i]));
  const px=9.6, py=4;
  const coast=[[33,0],[34,10],[28,17],[30,25],[24,31],[26,37],[29,41],[21,43],[23,48],[28,50],[26,58],[32,63],[30,67],[34,72],[29,76],[32,82],[26,87],[23,100]];
  const paper=ink.createLinearGradient(0,0,960,400);paper.addColorStop(0,'#1c3743');paper.addColorStop(1,'#172935');
  ink.fillStyle=paper;ink.fillRect(0,0,960,400);
  ink.beginPath();ink.moveTo(coast[0][0]*px,0);for(const [x,y] of coast.slice(1))ink.lineTo(x*px,y*py);
  ink.lineTo(960,400);ink.lineTo(960,0);ink.closePath();
  const land=ink.createLinearGradient(290,0,920,390);land.addColorStop(0,'#817657');land.addColorStop(.6,'#554f3c');land.addColorStop(1,'#363129');
  ink.fillStyle=land;ink.fill();ink.strokeStyle='#b89d69';ink.lineWidth=2;ink.stroke();
  for(let i=0;i<16;i++){
    const y=20+i*24, x=35+(i%4)*32;
    ink.beginPath();ink.moveTo(x,y);ink.quadraticCurveTo(x+11,y-5,x+24,y);
    ink.strokeStyle='#9dc2bf43';ink.lineWidth=1;ink.stroke();
    const hx=500+(i*91)%412,hy=26+(i*39)%335;
    ink.beginPath();ink.moveTo(hx-16,hy+12);ink.lineTo(hx,hy-10);ink.lineTo(hx+6,hy-4);ink.lineTo(hx+12,hy-13);ink.lineTo(hx+28,hy+12);
    ink.strokeStyle='#d2bc8960';ink.stroke();
  }
  ink.beginPath();ink.moveTo(...points[0]);for(const point of points.slice(1))ink.lineTo(...point);
  ink.strokeStyle='#f0c786';ink.lineWidth=2;ink.setLineDash([5,7]);ink.stroke();ink.setLineDash([]);
  ink.fillStyle='#b5c7bb';ink.font='19px serif';ink.fillText('에게해',49,90);
  ink.fillStyle='#bea575';ink.beginPath();ink.ellipse(137,318,11,5,-.48,0,Math.PI*2);ink.fill();
  ink.fillStyle='#e1cba0';ink.font='17px serif';ink.fillText('밧모섬',83,348);
  for(const id of route){
    const [x,y]=cities[id],state=status(id);
    const button=document.createElement('button');button.type='button';button.className='travel-pin';
    button.style.left=x+'%';button.style.top=y+'%';button.textContent=names[id];
    button.dataset.status=state;button.disabled=state==='sealed';
    if(state==='cleared')button.setAttribute('aria-label',names[id]+' · 정화 완료');
    button.onclick=()=>select(id);
    map.append(button);
  }
  return map;
}
