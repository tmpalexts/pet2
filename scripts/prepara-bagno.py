#!/usr/bin/env python3
"""In bagno: una posa per Nina, Buddy e Cookie (accucciati di lato, sguardo per aria) e la pipì di peluche.

Le immagini in `sprite-src-bagno/` sono create con il generatore di immagini partendo dalle pose vere, su fondale blu.
Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-bagno.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("oggetti", os.path.join(ROOT, "scripts", "prepara-oggetti.py"))
O = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(O)

FOLDER = "sprite-src-bagno"
PETS = {"nina": ("frames2", 0.62), "buddy": ("buddy", 0.60), "cookie": ("coniglio", 0.66)}
PAD = 4


def clean(p):
    """L'ombra sul fondale è blu scuro: torna fondale, solo da fuori. L'ombra vera la disegna la stanza."""
    back = np.median(p[:40].reshape(-1, 3), 0)
    shade = O.excess(p, "blu") / np.maximum(p.max(-1), 1)
    lab, _ = nd.label(shade > 0.34)
    p = np.where((lab == lab[0, 0])[..., None], back, p)
    rgba = O.cutout(p, "blu", rim=5)
    a = rgba[..., 3] / 255
    a = np.clip((nd.gaussian_filter(nd.minimum_filter(a, 3), 0.9) - 0.12) / 0.8, 0, 1)
    return np.dstack([rgba[..., :3], a * 255])


def trim(f):
    ink = f[..., 3] > 40
    ys, xs = np.where(ink.any(1))[0], np.where(ink.any(0))[0]
    return f[max(0, ys[0] - PAD):ys[-1] + 1 + PAD, max(0, xs[0] - PAD):xs[-1] + 1 + PAD]


def main():
    for pet, (folder, scale) in PETS.items():
        f = trim(clean(O.src(FOLDER, f"{pet}.webp")))
        im = O.resize(f, f.shape[1] * scale, f.shape[0] * scale)
        O.R.save(im, f"{folder}/bagno-0.webp")
        a = im[..., 3] > 40
        yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
        print(folder, im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])
    f = trim(clean(O.src(FOLDER, "pipi.webp")))
    im = O.resize(f, 320, 320 * f.shape[0] / f.shape[1] * 0.8)  # un po' più bassa: distesa sul tappetino
    O.R.save(O.room_light(im), "mondo/pipi.webp")
    print("pipi", im.shape[1::-1])


if __name__ == "__main__":
    main()
