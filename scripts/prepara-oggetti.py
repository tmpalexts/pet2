#!/usr/bin/env python3
"""Ritaglia le pose della pappa e gli oggetti fotografici, e li scrive in `client/src/assets`.

- `sprite-src-pasto/`: le tre strisce fornite da Alexander (ANNUSA, MANGIA, SODDISFATTO) su fondale verde.
  Escono nove pose con la loro ciotola, tutte rivolte a destra, più la ciotola piena da sola.
- `sprite-src-stanza/`: la stanza con le due panche; si prendono solo i mobili nuovi, il resto è il dipinto originale.
- `sprite-src-oggetti/`: foto degli oggetti create con il generatore di immagini, su fondale piatto.
  Le varianti (colori per peluche, liquidi, cocci) si ricavano da queste stesse foto.

I peluche non vengono ridisegnati: si toglie solo il fondale e il suo riflesso.
Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-oggetti.py [pasto|ciotole|oggetti|effetti|dolcetti|stanza|tutto]
Alla fine stampa le misure delle pose da riportare in `client/src/engine/meal.ts`.
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("RITOCCO_OUT", os.path.join(ROOT, "client", "src", "assets"))
_spec = importlib.util.spec_from_file_location("ritocca", os.path.join(ROOT, "scripts", "ritocca-sprite.py"))
R = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(R)
bleed, luma, EIGHT = R.bleed, R.luma, R.EIGHT


def src(folder, name):
    return np.asarray(Image.open(os.path.join(ROOT, folder, name)).convert("RGB")).astype(float)


def excess(p, bg):
    """Quanto un pixel somiglia al fondale: positivo sul fondale, zero o meno sull'oggetto."""
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return {"verde": g - np.maximum(r, b), "blu": b - np.maximum(r, g), "magenta": np.minimum(r, b) - g}[bg]


def cutout(p, bg, keep=None, lo=0.10, hi=0.94, rim=2.6):
    """Trasparenza dalla differenza col fondale, poi il colore del fondale viene tolto dall'orlo."""
    edge = np.concatenate([p[:6].reshape(-1, 3), p[-6:].reshape(-1, 3), p[:, :6].reshape(-1, 3), p[:, -6:].reshape(-1, 3)])
    back = np.median(edge, 0)
    full = excess(back[None, None], bg)[0, 0]
    a = 1 - np.clip(excess(p, bg) / full, 0, 1)
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    if keep is not None:  # foglie della carota: verdi davvero, ma il fondale non contiene rosso
        keep = keep & (p[..., 2] < 95) & (p[..., 0] / np.maximum(p[..., 1], 1) > 0.24)
        a = np.where(keep, np.maximum(a, np.clip((p[..., 0] / np.maximum(p[..., 1], 1) - 0.22) / 0.2, 0, 1)), a)
    lab, n = nd.label(a > 0.3, EIGHT)
    size = np.bincount(lab.ravel()); size[0] = 0
    big = size[lab] >= size.max() * 0.02
    a = np.where(nd.binary_dilation(big, iterations=3), a, 0)
    a = np.where(nd.distance_transform_edt(a > 0.12) > 5, 1, a)  # il corpo è sempre pieno
    c = (p - back * (1 - a[..., None])) / np.maximum(a[..., None], 0.25)
    c = np.clip(c, 0, 255)
    ex = np.maximum(0, excess(c, bg))
    if keep is not None:
        ex = np.where(keep, np.maximum(0, c[..., 1] - c[..., 0] * 1.35), ex)
    if bg == "verde":
        c[..., 1] -= ex
    elif bg == "blu":
        c[..., 2] -= ex
    else:
        c[..., 0] -= ex; c[..., 2] -= ex
    # sull'orlo il colore è mescolato al fondale: si prende da poco più all'interno (non per baffi e fili sottili)
    depth = nd.distance_transform_edt(a > 0.5)
    deep = depth > rim
    k = np.clip((depth - rim * 0.4) / (rim * 0.6), 0, 1)
    k = np.where(nd.distance_transform_edt(~deep) > rim + 1.9, 1, k)[..., None]
    return np.dstack([c * k + bleed(c, deep) * (1 - k), a * 255])


def crop(im, pad=2):
    ys, xs = np.where(im[..., 3] > 20)
    y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + 1 + pad, max(0, xs.min() - pad), xs.max() + 1 + pad
    return im[y0:y1, x0:x1], (x0, y0)


def resize(im, w, h):
    a = im[..., 3] / 255
    pre = np.dstack([bleed(im[..., :3], im[..., 3] > 128) * a[..., None], im[..., 3]])
    ch = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32), "F").resize((round(w), round(h)), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    return np.dstack([np.clip(np.dstack(ch[:3]) / np.maximum(al / 255, 1 / 255)[..., None], 0, 255), al])


def fit(im, w):
    return resize(im, w, im.shape[0] * w / im.shape[1])


def over(dst, im, x, y):
    """Appoggia `im` su `dst` con l'angolo in (x, y)."""
    x, y = round(x), round(y)
    h, w = im.shape[:2]; H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    s = im[y0 - y:y1 - y, x0 - x:x1 - x]; d = dst[y0:y1, x0:x1]
    sa, da = s[..., 3:4] / 255, d[..., 3:4] / 255
    oa = sa + da * (1 - sa)
    d[..., :3] = (s[..., :3] * sa + d[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-4)
    d[..., 3:4] = oa * 255


def room_light(im, k=1.0):
    """La stanza è illuminata dalla finestra a destra e il tappeto rosa rimanda luce calda dal basso."""
    h, w = im.shape[:2]
    ys, xs = np.where(im[..., 3] > 128)
    yy, xx = np.mgrid[:h, :w]
    u = np.clip((xx - xs.min()) / max(1, np.ptp(xs)), 0, 1)
    v = np.clip((yy - ys.min()) / max(1, np.ptp(ys)), 0, 1)
    c = im[..., :3] * np.array([1.02, 0.995, 0.96])
    c = c * (0.93 + 0.12 * u)[..., None]
    low = np.clip((v - 0.62) / 0.38, 0, 1) ** 1.5
    c = c * (1 - 0.22 * k * low)[..., None] + np.array([222, 140, 122]) * (0.10 * k * low)[..., None]
    return np.dstack([np.clip(c, 0, 255), im[..., 3]])


def hue(im, deg, sat=1.0, val=1.0, where=None):
    """Cambia tinta tenendo tessuto, pieghe e luce della foto."""
    h = R.hsv(im[..., :3])
    h[..., 0] = (h[..., 0] + deg * 255 / 360) % 256
    h[..., 1] = np.clip(h[..., 1] * sat, 0, 255); h[..., 2] = np.clip(h[..., 2] * val, 0, 255)
    c = R.unhsv(h)
    if where is not None:
        w = nd.gaussian_filter(where.astype(float), 0.8)[..., None]
        c = c * w + im[..., :3] * (1 - w)
    return np.dstack([c, im[..., 3]])


def save(im, rel, quality=90):
    a = im[..., 3]
    im = np.dstack([bleed(im[..., :3], a > 24), a])
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(np.clip(np.rint(im), 0, 255).astype(np.uint8), "RGBA").save(path, "WEBP", quality=quality, alpha_quality=100, method=6)
    print(f"{rel:38s} {im.shape[1]}x{im.shape[0]}  {os.path.getsize(path) // 1024} KB")


# ---------------------------------------------------------------- Pappa

STRIPS = {"nina": "nina_striscia_mangia.png", "buddy": "buddy_striscia_mangia.png", "cookie": "coniglio_striscia_mangia.png"}
POSES = ("annusa", "mangia", "sazio")
PANEL_X = ((15, 485), (515, 985), (1015, 1485))
# righe del fondale verde in ogni riquadro, fermandosi prima della scritta
PANEL_Y = {"buddy": ((77, 381), (66, 381), (54, 375)), "nina": ((111, 381), (117, 381), (115, 381)), "cookie": ((63, 381), (53, 381), (49, 381))}


# foglie della carota di Cookie (x0, x1, y0, y1) in ogni riquadro
LEAVES = ((276, 295, 280, 296), (222, 270, 268, 314), (336, 354, 290, 307))
# ingrandimento sullo schermo di ogni posa, in 400esimi della larghezza del peluche: così la testa resta grande uguale
POSE_K = {"nina": (1.60, 1.50, 2.00), "buddy": (1.55, 1.50, 1.50), "cookie": (1.55, 1.55, 1.65)}
# riga delle zampe: è quella che poggia sulla linea del pavimento (la ciotola sta un po' più avanti)
FOOT_Y = {"nina": (246, 243, 235), "buddy": (292, 297, 292), "cookie": (289, 292, 305)}
# ciotola piena da sola, ritagliata dalla posa ANNUSA
FULL_BOWL = {
    "nina": [(100, 266), (100, 235), (111, 215), (117, 207), (143, 197), (152, 195), (184, 194), (190, 199), (200, 203), (206, 205), (214, 208.5),
             (219.5, 212), (224, 235), (232, 246), (232, 266)],
    "buddy": [(322, 300), (322, 270), (336, 238), (345, 234), (358, 231), (365, 229), (374, 228), (383, 225), (400, 222), (415, 225), (430, 229),
              (445, 233), (454, 240), (467, 275), (467, 300)],
    "cookie": [(276, 281), (296, 279.5), (307, 279.5), (310, 270), (315, 246), (320, 243), (340, 240), (372, 240), (392, 244), (403, 251), (412, 285),
               (412, 304), (360, 313), (300, 308), (276, 296)],
}
# nella posa SODDISFATTO la ciotola è più piccola che nelle altre due: la si riporta alla stessa misura
EMPTY_BOWL = {
    "nina": (1.16, (240, 256), [(195, 243), (199, 238), (201, 226), (205, 221), (215, 218.6), (237, 217.4), (262, 218.4), (272, 220.4), (276.5, 225),
                                (280, 238), (284, 245), (284, 252), (270, 258), (238, 259), (205, 256), (195, 250)]),
    "cookie": (1.30, (246, 322), [(238, 308), (243, 298), (245, 290), (252, 286), (265, 284), (282, 284), (297, 286.6), (305, 289.6), (309.5, 297), (311.5, 303),
                                  (318, 297), (328, 291), (340, 289), (353, 294), (353, 306), (330, 319), (312, 325), (300, 324), (278, 324), (250, 322), (238, 315)]),
}


def panel(who, i):
    p = src("sprite-src-pasto", STRIPS[who])
    (x0, x1), (y0, y1) = PANEL_X[i], PANEL_Y[who][i]
    p = p[y0 + 1:y1, x0 + 1:x1 - 1]
    keep = None
    if who == "cookie":
        keep = np.zeros(p.shape[:2], bool); lx0, lx1, ly0, ly1 = LEAVES[i]; keep[ly0:ly1, lx0:lx1] = True
    im = cutout(p, "verde", keep)
    rgb = im[..., :3]
    vivid = (rgb.max(-1) - rgb.min(-1) > rgb.max(-1) * 0.38) & (rgb.max(-1) > 55)
    vivid = nd.binary_dilation(nd.binary_opening(vivid, iterations=1), iterations=2)  # occhi, ciotola, croccantini
    if who == "nina":
        rgb = R.despill_nina(rgb, vivid)
    elif who == "buddy":
        red = (rgb[..., 0] > 70) & (rgb[..., 1] < rgb[..., 0] * 0.45)
        w = nd.gaussian_filter(nd.binary_dilation(red).astype(float), 0.8)[..., None]
        rgb = R.despill_buddy(rgb) * (1 - w) + rgb * w
    return np.dstack([rgb, im[..., 3]])


def only(im, points):
    a = im[..., 3] * R.polygon(im.shape[:2], points, 0.45)
    lab, n = nd.label(a > 40, EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
    return np.dstack([im[..., :3], np.where(nd.binary_dilation(lab == size.argmax(), iterations=2), a, 0)])


def bowl_box(im):
    """Riquadro della ciotola rossa (il collare di Buddy è più in alto e più piccolo)."""
    r, g, b, a = (im[..., i] for i in range(4))
    red = (r > 95) & (g < r * 0.42) & (b < r * 0.45) & (a > 200)
    red[: int(im.shape[0] * 0.6)] = False
    lab, n = nd.label(nd.binary_closing(red, iterations=2), EIGHT)
    size = np.bincount(lab.ravel()); size[0] = 0
    ys, xs = np.where(lab == size.argmax())
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def meals():
    for who in STRIPS:
        for i, pose in enumerate(POSES):
            im = panel(who, i)
            if i == 0:
                full, _ = crop(only(im, FULL_BOWL[who]), 1)
                if who == "nina":  # guarda a sinistra come la posa: la si gira come le altre
                    full = full[:, ::-1]
                save(full, f"pasto/ciotola-{who}.webp", 92)
            if i == 2 and who in EMPTY_BOWL:
                k, (cx, cy), pts = EMPTY_BOWL[who]
                part, (ox, oy) = crop(only(im, pts), 1)
                big = np.zeros((im.shape[0] + 30, im.shape[1], 4)); big[:im.shape[0]] = im
                over(big, resize(part, part.shape[1] * k, part.shape[0] * k), cx + (ox - cx) * k, cy + (oy - cy) * k)
                im = big
            bx0, by0, bx1, by1 = bowl_box(im)
            foot = FOOT_Y[who][i]
            im, (ox, oy) = crop(im)
            bowl, W = (bx0 + bx1) / 2 - ox, im.shape[1]
            left = {"nina": (0,), "buddy": (1,), "cookie": (1,)}[who]
            if i in left:  # tutte rivolte a destra: il motore le specchia da sé
                im, bowl = im[:, ::-1], W - bowl
            save(im, f"pasto/{who}-{pose}.webp", 92)
            print(f"  {who} {pose}: k {POSE_K[who][i]}, ciotola x {bowl:.0f} larga {(bx1 - bx0) * POSE_K[who][i]:.0f}, bordo y {by0 - oy}, zampe y {foot - oy}")


# ---------------------------------------------------------------- Oggetti

def photo(name, bg):
    """Le foto generate sono grandi: l'orlo mescolato al fondale è più largo, poi sparisce rimpicciolendo."""
    return crop(cutout(src("sprite-src-oggetti", name + ".webp"), bg, lo=0.30, hi=0.96, rim=9))[0]


def liquid(tint, body, shine, flip=False):
    """Pozza: la forma e i riflessi vengono dalla foto dell'acqua, cambiano colore e trasparenza."""
    y = luma(src("sprite-src-oggetti", "pozzanghera.webp"))
    lab, n = nd.label(nd.binary_closing(y > 26, iterations=5), EIGHT)
    size = np.bincount(lab.ravel()); size[0] = 0
    body_m = nd.binary_fill_holes(lab == size.argmax())
    shape = nd.gaussian_filter(nd.binary_opening(body_m, iterations=16).astype(float), 5) > 0.5
    far = nd.distance_transform_edt(~shape)
    lab, n = nd.label(nd.binary_dilation((y > 40) & (far > 14), iterations=4), EIGHT)
    drops = np.zeros_like(shape)
    for i, box in enumerate(nd.find_objects(lab), 1):  # solo goccioline tonde, non i riflessi sottili intorno
        bh, bw = box[0].stop - box[0].start, box[1].stop - box[1].start
        if 10 < bw < 60 and bh > bw * 0.35:
            drops[box] |= nd.binary_fill_holes(lab[box] == i)
    m = np.clip(nd.gaussian_filter((shape | drops).astype(float), 1.6) * 1.6 - 0.3, 0, 1)
    depth = np.clip(nd.distance_transform_edt(shape | drops) / 46, 0, 1)
    light = np.clip((y - 40) / 175, 0, 1) * shine
    base = np.array(tint)[None, None] * (0.80 + 0.24 * depth)[..., None]
    c = base * (1 - light[..., None]) + np.array([255, 253, 248]) * light[..., None]
    a = body * (0.78 + 0.22 * (1 - depth))
    im = np.dstack([np.clip(c, 0, 255), 255 * m * (a + (1 - a) * light)])
    im = crop(im)[0]
    return im[:, ::-1] if flip else im


def splash():
    y = luma(src("sprite-src-oggetti", "schizzo.webp"))
    k = np.clip((y - 14) / 120, 0, 1)[..., None]
    c = np.array([104, 160, 190]) * (1 - k) + np.array([250, 253, 255]) * k
    return crop(np.dstack([c, 255 * np.clip((y - 14) / 95, 0, 1)]))[0]


def shards(im, pieces, rim):
    """Cocci: pezzi della stessa foto, con lo spessore chiaro della rottura."""
    out = np.zeros((190, 480, 4))
    for (pts, deg, x, y, k) in pieces:
        h, w = im.shape[:2]
        part = np.dstack([im[..., :3], im[..., 3] * R.polygon((h, w), [(px * w, py * h) for px, py in pts], 0.6)])
        part = crop(part, 6)[0]
        pil = Image.fromarray(np.clip(np.dstack([bleed(part[..., :3], part[..., 3] > 128), part[..., 3]]), 0, 255).astype(np.uint8), "RGBA")
        pil = pil.resize((round(pil.width * k), round(pil.height * k * 0.62)), Image.LANCZOS).rotate(deg, Image.BICUBIC, expand=True)
        part = np.asarray(pil).astype(float)
        side = np.dstack([np.ones(part.shape[:2] + (3,)) * np.array(rim), part[..., 3]])
        for d in range(6, 0, -1):
            s = side.copy(); s[..., :3] *= 0.86 + 0.14 * (1 - d / 6); over(out, s, x + d * 0.5, y + d)
        over(out, part, x, y)
    return crop(out)[0]


def toy(im, size, cy):
    """Tela 320x320 come il riquadro 96x96 del giocattolo: appoggio a terra a y = 82, centro x = 48."""
    u = 320 / 96
    k = size * u / max(im.shape[:2])
    im = resize(im, im.shape[1] * k, im.shape[0] * k)
    out = np.zeros((320, 320, 4)); over(out, im, 48 * u - im.shape[1] / 2, cy * u - im.shape[0] / 2)
    return out


def is_hue(im, lo, hi, smin=0.18):
    h = R.hsv(im[..., :3]); d = h[..., 0] * 360 / 256
    d = np.where(d > 300, d - 360, d)
    return (d > lo) & (d < hi) & (h[..., 1] > smin * 255)


def objects():
    # --- tazza e vaso, in piedi e vuoti
    tazza = photo("tazza", "verde")
    save(room_light(fit(tazza, 320)), "mondo/tazza.webp")
    r, g, b = (tazza[..., i] for i in range(3))
    h, w = tazza.shape[:2]
    cocoa = (r - b > 45) & (luma(tazza) < 160) & (np.mgrid[:h, :w][0] < h * 0.30)
    lab, n = nd.label(cocoa, EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
    cocoa = nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(lab == size.argmax(), iterations=6)), iterations=3)
    k = nd.gaussian_filter(cocoa.astype(float), 1.5)[..., None]
    y = luma(tazza)[..., None]
    vuota = np.dstack([tazza[..., :3] * (1 - k) + np.array([196, 122, 134]) * (0.55 + y / 330) * k, tazza[..., 3]])
    save(room_light(fit(vuota, 320)), "mondo/tazza-vuota.webp")
    vaso = photo("vaso", "magenta")
    save(room_light(fit(vaso, 260)), "mondo/vaso.webp")

    # --- liquidi e cocci
    acqua = liquid((92, 160, 194), 0.66, 0.85)
    save(fit(acqua, 560), "oggetti/pozzanghera.webp", 88)
    save(fit(splash(), 560), "oggetti/schizzo.webp", 82)
    save(fit(liquid((226, 186, 62), 0.80, 0.70, True), 320), "mondo/pipi.webp")
    save(fit(liquid((122, 72, 46), 0.97, 0.34, True), 420), "mondo/cioccolata.webp")
    fiore, bagnato = fit(vaso, 260), fit(acqua, 420)
    petali = ([(133, 86), (110, 62), (107, 25), (121, 7), (140, 4), (159, 13), (170, 35), (164, 62), (146, 84)],
              [(150, 92), (170, 62), (200, 43), (221, 46), (227, 65), (219, 89), (195, 106), (166, 104)],
              [(116, 113), (95, 94), (60, 88), (43, 100), (45, 118), (62, 136), (90, 140), (110, 127)])
    for i, deg, px, py, s in ((0, 20, 262, 22, 58), (1, 60, 322, 66, 54), (2, -14, 180, 70, 56), (0, 115, 372, 30, 50)):  # petali caduti nell'acqua
        q = crop(only(fiore, petali[i]), 1)[0]
        pil = Image.fromarray(np.clip(np.dstack([bleed(q[..., :3], q[..., 3] > 200), q[..., 3]]), 0, 255).astype(np.uint8), "RGBA").rotate(deg, Image.BICUBIC, expand=True)
        q = np.asarray(pil.resize((s, round(s * pil.height / pil.width * 0.55)), Image.LANCZOS)).astype(float)
        ombra = np.dstack([np.zeros(q.shape[:2] + (3,)) + np.array([60, 84, 104]), nd.gaussian_filter(q[..., 3], 1.5) * 0.45])
        over(bagnato, ombra, px - 2, py + 4); over(bagnato, q, px, py)
    save(bagnato, "mondo/acqua-vaso.webp")
    save(shards(tazza, [([(0.05, 0.35), (0.28, 0.30), (0.36, 0.52), (0.12, 0.62)], 8, 8, 62, 0.42), ([(0.22, 0.45), (0.52, 0.42), (0.44, 0.74), (0.26, 0.70)], -20, 120, 34, 0.46),
                        ([(0.46, 0.60), (0.68, 0.52), (0.66, 0.92), (0.50, 0.86)], 34, 236, 50, 0.44), ([(0.10, 0.68), (0.30, 0.74), (0.22, 0.92)], 60, 372, 74, 0.44)], (246, 236, 232)), "mondo/cocci-tazza.webp")
    save(shards(vaso, [([(0.05, 0.62), (0.42, 0.55), (0.50, 0.74), (0.16, 0.82)], 10, 8, 60, 0.50), ([(0.30, 0.70), (0.72, 0.66), (0.62, 0.92), (0.36, 0.95)], -24, 118, 36, 0.52),
                       ([(0.56, 0.56), (0.92, 0.64), (0.90, 0.80), (0.60, 0.78)], 28, 240, 50, 0.52), ([(0.20, 0.80), (0.44, 0.84), (0.34, 0.97)], 50, 372, 74, 0.56)], (226, 150, 112)), "mondo/cocci-vaso.webp")
    save(room_light(fit(photo("pupu", "verde"), 300)), "mondo/pupu.webp")

    # --- giochi della scena
    stella = photo("stella", "blu")
    save(fit(stella, 300), "oggetti/stella.webp")
    save(fit(photo("manina", "blu"), 150), "oggetti/manina.webp")  # indica il gesto nelle figure «come si gioca»
    p = src("sprite-src-oggetti", "piuma.webp")
    piuma = cutout(p, "blu", lo=0.22, hi=0.98, rim=9)
    ys, xs = np.where(piuma[..., 3] > 60); bottom, cx = ys.max(), int(np.median(xs))
    H = int((bottom - 190) * 120 / 117); W2 = H // 4
    piuma = np.pad(piuma, ((0, 80), (200, 200), (0, 0)))[190:190 + H, cx + 200 - W2:cx + 200 + W2].copy()
    piuma[..., 3] *= np.clip(np.mgrid[:H, :W2 * 2][0] / (H * 0.10), 0, 1)
    save(fit(piuma, 260), "oggetti/piuma.webp")

    # --- giocattolo della scena libera, normale e «regalo di Legame»
    gomitolo = photo("gomitolo", "verde")
    save(toy(hue(gomitolo, -8, 1.5, 0.97), 44, 60.5), "giochi/gomitolo.webp")
    h, w = gomitolo.shape[:2]; yy, xx = np.mgrid[:h, :w] / float(h)
    lilla = hue(gomitolo, -88, 1.25, 0.98)
    band = np.abs(yy - 0.86 + 0.66 * xx + 0.13 * np.sin(xx * 3.1)) < 0.085
    crema = hue(gomitolo, 48, 0.62, 1.03)
    k = nd.gaussian_filter(band.astype(float), 1.2)[..., None]
    lilla[..., :3] = lilla[..., :3] * (1 - k) + crema[..., :3] * k
    regalo = toy(lilla, 44, 60.5)
    bell = cutout(p, "blu", lo=0.22, hi=0.98)[340:480, 300:420].copy()
    gold = is_hue(bell, 26, 66, 0.30) & (bell[..., 3] > 128)
    lab, n = nd.label(nd.binary_opening(gold, iterations=2), EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
    gold = nd.binary_fill_holes(nd.binary_closing(np.pad(lab == size.argmax(), 20), iterations=10))[20:-20, 20:-20]
    bell[..., 3] = 255 * np.clip(nd.gaussian_filter(gold.astype(float), 1.2) * 1.6 - 0.3, 0, 1)
    over(regalo, fit(crop(bell, 1)[0], 46), 190, 216)
    save(regalo, "giochi/gomitolo-regalo.webp")
    ball = crop(R.photo_object("pallina", 5.0))[0]
    save(toy(ball, 40, 62), "giochi/pallina.webp")
    lime = is_hue(ball, 45, 100, 0.22)
    blu = hue(ball, 138, 0.62, 1.02, nd.binary_opening(lime, iterations=2))
    regalo = toy(blu, 40, 62)
    for x, y, s, deg in ((128, 176, 40, 10), (196, 162, 26, -18), (118, 232, 24, 24), (182, 236, 32, -8)):
        st = Image.fromarray(np.clip(stella, 0, 255).astype(np.uint8), "RGBA").rotate(deg, Image.BICUBIC, expand=True)
        st = np.asarray(st.resize((s, round(s * st.height / st.width)), Image.LANCZOS)).astype(float)
        over(regalo, st, x - s / 2, y - s / 2)
    save(regalo, "giochi/pallina-regalo.webp")
    carota = photo("carota", "blu")
    save(toy(carota, 66, 82 - 33 + 0.5), "giochi/carota.webp")
    body = is_hue(carota, 2, 34, 0.62)
    rossa = hue(carota, -20, 0.90, 0.98, nd.binary_closing(body, iterations=2))
    ch, cw = carota.shape[:2]
    heart = (carota[..., 2] > 95) & (carota[..., 0] > 170) & (np.abs(np.mgrid[:ch, :cw][0] / ch - 0.5) < 0.2)
    lab, n = nd.label(nd.binary_opening(heart, iterations=3), EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
    ys, xs = np.where(lab == size.argmax())
    s = int(np.ptp(xs) * 1.35)
    over(rossa, fit(stella, s), (xs.min() + xs.max()) / 2 - s / 2, (ys.min() + ys.max()) / 2 - s / 2)
    save(toy(rossa, 66, 82 - 33 + 0.5), "giochi/carota-regalo.webp")

    # --- regali di Legame sul tappeto
    cuscino = fit(photo("cuscino", "verde"), 420)
    pink = is_hue(cuscino, -60, 14, 0.07)
    tint = {"nina": (0, 1.0, 1.0), "buddy": (138, 0.72, 0.98), "cookie": (-84, 0.92, 1.0)}
    for who, (deg, sat, val) in tint.items():
        cus = hue(cuscino, deg, sat, val, pink) if deg else cuscino
        save(room_light(cus, 0.8), f"arredo/cuscino-{who}.webp")
        ch, cw = cus.shape[:2]
        coperta = hue(cuscino, 48, 0.55, 1.04)
        base = np.zeros((250, 460, 4))
        # copertina piegata: due strati bassi color crema, il secondo con il bordo del colore del peluche
        over(base, resize(coperta, 456, 118), 2, 130)
        over(base, resize(cus, 440, 104), 10, 122)
        over(base, resize(coperta, 432, 104), 14, 110)
        over(base, resize(cus, 300, 300 * ch / cw * 1.02), 80, 18)
        save(room_light(crop(base)[0], 0.8), f"arredo/angolo-{who}.webp")


# ---------------------------------------------------------------- Oggetti rotti ed effetti

def onto(im, w, h, k, x=0.5):
    """Tela w x h con l'immagine scalata di k, appoggiata in basso: stessa misura della versione intera."""
    im = resize(im, im.shape[1] * k, im.shape[0] * k)
    out = np.zeros((h, w, 4)); over(out, im, (w - im.shape[1]) * x, h - im.shape[0])
    return out


def light(name, lo, hi, box=None):
    """Foto su fondale nero (luna, goccia, sbuffo): dove c'è luce c'è l'oggetto."""
    p = src("sprite-src-oggetti", name + ".webp"); y = nd.gaussian_filter(luma(p), 0.8)
    a = np.clip((y - lo) / (hi - lo), 0, 1)
    return np.dstack([p / np.maximum(a, 0.35)[..., None], 255 * a])


def effects():
    # --- tazza e vaso rotti, grandi come quelli interi
    tazza = photo("tazza-rotta", "verde"); save(room_light(onto(tazza, 320, 297, 320 / tazza.shape[1])), "mondo/tazza-rotta.webp")
    vaso = photo("vaso-rotto", "magenta"); save(room_light(onto(vaso, 260, 539, min(539 / vaso.shape[0], 260 / vaso.shape[1]))), "mondo/vaso-rotto.webp")

    # --- effetti piccoli: tela quadrata, si vedono a 16-40 px
    def small(im, name, size=112, deg=0, k=0.96):
        if deg:
            im = np.asarray(Image.fromarray(np.clip(np.dstack([bleed(im[..., :3], im[..., 3] > 128), im[..., 3]]), 0, 255).astype(np.uint8), "RGBA").rotate(deg, Image.BICUBIC, expand=True)).astype(float)
        im = crop(im, 0)[0]
        s = size * k / max(im.shape[:2]); im = resize(im, im.shape[1] * s, im.shape[0] * s)
        out = np.zeros((size, size, 4)); over(out, im, (size - im.shape[1]) / 2, (size - im.shape[0]) / 2)
        save(out, f"effetti/{name}.webp", 88)

    small(hue(photo("cuore", "verde"), 0, 0.86, 1.32), "cuore")
    small(hue(photo("scintilla", "blu"), 2, 1.0, 1.14), "scintilla")
    small(photo("pesciolino", "verde"), "pesciolino", deg=10)
    small(photo("ossetto", "verde"), "ossetto")
    zeta = photo("zeta", "verde")
    small(hue(zeta, 0, 1.25, 0.96), "zeta", deg=8)
    for name in ("gomitolo", "carota"):
        small(photo(name, {"gomitolo": "verde", "carota": "blu"}[name]) if name == "carota" else hue(photo(name, "verde"), -8, 1.5, 0.97), name)
    small(crop(R.photo_object("pallina", 5.0))[0], "pallina")

    goccia = light("goccia", 10, 60)
    solid = nd.binary_fill_holes(nd.binary_closing(np.pad(goccia[..., 3] > 90, 20), iterations=12))[20:-20, 20:-20]
    m = np.clip(nd.gaussian_filter(solid.astype(float), 2) * 1.6 - 0.3, 0, 1)
    p = src("sprite-src-oggetti", "goccia.webp"); y = np.clip(luma(p) / 235, 0, 1)[..., None]
    c = np.array([58, 142, 204]) * (1 - y ** 0.8) + np.array([250, 254, 255]) * y ** 0.8
    small(np.dstack([c, 255 * m * 0.94]), "goccia")

    # sbuffo di broncio: il fumo della foto, tinto di rosso caldo così si vede sul muro chiaro
    p = src("sprite-src-oggetti", "sbuffo.webp"); y = nd.gaussian_filter(luma(p), 1.0)
    a = np.clip((y - 14) / 130, 0, 1) ** 0.8
    t = np.clip(y / 215, 0, 1)[..., None]
    small(np.dstack([np.array([150, 18, 34]) * (1 - t) + np.array([250, 122, 108]) * t, 255 * a * 0.96]), "sbuffo", 128)

    luna = crop(light("luna", 22, 80), 6)[0]
    luna[..., :3] = bleed(luna[..., :3], nd.binary_erosion(luna[..., 3] > 250, iterations=3))
    save(fit(np.dstack([np.clip(luna[..., :3] * np.array([1.06, 1.02, 0.94]), 0, 255), luna[..., 3]]), 260), "effetti/luna.webp")


# ---------------------------------------------------------------- Dolcetto che calma

def bitten(im, keep, seed):
    """Quel che resta dopo un morso: orlo a denti e, sul taglio, la pasta chiara del biscotto."""
    h, w = im.shape[:2]
    yy, xx = np.mgrid[:h, :w].astype(float)
    r, x = h * 0.17, w * keep
    left = xx < x
    for i, y in enumerate(np.linspace(0.04, 0.96, 4)):
        left &= np.hypot(xx - x - r * (0.18 if i % 2 else -0.10), yy - y * h) > r
    lab, n = nd.label(nd.binary_opening(left & (im[..., 3] > 60), iterations=2), EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
    left = nd.binary_dilation(lab == size.argmax(), iterations=3) & left
    m = np.clip(nd.gaussian_filter(left.astype(float), 0.8) * 1.6 - 0.3, 0, 1)
    near = nd.distance_transform_edt(~((~left) & (xx > x - r * 1.6)))  # distanza dal morso
    dough = np.clip((9 - near) / 3, 0, 1)[..., None]
    grain = nd.gaussian_filter(np.random.default_rng(seed).normal(0, 1, (h, w)), 1.1) * 46
    paste = np.array([236, 190, 124]) + grain[..., None] - np.clip(4 - near, 0, 4)[..., None] * 9
    return crop(np.dstack([im[..., :3] * (1 - dough) + np.clip(paste, 90, 252) * dough, im[..., 3] * m]), 1)[0]


def treats():
    """Un biscotto per peluche, in orizzontale: intero, dopo un morso e dopo due (tutti nella stessa scala)."""
    for i, (name, deg) in enumerate((("pesciolino", 0), ("ossetto", 0), ("carotina", -50))):
        im = photo("biscotto-" + name, "blu")
        if deg:  # la carotina è fotografata in diagonale: la si stende, con la punta a destra (si mangia per prima)
            c = np.clip(np.dstack([bleed(im[..., :3], im[..., 3] > 128), im[..., 3]]), 0, 255).astype(np.uint8)
            im = crop(np.asarray(Image.fromarray(c, "RGBA").rotate(deg, Image.BICUBIC, expand=True)).astype(float))[0][:, ::-1]
        im = fit(im, 240)
        save(im, f"oggetti/biscotto-{name}.webp", 90)
        for bite, keep in ((1, 0.66), (2, 0.36)):
            save(bitten(im, keep, 10 * i + bite), f"oggetti/biscotto-{name}-{bite}.webp", 90)


# ---------------------------------------------------------------- Ciotola vuota e stanza su più piani

def empty_bowls():
    """La ciotola vuota di quando chiede la pappa: stessa tela e stesso posto di quella piena."""
    for who in STRIPS:
        full = np.asarray(Image.open(os.path.join(ROOT, "client", "src", "assets", "pasto", f"ciotola-{who}.webp")).convert("RGBA")).astype(float)
        h, w = full.shape[:2]
        p = src("sprite-src-oggetti", f"ciotola-vuota-{who}.webp")
        a = np.clip((250 - p.min(-1)) / 120, 0, 1)  # fondale bianco: il rosso ha sempre un canale scuro
        a = np.where(nd.binary_fill_holes(a > 0.5), np.maximum(a, nd.binary_erosion(nd.binary_fill_holes(a > 0.5), iterations=3)), a)
        c = np.clip((p - 255 * (1 - a[..., None])) / np.maximum(a[..., None], 0.3), 0, 255)
        cut, _ = crop(np.dstack([bleed(c, nd.binary_erosion(a > 0.95, iterations=2)), a * 255]), 0)
        rgb = full[..., :3]
        red = (rgb[..., 0] > 80) & (rgb[..., 1] < rgb[..., 0] * 0.45) & (full[..., 3] > 128)
        ys, xs = np.where(red)
        x0, x1, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.max()) + 1
        if who == "cookie":  # davanti c'è la carota: il riquadro della ciotola è misurato a mano
            x0, x1, y1 = 30, 129, 58
        k = (x1 - x0) / cut.shape[1]
        small = resize(cut, x1 - x0, cut.shape[0] * k)
        out = np.zeros((h, w, 4)); over(out, small, x0, y1 - small.shape[0])
        save(out, f"pasto/ciotola-vuota-{who}.webp", 92)


def room():
    """Aggiunge le due panche alla stanza dipinta: fuori dai mobili nuovi restano i pixel dell'originale."""
    for name, new in (("stanza-nina", "stanza-piani"), ("stanza-nina-wide", "stanza-piani-wide")):
        old = Image.open(os.path.join(ROOT, "sprite-src-originali", "stanza", name + ".webp")).convert("RGB")
        gen = Image.open(os.path.join(ROOT, "sprite-src-stanza", new + ".webp")).convert("RGB").resize(old.size, Image.LANCZOS)
        a, b = np.asarray(old).astype(float), np.asarray(gen).astype(float)
        soft = lambda p: nd.gaussian_filter(p, (4, 4, 0))
        m = nd.binary_opening(np.abs(soft(a) - soft(b)).mean(-1) > 9, iterations=3)
        m = nd.binary_closing(np.pad(m, 40, mode="edge"), iterations=24)[40:-40, 40:-40]
        lab, n = nd.label(m); size = np.bincount(lab.ravel()); size[0] = 0
        m = nd.binary_dilation(nd.binary_fill_holes(lab == size.argmax()), iterations=6)
        w = nd.gaussian_filter(m.astype(float), 5)[..., None]
        w = np.clip(w * 1.6, 0, 1)
        out = a * (1 - w) + b * w
        path = os.path.join(OUT, name + ".webp")
        Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8), "RGB").save(path, "WEBP", quality=88, method=6)
        print(f"{name}.webp  {old.size[0]}x{old.size[1]}  {os.path.getsize(path) // 1024} KB, ridipinto {m.mean() * 100:.0f}%")


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "tutto"
    if what in ("pasto", "tutto"):
        meals()
    if what in ("ciotole", "tutto"):
        empty_bowls()
    if what in ("oggetti", "tutto"):
        objects()
    if what in ("dolcetti", "tutto"):
        treats()
    if what in ("effetti", "tutto"):
        effects()
    if what in ("stanza", "tutto"):
        room()
