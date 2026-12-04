import assert from 'node:assert/strict';
import {awardAmbush,chooseEncounter,committedEncounterChoice,encounterBattle,encounterIds,encounterOptions,ordealEncounterId} from '../encounters.js';
import {createFight} from '../fight.js';

const id=ordealEncounterId;
const phases=()=>({phase:'map',gold:10,goldDust:2,potions:1,wardPotions:0});
const feature=()=>({kind:'ordeal',event:{id,status:'ready'}});
const tick=(sim,number=1)=>{for(let i=0;i<number;i++)sim.update(1/60)};

assert(!encounterIds.includes(id),'this chamber has a separate placement path');
{
  const run=phases(),room=feature(),before={...run};
  assert.deepEqual(encounterOptions(run,room.event,80).choices.map(q=>[q.id,q.available]),[['sweep',true],['stand',true],['leave',true]]);
  assert(chooseEncounter(run,room.event,'stand',80)?.battle);
  assert.equal(run.phase,'combat');
  assert.equal(room.event.committed,'stand');
  assert.deepEqual({...run,phase:'map'},before,'opting in changes no inventory');
  const loaded=JSON.parse(JSON.stringify(room));
  loaded.event.status='ready';
  run.phase='map';
  assert.equal(committedEncounterChoice(id,loaded.event.committed),'stand');
  assert.equal(committedEncounterChoice(id,'bogus'),undefined);
  assert.deepEqual(encounterOptions(run,loaded.event,80).choices.map(q=>[q.id,q.available]),[['sweep',false],['stand',true],['leave',true]]);
  assert.equal(chooseEncounter(run,loaded.event,'sweep',80),null);
  assert(chooseEncounter(run,loaded.event,'stand',80)?.battle);
  assert.deepEqual({...run,phase:'map'},before,'retrying the chosen trial adds no reward');
  loaded.event.status='ready';
  run.phase='map';
  assert(chooseEncounter(run,loaded.event,'leave',80)?.skipped);
  assert.deepEqual(loaded.event,{id,status:'spent'});
  assert.equal(encounterBattle(loaded.event),null);
  assert.equal(awardAmbush(run,loaded),null);
  assert.deepEqual(run,before,'the skipped trial awards nothing');
  assert.equal(chooseEncounter(run,loaded.event,'stand',80),null);
  assert.equal(encounterBattle({id,committed:'__proto__'}),null);
}

for(const [choice,waves,wardens,rewards] of [
  ['sweep',[['shade','shade','shade','wisp','wisp','wisp']],0,[56,2,1,2]],
  ['stand',[['warden','wisp'],['warden','seer']],2,[0,1,0,6]]
]){
  const run=phases(),room=feature();
  assert(chooseEncounter(run,room.event,choice,10)?.battle);
  const offer=encounterBattle(room.event);
  const hero={x:0,z:0,weapon:'scales',maxHp:250,hp:250,attackBonus:140};
  const seen=[],blocks=[];
  let wins=0,losses=0;
  const sim=createFight({hero,room:{ordeal:choice,canWalk:()=>true},kind:'ordeal',rank:1,church:'sardis',
    onCue(cue){
      if(cue.kind==='block'&&sim.actors.some(e=>e.role==='warden'&&e.hp>0&&e.x===cue.x&&e.z===cue.z))blocks.push(sim.hud().wave);
    },
    onWin(result){assert(result.hp>0);wins++;assert(awardAmbush(run,room))},onLose(){losses++}});
  assert.equal(sim.hud().waves,waves.length);
  for(let frame=0;frame<1800&&sim.locked;frame++){
    const live=sim.actors.filter(actor=>actor!==hero&&actor.hp>0&&!actor.ally);
    if(live.length&&sim.hud().wave>seen.length){
      seen.push(live.map(actor=>actor.role));
      live.forEach((actor,i)=>{
        assert.equal(Boolean(actor.ward),choice==='stand'&&actor.role==='warden');
        assert(!actor.boss);
        Object.assign(actor,{x:0,z:3+i*1.25,anchor:true,recover:100,speed:0});
      });
    }
    if(frame%22===0&&live.length){sim.attackDown();sim.attackUp()}
    tick(sim);
  }
  assert.deepEqual(seen,waves);
  assert.equal(blocks.length,wardens,'only the two seal guardians block one attack apiece');
  assert.equal(wins,1);
  assert.equal(losses,0);
  assert.equal(room.event.status,'spent');
  assert.equal(encounterBattle(room.event),offer);
  assert.equal(offer.gear?.quality,choice==='stand'?'epic':undefined);
  assert.deepEqual([room.goldDrop,run.potions,run.wardPotions,run.goldDust],rewards);
  assert.equal(awardAmbush(run,room),null);
  assert.deepEqual([room.goldDrop,run.potions,run.wardPotions,run.goldDust],rewards);
}

{
  const run=phases(),room={event:{id:'dawnWatch',status:'ready'}};
  assert(chooseEncounter(run,room.event,'keepWatch',50)?.battle);
  assert.equal(encounterBattle(room.event).gear.quality,'rare');
  assert(awardAmbush(run,room));
  assert.equal(room.goldDrop,84);
  assert.equal(run.wardPotions,1);
}

const invalid=createFight({hero:{x:0,z:0},kind:'ordeal',room:{ordeal:'unknown',canWalk:()=>true}});
assert(!invalid.locked,'a malformed trial cannot seal the room with default combat waves');

console.log('Watch trial waves, shield contacts, retry, skip, single payout, and legacy ambush passed.');
