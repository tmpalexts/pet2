#!/usr/bin/env python3
"""Salute: malato con la borsa del ghiaccio, stordito dopo un volo, la smorfia della pastiglia, la visita. E gli attrezzi:
pastiglia, stetoscopio e cerotto di feltro.

Le immagini in `sprite-src-{malato,stordito,pillola,visita}/` e gli attrezzi in `sprite-src-oggetti/` sono creati con il generatore
partendo dalle pose vere, su fondale verde.

Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-malato.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("bagno", os.path.join(ROOT, "scripts", "prepara-bagno.py"))
B = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(B)
O = B.O

DIRS = {"nina": "frames2", "buddy": "buddy", "cookie": "coniglio"}
# scala di ogni posa: la testa resta grande come in quella seduta
POSES = {
    "malato": {"nina": 0.66, "buddy": 0.53, "cookie": 0.60},
    "stordito": {"nina": 0.60, "buddy": 0.58, "cookie": 0.58},
    "pillola": {"nina": 0.65, "buddy": 0.53, "cookie": 0.66},
    "visita": {"nina": 0.626, "buddy": 0.606, "cookie": 0.632},  # la stessa posa seduta, con lo stetoscopio al collo
}
MIRROR = {("malato", "buddy")}  # tutti e tre guardano a destra
TOOLS = {"pastiglia": 240, "stetoscopio": 220, "cerotto": 220}


def clean(p, dark=True):
    """Come `prepara-bagno.clean`, ma su fondale verde: l'ombra a terra torna fondale."""
    back = np.median(p[:40].reshape(-1, 3), 0)
    shade = O.excess(p, "verde") / np.maximum(p.max(-1), 1)
    if dark:
        shade[p.max(-1) < 48] = 0  # il pelo quasi nero di Nina non è ombra
    lab, _ = nd.label(shade > 0.34)
    p = np.where((lab == lab[0, 0])[..., None], back, p)
    rgba = O.cutout(p, "verde", rim=5)
    a = rgba[..., 3] / 255
    a = np.clip((nd.gaussian_filter(nd.minimum_filter(a, 3), 0.9) - 0.12) / 0.8, 0, 1)
    return np.dstack([rgba[..., :3], a * 255])


def main():
    for pose, sizes in POSES.items():
        for pet, k in sizes.items():
            f = clean(O.src(f"sprite-src-{pose}", f"{pet}.webp"))
            if pose == "visita" and pet != "nina":
                f[..., 1] = np.minimum(f[..., 1], (f[..., 0] + f[..., 2]) * 0.535 + 2)  # il pelo chiaro prende il verde del fondale
            if (pose, pet) in MIRROR:
                f = f[:, ::-1]
            f = B.trim(f)
            im = O.resize(f, f.shape[1] * k, f.shape[0] * k)
            O.R.save(im, f"{DIRS[pet]}/{pose}-0.webp")
            a = im[..., 3] > 40
            yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
            print(f"{DIRS[pet]}/{pose}-0", im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])
    for name, w in TOOLS.items():
        im = O.fit(B.trim(clean(O.src("sprite-src-oggetti", f"{name}.webp"))), w)
        O.save(O.room_light(im, 0.5), f"oggetti/{name}.webp", 90)
        print(name, im.shape[1::-1])


if __name__ == "__main__":
    main()
