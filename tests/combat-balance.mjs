// node tests/combat-balance.mjs
// A reproducible input benchmark, not a ranking of classes. The stationary
// target cannot fight back, so reach, area control and survival have no value.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {covenantStatus} from '../covenant-gear.js';

function duel(weapon,{rate=60,range=1.65,...stats}={}){
  const hero={weapon,x:0,z:0,hp:1000,maxHp:1000,mana:70,maxMana:70,critChance:0,...stats};
  const hits=[];
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true},
    onHit:hit=>{if(hit.who==='enemy')hits.push(hit)}});
  const tick=(n=1)=>{for(let i=0;i<n;i++)sim.update(1/rate)};
  tick(rate/2);
  const enemy=sim.actors[1];
  Object.assign(enemy,{x:0,z:range,hp:1e7,maxHp:1e7,anchor:true,kitStunUntil:1000});
  const tap=()=>sim.attackDown()&&sim.attackUp();
  const full=()=>hits.filter(hit=>hit.kind==='weapon'&&hit.chargeLevel===3);
  return {hero,sim,enemy,tick,tap,full};
}

// Press at 200 ms intervals. For the drawn bell, hold only every fourth
// accepted input and release as soon as the final charge tier is reached.
function trial(weapon,style,stats={}){
  const rate=stats.rate||60,seconds=24;
  const {hero,sim,enemy,tick,tap,full}=duel(weapon,stats);
  let accepted=0,waiting=0,drawing=false;
  for(let i=0;i<rate*seconds;i++){
    if(i>=waiting){
      if(drawing){
        if(hero.charge>=1){
          assert(sim.attackUp());
          drawing=false;accepted=0;
          waiting=i+Math.round(.20*rate);
        }
      }else if(style==='hold'||(style==='bell'&&accepted===3)){
        drawing=sim.attackDown();
      }else{
        if(tap())accepted++;
        waiting=i+Math.round(.20*rate);
      }
    }
    tick();
  }
  const damage=enemy.maxHp-enemy.hp;
  assert(damage>0&&hero.hp===hero.maxHp);
  return {dps:Math.round(damage/seconds*100)/100,charged:full().map(h=>h.damage)};
}

const focused={artTraining:{focus:3}};
const bell={secret:'fourth-bell'};
for(const weapon of ['sword','greatsword','wand','bow','scales']){
  const basic=trial(weapon,'tap'),held=trial(weapon,'hold'),trained=trial(weapon,'hold',focused);
  assert.equal(basic.charged.length,0);
  assert(held.charged.length>0);
  if(weapon!=='wand')assert(trained.dps>held.dps,weapon);
  console.log(weapon,'tap / full / focus 3 DPS',basic.dps,held.dps,trained.dps);
}

// Wand investment goes into the host, not a second multiplier on the lash.
function lash(stats){
  const {sim,hero,tick,full}=duel('wand',stats);
  assert(sim.summonPress());tick(30);sim.summonRelease();tick(30);
  const ally=sim.actors.find(a=>a.summonId);
  assert(ally);
  // An expired, stronger blessing must not revive on the next whip.
  Object.assign(ally,{hp:1,whipUntil:sim.elapsed-.1,whipPower:99,whipHaste:99});
  assert(sim.attackDown());
  for(let n=0;n<180&&hero.charge<1;n++)tick();
  assert(sim.attackUp());tick(20);
  assert.equal(full().length,1);
  return {lash:full()[0].damage,power:ally.whipPower,haste:ally.whipHaste,hp:ally.hp,duration:ally.whipUntil-sim.elapsed};
}
const base=lash(),trained=lash(focused);
assert.equal(base.lash,trained.lash);
assert(trained.power<99&&trained.haste<99);
for(const k of ['power','haste','hp','duration'])assert(trained[k]>base[k],k);

for(const rate of [30,60,120]){
  const basic=trial('sword','tap',{...bell,rate});
  const drawn=trial('sword','bell',{...bell,rate});
  assert(drawn.charged.length>0);
  assert(drawn.dps>basic.dps,'the fully drawn fourth beat should repay its wind-up');
  assert(Math.min(...drawn.charged)>Math.max(...basic.charged)*1.2);
  console.log('Fourth bell',rate+' Hz','tap / drawn DPS',basic.dps,drawn.dps,
    'maximum hits',basic.charged.length,drawn.charged.length);
}

// A real fourth hit must supply the first step of Dawn's two-part recipe.
// Compare at identical input timings with and without its extra projectiles.
function crossing(equipped){
  const id='covenantL1';
  const {hero,sim,enemy,tap,tick,full}=duel('sword',{...bell,...focused,uniquePowers:equipped?[id]:[]});
  for(let i=0;i<3;i++){assert(tap());tick(12)}
  assert(sim.attackDown());tick(70);assert(sim.attackUp());tick(30);
  assert.equal(full().length,1);
  if(equipped)assert.equal(covenantStatus(hero,id).next,'first');
  assert(sim.useSkill(0));tick(60);
  if(equipped)assert(covenantStatus(hero,id).cooldown>0);
  return enemy.maxHp-enemy.hp;
}
const plain=crossing(false),linked=crossing(true);
assert(linked>plain);
console.log('Fourth bell + focus 3 + first skill, without / with Dawn',plain,linked);
