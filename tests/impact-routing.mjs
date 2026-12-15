// Exercise the simulation's actual contacts rather than hand-authored FX.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {makeSpell,elementIds} from '../spellbook.js';
import {unlockTechnique,equipTechnique} from '../techniques.js';

const forms=new Set(['slash','cleave','pierce','shock','fire','frost','water','spirit','familiar','force','counter','light']);
const seen=new Set();
function battle(weapon,extra={},room={}){
  const hero={x:0,z:0,weapon,angle:0,hp:500,maxHp:500,mana:200,maxMana:200,lab:true,
    artUnlocks:{first:true,second:true},swordAttackOrigin:true,swordUtilityOrigin:true,...extra};
  const contacts=[],emitted=new Set(),kits=new Set();
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true,...room}});
  function step(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const f of sim.fx){
        if(f.type==='kit')kits.add(f.kit);
        if(f.type!=='impact'||emitted.has(f))continue;
        emitted.add(f);
        assert(forms.has(f.impactForm),f.impactForm);
        if(f.targetId===undefined&&!f.heroHit)continue;
        assert(f.impactOwner);
        assert.equal(f.impactOwner,f.heroHit?hero:sim.actors.find(a=>a.id===f.targetId));
        assert.equal(f.targetScale,f.impactOwner.modelScale||1);
        assert(Number.isFinite(f.impactBaseY)&&f.height>f.impactBaseY);
        assert(f.duration>0&&f.duration<=.431);
        if(f.impactForm==='pierce')assert(f.duration<=.30);
        contacts.push(f);
        seen.add(f.impactForm);
      }
    }
  }
  step(30);
  const foe=sim.actors[1];
  Object.assign(foe,{x:0,z:1.6,hp:1e6,maxHp:1e6,anchor:true});
  function press(held=false){
    assert(sim.attackDown());
    if(held)step(150);
    assert(sim.attackUp());
    step(60);
  }
  return {hero,foe,sim,step,press,contacts,kits};
}

for(const [weapon,form] of Object.entries({sword:'slash',greatsword:'cleave',bow:'pierce',scales:'shock',wand:'force'})){
  const {foe,press,contacts,kits}=battle(weapon);
  Object.assign(foe,{visualRole:'shade',modelScale:.8,y:.28});
  press();
  const [f]=contacts;
  assert.equal(f.impactForm,form,weapon);
  assert.equal(f.impactBaseY,.28);
  assert.equal(f.height,.28+.64*.8);
  if(form==='cleave')assert.equal(f.impactStyle,'slash');
  assert([...kits].some(k=>k.startsWith('hit')));
  // Contact coordinates stay available even while the owner moves.
  foe.x+=1;
  assert.equal(f.impactOwner.x,foe.x);
  assert.notEqual(f.x,foe.x);
}
for(const [distance,form] of [[1.6,'force'],[6,null]]){
  const {foe,press,contacts}=battle('bow');
  foe.z=distance;press(true);
  if(!form){assert.equal(contacts.length,0);continue}
  assert.equal(contacts[0].impactForm,form);
}
for(const [weapon,id,form] of [
  ['sword','flash-thrust','slash'],['greatsword','cyclone','cleave'],['bow','arrow-rain','pierce'],
  ['wand','soul-swarm','familiar'],['wand','hail-cloud','frost']
]){
  const {hero,sim,step,contacts}=battle(weapon);
  assert(unlockTechnique(hero,0,id));
  assert(equipTechnique(hero,0,id));
  assert(sim.useSkill(0));step(114);
  assert.equal(contacts[0].impactForm,form,id);
  if(id==='arrow-rain'||id==='cyclone')assert(contacts.some(f=>f.tick));
  if(weapon==='wand')assert.equal(contacts[0].impactStyle,'familiar');
}

const expected={fire:'fire',water:'water',storm:'shock',wind:'slash',earth:'force',
  poison:'spirit',light:'light',frost:'frost',moon:'slash',spirit:'spirit'};
for(const element of elementIds){
  const spells=[element,...elementIds.filter(e=>e!==element).slice(0,2)].map(makeSpell);
  const {sim,step,contacts}=battle('scales',{spells});
  assert(sim.useSkill(0));step(120);
  assert.equal(contacts[0].impactForm,expected[element],element);
  if(element==='fire')assert(contacts.some(f=>f.periodicHit&&f.tick&&f.impactForm==='fire'));
}
{
  const spells=['water','light','frost'].map(makeSpell);
  const {sim,step,contacts}=battle('scales',{spells});
  for(let i=0;i<3;i++){assert(sim.useSkill(i));step(50)}
  // Each pulse of a trine can have a different form from the final spell.
  for(const spell of spells){
    const pulses=contacts.filter(f=>f.color===spell.color);
    assert(pulses.length>=2&&pulses.every(f=>f.impactForm===spell.element));
  }
}
for(const weapon of ['bow','scales','wand']){
  const {sim,step,contacts}=battle(weapon,{powers:{helm:{slot:'helm',name:'별',cooldown:8}}});
  assert(sim.useSkill(0));step(55);
  assert(contacts.some(f=>f.impactForm==='light'),weapon+' helm star');
  assert(contacts.some(f=>f.impactForm!=='light'));
}

// Place the foe at the last wind-up frame. Drive normal collision, dash
// reflection and recovery paths including the introductory grace period.
for(const [pattern,form] of [['bolt','pierce'],['rain','fire'],['swing','slash'],['deflect','counter']]){
  const {sim,foe,hero,step,contacts}=battle('sword');
  step(24);
  const bolt=pattern==='bolt'||pattern==='deflect';
  Object.assign(foe,{anchor:false,windLeft:.01,pattern:bolt?'bolt':pattern,aim:Math.PI,
    projectiles:bolt?[{angle:Math.PI,speed:8,range:9,damage:8,radius:.18}]:[],
    blastSites:[{x:0,z:0}],swingReach:2.5,recovery:9});
  if(pattern==='deflect'){sim.move(0,1);assert(sim.mobilityDown());sim.mobilityUp()}
  step(25);
  const [f]=contacts;
  assert.equal(f.impactForm,form);
  assert.equal(f.impactOwner,pattern==='deflect'?foe:hero);
  assert.equal(!!f.projectile,pattern==='bolt');
}
for(const [type,form] of [['embers','fire'],['thorns','pierce']]){
  const {step,contacts}=battle('bow',{mountUnlocked:true,mountTime:10},{hazards:[{type,x:0,z:0,r:5}]});
  step(60);
  assert.equal(contacts[0].impactForm,form);
  assert.equal(contacts[0].height,1.9);
}
{
  // A summoned guard intercepts the bolt. Only the ally gets a hurt mark.
  const {sim,foe,step,contacts}=battle('wand');
  assert(sim.useSkill(0));step(40);
  const guard=sim.actors.find(a=>a.ally);
  Object.assign(guard,{x:0,z:1.6});
  Object.assign(foe,{anchor:false,z:2.8,windLeft:.01,pattern:'bolt',aim:Math.PI,recovery:9,
    projectiles:[{angle:Math.PI,speed:8,range:9,damage:8,radius:.18}]});
  step(30);
  const hit=contacts.find(f=>f.allyHit);
  assert.equal(hit.impactOwner,guard);
  assert.equal(hit.impactStyle,'pierce');
  assert.equal(hit.impactForm,'pierce');
  assert(!contacts.some(f=>f.heroHit));
}
assert.deepEqual(seen,forms);
console.log('All 12 impact forms, spells and trines, equipment, summons, ticks, mounted hits and reflection passed.');
