"""Render the twelve foundation stones (계 21:19-20) into art/foundation-stones.webp.

Every stone is a convex solid of cut planes. Rays refract into it, reflect off
the pavilion and pick up colour from the distance travelled, so the facets come
from the cut itself. python3 tools/render_gems.py [out.webp] [cell]
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

TAU = 2 * np.pi


def norm(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def ring(count, angle, reach, turn=0.0, stretch=(1, 1)):
    """Planes leaning `angle` degrees off the axis; positive faces the viewer."""
    planes = []
    for i in range(count):
        a = TAU * i / count + turn
        t = np.radians(angle)
        n = np.array([np.cos(a) * np.sin(t) / stretch[0], np.sin(a) * np.sin(t) / stretch[1], np.cos(t)])
        size = np.linalg.norm(n)
        planes.append((n / size, reach / size))
    return planes


def brilliant(fold=8, stretch=(1, 1), table=.30, turn=0.0):
    half = TAU / fold / 2
    p = [(np.array([0, 0, 1.0]), table)]
    p += ring(fold, 33, .640, turn, stretch) + ring(fold, 22, .478, turn + half, stretch)
    p += ring(fold * 2, 42, .735, turn + half / 2, stretch)
    p += ring(fold * 2, 90, .99, turn + half / 2, stretch)
    p += ring(fold, 180 - 41, .700, turn, stretch) + ring(fold * 2, 180 - 43.5, .728, turn + half / 2, stretch)
    return p


def step(sides, stretch=(1, 1), corner=.86, table=.33, turn=0.0):
    p = [(np.array([0, 0, 1.0]), table)]
    for angle, reach in ((24, .55), (38, .735), (54, .90)):
        p += ring(sides, angle, reach, turn, stretch)
    p += ring(sides, 90, 1.0, turn, stretch)
    for angle, reach in ((180 - 34, .60), (180 - 46, .76), (180 - 60, .92)):
        p += ring(sides, angle, reach, turn, stretch)
    if corner:
        half = TAU / sides / 2
        p += ring(sides, 90, corner / np.cos(half) , turn + half, stretch)
        p += ring(sides, 38, .735 * corner / np.cos(half) , turn + half, stretch)
        p += ring(sides, 180 - 46, .76 * corner / np.cos(half), turn + half, stretch)
    return p


def environment(d, mirror=False):
    """A dark hall with tall windows: hard edges are what make facets flash."""
    x, y, z = d[..., 0], d[..., 1], d[..., 2]
    up = np.clip(z, 0, 1)
    light = .03 + .12 * up + .10 * np.clip(y, 0, 1)

    def window(cx, cy, cz, spread, power):
        c = norm(np.array([cx, cy, cz], float))
        return power * (1 / (1 + np.exp(-(d @ c - np.cos(spread)) * 46)))
    light = light + window(-.55, .75, .72, .30, 3.6) + window(.80, .35, .55, .20, 2.1)
    light = light + window(-.9, -.35, .35, .16, 1.4) + window(.15, -.9, .5, .19, 1.2) + window(.25, .45, .95, .12, .9 if mirror else 4.4)
    warm = window(.55, -.65, -.25, .5, .28)
    # A star field of small candles gives every cut its scatter of sparks.
    grid = np.sin(x * 23 + 1.7) * np.sin(y * 21 - .4) * np.sin(z * 19 + .9)
    light = light + 1.5 * (grid > .80) * (z > -.1)
    return light, warm


def hit(o, d, planes, inside):
    n = np.array([p[0] for p in planes])
    r = np.array([p[1] for p in planes])
    dn = d @ n.T
    t = (r - o @ n.T) / np.where(np.abs(dn) < 1e-9, 1e-9, dn)
    if inside:
        t = np.where(dn > 1e-7, t, np.inf)
        k = np.argmin(t, axis=-1)
        return np.take_along_axis(t, k[..., None], -1)[..., 0], n[k], np.ones(k.shape, bool)
    near = np.where(dn < 0, t, -np.inf)
    far = np.where(dn > 0, t, np.inf)
    k = np.argmax(near, axis=-1)
    tn = np.take_along_axis(near, k[..., None], -1)[..., 0]
    return tn, n[k], tn < np.min(far, axis=-1)


def fresnel(cos, ratio):
    s2 = ratio ** 2 * (1 - cos ** 2)
    total = s2 >= 1
    ct = np.sqrt(np.clip(1 - s2, 0, 1))
    rs = (ratio * cos - ct) / (ratio * cos + ct + 1e-9)
    rp = (cos - ratio * ct) / (cos + ratio * ct + 1e-9)
    return np.where(total, 1.0, np.clip((rs ** 2 + rp ** 2) / 2, 0, 1)), ct


def tilt(x, y):
    cx, sx, cy, sy = np.cos(x), np.sin(x), np.cos(y), np.sin(y)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])


def faceted(size, planes, tint, ior, density, lean=(-.34, .20), scale=1.30):
    g = (np.arange(size) + .5) / size * 2 - 1
    px, py = np.meshgrid(g * scale, -g * scale)
    turn = tilt(*lean)
    o = np.stack([px, py, np.full_like(px, 4.0)], -1).reshape(-1, 3) @ turn
    d = np.broadcast_to(np.array([0, 0, -1.0]) @ turn, o.shape)
    back = turn.T
    t, n, mask = hit(o, d, planes, False)
    color = np.zeros((size * size, 3))
    idx = np.where(mask)[0]
    p0 = o[idx] + d[idx] * t[idx][:, None]
    n0, d0 = n[idx], d[idx]
    cos = -np.sum(n0 * d0, -1)
    for c in range(3):
        eta = ior + (c - 1) * .022
        f, ct = fresnel(cos, 1 / eta)
        mirror, warm = environment((d0 + 2 * cos[:, None] * n0) @ back, True)
        out = f * (np.maximum(mirror - .16, 0) + warm * (1.2, .9, .55)[c]) * 1.35
        ray = norm(d0 / eta + (cos / eta - ct)[:, None] * n0)
        p, energy = p0 - n0 * 1e-6, 1 - f
        for _ in range(9):
            t2, n2, _ok = hit(p, ray, planes, True)
            energy = energy * np.exp(-density * (1 - tint[c]) * t2)
            cos2 = np.sum(n2 * ray, -1)
            f2, ct2 = fresnel(cos2, eta)
            leave = norm(ray * eta + (ct2 - eta * cos2)[:, None] * n2)
            light, warm = environment(leave @ back)
            out = out + energy * (1 - f2) * (light + warm * (1.2, .9, .55)[c]) * (.35 + .65 * tint[c])
            p = p + ray * t2[:, None] - n2 * 1e-6
            ray = ray - 2 * cos2[:, None] * n2
            energy = energy * f2
        # A little body colour keeps deep stones from falling to black.
        color[idx, c] = out + .07 * tint[c]
    return color.reshape(size, size, 3), mask.reshape(size, size).astype(float)


def cabochon(size, tint, stretch=(1, .84), milk=.6, bands=None, scale=1.30):
    """Polished domes for the stones that were never cut with facets."""
    g = (np.arange(size) + .5) / size * 2 - 1
    px, py = np.meshgrid(g * scale, -g * scale)
    x, y = px / stretch[0], py / stretch[1]
    r2 = x ** 2 + y ** 2
    mask = r2 < 1
    z = np.sqrt(np.clip(1 - r2, 0, 1)) * .72
    n = norm(np.stack([x / stretch[0], y / stretch[1], z / .72 ** 2 + 1e-4], -1))
    light = norm(np.array([-.55, .75, .72]))
    diffuse = np.clip(n @ light, 0, 1)
    base = np.array(tint)[None, None, :] * np.ones((size, size, 1))
    if bands is not None:
        wave = y + .16 * np.sin(x * 2.4 + .6) + .05 * np.sin(x * 7)
        phase = (wave * 1.55 + 10.62) % 1
        for low, high, tone in bands:
            soft = 1 / (1 + np.exp(-(phase - low) * 60)) * 1 / (1 + np.exp((phase - high) * 60))
            base = base * (1 - soft[..., None]) + np.array(tone) * soft[..., None]
    # Light gathers on the far side of a translucent dome.
    through = np.exp(-((x - .42) ** 2 * 2.6 + (y + .48) ** 2 * 5.0))
    body = base * (.16 + .74 * diffuse[..., None]) + milk * through[..., None] * (base * .9 + .12)
    mirror = 2 * n[..., 2:3] * n - np.array([0, 0, 1.0])
    f = .05 + .8 * (1 - n[..., 2]) ** 4
    shine, warm = environment(mirror)
    out = body + (f * shine)[..., None] * .85 + (f * warm)[..., None] * np.array([1.2, .9, .55])
    window = np.exp(-(((x + .33) / .30) ** 4 + ((y - .42) / .15) ** 4))
    out = out + window[..., None] * .75
    return out * mask[..., None], mask.astype(float)


ivory, rust, wine = (.96, .86, .74), (.70, .20, .09), (.32, .05, .05)
STONES = [  # 1 벽옥 … 12 자정, in the order of the wall
    ('jasper', lambda s: faceted(s, brilliant(8), (.90, 1.0, .96), 2.10, .30)),
    ('sapphire', lambda s: faceted(s, brilliant(8, (1, .82)), (.07, .22, .95), 1.77, 1.45)),
    ('chalcedony', lambda s: cabochon(s, (.38, .70, .92), (.98, .84), .62)),
    ('emerald', lambda s: faceted(s, step(4, (.82, 1.0), .80), (.05, .84, .40), 1.60, 1.35)),
    ('sardonyx', lambda s: cabochon(s, rust, (.98, .82), .16, [(.12, .34, ivory), (.52, .72, wine), (.86, .95, ivory)])),
    ('sardius', lambda s: faceted(s, step(8, (1, 1), 0, turn=TAU / 16), (.95, .06, .05), 1.74, 1.5)),
    ('chrysolite', lambda s: faceted(s, brilliant(6, (1, .92), turn=TAU / 12), (1.0, .76, .10), 1.76, 1.25)),
    ('beryl', lambda s: faceted(s, step(6, (1, .92), .97), (.20, .90, .78), 1.62, 1.15)),
    ('topaz', lambda s: faceted(s, brilliant(5, (.96, .96), turn=TAU / 4), (1.0, .72, .42), 1.80, .82)),
    ('chrysoprase', lambda s: cabochon(s, (.20, .72, .22), (.86, .98), .62)),
    ('jacinth', lambda s: faceted(s, brilliant(4, (.95, .95), turn=TAU / 8), (.20, .56, 1.0), 1.86, 1.0)),
    ('amethyst', lambda s: faceted(s, brilliant(7, (.98, .98), turn=TAU / 4), (.56, .16, .94), 1.72, 1.35)),
]


def finish(rgb, mask, cell, tint_glow):
    big = rgb.shape[0]
    tone = 1 - np.exp(-np.clip(rgb, 0, None) * 1.18)
    tone = np.clip(tone, 0, 1) ** (1 / 1.75)
    g = (np.arange(big) + .5) / big * 2 - 1
    x, y = np.meshgrid(g, g)
    r = np.hypot(x, y)
    ground = np.array([.055, .066, .125]) * (1.15 - .62 * np.clip(r, 0, 1.3))[..., None]
    halo = np.exp(-(r / .72) ** 4)[..., None] * tint_glow * .34
    floor = np.exp(-((x / .62) ** 2 + ((y - .78) / .10) ** 2))[..., None]
    ground = ground + halo + floor * tint_glow * .22
    m = mask[..., None]
    art = ground * (1 - m) + tone * m
    img = Image.fromarray((np.clip(art, 0, 1) * 255).astype(np.uint8))
    # Bloom only from the brightest flashes.
    hot = Image.fromarray((np.clip((art - .80) * 4.2, 0, 1) * 255).astype(np.uint8))
    bloom = sum(np.asarray(hot.filter(ImageFilter.GaussianBlur(big * s)), float) * w for s, w in ((.012, .42), (.045, .5)))
    lit = np.clip(np.asarray(img, float) + bloom, 0, 255).astype(np.uint8)
    small = Image.fromarray(lit).resize((cell, cell), Image.LANCZOS)
    return small.filter(ImageFilter.UnsharpMask(1.0, 55, 2))


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else 'art/foundation-stones.webp'
    cell = int(sys.argv[2]) if len(sys.argv) > 2 else 160
    sheet = Image.new('RGB', (cell * 4, cell * 3))
    for i, (name, draw) in enumerate(STONES):
        rgb, mask = draw(cell * 3)
        glow = rgb[mask > 0].mean(0)
        sheet.paste(finish(rgb, mask, cell, glow / max(glow.max(), 1e-6)), (i % 4 * cell, i // 4 * cell))
    sheet.save(out, quality=90, method=6)
    print(out, sheet.size)


if __name__ == '__main__':
    main()
