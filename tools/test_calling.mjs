import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {weaponDeck,applyTrainingCard,callingCards} from '../arts.js';

const arena={canWalk:()=>true};
const fight=(weapon,artTraining)=>{
  const hero={x:0,z:0,weapon,hp:900,maxHp:900,mana:99,maxMana:99,artUnlocks:{first:true,second:true},artTraining};
  return {hero,fight:createFight({hero,room:arena,kind:'normal'})};
};

test('every calling offers the guardian spirits and its own body training', ()=>{
  for(const weapon of Object.keys(callingCards)){
    const run={weapon,artUnlocks:{first:true,second:true},artTraining:{}};
    const deck=weaponDeck(run);
    assert(deck.some(card=>card.path==='guardian'),weapon+' can take 보호의 영');
    const calling=deck.find(card=>card.path==='calling:'+weapon);
    assert(calling&&calling.name.includes(callingCards[weapon].name));
    for(let i=0;i<3;i++)applyTrainingCard(run,weaponDeck(run).find(card=>card.path==='calling:'+weapon));
    assert.equal(run.artTraining['calling:'+weapon],3);
    assert(!weaponDeck(run).some(card=>card.path==='calling:'+weapon),'three steps at most');
  }
});

test('guardian spirits circle the pilgrim, one per rank, and catch a projectile', ()=>{
  const {fight:f}=fight('sword',{guardian:2});
  f.update(1/60);
  const ward=f.fx.find(x=>x.kit==='ward');
  assert.equal(ward?.count,2);
  const {fight:none}=fight('sword',{});
  none.update(1/60);
  assert(!none.fx.some(x=>x.kit==='ward'));
});

test('the trained body takes less harm', ()=>{
  const lost=artTraining=>{
    const {hero,fight:f}=fight('greatsword',artTraining);
    let start=0;
    for(let i=0;i<60*12;i++){f.update(1/60);if(i===30)start=hero.hp}
    return start-hero.hp;
  };
  assert(lost({'calling:greatsword':3,guardian:3})<lost({}));
});
