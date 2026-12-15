// node tests/ranged-motion.mjs
import assert from 'node:assert/strict';
import {distance,practice,sample} from './motion-rig.mjs';

// Follow the simulation's 60 Hz clock, including the first frame out of
// the idle stance. The old draw moved the hand by .52 in one frame, and
// the wand and scales jumped by .55 and .51 in a four-frame windup.
for(const weapon of ['bow','wand','scales']){
  const {hero,sim}=practice(weapon);
  const idle=sample(hero,sim.elapsed);
  let last=idle,contact,released,swingMin=0,swingMax=0,complete=false;
  assert(sim.attackDown());
  for(let i=0;i<26;i++){
    if(i===1)assert(sim.attackUp());
    sim.update(1/60);
    const g=sample(hero,sim.elapsed);
    for(const part of ['wrists','elbows']){
      assert.equal(g[part].length,2);
      for(let side=0;side<2;side++){
        const gap=distance(g[part][side],last[part][side]);
        assert(gap<.26,`${weapon} ${part} ${side} moved ${gap} on frame ${i}`);
      }
    }
    if(hero.attackStage==='gather')contact=g;
    if(hero.attackStage==='strike'&&hero.attackPhase>.5&&!released)released=g;
    if(hero.attackStage==='recover')complete=true;
    if(weapon==='bow'){
      assert(distance(g.bowTip,last.bowTip)<.24);
      if(g.arrow){
        assert.equal(hero.attackStage,'gather');
        assert(distance(g.arrow,g.wrists[1])<.015);
      }
    }else if(weapon==='scales'){
      assert.equal(g.pans.length,2);
      for(const chain of g.pans){
        assert(Math.abs(Math.hypot(...chain)-Math.hypot(.088,.215))<1e-6);
        swingMin=Math.min(swingMin,chain[2]);
        swingMax=Math.max(swingMax,chain[2]);
      }
    }
    last=g;
  }
  assert(contact&&released&&complete,weapon+' attack should play through all phases');
  if(weapon==='bow'){
    assert(contact.arrow);
    assert(distance(contact.bowGrip,contact.string)>.35);
    assert(distance(released.bowGrip,released.string)<.14);
    // Fingers brush past the cheek after release instead of chasing
    // the string forward to the bow grip.
    assert(distance(contact.wrists[1],released.wrists[1])<.10);
    assert(distance(released.wrists[1],released.string)>.22);
    assert(contact.elbows[1][1]>idle.elbows[1][1]+.10);
  }else{
    assert(contact.wrists[1][2]>idle.wrists[1][2]+.28);
    if(weapon==='scales')assert(swingMin<-.04&&swingMax>.04);
  }
}

// Turning, mounted and moving draws still use the rendered nock even
// between simulation frames. Check both sides of the release boundary.
for(const mounted of [false,true])for(const gender of ['male','female']){
  const hero={role:'hero',weapon:'bow',detail:'field',angle:-2.65,x:1,z:3,mounted,gender,
    attack:1,combo:1,move:.78,gaitMove:.78,phase:.12};
  let last;
  for(const attackStage of ['gather','strike','recover']){
    for(let i=0;i<=36;i++){
      const g=sample({...hero,attackStage,attackPhase:i/36},.77);
      if(g.arrow)assert(distance(g.arrow,g.wrists[1])<.015);
      if(last){
        for(const part of ['elbows','wrists']){
          assert(distance(last[part][1],g[part][1])<.09,`${attackStage} ${i} ${part}`);
        }
      }
      last=g;
    }
  }
}

// The bow's shock opens both arms without firing an arrow. A charged
// scale attack raises the balance, then brings it down with the weight.
{
  const actor={role:'hero',angle:0,x:0,z:0,attack:1,combo:1,attackPhase:1,
    attackStage:'gather',strikeCharge:3};
  const shock=sample({...actor,weapon:'bow'},.3);
  assert(!shock.arrow);
  assert(distance(shock.bowGrip,shock.string)<.14);
  const lift=sample({...actor,weapon:'scales'},.3);
  const drop=sample({...actor,weapon:'scales',attackStage:'strike'},.3);
  const bolt=sample({...actor,weapon:'scales',strikeCharge:0},.3);
  assert(lift.wrists[1][1]>bolt.wrists[1][1]+.15);
  assert(lift.wrists[1][1]>drop.wrists[1][1]+.20);
}

// Read each charged release in the actual hand coordinates. All three
// accents must cross the strike/recovery boundary without a pose jump.
for(const weapon of ['bow','wand','scales']){
  const hero={role:'hero',weapon,angle:0,x:0,z:0,attack:1,combo:1,strikeCharge:3};
  const at=(attackStage,attackPhase,reducedMotion=false)=>sample({...hero,attackStage,attackPhase,reducedMotion},0);
  const hit=at('strike',.90),quiet=at('strike',.90,true);
  if(weapon==='bow'){
    assert(hit.wrists[1][0]-hit.wrists[0][0]>.8);
    assert(hit.wrists[1][2]<quiet.wrists[1][2]-.04);
  }else if(weapon==='wand'){
    assert(hit.wrists[1][0]>quiet.wrists[1][0]+.15);
  }else{
    assert(hit.wrists[0][1]>hit.wrists[1][1]+.1);
    assert(hit.pans[0][2]<-.07&&at('recover',.35).pans[0][2]>.02);
  }
  for(const side of [0,1]){
    const end=at('strike',1).wrists[side],start=at('recover',0).wrists[side];
    assert(distance(end,start)<.001);
  }
}
