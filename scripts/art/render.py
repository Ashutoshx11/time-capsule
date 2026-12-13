"""Renders the physical objects of the site: paper, envelope, stamp and wax seal.

    python3 scripts/art/render.py        (needs numpy and Pillow)

Everything is generated, so there are no stock images to license. Output goes to
public/art and is committed. You only need to run this again to change the art.
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "art"
FONTS = ROOT / "assets" / "fonts"
rng = np.random.default_rng(2028)

W, H = 1200, 800
FLAP_H = 500


def font(name, size):
    return ImageFont.truetype(str(FONTS / f"{name}.woff"), size)


def noise(h, w, beta, seed):
    """Spectral noise in 0..1. Higher beta gives larger, softer shapes."""
    r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None, :]
    f = np.sqrt(fy**2 + fx**2)
    f[0, 0] = 1
    spec = (r.normal(size=f.shape) + 1j * r.normal(size=f.shape)) / f ** (beta / 2)
    spec[0, 0] = 0
    n = np.fft.irfft2(spec, s=(h, w))
    lo, hi = np.percentile(n, [1, 99])
    return np.clip((n - lo) / (hi - lo), 0, 1)


def blur(a, s):
    h, w = a.shape
    p = int(s * 3) + 1
    b = np.pad(a, p, mode="edge")
    fy, fx = np.fft.fftfreq(b.shape[0])[:, None], np.fft.rfftfreq(b.shape[1])[None, :]
    g = np.exp(-2 * (math.pi * s) ** 2 * (fy**2 + fx**2))
    return np.fft.irfft2(np.fft.rfft2(b) * g, s=b.shape)[p : p + h, p : p + w]


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def poly(h, w, pts, r=0.0):
    """Antialiased polygon mask with optionally rounded corners."""
    k = 3
    im = Image.new("L", (w * k, h * k), 0)
    ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in pts], fill=255)
    m = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
    if r:
        m = smooth(blur(m, r), 0.44, 0.56)
    return m


def rrect(h, w, r, inset=0):
    k = 3
    im = Image.new("L", (w * k, h * k), 0)
    ImageDraw.Draw(im).rounded_rectangle(
        [inset * k, inset * k, (w - inset) * k - 1, (h - inset) * k - 1], r * k, fill=255
    )
    return np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255


def paper(h, w, base, seed, age=1.0, laid=True):
    r = np.random.default_rng(seed)
    base = np.array(base, float) / 255
    tone = 1 + (noise(h, w, 2.6, seed) - 0.5) * 0.10 * age
    tone += (noise(h, w, 1.2, seed + 1) - 0.5) * 0.045
    tone += (noise(h, w, 0.2, seed + 2) - 0.5) * 0.035
    if laid:
        y = np.arange(h)[:, None] + (noise(h, w, 3, seed + 3) - 0.5) * 3
        tone += np.sin(y * 2 * math.pi / 5.0) * 0.006
        x = np.arange(w)[None, :]
        tone -= np.exp(-(((x % 96) - 48) ** 2) / 1.6) * 0.016
    fib = Image.new("L", (w, h), 128)
    d = ImageDraw.Draw(fib)
    for _ in range(int(w * h / 2600)):
        x, y, a, n = r.uniform(0, w), r.uniform(0, h), r.uniform(0, 6.28), r.uniform(6, 26)
        c = r.uniform(-0.5, 0.5)
        pts = [(x + math.cos(a + c * t) * n * t, y + math.sin(a + c * t) * n * t) for t in np.linspace(0, 1, 6)]
        d.line(pts, fill=int(128 + r.uniform(-34, 26)), width=1)
    tone += (np.asarray(fib.filter(ImageFilter.GaussianBlur(0.6)), float) - 128) / 255 * 0.22
    img = base[None, None, :] * tone[..., None]
    stain = smooth(noise(h, w, 3.2, seed + 4), 0.62, 1.0) * 0.10 * age
    img = img * (1 - stain[..., None] * np.array([0.35, 0.65, 1.2]))
    spots = smooth(noise(h, w, 1.6, seed + 5), 0.985, 1.0) * 0.20 * age
    img = img * (1 - spots[..., None] * np.array([0.5, 0.8, 1.1]))
    return img


WARM = np.array([0.55, 0.95, 1.45])


def edge_age(h, w, amt=0.12, reach=110, seed=9):
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]).astype(float)
    d += (noise(h, w, 3.0, seed) - 0.5) * reach * 0.7
    return (1 - smooth(d, 0, reach)) * amt


def bevel(m, amt=0.12):
    """Light from the upper left catching the cut edge of the paper."""
    gy, gx = np.gradient(blur(m, 1.2))
    return (gx + gy * 1.4) * amt * 6


def over(dst, rgb, a):
    """Composite rgb with alpha a over a premultiplied (rgb, a) pair."""
    c, al = dst
    return c * (1 - a[..., None]) + rgb * a[..., None], al * (1 - a) + a


def blank(h, w):
    return np.zeros((h, w, 3)), np.zeros((h, w))


def save(name, layer, q=86, opaque=False, scale=1.0):
    c, a = layer
    rgb = np.where(a[..., None] > 1e-4, c / np.maximum(a[..., None], 1e-4), 0)
    out = np.clip(rgb, 0, 1)
    if opaque:
        im = Image.fromarray((out * 255).astype("uint8"), "RGB")
    else:
        im = Image.fromarray((np.dstack([out, np.clip(a, 0, 1)]) * 255).astype("uint8"), "RGBA")
    if scale != 1:
        im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=q, method=6, alpha_quality=92)
    return im


CREAM = (228, 206, 170)
CREAM_IN = (214, 192, 155)
IVORY = (243, 231, 210)


def shadowed(layer, m, dx, dy, s, a):
    sh = np.roll(blur(m, s), (dy, dx), (0, 1)) * a
    return over(layer, np.zeros(3), np.clip(sh, 0, 1))


def lining(h, w, seed=40):
    """Night-sky envelope lining with small gold stars, like a foil print."""
    img = np.ones((h, w, 3)) * np.array([22, 27, 48]) / 255
    img *= (0.86 + noise(h, w, 2.2, seed) * 0.3)[..., None]
    k = 2
    im = Image.new("L", (w * k, h * k), 0)
    d = ImageDraw.Draw(im)
    r = np.random.default_rng(seed)
    step = 46
    for j in range(-1, h // step + 2):
        for i in range(-1, w // step + 2):
            x = (i + (j % 2) * 0.5) * step * k
            y = j * step * 0.86 * k
            big = r.random() < 0.28
            R = (7.5 if big else 2.2) * k
            if big:
                pts = []
                for n in range(8):
                    ang = n * math.pi / 4 - math.pi / 2
                    rad = R if n % 2 == 0 else R * 0.22
                    pts.append((x + math.cos(ang) * rad, y + math.sin(ang) * rad))
                d.polygon(pts, fill=255)
            else:
                d.ellipse([x - R / 2, y - R / 2, x + R / 2, y + R / 2], fill=190)
    stars = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
    stars *= 0.55 + noise(h, w, 1.0, seed + 1) * 0.45
    gold = np.array([206, 170, 110]) / 255
    return img * (1 - stars[..., None] * 0.85) + gold * stars[..., None] * 0.85


def envelope():
    body = rrect(H, W, 9)
    y, x = np.mgrid[0:H, 0:W]

    # 1. Inside back panel, lined. The mouth of the envelope is in shade.
    img = lining(H, W)
    img *= (0.42 + 0.58 * np.exp(-y / 260))[..., None]
    back = over(blank(H, W), img, body)
    save("envelope-back", back)

    # 2. Pocket: side flaps then bottom flap.
    outside = paper(H, W, CREAM, 3)
    outside *= 1 - edge_age(H, W)[..., None] * WARM
    outside *= (1.03 - 0.12 * (y / H) + 0.03 * (1 - x / W))[..., None]
    layer = blank(H, W)
    left = poly(H, W, [(0, 0), (30, 0), (600, 452), (600, 470), (0, H)], 5) * body
    right = poly(H, W, [(W, 0), (W - 30, 0), (600, 452), (600, 470), (W, H)], 5) * body
    for m, k in ((left, 0.985), (right, 0.955)):
        layer = shadowed(layer, m, 0, 3, 9, 0.35)
        layer = over(layer, outside * k + bevel(m)[..., None], m)
    bottom = poly(H, W, [(-4, H + 4), (-4, H - 24), (540, 396), (660, 396), (W + 4, H - 24), (W + 4, H + 4)], 14)
    bottom = np.clip(bottom, 0, 1) * body
    layer = shadowed(layer, bottom * body, 0, -5, 12, 0.5)
    layer = over(layer, outside * 1.015 + bevel(bottom)[..., None], bottom)
    c, a = layer
    v = np.clip(np.maximum.reduce([left, right, bottom]) + (a > 0.02) * a, 0, 1) * body
    pocket = (c * body[..., None], np.minimum(a, v))
    save("envelope-pocket", pocket)

    # 3. Flap, outside face, pointing down. Padding below leaves room for its shadow.
    fh = FLAP_H + 60
    pts = [(2, 0), (W - 2, 0), (W - 26, 34), (668, FLAP_H - 26), (600, FLAP_H), (532, FLAP_H - 26), (26, 34)]
    fm = poly(fh, W, pts, 10)
    fm[:14] = np.maximum(fm[:14], poly(fh, W, pts)[:14])
    fy, fx = np.mgrid[0:fh, 0:W]
    tex = paper(fh, W, CREAM, 17)
    tex *= (1.06 - 0.10 * fy / fh)[..., None]
    tex *= (1 - (1 - smooth(fm, 0.5, 1.0)) * 0.1)[..., None]
    crease = np.exp(-fy / 5.0) * 0.16
    tex *= (1 - crease)[..., None]
    flap = shadowed(blank(fh, W), fm, 0, 10, 15, 0.5)
    flap = over(flap, tex + bevel(fm, 0.16)[..., None], fm)
    save("flap-outside", flap)

    # 4. Flap, inside face, drawn pointing up for when the envelope is open.
    tex = paper(fh, W, CREAM_IN, 23) * (0.80 + 0.12 * fy / fh)[..., None]
    inner = poly(fh, W, [(70, 0), (W - 70, 0), (640, FLAP_H - 62), (600, FLAP_H - 50), (560, FLAP_H - 62)], 8)
    inner[:14] = np.maximum(inner[:14], poly(fh, W, [(70, 0), (W - 70, 0), (W - 100, 20), (100, 20)])[:14])
    lin = lining(fh, W, 41) * (0.62 + 0.45 * fy / fh)[..., None]
    f_in = over(blank(fh, W), tex + bevel(fm, 0.08)[..., None], fm)
    f_in = over(f_in, lin, np.clip(inner, 0, 1) * fm)
    f_in = (f_in[0][::-1], f_in[1][::-1])
    save("flap-inside", f_in)

    # 5. Closed envelope in one piece, for share cards and static use.
    closed = over(back, pocket[0] / np.maximum(pocket[1], 1e-4)[..., None], pocket[1])
    fc, fa = flap[0][:H], flap[1][:H]
    pad = np.zeros((H - fh, W))
    fa = np.vstack([fa, pad])
    fc = np.vstack([fc, np.zeros((H - fh, W, 3))])
    closed = over(closed, fc / np.maximum(fa, 1e-4)[..., None], fa)
    return closed, body


def engrave(tone, period=4.2, seed=5, angle_amp=5):
    """Turns a tone image (0 black .. 1 white) into engraved line work."""
    h, w = tone.shape
    y, x = np.mgrid[0:h, 0:w].astype(float)
    y = y + np.sin(x / w * math.pi * 1.4) * angle_amp + (noise(h, w, 3, seed) - 0.5) * 5
    wave = np.abs(((y / period) % 1) - 0.5) * 2
    thick = 1 - tone
    return smooth(thick - wave, -0.12, 0.12)


def stamp():
    k = 3
    w, h = 210 * k, 262 * k
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = x / w, y / h
    # A comet falling over dark hills.
    tone = 0.30 + 0.42 * v
    cx, cy = 0.34, 0.56
    tx, ty = u - cx, (v - cy)
    along = tx * 0.80 - ty * 0.60
    across = tx * 0.60 + ty * 0.80
    tail = np.exp(-((across / (0.018 + 0.16 * np.clip(along, 0, 1))) ** 2)) * np.exp(-along * 1.7) * (along > -0.02)
    tone = np.clip(tone + tail * 0.75, 0, 1)
    head = np.sqrt(tx**2 + (ty * h / w) ** 2)
    tone = np.where(head < 0.052, 1.0, tone)
    tone = np.clip(tone + np.exp(-((head / 0.10) ** 2)) * 0.5, 0, 1)
    for a, b, f, p, t in ((0.74, 0.035, 5.2, 0.4, 0.32), (0.82, 0.03, 7.4, 2.0, 0.16), (0.90, 0.02, 4.2, 4.0, 0.04)):
        ridge = a + np.sin(u * f + p) * b + np.sin(u * f * 2.3 + p) * b * 0.4
        tone = np.where(v > ridge, t + 0.10 * np.clip((v - ridge) * 8, 0, 1), tone)
    ink = engrave(tone, period=4.6 * k / 2.2)
    r = np.random.default_rng(8)
    st = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(st)
    for _ in range(26):
        sx, sy, sr = r.uniform(0.1, 0.9) * w, r.uniform(0.13, 0.55) * h, r.uniform(1.2, 2.8) * k / 1.6
        sd.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=255)
    ink = ink * (1 - np.asarray(st, float) / 255)

    m = 17 * k
    frame = np.zeros((h, w))
    frame[m:-m, m:-m] = 1
    ink = ink * frame
    t = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(t)
    d.rectangle([m - 3 * k, m - 3 * k, w - m + 3 * k, h - m + 3 * k], outline=255, width=int(1.1 * k))
    ink = np.maximum(ink, np.asarray(t, float) / 255)
    plate = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(plate)
    d.rectangle([m, h - m - 40 * k, w - m, h - m], fill=255)
    f1 = font("im-fell-double-pica-latin-400-normal", 19 * k)
    f2 = font("im-fell-double-pica-latin-400-italic", 33 * k)
    cut = Image.new("L", (w, h), 0)
    c = ImageDraw.Draw(cut)
    c.text((w / 2, h - m - 20 * k), "THE  FUTURE", font=f1, fill=255, anchor="mm")
    c.text((w - m - 10 * k, m + 7 * k), "2027", font=f2, fill=255, anchor="ra")
    halo = np.asarray(cut.filter(ImageFilter.GaussianBlur(2.2 * k)), float) / 255
    ink = np.maximum(ink, np.asarray(plate, float) / 255)
    top = np.zeros((h, w))
    top[: h // 3] = 1
    ink = np.maximum(ink * (1 - np.clip(halo * 2.2, 0, 1) * top), 0)
    cutm = np.asarray(cut, float) / 255
    ink = np.where(y < h / 3, np.maximum(ink, cutm), ink * (1 - cutm))
    ink *= 0.80 + noise(h, w, 0.9, 70) * 0.25

    pap = paper(h, w, (236, 224, 198), 60, 0.6, laid=False)
    col = np.array([38, 50, 84]) / 255
    img = pap * (1 - ink[..., None] * 0.92) + col * ink[..., None] * 0.92

    mask = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(mask)
    pr = 4.1 * k
    nx, ny = 17, 21
    for i in range(nx + 1):
        for yy in (0, h):
            xx = i * w / nx
            d.ellipse([xx - pr, yy - pr, xx + pr, yy + pr], fill=0)
    for j in range(ny + 1):
        for xx in (0, w):
            yy = j * h / ny
            d.ellipse([xx - pr, yy - pr, xx + pr, yy + pr], fill=0)
    a = np.asarray(mask, float) / 255
    im = Image.fromarray((np.dstack([np.clip(img, 0, 1), a]) * 255).astype("uint8"), "RGBA")
    return im.resize((w // k, h // k), Image.LANCZOS)


def postmark(w=560, h=230):
    k = 3
    im = Image.new("L", (w * k, h * k), 0)
    d = ImageDraw.Draw(im)
    cx, cy, R = 112 * k, h * k // 2, 98 * k
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=255, width=int(3.4 * k))
    r2 = 64 * k
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=255, width=int(1.8 * k))
    f = font("courier-prime-latin-400-normal", 19 * k)

    def ring(text, start, sweep, rad, flip=False):
        for i, ch in enumerate(text):
            a = start + sweep * i / (len(text) - 1)
            g = Image.new("L", (40 * k, 40 * k), 0)
            ImageDraw.Draw(g).text((20 * k, 20 * k), ch, font=f, fill=255, anchor="mm", stroke_width=1)
            rot = -math.degrees(a) - 90 + (180 if flip else 0)
            g = g.rotate(rot, resample=Image.BICUBIC)
            px, py = cx + math.cos(a) * rad, cy + math.sin(a) * rad
            im.paste(255, (int(px - 20 * k), int(py - 20 * k)), g)

    ring("THE INTERNET", math.radians(-160), math.radians(140), 81 * k)
    ring("EARTH", math.radians(122), math.radians(-64), 81 * k, True)
    f2 = font("courier-prime-latin-400-normal", 30 * k)
    d.text((cx, cy - 17 * k), "DEC", font=f2, fill=255, anchor="mm", stroke_width=2)
    d.text((cx, cy + 17 * k), "2026", font=f2, fill=255, anchor="mm", stroke_width=2)
    for i in range(6):
        y0 = cy + (i - 2.5) * 25 * k
        pts = [(x * k, y0 + math.sin(x / 26) * 6 * k) for x in range(222, w - 8, 3)]
        d.line(pts, fill=255, width=int(3.2 * k), joint="curve")
    a = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
    wear = smooth(noise(h, w, 1.5, 90), 0.16, 0.62) * (0.65 + 0.35 * noise(h, w, 0.5, 91))
    return blur(a, 0.5) * wear


def front():
    body = rrect(H, W, 9)
    y, x = np.mgrid[0:H, 0:W]
    img = paper(H, W, CREAM, 31)
    img *= 1 - edge_age(H, W, 0.13, 130, 33)[..., None] * WARM
    img *= (1.05 - 0.10 * (y / H) - 0.05 * (x / W))[..., None]
    # The seams of the flaps behind press faintly through the front.
    for pts in ([(0, 0), (600, 452)], [(W, 0), (600, 452)], [(0, H), (560, 400)], [(W, H), (640, 400)]):
        im = Image.new("L", (W, H), 0)
        ImageDraw.Draw(im).line(pts, fill=255, width=3)
        img *= (1 - np.asarray(im.filter(ImageFilter.GaussianBlur(2.4)), float) / 255 * 0.07)[..., None]
    layer = over(blank(H, W), img + bevel(body, 0.08)[..., None], body)

    s = stamp().rotate(-1.6, resample=Image.BICUBIC, expand=True)
    sw, sh = s.size
    full = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    full.paste(s, (W - sw - 54, 48))
    sa = np.asarray(full, float) / 255
    layer = shadowed(layer, sa[..., 3], 1, 3, 4, 0.38)
    layer = over(layer, sa[..., :3], sa[..., 3])

    pm = postmark()
    pmi = Image.fromarray((np.clip(pm, 0, 1) * 255).astype("uint8")).rotate(7, resample=Image.BICUBIC, expand=True)
    fp = Image.new("L", (W, H), 0)
    fp.paste(pmi, (W - pmi.width - 82, 34))
    layer = over(layer, np.array([34, 30, 34]) / 255, np.asarray(fp, float) / 255 * 0.72)

    ink = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(ink)
    f = font("la-belle-aurore-latin-400-normal", 92)
    g = font("la-belle-aurore-latin-400-normal", 56)
    d.text((150, 408), "To whoever is still here,", font=f, fill=255, anchor="ls")
    d.text((236, 510), "January 1st, 2027", font=g, fill=255, anchor="ls")
    d.text((312, 600), "Earth", font=g, fill=255, anchor="ls")
    ink = ink.rotate(1.8, resample=Image.BICUBIC, center=(600, 460))
    ia = np.asarray(ink.filter(ImageFilter.GaussianBlur(0.5)), float) / 255
    ia *= 0.74 + noise(H, W, 1.8, 77) * 0.3
    layer = over(layer, np.array([40, 33, 48]) / 255, np.clip(ia, 0, 1) * 0.9)
    save("envelope-front", layer, 88)
    return layer


def wax(n=560):
    """Height-field wax seal, lit from the upper left."""
    y, x = (np.mgrid[0:n, 0:n] - n / 2) / (n / 2)
    r, th = np.hypot(x, y), np.arctan2(y, x)
    g = np.random.default_rng(12)
    edge = np.full_like(r, 0.74)
    for k in range(2, 10):
        edge += np.sin(th * k + g.uniform(0, 6.28)) * g.uniform(0.2, 1) * 0.052 / k**0.75
    # One slow drip, lower right.
    edge += np.exp(-(((th - 0.95) / 0.22) ** 2)) * 0.075
    d = edge - r
    mask = smooth(d, -0.004, 0.008)
    rim = np.sqrt(np.clip(1 - (1 - np.clip(d / 0.13, 0, 1)) ** 2, 0, 1)) * 0.115
    die = 0.555
    press = smooth(r, die - 0.012, die + 0.030)
    z = rim * (0.50 + 0.50 * press) + (noise(n, n, 3.0, 14) - 0.5) * 0.018 * press
    lip = np.exp(-(((r - die - 0.045) / 0.032) ** 2)) * 0.024
    z += lip * (d > 0)

    k = 3
    im = Image.new("L", (n * k, n * k), 0)
    dr = ImageDraw.Draw(im)
    c = n * k / 2
    u = n * k / 2

    def ring(rad, wd):
        dr.ellipse([c - rad * u, c - rad * u, c + rad * u, c + rad * u], outline=255, width=int(wd * u))

    ring(0.515, 0.014)
    ring(0.395, 0.010)
    f = font("im-fell-double-pica-latin-400-normal", int(0.108 * u))
    text = "DEAR FUTURE · WE WERE HERE · "
    widths = [dr.textlength(ch, font=f) for ch in text]
    tot, acc = sum(widths), 0
    for ch, wch in zip(text, widths):
        a = -math.pi / 2 - 1.18 + (acc + wch / 2) / tot * 2 * math.pi
        acc += wch
        t = Image.new("L", (int(0.3 * u),) * 2, 0)
        ImageDraw.Draw(t).text((0.15 * u, 0.15 * u), ch, font=f, fill=255, anchor="mm", stroke_width=2)
        t = t.rotate(-math.degrees(a) - 90, resample=Image.BICUBIC)
        px, py = c + math.cos(a) * 0.455 * u, c + math.sin(a) * 0.455 * u
        im.paste(255, (int(px - 0.15 * u), int(py - 0.15 * u)), t)
    # Hourglass.
    s = 0.245 * u
    w2 = 0.155 * u
    dr.rounded_rectangle([c - w2 * 1.22, c - s * 1.10, c + w2 * 1.22, c - s * 0.96], 10, fill=255)
    dr.rounded_rectangle([c - w2 * 1.22, c + s * 0.96, c + w2 * 1.22, c + s * 1.10], 10, fill=255)
    for sg in (-1, 1):
        side = []
        for t in np.linspace(-1, 1, 60):
            ww = w2 * (0.10 + 0.90 * np.sin(min(1, abs(t) * 1.05) * math.pi / 2) ** 1.7)
            side.append((c + sg * ww, c + t * s * 0.96))
        dr.line(side, fill=255, width=int(0.020 * u), joint="curve")
    sand = []
    for t in np.linspace(0.42, 0.90, 30):
        ww = w2 * (0.10 + 0.90 * np.sin(min(1, t * 1.05) * math.pi / 2) ** 1.7) * 0.74
        sand.append((ww * min(1, (t - 0.42) / 0.30), t * s * 0.96))
    dr.polygon([(c + a, c + b) for a, b in sand] + [(c - a, c + b) for a, b in reversed(sand)], fill=255)
    dr.polygon([(c - w2 * 0.46, c - s * 0.42), (c + w2 * 0.46, c - s * 0.42), (c, c - s * 0.10)], fill=255)
    for t in (0.02, 0.14, 0.26):
        dr.ellipse([c - 5, c + t * s - 5, c + 5, c + t * s + 5], fill=255)

    em = np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255
    z += blur(em, 1.5) * 0.021 * (r < die)
    z = blur(z, 1.1)
    gy, gx = np.gradient(z, 2 / n)
    nrm = np.dstack([-gx, -gy, np.ones_like(z)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    L = np.array([-0.52, -0.62, 0.60])
    L /= np.linalg.norm(L)
    half = L + np.array([0, 0, 1])
    half /= np.linalg.norm(half)
    diff = np.clip(nrm @ L, 0, 1)
    spec = np.clip(nrm @ half, 0, 1)
    sheen = 0.75 + 0.5 * noise(n, n, 2.2, 15)
    base = np.array([108, 19, 20]) / 255
    img = base * (0.22 + 1.05 * diff)[..., None]
    img += np.array([0.92, 0.36, 0.26]) * (spec**22 * 0.17 * sheen)[..., None]
    img += np.array([1.0, 0.88, 0.76]) * (spec**120 * 0.42 * sheen)[..., None]
    img *= (1 - np.clip(blur(1 - mask, 14), 0, 1) * 0.30)[..., None]

    layer = shadowed(blank(n, n), mask, 5, 9, 9, 0.62)
    layer = over(layer, img, mask)
    save("wax-seal", layer, 90)
    return layer


def letter():
    h, w = 1500, 1080
    img = paper(h, w, IVORY, 51, 0.9)
    img *= 1 - edge_age(h, w, 0.08, 150, 52)[..., None] * WARM
    y, x = np.mgrid[0:h, 0:w]
    img *= (1.02 - 0.05 * y / h)[..., None]
    save("letter", (img, np.ones((h, w))), 82, opaque=True)


def night(h, w, glow, seed):
    """Midnight sky with stars, lamp light and grain, for share cards."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    img = np.ones((h, w, 3)) * np.array([7, 8, 13]) / 255
    img += (noise(h, w, 3.4, seed) ** 2 * 0.030)[..., None] * np.array([0.7, 0.8, 1.5])
    gx, gy, gr = glow
    lamp = np.exp(-(((x - gx * w) ** 2 + (y - gy * h) ** 2) / (2 * (gr * w) ** 2)))
    img += lamp[..., None] * np.array([0.30, 0.175, 0.075]) * 0.95
    stars = np.zeros((h, w))
    for _ in range(int(h * w / 5200)):
        sy, sx = r.integers(0, h), r.integers(0, w)
        stars[sy, sx] = r.uniform(0.15, 1) ** 2
    stars = stars + blur(stars, 0.9) * 3.0
    img += (stars * (1 - lamp * 0.9))[..., None] * np.array([1, 0.95, 0.84]) * 0.8
    img += (r.normal(size=(h, w)) * 0.011)[..., None]
    return img


def card(name, w, h, env, cx, cy, size, angle, glow, seed=3):
    img = night(h, w, glow, seed)
    e = env.resize((size, int(size * env.height / env.width)), Image.LANCZOS)
    pad = Image.new("RGBA", (e.width + 8, e.height + 8), (*CREAM, 0))  # Keeps the rotated edge smooth.
    pad.paste(e, (4, 4))
    e = pad.rotate(angle, resample=Image.BICUBIC, expand=True)
    full = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    full.paste(e, (int(cx - e.width / 2), int(cy - e.height / 2)))
    f = np.asarray(full, float) / 255
    layer = (img, np.ones((h, w)))
    layer = shadowed(layer, f[..., 3], 0, int(size * 0.05), size * 0.045, 0.75)
    layer = over(layer, f[..., :3], f[..., 3])
    dst = ROOT / "assets" / "cards"
    dst.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(layer[0], 0, 1) * 255).astype("uint8"), "RGB").save(dst / f"{name}.jpg", quality=90, optimize=True)


def grain():
    r = np.random.default_rng(1)
    g = r.normal(size=(180, 180)) * 0.5
    a = np.round(np.clip(np.abs(g), 0, 1) * 6) * 15
    c = np.where(g > 0, 255, 0)
    Image.fromarray(np.dstack([c, c, c, a]).astype("uint8"), "RGBA").save(OUT / "grain.webp", quality=40, alpha_quality=20, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    closed, body = envelope()
    seal = wax()
    front()
    letter()
    # Sealed composite: the closed envelope with its wax.
    n = 300
    sc = np.dstack([seal[0] / np.maximum(seal[1], 1e-4)[..., None], seal[1]])
    im = Image.fromarray((np.clip(sc, 0, 1) * 255).astype("uint8"), "RGBA").resize((n, n), Image.LANCZOS)
    full = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    full.paste(im, (600 - n // 2, 452 - n // 2))
    f = np.asarray(full, float) / 255
    out = over(closed, f[..., :3], f[..., 3])
    out = (out[0] * body[..., None], out[1] * body)
    sealed = save("envelope-sealed", out, 88)
    sealed.resize((240, 160), Image.LANCZOS).save(OUT / "envelope-mini.webp", quality=82, method=6)
    addressed = Image.open(OUT / "envelope-front.webp").convert("RGBA")
    card("portrait", 1080, 1350, sealed, 540, 470, 830, 5, (0.5, 0.34, 0.36))
    card("story", 1080, 1920, sealed, 540, 760, 880, 5, (0.5, 0.40, 0.40))
    card("wide", 1200, 630, sealed, 850, 318, 560, 6, (0.71, 0.5, 0.22))
    card("home", 1200, 630, addressed, 880, 372, 560, -7, (0.73, 0.58, 0.24))
    card("blank", 1200, 630, sealed, 2400, 318, 100, 0, (0.5, 0.0, 0.3))
    grain()


if __name__ == "__main__":
    main()
    for p in sorted(OUT.glob("*.webp")):
        print(f"{p.name:24} {p.stat().st_size / 1024:6.0f} KB")
