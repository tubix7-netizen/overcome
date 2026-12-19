// Particle sprites painted once at startup into a single 1024 atlas.
// Channels: R = tinted body, G = white-hot core, B = coverage for alpha-blended
// sprites (smoke, debris, scorch). The sprite shader combines them so one
// draw call holds additive light and occluding smoke.
const SIZE = 1024, CELL = 128;
export const ATLAS_SIZE = SIZE;
// name: [column, row, span]
const layout = {
  glow:[0,0,1], orb:[1,0,1], spark4:[2,0,1], spark8:[3,0,1], streak:[4,0,1], ring:[5,0,1], shock:[6,0,1], smoke:[7,0,1],
  flame:[0,1,1], feather:[1,1,1], flare:[2,1,1], dot:[3,1,1], shard:[4,1,1], crescent:[5,1,1], ray:[6,1,1], wisp:[7,1,1],
  hex:[0,2,1], snow:[1,2,1], debris:[2,2,1], drop:[3,2,1], cross:[4,2,1], scorch:[5,2,1], petal:[6,2,1], burst:[7,2,1],
  trail:[0,3,1], slash:[1,3,1], bolt:[2,3,1], fan:[3,3,1], comet:[4,3,1], strikeBurst:[5,3,1], mote:[6,3,1], lens:[7,3,1],
  seal:[0,4,2], halo:[2,4,2], sun:[4,4,2], rune:[6,4,2],
  chev:[0,6,1], lane:[1,6,1], zone:[2,6,1], warn:[3,6,1], liquid:[4,6,1], spark6:[5,6,1], bubble:[6,6,1], swirl:[7,6,1],
  waterSheen:[0,7,1], waterRipple:[1,7,1], wardPlate:[2,7,1], plumb:[3,7,1], wardBloom:[4,7,1], eagleWing:[5,7,1], groundStroke:[6,7,1], chargeGlyph:[7,7,1]
};
export const SPRITES = {};
for (const [name, [c, r, span]] of Object.entries(layout)) {
  // A small inset keeps bilinear and mip samples inside the painted cell.
  const inset = 1.5 / SIZE;
  SPRITES[name] = [c*CELL/SIZE + inset, r*CELL/SIZE + inset, (c+span)*CELL/SIZE - inset, (r+span)*CELL/SIZE - inset];
}

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (a, b, v) => { const t = clamp01((v-a)/(b-a)); return t*t*(3-2*t); };
const gauss = (v, w) => Math.exp(-(v*v)/(w*w));
function hash(x, y) {
  const s = Math.sin(x*127.1 + y*311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x-ix, fy = y-iy;
  const ux = fx*fx*(3-2*fx), uy = fy*fy*(3-2*fy);
  const a = hash(ix,iy), b = hash(ix+1,iy), c = hash(ix,iy+1), d = hash(ix+1,iy+1);
  return a + (b-a)*ux + (c-a)*uy + (a-b-c+d)*ux*uy;
}
function fbm(x, y) {
  let v = 0, amp = .5;
  for (let i = 0; i < 4; i++) { v += amp*noise(x, y); x = x*2.03+17.1; y = y*2.03+9.7; amp *= .5; }
  return v;
}

function paint(out, name, fn) {
  const [c, r, span] = layout[name], size = CELL*span;
  const x0 = c*CELL, y0 = r*CELL;
  for (let j = 0; j < size; j++) {
    // y is up inside a cell; image rows run down.
    const y = 1 - 2*(j+.5)/size;
    for (let i = 0; i < size; i++) {
      const x = 2*(i+.5)/size - 1;
      const v = fn(x, y);
      if (!v) continue;
      const k = ((y0+j)*SIZE + x0 + i)*4;
      for (let ch = 0; ch < 3; ch++) {
        const value = Math.round(clamp01(v[ch])*255);
        if (value > out[k+ch]) out[k+ch] = value;
      }
    }
  }
}

// Ray profile: `along` runs 0..1 from the center, `across` is the distance off the ray.
const ray = (along, across, width, power=2.2) => Math.pow(clamp01(1-along), power) * gauss(across, width*(1-.55*along));

function paintFunctions(out) {
  paint(out, 'glow', (x, y) => {
    const d = Math.hypot(x, y), edge = 1-smooth(.78, 1, d);
    const body = Math.exp(-4.2*d*d)*edge;
    return [body, .55*Math.exp(-38*d*d), body];
  });
  paint(out, 'orb', (x, y) => {
    const d = Math.hypot(x, y), edge = 1-smooth(.7, 1, d);
    const body = (Math.exp(-10*d*d) + .25*Math.exp(-3*d*d))*edge;
    return [body, Math.exp(-55*d*d), body];
  });
  paint(out, 'mote', (x, y) => {
    const d = Math.hypot(x, y), edge = 1-smooth(.6, 1, d);
    return [Math.exp(-14*d*d)*edge, .85*Math.exp(-90*d*d), Math.exp(-14*d*d)*edge];
  });
  paint(out, 'spark4', (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y), d = Math.hypot(x, y);
    const u = (x+y)*Math.SQRT1_2, v = (x-y)*Math.SQRT1_2;
    const main = ray(ax, y, .045, 2.6) + ray(ay, x, .045, 2.6);
    const minor = .42*(ray(Math.abs(u)/.48, v, .03, 2.4) + ray(Math.abs(v)/.48, u, .03, 2.4));
    const glow = .55*Math.exp(-11*d*d);
    const core = Math.exp(-70*d*d) + .7*(ray(ax, y, .014, 3) + ray(ay, x, .014, 3));
    return [main+minor+glow, core, 0];
  });
  paint(out, 'spark8', (x, y) => {
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    const long = Math.pow(Math.abs(Math.cos(2*a)), 90) * Math.pow(clamp01(1-d), 1.6);
    const short = Math.pow(Math.abs(Math.sin(2*a)), 90) * Math.pow(clamp01(1-d/.62), 1.8);
    const glow = .6*Math.exp(-9*d*d)*(1-smooth(.7, 1, d));
    return [long+.8*short+glow, Math.exp(-60*d*d) + .5*long*Math.exp(-4*d), 0];
  });
  paint(out, 'flare', (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y), d = Math.hypot(x, y);
    const wide = ray(ax, y, .03, 1.3), tall = .55*ray(ay/.7, x, .03, 2.2);
    return [wide + tall + .45*Math.exp(-12*d*d), Math.exp(-80*d*d) + .6*ray(ax, y, .01, 1.8), 0];
  });
  paint(out, 'cross', (x, y) => {
    // A Latin cross of light: the long arm points up, the bar sits above center.
    const d = Math.hypot(x, y), ax = Math.abs(x);
    const up = y > 0 ? ray(y, x, .05, 1.7) : ray(-y/.62, x, .05, 2.2);
    const bar = .85*ray(ax/.6, y-.18, .05, 2.2);
    const glow = .5*Math.exp(-10*d*d);
    return [up+bar+glow, Math.exp(-70*d*d) + .5*(y > 0 ? ray(y, x, .016, 2) : 0), 0];
  });
  paint(out, 'streak', (x, y) => {
    // x runs tail (-1) to head (+1); the head is hot and rounded.
    const a = (x+1)/2, w = .30*(.25+.75*a);
    const cap = 1-smooth(.82, 1, x), tail = smooth(-1, -.6, x);
    const body = gauss(y, w)*Math.pow(a, 1.2)*cap*tail;
    return [body, gauss(y, w*.28)*Math.pow(a, 3)*cap, 0];
  });
  paint(out, 'comet', (x, y) => {
    // A round head at the right with a long tapering tail.
    const hx = .62, d = Math.hypot(x-hx, y);
    const head = Math.exp(-28*d*d), core = Math.exp(-120*d*d);
    const a = clamp01((x+1)/(hx+1)), tail = gauss(y, .05+.16*a)*Math.pow(a, 1.6)*(x < hx ? 1 : 0);
    return [head + .8*tail, core + .5*gauss(y, .03)*Math.pow(a, 3)*(x < hx ? 1 : 0), 0];
  });
  paint(out, 'ring', (x, y) => {
    const d = Math.hypot(x, y);
    const body = gauss(d-.82, .07);
    return [body, .8*gauss(d-.82, .022), body];
  });
  paint(out, 'shock', (x, y) => {
    const d = Math.hypot(x, y);
    const inner = Math.pow(smooth(.25, .9, d), 2.2)*(1-smooth(.9, .965, d));
    return [inner + .35*gauss(d-.92, .05), .9*gauss(d-.91, .025), inner];
  });
  paint(out, 'burst', (x, y) => {
    // Radial speed lines for impact frames.
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    const n = 22, k = Math.floor((a/(2*Math.PI)+.5)*n), seed = hash(k, 3.1);
    const center = (k+.5)/n*2*Math.PI - Math.PI, off = Math.abs(a-center)*d;
    const len = .55 + .45*seed, start = .25 + .25*hash(k, 9.2);
    const line = gauss(off, .012+.02*seed)*smooth(start, start+.12, d)*(1-smooth(len-.2, len, d));
    return [line, .6*line, 0];
  });
  paint(out, 'smoke', (x, y) => {
    const d = Math.hypot(x, y);
    const n = fbm(x*2.4+3, y*2.4+7);
    const mask = clamp01((1-smooth(.35, 1, d + .35*(n-.5)))*(.55+.6*n));
    return [mask, 0, mask*.95];
  });
  paint(out, 'scorch', (x, y) => {
    const d = Math.hypot(x, y), n = fbm(x*3+11, y*3+5);
    const mask = clamp01(1-smooth(.3, .95, d + .45*(n-.5)));
    return [0, 0, mask*(.6+.4*n)];
  });
  paint(out, 'flame', (x, y) => {
    // A teardrop flame with its root at the bottom and a licking tip.
    const t = (y+1)/2, w = .58*Math.pow(clamp01(1-t), .62)*smooth(-.02, .18, t);
    const sway = .10*Math.sin(t*5.5)*t;
    const n = fbm(x*3+1.3, y*2.2-4);
    const edge = w > 0 ? Math.abs(x-sway)/w : 9;
    const mask = clamp01(1-smooth(.55, 1, edge + .45*(n-.5)*t));
    const core = clamp01(1-smooth(.1, .55, edge))*Math.pow(clamp01(1-t), 1.4)*smooth(0, .2, t);
    return [mask*(.65+.35*n), core, mask*.6];
  });
  paint(out, 'wisp', (x, y) => {
    const t = (y+1)/2, w = .5*Math.pow(clamp01(1-t), .9)*smooth(0, .25, t);
    const edge = w > 0 ? Math.abs(x)/w : 9;
    const mask = clamp01(1-smooth(.2, 1, edge));
    return [mask, .7*clamp01(1-smooth(0, .4, edge))*Math.pow(1-t, 2)*smooth(0, .3, t), mask*.5];
  });
  // A broken spray of cut metal aimed along +X. Blue occludes the
  // background on the bevel, red takes the weapon tint and green heats
  // the narrow facets to ivory. Leave the point of contact hollow.
  const spurs=[
    // angle, inner radius, outer radius, half width
    [ .04,.11,.98,.072],[ .30,.27,.71,.028],[ .53,.13,.80,.056],
    [1.03,.16,.61,.051],[1.45,.38,.66,.023],[1.89,.13,.68,.043],
    [2.49,.19,.50,.038],[3.13,.16,.80,.056],[-2.83,.35,.60,.024],
    [-2.18,.15,.61,.040],[-1.55,.27,.52,.032],[-1.03,.16,.73,.049],
    [-.71,.44,.83,.024],[-.37,.12,.84,.060]
  ].map(([a,start,end,w])=>[Math.cos(a),Math.sin(a),start,end,w]);
  paint(out, 'strikeBurst', (x,y) => {
    let body=0,core=0,edge=0;
    for(const [c,s,start,end,width] of spurs){
      const along=c*x+s*y;
      if(along<start||along>end)continue;
      const t=(along-start)/(end-start);
      const d=c*y-s*x-width*.32*(1-t);
      const span=width*Math.min(t*5.5,(1-t)*1.18);
      const bevel=span-Math.abs(d);
      if(bevel<-.021)continue;
      const fill=smooth(-.007,.008,bevel);
      edge=Math.max(edge,smooth(-.021,-.003,bevel));
      body=Math.max(body,fill*(d>0?.81:1));
      core=Math.max(core,fill*(.22+.78*(1-smooth(.15,.94,t)))*(d>0?.42:1));
    }
    return [body,core,edge];
  });
  paint(out, 'drop', (x, y) => {
    const t = (y+1)/2, w = .45*Math.pow(clamp01(1-t), .55)*Math.sqrt(clamp01(t*2.4));
    const edge = w > 0 ? Math.abs(x)/w : 9;
    const mask = clamp01(1-smooth(.7, 1, edge));
    return [mask*.8, Math.exp(-((x+.1)**2 + (y+.45)**2)*60), mask];
  });
  paint(out, 'dot', (x, y) => {
    const d = Math.hypot(x, y), mask = 1-smooth(.5, .7, d);
    return [mask, 1-smooth(.15, .4, d), mask];
  });
  paint(out, 'shard', (x, y) => {
    const e = Math.abs(x)*2.6 + Math.abs(y)*1.05;
    const mask = 1-smooth(.92, 1, e);
    const facet = x > 0 ? .75 : 1, ridge = gauss(x, .035)*(1-Math.abs(y));
    return [mask*facet + .4*Math.exp(-6*e*e), ridge + .5*(1-smooth(.82, .95, e))*(1-smooth(0, .5, Math.abs(y)))*0, mask];
  });
  paint(out, 'lens', (x, y) => {
    // A thin luminous lens: the lit edge of a blade or a closing eye of light.
    const w = .30*(1-x*x), edge = w > 0 ? Math.abs(y)/w : 9;
    const mask = clamp01(1-smooth(.4, 1, edge))*(1-smooth(.92, 1, Math.abs(x)));
    return [mask, gauss(y, .05)*Math.pow(1-x*x, 2), mask];
  });
  paint(out, 'crescent', (x, y) => {
    // The convex edge faces +y (the direction of travel); horns sweep back.
    const r = .9, sa = Math.hypot(x, y+.22) - r, sb = Math.hypot(x, y+.56) - r;
    const sd = Math.max(sa, -sb);
    const mask = 1-smooth(-.025, .025, sd);
    const halo = .5*Math.exp(-Math.max(0, sd)*10)*smooth(-.75, -.35, y)*(1-smooth(.78, .98, Math.hypot(x, y)));
    const core = gauss(sa+.045, .04)*smooth(.02, -.04, -sb)*(1-smooth(.4, .95, Math.abs(x)));
    return [Math.max(mask*.85, halo), core + .35*mask, mask];
  });
  paint(out, 'ray', (x, y) => {
    // x runs ground (-1) to sky (+1); the shaft is widest and brightest at the root.
    const a = (x+1)/2, w = .55*(1-.35*a);
    const side = 1-smooth(.75, .98, Math.abs(y));
    const body = gauss(y, w)*Math.pow(1-a, 1.25)*smooth(0, .06, a)*side;
    return [body, gauss(y, w*.2)*Math.pow(1-a, 2.4)*smooth(0, .05, a), 0];
  });
  paint(out, 'fan', (x, y) => {
    // A wedge of light opening toward +y, used for forward shock fronts.
    const d = Math.hypot(y+1, x)/2, a = Math.atan2(x, y+1);
    const spread = gauss(a, .42), front = Math.pow(d, 1.6)*(1-smooth(.85, 1, d));
    return [spread*front, gauss(d-.88, .04)*spread, spread*front];
  });
  // A footprint keeps its warning color even at full brightness.
  paint(out, 'groundStroke', (x, y) => {
    const ink=1-smooth(.56,1,Math.abs(y));
    return [ink,0,ink];
  });
  paint(out, 'chargeGlyph', (x, y) => {
    // Incised brackets and four small points leave the feet unobscured.
    const ax=Math.abs(x),ay=Math.abs(y),nearest=Math.min(ax,ay),furthest=Math.max(ax,ay);
    const bracket=(1-smooth(.016,.044,Math.abs(ax+ay-.82)))*smooth(.19,.26,nearest);
    const point=1-smooth(.03,.079,Math.abs(furthest-.75)+nearest*1.6);
    const mark=Math.max(bracket,point);
    return [mark,.15*point,mark];
  });
  paint(out, 'trail', (x, y) => [gauss(y, .55), .9*gauss(y, .12), gauss(y, .55)]);
  paint(out, 'chev', (x, y) => {
    // A chevron pointing toward +y: two thick strokes meeting at the tip.
    const ax = Math.abs(x), d = Math.abs((y - .25) + ax*.95)/1.38;
    const stroke = 1 - smooth(.1, .2, d), span = 1 - smooth(.7, .85, ax);
    const mask = stroke*span*smooth(-.9, -.7, y);
    return [mask, .8*(1 - smooth(.02, .09, d))*span, mask];
  });
  paint(out, 'lane', (x, y) => {
    // Across a lane: bright banks at both edges, a faint floor between them.
    const a = Math.abs(y), edge = Math.exp(-(1 - a)*5.5);
    const body = .32 + .68*edge;
    return [body, 0, body];
  });
  paint(out, 'zone', (x, y) => {
    // Soft fill below the separately drawn strike boundary.
    const v = (1 - y)/2;
    const body = .43 + .22*Math.exp(-v*4.5);
    return [body, 0, Math.min(1, body)];
  });
  paint(out, 'warn', (x, y) => {
    // A rounded warning triangle with an exclamation mark cut out of it.
    const tri = Math.max(Math.abs(x)*1.08 + y*.62 - .62, -y - .62);
    const mask = 1 - smooth(-.06, .02, tri);
    const bar = Math.abs(x) < .075 && y > -.22 && y < .34 ? 1 : 0;
    const dot = Math.hypot(x, y + .42) < .09 ? 1 : 0;
    const cut = Math.max(bar, dot);
    return [mask*(1 - cut), (1 - smooth(-.02, .03, Math.abs(tri + .03)))*.7, mask*(1 - cut)];
  });
  paint(out, 'spark6', (x, y) => {
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    const rays = Math.pow(Math.abs(Math.cos(3*a)), 60)*Math.pow(clamp01(1 - d), 1.5);
    return [rays + .5*Math.exp(-10*d*d), Math.exp(-60*d*d) + .4*rays*Math.exp(-3*d), 0];
  });
  paint(out, 'bubble', (x, y) => {
    // A soap-thin sphere: bright rim, clear middle, a highlight up and to the left.
    const d = Math.hypot(x, y);
    const rim = Math.pow(smooth(.4, .9, d), 3)*(1 - smooth(.9, .98, d));
    const spec = Math.exp(-((x + .35)**2 + (y - .4)**2)*40);
    return [rim + .06*(1 - smooth(.9, .98, d)), spec, rim];
  });
  paint(out, 'swirl', (x, y) => {
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    const arm = Math.pow(.5 + .5*Math.cos(3*a + d*7), 6)*Math.pow(clamp01(1 - d), 1.2)*smooth(.05, .25, d);
    return [arm, .3*arm*arm, arm];
  });
  paint(out, 'liquid', (x, y) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    const shore = .79 + .079*Math.sin(a*3 + .48) + .046*Math.cos(a*4 - 1.8) + .024*Math.sin(a*7);
    const fill = 1 - smooth(shore-.045, shore+.022, r);
    const rim = gauss(r-shore+.042, .033)*fill;
    const streak = gauss(y+.16-.14*x*x, .062)*gauss(x+.20, .49)*fill;
    return [fill*(.74+.19*streak)+.085*rim, .045*streak+.012*rim, fill*(.90-.10*rim)];
  });
  paint(out, 'waterSheen', (x, y) => {
    const trail = (1-smooth(.27,.94,Math.abs(x)))*gauss(y+.12*x*x+.10*x,.19);
    const fine = (1-smooth(.25,.92,Math.abs(x+.08)))*gauss(y-.29+.16*x*x,.083);
    return [trail*.77+fine*.34, fine*.29, 0];
  });
  paint(out, 'waterRipple', (x, y) => {
    const a = Math.atan2(y,x), d = Math.hypot(x,y)+.023*Math.sin(4*a);
    const arc = gauss(d-.81,.057)*(.42+.58*Math.sin(a+1.30)**2);
    return [arc, arc*.20, 0];
  });
  paint(out, 'wardPlate', (x,y) => {
    const ax=Math.abs(x);
    const taper=.71*smooth(-.89,-.24,y);
    const outer=Math.max(ax-taper,y-(.88-.28*ax),-.91-y);
    const rim=gauss(outer,.042), inside=1-smooth(-.10,.005,outer);
    const rimInner=gauss(outer+.11,.026)*inside;
    const crest=Math.max(gauss(x,.025)*(1-smooth(.31,.52,Math.abs(y))),
      gauss(y-.18,.028)*(1-smooth(.16,.28,ax)));
    return [.58*rim+.32*rimInner+inside*(.105+.18*crest),.46*gauss(outer,.013)+.24*crest*inside,0];
  });
  paint(out, 'plumb', (x,y) => {
    const cord=gauss(x,.030)*smooth(-.04,.13,y)*(1-smooth(.80,.92,y));
    const upper=(Math.abs(x)/.42+Math.abs(y+.27)/.45);
    const edge=gauss(upper-1,.091),body=(1-smooth(.82,1,upper))*(x>0?.46:.20);
    const jewel=gauss(Math.hypot(x,y-.17),.091);
    return [cord*.87+edge+body+jewel,cord*.42+edge*.53+jewel*.71,0];
  });
  paint(out, 'wardBloom', (x,y) => {
    const a=Math.atan2(y,x), d=Math.hypot(x,y);
    const petal=.54+.15*Math.cos(5*a);
    const line=gauss(d-petal,.043), inner=gauss(d-.29,.034);
    const veins=Math.abs(Math.cos(2.5*a))**52*smooth(.16,.36,d)*(1-smooth(petal-.03,petal+.03,d));
    const heart=Math.exp(-34*d*d);
    return [line+.55*inner+.71*veins+.63*heart,.53*line+.64*heart,0];
  });
  paint(out, 'eagleWing', (x,y) => {
    const tips=[[.86,.17],[.78,-.13],[.69,-.35],[.50,-.53],[.27,-.64],[.02,-.67],[-.22,-.61]];
    let mantle=0,spines=0;
    for(let i=0;i<tips.length;i++){
      const sx=-.75+i*.058,sy=-.24+i*.10,[tx,ty]=tips[i],dx=tx-sx,dy=ty-sy,length=dx*dx+dy*dy;
      const u=((x-sx)*dx+(y-sy)*dy)/length;
      if(u<0||u>1)continue;
      const cross=(x-sx-u*dx)**2+(y-sy-u*dy)**2, shape=Math.sin(Math.PI*u)**.58;
      mantle=Math.max(mantle,gauss(Math.sqrt(cross),.075*shape+.008)*shape);
      spines=Math.max(spines,gauss(Math.sqrt(cross),.021)*shape**1.7);
    }
    return [mantle,spines*.46,0];
  });
  paint(out, 'bolt', (x, y) => [gauss(y, .42)+.25*gauss(y, .9), gauss(y, .09), 0]);
  paint(out, 'slash', (x, y) => {
    // y = +1 is the cutting edge; light falls away toward the inner radius.
    const v = (1-y)/2;
    const body = Math.exp(-v*2.6)*smooth(0, .035, v);
    return [body, gauss(v-.045, .035), body];
  });
  paint(out, 'hex', (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y);
    const h = Math.max(ax*.866 + ay*.5, ay);
    const line = gauss(h-.78, .05), fill = .22*(1-smooth(.7, .8, h));
    return [line+fill, .7*gauss(h-.78, .016), line+fill];
  });
  paint(out, 'debris', (x, y) => {
    const a = Math.atan2(y, x), d = Math.hypot(x, y);
    const r = .6 + .14*Math.sin(a*3+1) + .1*Math.sin(a*5+2) + .06*Math.sin(a*7);
    const mask = 1-smooth(r-.04, r+.04, d);
    const lit = .55 + .45*clamp01((-x+y)*.9 + .3);
    return [mask*lit, 0, mask];
  });
  paint(out, 'petal', (x, y) => {
    const w = .42*Math.sqrt(clamp01(1-y*y)), edge = w > 0 ? Math.abs(x)/w : 9;
    const mask = clamp01(1-smooth(.7, 1, edge));
    return [mask, .6*gauss(x, .05)*clamp01(1-Math.abs(y)), mask];
  });
  paint(out, 'sun', (x, y) => {
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    let rays = 0;
    for (let k = 0; k < 3; k++) {
      const n = [9, 14, 23][k], phase = k*1.7;
      const s = .5 + .5*Math.sin(a*n + phase + 2*noise(a*3+k*5, k));
      rays += Math.pow(s, 18 - k*4)*(.5 - .12*k);
    }
    const fall = Math.pow(clamp01(1-d), 1.4);
    const glow = Math.exp(-9*d*d);
    return [rays*fall + .5*glow, .8*Math.exp(-40*d*d) + .25*rays*Math.pow(clamp01(1-d), 4), 0];
  });
}

// Shapes that read better as strokes are drawn with Canvas 2D into three
// grayscale layers and merged into the atlas channels.
function cellCenter(name) {
  const [c, r, span] = layout[name];
  return {x:(c+span/2)*CELL, y:(r+span/2)*CELL, R:span*CELL/2};
}
function paintCanvas(out) {
  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    return {canvas, ctx};
  };
  const body = make(), core = make(), cover = make();
  const layers = [body.ctx, core.ctx, cover.ctx];
  const each = draw => layers.forEach((ctx, i) => { ctx.save(); draw(ctx, i); ctx.restore(); });

  // Feather: a curved rachis with soft barbs. Body + coverage, faint core along the shaft.
  {
    const {x, y, R} = cellCenter('feather');
    each((ctx, layer) => {
      ctx.translate(x, y); ctx.rotate(-.35); ctx.scale(R/64, R/64);
      if (layer !== 1) {
        ctx.globalAlpha = layer === 0 ? .9 : .85;
        ctx.beginPath();
        ctx.moveTo(0, 56);
        ctx.bezierCurveTo(-30, 30, -26, -30, 0, -58);
        ctx.bezierCurveTo(22, -34, 26, 22, 0, 56);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = 1.6;
        for (let i = -40; i < 44; i += 7) {
          ctx.beginPath(); ctx.moveTo(i < 0 ? -40 : 40, i - 6); ctx.lineTo(0, i + 8); ctx.stroke();
        }
      } else {
        ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 58); ctx.quadraticCurveTo(-3, 0, 0, -56); ctx.stroke();
      }
    });
  }
  // Snowflake: six branched arms.
  {
    const {x, y, R} = cellCenter('snow');
    each((ctx, layer) => {
      ctx.translate(x, y); ctx.scale(R/64, R/64);
      ctx.lineWidth = layer === 1 ? 2.2 : 5.5;
      if (layer === 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; }
      for (let k = 0; k < 6; k++) {
        ctx.save(); ctx.rotate(k*Math.PI/3);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -50);
        for (const [at, len] of [[-20, 13], [-34, 10]]) {
          ctx.moveTo(0, at); ctx.lineTo(-len, at - len); ctx.moveTo(0, at); ctx.lineTo(len, at - len);
        }
        ctx.stroke(); ctx.restore();
      }
    });
  }
  // Seven lamps: a seven-pointed star inside the trisagion of Revelation 4:8.
  {
    const {x, y, R} = cellCenter('seal');
    const letters = 'ΑΓΙΟΣ · ΑΓΙΟΣ · ΑΓΙΟΣ · ΚΥΡΙΟΣ Ο ΘΕΟΣ Ο ΠΑΝΤΟΚΡΑΤΩΡ · ';
    each((ctx, layer) => {
      if (layer === 2) return;
      ctx.translate(x, y); ctx.scale(R/128, R/128);
      const thin = layer === 1;
      if (!thin) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 10; }
      ctx.lineWidth = thin ? 1.6 : 4;
      for (const r of [122, 112, 80]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.stroke(); }
      ctx.lineWidth = thin ? 1.3 : 3.2;
      ctx.beginPath();
      for (let k = 0; k <= 7; k++) {
        const a = -Math.PI/2 + k*3*2*Math.PI/7;
        const px = Math.cos(a)*80, py = Math.sin(a)*80;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI/2 + k*2*Math.PI/7;
        ctx.beginPath(); ctx.arc(Math.cos(a)*96, Math.sin(a)*96, thin ? 5 : 7, 0, Math.PI*2);
        thin ? ctx.fill() : ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.stroke();
      ctx.font = `bold ${thin ? 12 : 12}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const step = 2*Math.PI/letters.length;
      for (let i = 0; i < letters.length; i++) {
        ctx.save(); ctx.rotate(i*step); ctx.translate(0, -117);
        ctx.fillText(letters[i], 0, 0); ctx.restore();
      }
    });
  }
  // Halo: a rayed liturgical circle with diamond stations.
  {
    const {x, y, R} = cellCenter('halo');
    each((ctx, layer) => {
      if (layer === 2) return;
      ctx.translate(x, y); ctx.scale(R/128, R/128);
      const thin = layer === 1;
      if (!thin) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 9; }
      ctx.lineWidth = thin ? 1.5 : 3.6;
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([10, 7]); ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI*2); ctx.stroke();
      for (let k = 0; k < 24; k++) {
        const a = k*Math.PI/12, long = k%2 === 0;
        ctx.beginPath(); ctx.moveTo(Math.cos(a)*72, Math.sin(a)*72);
        ctx.lineTo(Math.cos(a)*(long ? 96 : 86), Math.sin(a)*(long ? 96 : 86)); ctx.stroke();
      }
      for (let k = 0; k < 4; k++) {
        ctx.save(); ctx.rotate(k*Math.PI/2); ctx.translate(0, -120);
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(7, 0); ctx.lineTo(0, 9); ctx.lineTo(-7, 0); ctx.closePath();
        thin ? ctx.stroke() : ctx.fill(); ctx.restore();
      }
      ctx.font = 'bold 34px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Α', -26, 2); ctx.fillText('Ω', 26, 2);
    });
  }
  // Rune: two counter-rotating squares and a ring of small crosses for wards.
  {
    const {x, y, R} = cellCenter('rune');
    each((ctx, layer) => {
      if (layer === 2) return;
      ctx.translate(x, y); ctx.scale(R/128, R/128);
      const thin = layer === 1;
      if (!thin) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; }
      ctx.lineWidth = thin ? 1.4 : 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI*2); ctx.stroke();
      for (const turn of [0, Math.PI/4]) {
        ctx.save(); ctx.rotate(turn); ctx.strokeRect(-72, -72, 144, 144); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI*2); ctx.stroke();
      for (let k = 0; k < 12; k++) {
        ctx.save(); ctx.rotate(k*Math.PI/6); ctx.translate(0, -113);
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(-4, -1.5); ctx.lineTo(4, -1.5);
        ctx.lineWidth = thin ? 1.4 : 2.6; ctx.stroke(); ctx.restore();
      }
    });
  }
  const merge = (ctx, channel) => {
    const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
    for (let i = 0; i < data.length; i += 4) if (data[i] > out[i+channel]) out[i+channel] = data[i];
  };
  merge(body.ctx, 0); merge(core.ctx, 1); merge(cover.ctx, 2);
}

let painted = null;
export function paintAtlas() {
  if (painted) return painted;
  const out = new Uint8Array(SIZE*SIZE*4);
  paintFunctions(out);
  if (typeof document !== 'undefined') paintCanvas(out);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  painted = out;
  return out;
}
