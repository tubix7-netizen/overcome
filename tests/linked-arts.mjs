import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {buildChoices,buildTechniques} from '../build-guide.js';
import {linkedArts} from '../linked-arts.js';
import {unlockTechnique,equipTechnique,selectedTechnique,normalizeTechniques,techniqueChoices} from '../techniques.js';
import {newGame,saveSlot,loadSlot} from '../journey.js';
import {chooseGrace,graceOptions} from '../growth.js';
import {makeSpell,chooseSpell,hasSpells} from '../spellbook.js';
import {stepFx,drawFxSprites,resetFx} from '../effects.js';
import {SpriteBatch} from '../sprite-batch.js';

const store=new Map();
globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
for(const {weapon,slot,id} of linkedArts){
  const state=newGame(),run=state.run;
  Object.assign(run,{weapon,artUnlocks:{first:true,second:true,tempo:true},gracePending:1});
  const pairing=buildChoices(run).find(build=>build.skills[slot]===id);
  assert(pairing,id+' not in guide');
  assert.equal(buildTechniques(run,pairing).length,2);
  let offer;
  for(let i=0;i<400&&!offer;i++){
    run.graceSeed='arts-'+i;
    offer=graceOptions(state).find(card=>card.art?.technique?.id===id);
  }
  assert(offer,id+' not in reward pool');
  assert(chooseGrace(state,offer.id));
  assert(equipTechnique(run,slot,id));
  assert(saveSlot(1,state));
  assert.equal(selectedTechnique(loadSlot(1).run,slot).id,id);
  const legacy=techniqueChoices(weapon,slot)[1].id;
  assert(unlockTechnique(run,slot,legacy));
  assert(equipTechnique(run,slot,legacy));
  normalizeTechniques(run);
  assert.equal(selectedTechnique(run,slot).id,legacy);
}
const draft={weapon:'scales',spellOffers:['fire','water','moon']};
assert(chooseSpell(draft,'moon',0));
draft.spellOffers=['earth','water','spirit'];assert(chooseSpell(draft,'spirit',1));
draft.spellOffers=['earth','water','wind'];assert(chooseSpell(draft,'water',2));
assert(hasSpells(draft));
const mage=newGame();Object.assign(mage.run,draft);
assert(saveSlot(1,mage));
assert.equal(selectedTechnique(loadSlot(1).run,0).element,'moon');

function scene(weapon,slot,id,rank,extra={}){
  resetFx();
  const hero={weapon,x:0,z:0,hp:500,maxHp:500,mana:300,maxMana:300,artTraining:{['mastery:'+weapon+':'+slot]:rank},...extra};
  if(id){assert(unlockTechnique(hero,slot,id));assert(equipTechnique(hero,slot,id))}
  const hits=[],b=new SpriteBatch();
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true},onHit:h=>hits.push(h)});
  function tick(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      if(i%6===0){
        const fx=sim.fx;
        stepFx(fx,sim.elapsed,hero,sim.actors,.75);b.reset();
        drawFxSprites(b,fx,sim.elapsed,hero,sim.actors);
        for(let k=0;k<b.n*24;k+=6)for(let j=0;j<5;j++)assert(Number.isFinite(b.data[k+j]),id+' vfx');
      }
    }
  }
  tick(28);
  const foe=sim.actors[1];
  Object.assign(foe,{anchor:true,x:0,z:1.7,hp:30000,maxHp:30000,kitStunUntil:40});
  assert(sim.useSkill(slot));tick(15);
  const hold=()=>{
    assert(sim.attackDown());
    for(let i=0;i<170&&hero.charge<1;i++)tick(1);
    assert.equal(hero.charge,1);assert(sim.attackUp());tick(42);
  };
  const dash=()=>{assert.equal(sim.mobilityDown(),true);sim.mobilityUp();tick(14)};
  return {hero,sim,tick,foe,hits,hold,dash};
}
for(const manual of [false,true]){
  const {hero,sim,tick,hits,hold}=scene('sword',1,'watch-seal',0,{secret:'fourth-bell'});
  if(manual){
    for(let i=0;i<3;i++){assert(sim.attackDown());assert(sim.attackUp());tick(22)}
    hold();
  }else{
    assert(sim.attackDown());tick(115);assert.equal(sim.hud().charge,3);assert(sim.attackUp());tick(30);
  }
  assert.equal(hero.utility,null);
  assert(hits.some(h=>h.kind==='skill'));
  assert(hits.some(h=>h.kind==='weapon'&&h.chargeLevel===3));
}
for(const rank of [0,4]){
  for(const {weapon,slot,id} of linkedArts){
    const {hero,sim,tick,hits,hold,dash}=scene(weapon,slot,id,rank);
    switch(id){
      case 'living-rock':dash();assert.equal(sim.hud().nextStrike,3);hold();break;
      case 'dawn-thread':case 'split-flight':dash();tick(30);break;
      case 'dew-post':for(let i=0;i<4;i++){assert(sim.attackDown());assert(sim.attackUp());tick(20)}break;
      default:hold();
    }
    assert(hits.some(h=>h.kind==='skill'&&h.damage>0),id);
    if(id==='watch-seal'||id==='answering-choir'||id==='living-rock')assert.equal(hero.utility,null);
    if(id==='furnace'||id==='dawn-thread'||id==='split-flight')assert(hits.filter(h=>h.kind==='skill').length>=2,id);
    tick(250);
    assert(!sim.fx.some(f=>f.kit==='lane'||f.kit==='target'||f.kit==='lantern'));
  }
  for(const role of [0,1,2]){
    const spells=[{element:'moon',role},{element:'storm',role:2},{element:'wind',role:1}];
    const {foe,tick,hits,sim}=scene('scales',0,null,rank,{spells});
    assert.equal(sim.hud().skillNames[0],makeSpell('moon',role).name);
    assert(foe.kitRootUntil>sim.elapsed);tick(55);
    assert(hits.some(h=>h.kind==='skill'));
  }
}
console.log('Linked arts passed campaign discovery, save restoration, ranked casts, charge and dash branches, lunar spell roles and VFX.');
