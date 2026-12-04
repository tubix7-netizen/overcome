// Detached images let dialogue paint synchronously after portraits are decoded.
const images = new Map();
const maxRetained = 24;
const unavailable = Promise.resolve(null);

function sourceURL(source) {
  if (typeof source !== 'string' || !source.trim()) return null;
  try {
    return new URL(source, globalThis.document?.baseURI).href;
  } catch {
    return null;
  }
}

function lookup(url) {
  const entry = images.get(url);
  if (entry) {
    images.delete(url);
    images.set(url, entry);
  }
  return entry;
}

function prune() {
  let excess = images.size - maxRetained;
  if (excess <= 0) return;
  for (const [url, entry] of images) {
    if (!entry.image) continue;
    images.delete(url);
    if (--excess <= 0) break;
  }
}

export function getWarmPortraitImage(source) {
  const url = sourceURL(source);
  return url ? lookup(url)?.image ?? null : null;
}

export function warmPortraitImage(source) {
  const url = sourceURL(source);
  if (!url || typeof Image !== 'function') return unavailable;
  const prior = lookup(url);
  if (prior) return prior.promise;

  const image = new Image();
  image.decoding = 'async';
  let resolveImage;
  const promise = new Promise(resolve => { resolveImage = resolve; });
  const entry = {promise, image: null};
  images.set(url, entry);

  let settled = false;
  function finish(result) {
    if (settled) return;
    settled = true;
    image.onload = image.onerror = null;
    entry.image = result;
    if (result) prune();
    else images.delete(url);
    resolveImage(result);
  }

  const loaded = () => finish(image.naturalWidth > 0 ? image : null);
  let decoding = typeof image.decode === 'function';
  const decoderFailed = () => {
    decoding = false;
    if (image.complete) loaded();
  };
  image.onload = () => { if (!decoding) loaded(); };
  image.onerror = () => finish(null);
  try {
    image.src = url;
  } catch {
    finish(null);
    return promise;
  }
  if (!decoding) {
    if (image.complete) loaded();
  } else {
    try {
      image.decode().then(loaded, decoderFailed);
    } catch {
      decoderFailed();
    }
  }
  return promise;
}
