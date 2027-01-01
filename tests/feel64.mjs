// 64차: heavier stops, one split floor per closing swing, and its drawing.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createImpactResponse} from '../battle-feel.js';
import {SpriteBatch} from '../sprite-batch.js';
import {drawSkillFx,stepSkillFx} from '../skill-fx.js';

const frame=1/60;
const stop=h=>{
  const feel=createImpactResponse({stop:100,shake:100});
  feel.hit({who:'enemy',kind:'weapon',weight:.5,...h},1);
  return feel.pause;
};
const light=stop({impactForm:'slash'}),critical=stop({impactForm:'slash',critical:true});
const heavy=stop({impactForm:'cleave',heavy:true}),last=stop({impactForm:'cleave',heavy:true,killed:true,boss:true});
assert.ok(light>=.04&&light<critical&&critical<heavy&&heavy<last,'each rank of blow holds longer');
assert.ok(last<=.18,'a stop never outlasts its budget');
assert.equal(createImpactResponse({stop:0,shake:100}).pause,0);
{
  const feel=createImpactResponse({stop:0,shake:100});
  feel.hit({who:'enemy',kind:'weapon',weight:.5,impactForm:'slash',heavy:true},1);
  assert.equal(feel.pause,0,'the stop slider still switches every pause off');
}
// A stream of light hits cannot freeze the fight.
{
  const feel=createImpactResponse({stop:100,shake:100});
  let held=0;
  for(let i=0;i<60;i++){
    const now=1+i/20;
    feel.hit({who:'enemy',kind:'weapon',weight:.5,impactForm:'slash',sweepId:i},now);
    held+=feel.pause;feel.consume(1/20,1/20);
  }
  assert.ok(held/3<.33,'stops took '+held/3+' of each second');
}

function swings(weapon,count){
  const hero={x:0,z:0,weapon,critChance:0},hits=[];
  const room={canWalk:()=>true,bellStage:{waves:[['shade','shade']]}};
  const sim=createFight({hero,room,training:true,kind:'normal',onHit:h=>hits.push(h),onCue(){},onKill(){}});
  const tick=(n=1)=>{for(let i=0;i<n;i++)sim.update(frame)};
  tick(25);
  const foes=sim.actors.filter(a=>a!==sim.actors[0]&&a.hp>0);
  const place=()=>foes.forEach((e,i)=>Object.assign(e,{x:i?.5:-.5,z:1.9,angle:Math.PI,hp:9e4,maxHp:9e4,recover:12,vx:0,vz:0,speed:0}));
  const seen=new Set(),ruptures=[];let finishers=0;
  for(let n=0;n<count;n++){
    place();
    const before=hits.length;
    assert(sim.attackDown());assert(sim.attackUp());
    for(let i=0;i<50;i++){
      tick();place();
      for(const f of sim.fx)if(f.kit==='rupture'&&!seen.has(f)){seen.add(f);ruptures.push(f)}
    }
    if(hits.slice(before).some(h=>h.finisher))finishers++;
  }
  return {ruptures,finishers,hits};
}
for(const weapon of ['sword','greatsword']){
  const {ruptures,finishers,hits}=swings(weapon,8);
  assert.ok(finishers>0,weapon+' reached a closing blow');
  assert.ok(hits.some(h=>!h.finisher),'ordinary cuts were thrown too');
  assert.equal(ruptures.length,finishers,weapon+': one split floor per closing swing, none for ordinary cuts');
  for(const f of ruptures)assert.ok(Number.isFinite(f.angle)&&f.radius>1.4&&f.side==='hero');
}

// Attack skills split the floor on their forceful landing, sparingly under
// a skill that only grinds, and never for a utility skill.
function skill(weapon,id,slot,distance=1.8,frames=120){
  const hero={x:0,z:0,critChance:0,weapon,artUnlocks:{first:true,second:true},
    techniques:{[slot?'second':'first']:id},learnedTechniques:[id]};
  const room={canWalk:()=>true,bellStage:{waves:[['shade']],meter:100,rings:0,readyAt:0}};
  const sim=createFight({hero,room,training:true,kind:'normal',controls:{attackMode:'draw'}});
  for(let i=0;i<30;i++)sim.update(frame);
  const enemy=sim.actors.find(e=>e!==hero&&!e.ally);
  Object.assign(enemy,{x:0,z:distance,hp:1e6,maxHp:1e6,anchor:true,kitStunUntil:999,vx:0,vz:0});
  assert.ok(sim.useSkill(slot),weapon+' '+id);
  const seen=new Set();
  for(let i=0;i<frames;i++){sim.update(frame);for(const f of sim.fx)if(f.kit==='rupture')seen.add(f)}
  return seen.size;
}
for(const [weapon,id,distance] of [['greatsword','skyfall-leap',3.8],['greatsword','cyclone'],['scales','thunderfall'],['sword','flash-thrust']]){
  const n=skill(weapon,id,0,distance,170);
  assert.ok(n>=1&&n<=170/60/.35+1,weapon+' '+id+' split the floor '+n+' times');
}
{
  const n=skill('sword','host-blades',0,1.8,170);
  assert.ok(n>=1&&n<=3,'a grinding skill splits the floor now and then: '+n);
}
assert.equal(skill('bow','snare',1,1.3),0,'utility skills leave the floor whole');
assert.equal(skill('wand','healing-lantern',1),0);

// A felled foe goes up rather than away, and both ends of the flight show.
{
  const {throwOf}=await import('../fling.js');
  const light=throwOf({weight:.4}),big=throwOf({heavy:true,weight:1});
  assert.ok(big.speed<9.5&&light.speed<6.2,'throws stay near the blow');
  assert.ok(big.lift>light.lift&&big.speed>light.speed);
  const hero={x:0,z:0,weapon:'sword',critChance:0,hp:1e4,maxHp:1e4},kits=new Set();
  const sim=createFight({hero,kind:'normal',rank:4,room:{spawn:{x:0,z:0},canWalk:()=>true},onHit(){},onKill(){}});
  for(let i=0;i<90;i++)sim.update(frame);
  const foes=sim.actors.filter(a=>a!==hero&&!a.ally);
  foes.forEach((e,i)=>Object.assign(e,{x:i?40+i:0,z:i?40:2,vx:0,vz:0,kitStunUntil:1e4,hp:i?1e6:1,maxHp:1e6}));
  hero.x=hero.z=0;hero.angle=0;const from=foes[0].z;
  sim.attackDown();sim.attackUp();
  for(let i=0;i<110;i++){sim.update(frame);for(const f of sim.fx)if(f.kit)kits.add(f.kit)}
  assert.ok(kits.has('launch')&&kits.has('thud'),'launch and landing are drawn: '+[...kits]);
  assert.ok(foes[0].z-from>.6&&foes[0].z-from<3.2,'it lands '+(foes[0].z-from)+' away');
  for(const kit of ['launch','thud'])stepSkillFx({type:'kit',kit,x:0,z:0,radius:1.4,angle:0,weight:.8,color:'#ffd98a',progress:0,duration:.45},frame,0,1);
}

// The seams run out from the contact and are gone by the end.
const batch=new SpriteBatch(),ribbons=[];
const emit=batch.ribbon.bind(batch);
batch.ribbon=(...a)=>{ribbons.push(a);emit(...a)};
const f={type:'kit',kit:'rupture',x:0,z:0,radius:2,angle:0,color:'#ffcf6e',progress:0,duration:1.1};
stepSkillFx(f,frame,0,1);
const reach=p=>{
  ribbons.length=0;f.progress=p;drawSkillFx(batch,f,p*1.1);
  return Math.max(0,...ribbons.flatMap(a=>a[0].map(q=>q[2])));
};
const early=reach(.02),full=reach(.4);
assert.equal(ribbons.length,6,'three seams, each a glow and a core');
assert.ok(early<full&&full>2.5,'seams race forward: '+early+' then '+full);
console.log('64차 feel: stops, single rupture per closing swing and seams passed');
