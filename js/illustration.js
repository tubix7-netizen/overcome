'use strict';
// Feet, hit volumes and attack timing live in the simulation. The illustration
// reads that state and can be drawn by either the canvas or the WebGL renderer.
(() => {
  const load = name => {
    const im = new Image();
    im.src = (G.embeddedArt && G.embeddedArt[name]) || 'art/' + name + '.webp';
    return im;
  };
  const atlas = load('actors'), paving = load('paving');
  const scenes = { lamps: load('lamps'), gather: load('letter'), call: load('coast') };
  const ready = image => image.complete && image.naturalWidth > 0;
  const art = G.illustration = {};
  art.story = (ctx, paint, time) => {
    const image = scenes[paint];
    if (!image || !ready(image)) return false;
    const zoom = Math.max(G.W / image.naturalWidth, G.H / image.naturalHeight) * (1 + Math.min(time || 0, 12) * 0.0016);
    const w = image.naturalWidth * zoom, h = image.naturalHeight * zoom;
    ctx.drawImage(image, (G.W - w) / 2, (G.H - h) / 2, w, h);
    return true;
  };
  const heroPose = (p, o) => {
    if (p?.chg || p?.focus) return 3;
    if (p?.act) {
      const first = p.act.m.hits?.[0]?.t ?? p.act.m.dur * 0.34;
      return p.act.t < first ? 3 : 4;
    }
    if (o.atk) return 4;
    if (o.dash) return 2;
    return o.move > 0.1 ? 1 + Math.floor(o.t * 10) % 2 : 0;
  };
  const heroKey = (cls, p, o) => {
    const tier = cls === 'base' && (p?.b.equip?.armor || p?.b.promises?.length) ? 'armored' : cls;
    return tier + heroPose(p, o);
  };
  const enemyKey = e => {
    if (e.dummy) return null;
    if (e.isBoss) {
      if (e.def?.id === 'serpent') return 'serpent';
      if (e.def?.shape === 'dragon') return 'dragon';
      if (['reaper','death'].includes(e.def?.shape)) return 'reaper';
      return null;
    }
    return ({ grunt: 'guard', caster: 'magi' })[e.look?.t];
  };
  const poseOffset = o => Math.sin((o.t || 0) * (o.move ? 11 : 3.1)) * (o.move ? 1.8 : 0.65);
  const lean = o => (o.down || 0) * 1.32 + (o.dash ? -0.12 : o.windup ? 0.055 : o.flash > 0 ? 0.065 : 0);
  const facing = (angle, key) => (Math.cos(angle || 0) < -0.02 ? -1 : 1) * (['dragon','serpent','magi','guard','reaper'].includes(key) ? -1 : 1);
  const draw = (ctx, key, x, y, height, side, o = {}) => {
    const f = G.frames[key];
    if (!f || !ready(atlas)) return false;
    const [sx,sy,sw,sh,ax,ay] = f, width = height * sw / sh;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.translate(x, y);
    if (o.shadow !== false) {
      ctx.fillStyle = 'rgba(24,28,32,.30)';
      ctx.beginPath(); ctx.ellipse(0,1,height*.18,height*.056,0,0,G.TAU); ctx.fill();
    }
    ctx.translate(0, -(o.z || 0) + poseOffset(o));
    ctx.scale(side * (1 - (o.squash || 0) * .19), 1 + (o.squash || 0) * .24);
    ctx.rotate(lean(o));
    if (o.flash > 0) ctx.filter = 'brightness(1.75) saturate(.6)';
    ctx.drawImage(atlas, sx,sy,sw,sh,-ax*width,-ay*height,width,height);
    ctx.restore();
    return true;
  };
  const hero2 = G.drawHero;
  G.drawHero = (ctx, o) => {
    const p = G.game.player;
    const key = heroKey(o.cls || 'base', o.dark ? null : p, o);
    if (o.dark || !draw(ctx,key,o.x,o.y,84*(o.scale || 1),facing(o.aim,key),o)) hero2(ctx,o);
  };
  for (const name of ['drawMob','drawBoss']) {
    const original = G[name];
    G[name] = (ctx, e) => {
      const key = enemyKey(e), h = e.isBoss ? e.r * 2.6 : (e.elite ? 86 : 70);
      if (!key || !draw(ctx,key,e.x,e.y,h,facing(e.face,key),{...e,t:e.anim,move:e.moving})) original(ctx,e);
    };
  }
  const propType = p => p.kind === 'pillar' ? ['column', (p.r || 32)*3.4] :
    p.kind === 'rubble' ? ['lowWall', 27*(p.s || 1)] : null;
  const originalProp = G.drawProp;
  G.drawProp = (ctx,p,t,th) => {
    const spec = propType(p);
    if (!spec || p.broken || !draw(ctx,spec[0],p.x,p.y,spec[1],1,{shadow:false})) return originalProp(ctx,p,t,th);
    return [];
  };
  // Shade six little brush-painted stone swatches with the palette of the current church.
  art.tile = (ctx, q, color, theme) => {
    if (!ready(paving)) return;
    const index = Math.abs(Math.round(q[0].x * .51 + q[0].y * .27)) % 6;
    const a=q[0], b=q[1], d=q[3];
    ctx.save();
    ctx.transform((b.x-a.x)/64,(b.y-a.y)/64,(d.x-a.x)/64,(d.y-a.y)/64,a.x,a.y);
    ctx.globalAlpha = theme === G.ROOM_THEMES.marble ? .87 : .26;
    ctx.drawImage(paving,index*64,0,64,64,0,0,64,64);
    ctx.restore();
  };
  Object.assign(G.ROOM_THEMES.marble,{fA:'#63998d',fB:'#75a296',grout:'#3d6862',wA:'#a99c7a',wB:'#61675a',trim:'#e2bb70',fire:'#ffcc78'});
  Object.assign(G.ROOM_THEMES.purple,{fA:'#88778d',fB:'#786c88',wA:'#716282',trim:'#dbac91'});
  Object.assign(G.ROOM_THEMES.heaven,{fA:'#657fa1',fB:'#5b7296',trim:'#f4d888'});
  if (!window.THREE) return;
  const T = THREE, textures = new Map();
  function texture(key) {
    if (textures.has(key)) return textures.get(key);
    const [x,y,w,h] = G.frames[key], iw = atlas.naturalWidth, ih = atlas.naturalHeight;
    const tex = new T.Texture(atlas);
    tex.encoding = T.sRGBEncoding;
    tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
    tex.offset.set(x/iw,1-(y+h)/ih); tex.repeat.set(w/iw,h/ih);
    tex.needsUpdate = true; tex.userData = { paintedAtlas: true };
    textures.set(key, tex); return tex;
  }
  function setFrame(sprite, key, height, side) {
    const f = G.frames[key], w = height*f[2]/f[3];
    sprite.material.map = texture(key);
    sprite.center.set(side>0 ? f[4] : 1-f[4], 1-f[5]);
    sprite.scale.set(w*side,height,1);
    // THREE sprites discard the sign of object scale in the vertex shader.
    // Use a mirrored UV texture, with its own cache entry, for left-facing poses.
    if (side < 0) {
      const flipped = key + '-left';
      if (!textures.has(flipped)) {
        const flip = sprite.material.map.clone();
        flip.offset.x += flip.repeat.x; flip.repeat.x *= -1;
        flip.userData = { paintedAtlas:true }; flip.needsUpdate = true; textures.set(flipped,flip);
      }
      sprite.material.map = textures.get(flipped);
    }
    sprite.scale.x = w;
  }
  function makeSprite() {
    const material = new T.SpriteMaterial({transparent:true,alphaTest:0.075,depthWrite:false,color:0xffffff});
    return new T.Sprite(material);
  }
  art.scenery = (key,h) => {
    if (!ready(atlas)) return null;
    const s=makeSprite(); setFrame(s,key,h,1); return s;
  };
  art.rig = (entity, world) => {
    if (!ready(atlas)) return null;
    const hero=entity === world.player, key=hero ? null : enemyKey(entity);
    if (!hero && !key) return null;
    const root=new T.Group(), sprite=makeSprite();
    root.add(sprite);
    const height=hero?92:entity.isBoss?entity.r*2.8:entity.elite?92:78;
    const shadow=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x24232a,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(height*.22,height*.18,1);shadow.position.y=.8;root.add(shadow);
    return {
      root, height:height/G.VIEW.Cp, painted:true, sprite,
      update(o) {
        const frame=hero?heroKey(entity.b.cls,entity,o):key;
        const side=facing(hero?(entity.act?.a ?? entity.aim):entity.face,frame);
        setFrame(sprite,frame,height*(1+(o.squash || 0)*.15),side);
        sprite.position.y=(poseOffset(o)+1.8)/G.VIEW.Cp;
        sprite.material.opacity=Math.max(0,Math.min(1,o.alpha??1));
        sprite.material.rotation=-lean(o)*side;
        sprite.material.color.setRGB(o.flash>0?1.5:1,o.flash>0?1.35:1,o.flash>0?1.25:1);
        shadow.material.opacity=.28*sprite.material.opacity;
      },
      dispose() { sprite.material.dispose();shadow.geometry.dispose();shadow.material.dispose(); }
    };
  };
})();
