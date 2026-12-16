// Draw the same body as a regular escort, a captain and a boss. This also
// exercises the distinction between a titled guardian and a field captain.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {fieldEnemies} from '../field-enemies.js';
import {midBosses} from '../mid-bosses.js';

function spawn(role,rank,difficulty,kind='normal',champion=false,settings={}){
  const hero={x:0,z:0,hp:10000,maxHp:10000,weapon:'sword'};
  const wave=Object.assign([role],{champion});
  const room={id:1,layoutSeed:1,canWalk:()=>true,bellStage:{waves:[wave],...settings.bell},openingDrill:settings.openingDrill};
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
  const progress=Math.min(1,rank/7);
  const strength=1.5+1.5*progress,lifeScale=1.35+1.05*progress+1.10*progress**2;
  const bossPower=1.35+1.05*progress,bossHealth=1.15+.57*progress+.78*progress**2;
  const [health,,base,,wind,delay]=fieldEnemies.demetrius.body;
  const escort=spawn('demetrius',rank,difficulty);
  assert(!escort.boss&&!escort.eliteMoves&&!escort.title);
  assert.equal(escort.maxHp,Math.round(Math.round(health*hp)*lifeScale));
  close(escort.damage,base*attack*strength);
  close(escort.wind,wind);
  close(escort.recovery,delay*recovery*(.88-.13*progress));

  const captain=spawn('demetrius',rank,difficulty,'normal',true);
  assert(!captain.boss&&captain.title&&captain.eliteMoves.length===3);
  assert.equal(captain.maxHp,Math.round(escort.maxHp*2.15+56*hp*lifeScale));
  close(captain.damage,escort.damage*1.32);
  close(captain.recovery,escort.recovery);

  const [life,,power,,tell,reset]=midBosses.mb_false_apostle.body;
  const guard=spawn('mb_false_apostle',rank,difficulty,'elite');
  assert(guard.title&&guard.midBoss&&guard.boss&&!guard.eliteMoves);
  assert.equal(guard.maxHp,Math.round(Math.round(Math.round(life*hp*endurance)*1.12)*bossHealth));
  close(guard.damage,power*attack*damage*1.23*bossPower);
  close(guard.wind,tell);
  close(guard.recovery,reset*recovery*.90*(.94-.10*progress));

  const leader=spawn('nicolas',rank,difficulty,'boss');
  const bonus=1+late*Math.max(0,Math.min(rank-2,5));
  assert.equal(leader.maxHp,Math.round(Math.round(Math.round(1440*hp*endurance*bonus)*(1.10+.06*progress))*bossHealth));
  close(leader.damage,9*attack*damage*(1.22+.08*progress)*bossPower);
  close(leader.recovery,1.22*recovery*.90*(.94-.1*progress));
  for(const [role,value] of [['balak',9],['balaam',7],['ten_kings',5],['fallen_angel',6]]){
    const foe=spawn(role,rank,difficulty,'boss');
    close(foe.damage,value*attack*damage*1.18*(1+.8*(bossPower-1)));
  }
}
// Daily bells and seven sanctuaries have a fixed loadout. Neither uses
// the late campaign gear curve. The opening parry lesson is unchanged.
{
  const [hp,,damage]=fieldEnemies.demetrius.body;
  const opening=spawn('demetrius',0,'normal','normal',false,{openingDrill:true});
  assert.equal(opening.hp,Math.round(hp*1.28));
  close(opening.damage,damage*1.28);
  for(const bell of [{meter:30},{meter:30,round:6}]){
    const actor=spawn('demetrius',7,'normal','normal',false,{bell});
    assert.equal(actor.hp,Math.round(Math.round(hp*1.28*1.805)*1.35));
    close(actor.damage,damage*1.28*1.525*1.5);
  }
}
console.log('Enemy stat budgets passed for escorts, captains, guardians, solo and group bosses.');
