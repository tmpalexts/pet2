#!/usr/bin/env python3
"""QA degli sprite senza modificare gli asset.

Legge `client/src/spriteBounds.ts`, apre i WebP importati e confronta i riquadri
con il soggetto reale. Il controllo usa alpha >= 64 per il soggetto visibile:
i pixel con alpha 1–63 sono spesso residui del chroma-key e non devono far
sembrare tagliati i peluche. Produce report JSON/Markdown e fogli di contatto.

Uso (da una Python con Pillow):
    python3 scripts/controlla-sprite.py
    python3 scripts/controlla-sprite.py --out /tmp/pet2-sprite-qa --strict

L'output predefinito è `.cache/sprite-qa`, già escluso da Git. `--strict`
restituisce errore solo per file mancanti, immagini vuote o ritagli che tagliano
il soggetto visibile; i warning di revisione restano nel report.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "client" / "src"
BOUNDS = SRC / "spriteBounds.ts"
DEFAULT_OUT = ROOT / ".cache" / "sprite-qa"

# Gli overlay del tunnel e gli asset di Riporto non hanno un riquadro in
# `spriteBounds.ts`: vengono controllati separatamente, senza inventare box o
# ancoraggi per il motore delle pose.
EXTRA_ASSETS = [
    *(f"client/src/assets/nascondino/{pet}-{hole}.webp"
      for pet in ("nina", "buddy", "cookie")
      for hole in ("start", "middle", "end")),
    "client/src/assets/oggetti/tunnel-3-uscite.webp",
    "client/src/assets/oggetti/tunnel-3-uscite-fronte.webp",
    "client/src/assets/oggetti/stella-riporto.webp",
    "client/src/assets/oggetti/nina-riporto.webp",
    "client/src/assets/oggetti/buddy-riporto.webp",
    "client/src/assets/oggetti/cookie-riporto.webp",
]


def block(text: str, name: str) -> str:
    match = re.search(rf"const\s+{name}[\s\S]*?= \[(.*?)\n\];", text, re.S)
    if not match:
        raise ValueError(f"Blocco {name} non trovato in {BOUNDS}")
    return match.group(1)


def parse_bounds(text: str) -> tuple[dict[str, str], dict[str, tuple[int, ...]], dict[str, int], dict[str, float]]:
    imports = dict(re.findall(r"import\s+(\w+)\s+from\s+[\"']([^\"']+)[\"']", text))
    boxes: dict[str, tuple[int, ...]] = {}
    for match in re.finditer(r"\[\s*(\w+)\s*,\s*\[([^\]]+)\]\s*\]", block(text, "RAW_BOXES")):
        values = tuple(int(v.strip()) for v in match.group(2).split(","))
        if len(values) == 4:
            boxes[match.group(1)] = values
    anchors: dict[str, int] = {}
    for match in re.finditer(r"\[\s*(\w+)\s*,\s*(-?\d+)\s*\]", block(text, "RAW_AX")):
        anchors[match.group(1)] = int(match.group(2))
    scales: dict[str, float] = {}
    for match in re.finditer(r"\[\s*(\w+)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]", block(text, "RAW_SCALE_K")):
        scales[match.group(1)] = float(match.group(2))
    return imports, boxes, anchors, scales


def bbox(alpha: Image.Image, threshold: int) -> tuple[int, int, int, int] | None:
    mask = alpha.point(lambda value: 255 if value >= threshold else 0)
    bounds = mask.getbbox()
    if bounds is None:
        return None
    x0, y0, x1, y1 = bounds
    return x0, y0, x1 - x0, y1 - y0


def character_of(path: Path) -> str:
    parts = path.parts
    if "buddy" in parts:
        return "buddy"
    if "coniglio" in parts:
        return "cookie"
    return "nina"


def clip_of(path: Path) -> str:
    stem = path.stem
    # I nomi storici (cammina/corre, roll2/stretch2) restano distinti: è utile
    # vedere subito una clip che cambia criterio a metà.
    return re.split(r"[-_]", stem, maxsplit=1)[0] or stem


def sheet(items: list[dict[str, Any]], path: Path) -> None:
    if not items:
        return
    cell_w, cell_h, columns = 180, 175, 6
    rows = (len(items) + columns - 1) // columns
    canvas = Image.new("RGB", (cell_w * columns, cell_h * rows), (239, 234, 226))
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()
    for index, item in enumerate(items):
        image = Image.open(ROOT / item["path"]).convert("RGBA")
        # Sfondo neutro: gli alone quasi trasparente non nasconde i tagli.
        background = Image.new("RGBA", image.size, (54, 50, 52, 255))
        background.alpha_composite(image)
        preview = background.convert("RGB")
        preview.thumbnail((cell_w - 12, cell_h - 38))
        x = (index % columns) * cell_w + (cell_w - preview.width) // 2
        y = (index // columns) * cell_h + 28 + (cell_h - 32 - preview.height) // 2
        canvas.paste(preview, (x, y))
        label = f"{index + 1}. {Path(item['path']).name}"
        draw.text(((index % columns) * cell_w + 5, (index // columns) * cell_h + 7), label, fill=(45, 35, 40), font=font)
        if item.get("warnings"):
            draw.text(((index % columns) * cell_w + 5, (index // columns) * cell_h + cell_h - 13), "DA REVISIONARE", fill=(170, 45, 45), font=font)
    path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(path)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--strict", action="store_true", help="fallisce sui ritagli visibili o sui file rotti")
    args = parser.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    text = BOUNDS.read_text(encoding="utf-8")
    imports, boxes, anchors, scales = parse_bounds(text)
    frames: list[dict[str, Any]] = []
    errors: list[str] = []
    warnings: list[str] = []

    for variable, imported in sorted(imports.items()):
        path = (SRC / imported).resolve()
        if not path.is_file():
            errors.append(f"File importato mancante: {variable} -> {imported}")
            continue
        if variable not in boxes:
            continue
        try:
            with Image.open(path) as opened:
                image = opened.convert("RGBA")
                size = opened.size
                mode = opened.mode
        except Exception as exc:  # file corrotto: il report deve arrivare comunque
            errors.append(f"WebP illeggibile: {imported}: {exc}")
            continue
        alpha = image.getchannel("A")
        any_box = bbox(alpha, 1)
        solid_box = bbox(alpha, 64)
        box = boxes[variable]
        x, y, w, h = box
        solid = solid_box is not None
        contains_solid = bool(solid_box and x <= solid_box[0] and y <= solid_box[1]
                              and x + w >= solid_box[0] + solid_box[2]
                              and y + h >= solid_box[1] + solid_box[3])
        contains_any = bool(any_box and x <= any_box[0] and y <= any_box[1]
                            and x + w >= any_box[0] + any_box[2]
                            and y + h >= any_box[1] + any_box[3])
        solid_overflow = [0, 0, 0, 0] if not solid_box else [
            max(0, x - solid_box[0]), max(0, y - solid_box[1]),
            max(0, solid_box[0] + solid_box[2] - (x + w)),
            max(0, solid_box[1] + solid_box[3] - (y + h)),
        ]
        # Un paio di pixel sono antialiasing; oltre 8 pixel sorgente il
        # ritaglio può realmente tagliare una zampa o una coda.
        clipped_solid = max(solid_overflow) > 8
        histogram = alpha.histogram()
        solid_pixels = sum(histogram[64:])
        empty = not solid or solid_pixels < 20 or not solid_box or solid_box[2] < 3 or solid_box[3] < 3
        if empty:
            errors.append(f"Immagine vuota o quasi vuota: {imported}")
        if clipped_solid:
            warnings.append(f"Ritaglio visibile: {imported}: scarto {solid_overflow} px oltre il riquadro")
        if solid_box and (solid_box[0] == 0 or solid_box[1] == 0
                          or solid_box[0] + solid_box[2] == size[0]
                          or solid_box[1] + solid_box[3] == size[1]):
            warnings.append(f"Bordo: {imported}: il soggetto tocca il bordo del WebP")
        anchor = anchors.get(variable)
        if anchor is not None and not (0 <= anchor <= w):
            warnings.append(f"Ancoraggio: {imported}: offset {anchor} fuori dal riquadro di {w}px")
        scale = scales.get(variable, 1)
        if scale <= 0:
            errors.append(f"Scala non valida: {imported}: {scale}")
        digest = hashlib.sha256(image.tobytes()).hexdigest()
        frame = {
            "variable": variable,
            "path": str(path.relative_to(ROOT)),
            "character": character_of(path),
            "clip": clip_of(path),
            "size": list(size),
            "mode": mode,
            "box": list(box),
            "alphaBBoxAny": list(any_box) if any_box else None,
            "alphaBBoxSolid": list(solid_box) if solid_box else None,
            "solidPixels": solid_pixels,
            "containsSolid": contains_solid,
            "containsAnyAlpha": contains_any,
            "solidOverflow": solid_overflow,
            "clippedSolid": clipped_solid,
            "footOffset": (y + h - (solid_box[1] + solid_box[3])) if solid_box else None,
            "anchorOffset": anchor,
            "scale": scale,
            "sha256": digest,
            "empty": empty,
        }
        frames.append(frame)

    additional_frames: list[dict[str, Any]] = []
    for relative in EXTRA_ASSETS:
        path = ROOT / relative
        if not path.is_file():
            errors.append(f"Asset aggiuntivo mancante: {relative}")
            continue
        try:
            with Image.open(path) as opened:
                image = opened.convert("RGBA")
                size = opened.size
                mode = opened.mode
        except Exception as exc:
            errors.append(f"WebP illeggibile: {relative}: {exc}")
            continue
        alpha = image.getchannel("A")
        any_box = bbox(alpha, 1)
        solid_box = bbox(alpha, 64)
        histogram = alpha.histogram()
        solid_pixels = sum(histogram[64:])
        empty = not solid_box or solid_pixels < 20
        if empty:
            errors.append(f"Immagine vuota o quasi vuota: {relative}")
        name = path.name
        pet = next((p for p in ("nina", "buddy", "cookie") if name.startswith(p + "-")), None)
        clip = "nascondino" if "/nascondino/" in relative else "tunnel" if "tunnel-" in name else "riporto"
        additional_frames.append({
            "path": relative,
            "character": pet or "oggetto/multiplo",
            "clip": clip,
            "size": list(size),
            "mode": mode,
            "alphaBBoxAny": list(any_box) if any_box else None,
            "alphaBBoxSolid": list(solid_box) if solid_box else None,
            "solidPixels": solid_pixels,
            "empty": empty,
            "sha256": hashlib.sha256(image.tobytes()).hexdigest(),
        })

    by_hash: dict[str, list[str]] = defaultdict(list)
    for frame in frames:
        by_hash[frame["sha256"]].append(frame["path"])
    duplicates = [paths for paths in by_hash.values() if len(paths) > 1]
    for paths in duplicates:
        warnings.append("Fotogrammi identici (possono essere intenzionali): " + ", ".join(paths))

    groups: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for frame in frames:
        groups[(frame["character"], frame["clip"])].append(frame)
    sheets: list[str] = []
    clip_checks: list[dict[str, Any]] = []
    for (character, clip), items in sorted(groups.items()):
        relative = Path("sheets") / f"{character}-{clip}.png"
        sheet(items, out / relative)
        sheets.append(str(relative))
        feet = [item["footOffset"] for item in items if item["footOffset"] is not None]
        heights = [item["alphaBBoxSolid"][3] for item in items if item["alphaBBoxSolid"]]
        clip_checks.append({
            "character": character,
            "clip": clip,
            "frames": len(items),
            "footOffsetRange": (max(feet) - min(feet)) if feet else None,
            "solidHeightRange": (max(heights) - min(heights)) if heights else None,
            "footLineReview": bool(feet and max(feet) - min(feet) > 12),
        })

    report = {
        "source": str(BOUNDS.relative_to(ROOT)),
        "alphaThreshold": 64,
        "summary": {
            "imports": len(imports),
            "framesChecked": len(frames),
            "errors": len(errors),
            "warnings": len(warnings),
            "duplicateGroups": len(duplicates),
            "sheets": len(sheets),
            "additionalAssets": len(additional_frames),
        },
        "errors": errors,
        "warnings": warnings,
        "duplicates": duplicates,
        "sheets": sheets,
        "clipChecks": clip_checks,
        "frames": frames,
        "additionalAssets": additional_frames,
    }
    (out / "sprite-qa.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    lines = [
        "# QA sprite PET2", "",
        f"Controllati **{len(frames)}** fotogrammi con alpha soggetto ≥ 64. "
        f"Errori: **{len(errors)}**; warning da revisione: **{len(warnings)}**.", "",
        "I pixel con alpha 1–63 sono registrati separatamente: spesso sono residui di chroma-key, non parti del peluche. "
        "I fogli di contatto sono in `sheets/`; il dettaglio è in `sprite-qa.json`.", "",
        f"## Asset Nascondino e Riporto aggiuntivi: {len(additional_frames)}", "",
        "Nove immagini complete (tre per pet), base e front layer del tunnel fotografico e quattro asset di Riporto (stella e tre peluche) sono controllati senza assegnare loro riquadri delle pose.", "",
        "| Asset | Dimensioni | Alpha bbox |", "|---|---|---|",
    ]
    lines += [f"| `{item['path']}` | {item['size'][0]}×{item['size'][1]} | {item['alphaBBoxSolid'] or 'nessuno'} |" for item in additional_frames]
    lines += ["", "## Errori", "",
    ]
    lines += [f"- {item}" for item in errors] or ["- Nessuno.", ""]
    lines += ["", "## Warning da revisione visiva", ""]
    lines += [f"- {item}" for item in warnings] or ["- Nessuno.", ""]
    lines += ["", "## Linea dei piedi dentro le clip", "",
              "`footOffset` è la distanza fra il bordo inferiore dei pixel visibili e l’ancoraggio del riquadro; zero è ideale.", "",
              "| Personaggio / clip | Fotogrammi | Escursione piedi | Escursione altezza | Da rivedere |",
              "|---|---:|---:|---:|---|"]
    for check in clip_checks:
        if check["frames"] > 1:
            lines.append(f"| {check['character']} / {check['clip']} | {check['frames']} | {check['footOffsetRange']} px | {check['solidHeightRange']} px | {'sì' if check['footLineReview'] else 'no'} |")
    lines += ["", "## Fogli di contatto", ""]
    lines += [f"- [`{name}`]({name})" for name in sheets]
    (out / "sprite-qa.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(json.dumps(report["summary"], ensure_ascii=False))
    print(f"Report: {out / 'sprite-qa.md'}")
    if errors or (args.strict and any(frame["clippedSolid"] for frame in frames)):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
