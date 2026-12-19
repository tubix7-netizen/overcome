// Three connected sets of fractures. The untouched middle of the pane is
// reserved for attacks, warning circles and damage numbers. Each new layer
// picks up the ends of earlier cracks, so healing closes them in reverse.
const fractures=[
  {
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

function pane({seam,splinters,facets,edge}){
  return `<g fill="none" stroke-linejoin="bevel">
    <path d="${facets}" fill="#ffd8bf" fill-opacity=".115"/>
    <path d="${seam}" stroke="#310d27" stroke-opacity=".83" stroke-width="5"/>
    <path d="${seam}" stroke="#ffaf8d" stroke-width="2.65"/>
    <path d="${splinters}" stroke="#310d27" stroke-opacity=".58" stroke-width="3.3"/>
    <path d="${splinters}" stroke="#ffdbca" stroke-opacity=".81" stroke-width="1.65"/>
    <path d="${edge}" fill="#fff5d8"/>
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
  glass.style.opacity=String([0,.65,.82,.98][stage]);
  for(let i=0;i<glass.children.length;i++)glass.children[i].style.display=i<stage?'':'none';
}
