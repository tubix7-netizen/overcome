// node tests/actor-motion.mjs
import assert from 'node:assert/strict';
import {distance,sample,practice} from './motion-rig.mjs';

// The visible blade must cross the same arc that resolves damage. Capture
// the real hold sequence, including the full turn back to the ready pose.
{
  const {hero,sim}=practice('sword','fourth-bell');
  const hits=new Map();
  let prev,frames=0;
  assert(sim.attackDown());
  for(let i=0;i<165;i++){
    if(i===109){assert.equal(hero.combo,3);assert.equal(hero.charge,1);assert(sim.attackUp())}
    sim.update(1/60);
    const {grip,tip}=sample(hero,sim.elapsed);
    if(hero.attackStage==='strike'){
      const expected=hero.bladeAngle+hero.bladeDirection*(hero.bladeProgress-.5)*hero.bladeSweep;
      const error=Math.atan2(tip[0]-grip[0],tip[2]-grip[2])-expected;
      assert(Math.abs(Math.atan2(Math.sin(error),Math.cos(error)))<.001);
      if(hero.combo===4)assert.equal(hero.bellDraw,3);
      hits.set(hero.combo,hero.strikeCharge);
    }
    if(hero.combo===4&&hero.attackStage==='recover'){
      // Wrapping to the opposite side of the ready pose used to move
      // the tip by three metres in a single 60 Hz frame.
      assert(distance(prev,tip)<1.8);
      frames++;
    }
    prev=tip;
  }
  assert.deepEqual([...hits],[[1,0],[2,0],[3,0],[4,3]]);
  assert(frames>5);
}
{
  const {hero,sim}=practice('bow');
  assert(sim.attackDown());sim.update(1/60);assert(sim.attackUp());
  let drawn=false,released=false;
  for(let i=0;i<24;i++){
    sim.update(1/120);
    const g=sample(hero,sim.elapsed);
    if(hero.attackStage==='gather'&&g.arrow){
      drawn=true;
      assert(distance(g.wrists[1],g.arrow)<.05,'fingers must reach the nock');
    }
    if(hero.attackStage==='recover'){assert(!g.arrow);released=true}
  }
  assert(drawn&&released);
}

// Check stance continuity through phase wrap and the toe-off transition,
// with both body variants, on foot and in the saddle.
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  for(const gender of ['male','female']){
    const actor={x:0,z:0,angle:.21,role:'hero',weapon,gender,detail:'field',move:1,gaitMove:1};
    for(const sprintBlend of [0,.5,1]){
      let last;
      for(let i=0;i<=40;i++){
        const {feet}=sample({...actor,sprintBlend,phase:i%40/40},i/60);
        assert.equal(feet.length,2);
        if(last)for(let j=0;j<2;j++)assert(distance(feet[j],last[j])<.25,weapon+' gait');
        last=feet;
      }
    }
    for(const mounted of [true,false])for(const skillPose of [0,1,2]){
      for(const attackStage of ['gather','strike','recover']){
        sample({...actor,mounted,attackStage,attackPhase:.43,skillPose,attack:.6,phase:.43},.4);
      }
    }
  }
}

// Measure the real hand and boot tracks, not just the input pose curves.
for(const weapon of ['sword','greatsword']){
  const {hero,sim}=practice(weapon,weapon==='sword'?'fourth-bell':undefined);
  let prev=sample(hero,sim.elapsed),beats=new Set(),releasing=false;
  assert(sim.attackDown());
  for(let i=0;i<190;i++){
    if(hero.charge>=1&&!releasing){sim.attackUp();releasing=true}
    sim.update(1/60);
    const g=sample(hero,sim.elapsed);
    const spin=hero.combo===4&&hero.strikeCharge===3;
    // The two palms must stay about a fist apart, along the actual hilt.
    if(weapon==='greatsword'){
      const [left,right]=g.wrists;
      const axis=g.tip.map((v,j)=>v-g.grip[j]);
      const at=offset=>g.grip.map((v,j)=>v+axis[j]*offset/Math.hypot(...axis));
      assert(distance(right,at(-.061))<.04,'right hand leaves grip');
      assert(distance(left,at(-.207))<.055,'support hand leaves pommel');
    }
    if(hero.attackStage==='strike')beats.add(hero.combo);
    for(let j=0;j<2;j++){
      assert(distance(g.wrists[j],prev.wrists[j])<(spin?.52:.33),weapon+' wrist at '+i);
      assert(distance(g.feet[j],prev.feet[j])<(spin?.28:.14),weapon+' boot at '+i);
    }
    prev=g;
  }
  assert.deepEqual([...beats],weapon==='sword'?[1,2,3,4]:[1,2,3]);
}

// Retarget a foe behind the player. The visual heading catches up during
// the windup and must exactly match the actual sweep at first contact.
{
  const {hero,sim}=practice('sword');
  sim.actors[1].z=-1.7;
  const start=hero.angle;
  sim.attackDown();sim.attackUp();
  assert(Math.abs(hero.angle-start)>3);
  assert(Math.abs(hero.angle+hero.poseTurn-start)<.01);
  let steps=0;
  for(let i=0;i<20&&hero.attackStage!=='strike';i++){
    sim.update(1/60);
    if(hero.poseTurn)steps++;
  }
  assert(steps>=2);
  assert.equal(hero.attackStage,'strike');
  assert.equal(hero.poseTurn,0);
}

// The player displaces immediately on dash. Compare the movement of the
// limbs relative to that moving root, including the first recovery step.
for(const weapon of ['sword','greatsword','bow','wand','scales']){
  const {hero,sim}=practice(weapon);
  sim.actors[1].z=18;
  sim.move(0,1);
  for(let i=0;i<40;i++)sim.update(1/60);
  const rig=()=>sample({...hero,x:0,z:0,detail:'field'},sim.elapsed);
  let last=rig();
  sim.mobilityDown();
  for(let i=0;i<21;i++){
    sim.update(1/60);
    if(i===0)assert(hero.dash>.85&&hero.dashBlend>0&&hero.dashBlend<.35);
    const g=rig();
    for(let j=0;j<2;j++){
      assert(distance(last.wrists[j],g.wrists[j])<.24,weapon+' dash wrist '+i);
      assert(distance(last.feet[j],g.feet[j])<.31,weapon+' dash ankle '+i);
    }
    last=g;
  }
}

// Both fourth-bell inputs share the same contact. A deliberate hold lifts
// the guard before release, without snapping the boot or wrist back to idle.
for(const gender of ['male','female']){
  const {sim,hero}=practice('sword','fourth-bell');
  hero.gender=gender;
  const frame=()=>sample(hero,sim.elapsed);
  for(let n=0;n<3;n++){
    assert(sim.attackDown());assert(sim.attackUp());
    for(let i=0;i<22;i++)sim.update(1/60);
  }
  const ready=frame();
  assert(sim.attackDown());
  for(let i=0;i<120&&hero.charge<1;i++)sim.update(1/60);
  const loaded=frame();
  assert(loaded.tip[1]>ready.tip[1]+.36);
  assert(sim.attackUp());
  assert.equal(hero.bellDraw,3);
  const release=frame();
  assert(distance(release.wrists[1],loaded.wrists[1])<.04);
  assert(distance(release.feet[0],loaded.feet[0])<.02);
  let apex=0,landed=false;
  for(let i=0;i<32;i++){
    sim.update(1/60);
    const sole=frame().feet[0][1];
    if(hero.attackStage==='strike')apex=Math.max(apex,sole);
    if(hero.attackStage==='recover'&&sole<.125)landed=true;
  }
  assert(apex>(gender==='female'?.23:.28)&&landed);
}

// A full heavy cut sinks past the contact point before the return. The
// edge clears the floor and the leading heel stays planted throughout.
{
  const {hero,sim}=practice('greatsword');
  sim.attackDown();
  for(let i=0;i<155&&hero.charge<1;i++)sim.update(1/60);
  sim.attackUp();
  const track=[];
  for(let i=0;i<32;i++){
    sim.update(1/60);
    if(hero.attackStage!=='recover')continue;
    const {feet,tip}=sample(hero,sim.elapsed);
    track.push(tip[1]);
    assert(feet[0][1]<.12&&tip[1]>.1);
  }
  assert(Math.min(...track)<track[0]-.16&&track.at(-1)>2);
}
