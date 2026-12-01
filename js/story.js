'use strict';
// ───────── 스토리 연출: 장면 그림 + 타자기 대사 + 편지 두루마리 + 전투 자막 ─────────
const N = text => ({ who: 'narr', text }), V = text => ({ who: 'voice', text }), Hr = text => ({ who: 'hero', text }), Bs = text => ({ who: 'boss', text });

G.STORY = {
  // 부르심을 받은 이는 목자 요한. 주인공은 그 편지를 들은 이름 없는 한 성도.
  prologue: [
    { paint: 'spirit', music: 'title', lines: [
      N('주의 날, 늙은 목자 요한이 성령에 감동되었다. (계 1:10)'),
      N('그때 등 뒤에서 나팔 소리 같은 큰 음성이 그를 불렀다. (계 1:10)')] },
    { paint: 'lamps', lines: [
      N('요한이 돌아서자, 일곱 금 촛대 사이에 인자 같은 이가 서 계셨다. (계 1:12-13)'),
      V('두려워하지 말라. 나는 처음이요 마지막이니. (계 1:17)'),
      V('네가 본 것을 두루마리에 써서 일곱 교회에 보내라. (계 1:11)'),
      N('부르심을 입은 이는 그 목자, 요한이었다.')] },
    { paint: 'gather', lines: [
      N('얼마 뒤, 에베소의 어느 작은 집. 등잔 아래 성도들이 모였다.'),
      N('요한이 보낸 두루마리가 그들 앞에서 소리 내어 읽혔다. (계 1:3)'),
      N('그 가운데, 이름 없는 한 성도가 앉아 있었다.'),
      N('사도도, 선지자도, 장로도 아닌 — 그저 말씀을 들은 한 사람.'),
      V('귀 있는 자는 성령이 교회들에게 하시는 말씀을 들을지어다. (계 2:7)'),
      V('이기는 그에게는 생명나무의 열매를 주어 먹게 하리라. (계 2:7)'),
      N('그 약속은 사도에게만이 아니라, "이기는 그에게" 주어진 것이었다.')] },
    { paint: 'call', lines: [
      N('일곱 교회는 저마다의 싸움 속에 있었다.'),
      N('처음 사랑을 잃은 교회, 환난에 갇힌 교회, 거짓에 흔들리는 교회, 미지근한 교회…'),
      N('읽는 자와 듣는 자와 그 가운데 기록한 것을 지키는 자들은 복이 있나니 (계 1:3)'),
      N('한 성도가 길을 나선다. 들은 말씀을 지키기 위하여.')] },
  ],
  seals: [
    { paint: 'seals', music: 'map', lines: [
      N('두루마리의 다음 말씀이 읽혔다. 어린 양이 일곱 인 가운데 하나를 떼실 때… (계 6:1)'),
      N('흰 말, 붉은 말, 검은 말, 청황색 말 — 땅 위에 임할 일들이 차례로 기록되어 있었다. (계 6:2-8)'),
      N('성도는 그 말씀을 묵상하며, 이제부터 들고 싸울 무기를 고른다.')] },
  ],
  ending: [
    { paint: 'abyss', music: 'victory', lines: [
      N('큰 용, 곧 옛 뱀이 붙잡혀 무저갱에 결박되었다. (계 20:2-3)'),
      N('어린 양의 피와 증언하는 말씀으로 이긴 이들 가운데, 그 성도도 서 있었다. (계 12:11)')] },
    { paint: 'city', lines: [
      N('두루마리에 기록된 그대로, 새 하늘과 새 땅이 열렸다. (계 21:1)'),
      N('거룩한 성 새 예루살렘이 하늘에서 내려오고 있었다. (계 21:2)'),
      V('보라, 내가 만물을 새롭게 하노라. (계 21:5)')] },
    { paint: 'river', lines: [
      N('다시는 사망이 없고, 애통하는 것도, 아픈 것도 다시 있지 않으리라. (계 21:4)'),
      N('생명수의 강 좌우에 생명나무가 열매를 맺었다 — 에베소의 등잔 아래서 들었던 바로 그 약속. (계 22:1-2)'),
      N('이름 없던 한 성도의 이름이, 어린 양의 생명책에 기록되어 있었다. (계 21:27)'),
      V('이기는 자는 이것들을 상속으로 받으리라. (계 21:7)'),
      N('We Are Overcome — 우리는 이기는 자들이다.')] },
  ],
};

G.BOSS_TALK = {
  ephesus: { intro: [Bs('수고? 인내? 그런 건 필요 없다. 행위는 자유다!'), Hr('처음 사랑을 버린 자유는 자유가 아니다.'), V('네가 어디서 떨어졌는지 생각하고 회개하라. (계 2:5)')], rage: '니골라당의 행위를 막을 수는 없다!', defeat: '처음… 사랑…이라니…' },
  smyrna: { intro: [Bs('열흘 동안의 환난이다. 너도 옥에 던져 주마!'), Hr('가난해도 나는 실상 부요한 자다.'), V('죽도록 충성하라. (계 2:10)')], rage: '열흘은 아직 끝나지 않았다!', defeat: '생명의 면류관… 이 빛은…' },
  pergamum: { intro: [Bs('작은 걸림돌 하나면 충분하지. 먹고 즐기라고!'), Hr('나는 그분의 이름을 굳게 잡는다.'), V('회개하라. 내 입의 검으로 싸우리라. (계 2:16)')], rage: '사탄의 권좌가 여기 있다!', defeat: '흰 돌에… 새 이름이…' },
  thyatira: { intro: [Bs('깊은 것을 알고 싶지 않니? 내 말만 들으면 돼~'), Hr('사탄의 깊은 것은 알고 싶지 않다.'), V('나는 사람의 뜻과 마음을 살피는 자라. (계 2:23)')], rage: '감히 나를 거부해?!', defeat: '새벽별이… 떠오르는구나…' },
  sardis: { intro: [Bs('나는 살아 있다. 모두 그렇게 말하지.'), Hr('이름만 살아 있는 자여, 이제 깨어나라.'), V('너는 일깨어 남은 바를 굳건하게 하라. (계 3:2)')], rage: '도둑같이 너를 덮치리라!', defeat: '흰 옷… 나도 입을 수 있었을까…' },
  philadelphia: { intro: [Bs('그 열린 문, 내가 닫아 주마!'), Hr('그분이 여신 문은 아무도 닫을 수 없다.'), V('네가 작은 능력으로 내 말을 지켰도다. (계 3:8)')], rage: '회당의 거짓이 진실이 되리라!', defeat: '문이… 여전히 열려 있다니…' },
  laodicea: { intro: [Bs('금이 있는데 무엇이 더 필요하지? 미지근하게 살아라.'), Hr('불로 연단한 금을 사겠다. 나는 뜨겁게 살겠다.'), V('볼지어다, 내가 문 밖에 서서 두드리노니. (계 3:20)')], rage: '부요한 내가 질 리 없다!', defeat: '나는… 가련하고… 벌거벗었구나…' },
  inner: { intro: [Bs('너는 결국 나야. 옛 습관, 옛 욕심, 옛 두려움.'), Hr('옛 사람은 이미 십자가에 못 박혔다.'), V('심령이 새롭게 되어 새 사람을 입으라. (엡 4:23-24)')], rage: '나를 벗어날 수는 없어!', defeat: '그래… 이제 너는… 새 사람이구나.' },
  babylon: { intro: [Bs('나는 여왕으로 앉은 자, 결코 애통하지 않으리라!'), Hr('무너졌도다, 큰 성 바벨론이여.'), V('내 백성아, 거기서 나오라. (계 18:4)')], rage: '한 시간 만에… 이럴 수는 없다!', defeat: '내 사치가… 한 시간에…' },
  heaven: { intro: [Bs('하늘에서 쫓겨났으나 아직 끝나지 않았다!'), Hr('어린 양의 피와 증언하는 말씀으로 이긴다. (계 12:11)'), V('나는 알파와 오메가요, 처음과 마지막이라. (계 22:13)')], rage: '내 때가 얼마 남지 않았음을 안다!', defeat: '무저갱으로… 결박되는구나…' },
};
G.MERCHANT_LINES = ['어서 오게, 순례자. 길이 험하지?', '값은 정직하게 받네. …대부분은.', '바벨론 상인들과 나를 같이 보진 말게.', '물약 하나쯤은 꼭 챙기게나.', '그 갑옷… 혹시 전신갑주의 일부 아닌가?', '금은 쌓아 두라고 있는 게 아니라네.'];

// ───────── 장면 그림 ─────────
const PAINT = {};
const sky = (ctx, stops) => { const g = ctx.createLinearGradient(0, 0, 0, G.H); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); };
const starsP = (ctx, t, n = 150, hMax = 0.7) => { ctx.fillStyle = '#fff6dd'; for (let i = 0; i < n; i++) { const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * G.W, y = (Math.sin(i * 47.3 + 1.3) * 0.5 + 0.5) * G.H * hMax; ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + i)); ctx.fillRect(x, y, 1.7, 1.7); } ctx.globalAlpha = 1; };
const rays = (ctx, x, y, n, len, col, t, a = 0.18) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(t * 0.05); for (let i = 0; i < n; i++) { ctx.rotate(G.TAU / n); ctx.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * 2 + i)); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -len * 0.06); ctx.lineTo(len, len * 0.06); ctx.closePath(); ctx.fill(); } ctx.restore(); };
const vign = (ctx, a = 0.7) => { const g = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.3, G.W / 2, G.H / 2, G.H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); };
const lampstand = (ctx, x, y, s, t, seed) => {
  ctx.fillStyle = '#c9a24e'; ctx.strokeStyle = '#2a1a08'; ctx.lineWidth = 2;
  ctx.fillRect(x - 3 * s, y - 70 * s, 6 * s, 70 * s); ctx.strokeRect(x - 3 * s, y - 70 * s, 6 * s, 70 * s);
  ctx.beginPath(); ctx.ellipse(x, y, 18 * s, 6 * s, 0, 0, G.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 72 * s); ctx.lineTo(x + 14 * s, y - 72 * s); ctx.lineTo(x + 8 * s, y - 62 * s); ctx.lineTo(x - 8 * s, y - 62 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  G.isoFlame(ctx, x, y - 73 * s, 1.1 * s, t, '#ffb04a', seed);
};
const horse = (ctx, x, y, s, t, col, glow) => {
  const g = t * 9;
  G.glow(ctx, x, y - 40 * s, 90 * s, glow, 0.4);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.strokeStyle = '#0a0608'; ctx.lineWidth = 3;
  for (const [lx, ph] of [[-30, 0], [-18, Math.PI], [22, Math.PI * 0.5], [34, Math.PI * 1.5]]) { ctx.beginPath(); ctx.moveTo(lx, -40); ctx.lineTo(lx + Math.sin(g + ph) * 12, -6 + Math.max(0, Math.cos(g + ph)) * -6); ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.stroke(); }
  ctx.lineWidth = 3; ctx.strokeStyle = '#0a0608';
  ctx.beginPath(); ctx.ellipse(0, -48, 44, 20, -0.05, 0, G.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -58); ctx.quadraticCurveTo(48, -86, 58, -92); ctx.lineTo(74, -84); ctx.lineTo(70, -74); ctx.lineTo(56, -76); ctx.quadraticCurveTo(48, -62, 40, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-42, -54); ctx.quadraticCurveTo(-64, -60 + Math.sin(g) * 6, -70, -40); ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(62, -86, 2.5, 0, G.TAU); ctx.fill();
  ctx.restore();
};
PAINT.patmos = (ctx, t, li) => {
  sky(ctx, ['#070a22', '#1d1840', '#3a2348']); starsP(ctx, t);
  G.glow(ctx, 990, 150, 170, '#cfd8ff', 0.35); G.ell(ctx, 990, 150, 38, 38, '#eef1ff', null);
  const sg = ctx.createLinearGradient(0, 430, 0, 720); sg.addColorStop(0, '#1b2a4a'); sg.addColorStop(1, '#05070f'); ctx.fillStyle = sg; ctx.fillRect(0, 430, G.W, 290);
  ctx.strokeStyle = 'rgba(200,215,255,0.2)'; ctx.lineWidth = 2;
  for (let i = 0; i < 30; i++) { const y = 445 + i * 9.5, x = ((i * 173) % 1280) + Math.sin(t * 0.8 + i) * 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60 + (i % 3) * 30, y); ctx.stroke(); }
  G.glow(ctx, 990, 520, 140, '#9fb0ff', 0.22);
  ctx.fillStyle = '#04050b'; ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(170, 420, 380, 465); ctx.quadraticCurveTo(480, 438, 570, 500); ctx.quadraticCurveTo(650, 545, 720, 620); ctx.lineTo(720, 720); ctx.lineTo(0, 720); ctx.fill();
  const jx = 372, jy = 462;
  G.glow(ctx, jx + 34, jy - 8, 70 + Math.sin(t * 7) * 5, '#ffb04a', 0.6);
  ctx.fillStyle = '#0b0b16'; ctx.beginPath(); ctx.moveTo(jx - 24, jy); ctx.quadraticCurveTo(jx - 26, jy - 46, jx - 6, jy - 54); ctx.lineTo(jx + 10, jy - 52); ctx.quadraticCurveTo(jx + 24, jy - 30, jx + 26, jy); ctx.fill();
  ctx.beginPath(); ctx.arc(jx + 2, jy - 64, 12, 0, G.TAU); ctx.fill();
  ctx.fillStyle = '#e8d9b0'; ctx.fillRect(jx + 12, jy - 30, 22, 14); G.isoFlame(ctx, jx + 40, jy - 4, 0.5, t, '#ffb04a', 3);
  if (li >= 2) rays(ctx, 640, -40, 14, 900, '#fff1c2', t, 0.12);
  vign(ctx, 0.6);
};
// 성령에 감동됨: 어둠 속에서 위로부터 쏟아지는 빛과 나팔 소리의 울림
PAINT.spirit = (ctx, t, li) => {
  sky(ctx, ['#05040a', '#120c1c', '#1c1226']);
  rays(ctx, 640, -80, 16, 980, '#fff1c2', t, 0.07 + li * 0.05);
  G.glow(ctx, 640, 120, 420, '#ffe2a0', 0.22 + li * 0.1);
  for (let i = 0; i < 46; i++) { const k = (t * 0.06 + i / 46) % 1, x = 640 + Math.sin(i * 7.3 + t * 0.4) * (120 + (i % 9) * 60), y = 720 - k * 760; ctx.globalAlpha = (1 - k) * 0.7; G.glow(ctx, x, y, 8, '#ffe9b0', 0.8); }
  ctx.globalAlpha = 1;
  if (li >= 1) for (let r = 0; r < 4; r++) { const k = ((t * 0.6 + r / 4) % 1); ctx.strokeStyle = `rgba(255,236,190,${(1 - k) * 0.35})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(640, 460, 80 + k * 520, (80 + k * 520) * 0.32, 0, 0, G.TAU); ctx.stroke(); }
  vign(ctx, 0.7);
};
PAINT.lamps = (ctx, t, li) => {
  sky(ctx, ['#0a0608', '#1a0f0a', '#0a0608']);
  rays(ctx, 640, 330, 18, 820, '#ffd78a', t, 0.1 + li * 0.03);
  G.glow(ctx, 640, 330, 380, '#ffcf7a', 0.35);
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.14), x = 640 + Math.cos(a) * 480, y = 560 + Math.sin(a) * 150; lampstand(ctx, x, y, 1.25, t, i); }
  const fx = 640, fy = 600;
  ctx.save(); ctx.globalAlpha = Math.min(1, 0.4 + li * 0.3);
  const rg = ctx.createLinearGradient(fx - 70, 0, fx + 70, 0); rg.addColorStop(0, '#fffaf0'); rg.addColorStop(1, '#e8dcc0');
  ctx.fillStyle = rg; ctx.strokeStyle = '#3a2a14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(fx - 26, fy - 250); ctx.quadraticCurveTo(fx - 80, fy - 120, fx - 88, fy); ctx.lineTo(fx + 88, fy); ctx.quadraticCurveTo(fx + 80, fy - 120, fx + 26, fy - 250); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e6c25a'; ctx.fillRect(fx - 40, fy - 205, 80, 12);
  G.glow(ctx, fx, fy - 280, 90, '#ffffff', 0.9); G.ell(ctx, fx, fy - 280, 30, 32, '#fffdf5', '#3a2a14', 3);
  for (const ex of [-10, 10]) G.glow(ctx, fx + ex, fy - 282, 10, '#ff8a2a', 1);
  const hx = fx + 120, hy = fy - 230;
  ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx + 30, fy - 220); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineCap = 'butt';
  for (let i = 0; i < 7; i++) { const a = t * 1.2 + i * G.TAU / 7, sx = hx + Math.cos(a) * 34, sy = hy - 20 + Math.sin(a) * 14; G.glow(ctx, sx, sy, 16, '#fff6c2', 0.9); ctx.fillStyle = '#fffbe6'; G.star(ctx, sx, sy, 6, t); }
  ctx.restore();
  vign(ctx, 0.75);
};
// 집에서 모인 교회: 장로가 두루마리를 읽고, 성도들이 듣는다 (계 1:3)
PAINT.gather = (ctx, t, li) => {
  sky(ctx, ['#1a0e0a', '#3a2216', '#2a170e']);
  ctx.fillStyle = '#4a2e1e'; ctx.fillRect(0, 470, G.W, 250);
  for (let x = 40; x < G.W; x += 300) { ctx.fillStyle = '#24140c'; ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x, 190); ctx.quadraticCurveTo(x + 120, 90, x + 240, 190); ctx.lineTo(x + 240, 470); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a3a26'; ctx.fillRect(x - 14, 160, 14, 310); }
  const lamp = (x, y, s) => { G.glow(ctx, x, y, 90 * s + Math.sin(t * 5 + x) * 6, '#ffb45a', 0.55); ctx.fillStyle = '#c8823a'; ctx.beginPath(); ctx.ellipse(x, y + 6 * s, 12 * s, 5 * s, 0, 0, G.TAU); ctx.fill(); G.isoFlame(ctx, x + 8 * s, y + 2 * s, 0.4 * s, t, '#ffb04a', x); };
  lamp(250, 330, 1); lamp(1030, 330, 1); lamp(640, 420, 1.3);
  // 두루마리를 읽는 장로
  const rx = 640, ry = 470; G.glow(ctx, rx, ry - 90, 120, '#ffd8a0', 0.35);
  ctx.fillStyle = '#1a0f0a'; ctx.beginPath(); ctx.moveTo(rx - 34, ry); ctx.quadraticCurveTo(rx - 40, ry - 90, rx - 10, ry - 112); ctx.lineTo(rx + 12, ry - 110); ctx.quadraticCurveTo(rx + 40, ry - 80, rx + 36, ry); ctx.fill();
  ctx.beginPath(); ctx.arc(rx, ry - 128, 17, 0, G.TAU); ctx.fill();
  ctx.fillStyle = '#efe0b8'; ctx.fillRect(rx - 40, ry - 92, 80, 26); ctx.fillStyle = '#c8a870'; ctx.fillRect(rx - 46, ry - 95, 8, 32); ctx.fillRect(rx + 38, ry - 95, 8, 32);
  ctx.fillStyle = 'rgba(90,60,30,0.6)'; for (let i = 0; i < 4; i++) ctx.fillRect(rx - 32, ry - 86 + i * 5, 64 - (i % 2) * 14, 1.6);
  // 듣는 성도들 (뒷모습)
  const sit = (x, y, s, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, 30 * s, 40 * s, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 30 * s, y - 1, 60 * s, 30 * s); ctx.beginPath(); ctx.arc(x, y - 52 * s, 17 * s, 0, G.TAU); ctx.fill(); };
  for (let i = 0; i < 6; i++) sit(170 + i * 190 + (i > 2 ? 60 : 0), 600 + (i % 2) * 14, 1.05, '#120a07');
  // 이름 없는 한 성도 (주인공) — 말씀이 들릴 때 빛이 비침
  const hx = 455, hy = 545, lit = Math.min(1, Math.max(0, (li - 1.5) / 2));
  if (lit > 0) { G.glow(ctx, hx, hy - 120, 160, '#fff1c8', 0.35 * lit); rays(ctx, hx, -80, 6, 900, '#fff1c2', t, 0.06 * lit); }
  G.drawChibi2D(ctx, { x: hx, y: hy, cls: 'base', view: 'back', t, scale: 2.1 });
  vign(ctx, 0.6);
};
PAINT.call = (ctx, t, li) => {
  sky(ctx, ['#1c1030', '#5a2a40', '#d0703a', '#f0b05a']);
  G.glow(ctx, 640, 470, 260, '#ffcf7a', 0.4);
  for (const [y, c, amp] of [[430, '#3a1d2e', 40], [470, '#24121f', 30]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, G.H); for (let x = 0; x <= G.W; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.01 + y) * amp); ctx.lineTo(G.W, G.H); ctx.fill(); }
  for (let i = 0; i < 7; i++) { const x = 120 + i * 120 + Math.sin(i) * 20, y = 470 + Math.sin(i * 2.1) * 18; G.glow(ctx, x, y, 26 + Math.sin(t * 3 + i) * 4, '#ffd27a', 0.7); ctx.fillStyle = '#fff1c2'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
  ctx.fillStyle = '#0c0610'; ctx.beginPath(); ctx.moveTo(800, 720); ctx.lineTo(850, 520); ctx.quadraticCurveTo(960, 490, 1080, 505); ctx.lineTo(1280, 520); ctx.lineTo(1280, 720); ctx.fill();
  G.drawChibi2D(ctx, { x: 960, y: 512, cls: G.game.run ? G.game.run.build.cls : 'base', view: 'left', t, scale: 2.2 });
  ctx.strokeStyle = 'rgba(255,230,200,0.25)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) { const x = ((i * 211 + t * 260) % 1400) - 60, y = 140 + (i * 53) % 420; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 50, y - 4); ctx.stroke(); }
  if (li >= 2) rays(ctx, 640, -60, 12, 900, '#fff1c2', t, 0.1);
  vign(ctx, 0.55);
};
PAINT.seals = (ctx, t) => {
  sky(ctx, ['#0b0710', '#1e1020', '#0b0710']);
  G.glow(ctx, 640, 230, 360, '#ffcf7a', 0.2);
  ctx.fillStyle = '#e8d6a8'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3; ctx.fillRect(250, 170, 780, 110); ctx.strokeRect(250, 170, 780, 110);
  for (const x of [240, 1040]) { ctx.fillStyle = '#7a5226'; ctx.fillRect(x - 12, 156, 24, 138); ctx.strokeRect(x - 12, 156, 24, 138); }
  const broken = Math.min(4, Math.floor(t * 1.1));
  for (let i = 0; i < 7; i++) {
    const x = 310 + i * 110, y = 225;
    G.ell(ctx, x, y, 24, 24, i < broken ? '#5a1414' : '#a52a2a', '#3a0a0a', 2.5);
    if (i < broken) { ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 14, y - 12); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x - 4, y + 16); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + 16, y - 6); ctx.stroke(); G.glow(ctx, x, y, 40, '#ffcf7a', 0.5); }
    else { ctx.fillStyle = '#f3d79a'; ctx.font = "800 18px 'Nanum Myeongjo', serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y + 1); }
  }
  const hs = [['#f4f1e8', '#fff6d0'], ['#c0392b', '#ff6a4a'], ['#1c1820', '#b18cff'], ['#9fbf98', '#6ee7b7']];
  hs.forEach(([c, gl], i) => { if (i >= broken) return; const x = 140 + i * 300 + Math.sin(t * 2 + i) * 10, y = 600 + Math.abs(Math.sin(t * 9 + i)) * -8; horse(ctx, x, y, 1.15, t + i, c, gl); });
  vign(ctx, 0.6);
};
PAINT.abyss = (ctx, t) => {
  sky(ctx, ['#05020a', '#200608', '#05020a']);
  ctx.save(); ctx.translate(640, 400);
  for (let i = 12; i > 0; i--) { ctx.rotate(0.12 + t * 0.02); ctx.fillStyle = `rgba(${40 + i * 10},${6 + i * 2},${12 + i * 2},0.5)`; ctx.beginPath(); ctx.ellipse(0, 0, i * 52, i * 22, 0, 0, G.TAU); ctx.fill(); }
  ctx.restore();
  const sink = Math.min(1, t / 6);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32, x = 640 + Math.cos(a) * 170, y = 330 + Math.sin(a) * 130 + sink * 220; ctx.globalAlpha = 1 - sink * 0.8; G.ell(ctx, x, y, 26, 22, '#3a0808', '#000', 2); G.glow(ctx, x + 8, y - 4, 14, '#ff3a2a', 0.9); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) { const a = i * G.TAU / 6 + 0.3; ctx.setLineDash([14, 8]); ctx.beginPath(); ctx.moveTo(640 + Math.cos(a) * 700, 400 + Math.sin(a) * 420); ctx.lineTo(640 + Math.cos(a) * 90, 400 + Math.sin(a) * 50); ctx.stroke(); }
  ctx.setLineDash([]);
  rays(ctx, 640, -80, 10, 700, '#fff1c2', t, 0.08);
  vign(ctx, 0.7);
};
PAINT.city = (ctx, t) => {
  sky(ctx, ['#fff6dc', '#ffd99a', '#a9d3ff', '#6e9fe0']);
  rays(ctx, 640, 120, 20, 900, '#ffffff', t, 0.16);
  for (let i = 0; i < 9; i++) { const x = (i * 173 + t * 12) % 1500 - 100, y = 470 + (i % 3) * 60; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(x, y, 120, 30, 0, 0, G.TAU); ctx.ellipse(x + 70, y - 14, 80, 26, 0, 0, G.TAU); ctx.fill(); }
  const cy = 360 - Math.min(80, t * 18);
  G.glow(ctx, 640, cy, 320, '#fff1c2', 0.6);
  ctx.fillStyle = '#e9c45a'; ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = 3;
  ctx.fillRect(470, cy - 140, 340, 200); ctx.strokeRect(470, cy - 140, 340, 200);
  const gems = ['#8fd4c8', '#3b6fd8', '#c9d6e0', '#2f9a5a', '#d8c8b8', '#c0392b', '#f2c94c', '#3fb3a0', '#88c050', '#c8a04a', '#5a3fa8', '#9a4ac8']; // 열두 기초석 (계 21:19-20)
  gems.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(460 + i * 30, cy + 40, 30, 24); ctx.strokeRect(460 + i * 30, cy + 40, 30, 24); });
  for (const tx of [450, 790]) { ctx.fillStyle = '#f1d27a'; ctx.fillRect(tx, cy - 210, 40, 250); ctx.strokeRect(tx, cy - 210, 40, 250); ctx.beginPath(); ctx.moveTo(tx - 6, cy - 210); ctx.lineTo(tx + 20, cy - 250); ctx.lineTo(tx + 46, cy - 210); ctx.closePath(); ctx.fillStyle = '#ffe9a8'; ctx.fill(); ctx.stroke(); G.glow(ctx, tx + 20, cy - 230, 40, '#ffffff', 0.6); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(480, cy - 130, 12, 180);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = '#f6dd8a'; ctx.fillRect(470 + i * 38, cy - 158, 22, 20); ctx.strokeRect(470 + i * 38, cy - 158, 22, 20); }
  for (let i = 0; i < 3; i++) { const gx = 520 + i * 120; ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.moveTo(gx - 18, cy + 40); ctx.lineTo(gx - 18, cy - 10); ctx.arc(gx, cy - 10, 18, Math.PI, 0); ctx.lineTo(gx + 18, cy + 40); ctx.fill(); G.glow(ctx, gx, cy + 10, 50, '#ffffff', 0.7); }
  vign(ctx, 0.25);
};
PAINT.river = (ctx, t, li) => {
  sky(ctx, ['#fffbe8', '#d6f0c8', '#7fc07a', '#3f7a46']);
  G.glow(ctx, 640, 60, 260, '#ffffff', 0.9);
  ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.moveTo(610, 80); ctx.quadraticCurveTo(560, 300, 640, 420); ctx.quadraticCurveTo(720, 560, 600, 720); ctx.lineTo(820, 720); ctx.quadraticCurveTo(860, 560, 720, 420); ctx.quadraticCurveTo(650, 300, 670, 80); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) { const k = ((i * 0.07 + t * 0.08) % 1), y = 80 + k * 640, x = 640 + Math.sin(k * 5) * 60 + Math.sin(i * 3) * 30; ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, G.TAU); ctx.fill(); }
  ctx.restore();
  for (const [x, y, s] of [[380, 430, 1.1], [900, 440, 1.15], [260, 560, 1.4], [1030, 570, 1.35], [470, 300, 0.8], [800, 300, 0.8]]) {
    ctx.fillStyle = '#6b4a2c'; ctx.fillRect(x - 8 * s, y - 10 * s, 16 * s, 70 * s);
    ctx.fillStyle = '#2f6b3a'; ctx.beginPath(); ctx.arc(x, y - 30 * s, 62 * s, 0, G.TAU); ctx.fill(); ctx.fillStyle = '#3f8a4a'; ctx.beginPath(); ctx.arc(x - 16 * s, y - 44 * s, 40 * s, 0, G.TAU); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 44 * s * ((i % 4) / 4 + 0.2); G.ell(ctx, x + Math.cos(a) * r, y - 30 * s + Math.sin(a) * r * 0.8, 4.5 * s, 4.5 * s, ['#ff7a5a', '#ffcf4d', '#c77dff', '#ff9ad5'][i % 4], null); }
  }
  if (li >= 3) {
    ctx.font = "800 64px 'Nanum Myeongjo', serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(40,24,8,0.8)'; ctx.strokeText('We Are Overcome', 640, 200); ctx.fillStyle = '#fff3c8'; ctx.fillText('We Are Overcome', 640, 200);
  }
  vign(ctx, 0.25);
};

// ───────── 엔진 ─────────
G.story = {
  a: null,
  play(scenes, done) {
    this.a = { scenes, si: 0, li: 0, shown: 0, full: '', st: 0, done };
    G.game.storyPrev = G.game.mode === 'story' ? 'map' : G.game.mode; G.game.mode = 'story';
    if (scenes[0].music) G.music.play(scenes[0].music);
    this.renderLine();
  },
  get scene() { return this.a ? this.a.scenes[this.a.si] : null; },
  speaker(l) {
    if (l.who === 'voice') return { name: '인자 같은 이', color: '#f6d36b' };
    if (l.who === 'hero') { const c = G.game.run ? G.CLASSES[G.game.run.build.cls] : G.CLASSES.base; return { name: c.name, color: '#9fd0ff' }; }
    if (l.who === 'boss') { const W = G.game.world, d = W && W.boss ? W.boss.def : null; return { name: d ? d.name : '???', color: d ? d.a : '#ff8a8a' }; }
    return { name: '', color: '#fff' };
  },
  renderLine() {
    const l = this.scene.lines[this.a.li], sp = this.speaker(l), narr = l.who === 'narr';
    G.ui.show(`<div class="story-root" data-act="adv"><button class="btn small story-skip" data-act="skip">건너뛰기 ▶▶</button>
      <div class="story-box ${narr ? 'narr' : ''}">${narr ? '' : `<div class="sb-name" style="color:${sp.color}">${G.esc(sp.name)}</div>`}<div class="sb-text" id="sbText"></div><div class="sb-next">▼</div></div></div>`,
      { adv: () => this.adv(), skip: () => this.finish() }, null);
    document.getElementById('ui').classList.add('story-on');
    this.a.shown = 0; this.a.full = l.text;
  },
  update(dt) {
    const a = this.a; if (!a) return;
    a.st += dt;
    if (a.shown < a.full.length) { a.shown = Math.min(a.full.length, a.shown + dt * 30); const el = document.getElementById('sbText'); if (el) el.textContent = a.full.slice(0, Math.floor(a.shown)); }
    const I = G.input;
    if (I.hit('Space') || I.hit('Enter') || I.hit('KeyE') || I.phit(0) || I.phit(2) || G.touch.hit('interact')) this.adv();
    else if (I.hit('Escape') || I.phit(9) || I.phit(1)) this.finish();
  },
  adv() {
    const a = this.a; if (!a) return;
    if (a.shown < a.full.length) { a.shown = a.full.length; const el = document.getElementById('sbText'); if (el) el.textContent = a.full; return; }
    a.li++;
    if (a.li >= this.scene.lines.length) {
      a.si++; a.li = 0; a.st = 0;
      if (a.si >= a.scenes.length) return this.finish();
      if (this.scene.music) G.music.play(this.scene.music);
    }
    G.sfx('ui'); this.renderLine();
  },
  finish() {
    const a = this.a; if (!a) return;
    this.a = null; G.ui.hide(); G.game.mode = G.game.storyPrev || 'title';
    if (a.done) a.done();
  },
  draw(ctx) {
    const s = this.scene; if (!s) return;
    if (G.illustration?.story(ctx, s.paint, this.a.st)) return;
    if (s.paint && PAINT[s.paint]) PAINT[s.paint](ctx, this.a.st, this.a.li);
    else if (G.game.world) {
      G.game.world.draw(ctx);
      ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, G.W, 64); ctx.fillRect(0, G.H - 40, G.W, 40);
    }
  },
  // 교회 편지 두루마리 (계 2-3장)
  letter(stage, done) {
    G.game.mode = 'menu';
    const sp = stage.special, close = () => { G.ui.hide(); if (G.game.world) G.game.mode = 'play'; if (done) done(); };
    const body = sp
      ? `<p>${stage.praise}</p><p><b class="r">${stage.rebuke}</b></p><p><b class="o">말씀</b> ${stage.overcome}</p>`
      : `<p><b class="g">칭찬</b> ${stage.praise}</p><p><b class="r">책망</b> ${stage.rebuke}</p><p><b class="o">이기는 그에게는</b> ${stage.overcome}</p>`;
    G.ui.show(`<div class="screen"><div class="letter"><div class="lv">${stage.verse} · ${sp ? '두루마리의 말씀' : '요한이 보낸 편지'}</div>
      <h2>${sp ? stage.name : `${stage.name} 교회의 사자에게`}</h2>${body}<div class="wax">${stage.no}</div></div>
      <button class="btn primary" data-nav data-act="go">들은 말씀을 지키러 가기</button></div>`, { go: close }, close);
    G.sfx('card');
  },
};
// 전투 중 자막 (보스 분노·패배 대사)
G.World.prototype.say = function (name, text, color) { this.subtitle = { name, text, color: color || '#f3e3c3', until: this.time + 3.4 }; };
