import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function fixture(weapon,techniques,{kind='normal',walls=()=>true}={}){
  const hero={x:0,z:0,angle:0,weapon,hp:200,maxHp:200,maxMana:180,mana:180,
    techniques,learnedTechniques:Object.values(techniques)};
  const room={canWalk:walls,enemySpawns:[{x:0,z:3.4},{x:2,z:5},{x:-3,z:5}]};
  const sim=createFight({hero,room,kind});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(24);
  const foes=sim.actors.filter(a=>a!==hero);
  foes.forEach((a,i)=>Object.assign(a,{x:18+i,z:13,hp:800,maxHp:800,anchor:true,ward:false,
    windLeft:0,recover:60,vx:0,vz:0}));
  const move=(i,x,z,extra)=>Object.assign(foes[i],{x,z,...extra});
  function cast(slot){
    assert(sim.useSkill(slot));
    for(let i=0;i<40;i++){
      tick(1);
      if(sim.hud().skillCooldowns[slot]>.5)return;
    }
    assert.fail('No skill cast');
  }
  return {hero,sim,foes,move,tick,cast};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const isEcho=f=>f.technique==='dawn-reprisal'&&f.returning;

{
  const {sim,foes,move,tick,cast}=fixture('sword',{first:'dawn-reprisal'});
  move(0,0,2.2);
  cast(0);
  assert(sim.fx.some(f=>f.technique==='dawn-reprisal'&&f.shot&&!f.returning));
  for(let i=0;i<60;i++){
    tick(1);
    assert(!sim.fx.some(isEcho),'an unarmed cast has no second projectile');
  }
  assert(foes[0].hp<800,'the first wave is a useful attack by itself');
}

{
  const {hero,sim,foes,move,tick,cast}=fixture('sword',{first:'dawn-reprisal',second:'watchful-step'},
    {walls:(x,z,radius=0)=>z>.85||x+radius<.58});
  move(0,0,1.40,{anchor:false,profile:null,pattern:'swing',swingReach:3.65,
    windLeft:.21,windDuration:.30,aim:Math.PI,projectiles:[],recover:4,speed:0});
  cast(1);
  assert(hero.x<-1.3,'sidesteps toward the side with clearance');
  assert.equal(foes[0].hp,800);
  tick(8);
  assert.equal(hero.hp,200,'the positioned enemy actually releases during the evade');
  assert(foes[0].hp<800,'the successful sidestep retaliates before any attack art');
  assert(sim.fx.some(f=>f.technique==='watchful-step'&&f.type==='slash'));
  assert(sim.fx.some(f=>f.text==='완벽 회피'));
  cast(0);
  const first=sim.fx.find(f=>f.technique==='dawn-reprisal'&&f.shot&&!f.returning);
  assert(first);
  let echo;
  for(let i=0;i<66&&!echo;i++){
    tick(1);echo=sim.fx.find(isEcho);
  }
  assert(echo);
  assert(Math.abs(Math.cos(echo.angle-first.angle)+1)<1e-8,'return retraces the first direction');
  const beforeEchoHit=foes[0].hp;
  const id=echo.id;
  for(let i=0;i<45;i++){
    tick(1);
    assert(sim.fx.filter(f=>isEcho(f)&&f.id!==id).length===0,'a successful evade grants only one return shot');
  }
  assert(foes[0].hp<beforeEchoHit,'a returning blade deals its own damage');
}

{
  const {hero,sim,move,tick,cast}=fixture('sword',{second:'watchful-step'});
  move(0,0,2.7);
  cast(1);tick(28);
  assert(Math.abs(hero.x)>1.5);
  assert(!sim.fx.some(f=>f.technique==='watchful-step'&&f.type==='slash'),'an idle sidestep cannot trigger free damage');
}

{
  const {sim,foes,move,tick,cast}=fixture('greatsword',{first:'fault-hammer'});
  move(0,0,3.94);move(1,0,.84);
  cast(0);
  const fault=sim.fx.find(f=>f.technique==='fault-hammer');
  assert(fault?.fissure&&fault.z>3.4);
  tick(20);assert.equal(foes[0].hp,800,'the raised impact site remains a warning until the delay');
  tick(8);assert(foes[0].hp<800);
  assert.equal(foes[1].hp,800,'the fault rewards spacing outside point-blank range');
}

{
  const {hero,sim,foes,move,tick,cast}=fixture('greatsword',{first:'bell-breaker',second:'gathering-standard'},
    {walls:(x,z,r=0)=>z<1.75 || x+r< -1.65 || x-r>-.87});
  move(0,0,4.3,{anchor:false,speed:0});move(1,2.42,4.2,{anchor:false,speed:0});
  move(2,-2.4,4.06,{anchor:false,speed:0});
  cast(1);
  const flag=hero.utility,initialSpread=distance(foes[1],flag);
  tick(30);
  assert(distance(foes[1],flag)<initialSpread-.65,'an ordinary foe is pulled far enough to form a cluster');
  assert.equal(foes[2].x,-2.4,'the separating wall stops the pull');
  assert.equal(foes[0].hp+foes[1].hp+foes[2].hp,2400,'grouping foes does not do free damage');
  cast(0);
  assert(sim.fx.some(f=>f.technique==='gathering-standard'&&f.type==='eruption'),'a different attack complements the flag');
  assert.equal(flag.standardReady,false,'one placed flag grants one follow-up');
  const before=foes[1].hp;
  tick(15);
  assert(foes[1].hp<before,'the gathered target takes actual follow-up damage');
  assert.equal(foes[2].hp,800);
}

{
  const {foes,move,tick,cast}=fixture('greatsword',{first:'fault-hammer',second:'gathering-standard'},{kind:'boss'});
  const leader=foes[0];
  assert(leader.boss);
  move(0,0,4.05,{anchor:false,speed:0});
  cast(1);tick(32);
  assert.equal(leader.z,4.05,'a boss in the gathering radius is not pulled');
  const initial=leader.poise||0;
  cast(0);tick(30);
  assert(leader.poise>=initial+35,'a fault hit builds actual boss poise');
}

console.log('Sword alternate arts, earned counter combo, spacing, and wall-safe crowd pull passed.');
