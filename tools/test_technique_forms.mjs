import assert from 'node:assert/strict';
import {weaponDeck} from '../arts.js';
import {createFight} from '../fight.js';
import {chooseGrace,graceOptions,swordTrainingRefund} from '../growth.js';
import {newGame,normalizeState,chooseClass} from '../journey.js';
import {equipTechniqueForm,learnTechniqueForm,selectedTechniqueForm,techniqueForms,techniqueFormOwned} from '../technique-forms.js';
import {techniqueTraining} from '../technique-training.js';

const arena={canWalk:()=>true,enemySpawns:[{x:0,z:3},{x:2,z:5},{x:-2,z:5}]};
function fixture(forms,techniques={}){
  const hero={x:0,z:0,angle:0,weapon:'sword',hp:200,maxHp:200,maxMana:180,mana:180,critChance:0,
    techniques,learnedTechniques:Object.values(techniques)};
  for(const [slot,id] of forms)assert(learnTechniqueForm(hero,slot,id));
  const hits=[];
  const fight=createFight({hero,room:arena,kind:'normal',onHit:hit=>hits.push(hit)});
  const tick=frames=>{for(let i=0;i<frames;i++)fight.update(1/60)};
  tick(24);
  const foes=fight.actors.filter(actor=>actor!==hero);
  foes.forEach((foe,index)=>Object.assign(foe,{x:index?18+index:0,z:index?15:2.4,hp:800,maxHp:800,anchor:true,
    ward:false,hurtRadius:.19,windLeft:0,recover:60,vx:0,vz:0}));
  const cast=slot=>{
    assert(fight.useSkill(slot));
    for(let frame=0;frame<40;frame++){
      tick(1);
      if(fight.hud().skillCooldowns[slot]>.5)return;
    }
    assert.fail('No skill cast');
  };
  return {hero,fight,hits,foes,tick,cast};
}
{
  const {fight,cast,tick,hits}=fixture([[0,'fan-blades']]);
  cast(0);
  const fan=fight.fx.filter(f=>f.shot&&f.variant==='fan-blades');
  assert.equal(fan.length,3);
  assert.equal(new Set(fan.map(f=>f.angle)).size,3);
  tick(30);
  assert.equal(hits.filter(hit=>hit.who==='enemy'&&hit.kind==='skill').length,1);
}
{
  const {hero,fight,cast,tick}=fixture([[0,'echo-blade']]);
  cast(0);
  const first=fight.fx.find(f=>f.shot&&f.variant==='echo-blade');
  assert(first);
  hero.x=2;
  let second;
  for(let i=0;i<24&&!second;i++){
    if(i<18)assert(!fight.fx.some(f=>f.shot&&f.variant==='echo-blade'&&f.id!==first.id));
    tick(1);
    second=fight.fx.find(f=>f.shot&&f.variant==='echo-blade'&&f.id!==first.id);
  }
  assert(second&&Math.abs(second.x-first.x)<.025&&second.angle===first.angle);
}

for(const selected of ['reverse-cross','reaching-cross']){
  const {hero,fight,cast,foes,tick}=fixture([[0,selected]],{first:'crosscut'});
  Object.assign(foes[0],{z:1.65});
  Object.assign(foes[1],{x:0,z:selected==='reverse-cross'?-2.18:3.68});
  cast(0);
  const seen=new Set();
  for(let frame=0;frame<28;frame++){
    for(const arc of fight.fx.filter(f=>f.type==='slash'&&f.variant===selected))seen.add(arc);
    tick(1);
  }
  const arcs=[...seen];
  assert.equal(arcs.length,2);
  if(selected==='reaching-cross')assert(arcs[1].z-hero.z>1.4);
  else assert(Math.cos(arcs[1].angle-arcs[0].angle)<-.99);
  assert(foes[1].hp<800,'second shape reaches a new combat position');
}

for(const [selected,shots] of [['kindled-wave',1],['kindled-cross',2]]){
  const {hero,fight,cast,foes,tick}=fixture([[1,selected]]);
  Object.assign(foes[0],{z:1.45});
  cast(1);tick(25);
  fight.attackDown();fight.attackUp();tick(26);
  assert(hero.utility?.bladeReachScale);
  assert(!fight.fx.some(f=>f.shot&&f.variant===selected));
  assert(fight.restoreAttackCharge({weapon:'sword',strike:3,progress:1}));
  fight.attackUp();
  let emitted;
  for(let i=0;i<52&&!emitted;i++){
    tick(1);
    const matches=fight.fx.filter(f=>f.shot&&f.variant===selected);
    if(matches.length)emitted=matches;
  }
  assert.equal(emitted?.length,shots);
  assert.equal(hero.utility,null);
}

const game=newGame(),{run}=game;
run.artUnlocks={first:true,second:true};
run.artTraining={'mastery:sword:0:origin':3,'mastery:sword:0:crosscut':1,'mastery:sword:1:origin':2};
run.graces=[...Array(3).fill('art-mastery:sword:0:origin'),'art-mastery:sword:0:crosscut',...Array(2).fill('art-mastery:sword:1:origin')];
assert.equal(selectedTechniqueForm(run,0),null);
const attackForms=techniqueForms(run,0);
assert.equal(attackForms.length,4);
assert.deepEqual(weaponDeck(run).filter(card=>card.transformation&&card.techniqueSlot===0).map(card=>card.path),
  attackForms.map(form=>form.path));
assert(!equipTechniqueForm(run,0,'fan-blades'));
for(const id of ['fan-blades','echo-blade']){
  run.gracePending=1;
  let choice;
  for(let i=0;i<1000&&!choice;i++){
    run.graceSeed=`form-deck-${i}`;
    choice=graceOptions(game).find(c=>c.art?.transformation&&c.art.id===id);
  }
  assert(choice&&chooseGrace(game,choice.id));
  assert.equal(selectedTechniqueForm(run,0).id,id);
}
assert(equipTechniqueForm(run,0,'fan-blades'));
const loaded=normalizeState(JSON.parse(JSON.stringify(game)));
assert.equal(selectedTechniqueForm(loaded.run,0).id,'fan-blades');
assert.deepEqual(Object.fromEntries(Object.entries(loaded.run.artTraining).filter(([path])=>path.startsWith('mastery:'))),{'mastery:sword:0':3,'mastery:sword:1':2});
assert.equal(techniqueTraining(loaded.run,0).rank,3);
assert.equal(techniqueTraining(loaded.run,1).rank,2);
assert(equipTechniqueForm(loaded.run,0,null));
assert.equal(selectedTechniqueForm(loaded.run,0),null);
assert(techniqueFormOwned(loaded.run,0,'echo-blade'));
assert.equal(swordTrainingRefund(loaded.run),8);
loaded.run.phase='class';
loaded.run.clearedChurches=['ephesus','smyrna'];
assert(chooseClass(loaded,'greatsword'));
assert.equal(loaded.run.trainingRefundPending,8);
assert.equal(techniqueTraining(loaded.run,0).rank,0);
assert.equal(loaded.run.artTraining['mastery:sword:0'],undefined);
assert.equal(loaded.run.artTraining['mastery:sword:1'],undefined);
assert(!Object.keys(loaded.run.artTraining).some(path=>path.startsWith('form:sword:')));
