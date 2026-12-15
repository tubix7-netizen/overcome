import assert from 'node:assert/strict';
import {covenantGear,createCovenantPowers} from '../covenant-gear.js';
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
 let t=0,procs=0,ready=0,output=0;
 const hero={x:0,z:0,uniquePowers:[id]},target={x:0,z:2};
 const api=createCovenantPowers({hero,now:()=>t,active:()=>true,skillReady:[99,99],gracePower:()=>100,
  recoverMana:n=>output+=n,protect:n=>output+=n,nearestFoe:()=>target,ring:()=>{},zone:(p,r,d,delay,c,a,b,group,options)=>{output+=d;assert(options.gearEffect);options.onContact?.(target)},
  frost:()=>output++,later:(n,fn)=>fn(),offset:(angle,r)=>({x:Math.sin(angle)*r,z:Math.cos(angle)*r}),
  dart:(o,b,n)=>{output+=n},heal:n=>output+=n,linked:()=>link,trigger:(_,s)=>{if(t<ready)return false;ready=t+s;procs++;return true}});
 return {hero,act(action,dt=.5){t+=dt;api.event(action)},get procs(){return procs},get output(){return output}};
}
for(const id of ids){
 const d=covenantGear[id],a=sandbox(id),b=sandbox(id,true),expired=sandbox(id);
 for(const action of d.sequence){a.act(action);b.act(action);expired.act(action,4.2)}
 assert.equal(a.procs,1,id);assert(a.output>0,id);assert(b.output>=a.output,id);
 assert.equal(expired.procs,0,id);
 for(const action of d.sequence)a.act(action);
 assert.equal(a.procs,1,id);
 const unarmed=sandbox(id);unarmed.act(d.sequence[0]);unarmed.hero.uniquePowers=[];unarmed.act('attack');unarmed.hero.uniquePowers=[id];
 for(const action of d.sequence.slice(1))unarmed.act(action);
 assert.equal(unarmed.procs,0,id);
}
// Exercise the real fight pipeline with a fourth-bell charge, then skill 1.
const hero={x:0,z:0,hp:100,maxHp:100,weapon:'sword',secret:'fourth-bell',uniquePowers:['covenantL1'],mana:100,maxMana:200};
const room={canWalk:()=>true,practiceDrill:true,hazards:[]};
const sim=createFight({hero,room,kind:'normal',training:true});
let triggered=false;
function tick(n){for(let i=0;i<n;i++){sim.update(1/60);triggered ||= sim.fx.some(f=>f.gearUnique==='covenantL1')}}
tick(30);Object.assign(sim.actors[1],{hp:10000,maxHp:10000,x:0,z:1.65,anchor:true});
assert(sim.attackDown());tick(108);sim.attackUp();tick(24);
assert(sim.useSkill(0));tick(35);
assert(triggered,'real fourth bell -> first skill');
console.log('60 new designs: all drop, equip, forge, save, preview and proc; 5 sets and fourth-bell integration passed.');
