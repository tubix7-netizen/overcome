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

export function drawAegisModel(g, r, pal, p = 0) {
  const breath = 1+.018*Math.sin(p*2*Math.PI);
  g.push();
  g.scale(r*breath,1,r*breath);
  draw(g, aegis, pal);
  g.pop();
}

const fireBlade=['#91342b','#d9542c','#fc9e40','#ffda83','#fff5cc'];
const frostBlade=['#255178','#4c93b3','#91d9f2','#bceeff','#f3fcff'];

export const edenTipOffset=frost=>frost?0:.068;

function bladeBlank(frost){
  return sculpt(sweep=>sweep(frost?16:26,[1,2,3,4,2,0,2,4,3,2],u=>{
    const y=(u+1)*.5, taper=Math.sin(Math.PI*y)**.56;
    const center=frost?0:.107*Math.sin(Math.PI*y)**1.34+.068*y*y;
    const width=(frost?.184:.165)*taper*(1+.10*Math.cos(y*11));
    const depth=.079*taper;
    return [[1,0],[.70,.40],[.24,.69],[.065,.89],[-.62,.53],[-1,0],
      [-.62,-.53],[.065,-.89],[.24,-.69],[.70,-.40]].map(([x,z])=>[center+width*x,y,depth*z]);
  }));
}

const edenFlare=bladeBlank(false),edenFrost=bladeBlank(true);
const lickingFlame=sculpt(sweep=>sweep(12,[1,2,3,1],u=>{
  const y=(u+1)*.5, q=Math.sin(Math.PI*y)**1.38, x=.10+.18*q-.145*y*y;
  return [[.053,0],[0,.048],[-.063,0],[0,-.046]].map(([dx,dz])=>[x+dx*q,y,.025*q+dz*q]);
}));
const iceFacet=sculpt(sweep=>sweep(6,[1,3,4,2],u=>{
  const y=(u+1)*.5,q=1-Math.abs(u),x=.105+.104*y;
  return [[.077,0],[0,.052],[-.045,0],[0,-.035]].map(([dx,dz])=>[x+dx*q,y,dz*q]);
}));

export function drawEdenBlade(g,width,tip,frost,phase){
  const pal=frost?frostBlade:fireBlade;
  g.push();
  g.translate(0,.061,0);
  g.scale(width,tip-.061,1);
  draw(g,frost?edenFrost:edenFlare,pal);
  const edging=()=>{
    for(const side of [-1,1]){
      g.push();
      const flicker=frost?0:Math.sin(phase+side*1.27);
      g.translate(side*.007,side>0?.35:.15,side*.019);
      g.scale(side*(1+.054*flicker),(side>0?.59:.64)+.026*flicker,1);
      draw(g,frost?iceFacet:lickingFlame,pal);
      g.pop();
    }
  };
  if(g.unink)g.unink(edging);else edging();
  g.pop();
}
