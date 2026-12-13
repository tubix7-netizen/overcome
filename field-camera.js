// The orthographic size is the height of the frame in world units.
export function fieldSize(kind, aspect, closeThreat = Infinity) {
  const height = kind === 'village' ? 10.45 : kind === 'boss' ? 11.25 : 9.42 + .53 * Math.max(0, Math.min(1, (closeThreat - 3.2) / 2.3));
  return height / 1.2 * Math.max(1, 1.55 / aspect);
}

export function fieldFrame(hero, actors, kind, aspect) {
  // Track the full group in screen-aligned coordinates. In the two-boss
  // fight a ranged caster and a charging fighter can flank the hero.
  let closeThreat = Infinity, count = 0;
  let left = 0, right = 0, back = 0, front = 0;
  for (const actor of actors) {
    if (actor === hero || actor.ally || actor.hp <= 0) continue;
    const dx = actor.x - hero.x, dz = actor.z - hero.z;
    closeThreat = Math.min(closeThreat, Math.hypot(dx, dz));
    if (!actor.boss) continue;
    const u = .865 * dx - .502 * dz, v = .502 * dx + .865 * dz;
    left = Math.min(left, u); right = Math.max(right, u);
    back = Math.min(back, v); front = Math.max(front, v);
    count++;
  }
  // Walking past a foe while swinging should not whip the camera back and
  // forth as the character turns at the waist. Follow travel while aiming.
  const dash=hero.dash||0;
  const lead=(hero.move||0)*.52;
  const lookX=dash>0||hero.mounted||hero.travelX==null?Math.sin(hero.angle)*lead:hero.travelX*.63;
  const lookZ=dash>0||hero.mounted||hero.travelZ==null?Math.cos(hero.angle)*lead:hero.travelZ*.63;
  const frame = {
    x: hero.x + lookX,
    z: hero.z + lookZ,
    size: fieldSize(kind, aspect, closeThreat)
  };
  if (!count) return frame;

  const group = count > 1, bias = group ? .50 : .30;
  const u = (left + right) * bias;
  // Tall silhouettes and the HUD need more room on the far edge.
  const v = (back + front) * bias - (group ? 1.30 : .32);
  const limit = Math.min(1, 2.1 / Math.max(.01, Math.hypot(u, v)));
  frame.x += (.865*u + .502*v) * limit;
  frame.z += (-.502*u + .865*v) * limit;

  const dx = frame.x - hero.x, dz = frame.z - hero.z;
  const centerU = .865*dx - .502*dz, centerV = .502*dx + .865*dz;
  const horizontal = Math.max(right-centerU, centerU-left) + 1.3;
  const vertical = Math.max(.676*(centerV-back) + 2.15, .676*(front-centerV) + 1.25);
  const needed = 2 * Math.max(horizontal/aspect, vertical);
  frame.size = Math.max(frame.size, Math.min(needed, frame.size * (group ? 1.30 : 1.16)));
  return frame;
}
