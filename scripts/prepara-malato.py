#!/usr/bin/env python3
"""Malati a letto: borsa del ghiaccio, termometro e guance rosse. E la pastiglia con il cuore.

Le immagini di Nina e Cookie in `sprite-src-malato/` e la pastiglia in `sprite-src-oggetti/` sono create con il generatore
partendo dalle pose vere, su fondale verde. Buddy è la sua posa sdraiata (`buddy/nanna-10`) con la borsa del ghiaccio
e il termometro di Cookie.

Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-malato.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("bagno", os.path.join(ROOT, "scripts", "prepara-bagno.py"))
B = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(B)
O = B.O


def clean(p):
    """Come `prepara-bagno.clean`, ma su fondale verde: l'ombra a terra torna fondale."""
    back = np.median(p[:40].reshape(-1, 3), 0)
    shade = O.excess(p, "verde") / np.maximum(p.max(-1), 1)
    lab, _ = nd.label(shade > 0.34)
    p = np.where((lab == lab[0, 0])[..., None], back, p)
    rgba = O.cutout(p, "verde", rim=5)
    a = rgba[..., 3] / 255
    a = np.clip((nd.gaussian_filter(nd.minimum_filter(a, 3), 0.9) - 0.12) / 0.8, 0, 1)
    return np.dstack([rgba[..., :3], a * 255])


def cut(im, poly):
    """Solo quello che sta dentro al contorno, ritagliato."""
    m = Image.new("L", im.shape[1::-1], 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    out = im.copy(); out[..., 3] *= nd.gaussian_filter(np.asarray(m, np.float32) / 255, 1.0)
    return B.trim(out)


def turned(im, w, deg, flip=False):
    k = w / im.shape[1]
    i = Image.fromarray(np.clip(O.resize(im, w, im.shape[0] * k), 0, 255).astype(np.uint8), "RGBA")
    if flip:
        i = i.transpose(Image.FLIP_LEFT_RIGHT)
    return np.asarray(i.rotate(deg, Image.BICUBIC, expand=True), np.float32)


def put(dst, im, cx, cy):
    """Incolla `im` con il centro in (cx, cy)."""
    h, w = im.shape[:2]
    x, y = round(cx - w / 2), round(cy - h / 2)
    d = dst[y:y + h, x:x + w]
    a, b = im[..., 3:4] / 255, d[..., 3:4] / 255
    o = a + b * (1 - a)
    d[..., :3] = (im[..., :3] * a + d[..., :3] * b * (1 - a)) / np.maximum(o, 1e-3)
    d[..., 3:4] = o * 255


def blush(im, cx, cy, r, k=0.42):
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    g = np.exp(-(((xx - cx) / r) ** 2 + ((yy - cy) / (r * 0.7)) ** 2))[..., None] * k
    im[..., :3] = im[..., :3] * (1 - g) + im[..., :3] * np.array([1.06, 0.56, 0.54]) * g


def buddy(cookie):
    im = O.R.load(os.path.join(O.R.OUT, "buddy", "nanna-10.webp")).astype(np.float32)
    up = 70  # posto per la borsa sopra la testa
    im = np.pad(im, ((up, 0), (20, 20), (0, 0)))
    blush(im, 20 + 222, up + 292, 27); blush(im, 20 + 356, up + 338, 25)
    bag = turned(cut(cookie, BAG), 158, -14)
    tube = turned(cut(cookie, TUBE), 74, 8, flip=True)
    put(im, tube, 20 + 206, up + 362)
    put(im, bag, 20 + 316, up + 154)
    return im


# contorni sull'immagine di Cookie (1024 px)
BAG = [(486, 225), (770, 225), (800, 300), (790, 372), (760, 398), (700, 402), (640, 392), (580, 398), (510, 402), (478, 372), (474, 300)]
TUBE = [(776, 668), (800, 668), (930, 712), (930, 750), (896, 750), (780, 698)]


def main():
    pets = {"nina": clean(O.src("sprite-src-malato", "nina.webp")), "cookie": clean(O.src("sprite-src-malato", "cookie.webp"))}
    pets["buddy"] = buddy(pets["cookie"])
    for pet, (folder, scale) in {"nina": ("frames2", 0.66), "buddy": ("buddy", 1), "cookie": ("coniglio", 0.60)}.items():
        f = B.trim(pets[pet])
        im = O.resize(f, f.shape[1] * scale, f.shape[0] * scale)
        O.R.save(im, f"{folder}/malato-0.webp")
        a = im[..., 3] > 40
        yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
        print(folder, im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])
    pill = O.fit(B.trim(clean(O.src("sprite-src-oggetti", "pastiglia.webp"))), 240)
    O.save(O.room_light(pill, 0.5), "oggetti/pastiglia.webp", 90)
    print("pastiglia", pill.shape[1::-1])


if __name__ == "__main__":
    main()
