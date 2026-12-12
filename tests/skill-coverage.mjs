// node tests/skill-coverage.mjs
// Drive live combat through its public controls. The archer is stationary so
// timing, collisions, cooldowns and effects are reproducible without rendering.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {techniqueChoices,selectedTechnique} from '../techniques.js';
import {techniqueRank} from '../technique-training.js';
import {elementIds,spellRoles} from '../spellbook.js';
import {graceLink,majorGraceCards} from '../major-graces.js';
import {secretChoices,missingElements} from '../secrets.js';
import {labPreset,commandFor} from '../secret-menu.js';
import {augmentPath,augments,fusions,fusionFor,heldAugments} from '../augments.js';

const weapons=['sword','greatsword','bow','scales','wand'];
const slots=['first','second'];
const spells=[{element:'fire',role:0},{element:'frost',role:1},{element:'storm',role:2}];
const seen={techniques:new Set(),spells:new Set(),secrets:new Set(),mounts:new Set(),links:new Set(),augments:new Set(),fusions:new Set()};
function duel(weapon,{rank=0,cards={},training=true,...options}={}){
  const artTraining=Object.fromEntries(Object.entries(cards).map(([id,r])=>[augmentPath(id),r]));
  for(const slot of [0,1,2])artTraining['mastery:'+weapon+':'+slot]=rank;
  if(weapon==='wand'){
    artTraining['summon:host']=Math.floor(rank/2);
    artTraining['summon:might']=Math.ceil(rank/2);
  }
  const hero={x:0,z:0,hp:50,maxHp:100,weapon,artTraining,...options};
  const effects=new Set(),hits=[],cues=[];
  const sim=createFight({hero,kind:'normal',training,room:{practiceDrill:true,canWalk:()=>true},
    onCue:cue=>cues.push(cue),onHit:hit=>{assert(Number.isFinite(hit.damage));hits.push(hit)}});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx)if(fx.kit||fx.text||fx.secret)effects.add(fx);
    }
    for(const actor of sim.actors)assert([actor.x,actor.z,actor.hp].every(Number.isFinite),weapon+' invalid actor');
    assert(Number.isFinite(hero.mana)&&hero.mana>=0);
    assert(sim.summonCapacity.used<=sim.summonCapacity.max);
  }
  tick(27);
  const foe=sim.actors[1];
  if(!training)for(const extra of sim.actors.slice(2))if(!extra.ally)extra.kitStunUntil=60;
  Object.assign(foe,{hp:100000,maxHp:100000,x:0,z:1.75,anchor:true,kitStunUntil:60});
  function attack(hold=false){
    assert(sim.attackDown());
    tick(hold?180:2);
    if(hold)assert.equal(sim.hud().charge,3,weapon+' could not fully charge');
    assert(sim.attackUp());
    tick(44);
  }
  function cast(slot){
    const {skillNames,skillCosts,skillDescriptions}=sim.hud();
    assert(skillNames[slot]&&skillDescriptions[slot]&&skillCosts[slot]>0,weapon+' missing skill HUD '+slot);
    if(weapon==='wand'&&!hero.mounted&&slot===0){
      assert(sim.summonPress());tick(21);sim.summonRelease();
    }else assert(sim.useSkill(slot),skillNames[slot]);
    tick(35);
  }
  function dash(){
    assert.equal(sim.mobilityDown(),true);sim.mobilityUp();tick(18);
  }
  return {sim,hero,foe,hits,cues,tick,cast,dash,attack,count:key=>[...effects].filter(f=>f.kit===key||f.text===key||f.type===key).length};
}

// A single held attack reaches its finisher exactly once. Short taps alone
// never spend a charge. The automatic fourth bell has dedicated tests.
for(const weapon of weapons){
  const {sim,attack,hits}=duel(weapon);
  const at={sword:3,greatsword:3,bow:1,scales:1,wand:2}[weapon];
  assert.equal(sim.hud().chargeStrike||1,at);
  attack(true);
  const levels=hits.filter(h=>h.kind==='weapon').map(h=>h.chargeLevel);
  assert.deepEqual(levels,[...Array(at-1).fill(0),3],weapon);
  for(const h of hits)assert.equal(h.charged,h.chargeLevel>0,weapon);
  const tap=duel(weapon);
  tap.attack();
  assert.deepEqual(tap.hits.filter(h=>h.kind==='weapon').map(h=>h.chargeLevel),[0],weapon);
}
{
  // A short press cycles learned creatures even during cooldown. A hold
  // calls exactly the selected kind and pays capacity only for that call.
  const {sim,tick,cast}=duel('wand',{learnedTechniques:['soul-swarm']});
  cast(0);
  assert(sim.summonPress());tick(2);
  assert.equal(sim.summonRelease(),'soul-swarm');
  assert.equal(sim.summonHost().length,1);
  assert.equal(sim.hud().skillCooldowns[0],0);
  cast(0);
  assert.deepEqual(sim.summonHost().map(a=>a.id),['origin','soul-swarm']);
  assert.equal(sim.summonCapacity.used,7);
  assert(sim.summonPress());tick(2);
  assert.equal(sim.summonRelease(),'origin');
  assert(sim.hud().skillCooldowns[0]>0);
}

// Check selectable attacks, utilities and each summoning form. Legacy
// non-spell scales remain usable by older saves and must still resolve.
for(const weapon of weapons)for(const slot of [0,1])for(const skill of techniqueChoices(weapon,slot)){
  const name=[weapon,slot,skill.id].join('/');
  for(const rank of [0,1,2,3,4]){
    const {hero,sim,foe,cast,tick}=duel(weapon,{rank,techniques:{[slots[slot]]:skill.id},learnedTechniques:[skill.id]});
    assert.equal(selectedTechnique(hero,slot).id,skill.id,name);
    assert.equal(techniqueRank(hero,slot),rank,name);
    if(skill.name)assert.equal(sim.hud().skillNames[slot],skill.name);
    cast(slot);
    assert(sim.hud().skillCooldowns[slot]>0,name+' no cooldown');
    if(sim.hud().bladeStep){
      for(const n of [2,3]){
        assert.equal(sim.hud().bladeStep.number,n);
        const {mana}=hero;cast(0);assert(hero.mana>=mana,name+' paid twice');
      }
      assert.equal(sim.hud().bladeStep,null);
    }
    if(weapon==='wand'&&slot===0)assert(sim.summonHost().some(a=>a.id===skill.id),name);
    tick(rank===4?540:140);
    if(!slot&&skill.id!=='flock-sheep')assert(foe.hp<foe.maxHp,name+' did not land');
  }
  seen.techniques.add(name);
}

// Cast each element/role pair in every slot. A spell's role travels with
// the card, regardless of whether the player presses U, L, or O.
for(const [i,element] of elementIds.entries())for(const role of spellRoles.keys())for(const slot of [0,1,2]){
  const set=[0,1,2].map(offset=>({element:elementIds[(i+offset)%elementIds.length],role:(role+offset)%3}));
  set.unshift(...set.splice(3-slot));
  for(const rank of [0,4]){
    const {sim,hero,cast,tick,foe}=duel('scales',{rank,spells:set});
    const spell=selectedTechnique(hero,slot);
    assert.equal(spell.id,'spell-'+element+'-'+role);
    assert.equal(spell.name,sim.hud().skillNames[slot]);
    cast(slot);
    assert(sim.hud().skillCooldowns[slot]>0,spell.id);
    tick(role===2?390:135);
    assert(foe.hp<foe.maxHp,spell.id);
    seen.spells.add(spell.id);
  }
}
for(const evolved of [false,true]){
  const {sim,cast,count}=duel('scales',{spells,evolved});
  for(const i of [2,0,1])cast(i);
  assert.equal(count('trine'),1);
  assert(sim.hud().skillCooldowns.every(t=>evolved?t===0:t>0));
}
for(const weapon of weapons.slice(1)){
  const {sim,cast,tick}=duel(weapon,{mountUnlocked:true,mountCharge:100,spells:weapon==='scales'?spells:undefined});
  assert(sim.activateMount());
  const names=sim.hud().skillNames;
  assert.equal(names.length,2);assert(!sim.useSkill(2));
  for(const slot of [0,1]){
    cast(slot);assert(sim.hud().skillCooldowns[slot]>0);
    seen.mounts.add(names[slot]);
  }
  tick(370);
  assert.equal(sim.hud().mountTime,0);assert.notDeepEqual(sim.hud().skillNames,names);
}

// Exercise each pair of guardian graces. The archer fires a real projectile
// on demand so the return and second dash use the live deflection window.
const graces=majorGraceCards({});
for(const [i,a] of graces.entries())for(const b of graces.slice(i+1)){
  const artTraining={[a.path]:2,[b.path]:2},link=graceLink({artTraining});
  artTraining[link.path]=1;
  const {hero,foe,sim,tick,cues,cast,dash,attack}=duel('sword',{artTraining,wings:true});
  function deflect(){
    Object.assign(foe,{x:hero.x,z:hero.z+5,anchor:false,kitStunUntil:0,recover:0,wind:.2,speed:0});
    for(let frame=0;frame<180;frame++){
      tick(1);
      const shot=sim.fx.find(f=>f.shot&&f.side==='enemy'&&Math.hypot(f.x-hero.x,f.z-hero.z)<1.8);
      if(!shot)continue;
      sim.move(shot.x-hero.x,shot.z-hero.z);
      dash();sim.move(0,0);
      assert(cues.some(c=>c.kind==='parry'));
      return;
    }
    assert.fail('Missing archer shot for '+link.name);
  }
  const actions={gravity:()=>cast(1),rift:dash,stars:()=>attack(true),reprisal:deflect};
  actions[link.setup]();
  assert(sim.hud().linkHint.includes(link.name),link.name+' not armed');
  actions[link.finish]();tick(75);
  assert.equal(cues.filter(c=>c.attack==='link').length,1,link.name);
  seen.links.add(link.id);
}

// A vision must respond to its advertised sequence without any augments,
// as well as with either branch or both equipped. Check the finishing effect.
const sequences={
  'jordan-crossing':['DA','thrust'],
  'thorn-wreath':['AAA','fusion'],
  'fourth-bell':['AAAA','thrust'],
  'rift-return':['CD','slam'],
  'twin-anvils':['UAA','slam'],
  'watch-gate':['LUAC','echo'],
  'bow-sunwheel':['AAAD','beam'],
  'bow-polaris':['CAA','nova'],
  'bow-twin-moons':['ADAA','beam'],
  'dawn-prism':['UA','beam'],
  'sky-clock':['AAAD','shatter'],
  'living-whorl':['CU','ripple'],
  'ranks-of-dawn':['UAAA','thrust'],
  'flock-refuge':['UDA','beam'],
  'censer-relay':['UC','flameRing']
};
for(const weapon of weapons)for(const secret of secretChoices(weapon)){
  const [sequence,finish]=sequences[secret.id],preset=Object.keys(labPreset(secret));
  assert.equal(preset.length,2);
  for(const mask of [0,1,2,3]){
    const cards=Object.fromEntries(preset.filter((_,i)=>mask&(1<<i)).map(id=>[id,mask===3?3:1]));
    const {hero,tick,attack,dash,cast,count,foe}=duel(weapon,{secret:secret.id,cards,spells:weapon==='scales'?spells:undefined});
    assert(commandFor(hero),secret.id);
    assert.equal(missingElements(hero).length,2-Object.keys(cards).length);
    const input={A:()=>attack(),C:()=>attack(true),D:dash,U:()=>cast(0),L:()=>cast(1)};
    for(const key of sequence)input[key]();
    tick(90);
    assert(count(finish)>0,secret.id+' did not finish with '+finish+' mask='+mask);
    assert(foe.hp<foe.maxHp,secret.id+' no damage');
    seen.secrets.add(secret.id);
  }
}

// Every permitted pairing in each slot. Counting the named text event also
// catches a second fusion triggered by a delayed hit from the very same cast.
for(const [i,a] of augments.entries())for(const b of augments.slice(i+1)){
  if(a.slot!==b.slot||(a.weapon&&b.weapon&&a.weapon!==b.weapon))continue;
  const weapon=a.weapon||b.weapon||'sword';
  const {hero,attack,cast,tick,count}=duel(weapon,{cards:{[a.id]:3,[b.id]:3},spells:weapon==='scales'?spells:undefined});
  const form=fusionFor(hero,a.slot);
  assert.equal(heldAugments(hero).length,2);
  assert(form,a.id+'/'+b.id);
  if(a.slot==='basic'){attack();attack();attack()}
  else if(a.slot==='charge')attack(true);
  else cast(slots.indexOf(a.slot));
  tick(130);
  assert.equal(count(form.name),1,a.id+'/'+b.id+' '+form.name);
  seen.augments.add(a.id);seen.augments.add(b.id);seen.fusions.add(form.key);
}
assert.equal(seen.augments.size,augments.length);
assert.equal(seen.fusions.size,fusions.size);
// Passive cuts, burning ground and utility summons must not spend an
// attack-skill fusion before the attack skill is ever cast.
const firstPair={'brand-art':2,'mark-art':3};
for(const weapon of ['sword','greatsword'])for(const {id:first} of techniqueChoices(weapon,0)){
  for(const action of ['combo','dash','charge']){
    const name=[weapon,first,action].join('/');
    const {attack,dash,cast,tick,count,foe}=duel(weapon,{rank:4,cards:firstPair,techniques:{first},learnedTechniques:[first]});
    if(action==='combo'){attack();attack();attack()}
    if(action==='dash'){dash();attack()}
    if(action==='charge')attack(true);
    assert.equal(count('도깨비불'),0,name);
    assert(!foe.kitMark,name);
    cast(0);tick(120);
    assert.equal(count('도깨비불'),1,name);
  }
}
for(const id of ['flare-step','blast-charge']){
  const {attack,cast,tick,count,foe}=duel('sword',{cards:{...firstPair,[id]:3}});
  if(id==='flare-step')cast(1);
  else attack(true);
  tick(120);
  assert.equal(count('도깨비불'),0,id);
  assert(!foe.kitMark,id);
}
for(const second of ['origin','spirit-burst']){
  const {cast,tick,count,sim,foe}=duel('wand',{rank:4,cards:firstPair,techniques:{second},learnedTechniques:[second]});
  cast(1);tick(180);
  assert(sim.summonHost().length>0,second);
  assert(sim.summonHost().every(a=>a.kitSlot===1),second);
  assert.equal(count('도깨비불'),0,second);
  assert(!foe.kitMark,second);
}
// No new fusion when a creature follows the player through a door. A
// primary creature may still mark enemies, a utility creature may not.
for(const kitSlot of [0,1]){
  const summonHost=[{id:'origin',hp:100,kitSlot}];
  const {foe,tick,count}=duel('wand',{training:false,cards:firstPair,summonHost});
  tick(130);
  assert(foe.hp<foe.maxHp);
  assert.equal(!!foe.kitMark,kitSlot===0);
  assert.equal(count('도깨비불'),0);
}
{
  // A direct chain lightning hit and its delayed mastery echo share a cast.
  const {cast,tick,count}=duel('scales',{rank:4,cards:firstPair});
  cast(0);tick(300);
  assert.equal(count('도깨비불'),1,'first-slot fusion repeated');
}
console.log(Object.fromEntries(Object.entries(seen).map(([key,entries])=>[key,entries.size])));
