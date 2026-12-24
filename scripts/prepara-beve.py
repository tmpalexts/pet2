#!/usr/bin/env python3
"""Bere da soli: la posa «mangia» con la ciotola dell'acqua al posto di quella dei croccantini.

Parte da `pasto/<nome>-mangia.webp` e `oggetti/ciotola-acqua.webp`, già nel progetto: stesse misure, stessa ciotola ferma.
Serve Python con numpy, scipy e pillow. Uso: python3 scripts/prepara-beve.py.
Alla fine stampa il riquadro della ciotola da riportare in `client/src/engine/meal.ts` (WATER).
"""
import importlib.util
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("oggetti", os.path.join(ROOT, "scripts", "prepara-oggetti.py"))
O = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(O)
A = os.path.join(ROOT, "client", "src", "assets")

# contorni in pixel della posa: ciotola da togliere, musetto che resta davanti, riquadro della ciotola nuova (x0, y0, x1, y1)
PETS = {
    "nina": dict(
        bowl=[(229, 162), (240, 159), (307, 159), (331, 166), (338, 178), (349, 205), (349, 222), (324, 230), (250, 230), (214, 215), (217, 196), (225, 176)],
        nose=[(250, 141), (253, 155), (257, 162), (262, 166), (267, 165), (271, 163), (275, 165), (282, 166), (287, 164), (292, 162), (297, 160), (300, 154), (305, 143)],
        box=(214, 153, 348, 228)),
    "buddy": dict(
        bowl=[(278, 235), (290, 230), (310, 226), (350, 218), (374, 222), (402, 231), (412, 241), (422, 274), (421, 283), (388, 293), (318, 293), (268, 281), (269, 268), (279, 242)],
        nose=[(290, 205), (297, 215), (305, 223), (313, 226), (320, 224), (327, 222), (335, 224), (342, 224), (348, 221), (352, 219), (360, 218), (364, 213), (364, 200)],
        box=(270, 211, 421, 292)),
    "cookie": dict(
        bowl=[(200, 222), (213, 211), (219, 208), (227, 217), (267, 217), (281, 227), (287, 247), (292, 264), (288, 270), (250, 277), (220, 277), (182, 260), (190, 245)],
        nose=[(190, 196), (200, 206), (212, 211), (222, 210), (232, 205), (246, 206), (252, 190)],
        box=(184, 201, 291, 276)),
}


def mask(size, points, soft):
    k = 4
    m = Image.new("L", (size[0] * k, size[1] * k))
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in points], fill=255)
    return nd.gaussian_filter(np.asarray(m.resize(size, Image.LANCZOS), np.float64) / 255, soft)


def smooth_edge(im):
    """Il bordo della ciotola in foto è seghettato e chiaro: un pixel in meno, sfumato."""
    a = np.asarray(im, np.float64).copy()
    a[..., 3] = np.clip((nd.gaussian_filter(nd.minimum_filter(a[..., 3], 5), 1.1) - 20) * 1.18, 0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def cookie_paw():
    """La zampa davanti di Cookie sotto le foglie della carota: è quella intera della posa «annusa», spostata."""
    a = np.asarray(Image.open(os.path.join(A, "pasto", "cookie-annusa.webp")).convert("RGBA"), np.float64)
    out = np.zeros((286, 293, 4))
    dx, dy = -44, 15
    out[234:254, 94:154] = a[234 - dy:254 - dy, 94 - dx:154 - dx]
    return out


def main():
    water = smooth_edge(Image.open(os.path.join(A, "oggetti", "ciotola-acqua.webp")).convert("RGBA"))
    for pet, p in PETS.items():
        im = Image.open(os.path.join(A, "pasto", f"{pet}-mangia.webp")).convert("RGBA")
        a = np.asarray(im, np.float64).copy()
        r, g, b, al = (a[..., i] for i in range(4))
        gone = mask(im.size, p["bowl"], 0.4)
        nose = mask(im.size, p["nose"], 0.5)
        if pet == "cookie":  # via anche la carota: arancione e foglie, in basso
            top, low = a[..., :3].max(-1), a[..., :3].min(-1)
            vivid = (top - low) / np.maximum(top, 1) > 0.42
            vivid |= (g > r + 5) & (g > b + 5)
            vivid[:232] = False
            lab, n = nd.label(nd.binary_dilation(vivid & (al > 20), iterations=3))
            gone = np.maximum(gone, nd.gaussian_filter((lab > 0).astype(float), 0.6))
        body = a.copy()
        body[..., 3] = al * (1 - gone)
        if pet == "nina":  # riflesso rosso della vecchia ciotola sulle zampe
            red = r - np.maximum(g, b) > 10
            red[:160] = False; red[:, 232:] = False
            body[red, :3] = np.minimum(g, b)[red][:, None]
        x0, y0, x1, y1 = p["box"]
        sheet = Image.new("RGBA", im.size)
        sheet.paste(water.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        lab, n = nd.label(body[..., 3] > 8)  # via i frammenti rimasti attorno alla vecchia ciotola
        big = 1 + np.flatnonzero(nd.sum(np.ones_like(lab), lab, range(1, n + 1)) > 300)
        body[..., 3] *= nd.binary_dilation(np.isin(lab, big), iterations=2)
        out = Image.fromarray(np.clip(body, 0, 255).astype(np.uint8), "RGBA")
        if pet == "cookie":
            under = Image.fromarray(np.clip(cookie_paw(), 0, 255).astype(np.uint8), "RGBA")
            under.alpha_composite(out)
            out = under
        out.alpha_composite(sheet)
        tip = a.copy()
        tip[..., 3] = al * nose
        out.alpha_composite(Image.fromarray(np.clip(tip, 0, 255).astype(np.uint8), "RGBA"))
        O.R.save(np.asarray(out, np.float64), f"pasto/{pet}-beve.webp")
        print(pet, im.size, "ciotola", p["box"])


if __name__ == "__main__":
    main()
