import {rollFieldGear,claimFieldGear} from './equipment.js';
import {roomRandom} from './pilgrimage-economy.js';

// A pilgrimage can restart inside a save slot. The witness's record belongs to the slot.
export function antipasComplete(state){
  return state?.pergamumWitnessWon===true;
}

export function awardAntipasVictory(state,room){
  if(antipasComplete(state)||room.kind!=='antipasTrial'||!room.cleared)return;
  const item=rollFieldGear(state,roomRandom(room.layoutSeed,'antipas victory'),{quality:'legend'});
  const reward=claimFieldGear(state,item);
  if(!reward)return;
  room.witnessRewardId=item.id;
  state.pergamumWitnessWon=true;
  // Retreat restores the church-entry inventory. Protect this once-per-slot award there as well.
  const entry=state.run.entryLoadout;
  if(entry){
    claimFieldGear({run:entry},JSON.parse(JSON.stringify(item)));
    entry.gearSerial=Math.max(entry.gearSerial,state.run.gearSerial);
  }
}
