#!/usr/bin/env python3
"""Estrae i fotogrammi di Buddy dai fogli sprite 4x4 su green screen.

Chroma-key sulla "verdita'" (g - max(r,b)), despill sui bordi,
componente principale, riempimento dei soli buchi piccoli interni,
normalizzazione su tele coerenti per clip (allineamento al suolo).
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "..", "client", "src", "assets", "buddy")
os.makedirs(OUT, exist_ok=True)

SHEETS = {
    "loco": "media-generation-professional-2d-game-animation-0-a4f71081-8b9b-4c40-8380-1910fc810d18.webp",
    "sleep": "media-generation-professional-2d-game-animation-0-c1bf9b59-f158-40ad-9ef2-62f4f3f26aa1.webp",
    "idle": "media-generation-professional-2d-game-animation-0-34a82b57-6155-414b-ac0d-339ebc9b7299.webp",
    "emo": "media-generation-professional-2d-game-animation-0-1fbd6992-0ce1-4411-8537-a22244787490.webp",
}

# (foglio, cella 0-15, nome file, tela W x H)
SIT = (400, 460)
WALK = (460, 360)
RUN = (460, 320)
STALK = (460, 300)
NANNA = (460, 420)
HELD = (560, 560)  # penzola: normalizzato in altezza, testa in alto
ROLL = (460, 340)
EAT = (460, 420)

FRAMES = []
for i in range(8):
    FRAMES.append(("loco", i, f"walk-{i}", WALK))
for i in range(4):
    FRAMES.append(("loco", 8 + i, f"run-{i}", RUN))
for i in range(3):
    FRAMES.append(("loco", 12 + i, f"stalk-{i}", STALK))
FRAMES.append(("loco", 15, "leap-0", RUN))
for i in range(12):
    FRAMES.append(("sleep", i, f"nanna-{i}", NANNA))
FRAMES += [
    ("sleep", 12, "stretch-0", STALK),
    ("sleep", 13, "stretch-1", STALK),
    ("sleep", 14, "rest-0", ROLL),
    ("sleep", 15, "drowsy-0", SIT),
    ("sleep", 11, "yawn-0", SIT),
    ("idle", 0, "idle-0", SIT),
    ("idle", 1, "idle-1", SIT),
    ("idle", 2, "idle-2", SIT),
    ("idle", 3, "idle-3", SIT),
    ("idle", 4, "look-l", SIT),
    ("idle", 5, "look-r", SIT),
    ("idle", 6, "happy-0", SIT),
    ("idle", 7, "bark-0", SIT),
    ("idle", 8, "bat-0", SIT),
    ("idle", 9, "bat-1", SIT),
    ("idle", 10, "roll-0", ROLL),
    ("idle", 11, "roll-1", ROLL),
    ("idle", 12, "eat-0", EAT),
    ("idle", 13, "eat-1", EAT),
    ("idle", 14, "groom-0", SIT),
    ("idle", 15, "groom-1", SIT),
    ("emo", 0, "penzola-0", HELD),
    ("emo", 1, "penzola-1", HELD),
    ("emo", 2, "penzola-2", HELD),
    ("emo", 3, "penzola-3", HELD),
    ("emo", 4, "arrabbiata-0", SIT),
    ("emo", 5, "amore-0", SIT),
    ("emo", 6, "spaventata-0", (460, 360)),
    ("emo", 7, "triste-0", SIT),
    ("emo", 8, "impasta-0", SIT),
    ("emo", 9, "impasta-1", SIT),
    ("emo", 10, "salto-0", RUN),
    ("emo", 11, "salto-1", RUN),
    ("emo", 12, "salto-2", RUN),
    ("emo", 13, "salto-3", RUN),
    ("emo", 14, "salto-4", STALK),
    ("emo", 15, "coda-0", (420, 420)),
]


def key_out(rgb: np.ndarray) -> np.ndarray:
    """RGB uint8 -> RGBA con alpha da chroma-key verde + despill."""
    a = rgb.astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = g - np.maximum(r, b)
    alpha = np.clip((45 - green) / 45.0, 0, 1) * 255  # sfondo verde ~85-93, pelo < 0
    # despill: il verde in eccesso sui bordi viene riportato in linea
    g_fixed = np.minimum(g, np.maximum(r, b) + 18)
    out = np.dstack([r, g_fixed, b, alpha]).astype(np.uint8)
    # componente principale (via frammenti di celle vicine / rumore)
    mask = alpha > 40
    lab, n = ndimage.label(mask)
    if n > 1:
        sizes = ndimage.sum(mask, lab, range(1, n + 1))
        keep = np.zeros_like(mask)
        main = int(np.argmax(sizes)) + 1
        keep[lab == main] = True
        # conserva solo piccole componenti dentro il riquadro del soggetto
        # (medaglietta), mai residui di sfondo o frammenti di celle vicine
        ys, xs = np.where(lab == main)
        y0, y1, x0, x1 = ys.min() - 24, ys.max() + 24, xs.min() - 24, xs.max() + 24
        for i, sz in enumerate(sizes, start=1):
            if i != main and 120 < sz < 0.03 * sizes[main - 1]:
                cy, cx = ndimage.center_of_mass(mask, lab, i)
                if y0 <= cy <= y1 and x0 <= cx <= x1:
                    keep[lab == i] = True
        out[..., 3] = np.where(keep, out[..., 3], 0)
        mask = keep
    # riempi solo buchi interni piccoli (occhi/bocca), non gli spazi tra le zampe
    filled = ndimage.binary_fill_holes(mask)
    holes = filled & ~mask
    lab, n = ndimage.label(holes)
    if n:
        sizes = ndimage.sum(holes, lab, range(1, n + 1))
        small = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz < 500])
        out[..., 3] = np.where(small, 255, out[..., 3])
    # interno opaco: niente corpo semitrasparente
    out[..., 3] = np.where(out[..., 3] > 200, 255, out[..., 3])
    return out


def normalize(rgba: np.ndarray, canvas: tuple[int, int], fit_height: bool = False) -> Image.Image:
    img = Image.fromarray(rgba, "RGBA")
    bbox = img.getchannel("A").getbbox()
    if bbox:
        img = img.crop(bbox)
    W, H = canvas
    scale = (H - 16) / img.height if fit_height else min((W - 14) / img.width, (H - 10) / img.height)
    nw, nh = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    img = img.resize((nw, nh), Image.LANCZOS)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(img, ((W - nw) // 2, H - nh - 4))
    return out


def main() -> None:
    sheets = {k: np.asarray(Image.open(os.path.join(BASE, v)).convert("RGB")) for k, v in SHEETS.items()}
    for sheet, cell, name, canvas in FRAMES:
        arr = sheets[sheet]
        h, w = arr.shape[:2]
        cw, ch = w // 4, h // 4
        cx, cy = (cell % 4) * cw, (cell // 4) * ch
        # piccolo inset per non pescare frammenti delle celle vicine
        # alcuni soggetti scavalcano il bordo cella: ritagli su misura
        custom = {
            "eat-0": (0, 3 * ch, 600, 4 * ch),
            "roll-0": (2 * cw, 2 * ch, 1560, 3 * ch),
            "roll-1": (1500, 2 * ch, 4 * cw, 3 * ch),
        }
        if name in custom:
            x0, y0, x1, y1 = custom[name]
            sub = arr[y0 + 4: y1 - 4, x0 + 4: x1 - 4]
        else:
            sub = arr[cy + 4: cy + ch - 4, cx + 4: cx + cw - 4]
        img = normalize(key_out(sub), canvas, fit_height=name.startswith("penzola"))
        img.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=88, method=6)
        print(name, img.size)
    # foto originale di Buddy (frontale) ritagliata: miniatura selettore
    photo = os.path.expanduser(
        "~/workspace/user/media_library/image/d3/d308998f34a6432f86dd755c0d4d3bc33cee2b017b75ca84a6c585cec13308fa.jpg"
    )
    if os.path.exists(photo):
        arr = np.asarray(Image.open(photo).convert("RGB"))
        img = normalize(key_out(arr), (400, 460))
        img.save(os.path.join(OUT, "buddy-foto.webp"), "WEBP", quality=90, method=6)
        print("buddy-foto", img.size)


if __name__ == "__main__":
    main()
