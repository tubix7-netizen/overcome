const cities=[
  ['ephesus',31,76],['smyrna',31,46],['pergamum',36,16],['thyatira',54,27],
  ['sardis',55,55],['philadelphia',79,57],['laodicea',80,85]
];
// A single Aegean coastline keeps the seven locations legible at phone scale.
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
  ctx.fillStyle='#f2eee2';
  ctx.fill(land);
  ctx.strokeStyle='#91a79e';
  ctx.lineWidth=2;
  ctx.lineJoin='round';
  ctx.stroke(land);
}
export function travelMap(names,status,select,collected,total,cleared){
  const sheet=document.createElement('div'),map=document.createElement('div');
  map.className='travel-map';
  const coast=document.createElement('canvas');coast.width=1500;coast.height=600;
  coast.setAttribute('aria-hidden','true');map.append(coast);
  drawCoast(coast);
  const labels={open:'순례 가능',active:'순례 중',revisit:'남은 복',cleared:'정화 완료',sealed:'봉인'};
  for(const [id,x,y] of cities){
    const state=status(id),have=collected(id),count=total(id);
    const button=document.createElement('button');button.type='button';button.className='travel-pin';
    button.style.left=x+'%';button.style.top=y+'%';button.dataset.status=state;
    button.disabled=state==='sealed';
    const name=document.createElement('span');
    name.className='church-name';name.textContent=names[id];button.append(name);
    if(state!=='open'){
      const detail=document.createElement('small');
      const showGifts=state==='revisit'||state==='cleared';
      const stateText=state==='revisit'?'재방문':labels[state];
      detail.textContent=showGifts?stateText+' · '+have+'/'+count:stateText;
      button.append(detail);
    }
    const description=names[id]+' · '+labels[state]+' · 복 '+have+' / '+count;
    button.setAttribute('aria-label',description);button.title=description;
    button.onclick=()=>select(id);map.append(button);
  }
  const ledger=document.createElement('div');ledger.className='atlas-ledger';
  const gifts=cities.reduce((n,[id])=>n+collected(id),0);
  const giftTotal=cities.reduce((n,[id])=>n+total(id),0);
  for(const [label,value] of [['정화한 교회',cleared+' / '+cities.length],['모은 복',gifts+' / '+giftTotal]]){
    const item=document.createElement('span'),number=document.createElement('b');
    number.textContent=value;item.append(label+' ',number);ledger.append(item);
  }
  sheet.append(map,ledger);return sheet;
}
