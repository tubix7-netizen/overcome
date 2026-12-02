const sources = {
  son: './assets/visions/son-of-man.jpg',
  lamps: './assets/visions/church-bosses-i.jpg',
  gates: './assets/visions/church-bosses-ii.jpg',
  finale: './assets/visions/final-bosses.jpg',
  throne: './assets/visions/throne-bosses.jpg'
};
const portraits = {
  son: ['son'],
  nicolas: ['lamps', 0, .5, .47], congregation: ['lamps', 1, .5, .43],
  balaam: ['lamps', 2, .49, .49], jezebel: ['lamps', 3, .52, .46],
  sardis: ['gates', 0, .52, .47], philadelphia: ['gates', 1, .46, .47],
  laodicea: ['gates', 2, .52, .46], harlot: ['gates', 3, .53, .46],
  angels: ['finale', 0, .53, .47], dragon: ['finale', 1, .49, .47],
  serpent: ['finale', 2, .60, .46], incarnation: ['finale', 3, .51, .46],
  kings: ['throne', 0, .50, .46], eighth: ['throne', 1, .50, .46],
  sin: ['throne', 2, .51, .45], oldSelf: ['throne', 3, .50, .47]
};
const images = new Map();
const portraitRequests = new WeakMap();
let visionLayer;

function illustration(key) {
  if (!images.has(key)) {
    const image = new Image();
    image.decoding = 'async';
    image.src = globalThis.WAO_ART?.[sources[key]] || new URL(sources[key], import.meta.url).href;
    images.set(key, image);
  }
  return images.get(key);
}

function paint(target, image, cell, focusX, focusY) {
  const width = image.naturalWidth, height = image.naturalHeight;
  const inset = Math.round(Math.min(width, height)*.009);
  let x = 0, y = 0, w = width, h = height;
  if (cell === undefined) {
    // The dialogue inset follows the face inside the full-width Patmos tableau.
    w = width*.164;
    h = height*.34;
    x = width*.49 - w/2;
    y = height*.002;
  } else {
    w = width/2 - inset*2;
    h = height/2 - inset*2;
    x = (cell % 2)*width/2 + inset;
    y = Math.floor(cell/2)*height/2 + inset;
  }
  const outW = 240, outH = 300, aspect = outW/outH;
  const cropW = Math.min(w, h*aspect), cropH = cropW/aspect;
  const limit = (value, upper) => Math.max(0, Math.min(upper, value));
  x += limit(w*focusX - cropW/2, w - cropW);
  y += limit(h*focusY - cropH/2, h - cropH);
  if (target.width !== outW || target.height !== outH) {
    target.width = outW;
    target.height = outH;
  }
  const ctx = target.getContext('2d');
  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(image, x, y, cropW, cropH, 0, 0, outW, outH);
}

export function paintIllustratedPortrait(target, key) {
  const framing = portraits[key];
  if (!framing) {
    portraitRequests.delete(target);
    return false;
  }
  const [source, cell, focusX = .5, focusY = .5] = framing;
  const image = illustration(source);
  if (image.complete && image.naturalWidth) {
    portraitRequests.set(target, key);
    paint(target, image, cell, focusX, focusY);
    return true;
  }
  if (!image.complete && portraitRequests.get(target) !== key) {
    portraitRequests.set(target, key);
    image.addEventListener('load', () => {
      if (portraitRequests.get(target) === key) paint(target, image, cell, focusX, focusY);
    }, {once: true});
  }
  return false;
}

export function updateVisionArt(game, opacity, preload = false) {
  if (!visionLayer && preload) {
    visionLayer = illustration('son');
    visionLayer.alt = '';
    visionLayer.id = 'patmosVision';
    visionLayer.hidden = true;
    Object.assign(visionLayer.style, {
      position: 'absolute', inset: '4cqh 0', width: '100%', height: '92%', zIndex: '1',
      pointerEvents: 'none', objectFit: 'contain',
      background: 'radial-gradient(ellipse at 50% 44%, #2c3b56, #08131f 78%)'
    });
    game.append(visionLayer);
  }
  if (!visionLayer) return;
  const visible = opacity > 0 && visionLayer.complete && visionLayer.naturalWidth > 0;
  visionLayer.hidden = !visible;
  if (visible) visionLayer.style.opacity = String(opacity);
}
