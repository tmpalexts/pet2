#!/usr/bin/env python3
"""Quattro pose che mancavano: annoiato (spalmato a terra), a caccia della propria coda, nascosto dietro le zampe,
e Cookie che chiede la pappa (prima la chiedeva con una carota già in bocca).

Le immagini in `sprite-src-{noia,coda,nascondi,fame}/` sono create con il generatore partendo dalle pose vere, su fondale verde.
Cookie si copre già il muso con le zampe nella posa della pulizia: per nascondersi usa quella.

Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-noia.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("malato", os.path.join(ROOT, "scripts", "prepara-malato.py"))
M = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(M)
B, O, DIRS = M.B, M.O, M.DIRS

# scala di ogni posa: la testa resta grande come in quella seduta
POSES = {
    "noia": {"nina": 0.60, "buddy": 0.56, "cookie": 0.56},
    "coda": {"nina": 0.62, "buddy": 0.60, "cookie": 0.60},
    "nascondi": {"nina": 0.60, "buddy": 0.60},
    "fame": {"cookie": 0.527},
}
MIRROR = {("coda", "buddy")}  # tutti e tre con il muso verso destra e la coda a sinistra


def flat_chin(f, gap):
    """Mento e zampe appoggiati: via l'ombra nera rimasta sotto, e il bordo rosicchiato si richiude con il pelo più vicino."""
    f = f.copy()
    low = int(np.where((f[..., 3] > 120).any(1))[0][-1] * 0.86)
    rows = np.arange(f.shape[0])[:, None] >= low
    open_, _ = nd.label(np.pad((f[..., 3] < 60) | (f[..., :3].max(-1) < 70), 1, constant_values=True))
    f[rows & (open_ == open_[0, 0])[1:-1, 1:-1], 3] = 0  # solo quella che tocca l'esterno: naso e bocca restano
    lab, n = nd.label(f[..., 3] > 30)
    f[lab != 1 + np.argmax(nd.sum(lab > 0, lab, range(1, n + 1))), 3] = 0
    ink = nd.binary_opening(f[..., 3] > 120, np.ones((5, 5)))
    full = nd.binary_closing(np.pad(ink, 40), np.ones((3, gap)))[40:-40, 40:-40]
    full[:low] = ink[:low]
    seed = nd.binary_erosion(ink, iterations=5)
    iy, ix = nd.distance_transform_edt(~seed, return_distances=False, return_indices=True)
    out = f.copy()
    hole = full & (f[..., 3] < 250)
    hole[:low] = False
    out[hole, :3] = f[iy[hole], ix[hole], :3]
    a = nd.gaussian_filter(full.astype(float), 1.1) * 255
    out[low:, :, 3] = a[low:]
    return out


def main():
    for pose, sizes in POSES.items():
        for pet, k in sizes.items():
            f = M.clean(O.src(f"sprite-src-{pose}", f"{pet}.webp"), pet == "nina")
            if pet != "nina":
                f[..., 1] = np.minimum(f[..., 1], (f[..., 0] + f[..., 2]) * 0.535 + 2)  # il pelo chiaro prende il verde del fondale
            if pose == "noia" and pet != "nina":
                f = flat_chin(f, 61 if pet == "cookie" else 41)
            if (pose, pet) in MIRROR:
                f = f[:, ::-1]
            f = B.trim(f)
            im = O.resize(f, f.shape[1] * k, f.shape[0] * k)
            O.R.save(im, f"{DIRS[pet]}/{pose}-0.webp")
            a = im[..., 3] > 40
            yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
            print(f"{DIRS[pet]}/{pose}-0", im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])


if __name__ == "__main__":
    main()
