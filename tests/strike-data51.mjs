import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {elementIds} from '../spellbook.js';

const motions=new Set(['slash','cleave','counter','thrust','pierce','wave','moon','echo','spin','wind',
  'slam','stone','whip','volley','rain','arrowBurst','snare','flame','lightning','frost','water',
  'poison','summon','spirit','light']);

// Use the real wind-ups, projectile collisions, skill queue and damage events.
// One fixed target avoids counting a different monster's delayed hit.
function arena(weapon,extra={},distance=1.8){
  const hero={x:0,z:0,critChance:0,weapon,artUnlocks:{first:true,second:true},...extra};
  const room={canWalk:()=>true,bellStage:{waves:[['shade']],meter:100,rings:0,readyAt:0}};
  const sim=createFight({hero,room,training:true,kind:'normal',controls:{attackMode:'draw'}});
  const seen=new Set(),hits=[];
  function frames(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const f of sim.fx)if(f.type==='impact'&&f.targetId!=null&&!seen.has(f)){
        seen.add(f);hits.push(f);
        assert.ok(typeof f.strikeKind==='string'&&f.strikeKind.length>0);
        assert.ok(Number.isInteger(f.strikeTier)&&f.strikeTier>=0&&f.strikeTier<=3);
        if(f.tick&&!f.strikeLead||f.periodicHit)assert.equal(f.strikeTier,0);
        if(f.strikeTier)assert.ok(motions.has(f.strikeKind),f.strikeKind);
      }
    }
  }
  frames(30);
  const enemy=sim.actors.find(e=>e!==hero&&!e.ally);
  Object.assign(enemy,{x:hero.x,z:hero.z+distance,hp:1e6,maxHp:1e6,anchor:true,kitStunUntil:999,vx:0,vz:0});
  function cast(slot=0,n=65){assert.ok(sim.useSkill(slot),weapon+' skill '+slot);frames(n)}
  function release(level){
    assert.ok(sim.attackDown());
    if(level){
      for(let n=0;n<150&&sim.hud().charge<level;n++)frames(1);
      assert.equal(sim.hud().charge,level,weapon+' draw');
    }
    assert.ok(sim.attackUp());frames(60);
  }
  return {hero,sim,hits,frames,cast,release};
}
const weapons=['sword','greatsword','bow','scales','wand'];
const oldForms=['slash','cleave','pierce','shock','force'];
const full=['slash','cleave','arrowBurst','stone','whip'];
const endings=['echo','flame','volley','lightning','summon'];
for(const [i,weapon] of weapons.entries()){
  const basic=arena(weapon,{evolved:true,skillTier:3,skillDamage:.5,critChance:1});
  basic.release(0);
  assert.equal(basic.hits[0].impactForm,oldForms[i]);
  assert.equal(basic.hits[0].strikeTier,0,weapon+' ordinary tap');
  for(let level=1;level<=3;level++){
    const f=arena(weapon);
    f.release(level);
    const hit=f.hits.find(h=>h.strikeTier===level);
    assert.ok(hit,weapon+' level '+level);
    assert.equal(hit.charge,level);
    if(level===3)assert.equal(hit.strikeKind,full[i]);
    if(weapon==='greatsword'&&level>=2){
      const slam=f.hits.find(h=>h.strikeKind==='slam');
      assert.equal(slam.strikeTier,level);
      assert.equal(slam.charge,0,'delayed slam never counts as a second draw');
    }
  }
  const ride=arena(weapon,{mountUnlocked:true,mountTime:6});
  assert.ok(ride.sim.activateMount());
  ride.frames(76);
  assert.equal(ride.hero.mounted,false);
  assert.ok(ride.hits.some(h=>h.strikeKind===endings[i]&&h.strikeTier===3),weapon+' finale');
}
function kit(weapon,id,slot=0,rank=0,opts={},distance){
  return arena(weapon,{techniques:{[slot?'second':'first']:id},learnedTechniques:[id],
    artTraining:{['mastery:'+weapon+':'+slot]:rank},...opts},distance);
}
for(const [rank,opts,tier] of [[0,{},1],[1,{},2],[0,{evolved:true},2],[0,{skillDamage:.25},2],[4,{},3]]){
  const f=kit('sword','origin',0,rank,opts);
  f.cast();
  const h=f.hits.find(h=>h.strikeSkill==='origin');
  assert.equal(h.strikeKind,'wave');
  assert.equal(h.strikeTier,tier);
  if(rank===4)assert.ok(f.hits.some(e=>e.strikeSkill==='mastery-echo'&&e.strikeTier===1));
}
for(const [weapon,id,slot,motion,distance] of [
  ['sword','flash-thrust',0,'thrust'],['sword','dawn-thread',0,'thrust'],
  ['sword','host-blades',0,'spin'],['greatsword','origin',0,'flame'],
  ['greatsword','furnace',0,'slam'],['bow','split-flight',0,'volley'],
  ['scales','storm-step',1,'lightning'],
  ['greatsword','cyclone',0,'spin'],['greatsword','skyfall-leap',0,'slam',3.8],
  ['bow','origin',0,'volley'],['bow','sky-piercer',0,'pierce',6],
  ['bow','arrow-rain',0,'rain'],['bow','snare',1,'snare',1.3],
  ['scales','thunderfall',0,'lightning'],['wand','healing-lantern',1,'light']
]){
  const f=kit(weapon,id,slot,0,{},distance);
  f.cast(slot,93);
  assert.ok(f.hits.some(h=>h.strikeSkill===id&&h.strikeKind===motion&&h.strikeTier>0),weapon+' '+id+' '+motion);
}
for(const [weapon,id,slot,rank=0] of [
  ['sword','host-blades',0],['greatsword','cyclone',0],['greatsword','origin',1],
  ['bow','arrow-rain',0],['scales','ball-lightning',0],['scales','origin',1,3],['scales','static-shield',1]
]){
  const f=kit(weapon,id,slot,rank);
  f.cast(slot,152);
  const repeated=f.hits.filter(h=>h.tick&&h.strikeSkill===id);
  assert.ok(repeated.length>=2,weapon+' '+id+' pulses');
  assert.equal(repeated[0].strikeLead,true);
  assert.equal(repeated[0].strikeTier,rank?2:1);
  assert.ok(repeated.slice(1).every(h=>!h.strikeLead&&h.strikeTier===0));
}
{
  const shot=distance=>{
    const f=kit('bow','sky-piercer',0,0,{},distance);
    f.cast();
    return f.hits.find(h=>h.strikeSkill==='sky-piercer');
  };
  assert.equal(shot(2).strikeTier,2);
  assert.equal(shot(12).strikeTier,3,'impact grows with a longer snipe');
}
{
  const f=kit('greatsword','origin');
  f.cast(0,29);f.cast(0,24);f.cast(0,32);
  const final=f.hits.find(h=>h.strikeKind==='wave'&&h.strikeTier===3);
  assert.ok(final,'final blade wave');
  assert.equal(final.charge,0);
}
{
  const f=kit('wand','origin',0,4,{evolved:true});
  f.cast(0,120);
  assert.ok(f.hits.some(h=>h.impactStyle==='familiar'));
  assert.ok(f.hits.every(h=>h.strikeTier===0),'summons never amplify passive swings');
}
for(const element of elementIds){
  const spells=[element,...elementIds.filter(e=>e!==element).slice(0,2)].map((e,role)=>({element:e,role}));
  const f=arena('scales',{spells});
  f.cast(0,80);
  const h=f.hits.find(h=>h.strikeSkill==='spell-'+element+'-0');
  assert.ok(h?.strikeTier>0,element);
  assert.equal(h?.strikeKind,({storm:'lightning',fire:'flame',earth:'stone'})[element]||element,element);
}
{
  const spells=['fire','frost','storm'].map((element,role)=>({element,role}));
  const f=arena('scales',{spells,artTraining:{'mastery:scales:2':4}});
  f.cast(0,31);f.cast(1,31);f.cast(2,90);
  const trine=f.hits.filter(h=>h.strikeSkill==='trine');
  assert.deepEqual(trine.map(h=>[h.strikeKind,h.strikeTier]),[['flame',1],['frost',1],['lightning',3]]);
  assert.ok(f.hits.some(h=>h.strikeSkill==='spell-storm-2'&&h.strikeTier===3));
  assert.ok(f.hits.some(h=>h.tick));
}
{
  const f=arena('bow',{skillTier:3});
  assert.ok(f.sim.ringBell());
  f.frames(1);
  assert.equal(f.hits[0].strikeTier,0,'passive gear packet');
}
console.log('Strike identity and power passed for five weapons, charge stages, skill ranks, spells, trine, mounts and passives.');
