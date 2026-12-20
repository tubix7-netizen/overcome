// node tests/compare-paths53.mjs
// Meter targets do not fight back, move, guard or use boss phases. Measure the
// first four seconds as well as the whole run so that a saved cast, missed
// opening, or late cooldown isn't hidden by a single total.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';
import {labWeaveStats} from '../lab-weave.js';
import {finishers,fusionFor} from '../weave-paths.js';

function trial(targets,slots,policy){
  const meter=createLabMeter(targets,'sword');
  const room={lab:true,practiceDrill:true,labMeter:meter,spawn:{x:0,z:0},canWalk:()=>true};
  const hero={...room.spawn,angle:Math.PI,weapon:'sword',critChance:0,
    artUnlocks:{first:true,second:true,tempo:true},swordAttackOrigin:true,swordUtilityOrigin:true,
    ...labWeaveStats({weapon:'sword',link:{enabled:true,trigger:'rhythm',slots}},'chain')};
  let casts=0;
  const sim=createFight({hero,room,kind:'normal',training:true,
    onCue(c){if(c.kind==='skill'&&c.self)casts++}});
  const followUps=[];
  let previous,holding=false,opening,openFrames=0;
  // Every policy can act at 10 Hz on the same combat clock, without
  // cancelling recovery or changing the fighter's stats between actions.
  for(let frame=0;frame<25*60&&!meter.done;frame++){
    sim.update(1/60);
    if(meter.done)break;
    // Three simultaneous openings lasting a second are three target-seconds.
    for(const target of sim.actors)if(target!==hero&&target.exposedUntil>sim.elapsed)openFrames++;
    if(!opening&&meter.started!==null&&sim.elapsed-meter.started>=4){
      opening={dmg4:meter.score.total,mana4:Math.round(hero.mana)};
    }
    if(frame%6)continue;
    const h=sim.hud();
    const {ready,follow,result}=h.weave;
    if(result&&!previous)followUps.push(result.name);
    previous=result;
    if(holding){
      if(h.charge===3){assert(sim.attackUp());holding=false}
      continue;
    }
    if(hero.attackStage||sim.queuedControls)continue;
    const usable=i=>h.skillCooldowns[i]<=0&&h.mana>=h.skillCosts[i];
    if(policy==='cooldown'){
      const slot=[0,1].find(usable);
      if(slot!==undefined&&sim.useSkill(slot))continue;
    }else if(policy==='finish'||policy==='combine'){
      if(follow){
        // Keep fighting while the utility is cooling down. The combined
        // strategy can still use the charged finish on those rounds.
        if(policy==='combine'&&usable(1)&&sim.useSkill(1))continue;
        holding=sim.attackDown();
        continue;
      }
      if(ready&&usable(0)&&sim.useSkill(0))continue;
    }
    if(policy==='hold')holding=sim.attackDown();
    else if(sim.attackDown())assert(sim.attackUp());
  }
  assert(meter.done&&opening);
  const links=meter.score.links;
  assert(links.opened>=links.finish+links.fusion);
  assert.equal(links.finish+links.fusion,followUps.length);
  if(policy==='combine')assert.equal(followUps[0],fusionFor(...slots).name);
  if(policy==='finish')assert.equal(followUps[0],finishers[slots[0]].name);
  return {targets,slots:slots.join('+'),policy,...opening,dmg20:meter.score.total,
    gear20:meter.score.damage.gear,openSeconds:+(openFrames/60).toFixed(2),
    mana20:Math.round(hero.mana),casts,followUps:followUps.join(' / ')};
}

const original=Math.random,rows=[];
try{
  for(const count of [1,3]){
    let control;
    for(const slots of [['cantor','kindler'],['warder','scout']]){
      for(const policy of ['hold','cooldown','finish','combine']){
        let seed=53;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const run=trial(count,slots,policy);
        if(policy==='hold'){
          assert.equal(run.casts,0);
          assert.equal(run.gear20,0);
          control??=run.dmg20;
          assert.equal(run.dmg20,control,'Equipping links alone changed unlinked damage');
        }
        rows.push(run);
      }
    }
  }
}finally{Math.random=original}
// The pair with a static, narrow window wins on an isolated target.
// Holding three targets together until detonation should reverse the choice.
const chosen=n=>rows.filter(r=>r.targets===n&&r.policy==='combine');
const [thaw,pin]=chosen(1),[crowd,snipe]=chosen(3);
assert(pin.dmg20>thaw.dmg20&&crowd.dmg20>snipe.dmg20);
assert(rows.filter(r=>r.policy==='finish').every(r=>r.mana4>pin.mana4));
if(process.env.JSON)console.log(JSON.stringify(rows));
else console.table(rows);
