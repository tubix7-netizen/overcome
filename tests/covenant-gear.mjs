import assert from 'node:assert/strict';
import {covenantGear,covenantHint,covenantStatus,createCovenantPowers} from '../covenant-gear.js';
import {gearSets} from '../gear-catalog.js';
import {uniqueGear} from '../unique-gear.js';
import {newGame,normalizeState} from '../journey.js';
import {rollFieldGear,claimFieldGear,equipItem,upgradeItem,gearStats,inventoryItems,equipmentLook,gearStatsForItems} from '../equipment.js';
import {labPowers,labEquipmentLook,labSetEffects,selectLabPower} from '../lab-gear.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {createFight} from '../fight.js';
const ids=Object.keys(covenantGear),newSets=['ruth','esther','nehemiah','deborah','paul'];
assert.equal(ids.length,60);
for(const rar of ['legend','epic']){
 const pool=ids.filter(id=>covenantGear[id].rar===rar);
 assert.equal(pool.length,30);
 assert.equal(new Set(pool.map(id=>covenantGear[id].name)).size,30);
 const state=newGame(),rng=roomRandom(829,rar),rolled=new Set();
 for(let i=0;i<2500;i++)rolled.add(rollFieldGear(state,rng,{quality:rar,uniqueChance:1}).unique);
 assert(pool.every(id=>rolled.has(id)));
}
for(const weapon of ['sword','greatsword','bow','wand','scales']){
 const state=newGame();state.run.weapon=weapon;state.run.gold=1e7;
 for(const id of ids){
  const d=covenantGear[id],item=claimFieldGear(state,rollFieldGear(state,roomRandom(99,id),{quality:d.rar,unique:id}));
  assert(equipItem(state,item.id));assert(upgradeItem(state,item.id));
  assert(gearStats(state).uniquePowers.includes(id));
  assert.equal(equipmentLook(state)[d.slot].accent,d.finish[2]);
  assert(item.description.includes(d.effect));
 }
 const restored=normalizeState(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(inventoryItems(restored).map(i=>i.unique),ids);
 assert(inventoryItems(restored).every(i=>i.level===1&&i.equippable));
 const saved=JSON.stringify(restored),base=equipmentLook(restored),lab={weapon};
 for(const id of ids){
  selectLabPower(lab,id);assert(labPowers(lab).includes(id));assert.equal(labEquipmentLook(lab,base)[covenantGear[id].slot].unique,id);
 }
 assert.equal(JSON.stringify(restored),saved);
}
for(const set of newSets){
 const state=newGame(),pieces=gearSets[set].pieces;
 for(const slot of Object.keys(pieces)){
  const i=claimFieldGear(state,rollFieldGear(state,roomRandom(1,slot),{quality:'set',set,slot}));
  assert.equal(i.set,set);assert(equipItem(state,i.id));
 }
 assert.equal(gearStats(state).setCounts[set],3);
 const copy=normalizeState(JSON.parse(JSON.stringify(state)));
 assert.equal(gearStats(copy).setCounts[set],3);
 const lab={weapon:'sword',trialSet:set};
 assert.equal(labSetEffects(lab,{maxHp:100}).setCounts[set],3);
 for(const slot of Object.keys(pieces))assert.equal(labEquipmentLook(lab,{})[slot].set,set);
 const items=Object.entries(pieces).map(([slot,[name,aff]])=>({slot,name,rar:'set',set,level:0,aff:Object.entries(aff).map(([k,v])=>({k,v}))}));
 assert.deepEqual(gearStatsForItems(items).setCounts,{[set]:3});
}
function sandbox(id,link=false){
 let t=0,procs=0,ready={},output=0;
 const hero={x:0,z:0,uniquePowers:[id]},target={x:0,z:2};
 const api=createCovenantPowers({hero,now:()=>t,active:()=>true,skillReady:[99,99],gracePower:()=>100,
  recoverMana:n=>output+=n,protect:n=>output+=n,nearestFoe:()=>target,ring:()=>{},zone:(p,r,d,delay,c,a,b,group,options)=>{output+=d;assert(options.gearEffect);options.onContact?.(target)},
  frost:()=>output++,later:(n,fn)=>fn(),offset:(angle,r)=>({x:Math.sin(angle)*r,z:Math.cos(angle)*r}),
  dart:(o,b,n)=>{output+=n},heal:n=>output+=n,linked:()=>link,trigger:(key,s)=>{if(t<ready[key])return false;ready[key]=t+s;procs++;return true}});
 return {hero,act(action,dt=.5){t+=dt;api.event(action)},get procs(){return procs},get output(){return output}};
}
for(const id of ids){
 const d=covenantGear[id],a=sandbox(id),b=sandbox(id,true),expired=sandbox(id);
 assert.equal(covenantStatus(a.hero,id).step,0);
 for(const [i,action] of d.sequence.entries()){
  a.act(action);b.act(action);expired.act(action,4.2);
  const status=covenantStatus(a.hero,id);
  assert.equal(status.step,(i+1)%d.sequence.length);
  assert.equal(status.next,d.sequence[status.step]);
  assert.equal(covenantHint(a.hero).id,id);
  assert.equal(covenantHint(a.hero).n,i+1);
  if(status.step)assert.equal(status.remaining,4);
 }
 assert.equal(a.procs,1,id);assert(a.output>0,id);assert(b.output>=a.output,id);
 assert.equal(expired.procs,0,id);
 for(const action of d.sequence)a.act(action);
 assert.equal(a.procs,1,id);
 const unarmed=sandbox(id);unarmed.act(d.sequence[0]);unarmed.hero.uniquePowers=[];
 assert.equal(covenantHint(unarmed.hero),undefined);
 assert.equal(covenantStatus(unarmed.hero,id),null);
 unarmed.act('attack');unarmed.hero.uniquePowers=[id];
 for(const action of d.sequence.slice(1))unarmed.act(action);
 assert.equal(unarmed.procs,0,id);
}
// Simultaneous procs share a single headline in either equipment order.
for(const order of [['covenantL1','covenantH18'],['covenantH18','covenantL1']]){
 const a=sandbox('covenantL1');
 a.hero.uniquePowers=order;
 a.act('attack');a.act('attack');a.act('charge');
 assert.equal(covenantHint(a.hero).id,'covenantL1');
 a.act('first');
 assert.equal(covenantHint(a.hero).count,2);
 assert.equal(covenantHint(a.hero).id,'covenantL1');
}
// A release may deal damage immediately (close bow, staff), later in a
// sweep, or only once a projectile arrives. It still counts as one attack.
function encounter(weapon,id,z,focus=0){
 const hero={x:0,z:0,hp:100,maxHp:100,weapon,uniquePowers:[id,'covenantH18'],artTraining:{focus},
  secret:weapon==='sword'?'fourth-bell':undefined,mana:100,maxMana:200,
  spells:weapon==='scales'?['fire','frost','storm'].map((element,role)=>({element,role})):undefined,
  artUnlocks:{first:true,second:true,tempo:true}};
 const hits=[];
 const sim=createFight({hero,room:{canWalk:()=>true,practiceDrill:true},kind:'normal',training:true,
  onHit:h=>{if(h.who==='enemy')hits.push(h)}});
 const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
 tick(30);
 Object.assign(sim.actors[1],{hp:10000,maxHp:10000,x:0,z,anchor:true,kitStunUntil:100});
 return {hero,sim,tick,hits};
}
function furnace(weapon,taps,z,id='covenantL2',focus=0){
 const {hero,sim,tick,hits}=encounter(weapon,id,z,focus);
 for(let i=0;i<taps;i++){assert(sim.attackDown());sim.attackUp();tick(26)}
 assert(sim.attackDown());tick(72);
 assert.equal(covenantStatus(hero,id).cooldown,0,'a hold alone must not count as contact');
 assert.equal(covenantStatus(hero,id).step,Math.min(taps,3));
 assert(sim.attackUp());tick(65);
 if(weapon==='bow'&&z===4){assert.equal(covenantStatus(hero,id).cooldown,0);assert(!hits.some(h=>h.chargeLevel===3));return}
 assert(covenantStatus(hero,id).cooldown>0,weapon+' '+z);
 assert.equal(hits.filter(h=>h.passive).length,1,'three fissures share a hit list');
 assert.equal(covenantStatus(hero,'covenantH18').next,'first');
 assert(sim.useSkill(0));tick(25);
 assert(covenantStatus(hero,'covenantH18').cooldown>0,'extra weapon attacks retain the two-hit opener');
 return hits.find(h=>h.kind==='weapon'&&h.chargeLevel===3).damage;
}
for(const id of ['covenantL2','covenantH2']){
 const base=furnace('sword',3,1.65,id);
 assert(furnace('sword',3,1.65,id,3)>base,'the fourth beat keeps focus bonuses');
}
for(const [weapon,taps,z] of [['greatsword',2,1.65],['bow',2,1.65],['bow',2,4],['bow',3,4],['scales',3,1.65],['wand',3,1.65]]){
 furnace(weapon,taps,z);
}
{
 const id='covenantL16',{hero,sim,tick}=encounter('scales',id,1.65);
 assert(sim.useSkill(2));tick(45);
 assert.equal(covenantStatus(hero,id).step,0,'third spell is not the second');
 assert(sim.useSkill(1));tick(45);
 assert.equal(covenantStatus(hero,id).next,'charge');
}
// Exercise the real fight pipeline with a fourth-bell charge, then skill 1.
const hero={x:0,z:0,hp:100,maxHp:100,weapon:'sword',secret:'fourth-bell',uniquePowers:['covenantL1'],mana:100,maxMana:200};
const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
const sim=createFight({hero,room,kind:'normal',training:true});
let triggered=false;
function tick(n){for(let i=0;i<n;i++){sim.update(1/60);triggered ||= sim.fx.some(f=>f.gearUnique==='covenantL1')}}
tick(30);Object.assign(sim.actors[1],{hp:10000,maxHp:10000,x:0,z:1.65,anchor:true});
assert(sim.attackDown());tick(108);assert.equal(sim.hud().charge,3);assert(!triggered);sim.attackUp();tick(24);
assert.equal(covenantStatus(hero,'covenantL1').next,'first');
assert.equal(covenantHint(hero).n,1);
assert(sim.useSkill(0));tick(35);
assert(triggered,'real fourth bell -> first skill');
assert(covenantStatus(hero,'covenantL1').cooldown>0);
assert.equal(covenantHint(hero).n,2);
tick(100);
assert.equal(covenantHint(hero),undefined);
tick(220);
assert.equal(covenantStatus(hero,'covenantL1').cooldown,0);
console.log('60 new designs: all drop, equip, forge, save, preview and proc; 5 sets and fourth-bell integration passed.');
