import {TAU,clamp,splitmix} from './fx-shape.js';
import {hexColor,packColor} from './sprite-batch.js';

const summonTime=actor=>actor.boss?.52:.38;
const purifyTime=actor=>actor.boss?.36:.32;
const tallBodies={dragon:3.25,serpent:1.24,sin:1.12,congregation:1.52};
const light=(hex,amount)=>{
  const [r,g,b]=hexColor(hex);
  return packColor(r*amount,g*amount,b*amount);
};
const smoke=(hex,opacity)=>{
  const [r,g,b]=hexColor(hex);
  return packColor(r*opacity,g*opacity,b*opacity,opacity);
};

export function enemyLifecycle(actor,time){
  if(!Number.isFinite(actor.bornAt)||!Number.isFinite(time)||actor.ally||actor.anchor||actor.pitFall||actor.escaped)return null;
  if(actor.purifyUntil>time&&Number.isFinite(actor.deadAt)&&actor.hp<=0){
    // A thrown foe stays whole until it is nearly down.
    const progress=clamp((time-actor.deadAt-(actor.purifyHold||0))/purifyTime(actor));
    return {kind:'purify',progress,visibility:1-progress};
  }
  const age=time-actor.bornAt,duration=summonTime(actor);
  if(age<0||age>=duration||actor.hp<=0)return null;
  const progress=age/duration;
  return {kind:'summon',progress,visibility:progress};
}

function bodySize(actor){
  const form=actor.visualRole||actor.role;
  const low=form==='wisp'||form==='shade';
  const scale=actor.modelScale||1;
  const height=(tallBodies[form]??(low?.69:1.46))*scale;
  const spread=(form==='dragon'?1.32:form==='serpent'?.88:low?.39:.43)*scale;
  return {height,spread};
}

function gatherDarkness(sb,actor,progress,detail,reduced){
  const {x,z,id=0}=actor,{height,spread}=bodySize(actor);
  const power=Math.sin(Math.PI*progress**.68),fading=(1-progress)**1.35;
  const reach=spread*(2.65-1.64*progress);
  const darkness=actor.wrath?'#251323':'#151025',violet=actor.wrath?'#9d657c':'#976cd1';
  sb.decal(x,.154,z,spread*(5.0-1.4*progress),'scorch',smoke(darkness,.61*fading));
  for(let i=0;i<detail+1;i++){
    const seed=splitmix(id*11+i*7.2),turn=i*TAU/(detail+1)+id*.84+(reduced?0:progress*(1.75+seed*.81));
    const distance=reach*(.60+.40*seed),y=.14+height*(.07+seed*.39)*(.40+.60*progress);
    const px=x+Math.sin(turn)*distance,pz=z+Math.cos(turn)*distance;
    sb.billboard(px,y,pz,spread*(1.46+.64*seed),'smoke',smoke(darkness,power*(.32+.18*seed)),turn);
    if(i<detail)sb.axial(px,y+.07,pz,-Math.sin(turn),.34,-Math.cos(turn),spread*.62,spread*.25,
      'streak',light(violet,power*(.26+.27*seed)));
  }
  sb.billboard(x,height*.43,z,spread*3.24,'glow',light(violet,.39*power),0,1.36);
}

function releaseLight(sb,actor,age,detail,reduced){
  const {x,z,id=0}=actor,{height,spread}=bodySize(actor);
  const p=clamp((age-(actor.purifyHold||0))/(actor.purifyUntil-actor.deadAt-(actor.purifyHold||0)));
  const burst=(1-clamp(age/.23))**1.88;
  const glint=actor.boss?'#ffdc96':'#fff1bc',gold=actor.boss?'#dca450':'#daca89';
  sb.billboard(x,height*.44,z,spread*(2.72+p*1.20),'glow',light(gold,.65*burst),0,1.62);
  const count=detail*(actor.boss?3:2);
  for(let i=0;i<count;i++){
    const a=id*3.1+i*2.39996,seed=splitmix(id*13+i*6.73);
    const start=seed*.14,local=clamp((p-start)/(.86-start));
    if(local<=0||local>=1)continue;
    const distance=spread*(.22+seed*.59+local*(.59+seed*.84));
    const curve=reduced?0:local*.69;
    const px=x+Math.sin(a+curve)*distance,pz=z+Math.cos(a+curve)*distance;
    const drift=(seed*.64+.38)*local;
    const y=.22+height*(.15+.45*seed+drift);
    const strength=clamp(local*15)*(1-local)**1.24;
    if(i%3===0){
      sb.axial(px,y,pz,Math.sin(a)*.28,1,Math.cos(a)*.28,spread*(.58+.38*seed),spread*.10,
        'streak',light(glint,.98*strength));
    }else{
      sb.billboard(px,y,pz,spread*(.25+.40*seed),'spark4',light(glint,1.08*strength),a+local*1.20);
    }
  }
}

export function drawEnemyLifecycleSprites(sb,actors,time,inView,quality=1,reducedMotion=false){
  const detail=quality<.75||reducedMotion?3:5;
  for(const actor of actors||[]){
    const state=enemyLifecycle(actor,time);
    if(!state)continue;
    const {height,spread}=bodySize(actor);
    if(inView&&!inView(actor.x,actor.z,spread*3.8,height*.62))continue;
    if(state.kind==='summon')gatherDarkness(sb,actor,state.progress,detail,reducedMotion);
    else releaseLight(sb,actor,time-actor.deadAt,detail,reducedMotion);
  }
}
