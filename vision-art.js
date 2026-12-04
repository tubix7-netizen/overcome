import {getWarmPortraitImage, warmPortraitImage} from './portrait-image-cache.js';

const portraits = {
  son: ['son'],
  nicolas: ['lamps', 0], congregation: ['lamps', 1], balaam: ['lamps', 2], jezebel: ['lamps', 3],
  sardis: ['gates', 0], philadelphia: ['gates', 1], laodicea: ['gates', 2], harlot: ['gates', 3],
  angels: ['finale', 0], dragon: ['finale', 1], serpent: ['finale', 2], incarnation: ['finale', 3],
  kings: ['throne', 0], eighth: ['throne', 1], sin: ['throne', 2], oldSelf: ['throne', 3]
};
const portraitRequests = new WeakMap();

function illustrationSource(key) {
  const atlas = portraits[key]?.[0];
  if (!atlas) return null;
  const path = `./assets/visions/portrait-${atlas}.webp`;
  return globalThis.WAO_ART?.[path] || path;
}

export function warmVisionPortrait(key) {
  return warmPortraitImage(illustrationSource(key));
}

export function cancelIllustratedPortrait(target) {
  portraitRequests.delete(target);
}

function paint(target, image, cell) {
  const columns = cell === undefined ? 1 : 2;
  const width = image.naturalWidth / columns;
  const height = image.naturalHeight / columns;
  const x = ((cell ?? 0) % columns) * width;
  const y = Math.floor((cell ?? 0) / columns) * height;
  const outW = 240, outH = 300;
  if (target.width !== outW || target.height !== outH) {
    target.width = outW;
    target.height = outH;
  }
  const ctx = target.getContext('2d');
  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(image, x, y, width, height, 0, 0, outW, outH);
}

export function paintIllustratedPortrait(target, key, onReady) {
  const framing = portraits[key];
  if (!framing) {
    cancelIllustratedPortrait(target);
    return false;
  }
  const [, cell] = framing;
  const request = {};
  portraitRequests.set(target, request);
  const render = image => {
    if (!image || portraitRequests.get(target) !== request) return false;
    paint(target, image, cell);
    onReady?.();
    return true;
  };
  const image = getWarmPortraitImage(illustrationSource(key));
  if (image) return render(image);
  warmVisionPortrait(key).then(render);
  return false;
}
