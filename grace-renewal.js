// Little illuminated landscapes belong to the card, not the encounter RNG.
// They are painted once when a hand is dealt and CSS handles the brief reveal.
const skies={
  gold:['#382447','#ca683d','#fff7a7','#ffcf79'],
  tide:['#092954','#168488','#d2ffd6','#69ecd8'],
  violet:['#28164c','#7951ae','#ffd5d9','#deb3ff'],
  frost:['#0d2251','#256fb2','#e8fbff','#9ddfff'],
  fire:['#4b172d','#da4127','#ffdc77','#ff946c'],
  olive:['#102e37','#43825c','#fff89f','#c4f390']
};
const tones={fire:'fire',wind:'tide',frost:'frost',fruit:'olive',storm:'violet',spirit:'tide',water:'frost',lightning:'violet'};
const firstLooks={'flash-thrust':'tide','host-blades':'violet',parry:'tide',afterimage:'violet','watch-seal':'frost'};
const quickText={
  first:'빛의 검기가 일직선으로 적을 꿰뚫습니다. 수련하면 평타 3타에도 검기가 나갑니다.',
  second:'8초간 사거리 +30%와 평타 화상. 3단계 모아치기로 불꽃을 모두 쏟아 벱니다.',
  'flash-thrust':'피해를 받지 않고 돌진하며 적을 벱니다. 처치하면 바로 다시 쓸 수 있습니다.',
  'host-blades':'빛의 검 네 자루가 6초간 주변을 벤 뒤 가까운 적에게 날아갑니다.',
  parry:'0.7초간 방어합니다. 성공하면 반격하고 공격 고유기를 즉시 다시 쓸 수 있습니다.',
  afterimage:'분신이 6초간 평타를 따라 합니다(62%). 모아치기에는 회전 베기를 씁니다.',
  'watch-seal':'0.45초간 막습니다. 4초 안에 모아치기하면 검기가 나가고, 3단계에는 세 갈래로 퍼집니다.'
};

function landscape(id,sky){
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=210;canvas.className='gift-sky';canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  if(!c)return canvas;
  let seed=31;
  for(const ch of id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const [night,dusk,horizon,ink]=skies[sky];
  const skyLight=c.createLinearGradient(0,0,0,194);
  for(const [p,color] of [[0,'#040d23'],[.33,night],[.7,dusk],[.86,horizon],[1,night]])skyLight.addColorStop(p,color);
  c.fillStyle=skyLight;c.fillRect(0,0,480,210);
  const light=c.createRadialGradient(240,119,0,240,119,214);
  light.addColorStop(0,horizon);light.addColorStop(.43,ink+'95');light.addColorStop(1,'#07112935');
  c.fillStyle=light;c.fillRect(0,0,480,210);
  const shape=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))};
  c.save();c.translate(240,95);
  for(let i=0;i<56;i++){
    c.rotate(Math.PI/28);
    const long=125+rand()*190;
    shape('M0 0L-3 -'+long+'H'+(6+rand()*23)+'Z',horizon+(i%2?'14':'08'));
  }
  c.lineWidth=1;
  for(const radius of [88,94,122]){
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.strokeStyle=horizon+(radius===94?'ad':'66');c.stroke();
  }
  c.restore();
  for(let i=0;i<85;i++){
    c.fillStyle=i%6?ink+'9c':'#ffefc8';
    const x=rand()*480,y=rand()*155,size=rand()*2+.35;
    c.fillRect(x,y,size,size);
    if(i%11===0){
      c.save();c.translate(x,y);c.scale(size,size);
      shape('M0 -6L1 -1L4 0L1 1L0 6L-1 1L-4 0L-1 -1Z','#fff5cf');c.restore();
    }
  }
  // Faceted mountain ridges broken by the reflected light of the pass.
  for(let layer=0;layer<3;layer++){
    let x=-10,y=120;
    while(x<480){
      const dx=6+rand()*27,edge=Math.abs(x-240)/240;
      const top=168+layer*19-edge*(23+rand()*69)-rand()*18;
      c.fillStyle=[night+'8c',night+'db','#09152c'][layer];
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,top);c.lineTo(x+dx,210);c.lineTo(x,210);c.fill();
      if(x<240?y<top:y>top){
        c.fillStyle=ink+'36';c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,top);c.lineTo(x+dx*.52,Math.max(top,y)+9);c.fill();
      }
      x+=dx;y=top;
    }
  }
  for(const flip of [false,true]){
    c.save();
    if(flip){c.translate(480,0);c.scale(-1,1)}
    c.translate(0,Math.floor(rand()*22));
    for(let i=0;i<4;i++){
      const x=17+i*24,y=64+i*17+rand()*12;
      c.fillStyle='#080f21';c.fillRect(x,y,13,180);c.fillRect(x-3,y-5,19,6);c.fillRect(x-6,y-9,25,4);
      c.fillStyle=ink+'9f';c.fillRect(x+11,y,2,128);c.fillRect(x-5,y-9,24,1.4);
      c.fillStyle=ink+'35';c.fillRect(x+5,y,2,115);
    }
    shape('M0 123L23 140L38 135L75 155L102 153L191 210H0Z','#050f21');
    for(let n=0;n<12;n++){
      c.fillStyle=n%3?horizon:ink;c.fillRect(22+rand()*108,107+rand()*82,rand()*2+1,rand()*3+1);
    }
    c.restore();
  }
  return canvas;
}

export function setGraceArt(button,choice){
  const card=choice.art||choice;
  const tech=card.technique?.id;
  const sky=firstLooks[tech]||(choice.openingTechnique?(card.target==='second'?'fire':'gold'):tones[button.dataset.color]||'gold');
  button.style.setProperty('--ink',skies[sky][3]);
  button.classList.add('gift-card');
  button.dataset.grade=card.fusion||card.major?'crown':card.augment?'awaken':choice.tier||'skill';
  button.querySelector('.art-card-header').prepend(landscape(choice.id||card.name,sky));
  const summary=button.querySelector('.art-card-summary');
  if(choice.openingTechnique)summary.textContent=quickText[tech==='origin'?card.target:tech]||summary.textContent;
  const explanation=button.title.split('\n')[0];
  if(explanation!==summary.textContent){
    const full=document.createElement('small');full.className='gift-full';
    full.textContent=explanation;
    summary.after(full);
  }
}

// One tap still takes a card. The same hand can be inspected in place without
// rolling it again or forcing touch users to rely on a desktop hover title.
export function sealGraceDraft(actions,action){
  const details=action('상세 보기',()=>{
    const expanded=details.getAttribute('aria-pressed')!=='true';
    details.setAttribute('aria-pressed',String(expanded));
    details.textContent=expanded?'간략히':'상세 보기';
    actions.closest('.panel-card').scrollTop=0;
  },'secondary grace-details');
  details.setAttribute('aria-pressed','false');
  const bar=actions.querySelector('.art-options')||document.createElement('div');
  bar.className='art-options';bar.prepend(details);
  if(!bar.parentNode)actions.append(bar);
}
