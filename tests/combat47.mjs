import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const env=process.env;
const src='../';
const {forgeStatus}=await import(src+'church-balance.js');
const {newGame,setPilgrim}=await import(src+'journey.js');
const {createFight}=await import(src+'fight.js');
const {growthHero,cardHealth}=await import(src+'growth.js');
const {makeWorld}=await import(src+'world.js');
const {ladderFoes,ladderStats}=await import(src+'ladder.js');
const {maxMana}=await import(src+'combat-builds.js');
const {CHURCH_IDS,pilgrimBuild}=await import(src+'campaign.js');
const {gearStats,rollFieldGear,claimFieldGear,equipItem,upgradeItem}=await import(src+'equipment.js');
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
// Paired fights use the same layout, gear rolls, card allocation and
// reaction schedule. This is not a campaign completion rate.
export const forge=CHURCH_IDS.map((_,rank)=>forgeStatus({clearedChurches:CHURCH_IDS.slice(0,rank)},0).target);
forge.push(forgeStatus({clearedChurches:CHURCH_IDS},0).target);
const sets=['armor','helm','shield','boots','belt','weapon'];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function createLoadout(rank,seed,total,weapon,{families,picks=1,grade,prepare}={}){
  const st=newGame();setPilgrim(st,{name:'테스트',gender:'male'});
  const r=st.run;
  r.weapon=weapon||env.WEAPON|| (rank<3?'sword':'greatsword');
  r.clearedChurches=CHURCH_IDS.slice(0,rank);
  if(r.weapon==='scales')r.spells=[{element:'fire',role:0},{element:'frost',role:1},{element:'storm',role:2}];
  r.artUnlocks={first:true,second:rank>0};
  const n=rank>=3?rank-3:rank;
  // Approximate a few cards per church with class reset after third.
  if(!env.NOCARDS){
    r.graces=Array.from({length:n},()=>['strength','vigor']).flat();
    r.maxHp+=cardHealth(r);
    r.evolved=n>=2;
    r.wings=n>=1;
    r.artTraining={'tempo':Math.min(3,n),'focus':Math.min(3,n)};
    if(r.evolved)r.graces.push('art-evolution-'+r.weapon);
    if(r.wings)r.graces.push('art-wings');
    for(const [path,count] of Object.entries(r.artTraining))for(let i=0;i<count;i++)r.graces.push('art-'+path);
  }
  prepare?.(r);
  r.gold=999999;
  const gearSeed=rng(seed+56789);
  const pieces=families?.length||(env.FULL?6:Math.min(6,(rank===0?0:rank===1?3:rank===2||rank===3?5:6)));
  for(const [i,slot] of sets.slice(0,pieces).entries()){
    const quality=grade||env.GRADE|| (i<rank-1?'epic':'rare');
    let gear;
    for(let attempt=0;attempt<picks;attempt++){
      gear=rollFieldGear(st,gearSeed,{slot,quality,family:families?.[i]});
      if(gear.aff.some(a=>a.k==='ls'))break;
    }
    assert(claimFieldGear(st,gear));
    assert(equipItem(st,gear.id));
  }
  for(let i=0;i<total;i++)assert(upgradeItem(st,r.inventory[i%pieces].id));
  const gear=gearStats(st),growth=growthHero(st);
  const hero={role:'hero',modelScale:.78,x:0,z:0,angle:Math.PI,phase:0,weapon:r.weapon,gender:'male',items:[],...growth,...gear,
    attackBonus:r.attackBonus+gear.attackBonus+pilgrimBuild('male').attack,
    hp:r.maxHp,maxHp:r.maxHp,fruit:{},blooms:[],cycle:0,skillTier:1,aspect:'origin',modifications:[],
    incomingDamageMultiplier:1};
  assert.equal(gear.forgeLevels,total);
  return {hero,cost:999999-r.gold,clearedChurches:r.clearedChurches};
}
export function fight(rank,seed,total,options={}){
  const originalRandom=Math.random;
  Math.random=rng(seed);
  try{return simulate(rank,seed,total,options)}
  finally{Math.random=originalRandom}
}
function simulate(rank,seed,total,{weapon,kind=env.KIND||'boss',id=5,roomSeed=seed,carry,plan}){
  const {hero,cost,clearedChurches}=createLoadout(rank,seed,total,weapon,plan);
  if(plan?.weave)hero.weave=plan.weave;
  plan?.adorn?.(hero);
  const climb=plan?.climb,foes=climb&&ladderFoes(climb);
  if(foes){kind=foes.kind;Object.assign(hero,ladderStats(climb,hero));if(carry?.share){carry.hp=Math.max(1,Math.round(hero.maxHp*carry.share));carry.mana=Math.round(maxMana(hero)*carry.manaShare)}}
  // Rebuild the same gear, but carry only resources that persist between rooms.
  if(carry?.hp!=null){
    assert(carry.hp>0&&carry.hp<=hero.maxHp);
    hero.hp=carry.hp;
    hero.mana=carry.mana;
    hero.summonHost=carry.summonHost;
  }
  if(roomSeed!==seed)Math.random=rng(roomSeed);
  const reactionRoll=rng(roomSeed+200003);let canReact=true;
  const church=foes?.church||plan?.church||env.AREA||CHURCH_IDS[rank]||'inner';
  const wrath=rank>=3;
  const layoutSeed=Math.imul(roomSeed,7331)>>>0;
  const room=env.ARENA?{kind,id,layoutSeed,spawn:{x:0,z:0},canWalk:(x,z)=>Math.abs(x)<14&&Math.abs(z)<10}:foes?makeWorld({kind,church,id:foes.rung,layoutSeed:foes.layoutSeed,neighbors:[],ladder:foes}):makeWorld({kind,id,layoutSeed,layoutEdition:2,church,wrath});
  Object.assign(hero,room.spawn);
  let win=false,damage=0,hurt=0,hits=0,wounds=0,kills=0,dashes=0,skills=0;
  const sim=createFight({hero,room,controls:plan?.controls,church,rank:foes?.rank??rank,training:!!foes,clearedChurches,wrath:!foes&&wrath,kind,difficulty:'normal',onWin(){win=true},onCue(c){if(c.self&&c.kind==='skill')skills++;if(c.self&&c.kind==='dash')dashes++},onHit(h){if(h.who==='hero'){hurt+=h.damage;wounds++}else{damage+=h.damage;hits++}},onKill(){kills++}});
  const ranged=['bow','scales'].includes(hero.weapon),reach=ranged?6.2:hero.weapon==='greatsword'?2.3:1.95;
  const pilot=plan?.pilot?.(sim,hero);
  const timestep=1/60;
  for(let i=0;i<60*+(env.LIMIT||210)&&hero.hp>0&&!win;i++){
    if(i%30===0)canReact=reactionRoll()<Number(env.DODGE??.70);
    if(i%6===0){
      pilot?.observe?.();
      const foes=sim.actors.filter(e=>e!==hero&&e.hp>0&&!e.ally&&!e.summonId).sort((a,b)=>gap(a,hero)-gap(b,hero));
      const t=foes[0];
      if(!t)sim.move(0,0);
      else{
        const distance=gap(t,hero);
        const dx=t.x-hero.x,dz=t.z-hero.z;
        const threat=foes.find(e=>e.windLeft>0&&e.windLeft<.18&&gap(e,hero)<(e.boss?5:3.8));
        const shot=sim.fx.find(v=>v.shot&&v.side==='enemy'&&gap(v,hero)<1.85&&
                  (v.x-hero.x)*Math.sin(v.angle)+(v.z-hero.z)*Math.cos(v.angle)<0);
        const dash=!env.NO_DASH&&!plan?.noDash&&!hero.dash&&!hero.hit&&(pilot?.dash?.(distance)||canReact&&!pilot?.guard?.()&&(threat||shot));
        if(dash){
          sim.move(dx,dz);
          sim.mobilityDown();
          sim.mobilityUp();
        } else if(distance>reach){
          const blocked=Array.from({length:8},(_,j)=>(j+1)/9).some(f=>!room.canWalk(hero.x+dx*f,hero.z+dz*f,.41));
          const via=blocked&&room.findPath?.(hero.x,hero.z,t.x,t.z).find(v=>gap(v,hero)>.75);
          if(via)sim.move(via.x-hero.x,via.z-hero.z);
          else sim.move(dx,dz);
        }else if(plan?.kite&&ranged&&distance<3.8&&distance>.1&&
                room.canWalk(hero.x-dx/distance,hero.z-dz/distance,.41))sim.move(-dx,-dz);
        else sim.move(0,0);
        if(distance<(ranged?9:3.8)&&!hero.dash){
          const cast=pilot?.cast?pilot.cast():!env.NO_SKILL&&i%12===0&&(sim.useSkill(0)||sim.useSkill(1)||hero.weapon==='scales'&&sim.useSkill(2));
          if(!cast&&!(sim.queuedControls&1)){sim.attackDown();sim.attackUp()}
        }
        if(env.TRACE&&i%60===0)console.log(i/60,hero.hp,hero.x.toFixed(1),hero.z.toFixed(1),t.role,t.hp,distance.toFixed(2),foes.length,kills,dashes,skills,hits);
      }
    }
    sim.update(timestep);
    pilot?.frame?.();
  }
  if(carry){
    carry.hp=hero.hp;
    carry.mana=hero.mana;
    if(hero.weapon==='wand')carry.summonHost=sim.summonHost();
  }
  return {...pilot?.summary(),rank,seed,total,cost,win:+win,time:+sim.elapsed.toFixed(2),max:hero.maxHp,hp:hero.hp,life:Math.round(100*(hero.hp/hero.maxHp)),hurt,wounds,kills,hits,damage,dashes,skills};
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
  const avg=(rs,k)=>rs.length?(rs.reduce((a,r)=>a+r[k],0)/rs.length).toFixed(1):'-';
  const rows=[];
  const wonEveryFight=[new Set(),new Set()];
  for(const rank of (env.RANKS||'3,4,5,6').split(',').map(Number)){
    for(const total of new Set([0,forge[rank]])){
      const records=Array.from({length:Number(env.N||8)},(_,j)=>fight(rank,+(env.SEED||101)+j,total));
      if(env.DETAIL)console.table(records);
      const wins=records.filter(r=>r.win);
      const group=wonEveryFight[Number(total>0)];
      if(!rows.some(row=>!!row.total===!!total))for(const r of wins)group.add(r.seed);
      else for(const r of records)if(!r.win)group.delete(r.seed);
      const row={rank,total,tmo:records.filter(r=>!r.win&&r.hp>0).length,cost:avg(records,'cost'),wins:wins.length+'/'+records.length,sec:avg(wins,'time'),max:avg(records,'max'),hp:avg(wins,'hp'),remainPct:avg(records,'life'),hurt:avg(records,'hurt'),wounds:avg(records,'wounds'),kills:avg(records,'kills'),hits:avg(records,'hits'),skills:avg(records,'skills'),dashes:avg(records,'dashes')};
      rows.push(row);
      if(env.STREAM)console.log(row);
    }
  }
  if(env.JSON)console.log(JSON.stringify(rows));
  else {
    console.table(rows);
    console.log('Seeds winning every independent fight (base / forged):',...wonEveryFight.map(group=>group.size));
  }
}
