import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';

function arena(first,second,{boss=false,canWalk=()=>true}={}){
  const techniques={...first&&{first},...second&&{second}};
  const hero={x:0,z:0,angle:0,weapon:'greatsword',hp:200,maxHp:200,maxMana:180,mana:180,
    artUnlocks:{first:true,second:true},techniques,learnedTechniques:Object.values(techniques),critChance:0};
  const fight=createFight({hero,kind:boss?'boss':'normal',church:'smyrna',room:{canWalk,enemySpawns:[{x:0,z:4}]}});
  const step=frames=>{for(let i=0;i<frames;i++)fight.update(1/60)};
  const waitFor=find=>{
    for(let i=0;i<195;i++){
      const value=find();if(value)return value;
      step(1);
    }
    assert.fail('Requested combat response did not occur');
  };
  step(46);
  const foes=fight.actors.filter(foe=>foe!==hero&&!foe.ally);
  foes.forEach((foe,index)=>Object.assign(foe,{x:20+index,z:25,anchor:!foe.boss,
    hp:4000,maxHp:4000,ward:false,windLeft:0,recover:60,vx:0,vz:0,speed:0}));
  function cast(slot){
    assert(fight.useSkill(slot));
    waitFor(()=>fight.hud().skillCooldowns[slot]>1);
  }
  function aim(index,x,z,extra){return Object.assign(foes[index],{x,z,...extra})}
  function incoming(foe){
    Object.assign(foe,{anchor:false,profile:null,pattern:'swing',swingReach:4.5,
      windLeft:.34,windDuration:.40,aim:Math.PI,projectiles:[],recover:60});
  }
  function hold(level){
    assert(fight.attackDown());
    waitFor(()=>fight.hud().charge>=level);
    assert(fight.attackUp());
  }
  return {hero,fight,foes,aim,incoming,cast,step,waitFor,hold};
}

test('the fire ward damages nearby foes at cast and only an actual block empowers the charge pillars',()=>{
  for(const block of [false,true]){
    const {hero,fight,aim,incoming,cast,step,waitFor,hold}=arena();
    const attacker=aim(0,0,1.44);
    if(block)incoming(attacker);
    cast(1);
    assert(attacker.hp<4000);
    step(18);
    assert.equal(hero.hp,200);
    assert.equal(fight.hud().linkHint.startsWith('받아낸 불길'),block);
    hold(2);
    const pillars=waitFor(()=>{
      const effects=fight.fx.filter(fx=>fx.technique==='wilderness-pillar');
      return effects.length===2&&effects;
    });
    assert(pillars.every(fx=>Math.abs(fx.radius-(block?1.14:.88))<1e-7));
  }
});

test('iron checks locally and a real frontal guard buys one attack follow-through',()=>{
  for(const block of [false,true]){
    const {hero,fight,aim,incoming,cast,step}=arena('bell-breaker','iron-stance');
    const attacker=aim(0,0,1.35);
    if(block)incoming(attacker);
    cast(1);
    assert(attacker.hp<4000);
    step(19);
    assert.equal(hero.hp,200);
    assert.equal(fight.hud().linkHint.startsWith('철갑 후속'),block);
    cast(0);
    step(8);
    assert.equal(fight.fx.some(fx=>fx.variant==='iron-follow-through'),block);
  }
});

test('stone earns a second sweep from a real landing hit and stops safely at a wall',()=>{
  const {hero,fight,aim,cast,step}=arena('bell-breaker','stone-step');
  const foe=aim(0,0,3.92);
  cast(1);
  assert(hero.z>2.4&&foe.hp<4000);
  assert.match(fight.hud().linkHint,/돌파 적중/);
  cast(0);
  step(7);
  assert(fight.fx.some(fx=>fx.variant==='stone-follow-through'&&fx.contactInstant));
  const blocked=arena('bell-breaker','stone-step',{canWalk:(_x,z,r)=>z+r<1.22||z-r>1.65});
  blocked.aim(0,0,3.92);
  blocked.cast(1);
  assert(blocked.hero.z<.9);
  blocked.cast(0);
  blocked.step(8);
  assert(!blocked.fight.fx.some(fx=>fx.variant==='stone-follow-through'));
});

test('frost shatter requires a real attack-art hit on a chilled target in its field',()=>{
  const {hero,fight,aim,cast,step}=arena('bell-breaker','anchor');
  const foe=aim(0,0,1.63);
  cast(1);
  assert(foe.chill>0&&hero.utility.defense>=.29&&hero.utility.shatterPower>0);
  assert(fight.attackDown());
  assert(fight.attackUp());
  step(24);
  assert(hero.utility.shatterPower>0,'an ordinary hit does not consume the art follow-up');
  cast(0);
  assert.equal(hero.utility.shatterPower,0);
  const before=foe.hp;
  step(8);
  assert(foe.hp<before,'the separate shatter deals real damage');
});

test('a single real boss can trigger the standard and the origin fault reaches point blank',()=>{
  const {hero,fight,foes,aim,cast,step}=arena(null,'gathering-standard',{boss:true});
  const index=foes.findIndex(foe=>foe.boss);
  assert(index>=0);
  const boss=aim(index,0,3.10);
  cast(1);
  assert(boss.hp<4000&&hero.utility.standardReady);
  cast(0);
  assert.equal(hero.utility.standardReady,false);
  assert(fight.fx.some(fx=>fx.technique==='gathering-standard'&&fx.type==='eruption'));
  const close=arena();
  const near=close.aim(0,0,.65);
  close.cast(0);
  const opening=close.fight.fx.find(fx=>fx.fissure);
  assert.equal(opening.strikeAt,.09);
  close.step(7);
  assert(near.hp<4000);
});
