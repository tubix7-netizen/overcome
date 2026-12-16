// Presentation only. Combat owns facing, collision, hit clocks and release.
// Retain the last visible approach to handle interruptions and back-to-back
// boss tells without mutating the attack currently being evaluated.
const sat=n=>Math.max(0,Math.min(1,n||0));
const ease=t=>{const s=sat(t);return s*s*(3-2*s)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const timing=.26;
// Strike flash and squash decay are emitted by the simulation on two
// different clocks. Use them directly, so a hit stop holds every joint.
const flashSeconds=.17,squashDecay=3.3;
// Follow the same displacement at 30, 60 and 120 Hz even across a stop
// frame. Capped linear damping changes apparent weight on slower phones.
const chase=(rate,dt)=>1-Math.exp(-rate*dt);
const stoneRoles=new Set(['warden','balak','eighth_king','ten_kings','dragon']);
const rangedKinds=new Set(['bolt','beam','fan','circle']);
const invokeKinds=new Set(['rain','summon','shatter','guard','ripple','refuge']);
const form=a=>a.visualRole||a.role;
const heavy=a=>stoneRoles.has(form(a));
const swing=a=>sat(Math.max((a.swingTime||0)/timing,a.attack||0));

export function stepEnemyPose(a,dt){
  if(!(dt>0)||a.hp<=0)return;
  const p=a.bodyPose??={x:a.x,z:a.z,heading:a.angle,phase:a.phase||0,pace:0,move:0,rush:0,wind:0,stun:0};
  // A blocked enemy does not march in place. Retreats traverse the same
  // contact curve backwards. Exclude blink distance and smooth the stop.
  const dx=a.x-p.x,dz=a.z-p.z;
  const advance=(dx*Math.sin(a.angle)+dz*Math.cos(a.angle))/(a.modelScale||1);
  const rush=!!(a.rushTime>0||a.dash);
  const walking=(a.move||rush)&&Math.abs(advance)<Math.max(.7,dt*18);
  const stride=form(a)==='shade'?1.61:heavy(a)?1.55:1.94;
  const speed=walking?Math.abs(advance)/dt:0;
  const pace=sat(speed/1.85);
  // Carry signed forward speed separately from the foot cycle. This lets
  // a retreat lean away from the hero and a rush start at the shoulders.
  const target=Math.sign(advance)*pace;
  p.pace+=(target-p.pace)*chase(22,dt);
  p.move+=(pace-p.move)*chase(pace>p.move?25:14,dt);
  if(p.move<.002)p.move=0;
  const cycle=Math.min(rush?3.65:2.68,speed/(stride*Math.max(.55,pace)));
  p.phase=(p.phase+1+Math.sign(advance)*dt*cycle)%1;
  p.x=a.x;p.z=a.z;
  p.rush+=((rush?1:0)-p.rush)*chase(20,dt);
  p.stun+=((a.stunned?1:0)-p.stun)*chase(16,dt);
  const held=sat(a.windup);
  if(held&&swing(a))p.overlap=held;
  if(!a.windLeft&&!swing(a))p.overlap=0;
  if(held||swing(a)||a.windLeft>0){p.wind=held;p.interrupted=0}
  else if(p.wind>0){
    p.interrupted||=p.wind;
    p.wind=Math.max(0,p.wind-dt*6.7);
  }
  // The next beat may retarget on the release frame of the preceding one.
  // Let the shoulders return before committing to that new bearing.
  const turnBeat=a.cast?.beat?.kind==='turningBlade'?a.cast.beat:null;
  const locked=turnBeat&&a.cast.motion;
  // A rotating lane begins at the edge of the indicated fan. Aim there
  // during the tell, then track the actual damaging slice all the way out.
  const edge=turnBeat&&!locked?-.5*turnBeat.turnArc*ease(held/.73):0;
  const tail=ease((swing(a)-.37)/.63);
  const heading=a.angle+edge+(a.boss&&!locked&&a.releasedBeat!=='turningBlade'&&Number.isFinite(a.releasedAim)?
    wrap(a.releasedAim-a.angle)*tail:0);
  const error=wrap(heading-p.heading);
  const turn=locked||held>.73||rush?1:chase(a.boss?18:28,dt);
  p.heading+=error*turn;
}

const quiet={weight:0,side:0,depth:0,rattle:0,compression:0,neckSide:0,neckDepth:0,twist:0,sink:0};
export function impactPose(a){
  if(a.role==='hero'||a.ally||a.peaceful)return quiet;
  const hit=sat(Math.max((a.hitTime||0)/flashSeconds,a.hit||0));
  const squash=sat(a.squash),recoil=sat(a.recoil);
  if(!hit&&!squash&&!recoil)return quiet;
  const direction=(a.hitAngle??a.recoilAngle??(a.angle||0)+Math.PI)-(a.angle||0);
  const weight=sat(a.hitWeight??a.squashWeight??.68);
  const age=1-hit,mass=heavy(a)||a.boss;
  // A burn tick starts at .45 instead of 1. Estimate the original squash
  // throughout the flash, so that a tick never swells into a full hit.
  const initialSquash=squash>0?squash+age*flashSeconds*squashDecay:0;
  const direct=hit&&a.squash!=null?ease((initialSquash-.46)/.44):1;
  const planted=a.cast||a.windup>.1||a.opponent?.strike>.15||swing(a)>.15;
  const form=a.hitForm;
  const arrow=form==='pierce',through=arrow&&a.hitThrough;
  const chop=form==='cleave',cut=form==='slash'||form==='counter';
  const frost=form==='frost',shock=form==='shock',blast=form==='fire'||form==='spirit';
  // Charged blows and finishers should still read against high-health
  // targets, even when the normal and heavy damage weights both cap out.
  const load=a.reducedMotion||!direct?0:a.hitHeavy?1:chop?.62:a.hitCritical?.44:0;
  const force=Math.min(1,.42+.58*weight+.17*load)*(planted?.66:1)*(a.boss?.64:mass?.79:1)*
    (1-ease(a.fall))*(a.reducedMotion?.40:1)*(.27+.73*direct);
  // A shaft kicks the shoulder immediately. A broad impact builds through
  // the chest instead, particularly on stone bodies. The hit clock pauses
  // during impact freeze, so there is no wall-time animation to catch up.
  const apex=(mass?.36:.17)*(arrow?.72:chop||blast?1.33:1);
  const snap=sat(.18+(mass?.30:.56)*weight+(arrow?.14:0)+load*.15);
  // Let the body absorb a heavy blow for a frame or two before release.
  // Keep the original deadline so two strikes never accumulate offsets.
  const held=apex+.17*load;
  const drive=ease(age/apex),returning=ease((age-held)/(1-held));
  // On pass-through, the exit tugs the far shoulder as the entry relaxes.
  // This is one continuous response, never a second attack or displacement.
  const detail=!a.reducedMotion&&direct&&hit;
  const exit=detail&&through?ease((age-.17)/.30)*(1-ease((age-.47)/.53)):0;
  const jolt=detail&&shock?Math.sin(age*Math.PI*4)*hit:0;
  const profile=through?.96:arrow?.79:frost?.60:1;
  const driveWeight=hit?(snap+(1-snap)*drive)*(1-returning):0;
  const peak=sat(driveWeight*profile+.28*exit+.15*jolt+(a.hitCritical?.12:0)*driveWeight);
  const lift=Math.max(peak,recoil*.64)*force;
  // Reverse only after the impact has travelled through the body. Keep
  // the counter-sway small on heavy foes and skip it in reduced motion.
  const check=mass?.49:.64;
  const settle=a.reducedMotion||frost?0:Math.sin(Math.PI*sat((check-squash)/check))*squash*ease((age-.4)/.58);
  const recoilDistance=lift-(mass?.32:.67)*settle*force;
  const x=Math.sin(direction),z=Math.cos(direction);
  const stretch=drive*(1-returning);
  // The neck initially resists the torso, follows it through, then settles.
  // Opposite swings pull different shoulders even on a head-on hit. Keep
  // that secondary articulation small when the enemy is signalling a move.
  const follow=detail&&form&&!frost?ease(age/(apex+.24))*(1-ease((age-apex-.24)/(.76-apex))):0;
  const secondary=detail&&form&&!frost?force*direct*(planted?.47:1)*(a.anchor?.84:1):0;
  const neck=recoilDistance+secondary*(.91*follow-.79*peak+.18*exit+.23*jolt);
  const edge=cut||chop?Math.sign(a.hitDirection||0)*(chop?.14:.24):0;
  // A cut carries the struck shoulder across the attacker's line. The
  // normal is local to the target, so a turning foe keeps the same shove.
  const across=edge*secondary*peak;
  const side=x*recoilDistance+z*across,depth=z*recoilDistance-x*across;
  const twist=secondary*(edge*(peak-.58*follow)-x*(.19*exit+.07*follow));
  // Let the knees take the load just after the initial compression.
  const sink=secondary*load*(.022*peak+.106*follow);
  const flatten=arrow?.36:frost?.40:chop?1.16:1;
  return {weight:lift,side,depth,twist,sink,neckSide:x*neck,neckDepth:z*neck,
    rattle:((mass?.30:.48)*peak-.28*stretch-.72*settle)*force,
    compression:((.69+.56*weight)*Math.max(0,1-age/(mass?.55:.38))**2-
      (mass?.21:.38)*stretch+.19*settle)*force*flatten-(blast?.27*follow*secondary:0)};
}

export function enemyGesture(a){
  const p=a.bodyPose,wind=sat(p?.wind??a.windup),remaining=swing(a);
  const spinning=a.cast?.motion&&a.cast.beat?.kind==='turningBlade';
  const kind=remaining&&a.releasedBeat?a.releasedBeat:a.cast?.beat?.kind||a.pattern||'swing';
  const combo=remaining?a.releasedCombo||a.combo:a.combo;
  const side=combo===2?-1:1;
  const big=heavy(a),invoke=invokeKinds.has(kind),shot=rangedKinds.has(kind);
  const rush=p?.rush??sat(a.dash);
  const knockedOut=a.hp<=0||a.fall>0;
  const hold=1-ease((a.fall||0)*1.6);
  const strength=(a.reducedMotion?.70:1)*hold*(1-.65*(p?.stun||0));
  const charging=kind==='rush';
  const preparation=charging?.115:big?.17:invoke?.145:shot?.088:.119;
  const seconds=(1-(p?.interrupted||wind))*Math.max(.3,a.windDuration||.7);
  // If a stun cancels the tell, the held pose can still be unwinding.
  // Never turn that leftover wind into a second, phantom strike.
  // Only the portion still gathered can relax. Returning from full
  // extension to a fresh wind-up in one frame would snap the wrists.
  const drive=remaining?1:ease(1-seconds/preparation);
  const overlap=Math.min(.46,p?.overlap||0);
  // Get into the tell early enough to hold its silhouette. Invocations
  // open upwards, while a rush sinks into the back leg before launch.
  const ready=charging?.56:invoke?.60:shot?.67:.63;
  const load=ease((wind-overlap)/Math.max(.25,ready-overlap));
  // The simulation holds the moving slice at .14 remaining for the
  // rotation. Start its follow-through only when the slice has passed.
  const age=spinning?0:kind==='turningBlade'&&remaining?
    timing*sat(1-remaining*timing/.14):(1-remaining)*timing;
  // Keep the exact contact pose across the windLeft -> swingTime boundary.
  // Push slightly beyond contact, and let the wrist trail the chest.
  const wrist=big?.09:shot?.056:.066;
  const recover=1-ease((age-.024)/(timing-.024));
  const trail=ease(age/wrist)*(1-ease((age-wrist)/(timing-wrist)))*strength;
  const strike=(spinning?1:remaining?recover:p?.interrupted?0:drive*load)*strength;
  const gather=load*(1-drive)*strength;
  const turn=side*((charging?-.19:invoke?-.34:shot?-.44:-.76)*gather+
    (invoke?.23:shot?.16:.29)*strike+(shot?.07:charging?.12:.42)*trail);
  const sag=Math.max(p?.stun||0,knockedOut?ease(a.fall):0);
  const power=Math.max(gather+strike,.85*rush);
  const dip=(charging?.145:invoke?-.026:shot?.047:big?.13:.095)*gather+
    (invoke?.034:big?.094:.047)*strike+.10*sag;
  const lean=(p?.pace||0)*(1-power)*(1-sag)*strength;
  const reach=((shot?.066:invoke?.108:big?.25:.228)*strike-(charging?.164:shot?.076:.121)*gather-
    (shot?.102:.047)*trail+.12*rush+.078*lean)*hold;
  return {gather,strike,trail,turn,side,kind,combo,big,invoke,shot,rush,power,dip,reach,sag,age,lean,
    preRelease:!remaining&&wind>0,progress:sat((wind-overlap)/(1-overlap))};
}

export function posedEnemy(actor){
  const state=actor.bodyPose,decay=1-ease((actor.fall||0)*1.5);
  const pose=enemyGesture(actor);
  const a={...actor,opponent:pose,move:(state?.move??sat(actor.move))*decay,
    dash:pose.rush*decay,windup:pose.gather,phase:state?.phase??actor.phase,
    angle:state?.heading??actor.angle??0};
  a.reaction=impactPose(a);
  return a;
}
