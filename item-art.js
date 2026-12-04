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

export function paintedRelic(id){
  const key=Object.hasOwn(aliases,id)?aliases[id]:id;
  return paintedIcon(relics,key)||paintedIcon(supplies,key);
}
