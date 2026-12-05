import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {newGame,saveSlot,loadSlot} from '../journey.js';
import {graceOptions,grantBossGrace,chooseGrace} from '../growth.js';
import {graceLink} from '../major-graces.js';
const pairs=[['gravity','rift'],['rift','stars'],['reprisal','rift'],['gravity','stars'],['reprisal','gravity'],['stars','reprisal']];
const pos=(actor)=>({x:actor.x,z:actor.z});
function arena(a,b,link){
  const hero={x:0,z:0,weapon:'sword',maxHp:9000,artUnlocks:{first:true,second:true},artTraining:{
    ['major-'+a]:1,['major-'+b]:1,...(link?{[link.path]:1}:{})
  }};
  const signals=[];
  const sim=createFight({hero,kind:'boss',church:'ephesus',
    room:{canWalk:(x,z)=>Math.abs(x)<24&&Math.abs(z)<24,hazards:[],enemySpawns:[{x:0,z:5},{x:0,z:-6},{x:4,z:3}]},
    onCue(e){signals.push(e);}
  });
  const tick=(n)=>{for(let i=0;i<n;i++)sim.update(1/60);};
  const trigger={
    gravity(){assert(sim.useSkill(1));tick(25);},
    rift(){const prior=pos(hero);sim.move(0,1);sim.mobilityDown();sim.mobilityUp();tick(15);sim.move(0,0);assert(Math.hypot(hero.x-prior.x,hero.z-prior.z)>.4);},
    stars(){assert(sim.restoreAttackCharge({weapon:'sword',strike:3,progress:0}));tick(72);sim.attackUp();tick(21);},
    reprisal(){
      const n=signals.filter(c=>c.kind==='parry').length;
      for(let i=0;i<2400;i++){
        const shot=sim.fx.find(f=>f.shot&&f.side==='enemy'&&Math.hypot(f.x-hero.x,f.z-hero.z)<.99);
        if(shot&&sim.hud().dashCharges){
          sim.move(-Math.sin(shot.angle),-Math.cos(shot.angle));sim.mobilityDown();sim.mobilityUp();tick(8);sim.move(0,0);
        }else tick(1);
        if(signals.filter(c=>c.kind==='parry').length>n){tick(2);return;}
      }
      assert.fail('failed to deflect a projectile');
    },
  };
  tick(35);
  return {trigger,sim,tick,hero,signals,activated:()=>signals.filter(s=>s.attack==='link').length};
}
for(const [a,b] of pairs){
  const state=newGame();
  state.run.level=7;state.run.artUnlocks={first:true,second:true};
  state.run.artTraining={['major-'+a]:1,['major-'+b]:1};
  const link=graceLink(state.run);
  grantBossGrace(state.run);
  const card=graceOptions(state).find(({art})=>art?.linked);
  assert.equal(card.art.path,link.path);
  assert(chooseGrace(state,card.id));
  saveSlot(1,state);assert.equal(loadSlot(1).run.artTraining[link.path],1);
  const demo=arena(a,b,link);
  // For scatter, wait for a projectile-producing sequence to get close enough before beginning the charge.
  if(a==='stars'&&b==='reprisal')demo.tick(78);
  demo.trigger[a]();
  assert(demo.sim.hud().linkHint.includes(link.name),link.name+' HUD after trigger');
  if(link.id==='refuge'){
    demo.tick(52);
    assert.equal(demo.activated(),0,'the deflecting dash cannot also complete the refuge');
  }
  demo.trigger[b]();
  assert.equal(demo.activated(),1,link.name+' activates');
  assert(!demo.sim.hud().linkHint.includes(link.name),'the completed link clears its prompt');
  const empty=arena(a,b,null);
  empty.trigger[a]();
  assert(!empty.sim.hud().linkHint.includes(link.name));
  console.log(link.path,link.name,'card, persistence, HUD and actual trigger pass');
}
const expired=arena('gravity','rift',graceLink({artTraining:{'major-gravity':1,'major-rift':1}}));
expired.trigger.gravity();expired.tick(245);expired.trigger.rift();assert.equal(expired.activated(),0);
console.log('4s expiration passed');
