import assert from 'node:assert/strict';
import {newGame} from '../journey.js';
import {claimFieldGear,rollFieldGear,equipItem,equipmentLook,gearStats} from '../equipment.js';
import {equipmentWeapons} from '../gear-appearance.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {labCatalog,labEquipmentLook,labSetEffects,labPowers,labWeaponLook,selectLabPower} from '../lab-gear.js';
import {motionClip} from '../motion-stage.js';
import {voyageGear} from '../voyage-gear.js';

for(const guest of [true,false]){
  const state=newGame();
  if(!guest)for(const [unique,quality] of [['lampblade','legend'],['reedMail','epic']]){
    const item=claimFieldGear(state,rollFieldGear(state,roomRandom(987,unique),{quality,unique}));
    assert(equipItem(state,item.id));
  }
  const base=Object.freeze(equipmentLook(state)),stats=gearStats(state),record=JSON.stringify(state);
  for(const weapon of equipmentWeapons){
    const lab={weapon};
    selectLabPower(lab,'beacon');
    assert.equal(labWeaponLook(lab,base),base);
    for(const [id,gear] of Object.entries(voyageGear)){
      if(gear.slot!=='weapon')continue;
      selectLabPower(lab,id);
      assert.deepEqual(labPowers(lab),['beacon',id]);
      const look=labWeaponLook(lab,base);
      assert.equal(look.weapon.unique,id);
      assert.equal(look.weapon.rar,gear.rar);
      assert.equal(look.weapon.motifWeapon,weapon);
      assert.equal(look.weapon.accent,gear.finish[2]);
      assert.equal(look.armor,base.armor);
      if(id==='tideBell'){
        const clip=motionClip({weapon,look,lab:true},'combo');
        assert.deepEqual(clip.at(6).look,look);
      }
    }
    selectLabPower(lab,lab.trials.weapon);
    assert.equal(labWeaponLook(lab,base),base);
    for(const id of ['beacon','toString','unknown']){
      assert.equal(labWeaponLook({weapon,trials:{weapon:id}},base),base);
    }
  }
  assert.deepEqual(equipmentLook(state),base);
  assert.deepEqual(gearStats(state),stats);
  assert.equal(JSON.stringify(state),record);
}
console.log('Lab weapon appearances, class changes, motion previews and unchanged saves passed.');

// Slot/rarity filters, searches and set previews are strictly view state.
const lab={weapon:'sword',trials:{},trialSet:'ruth'};
const effectsBefore=labSetEffects(lab,{maxHp:100});
assert.equal(effectsBefore.setCounts.ruth,3);
assert.equal(labCatalog(lab).rows.length,113);
assert.deepEqual(labCatalog(lab).counts,{all:113,legend:56,epic:46,set:11,picked:1});
lab.gearShelf='epic';lab.gearFilter='weapon';
assert(labCatalog(lab).rows.every(row=>row.design.slot==='weapon'&&row.design.rar==='epic'));
lab.gearFilter='all';lab.gearShelf='legend';lab.gearQuery=' 밀물 의종  ';
assert.deepEqual(labCatalog(lab).rows.map(row=>row.design.id),['tideBell']);
lab.gearQuery='모아치기';assert(labCatalog(lab).rows.length>1);
lab.gearQuery='__unknown__';assert.equal(labCatalog(lab).rows.length,0);
assert.deepEqual(labSetEffects(lab,{maxHp:100}),effectsBefore);
lab.gearShelf='set';lab.gearQuery='흡혈';
const ruth=labCatalog(lab).rows.find(row=>row.design.id==='ruth');
assert(ruth.on&&ruth.design.bonuses[1].effect.includes('흡혈'));
selectLabPower(lab,'compass');
assert.equal(labSetEffects(lab,{maxHp:100}).setCounts.ruth,2);
assert.equal(labEquipmentLook(lab,{}).belt.unique,'compass');
lab.gearQuery='';lab.gearShelf='picked';
assert.deepEqual(labCatalog(lab).rows.map(row=>row.design.id),['compass','ruth']);
selectLabPower(lab,'compass');
assert.equal(labEquipmentLook(lab,{}).belt.set,'ruth');
console.log('Lab search, rarity, slot, selected gear and set overlap checks passed.');
