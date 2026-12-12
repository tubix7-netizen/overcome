import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {bladeSecrets} from '../blade-secrets.js';

const cards={wind:'gale-edge',spirit:'spirit-edge',fire:'ember-edge',light:'grace-edge',frost:'frost-edge',storm:'static-edge'};

function arena(secret,elements=[],{room={canWalk:()=>true},kind='normal',equipped=true}={}){
  const weapon=bladeSecrets.sword.some(s=>s.id===secret)?'sword':'greatsword';
  const hero={x:0,z:0,weapon,secret:equipped?secret:null,hp:500,maxHp:500,mana:160,maxMana:160,artUnlocks:{first:true,second:true},
    artTraining:Object.fromEntries(elements.map(el=>['aug:'+cards[el],1]))};
  const hits=[],seen=new Set();
  const fight=createFight({hero,room,kind,onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  function tick(frames){
    for(let i=0;i<frames;i++){
      fight.update(1/60);
      for(const f of fight.fx)if(f.secret===secret)seen.add(f);
    }
  }
  tick(32);
  const foes=fight.actors.filter(e=>e!==hero&&!e.ally);
  foes.forEach((e,i)=>Object.assign(e,{x:i?25+i:0,z:i?25:2,hp:9000,maxHp:9000,ward:false,anchor:true,
    windLeft:0,recover:90,vx:0,vz:0}));
  const tap=(frames=24)=>{assert(fight.attackDown());assert(fight.attackUp());tick(frames)};
  const charge=(frames=35)=>{
    assert(fight.restoreAttackCharge({weapon,strike:3,progress:1}));assert(fight.attackUp());tick(frames);
  };
  const skill=(slot,frames=33)=>{assert(fight.useSkill(slot));tick(frames)};
  const dash=(frames=13)=>{fight.mobilityDown();fight.mobilityUp();tick(frames)};
  const count=kit=>[...seen].filter(f=>(f.kit||f.type)===kit).length;
  const active=kit=>fight.fx.filter(f=>f.secret===secret&&f.kit===kit);
  return {hero,fight,foes,hits,seen,tap,charge,skill,dash,tick,count,active};
}

test('both blade classes offer three distinct secrets covering all six elements exactly once',()=>{
  assert.equal(new Set(Object.values(bladeSecrets).flat().map(s=>s.id)).size,6);
  for(const choices of Object.values(bladeSecrets)){
    assert.equal(choices.length,3);
    assert.deepEqual(choices.flatMap(s=>s.nodes.map(([element])=>element)).sort(),Object.keys(cards).sort());
  }
});

// Test each branch by itself and both together through actual skill-kit and fight hooks.
for(const mask of [0,1,2,3]){
  const picks=(a,b)=>[a,b].filter((el,i)=>mask&(1<<i));
  const a=Boolean(mask&1),b=Boolean(mask&2);
  test('요단의 쌍섬 · crossing tracks both origins, refunds and echoes independently '+mask,()=>{
    const {fight,dash,tap,count,hits}=arena('jordan-crossing',picks('wind','spirit'));
    const charges=fight.hud().dashCharges;
    dash();tap(35);
    assert.equal(count('thrust'),b?3:2);
    assert.equal(fight.hud().dashCharges,charges-(a?0:1));
    assert(hits.filter(h=>h.kind==='skill').length>=2);
  });
  test('광야의 장미 · one rose per swing, third strike blooms and clears '+mask,()=>{
    const {skill,tap,tick,count,active,foes}=arena('thorn-wreath',picks('fire','light'));
    Object.assign(foes[1],{x:.35,z:2});
    skill(1);
    assert.equal(active('trap').length,b?1:0);
    tap();tap();
    assert.equal(active('trap').length,b?3:2);
    tap();tick(68);
    assert.equal(active('trap').length,0);
    assert.equal(count('fusion'),b?3:2);
    assert.equal(count('flameRing'),a?3:0);
  });
  test('네 번째 종 · a deliberate fourth beat and optional frost and thunder '+mask,()=>{
    const {tap,count,charge}=arena('fourth-bell',picks('frost','storm'));
    tap();tap();tap(43);tap(40);
    assert.equal(count('slash'),3);
    assert.equal(count('shatter'),a?1:0);
    assert.equal(count('thunder'),b?1:0);
    charge();tap(40);
    assert.equal(count('slash'),b?6:3);
  });
  test('갈라진 홍해 · charged strike leaves a fault and dash spends it '+mask,()=>{
    const {fight,tick,charge,dash,active,count}=arena('rift-return',picks('fire','wind'));
    charge();assert.equal(active('target').length,1);
    fight.move(1,0);dash(13);fight.move(0,0);
    tick(70);assert(count('slam')>=2);
    assert.equal(active('target').length,0);
    assert.equal(count('fusion'),b?1:0);
    assert.equal(count('flameRing')>0,a);
  });
  test('두 개의 모루 · charged release cashes both hammers and shatters a single mark '+mask,()=>{
    const {skill,charge,count,active}=arena('twin-anvils',picks('frost','storm'));
    skill(0);charge(58);
    assert.equal(count('slam'),2);
    assert.equal(count('shatter'),a?1:0);
    assert.equal(count('thunder'),b?2:0);
    assert.equal(active('brand').length,0);
  });
  test('파수꾼의 문 · utility opens, attacks fire, charged strike closes with optional protection '+mask,()=>{
    const {hero,fight,tap,skill,charge,count,active}=arena('watch-gate',picks('spirit','light'));
    skill(1);tap(32);
    assert.equal(active('lantern').length,1);
    skill(0);charge(22);
    assert.equal(count('thrust'),2);
    assert.equal(count('echo'),1);
    assert.equal(count('slash'),a?1:0);
    assert.equal(count('nova'),b?1:0);
    assert.equal(hero.aegisUntil>fight.elapsed,b);
    assert.equal(active('lantern').length,0);
  });
}

test('the fourth bell expires and a stale fourth beat cannot discharge it',()=>{
  const {tap,count}=arena('fourth-bell');
  tap();tap();tap(125);tap();
  assert.equal(count('slash'),0);
});

test('changing a secret drops the previous marker and disarms the fault',()=>{
  const {hero,active,charge,dash,count}=arena('rift-return');
  charge();
  assert.equal(active('target').length,1);
  hero.secret='watch-gate';dash(58);
  assert.equal(active('target').length,0);
  assert.equal(count('slam'),0);
});

const rotations={
  'jordan-crossing':({dash,tap})=>{dash();tap(35)},
  'thorn-wreath':({tap})=>{tap();tap();tap(45)},
  'fourth-bell':({tap})=>{tap();tap();tap(45);tap(45)},
  'rift-return':({charge,dash})=>{charge();dash(70)},
  'twin-anvils':({skill,tap})=>{skill(0);tap(31);tap(31)},
  'watch-gate':({skill,tap,charge})=>{skill(1);tap(31);charge()}
};
for(const [secret,play] of Object.entries(rotations)){
  test(secret+' adds real damage against one stationary boss without adds or kills',()=>{
    function damage(equipped){
      const a=arena(secret,[],{kind:'boss',equipped});
      const boss=a.foes[0];
      assert(boss.boss);
      play(a);
      return 9000-boss.hp+(boss.heldDamage||0);
    }
    assert(damage(true)>damage(false));
  });
  test(secret+' cannot cut or burst through a wall',()=>{
    const room={canWalk:(_x,z)=>z<.62||z>1.45};
    const a=arena(secret,[],{room});
    play(a);
    assert.equal(a.foes[0].hp,9000);
  });
}

test('an attack art can harvest roses before the third beat',()=>{
  const {tap,skill,count,active}=arena('thorn-wreath');
  tap();assert.equal(active('trap').length,1);
  skill(0);assert.equal(count('fusion'),1);
  assert.equal(active('trap').length,0);
});

test('a winged mount dispels the watch gate without carrying a delayed attack across its end',()=>{
  const {hero,fight,active,skill,tick,charge,count}=arena('watch-gate');
  hero.mountUnlocked=true;hero.mountCharge=100;
  skill(1);
  assert.equal(active('lantern').length,1);
  assert(fight.activateMount());tick(1);
  assert.equal(active('lantern').length,0);
  tick(445);assert(!hero.mounted);
  charge();assert.equal(count('echo'),0);
});
