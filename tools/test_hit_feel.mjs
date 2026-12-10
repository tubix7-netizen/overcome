import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {augmentPath} from '../augments.js';

const arena={canWalk:()=>true};
function room(artTraining={},weapon='sword'){
  const hero={x:0,z:0,weapon,hp:900,maxHp:900,mana:99,maxMana:99,artUnlocks:{first:true,second:true},artTraining};
  const fight=createFight({hero,room:arena,kind:'normal'});
  for(let i=0;i<30;i++)fight.update(1/60);
  const foes=fight.actors.filter(a=>!a.ally&&a!==hero);
  foes.forEach((e,i)=>Object.assign(e,{x:.3*i-.3,z:1.2,hp:4000,maxHp:4000,anchor:true}));
  return {hero,fight,foes};
}
function swing(fight,hero,frames,watch){
  for(let i=0;i<frames;i++){
    if(i%20===0)fight.attackDown();if(i%20===6)fight.attackUp();
    fight.update(1/60);hero.hp=900;watch?.(i);
  }
}

test('a struck foe squashes, flashes in the color of the blow and throws a burst', ()=>{
  const {hero,fight,foes}=room();
  let squashed=false;const kits=new Set();
  swing(fight,hero,60,()=>{
    if(foes.some(e=>e.squash>.5))squashed=true;
    for(const x of fight.fx)if(x.kit)kits.add(x.kit);
  });
  assert(squashed,'foes squash on contact');
  assert(kits.has('hitSlash'),'a sword blow throws a slash burst');
  assert(foes.some(e=>e.hitElement==='light'));
});

test('frost that keeps landing freezes a foe, and a blow shatters it into shards', ()=>{
  const {hero,fight,foes}=room({[augmentPath('frost-edge')]:3});
  let froze=false,shattered=false,shards=false;
  swing(fight,hero,60*8,()=>{
    if(foes.some(e=>e.frozenUntil>fight.elapsed))froze=true;
    for(const x of fight.fx){if(x.kit==='shatter')shattered=true;if(x.shot&&x.color==='#bfeaff')shards=true}
  });
  assert(froze,'chilled foes freeze');
  assert(shattered,'a blow breaks the ice');
  assert(shards,'with a frost awakening the ice flies out as shards');
});

test('without frost nothing freezes', ()=>{
  const {hero,fight,foes}=room();
  swing(fight,hero,60*4);
  assert(!foes.some(e=>e.frozenUntil>0));
});

test('engraved elements color the hit: fire burns, and fire with frost bursts into steam', ()=>{
  const looks=training=>{
    const {hero,fight,foes}=room(training);
    const seen=new Set(),flash=new Set();
    swing(fight,hero,90,()=>{
      for(const x of fight.fx)if(x.kit==='hitLook')seen.add(x.look);
      for(const e of foes)if(e.hitElement)flash.add(e.hitElement);
    });
    return {seen,flash};
  };
  const fire=looks({[augmentPath('ember-edge')]:1});
  assert(fire.seen.has('fire'),'a fire awakening on 평타 makes fire hits');
  assert(fire.flash.has('fire'));
  const steam=looks({[augmentPath('ember-edge')]:1,[augmentPath('frost-edge')]:1});
  assert(steam.seen.has('fire+frost'),'fire and frost on one tool hit as steam');
  assert(steam.flash.has('steam'));
  const plain=looks({});
  assert.equal(plain.seen.size,0,'no awakening, no element look');
});
