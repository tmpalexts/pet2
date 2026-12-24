#!/usr/bin/env python3
"""Nascondino: pose, tunnel laterale e ritagli del muso per le tre uscite.

Le sorgenti in `sprite-src-nascondino/` sono immagini generate su fondale verde.
Il tunnel scelto ha un'uscita all'inizio, una al centro e una alla fine. Produce
anche il front layer con i fori transparenti: il peluche può così apparire dentro
uno dei fori senza disegnarsi sopra il tessuto. Serve Python con numpy, scipy e
pillow. Uso: python3 scripts/prepara-nascondino.py.
"""
import importlib.util
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("oggetti", os.path.join(ROOT, "scripts", "prepara-oggetti.py"))
O = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(O)
_spec = importlib.util.spec_from_file_location("bagno", os.path.join(ROOT, "scripts", "prepara-bagno.py"))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

# Ritaglio della foto 2048×2048, poi adattamento alla tela 1200×505.
# Le coordinate dei fori sono i riquadri scuri misurati nella sorgente.
TUNNEL_CROP = (180, 775, 1871, 1487)
TUNNEL_SIZE = (1200, 505)
TUNNEL_SOURCE_HOLES = {
    "start": (257, 974, 446, 1299),
    "middle": (950, 842, 1105, 964),
    "end": (1638, 981, 1800, 1298),
}
# Contorno esterno tracciato sulla foto: esclude l'ombra verde sul tappeto.
# Il poligono è leggermente inset per non lasciare aloni verdi sul bordo.
TUNNEL_CONTOUR = [
    (184, 1060), (190, 960), (220, 875), (270, 825), (340, 790),
    (430, 780), (520, 795), (600, 785), (680, 790), (760, 780),
    (840, 785), (920, 775), (1000, 785), (1080, 775), (1160, 785),
    (1240, 775), (1320, 785), (1400, 795), (1480, 785), (1560, 795),
    (1640, 810), (1720, 825), (1790, 855), (1840, 905), (1867, 980),
    (1867, 1210), (1845, 1320), (1800, 1415), (1740, 1460),
    (1660, 1475), (1570, 1450), (1490, 1415), (1410, 1395),
    (1320, 1395), (1230, 1400), (1140, 1395), (1050, 1400),
    (960, 1395), (870, 1405), (780, 1400), (690, 1410),
    (600, 1415), (510, 1435), (420, 1460), (330, 1470),
    (250, 1445), (205, 1380), (184, 1280),
]


def cutout(name):
    # Le foto hanno anche l'ombra verde sul tappeto: senza questa maschera
    # `O.cutout` la considera parte dell'oggetto e lascia aloni al pavimento.
    p = O.src("sprite-src-nascondino", name + ".png")
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    green = (g > r * 1.08) & (g > b * 1.08) & (g > 35)
    edge = np.concatenate([p[:6].reshape(-1, 3), p[-6:].reshape(-1, 3), p[:, :6].reshape(-1, 3), p[:, -6:].reshape(-1, 3)])
    back = np.median(edge, axis=0)
    p = np.where(green[..., None], back, p)
    # `O.cutout` tiene tutte le componenti dell'oggetto, anche quando sono separate.
    return O.cutout(p, "verde", rim=5)


def hole_in_final(name):
    """Ellipse del foro nella tela finale, dai riquadri scuri della sorgente."""
    x0, y0, x1, y1 = TUNNEL_SOURCE_HOLES[name]
    sx = TUNNEL_SIZE[0] / (TUNNEL_CROP[2] - TUNNEL_CROP[0])
    sy = TUNNEL_SIZE[1] / (TUNNEL_CROP[3] - TUNNEL_CROP[1])
    return (
        ((x0 + x1) / 2 - TUNNEL_CROP[0]) * sx,
        ((y0 + y1) / 2 - TUNNEL_CROP[1]) * sy,
        (x1 - x0) / 2 * sx * 0.94,
        (y1 - y0) / 2 * sy * 0.94,
    )


def tunnel_image():
    """Ritaglia il tunnel senza l'ombra e senza bucare i colori interni."""
    x0, y0, x1, y1 = TUNNEL_CROP
    original = O.src("sprite-src-nascondino", "tunnel-lato.png")[y0:y1, x0:x1]
    r, g, b = original[..., 0], original[..., 1], original[..., 2]
    green = (g > r * 1.04 + 2) & (g > b * 1.04 + 2) & (g > 20)
    # Solo il nero neutro resta intatto: i riflessi scuri ma verdi del fondale
    # devono essere sostituiti, non conservati con la soglia larga di prima.
    dark = (original.max(2) < 75) & ((original.max(2) - original.min(2)) < 10)
    # I colori caldi e il muso scuro vanno conservati; il verde del fondale
    # viene sostituito dal colore più vicino del peluche, non reso trasparente.
    solid = (~green) & ((original.max(2) > 75) | ((r >= g * .92) & (r >= b * .92) & ((original.max(2) - original.min(2)) > 10)))
    solid |= dark
    bled = O.bleed(original, solid)
    rgb = np.where((green & ~dark)[..., None], bled, original)

    # Nei fori il fondale può essere entrato anche nella parte scura del bordo.
    # Neutralizziamo solo il verde dominante, senza cancellare la profondità
    # del buco e senza toccare il tessuto giallo o il bordo chiaro.
    yy, xx = np.mgrid[y0:y1, x0:x1]
    for box in TUNNEL_SOURCE_HOLES.values():
        hx0, hy0, hx1, hy1 = box
        zone = ((xx - (hx0 + hx1) / 2) / ((hx1 - hx0) / 2 * 1.35)) ** 2 + ((yy - (hy0 + hy1) / 2) / ((hy1 - hy0) / 2 * 1.35)) ** 2 < 1
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        cast = zone & (g > r * 1.01 + 1) & (g > b * 1.05 + 2)
        g[cast] = np.minimum(g[cast], (r[cast] + b[cast]) / 2 + 2)

    mask = Image.new("L", (x1 - x0, y1 - y0), 0)
    cx, cy, k = 1025, 1120, .965
    points = [(round(cx + (x - cx) * k - x0), round(cy + (y - cy) * k - y0)) for x, y in TUNNEL_CONTOUR]
    ImageDraw.Draw(mask).polygon(points, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.0))
    # Non reinserire original[hole]: anche i pixel scuri dei fori possono
    # contenere il fondale verde e devono seguire la stessa pulizia.
    rgba = np.dstack([rgb, np.asarray(mask, dtype=float)])
    return O.resize(rgba, *TUNNEL_SIZE)


def hole_mask(im, name):
    """Maschera del foro reale, limitata al riquadro misurato della sorgente.

    Un'ellisse insulsa lasciava opaco il bordo irregolare e tagliava il muso.
    Qui si segue il componente scuro più grande nel riquadro, poi si aggiunge
    un piccolo margine per includere anche il riflesso verde del bordo.
    """
    h, w = im.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    cx, cy, _, _ = hole_in_final(name)
    x0, y0, x1, y1 = TUNNEL_SOURCE_HOLES[name]
    sx = w / (TUNNEL_CROP[2] - TUNNEL_CROP[0])
    sy = h / (TUNNEL_CROP[3] - TUNNEL_CROP[1])
    bx0 = (x0 - TUNNEL_CROP[0]) * sx - 12
    bx1 = (x1 - TUNNEL_CROP[0]) * sx + 12
    by0 = (y0 - TUNNEL_CROP[1]) * sy - 12
    by1 = (y1 - TUNNEL_CROP[1]) * sy + 12
    zone = (xx >= bx0) & (xx <= bx1) & (yy >= by0) & (yy <= by1)
    dark = zone & (im[..., :3].max(2) < 110) & (im[..., 3] > 128)
    labels, count = nd.label(dark)
    if not count:
        return np.zeros((h, w), dtype=bool)
    # Il foro è il componente più grande nel riquadro; non si cerca in tutto
    # il tunnel, dove ombre e pieghe potrebbero essere confuse con un buco.
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    mask = nd.binary_fill_holes(labels == sizes.argmax())
    mask = nd.binary_dilation(mask, iterations=5)
    return nd.binary_fill_holes(mask)


def mask_geometry(im, name):
    """Coordinate normalizzate del bounding box della maschera, per il client."""
    mask = hole_mask(im, name)
    ys, xs = np.where(mask)
    h, w = im.shape[:2]
    if not len(xs):
        cx, cy, rx, ry = hole_in_final(name)
        return cx / w, cy / h, rx / w, ry / h
    return (
        (xs.min() + xs.max() + 1) / 2 / w,
        (ys.min() + ys.max() + 1) / 2 / h,
        (xs.max() - xs.min() + 1) / 2 / w,
        (ys.max() - ys.min() + 1) / 2 / h,
    )


def tunnel_front(im):
    """Copia del tunnel con i fori reali transparenti e bordo sfumato."""
    front = im.copy()
    for name in TUNNEL_SOURCE_HOLES:
        mask = hole_mask(im, name)
        # Una sfuma di un pixel evita dentelli senza lasciar opaco il bordo.
        soft = nd.gaussian_filter(mask.astype(float), 1.0)
        front[..., 3] *= np.clip(1 - soft, 0, 1)
    return front


def make_peek_crops():
    """Ritaglia testa e zampe: il muso resta al centro dell'apertura."""
    crops = {
        "nina": ("frames2/nascondi-0.webp", "frames2/tunnel-peek.webp", (80, 0, 400, 230)),
        "buddy": ("buddy/nascondi-0.webp", "buddy/tunnel-peek.webp", (20, 0, 380, 255)),
        "cookie": ("coniglio/nascondi-0.webp", "coniglio/tunnel-peek.webp", (80, 0, 320, 290)),
    }
    for pet, (source, destination, box) in crops.items():
        path = os.path.join(ROOT, "client", "src", "assets", source)
        im = np.asarray(Image.open(path).convert("RGBA"), dtype=float)
        x0, y0, x1, y1 = box
        cropped = im[y0:y1, x0:x1]
        O.save(cropped, destination, 90)
        print(pet, "tunnel-peek", (x1 - x0, y1 - y0))


def main():
    # Cookie: stessa tela 400x480 delle altre pose sedute, con il ritaglio centrato.
    f = B.trim(cutout("cookie"))
    im = O.resize(f, round(f.shape[1] * 0.5), round(f.shape[0] * 0.5))
    canvas = np.zeros((480, 400, 4), dtype=float)
    x = (canvas.shape[1] - im.shape[1]) // 2
    y = (canvas.shape[0] - im.shape[0]) // 2
    canvas[y:y + im.shape[0], x:x + im.shape[1]] = im
    O.save(canvas, "coniglio/nascondi-0.webp", 90)
    print("coniglio/nascondi-0", [x + 2, y + 2, im.shape[1] - 4, im.shape[0] - 4], "asse", x + im.shape[1] // 2)

    make_peek_crops()

    # Tunnel di lato: base completa e front layer con i tre fori transparenti.
    im = O.room_light(tunnel_image(), 0.5)
    O.save(im, "oggetti/tunnel-lato.webp", 90)
    O.save(tunnel_front(im), "oggetti/tunnel-lato-fronte.webp", 90)
    h, w = im.shape[:2]
    print("tunnel-lato", (w, h))
    for name in TUNNEL_SOURCE_HOLES:
        print(name, [round(float(v), 6) for v in mask_geometry(im, name)])


if __name__ == "__main__":
    main()
