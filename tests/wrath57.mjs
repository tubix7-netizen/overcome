// node tests/wrath57.mjs
// 진노: every blow is shown first, every pattern leaves a way out, and nothing outlives its lord.
import assert from 'node:assert/strict';
import {createWrath,doorGap,inWrath,wallGate,wallShapes,wrathBook,wrathScore,wraths} from '../boss-wrath.js';
import {createFight} from '../fight.js';
import {makeWorld} from '../world.js';
import {lordScale} from '../church-balance.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const hero={x:0,z:0,angle:0},boss={x:0,z:-3};
const ahead=share=>({x:0,z:share*3.4});
const forms=new Set(['cleave','shock','spirit','fire','force','light','slash']);

for(const id of Object.keys(wraths)){
  const info=wraths[id];assert(info.name&&info.tell&&/^#[0-9a-f]{6}$/i.test(info.color)&&info.every>0&&info.count>0);
  for(let seed=1;seed<=20;seed++)for(const pace of [1,.7])for(const reach of [.8,1.08]){
    const notes=wrathScore(id,{count:info.count,pace,reach,random:seeded(seed*77)});
    assert.equal(notes.length,info.count);
    for(const note of notes){
      assert(note.instant||note.wind>=.5,id+' is readable');
      const h=note.build({hero,boss,heading:0,ahead});
      if(h.volley){assert(h.volley.every(Number.isFinite));continue}
      assert(forms.has(h.form),id);
      for(const s of h.shapes||[])for(const k of ['x','z','radius'])assert(Number.isFinite(s[k]),id+' '+k);
      // A pilgrim who starts in the middle of any mark can leave it on foot
      // and one dash (3.2 m) before the shortest warning is over.
      const p={x:0,z:0},out=[];
      for(let a=0;a<48;a++)for(const d of [0,1,2,3,3.9])out.push({x:Math.sin(a*Math.PI/24)*d,z:Math.cos(a*Math.PI/24)*d});
      if(h.shapes)assert(out.some(q=>gap(q,p)<4&&!h.shapes.some(s=>inWrath(s,q))),id+' leaves a way out');
    }
  }
}
{ // Rows and tides: the place that has just burned is the next safe one.
  const rows=wrathScore('rows',{count:3,random:seeded(9)}).map(n=>n.build({hero,boss,heading:0,ahead}).shapes);
  for(let x=-4;x<=4;x+=.1)assert(rows[0].some(s=>inWrath(s,{x,z:0}))||rows[1].some(s=>inWrath(s,{x,z:0})),'two furrows cover the field');
  let free=0;for(let x=-1.7;x<=1.7;x+=.05)free+=!rows[1].some(s=>inWrath(s,{x,z:0}));assert(free>=14,'a furrow leaves room to stand');
  const tides=wrathScore('tides',{count:4,random:seeded(9)}).map(n=>n.build({hero,boss,heading:0,ahead}).shapes[0]);
  assert(inWrath(tides[0],hero)&&!inWrath(tides[1],hero)&&inWrath(tides[2],hero));
  assert(tides[0].radius>tides[1].innerRadius,'no seam to hide in');
}
{ // The wall always has its door, wide enough for one pilgrim.
  for(const gate of [-3,-1.5,0,1.5,3])for(let u=0;u<=1.001;u+=.1){
    const wall={x:1,z:2,angle:.7,gate},door=wallGate(wall,u),shapes=wallShapes(wall,u);
    assert(!shapes.some(s=>inWrath(s,door)));
    const side=wall.angle+Math.PI/2,edge=d=>({x:door.x+Math.sin(side)*d,z:door.z+Math.cos(side)*d});
    for(const d of [-doorGap*.9,doorGap*.9])assert(!shapes.some(s=>inWrath(s,edge(d))));
    for(const d of [-doorGap-.2,doorGap+.2])assert(shapes.some(s=>inWrath(s,edge(d))));
  }
  assert(doorGap>=1);
}
{ // On its own clock: nothing hurts without a warning, storms end, silence falls with the lord.
  let t=0;const p={x:0,z:0,angle:0},shown=new Map(),hits=[];
  const wrath=createWrath({hero:p,now:()=>t,random:seeded(5),effect(){},cue(){},slash(){},expose(){},familiars(){},announce(){},
    shoot(){},inBounds:()=>true,velocity:()=>({x:0,z:3,moving:true}),
    strike(){hits.push(t);return true}});
  const lord={hp:100,maxHp:100,damage:10,stage:3,x:0,z:-3,wrathBook:['stones','doors'],wrathFrom:1,wrathPace:.8,wrathRest:.6,wrathMore:2,wrathReach:1};
  for(let i=0;i<60*60;i++){
    t=i/60;const before=hits.length,seen=[];wrath.warnings(seen);
    for(const c of seen)if(c.warningGroup&&!shown.has(c.warningGroup))shown.set(c.warningGroup,t);
    const live=wrath.live.slice();wrath.step(1/60,[lord]);
    if(hits.length>before)assert(live.some(h=>t-shown.get(h.group)>=.44),'seen for long enough');
    assert(wrath.live.length<=40);
  }
  assert(hits.length>20,'a pilgrim who stands still is struck');
  lord.wrathBook=null;wrath.hush(lord);
  wrath.call(lord,'stars',{storm:true,count:9});assert(wrath.busy(lord));
  for(let i=0;i<60*6;i++){t+=1/60;wrath.step(1/60,[lord])}
  assert(!wrath.busy(lord)&&!wrath.live.length,'a storm ends');
  wrath.call(lord,'stars',{storm:true,count:9});lord.hp=0;const last=hits.length;
  for(let i=0;i<60*4;i++){t+=1/60;wrath.step(1/60,[])}
  assert.equal(hits.length,last,'a fallen lord strikes no more');
}
{ // Real lords against a pilgrim who only walks in circles.
  const roads=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'];
  roads.forEach((church,rank)=>{
    const world=makeWorld({kind:'boss',id:7,church,neighbors:[],layoutSeed:31+rank});
    const body={weapon:'sword',x:world.spawn.x,z:world.spawn.z,hp:1e6,maxHp:1e6,mana:50,maxMana:50,cycle:10,angle:0};
    const seen=new Set();let storms=0,ends=0;
    const sim=createFight({hero:body,room:world,rank,church,region:church,kind:'boss',difficulty:'normal',training:false});
    for(let i=0;i<60*34;i++){
      for(const e of sim.actors)if(e!==body&&!e.ally&&e.hp>0){
        if(e.boss){e.stage=Math.max(e.stage||1,2);e.phaseAnswered=true;e.hp=Math.max(e.hp,e.maxHp*.5);if(e.cast?.storm)storms++;else if(storms)ends++}
        else e.hp=0;
      }
      sim.move(Math.sin(i/40),Math.cos(i/40));sim.update(1/60);sim.fx;
      for(const h of sim.wrath)seen.add(h.id);
      assert(Number.isFinite(body.x+body.z+body.hp),church);
    }
    assert(seen.size>=1,church+' wrath is heard');assert(!storms||ends,church+' storms end');
  });
}
for(const n of [0,3,9,99,-1,NaN]){const s=lordScale(n);assert(s.damage>=1&&s.damage<3&&s.life>=1&&s.life<2)}
for(const role of ['nicolas','congregation','balak','jezebel','old_self','harlot','dragon','serpent','sin'])assert(wrathBook(role).length===2);
{ // A lord may fall or stagger in the very instant its blow lands (thorns,
  // answers, wards). The blow is over then; nothing is left to finish.
  const base={role:'hero',phase:0,hp:1e7,maxHp:1e7,maxMana:100,mana:100,weapon:'sword',artUnlocks:{first:true,second:true},attackBonus:0};
  for(const church of ['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'])for(const fall of [false,true]){
    const room=makeWorld({kind:'boss',id:1,church,wrath:false,neighbors:[],layoutSeed:3}),hero={...base,...room.spawn,angle:0};let cut=0,sim=null;
    const end=()=>{for(const e of sim?.actors||[])if(e.boss&&e.cast){cut++;e.cast=null;e.windLeft=e.windup=e.rushTime=0;if(fall&&cut>6)e.hp=0}};
    sim=createFight({hero,room,kind:'boss',church,region:church,rank:4,onHit(h){if(h.who==='hero')end()}});
    for(let i=0;i<60*24;i++){hero.hp=1e7;const lord=sim.actors.find(e=>e.boss&&e.hp>0);if(lord&&i%30===0)sim.move(lord.x-hero.x,lord.z-hero.z);sim.update(1/60)}
    assert(cut>0,church+' was answered mid-blow');
  }
}
console.log('Wrath is readable, escapable and silent with its lord.');
