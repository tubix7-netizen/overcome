import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {learnTechniqueForm} from '../technique-forms.js';

function setup(weapon,techniques,forms=[],room={}){
  const hero={x:0,z:0,angle:0,weapon,hp:200,maxHp:200,maxMana:180,mana:180,critChance:0,
    techniques,learnedTechniques:Object.values(techniques)};
  for(const [slot,id] of forms)assert(learnTechniqueForm(hero,slot,id),id);
  const hits=[];
  const sim=createFight({hero,kind:'normal',
    room:{canWalk:()=>true,enemySpawns:[{x:0,z:3.4},{x:2,z:5},{x:-3,z:5}],...room},
    onHit:h=>hits.push(h)});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(24);
  const foes=sim.actors.slice(1);
  foes.forEach((target,i)=>Object.assign(target,{x:18+i,z:14,hp:800,maxHp:800,anchor:true,
    ward:false,windLeft:0,recover:60,vx:0,vz:0,speed:0}));
  const move=(i,x,z,extra)=>Object.assign(foes[i],{x,z,...extra});
  function cast(slot){
    assert(sim.useSkill(slot));
    for(let i=0;i<60;i++){
      tick(1);
      if(sim.hud().skillCooldowns[slot]>.5)return;
    }
    assert.fail('No skill cast');
  }
  return {hero,sim,foes,move,tick,cast,hits};
}
const slash=fx=>fx.technique==='dawn-reprisal'&&fx.shot;

{
  const {sim,cast,tick}=setup('sword',{first:'dawn-reprisal'},[[0,'forked-dawn']]);
  cast(0);
  const wings=sim.fx.filter(slash);
  assert.equal(wings.length,2);
  assert(wings.every(shot=>shot.variant==='forked-dawn'&&shot.x*shot.angle<0),'both wings move toward the center');
  for(let i=0;i<65;i++){
    tick(1);
    assert(!sim.fx.some(f=>slash(f)&&f.followUp),'uncued cast does not create a free return');
  }
}

for(const selected of ['forked-dawn','standing-dawn']){
  const {sim,move,tick,cast}=setup('sword',{first:'dawn-reprisal',second:'watchful-step'},[[0,selected]]);
  move(0,0,1.40,{anchor:false,profile:null,pattern:'swing',swingReach:4.15,
    windLeft:.21,windDuration:.30,aim:Math.PI,projectiles:[],recover:4});
  cast(1);tick(8);assert(sim.fx.some(f=>f.text==='완벽 회피'));
  cast(0);
  const first=sim.fx.filter(slash);
  assert.equal(first.length,selected==='forked-dawn'?2:1);
  let extra;
  for(let i=0;i<65&&!extra;i++){tick(1);extra=sim.fx.find(f=>slash(f)&&f.followUp)}
  assert(extra&&extra.variant===selected);
  assert.equal(extra.returning,selected==='forked-dawn');
  if(selected==='standing-dawn'){
    assert.equal(extra.angle,first[0].angle);
    assert(extra.radius>first[0].radius);
  }
}

for(const selected of ['retreating-step','crossing-reply']){
  const {hero,sim,foes,move,tick,cast}=setup('sword',{second:'watchful-step'},[[1,selected]]);
  move(0,0,1.35,{anchor:false,profile:null,pattern:'swing',swingReach:4.6,
    windLeft:.21,windDuration:.30,aim:Math.PI,projectiles:[],recover:4});
  cast(1);
  assert(selected==='retreating-step'?hero.z<-1.8:hero.z>.65);
  tick(8);assert(sim.fx.some(f=>f.text==='완벽 회피'));
  const counter=sim.fx.filter(f=>f.variant===selected&&(f.type==='slash'||f.shot)).at(-1);
  assert(counter);
  if(selected==='retreating-step')assert(counter.shot&&counter.radius<.33);
  else assert.equal(counter.sweep,2.56);
  tick(22);assert(foes[0].hp<800,'the form counter inflicts real damage');
}

for(const selected of ['running-fault','split-fault']){
  const {hero,sim,move,tick,cast,hits}=setup('greatsword',{first:'fault-hammer'},[[0,selected]]);
  hero.artTraining['mastery:greatsword:0:fault-hammer']=4;
  move(0,0,selected==='running-fault'?2.5:3.5,{hurtRadius:.7});
  cast(0);
  const marks=sim.fx.filter(f=>f.technique==='fault-hammer'&&f.variant===selected);
  if(selected==='running-fault'){
    assert.deepEqual(marks.map(f=>f.strikeAt),[.20,.34,.48]);
    assert(marks[0].z<marks[1].z&&marks[1].z<marks[2].z);
    assert(marks.every(f=>Math.abs(f.radius-1.78)<1e-9),'mastery radius belongs to each real impact');
  }else{
    assert.equal(marks.length,2);
    assert(marks[0].x<0&&marks[1].x>0);
    assert(marks.every(f=>f.strikeAt===.31));
  }
  tick(40);
  assert.equal(hits.filter(h=>h.who==='enemy').length,1,'overlapping impact sites cannot multi-hit a target');
}

function defend(variant){
  const {hero,move,tick,cast}=setup('greatsword',{second:'gathering-standard'},variant?[[1,variant]]:[]);
  move(0,0,1.30,{anchor:false,profile:null,pattern:'swing',swingReach:3.9,
    windLeft:.44,windDuration:.48,aim:Math.PI,projectiles:[],recover:4,damage:25});
  cast(1);
  if(variant){
    assert.equal(hero.utility.z,hero.z);
    assert.equal(hero.utility.defense,.16);
  }
  tick(25);
  return 200-hero.hp;
}
assert.equal(defend(null),25);
assert.equal(defend('ground-standard'),21,'ground standard mitigation applies at its actual place');

{
  const {hero,sim,foes,move,tick,cast}=setup('greatsword',
    {first:'bell-breaker',second:'gathering-standard'},[[1,'repelling-standard']]);
  move(0,0,2.75,{anchor:false});
  cast(1);
  assert.equal(hero.utility.variant,'repelling-standard');
  assert(foes[0].z>2.75,'repelling moves an ordinary enemy away from the forward flag');
  cast(0);
  assert.equal(hero.utility.standardReady,false,'one nearby foe triggers a repelling flag');
  assert(sim.fx.some(f=>f.type==='eruption'&&f.variant==='repelling-standard'));
  tick(28);assert(foes[0].hp<800);
}

console.log('All eight sword and greatsword forms have distinct live behavior.');
