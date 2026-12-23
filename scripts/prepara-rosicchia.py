#!/usr/bin/env python3
"""Buddy che rosicchia: quattro fotogrammi (osso e pantofola, bocca aperta e chiusa) e i due oggetti a terra.

Le immagini in `sprite-src-rosicchia/` sono create con il generatore di immagini partendo dalle pose di Buddy,
su fondale blu. Tutti i fotogrammi si compongono sullo stesso corpo: cambiano solo muso e oggetto, così
mentre rosicchia il pelo non sfarfalla. Serve Python con numpy, scipy e pillow.
Uso: python3 scripts/prepara-rosicchia.py. Alla fine stampa i riquadri da riportare in `client/src/spriteBounds.ts`.
"""
import importlib.util
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("oggetti", os.path.join(ROOT, "scripts", "prepara-oggetti.py"))
O = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(O)

FOLDER = "sprite-src-rosicchia"
SCALE = 0.49          # la testa torna larga come nelle altre pose di Buddy
CANVAS = (460, 420)   # la tela delle pose sdraiate
CROP = (56, 128)      # angolo del ritaglio nel sorgente 1024×1024


def soft(shapes, feather):
    m = Image.new("L", (1024, 1024), 0)
    d = ImageDraw.Draw(m)
    for kind, pts in shapes:
        d.polygon(pts, fill=255) if kind == "poly" else d.ellipse(pts, fill=255)
    return nd.gaussian_filter(np.asarray(m).astype(float) / 255, feather)[..., None]


def fur(p):
    """Zona di pelo uguale in tutti i fotogrammi: serve solo per confrontare i colori."""
    return p[480:820, 180:480].reshape(-1, 3)


def match(p, ref):
    a, b = fur(p), fur(ref)
    return np.clip((p - a.mean(0)) * (b.std(0) / a.std(0)) + b.mean(0), 0, 255)


def poses():
    names = ["buddy-osso-1", "buddy-osso-2", "buddy-pantofola-1", "buddy-pantofola-2"]
    osso1, osso2, pant1, pant2 = [O.src(FOLDER, n + ".webp") for n in names]
    osso2 = match(osso2, osso1)
    # il fondale non deve cambiare colore con il pelo: la correzione vale solo sul peluche
    pant = [np.where((O.excess(p, "blu") > 40)[..., None], p, match(p, osso1)) for p in (pant1, pant2)]
    face = soft([("poly", [(552, 345), (600, 318), (760, 292), (850, 300), (866, 400), (884, 470), (870, 540), (820, 575), (760, 655), (640, 650), (580, 560), (578, 460), (548, 420)])], 8)
    item = soft([("poly", [(612, 640), (640, 560), (735, 515), (850, 520), (905, 590), (905, 700), (935, 760), (935, 960), (640, 960), (655, 905), (600, 860), (600, 700)])], 7)
    out = {}
    out["rosicchia-osso-0"] = osso1
    out["rosicchia-osso-1"] = osso1 * (1 - face) + osso2 * face
    base = osso1 * (1 - item) + pant[0] * item
    out["rosicchia-pantofola-0"] = base
    closed = np.maximum(face, item)
    out["rosicchia-pantofola-1"] = osso1 * (1 - closed) + pant[1] * closed
    return out


def clean(p):
    """L'ombra sul fondale è blu scuro: torna fondale. Poi il ritaglio entra di un pixel, via il filo chiaro sull'orlo."""
    back = np.median(p[:40].reshape(-1, 3), 0)
    shade = O.excess(p, "blu") / np.maximum(p.max(-1), 1)
    lab, _ = nd.label(shade > 0.34)
    p = np.where((lab == lab[0, 0])[..., None], back, p)  # solo da fuori: i riflessi blu di occhi e naso restano
    rgba = O.cutout(p, "blu", rim=7)
    # velo verde delle pose di partenza sotto le zampe: solo sul pelo vicino al bordo, non sulla pantofola
    r, g = rgba[..., 0], rgba[..., 1]
    near = (nd.distance_transform_edt(rgba[..., 3] > 128) < 26) & (g < r * 1.12) & (r > 40) & (r - rgba[..., 2] > 34)
    rgba[..., 1] = np.where(near, np.minimum(g, r * 0.86 + 0.06 * rgba[..., 2]), g)
    a = rgba[..., 3] / 255
    a = np.clip((nd.gaussian_filter(nd.minimum_filter(a, 5), 1.1) - 0.12) / 0.8, 0, 1)
    return np.dstack([rgba[..., :3], a * 255])


def main():
    for name, p in poses().items():
        rgba = clean(p)
        im = Image.fromarray(np.clip(np.rint(np.dstack([O.bleed(rgba[..., :3], rgba[..., 3] > 24), rgba[..., 3]])), 0, 255).astype(np.uint8), "RGBA")
        w, h = round(CANVAS[0] / SCALE), round(CANVAS[1] / SCALE)
        im = im.crop((CROP[0], CROP[1], CROP[0] + w, CROP[1] + h)).resize(CANVAS, Image.LANCZOS)
        O.R.save(np.asarray(im).astype(float), f"buddy/{name}.webp")
        a = np.asarray(im)[..., 3] > 40
        ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
        print(name, [int(xs[0]), int(ys[0]), int(xs[-1] - xs[0] + 1), int(ys[-1] - ys[0] + 1)])
    for name, tint in (("osso", (0.80, 0.62, 0.68)), ("pantofola", None)):
        rgba = O.cutout(O.src(FOLDER, name + ".webp"), "blu")
        if tint:  # lo stesso lampone dell'osso che tiene fra le zampe
            rgba[..., :3] = rgba[..., :3] * np.array(tint)
        a = rgba[..., 3] > 40
        ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
        cut = rgba[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
        im = Image.fromarray(np.clip(np.rint(cut), 0, 255).astype(np.uint8), "RGBA")
        im = im.resize((360, round(360 * im.height / im.width)), Image.LANCZOS)
        O.R.save(np.asarray(im).astype(float), f"oggetti/{name}.webp")
        print(name, im.size)


main()
