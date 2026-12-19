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

function pane({seam,splinters,hairline,facets,shade,edge,tips,impacts},index){
  const {pit,shards,rays,shine}=rimChips(impacts);
  const glint=index===0?`<defs>
    <linearGradient id="woundGlint" gradientUnits="userSpaceOnUse" x2="166" y2="84" spreadMethod="reflect">
      <stop stop-color="#ffd3be"/><stop offset=".34" stop-color="#ff776d"/>
      <stop offset=".62" stop-color="#fff7ed"/><stop offset="1" stop-color="#addefa"/>
    </linearGradient>
    <radialGradient id="woundGlow">
      <stop stop-color="#ff8559" stop-opacity=".85"/>
      <stop offset=".42" stop-color="#ff232a" stop-opacity=".47"/>
      <stop offset="1" stop-color="#fc0023" stop-opacity="0"/>
    </radialGradient>
  </defs>`:'';
  return `<g fill="none" stroke-linejoin="bevel">
    ${glint}
    ${impacts.map(([x,y,size])=>`<circle cx="${x}" cy="${y}" r="${Math.round(134*size)}" fill="url(#woundGlow)"/>`).join('')}
    <path d="${shade}" fill="#24051b" fill-opacity=".32"/>
    <path d="${facets}" fill="url(#woundGlint)" fill-opacity=".18"/>
    <path d="${hairline}${rays}" stroke="#29071b" stroke-width="3.3" stroke-opacity=".63"/>
    <path d="${hairline}${rays}" stroke="#ffdfd6" stroke-width="1.45" stroke-opacity=".78"/>
    <path d="${splinters}" stroke="#340721" stroke-opacity=".76" stroke-width="4"/>
    <path d="${splinters}" stroke="url(#woundGlint)" stroke-width="1.95" transform="translate(0 -1)"/>
    <path d="${seam}" stroke="#250214" stroke-opacity=".9" stroke-width="7"/>
    <path d="${seam}" stroke="#f64148" stroke-width="2" transform="translate(1 2)"/>
    <path d="${seam}" stroke="url(#woundGlint)" stroke-width="3.1" transform="translate(-1 -1)"/>
    <path d="${tips}" fill="url(#woundGlint)"/>
    <path d="${pit}" fill="#330319" stroke="#520318" stroke-width="4"/>
    <path d="${shards}" fill="url(#woundGlint)" fill-opacity=".52" stroke="#fff6f3" stroke-width="1.25"/>
    <path d="${edge}${shine}" fill="#fff8e6"/>
  </g>`;
}

// The art is static. Only the red vignette pulses, so the cracks stay
// anchored to the edge of the screen during knockback and camera motion.
export function showFractures(layer,stage){
  if(!layer.firstElementChild){
    if(!stage)return;
    layer.innerHTML=`<svg viewBox="0 0 1600 900" preserveAspectRatio="none" width="100%" height="100%"
      style="position:absolute;inset:0;pointer-events:none" aria-hidden="true" focusable="false">
      ${fractures.map(pane).join('')}
    </svg>`;
  }
  const glass=layer.firstElementChild;
  if(glass.dataset.stage===String(stage))return;
  glass.dataset.stage=String(stage);
  glass.style.opacity=String([0,.79,.9,1][stage]);
  for(let i=0;i<glass.children.length;i++)glass.children[i].style.display=i<stage?'':'none';
}
