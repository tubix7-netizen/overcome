import assert from 'node:assert/strict';
import {sample} from './motion-rig.mjs';
import {uniqueGear} from '../unique-gear.js';
import {gearAppearance,equipmentWeapons} from '../gear-appearance.js';
import {covenantGear} from '../covenant-gear.js';
const slots=['weapon','helm','armor','belt','boots','shield'];
let max=0,min=Infinity;
for(const weapon of equipmentWeapons)for(const rar of ['legend','epic'])for(let i=0;i<5;i++){
 const look={};
 slots.forEach((slot,j)=>{
   const id='covenant'+(rar==='legend'?'L':'H')+(1+j*5+i);
   look[slot]=gearAppearance(slot,weapon,{slot,rar,unique:id,level:5});
 });
 for(const gender of ['female','male']){
   const actor={role:'hero',weapon,look,gender,x:0,z:0,angle:.3,phase:.18,attack:.63,attackStage:'strike',attackPhase:.4};
   const frame=sample(actor,.2);
   max=Math.max(max,frame.vertices);min=Math.min(min,frame.vertices);
   assert(frame.vertices<24000);
 }
}
console.log('Full new gear: 100 class/rarity/body combinations, '+min+'–'+max+' mesh vertices per character.');
