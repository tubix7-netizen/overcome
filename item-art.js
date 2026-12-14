import {potions} from './potions.js';
import {prepareIconArt} from './icon-art.js';

export function paintedIcon(collection,key,className='reward-icon'){
  const {id,columns,rows,keys}=collection;
  const index=keys.indexOf(key);
  if(index<0)return null;
  prepareIconArt(id);
  const image=document.createElement('span');
  const column=index%columns,row=Math.floor(index/columns);
  image.className=className+' painted-icon';
  image.dataset.artCollection=id;
  image.dataset.artKey=key;
  image.setAttribute('aria-hidden','true');
  image.style.backgroundSize=`${columns*100}% ${rows*100}%`;
  image.style.backgroundPosition=`${columns>1?column*100/(columns-1):0}% ${rows>1?row*100/(rows-1):0}%`;
  return image;
}

const relics={id:'relics',columns:6,rows:6,keys:[
  'echo','cinder','dove','clay','sling','flint','mannaJar','lampOil','pitcher','balm','almond','hyssop','staff','pearl','linen','plumb',
  'sandal','lampstand','brazier','mantle','jaw','psalm','hail','watch','reed','kiln','star','spirit','gold','prism','locks','chest',
  'trumpet','ramHorn','lamp','saddle'
]};
const supplies={id:'supplies',columns:4,rows:4,keys:[
  'potion-heal','potion-ward','bread','reroll','dust','wings','shield','chalice',
  'archive','unlock','survey','heart','branch','fire','frost','light'
]};
const aliases={
  horn:'echo',censer:'cinder',olive:'dove',flintKnife:'flint',jar:'mannaJar',oilFlask:'lampOil',linenCloth:'linen',
  lyre:'psalm',hailStaff:'hail',measuringReed:'reed',sevenStars:'spirit',kiln:'cinder',watch:'shield',star:'light',
  traveller:'survey',oath:'archive',snare:'chest'
};

// Small, self-contained bottle glyphs retain a distinct silhouette and seal
// even when the quick slot is dimmed by a cooldown.
const recipes={
  dew:['M12 16Q13 12 12 9H20Q19 12 20 16Q30 26 20 29H12Q2 26 12 16Z','M16 16Q7 25 16 26Q25 25 16 16Z'],
  stride:['M11 9H21V14L26 18V25L21 29H11L6 25V18L11 14Z','M17 15L11 22H15L14 27L21 19H17Z'],
  frost:['M12 9H20V13L26 19L21 29H11L6 19L12 13Z','M16 15V27M11 18L21 24M11 24L21 18'],
  ember:['M12 9H20V13Q30 19 24 27L20 29H12L8 27Q2 19 12 13Z','M16 15Q20 18 18 21L21 19Q23 26 16 27Q10 26 12 20L14 22Z'],
  gale:['M12 9H20V14L25 17L23 29H9L7 17L12 14Z','M11 20H19Q23 20 21 17Q20 16 19 17M11 23H17Q21 23 19 26Q18 27 17 26']
};
function flaskIcon(id){
  const [shape,seal]=recipes[id],color=potions[id].color;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','reward-icon flask-icon');svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<path d="M12 3H20V10H12Z" fill="#d4954c" stroke="#f7d68c"/>'+
    '<path d="'+shape+'" fill="#111d32" stroke="'+color+'" stroke-width="3" stroke-linejoin="round"/>'+
    '<path d="'+shape+'" fill="'+color+'" opacity=".62"/>'+
    '<path d="M10 8H22M11 12H21" stroke="#ffdf95" stroke-width="2.5" stroke-linecap="round"/>'+
    '<path d="'+seal+'" stroke="#fff9e8" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" fill="'+(['frost','gale'].includes(id)?'none':'#f8f7dc')+'"/>';
  return svg;
}
export function paintedRelic(id){
  if(typeof id==='string'&&id.startsWith('potion-')&&Object.hasOwn(recipes,id.slice(7)))return flaskIcon(id.slice(7));
  const key=Object.hasOwn(aliases,id)?aliases[id]:id;
  return paintedIcon(relics,key)||paintedIcon(supplies,key);
}
