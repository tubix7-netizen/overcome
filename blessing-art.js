// Inlaid seals. One silhouette per promise, on the same twelve-point bezel.
const seals={
  fruit:'M32 24C15 15 10 39 26 49L32 48 38 49C54 39 49 15 32 24ZM32 24Q31 13 43 13Q44 21 32 22L27 15M21 33Q21 28 25 28',
  crown:'M16 21L25 30 32 16 39 30 48 21 44 42H20ZM21 47H43M32 31L35 35 32 39 29 35Z',
  second_life:'M32 48L18 35C8 20 25 15 32 26 39 15 56 20 46 35ZM14 33H26L30 28 34 39 38 33H50M32 12V18',
  manna:'M14 33Q32 26 50 33Q48 47 32 47T14 33ZM16 34Q32 41 48 34M24 47H40M32 14L35 19 32 24 29 19ZM21 22V25M43 22V25',
  white_stone:'M14 29L23 18H41L50 29 32 47ZM14 29H50M32 47L25 29 32 18 39 29Z',
  iron_rod:'M17 44L38 22 42 26 20 48ZM32 22L40 14 50 24 42 32ZM25 16V22M16 25H22M18 18L22 22M39 43H48M43 39V47',
  morning_star:'M32 11L36 24 46 18 40 28 53 32 40 36 46 46 36 40 32 53 28 40 18 46 24 36 11 32 24 28 18 18 28 24ZM32 28L36 32 32 36 28 32Z',
  white_robe:'M24 16L16 21 12 33 21 36 24 29 21 47Q32 51 43 47L40 29 43 36 52 33 48 21 40 16Q32 24 24 16ZM24 16L39 35H25L40 16M32 36V45',
  life_book:'M14 20Q24 17 32 23Q40 17 50 20V44Q40 41 32 47Q24 41 14 44ZM32 23V47M20 28L26 30M20 34L26 36M40 25V36M37 30H44',
  pillar:'M18 15H46V21H18ZM21 21V25H43V21M23 25V43M29 25V43M35 25V43M41 25V43M18 48V43H46V48Z',
  seal:'M32 13L47 22V39L32 48 17 39V22ZM32 20L44 39H20ZM32 20V33L20 39M32 33L44 39',
  throne:'M21 32V20L32 14 43 20V32M17 32H47V41H17ZM20 41V48M44 41V48M32 21L35 25 32 29 29 25ZM15 27H19M45 27H49'
};

export function blessingIcon(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 64 64');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('blessing-seal');
  svg.innerHTML=`<g fill="none" stroke="currentColor">
    <circle cx="32" cy="32" r="30"/><circle cx="32" cy="32" r="27" stroke-dasharray="1.414 2.12"/>
    <path stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" d="${seals[id]}"/>
  </g>`;
  return svg;
}

export function drawSanctuary(g,{x,z,rar,id},t){
  const gold=rar?'#ffd576':'#9debdc',white='#fff5cb';
  g.taper(x,.145,z,.52,.45,.27,'#886e55',8);
  g.taper(x,.30,z,.47,.44,.06,gold,8);
  // The empty pedestal is a mint arch. A drop has a radiant golden corona.
  if(!id){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      g.beam(x+.36*Math.cos(a),.38+.64*Math.sin(a),z,x+.36*Math.cos(b),.38+.64*Math.sin(b),z,.032,gold);
    }
  }
  if(!rar)return;
  for(let i=0;i<12;i++){
    const a=t*.56+i*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a);
    const height=.55+(i%3===0?.58:.23)+.09*Math.sin(i+t*3);
    g.beam(x+dx*.32,.34,z+dz*.32,x+dx*.46,height,z+dz*.46,.012,i%3?gold:white);
    const rise=(i/12+t*.47)%1;
    g.taper(x+dx*.42,.39+rise*1.5,z+dz*.42,.027,.003,.09,white,4);
  }
}
