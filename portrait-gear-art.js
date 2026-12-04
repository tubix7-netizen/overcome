// Gear accents use the same 480 × 600 coordinates as the painted pilgrim plates.
function colorBetween(first, second, amount) {
  const channel = shift => Math.round(
    ((first >> shift) & 255) * (1 - amount) + ((second >> shift) & 255) * amount
  );
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

function colorValue(hex, fallback) {
  return /^#[\da-f]{6}$/i.test(hex ?? '') ? Number.parseInt(hex.slice(1), 16) : fallback;
}

function cssColor(value) {
  return '#' + value.toString(16).padStart(6, '0');
}

function paintColors(piece) {
  const metal = colorValue(piece.metal, 0xa87c54);
  const trim = colorValue(piece.trim, 0xe9bd79);
  const accent = colorValue(piece.accent, 0xc5965d);
  return {
    shadow: cssColor(colorBetween(metal, 0x2d1d21, .69)),
    metal: cssColor(colorBetween(metal, 0x9a603e, .21)),
    accent: cssColor(colorBetween(accent, 0x644139, .28)),
    trim: cssColor(colorBetween(trim, 0xe2a961, .31)),
    light: cssColor(colorBetween(trim, 0xe4ba85, .45)),
    midtone: cssColor(colorBetween(metal, 0x655249, .38))
  };
}

function shade(ctx, x, y, endX, endY, stops) {
  const gradient = ctx.createLinearGradient(x, y, endX, endY);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

function fill(ctx, color, trace) {
  ctx.beginPath();
  trace(ctx);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function stroke(ctx, color, width, trace) {
  ctx.beginPath();
  trace(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(ctx, color, x, y, rx, ry = rx) {
  fill(ctx, color, p => p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2));
}

function facet(ctx, x, y, width, height, colors) {
  fill(ctx, colors.shadow, p => {
    p.moveTo(x, y - height);
    p.lineTo(x + width, y);
    p.lineTo(x, y + height);
    p.lineTo(x - width, y);
  });
  fill(ctx, colors.accent, p => {
    p.moveTo(x, y - height + 2);
    p.lineTo(x + width - 2, y);
    p.lineTo(x, y + height - 2);
    p.lineTo(x - width + 2, y);
  });
  fill(ctx, colors.light, p => {
    p.moveTo(x, y - height + 3);
    p.lineTo(x, y + 1);
    p.lineTo(x - width + 3, y);
  });
}

function crownBand(ctx, colors) {
  fill(ctx, shade(ctx, -55, 0, 54, 12, [
    [0, colors.shadow], [.24, colors.metal], [.52, colors.midtone], [.7, colors.metal], [1, colors.shadow]
  ]), p => {
    p.moveTo(-69, 8);
    p.bezierCurveTo(-33, -5, 27, -8, 71, 4);
    p.lineTo(63, 13);
    p.bezierCurveTo(25, 4, -32, 8, -67, 18);
  });
  stroke(ctx, colors.trim, 1.3, p => {
    p.moveTo(-54, 7);
    p.bezierCurveTo(-20, -3, 24, -4, 51, 1);
  });
}

function lightningCrown(ctx, colors) {
  fill(ctx, shade(ctx, -63, -54, 50, 11, [
    [0, colors.shadow], [.42, colors.metal], [.7, colors.trim], [1, colors.shadow]
  ]), p => {
    p.moveTo(-68, 12);
    p.lineTo(-63, -21);
    p.lineTo(-42, -3);
    p.lineTo(-33, -39);
    p.lineTo(-12, -8);
    p.lineTo(1, -51);
    p.lineTo(17, -10);
    p.lineTo(43, -34);
    p.lineTo(48, -5);
    p.lineTo(67, -14);
    p.lineTo(68, 12);
  });
  crownBand(ctx, colors);
  facet(ctx, 4, -5, 12, 16, colors);
  facet(ctx, -40, 5, 6, 7, colors);
  facet(ctx, 46, 3, 6, 7, colors);
}

const hoodCloth = {
  cantor: ['#30263f', '#6b557c'],
  scout: ['#31291e', '#756447'],
  wayfarer: ['#514031', '#b49666'],
  dewHood: ['#253849', '#507f8c']
};

function paintedHood(ctx, family, colors) {
  const [dark, bright] = hoodCloth[family];
  const isWrap = family === 'wayfarer';
  const isCap = family === 'scout';
  const hem = isWrap || isCap ? 35 : 79;
  fill(ctx, shade(ctx, -84, -64, 61, 47, [[0, bright], [.46, bright], [1, dark]]), p => {
    p.moveTo(-83, hem);
    p.bezierCurveTo(-102, 30, -102, -37, -60, -66);
    p.bezierCurveTo(-26, -91, 29, -82, 62, -57);
    p.bezierCurveTo(86, -37, 94, 19, 81, hem - 6);
    p.bezierCurveTo(65, 42, 63, 24, 63, 10);
    p.bezierCurveTo(28, -5, -34, -3, -63, 14);
    p.bezierCurveTo(-72, 29, -71, 56, -83, hem);
  });
  stroke(ctx, colors.shadow, 2, p => {
    p.moveTo(-82, 36);
    p.bezierCurveTo(-80, 6, -64, -12, -35, -19);
    p.bezierCurveTo(0, -27, 36, -23, 63, -8);
  });
  ctx.save();
  ctx.globalAlpha = .55;
  stroke(ctx, colors.trim, 2, p => {
    p.moveTo(-73, -49);
    p.bezierCurveTo(-41, -74, 18, -75, 52, -49);
  });
  if (isWrap) {
    stroke(ctx, colors.trim, 2.5, p => {
      p.moveTo(-84, -20);
      p.quadraticCurveTo(-29, -55, 71, -32);
      p.moveTo(-88, -6);
      p.quadraticCurveTo(-17, -43, 79, -22);
    });
  } else if (isCap) {
    fill(ctx, colors.accent, p => {
      p.moveTo(-71, -23);
      p.quadraticCurveTo(-106, -45, -100, -82);
      p.quadraticCurveTo(-81, -62, -66, -29);
    });
  }
  ctx.restore();
  crownBand(ctx, colors);
  if (!isWrap && !isCap) facet(ctx, 6, 8, 6, 8, colors);
}

function platedHelmet(ctx, piece, colors) {
  const gold = piece.rar === 'set';
  const heavy = !piece.trophy && piece.family === 'warder';
  fill(ctx, shade(ctx, -72, -42, 75, 10, [
    [0, colors.midtone], [.17, colors.trim], [.32, colors.metal], [.60, colors.midtone], [1, colors.shadow]
  ]), p => {
    p.moveTo(-84, 14);
    p.bezierCurveTo(-93, -39, -59, -77, -12, -82);
    p.bezierCurveTo(30, -87, 83, -59, 86, 11);
    p.quadraticCurveTo(12, -10, -84, 14);
  });
  fill(ctx, colors.midtone, p => {
    p.moveTo(5, -81);
    p.bezierCurveTo(28, -84, 69, -57, 78, -19);
    p.quadraticCurveTo(34, -46, 4, -43);
  });
  stroke(ctx, colors.trim, 2.2, p => {
    p.moveTo(-69, -31);
    p.quadraticCurveTo(-51, -63, -24, -68);
  });
  stroke(ctx, colors.shadow, 2.4, p => {
    p.moveTo(3, -80);
    p.quadraticCurveTo(-9, -42, -2, -14);
  });
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    fill(ctx, shade(ctx, 66, 10, 86, 15, [[0, colors.metal], [.31, colors.midtone], [1, colors.shadow]]), p => {
      p.moveTo(62, 6);
      p.quadraticCurveTo(77, 2, 84, 12);
      p.quadraticCurveTo(80, 44, 67, gold || heavy ? 52 : 43);
      p.lineTo(62, 29);
    });
    ellipse(ctx, colors.trim, 73, 17, 2.6);
    if (heavy) ellipse(ctx, colors.trim, 72, 31, 2.1);
    ctx.restore();
  }
  if (piece.family === 'kindler' && !piece.trophy) {
    fill(ctx, colors.accent, p => {
      p.moveTo(-12, -30);
      p.bezierCurveTo(-16, -39, -7, -45, 1, -55);
      p.quadraticCurveTo(3, -43, 8, -44);
      p.quadraticCurveTo(19, -34, 10, -22);
      p.quadraticCurveTo(-6, -16, -12, -30);
    });
  }
  crownBand(ctx, colors);
  if (gold || piece.family === 'kindler' || piece.trophy || piece.imprint) facet(ctx, 2, 3, 7, 9, colors);
}

function headgear(ctx, piece, gender) {
  const colors = paintColors(piece);
  const family = piece.unique === 'dewHood' ? 'dewHood' : piece.family;
  ctx.save();
  ctx.translate(244, gender === 'female' ? 108 : 104);
  ctx.rotate(gender === 'female' ? -.045 : -.025);
  if (piece.unique === 'thunderCrown') lightningCrown(ctx, colors);
  else if (Object.hasOwn(hoodCloth, family) && !piece.trophy && piece.rar !== 'set') {
    paintedHood(ctx, family, colors);
  } else {
    platedHelmet(ctx, piece, colors);
  }
  ctx.restore();
}

function weaponGrip(ctx, shape, colors, unique) {
  const long = shape === 'greatsword';
  const shaft = shape === 'wand' || shape === 'bow' || shape === 'scales';
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(150, 258);
  ctx.quadraticCurveTo(49, 294, 0, 368);
  ctx.closePath();
  ctx.clip();
  ctx.translate(shape === 'bow' ? 53 : 61, 333);
  ctx.rotate(shape === 'bow' ? -.15 : -.23);
  const length = shape === 'wand' ? 111 : 84;
  const grip = shade(ctx, -6, 0, 7, 0, [
    [0, colors.shadow], [.4, '#74503b'], [.62, colors.metal], [1, colors.shadow]
  ]);
  if (shape === 'bow') {
    stroke(ctx, '#413023', 7, p => {
      p.moveTo(-2, 59);
      p.quadraticCurveTo(17, -41, -8, -99);
    });
    stroke(ctx, colors.trim, 2, p => {
      p.moveTo(-7, -95);
      p.quadraticCurveTo(13, -48, 3, -4);
    });
    stroke(ctx, '#a9895e', 1.25, p => {
      p.moveTo(-8, -96);
      p.lineTo(-6, 58);
    });
  } else {
    fill(ctx, grip, p => {
      p.moveTo(-7, 57);
      p.lineTo(-5, -length);
      p.lineTo(6, -length);
      p.lineTo(9, 54);
    });
    if (shaft) {
      if (shape === 'scales') {
        stroke(ctx, colors.metal, 4, p => {
          p.moveTo(-17, -length - 3);
          p.quadraticCurveTo(0, -length - 15, 17, -length - 5);
        });
        stroke(ctx, colors.trim, 1.4, p => {
          p.moveTo(-15, -length - 4);
          p.lineTo(-21, -length + 18);
          p.lineTo(-8, -length + 18);
          p.closePath();
        });
        ellipse(ctx, colors.metal, -14.5, -length + 18, 9, 3.5);
      } else {
        facet(ctx, 0, -length - 3, 8, 12, colors);
      }
    } else {
      const span = long ? 24 : 18;
      fill(ctx, colors.shadow, p => {
        p.moveTo(-span, -42);
        p.quadraticCurveTo(2, -31, span, -45);
        p.lineTo(span - 2, -52);
        p.quadraticCurveTo(1, -42, -span, -49);
      });
      stroke(ctx, colors.trim, 2, p => {
        p.moveTo(-span + 2, -47);
        p.quadraticCurveTo(-3, -41, span - 2, -49);
      });
      for (let y = -75; y < -49; y += 7) {
        stroke(ctx, '#2c2527', 2, p => {
          p.moveTo(-4, y);
          p.lineTo(5, y + 4);
        });
      }
      facet(ctx, 1, -length, unique ? 9 : 7, 9, colors);
    }
  }
  ctx.restore();
}

function shieldRim(ctx, piece, colors) {
  const tower = piece.unique === 'stoneGate' || piece.trophy === 'philadelphia' || piece.family === 'watchman';
  const shape = p => {
    p.moveTo(500, 364);
    if (tower) {
      p.lineTo(445, 351);
      p.quadraticCurveTo(429, 370, 423, 411);
      p.quadraticCurveTo(416, 510, 467, 575);
    } else {
      p.bezierCurveTo(447, 366, 422, 404, 421, 449);
      p.quadraticCurveTo(420, 528, 481, 560);
    }
    p.lineTo(510, 566);
    p.closePath();
  };
  fill(ctx, shade(ctx, 416, 422, 497, 456, [
    [0, colors.shadow], [.16, colors.midtone], [.25, colors.trim], [.34, colors.metal], [1, colors.shadow]
  ]), shape);
  ctx.save();
  ctx.globalAlpha = .7;
  stroke(ctx, colors.light, 2, p => {
    p.moveTo(432, 421);
    p.quadraticCurveTo(tower ? 436 : 441, tower ? 374 : 388, tower ? 446 : 470, tower ? 359 : 375);
  });
  for (const [x, y] of [[439, 399], [431, 447], [441, 491]]) {
    ellipse(ctx, colors.shadow, x, y + 1, 3.2);
    ellipse(ctx, colors.trim, x, y, 2);
  }
  ctx.restore();
}

function garmentFinish(ctx, armor, belt, gender) {
  if (armor?.unique || armor?.imprint || armor?.trophy) {
    const colors = paintColors(armor);
    const [x, y] = gender === 'female' ? [264, 361] : [266, 377];
    if (armor.unique === 'pilgrimCoat') {
      stroke(ctx, colors.trim, 2, p => {
        p.moveTo(x - 24, y + 4);
        p.quadraticCurveTo(x, y - 4, x + 13, y - 27);
        p.moveTo(x - 25, y + 10);
        p.quadraticCurveTo(x + 1, y + 4, x + 18, y - 24);
      });
    }
    facet(ctx, x, y, 8, 12, colors);
    if (armor.unique === 'reedMail') {
      stroke(ctx, colors.accent, 1.4, p => {
        p.moveTo(x - 19, y + 7);
        p.quadraticCurveTo(x, y + 22, x + 20, y + 6);
        p.moveTo(x - 16, y + 11);
        p.quadraticCurveTo(x, y + 25, x + 16, y + 10);
      });
    }
  }
  if (belt) {
    const colors = paintColors(belt);
    const x = gender === 'female' ? 225 : 234;
    const y = 584;
    const cloth = belt.unique === 'patientGirdle' || belt.unique === 'cinderKnot';
    if (cloth) {
      fill(ctx, colors.accent, p => {
        p.moveTo(x - 28, y + 4);
        p.quadraticCurveTo(x - 10, y - 9, x + 27, y - 9);
        p.lineTo(x + 32, y + 4);
        p.quadraticCurveTo(x, y + 6, x - 25, y + 15);
      });
    }
    facet(ctx, x, y + 2, cloth ? 10 : 8, cloth ? 9 : 7, colors);
  }
}

export function paintPortraitGear(ctx, look, weapon, {gender} = {}) {
  if (!look) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'destination-over';
  if (look.weapon) {
    const {motifWeapon, unique} = look.weapon;
    weaponGrip(ctx, motifWeapon || weapon, paintColors(look.weapon), unique);
  }
  if (look.shield) shieldRim(ctx, look.shield, paintColors(look.shield));
  ctx.globalCompositeOperation = 'source-atop';
  garmentFinish(ctx, look.armor, look.belt, gender);
  ctx.globalCompositeOperation = 'source-over';
  if (look.helm) headgear(ctx, look.helm, gender);
  ctx.restore();
}
