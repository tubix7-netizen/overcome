// Reuse the encounter's collision, terrain and boss phase rules. Follow-ups
// are equipment hits: they cannot crit, spend a skill buff or start a link.
const point=({x,z})=>({x,z});
const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const passive={gearEffect:true,slotPower:'weave'};
export function createFollowActions({hero,now,skillReady,enemies,shots,ring,flourish,blast,shoot,
    damageEnemy,protect,recoverMana,refundDash,nearestFoe,freeLine,drawToImpact,frost,gracePower,schedule}){
  let counter=null,stride=null;
  function play({move,slot},foe,finisher=false){
    const {id,color}=move,from=point(hero),power=gracePower();
    const target=finisher?foe:foe?.hp>0&&freeLine(from,foe)?foe:nearestFoe(null,14);
    const at=point(target||hero);
    const seal=(a,r,t)=>flourish('summonSeal',a,r,color,t);
    const broken=e=>e.stagger>.4||e.poiseBreakUntil>now();
    const expose=(e,seconds)=>{
      if(e.hp>0)e.exposedUntil=Math.max(e.exposedUntil||0,now()+seconds);
    };
    const pulse=(a,r,scale,form,options={})=>{
      const element=form==='shock'||form==='fire'?form:null;
      blast(a,r,power*scale,color,form==='wind' ? .68 : .09,element,false,options.hitGroup,
        {...passive,impactForm:form,terrainLineOfSight:true,...options});
    };
    const single=(e,scale,form,poiseBonus=0)=>{
      if(!e||e.hp<=0||e.ward||!freeLine(at,e))return false;
      damageEnemy(e,power*scale,facing(from,e),.06,false,'skill',false,
        {...passive,impactForm:form,color,poiseBonus});
      return true;
    };
    function arrow(origin,e,scale,ice=false){
      if(!e||e.hp<=0||!freeLine(origin,e))return;
      const shock=ice&&e.chill>0;
      const shot=shoot(origin,facing(origin,e),'hero',21,power*scale,18,color,'arrow',.24,1);
      Object.assign(shot,{skill:true,gearEffect:true,fragment:true,split:true,chillOnHit:ice&&!shock?1:0,
        maneuver:{...passive,element:shock?'shock':null,impactForm:shock?'shock':ice?'frost':'pierce'}});
    }
    function gather(a){
      for(const e of enemies)drawToImpact(e,a,4.2,10);
      ring(a,3.5,color,.45,'hero');
    }
    function guard(t){
      protect(t);
      seal(hero,1.5,t);
    }
    ring(from,1.25,color,.38,'hero');
    if(id==='basic'){
      recoverMana(5);
      skillReady[slot]=Math.max(now(),skillReady[slot]-1);
    }else if(id==='watchman'){
      guard(.8);
    }else if(id==='scout'){
      expose(foe,1.6);
      seal(at,1.05,.6);
    }else if(id==='cantor'){
      if(foe.chill>0)pulse(at,2.2,.38,'shock');
      frost(at,2.65,1);
    }else if(id==='warder'){
      pulse(at,1.85,broken(foe)?1.05:.48,'force',{poiseBonus:18});
    }else if(id==='kindler'){
      const ignited=foe.scorchedUntil>now();
      pulse(at,ignited?2.8:1.75,ignited ? .92 : .48,'fire');
    }else if(id==='wayfarer'){
      refundDash();
      pulse(from,3,.36,'wind');
    }else if(id==='cover'||id==='bastion'){
      const duration=id==='cover' ? .9 : 1;
      guard(duration);
      counter={until:now()+duration,run:a=>{
        if(id==='bastion')pulse(a,3.65,1.18,'counter',{poiseBonus:36});
        else for(let i=0;i<3;i++)schedule(.03+.14*i,()=>arrow(a,nearestFoe(null,14),.5));
      }};
    }else if(id==='wall'){
      frost(from,3.8,2);
      let count=0;
      for(let i=shots.length-1;i>=0&&count<5;i--){
        const p=shots[i];
        // Scripted projectiles must remain available for the boss's parry.
        if(p.side!=='enemy'||p.cast||p.lane||p.hinge||gap(from,p)>3.8||!freeLine(from,p))continue;
        shots.splice(i,1);count++;
        flourish('frost',p,.6,color,.28);
      }
      if(count)recoverMana(count*3);
    }else if(id==='altar'){
      seal(from,2.55,.8);
      schedule(.8,()=>{
        if(gap(from,hero)>2.55||!freeLine(from,hero))return;
        guard(1);
        pulse(from,3.1,1.05,'fire');
      });
    }else if(id==='hail'){
      const foes=enemies.filter(e=>e.hp>0&&gap(from,e)<14&&freeLine(from,e));
      foes.sort((a,b)=>gap(from,a)-gap(from,b));
      for(const e of foes.slice(0,3))arrow(from,e,.63,true);
      // A lone moving target gets a second aimed shot. Check chill and
      // line of sight again, after the first projectile has had time to land.
      if(foes.length===1)schedule(.42,()=>arrow(from,foes[0],.63,true));
    }else if(id==='pin'){
      ring(at,1.45,color,.55,'hero');
      flourish('starfall',at,1.45,color,.74,{strikeAt:.55});
      schedule(.55,()=>{
        if(target&&gap(at,target)<=1.45&&single(target,1.48,'pierce',26))expose(target,1.5);
      });
    }else if(id==='hunt'){
      const count=target?.scorchedUntil>now()?3:2;
      for(let i=0;i<count;i++)schedule(.05+.38*i,()=>{
        if(!target||target.hp<=0||!freeLine(from,target))return;
        // Check before the hit, or this pulse could ignite its own prerequisite.
        const follow=i===1&&target.scorchedUntil>now();
        pulse(point(target),1.5,i===2?1.05:.46,'fire',follow?{
          onContact:e=>{if(e===target)expose(e,1.1)}
        }:{});
      });
    }else if(id==='glacier'){
      gather(at);
      flourish('starfall',at,2.65,color,.74,{strikeAt:.55});
      schedule(.55,()=>pulse(at,2.65,.79,'shock',{poiseBonus:15,onContact:e=>{
        if(!e.boss&&!e.anchor&&!e.cast&&!e.rushTime)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+.6);
      }}));
    }else if(id==='thaw'){
      frost(at,3.2,2);
      ring(at,3.2,color,.7,'hero');
      schedule(.7,()=>{
        // Count at detonation, so keeping the pack together is what pays.
        let count=0;
        for(const e of enemies){
          if(e.hp>0&&gap(e,at)<=3.2&&freeLine(at,e)&&++count===3)break;
        }
        pulse(at,3.2,.72+.5*Math.max(0,count-1),'fire');
      });
    }else if(id==='kiln'){
      pulse(at,2.35,.46,'force',{poiseBonus:18});
      flourish('eruption',at,2.35,color,.68,{strikeAt:.43});
      schedule(.43,()=>{
        const weak=new Set(enemies.filter(broken));
        pulse(at,2.35,.51,'fire',{onContact:e=>{if(weak.has(e))single(e,.48,'fire')}});
      });
    }else{
      // Wayfarer pairs turn the next actual dash into a placement choice.
      refundDash();
      stride={until:now()+3,run:(start,end)=>{
        if(id==='shelter'){guard(1);recoverMana(8)}
        if(id==='crossfire'){
          const aim=target?.hp>0?target:nearestFoe(null,14);
          arrow(start,aim,.72);
          arrow(end,aim,.72);
        }
        if(id==='blizzard'){
          const drift=()=>{gather(start);frost(start,3.5,2)};
          drift();schedule(.74,drift);
        }
        if(id==='breach')pulse(end,2.7,.86,'force',{poiseBonus:24,onContact:e=>expose(e,1)});
        if(id==='trail'){
          const middle={x:(start.x+end.x)/2,z:(start.z+end.z)/2};
          const points=freeLine(start,end)?[start,middle,end]:[start,end];
          const burn=()=>{
            const hitGroup=new Set();
            for(const p of points)pulse(p,1.6,.63,'fire',{hitGroup});
          };
          burn();schedule(.57,burn);
        }
      }};
    }
  }
  function block(){
    if(!counter||counter.until<=now())return;
    const {run}=counter,at=point(hero);
    counter=null;
    schedule(.02,()=>run(at));
  }
  function dash(){
    if(!stride||stride.until<=now())return;
    const {run}=stride,start=point(hero);
    stride=null;
    schedule(.18,()=>run(start,point(hero)));
  }
  return {play,block,dash,clear(){stride=counter=null},
    get dashTime(){return Math.max(0,(stride?.until||0)-now())},
    get guardTime(){return Math.max(0,(counter?.until||0)-now())}};
}
