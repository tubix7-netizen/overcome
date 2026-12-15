// Use real input, skill recovery, terrain damage and contact. Calling the
// covenant state machine alone cannot detect an unusable sequence or ward.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {covenantGear,covenantStatus} from '../covenant-gear.js';
import {voyageGear} from '../voyage-gear.js';
import {equipmentWeapons} from '../gear-appearance.js';
import {bellRoles} from '../bell-trial.js';

function encounter(weapon,...ids){
 const hero={x:0,z:0,weapon,hp:500,maxHp:1000,mana:500,maxMana:1000,uniquePowers:ids,
  secret:bellRoles[weapon][1],
  spells:weapon==='scales'?['fire','frost','storm'].map((element,role)=>({element,role})):undefined,
  artUnlocks:{first:true,second:true,tempo:true}};
 const room={canWalk:()=>true,practiceDrill:true,hazards:[]},marks=new Set(),hits=[];
 const sim=createFight({hero,room,kind:'normal',training:true,onHit:h=>hits.push(h)});
 function tick(frames){
  for(let i=0;i<frames;i++){
   sim.update(1/60);
   for(const f of sim.fx)if(f.gearUnique)marks.add(f);
  }
 }
 tick(60);
 const foe=sim.actors[1];
 Object.assign(foe,{hp:1e6,maxHp:1e6,x:0,z:1.75,anchor:true,kitStunUntil:100});
 function hazard(){
  room.hazards.push({x:hero.x,z:hero.z,r:3,type:'thorns'});
  tick(1);room.hazards.length=0;
 }
 function act(action,wait=48){
  const label=[weapon,...ids,action].join(' ');
  foe.x=hero.x;foe.z=hero.z+1.75;
  switch(action){
   case 'first':case 'second':
    if(action==='first'&&weapon==='wand'){
     assert(sim.summonPress(),label);tick(21);sim.summonRelease();
    }else assert(sim.useSkill(action==='first'?0:1),label);
    break;
   case 'dash': sim.move(0,1);assert(sim.mobilityDown(),label);sim.mobilityUp();sim.move(0,0);break;
   case 'attack':case 'charge':
    assert(sim.attackDown(),label);
    tick(action==='charge'?130:1);assert(sim.attackUp(),label);break;
   case 'hurt': hazard();break;
   default: assert.fail(label);
  }
  tick(wait);
 }
 return {hero,sim,tick,act,hazard,marks,hits};
}

const voyageActions={
 tideBell:'C1',kilnTooth:'CD',starNet:'21',oliveStaff:'CD',sundial:'1AAAA',
 beacon:'D1',reefMail:'HA',compass:'12C',cloudRunner:'D',harbor:'H2',
 foamBlade:'DA',anchor:'C',gull:'AAAAA',rainReed:'1A',ebbScale:'1C',
 chartHood:'1DD',sail:'D',rope:'AAA',embersoles:'1D',breakwater:'HD'
};
const actions={C:'charge',D:'dash',H:'hurt',A:'attack',1:'first',2:'second'};
for(const weapon of equipmentWeapons){
 for(const [id,d] of Object.entries(covenantGear)){
  const {hero,act,marks,tick}=encounter(weapon,id);
  // The repeated first skill needs recovery between casts, even with no
  // gear or training cooldown bonuses. Each gap must remain below 4s.
  const spacing=d.sequence.filter(a=>a==='first').length===2?180:64;
  for(const action of d.sequence)act(action,spacing);
  tick(6);
  const label=weapon+' '+id;
  assert.equal(marks.size,1,label);
  assert(covenantStatus(hero,id).cooldown>0,label);
 }
 for(const id of Object.keys(voyageGear)){
  const {act,marks,tick}=encounter(weapon,id);
  for(const symbol of voyageActions[id])act(actions[symbol],symbol==='A'?26:48);
  tick(24);
  assert.equal(marks.size,1,weapon+' '+id);
 }
}

// Tide Bell accepts the next cast in any slot, including a mage's third
// spell. Two quick casts cannot spend a single charge twice.
for(const index of [0,1,2]){
 const {act,sim,tick,marks}=encounter('scales','tideBell');
 act('charge');assert(sim.useSkill(index));tick(45);
 assert.equal(marks.size,1);
 assert(sim.useSkill((index+1)%3));tick(45);
 assert.equal(marks.size,1);
}

// A second real hit at +0.90s is outside innate grace but within both
// sanctuary tiers. A third after cooldown of the terrain hazard must land.
for(const weapon of equipmentWeapons){
 for(const [id,amp,linked] of [[null,0],['covenantH29',.62],['covenantL29',1],['covenantL29',1.24,true]]){
  const {hero,sim,act,tick,hazard,hits}=encounter(weapon,...(id?[id]:[]));
  if(linked)hero.artTraining={'aug:blast-charge':1,'aug:frost-charge':1};
  const wounds=()=>hits.filter(h=>h.who==='hero').length;
  act('first');hazard();
  assert.equal(wounds(),1);
  if(id){
   assert.equal(hero.hp,500-hits.find(h=>h.who==='hero').damage+Math.ceil(65*amp));
   assert(Math.abs(hero.aegisUntil-sim.elapsed-(.82+.55*amp))<1e-6,weapon+' '+id);
  }
  tick(53);hazard();assert.equal(wounds(),id?1:2,weapon+' '+id);
  tick(59);hazard();assert.equal(wounds(),id?2:3);
 }
}
// Both the shield and the armor can fire on a single first→hurt→second
// sequence. They share the same hit grace instead of re-adding it twice.
for(const ids of [['covenantL12'],['covenantL12','covenantL29']]){
 const {hero,sim,act,tick,hazard,marks}=encounter('sword',...ids);
 act('first');hazard();
 const firstHitAt=sim.elapsed;
 tick(16);act('second',16);
 assert.equal(marks.size,ids.length);
 assert(Math.abs(hero.aegisUntil-firstHitAt-1.37)<1e-6);
}
// After hit grace expires a late second skill only adds its own duration.
{
 const {hero,sim,act,tick,hazard}=encounter('sword','covenantL12');
 hazard();tick(78);act('second',0);
 for(let i=0;i<30&&!hero.aegisUntil;i++)tick(1);
 assert(Math.abs(hero.aegisUntil-sim.elapsed-.55)<1e-6);
}
console.log('60 covenant and 20 voyage effects × 5 weapons passed. Sanctuary hit grace, expiry, link and overlap passed.');
