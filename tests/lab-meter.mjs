// node tests/lab-meter.mjs
import assert from 'node:assert/strict';
import {createLabMeter} from '../lab-meter.js';
import {showLabScore} from '../lab-score.js';
import {createFight} from '../fight.js';
import {secretChoices} from '../secrets.js';

// The half-open window starts with an actual hit, even at clock zero.
// Pausing, waiting before the first hit and a late tick never change the DPS denominator.
assert.throws(()=>createLabMeter(2,'sword',''),RangeError);
for(const start of [0,53.75]){
  const meter=createLabMeter(1,'sword','네 번째 종');
  assert(!meter.advance(start));
  assert.equal(meter.started,null);
  assert.equal(meter.remaining(start),20);
  meter.record(start,60,'weapon',false,true);
  meter.record(start,100,'weapon',true,false);
  for(let i=0;i<5;i++)assert(!meter.advance(start+12));
  assert.equal(meter.remaining(start+12),8);
  meter.record(start+20-1/60,40,'fire',false,false);
  meter.record(start+20,999,'weapon',false,true);
  assert(meter.done);
  meter.record(start+22,999,'skill',false,true);
  assert.equal(meter.remaining(start+22),0);
  assert.deepEqual(meter.score,{weapon:'sword',secret:'네 번째 종',targets:1,seconds:20,
    total:200,hits:3,peak:100,critical:1,damage:{normal:60,charge:100,other:40,skill:0,summon:0,gear:0}});
}

// A projectile retains its origin through a follow-up or an overlapping buff.
const attribution=createLabMeter(1,'wand','향로의 불씨');
attribution.record(0,7,'weapon',true,false,{shot:{familiarOrigin:{x:0,z:1}}});
attribution.record(.1,9,'skill',true,false,{gearEffect:true,kitChargeLevel:3});
assert.equal(attribution.score.damage.summon,7);
assert.equal(attribution.score.damage.gear,9);
assert.equal(attribution.score.damage.charge,0);

// Use the real combat pipeline. Cross-check the measurements against both the
// damage events and the health removed from the fixed targets.
for(const weapon of ['sword','greatsword','bow','scales','wand'])for(const count of [1,3]){
  const secret=secretChoices(weapon)[0];
  const meter=createLabMeter(count,weapon,secret.name);
  const spawn={x:1,z:2};
  const room={canWalk:()=>true,spawn,lab:true,practiceDrill:true,labMeter:meter};
  const hero={...spawn,angle:Math.PI,weapon,secret:secret.id,lab:true,critChance:1,
    artUnlocks:{first:true,second:true},uniquePowers:['covenantL1']};
  const hits=[];
  const sim=createFight({room,hero,training:true,kind:'normal',
    onHit:hit=>{if(hit.who==='enemy')hits.push(hit)},onWin:()=>assert.fail('Lab triggered a room reward')});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(30);
  const foes=sim.actors.slice(1);
  const positions=()=>foes.map(e=>[e.x,e.z]);
  const initial=positions();
  assert.equal(foes.length,count);
  assert.equal(meter.started,null);
  assert.equal(meter.score.total,0);
  if(weapon==='scales'&&count===3){
    // A weight falling inside the field chains lightning to the other two.
    assert(sim.useSkill(1));tick(60);
  }
  assert(sim.attackDown());tick(170);
  assert(sim.attackUp());tick(102);
  if(weapon==='greatsword'){
    // Stored edges and the delayed slam both originate in this draw.
    assert(hits.some(hit=>hit.kind==='skill'));
    assert.equal(meter.score.damage.skill,0);
    assert.equal(meter.score.damage.charge,meter.score.total-meter.score.damage.normal);
  }
  if(weapon==='scales'&&count===3){
    assert(hits.some(hit=>hit.kind==='shock'));
    assert.equal(meter.score.damage.charge,meter.score.total);
  }
  assert(sim.useSkill(0));tick(1200);
  assert(meter.done);
  const {score}=meter;
  assert(score.damage.charge>0);
  assert(score.damage.gear>0);
  assert(weapon==='wand'?score.damage.summon>0:score.damage.skill>0);
  assert.equal(score.hits,hits.length);
  assert.equal(score.critical,hits.filter(h=>h.critical).length);
  assert.equal(score.peak,Math.max(...hits.map(h=>h.damage)));
  assert.equal(score.total,hits.reduce((sum,h)=>sum+h.damage,0));
  assert.equal(score.total,Object.values(score.damage).reduce((sum,value)=>sum+value,0));
  assert.equal(score.total,foes.reduce((sum,e)=>sum+(e.maxHp-e.hp),0));
  assert.deepEqual(positions(),initial);
}

// The result compares the previous attempt at this target count only.
// Keep this tiny DOM double local so the test also runs without a browser.
class Node {
  children=[];textContent='';dataset={};style={setProperty(){}};
  classList={add:cls=>{this.className+=' '+cls}};
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  setAttribute(){}
  get text(){return [this.textContent,...this.children.map(child=>child.text)].join(' ')}
}
const before=globalThis.document;
try{
  globalThis.document={createElement:()=>new Node()};
  const root=new Node(),selected=[];
  const start=n=>selected.push(n);
  const current=createLabMeter(1,'sword','네 번째 종');
  current.record(0,300,'weapon',true);
  const score=current.score;
  const previous={3:{...score,targets:3,total:900}};
  showLabScore(root,{score,start,previous});
  assert.match(root.text,/첫 기록/);
  assert.doesNotMatch(root.text,/직전 조합/);
  previous[1]={...score,total:200,weapon:'bow',secret:'북극성'};
  showLabScore(root,{score,start,previous});
  assert.match(root.text,/초당 피해 15/);
  assert.match(root.text,/직전 10 \+50%/);
  assert.match(root.text,/직전 조합 · 궁수 · 북극성/);
  showLabScore(root,{weapon:score.weapon,secret:score.secret,start,previous});
  assert.match(root.text,/직전 초당 10/);
  assert.match(root.text,/직전 초당 45/);
  for(const button of root.children[0].children.filter(el=>el.onclick))button.onclick();
  assert.deepEqual(selected,[1,3]);
}finally{
  if(before===undefined)delete globalThis.document;
  else globalThis.document=before;
}
console.log('Lab meter: combat clock, source totals, five classes, fixed targets and per-count comparisons passed.');
