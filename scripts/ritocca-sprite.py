#!/usr/bin/env python3
"""Ritocca gli sprite partendo SEMPRE dagli originali in `sprite-src-originali/`.

- Buddy: rifà il ritaglio dai fogli sorgente (`sprite-src-buddy/`) con una maschera
  che non mangia mento, naso e zampe; posizione e misura sulla tela non cambiano.
- Nina: toglie i riflessi verdi del fondale, senza toccare occhi e pallina.
- Cookie: toglie il filo verde sul contorno, con la tinta del pelo subito più interno.
- Oggetti: scatola, corda e pallina restano fotografie, al doppio della misura e con l'orlo liscio
  (il ritaglio originale è seghettato); nelle immagini con il peluche si puliscono solo i riflessi sul pelo.

Nessuna immagine viene generata: si usano solo i pixel già presenti nel progetto.
Serve Python con numpy, scipy e pillow. Uso: python3 scripts/ritocca-sprite.py [nina|buddy|cookie|oggetti|tutto]
"""
import contextlib
import io
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG = os.path.join(ROOT, "sprite-src-originali")
OUT = os.environ.get("RITOCCO_OUT", os.path.join(ROOT, "client", "src", "assets"))
EIGHT = np.ones((3, 3))


def load(path):
    return np.asarray(Image.open(path).convert("RGBA")).astype(float)


def bleed(rgb, solid):
    """Estende i colori dei pixel pieni sotto quelli trasparenti: la compressione non riporta aloni sul bordo."""
    if not solid.any():
        return rgb
    iy, ix = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return np.where(solid[..., None], rgb, rgb[iy, ix])


def save(rgba, rel):
    a = rgba[..., 3]
    rgba = np.dstack([bleed(rgba[..., :3], a > 24), a])
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(np.clip(np.rint(rgba), 0, 255).astype(np.uint8), "RGBA").save(
        path, "WEBP", quality=90, alpha_quality=100, method=6, exact=True)


def luma(c):
    return c[..., 0] * 0.299 + c[..., 1] * 0.587 + c[..., 2] * 0.114


def relight(before, after, k):
    """Togliere il verde scurisce: restituisce una parte della luce persa."""
    gain = 1 + k * (luma(before) / np.maximum(luma(after), 1) - 1)
    return after * np.clip(gain, 1, 1.35)[..., None]


# ---------------------------------------------------------------- Nina

def despill_nina(rgb, keep):
    """Pelo nero, bianco e grigio: il verde non può superare il rosso. `keep` protegge occhi e pallina."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    ex = np.maximum(0, g - (r * 0.985 + 1))
    out = np.dstack([r, g - ex, np.maximum(np.minimum(b, r * 0.95), b - ex * 0.7)])
    out[..., 2] = np.minimum(out[..., 2], r * 1.02 + 3)
    out = relight(rgb, out, 0.35 * np.clip((luma(rgb) - 60) / 80, 0, 1))
    w = nd.gaussian_filter(keep.astype(float), 1.0)[..., None]
    return out * (1 - w) + rgb * w


def nina(rel):
    im = load(os.path.join(ORIG, rel))
    rgb, a = im[..., :3].copy(), im[..., 3].copy()
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # polvere del fondale: velo quasi trasparente lontano dal corpo (i baffi restano)
    if "penzola" in rel:
        near = nd.binary_dilation(a > 200, iterations=3)
        a = np.where((a <= 40) & ~near, 0, a)
        lab, n = nd.label(a > 0, EIGHT)
        if n:
            size = np.bincount(lab.ravel())
            a = np.where(size[lab] < 10, 0, a)
    # fondale rimasto pieno fra coda, zampe e corpo (i pezzetti piccoli diventano ombra, non buchi)
    key = (a > 60) & (g - r > 58) & (r < 45) & (g > 72)
    lab, n = nd.label(key, EIGHT)
    if n:
        size = np.bincount(lab.ravel()); size[0] = 0
        gap = nd.binary_opening(size[lab] >= 250, EIGHT)
        a = np.where(nd.binary_dilation(gap, EIGHT) & (g - r > 40), 0, a)
        soft = nd.gaussian_filter(a, 0.7)
        a = np.where(nd.binary_dilation(gap, EIGHT, iterations=2), np.minimum(a, soft), a)
    # il corpo non è mai semitrasparente
    inside = nd.distance_transform_edt(a > 8) > 5
    a = np.where(inside, 255, a)
    yellow = (np.minimum(r, g) - b > 30) & (np.minimum(r, g) > 48) & (nd.distance_transform_edt(a > 200) > 6)
    lab, n = nd.label(yellow, EIGHT)
    size = np.bincount(lab.ravel()); size[0] = 0
    keep = nd.binary_dilation(nd.binary_closing(size[lab] >= 14, iterations=3), iterations=2)
    save(np.dstack([despill_nina(rgb, keep), a]), rel)


# ---------------------------------------------------------------- Buddy

def despill_buddy(rgb):
    """Pelo dorato: più è saturo, meno verde può contenere (misurato sul pelo lontano dai bordi)."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    sat = np.clip((r - b) / np.maximum(r, 1), 0, 1)
    lim = np.clip(0.965 - 0.26 * sat, 0.78, 0.965)
    # nelle pieghe scure il pelo vero è bruno caldo, non oliva; naso e occhi (poco saturi) restano fuori
    dark = np.interp(r, [20, 60, 105, 155, 200, 255], [0.80, 0.72, 0.76, 0.82, 0.88, 0.97])
    lim = r * (lim + (np.minimum(lim, dark) - lim) * np.clip((sat - 0.30) / 0.25, 0, 1)) + 1
    ex = np.maximum(0, g - lim)
    out = np.dstack([r, g - ex * 0.94, np.maximum(b - ex * 0.35, np.minimum(b, r * 0.45))])
    return relight(rgb, out, 0.75)


# coda ripresa in movimento, sfumata sul fondale: qui vale la trasparenza originale (riquadro in pixel)
TAIL_BLUR = {"buddy/happy-0.webp": (283, 180, 400, 345), "buddy/roll-0.webp": (408, 90, 460, 260)}


def buddy_frames():
    """Ripercorre `extract_buddy.py` riusandone celle, ritagli e scala, con una maschera nuova."""
    base = os.path.join(ROOT, "sprite-src-buddy")
    src = open(os.path.join(base, "extract_buddy.py"), encoding="utf8").read()
    env = {"__name__": "estrazione", "__file__": os.path.join(base, "extract_buddy.py")}
    src = src.replace("os.makedirs(OUT, exist_ok=True)", "")
    exec(compile(src, "extract_buddy.py", "exec"), env)
    old_key, done = env["key_out"], []

    def key(rgb):
        old = old_key(rgb)
        p = rgb.astype(float); r, g, b = p[..., 0], p[..., 1], p[..., 2]
        ratio = r / np.maximum(g, 1)
        t = np.clip((ratio - 0.44) / 0.36, 0, 1); t = t * t * (3 - 2 * t)
        # sotto zampe e mento il riflesso del fondale è forte ma è pelo: vale se è una zona, non un orlo sottile
        t = np.maximum(t, np.clip((nd.distance_transform_edt(ratio > 0.47) - 1.3) / 1.2, 0, 1))
        # solo il peluche: via frammenti delle celle vicine
        lab, n = nd.label(t > 0.3, EIGHT); size = np.bincount(lab.ravel()); size[0] = 0
        t = np.where(nd.binary_dilation(lab == size.argmax(), iterations=2), t, 0)
        body = t > 0.5
        back = (g - np.maximum(r, b) > 55) & (r < g * 0.30)
        holes = nd.binary_fill_holes(body) & ~body
        t = np.where(holes & ~nd.binary_dilation(back, iterations=2), 1, t)
        t = np.where(nd.distance_transform_edt(t > 0.06) > 4, 1, t)
        # sull'orlo il colore è ancora mescolato al fondale: lo si prende dal pelo appena più interno
        depth = nd.distance_transform_edt(t > 0.5)
        clean = despill_buddy(p)
        k = np.clip((depth - 1.0) / 2.0, 0, 1)[..., None]
        c = clean * k + bleed(clean, depth > 2.6) * (1 - k)
        return old, np.dstack([c, t * 255])

    def normalize(pair, canvas, fit_height=False):
        old, new = pair
        x0, y0, x1, y1 = Image.fromarray(old, "RGBA").getchannel("A").getbbox()
        W, H = canvas; w, h = x1 - x0, y1 - y0
        s = (H - 16) / h if fit_height else min((W - 14) / w, (H - 10) / h)
        nw, nh = max(1, round(w * s)), max(1, round(h * s))
        ox, oy = (W - nw) // 2, H - nh - 4
        # stessa scala e stesso posto di prima, ma con un margine: il bordo recuperato non viene tagliato
        a = new[..., 3:4] / 255; pre = np.dstack([new[..., :3] * a, new[..., 3]])
        inv = (w / nw, 0, x0 - ox * w / nw, 0, h / nh, y0 - oy * h / nh)
        ch = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32), "F").transform((W, H), Image.AFFINE, inv, Image.BICUBIC)) for i in range(4)]
        al = np.clip(ch[3], 0, 255)
        rgb = np.clip(np.dstack(ch[:3]) / np.maximum(al / 255, 1 / 255)[..., None], 0, 255)
        inner = nd.distance_transform_edt(np.pad(al > 128, 4))[4:-4, 4:-4]
        rim = np.dstack([nd.gaussian_filter(c, 1.1) for c in np.moveaxis(bleed(rgb, inner > 3), 2, 0)])
        k = np.clip((inner - 1.5) / 2, 0, 1)[..., None]
        done.append(np.dstack([rgb * k + rim * (1 - k), al]))
        return Holder()

    class Holder:
        size = None

        def save(self, path, *_a, **_k):
            rel, im = "buddy/" + os.path.basename(path), done[-1]
            if rel in TAIL_BLUR:
                x0, y0, x1, y1 = TAIL_BLUR[rel]
                old = load(os.path.join(ORIG, rel)); old[..., :3] = despill_buddy(old[..., :3])
                w = np.zeros(im.shape[:2]); w[y0:y1, x0:x1] = 1; w = nd.gaussian_filter(w, 2)[..., None]
                im = im * (1 - w) + old * w
            save(im, rel)

    env["key_out"], env["normalize"] = key, normalize
    with contextlib.redirect_stdout(io.StringIO()):
        env["main"]()
    return len(done)


def buddy_inplace(rel):
    """Le due pose senza foglio sorgente: solo via i riflessi, e corpo pieno."""
    im = load(os.path.join(ORIG, rel)); a = im[..., 3]
    a = np.where(nd.distance_transform_edt(a > 8) > 5, 255, a)
    rgb = despill_buddy(im[..., :3])
    # fondo delle zampe mangiato dal vecchio ritaglio: richiude l'arco e riprende i colori lì accanto
    solid = a > 150
    foot = nd.binary_fill_holes(nd.binary_closing(np.pad(solid, 24), EIGHT, iterations=9))[24:-24, 24:-24] & ~solid
    foot[: int(a.shape[0] * 0.8)] = False
    near = bleed(rgb, solid & (luma(rgb) > 95))
    rgb = np.where(foot[..., None], np.dstack([nd.gaussian_filter(near[..., i], 2.2) for i in range(3)]), rgb)
    a = np.maximum(a, nd.gaussian_filter(foot.astype(float), 0.8) * 255)
    save(np.dstack([rgb, a]), rel)


# ---------------------------------------------------------------- Cookie

def cookie(rel):
    """Pelo bianco e nocciola senza verde all'interno: si corregge solo l'orlo, con la tinta del pelo subito più dentro."""
    im = load(os.path.join(ORIG, rel)); rgb, a = im[..., :3], im[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    depth = nd.distance_transform_edt(np.pad(a > 150, 1, mode="edge"))[1:-1, 1:-1]
    rim = np.clip((7.5 - depth) / 2.5, 0, 1)
    top = np.maximum(r, b)
    clean = (depth > 6) & (g - top < 1)
    near = bleed(rgb, clean)
    near = np.dstack([nd.gaussian_filter(near[..., i], 1.6) for i in range(3)])
    ratio = np.clip(near[..., 1] / np.maximum(near[..., :3].max(-1), 1), 0.72, 0.99)
    ex = np.maximum(0, g - top * ratio) * rim
    out = np.dstack([r, g - ex, b])
    # dove il verde era tanto, il pixel era quasi tutto fondale: si avvicina al colore del pelo vicino, tenendo parte della sua ombra
    shade = np.clip(luma(out) / np.maximum(luma(near), 1), 0.74, 1.08)[..., None]
    w = np.clip((ex - 3) / 22, 0, 0.9)[..., None]
    out = out * (1 - w) + near * shade * w
    save(np.dstack([out, a]), rel)


# ---------------------------------------------------------------- Oggetti

# sagoma del peluche nelle immagini "dentro la scatola", in pixel della tela 800x800 (il doppio dell'immagine)
IN_BOX = {
    "nina": [(222, 30), (330, 30), (400, 66), (480, 60), (560, 30), (602, 60), (600, 150), (582, 200), (586, 270), (566, 338), (530, 358),
             (550, 410), (550, 470), (540, 488), (508, 500), (470, 499), (436, 492), (418, 476), (400, 482), (384, 492), (330, 501), (290, 498),
             (268, 482), (246, 480), (250, 430), (272, 376), (288, 352), (258, 330), (236, 280), (236, 190), (222, 110)],
    "buddy": [(300, 150), (400, 116), (500, 150), (550, 180), (582, 250), (572, 292), (546, 328), (514, 328), (526, 350), (546, 385), (559, 420),
              (557, 460), (547, 497), (520, 514), (480, 517), (450, 507), (434, 482), (436, 459), (369, 459), (368, 490), (350, 510), (300, 517),
              (268, 507), (253, 480), (243, 440), (248, 405), (273, 375), (284, 330), (262, 324), (243, 292), (220, 265), (222, 230)],
    "cookie": [(276, 60), (298, 26), (322, 36), (348, 100), (376, 188), (424, 188), (470, 56), (497, 26), (520, 50), (520, 130), (494, 215),
               (524, 260), (543, 340), (538, 403), (554, 420), (576, 470), (580, 500), (558, 503), (563, 530), (542, 555), (500, 555), (468, 542),
               (459, 505), (341, 505), (337, 530), (322, 553), (270, 555), (238, 542), (232, 503), (220, 503), (233, 468), (255, 405), (255, 340),
               (268, 270), (303, 220), (283, 150)],
}
# pallina tenuta in bocca: contorno in pixel, a partire dall'angolo indicato per primo
IN_MOUTH = {
    "nina": ((130, 120), [(25, 37), (33, 33), (43, 30), (51, 28), (62, 30), (70, 33), (76, 39), (78.5, 48), (78, 58), (74, 68), (66, 75), (52, 78),
                          (40, 75), (30, 67), (24, 57), (23, 48)]),
    "buddy": ((115, 120), [(12, 53), (20, 51), (32, 45), (44, 40), (54, 37), (70, 35.5), (81, 35), (85, 42), (87.5, 52), (87, 64), (82, 78),
                           (73, 89), (60, 94), (48, 94), (34, 88), (22, 78), (14, 66)]),
    "cookie": ((150, 230), [(13.5, 27), (20, 27), (30, 25), (38, 22.5), (39.5, 28), (42, 31), (50, 31.5), (57, 31), (60.5, 27), (61.5, 22), (72, 26),
                            (80, 27.5), (86, 27.5), (87.5, 40), (84, 54), (77, 66), (66, 74), (50, 77.5), (36, 75), (24, 67), (16, 55), (12.5, 42)]),
}


def polygon(shape, points, blur):
    """Maschera 0..1 con orlo morbido, da un contorno in pixel dell'immagine."""
    h, w = shape
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return nd.gaussian_filter(np.asarray(m.resize((w, h), Image.LANCZOS)).astype(float) / 255, blur)


def hsv(rgb):
    return np.asarray(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").convert("HSV")).astype(float)


def unhsv(h):
    return np.asarray(Image.fromarray(np.clip(np.rint(h), 0, 255).astype(np.uint8), "HSV").convert("RGB")).astype(float)


def upscale(im, k):
    a = im[..., 3] / 255; pre = np.dstack([bleed(im[..., :3], im[..., 3] > 200) * a[..., None], im[..., 3]])
    H, W = a.shape
    ch = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32), "F").resize((W * k, H * k), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    return np.dstack([np.clip(np.dstack(ch[:3]) / np.maximum(al / 255, 1 / 255)[..., None], 0, 255), al])


def photo_object(name, smooth):
    """Foto originale al doppio della misura, con l'orlo liscio."""
    im = upscale(load(os.path.join(ORIG, f"oggetti/{name}.webp")), 2)
    a = np.clip((nd.gaussian_filter(np.pad(im[..., 3] / 255, 12), smooth)[12:-12, 12:-12] - 0.44) / 0.24, 0, 1)
    # l'orlo prende il colore da appena più all'interno: via il filo chiaro del vecchio ritaglio
    depth = nd.distance_transform_edt(a > 0.5)
    k = np.clip((depth - 2) / 2, 0, 1)[..., None]
    return np.dstack([im[..., :3] * k + bleed(im[..., :3], depth > 4) * (1 - k), a * 255])


def objects():
    for name, smooth in (("scatola", 1.3), ("corda", 1.3), ("pallina", 5.0)):
        save(photo_object(name, smooth), f"oggetti/{name}.webp")
    for who in ("nina", "buddy", "cookie"):
        im = load(os.path.join(ORIG, f"oggetti/{who}-scatola.webp")); rgb, a = im[..., :3], im[..., 3] / 255
        if who == "nina":  # riflessi verdi sul pelo nero, dentro la sua sagoma; occhi e cartone restano com'erano
            pet = polygon(a.shape, [(x / 2, y / 2) for x, y in IN_BOX[who]], 0.7)
            yellow = (np.minimum(rgb[..., 0], rgb[..., 1]) - rgb[..., 2] > 34) & (pet > 0.9)
            card = (rgb[..., 0] - rgb[..., 2] > 34) & (rgb[..., 0] > rgb[..., 1] + 8) & (luma(rgb) > 40)
            keep = nd.binary_dilation(yellow, iterations=2) | card
            rgb = despill_nina(rgb, keep) * pet[..., None] + rgb * (1 - pet[..., None])
        save(np.dstack([rgb, im[..., 3]]), f"oggetti/{who}-scatola.webp")
    for who in ("nina", "buddy", "cookie"):
        im = load(os.path.join(ORIG, f"oggetti/{who}-palla.webp")); rgb, a = im[..., :3], im[..., 3]
        (ox, oy), pts = IN_MOUTH[who]
        m = polygon(a.shape, [(x + ox, y + oy) for x, y in pts], 0.6); ball = m > 0.5
        fur = despill_nina(rgb, ball) if who == "nina" else despill_buddy(rgb)
        if who == "nina":  # via la striscia di pavimento bianco rimasta sotto coda e zampe
            low = np.mgrid[: a.shape[0], : a.shape[1]][0] > a.shape[0] * 0.90
            thick = nd.binary_opening(np.pad(a > 60, 12, mode="edge"), nd.iterate_structure(nd.generate_binary_structure(2, 1), 9))[12:-12, 12:-12]
            a = np.where(low & ~thick, 0, a)
        if who == "cookie":  # il pelo di Cookie resta com'è: solo il filo verde sul contorno
            rim = np.clip((5 - nd.distance_transform_edt(a > 200)) / 2, 0, 1)[..., None]
            fur = fur * rim + rgb * (1 - rim)
        save(np.dstack([rgb * m[..., None] + fur * (1 - m[..., None]), a]), f"oggetti/{who}-palla.webp")
    return 9


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "tutto"
    if what in ("nina", "tutto"):
        files = [f"{d}/{f}" for d in ("frames", "frames2", "frames3", "frames-pro") for f in sorted(os.listdir(os.path.join(ORIG, d)))]
        for rel in files:
            nina(rel)
        print("Nina:", len(files))
    if what in ("buddy", "tutto"):
        n = buddy_frames()
        for f in ("buddy-foto.webp", "invito-0.webp"):
            buddy_inplace("buddy/" + f)
        print("Buddy:", n, "+ 2")
    if what in ("cookie", "tutto"):
        files = sorted(os.listdir(os.path.join(ORIG, "coniglio")))
        for f in files:
            cookie("coniglio/" + f)
        print("Cookie:", len(files))
    if what in ("oggetti", "tutto"):
        print("Oggetti:", objects())


if __name__ == "__main__":
    main()
