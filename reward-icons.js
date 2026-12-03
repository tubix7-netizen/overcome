import {arts,inscriptionSlot} from './arts.js';
import {gearRelicMotif,gearWeaponShape,relicMotif} from './biblical-loot.js';

const glyphs={
  echo:'M13 5a7 7 0 1 1-2 13M10 8a4 4 0 1 1-1 8m-6-4h4m-2-2v4',
  cinder:'M3 21 17 6m-9 9C8 9 12 4 21 3c.2 9-4 14-11 14m4-6h4m-6 3h4',
  prism:'M12 3 4 19h16L12 3Zm0 0v16M2 10l6 1m8 1 6-4m-5 7 5 2',
  sling:'M3 5c3 1 5 3 7 7m-7 7c3-1 5-3 7-7m0 0q4-6 9-1m-9 1q4 6 9 1m0-2v2',
  trumpet:'m3 14 4-4 6-1 5-5 3 3-5 5-1 6-4 4m-1-11 5 5M5 13l6 6',
  locks:'M7 4c-7 6 6 9 0 16M12 3c-7 6 6 10 0 18m5-17c-6 6 6 10 0 16',
  mannaJar:'M8 3h8m-9 3h10m-9 0v3q-5 2-5 6v2q0 4 5 4h8q5 0 5-4v-2q0-4-5-6V6M8 15h8m-4-2v4',
  dove:'M3 14c5-1 6-5 11-8l3 3 4 1-4 1c-1 6-7 9-13 6l2-2zm7-1 2-5 6-5m-5 15 3 2',
  almond:'M4 22 17 4M8 16c-5-2-5-5-4-7 4 1 6 3 4 7Zm4-5c0-4 3-6 7-6 0 4-3 6-7 6Zm3 3c3-3 6-2 7 0-2 3-5 4-7 0Z',
  linen:'M5 4h14a2 2 0 0 1 0 4H7v12h12a2 2 0 0 0 0-4h-3M5 4a2 2 0 0 0 0 4h2m3 4h6',
  lampOil:'M3 16h9l6-4 3 3-5 5H6l-3-4Zm6 0v-3m9-4c-3 1-6-2-2-6 0 2 3 3 2 6Z',
  ramHorn:'M4 5c14 0 20 5 15 12-3 4-8 1-7-3 1-3 5-3 6-1M4 3v5m3-3v4',
  clay:'M4 5 16 3l5 7-5 10-4-4-6 4-1-7-3-2 2-6Zm3 5 6-2 2 3-4 3',
  staff:'M7 21 14 7c2-4 6-4 6-1 0 2-2 3-3 2m-5 4-4-2m6-1-4-2',
  pearl:'M4 17c-6-5 0-12 7-12s13 6 9 11l-6 4H8Zm4-2a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z',
  pitcher:'M9 3h6v4l3 3v8l-3 3H8l-3-3v-6l4-5Zm6 5c6-2 9 6 3 7M7 15h8',
  plumb:'M2 5h20M12 5v8m0 0 4 4-4 5-4-5Z',
  hyssop:'M4 22 18 3m-9 13c-5-1-5-5-4-7 4 1 5 4 4 7zm4-5c-2-5 1-8 4-8 1 4-1 7-4 8zm-1 4c4-4 7-4 9 0-3 2-6 2-9 0Z',
  sandal:'M5 18c0-5 2-7 6-8 2-1 2-5 5-5s4 3 4 6c0 5-7 9-12 9H5Zm2-4 8 3m-3-8 7 3m-7-3-3 7',
  lampstand:'M6 22h12m-6 0V9m-5 8-3-4V9m13 8 3-4V9M2 8h4m12 0h4m-12 0h4m-2-2C8 4 13 3 12 1c3 2 4 5 0 5',
  gold:'M7 9a5 5 0 1 1 8 4m2-8 4 3m-1 5a5 5 0 1 1-8 6m-1 2-4-3m2-8 2-3m5 11 2-3',
  weapon:'M3 21 17 5l4-2-2 5L7 20m-3-8 8 8',
  greatsword:'M3 21 15 4l6-1-1 6L6 21M4 13l8 7m1-5L18 6',
  bow:'M4 20C6 6 13 4 21 3 20 12 16 18 4 20Zm0 0L21 3M5 8h6v5',
  wand:'M4 21 16 7m-2-3 3-2 4 2v4l-4 2-3-2Zm-8 14 4 3m1-9 3 2',
  scales:'M12 3v17M5 21h14M5 8h14m-14 0-3 7h6Zm14 0-3 7h6Z',
  helm:'M4 16v-5a8 8 0 1 1 16 0v5l-5 4-1-6 4-2-6-2-6 2 4 2-1 6Zm8-12v6',
  armor:'m8 4 4 3 4-3 5 4-3 4-2-1 1 9-5 2-5-2 1-9-2 1-3-4Zm0 6 4 3 4-3',
  belt:'M3 8q9 4 18 0v8q-9 4-18 0Zm6 2h6v7H9Zm3 4h1',
  boots:'m7 4 9 1-2 8 5 3 2 3H6l-2-2 3-4Zm-1 12h9m-7-7h6',
  shield:'m12 3 8 3v6c0 4-3 7-8 10-5-3-8-6-8-10V6Zm0 3v12m-5-9 5-2 5 2',
  fire:'M13 2c.2 5 6 7 6 13a7 7 0 1 1-14 0c0-3 1-5 4-7 0 3 1 4 2 4 2-3 3-5 2-10Zm0 13c3 3 1 6-1 6-2 0-3-3 1-6Z',
  frost:'M12 2v20M3 7l18 10M3 17 21 7M9 3l3 3 3-3M9 21l3-3 3 3M4 5l1 4-4 1m22 4-4 1 1 4m0-14-1 4 4 1M1 14l4 1-1 4',
  light:'M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3ZM4 4l3 3m10 10 3 3M4 20l3-3m10-10 3-3',
  lightning:'m13 2-9 12h7l-1 8 10-12h-7l1-8Z',
  pierce:'M2 12h19m-5-5 5 5-5 5M8 5v14m5-14v14',
  split:'M12 21v-8m0 0L4 5m8 8 8-8M4 10V5h5m6 0h5v5',
  unlock:'M8 10V7a4 4 0 0 1 7.4-2M6 10h12v10H6zM12 14v3',
  control:'M12 3v9l4 2M6 21h12M4 12a8 8 0 1 1 16 0',
  burst:'M12 3 9 8l-6 1 4 5-1 6 6-3 6 3-1-6 4-5-6-1-3-5ZM12 1v2m0 17v3M1 12h2m18 0h2',
  tempo:'M6 3h12v3c0 3-2 4-5 6 3 2 5 3 5 6v3H6v-3c0-3 2-4 5-6C8 10 6 9 6 6Zm2 17 4-4 4 4',
  focus:'M12 3v4m0 10v4M3 12h4m10 0h4m-9-5a5 5 0 1 1 0 10 5 5 0 1 1 0-10Z',
  saddle:'M4 9h8l3-4 4 3-2 5 4 2v3H3v-4l3-2Zm3 9v3m9-3v3',
  heart:'M12 21 4 13C-2 7 7 2 12 8c5-6 14-1 8 5Z',
  chalice:'M6 4h12v4c0 4-3 6-6 6s-6-2-6-6Zm6 10v6m-4 1h8M6 6H3v2c0 3 2 4 4 4m11-6h3v2c0 3-2 4-4 4',
  river:'M2 7c4-4 6 4 10 0s6 4 10 0M2 12c4-4 6 4 10 0s6 4 10 0M2 17c4-4 6 4 10 0s6 4 10 0',
  branch:'M4 21 19 5m-9 9C5 13 4 8 4 6c5 1 8 4 6 8Zm4-4c-1-5 2-7 6-7 0 4-2 7-6 7Zm-2 3c4-4 7-3 9 0-3 3-6 3-9 0Z',
  dash:'M2 6h7m-7 6h5m-5 6h7M12 5l8 7-8 7m4-14 8 7-8 7',
  horn:'M3 5c-1 11 4 17 12 14 5-2 7-6 6-13l-7 1c.6 5-2 8-5 8-3 0-4-4-4-11Zm12 2 6-1m-4 2 4 1',
  jar:'M8 3h8v3h-1v3l5 4v4c0 3-2 4-5 4H9c-3 0-5-1-5-4v-4l5-4V6H8ZM5 14h14',
  oilFlask:'M9 3h6v3h-1v4l4 4v4l-3 3H9l-3-3v-4l4-4V6H9Zm6 8c4-3 8 1 5 5l-3 1m-5-3c-3 3-2 5 0 5s3-2 0-5Z',
  olive:'M4 21 20 5m-8 8c-6 0-7-2-8-7 5 1 7 3 8 7Zm0 0c4-5 7-5 10-4-2 3-5 5-10 4Z',
  linenCloth:'M4 4 20 3l1 15-4 3-4-1-4 1-5-3Zm4 1 1 13m7-13 1 13',
  lamp:'M5 21h14m-7 0V6m-7 5c0 4 2 6 7 6s7-2 7-6M3 10h4m10 0h4m-9-9c4 4 1 5 0 5-2 0-3-2 0-5Z',
  censer:'M12 3 4 14h16L12 3Zm-7 12 3 5h8l3-5M7 21h10m-6-10 1 2 1-2',
  mantle:'m8 3 4 3 4-3 3 4 3 13-7-1-3 2-3-2-7 1L5 7Zm3 4-3 12m5-12 3 12',
  jaw:'M3 5c-1 10 3 16 11 16l6-4 1-5-3-2-2 4-5 1-2-2-2-1V9L3 5Zm5 10 1 3m3-2 1 3m3-4 2 2',
  lyre:'M7 4c-3 1-4 4-3 7 1 4 4 8 8 9 4-1 7-5 8-9 1-3 0-6-3-7m-10 0h10m-8 1v12m3-12v14m3-14v12',
  flintKnife:'m3 21 5-8 4 3-6 6Zm5-8L19 3l3 1-4 9-6 3Zm4 3 7-11',
  hailStaff:'m4 21 10-9m-3-4 4-6 5 2 2 5-6 5Zm4-5 1 10m-4-5 9 2',
  measuringReed:'m4 21 16-17M7 18l-3-2m7-2-3-3m7-1-3-3m6-1-2-3',
  ironRod:'m4 21 15-17 2 2L6 23Zm9-10 2 2m2-7 2 2m-11 7 2 2',
  morningStar:'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3Zm0 5v10m-5-5h10',
  sevenStars:'M12 2v4m-2-2h4M4 7v4m-2-2h4m14-2v4m-2-2h4M5 15v4m-2-2h4m12-2v4m-2-2h4m-9 1v4m-2-2h4m-2-10v4m-2-2h4',
  crown:'m3 7 5 4 4-7 4 7 5-4-2 11H5Zm3 11v3h12v-3',
};
const pathTones={fire:'fire',frost:'frost',light:'light',lightning:'light',burst:'light',tempo:'frost',pierce:'light',split:'light',control:'storm',unlock:'light',
  focus:'frost',saddle:'light',heart:'fruit',chalice:'fruit',river:'frost',branch:'fruit',dash:'frost',shield:'fruit'};
const graces={love:'tempo',joy:'burst',peace:'light',patience:'frost',kindness:'branch',goodness:'dash',faith:'heart',
  gentle:'focus',restraint:'shield',vigor:'heart',strength:'weapon',provision:'saddle',mercy:'heart',endurance:'shield',
  zeal:'fire',abundance:'chalice',radiance:'light',river:'river',recover:'heart',health:'shield',attack:'weapon'};
const runeEmblems=['light','echo','fire','frost','burst'];
const weaponTone={sword:'light',greatsword:'fire',bow:'frost',wand:'fruit',scales:'storm'};
const familyMarks={watchman:'shield',scout:'dash',cantor:'lightning',warder:'shield',kindler:'fire',wayfarer:'dash'};
const ns='http://www.w3.org/2000/svg';

function icon(key,path=glyphs[key]||glyphs.light){
  const svg=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','reward-icon');svg.dataset.symbol=key;
  shape.setAttribute('d',path);svg.append(shape);
  return svg;
}
export function relicIcon(id){
  const key=relicMotif(id);
  return icon(Object.hasOwn(glyphs,key)?key:'light');
}
export function skillArt(weapon,slot){
  const image=document.createElement('span');
  image.className='skill-art';image.dataset.weapon=Object.hasOwn(arts,weapon)?weapon:'sword';
  image.dataset.slot=String(slot);image.setAttribute('aria-hidden','true');
  return image;
}
export function gearIcon(slot,weapon,item){
  const shape=slot==='weapon'?gearWeaponShape(item,weapon):slot;
  const itemShape=Object.hasOwn(glyphs,shape)?shape:'weapon';
  const relic=gearRelicMotif(item);
  const hasRelic=Boolean(relic&&Object.hasOwn(glyphs,relic));
  const image=icon(hasRelic?relic:itemShape);
  const badge=hasRelic?itemShape:item?.rar==='set'?'light':familyMarks[item?.family];
  if(badge){
    image.firstElementChild.setAttribute('transform','translate(0 4) scale(.8)');
    const mark=document.createElementNS(ns,'path');
    mark.setAttribute('d',glyphs[badge]);mark.setAttribute('transform','translate(14 1) scale(.38)');
    mark.setAttribute('stroke-width','2.7');image.append(mark);
  }
  return image;
}
export function abilityIcon(choice,weapon){
  const motif=choice.art?.behaviorIcon||choice.behaviorIcon;
  if(motif&&Object.hasOwn(glyphs,motif))return {image:icon(motif),tone:pathTones[motif]||'light'};
  const path=choice.art?.path;
  let key=graces[choice.id]||'branch',artIndex=-1;
  if(path?.startsWith('rune')){
    const seat=Number(path.slice(4));
    key=runeEmblems[seat]||'light';
    artIndex=inscriptionSlot(weapon,seat);
    if(seat<2)return {image:icon(weapon+'-'+path,(arts[weapon]||arts.sword).icons[artIndex]),tone:weaponTone[weapon]};
  }else if(path)key=path.split('-').at(-1);
  if(key==='first'||key==='second'){
    artIndex=key==='second'?1:0;
    return {image:icon(weapon+'-'+key,(arts[weapon]||arts.sword).icons[artIndex]),tone:weaponTone[weapon]};
  }
  return {image:icon(key),tone:pathTones[key]||'light'};
}
