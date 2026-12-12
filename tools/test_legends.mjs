import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {legends} from '../treasures.js';
import {gearQuality} from '../equipment.js';

const arena={canWalk:()=>true};
const tick=(fight,frames)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
function room(legendPowers,extra={}){
  const hero={x:0,z:0,weapon:'sword',hp:900,maxHp:900,mana:300,maxMana:300,artUnlocks:{first:true,second:true},legendPowers,...extra};
  const fight=createFight({hero,room:arena,kind:'normal'});
  tick(fight,30);
  const foes=fight.actors.filter(a=>a!==hero&&!a.ally);
  foes.forEach((foe,i)=>Object.assign(foe,{x:i?20+i:0,z:i?20:1.3,anchor:true,recover:99,windLeft:0,ward:false,hp:1000,maxHp:1000}));
  return {hero,fight,foes};
}

test('every legend names its power and passage', ()=>{
  for(const [id,[name,power,passage]] of Object.entries(legends)){
    assert.ok(name&&power.includes(' · ')&&passage,id);
  }
});

test('boss floor, legendary and set breakpoints', ()=>{
  assert.equal(gearQuality('boss',.999,0),'rare');
  assert.equal(gearQuality('boss',.075,0),'epic');
  assert.equal(gearQuality('boss',.04,0),'legend');
  assert.equal(gearQuality('boss',.039,0),'set');
});

test('the flint knife finishes a weakened common foe', ()=>{
  const {fight,foes}=room(['flint']);
  foes[0].hp=140;
  assert(fight.attackDown());fight.attackUp();tick(fight,20);
  assert(foes[0].hp<=0,'the strike finishes the foe outright');
});

test('the sun and moon stand still on a full charge', ()=>{
  const {fight,foes}=room(['star']);
  assert(fight.restoreAttackCharge({weapon:'sword',strike:fight.hud().chargeStrike,progress:1}));
  fight.attackUp();tick(fight,20);
  assert(foes.slice(1).every(foe=>foe.boss||foe.kitStunUntil>fight.elapsed),'the whole field stops');
});

function skillDamage(legendPowers,{utility=false,big=false}={}){
  const {fight,hero,foes}=room(legendPowers);
  if(big){foes[0].maxHp=foes[0].hp=8000}
  tick(fight,40);
  if(utility){assert(fight.useSkill(1));tick(fight,40)}
  hero.mana=300;
  const before=foes[0].hp;
  assert(fight.useSkill(0));tick(fight,90);
  return before-foes[0].hp;
}

test('the measuring reed marks the strongest foe for more damage', ()=>{
  const plain=skillDamage([],{big:true}),measured=skillDamage(['reed'],{big:true});
  assert(measured>plain*1.15,`${measured} vs ${plain}`);
});

test('Elijah\'s mantle repeats the next attack skill after a utility', ()=>{
  const plain=skillDamage([],{utility:true,big:true}),doubled=skillDamage(['mantle'],{utility:true,big:true});
  assert(doubled>plain*1.6,`${doubled} vs ${plain}`);
});
