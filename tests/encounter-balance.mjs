// node tests/encounter-balance.mjs
import assert from 'node:assert/strict';
import {CHURCH_IDS,FINAL_IDS,DIFFICULTIES,weaponLabels} from '../campaign.js';
import {fieldWaves} from '../field-enemies.js';
import {midBosses,midBossFor} from '../mid-bosses.js';
import {bossScore,bossShapes,bossTell} from '../boss-moves.js';
import {createFight} from '../fight.js';

// A first visit can start in any church. Keep the parry lesson predictable
// and avoid a sudden wall of wardens or a second firing line right after it.
let rooms=0;
for(const area of [...CHURCH_IDS,...FINAL_IDS]){
  for(const kind of ['elite','mid'])
    assert.deepEqual(fieldWaves({id:2},area,kind,0,'normal'),[[midBossFor(area,kind)]]);
  for(const [rank,openingDrill] of FINAL_IDS.includes(area)?[[7,false]]:[[0,true],[0,false],[2,false],[3,false]]){
    for(let layoutSeed=1;layoutSeed<=128;layoutSeed++){
      const room={layoutSeed,openingDrill,doorReward:'gear'};
      const waves=fieldWaves(room,area,'normal',rank,'normal',rank>=3);
      assert(waves.length===2||waves.length===3);
      if(openingDrill)assert.deepEqual(waves[0],['opening_archer','shade','shade']);
      assert.equal(waves.at(-1).champion,true);
      for(const plan of waves){
        assert(plan.filter(role=>role==='warden').length<=(openingDrill?0:rank<3?1:3));
        assert(plan.filter(role=>role==='seer').length<=(openingDrill?1:rank<3?2:3));
      }
      rooms++;
    }
  }
}
// This seed previously rolled four seers, two captains, a champion and a
// publican. Only the excess seers change, preserving kill and drop indices.
const lesson=fieldWaves({layoutSeed:1228593577,openingDrill:true},'ephesus','normal',0,'normal');
assert.deepEqual([...lesson[1]],['cinder_keeper','cinder_keeper','wisp','wisp','seer','shade','shade','shade','shade','publican']);
assert(lesson[1].champion);
for(const [difficulty,cycle] of [['hard',0],['truth',0],['normal',1]]){
  const wave=fieldWaves({layoutSeed:1228593577},'ephesus','normal',0,difficulty,false,cycle);
  assert(wave.some(plan=>plan.filter(role=>role==='seer').length>2));
}

// Compile each score just as the renderer does, including all five mirrors,
// the watchmen, guardian finales and the true and false final incarnations.
const roles=['nicolas','congregation','balak','balaam','jezebel','warden','old_self','harlot',
  'ten_kings','eighth_king','fallen_angel','dragon','serpent','sin','false_sin',...Object.keys(midBosses)];
const lane=(p,angle,range,radius)=>({angle,range,radius});
const origin={x:0,z:0},mark={x:0,z:2.5};
let beats=0;
for(const role of roles){
  for(const area of role==='warden'?['ephesus','sardis','philadelphia','laodicea']:['ephesus']){
    for(const weapon of role==='old_self'?Object.keys(weaponLabels):['sword']){
      for(const move of Object.values(bossScore(role,area,weapon))){
        for(const [index,beat] of move.beats.entries()){
          const shapes=bossShapes(beat,origin,mark,0,.7,.35,lane,()=>true,()=>true);
          const cast={beat,move,index,shapes,anchors:[{hp:1},{hp:1}]};
          assert(shapes.length>0&&bossTell({cast}),role);
          if(beat.blink||beat.counterOnly)assert(beat.minimumWind>=.90,role);
          if(beat.leap)assert(beat.minimumWind>=.86,role);
          if(beat.angles?.length===2&&beat.angles[0]<0&&beat.angles[1]>0){
            assert.match(bossTell({cast}),/거리를 벌려/);
            assert.match(bossTell({cast:{...cast,shapes:shapes.slice(1)}}),/남은 붉은 선/);
          }
          beats++;
        }
      }
    }
  }
}

// Exercise the runtime with cycle, frenzy and difficulty pace combined.
// Pin only the next rotation and distance, then step the real windup clock.
function wind(church,kind,pattern,index,difficulty='truth'){
  const hero={...origin,weapon:'sword',hp:1e5,maxHp:1e5,cycle:12};
  const room={canWalk:()=>true,spawn:origin,omen:'frenzy'};
  const fight=createFight({hero,room,church,kind,difficulty});
  for(let i=0;i<60&&!fight.actors.some(actor=>actor.boss);i++)fight.update(1/60);
  const boss=fight.actors.find(actor=>actor.boss);
  Object.assign(boss,mark,{recover:0,rotation:[pattern]});
  for(let i=0;i<300;i++){
    fight.update(1/60);
    if(boss.cast?.index===index){
      assert.equal(boss.pattern,pattern);
      assert(fight.hud().bossTell);
      return boss.windLeft;
    }
  }
  assert.fail(`${church} ${pattern} beat ${index} did not start`);
}
for(const difficulty of DIFFICULTIES){
  assert.equal(wind('ephesus','elite','test',0,difficulty),.90);
  assert.equal(wind('philadelphia','elite','bar',0,difficulty),.86);
  assert.equal(wind('smyrna','boss','fan',1,difficulty),.90);
}
assert.equal(wind('ephesus','boss','swing',0),.68);
assert.equal(wind('philadelphia','boss','finale',1),1.62);
console.log(`Encounter balance OK · ${rooms} rooms · ${beats} boss beats · ${DIFFICULTIES.length} difficulties`);
