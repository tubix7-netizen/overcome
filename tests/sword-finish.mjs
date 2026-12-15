// node tests/sword-finish.mjs
// Compare identical inputs with and without the final-beat investment.
// Count actual contacts so a stacked sweep cannot pay out a second ripple.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function finish({secret,level=3,rate=60,group=false,focus=0,resonance=0}={}){
  const hero={weapon:'sword',x:0,z:0,angle:0,hp:100,maxHp:100,secret,artTraining:{focus,resonance}};
  const hits=[];
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true,lab:group},
    onHit:hit=>{if(hit.who==='enemy')hits.push(hit)}});
  const tick=seconds=>{for(let i=0;i<Math.round(seconds*rate);i++)sim.update(1/rate)};
  tick(.5);
  const foes=sim.actors.slice(1);
  const spots=[[0,1.65],[-1.1,1.75],[1.1,1.75],[0,2.73]];
  assert.equal(foes.length,group?4:1);
  if(secret==='jordan-crossing'){
    hero.z=-2.5;
    sim.mobilityDown();sim.mobilityUp();tick(.25);
  }
  foes.forEach((enemy,i)=>Object.assign(enemy,{x:hero.x+spots[i][0],z:hero.z+spots[i][1],
    anchor:true,kitStunUntil:100,hp:1e5,maxHp:1e5}));
  for(let i=0;i<(secret==='fourth-bell'?3:2);i++){
    assert(sim.attackDown());assert(sim.attackUp());tick(.35);
  }
  const opening=hits.map(h=>h.damage);
  assert(sim.attackDown());
  if(level){
    for(let frame=0;frame<rate*2&&sim.hud().charge<level;frame++)sim.update(1/rate);
    assert.equal(sim.hud().charge,level);
  }
  assert(sim.attackUp());tick(1.5);
  return {
    opening,
    direct:hits.filter(h=>h.kind==='weapon').map(h=>h.damage),
    skills:hits.filter(h=>h.kind==='skill').length,
    total:hits.reduce((sum,h)=>sum+h.damage,0)
  };
}

for(const rate of [30,60,120]){
  const regular=finish({rate}),bell=finish({secret:'fourth-bell',rate,level:0});
  // Normal sword's third beat keeps its 28% combo bonus when charged.
  // Compare to the bell's max charge without re-pressing and drawing it.
  assert(regular.direct.at(-1)>bell.direct.at(-1)*1.2);
  assert.equal(regular.direct.length,3);
  assert.equal(bell.direct.length,4);
  for(const level of [0,1,2,3]){
    const single=finish({rate,level}),echo=finish({rate,level,resonance:3});
    assert.equal(echo.skills,1);
    assert.deepEqual(echo.direct,single.direct);
    assert(echo.total>single.total);
    if(level>=2)assert(finish({rate,level,resonance:3,focus:3}).total>echo.total);
  }
}
for(const secret of [undefined,'jordan-crossing','thorn-wreath','fourth-bell']){
  const opts={secret,group:true,focus:3};
  const before=finish(opts),after=finish({...opts,resonance:3});
  assert.deepEqual(after.opening,before.opening);
  assert.deepEqual(after.direct,before.direct);
  assert.equal(after.skills-before.skills,4,'one ripple per nearby target');
  assert(after.total>before.total);
}
console.log('Sword combo bonus and resonance passed at 30/60/120 Hz across all three schools and clustered foes.');
