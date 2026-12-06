import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {summonCap,summonKinds} from '../summons.js';
import {weaponDeck,applyTrainingCard} from '../arts.js';
import {techniqueChoices} from '../techniques.js';

const arena={canWalk:()=>true};
const tick=(fight,frames)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
const all=['soul-swarm','plague-field','staff-serpent','hail-cloud'];

function room(extra={}){
  const hero={x:0,z:0,weapon:'wand',hp:900,maxHp:900,mana:999,maxMana:999,artUnlocks:{first:true,second:true},learnedTechniques:all,...extra};
  const fight=createFight({hero,room:arena,kind:'normal'});
  tick(fight,30);
  const foes=fight.actors.filter(a=>!a.ally&&a!==hero);
  foes.forEach((foe,i)=>Object.assign(foe,{x:2+i*.3,z:2,hp:5000,maxHp:5000,anchor:true,recover:60,windLeft:0}));
  return {hero,fight,foes};
}
const creatures=(fight,kind)=>fight.actors.filter(a=>a.ally&&a.kind===kind);
function hold(fight,hero){
  hero.mana=999;
  assert(fight.summonPress());
  tick(fight,24);
  assert.equal(fight.summonRelease(),null,'a hold calls instead of switching');
  tick(fight,40);
}

test('the wand attack slot offers five summon kinds', ()=>{
  const ids=techniqueChoices('wand',0).map(entry=>entry.id);
  assert.deepEqual(ids,Object.keys(summonKinds));
});

test('a tap switches kind, a hold summons the chosen kind', ()=>{
  const {hero,fight}=room();
  assert(fight.summonPress());tick(fight,4);
  assert.equal(fight.summonRelease(),'soul-swarm');
  hold(fight,hero);
  assert.equal(creatures(fight,'fly').length,3);
  assert(fight.summonPress());tick(fight,4);
  assert.equal(fight.summonRelease(),'plague-field');
  hold(fight,hero);
  assert.equal(creatures(fight,'frog').length,2);
  assert.equal(creatures(fight,'fly').length,3,'other kinds stay');
});

test('weak kinds crowd, strong kinds are few, and host mastery raises caps', ()=>{
  const {hero,fight}=room({techniques:{first:'staff-serpent'}});
  for(let i=0;i<4;i++){hold(fight,hero);tick(fight,320)}
  assert.equal(creatures(fight,'serpent').length,summonCap(hero,'staff-serpent'));
  assert.equal(summonCap({},'soul-swarm'),10);
  assert.equal(summonCap({},'hail-cloud'),1);
  assert(summonCap({artTraining:{'summon:host':4}},'soul-swarm')>summonCap({},'soul-swarm'));
});

test('summon mastery is a choice between host and might', ()=>{
  const run={weapon:'wand',artUnlocks:{first:true,second:true},artTraining:{}};
  const cards=weaponDeck(run).filter(card=>card.summonFocus);
  assert.deepEqual(cards.map(card=>card.summonFocus),['host','might']);
  applyTrainingCard(run,cards[1]);
  assert.equal(run.artTraining['summon:might'],1);
  assert.equal(run.artTraining['mastery:wand:0'],1);
  for(let i=0;i<3;i++)applyTrainingCard(run,weaponDeck(run).find(card=>card.summonFocus==='host'));
  assert.equal(weaponDeck(run).filter(card=>card.summonFocus).length,0,'four steps in total');
});

test('creatures fight and the charged whip rouses them and humbles foes', ()=>{
  for(const id of Object.keys(summonKinds)){
    const {hero,fight,foes}=room({techniques:{first:id}});
    hold(fight,hero);
    const before=foes[0].hp;
    tick(fight,240);
    assert(foes[0].hp<before,id+' creatures deal damage');
  }
  const {hero,fight,foes}=room();
  hold(fight,hero);
  assert(fight.restoreAttackCharge({weapon:'wand',strike:fight.hud().chargeStrike,progress:0}));
  tick(fight,70);fight.attackUp();tick(fight,30);
  assert(foes[0].whipUntil>fight.elapsed,'struck foe is humbled');
  assert(creatures(fight,'spirit').some(a=>a.whipUntil>fight.elapsed),'summons are roused');
});
