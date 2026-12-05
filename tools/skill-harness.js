// Browser/Node harness: casts every skill of every weapon in an open arena
// and reports damage, cooldown and any exception. Import it and call run().
import {createFight} from '../fight.js';
import {techniqueChoices} from '../techniques.js';

const arena={canWalk:()=>true};
const step=(sim,frames)=>{for(let i=0;i<frames;i++)sim.update(1/60)};

export function castSkill(weapon,slot,id,{rank=0,frames=240,foes=[[0,3],[1.4,4],[-1.6,5],[0,7.5]],extra={}}={}){
  const hero={weapon,x:0,z:0,hp:200,maxHp:200,maxMana:200,mana:200,artUnlocks:{first:true,second:true},
    artTraining:rank?{[`mastery:${weapon}:${slot}`]:rank}:{},...extra};
  if(id!=='origin'){hero.learnedTechniques=[id];hero.techniques={[slot?'second':'first']:id}}
  const hits=[];
  const sim=createFight({hero,room:arena,kind:'normal',onHit:h=>hits.push(h)});
  step(sim,30);
  const enemies=sim.actors.filter(a=>a!==hero&&!a.ally);
  enemies.forEach((e,i)=>{
    const [x,z]=foes[i]??[30+i,30+i];
    Object.assign(e,{x,z,hp:2000,maxHp:2000,windLeft:0,recover:99,vx:0,vz:0,ward:false});
  });
  const cast=sim.useSkill(slot);
  step(sim,frames);
  const dealt=hits.filter(h=>h.who==='enemy').reduce((s,h)=>s+h.damage,0);
  return {weapon,slot,id,rank,cast,dealt:Math.round(dealt),hits:hits.length,cooldown:+sim.hud().skillCooldowns[slot].toFixed(2),fx:sim.fx.length,hero};
}

export function run({rank=0}={}){
  const rows=[];
  for(const weapon of ['sword','greatsword','bow','scales','wand'])for(const slot of [0,1])
    for(const {id} of techniqueChoices(weapon,slot)){
      try{rows.push(castSkill(weapon,slot,id,{rank}))}
      catch(error){rows.push({weapon,slot,id,error:String(error.stack||error).split('\n').slice(0,3).join(' | ')})}
    }
  return rows;
}
