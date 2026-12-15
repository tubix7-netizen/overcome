import {arts,elementalTraining,inscriptionSlot} from './arts.js';
import {relicMotif} from './biblical-loot.js';
import {equipmentWeapons,gearAppearance} from './gear-appearance.js';
import {maxGearLevel} from './gear-builds.js';
import {legendArt} from './legend-art.js';
import {paintedIcon,paintedRelic} from './item-art.js';
import {prepareIconArt} from './icon-art.js';
import {selectedTechnique} from './techniques.js';

const pathTones={fire:'fire',frost:'frost',light:'light',lightning:'light',burst:'light',tempo:'frost',pierce:'light',split:'light',control:'storm',unlock:'light',
  focus:'frost',saddle:'light',heart:'fruit',chalice:'fruit',river:'frost',branch:'fruit',dash:'frost',shield:'fruit'};
const graces={love:'tempo',joy:'burst',peace:'light',patience:'frost',kindness:'branch',goodness:'dash',faith:'heart',
  gentle:'focus',restraint:'shield',vigor:'heart',strength:'weapon',provision:'saddle',mercy:'heart',endurance:'shield',
  zeal:'fire',abundance:'chalice',radiance:'light',river:'river',recover:'heart',health:'shield',attack:'weapon'};
const runeEmblems=['light','echo','fire','frost','burst'];
const weaponTone={sword:'light',greatsword:'fire',bow:'frost',wand:'fruit',scales:'storm'};
const techniqueFrames=new Map([
  'crosscut','dawn-reprisal','pilgrim-guard','watchful-step',
  'bell-breaker','wheel-cleave','fault-hammer','iron-stance',
  'stone-step','anchor','gathering-standard','needle',
  'skyfall','crosswind-volley','feather-step','snare',
  'hunter-mark','trail-mark','verdict','confluence',
  'forked-verdict','grounding','condenser','repulse',
  'weighing-field','guardian-spirit','spirit-bloom','echo-seal',
  'attendant','relay','spirit-haste','spirit-lantern',
].map((id,index)=>[id,`${index%4*100/3}% ${Math.floor(index/4)*100/7}%`]));
const skillMotifs={id:'skill-motifs',columns:5,rows:5,keys:[
  'fire','frost','light','lightning','burst',
  'pierce','split','unlock','control','tempo',
  'focus','saddle','heart','chalice','river',
  'branch','dash','shield','echo','weapon',
  'pomegranate','grapes','oliveWreath','vellum','wheatsheaf'
]};
const awakeningMotifs={id:'skill-awakenings',columns:4,rows:3,keys:[
  'major-rift','major-gravity','major-stars','major-reprisal',
  'link-fault','link-orbit','link-refuge','link-collapse',
  'link-escort','link-scatter','discipline-script','discipline-counter'
]};
const blessingMotifs={love:'pomegranate',joy:'grapes',peace:'oliveWreath',patience:'vellum',provision:'wheatsheaf'};
const familyGroups={a:['watchman','scout','cantor'],b:['warder','kindler','wayfarer']};
const gearArtShapes={armor:['helm','armor','belt','boots','shield'],weapon:equipmentWeapons};
const familyArt=Object.fromEntries(Object.entries(familyGroups).flatMap(([rowGroup,families])=>
  Object.entries(gearArtShapes).map(([kind,shapes])=>{
    const id=`family-${kind}-${rowGroup}`;
    return [id,{id,columns:shapes.length,rows:families.length,keys:families.flatMap(family=>shapes.map(shape=>`${family}-${shape}`))}];
  })));
const equipmentArt={id:'equipment',columns:4,rows:4,keys:[
  'sword','greatsword','bow','wand',
  'scales','helm','armor','belt',
  'boots','shield','set-helm','set-armor',
  'set-belt','set-boots','set-shield','set-weapon'
]};
const trophyArt={id:'trophy',columns:4,rows:4,keys:[
  'nicolas','congregation','balak','balaam',
  'jezebel','sardis','philadelphia','laodicea',
  'old_self','harlot','ten_kings','eighth_king',
  'fallen_angel','dragon','serpent','sin'
]};
// The original atlas is fixed at 4×3 even when new designs are introduced.
const uniqueArt={id:'unique-gear',columns:4,rows:3,keys:[
  'lampblade','thunderCrown','pilgrimCoat','patientGirdle','stormSandals','dawnMirror',
  'splitEdge','dewHood','reedMail','cinderKnot','swiftSoles','stoneGate'
]};
const promotedWeapons=equipmentWeapons.filter(shape=>shape!=='sword');
const signatureWeaponArt={id:'signature-weapons',columns:promotedWeapons.length,rows:4,
  keys:['set','sin','lampblade','splitEdge'].flatMap(mark=>promotedWeapons.map(shape=>`${mark}-${shape}`))};
export function relicIcon(id){
  return paintedRelic(id)||paintedRelic(relicMotif(id))||paintedRelic('light');
}
export function setSkillArt(image,weapon,slot,actor={},technique=selectedTechnique(actor,slot)){
  if(!actor.mounted&&weapon==='scales'&&technique?.element){
    if(image.dataset.spell!==technique.id){
      image.dataset.spell=technique.id;
      image.style.setProperty('--spell-color',technique.color);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const path=document.createElementNS(svg.namespaceURI,'path');
      svg.setAttribute('viewBox','0 0 24 24');
      path.setAttribute('d',technique.icon);svg.append(path);image.replaceChildren(svg);
    }
    return;
  }
  if(image.dataset.spell){delete image.dataset.spell;image.replaceChildren()}
  const type=Object.hasOwn(arts,weapon)?weapon:'sword';
  const frame=actor.mounted?null:techniqueFrames.get(technique?.art||technique?.id);
  let variant=frame?'technique':'';
  if(actor.mounted)variant='mounted';
  else if(!frame&&type==='sword'){
    if(slot===1&&elementalTraining(actor,slot).element==='frost')variant='ice';
  }
  else if(!frame&&actor.evolved)variant='evolved';
  if(!frame)prepareIconArt(variant==='mounted'?'skill-mounted':variant?'skill-evolutions':'skills-'+type);
  const id=frame?(technique.art||technique.id):'';
  if(image.dataset.technique!==id){
    image.dataset.technique=id;
    image.style.backgroundPosition=frame||'';
  }
  if(image.dataset.weapon!==type)image.dataset.weapon=type;
  if(image.dataset.slot!==String(slot))image.dataset.slot=String(slot);
  if(image.dataset.variant!==variant)image.dataset.variant=variant;
}
export function skillArt(weapon,slot,actor,technique){
  const image=document.createElement('span');
  image.className='skill-art';image.setAttribute('aria-hidden','true');
  setSkillArt(image,weapon,slot,actor,technique);
  return image;
}
export function mountArt(weapon){
  prepareIconArt('skill-mounted');
  const image=document.createElement('span');
  image.className='reward-icon ability-art mounted-art';
  image.dataset.weapon=weapon;
  image.setAttribute('aria-hidden','true');
  return image;
}
function abilityArt(key,collection=skillMotifs){
  return paintedIcon(collection,key,'reward-icon ability-art')||
    paintedIcon(skillMotifs,'light','reward-icon ability-art');
}
export function gearIcon(slot,weapon,item){
  const {trophy,rar,family,motifWeapon,legend,imprint,level,metal,trim,accent,greater,unique}=gearAppearance(slot,weapon,item);
  const shape=slot==='weapon'?motifWeapon:slot;
  const group=familyGroups.a.includes(family)?'a':'b';
  const kind=slot==='weapon'?'weapon':'armor';
  const art=familyArt[`family-${kind}-${group}`];
  const classWeapon=slot==='weapon'&&shape!=='sword';
  const visual=rar==='set'&&!classWeapon?'set-'+slot:shape;
  const signature=unique||trophy||(rar==='set'?'set':null);
  const signatureArt=legendArt(unique,shape)||(classWeapon?paintedIcon(signatureWeaponArt,`${signature}-${shape}`):
    paintedIcon(uniqueArt,unique)||paintedIcon(trophyArt,trophy));
  const image=signatureArt||
    (family&&rar!=='set'&&paintedIcon(art,`${family}-${shape}`))||
    paintedIcon(equipmentArt,visual)||paintedIcon(equipmentArt,'sword');
  image.classList.add('gear-art');
  image.dataset.gearRarity=rar;
  image.dataset.gearLevel=String(level);
  if(trophy)image.dataset.gearTrophy=trophy;
  if(unique)image.dataset.gearUnique=unique;
  if(legend)image.dataset.gearLegend=legend;
  if(greater)image.dataset.gearGreater='true';
  image.style.setProperty('--gear-metal',metal);
  image.style.setProperty('--gear-trim',trim);
  image.style.setProperty('--gear-accent',accent);
  if(level)image.style.setProperty('--gear-forge',`${level/maxGearLevel*100}%`);
  const mark=!trophy&&paintedRelic(legend||imprint);
  if(mark){
    mark.classList.replace('reward-icon','gear-inscription');
    image.append(mark);
  }
  return image;
}
export function abilityIcon(choice,weapon){
  const card=choice.art||choice, path=card.path;
  if(card.spell)return {image:skillArt(weapon,card.techniqueSlot,{weapon},card.spell),tone:card.spell.element};
  if(card.mastery||card.transformation||card.formRefinement)return {image:skillArt(weapon,card.techniqueSlot,{weapon,evolved:card.evolved},{id:card.artTechnique}),tone:weaponTone[weapon]||'light'};
  if(card.technique)return {image:skillArt(weapon,card.techniqueSlot,{weapon},card.technique),tone:weaponTone[weapon]||'light'};
  const motif=card.behaviorIcon||choice.behaviorIcon;
  if(awakeningMotifs.keys.includes(path))return {image:abilityArt(path,awakeningMotifs),tone:card.tone||pathTones[motif]||'light'};
  if(motif)return {image:abilityArt(blessingMotifs[choice.id]||motif),tone:pathTones[motif]||'light'};
  if(path==='first'||path==='second')return {image:skillArt(weapon,path==='second'?1:0),tone:weaponTone[weapon]||'light'};
  if(path?.startsWith('rune')){
    const seat=Number(path.slice(4));
    if(seat<2)return {image:skillArt(weapon,inscriptionSlot(weapon,seat)),tone:weaponTone[weapon]||'light'};
    const key=runeEmblems[seat]||'light';
    return {image:abilityArt(key),tone:pathTones[key]||'light'};
  }
  const key=path?.split('-').at(-1)||graces[choice.id]||'branch';
  return {image:abilityArt(blessingMotifs[choice.id]||key),tone:pathTones[key]||'light'};
}
