// Ground-plane rigid bodies. Steering owns intent; impacts have separate momentum
// so a hit persists across steering, wall contacts and other actors.
export function slide(body, dx, dz, radius, canWalk) {
  const x = body.x, z = body.z;
  if (canWalk(x + dx, z + dz, radius)) {
    body.x += dx;
    body.z += dz;
  } else {
    if (dx && canWalk(x + dx, z, radius)) body.x += dx;
    if (dz && canWalk(body.x, z + dz, radius)) body.z += dz;
  }
  return {x: body.x - x, z: body.z - z};
}

export function initializeBody(body, mass, radius) {
  body.mass = mass;
  body.radius = radius;
  body.vx = 0;
  body.vz = 0;
  body.recoil = 0;
  body.recoilAngle = 0;
  body.stagger = 0;
  return body;
}

export function impulse(body, angle, force) {
  if (!force) return;
  const amount = force / body.mass;
  body.vx += Math.sin(angle) * amount;
  body.vz += Math.cos(angle) * amount;
  const speed = Math.hypot(body.vx, body.vz);
  if (speed > 12) {
    body.vx *= 12 / speed;
    body.vz *= 12 / speed;
  }
  body.recoilAngle = angle;
  body.recoil = Math.max(body.recoil, Math.min(1, amount * .18));
}

export function integrateBody(body, dt, room, handlers) {
  body.recoil = Math.max(0, body.recoil - dt * 3.4);
  body.stagger = Math.max(0, body.stagger - dt * 2.8);
  const speed = Math.hypot(body.vx, body.vz);
  if (speed < .045) { body.vx = body.vz = 0; return; }

  const from = {x: body.x, z: body.z};
  const dx = body.vx * dt, dz = body.vz * dt;
  const angle = Math.atan2(body.vx, body.vz);
  const x = from.x + dx, z = from.z + dz;
  if (speed >= 2.3 && body.role !== 'hero' && !body.boss && !body.fall &&
    room.isPit?.(x, z, body.radius + .012)) {
    body.x = x;
    body.z = z;
    handlers.fall(body, from, angle);
    return;
  }

  const moved = slide(body, dx, dz, body.radius, room.canWalk);
  const blockedX = Math.abs(dx - moved.x) > .001;
  const blockedZ = Math.abs(dz - moved.z) > .001;
  // A struck foe leaves with the same speed but gives it up half again as
  // fast, so it stops about a third nearer. The pilgrim's own slide is untouched.
  const grip = body.role === 'hero' ? 1 : 1.5;
  const damping = Math.exp(-dt * grip * (room.frictionAt?.(body.x, body.z) ?? 7.6));
  if (speed >= 2.7) handlers.breakProp(body, angle, speed);
  if (blockedX || blockedZ) {
    const pressure = Math.hypot(blockedX ? body.vx : 0, blockedZ ? body.vz : 0);
    if (pressure > 2.65) handlers.wall(body, angle, pressure, {
      x: body.x + Math.sin(angle) * body.radius,
      z: body.z + Math.cos(angle) * body.radius
    });
    if (blockedX) body.vx *= -.26;
    if (blockedZ) body.vz *= -.26;
  }
  body.vx *= damping;
  body.vz *= damping;
}

// Iterates a small crowd once per step, correcting penetration by inverse mass
// and transferring closing momentum only along each pair's contact normal.
export function resolveContacts(actors, dt, room, onImpact) {
  for (let i = 0; i < actors.length; i++) for (let j = i + 1; j < actors.length; j++) {
    const a = actors[i], b = actors[j];
    const dx = b.x - a.x, dz = b.z - a.z, distance = Math.hypot(dx, dz);
    const depth = a.radius + b.radius - distance;
    if (depth <= 0) continue;
    const nx = distance > .001 ? dx / distance : 1;
    const nz = distance > .001 ? dz / distance : 0;
    const inverseA = 1 / a.mass, inverseB = 1 / b.mass, total = inverseA + inverseB;
    const correction = Math.max(0, depth - .012) * Math.min(.9, dt * 21) / total;
    const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (closing > .18) {
      const angle = Math.atan2(nx, nz), impact = closing * 1.12 / total;
      impulse(a, angle + Math.PI, impact);
      impulse(b, angle, impact);
      if (closing > 2.9) onImpact(a, b, angle, closing);
    }
    slide(a, -nx * correction * inverseA, -nz * correction * inverseA, a.radius, room.canWalk);
    slide(b, nx * correction * inverseB, nz * correction * inverseB, b.radius, room.canWalk);
  }
}
