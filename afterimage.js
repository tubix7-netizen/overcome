// Afterimages: frozen copies of a fighter's pose, lit only by a fading rim.
// The hero leaves them while dashing, casting and releasing a charged strike;
// a rushing boss leaves a red wake that also reads as its path.
const ghosts = [];
const enemyNext = new WeakMap();
const LIMIT = 16;
const tints = {sword:'#ffd27a', greatsword:'#ff8a4c', bow:'#8ff0e6', scales:'#b99cff', wand:'#8de9ab'};
let last = null, heroNext = 0, heroLast = null;

function keep(actor, time, tint, life, alpha) {
  const pose = {...actor};
  ghosts.push({pose, born:time, life, tint, alpha});
  if (ghosts.length > LIMIT) ghosts.shift();
}

// A skill can leave a lingering copy of the hero, such as a decoy.
export function holdGhost(pose, time, tint, life, alpha) {
  ghosts.push({pose:{...pose}, born:time, life, tint, alpha, skill:true});
  if (ghosts.length > LIMIT) ghosts.shift();
}

export function resetAfterimages() { ghosts.length = 0; last = null; heroNext = 0; heroLast = null; }

export function stepAfterimages(time, hero, actors = []) {
  if (last === null || time < last - 1e-6 || time - last > 2) { ghosts.length = 0; heroNext = 0; heroLast = null; }
  last = time;
  for (let i = ghosts.length - 1; i >= 0; i--) if (time - ghosts[i].born > ghosts[i].life) ghosts.splice(i, 1);
  // Keep tactical doubles visible under reduced motion. Remove ambient
  // afterimages immediately, including copies that were already fading.
  if(hero?.reducedMotion){
    for(let i=ghosts.length-1;i>=0;i--)if(!ghosts[i].skill)ghosts.splice(i,1);
    heroNext=0;heroLast=null;
    return;
  }
  if (hero && hero.hp > 0) {
    const acting = hero.attackStage === 'gather' || hero.attackStage === 'strike' || hero.attackStage === 'recover';
    const dashing = hero.dash > 0;
    const skill = acting && hero.skillPose > 0;
    const heavy = acting && hero.attackStage !== 'gather' && (hero.strikeCharge >= 2 || hero.strikeDash);
    const windRun=hero.utility?.kind==='bow'&&hero.utility.until>time&&hero.move>.48&&!hero.reducedMotion;
    // A pose that has barely changed would only stack light on the same spot.
    const moved = !heroLast || Math.hypot(hero.x - heroLast.x, hero.z - heroLast.z) > .22 ||
      Math.abs(Math.atan2(Math.sin(hero.angle - heroLast.angle), Math.cos(hero.angle - heroLast.angle))) > .6;
    if ((dashing || skill || heavy || windRun) && time >= heroNext && moved) {
      const tint = dashing && hero.mounted ? '#ffe4b4' : skill && hero.weapon === 'sword' && hero.skillPose === 2 ? '#cfe6ff' : tints[hero.weapon] || tints.sword;
      const windOnly=windRun&&!dashing&&!skill&&!heavy;
      keep(hero, time, tint, windOnly?.22:dashing?.235:.30, (windOnly?.23:dashing?.43:.41)*(hero.mounted?.6:1));
      heroNext = time + (windOnly?.095:dashing?.050:.06);
      heroLast = {x:hero.x, z:hero.z, angle:hero.angle || 0};
    }
  }
  for (const e of actors) {
    if (!e.boss || !(e.hp > 0) || !(e.rushTime > 0)) continue;
    if (time < (enemyNext.get(e) || 0)) continue;
    enemyNext.set(e, time + .05);
    keep(e, time, '#ff6a5a', .34, .4);
  }
}

export function drawAfterimages(g, drawModel) {
  if (last === null) return;
  for (const ghost of ghosts) {
    const age = last - ghost.born, f = age/ghost.life;
    // A fresh copy sits inside the fighter, so it fades in as the body moves on.
    const appear = Math.min(1, age/.07);
    const alpha = ghost.alpha*appear*appear*Math.pow(Math.max(0, 1 - f), 1.4);
    if (alpha <= .01 || (g.inView && !g.inView(ghost.pose.x,ghost.pose.z,ghost.pose.boss?7:4))) continue;
    g.ghost(ghost, ghost.tint, alpha, mesh => drawModel(mesh, ghost.pose, ghost.born));
  }
}
