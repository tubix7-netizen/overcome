// Three connected sets of fractures. The untouched middle of the pane is
// reserved for attacks, warning circles and damage numbers. Each new layer
// picks up the ends of earlier cracks, so healing closes them in reverse.
const fractures=[
  {
    impacts:[[0,390,1,.08],[1600,306,.84,-.21],[665,900,.59,.2]],
    tips:`M155 408 157 402 177 405ZM88 482 94 481 88 510ZM1447 391 1448 397 1419 400Z
      M1524 236 1530 235 1540 213ZM723 792 729 794 727 769Z`,
    hairline:`M69 351 46 322 57 296 54 277M46 322 21 309M99 328 126 333 135 326
      M64 373 85 388 87 397 123 416 152 411M43 420 42 453 29 480
      M1548 282 1582 263 1585 242M1534 270 1508 253 1493 254 1479 233
      M1502 381 1502 403 1485 427M1477 334 1463 305 1441 292
      M644 832 643 814 626 792M713 822 733 830 749 824`,
    shade:`M0 421 32 392 43 420 30 436ZM64 373 69 351 99 328 107 378 79 382Z
      M1543 315 1548 282 1528 235 1534 270ZM1511 347 1502 381 1446 394 1492 348Z
      M675 849 677 870 626 806 644 832Z`,
    seam:`M0 390 32 392 64 373 79 382 107 378 158 406
      M32 392 43 420 70 438 91 482
      M1600 306 1573 318 1543 315 1511 347 1492 348 1446 394
      M1543 315 1548 282 1534 270 1528 235
      M665 900 677 870 675 849 713 822 726 791`,
    splinters:`M0 325 8 353 32 392 0 421M64 373 69 351 99 328M43 420 30 436 21 476
      M1600 392 1568 353 1573 318 1550 346 1511 347 1502 381
      M1492 348 1477 334 1442 333M675 849 644 832 626 806M677 870 714 880 735 900`,
    facets:`M0 390 32 392 8 353ZM32 392 43 420 70 438ZM64 373 107 378 79 382Z
      M1543 315 1511 347 1550 346 1573 318ZM1600 392 1568 353 1573 318Z
      M665 900 675 849 677 870ZM677 870 714 880 713 822 675 849Z`,
    edge:`M0 385 32 392 0 396ZM32 392 64 373 62 380ZM107 378 158 406 110 383Z
      M1600 301 1573 318 1600 314ZM1543 315 1511 347 1524 339ZM1543 315 1548 282 1549 309Z
      M665 900 677 870 674 900ZM675 849 713 822 682 849Z`
  },
  {
    impacts:[[0,683,.77,-.3],[1600,515,.98,.27],[1007,0,.71,-.35]],
    tips:`M241 425 243 420 266 436ZM185 610 186 616 210 605ZM1346 424 1346 430 1317 424Z
      M928 122 932 126 906 130ZM1106 98 1110 94 1143 114Z`,
    hairline:`M118 277 150 242 162 240M184 382 163 364 163 342M178 405 156 449 151 460
      M60 642 52 617 25 608 23 579M92 646 116 668 141 665 182 691
      M100 675 89 713 92 735M117 631 140 611 166 611M1036 37 1047 13 1060 0
      M998 36 1001 53 985 82 991 95M923 49 905 23 879 14M1408 401 1381 392 1359 357
      M1372 343 1355 347 1335 342M1524 443 1536 422 1535 404 1568 353
      M1549 485 1524 510 1537 539 1523 572M1478 523 1462 498 1460 483`,
    shade:`M0 683 60 642 92 646 100 675 52 701ZM117 631 119 598 148 634Z
      M1549 485 1524 443 1502 440 1497 473ZM1446 394 1408 401 1396 417 1434 446Z
      M1007 0 998 36 1036 37ZM956 104 971 55 923 49Z`,
    seam:`M158 406 178 405 198 419 243 423M70 438 101 437 113 417 158 406
      M0 683 60 642 92 646 117 631 148 634 186 613
      M1446 394 1408 401 1396 417 1346 427
      M1600 515 1549 485 1524 443 1502 440 1446 394
      M1007 0 998 36 971 55 956 104 930 124
      M1007 0 1036 37 1051 42 1109 97`,
    splinters:`M99 328 103 293 118 277M178 405 184 382 199 363M60 642 67 603 55 577
      M92 646 100 675 149 719M117 631 119 598M1568 353 1524 443 1497 473 1478 523
      M1549 485 1580 471 1600 446M1446 394 1450 424 1434 446M1408 401 1399 369 1372 343
      M971 55 923 49 887 62M1036 37 1029 63 1043 92M713 822 750 839 778 877`,
    facets:`M70 438 101 437 113 417ZM0 683 60 642 67 603ZM92 646 100 675 117 631Z
      M1549 485 1524 443 1568 353ZM1524 443 1502 440 1497 473Z
      M971 55 998 36 1007 0ZM1007 0 1036 37 1051 42Z`,
    edge:`M0 683 60 642 0 693ZM92 646 117 631 99 647ZM1524 443 1549 485 1534 466Z
      M1600 515 1549 485 1600 507ZM1007 0 998 36 999 0ZM971 55 956 104 971 73Z`
  },
  {
    impacts:[[0,125,1.14,.48],[1600,126,.64,-.4],[1600,691,1.12,.46],[1138,900,.79,-.1]],
    tips:`M294 454 296 449 313 482ZM222 516 227 520 229 488ZM312 696 315 701 317 680Z
      M1298 430 1299 436 1285 452ZM1019 749 1024 745 999 743Z`,
    hairline:`M71 174 40 167 27 178 0 170M110 122 108 81 133 69 147 38
      M151 313 155 285 178 277 192 258M214 368 211 332 230 298M260 358 263 334 290 321
      M243 423 250 451 226 491 225 517M88 514 126 478 151 460M214 605 251 624 276 619 305 658
      M95 812 59 783 60 769 41 721M51 862 72 870 104 846 122 841M244 781 233 811 251 848
      M1568 208 1542 194 1539 158 1511 138M1496 220 1488 189 1473 180
      M1467 302 1411 260 1388 255M1423 500 1390 519 1369 484 1337 458M1345 524 1309 533
      M1492 598 1498 635 1463 687 1459 713M1553 623 1571 672 1551 711 1566 749
      M1111 851 1158 828 1178 850 1201 847M1056 787 1014 805 993 795 973 799
      M926 137 937 151 955 155M1016 115 1014 129 1039 145`,
    shade:`M243 423 214 368 199 363 184 382 178 405 198 419ZM88 514 104 526 126 576Z
      M186 613 155 585 148 634ZM95 812 51 862 72 870 104 846ZM1528 235 1510 273 1467 302 1496 220Z
      M1492 598 1478 523 1434 560ZM1568 594 1553 623 1600 691 1600 592Z
      M1109 810 1111 851 1158 828ZM956 104 1016 115 1043 92Z`,
    seam:`M0 125 63 212 96 225 151 313 176 319 214 368 243 423 296 452
      M91 482 88 514 126 576 119 598 155 585 225 517
      M0 889 51 862 95 812 162 797 206 765 249 750 314 699
      M1600 126 1568 208 1528 235 1510 273 1467 302 1442 333
      M1600 691 1553 623 1492 598 1478 523 1423 500 1396 461 1346 427 1298 433
      M1138 900 1111 851 1109 810 1056 787 1021 746`,
    splinters:`M0 245 43 246 96 225 99 328 151 313M63 212 71 174 110 122
      M151 313 199 363 214 368 260 358M0 561 55 577 88 514 104 526 126 576
      M148 634 155 585 126 576M91 482 151 460 198 419M186 613 214 605 269 556
      M95 812 92 764 80 746 66 698M162 797 149 719 187 685M206 765 244 781 275 832
      M1528 235 1496 220 1456 233M1492 598 1434 560 1407 558 1345 524
      M1553 623 1568 594 1549 485M1478 523 1434 446 1396 461M1396 417 1396 461
      M930 124 926 137 891 157M956 104 1016 115 1043 92 1084 163
      M714 880 750 839 862 809M1109 810 1132 774 1170 766M1111 851 1039 887`,
    facets:`M0 125 63 212 0 245ZM99 328 151 313 96 225ZM88 514 126 576 55 577Z
      M95 812 149 719 162 797ZM1568 208 1528 235 1510 273Z
      M1600 691 1553 623 1568 594ZM1478 523 1434 446 1396 461Z
      M1138 900 1111 851 1039 887Z`,
    edge:`M0 125 63 212 0 141ZM96 225 151 313 113 260ZM88 514 126 576 93 530Z
      M0 889 51 862 0 900ZM95 812 162 797 112 812Z
      M1600 126 1568 208 1600 151ZM1600 691 1553 623 1600 676ZM1478 523 1492 598 1487 536Z
      M1138 900 1111 851 1129 900Z`
  }
];

export function dangerStage(fraction){
  return !(fraction>0)||fraction>.3?0:fraction<=.1?3:fraction<=.2?2:1;
}

// Build a chipped notch at each point where the crack meets the frame.
// u measures depth into the glass, v runs along the frame. A skew breaks
// up the silhouettes, without randomising when the player takes damage.
function rimChips(impacts){
  let pit='',shards='',rays='',shine='';
  for(const [x,y,size,skew] of impacts){
    const point=(u,v)=>{
      const depth=Math.round(u*size),offset=Math.round((v+skew*u)*size);
      if(!x||x===1600)return [x?x-depth:depth,y+offset];
      return [x+offset,y?y-depth:depth];
    };
    const line=(...points)=>'M'+points.flatMap(([u,v])=>point(u,v)).join(' ');
    const chip=(...points)=>line(...points)+'Z';
    pit+=chip([0,-38],[9,-20],[7,-14],[25,-8],[17,1],[22,14],[11,11],[14,24],[0,33]);
    rays+=line([0,-84],[12,-65],[13,-40],[39,-17],[41,0],[29,18],[29,31],[0,52])
      +line([0,-14],[19,-28],[41,-25],[66,-42],[70,-56],[95,-73])
      +line([9,-20],[8,-44],[17,-53],[28,-106])
      +line([17,1],[45,6],[54,22],[89,29],[110,53])
      +line([22,14],[19,41],[43,53],[48,65],[67,77])
      +line([14,24],[8,63],[0,70]);
    shards+=chip([7,-14],[19,-28],[25,-8])+chip([9,-20],[13,-40],[39,-17])
      +chip([17,1],[41,0],[22,14])+chip([22,14],[19,41],[43,53])
      +chip([14,24],[8,63],[0,52])+chip([45,6],[54,22],[89,29]);
    shine+=chip([0,-38],[9,-20],[8,-44])+chip([9,-20],[7,-14],[25,-8])
      +chip([25,-8],[41,0],[17,1])+chip([17,1],[22,14],[45,6])
      +chip([11,11],[14,24],[0,33])+chip([29,18],[35,28],[36,23])
      +chip([55,-35],[59,-23],[64,-37])+chip([16,70],[11,78],[20,75])
      +chip([87,35],[86,40],[96,48]);
  }
  return {pit,shards,rays,shine};
}

// Rasterize each tier once at a fixed resolution, independent of phone DPR.
// The glint alternates direction every 166 × 84 units along the cracks.
function paintFractures(ctx,{seam,splinters,hairline,facets,shade,edge,tips,impacts}){
  const {pit,shards,rays,shine}=rimChips(impacts);
  const glint=ctx.createLinearGradient(0,0,1660,840);
  const colors=[[0,'#ffd3be'],[.34,'#ff776d'],[.62,'#fff7ed'],[1,'#addefa']];
  for(let i=0;i<10;i++)for(const [offset,color] of colors){
    glint.addColorStop((i+(i%2?1-offset:offset))/10,color);
  }
  for(const [x,y,size] of impacts){
    const r=Math.round(134*size);
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#ff8559d9');
    glow.addColorStop(.42,'#ff232a78');
    glow.addColorStop(1,'#fc002300');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  const fill=(path,color,opacity=1)=>{
    ctx.globalAlpha=opacity;
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  };
  const stroke=(path,color,width,opacity=1,x=0,y=0)=>{
    ctx.globalAlpha=opacity;
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.translate(x,y);
    ctx.stroke(new Path2D(path));
    ctx.translate(-x,-y);
  };
  ctx.lineJoin='bevel';
  fill(shade,'#24051b',.32);
  fill(facets,glint,.18);
  stroke(hairline+rays,'#29071b',3.3,.63);
  stroke(hairline+rays,'#ffdfd6',1.45,.78);
  stroke(splinters,'#340721',4,.76);
  stroke(splinters,glint,1.95,1,0,-1);
  stroke(seam,'#250214',7,.9);
  stroke(seam,'#f64148',2,1,1,2);
  stroke(seam,glint,3.1,1,-1,-1);
  fill(tips,glint);
  fill(pit,'#330319');
  stroke(pit,'#520318',4);
  fill(shards,glint,.52);
  stroke(shards,'#fff6f3',1.25);
  fill(edge+shine,'#fff8e6');
}

function canvas(width,height){
  const el=document.createElement('canvas');
  el.width=width;
  el.height=height;
  return el;
}

// Smooth gradients need far fewer pixels than the glass. Only their
// opacity changes while playing, so no full-screen blur or shadow is needed.
function vignette(hit){
  const el=canvas(320,180);
  const ctx=el.getContext('2d');
  ctx.scale(el.width,el.height);
  function edge(x,y,stops){
    const gradient=ctx.createLinearGradient(0,0,x,y);
    for(const [at,color] of stops){
      gradient.addColorStop(at,color);
      gradient.addColorStop(1-at,color);
    }
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,1,1);
  }
  if(hit){
    edge(1,0,[[0,'#ff555e7d'],[.04,'#ff555e00']]);
    edge(0,1,[[0,'#ff555e7d'],[.07,'#ff555e00']]);
  }else{
    edge(0,1,[[0,'#590015fc'],[.016,'#d10420db'],[.04,'#ff1d3670'],[.12,'#e6042824'],[.2,'#e6042800']]);
    edge(1,0,[[0,'#590015fc'],[.009,'#e30824db'],[.03,'#ff182b77'],[.09,'#e30c202d'],[.18,'#e30c2000']]);
  }
  const glow=ctx.createRadialGradient(.5,.5,0,.5,.5,Math.SQRT1_2);
  const stops=hit?[[.46,'#ff273800'],[.61,'#ff273826'],[.8,'#ff374796'],[1,'#bc021cc7']]
    :[[.6,'#91041c00'],[.75,'#91041c52'],[1,'#4a0011dc']];
  for(const [at,color] of stops)glow.addColorStop(at,color);
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,1,1);
  el.style.opacity='0';
  return el;
}

export function createVitals(layer,label,onBeat){
  const panes=[];
  let danger,flash,stage=0,health=1,reduced=false;
  let pulse,hit,beatAge=Infinity;

  function prepare(){
    if(danger)return;
    danger=vignette(false);
    flash=vignette(true);
    layer.append(danger,flash);
  }
  function pane(tier){
    if(panes[tier])return panes[tier];
    const el=canvas(1152,648);
    const ctx=el.getContext('2d');
    const previous=panes[tier-1];
    if(previous)ctx.drawImage(previous,0,0);
    ctx.scale(el.width/1600,el.height/900);
    for(let i=previous?tier-1:0;i<tier;i++)paintFractures(ctx,fractures[i]);
    el.style.opacity=String([0,.79,.9,1][tier]);
    panes[tier]=el;
    return el;
  }
  // Spread preparation over idle slots. A hit before warm-up finishes can
  // still render the requested tier immediately without building the others.
  function warm(){
    const jobs=[prepare,()=>pane(1),()=>pane(2),()=>pane(3)];
    function next(){
      if(!jobs.length)return;
      const run=()=>{jobs.shift()();next()};
      if(globalThis.requestIdleCallback)requestIdleCallback(run,{timeout:900});
      else setTimeout(run,60);
    }
    next();
  }
  function visible(){
    const hide=!stage&&!hit;
    if(layer.hidden!==hide)layer.hidden=hide;
  }
  function setWarning(ratio,lessMotion){
    prepare();
    const next=dangerStage(ratio);
    if(next!==stage){
      if(stage)panes[stage].remove();
      if(next)layer.insertBefore(pane(next),flash);
      stage=next;
      const warning=stage===3?'위급':'위험';
      if(stage&&label.textContent!==warning)label.textContent=warning;
      if(label.hidden===!!stage)label.hidden=!stage;
    }
    health=ratio;
    reduced=lessMotion;
    pulse?.cancel();
    pulse=null;
    const base=stage ? .4+(.3-ratio)*1.25+(stage-1)*.0225 : 0;
    danger.style.opacity=String(base);
    if(stage>=2&&!reduced&&danger.animate){
      const period=.67+2.5*ratio;
      const strength=stage===3 ? .18 : .13;
      const frames=[[0,1],[.055,.61],[.16,.24],[.17,.74],[.24,.32],[.4,.055],[period,0]];
      pulse=danger.animate(frames.map(([time,amount])=>({
        offset:time/period,opacity:base+amount*strength
      })),{duration:period*1000,iterations:Infinity});
      if(beatAge<period)pulse.currentTime=beatAge*1000;
    }
    visible();
  }
  function showHit(peak,lessMotion){
    prepare();
    hit?.cancel();
    if(!flash.animate)return;
    const animation=flash.animate([{opacity:peak*(lessMotion ? .55 : 1)},{opacity:0}],{duration:peak*1000/2.9});
    hit=animation;
    visible();
    animation.onfinish=()=>{
      if(hit!==animation)return;
      hit=null;
      visible();
    };
  }
  function reset(){
    if(hit){hit.cancel();hit=null;visible()}
    if(stage)setWarning(1,false);
    beatAge=Infinity;
  }
  function update(dt,ratio,peak,lessMotion,slow){
    if(!(ratio>0)){reset();return}
    if(ratio>.3)ratio=1;
    const steady=lessMotion||slow;
    if(health!==ratio||(stage&&reduced!==steady))setWarning(ratio,steady);
    if(stage>=2){
      const period=.67+2.5*ratio;
      beatAge+=dt;
      if(beatAge>=period){
        beatAge=Number.isFinite(beatAge)?beatAge%period:0;
        onBeat();
      }
    }else beatAge=Infinity;
    if(peak)showHit(peak,lessMotion);
  }
  return {warm,update,reset};
}
