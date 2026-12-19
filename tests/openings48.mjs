import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

// A campaign encounter at rank zero keeps the forge bonus enabled. Hold
// distances constant so the sword's range falloff is identical in each run.
function encounter(loadout,exposed,openingBonus){
  const hero={x:0,z:0,critChance:0,openingBonus,...loadout};
  const hits=[];
  const sim=createFight({hero,rank:0,kind:'normal',room:{canWalk:()=>true},
    onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      hero.x=hero.z=0;
      sim.actors.slice(1).forEach((e,j)=>{e.x=15*j;e.z=1.8});
    }
  }
  tick(36);
  assert(sim.actors.length>1);
  for(const e of sim.actors.slice(1)){
    Object.assign(e,{kitStunUntil:10,hp:5000,maxHp:5000,anchor:true,exposedUntil:exposed?10:0});
  }
  return {sim,tick,hits};
}

// Both displayed damage values are rounded to the nearest integer.
function scaled(base,actual,factor,label){
  assert(base>0&&Math.abs(actual-base*factor)<=(1+factor)/2,
    `${label}: expected about ${Math.round(base*factor)} (${base} × ${factor}), got ${actual}`);
}

function greatsword(exposed,bonus){
  const {sim,tick,hits}=encounter({weapon:'greatsword',attackBonus:84},exposed,bonus);
  assert(sim.attackDown());
  tick(180);
  assert.equal(sim.hud().charge,3);
  assert.equal(sim.hud().bladeStock,2);
  assert.equal(hits.length,2);
  const taps=hits.splice(0).map(h=>h.damage);
  assert(sim.attackUp());
  tick(72);
  assert.equal(hits.length,4,'one direct blow, two stored edges and one ground slam');
  assert(hits[0].charged);
  return {taps,release:hits.map(h=>h.damage)};
}

const base=greatsword(false,0),open=greatsword(true,0),forged=greatsword(true,.30);
assert.deepEqual(greatsword(false,.30),base);
assert.deepEqual(forged.taps,open.taps,'basic taps do not inherit the forge bonus');
for(const [i,label] of ['blade','first edge','second edge','slam'].entries()){
  scaled(base.release[i],open.release[i],1.35,label);
  scaled(base.release[i],forged.release[i],1.65,label);
}

function lampblade(bonus){
  const {sim,tick,hits}=encounter({weapon:'sword',attackBonus:50,
    uniquePowers:['lampblade'],artUnlocks:{first:true}},true,bonus);
  assert(sim.useSkill(0));
  tick(70);
  assert(sim.attackDown());assert(sim.attackUp());
  tick(60);
  const art=hits.find(h=>h.kind==='skill'&&!h.passive);
  const tap=hits.find(h=>h.kind==='weapon');
  const waves=hits.filter(h=>h.passive);
  assert(art&&tap);
  assert.equal(waves.length,1,'the first weapon contact triggers one lampblade wave');
  return {art:art.damage,tap:tap.damage,wave:waves[0].damage};
}

const plain=lampblade(0),enhanced=lampblade(.30);
scaled(plain.art,enhanced.art,1.55/1.25,'active skill');
assert.equal(enhanced.tap,plain.tap);
assert.equal(enhanced.wave,plain.wave,'the passive gear wave cannot inherit the active skill bonus');
console.log('Rank-zero openings: greatsword charge, stored edges, slam, active skill and lampblade passed.');
