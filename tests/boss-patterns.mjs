// node tests/boss-patterns.mjs
import assert from 'node:assert/strict';
import {weaponLabels,DIFFICULTIES} from '../campaign.js';
import {midBosses} from '../mid-bosses.js';
import {bossScore,bossSequence,bossShapes,bossTell} from '../boss-moves.js';
import {createFight} from '../fight.js';

const roles=[...Object.keys(midBosses),'nicolas','congregation','balak','balaam','jezebel','warden','old_self',
  'harlot','ten_kings','eighth_king','fallen_angel','dragon','serpent','sin','false_sin'];
const origin={x:0,z:-3},mark={x:0,z:0},previous={x:-3,z:0};
const lane=(_,angle,range,radius)=>({angle,range,radius});
const stats={moves:0,beats:0};
for(const role of roles)
for(const church of role==='warden'?['ephesus','sardis','philadelphia','laodicea']:['ephesus'])
for(const weapon of role==='old_self'?Object.keys(weaponLabels):['sword']){
  const score=bossScore(role,church,weapon),initial=JSON.stringify(score);
  const actor={role,church,weapon,score,actions:2};
  if(role==='false_sin')Object.assign(actor,{role:'sin',falseIncarnation:true});
  const group=role==='ten_kings'||role==='fallen_angel';
  const solo=!group&&!['balak','balaam','false_sin'].includes(role);
  const final=['old_self','harlot','eighth_king','dragon','serpent','sin'].includes(role);
  for(const difficulty of DIFFICULTIES)
  for(const tactics of [0,1,2])
  for(const stage of [1,2,3])
  for(const [key,original] of Object.entries(score)){
    if(key==='finale'&&stage!==3||stage<(original.stage||1))continue;
    const move=bossSequence({...actor,stage},key,difficulty,tactics);
    const gate=original.beats.some(b=>b.counterOnly||b.kind==='refuge');
    if(group)assert.equal(move.beats.length,original.beats.length);
    else{
      assert(move.beats.length>=2);
      if(stage>=2)assert.equal(move.beats.length,original.beats.length+(key==='finale'&&final?2:1));
      else if(original.beats.length>1)
        assert.equal(move.beats.length,original.beats.length+Number(solo&&tactics===2&&!gate));
    }
    for(const [index,beat] of move.beats.entries()){
      const shapes=bossShapes(beat,origin,mark,0,.7,.35,lane,()=>true,()=>true,previous);
      const tell=bossTell({cast:{beat,shapes,move,index,anchors:[{hp:1},{hp:1}]}});
      assert(tell&&shapes.length>0,role+' '+key);
      if(beat.fresh)assert(beat.minimumWind>=.84&&beat.tell);
      if(beat.pursuit)assert(solo&&tactics&&index>0&&beat.pursuit.leap&&beat.pursuit.minimumWind>=.90);
      if(beat.intercept)assert(solo&&tactics===2&&beat.fresh&&!beat.innerRadius&&!beat.leap);
      if(beat.counterOnly||beat.kind==='refuge')assert(move.beats.slice(index).every(b=>!b.fresh));
      if(beat.kind==='bolt')assert.equal(shapes[0].radius,.35+(beat.shotRadius??.23));
      if(beat.kind==='beam'||beat.kind==='rush')assert(shapes.every(p=>p.radius===beat.width));
      if(beat.core)assert(shapes[0].innerRadius-shapes[1].radius>1.20);
      if(beat.echo)assert.deepEqual(shapes.map(p=>p.x),[mark.x,previous.x]);
      stats.beats++;
    }
    stats.moves++;
  }
  assert.equal(JSON.stringify(score),initial,'do not compound size across casts or fights');
}
const score=bossScore('nicolas','ephesus','sword');
const reach=(stage,difficulty)=>bossSequence({role:'nicolas',score,stage},'swing',difficulty).beats[0].radius;
assert(reach(1,'normal')>score.swing.beats[0].radius);
assert(reach(3,'normal')>reach(1,'normal')&&reach(3,'truth')>reach(3,'normal'));

function arena(church,weapon='sword',extra={},kind='elite'){
  const hero={weapon,x:0,z:0,hp:2e4,maxHp:2e4,cycle:10,...extra};
  const sim=createFight({hero,room:{canWalk:()=>true,omen:'frenzy'},difficulty:'truth',church,kind});
  function until(done,n=600){
    while(!done()&&n-->0)sim.update(1/60);
    assert(done(),church+' did not reach the requested beat');
  }
  until(()=>sim.actors.some(a=>a.boss));
  const boss=sim.actors.find(a=>a.boss);
  boss.recover=5;
  until(()=>sim.elapsed>1);
  Object.assign(boss,origin,{recover:0,vx:0,vz:0});
  return {hero,sim,boss,until};
}
// The priest's crossing rays share one contact. A sacrificed first ally
// must not cause the next ally to be skipped; one robe blocks the whole beat.
for(const robe of [false,true]){
  const {hero,sim,boss,until}=arena('thyatira','wand',{summonHost:[{id:'origin'},{id:'origin'}],
    churchPowers:robe?['white_robe']:[]});
  const [first,second]=sim.actors.filter(a=>a.summonId);
  boss.rotation=['beam'];
  until(()=>boss.cast&&boss.windLeft<=1/60);
  const health=hero.hp;
  for(const pet of [first,second])Object.assign(pet,{x:0,z:0,hp:pet===first?1:1e4});
  sim.update(1/60);
  assert(first.hp<=0);
  assert(Math.abs(1e4-second.hp-boss.damage*1.08*.8)<1e-5,'crossing rays dealt duplicate damage');
  assert.equal(sim.fx.filter(f=>f.allyHit).length,2);
  assert.equal(sim.fx.filter(f=>f.heroHit).length,robe?0:1);
  assert.equal(hero.hp===health,robe);
}
// Stand in the centre, step into the annulus, or overrun the safe strip.
for(const seconds of [0,.31,.56]){
  const {boss,hero,sim,until}=arena('thyatira');
  Object.assign(boss,{stage:2,rotation:['pull','beam']});
  until(()=>boss.cast?.beat.core);
  assert(boss.windDuration>=.98);
  const {x,z}=boss.cast.shapes[0],life=hero.hp;
  hero.vx=hero.vz=0;
  if(seconds){
    sim.move(1,0);
    const stop=sim.elapsed+seconds;
    until(()=>sim.elapsed>=stop);
    sim.move(0,0);
  }
  assert.equal(sim.fx.filter(f=>f.warningGroup===boss.id).length,2);
  assert.deepEqual([boss.cast.shapes[0].x,boss.cast.shapes[0].z],[x,z]);
  until(()=>!boss.cast);
  assert.equal(hero.hp===life,seconds===.31);
}
// Moving between the first two beats changes the next mark. Moving during
// the warning does not drag either circle along with the player.
{
  const {boss,hero,sim,until}=arena('ephesus');
  Object.assign(boss,{stage:2,rotation:['test','rain']});
  until(()=>boss.cast?.index===1);
  sim.move(1,0);
  until(()=>hero.x>=3.2);
  sim.move(0,0);
  until(()=>boss.cast?.beat.echo);
  const points=boss.cast.shapes.map(({x,z})=>({x,z}));
  assert.equal(points.length,2);
  assert(Math.abs(points[0].x-hero.x)<.1&&Math.abs(points[1].x)<.1);
  sim.move(0,1);
  until(()=>hero.z>2.1);
  assert.deepEqual(boss.cast.shapes.map(({x,z})=>({x,z})),points);
  const hp=hero.hp;
  until(()=>!boss.cast);
  assert.equal(hero.hp,hp);
}
console.log('Boss pressure, locked warnings, safe gaps, overlapping hits and health gates passed.',stats);
