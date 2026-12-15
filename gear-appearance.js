import {gearWeaponShape} from './biblical-loot.js';
import {maxGearLevel} from './gear-builds.js';
import {gearSetOf} from './gear-catalog.js';
import {uniqueGearDesign} from './unique-gear.js';

export const equipmentWeapons=['sword','greatsword','bow','wand','scales'];
const familyAccent={
  watchman:'#c77850',scout:'#9bc584',cantor:'#b5a0eb',
  warder:'#7398de',kindler:'#f1a369',wayfarer:'#79c6b9'
};
const rarityFinish={
  common:[0,'#8f6c48','#c49c6c'],rare:[1,'#a1b0c1','#e5f3fc'],epic:[2,'#7c8abf','#e2dcff'],
  legend:[3,'#cb9b58','#ffe7aa'],set:[3,'#dbb364','#fff2cd'],
  transcend:[3,'#9c2f3a','#ffb0a0'],origin:[3,'#e8f6ff','#9ff3ff']
};
const legendAccent={
  mantle:'#d69bc9',jaw:'#f2e2b9',flint:'#d0dfe5',brazier:'#ff9f57',
  psalm:'#eabf71',hail:'#8ccde9',star:'#ffe2a3',watch:'#ef9779',
  reed:'#c3c997',kiln:'#dd836b',spirit:'#aba5eb',balm:'#9dccb4'
};
const trophyFinish={
  nicolas:['#9c6a43','#ffd188','#c483bd'],congregation:['#a7794d','#eed3a2','#b7493e'],
  balak:['#a07a4e','#e6be8d','#a171be'],balaam:['#72523a','#c69b66','#b29170'],
  jezebel:['#697b73','#bec9b2','#77b1a5'],sardis:['#74869d','#edc28b','#668ed6'],
  philadelphia:['#a2794f','#e5c298','#819bef'],laodicea:['#995647','#ecc385','#95d2e7'],
  old_self:['#a4b1c3','#e4f4f7','#9acfdd'],harlot:['#93704f','#e4c08b','#ae6867'],
  ten_kings:['#9e794c','#e3bf80','#a75845'],eighth_king:['#c6bda7','#f2d593','#fbf0cd'],
  fallen_angel:['#784555','#d79caf','#bc6078'],dragon:['#ad6e49','#e8ad6e','#d87562'],
  serpent:['#a19271','#d6cbab','#8db197'],sin:['#a1b6c9','#ebf9ff','#a4c5fb']
};

export function armorAppearanceFamily(piece){
  if(!piece)return null;
  if(piece.unique==='pilgrimCoat')return 'wayfarer';
  if(piece.unique==='reedMail')return 'scout';
  if(piece.trophy==='ten_kings')return 'watchman';
  if(piece.trophy==='balak')return 'cantor';
  if(piece.rar==='set')return 'set';
  return Object.hasOwn(familyAccent,piece.family)?piece.family:'watchman';
}

// A stable visual identity from the existing save fields, shared by the item art and the wearer.
export function gearAppearance(slot,currentWeapon,item){
  const design=uniqueGearDesign(item);
  const rar=Object.hasOwn(rarityFinish,item?.rar)?item.rar:'common';
  const family=design?.family||(Object.hasOwn(familyAccent,item?.family)?item.family:null);
  const trophy=Object.hasOwn(trophyFinish,item?.trophy)?item.trophy:null;
  const legend=Object.hasOwn(legendAccent,item?.legend)?item.legend:null;
  const imprint=Object.hasOwn(legendAccent,item?.imprint)?item.imprint:null;
  const [grade,baseMetal,baseTrim]=rarityFinish[rar];
  const set=gearSetOf(item);
  const setFinishes={ruth:['#6d7441','#f6d592','#bde68d'],esther:['#79558c','#ffe4b4','#dcafff'],nehemiah:['#52616e','#d8e6ed','#a2d8ff'],deborah:['#984e47','#ffdb9f','#ffa76b'],paul:['#367b83','#d6f5ea','#69e7cf']};
  const [metal,trim,accent]=design?.finish||setFinishes[set]||trophyFinish[trophy]||[baseMetal,baseTrim,
    rar==='set'?'#7ff09a':legendAccent[legend??imprint]||familyAccent[family]||baseTrim];
  const offeredWeapon=gearWeaponShape(item,currentWeapon);
  const validWeapon=[offeredWeapon,currentWeapon].find(weapon=>equipmentWeapons.includes(weapon));
  const motifWeapon=slot==='weapon'?validWeapon||'sword':null;
  const level=Math.min(maxGearLevel,Math.max(0,Math.floor(Number(item?.level)||0)));
  return {rar,family,trophy,legend,imprint,set,motif:design?.motif,grade,metal,trim,accent,motifWeapon,level,unique:design?item.unique:null,
    greater:item?.greater===true||(Array.isArray(item?.aff)&&item.aff.some(affix=>affix?.greater===true))};
}
