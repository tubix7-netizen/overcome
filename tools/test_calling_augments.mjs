import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {augmentOffers,augmentPath,heldAugments} from '../augments.js';

// 직업 전용 각성: mage and summoner each draw cards the other never sees.
const arena={canWalk:()=>true};
const run=weapon=>({weapon,artUnlocks:{first:true,second:true},artTraining:{}});

test('calling-only awakenings are offered only to their calling', ()=>{
  const seen=weapon=>{
    const ids=new Set();
    for(let i=0;i<300;i++)for(const card of augmentOffers(run(weapon),Math.random,4))ids.add(card.augmentId);
    return ids;
  };
  const mage=seen('scales'),host=seen('wand'),sword=seen('sword');
  assert(mage.has('arcane-edge')&&!mage.has('shepherd-edge'));
  assert(host.has('shepherd-edge')&&!host.has('arcane-edge'));
  assert(!sword.has('arcane-edge')&&!sword.has('shepherd-edge'));
});

test('a calling card held by another calling does nothing', ()=>{
  const hero={weapon:'sword',artTraining:{[augmentPath('arcane-edge')]:3}};
  assert.equal(heldAugments(hero).length,0);
});

test('마력 각인 bursts on the third marked bolt', ()=>{
  const hero={x:0,z:0,weapon:'scales',hp:900,maxHp:900,mana:999,maxMana:999,artUnlocks:{first:true,second:true},
    artTraining:{[augmentPath('arcane-edge')]:1}};
  const fight=createFight({hero,room:arena,kind:'normal'});
  for(let i=0;i<30;i++)fight.update(1/60);
  fight.actors.filter(a=>!a.ally&&a!==hero).forEach((e,i)=>Object.assign(e,{x:i*.3,z:3,hp:5000,maxHp:5000,anchor:true}));
  let burst=false;
  for(let i=0;i<60*5&&!burst;i++){
    if(i%20===0)fight.attackDown();if(i%20===6)fight.attackUp();
    fight.update(1/60);hero.hp=900;
    burst=fight.fx.some(f=>f.type==='text'&&f.text==='마력 폭발');
  }
  assert(burst);
});

test('떼 부름 at full rank often brings a twin', ()=>{
  let twins=0;
  for(let n=0;n<12;n++){
    const hero={x:0,z:0,weapon:'wand',hp:900,maxHp:900,mana:999,maxMana:999,artUnlocks:{first:true,second:true},
      learnedTechniques:['plague-field'],techniques:{first:'plague-field'},artTraining:{[augmentPath('swarm-art')]:3}};
    const fight=createFight({hero,room:arena,kind:'normal'});
    for(let i=0;i<30;i++)fight.update(1/60);
    fight.summonPress();for(let i=0;i<24;i++)fight.update(1/60);fight.summonRelease();
    for(let i=0;i<10;i++)fight.update(1/60);
    if(fight.actors.filter(a=>a.ally&&a.kind==='frog').length===2)twins++;
  }
  assert(twins>=3,'twins appear '+twins+'/12');
});
