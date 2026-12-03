// Pins stay in map coordinates as the painted plate scales on rotated phones.
const cities=[
  ['ephesus',39,78],['smyrna',32,48],['pergamum',38,16],['thyatira',55,30],
  ['sardis',64,55],['philadelphia',79,69],['laodicea',88,86]
];
export function travelMap(names,status,select,collected,total,cleared){
  const sheet=document.createElement('div'),map=document.createElement('div');
  map.className='travel-map';
  const track=document.createElement('canvas');track.width=1200;track.height=500;
  track.setAttribute('aria-hidden','true');map.append(track);
  const ink=track.getContext('2d');
  ink.lineCap='round';ink.lineJoin='round';ink.beginPath();
  cities.forEach(([,x,y],i)=>i?ink.lineTo(x*12,y*5):ink.moveTo(x*12,y*5));
  ink.lineWidth=5;ink.strokeStyle='#553c30';ink.stroke();
  ink.lineWidth=2.8;ink.strokeStyle='#ffdf9a';ink.setLineDash([7,8]);ink.stroke();
  const labels={open:'순례 가능',active:'순례 중',revisit:'남은 복',cleared:'정화 완료',sealed:'봉인'};
  for(const [id,x,y] of cities){
    const state=status(id),have=collected(id),count=total(id);
    const button=document.createElement('button');button.type='button';button.className='travel-pin';
    button.style.left=x+'%';button.style.top=y+'%';button.dataset.status=state;
    button.disabled=state==='sealed';
    const gems=document.createElement('small');gems.setAttribute('aria-hidden','true');
    gems.textContent=(state==='revisit'?'재방문 ':'')+'◆'.repeat(have)+'◇'.repeat(count-have);
    button.append(names[id],gems);
    button.setAttribute('aria-label',names[id]+' · '+labels[state]+' · 복 '+have+' / '+count);
    button.onclick=()=>select(id);map.append(button);
  }
  const ledger=document.createElement('div');ledger.className='atlas-ledger';
  const seal=document.createElement('b');seal.textContent='순례 인장　'+cleared+' / 7';
  const gifts=document.createElement('span');gifts.textContent='◆　모은 복　'+cities.reduce((n,[id])=>n+collected(id),0)+' / 12';
  ledger.append(seal,gifts);sheet.append(map,ledger);return sheet;
}
