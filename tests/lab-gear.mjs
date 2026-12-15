import assert from 'node:assert/strict';
import {newGame} from '../journey.js';
import {claimFieldGear,rollFieldGear,equipItem,equipmentLook,gearStats} from '../equipment.js';
import {equipmentWeapons} from '../gear-appearance.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {labPowers,labWeaponLook,selectLabPower} from '../lab-gear.js';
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
