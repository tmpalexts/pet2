#!/usr/bin/env python3
"""Genera i nuovi asset di Nascondino e dell'oggetto di Riporto.

Il vecchio workflow fotografico (numpy/scipy, ritagli del muso e due strati
del tunnel) è sostituito da un disegno vettoriale rasterizzato con Pillow.
Produciamo:

* un tunnel leggero a tre aperture, con base opaca e front layer;
* nove overlay già ritagliati e con il bordo incluso: 3 per pet, uno per
  ``start``, ``middle`` e ``end``;
* una stella viola per Riporto e le tre pose sedute che la porgono.

Non serve numpy o scipy. Uso: ``python3 scripts/prepara-nascondino.py``.
Le pose dei peluche esistenti sono solo la sorgente delle nuove overlay; i
vecchi file ``nascondi-0`` e ``tunnel-peek`` non vengono più generati o usati.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "client" / "src" / "assets"
NASCONDO = ASSETS / "nascondino"
OGGETTI = ASSETS / "oggetti"

# Coordinate della tela del tunnel. Le aperture sono ellissi esterne: il
# front layer le lascia trasparenti e ogni overlay contiene il proprio bordo.
TUNNEL_W, TUNNEL_H = 1200, 480
TUNNEL_GROUND_OFFSET = 40 / TUNNEL_H
RIM = 14
HOLES = {
    "start": (150, 260, 105, 145),
    "middle": (600, 135, 110, 85),
    "end": (1050, 260, 105, 145),
}

# Le due pose usate per costruire le nuove overlay, non i vecchi sprite di
# Nascondino. Le uscite laterali hanno una posa diversa da quella centrale.
SOURCES = {
    "nina": ("frames/idle-0.webp", "frames/idle-7.webp"),
    "buddy": ("buddy/idle-0.webp", "buddy/happy-0.webp"),
    "cookie": ("coniglio/idle-0.webp", "coniglio/happy-0.webp"),
}


def scaled_box(box: tuple[float, float, float, float], scale: int) -> tuple[int, int, int, int]:
    return tuple(round(value * scale) for value in box)  # type: ignore[return-value]


def ellipse_box(cx: float, cy: float, rx: float, ry: float) -> tuple[float, float, float, float]:
    return (cx - rx, cy - ry, cx + rx, cy + ry)


def save_webp(image: Image.Image, path: Path, quality: int = 88) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, quality=quality, method=6)


def make_tunnel() -> tuple[Image.Image, Image.Image]:
    """Disegna un tunnel di tessuto fresco e leggibile."""
    scale = 2
    size = (TUNNEL_W * scale, TUNNEL_H * scale)
    body_mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(body_mask)
    draw.rounded_rectangle(scaled_box((30, 40, 1170, 440), scale), radius=175 * scale, fill=255)

    # Sfumatura verticale: pochi pixel e nessun grande file fotografico.
    gradient = Image.new("RGBA", size)
    gradient_draw = ImageDraw.Draw(gradient)
    top, bottom = (103, 232, 249), (14, 116, 144)
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        color = tuple(round(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
        gradient_draw.line((0, y, size[0], y), fill=color)
    body = Image.composite(gradient, Image.new("RGBA", size, (0, 0, 0, 0)), body_mask)

    # Strisce larghe e morbide, limitate al contorno del tunnel.
    stripes = Image.new("RGBA", size, (0, 0, 0, 0))
    stripe_draw = ImageDraw.Draw(stripes)
    for x0, x1, color in [
        (255, 335, (251, 113, 133, 255)),
        (710, 790, (250, 204, 21, 255)),
        (445, 485, (253, 244, 220, 255)),
    ]:
        stripe_draw.polygon(
            [(x0 * scale, 40 * scale), (x1 * scale, 40 * scale),
             ((x1 + 25) * scale, 440 * scale), ((x0 - 25) * scale, 440 * scale)],
            fill=color,
        )
    stripes.putalpha(Image.composite(stripes.getchannel("A"), Image.new("L", size, 0), body_mask))
    body = Image.alpha_composite(body, stripes)

    shade = Image.new("RGBA", size, (0, 0, 0, 0))
    shade_draw = ImageDraw.Draw(shade)
    shade_draw.rounded_rectangle(
        scaled_box((45, 52, 1155, 425), scale), radius=160 * scale,
        outline=(255, 255, 255, 75), width=5 * scale,
    )
    body = Image.alpha_composite(body, shade)

    seam = Image.new("RGBA", size, (0, 0, 0, 0))
    seam_draw = ImageDraw.Draw(seam)
    seam_draw.rounded_rectangle(
        scaled_box((30, 40, 1170, 440), scale), radius=175 * scale,
        outline=(8, 77, 99, 255), width=7 * scale,
    )
    seam_draw.rounded_rectangle(
        scaled_box((39, 49, 1161, 431), scale), radius=166 * scale,
        outline=(224, 255, 255, 180), width=2 * scale,
    )
    for x in range(150, 1100, 42):
        seam_draw.line((x * scale, 47 * scale, (x + 18) * scale, 47 * scale), fill=(240, 253, 250, 190), width=2 * scale)
        seam_draw.line((x * scale, 433 * scale, (x + 18) * scale, 433 * scale), fill=(240, 253, 250, 150), width=2 * scale)
    body = Image.alpha_composite(body, seam)

    # Base: i fori sono scuri e opachi, così il peluche non traspare quando è
    # dentro il tunnel. Il front layer ha invece l'intera corona trasparente.
    for cx, cy, rx, ry in HOLES.values():
        outer = ellipse_box(cx, cy, rx, ry)
        inner = ellipse_box(cx, cy, rx - RIM, ry - RIM)
        draw = ImageDraw.Draw(body)
        draw.ellipse(scaled_box(outer, scale), fill=(248, 250, 252, 255), outline=(8, 77, 99, 255), width=5 * scale)
        draw.ellipse(scaled_box(inner, scale), fill=(15, 23, 42, 255), outline=(51, 65, 85, 255), width=3 * scale)
        draw.ellipse(
            scaled_box((cx - rx + RIM + 5, cy - ry + RIM + 5, cx + rx - RIM - 5, cy + ry - RIM - 5), scale),
            fill=(2, 6, 23, 255),
        )
        draw.arc(scaled_box(inner, scale), start=15, end=165, fill=(103, 232, 249, 150), width=2 * scale)

    front = body.copy()
    front_draw = ImageDraw.Draw(front)
    for cx, cy, rx, ry in HOLES.values():
        front_draw.ellipse(scaled_box(ellipse_box(cx, cy, rx + 2, ry + 2), scale), fill=(0, 0, 0, 0))

    base = body.resize((TUNNEL_W, TUNNEL_H), Image.Resampling.LANCZOS)
    front = front.resize((TUNNEL_W, TUNNEL_H), Image.Resampling.LANCZOS)
    save_webp(base, OGGETTI / "tunnel-3-uscite.webp")
    save_webp(front, OGGETTI / "tunnel-3-uscite-fronte.webp")
    return base, front


def make_overlay(pet: str, hole: str) -> Image.Image:
    """Crea una delle nove sprite già ritagliate, con muso e bordo inclusi."""
    cx, cy, rx, ry = HOLES[hole]
    scale = 3
    width, height = rx * 2, ry * 2
    canvas = Image.new("RGBA", (width * scale, height * scale), (0, 0, 0, 0))
    inner = (RIM * scale, RIM * scale, (width - RIM) * scale, (height - RIM) * scale)
    draw = ImageDraw.Draw(canvas)
    draw.ellipse(inner, fill=(2, 6, 23, 255))

    source_index = 1 if hole == "middle" else 0
    source = Image.open(ASSETS / SOURCES[pet][source_index]).convert("RGBA")
    source = source.crop(source.getchannel("A").getbbox())
    if hole == "end":
        source = ImageOps.mirror(source)
    source_w, source_h = source.size
    # Solo testa e un po' di spalle: il corpo completo resta nel motore normale.
    crop_h = round(source_h * (0.53 if hole == "middle" else 0.64))
    crop_w = source_w if hole != "middle" else round(source_w * 0.88)
    left = (source_w - crop_w) // 2
    source = source.crop((left, 0, left + crop_w, crop_h))
    inner_size = (inner[2] - inner[0], inner[3] - inner[1])
    if hole == "middle":
        # contain evita di tagliare naso e occhi nel foro piccolo, specie per
        # le orecchie lunghe di Cookie.
        fitted = ImageOps.contain(source, inner_size, method=Image.Resampling.LANCZOS)
        fitted_canvas = Image.new("RGBA", inner_size, (0, 0, 0, 0))
        fitted_canvas.alpha_composite(fitted, ((inner_size[0] - fitted.width) // 2, (inner_size[1] - fitted.height) // 2))
        fitted = fitted_canvas
    else:
        fitted = ImageOps.fit(source, inner_size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.28))
    mask = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(mask).ellipse(inner, fill=255)
    local_mask = mask.crop((inner[0], inner[1], inner[2], inner[3]))
    fitted.putalpha(Image.composite(fitted.getchannel("A"), Image.new("L", fitted.size, 0), local_mask))
    canvas.alpha_composite(fitted, (inner[0], inner[1]))

    # Il bordo è parte della sprite: il client non deve più fare clipPath o
    # ellipse() a runtime. L'ellisse esterna è anche il riquadro della sprite.
    draw = ImageDraw.Draw(canvas)
    draw.ellipse((1, 1, canvas.width - 2, canvas.height - 2), outline=(8, 77, 99, 255), width=5 * scale)
    draw.ellipse(
        (RIM * scale // 2, RIM * scale // 2, canvas.width - RIM * scale // 2, canvas.height - RIM * scale // 2),
        outline=(248, 250, 252, 255), width=10 * scale,
    )
    draw.ellipse(inner, outline=(15, 23, 42, 255), width=3 * scale)
    outer = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(outer).ellipse((0, 0, canvas.width - 1, canvas.height - 1), fill=255)
    canvas.putalpha(Image.composite(canvas.getchannel("A"), Image.new("L", canvas.size, 0), outer))
    canvas = canvas.resize((width, height), Image.Resampling.LANCZOS)
    save_webp(canvas, NASCONDO / f"{pet}-{hole}.webp", quality=90)
    return canvas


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


def main() -> None:
    NASCONDO.mkdir(parents=True, exist_ok=True)
    OGGETTI.mkdir(parents=True, exist_ok=True)
    make_tunnel()
    for pet in SOURCES:
        for hole in HOLES:
            make_overlay(pet, hole)
    make_riporto()
    print("Nascondino: tunnel 1200×480 e 9 overlay (3 pet × 3 uscite).")
    print("Riporto: stella-riporto.webp e 3 pose sedute con la stella.")
    print("Geometria delle aperture (cx, cy, rx, ry):")
    for name, values in HOLES.items():
        print(f"  {name}: {values}")


if __name__ == "__main__":
    main()
