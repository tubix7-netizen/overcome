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

const projectile = arrow();

function draw(g, parts, pal, material) {
  for (let i = 0; i < parts.length; i++) {
    const m = parts[i];
    if (m) g.mesh(m.positions, m.normals, m.indices, pal[i], material);
  }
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
