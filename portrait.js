import {createRenderer} from './renderer.js';
import {drawModel} from './models.js';
import {hexColor, packColor} from './sprite-batch.js';
import {paintIllustratedPortrait} from './vision-art.js';
// Speakers without an illustration use a small render of their current model.
let stage = null, renderer = null, failed = false;
const W = 240, H = 300;

function pilgrimPortraitImage(gender, look) {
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
  const outfit = image.dataset.outfit;
  if (outfit) target.dataset.outfit = outfit;
  else delete target.dataset.outfit;
  target.onerror = () => {
    if (outfit) {
      setPilgrimPortraitImage(target, gender);
      return;
    }
    const id = gender === 'female' ? 'female' : 'male';
    const backup = document.getElementById('dialoguePortraits')?.content.querySelector(`[data-stage-pilgrim="${id}"]`);
    const clear = () => {
      target.onerror = null;
      target.removeAttribute('src');
    };
    if (!backup) return clear();
    target.onerror = clear;
    target.src = backup.getAttribute('src');
  };
  if (target.getAttribute('src') !== source) target.src = source;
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

// Model and backdrop provide a portrait while the illustration is loading.
const cast = {
  '인자 같은 이': {role:'radiant', tone:'#f6d38a', illustration:'son'},
  '요한': {role:'john', tone:'#8fb6d9', art:'john'},
  '길잡이 에스라': {role:'elder', tone:'#a8c49a', art:'ezra'},
  '대장장이 우리': {role:'smith', tone:'#e0905a', art:'uri'},
  '수련지기 하나냐': {role:'villager', appearance:'trainer', tone:'#c4b68a', art:'hananiah'},
  '동쪽 다리의 파수꾼': {role:'villager', appearance:'watchman', tone:'#9fb0b8', art:'guard'},
  '니골라당의 그림자': {role:'nicolas', tone:'#d06a6a', illustration:'nicolas'},
  '안디바': {role:'antipas',tone:'#d1b679',art:'antipas'},
  '등잔지기': {role:'elder',tone:'#d6bb82',art:'lamp'},
  '물을 긷는 이': {role:'villager',appearance:'traveller',tone:'#9fc7c2',art:'water'},
  '은장색 데메드리오': {role:'warden',tone:'#d0b28a',art:'silver'},
  '박수 엘루마': {role:'seer',tone:'#b6a1eb',art:'elymas'},
  '참소의 그림자': {role:'congregation', tone:'#8a7aa8', illustration:'congregation'},
  '발람과 발락': {role:'balaam', tone:'#b07ab0', illustration:'balaam'},
  '발락': {role:'balak', tone:'#b07ab0', illustration:'balaam'},
  '발람': {role:'balaam', tone:'#b07ab0', illustration:'balaam'},
  '이세벨': {role:'jezebel', tone:'#d6729a', illustration:'jezebel'},
  '여자 이세벨': {role:'jezebel', tone:'#d6729a', illustration:'jezebel'},
  '잠든 파수꾼': {role:'warden', tone:'#8a9aa8', illustration:'sardis'},
  '빗장의 수호자': {role:'warden', tone:'#c9b27a', illustration:'philadelphia'},
  '문턱의 시험': {role:'warden', tone:'#c9b27a', illustration:'philadelphia'},
  '놋빛 파수꾼': {role:'warden', tone:'#c99a5a', illustration:'laodicea'},
  '미지근함의 그림자': {role:'warden', tone:'#c99a5a', illustration:'laodicea'},
  '옛 사람': {role:'old_self', tone:'#8d7aa8', bossIllustration:'oldSelf',art:'mirror'},
  '큰 성 바벨론': {role:'harlot', tone:'#d9a25a', illustration:'harlot'},
  '큰 음녀': {role:'harlot', tone:'#d9a25a', illustration:'harlot'},
  '열 뿔의 왕': {role:'ten_kings', tone:'#bf9a69', illustration:'kings'},
  '여덟째 왕': {role:'eighth_king', tone:'#d0846f', illustration:'eighth'},
  '범죄한 네 천사': {role:'fallen_angel', tone:'#7a8ab8', illustration:'angels'},
  '범죄한 천사': {role:'fallen_angel', tone:'#7a8ab8', illustration:'angels'},
  '큰 붉은 용': {role:'dragon', tone:'#d66857', illustration:'dragon'},
  '옛 뱀': {role:'serpent', tone:'#79a695', illustration:'serpent'},
  '부서진 형상': {role:'sin', tone:'#a06a8a', illustration:'incarnation', falseIncarnation:true, hp:1, maxHp:1},
  '죄의 근원 · 거짓 현신': {role:'sin', tone:'#a06a8a', illustration:'incarnation', falseIncarnation:true, hp:1, maxHp:1},
  '죄의 근원': {role:'sin', tone:'#cc725d', illustration:'sin', hp:1, maxHp:1}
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
  if (name === '성도' || name === '이름 없는 성도') return {hero:true};
  for (const [key, value] of Object.entries(cast)) if (name === key || name.startsWith(key)) return value;
  if (pilgrim && name === pilgrim) return {hero:true};
  if (/편지|교회의 사자/.test(name)) return cast['인자 같은 이'];
  return null;
}

const bossBadges = new WeakMap();
export function updateBossPortrait(status, name) {
  const actor = speakerPortrait(name);
  const key = actor?.bossIllustration || actor?.illustration;
  let badge = bossBadges.get(status);
  if (!key) {
    if (badge && !badge.hidden) badge.hidden = true;
    return;
  }
  if (!badge) {
    const row = document.createElement('div');
    Object.assign(row.style, {display:'flex', alignItems:'center', gap:'6px'});
    badge = document.createElement('canvas');
    badge.setAttribute('aria-hidden', 'true');
    Object.assign(badge.style, {width:'clamp(26px, 6.7cqh, 42px)', aspectRatio:'4/5', height:'auto', flexShrink:'0',
      border:'1px solid #c49a75', borderRadius:'5px', boxShadow:'0 2px 6px #111522'});
    status.before(row);
    row.append(badge, status);
    bossBadges.set(status, badge);
  }
  if (!badge.hidden && badge.dataset.illustration === key) return;
  badge.hidden = !paintIllustratedPortrait(badge, key);
  badge.dataset.illustration = badge.hidden ? '' : key;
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
  if (!target) return false;
  if (paintIllustratedPortrait(target, actor.illustration)) return true;
  return paintModelPortrait(target,actor,tone,t,framing[actor.role]||framing.default);
}

export function paintEquipmentPreview(target,actor,back){
  if(!target)return false;
  const model={role:'hero',reducedMotion:true,peaceful:!actor.look?.weapon,...actor};
  const yaw=back?Math.PI-.48:-.56;
  const view=model.weapon==='greatsword'&&back?[1.18,2.86,yaw]:[1.07,2.50,yaw];
  return paintModelPortrait(target,model,'#c9b48a',0,view,true);
}

function paintModelPortrait(target,actor,tone,t,view,whole=false){
  const r = ensure();
  if (!r) return false;
  const [cy, size, yaw] = view;
  const model = {phase:0, move:0, attack:0, hit:0, dash:0, windup:0, charge:0, x:0, z:0, modelScale:1, ...actor, angle:yaw};
  const glow = hexColor(tone);
  r.render({x:0, y:cy, z:0, size, direction:[.22, .18, 1], setting:0, clear:whole?[.09,.095,.12]:shade(tone,.16)},whole?'equipment-preview':'portrait',g=>{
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
