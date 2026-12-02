// Y-up models. Each section is ordered from the outside edge toward the crown,
// then around the underside. Separate strips preserve the ground bevels while
// shared vertices within a strip let highlights flow the length of the sweep.
const fallback = ['#30283a', '#805041', '#db9658', '#ffdfa2', '#fff7df'];

function sculpt(author) {
  const groups = new Map();
  function sweep(steps, slots, section) {
    const rings = Array.from({length: steps + 1}, (_, i) => section(2*i/steps - 1));
    for (let edge = 0; edge < slots.length; edge++) {
      const slot = slots[edge], next = (edge + 1) % slots.length;
      if (!groups.has(slot)) groups.set(slot, {positions: [], indices: []});
      const {positions, indices} = groups.get(slot);
      const vertex = point => {
        const index = positions.length / 3;
        positions.push(...point);
        return index;
      };
      // A single vertex closes each horn. Only interior stations form quads.
      let a = vertex(rings[0][0]), b = a;
      for (let i = 1; i <= steps; i++) {
        const ring = rings[i];
        if (i === steps) {
          indices.push(a, vertex(ring[0]), b);
        } else {
          const c = vertex(ring[edge]), d = vertex(ring[next]);
          indices.push(a, c, d);
          if (i > 1) indices.push(a, d, b);
          a = c;
          b = d;
        }
      }
    }
  }
  author(sweep);
  return Array.from(groups, ([slot, {positions, indices}]) => {
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]*3, b = indices[i+1]*3, c = indices[i+2]*3;
      const x = positions[b]-positions[a], y = positions[b+1]-positions[a+1], z = positions[b+2]-positions[a+2];
      const u = positions[c]-positions[a], v = positions[c+1]-positions[a+1], w = positions[c+2]-positions[a+2];
      for (const k of [a,b,c]) {
        normals[k] += y*w-z*v;
        normals[k+1] += z*u-x*w;
        normals[k+2] += x*v-y*u;
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i+1], normals[i+2]);
      for (let j = 0; j < 3; j++) normals[i+j] /= length;
    }
    return {slot, material: 'metal', positions: Float32Array.from(positions),
      indices: Uint16Array.from(indices), normals};
  });
}

// A lenticular cutting edge, raised median ridge and recessed fuller all
// converge at each backswept tip. A slight bank exposes the belly in flight.
const crescent = sculpt(sweep => {
  sweep(28, [4,3,1,2,3,1,0,2], u => {
    const h = 1-u*u, x = 3.05*u, y = .48*u + .09*h, z = .98-2.68*u*u;
    return [[0,0],[.12,-.22],[.22,-.53],[.13,-.62],[.16,-.72],
      [-.03,-1.27],[-.17,-.66],[-.1,-.26]].map(([dy,dz]) => [x,y+dy*h,z+dz*h]);
  });
});

// The evolved blade carries a second, shorter pair of horns behind the spine.
const coronet = sculpt(sweep => {
  sweep(20, [3,4,2,0], u => {
    const h = 1-u*u, x = 1.91*u, y = .30*u+.18*h, z = .22-1.84*u*u;
    return [[0,.04],[.15,-.22],[-.02,-.66],[-.10,-.24]]
      .map(([dy,dz]) => [x,y+dy*h,z+dz*h]);
  });
});

// Two open sightlines between opposed shields keep the hero visible. On each
// shell the gilded upper welt follows the arch and the keel drops to a point.
function polar(angle, y, radius) {
  return [Math.sin(angle)*radius, y, Math.cos(angle)*radius];
}
const aegis = sculpt(sweep => {
  for (const center of [-Math.PI/2, Math.PI/2]) {
    sweep(24, [2,3,4,1,0,1,3,1], u => {
      const h = 1-u*u, keel = (1-Math.abs(u))**3;
      const a = center+1.01*u, mid = .74+.62*h;
      return [[0,.09],[.52,.056],[.57,.075],[.65,.025],[.60,-.052],
        [-.48-.32*keel,-.065],[-.52-.34*keel,.008],[-.45-.29*keel,.045]]
        .map(([dy,dr]) => polar(a, mid+h*dy, 1+h*dr));
    });
    // A cut lozenge stands proud of the field, with its skirt let into it.
    sweep(12, [4,3,1,2], u => {
      const h = 1-Math.abs(u), a = center+.29*u;
      return [[0,.20],[.39,.083],[0,.043],[-.46,.080]]
        .map(([dy,dr]) => polar(a, 1.39+dy*h, 1.085+(dr-.085)*h));
    });
  }
});

function draw(g, parts, pal) {
  for (const {positions, normals, indices, slot, material} of parts)
    g.mesh(positions, normals, indices, pal?.[slot] ?? fallback[slot], material);
}

export function drawCrescentModel(g, r, pal, evolved) {
  g.push();
  g.scale(r,r,r);
  draw(g, crescent, pal);
  if (evolved) draw(g, coronet, pal);
  g.pop();
}

export function drawAegisModel(g, r, pal, p = 0) {
  const breath = 1+.018*Math.sin(p*2*Math.PI);
  g.push();
  g.scale(r*breath,1,r*breath);
  draw(g, aegis, pal);
  g.pop();
}
