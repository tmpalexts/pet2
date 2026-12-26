#!/usr/bin/env python3
"""Genera client/src/assets/nina-sorgenti.zip (scaricato poi dal bottone
nelle Impostazioni con il nome tamagotchi-di-nina-buddy-cookie-sorgenti.zip).

Include i sorgenti completi della versione v22.0.1 di Nina, Buddy e Cookie
insieme a package.json e package-lock.json (cosi' basta `npm ci` per installare),
README-LOCALE.md, vite.config.ts, backend SQLite locale, motore offline e test,
escludendo sempre: node_modules, local-data (database e chiavi personali), build
(client/dist), .git, cache, file .env, ai-settings.json e il file zip stesso.
"""

from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "client" / "src" / "assets" / "nina-sorgenti.zip"

EXCLUDED_DIRS = {
    "node_modules",
    "local-data",
    ".git",
    "__pycache__",
    ".cache",
    ".vite",
    # Preview e audit generati: non sono sorgenti da distribuire.
    "qa",
}


def should_skip(path: Path) -> bool:
    resolved = path.resolve()
    if resolved == OUT.resolve():
        return True
    rel = path.relative_to(ROOT)
    if any(part in EXCLUDED_DIRS for part in rel.parts):
        return True
    if "dist" in rel.parts:
        return True
    # Cartella storica del vecchio shim locale dismessa (non piu' una dipendenza)
    if rel.parts[:2] == ("packages", "space-sdk"):
        return True
    # Demo online gia' compilata (npm run build:demo): si ricrea dai sorgenti
    if rel.parts[:2] == ("docs", "assets") or rel.as_posix() == "docs/index.html":
        return True
    # Contact sheet e screenshot QA non sono sorgenti da distribuire: restano
    # nel repository e nella demo, ma non appesantiscono l'archivio scaricabile.
    if rel.parts[:3] == ("docs", "graphics", "contact-sheets"):
        return True
    if rel.parts[:2] == ("docs", "audit") and path.suffix.lower() in {".png", ".jpg", ".jpeg"}:
        return True
    name = path.name
    if name == "ai-settings.json" or name.startswith(".env"):
        return True
    if name.endswith(".tsbuildinfo") or name.startswith(".tsbuildinfo"):
        return True
    if name.endswith((".sqlite", ".sqlite-wal", ".sqlite-shm")):
        return True
    if name == ".DS_Store":
        return True
    if name.endswith(".zip"):
        return True
    return False


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    files = sorted(p for p in ROOT.rglob("*") if p.is_file() and not should_skip(p))
    with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for file in files:
            zf.write(file, file.relative_to(ROOT).as_posix())
    size_mb = OUT.stat().st_size / (1024 * 1024)
    print(f"Creato {OUT} ({len(files)} file, {size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
