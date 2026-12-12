// node tests/stacking-combat.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createSkillKit} from '../skill-kit.js';
import {augmentPath,fusionFor,fusionBonuses,fusionBonusFor} from '../augments.js';

const trainingFor=cards=>Object.fromEntries(Object.entries(cards).map(([id,r])=>[augmentPath(id),r]));
function duel({weapon='sword',technique,rank=0,cards={}}={}){
  const artTraining={...trainingFor(cards),['mastery:'+weapon+':0']:rank};
  if(weapon==='wand'){
    artTraining['summon:host']=Math.floor(rank/2);
    artTraining['summon:might']=Math.ceil(rank/2);
  }
  const hero={x:0,z:0,hp:50,maxHp:100,mana:45,weapon,artTraining};
  if(technique)Object.assign(hero,{techniques:{first:technique},learnedTechniques:[technique]});
  const events=new Set(),hits=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true},
    onHit:hit=>hits.push(hit)});
  function tick(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx)if(fx.text)events.add(fx);
    }
  }
  tick(27);
  const foe=sim.actors[1];
  Object.assign(foe,{hp:100000,maxHp:100000,x:0,z:1.75,hurtRadius:.4,anchor:true,kitStunUntil:60});
  return {sim,hero,foe,tick,hits,count:name=>[...events].filter(f=>f.text===name).length};
}

// Everything earned with 3+2 cards still triggers at 3+3. Each new move
// fires once, even when one action lands several hits or emits projectiles.
const pairs={
  basic:['echo-edge','gale-edge'],charge:['blast-charge','meteor-charge'],
  first:['brand-art','mark-art'],second:['mirror-step','haste-step']
};
function play(slot,rank){
  const [a,b]=pairs[slot];
  const run=duel({cards:{[a]:3,[b]:rank}});
  const {sim,hero,foe,tick,count}=run;
  const bonus=fusionBonuses[slot],fusion=fusionFor(hero,slot);
  assert.equal(fusionBonusFor(hero,slot),rank===3?bonus:null);
  if(slot==='basic'){
    for(let i=0;i<3;i++){
      assert(sim.attackDown());tick(2);assert(sim.attackUp());tick(44);
    }
  }else if(slot==='charge'){
    assert(sim.attackDown());tick(180);
    foe.kitStunUntil=0;
    assert(sim.attackUp());tick(40);
  }else if(slot==='first'){
    assert(sim.useSkill(0));tick(90);
  }else{
    assert(sim.mobilityDown());sim.mobilityUp();tick(18);
    assert.equal(sim.hud().dashCharges,0);
    assert(sim.useSkill(1));tick(15);
  }
  assert.equal(count(fusion.name),1,fusion.name);
  assert.equal(count(bonus.name),rank===3?1:0,bonus.name);
  return run;
}
for(const slot of Object.keys(pairs)){
  const before=play(slot,2),after=play(slot,3);
  if(slot!=='second')assert(after.foe.hp<before.foe.hp,slot);
  if(slot==='basic')assert.equal(after.hits.length,before.hits.length+2);
  if(slot==='charge')assert(after.foe.kitStunUntil>before.foe.kitStunUntil);
  if(slot==='first')assert(Math.abs(after.hero.mana-before.hero.mana-8)<1e-6);
  if(slot==='second')assert.equal(after.sim.hud().dashCharges,before.sim.hud().dashCharges+1);
}

// The wider mastered orbit must still hit point-blank targets. Splitting
// the fly's projectile must still hit a small enemy at firing distance.
for(const weapon of ['sword','wand']){
  const fly=weapon==='wand',technique=fly?'soul-swarm':'host-blades';
  function measure(rank){
    const {sim,foe,tick,hits}=duel({weapon,technique,rank});
    foe.z=fly?7:1;
    if(fly){
      assert(sim.summonPress());tick(21);sim.summonRelease();tick(5);
      Object.assign(sim.actors.find(a=>a.summonId===technique),{x:0,z:3,ready:.01});
    }else assert(sim.useSkill(0));
    tick(100);
    return {hits:hits.length,damage:foe.maxHp-foe.hp};
  }
  const before=measure(fly?3:2),after=measure(fly?4:3);
  assert(before.hits>1);
  assert(after.hits>=before.hits*(fly?2:1),technique);
  assert(after.damage>before.damage,technique);
}
// The two additional fissure segments extend the move without taking the
// old impact away from enemies standing closer to the caster.
for(const z of [3.5,5.5,8]){
  const damage=[0,1].map(rank=>{
    const {sim,foe,tick}=duel({weapon:'greatsword',rank});
    foe.z=z;
    assert(sim.useSkill(0));tick(90);
    return foe.maxHp-foe.hp;
  });
  assert(damage[1]>=damage[0]&&damage[1]>0,'greatsword at '+z);
}

// Drive combat hooks directly to control incoming hits, distances and
// exact timing without changing the training room or adding debug APIs.
function exercise(cards,distances=[]){
  let t=0;
  const hero={x:0,z:0,hp:50,maxHp:100,weapon:'sword',artTraining:trainingFor(cards),angle:0};
  const foes=distances.map((z,id)=>({x:0,z,id,hp:100}));
  const damage=[],noop=()=>{};
  const kit=createSkillKit({hero,enemies:foes,allies:[],skillReady:[6,0],time:()=>t,effect:noop,cue:noop,
    breakNear:noop,recoverMana:noop,dash:{add:noop},freeLine:()=>true,walkable:()=>true,
    damageEnemy(target,points,...args){damage.push({target,points,source:args.at(-1)});target.hp-=points}});
  function tick(frames){for(let i=0;i<frames;i++){t+=1/60;kit.step(1/60)}}
  return {kit,foes,damage,tick};
}
{
  const {kit,tick}=exercise({'mirror-step':3,'haste-step':3});
  const cast=()=>kit.cast(1,{id:'origin'},{amount:14});
  cast();
  // Two soul guards and one additional wing guard, then normal damage.
  assert.deepEqual(Array.from({length:4},()=>kit.incoming(10).points),[0,0,0,10]);
  assert(!kit.forceCrit('weapon',{level:3}));
  assert(kit.forceCrit('weapon',{level:0}));
  cast();tick(245);
  assert.equal(kit.incoming(10).points,10);
  assert(!kit.fx.some(f=>f.kit==='shield'));
}
{
  const {kit,foes,tick,damage}=exercise({'grace-edge':3,'spirit-edge':3},[1,4]);
  for(let i=0;i<3;i++)kit.onHit(foes[0],'weapon',{level:0},true,10);
  foes[0].hp=0;
  tick(19);
  assert.equal(damage.filter(d=>d.target===foes[1]&&d.source.impactStyle==='slash').length,2);
}
{
  const {kit,foes,tick}=exercise({'storm-art':3},[1,2,7,12]);
  kit.onHit(foes[0],'skill',{kitSlot:0},true,10);
  for(const foe of foes)assert.equal(kit.damageScale(foe,'shock',{}),1.25);
  tick(125);
  for(const foe of foes)assert.equal(kit.damageScale(foe,'shock',{}),1);
}
{
  const {kit,foes}=exercise({'thunder-step':3},[1,2,7,12]);
  kit.cast(1,{id:'origin'},{amount:14});
  kit.onHit(foes[0],'weapon',{level:0},true,10);
  assert(foes[1].kitStunUntil>0&&foes[2].kitStunUntil>0);
  assert(!foes[3].kitStunUntil);
}
{
  const {kit,foes,tick,damage}=exercise({'ember-edge':2,'brand-art':2},[1]);
  kit.onHit(foes[0],'skill',{kitSlot:0},true,10);
  for(let i=0;i<2;i++)kit.onHit(foes[0],'weapon',{level:0},true,10);
  tick(245);
  // Reapplying one burn refreshes it, while distinct sources keep the full
  // three and four seconds of damage, including their final half-second.
  assert.equal(damage.filter(d=>d.source.kitSlot==='brand').length,8);
  assert.equal(damage.filter(d=>d.source.kitSlot==='ember').length,6);
  assert.equal(foes[0].kitBurn,null);
}
