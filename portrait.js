import {createRenderer} from './renderer.js';
import {drawModel} from './models.js';
import {hexColor, packColor} from './sprite-batch.js';
// The pilgrim uses painted artwork. Other speakers are drawn from the game's
// models on a small hidden canvas and copied into dialogue frames.
let stage = null, renderer = null, failed = false;
const W = 240, H = 300;

export function pilgrimPortraitImage(gender, look) {
  const id = gender === 'female' ? 'female' : 'male';
  const portraits = document.getElementById('pilgrimPortraits').content;
  const selector = `[data-pilgrim="${id}"]`;
  const base = portraits.querySelector(`${selector}:not([data-outfit], [data-expression])`);
  const armor = look?.armor;
  if (!armor) return base;

  let outfit = 'watchman';
  if (armor.rar === 'set') outfit = 'set';
  else if (armor.family === 'scout' || armor.family === 'cantor') outfit = armor.family;
  return portraits.querySelector(`${selector}[data-outfit="${outfit}"]`) ?? base;
}

export function setPilgrimPortraitImage(target, gender, look) {
  const image = pilgrimPortraitImage(gender, look);
  const source = image.getAttribute('src');
  if (target.getAttribute('src') === source) return;
  const outfit = image.dataset.outfit;
  if (outfit) target.dataset.outfit = outfit;
  else delete target.dataset.outfit;
  target.onerror = outfit ? () => setPilgrimPortraitImage(target, gender) : null;
  target.src = source;
}

export function setPilgrimPortraitExpression(target, gender, expression) {
  const overlay = target.nextElementSibling;
  const reset = () => {
    overlay.hidden = true;
    overlay.removeAttribute('src');
    delete target.dataset.expression;
  };
  if (expression !== 'alert' && expression !== 'resolved') { reset(); return; }
  const id = gender === 'female' ? 'female' : 'male';
  const portraits = document.getElementById('pilgrimPortraits').content;
  const image = portraits.querySelector(`[data-pilgrim="${id}"][data-expression="${expression}"]`);
  if (!image) { reset(); return; }
  const source = image.getAttribute('src');
  if (overlay.getAttribute('src') !== source) {
    overlay.onerror = reset;
    overlay.src = source;
  }
  overlay.hidden = false;
  target.dataset.expression = expression;
}

// Speakers are mapped to a model and a backdrop. Unknown names get no portrait.
const cast = {
  '인자 같은 이': {role:'radiant', tone:'#f6d38a'},
  '요한': {role:'john', tone:'#8fb6d9'},
  '길잡이 에스라': {role:'elder', tone:'#a8c49a', art:'ezra'},
  '대장장이 우리': {role:'smith', tone:'#e0905a', art:'uri'},
  '수련지기 하나냐': {role:'villager', tone:'#c4b68a', art:'hananiah'},
  '동쪽 다리의 파수꾼': {role:'villager', tone:'#9fb0b8', art:'guard'},
  '니골라': {role:'nicolas', tone:'#d06a6a'},
  '참소의 그림자': {role:'congregation', tone:'#8a7aa8'},
  '발람과 발락': {role:'balaam', tone:'#b07ab0'},
  '이세벨': {role:'jezebel', tone:'#d6729a'},
  '잠든 파수꾼': {role:'warden', tone:'#8a9aa8'},
  '빗장의 수호자': {role:'warden', tone:'#c9b27a'},
  '놋빛 파수꾼': {role:'warden', tone:'#c99a5a'},
  '옛 사람': {role:'old_self', tone:'#8d7aa8'},
  '큰 성 바벨론': {role:'harlot', tone:'#d9a25a'},
  '범죄한 네 천사': {role:'fallen_angel', tone:'#7a8ab8'},
  '부서진 형상': {role:'sin', tone:'#a06a8a', falseIncarnation:true, hp:1, maxHp:1},
  '죄의 근원 · 거짓 현신': {role:'sin', tone:'#a06a8a', falseIncarnation:true, hp:1, maxHp:1}
};
// Framing: [center height, frame height, yaw] at model scale 1.
const framing = {
  default:[1.66, 1.4, .32], old_self:[1.74, 1.22, .3], seer:[1.7, 1.4, .32],
  radiant:[1.82, 1.7, .25], john:[1.65, 1.55, .3], elder:[1.6, 1.5, .3], smith:[1.62, 1.55, .3], villager:[1.6, 1.5, .3],
  nicolas:[1.78, 1.55, .3], balaam:[1.78, 1.55, .3], warden:[1.45, 2.1, .35], congregation:[1.4, 2.4, .2],
  jezebel:[1.85, 1.7, .3], harlot:[1.3, 2.0, .25], fallen_angel:[1.5, 2.1, .25], sin:[1.4, 2.8, 0]
};
export function speakerPortrait(name, pilgrim) {
  if (!name) return null;
  if (name === '성도' || pilgrim && name === pilgrim) return {hero:true};
  for (const [key, value] of Object.entries(cast)) if (name === key || name.startsWith(key)) return value;
  if (/편지|교회의 사자/.test(name)) return cast['인자 같은 이'];
  return null;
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
// Draws `actor` into the 2D canvas `target`. `tone` tints the backdrop light.
export function paintPortrait(target, actor, tone = '#c9b48a', t = 0) {
  const r = ensure();
  if (!r || !target) return false;
  const [cy, size, yaw] = framing[actor.role] || framing.default;
  const model = {phase:0, move:0, attack:0, hit:0, dash:0, windup:0, charge:0, x:0, z:0, modelScale:1, ...actor, angle:yaw};
  const glow = hexColor(tone);
  r.render({x:0, y:cy, z:0, size, direction:[.22, .18, 1], setting:0, clear:shade(tone, .16)}, 'portrait', () => {},
    g => drawModel(g, model, t), null, null, {
      sprites:sb => {
        sb.billboard(0, cy + size*.12, -1.2, size*1.5, 'glow', packColor(glow[0]*.55, glow[1]*.55, glow[2]*.55, 0));
        sb.billboard(0, cy + size*.12, -1.3, size*1.25, 'halo', packColor(glow[0]*.2, glow[1]*.2, glow[2]*.2, 0), t*.2);
      },
      bloom:.6
    });
  const ctx = target.getContext('2d');
  if (target.width !== W || target.height !== H) { target.width = W; target.height = H; }
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(stage, 0, 0, stage.width, stage.height, 0, 0, W, H);
  return true;
}
