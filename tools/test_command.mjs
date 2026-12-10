import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';

// 지휘와 총공격: the summoner's own attack directs the host.
const arena={canWalk:()=>true};
const tick=(fight,frames,hero)=>{for(let i=0;i<frames;i++){fight.update(1/60);hero.hp=900}};
function room(){
  const hero={x:0,z:0,weapon:'wand',hp:900,maxHp:900,mana:999,maxMana:999,artUnlocks:{first:true,second:true},learnedTechniques:['plague-field']};
  const fight=createFight({hero,room:arena,kind:'normal'});
  tick(fight,30,hero);
  const foes=fight.actors.filter(a=>!a.ally&&a!==hero);
  foes.forEach((foe,i)=>Object.assign(foe,{x:i?6+i:1.4,z:i?6:.8,hp:5000,maxHp:5000,anchor:true,recover:60,windLeft:0}));
  hero.mana=999;fight.summonPress();tick(fight,24,hero);fight.summonRelease();tick(fight,40,hero);
  return {hero,fight,foes};
}

test('a staff blow marks the foe and the host turns on it', ()=>{
  const {hero,fight,foes}=room();
  const host=fight.actors.filter(a=>a.ally&&a.summonId);
  assert(host.length>=1,'a creature is summoned');
  let marked=false;
  for(let i=0;i<40&&!marked;i++){
    if(i%20===0)fight.attackDown();if(i%20===6)fight.attackUp();
    tick(fight,1,hero);
    marked=fight.fx.some(f=>f.type==='text'&&f.text==='지휘');
  }
  assert(marked,'the struck foe is marked 지휘');
});

test('a charged blow orders an all-out attack', ()=>{
  const {hero,fight,foes}=room();
  const before=foes[0].hp;
  fight.attackDown();tick(fight,80,hero);fight.attackUp();
  let ordered=false;
  for(let i=0;i<30&&!ordered;i++){tick(fight,1,hero);ordered=fight.fx.some(f=>f.type==='text'&&f.text==='총공격')}
  assert(ordered,'the charged release shouts 총공격');
  assert(foes[0].hp<before,'the host strikes the marked foe');
});
