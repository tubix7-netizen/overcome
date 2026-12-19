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

export function stepEnemyPose(a,dt,time=Infinity){
  if(!(dt>0)||a.hp<=0)return;
  const p=a.bodyPose??={x:a.x,z:a.z,heading:a.angle,phase:a.phase||0,pace:0,move:0,rush:0,wind:0,stun:0};
  // A blocked enemy does not march in place. Retreats traverse the same
  // contact curve backwards. Exclude blink distance and smooth the stop.
  const dx=a.x-p.x,dz=a.z-p.z;
  const advance=(dx*Math.sin(a.angle)+dz*Math.cos(a.angle))/(a.modelScale||1);
  const rush=!!(a.rushTime>0||a.dash);
  const walking=(a.move||rush)&&Math.abs(advance)<Math.max(.7,dt*18);
  const stride=form(a)==='shade'?1.61:heavy(a)?1.55:1.94;
  // An impulse can send a pursuing enemy backwards. Don't turn that
  // displacement into a reverse run cycle while the feet take the weight.
  const planted=a.hitDirect&&!a.reducedMotion&&!a.boss&&!a.cast&&!rush?ease(((a.squash||0)-.34)/.43):0;
  const speed=walking?Math.abs(advance)*(1-planted)/dt:0;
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
  // A broken guard is readable even after the contact particles fade.
  // Share the combat deadline and ease out before the next warning.
  if(a.boss){
    const left=Math.min(a.poiseBreakUntil||0,a.exposedUntil||0)-time;
    const leaning=left>0&&!a.cast&&!a.windLeft;
    const previous=p.buckle||0;
    p.buckle=leaning?Math.min(ease(left/.23),previous+(1-previous)*chase(12,dt)):0;
  }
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

const quiet={weight:0,side:0,depth:0,rattle:0,compression:0,neckSide:0,neckDepth:0,twist:0,sink:0,shoulder:0,brace:0,drag:0,catch:0,tilt:0};
export function impactPose(a){
  if(a.role==='hero'||a.ally||a.peaceful)return quiet;
  // The combat clocks stop on death. Finish the same hit on the fall
  // clock instead of holding a crushed body through the entire collapse.
  const falling=sat(a.fall)*(a.pitFall?.37:.27);
  const hit=sat((a.hit??(a.hitTime||0)/flashSeconds)-falling/flashSeconds);
  const squash=sat(a.squash-falling*squashDecay),recoil=sat(a.recoil);
  if(!hit&&!squash&&!recoil)return quiet;
  const direction=(a.hitAngle??a.recoilAngle??(a.angle||0)+Math.PI)-(a.angle||0);
  const weight=sat(a.hitWeight??a.squashWeight??.68);
  const age=1-hit,mass=heavy(a)||a.boss;
  // A burn tick starts at .45 instead of 1. Estimate the original squash
  // throughout the flash, so that a tick never swells into a full hit.
  const initialSquash=squash>0?squash+age*flashSeconds*squashDecay:0;
  const direct=a.hitDirect==null?(hit&&a.squash!=null?ease((initialSquash-.46)/.44):1):+a.hitDirect;
  // Ease back into an active attack instead of losing the recoil on
  // the exact frame a wind-up crosses a threshold.
  const planted=a.cast?1:ease(Math.max((a.windup||0)*4,(a.opponent?.strike||0)*3,swing(a)*3,sat(a.dash)));
  const form=a.hitForm;
  const arrow=form==='pierce',through=arrow&&a.hitThrough;
  const chop=form==='cleave',cut=form==='slash'||form==='counter';
  const frost=form==='frost',shock=form==='shock',blast=form==='fire'||form==='spirit'||form==='force'||form==='light';
  // The boss only folds on the blow that actually breaks its stance.
  // A signature cast still carries its telegraph across the impact.
  const free=!!form&&direct&&!a.reducedMotion&&!a.cast&&!a.affixCast&&!a.rushTime;
  const broken=free&&a.hitBreak,lethal=free&&a.hp<=0&&!a.pitFall;
  const load=a.reducedMotion||!direct?0:a.hitHeavy||broken||lethal?1:chop?.62:a.hitCritical?.44:0;
  const give=free?(1-planted)*(a.anchor?.62:broken?1.42:mass?.74:1):0;
  const force=Math.min(1,.59+.45*weight+.12*load)*(1-.35*planted)*(a.boss?.61:mass?.79:1)*
    (1-ease(a.fall))*(a.reducedMotion?.29:1)*(.14+.86*direct);
  // A shaft kicks the shoulder immediately. A broad impact builds through
  // the chest instead, particularly on stone bodies. The hit clock pauses
  // during impact freeze, so there is no wall-time animation to catch up.
  const apex=(mass?.36:.17)*(arrow?.72:chop||blast?1.33:1);
  // Contact has to read on the very first held frame, even when a small
  // enemy takes several light hits before the next wind-up.
  const snap=sat((mass?.44:.58)+.31*weight+(arrow?.12:0)+load*.11+give*.13);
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
  const settle=a.reducedMotion||frost||lethal?0:Math.sin(Math.PI*sat((check-squash)/check))*squash*ease((age-.4)/.58);
  // Most of the spray has passed when the upper body decelerates. The
  // existing compression clock continues after the short contact flash.
  // Load the spine, then the knees, and come back over the supporting foot.
  // These curves are sampled, never accumulated, even on a multi-hit skill.
  const ageBody=1-squash;
  const transfer=squash&&direct&&form&&!a.reducedMotion?
    force*direct*(1-.78*planted)*(a.anchor?.78:1)*(mass?.72:1):0;
  const lag=transfer*ease(ageBody/(mass?.34:.26))*(1-ease((ageBody-.38)/.52));
  const catchWeight=transfer*ease((ageBody-.19)/.29)*(1-ease((ageBody-.49)/.51))*(frost?.44:arrow?.66:1);
  const carry=lag*(arrow?.46:frost?.24:chop?.82:.66);
  // Follow through beyond the point of contact. A light target recoils
  // past neutral on the return; an arrow releases early, a heavy blow
  // keeps the upper body folded until the knees have absorbed its weight.
  // A finish carries the same direction straight into the fall instead.
  const shove=lift+carry*(1-peak);
  const driveGain=give*(frost?.22:.48+.17*load+(lethal?.12:0));
  const release=.56+(arrow?-.09:mass?.07:0)+load*.07;
  const rebound=give&&!frost&&!lethal?
    ease((ageBody-release)/.18)*(1-ease((ageBody-release-.18)/(.82-release))):0;
  const recovery=rebound*force*give*(mass?.12:.25);
  const recoilDistance=shove*(1+driveGain)-(mass?.16:.22)*settle*force-recovery;
  const x=Math.sin(direction),z=Math.cos(direction);
  const stretch=drive*(1-returning);
  // The neck initially resists the torso, follows it through, then settles.
  // Opposite swings pull different shoulders even on a head-on hit. Keep
  // that secondary articulation small when the enemy is signalling a move.
  const follow=detail&&form&&!frost?ease(age/(apex+.24))*(1-ease((age-apex-.24)/(.76-apex))):0;
  const secondary=detail&&form&&!frost?force*direct*(1-.53*planted)*(a.anchor?.84:1):0;
  const neck=recoilDistance+secondary*(.91*follow-.79*peak+.18*exit+.23*jolt+
    driveGain*(.36*follow-.67*peak))+.24*carry-.16*catchWeight;
  const edge=cut||chop?Math.sign(a.hitDirection||0)*(chop?.17:.34):0;
  // A cut carries the struck shoulder across the attacker's line. The
  // normal is local to the target, so a turning foe keeps the same shove.
  const across=edge*((secondary*peak+carry*(1.34-.74*peak))*(1+driveGain)-recovery);
  const side=x*recoilDistance+z*across,depth=z*recoilDistance-x*across;
  // Off-centre contacts fold the near shoulder. A through-shot then
  // takes the far shoulder with it while the torso is still travelling.
  const contact=Math.max(-1,Math.min(1,a.hitSide||0));
  const shoulder=secondary*contact*(peak-.43*follow-.78*exit)-
    contact*(cut?.48*lag:through?.23*lag:0);
  // Center hits fold both shoulders, while a flank hit folds one arm and
  // lets the far hand trail. A sharp arrow snaps earlier than a heavy blow.
  const brace=secondary*(arrow?1.18:.83)*peak*(1-.76*Math.abs(contact));
  const drag=lag*(frost?.28:arrow?.72:1);
  const tilt=(edge*.82+.24*contact)*z*drag;
  const twist=secondary*(edge*(peak-.58*follow)-x*(.19*exit+.07*follow))-
    shoulder*z*(arrow?.32:.18)+tilt*(1+.38*give)+edge*recovery;
  // Knees catch a falling blade. Explosions unweight the body as the
  // first compression releases. Keep the feet on their usual targets.
  const sink=secondary*((arrow?.009:.032)*peak+load*(.016*peak+.082*follow)-(blast?.108*follow:0))+
    catchWeight*((chop?.16:arrow?.047:frost?.044:.096)+give*(broken?.26:.063*load+.03));
  const flatten=arrow?.42:frost?.46:chop?1.15:1;
  const pinch=1-ease((age-.08)/(mass?.46:.32));
  return {weight:lift,side,depth,twist,sink,shoulder,brace,drag,catch:catchWeight,tilt,neckSide:x*neck,neckDepth:z*neck,
    rattle:((mass?.30:.48)*peak-.28*stretch-.72*settle)*force,
    compression:((.78+.44*weight+.23*give)*pinch-
      (mass?.21:.38)*stretch*(1-pinch)+.19*settle)*force*flatten-(blast?.27*follow*secondary:0)};
}

export const bodyCompression=a=>(a.reaction?.compression||0)*(a.boss?.048:.093);
export const lanternShift=.265;
export const lanternLift=h=>h.weight*.065-h.sink-.05*(h.compression||0);

// World-space shift of the chest socket used by attached hit marks.
// Only the rig moves here. No change to the target or its collision hull.
export function impactOffset(actor){
  if(!actor.reaction&&!actor.hit&&!actor.hitTime&&!actor.squash&&!actor.recoil&&!actor.bodyPose?.buckle)return {x:0,y:0,z:0};
  const a=actor.reaction?actor:posedEnemy(actor),h=a.reaction;
  const buckle=a.opponent?.buckle||0;
  if(h===quiet&&!buckle)return {x:0,y:0,z:0};
  const role=form(a),amount=bodyCompression(a);
  const scale=a.modelScale||1,span=(1+amount*.39)*scale;
  const c=Math.cos(a.angle||0),s=Math.sin(a.angle||0);
  let x,z,y,height;
  if(role==='shade'){
    x=h.side*.174+h.neckSide*.096+h.twist*.103;
    z=h.depth*.223+h.neckDepth*.088;height=.60;
    y=-(.046*h.weight+.76*h.sink)*.88+.038*h.drag-.052*h.catch-h.depth*(.066+.041*h.depth)-.079*buckle;
  }else if(role==='wisp'){
    x=h.side*lanternShift;z=h.depth*lanternShift;height=a.role==='wisp'?.43:.60;
    y=lanternLift(h)-.14*buckle;
  }else if(role==='warden'){
    x=h.side*.277+.050*h.twist+.116*h.depth*(h.twist-.21*h.side);
    z=h.depth*.283+.065*h.catch+.13*buckle;height=1.02;
    y=-.07*h.weight-1.19*h.sink-.038*h.drag-.070*h.depth-.17*buckle;
  }else if(role==='congregation'){
    x=h.side*.28;z=h.depth*.28+.28*buckle;height=1.02;
    y=-.04*h.weight-.66*h.sink-.073*buckle;
  }else if(role==='dragon'){
    x=h.side*.127;z=h.depth*.129;height=1.30;
    y=-.086*h.weight-.53*h.sink-.31*buckle;
  }else if(role==='sin'||role==='serpent'){
    x=h.side*.245;z=h.depth*.245;height=1.28;
    y=-.12*h.weight-h.sink-.28*buckle;
  }else{
    // An arched torso describes a downward arc as well as a translation.
    // Approximate that drop in the same space as the broad chest socket.
    x=h.side*.292-.025*h.tilt+.055*h.twist+.018*h.shoulder+.124*h.depth*(h.twist-.22*h.side);
    z=h.depth*.264+.068*h.catch+.13*buckle;height=1.02;
    y=-.064*h.weight-1.12*h.sink+.026*h.drag-.044*h.catch-.18*buckle-
      .038*(h.side*h.side+h.depth*h.depth)-.064*h.depth;
  }
  return {x:(c*x+s*z)*span,y:(y*(1-amount)-height*amount)*scale,z:(c*z-s*x)*span};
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
  const buckle=a.reducedMotion||a.cast||a.windLeft?0:(p?.buckle||0)*hold;
  const sag=Math.max(buckle,p?.stun||0,knockedOut?ease(a.fall):0);
  const power=Math.max(gather+strike,.85*rush);
  const dip=(charging?.145:invoke?-.026:shot?.047:big?.13:.095)*gather+
    (invoke?.034:big?.094:.047)*strike+.10*sag;
  const lean=(p?.pace||0)*(1-power)*(1-sag)*strength;
  const reach=((shot?.066:invoke?.108:big?.25:.228)*strike-(charging?.164:shot?.076:.121)*gather-
    (shot?.102:.047)*trail+.12*rush+.078*lean)*hold;
  return {gather,strike,trail,turn,side,kind,combo,big,invoke,shot,rush,power,dip,reach,sag,buckle,age,lean,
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
