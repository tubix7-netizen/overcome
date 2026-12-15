import {createRenderer} from './renderer.js';
import {drawModel} from './models.js';
import {hexColor, packColor} from './sprite-batch.js';
import {legendPalette} from './legend-light.js';
import {armorAppearanceFamily} from './gear-appearance.js';
import {getWarmPortraitImage, warmPortraitImage} from './portrait-image-cache.js';
import {paintPortraitGear} from './portrait-gear-art.js';
import {cancelIllustratedPortrait, paintIllustratedPortrait, warmVisionPortrait} from './vision-art.js';

let stage = null, renderer = null, failed = false;
const W = 240, H = 300;
const canvasRequests = new WeakMap();
const imageRequests = new WeakMap();
const originalArmorArt = new Set(['watchman', 'scout', 'cantor', 'set']);
let expressionLayer;

function templateImage(template, selector) {
  return document.getElementById(template)?.content.querySelector(selector);
}

function pilgrimArt(gender, look, expression) {
  const body = gender === 'female' ? 'female' : 'male';
  const selector = `[data-pilgrim="${body}"]`;
  const base = templateImage('pilgrimPortraits', `${selector}:not([data-outfit],[data-expression])`);
  const family = armorAppearanceFamily(look?.armor);
  const armor = family && templateImage('pilgrimPortraits', `${selector}[data-outfit="${family}"]`);
  const face = ['alert', 'resolved'].includes(expression) && (!family || originalArmorArt.has(family))
    ? templateImage('pilgrimPortraits', `${selector}[data-expression="${expression}"]`) : null;
  const cutout = templateImage('dialoguePortraits', `[data-stage-pilgrim="${body}"]`);
  return {base, armor, face, cutout};
}

function imagePath(node) { return node?.getAttribute('src'); }

export function warmPilgrimPortrait(gender, look) {
  const {base, armor} = pilgrimArt(gender, look);
  warmPortraitImage(imagePath(armor || base));
  if (armor) warmPortraitImage(imagePath(base));
}

export function setPilgrimPortraitImage(target, gender, look) {
  const {base, armor, cutout} = pilgrimArt(gender, look);
  const choices = [armor, base, cutout].filter(Boolean);
  const source = imagePath(choices[0]);
  if (!source || imageRequests.get(target)?.source === source) return;
  const request = {source};
  imageRequests.set(target, request);
  const show = node => {
    if (imageRequests.get(target) !== request) return;
    target.decoding = 'sync';
    if (node) target.src = imagePath(node);
    else target.removeAttribute('src');
    if (node?.dataset.outfit) target.dataset.outfit = node.dataset.outfit;
    else delete target.dataset.outfit;
  };
  const ready = choices.find(node => getWarmPortraitImage(imagePath(node)));
  show(ready);
  if (ready !== choices[0]) load();

  async function load() {
    for (const option of choices) {
      if (await warmPortraitImage(imagePath(option))) {
        show(option);
        return;
      }
      if (imageRequests.get(target) !== request) return;
    }
    imageRequests.delete(target);
  }
}

function drawOptions(canvas, key, choices, draw) {
  const previous = canvasRequests.get(canvas);
  if (previous?.key === key && previous.rank === 0) return true;
  const request = {key, rank: Infinity};
  canvasRequests.set(canvas, request);
  canvas.style.visibility = previous?.key === key && previous.rank !== Infinity ? 'visible' : 'hidden';
  choices.forEach(({node, cutout = false}, rank) => {
    const src = imagePath(node);
    if (!src) return;
    const commit = image => {
      if (!image || canvasRequests.get(canvas) !== request || request.rank <= rank) return;
      request.rank = rank;
      draw(image, cutout);
      canvas.style.visibility = 'visible';
    };
    const cached = getWarmPortraitImage(src);
    if (cached) commit(cached);
    else warmPortraitImage(src).then(commit);
  });
  return choices.some(choice => choice.node);
}

function drawPortrait(canvas, image, cutout) {
  const width = cutout ? image.naturalWidth : 480;
  const height = cutout ? image.naturalHeight : 600;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, width, height);
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  context.drawImage(image, (width - drawnWidth) / 2, height - drawnHeight, drawnWidth, drawnHeight);
  return context;
}

function paintMood(context, image) {
  if (!expressionLayer) {
    expressionLayer = document.createElement('canvas');
    expressionLayer.width = 480;
    expressionLayer.height = 600;
  }
  const layer = expressionLayer.getContext('2d');
  layer.clearRect(0, 0, 480, 600);
  layer.drawImage(image, 0, 0, 480, 600);
  const fadingEdge = layer.createRadialGradient(245, 163, 53, 245, 163, 78);
  fadingEdge.addColorStop(0, '#000');
  fadingEdge.addColorStop(1, 'transparent');
  layer.globalCompositeOperation = 'destination-in';
  layer.fillStyle = fadingEdge;
  layer.fillRect(0, 0, 480, 600);
  layer.globalCompositeOperation = 'source-over';
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(expressionLayer, 0, 0);
  context.restore();
}

export function paintPilgrimArtwork(canvas, settings) {
  const {gender, look, weapon, expression, wide} = settings;
  const {base, armor, face, cutout} = pilgrimArt(gender, look, expression);
  const isDressed = Object.values(look || {}).some(Boolean);
  const useCutout = wide && !isDressed && !face;
  const faceSource = imagePath(face);
  const faceArt = getWarmPortraitImage(faceSource);
  const key = JSON.stringify([gender, look, weapon, expression, useCutout, Boolean(faceArt)]);
  const options = useCutout ? [{node:cutout,cutout:true},{node:base}]
    : armor ? [{node:armor},{node:base}] : [{node:base}];
  const drawn = drawOptions(canvas, key, options, (image, cropped) => {
    const context = drawPortrait(canvas, image, cropped);
    canvas.parentElement.classList.toggle('stage-cutout', cropped);
    if (!cropped) {
      if (faceArt) paintMood(context, faceArt);
      if (isDressed) paintPortraitGear(context, look, weapon, {gender});
    }
  });
  if (faceSource && !faceArt) {
    const request = canvasRequests.get(canvas);
    warmPortraitImage(faceSource).then(image => {
      if (image && canvasRequests.get(canvas) === request) paintPilgrimArtwork(canvas, settings);
    });
  }
  return drawn;
}

// Keep the title light. Both base portraits are needed in the next screen.
// Other speakers, outfits and expressions still use the same image cache.
export function warmInitialPortraits() {
  for (const gender of ['male', 'female']) warmPilgrimPortrait(gender);
}

export function warmArrivalPortraits(gender) {
  warmPortraitImage(imagePath(templateImage('dialoguePortraits', '[data-stage-npc="ezra"]')));
  const {cutout, face} = pilgrimArt(gender, null, 'resolved');
  warmPortraitImage(imagePath(cutout));
  warmPortraitImage(imagePath(face));
}

const regionPortraits = {
  ephesus:'nicolas', smyrna:'congregation', pergamum:'balaam', thyatira:'jezebel',
  sardis:'sardis', philadelphia:'philadelphia', laodicea:'laodicea', inner:'oldSelf',
  babylon:'kings', spirit:'angels',
};

export function warmRegionPortraits(region) {
  if (region === 'babylon') warmVisionPortrait('harlot');
  if (region === 'spirit') warmVisionPortrait('sin');
  if (region === 'inner') warmPortraitImage(imagePath(templateImage('villagePortraits', '[data-npc="mirror"]')));
  warmVisionPortrait(regionPortraits[region]);
}

const cast = {
  '인자 같은 이': {role:'radiant', tone:'#f6d38a', illustration:'son'},
  '요한': {role:'john', tone:'#8fb6d9', art:'john'},
  '길잡이 에스라': {role:'elder', tone:'#a8c49a', art:'ezra'},
  '대장장이 우리': {role:'smith', tone:'#e0905a', art:'uri'},
  '수련지기 하나냐': {role:'villager', appearance:'trainer', tone:'#c4b68a', art:'hananiah'},
  '동쪽 다리의 파수꾼': {role:'villager', appearance:'watchman', tone:'#9fb0b8', art:'guard'},
  '니골라당의 그림자': {role:'nicolas', tone:'#d06a6a', illustration:'nicolas'},
  '안디바': {role:'antipas',tone:'#d1b679',art:'antipas'},
  '등잔지기': {role:'elder',appearance:'lampkeeper',tone:'#d6bb82',art:'lamp'},
  '물을 긷는 이': {role:'villager',appearance:'traveller',tone:'#9fc7c2',art:'water'},
  '은장색 데메드리오': {role:'demetrius',tone:'#d0b28a',art:'silver'},
  '박수 엘루마': {role:'elymas',tone:'#b6a1eb',art:'elymas'},
  '참소의 그림자': {role:'congregation', tone:'#8a7aa8', illustration:'congregation'},
  '발람과 발락': {role:'balaam', tone:'#b07ab0', illustration:'balaam'},
  '발락': {role:'balak', tone:'#b07ab0', illustration:'balaam'},
  '발람': {role:'balaam', tone:'#b07ab0', illustration:'balaam'},
  '이세벨': {role:'jezebel', tone:'#d6729a', illustration:'jezebel'},
  '여자 이세벨': {role:'jezebel', tone:'#d6729a', illustration:'jezebel'},
  '잠든 파수꾼': {role:'warden',church:'sardis',tone:'#8a9aa8',illustration:'sardis'},
  '빗장의 수호자': {role:'warden',church:'philadelphia',tone:'#c9b27a',illustration:'philadelphia'},
  '문턱의 시험': {role:'warden',church:'philadelphia',tone:'#c9b27a',illustration:'philadelphia'},
  '놋빛 파수꾼': {role:'warden',church:'laodicea',tone:'#c99a5a',illustration:'laodicea'},
  '미지근함의 그림자': {role:'warden',church:'laodicea',tone:'#c99a5a',illustration:'laodicea'},
  '옛 사람': {role:'old_self', tone:'#8d7aa8', bossIllustration:'oldSelf',art:'mirror'},
  '큰 성 바벨론': {role:'harlot', tone:'#d9a25a', illustration:'harlot'},
  '큰 음녀': {role:'harlot', tone:'#d9a25a', illustration:'harlot'},
  '열 뿔의 왕': {role:'ten_kings', tone:'#bf9a69', illustration:'kings'},
  '여덟째 왕': {role:'eighth_king', tone:'#d0846f', illustration:'eighth'},
  '범죄한 네 천사': {role:'fallen_angel', tone:'#7a8ab8', illustration:'angels'},
  '유브라데의 네 천사': {role:'fallen_angel', tone:'#7a8ab8', illustration:'angels'},
  '범죄한 천사': {role:'fallen_angel', tone:'#7a8ab8', illustration:'angels'},
  '큰 붉은 용': {role:'dragon', tone:'#d66857', illustration:'dragon'},
  '옛 뱀': {role:'serpent', tone:'#79a695', illustration:'serpent'},
  '부서진 형상': {role:'sin', tone:'#a06a8a', illustration:'incarnation', falseIncarnation:true, hp:1, maxHp:1},
  '죄의 근원 · 거짓 현신': {role:'sin', tone:'#a06a8a', illustration:'incarnation', falseIncarnation:true, hp:1, maxHp:1},
  '죄의 근원': {role:'sin', tone:'#cc725d', illustration:'sin', hp:1, maxHp:1}
};
export function speakerPortrait(name, pilgrim) {
  if (!name) return null;
  if (name === '성도' || name === '이름 없는 성도') return {hero:true};
  for (const [key, value] of Object.entries(cast)) if (name === key || name.startsWith(key)) return value;
  if (pilgrim && name === pilgrim) return {hero:true};
  if (/편지|교회의 사자/.test(name)) return cast['인자 같은 이'];
  return null;
}

export function clearSpeakerArtwork(canvas) {
  canvasRequests.delete(canvas);
  cancelIllustratedPortrait(canvas);
  canvas.style.visibility = 'hidden';
}

export function paintSpeakerArtwork(canvas, actor, wide) {
  if (!actor) {
    clearSpeakerArtwork(canvas);
    return false;
  }
  const {art, illustration} = actor;
  if (art) {
    cancelIllustratedPortrait(canvas);
    const stage = templateImage('dialoguePortraits', `[data-stage-npc="${art}"]`);
    const small = templateImage('villagePortraits', `[data-npc="${art}"]`);
    if (stage || small) {
      const choices = stage ? [{node:stage,cutout:wide},{node:small}] : [{node:small}];
      return drawOptions(canvas, `${art}/${wide}`, choices, (image, cutout) => {
        drawPortrait(canvas, image, cutout);
        canvas.classList.toggle('stage-cutout', cutout);
      });
    }
  }
  canvasRequests.delete(canvas);
  canvas.classList.remove('stage-cutout');
  const shown = paintIllustratedPortrait(canvas, illustration, () => { canvas.style.visibility = 'visible'; });
  canvas.style.visibility = shown ? 'visible' : 'hidden';
  return Boolean(illustration);
}

const bossBadges = new WeakMap();
export function updateBossPortrait(status, name) {
  const actor = speakerPortrait(name);
  const key = actor?.bossIllustration || actor?.illustration;
  let badge = bossBadges.get(status);
  if (!key) {
    if (badge) {
      cancelIllustratedPortrait(badge);
      badge.hidden = true;
      delete badge.dataset.illustration;
    }
    return;
  }
  if (!badge) {
    const row = document.createElement('div');
    Object.assign(row.style, {display:'flex', alignItems:'center', gap:'6px'});
    badge = document.createElement('canvas');
    badge.setAttribute('aria-hidden', 'true');
    Object.assign(badge.style, {width:'clamp(26px, 6.7cqh, 42px)', aspectRatio:'4/5', height:'auto', flexShrink:'0',
      filter:'drop-shadow(0 2px 3px #111522)'});
    status.before(row);
    row.append(badge, status);
    bossBadges.set(status, badge);
  }
  if (badge.dataset.illustration === key) return;
  badge.dataset.illustration = key;
  badge.hidden = !paintIllustratedPortrait(badge, key, () => { badge.hidden = false; });
}

function ensure() {
  if (renderer || failed) return renderer;
  try {
    stage = document.createElement('canvas');
    stage.setAttribute('aria-hidden', 'true');
    Object.assign(stage.style, {position:'fixed', left:'-10000px', top:'0', width:W+'px', height:H+'px', pointerEvents:'none'});
    document.body.append(stage);
    renderer = createRenderer(stage);
  } catch { failed = true; renderer = null; }
  return renderer;
}
function shade(hex, k) {
  const c = hexColor(hex);
  return [c[0]*k, c[1]*k, c[2]*k];
}
// Keep the weapon to one side of the portrait on a narrow canvas. Both
// views share one pose so turning the preview also turns the weapon.
const showcase={
  sword:{yaw:.16,offset:-.07,elevation:-.50},
  greatsword:{yaw:.19,offset:-.07,elevation:-.39},
  bow:{yaw:-.61,offset:-.08,armYaw:-.30,spread:-.23,pitch:.10,roll:.37},
  wand:{yaw:.54,offset:.10,armYaw:.10,spread:.34,pitch:.12,roll:-.53},
  scales:{yaw:.47,offset:.16,armYaw:.10,spread:.27,pitch:.12,roll:-.68}
};
export function paintEquipmentPreview(target,actor,back){
  if(!target)return false;
  const model={role:'hero',reducedMotion:true,peaceful:!actor.look?.weapon,...actor};
  const pose=legendPalette(model.look?.weapon)&&showcase[model.weapon];
  if(pose){
    model.showcase=pose;
    const yaw=pose.yaw+(back?Math.PI:0);
    return paintModelPortrait(target,model,'#c9b48a',0,[1.10,2.74,yaw,back?-pose.offset:pose.offset],true);
  }
  const yaw=back?Math.PI-.48:-.56;
  const view=model.weapon==='greatsword'&&back?[1.18,2.86,yaw]:[1.07,2.50,yaw];
  return paintModelPortrait(target,model,'#c9b48a',0,view,true);
}

function paintModelPortrait(target,actor,tone,t,view,whole=false){
  const r = ensure();
  if (!r) return false;
  const [cy, size, yaw, cx=0] = view;
  const model = {phase:0, move:0, attack:0, hit:0, dash:0, windup:0, charge:0, x:0, z:0, modelScale:1, ...actor, angle:yaw};
  const glow = hexColor(tone);
  r.render({x:cx, y:cy, z:0, size, direction:[.22, .18, 1], setting:0, clear:whole?[.09,.095,.12]:shade(tone,.16)},whole?'equipment-preview':'portrait',g=>{
    if(whole){
      g.taper(0,-.066,0,.66,.66,.112,'#463b3e',16);
      g.taper(0,-.014,0,.65,.667,.024,'#786049',16);
    }
  },
    g => drawModel(g, model, t), null, null, {
      sprites:sb => {
        const intensity=whole?.13:.55;
        sb.billboard(0, cy + size*.12, -1.2, size*1.5, 'glow', packColor(glow[0]*intensity, glow[1]*intensity, glow[2]*intensity, 0));
        if(!whole)sb.billboard(0, cy + size*.12, -1.3, size*1.25, 'halo', packColor(glow[0]*.2, glow[1]*.2, glow[2]*.2, 0), t*.2);
      },
      bloom:whole?.22:.6
    });
  const ctx = target.getContext('2d');
  if (!ctx) return false;
  if (target.width !== W || target.height !== H) { target.width = W; target.height = H; }
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(stage, 0, 0, stage.width, stage.height, 0, 0, W, H);
  return true;
}
