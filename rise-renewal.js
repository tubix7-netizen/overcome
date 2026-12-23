import {hasLamp,lampRank,lamps} from './lamp-journey.js';

// A quiet counterpart to the title's sunset. The ledge, village and sky use
// their own seed, so looking back at this screen never rolls the next journey.
function shelter(canvas,look){
  const W=192,H=224;
  canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');
  if(!c)return;
  const {round,sin,floor,sqrt}=Math;
  let seed=2416;
  const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n;
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function sky(y,z,...colors){
    const g=c.createLinearGradient(0,y,0,z);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    rect(0,y,W,z-y,g);
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function disc(x,y,r,col){
    for(let i=-r;i<=r;i++){
      const dx=round(sqrt(r*r-i*i));rect(x-dx,y+i,1+2*dx,1,col);
    }
  }
  function star(x,y,r){
    glow(x,y,3*r,'#ffe3a380');
    rect(x-r+1,y,2*r-1,1,'#ffe7bc');rect(x,y-r,1,2*r+1,'#fff6dc');
  }
  sky(0,94,'#080d27','#1b2d5a','#384c82','#bb7187','#ffb575');
  for(let i=0;i<190;i++)rect(rand(W),rand(72),1,1,i%4?'#e5f9ff70':'#fffaf2ca');
  for(const [x,y,r] of [[29,32,2],[74,42,3],[102,28,2],[169,44,2],[46,15,1],[133,10,1]])star(x,y,r);
  glow(126,45,53,'#8cbffda0');glow(126,45,25,'#fff6c496');
  disc(126,45,12,'#fff5ca');
  for(let i=0;i<45;i++){
    const x=rand(W),y=52+rand(34);
    const color=i%3?'#4e508363':'#fcc4a578';
    rect(x,y,2+rand(22),1,color);
    if(i%3===0)rect(x-4,y+2,rand(13),1,color);
  }
  // The shoreline falls toward the moon's reflection.
  for(let layer=0;layer<3;layer++)for(let x=0;x<W;x++){
    const z=x+15*layer;
    const y=round(82+layer*6+sin(z*.06)*4+sin(z*.13)*2+rand(2)-Math.abs(122-x)*.13);
    rect(x,y,1,103-y,['#5e5781','#303563','#17234a'][layer]);
    if(x%3===0)rect(x,y,1,1,'#eca28c65');
  }
  sky(93,145,'#fca777','#735c82','#344374','#192b50','#0e1735');
  for(let i=0;i<350;i++){
    const y=93+rand(45),spread=(y-87)*.75;
    rect(126+rand(spread*2)-spread,y,rand(8),1,i%4?'#ffbe793f':'#ffdc99cc');
    rect(rand(W),y,rand(13),1,i%2?'#9ebae525':'#08153042');
  }
  for(let x=0;x<W;x++){
    const y=round(112-Math.abs(115-x)*.16+sin(x*.15)*2+rand(2));
    if(x<78||x>150)rect(x,y-11,1,14,'#152041');
  }
  function house(x,y,w,h){
    rect(x,y,w,h,'#393466');rect(x,y,w/3,h,'#e69872');
    rect(x-1,y-1,w+2,1,'#ffd18a');rect(x,y-3,w,2,'#241f49');
    rect(x+w-2,y+1,1,2,'#ffc45c');glow(x+w-2,y+2,3,'#ffa63c72');
  }
  for(let i=0;i<53;i++){
    const x=i<27?rand(63):154+rand(40);
    house(x,93+rand(10)-Math.abs(115-x)*.115,4+rand(6),7);
  }
  disc(165,74,5,'#d5896c');house(160,78,11,15);
  rect(165,63,1,8,'#ffde95');rect(163,65,5,1,'#ffde95');
  for(let i=0;i<90;i++)rect(rand(W),98+rand(26),1+rand(6),1,'#99ccfe24');
  const night='#080e22';
  // Cypress trees enclose the headland.
  for(const [x,y,h] of [[2,120,93],[14,121,76],[24,125,69],[36,129,43],[46,130,34],[185,132,87],[172,132,54],[158,138,37],[147,138,23]]){
    for(let dy=0;dy<h;dy++){
      const w=round(h*.087*sqrt(dy/h)+rand(3));
      rect(x-w,y-h+dy,w*2,1,night);
      rect(x+(x<96?w:-w),y-h+dy,1,1,dy%3?'#253564':'#b9766b');
    }
  }
  for(let x=0;x<W;x++){
    const y=round(130-15*Math.pow((x-96)/96,2)+sin(x*.18)*1.2+rand(3));
    rect(x,y,1,H-y,night);
    rect(x,y,1,rand(4),'#413551');
  }
  glow(116,137,57,'#d0542166');
  for(let i=0;i<330;i++){
    const x=rand(W),y=130+rand(34);
    const ember=Math.abs(x-114)<40&&y<148;
    if(x<45||x>153)rect(x,y-rand(15),1,rand(9),i%3?'#19213e':'#b67465');
    rect(x,y,rand(5),1,ember?'#f7a34d74':'#7169956b');
  }
  // A lone pilgrim with a folded mantle, picked out in firelight.
  rect(55,133,33,11,'#0e1528');rect(58,132,27,2,'#935448');
  rect(77,124,14,9,night);rect(87,127,7,14,night);rect(92,138,8,3,night);
  rect(85,124,6,1,'#ffa65e');rect(93,128,1,10,'#af603e');
  const [shadow,cloth,edge]=look==='tide'?['#113051','#166597','#55c2e0']:look==='dawn'?['#342252','#633384','#e472bb']:['#431f39','#9f303a','#ef6741'];
  for(let dy=0;dy<29;dy++){
    const x=65-dy*.30+sin(dy*.31)*1.2,y=110+dy,w=15+dy*.29;
    rect(x-2,y,w+4,1,night);rect(x,y,w,1,shadow);
    rect(x+w*.32,y,w*.68,1,cloth);rect(x+w-2,y,2,1,edge);
    if(dy>12)rect(x+w*.57,y,(dy-12)*.25,1,shadow);
  }
  // One fold lies across the rock. The other curls back towards the fire.
  for(let x=43;x<66;x++){
    const t=(x-43)/23,y=129+sin(t*4)*3;
    rect(x,y,1,5+t*3,shadow);rect(x,y,1,1+t*3,cloth);
    rect(x,y,1,1,edge);
  }
  rect(58,137,20,1,'#dd784c');
  rect(79,115,3,6,shadow);rect(82,119,2,5,shadow);
  rect(83,123,6,1,'#ffce83');
  if(look==='dawn')star(69,124,3);
  if(look==='tide')for(let i=0;i<21;i++)rect(59+i,133+sin(i*.5)*1.1,1,2,'#cbe9ff');
  disc(73,104,9,night);disc(75,103,7,'#56343d');
  rect(80,102,3,8,'#ee8448');rect(82,105,2,3,'#ffc06f');
  for(let i=0;i<32;i++)rect(65+rand(14),98+rand(8),2,rand(5),'#211c32');
  rect(78,96,3,1,'#ed9053');rect(80,97,2,4,'#ed9053');
  rect(75,99,3,1,'#7b493e');rect(78,97,2,2,'#b26949');
  rect(69,101,3,1,'#7b493e');rect(73,100,2,1,'#7b493e');
  rect(64,105,3,5,night);rect(62,109,2,2,night);
  rect(66,111,16,4,cloth);
  rect(72,111,11,1,'#f79956');rect(80,112,3,2,edge);
  // Fire bed and sparks. CSS adds just a breathing glow on active displays.
  glow(117,132,26,'#ff8925c9');
  for(let i=0;i<12;i++)rect(104+rand(23),137+rand(4),6,2,i%3?'#5e3440':night);
  for(let f=0;f<3;f++){
    const h=[20,14,9][f],color=['#f45419','#ffa623','#fff9be'][f];
    for(let y=0;y<h;y++){
      const w=round((y/h)*(10-f*2)+rand(1.5));
      rect(116+2*sin(y*.45+f)-w,137-h+y,2*w+1,1,color);
    }
  }
  for(let i=0;i<32;i++)rect(105+rand(21),102+rand(31),1,rand(2),'#ffe898');
  for(let i=0;i<60;i++)rect(rand(W),148+rand(18),rand(5),1,'#ae656145');
}

function element(tag,cls,copy){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(copy!=null)el.textContent=copy;
  return el;
}

export function showRise(root,state,report,text,reference){
  const {run}=state;
  const scene=element('figure','rise-shelter'),art=element('canvas');
  art.setAttribute('aria-hidden','true');
  shelter(art,state.honors?.look);
  const verse=element('blockquote','rise-reading');
  verse.append(element('p','','“'+text+'”'),element('cite','',reference));
  scene.append(art,verse);

  const record=element('section','rise-record'),stats=element('dl','rise-stats');
  const kills=run.kills||0,recent=state.runRecords||[];
  for(const [label,value] of [['처치',kills],['전투 승리',run.battleWins||0],['교회 정화',run.clearedChurches.length],['달란트','+'+(run.earnedTalents||0)]]){
    stats.append(element('dt','',label),element('dd','',value));
  }
  const comparisons=element('div','rise-highlights');
  if(recent.length){
    const best=Math.max(...recent.map(entry=>Number.isSafeInteger(entry.kills)?entry.kills:0));
    const row=element('span','rise-best','이전 '+recent.length+'회 최고 처치 '+best+'명');
    if(kills>best)row.prepend(element('b','','기록 경신 · '));
    comparisons.append(row);
  }
  if(hasLamp(run)){
    const lamp=lamps[run.lamp];
    const flame=element('span','rise-flame',lamp.name+' '+lampRank(run)+'단계 · 도전 성공 '+(run.lampTrials||0)+'회');
    flame.style.color=lamp.color;
    comparisons.append(flame);
  }else if(!recent.length)comparisons.append(element('span','rise-flame','교회의 복과 영웅 이상 장비는 다음 순례에도 남습니다.'));
  const legacy=element('section','rise-legacy');
  const [totals,goal]=report.split('\n');
  legacy.append(element('div','rise-totals',totals),element('div','rise-goal',goal),
    element('div','rise-route','마을 일시정지 → 순례의 유산'));
  record.append(stats,comparisons,legacy);
  root.append(scene,record);
}
