// Combat simulations use only fixed steps. Each duel starts through the same
// room factory as the campaign, including all three finale wave transitions.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {CHURCH_IDS} from '../campaign.js';

const arena={enemySpawns:[{x:0,z:2.7}],canWalk:(x,z,r)=>Math.abs(x)+r<12&&Math.abs(z)+r<12};
const tick=f=>f.update(1/60);
function until(f,predicate,message,seconds=15){
  for(let frame=0;frame<seconds*60;frame++){
    const value=predicate();if(value)return value;
    tick(f);
  }
  assert.fail(message);
}
function duel(weapon,extra={}){
  const hero={x:0,z:0,weapon,maxHp:50000},hits=[];
  const fight=createFight({hero,kind:'boss',church:'inner',room:arena,onHit:h=>hits.push(h),...extra});
  const boss=until(fight,()=>fight.actors.find(e=>e.boss),'spawn');
  return {hero,fight,boss,hits};
}
function firstTell(f,b){
  until(f,()=>b.windLeft>0,'windup');
  assert(f.hud().bossTell);
  return f.fx.filter(p=>p.type==='dangerLane'||p.type==='dangerZone'||p.interruptible);
}
function walk(f,hero,dx,dz,stop){
  f.move(dx,dz);until(f,()=>stop(hero),'target position');f.move(0,0);
}
function burst(f,frame){
  if(frame%14===0){f.attackDown();f.attackUp()}
  f.useSkill(0);f.useSkill(1);
}

// The first greatsword move is a rush. Walking just outside the painted lane
// earns a charged opening. Standing in it takes damage before body separation.
const chargedDamage=[];
for(const sidestep of [false,true]){
  const {hero,fight,boss,hits}=duel('greatsword');
  const [lane]=firstTell(fight,boss);
  assert.equal(lane.type,'dangerLane');
  if(sidestep)walk(fight,hero,1,0,p=>p.x>lane.radius+.40);
  until(fight,()=>boss.rushTime>0,'rush release');
  assert.equal(boss.completedPatterns.size,0);
  until(fight,()=>boss.completedPatterns.size,'rush landing');
  assert.equal(hero.hp===hero.maxHp,sidestep);
  assert.equal(fight.hud().exposed,sidestep);
  // Identical static spacing and charge. Only the earned opening differs.
  hero.x=boss.x;hero.z=boss.z-2;hero.vx=hero.vz=boss.vx=boss.vz=0;
  fight.cancelInput();assert(fight.restoreAttackCharge({weapon:hero.weapon,strike:3,progress:0}));
  for(let i=0;i<23;i++)tick(fight);
  fight.attackUp();
  const hit=until(fight,()=>hits.find(h=>h.who==='enemy'&&h.charged),'charged punish');
  chargedDamage.push(hit.damage);
}
assert(Math.abs(chargedDamage[1]-chargedDamage[0]*1.35)<=1,chargedDamage.join(' / '));

// A teal seal has one rendered boundary, is locked to the floor, and has two
// mutually exclusive outcomes. No hit, item, or class ability is needed to seal it.
for(const occupy of [true,false]){
  const {fight,hero,boss}=duel('wand');
  const [seal]=firstTell(fight,boss);
  assert.equal(seal.type,'summonSeal');
  assert.equal(seal.interruptible,true);
  assert.equal(seal.side,'enemy');
  assert.match(fight.hud().bossTell,/봉인/);
  assert.equal(fight.fx.filter(p=>p.interruptible).length,1);
  if(occupy)walk(fight,hero,seal.x,seal.z,p=>Math.hypot(seal.x-p.x,seal.z-p.z)<.6);
  const later=fight.fx.find(p=>p.interruptible);
  assert.deepEqual([later.x,later.z,later.radius],[seal.x,seal.z,seal.radius]);
  until(fight,()=>boss.completedPatterns.size,'seal completion');
  const adds=fight.actors.filter(e=>e.summoner===boss.id);
  assert.equal(adds.length,occupy?0:1);
  if(!occupy)assert(Math.hypot(adds[0].x-seal.x,adds[0].z-seal.z)<.1);
  assert.equal(fight.hud().exposed,occupy);
  assert.equal(fight.hud().bossTell,'');
}

// The first church teaches the inward dash. The whole route is painted while
// winding up, then only the moving band collides during its passage.
for(const dodge of [true,false]){
  const {hero,boss,fight}=duel('sword',{church:'ephesus'});
  until(fight,()=>boss.cast?.beat.kind==='ripple','Nicolas first expanding ring');
  for(const support of fight.actors.filter(e=>e!==hero&&e!==boss))Object.assign(support,{x:8,z:8,speed:0,recover:100});
  const [route]=boss.cast.shapes;
  hero.x=route.x+3.1;hero.z=route.z;hero.vx=hero.vz=0;
  const before=hero.hp;
  assert(fight.useSkill(1)); // Eden's brief casting protection ends before ring release.
  until(fight,()=>boss.cast?.motion,'ring release');
  assert.equal(boss.completedPatterns.size,0);
  const initial=fight.fx.find(f=>f.moving);
  assert(initial&&initial.radius<route.radius);
  assert.match(fight.hud().bossTell,/등잔/);
  until(fight,()=>boss.cast?.motion?.frame.radius>2.65,'ring approaching');
  if(dodge){
    fight.move(-1,0);fight.mobilityDown();fight.mobilityUp();fight.move(0,0);
  }
  const cooldown=fight.hud().skillCooldowns[1],at=fight.elapsed;
  until(fight,()=>boss.completedPatterns.size>0,'expansion ends');
  assert.equal(hero.hp===before,dodge);
  assert(Math.abs(cooldown-fight.hud().skillCooldowns[1]-(fight.elapsed-at)-(dodge?1.5:0))<.01);
  assert(!fight.fx.some(f=>f.moving));
}

// The hook sweeps through its warned arc over time; it cannot damage a
// stationary point on the trailing side before its live edge arrives.
for(const standInArc of [true,false]){
  const {hero,boss,fight}=duel('scales',{church:'ephesus'});
  for(const support of fight.actors.filter(e=>e!==hero&&e!==boss))Object.assign(support,{x:8,z:8,speed:0,recover:100});
  hero.attackBonus=100000;fight.useSkill(0);
  until(fight,()=>boss.cast?.beat.kind==='turningBlade','Nicolas hook windup');
  fight.cancelInput();
  const [area]=boss.cast.shapes,angle=area.angle+(standInArc?.5:1.75)*area.turnArc;
  hero.x=area.x+2.3*Math.sin(angle);hero.z=area.z+2.3*Math.cos(angle);hero.vx=hero.vz=0;
  const before=hero.hp;
  until(fight,()=>boss.cast?.motion,'hook starts');
  const edge=fight.fx.find(f=>f.moving);
  assert(edge&&edge.halfAngle<area.halfAngle);
  until(fight,()=>boss.cast?.motion?.elapsed>=.30,'hook halfway');
  assert.equal(hero.hp,before,'trailing end is safe until the blade sweeps through');
  until(fight,()=>!boss.cast?.motion,'hook ends');
  assert.equal(hero.hp<before,standInArc);
}

// A two-cut pattern spends one phase credit, and only after its second cut.
// Force a lethal opening hit through a real skill before the first cut lands.
{
  const {hero,fight,boss}=duel('sword');
  const [first]=firstTell(fight,boss);
  assert.equal(first.type,'dangerZone');
  hero.attackBonus=100000;
  fight.useSkill(0);
  until(fight,()=>boss.heldDamage>0,'stored lethal hit');
  assert.equal(boss.hp,Math.floor(boss.maxHp*2/3));
  until(fight,()=>boss.cast?.index===1,'second cut');
  const [second]=fight.fx.filter(p=>p.type==='dangerZone');
  assert.equal(boss.completedPatterns.size,0);
  assert.equal(boss.hp,Math.floor(boss.maxHp*2/3));
  assert(Math.abs(second.angle-first.angle-.85)<1e-6);
  until(fight,()=>boss.completedPatterns.size===1,'first response');
  assert.equal(boss.hp,Math.floor(boss.maxHp/3));
  until(fight,()=>!fight.locked,'banked lethal damage settles');
  assert.deepEqual([...boss.completedPatterns],['swing','rush','finale']);
}

// A bow lane is locked and wall-clipped. A returned bolt is a real deflection,
// and the projectile attack cannot pay the gate while it is still incoming.
{
  const room={...arena,canWalk:(x,z,r)=>arena.canWalk(x,z,r)&&z-r>-.85};
  const {hero,boss,fight,hits}=duel('bow',{room});
  const [lane]=firstTell(fight,boss);
  assert(lane.range<3.55&&lane.range>2.7);
  until(fight,()=>fight.fx.some(p=>p.side==='enemy'&&p.type==='bolt'),'bolt release');
  assert.equal(boss.completedPatterns.size,0);
  until(fight,()=>fight.fx.some(p=>p.side==='enemy'&&p.type==='bolt'&&p.z<2.3),'approaching bolt');
  fight.move(0,1);fight.mobilityDown();fight.mobilityUp();fight.move(0,0);
  until(fight,()=>hits.some(h=>h.kind==='deflect'),'reflected damage');
  assert.equal(hero.hp,hero.maxHp);
  assert.equal(fight.hud().exposed,true);
}

// The crown explodes around its bait point, then closes on its empty center.
// Escaping the second tell preserves the opening. Waiting there costs HP.
for(const escape of [false,true]){
  const {hero,boss,fight}=duel('sword',{church:'babylon'});
  const crown=firstTell(fight,boss);
  assert.equal(crown.length,5);
  assert(crown.every(p=>Math.hypot(p.x-hero.x,p.z-hero.z)>p.radius));
  until(fight,()=>boss.cast?.index===1,'closing crown');
  assert.equal(hero.hp,hero.maxHp);
  const [center]=fight.fx.filter(p=>p.type==='dangerZone');
  assert.equal(center.x,hero.x);assert.equal(center.z,hero.z);
  if(escape)walk(fight,hero,1,0,p=>p.x>center.radius+.25);
  until(fight,()=>boss.completedPatterns.size,'crown impact');
  assert.equal(hero.hp===hero.maxHp,escape);
  assert.equal(fight.hud().exposed,escape);
}

// A lethal hit followed by retreat behind impassable cover still requires
// the real second response. The charge can project into a narrow passage.
{
  const room={enemySpawns:arena.enemySpawns,canWalk:(x,z,r)=>arena.canWalk(x,z,r)&&
    (x+r<3||Math.abs(x-7)+r<.55)};
  const {hero,boss,fight}=duel('sword',{room});
  firstTell(fight,boss);hero.attackBonus=100000;fight.useSkill(0);
  until(fight,()=>boss.heldDamage>0,'stored damage before retreat');
  hero.x=7;hero.z=0;
  until(fight,()=>boss.pattern==='rush'&&boss.windLeft>0,'projected charge through cover');
  const [lane]=fight.fx.filter(p=>p.type==='dangerLane');
  assert(boss.x<3&&Math.abs(lane.x-7)<.55&&lane.range>1);
  assert(boss.windDuration>=.95);
  assert.deepEqual([...boss.completedPatterns],['swing']);
  until(fight,()=>!fight.locked,'covered counterattack settles');
  assert.deepEqual([...boss.completedPatterns],['swing','rush','finale']);
}

// Sardis leaves a safe hole in the first painted ring, then warns the same
// centre for the second toll. The ring and the damage use the same boundaries.
for(const stayInside of [true,false]){
  const hero={x:0,z:0,weapon:'scales',attackBonus:100000,maxHp:50000};
  const fight=createFight({hero,room:arena,kind:'boss',church:'sardis'});
  let boss;
  for(let i=0;i<720&&!boss;i++){
    burst(fight,i);tick(fight);boss=fight.actors.find(e=>e.boss);
  }
  assert(boss,'Sardis warden spawns');
  hero.attackBonus=0;
  for(const support of fight.actors.filter(a=>a!==hero&&a!==boss))Object.assign(support,{x:8,z:8,speed:0,recover:100});
  until(fight,()=>boss.pattern==='circle'&&boss.windLeft>0,'first toll');
  const [rim]=fight.fx.filter(p=>p.type==='dangerZone');
  assert(rim.innerRadius>0&&rim.innerRadius<rim.radius);
  assert.match(fight.hud().bossTell,/^1\/2.*고리 안쪽/);
  hero.x=rim.x+(stayInside?0:(rim.radius+rim.innerRadius)/2);hero.z=rim.z;
  const before=hero.hp;
  until(fight,()=>boss.cast?.index===1,'second toll');
  assert.equal(hero.hp===before,stayInside);
  const [center]=fight.fx.filter(p=>p.type==='dangerZone');
  assert.deepEqual([center.x,center.z],[rim.x,rim.z]);
  assert(!center.innerRadius);
  assert.match(fight.hud().bossTell,/^2\/2.*가운데/);
}

// The final furnace cast puts two attackable anchors on the floor. Damaging
// an anchor goes through the same attack contacts as hitting a field enemy.
for(const interrupt of [true,false]){
  const kills=[];
  const {fight,hero,boss}=duel('scales',{church:'thyatira',onKill:e=>kills.push(e.role)});
  hero.attackBonus=100000;
  for(let frame=0;frame<60*35&&boss.cast?.beat.kind!=='shatter';frame++) {
    burst(fight,frame);tick(fight);
  }
  assert.equal(boss.cast?.beat.kind,'shatter');
  const anchors=fight.actors.filter(e=>e.anchor);
  assert.equal(anchors.length,2);
  assert.equal(fight.fx.filter(f=>f.anchor).length,2);
  fight.cancelInput();
  if(interrupt){
    for(const anchor of anchors){
      hero.x=anchor.x;hero.z=anchor.z-.8;hero.vx=hero.vz=0;
      until(fight,()=>{
        if(anchor.hp<=0)return true;
        fight.attackDown();fight.attackUp();
      },'break furnace anchor',1);
    }
    assert(!fight.fx.some(f=>f.anchor||f.type==='dangerZone'));
    assert.match(fight.hud().bossTell,/막았습니다/);
  }
  hero.x=boss.cast.mark.x;hero.z=boss.cast.mark.z;hero.vx=hero.vz=0;
  const before=hero.hp;
  until(fight,()=>boss.cast?.beat.kind==='bolt','furnace release');
  assert.equal(hero.hp===before,interrupt);
  assert.equal(fight.actors.filter(e=>e.anchor&&e.hp>0).length,0);
  assert(!kills.includes('wisp'),'temporary anchors do not grant kill rewards');
}

// A chain crosses all four warned lanes in the same frame. A diagonal gap
// stays safe and the release occupies the rendered lengths and bearings.
for(const inLane of [true,false]){
  const {fight,hero,boss}=duel('scales',{church:'smyrna'});
  hero.attackBonus=100000;
  for(let frame=0;frame<60*35&&boss.cast?.beat.kind!=='beam';frame++) {
    burst(fight,frame);tick(fight);
  }
  assert.equal(boss.cast?.beat.kind,'beam');
  const lanes=fight.fx.filter(f=>f.type==='dangerLane');
  assert.equal(lanes.length,4);
  const [lane]=lanes;
  const angle=lane.angle+(inLane?0:Math.PI/4);
  fight.cancelInput();
  hero.x=lane.x+2*Math.sin(angle);hero.z=lane.z+2*Math.cos(angle);hero.vx=hero.vz=0;
  const before=hero.hp;
  until(fight,()=>fight.fx.some(f=>f.type==='beam'),'chain release');
  assert.equal(hero.hp===before,!inLane);
  const beam=fight.fx.find(f=>f.type==='beam'&&f.angle===lane.angle);
  assert.equal(beam.radius,lane.radius);
  assert(Math.abs(Math.hypot(beam.toX-beam.x,beam.toZ-beam.z)-lane.range)<1e-6);
}

// Standing in both timed refuges is a stronger opening than evasion alone.
for(const church of ['philadelphia','babylon']){
  for(const succeeds of [true,false]){
    const hero={x:0,z:0,weapon:'sword',maxHp:50000};
    const fight=createFight({hero,kind:'boss',church,room:arena});
    const role=church==='babylon'?'eighth_king':'warden';
    let boss;
    for(let frame=0;frame<60*80&&!boss;frame++){
      hero.attackBonus=20000;
      const target=fight.actors.find(e=>e!==hero&&e.hp>0);
      if(target){hero.x=target.x;hero.z=target.z-1;hero.angle=0}
      burst(fight,frame);tick(fight);
      boss=fight.actors.find(e=>e.role===role&&e.boss&&e.hp>0);
    }
    assert(boss,role);
    hero.attackBonus=0;
    fight.cancelInput();
    for(const support of fight.actors.filter(e=>e!==boss&&e!==hero))Object.assign(support,{x:9,z:9,speed:0,recover:100});
    Object.assign(boss,{stage:3,phaseAnswered:false,recover:0});
    until(fight,()=>boss.cast?.beat.kind==='refuge','first refuge',25);
    const cast=boss.cast;
    for(let beat=0;beat<2;beat++){
      const [mark]=cast.shapes;
      const hp=hero.hp;
      if(succeeds||beat===0){
        walk(fight,hero,mark.x-hero.x,mark.z-hero.z,p=>Math.hypot(mark.x-p.x,mark.z-p.z)<.65);
      }else{
        hero.x=mark.x+2;hero.z=mark.z;hero.vx=hero.vz=0;
      }
      until(fight,()=>boss.cast!==cast||cast.shapes[0]!==mark,'refuge pulse');
      assert.equal(hero.hp===hp,succeeds||beat===0);
    }
    assert.equal(cast.refuges,succeeds?2:1);
    assert.equal(fight.hud().exposed,succeeds);
  }
}

// Evading the gold projectile ends the pattern. Returning it earns a longer opening.
for(const deflect of [true,false]){
  const {fight,hero,boss}=duel('sword',{church:'smyrna'});
  for(const support of fight.actors.filter(e=>e!==boss&&e!==hero))Object.assign(support,{x:9,z:9,speed:0,recover:100});
  boss.rotation=['fan'];
  until(fight,()=>boss.cast?.beat.counterOnly,'gold projectile');
  const cast=boss.cast,[lane]=cast.shapes,dx=Math.sin(lane.angle),dz=Math.cos(lane.angle);
  assert.match(fight.hud().bossTell,/응징탄/);
  if(deflect){
    hero.x=lane.x+dx*2;hero.z=lane.z+dz*2;hero.vx=hero.vz=0;
    until(fight,()=>fight.fx.some(p=>p.shot&&p.side==='enemy'&&Math.hypot(p.x-hero.x,p.z-hero.z)<1.65),'projectile approaches');
    fight.move(-dx,-dz);fight.mobilityDown();fight.mobilityUp();fight.move(0,0);
  }else{
    hero.x=lane.x+dx*2+dz*2;hero.z=lane.z+dz*2-dx*2;hero.vx=hero.vz=0;
  }
  until(fight,()=>boss.cast!==cast,'counter pattern completes');
  // Health-gated bosses may finish the first signature without a successful parry.
  assert.equal(Boolean(cast.parried),deflect);
  assert.equal(fight.hud().exposed,deflect);
}

// Exercise the complete move lists in actual campaign wave order. The fixture
// starts bosses just above the second-stage threshold, then one normal player
// attack unlocks the extended rotation. All damage, gating and releases are live.
const covered=new Set();
for(const church of [...CHURCH_IDS,'inner','babylon','spirit']){
  const hero={x:0,z:0,maxHp:100000,weapon:'scales'};
  const clearedChurches=church==='ephesus'?CHURCH_IDS.slice(1,5):[];
  const f=createFight({hero,room:arena,church,kind:'boss',difficulty:'truth',clearedChurches});
  const observed=new Map();
  for(let frame=0;f.locked&&frame<60*260;frame++){
    const live=f.actors.filter(e=>e.boss&&e.hp>0);
    if(!live.length){assert.equal(f.hud().bossName,'');assert.equal(f.hud().bossMax,0)}
    for(const e of live){
      if(!observed.has(e)){
        e.hp=Math.ceil(e.maxHp*2/3)+1;
        observed.set(e,new Set());
      }
      if(e.cast){
        const who=e.falseIncarnation?'false_sin':e.role==='warden'?church:e.role;
        const b=e.cast;
        if(e.role==='sin')assert.equal(b.move.beats.length,e.falseIncarnation?1:e.pattern==='finale'?3:2);
        if(e.windLeft>0){
          assert(b.shapes.length>0,who+' empty tell');
          assert(b.shapes.every(p=>(p.type==='dangerZone'||p.type==='dangerLane'||p.interruptible)&&p.radius>0));
          assert(f.hud().bossTell,who+' missing HUD tell');
          if(b.index===b.move.beats.length-1&&e.rotation.includes(e.pattern))observed.get(e).add(e.pattern);
          covered.add(who+'/'+e.pattern);
        }
      }
    }
    assert(live.filter(e=>e.formation&&e.cast).length<=2,'formation overlap');
    if(church==='pergamum')assert(live.filter(e=>e.cast).length<=1,'the two principals stagger their warnings');
    const ready=live.every(e=>observed.get(e).size===e.rotation.length);
    if(ready){
      hero.attackBonus=100000;
      // Finish a fully observed wave with single, close shots. Repeated arts
      // can leave queued casts and projectiles for the boss in the next wave.
      if(!f.betweenWaves&&frame%64===0){
        const target=f.actors.find(e=>e!==hero&&e.hp>0&&!e.anchor&&!e.ally);
        if(target){
          hero.x=target.x;hero.z=target.z+(target.z<0?1.6:-1.6);
          f.attackDown();f.attackUp();
        }
      }
    }else{
      hero.attackBonus=15;
      // Aim the threshold hit at the fresh leader. Do not continue attacking
      // during the observation period once its expanded rotation is unlocked.
      const fresh=live.find(e=>e.rotation.length>2&&!(e.stage>=2));
      if(fresh&&frame%40===0){
        hero.x=fresh.x;hero.z=fresh.z-1.6;
        f.attackDown();f.attackUp();
      }
    }
    tick(f);
  }
  assert(!f.locked,church+' timed out');
}
for(const [role,patterns] of Object.entries({
  false_sin:['fan','rain'],nicolas:['swing','rush','rain'],congregation:['circle','summon','fan'],balak:['rush','swing'],
  balaam:['bolt','rain','fan'],jezebel:['fan','rain','circle'],sardis:['swing','circle','rush'],
  philadelphia:['bolt','rush','swing'],laodicea:['rain','swing','fan'],old_self:['fan','circle','rain'],
  harlot:['rain','summon','circle'],ten_kings:['swing','rush'],eighth_king:['rush','rain','circle'],
  fallen_angel:['bolt','circle'],dragon:['fan','rush','rain'],serpent:['rush','swing','fan'],sin:['circle','rain','rush']
}))for(const pattern of patterns)assert(covered.has(role+'/'+pattern),role+'/'+pattern);
console.log('Passed seven church rotations, three finale regions, moving ring and hook contacts, utility recovery, seal denial, lane evasion, deflection and multi-beat health gates.');
