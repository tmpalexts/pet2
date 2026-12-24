#!/usr/bin/env python3
"""La camminata bassa prima dell'agguato: quattro zampe a terra che si muovono una alla volta.

Per ognuno c'è una sola immagine in `sprite-src-furtiva/` (creata con il generatore partendo dalle pose vere, fondale blu).
Qui si ritagliano corpo e quattro zampe e si costruisce il passo in otto fotogrammi: la zampa a terra scorre indietro
piatta, quella che avanza si alza appena. L'ordine è quello vero (dietro, davanti, poi l'altro lato).
Il corpo resta fermo, quindi la testa non trema.

Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-furtiva.py.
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

N = 8          # fotogrammi di un ciclo
STANCE = 0.66  # parte del ciclo in cui la zampa è a terra
SHADE = (0.70, 0.67, 0.66)  # luce sulle zampe lontane
M = 90         # margine di lavoro, tolto alla fine

# Punti in pixel dell'immagine ritagliata. Ogni zampa: contorno, articolazione, inizio della parte che si muove intera,
# terra, dove si trova nella foto (+1 tutta avanti, -1 tutta indietro), momento in cui tocca terra.
# Le zampe del lato lontano nella foto sono mezze coperte: si rifanno da quelle vicine, in ombra e un poco più in alto.
PETS = {
    "nina": dict(folder="frames2", scale=0.56, stride=140, lift=26,
        body=[(-9, -9), (889, -9), (889, 275), (760, 275), (705, 268), (660, 306), (600, 334), (546, 340), (480, 326), (400, 317), (340, 322), (290, 320), (246, 296), (214, 256), (205, 205), (165, 292), (150, 300), (40, 375), (-9, 375)],
        legs=dict(
            back_near=dict(poly=[(150, 306), (172, 292), (216, 272), (236, 205), (340, 185), (392, 235), (386, 300), (345, 328), (290, 362), (243, 366), (240, 400), (262, 430), (255, 460), (195, 460), (150, 400)], joint=215, foot=350, ground=452, at=-1, land=0.0),
            front_near=dict(poly=[(546, 335), (556, 250), (600, 205), (650, 236), (664, 300), (690, 330), (735, 368), (795, 398), (792, 452), (688, 452), (640, 424), (612, 396), (570, 366)], joint=235, foot=385, ground=447, at=1, land=0.25),
            back_far=dict(like="back_near", ground=424, land=0.5, ahead=36),
            front_far=dict(like="front_near", ground=422, land=0.75, ahead=0),
        )),
    "buddy": dict(folder="buddy", scale=0.54, stride=150, lift=28,
        body=[(-9, -9), (963, -9), (963, 292), (800, 288), (764, 284), (760, 338), (718, 338), (704, 314), (660, 336), (600, 350), (540, 352), (430, 330), (396, 312), (350, 330), (300, 326), (246, 300), (216, 250), (214, 180), (150, 262), (-9, 275)],
        legs=dict(
            back_near=dict(poly=[(150, 296), (176, 262), (216, 246), (240, 190), (330, 180), (396, 210), (391, 285), (350, 326), (300, 358), (226, 362), (212, 400), (228, 440), (220, 476), (135, 476), (100, 400)], joint=215, foot=385, ground=467, at=-1, land=0.0),
            front_near=dict(poly=[(545, 350), (560, 262), (612, 215), (670, 240), (700, 308), (728, 338), (790, 378), (846, 408), (842, 476), (712, 476), (668, 428), (604, 392), (560, 366)], joint=245, foot=395, ground=469, at=1, land=0.25),
            back_far=dict(like="back_near", ground=443, land=0.5, ahead=36),
            front_far=dict(like="front_near", ground=445, land=0.75, ahead=0),
        )),
    "cookie": dict(folder="coniglio", scale=0.52, stride=140, lift=24,
        body=[(-9, -9), (937, -9), (937, 280), (860, 280), (800, 306), (745, 322), (700, 354), (640, 350), (560, 356), (492, 354), (400, 336), (360, 330), (330, 346), (260, 346), (200, 300), (176, 232), (100, 232), (100, 60)],
        legs=dict(
            back_near=dict(poly=[(88, 262), (122, 238), (178, 226), (230, 180), (330, 185), (392, 240), (386, 300), (346, 342), (300, 363), (230, 369), (150, 358), (126, 380), (102, 420), (98, 462), (-9, 462), (-9, 398), (56, 318)], joint=215, foot=385, ground=452, at=-1, land=0.0),
            front_near=dict(poly=[(560, 372), (556, 310), (590, 268), (642, 268), (690, 310), (704, 352), (750, 378), (814, 396), (812, 440), (780, 464), (690, 464), (650, 441), (602, 408), (574, 388)], joint=265, foot=390, ground=458, at=1, land=0.25),
            back_far=dict(like="back_near", ground=418, land=0.5, ahead=36),
            front_far=dict(like="front_near", ground=424, land=0.75, ahead=0),
        )),
}


def mask(shape, poly, soft):
    im = Image.new("L", (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon([(x + M, y + M) for x, y in poly], fill=255)
    return nd.gaussian_filter(np.asarray(im, np.float32) / 255, soft) if soft else np.asarray(im, np.float32) / 255


def smooth(v):
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)


def step(t, land):
    """Dov'è la zampa nel passo (+0,5 avanti, -0,5 indietro) e quanto è alzata (0–1)."""
    u = (t - land) % 1
    if u < STANCE:
        return 0.5 - u / STANCE, 0.0
    w = (u - STANCE) / (1 - STANCE)
    return -0.5 + float(smooth(w)), float(np.sin(np.pi * w))


def leg_layer(src, leg):
    """La zampa da sola: la parte alta sfuma nel corpo, che ha lo stesso pelo."""
    out = src.copy(); out[..., 3] *= mask(src.shape, leg["poly"], 1.2)
    y = np.arange(src.shape[0])[:, None] - M
    out[..., 3] *= smooth((y - leg["joint"] + 20) / 60)
    return out


def far_layer(near, near_leg, leg):
    """La zampa vicina, in ombra e nella posizione di quella lontana."""
    out = near.copy()
    out[..., :3] *= SHADE
    if leg["ahead"]:  # l'anca resta dietro al corpo
        y = np.arange(near.shape[0])[:, None] - M
        out[..., 3] *= smooth((y - near_leg["joint"] - 24) / 30)
    return np.roll(out, (leg["ground"] - near_leg["ground"], leg["ahead"]), (0, 1))


def moved(layer, leg, dx, up):
    h, w = layer.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    j, g = leg["joint"] + M, leg["ground"] + M
    k = max(1e-3, 1 - up / (g - j))
    sy = np.where(yy > j, j + (yy - j) / k, yy)
    bend = smooth((sy - j) / (leg["foot"] - leg["joint"])) * 0.45 + np.clip((sy - j) / (leg["foot"] - leg["joint"]), 0, 1) * 0.55
    sx = xx - dx * bend
    pm = layer.copy(); pm[..., :3] *= pm[..., 3:4] / 255
    out = np.dstack([nd.map_coordinates(pm[..., c], [sy, sx], order=1, mode="constant") for c in range(4)])
    out[..., :3] /= np.maximum(out[..., 3:4] / 255, 1e-3)
    return out


def over(dst, top):
    a, b = top[..., 3:4] / 255, dst[..., 3:4] / 255
    o = a + b * (1 - a)
    return np.dstack([(top[..., :3] * a + dst[..., :3] * b * (1 - a)) / np.maximum(o, 1e-3), o * 255])


def frames(src, p):
    pad = np.pad(src, ((M, M), (M, M), (0, 0)))
    body = pad.copy(); body[..., 3] *= mask(pad.shape, p["body"], 1.6)
    legs = dict(p["legs"])
    layers = {k: leg_layer(pad, l) for k, l in legs.items() if "poly" in l}
    for k, l in p["legs"].items():
        if "like" in l:
            near, up = legs[l["like"]], l["ground"] - legs[l["like"]]["ground"]
            layers[k] = far_layer(layers[l["like"]], near, l)
            legs[k] = dict(near, joint=near["joint"] + up, foot=near["foot"] + up, ground=l["ground"], land=l["land"])
    out = []
    for i in range(N):
        im = np.zeros_like(pad)
        for name in ("back_far", "front_far", "body", "back_near", "front_near"):
            if name == "body":
                im = over(im, body); continue
            leg = legs[name]
            pos, up = step(i / N, leg["land"])
            im = over(im, moved(layers[name], leg, (pos - leg["at"] / 2) * p["stride"], up * p["lift"]))
        out.append(im)
    return out


def main():
    for pet, p in PETS.items():
        src = B.trim(B.clean(O.src("sprite-src-furtiva", f"{pet}.webp")))
        fs = frames(src, p)
        ink = np.max([f[..., 3] for f in fs], 0) > 40  # stesso ritaglio per tutti: il corpo non si sposta
        ys, xs = np.where(ink.any(1))[0], np.where(ink.any(0))[0]
        cut = (slice(max(0, ys[0] - 4), ys[-1] + 5), slice(max(0, xs[0] - 4), xs[-1] + 5))
        for i, f in enumerate(fs):
            f = f[cut]
            im = O.resize(f, f.shape[1] * p["scale"], f.shape[0] * p["scale"])
            O.R.save(im, f"{p['folder']}/furtiva-{i}.webp")
            a = im[..., 3] > 40
            yy, xx = np.where(a.any(1))[0], np.where(a.any(0))[0]
            print(p["folder"], i, im.shape[1::-1], [int(xx[0]), int(yy[0]), int(xx[-1] - xx[0] + 1), int(yy[-1] - yy[0] + 1)])


if __name__ == "__main__":
    main()
