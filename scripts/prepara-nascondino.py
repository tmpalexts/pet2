#!/usr/bin/env python3
"""Nascondino: tunnel fotografico e nove immagini complete per le tre uscite.

Le sorgenti in `sprite-src-nascondino/` sono immagini generate su fondale verde.
Il tunnel scelto ha un'uscita all'inizio, una al centro e una alla fine. Ogni
webp di Nascondino contiene già tunnel e muso: il client non disegna mai la
sprite completa del peluche durante il gioco. Serve Python con numpy, scipy e
pillow. Uso: python3 scripts/prepara-nascondino.py.
"""
import importlib.util
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "client" / "src" / "assets"
NASCONDO = ASSETS / "nascondino"
OGGETTI = ASSETS / "oggetti"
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




# Le pose laterali sono sorgenti con le zampe davanti agli occhi; al centro
# usiamo una posa con gli occhi aperti. Le immagini finali sono complete:
# tunnel, foro e muso sono già nella stessa tela 1200×505.
HIDE_SOURCES = {
    "nina": "sprite-src-nascondino/nina-nascondi.webp",
    "buddy": "sprite-src-nascondino/buddy-nascondi.webp",
    "cookie": "sprite-src-nascondino/cookie-nascondi.webp",
}
MIDDLE_SOURCES = {
    "nina": "client/src/assets/frames/idle-0.webp",
    "buddy": "client/src/assets/buddy/idle-0.webp",
    "cookie": "client/src/assets/coniglio/happy-0.webp",
}
SIDE_CROPS = {
    "nina": (45, 0, 385, 285),
    "buddy": (0, 0, 382, 285),
    "cookie": (65, 0, 335, 285),
}
MIDDLE_CROPS = {
    "nina": (95, 5, 315, 220),
    "buddy": (45, 0, 355, 225),
    "cookie": (75, 0, 325, 250),
}


def save_webp(image, path, quality=92):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=quality, alpha_quality=100, method=6)


def make_composites(base):
    """Crea tre varianti complete per pet, una per ciascuna uscita.

    La maschera è il foro reale misurato nel tunnel, non un'ellisse inventata:
    il muso non può quindi sporgere dal tessuto. Il corpo non viene mai
    composito nell'immagine; restano solo testa e, dove il foro lo consente,
    una piccola parte delle spalle.
    """
    base_array = np.asarray(base).astype(float)
    for pet in HIDE_SOURCES:
        for hole in TUNNEL_SOURCE_HOLES:
            mask = hole_mask(base_array, hole)
            ys, xs = np.where(mask)
            if not len(xs):
                raise RuntimeError(f" Foro {hole} non trovato nel tunnel")
            box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
            source_path = ROOT / (MIDDLE_SOURCES[pet] if hole == "middle" else HIDE_SOURCES[pet])
            source = Image.open(source_path).convert("RGBA")
            if hole == "end":
                source = ImageOps.mirror(source)
            crop = MIDDLE_CROPS[pet] if hole == "middle" else SIDE_CROPS[pet]
            if hole == "end":
                x0, y0, x1, y1 = crop
                crop = (source.width - x1, y0, source.width - x0, y1)
            source = source.crop(crop)

            # Lavoriamo a 3× e poi riportiamo alla tela finale: il bordo del
            # foro resta morbido senza sfocare il muso.
            scale = 3
            bw, bh = box[2] - box[0], box[3] - box[1]
            size = (bw * scale, bh * scale)
            if pet == "cookie" and hole == "middle":
                fitted = ImageOps.contain(source, size, method=Image.Resampling.LANCZOS)
            else:
                fitted = ImageOps.fit(source, size, method=Image.Resampling.LANCZOS, centering=(.5, .22))
            layer = Image.new("RGBA", size, (0, 0, 0, 0))
            layer.alpha_composite(fitted, ((size[0] - fitted.width) // 2, (size[1] - fitted.height) // 2))
            local = Image.fromarray((mask[box[1]:box[3], box[0]:box[2]] * 255).astype(np.uint8), "L")
            local = local.resize(size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.65 * scale))
            layer.putalpha(Image.composite(layer.getchannel("A"), Image.new("L", size, 0), local))
            layer = layer.resize((bw, bh), Image.Resampling.LANCZOS)
            composite = base.copy()
            composite.alpha_composite(layer, (box[0], box[1]))
            destination = ROOT / "client" / "src" / "assets" / "nascondino" / f"{pet}-{hole}.webp"
            save_webp(composite, destination)
            print(f"nascondino/{pet}-{hole}.webp  {composite.width}x{composite.height}")




def make_riporto() -> None:
    """Stella viola e tre pose sedute: Riporto non usa più la pallina."""
    source = Image.open(OGGETTI / "stella.webp").convert("RGBA")
    gray = ImageOps.grayscale(source)
    recolored = ImageOps.colorize(gray, black="#3b0764", white="#f5d0fe", mid="#a855f7")
    recolored.putalpha(source.getchannel("A"))
    outline_mask = recolored.getchannel("A").filter(ImageFilter.MaxFilter(9))
    outline = Image.new("RGBA", recolored.size, (34, 211, 238, 0))
    outline.putalpha(outline_mask)
    star = Image.alpha_composite(outline, recolored)
    star_canvas = Image.new("RGBA", (320, 320), (0, 0, 0, 0))
    star_canvas.alpha_composite(star, ((320 - star.width) // 2, (320 - star.height) // 2))
    save_webp(star_canvas, OGGETTI / "stella-riporto.webp", quality=90)

    # Centro e dimensioni della vecchia palla nelle tre pose sedute. Una
    # piccola patch di pelo copre il vecchio oggetto prima della nuova stella.
    configs = {
        "nina": ((175, 175), 110, "#f4f4f0", (140, 140, 210, 210)),
        "buddy": ((160, 185), 105, "#d8b27a", (120, 145, 200, 220)),
        "cookie": ((202, 280), 115, "#f4f1eb", (160, 245, 245, 315)),
    }
    for pet, ((cx, cy), size, fill, old_ball) in configs.items():
        base = Image.open(OGGETTI / f"{pet}-palla.webp").convert("RGBA")
        mask = Image.new("L", base.size, 0)
        ImageDraw.Draw(mask).ellipse(old_ball, fill=210)
        mask = mask.filter(ImageFilter.GaussianBlur(5))
        patch = Image.new("RGBA", base.size, fill)
        blurred = base.filter(ImageFilter.GaussianBlur(18))
        patch = Image.blend(patch, blurred, 0.22)
        base = Image.composite(patch, base, mask)
        new_star = star.resize((size, size), Image.Resampling.LANCZOS)
        base.alpha_composite(new_star, (round(cx - size / 2), round(cy - size / 2)))
        save_webp(base, OGGETTI / f"{pet}-riporto.webp", quality=90)



def main():
    # Tunnel fotografico: base con fori opachi e front layer con fori reali
    # trasparenti. Il front layer resta disponibile per i salvataggi intermedi,
    # ma il gioco usa le nove immagini complete durante peek.
    im = O.room_light(tunnel_image(), 0.5)
    O.save(im, "oggetti/tunnel-3-uscite.webp", 90)
    O.save(tunnel_front(im), "oggetti/tunnel-3-uscite-fronte.webp", 90)
    base = Image.open(ROOT / "client" / "src" / "assets" / "oggetti" / "tunnel-3-uscite.webp").convert("RGBA")
    make_composites(base)
    for name in TUNNEL_SOURCE_HOLES:
        print(name, [round(float(v), 6) for v in mask_geometry(im, name)])
    make_riporto()
    print("Nascondino: tunnel fotografico 1200×505 e 9 immagini complete (3 pet × 3 uscite).")


if __name__ == "__main__":
    main()
