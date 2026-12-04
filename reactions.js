// Small bounded surface state machine, shared by both sides of an encounter.
const colors = {
  oil:'#a38347', water:'#72bbcf', fire:'#ff9852',
  steam:'#d2f5ec', shock:'#a2d6fd', frost:'#a9eaff'
};
const dist = (a,b) => Math.hypot(a.x - b.x, a.z - b.z);
const maxPatches = 24;
const reach = (a, b) => dist(a,b) < a.r + b.r;

export function createReactions(room, {effect, cue, hurt}) {
  const patches = (room.surfaces || []).filter(s => s.type === 'water' || s.type === 'oil')
    .slice(0, maxPatches).map(s => ({...s, until:Infinity, next:0, quiet:0}));
  let time = 0, tick = 0;

  function add(type, p, r, duration=Infinity, side='enemy', power=1) {
    if (patches.length >= maxPatches || !room.canWalk(p.x,p.z,.12)) return null;
    const s = {type, x:p.x, z:p.z, r, side, power, since:time, until:time + duration, next:time + .28, quiet:0};
    patches.push(s);
    return s;
  }
  function announce(type, point, radius, duration, strength, side, end=point) {
    effect(type, point.x, point.z, radius, duration, colors[type], {toX:end.x, toZ:end.z, reaction:true, side});
    cue(type, strength, point);
  }
  function burn(oil, side, power) {
    oil.type = 'fire';
    oil.side = side;
    oil.power = power;
    oil.until = time + 4.5;
    oil.next = time + .24;
    announce('fire', oil, oil.r * 1.28, .57, .69, side);
  }
  function steam(water, point, radius) {
    if (water.quiet > time) return;
    water.quiet = time + .55;
    announce('steam', point, radius, .85, .62);
  }
  function extinguish(p, water) {
    p.until = Math.min(time, p.until);
    steam(water, p, Math.min(1.9,p.r + .35));
  }
  function fuel(p, radius=1.12) {
    if (!patches.some(s => s.type === 'oil' && dist(s,p) < .6)) add('oil', p, radius);
  }
  function expose(type, point, radius, side, power=1, options) {
    const zone = {...point, r:radius};
    const nearby = patches.filter(s => s.until > time && reach(s,zone));
    if (type === 'fire') {
      const water = nearby.find(s => s.type === 'water' || s.type === 'frost');
      for (const patch of nearby) if (patch.type === 'oil') {
        const covering = patches.find(s => s.type === 'water' && dist(s,patch) < s.r + patch.r * .54);
        if (covering) steam(covering, patch, patch.r);
        else burn(patch, side, power);
      }
      if (water && dist(water,point) < water.r + .35) {
        if (water.type === 'frost') water.type = 'water';
        steam(water, point, Math.min(1.8, radius));
      } else if (!nearby.some(s => s.type === 'fire' && dist(s,point) < .7)) {
        const patch=add('fire',point,Math.max(.54,Math.min(radius,1.27)),1.9,side,power);
        if(patch&&options?.trail==='cinder')patch.trail='cinder';
      }
    } else if (type === 'water') {
      const puddle = nearby.find(s => s.type === 'water');
      const duration=Number.isFinite(options?.duration)?Math.max(.25,Math.min(options.duration,12)):5;
      const water = puddle || add('water', point, Math.max(.75,Math.min(radius,1.48)), duration);
      if (water) for (const patch of nearby) if (patch.type === 'fire') extinguish(patch, water);
    } else if (type === 'frost') {
      for (const patch of nearby) if (patch.type === 'water') {
        patch.type = 'frost';
        patch.thaw = time + 3.7;
        announce('frost', patch, patch.r, .62, .56);
      }
    } else if (type === 'shock') {
      const carriesShock = pool => pool.type === 'water' && pool.until > time && pool.quiet <= time;
      const clear = options?.lineOfSight;
      const chain = nearby.filter(pool => carriesShock(pool) && (!clear || clear(point,pool)));
      if (!chain.length) return false;
      const conductive = patches.filter(carriesShock);
      const from = new Map(chain.map(pool => [pool,point]));
      // Follow each connected pool once, regardless of the order the room listed them.
      for (let i=0; i<chain.length; i++) {
        const pool=chain[i];
        for (const neighbor of conductive) if (!from.has(neighbor) && reach(pool,neighbor) && (!clear || clear(pool,neighbor))) {
          from.set(neighbor,pool);
          chain.push(neighbor);
        }
      }
      const touched = new Set();
      for (const pool of chain) {
        pool.quiet = time + .36;
        announce('shock', pool, pool.r * 1.25, .45, .75, side, from.get(pool));
        hurt(pool, side, power * 7.6, 'shock', touched);
      }
      return true;
    }
  }
  function step(dt, actors) {
    time += dt;
    for (let i = patches.length - 1; i >= 0; i--) if (patches[i].until <= time) patches.splice(i,1);
    if (time < tick) return;
    tick = time + .16;
    for (const p of patches) {
      if (p.type === 'frost') {
        if (p.thaw <= time) p.type = 'water';
        else for (const a of actors) if (dist(a,p) < p.r + a.radius * .5) a.chill = Math.max(a.chill || 0, .32);
      }
      if (p.type !== 'fire' || time < p.next) continue;
      p.next = time + .44;
      const water = patches.find(s => s.type === 'water' && reach(s,p));
      if (water) {extinguish(p,water);continue}
      hurt(p, p.side, 3.2 * p.power, 'fire');
      for (const fuel of patches) if (fuel.type === 'oil' && reach(fuel,p)) burn(fuel,p.side,p.power * .83);
    }
  }
  return {
    step, expose, fuel,
    get fx() {
      return patches.filter(s => s.until > time).map(s => ({
        type:s.type, x:s.x, z:s.z, radius:s.r, side:s.type==='fire'?s.side:undefined, color:colors[s.type], liquid:s.liquid, surfaceAge:time-(s.since??-1),
        toX:s.x, toZ:s.z, progress:(time * .63 + Math.abs(s.x * .4)) % 1, persistent:true,
        ...(s.trail&&{trail:s.trail})
      }));
    }
  };
}
