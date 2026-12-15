import {churchDesigns} from './church-environment.js';
import {churchCourt} from './church-geometry.js';

// The chart uses the same coordinates for the coast, pilgrimage trail and
// button anchors. All seven cities remain independently selectable.
const cities=[
  ['ephesus',35,75],['smyrna',30,43],['pergamum',42,14],['thyatira',70,26],
  ['sardis',55,47],['philadelphia',81,58],['laodicea',66,82]
];
const bends=[
  [401,360,248,351],[277,194,420,177],[531,43,538,180],
  [676,254,568,193],[652,248,724,383],[787,448,639,414]
];
function drawCoast(canvas){
  const c=canvas.getContext('2d');
  if(!c)return;
  // A private seed keeps the ink identical on each visit and never advances
  // the run's random sequence.
  let seed=1717;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const path=(d,fill,edge,width=1)=>{
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
    return p;
  };
  const wash=(x,y,r,tint)=>{
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,tint);gradient.addColorStop(1,tint.slice(0,7)+'00');
    c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
  };
  c.scale(canvas.width/1000,canvas.height/620);c.lineCap='round';c.lineJoin='round';
  const land=new Path2D(`
    M351 -50 Q375 15 340 19 L332 35 303 42 309 54 270 67 265 85 251 92
    L257 110 238 125 Q238 140 271 133 L295 142 267 152 271 161 245 162
    L228 177 202 176 217 205 Q243 216 235 232 L223 249 245 264 280 259
    Q278 270 251 276 L188 278 172 256 152 259 157 296 143 301 151 317
    L177 308 186 317 183 332 213 325 Q247 344 218 354 L183 368 192 380
    L216 378 222 392 239 395 231 414 Q263 431 281 421 L300 430 286 446
    L245 459 250 473 286 465 Q311 477 275 493 L232 496 202 517 217 525
    L264 520 245 541 215 549 232 557 276 553 272 571 231 586 215 600
    L232 608 299 596 270 652 1070 654 1090 -45 Z
    M136 219 l24 -9 14 14 -22 10 -19 -6 Z
    M78 311 l21 -7 9 13 -10 16 -3 43 -19 -9 6 -24 -11 -17 Z
    M138 426 l31 -12 21 5 -14 15 -29 4 -16 -6 Z
    M104 520 l24 -12 14 16 -12 12 -33 4 Z M12 601 l53 -21 -7 16 -38 12 Z
    M204 87 l13 -7 3 7 -4 10 -12 5 Z M164 489 l18 -6 -9 10 Z`);
  c.fillStyle='#102c42';c.fillRect(0,0,1000,620);
  wash(218,333,389,'#348081c7');
  for(let i=0;i<1350;i++){
    const x=rand()*350,y=rand()*620;
    path(`M${x} ${y}q4 -2 8 0 t10 0`,null,i%5?'#071a3430':'#bfe4cc45',1);
  }
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    path(`M114 121l${Math.cos(a)*600} ${Math.sin(a)*600}`,null,'#cead7547',1.1);
  }
  for(const [width,col] of [[68,'#489b992b'],[44,'#7ac7ac36'],[25,'#74c5be4d'],[14,'#94ded7ac'],[9,'#f2d491'],[5,'#624e36']])path(land,null,col,width);
  c.save();c.setLineDash([1,6]);path(land,null,'#ffecb07a',19);c.restore();
  c.save();c.clip(land);
  const paper=c.createLinearGradient(110,70,934,590);
  paper.addColorStop(0,'#c6975d');paper.addColorStop(.28,'#e6cd95');paper.addColorStop(.58,'#ebd9a9');paper.addColorStop(1,'#bb895c');
  c.fillStyle=paper;c.fillRect(0,0,1000,620);
  for(let i=0;i<200;i++)wash(rand()*1000,rand()*620,30+rand()*140,['#95632d2a','#fff3c144','#6a824626'][i%3]);
  for(const [w,col] of [[42,'#87552620'],[21,'#8755262d'],[10,'#ffebba69'],[3,'#74502a']])path(land,null,col,w);
  // Foothill contours and streams flowing to the Aegean.
  for(let i=-14;i<17;i++){
    c.save();c.translate(0,i*21);
    path('M160 400Q358 234 471 299 T755 210 Q852 170 1070 245',null,'#81563228',1.1);c.restore();
  }
  for(const d of [
    'M277 149 q53 -14 87 -77 t76 -24 Q548 67 592 -12',
    'M255 253 q37 -4 69 16 t89 2 q35 -18 54 -2 t98 -30 t116 -17 q49 21 74 -30 t90 -36 l60 -43',
    'M300 442 q101 30 135 -28 c40 -71 69 -2 101 -37 s107 -4 153 -65 q58 -74 93 -43',
    'M266 538 q53 19 107 -10 t81 -25 q54 16 81 -1 q65 -46 102 -4 t90 22 q46 -26 102 12 t129 5'
  ]){
    path(d,null,'#f9e4af',7);path(d,null,'#66867a',3.2);path(d,null,'#98aea0',1.3);
  }
  // Inked ranges. Each ridge has a pale face, a broken spine, hatching
  // on the lee slope, and a short contour at its base.
  function peak(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s*(.78+rand()*.52));
    path('M-43 2l21 -15 7 -12 7 -4 9 -16 10 13 4 9 10 7 4 7 15 10Q9 -5 -2 1T-43 2Z','#dcc08a');
    path('M1 -45l10 13 4 9 10 7 4 7 15 10 -24 -7 -9 -10 -8 -3 -7 -8Z','#956f4a');
    path('M-15 -25l7 -4 9 -16 3 18 -5 -5 -8 11 2 -8Z','#fff0bc');
    path('M-43 2l21 -15 7 -12 7 -4 9 -16 10 13 4 9 10 7 4 7 15 10M-21 -3l13 -10 1 -4 7 -7 8 11 6 4M-9 -8l8 -8M-29 3l14 -3 6 -4M15 -5l9 6 9 2',null,'#694721',1.85);
    for(let i=0;i<5;i++)path(`M${i*4} ${-33+i*5}l${10+i} ${16-i}`,null,'#674328b3',1.3);
    c.restore();
  }
  function ridge(x,y,n,s,slope){
    for(let i=0;i<n;i++){
      peak(x,y+rand()*13,s*(.64+rand()*.65));
      x+=s*(32+rand()*19);y+=slope;
    }
  }
  ridge(434,28,8,.7,4);ridge(732,39,9,.96,7);ridge(813,138,6,.88,9);
  ridge(438,216,4,.51,-7);ridge(881,230,6,.95,13);ridge(694,288,4,.57,-6);
  ridge(335,358,4,.53,-4);ridge(505,442,4,.67,-8);
  ridge(882,422,5,1.1,12);ridge(299,604,9,.81,-2);ridge(762,587,8,1.04,0);
  for(const [x,y] of [[550,107],[314,193],[787,220],[612,378],[872,298],[418,469],[894,570],[468,541],[288,572]]){
    for(let i=0;i<18;i++){
      c.save();c.translate(x+rand()*65,y+rand()*25);c.scale(.7+rand()*.6,.7+rand()*.6);
      path('M-5 0l3 -5 -2 0 4 -9 4 9 -2 0 3 5 Z M0 0v4','#748052','#5c5531',1.2);c.restore();
    }
  }
  c.restore();
  // Fine paper fibres are baked into the canvas once, never on animation frames.
  for(let i=0;i<14500;i++){
    c.fillStyle=i%2?'#3a25191b':'#fef4c51f';c.fillRect(rand()*1000,rand()*620,rand()*4,.6+rand());
  }
  const edge=c.createRadialGradient(500,310,185,500,310,581);
  edge.addColorStop(0,'#33191000');edge.addColorStop(1,'#21140f66');
  c.fillStyle=edge;c.fillRect(0,0,1000,620);
}

const svgNode=(content,viewBox='0 0 100 100')=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('viewBox',viewBox);node.setAttribute('aria-hidden','true');
  node.innerHTML=content;
  return node;
};
function compassRose(){
  const rays=Array.from({length:16},(_,i)=>{
    const h=i%2?19:i%4?28:39,w=i%2?2:5;
    return `<g transform="rotate(${i*22.5})"><path d="M0 0L${-w} -6 0 ${-h} ${w} -6Z" fill="#122c3b"/><path d="M0 0L${-w} -6 0 ${-h}Z" fill="#f3ca82"/></g>`;
  }).join('');
  const svg=svgNode(`<g transform="translate(50,54)" stroke="#f1ce92" fill="none" stroke-width=".86">
    <circle r="30"/><circle r="26"/><circle r="28" stroke-width="2.5" stroke-dasharray=".9 3.5"/>
    ${rays}<circle r="4" fill="#143347"/><circle r="2" fill="#ffdf98"/>
    <text y="-41" text-anchor="middle" fill="#f4dda7" stroke="none" font-size="14" font-family="Georgia,serif">N</text></g>`);
  svg.classList.add('compass-rose');return svg;
}
function sailingShip(){
  const svg=svgNode(`<g stroke-linejoin="round" stroke-linecap="round" stroke="#edcb8c" fill="#193a48" stroke-width="1.6">
    <path d="M9 66Q44 77 91 60L74 79Q51 85 28 80ZM46 74V8M65 70V28M15 64L46 16 82 60M6 56l25 16"/>
    <path fill="#d7bf8f" d="M18 33L58 25Q46 42 58 57L20 62Q13 50 18 33ZM62 32L81 54 63 56Q57 41 62 32Z"/>
    <path stroke="#816749" d="M34 32Q28 48 35 59M40 31Q34 46 41 59M29 44l17 -3"/>
    <path fill="#e0a762" d="M46 9l-21 4 21 3Z"/><path d="M7 81q14 -5 25 2t27 0t36 -4M23 90q14 -4 28 -1t22 -1"/>
    </g>`);
  svg.classList.add('atlas-ship');return svg;
}
function chartRoute(){
  const svg=svgNode(bends.map(([a,b,c,d],i)=>{
    const [,x,y]=cities[i],[,u,v]=cities[i+1];
    return `<path d="M${x*10} ${y*6.2}C${a} ${b} ${c} ${d} ${u*10} ${v*6.2}"/>`;
  }).join(''),'0 0 1000 620');
  svg.classList.add('pilgrim-trail');svg.setAttribute('preserveAspectRatio','none');return svg;
}
// Individual skylines are the landmarks, so city names need no box or pin.
const buildings={
  ephesus:'M5 19L22 8 39 19ZM8 20h28v3H8ZM10 24h4v9h-4ZM20 24h4v9h-4ZM30 24h4v9h-4ZM6 33h32v4H6Z',
  smyrna:'M14 35L18 18H26L30 35ZM15 17V10L22 5 29 10V17ZM10 35h24v3H10ZM5 30q8 -6 12 -3v7H5ZM32 26l6 6v3h-6Z',
  pergamum:'M4 34L10 26 12 16 32 16 38 34ZM7 16L22 5 37 16ZM17 34V22H27V34Z',
  thyatira:'M5 34V20l8 -6 7 6 7 -6 12 8v12H5ZM20 21V9h6V21ZM10 34V23h5v11ZM26 34V24h6v10Z',
  sardis:'M4 36V11H9V15H14V11H18V20H26V11H30V15H35V11H40V36ZM18 36V28Q22 21 26 28V36Z',
  philadelphia:'M6 34V10H38V34H28V23A6 6 0 0 0 16 23V34ZM4 9H40V13H4ZM7 34h11v3H7ZM26 34H38V37H26Z',
  laodicea:'M3 34V17H41V34H37V26A4 4 0 0 0 29 26V34H26V26A4 4 0 0 0 18 26V34H15V26A4 4 0 0 0 7 26V34ZM12 16Q22 -2 32 16Z'
};
const engravings={
  ephesus:'M16 16h12m-6 -4v3M7 36h30',
  smyrna:'M19 14h6m-7 10h9m-10 4h11m-6 -20V3M11 11l-4 -1m26 1 4 -1',
  pergamum:'M17 13h10M13 21l-2 8m20 -8 2 8M4 37h36',
  thyatira:'M9 20h7m9 -1h8m-14 8h3m13 0h1M18 8h10M4 37h37',
  sardis:'M11 18v5m22 -5v5M7 31h8m14 0h8M4 38h36',
  philadelphia:'M10 18v13m24 -13v13M17 10h10M4 6h36',
  laodicea:'M6 20h32M19 15q2 -6 3 -7l3 7M3 37h38'
};
function landmark(id){
  const svg=svgNode(`<ellipse cx="22" cy="36" rx="20" ry="3" fill="#553d26" opacity=".36"/>
    <path d="${buildings[id]}" stroke-width="2.1" stroke-linejoin="round" stroke="currentColor" fill="#f5dc9c" fill-rule="evenodd"/><path d="${engravings[id]}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,'0 0 44 44');
  const icon=element('span','atlas-city');
  icon.append(svg);return icon;
}

const element=(tag,className,value='')=>{
  const node=document.createElement(tag);node.className=className;node.textContent=value;return node;
};
const labels={
  open:'순례 가능',active:'순례 중',revisit:'정화 완료 · 재도전',sealed:'다른 순례 진행 중'
};
const canEnter=state=>state==='open'||state==='active'||state==='revisit';

// Use the actual court outline rather than a second set of map illustrations.
export function courtBadge(id,roomId=0,layoutEdition=0){
  const court=churchCourt(churchDesigns[id],roomId?'normal':'entry',0,0,roomId,layoutEdition);
  const badge=element('span','court-badge');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=100;canvas.setAttribute('aria-hidden','true');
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
  const coast=document.createElement('canvas');coast.width=1500;coast.height=930;
  coast.setAttribute('aria-hidden','true');map.append(coast);
  drawCoast(coast);
  const trail=chartRoute();
  map.append(trail,compassRose(),sailingShip(),element('span','atlas-sea','에게해'));

  const ledger=element('div','atlas-ledger');
  const gifts=cities.reduce((n,[id])=>n+stops[id].gifts.filter(gift=>gift.owned).length,0);
  const giftTotal=cities.reduce((n,[id])=>n+stops[id].gifts.length,0);
  for(const [label,value] of [['정화',cleared+' / '+cities.length],['모은 복',gifts+' / '+giftTotal]]){
    const item=element('span','',label+' ');
    const symbol=svgNode(label==='정화'
      ?'<path d="M3 20h18M5 20V10L12 5 19 10V20M12 1v6M9 3h6M10 20v-6h4v6"/>'
      :'<path d="M12 1 21 10 12 23 3 10ZM3 10h18M12 1 8 10l4 13 4 -13Z"/>','0 0 24 24');
    item.prepend(symbol);item.append(element('b','',value));ledger.append(item);
  }

  sheet.append(ledger);

  const detail=element('section','atlas-destination');
  const preview=element('div','atlas-court'),scene=element('div','court-preview atlas-scene');
  preview.setAttribute('aria-hidden','true');
  const header=element('div','atlas-destination-header');
  const title=element('h3','atlas-destination-name');
  header.setAttribute('aria-live','polite');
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
    Array.from(trail.children).forEach((segment,i)=>segment.classList.toggle('lit',i===index||i+1===index));
    scene.style.backgroundPosition=(wrath?'100%':'0%')+' '+(100*index/(cities.length-1))+'%';
    preview.replaceChildren(scene,courtBadge(id));
    title.textContent=area.name;
    status.textContent=labels[state];status.dataset.status=state;
    summary.replaceChildren(element('span','atlas-verse',area.reference),element('span','atlas-foes',area.foe));
    const missing=gifts.filter(gift=>!gift.owned);
    const odds=element('span','atlas-chance',missing.length?'복 1개 획득 확률':'복 수집 완료');
    if(missing.length)odds.append(element('b','',chance+'%'));
    summary.append(odds);

    giftsList.replaceChildren(...missing.map(gift=>{
      const line=element('li','');
      const icon=element('span','atlas-gift-icon');
      icon.append(svgNode('<path d="M12 1l3 7 7 4-7 3-3 8-3-8-7-3 7-4Z" fill="#ebc580"/><path d="M12 6l2 6-2 6-2-6Z" fill="#fffad2"/>','0 0 24 24'));
      icon.setAttribute('aria-hidden','true');line.dataset.rarity=gift.rar;
      line.append(icon,element('span','',gift.label),element('small','',gift.reference));
      return line;
    }));
    giftsList.scrollTop=0;
    button.disabled=!canEnter(state);
    button.textContent=state==='active'?'순례 계속하기':state==='revisit'?(missing.length?'남은 복에 재도전':'다시 입장하기'):
      state==='sealed'?'입장 불가':'입장하기';
    button.onclick=()=>enter(id);
  }
  for(const [id,x,y] of cities){
    const {state,gifts}=stops[id];
    const pin=element('button','travel-pin');
    pin.type='button';pin.style.left=x+'%';pin.style.top=y+'%';pin.dataset.status=state;
    const remaining=gifts.filter(gift=>!gift.owned).length;
    const city=landmark(id);
    if(state==='revisit'&&remaining)city.dataset.remaining=String(remaining);
    const progress=state==='revisit'?(remaining?' · 남은 복 '+remaining+'개':' · 복 수집 완료'):'';
    pin.setAttribute('aria-label',campaign[id].name+' · '+labels[state]+progress+' · '+churchCourt(churchDesigns[id],'entry').name);
    pin.append(city,element('span','church-name',campaign[id].name));
    pin.onclick=()=>select(id);pins.set(id,pin);map.append(pin);
  }
  const preferred=cities.find(([id])=>stops[id].state==='active')??cities.find(([id])=>stops[id].state==='open')??
    cities.find(([id])=>canEnter(stops[id].state)&&stops[id].chance>0)??cities.find(([id])=>canEnter(stops[id].state));
  select(preferred?.[0]??cities[0][0]);
  return sheet;
}
