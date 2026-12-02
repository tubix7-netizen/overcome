// Closed faceted meshes, grouped by palette entry once at module load.
const TAU = Math.PI * 2;

function facet(parts, shade, a, b, c) {
  const mesh = parts[shade] ||= { positions: [], normals: [], indices: [] };
  const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2];
  const vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
  const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
  const length = Math.hypot(nx, ny, nz);
  const first = mesh.positions.length / 3;
  mesh.positions.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) mesh.normals.push(nx/length, ny/length, nz/length);
  mesh.indices.push(first, first+1, first+2);
}

// Rings run bottom to top, clockwise seen from above. Ends are single poles.
function loft(parts, bottom, rings, top, shade) {
  const sides = rings[0].length;
  for (let i = 0; i < sides; i++) {
    const j = (i+1) % sides;
    facet(parts, shade(0,i), bottom, rings[0][i], rings[0][j]);
    for (let k = 1; k < rings.length; k++) {
      const lo = rings[k-1], hi = rings[k], color = shade(k,i);
      facet(parts, color, lo[i], hi[i], lo[j]);
      facet(parts, color, lo[j], hi[i], hi[j]);
    }
    const last = rings[rings.length-1];
    facet(parts, shade(rings.length,i), top, last[j], last[i]);
  }
}

function ring(sides, point) {
  return Array.from({length:sides}, (_, i) => point(i*TAU/sides, i));
}

function star(evolved) {
  const parts = [], sides = evolved ? 16 : 12;
  // A thin beveled compass rose surrounds a raised, double-ended jewel.
  const tiers = [[-.32,.29],[-.045,.92],[0,1],[.045,.92],[.32,.29]];
  const rings = tiers.map(([y, size], k) => ring(sides, (a,i) => {
    const arm = i%2 ? .43 : i%4 ? .79 : 1;
    const r = size * (k===0 || k===4 ? 1 : arm);
    return [r*Math.cos(a), y, r*Math.sin(a)];
  }));
  loft(parts, [0,-.64,0], rings, [0,.64,0], (k,i) => {
    if (k===0 || k===5) return i%2 ? 3 : 4;
    if (k===2 || k===3) return 3;
    return i%2 ? 2 : 1;
  });
  return parts;
}

function arrow() {
  const parts = [];
  const section = (y,x,z,n) => ring(n, a => [x*Math.cos(a),y,z*Math.sin(a)]);
  // A ridged diamond blade with swept barbs recessed around the ferrule.
  const blade = ring(4, (a,i) => [Math.cos(a), i%2 ? .29 : .47, .33*Math.sin(a)]);
  loft(parts, [0,0,0], [blade], [0,.36,0], (k,i) => k ? 1 : i%2 ? 4 : 2);
  loft(parts, [0,.30,0], [
    section(.34,.22,.22,8), section(.53,.22,.22,8), section(.56,.14,.14,8),
    section(2.33,.14,.14,8), section(2.34,.19,.19,8), section(2.4,.19,.19,8)
  ], [0,2.4,0], k => k===3 ? 1 : 3);
  for (let i = 0; i < 3; i++) {
    const a = .45+i*TAU/3;
    const feather = (r,y,t) => [r*Math.cos(a)-t*Math.sin(a), y, r*Math.sin(a)+t*Math.cos(a)];
    const middle = [feather(.96,2.31,0), feather(.44,2.11,.11),
      feather(.09,2.04,0), feather(.44,2.11,-.11)];
    loft(parts, feather(.10,1.75,0), [middle], feather(.11,2.26,0), (k,j) => k ? 2 : j%2 ? 3 : 4);
  }
  return parts;
}

function flames(count, inner) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = i*TAU/count + (inner ? .62 : 0);
    const h = inner && i===0 ? 1 : (inner ? .78 : .67)+.11*Math.sin(i*2.4);
    function point(u, a, width) {
      const turn = angle + (inner ? -1 : 1)*(.92*u + .67*Math.sin(Math.PI*u));
      const distance = (inner ? .21 : .59)*(1-.53*u) + .14*Math.sin(TAU*u);
      const radial = distance + width*Math.cos(a);
      const tangent = 1.36*width*Math.sin(a) + .19*u*u;
      return [radial*Math.cos(turn)-tangent*Math.sin(turn), h*u,
        radial*Math.sin(turn)+tangent*Math.cos(turn)];
    }
    const rings = [];
    for (let j = 0; j < 9; j++) {
      const u = j/9;
      const width = (inner ? .24 : .29)*(1-u)**.78*(.83+.41*Math.sin(Math.PI*u*1.7));
      rings.push(ring(8, a => point(u,a,width)));
    }
    loft(parts, point(0,0,0), rings, point(1,0,0), (k,j) => {
      if (inner) return j<3 || k>7 ? 4 : 3;
      return k<3 && j>3 ? 1 : j<2 || k>7 ? 3 : 2;
    });
  }
  return parts;
}

const stars = [star(false), star(true)];
const projectile = arrow();
const mantle = flames(3,false);
const hearts = [flames(2,true), flames(4,true)];

function draw(g, parts, pal, material) {
  for (let i = 0; i < parts.length; i++) {
    const m = parts[i];
    if (m) g.mesh(m.positions, m.normals, m.indices, pal[i], material);
  }
}

export function drawStarModel(g, r, pal, evolved) {
  if (!(r>0)) return;
  g.push();
  g.scale(r,r,r);
  draw(g, stars[evolved ? 1 : 0], pal, 'metal');
  g.pop();
}

const tiltZ = -Math.atan(.29);
const tiltX = Math.atan(.12*Math.cos(tiltZ));
const shaftScale = Math.hypot(1,.29,.12);

export function drawArrowModel(g, width, pal) {
  if (!(width>0)) return;
  g.push();
  g.rotateZ(tiltZ);
  g.rotateX(tiltX);
  g.scale(width,shaftScale,width);
  draw(g, projectile, pal, 'metal');
  g.pop();
}

export function drawFlameModel(g, r, height, phase, pal, evolved) {
  if (!(r>0 && height>0)) return;
  g.push();
  g.scale(r,height,r);
  g.rotateY(.78*phase);
  draw(g, mantle, pal, 'cloth');
  g.rotateY(-1.45*phase);
  draw(g, hearts[evolved ? 1 : 0], pal, 'cloth');
  g.pop();
}
