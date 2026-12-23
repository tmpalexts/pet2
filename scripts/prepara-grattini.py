#!/usr/bin/env python3
"""Grattini sulla pancia: tre fotogrammi per Nina, Buddy e Cookie, sdraiati a pancia in su.

Le immagini in `sprite-src-grattini/` sono create con il generatore di immagini partendo dalle pose vere, su fondale
blu: 0 invito a occhi aperti, 1 beato a occhi chiusi, 2 la zampa che scalcia. Il terzo fotogramma si compone: la testa
beata del secondo e le zampe di dietro del terzo, così mentre scalcia il muso non cambia.
Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-grattini.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("oggetti", os.path.join(ROOT, "scripts", "prepara-oggetti.py"))
O = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(O)

FOLDER = "sprite-src-grattini"
# cartella, dove finisce la testa beata e cominciano le zampe che scalciano (x nel sorgente), scala della testa
PETS = {
    "nina": ("frames2", 640, 0.56),
    "buddy": ("buddy", 470, 0.60),
    "cookie": ("coniglio", 960, 0.55),
}
PAD = 4


def same_light(p, ref):
    """Un fotogramma generato può cambiare di un soffio la luce: si riporta a quella del primo dove il pelo è uguale."""
    d = np.abs(p - ref).max(-1)
    same = (d < 24) & (O.excess(ref, "blu") < 20)
    return np.clip(p + (np.median(ref[same], 0) - np.median(p[same], 0)), 0, 255)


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


def main():
    for pet, (folder, cut, scale) in PETS.items():
        look, bliss, kick = [O.src(FOLDER, f"{pet}-{i}.webp") for i in range(3)]
        bliss, kick = same_light(bliss, look), same_light(kick, look)
        side = np.clip((np.arange(look.shape[1]) - cut) / 36, 0, 1)[None, :, None]
        frames = [clean(p) for p in (look, bliss, bliss * (1 - side) + kick * side)]
        # un ritaglio solo per i tre: passando dall'uno all'altro il corpo resta fermo
        ink = np.any([f[..., 3] > 40 for f in frames], 0)
        ys, xs = np.where(ink.any(1))[0], np.where(ink.any(0))[0]
        x0, y0, x1, y1 = xs[0] - PAD, ys[0] - PAD, xs[-1] + 1 + PAD, ys[-1] + 1 + PAD
        for i, f in enumerate(frames):
            im = O.resize(f[y0:y1, x0:x1], (x1 - x0) * scale, (y1 - y0) * scale)
            O.R.save(im, f"{folder}/pancia-{i}.webp")
            a = im[..., 3] > 40
            yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
            print(folder, i, im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])


main()
