import {createRenderer, previewMeshColors} from 'wao/renderer.js';
import {fieldSize} from 'wao/field-camera.js';
import {makeWorld} from 'wao/world.js';
import {drawScenery} from 'wao/scenery.js';
import {drawWorldSprites} from 'wao/world-vfx.js';

const canvas = document.querySelector('canvas');
const status = document.querySelector('[role="status"]');
const picker = document.querySelector('#npc-choice');
const buttons = [...document.querySelectorAll('button')];
function displayStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}
function rendererFailed() {
  status.hidden = false;
  status.textContent = '3D 미리보기를 열 수 없습니다.';
}
window.addEventListener('unhandledrejection', rendererFailed);
window.addEventListener('error', rendererFailed);

const linearize = value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
const encode = value => value <= .0031308 ? 12.92 * value : 1.055 * Math.pow(value, 1/2.4) - .055;
const wrap = value => value - Math.floor(value);
const packedColor = previewMeshColors === 'packed';

const componentTypes = {
  5121: [Uint8Array, 255],
  5123: [Uint16Array, 65535],
  5125: [Uint32Array, 4294967295],
  5126: [Float32Array, 1],
};
const componentCounts = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};

function surface(materialName) {
  const name = materialName.toLowerCase();
  const faceFeature = /brow|iris|lip|pupil|sclera|eyelid|nostril|eye\b/.test(name);
  if (packedColor) {
    if (/^pilgrim · (hair|beard)\b/.test(name)) return 'hair';
    if (/\b(skin|ear|complexion)\b/.test(name)) return 'skin';
    if (faceFeature) return 'faceDetail';
  } else {
    if (name.startsWith('pilgrim') && /skin|ear/.test(name)) return 'faceSkin';
    if (faceFeature || name.includes('complexion')) return 'face';
  }
  if (name.includes('skin')) return 'skin';
  if (/bronze|brass|metal/.test(name)) return 'metal';
  if (/leather|suede/.test(name)) return 'leather';
  return 'cloth';
}

function parseGlb(source) {
  const bytes = Uint8Array.from(atob(source), character => character.charCodeAt(0));
  const header = new DataView(bytes.buffer);
  if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2) {
    throw Error('캐릭터 파일을 열 수 없습니다.');
  }
  const jsonLength = header.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const binOffset = 28 + jsonLength;
  function getAccessor(index) {
    const accessor = gltf.accessors[index];
    const view = gltf.bufferViews[accessor.bufferView];
    const [ArrayType, maxRange] = componentTypes[accessor.componentType];
    const width = componentCounts[accessor.type];
    const stride = view.byteStride ?? width * ArrayType.BYTES_PER_ELEMENT;
    const offset = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const packed = new ArrayType(bytes.buffer, offset, Math.floor((stride * (accessor.count - 1)) / ArrayType.BYTES_PER_ELEMENT) + width);
    if (stride === width * ArrayType.BYTES_PER_ELEMENT && !accessor.normalized) return packed;
    const result = new Float32Array(width * accessor.count);
    for (let row = 0; row < accessor.count; row++) {
      for (let c = 0; c < width; c++) {
        result[row * width + c] = packed[row * stride / ArrayType.BYTES_PER_ELEMENT + c] /
          (accessor.normalized ? maxRange : 1);
      }
    }
    return result;
  }
  async function pixels(imageIndex) {
    const definition = gltf.images[imageIndex];
    const view = gltf.bufferViews[definition.bufferView];
    const offset = binOffset + (view.byteOffset || 0);
    const bitmap = await createImageBitmap(new Blob([bytes.subarray(offset, offset + view.byteLength)],
      {type: definition.mimeType}), {colorSpaceConversion: 'none'});
    const tile = document.createElement('canvas');
    tile.width = bitmap.width;
    tile.height = bitmap.height;
    const context = tile.getContext('2d', {willReadFrequently: true});
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return context.getImageData(0, 0, tile.width, tile.height);
  }
  return {gltf, getAccessor, pixels};
}

async function readCharacter(id) {
  const source = document.getElementById('npc-asset-' + id).textContent.trim();
  const {gltf, getAccessor, pixels} = parseGlb(source);
  const texturePixels = new Map();
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const parts = await Promise.all(primitives.map(async part => {
    const material = gltf.materials?.[part.material] || {};
    const pbr = material.pbrMetallicRoughness || {};
    const albedo = pbr.baseColorFactor || [1, 1, 1, 1];
    const attributes = part.attributes;
    const positions = getAccessor(attributes.POSITION);
    const normals = getAccessor(attributes.NORMAL);
    const indices = part.indices === undefined
      ? Uint32Array.from({length: positions.length / 3}, (_, index) => index)
      : getAccessor(part.indices);
    const vertexPaint = attributes.COLOR_0 !== undefined ? getAccessor(attributes.COLOR_0) : null;
    const vertexCount = positions.length / 3;
    const colorWidth = vertexPaint ? vertexPaint.length / vertexCount : 0;
    const colors = packedColor ? new Uint32Array(vertexCount) : new Float32Array(positions.length);
    const head = /^pilgrim · (ochre|bronze) skin/i.test(material.name || '');
    let top = -Infinity;
    const colorTexture = pbr.baseColorTexture;
    const tileIndex = colorTexture ? gltf.textures[colorTexture.index].source : null;
    if (tileIndex !== null && !texturePixels.has(tileIndex)) texturePixels.set(tileIndex, pixels(tileIndex));
    const imageData = tileIndex !== null ? await texturePixels.get(tileIndex) : null;
    const transform = colorTexture?.extensions?.KHR_texture_transform;
    const texCoordIndex = transform?.texCoord ?? colorTexture?.texCoord ?? 0;
    const uvIndex = attributes['TEXCOORD_' + texCoordIndex];
    const uv = imageData && uvIndex !== undefined ? getAccessor(uvIndex) : null;
    const scale = transform?.scale ?? [1,1];
    const offset = transform?.offset ?? [0,0];
    const radians = transform?.rotation ?? 0;
    const cosine = Math.cos(radians), sine = Math.sin(radians);
    const tile = uv ? imageData.data : null;
    const w = uv ? imageData.width : 0;
    const h = uv ? imageData.height : 0;
    for (let index = 0; index < vertexCount; index++) {
      if (head) top = Math.max(top, positions[index * 3 + 1]);
      let pixel = 0;
      if (uv) {
        const x = uv[index * 2] * scale[0];
        const y = uv[index * 2 + 1] * scale[1];
        const u = wrap(x * cosine - y * sine + offset[0]);
        const v = wrap(x * sine + y * cosine + offset[1]);
        pixel = 4 * (Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w)));
      }
      let rgb = 0;
      for (let channel = 0; channel < 3; channel++) {
        let value = albedo[channel];
        if (tile) value *= linearize(tile[pixel + channel] / 255);
        if (vertexPaint) value *= vertexPaint[index * colorWidth + channel];
        const display = encode(Math.min(1, Math.max(0, value)));
        if (packedColor) rgb |= Math.round(display * 255) << (channel * 8);
        else colors[index * 3 + channel] = display;
      }
      if (packedColor) colors[index] = rgb;
    }
    const finish = surface(material.name || '');
    const skinSilhouette = /skin|complexion/i.test(material.name || '') && !/nose|eyelid|ear|lip/i.test(material.name || '');
    const outline = finish === 'cloth' || finish === 'leather' || finish === 'hair' || skinSilhouette;
    return {positions, normals, indices, colors, finish, outline, top};
  }));
  const headTop = Math.max(...parts.map(part => part.top));
  return {parts, headTop: Number.isFinite(headTop) ? headTop : 1.75};
}

const render = createRenderer(canvas);
const views = {
  village: makeWorld({kind: 'village'}),
  ephesus: makeWorld({kind: 'entry', church: 'ephesus', layoutSeed: 244, decorVariant: 0}),
};
let scene = 'village';
let zoom = 'game';
let yaw = .28;
let pointer = null;
let actor = null;
let pending = 0;
const time = 1.76;
const actorLift = .107;

function renderFrame() {
  const room = views[scene];
  const isVillage = scene === 'village';
  const close = zoom === 'detail';
  const portrait = zoom === 'portrait';
  const px = room.spawn.x, pz = room.spawn.z;
  const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
  const aspect = width / height;
  const size = portrait ? Math.max(.73, .54 / aspect)
    : close ? Math.max(2.2, 1.6 / aspect) : fieldSize(room.kind, aspect);
  const viewKey = portrait ? `${scene}-portrait` : scene;
  render.render({
    x: px, y: portrait ? (actor?.headTop ?? 1.75) + actorLift - .20 : close ? .85 : .95, z: pz,
    size, direction: portrait ? [.13,.16,1] : close ? [.40,.37,1] : [.58,1.06,1],
    clear: portrait ? [.24,.27,.31] : undefined,
    setting: isVillage ? 1 : 2, pavement: isVillage ? 0 : 1,
    outdoors: isVillage, region: room.church,
    lights: room.lights,
  }, viewKey, geometry => {
    if (!portrait) {
      room.draw(geometry, 0, false);
      drawScenery(geometry, room);
    }
  }, geometry => {
    if (!portrait) room.drawDynamic?.(geometry, time, false, time);
    if (actor) {
      if (!portrait) geometry.contactShadow(px, pz, .34, .25, yaw, .51);
      geometry.push();
      geometry.translate(px, actorLift, pz);
      geometry.rotateY(yaw);
      const drawActor = () => {
        for (const primitive of actor.parts) {
          const draw = () => geometry.mesh(primitive.positions, primitive.normals, primitive.indices,
            primitive.colors, primitive.finish);
          if (primitive.outline) geometry.ink(draw);
          else draw();
        }
      };
      if (packedColor && geometry.illustrated) geometry.illustrated(drawActor);
      else drawActor();
      geometry.pop();
    }
  }, undefined, undefined, {
    bloom: !portrait,
    sprites: portrait ? undefined : sprites => drawWorldSprites(sprites, room, time),
  });
}

async function chooseCharacter() {
  const request = ++pending;
  const label = picker.selectedOptions[0].textContent;
  canvas.setAttribute('aria-label', `${label} 3D 미리보기`);
  canvas.setAttribute('aria-busy', 'true');
  displayStatus('모델을 준비하는 중…');
  try {
    const selected = await readCharacter(picker.value);
    if (request !== pending) return;
    actor = selected;
    renderFrame();
    displayStatus('');
  } catch (error) {
    if (request !== pending) return;
    actor = null;
    renderFrame();
    displayStatus('선택한 NPC를 열 수 없습니다.');
    console.error(error);
  } finally {
    if (request === pending) canvas.setAttribute('aria-busy', 'false');
  }
}

picker.addEventListener('change', chooseCharacter);

for (const button of buttons) {
  button.addEventListener('click', () => {
    if (button.dataset.scene) scene = button.dataset.scene;
    if (button.dataset.zoom) zoom = button.dataset.zoom;
    for (const control of buttons) control.setAttribute('aria-pressed', String(control.dataset.scene === scene || control.dataset.zoom === zoom));
    renderFrame();
  });
}

canvas.addEventListener('pointerdown', event => {
  pointer = {id: event.pointerId, x: event.clientX};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (pointer?.id !== event.pointerId) return;
  yaw += (event.clientX - pointer.x) * .011;
  pointer.x = event.clientX;
  renderFrame();
});
canvas.addEventListener('lostpointercapture', () => { pointer = null; });
new ResizeObserver(renderFrame).observe(canvas);
renderFrame();
chooseCharacter();
