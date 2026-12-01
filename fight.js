// Movement, melee arcs, projectile collisions and enemy navigation all use world X/Z.
const TAU = Math.PI * 2;
const GOLD = '#ffdc8f', TEAL = '#9ce8e5', RED = '#f08e79', VIOLET = '#bc9cff', FIRE = '#ff9e60';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const facing = (a,b) => Math.atan2(b.x-a.x,b.z-a.z);
const delta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
const tier = age => age >= 1.12 ? 3 : age >= 0.72 ? 2 : age >= 0.32 ? 1 : 0;
const names = { nicolas:'니골라', balak:'발락', balaam:'발람', warden:'파수꾼' };
Object.assign(names, {congregation:'참소의 그림자', jezebel:'여자 이세벨', old_self:'옛 사람', harlot:'큰 음녀',ten_kings:'열 뿔의 왕',eighth_king:'여덟째 왕',fallen_angel:'범죄한 천사',dragon:'큰 붉은 용',serpent:'옛 뱀',sin:'죄의 근원'});
const leaders = new Set(Object.keys(names).filter(role => role !== 'warden'));
const patterns = {
  seer:['bolt'], balaam:['bolt','fan'], balak:['swing','rush'], nicolas:['swing','rush'],
  congregation:['circle','summon','fan'], jezebel:['fan','rain','circle'],
  harlot:['rain','fan','circle'], ten_kings:['swing','rush'], eighth_king:['rush','rain','circle'],
  fallen_angel:['bolt','fan'], dragon:['fan','rain','rush','circle'],
  serpent:['rush','fan','rush','rain'], sin:['circle','rain','fan','rush']
};
const rangedRoles = new Set(['seer','balaam','congregation','jezebel','harlot','fallen_angel','dragon','sin']);
const bossRooms = {
  ephesus:[['nicolas','seer']], pergamum:[['balak','balaam']], smyrna:[['congregation','shade','shade']],
  thyatira:[['jezebel','seer']], sardis:[['shade','seer'],['warden','shade'],['warden','warden']],
  philadelphia:[['seer','seer'],['shade','warden'],['warden','seer','seer']],
  laodicea:[['shade','shade','seer'],['warden','seer'],['warden','warden','seer']],
  inner:[['old_self']], babylon:[['harlot'],Array(5).fill('ten_kings'),Array(5).fill('ten_kings'),['eighth_king']],
  spirit:[Array(4).fill('fallen_angel'),['dragon'],['serpent']]
};
const trialNames={sardis:'잠든 파수꾼',philadelphia:'문턱의 시험',laodicea:'미지근함의 그림자'};

const stats = {
  // health, walk speed, damage, attack reach, telegraph time, recovery
  shade: [28, 1.95, 6, 1.68, .64, .96],
  seer: [24, 1.45, 6, 7.4, .87, 1.44],
  warden: [78, 1.72, 9, 2.65, .91, 1.18],
  nicolas: [141, 2.19, 9, 3.05, .76, 1.22],
  balak: [100, 2.04, 9, 2.34, .79, 1.33],
  balaam: [86, 1.48, 7, 8.5, .94, 1.68]
};
Object.assign(stats,{
  congregation:[109,1.7,8,5.8,.87,1.55],jezebel:[146,1.9,8,7.3,.88,1.58],
  old_self:[135,2.65,9,3,.69,.94], harlot:[119,1.66,8,7,.93,1.7],
  ten_kings:[26,1.85,5,2,.87,1.67],eighth_king:[146,2.15,10,4.4,.81,1.4],
  fallen_angel:[40,1.66,6,6.5,.95,1.9],dragon:[155,1.7,11,7,.98,1.67],
  serpent:[135,2.55,10,4,.77,1.36],sin:[166,2.05,12,7.6,.92,1.55]
});
function wavesFor(kind, church, rank,difficulty) {
  if(kind==='safe') return [];
  if(kind==='boss'){const plan=bossRooms[church]||bossRooms.ephesus; return church==='spirit'&&difficulty==='truth' ? [...plan,['sin']] : plan}
  if(kind==='mid') return [['shade','seer'],['warden','seer']];
  if(kind==='elite') return [['shade','shade'],rank ? ['warden','seer'] : ['warden']];
  return [church==='pergamum' ? ['seer','shade'] : ['shade','shade'],rank ? ['seer','shade','shade'] : ['seer','shade']];
}

export function createFight({hero,room,rank=0,church='ephesus',kind='safe',training=false,region,difficulty='normal',onWin,onLose,onHit,onRevive}) {
  const area=region||church;
  const waves=wavesFor(kind,area,rank,difficulty);
  const challenge=difficulty==='truth'?1.34:difficulty==='hard'?1.16:1;
  const frenzy=room.omen==='frenzy'?1.22:1;
  const allies=[], delayed=[],skillReady=[0,0],skillMarks=new Set();
  let lastDeath={x:hero.x,z:hero.z}, dashCharges=Math.max(1,hero.maxDashes||1),dashRecharge=0;
  let summonCount=0,shieldReady=0,healingCredit=0;

  const enemies=[], effects=[], shots=[], echoes=[], flames=[];
  let velocityX=0, velocityZ=0;
  let dx=0,dz=0,time=0,wave=-1,spawnIn=.34,finishIn=null,locked=waves.length>0,dead=false;
  let swing=0, combo=0,comboExpiry=0,attackDelay=0,buffer=null,chargeStart=null;
  let heldRun=null,dashLeft=0,dashAngle=0,dashStrike=0,guard=.68,hitLeft=0,cinderAt=0;
  let bossName='',bossMax=0,nextId=1,hazardReady=0;
  const initial = { angle:0, phase:0, move:0, role:'hero', attack:0, hit:0, dash:0,
    windup:0, charge:0, weapon:'sword', wings:false, evolved:false, maxHp:100,
    attackBonus:0, items:[] };
  for(const [key,value] of Object.entries(initial)) if(hero[key]==null)hero[key]=value;
  hero.hp ??= hero.maxHp;
  hero.attack=hero.hit=hero.charge=hero.dash=hero.windup=hero.move=0;

  function item(id) {
    return Array.isArray(hero.items) && hero.items.some(v=>v===id || v?.id===id);
  }
  function walkable(x,z,r){return room.canWalk(x,z,r)}
  function shift(a, vx,vz, radius) {
    const x=a.x, z=a.z;
    if(walkable(x+vx,z+vz,radius)){a.x+=vx;a.z+=vz;return true}
    // Slide along solid boundaries. Keep each individual step small enough for dash collisions.
    if(walkable(x+vx,z,radius))a.x+=vx;
    if(walkable(a.x,z+vz,radius))a.z+=vz;
    return Math.hypot(a.x-x,a.z-z)>.005;
  }
  function freeLine(a,b,r=.075) {
    const n=Math.max(1,Math.ceil(dist(a,b)/.38));
    for(let i=1;i<=n;i++){
      const t=i/n;
      if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false;
    }
    return true;
  }
  function effect(type,x,z,radius,duration,color,options={}) {
    effects.push({type,x,z,radius,angle:0,toX:x,toZ:z,progress:0,color,life:duration,duration,...options});
  }
  function ring(a,radius,color,seconds){effect('ring',a.x,a.z,radius,seconds,color)}
  function nearestFoe() {
    let nearest=null, best=Infinity;
    for(const e of enemies){
      if(e.hp<=0)continue;
      const d=dist(hero,e);
      if(d<best && freeLine(hero,e)){best=d;nearest=e}
    }
    return nearest;
  }
  function damageEnemy(e,points,angle,push,allowEcho) {
    if(e.hp<=0)return;
    if(e.ward){
      e.ward=false;ring(e,1.15,TEAL,.33);return;
    }
    const critical=allowEcho && hero.critChance>0 && Math.random()<hero.critChance;
    const multiplier=(critical?1.5+(hero.critDamage||0):1)*(e.trait==='plated'?.77:1);
    const damage=Math.max(1,Math.round(points*multiplier));
    healingCredit+=Math.min(damage,e.hp)*Math.max(0,hero.lifeSteal||0);
    if(healingCredit>=1){
      const heal=Math.floor(healingCredit);healingCredit-=heal;
      hero.hp=Math.min(hero.maxHp,hero.hp+heal);
    }
    e.hp=Math.max(0,e.hp-damage);e.hitTime=.17;
    for(let n=0;n<3;n++){
      const vx=Math.sin(angle)*push/3,vz=Math.cos(angle)*push/3;
      if(!e.boss && push>0 && room.isPit?.(e.x+vx,e.z+vz,e.radius+.015)) {e.hp=0;break}
      shift(e,vx,vz,e.radius);
    }
    effect('burst',e.x,e.z,.5+damage*.009,.24,allowEcho?GOLD:VIOLET);
    effect('text',e.x,e.z,.6,.55,GOLD,{text:String(damage)});
    if(allowEcho && item('echo'))echoes.push({x:e.x,z:e.z,at:time+.36,damage:damage*.52});
    if(e.hp===0){
      lastDeath={x:e.x,z:e.z};ring(e,1.0,TEAL,.35);
      if(e.trait==='split')for(const side of [-1,1]){
        const p={x:e.x+side*.55,z:e.z};
        const add=makeEnemy('shade',walkable(p.x,p.z,.41)?p:e);add.hp=add.maxHp=Math.ceil(add.maxHp*.55);
        enemies.push(add);
      }
    }
    else if(e.boss&&!e.enraged&&e.hp<=e.maxHp*.5){
      e.enraged=true;ring(e,2.35,RED,.54);effect('text',e.x,e.z,1,.75,RED,{text:'분노'});
    }
    if(e.trait==='thorns'&&dist(e,hero)<1.5&&time>=e.reflectReady){e.reflectReady=time+1;damageHero(3)}
    onHit?.({who:'enemy',damage,x:e.x,z:e.z,critical});
  }
  function damageHero(points,projectile=false) {
    if(guard>0 || dead || hero.hp<=0)return;
    if(projectile&&hero.faithShield&&time>=shieldReady){shieldReady=time+4;ring(hero,1.12,TEAL,.4);return}
    if(hero.fullArmor&&Math.random()<.20){guard=.3;ring(hero,1.16,GOLD,.38);return}
    const damage=Math.max(1,Math.round(points*(1-clamp(hero.defense||0,0,.85))));
    hero.hp=Math.max(0,hero.hp-damage);guard=.82;hitLeft=.21;
    effect('burst',hero.x,hero.z,.94,.24,RED);
    onHit?.({who:'hero',damage,x:hero.x,z:hero.z});
    if(hero.hp===0 && hero.reviveAvailable) {
      hero.reviveAvailable=false;hero.hp=Math.max(1,Math.ceil(hero.maxHp*.6));guard=2;
      ring(hero,2.7,GOLD,.8);onRevive?.({hp:hero.hp});return;
    }
    if(hero.hp===0){dead=true;hero.move=hero.charge=0;locked=false;onLose?.()}
  }
  function shoot(actor,angle,side,speed,damage,range,color,type='bolt',radius=.23) {
    shots.push({type,side,angle,x:actor.x,z:actor.z,speed,damage,range,color,radius,travel:0});
  }
  function strike(level) {
    const foe=nearestFoe(), bow=hero.weapon==='bow', heavy=hero.weapon==='greatsword';
    const mage=hero.weapon==='scales',summoner=hero.weapon==='wand';
    const dashAttack=time<dashStrike;
    if(foe)hero.angle=facing(hero,foe);
    combo=!bow&&!summoner&&!level&&!dashAttack&&time<comboExpiry?combo%(mage?4:3)+1:1;
    comboExpiry=time+.87; swing=.275; attackDelay=(heavy ? .39 :bow ? .29 :.25)/(1+Math.max(0,hero.attackSpeed||0));
    const weaponDamage=heavy?24:bow?12:summoner?15:mage?14:16;
    const amount=(weaponDamage+(+hero.attackBonus||0))*(hero.damageMultiplier||1)*(hero.evolved?1.38:1)*
      (1+level*.48)*(combo===(mage?4:3)?1.46:1)*(dashAttack?1.44:1);
    dashStrike=0;
    const angle=hero.angle;
    if(mage){
      const count=(combo===4?3:1)+(level===3||dashAttack?2:0);
      for(let i=0;i<count;i++)shoot(hero,angle+(i-(count-1)/2)*.17,'hero',10+level,amount*(count>1 ? .82 : 1),13,VIOLET,'bolt',.37);
      if(hero.evolved && foe && combo===4)zone(foe,2.25,amount*.64,.31,VIOLET);
    }else if(summoner){
      const reach=2+level*.28;
      effect('slash',hero.x,hero.z,reach,.27,TEAL,{angle});
      room.breakProps?.(hero.x,hero.z,reach,angle,1.6);
      for(const e of enemies)if(dist(e,hero)<reach && freeLine(hero,e))damageEnemy(e,amount,angle,.28,true);
      if(level || dashAttack || !allies.length)summon(level>=2?2:1);
      if(hero.evolved)shoot(hero,angle,'hero',10,amount*.64,11,TEAL);
    }else if(bow){
      shoot(hero,angle,'hero',16+level,amount,15+level*1.5,GOLD,'arrow',.27+level*.05);
      if(dashAttack)for(const off of [-.16,.16])shoot(hero,angle+off,'hero',15,amount*.60,12,GOLD,'arrow');
    }else{
      const reach=(heavy?2.8:2.3)+level*.32+(dashAttack ? .48 :0);
      if(foe&&dist(hero,foe)<reach+.78&&dist(hero,foe)>.94)
        shift(hero,Math.sin(angle)*.28,Math.cos(angle)*.28,.35);
      room.breakProps?.(hero.x,hero.z,reach,angle,level?2.12:1.6);
      effect('slash',hero.x,hero.z,reach,.29,hero.evolved?TEAL:GOLD,{angle});
      for(const e of enemies){
        const d=dist(hero,e);
        if(d<=reach && (d<.7||Math.abs(delta(facing(hero,e),angle))<(level?2.12:1.6)) && freeLine(hero,e))
          damageEnemy(e,amount*(1.2-Math.min(.22,d*.06)),angle,e.boss ? .08 :level ? .58 :.26,true);
      }
    }
    if(level&&item('prism'))for(const off of [-.23,.23])
      shoot(hero,angle+off,'hero',10+level,amount*.46,10+level,TEAL,'bolt',.33);
  }
  function moveHero(dt){
    swing=Math.max(0,swing-dt);attackDelay=Math.max(0,attackDelay-dt);
    if(buffer!==null&&!attackDelay){const value=buffer;buffer=null;strike(value)}
    guard=Math.max(0,guard-dt);hitLeft=Math.max(0,hitLeft-dt);
    const magnitude=Math.hypot(dx,dz), running=heldRun!==null&&time-heldRun>.13;
    if(dashLeft>0){
      const step=Math.min(dt,dashLeft);
      shift(hero,Math.sin(dashAngle)*11.4*step,Math.cos(dashAngle)*11.4*step,.35);
      dashLeft-=step;
      if(time>=cinderAt){
        const back=.8;effect('trail',hero.x-Math.sin(dashAngle)*back,hero.z-Math.cos(dashAngle)*back,.35,.26,TEAL,
          {angle:dashAngle,toX:hero.x,toZ:hero.z});
        if(item('cinder'))flames.push({x:hero.x,z:hero.z,until:time+1.45,next:time,created:time});
        cinderAt=time+.068;
      }
    }else{
      const speed = (running ? 5.9 : 3.9) * (1+Math.max(0,hero.speedBonus||0)) * (chargeStart !== null ? .66 : 1);
      const response = 1 - Math.exp(-(magnitude > .015 ? 28 : 36) * dt);
      velocityX += (dx * speed - velocityX) * response;
      velocityZ += (dz * speed - velocityZ) * response;
      const walkSpeed = Math.hypot(velocityX, velocityZ);
      if(walkSpeed > .035) {
        shift(hero,velocityX*dt,velocityZ*dt,.35);
        if(swing < .07) hero.angle += delta(Math.atan2(velocityX,velocityZ),hero.angle) * (1 - Math.exp(-18*dt));
        hero.phase = (hero.phase + dt * walkSpeed * .475) % 1;
      }
    }
    if(chargeStart!==null&&magnitude<.025){
      const nearest=nearestFoe();if(nearest)hero.angle+=delta(facing(hero,nearest),hero.angle)*(1-Math.exp(-18*dt));
    }
    hero.move = dashLeft > 0 ? 1 : clamp(Math.hypot(velocityX,velocityZ) / 4.4, 0, 1);
    hero.hit=hitLeft/.21;hero.attack=swing/.275;hero.dash=dashLeft/.18;
    hero.charge=chargeStart!==null?clamp((time-chargeStart)/1.12,0,1):0;
  }

  function blast(origin,radius,amount,color,push=.46) {
    effect('burst',origin.x,origin.z,radius,.32,color);ring(origin,radius,color,.4);
    room.breakProps?.(origin.x,origin.z,radius,0,Math.PI);
    for(const e of enemies){
      if(e.hp>0 && dist(e,origin)<=radius && freeLine(origin,e))damageEnemy(e,amount,facing(origin,e),e.boss?push*.18:push,true);
    }
  }
  function zone(at,radius,damage,delay,color){
    delayed.push({x:at.x,z:at.z,radius,damage,at:time+delay,color,push:.54});ring(at,radius,color,delay);
  }
  function summon(count){
    const limit=hero.evolved?4:3;
    for(let n=0;n<count;n++){
      if(allies.length>=limit)allies.shift();
      const angle=(summonCount++*.81+1.4)*Math.PI;
      const p={x:hero.x+Math.sin(angle)*.9,z:hero.z+Math.cos(angle)*.9};
      if(!walkable(p.x,p.z,.2))Object.assign(p,{x:hero.x,z:hero.z});
      const a={...p,role:'familiar',ally:true,id:nextId++,angle:hero.angle,phase:0,move:0,hit:0,dash:0,attack:0,
        charge:0,windup:0,life:hero.evolved?13:9,ready:.35,hp:1,maxHp:1};
      allies.push(a);ring(a,.85,TEAL,.45);
    }
  }
  function stepAllies(dt){
    for(let i=allies.length-1;i>=0;i--){
      const a=allies[i];a.life-=dt;a.ready-=dt;a.attack=Math.max(0,a.attack-dt*4.5);
      if(a.life<=0){allies.splice(i,1);ring(a,.7,TEAL,.32);continue}
      const foe=enemies.filter(e=>e.hp>0&&freeLine(a,e)).sort((l,r)=>dist(a,l)-dist(a,r))[0];
      const target=foe||hero,d=dist(a,target);a.angle=facing(a,target);
      a.move=d>(foe?2.1:1.6) ? .88 : 0;
      if(a.move){shift(a,Math.sin(a.angle)*dt*3.45,Math.cos(a.angle)*dt*3.45,.19);a.phase=(a.phase+dt*2.1)%1}
      if(foe&&d<6.2&&a.ready<=0){
        a.attack=1;a.ready=1.16;
        shoot(a,a.angle,'hero',10,(7+(hero.attackBonus||0)*.25)*(hero.damageMultiplier||1)*(hero.evolved?1.35:1),7,TEAL,'bolt',.32);
      }
    }
  }
  function useSkill(i){
    if(dead || (i!==0 && i!==1) || time<skillReady[i])return false;
    const w=hero.weapon, target=nearestFoe(), level=clamp(hero.skillTier||1,1,3);
    const amount=(23+(hero.attackBonus||0))*(hero.damageMultiplier||1)*(hero.evolved?1.32:1)*(1+.16*(level-1))*(1+Math.max(0,hero.skillDamage||0));
    const a=target?facing(hero,target):hero.angle;hero.angle=a;swing=.275;
    skillReady[i]=time+(i?8:4.8)*(1-clamp(hero.cooldownReduction||0,0,.65));skillMarks.add(w+'-'+(i+1));
    if(w==='greatsword'&&i){guard=Math.max(guard,2+level*.3);ring(hero,1.5,GOLD,1)}
    else if(w==='bow'&&!i){for(let k=-2;k<=2;k++)shoot(hero,a+k*.15,'hero',16,amount*.86,16,GOLD,'arrow',.34)}
    else if(w==='bow'){const c=target||hero;for(let n=0;n<3;n++)zone(c,2.1+n*.27,amount*.73,.22+.28*n,GOLD)}
    else if(w==='wand'&&!i){summon(2)}
    else if(w==='wand'){blast(hero,3,amount,TEAL);for(const v of allies)blast(v,2.55,amount*.68,TEAL)}
    else if(w==='scales'&&!i){
      let from=hero;const touched=new Set();
      for(let j=0;j<3+level;j++){
        const e=enemies.filter(v=>v.hp>0&&!touched.has(v)&&dist(v,from)<8&&freeLine(v,from)).sort((l,r)=>dist(l,from)-dist(r,from))[0];
        if(!e)break;effect('line',from.x,from.z,.12,.34,VIOLET,{toX:e.x,toZ:e.z});
        damageEnemy(e,amount*(1-j*.065),facing(from,e),.17,true);touched.add(e);from=e;
      }ring(hero,1,VIOLET,.30);
    }else if(w==='scales'){zone(target||hero,3.8,amount*1.7,.38,VIOLET)}
    else if(i){blast(hero,4.2,amount*1.3,GOLD,.87)}
    else if(w==='greatsword'){for(let k=1;k<=3;k++)zone({x:hero.x+Math.sin(a)*k*1.38,z:hero.z+Math.cos(a)*k*1.38},1.58,amount*(k===3?1.5:1),k*.15,FIRE)}
    else {effect('slash',hero.x,hero.z,3.8,.37,GOLD,{angle:a});room.breakProps?.(hero.x,hero.z,3.8,a,1.83);
      for(const e of enemies)if(e.hp>0&&dist(e,hero)<3.8&&Math.abs(delta(facing(hero,e),a))<1.83&&freeLine(hero,e))damageEnemy(e,amount*1.34,a,.83,true);
    }
    return true;
  }

  function makeEnemy(role,p) {
    const [base,speed,damage,reach,wind,recovery]=stats[role];
    const maxHp=Math.round(base*(1+.115*rank)*challenge);
    const boss=leaders.has(role)||((kind==='mid'||(kind==='boss'&&trialNames[area]))&&role==='warden');
    return {id:nextId++,role,x:p.x,z:p.z,angle:facing(p,hero),move:0,phase:Math.random(),attack:0,
      hit:0,dash:0,charge:0,windup:0,hp:maxHp,maxHp,speed:speed*frenzy,damage:damage*challenge*(1+.075*rank),reach:role==='old_self'&&['bow','scales'].includes(hero.weapon)?7:reach,weapon:role==='old_self'?hero.weapon:undefined,
      wind:wind/frenzy,recovery:recovery/frenzy,boss,enraged:false,actions:0,windLeft:0,windDuration:1,recover:.45+Math.random()*.3,
      hitTime:0,swingTime:0,rushTime:0,aim:0,pattern:'',radius:boss ? .49 :.40,
      path:[],repath:0,cinderReady:0};
  }
  function spawnWave(){
    wave++;
    const supplied=room.enemySpawns?.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&walkable(p.x,p.z,.50))||[];
    const fallback=[];
    if(supplied.length<3){
      for(const radius of [5,3,1.6])for(let j=0;j<12;j++){
        const a=j*TAU/12,p={x:hero.x+Math.sin(a)*radius,z:hero.z+Math.cos(a)*radius};
        if(walkable(p.x,p.z,.5))fallback.push(p);
      }
    }
    const farthestFirst = (a,b) => dist(b,hero) - dist(a,hero);
    const points = [...supplied.sort(farthestFirst), ...fallback.sort(farthestFirst)];
    const selected=[];
    bossMax=0;bossName='';
    for(const role of waves[wave]){
      let p=points.find(v=>dist(hero,v)>2&&selected.every(prev=>dist(v,prev)>1.5));
      if((role==='serpent'||role==='sin')&&wave>0 && walkable(lastDeath.x,lastDeath.z,.5))p=lastDeath;
      p??=points.find(v=>selected.every(prev=>dist(v,prev)>.85))??points[0]??hero;
      selected.push(p);
      const e=makeEnemy(role,p);
      if(kind==='elite'&&role==='warden'){
        const traits=['swift','plated','split','thorns','burning','ward'];
        const variant=Math.abs((Number(room.id)||0)+rank)%traits.length;
        e.trait=traits[variant];e.reflectReady=0;e.burnReady=time+2.1;
        if(e.trait==='swift')e.speed*=1.4;
        if(e.trait==='ward')e.ward=true;
        const labels=['날랜','갑옷','분열','가시','불타는','방어막'];
        effect('text',p.x,p.z,1,1.2,GOLD,{text:labels[variant]});
      }
      enemies.push(e);ring(e,1.35,RED,.55);
    }
    const bosses=enemies.filter(e=>e.boss);
    if(bosses.length){bossName=trialNames[area]||[...new Set(bosses.map(e=>names[e.role]))].join(' · ');bossMax=bosses.reduce((n,e)=>n+e.maxHp,0)}
  }
  function startWind(e) {
    e.actions++;
    const mirror={bow:['fan','bolt'],scales:['bolt','circle'],wand:['summon','swing'],greatsword:['rush','swing'],sword:['swing','rush']};
    const cycle=(e.role==='old_self'?mirror[hero.weapon]:patterns[e.role])||['swing'];
    e.pattern=cycle[(e.actions-1)%cycle.length];
    e.aim=facing(e,hero); e.angle=e.aim;
    e.windDuration=e.wind*(e.enraged ? .72 :1);e.windLeft=e.windDuration;
    e.impact={x:hero.x,z:hero.z};
    if(e.pattern==='rain')ring(e.impact,1.9,RED,e.windDuration);
    else if(e.pattern==='circle'||e.pattern==='summon')ring(e,2,RED,e.windDuration);
    else if(e.pattern==='swing')ring(e,e.reach,RED,e.windDuration);
    else {
      const range=e.pattern==='rush'?3.85:dist(e,hero);
      effect('line',e.x,e.z,.18,e.windDuration,RED,{angle:e.aim,toX:e.x+Math.sin(e.aim)*range,toZ:e.z+Math.cos(e.aim)*range});
    }
  }
  function release(e) {
    e.swingTime=.26;
    if(e.pattern==='circle'||e.pattern==='fan'){
      const count=e.pattern==='circle'?(e.enraged?12:9):(e.enraged?5:3);
      for(let i=0;i<count;i++){
        const spread=e.pattern==='circle'?TAU*i/count:(i-(count-1)/2)*.20;
        shoot(e,e.aim+spread,'enemy',4.8,e.damage,15,e.role==='sin'?VIOLET:RED);
      }
    }else if(e.pattern==='rain'){
      effect('burst',e.impact.x,e.impact.z,2,.42,FIRE);
      if(dist(e.impact,hero)<1.9)damageHero(e.damage);
    }else if(e.pattern==='summon'){
      if(enemies.length<5){
        const point=room.enemySpawns?.find(p=>dist(hero,p)>2.4&&walkable(p.x,p.z,.45));
        if(point){const add=makeEnemy('shade',point);enemies.push(add);ring(add,1.2,RED,.5)}
      }
      shoot(e,e.aim,'enemy',5,e.damage*.64,10,RED);
    }else if(e.pattern==='bolt'){
      shoot(e,e.aim,'enemy',e.role==='seer'?4.4:5.25,e.damage,19,RED,'bolt',.24);
      if(e.role==='balaam'&&(e.actions%2===0||e.enraged))
        for(const off of [-.25,.25])shoot(e,e.aim+off,'enemy',4.95,e.damage,18,RED,'bolt',.24);
    }else if(e.pattern==='rush'){
      e.rushTime=.32; e.rushHit=false;
    }else{
      effect('slash',e.x,e.z,e.reach,.27,RED,{angle:e.aim});
      if(dist(e,hero)<=e.reach && freeLine(e,hero))damageHero(e.damage);
    }
    e.recover=e.recovery*(e.enraged ? .67 :1);
  }
  function stepEnemy(e,dt){
    if(e.trait==='burning'&&time>=e.burnReady){
      e.burnReady=time+2.3;ring(e,1.65,FIRE,.55);
      if(dist(e,hero)<1.65&&freeLine(e,hero))damageHero(4);
    }
    e.move=0;e.recover-=dt;e.repath-=dt;e.hitTime=Math.max(0,e.hitTime-dt);
    e.swingTime=Math.max(0,e.swingTime-dt);e.attack=e.swingTime/.26;e.hit=e.hitTime/.17;e.dash=0;
    if(e.rushTime>0){
      const step=Math.min(e.rushTime,dt);
      const moved=shift(e,Math.sin(e.aim)*11.5*step,Math.cos(e.aim)*11.5*step,e.radius);
      e.rushTime=moved?e.rushTime-step:0;e.dash=e.rushTime/.32;e.move=1;
      if(!e.rushHit&&dist(hero,e)<1.07){damageHero(e.damage);e.rushHit=true}
      return;
    }
    if(e.windLeft>0){
      e.windLeft=Math.max(0,e.windLeft-dt);e.windup=1-e.windLeft/e.windDuration;
      if(!e.windLeft){release(e);e.windup=0}
      return;
    }
    const d=dist(hero,e), line=freeLine(e,hero,e.radius);
    if(d<=e.reach && e.recover<=0 && line){startWind(e);return}
    const ranged=rangedRoles.has(e.role)||(e.role==='old_self'&&['bow','scales'].includes(hero.weapon));
    let angle=facing(e,hero);
    const retreat=ranged&&line&&d<2.3;
    if(!line){
      if(e.repath<=0){
        e.path=room.findPath?.(e.x,e.z,hero.x,hero.z)||[];
        e.repath=.50+e.id%4*.08;
      }
      while(e.path.length&&dist(e,e.path[0])<.5)e.path.shift();
      if(e.path.length)angle=facing(e,e.path[0]);
    }else e.path=[];
    if(d<=e.reach*.82&&!retreat&&line){e.angle=angle;return}
    const moveAngle=angle+(retreat?Math.PI:0);
    const speed=e.speed*(e.enraged?1.27:1)*(e.hitTime>0 ? .56 :1);
    shift(e,Math.sin(moveAngle)*speed*dt,Math.cos(moveAngle)*speed*dt,e.radius);
    e.angle+=delta(angle,e.angle)*(1-Math.exp(-10*dt));
    e.move=.85;e.phase=(e.phase+dt*(e.enraged?2.0:1.57))%1;
  }
  function stepShots(dt){
    for(let i=shots.length-1;i>=0;i--){
      const p=shots[i],step=p.speed*dt;
      p.x+=Math.sin(p.angle)*step;p.z+=Math.cos(p.angle)*step;p.travel+=step;
      if(p.side==='hero')room.breakProps?.(p.x,p.z,.38,p.angle,Math.PI);
      if(!walkable(p.x,p.z,.085)||p.travel>=p.range){shots.splice(i,1);continue}
      if(p.side==='hero'){
        const e=enemies.find(e=>e.hp>0&&dist(e,p)<e.radius+p.radius);
        if(!e)continue;
        const damage=p.damage*clamp(1.2-p.travel*.041,.68,1.2);
        damageEnemy(e,damage,p.angle,e.boss ? .05 :.17,true);
      }else{
        if(dist(hero,p)>.35+p.radius)continue;
        damageHero(p.damage,true);
      }
      shots.splice(i,1);
    }
  }
  function stepTerrain(){
    for(let i=echoes.length-1;i>=0;i--){
      const v=echoes[i];if(time<v.at)continue;
      echoes.splice(i,1);ring(v,1.48,VIOLET,.28);
      for(const e of enemies)if(dist(v,e)<1.48&&freeLine(v,e))damageEnemy(e,v.damage,facing(v,e),.05,false);
    }
    for(let i=flames.length-1;i>=0;i--){
      const f=flames[i];if(time>=f.until){flames.splice(i,1);continue}
      if(time<f.next)continue;f.next=time+.29;
      for(const e of enemies)if(e.hp>0&&e.cinderReady<=time&&dist(e,f)<1.16){
        e.cinderReady=time+.29;damageEnemy(e,5+hero.attackBonus*.13,hero.angle,.035,true);
      }
    }
    if(locked&&time>=hazardReady){
      for(const h of room.hazards||[])if(dist(hero,h)<h.r){
        if(hero.dash<=0)damageHero(h.type==='embers'?5:4);
        hazardReady=time+.72;break;
      }
    }
  }
  function step(dt){
    if(dead)return;
    time+=dt;
    room.updateProps?.(dt);
    if(dashCharges<Math.max(1,hero.maxDashes||1) && time>=dashRecharge){dashCharges++;dashRecharge=time+.71}
    stepAllies(dt);
    for(let i=delayed.length-1;i>=0;i--){
      const d=delayed[i];if(time<d.at)continue;delayed.splice(i,1);
      blast(d,d.radius,d.damage,d.color,d.push);
    }
    for(let i=effects.length-1;i>=0;i--){
      const f=effects[i];f.life-=dt;f.progress=1-clamp(f.life/f.duration,0,1);
      if(f.life<=0)effects.splice(i,1);
    }
    moveHero(dt);
    if(locked && spawnIn!==null){spawnIn-=dt;if(spawnIn<=0){spawnIn=null;spawnWave()}}
    for(const e of enemies){if(e.hp>0)stepEnemy(e,dt);if(dead)return}
    for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){
      const a=enemies[i],b=enemies[j],d=dist(a,b),minimum=a.radius+b.radius+.13;
      if(d>=minimum||a.hp<=0||b.hp<=0)continue;
      const angle=d>0?facing(a,b):i*1.4+.7, push=(minimum-d)*Math.min(.45,dt*5);
      const vx=Math.sin(angle)*push,vz=Math.cos(angle)*push;
      shift(a,-vx,-vz,a.radius);shift(b,vx,vz,b.radius);
    }
    stepShots(dt);
    if(dead)return;
    stepTerrain();
    if(dead)return;
    for(let i=enemies.length-1;i>=0;i--)if(enemies[i].hp<=0)enemies.splice(i,1);
    if(locked && spawnIn===null && enemies.length===0){
      if(wave+1<waves.length){spawnIn=.75}
      else{
        if(finishIn===null){finishIn=.39;shots.length=0}
        finishIn-=dt;
        if(finishIn<=0){locked=false;finishIn=null;onWin?.({hp:hero.hp,training,at:{...lastDeath},skills:[...skillMarks],summons:summonCount})}
      }
    }
  }

  return {
    update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      // Bound catch-up after interruption. Small steps prevent clipping through narrow obstacles.
      let remaining=Math.min(dt,.16);
      while(remaining>0){const t=Math.min(1/60,remaining);step(t);remaining-=t}
    },
    move(x,z){const n=Math.max(1,Math.hypot(x,z));dx=x/n;dz=z/n},
    attackDown(){if(!dead&&chargeStart===null)chargeStart=time},
    attackUp(){
      if(dead||chargeStart===null)return;
      const level=tier(time-chargeStart);chargeStart=null;
      if(attackDelay>0)buffer=level;else strike(level);
    },
    mobilityDown(){
      if(dead||heldRun!==null)return;
      heldRun=time;
      if(!hero.wings||dashCharges<1||dashLeft>.075)return;
      if(dashCharges===Math.max(1,hero.maxDashes||1))dashRecharge=time+.71;
      dashCharges--;
      dashAngle=Math.hypot(dx,dz)>.035?Math.atan2(dx,dz):hero.angle;
      velocityX=velocityZ=0;dashLeft=.18;dashStrike=time+.47;
      guard=Math.max(guard,.245);hero.angle=dashAngle;cinderAt=0;
    },
    mobilityUp(){heldRun=null},
    cancelInput(){dx=dz=velocityX=velocityZ=0;heldRun=chargeStart=buffer=null;hero.move=hero.charge=0},
    useSkill(index){return useSkill(index)},
    get actors(){return [hero,...enemies,...allies]},
    get fx(){
      return [...effects,...shots.map(p=>({type:p.type,x:p.x,z:p.z,toX:p.x,toZ:p.z,angle:p.angle,radius:p.radius,progress:.5,color:p.color})),
        ...flames.map(p=>({type:'ring',x:p.x,z:p.z,toX:p.x,toZ:p.z,angle:0,radius:.74,progress:(time-p.created)/1.45,color:FIRE}))];
    },
    hud(){return {hp:hero.hp,maxHp:hero.maxHp,wave:locked?Math.max(1,wave+1):0,
      waves:waves.length,skillCooldowns:skillReady.map(ready=>Math.max(0,ready-time)),dashCharges,charge:chargeStart===null?0:tier(time-chargeStart),
      bossName:locked?bossName:'',bossHp:enemies.reduce((v,e)=>v+(e.boss?e.hp:0),0),bossMax:locked?bossMax:0}},
    get locked(){return locked}
  };
}
