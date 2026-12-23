#!/usr/bin/env python3
"""Corda, panno e la posa «tira»: Nina, Buddy e Cookie puntano le zampe e tirano con i denti.

- `sprite-src-oggetti/corda.webp`: la corda è fotografata dritta. Qui si accorcia togliendo un numero intero di giri
  del cordone, così i nodi restano grandi e nessuna parte viene schiacciata. Sulla scena non si allunga mai:
  `client/src/features/play/ropeSim.ts` la piega a fettine lungo la curva.
- `sprite-src-oggetti/panno.webp`: il panno con cui si asciuga la pozzanghera.
- `sprite-src-tira/`: le pose, create con il generatore di immagini partendo dalle pose vere, su fondale blu.

Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-corda.py.
Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("bagno", os.path.join(ROOT, "scripts", "prepara-bagno.py"))
B = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(B)
O = B.O

PETS = {"nina": ("frames2", 0.56), "buddy": ("buddy", 0.54), "cookie": ("coniglio", 0.57)}
ROPE_W = 760


def twist(im, x0, x1):
    """Lunghezza in pixel di un giro completo del cordone (tre colori), dove il disegno torna uguale."""
    p = im[:, x0:x1, :3] * (im[:, x0:x1, 3:4] / 255)
    n = x1 - x0
    err = {d: np.abs(p[:, d:] - p[:, :n - d]).mean() for d in range(40, n // 2)}
    return min(err, key=err.get)


def rope():
    im = B.trim(B.clean(O.src("sprite-src-oggetti", "corda.webp")))
    w = im.shape[1]
    a, b = round(w * 0.20), round(w * 0.80)  # solo cordone, senza nodi
    step = twist(im, a, b)
    cut = step * max(1, round(w * 0.30 / step))
    at = (w - cut) // 2
    mix = 24  # le due metà si fondono in pochi pixel: il disegno lì è lo stesso
    k = np.linspace(0, 1, mix)[None, :, None]
    seam = im[:, at:at + mix] * (1 - k) + im[:, at + cut:at + cut + mix] * k
    im = np.concatenate([im[:, :at], seam, im[:, at + cut + mix:]], 1)
    print("giro del cordone", step, "tolti", cut, "su", w)
    O.save(O.room_light(O.fit(im, ROPE_W), 0.4), "oggetti/corda.webp", 92)


def cloth():
    O.save(O.room_light(O.fit(B.trim(B.clean(O.src("sprite-src-oggetti", "panno.webp"))), 420)), "oggetti/panno.webp", 90)


def main():
    rope()
    cloth()
    for pet, (folder, scale) in PETS.items():
        f = B.trim(B.clean(O.src("sprite-src-tira", f"{pet}.webp")))
        im = O.resize(f, f.shape[1] * scale, f.shape[0] * scale)
        O.R.save(im, f"{folder}/tira-0.webp")
        a = im[..., 3] > 40
        yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
        print(folder, im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])


if __name__ == "__main__":
    main()
