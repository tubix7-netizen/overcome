import assert from 'node:assert/strict';
import {createReactions} from '../reactions.js';
import {createFight} from '../fight.js';
import {drawHazardCues} from '../world-vfx.js';
import {drawTelegraphs} from '../telegraph.js';
import {packColor,hexColor} from '../sprite-batch.js';
import {dangerGroundColor,playerGroundColor} from '../ground-cues.js';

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
const [first]=blue.inner;
assert(Math.abs((Math.hypot(first[0],first[2])+Math.hypot(blue.outer[0][0],blue.outer[0][2]))/2-hazard.radius)<1e-6);
const width=band=>Math.hypot(band.outer[0][0],band.outer[0][2])-Math.hypot(band.inner[0][0],band.inner[0][2]);
const fireWidth=width(blue);
bands.length=0;
drawTelegraphs(batch,[{...hazard,type:'ring',side:'hero'}],0);
assert(fireWidth>0&&fireWidth<width(bands[0])*.5,'Fire uses a finer outline than other attack warnings');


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
console.log('Fire ownership, spread, damage, concentric ring order, true radius and greatsword casting passed.');
