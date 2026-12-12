import {churchDesigns} from './church-environment.js';
import {churchCourt} from './church-geometry.js';

const cities=[
  ['ephesus',28,77],['smyrna',26,48],['pergamum',31,16],['thyatira',59,28],
  ['sardis',51,55],['philadelphia',71,66],['laodicea',64,88]
];
// Schematic coastline and route between the churches in the order of the letters.
function drawCoast(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const land=new Path2D(`
    M 279 -4 Q 276 10 259 17 L 243 20 Q 239 30 227 30 L 203 32
    Q 192 38 201 46 Q 206 51 196 58 L 179 69 Q 170 77 180 82 L 198 83
    Q 207 86 203 96 Q 199 105 182 110 L 164 115 Q 157 117 157 126
    Q 158 132 147 138 Q 139 148 148 154 L 166 160 Q 175 167 163 171
    L 152 172 Q 144 177 150 184 Q 164 195 196 189 Q 218 183 233 187
    Q 217 195 202 201 L 167 212 Q 150 217 133 212 L 115 203
    Q 108 197 110 186 Q 108 180 102 183 L 90 203 Q 82 213 72 216
    Q 64 221 72 228 L 100 229 Q 110 229 118 237 L 131 249
    Q 140 254 152 247 Q 162 242 169 247 L 182 264 Q 188 269 204 271
    Q 216 274 212 282 L 197 301 Q 191 308 180 314 L 163 322
    Q 154 331 145 331 L 123 333 Q 110 343 121 346 L 153 345
    Q 170 344 165 353 Q 157 364 145 367 L 132 376 Q 127 382 113 382
    Q 104 383 107 390 L 120 405 L 1004 405 L 1004 -4 Z
  `);
  ctx.scale(canvas.width/1000,canvas.height/400);
  const sea=ctx.createLinearGradient(0,0,420,400);
  sea.addColorStop(0,'#233f49');sea.addColorStop(1,'#3b6466');
  ctx.fillStyle=sea;ctx.fillRect(0,0,1000,400);
  const paper=ctx.createLinearGradient(0,0,1000,400);
  paper.addColorStop(0,'#eadcb4');paper.addColorStop(1,'#cdb88b');
  ctx.fillStyle=paper;ctx.fill(land);
  ctx.strokeStyle='#9aa285';ctx.lineWidth=4;ctx.lineJoin='round';ctx.stroke(land);

  ctx.save();ctx.clip(land);
  ctx.strokeStyle='#7b694f24';ctx.lineWidth=1.25;
  for(let offset=-90;offset<120;offset+=12){
    ctx.beginPath();
    ctx.moveTo(1020,55+offset);
    ctx.bezierCurveTo(850,20+offset,775,245+offset,654,203+offset);
    ctx.bezierCurveTo(566,174+offset,488,188+offset,412,272+offset);
    ctx.bezierCurveTo(329,364+offset,214,317+offset,96,404+offset);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle='#a8c6b52c';ctx.lineWidth=1;
  for(let i=1;i<=9;i++){
    ctx.beginPath();ctx.moveTo(0,i*40);ctx.lineTo(118-i*6,i*40);ctx.stroke();
  }
  ctx.beginPath();ctx.lineWidth=2.5;ctx.setLineDash([6,8]);
  ctx.strokeStyle='#7f603f';
  cities.forEach(([,x,y],i)=>i===0?ctx.moveTo(x*10,y*4):ctx.lineTo(x*10,y*4));
  ctx.stroke();
}

const element=(tag,className,value='')=>{
  const node=document.createElement(tag);node.className=className;node.textContent=value;return node;
};
const labels={
  open:'순례 가능',active:'순례 중',revisit:'재방문 가능',cleared:'정화 완료',sealed:'순례 중인 교회가 있습니다'
};
const canEnter=state=>state==='open'||state==='active'||state==='revisit';

// Use the actual court outline rather than a second set of map illustrations.
function courtBadge(id){
  const court=churchCourt(churchDesigns[id],'normal',0,0);
  const badge=element('span','court-badge');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=100;
  const c=canvas.getContext('2d'),scale=41/Math.max(court.halfX,court.halfZ);
  c.translate(50,50);
  c.beginPath();
  for(const {x,z} of court.edges)c.lineTo(x*scale,z*scale);
  c.closePath();
  c.fillStyle='#52736d';c.fill();
  c.strokeStyle='#ffe3a5';c.lineWidth=4;c.stroke();
  c.fillStyle='#fbecc5';c.fillRect(-5,-5,10,10);
  badge.append(canvas,element('span','',court.name));
  return badge;
}

export function travelMap(campaign,stops,enter,cleared,wrath){
  const sheet=element('div','travel-sheet'),map=element('div','travel-map');
  map.setAttribute('role','group');map.setAttribute('aria-label','교회 선택');
  const coast=document.createElement('canvas');coast.width=1500;coast.height=600;
  coast.setAttribute('aria-hidden','true');map.append(coast);
  drawCoast(coast);
  map.append(element('span','atlas-sea','에게해'));
  const compass=element('span','atlas-north','↑ N');compass.setAttribute('aria-hidden','true');map.append(compass);

  const ledger=element('div','atlas-ledger');
  const gifts=cities.reduce((n,[id])=>n+stops[id].gifts.filter(gift=>gift.owned).length,0);
  const giftTotal=cities.reduce((n,[id])=>n+stops[id].gifts.length,0);
  for(const [label,value] of [['정화',cleared+' / '+cities.length],['모은 복',gifts+' / '+giftTotal]]){
    const item=element('span','',label+' ');
    item.append(element('b','',value));ledger.append(item);
  }

  map.append(ledger);

  const detail=element('section','atlas-destination');
  const preview=element('div','court-preview atlas-court');preview.setAttribute('aria-hidden','true');
  const header=element('div','atlas-destination-header');
  const title=element('h3','atlas-destination-name');
  const status=element('span','atlas-destination-status');
  const summary=element('p','atlas-destination-summary');
  const giftsList=element('ul','atlas-gifts');
  const button=element('button','atlas-enter primary');
  button.type='button';
  header.append(title,status);
  detail.append(preview,header,summary,giftsList,button);
  sheet.append(map,detail);

  const pins=new Map();
  function select(id){
    const {state,gifts,chance}=stops[id],area=campaign[id];
    const index=cities.findIndex(([key])=>key===id);
    pins.forEach((pin,key)=>pin.setAttribute('aria-pressed',String(key===id)));
    preview.style.backgroundPosition=(wrath?'100%':'0%')+' '+(100*index/(cities.length-1))+'%';
    preview.replaceChildren(courtBadge(id));
    title.textContent=area.name;
    status.textContent=labels[state];status.dataset.status=state;
    summary.textContent=area.reference+' · '+area.foe;
    const missing=gifts.filter(gift=>!gift.owned);
    summary.append(element('span','atlas-chance',missing.length?'미획득 복 1개 · '+chance+'%':'복 수집 완료'));

    giftsList.replaceChildren(...missing.map(gift=>{
      const line=element('li','');
      const icon=element('span','atlas-gift-icon','◇');
      icon.setAttribute('aria-hidden','true');line.dataset.rarity=gift.rar;
      const reward=gift.label+' · '+gift.reference;
      line.append(icon,element('span','',reward));
      return line;
    }));
    giftsList.scrollTop=0;
    button.disabled=!canEnter(state);
    button.textContent=state==='active'?'순례 계속하기':state==='revisit'?'다시 입장하기':
      state==='cleared'?'정화 완료':state==='sealed'?'입장 불가':'입장하기';
    button.onclick=()=>enter(id);
  }
  for(const [id,x,y] of cities){
    const {state}=stops[id];
    const pin=element('button','travel-pin');
    pin.type='button';pin.style.left=x+'%';pin.style.top=y+'%';pin.dataset.status=state;
    pin.setAttribute('aria-label',campaign[id].name+' · '+labels[state]+' · '+churchDesigns[id].battle.name);
    pin.append(element('span','church-name',campaign[id].name));
    pin.onclick=()=>select(id);pins.set(id,pin);map.append(pin);
  }
  const preferred=cities.find(([id])=>stops[id].state==='active')??cities.find(([id])=>stops[id].state==='open')??cities.find(([id])=>canEnter(stops[id].state));
  select(preferred?.[0]??cities[0][0]);
  return sheet;
}
