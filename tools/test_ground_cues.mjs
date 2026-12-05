import assert from 'node:assert/strict';
import {createReactions} from '../reactions.js';
import {createFight} from '../fight.js';
import {drawHazardCues} from '../world-vfx.js';
import {drawTelegraphs,drawHostileOutlines} from '../telegraph.js';
import {packColor,hexColor} from '../sprite-batch.js';
import {dangerGroundColor,playerGroundColor} from '../ground-cues.js';
import {bladeFront} from '../arts.js';
import {combatLights,drawDefenseShells,drawFx,drawFxSprites,resetCombatLights,resetFx,stepFx} from '../effects.js';

// An ignited pool and the oil it spreads to must signal the same side they hurt.
for(const side of ['hero','enemy']){
  const surfaces=[{type:'oil',x:0,z:0,r:1},{type:'oil',x:1.7,z:0,r:1}];
  const hits=[],flashes=[];
  const reactions=createReactions({canWalk:()=>true,surfaces},{
    effect:(type,x,z,r,dt,color,options)=>flashes.push([type,options.side]),
    cue:()=>{},hurt:(patch,who)=>hits.push([patch.x,who])
  });
  reactions.expose('fire',{x:0,z:0},.25,side);
  for(let i=0;i<70;i++)reactions.step(1/60,[]);
  const pools=reactions.fx.filter(f=>f.type==='fire'&&f.persistent);
  assert.deepEqual(pools.map(f=>f.side),[side,side]);
  assert.deepEqual(flashes,[['fire',side],['fire',side]]);
  assert(hits.some(([x,who])=>x===1.7&&who===side));
}

for(const order of [[0,1.7,3.4],[3.4,1.7,0]]){
  const surfaces=order.map(x=>({type:'water',x,z:0,r:1}));
  const hits=[],arcs=[];
  const reactions=createReactions({canWalk:()=>true,surfaces},{
    effect:(type,x,z,r,life,color,options)=>arcs.push([type,x,options.toX]),
    cue:()=>{},hurt:(pool,side,amount,type,touched)=>hits.push({x:pool.x,side,touched})
  });
  reactions.expose('shock',{x:3.4,z:0},.25,'hero');
  assert.deepEqual(arcs,[['shock',3.4,3.4],['shock',1.7,3.4],['shock',0,1.7]]);
  assert.equal(hits.length,3);
  assert(hits.every(hit=>hit.side==='hero'&&hit.touched===hits[0].touched));
}

const hazard={type:'fire',persistent:true,x:0,z:0,radius:1.27};
const bands=[];
const batch={band:(outer,inner,color,texture)=>bands.push({outer,inner,color,texture})};
drawTelegraphs(batch,[{...hazard,side:'enemy'},{...hazard,side:'hero'}],0);
const tint=hex=>packColor(...hexColor(hex),.92);
assert.equal(bands[0].color,tint(playerGroundColor));
assert(bands.slice(1).every(b=>b.color===tint(dangerGroundColor)));
assert(bands.every(b=>b.texture==='groundStroke'));
const [blue,...red]=bands;
const last=blue.outer.at(-1);
assert(Math.hypot(blue.outer[0][0]-last[0],blue.outer[0][2]-last[2])<1e-6);
assert(red.length>1&&red.every(b=>Math.hypot(b.outer[0][0]-b.outer.at(-1)[0],b.outer[0][2]-b.outer.at(-1)[2])>.1));
const radius=point=>Math.hypot(point[0],point[2]);
const width=band=>radius(band.outer[0])-radius(band.inner[0]);
const fireWidth=width(blue);
for(const band of bands){
  const center=(radius(band.outer[0])+radius(band.inner[0]))/2;
  assert(Math.abs(center-hazard.radius)<1e-6,'Fire stays centered on its damage boundary');
}
assert(red.every(band=>Math.abs(width(band)-fireWidth*.75)<1e-6),
  'The dashed enemy fire outline is a quarter thinner than friendly fire');
bands.length=0;
drawTelegraphs(batch,[{...hazard,type:'ring',side:'hero'}],0);
assert(fireWidth>0&&fireWidth<width(bands[0])*.5,'Fire uses a finer outline than other attack warnings');


const warnings={
  band:(_outer,_inner,_color,texture)=>bands.push(texture),
  ribbon:(_points,_width,_color,texture)=>bands.push(texture),
  decal(){}
};
for(const type of ['dangerZone','dangerLane','beam','bossRing','fire'])for(const progress of [.50,.90]){
  const warning={type,x:0,z:0,toX:0,toZ:5,angle:0,radius:1,innerRadius:.36,range:5,progress,side:'enemy',persistent:type==='fire'};
  bands.length=0;
  drawTelegraphs(warnings,[warning],0);
  const fullCount=bands.filter(sprite=>sprite==='groundStroke').length;
  assert(fullCount>0,'Single-pass callers render the full warning');
  bands.length=0;
  const layer=drawTelegraphs(warnings,[warning],0,undefined,true);
  assert(!bands.includes('groundStroke'),'Hostile boundaries are skipped in the bloom pass');
  drawHostileOutlines(warnings,layer);
  assert.equal(bands.filter(sprite=>sprite==='groundStroke').length,fullCount,'Every boundary is drawn once');
  bands.length=0;
  drawHostileOutlines(warnings,drawTelegraphs(warnings,[warning],0,()=>false,true));
  assert.equal(bands.length,0,'Invisible warnings stay out of both passes');
}
bands.length=0;
const friendly=drawTelegraphs(warnings,[{...hazard,side:'hero'}],0,undefined,true);
assert(bands.includes('groundStroke'));
assert.equal(friendly,undefined,'Friendly effects stay out of the hostile overlay');

const shield={type:'aegis',x:0,z:0,radius:1.32,progress:.4};
let shieldParts=0;
const shieldMesh={push(){},pop(){},translate(){},scale(){},mesh(){shieldParts++}};
drawFx(shieldMesh,[shield],0,true);
assert.equal(shieldParts,0,'The hero shield skips the depth-writing actor mesh');
drawDefenseShells(shieldMesh,[shield]);
assert(shieldParts>0,'The shield still draws in the translucent pass');

// Omen fire turns off when combat ends; periodic grates keep cycling.
const ember={type:'embers',x:0,z:0,r:.75};
const hazardDraw={decal(){},billboard(){},band:(...args)=>bands.push(args)};
for(const [period,time,locked,visible] of [[0,0,false,false],[0,0,true,true],[5,1,false,false],[5,2.3,false,true],[5,3.3,false,true]]){
  bands.length=0;
  drawHazardCues(hazardDraw,{hazards:[{...ember,period}]},time,locked);
  assert.equal(bands.length>0,visible);
}

const room={canWalk:()=>true,enemySpawns:[{x:0,z:3}],surfaces:[]};
const fight=createFight({room,hero:{x:0,z:0,weapon:'greatsword'},kind:'normal'});
for(let i=0;i<24;i++)fight.update(1/60);
assert(fight.useSkill(0));
const cast=[];
for(let i=0;i<40;i++){fight.update(1/60);cast.push(...fight.fx)}
assert(cast.some(f=>f.type==='eruption'&&f.side==='hero'));
assert(cast.some(f=>f.type==='fire'&&f.persistent&&f.side==='hero'));

// The painted edge is the same radius and angular front as the damage sweep,
// including at lower detail, while the light follows just inside that edge.
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);
for(const [charge,direction,sweep,instant] of [[0,1,Math.PI,false],[0,-1,Math.PI,false],[3,1,326*Math.PI/180,false],[2,1,3.56,true]]){
  for(const quality of [.5,1])for(const age of [.08,.24,.43]){
    resetFx();resetCombatLights();
    stepFx([],0,undefined,[],quality);
    const f={type:'slash',side:'hero',blade:true,weapon:instant?'greatsword':'sword',mounted:instant,
      x:1,z:-2,angle:.6,radius:2.64+charge*.44,sweep,direction,charge,weight:.72,progress:age,contactInstant:instant};
    const paint=[];
    drawFxSprites({band:(outer,inner,_colors,texture)=>paint.push({outer,inner,texture})},[f]);
    const edge=paint.find(band=>band.texture==='slash');
    assert(edge,'A sword attack draws a crescent rather than a ground ring');
    const aimedAt=f.angle+direction*sweep*((instant?1:bladeFront(age))-.5);
    const leading=edge.outer.at(-1);
    close(leading[0],f.x+Math.sin(aimedAt)*f.radius);
    close(leading[2],f.z+Math.cos(aimedAt)*f.radius);
    for(const point of edge.outer)close(Math.hypot(point[0]-f.x,point[2]-f.z),f.radius);
    for(const point of edge.inner)assert(Math.hypot(point[0]-f.x,point[2]-f.z)<=f.radius+1e-6);
    const [light]=combatLights([f],undefined,age);
    close(Math.atan2(light.x-f.x,light.z-f.z),Math.atan2(Math.sin(aimedAt),Math.cos(aimedAt)));
  }
}
console.log('Fire ownership, spread, damage, concentric ring order, true radius and greatsword casting passed.');
