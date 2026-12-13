// Presentation only. Combat owns facing, collision, hit clocks and release.
// Retain the last visible approach to handle interruptions and back-to-back
// boss tells without mutating the attack currently being evaluated.
const sat=n=>Math.max(0,Math.min(1,n||0));
const ease=t=>{const s=sat(t);return s*s*(3-2*s)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const timing=.26;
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

const quiet={weight:0,side:0,depth:0,rattle:0,compression:0};
export function impactPose(a){
  if(a.role==='hero'||a.ally||a.peaceful)return quiet;
  const hit=sat(Math.max((a.hitTime||0)/.17,a.hit||0));
  const squash=sat(a.squash),recoil=sat(a.recoil);
  if(!hit&&!squash&&!recoil)return quiet;
  const direction=(a.hitAngle??a.recoilAngle??(a.angle||0)+Math.PI)-(a.angle||0);
  const weight=sat(a.hitWeight??a.squashWeight??.68);
  const planted=a.cast||a.windup>.1||swing(a)>.15;
  const force=(.42+.58*weight)*(planted?.73:1)*(a.boss?.68:heavy(a)?.81:1)*
    (1-ease(a.fall))*(a.reducedMotion?.44:1);
  // A short compression, a delayed recoil and a damped check back against
  // the incoming blow. The visual timer continues beyond the white flash.
  const age=1-hit,mass=heavy(a)||a.boss;
  const apex=mass?.28:.15;
  // The first held frame must already lean into the contact. Fast light
  // targets whip away sooner than planted bosses. Small elemental ticks
  // get a softer first frame to avoid repeated full-body judder.
  const direct=ease((squash-.46)/.45)*weight;
  const snap=.18+(mass?.38:.52)*direct;
  const peak=hit?(snap+(1-snap)*ease(age/apex))*(1-ease((age-apex)/(1-apex))):0;
  const check=mass?.49:.61;
  // A tick may start at low squash. Gate the rebound by elapsed time
  // so that it cannot pull a target toward a fresh hit.
  const settle=Math.sin(Math.PI*sat((check-squash)/check))*squash*ease((age-.3)/.58);
  const lift=Math.max(peak,recoil*.64)*force;
  const recoilDistance=lift-(mass?.38:.74)*settle*force;
  const echo=Math.sin(Math.PI*sat((age-apex)/(1-apex)));
  return {weight:lift,side:Math.sin(direction)*recoilDistance,depth:Math.cos(direction)*recoilDistance,
    rattle:(.41*peak-.16*echo-.94*settle)*force,
    compression:((1+.38*direct)*Math.max(0,1-age/.48)**2-.31*peak+.10*settle)*force};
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
  const preparation=big?.17:invoke?.145:shot?.088:.119;
  const seconds=(1-(p?.interrupted||wind))*Math.max(.3,a.windDuration||.7);
  // If a stun cancels the tell, the held pose can still be unwinding.
  // Never turn that leftover wind into a second, phantom strike.
  // Only the portion still gathered can relax. Returning from full
  // extension to a fresh wind-up in one frame would snap the wrists.
  const drive=remaining?1:ease(1-seconds/preparation);
  const overlap=Math.min(.46,p?.overlap||0);
  const load=ease((wind-overlap)/(.71-overlap));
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
  const turn=side*((invoke?-.26:shot?-.36:-.63)*gather+
    (invoke?.23:shot?.16:.29)*strike+(shot?.07:.42)*trail);
  const sag=Math.max(p?.stun||0,knockedOut?ease(a.fall):0);
  const power=Math.max(gather+strike,.85*rush);
  const dip=(big?.11:.071)*gather+(invoke?.034:big?.094:.047)*strike+.10*sag;
  const lean=(p?.pace||0)*(1-power)*(1-sag)*strength;
  const reach=((shot?.066:invoke?.108:big?.25:.228)*strike-.096*gather-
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
