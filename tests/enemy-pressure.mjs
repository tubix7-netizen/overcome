// Draw the same body as a regular escort, a captain and a boss. This also
// exercises the distinction between a titled guardian and a field captain.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {fieldEnemies} from '../field-enemies.js';
import {midBosses} from '../mid-bosses.js';

function spawn(role,rank,difficulty,kind='normal',champion=false){
  const hero={x:0,z:0,hp:10000,maxHp:10000,weapon:'sword'};
  const wave=Object.assign([role],{champion});
  const room={id:1,layoutSeed:1,canWalk:()=>true,bellStage:{waves:[wave]}};
  const f=createFight({hero,room,church:'ephesus',kind,training:true,rank,difficulty});
  for(let i=0;i<90;i++){
    f.update(1/60);
    const e=f.actors.find(a=>a.role===role);
    if(e)return e;
  }
  assert.fail('Missing '+role);
}
function close(actual,expected){
  assert(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
}
for(const [difficulty,scale,endurance,damage,late] of [
  ['normal',1.28,1.65,1.13,0],['hard',1.63,1.78,1.18,.04],['truth',2,1.84,1.23,.06]
])for(const rank of [0,3,7,10]){
  const hp=scale*(1+.115*rank),attack=scale*(1+.075*rank),recovery=1/(1.12+.14*scale);
  const [health,,base,,wind,delay]=fieldEnemies.demetrius.body;
  const escort=spawn('demetrius',rank,difficulty);
  assert(!escort.boss&&!escort.eliteMoves&&!escort.title);
  assert.equal(escort.maxHp,Math.round(health*hp));
  close(escort.damage,base*attack);
  close(escort.wind,wind);
  close(escort.recovery,delay*recovery);

  const captain=spawn('demetrius',rank,difficulty,'normal',true);
  assert(!captain.boss&&captain.title&&captain.eliteMoves.length===3);
  assert.equal(captain.maxHp,Math.round(escort.maxHp*2.15+56*hp));
  close(captain.damage,escort.damage*1.32);
  close(captain.recovery,escort.recovery);

  const [life,,power,,tell,reset]=midBosses.mb_false_apostle.body;
  const guard=spawn('mb_false_apostle',rank,difficulty,'elite');
  assert(guard.title&&guard.midBoss&&guard.boss&&!guard.eliteMoves);
  assert.equal(guard.maxHp,Math.round(Math.round(life*hp*endurance)*1.12));
  close(guard.damage,power*attack*damage*1.23);
  close(guard.wind,tell);
  close(guard.recovery,reset*recovery*.90);

  const progress=Math.min(1,rank/7);
  const leader=spawn('nicolas',rank,difficulty,'boss');
  const bonus=1+late*Math.max(0,Math.min(rank-2,5));
  assert.equal(leader.maxHp,Math.round(Math.round(1440*hp*endurance*bonus)*(1.10+.06*progress)));
  close(leader.damage,9*attack*damage*(1.22+.08*progress));
  close(leader.recovery,1.22*recovery*.90);
  for(const [role,value] of [['balak',9],['balaam',7],['ten_kings',5],['fallen_angel',6]]){
    const foe=spawn(role,rank,difficulty,'boss');
    close(foe.damage,value*attack*damage*1.18);
  }
}
console.log('Enemy stat budgets passed for escorts, captains, guardians, solo and group bosses.');
