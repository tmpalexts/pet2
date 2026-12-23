#!/usr/bin/env node
/**
 * Esegue tutti i file `tests/*.test.ts` (unit puri, senza database né server live) con l'esbuild
 * già installato da Vite. Ogni file viene compilato ed eseguito in un processo Node separato
 * dentro una cartella temporanea di sistema (`os.tmpdir()` -> funziona su Linux/macOS e Windows),
 * che viene sempre cancellata nel `finally`.
 *
 * Opzionale: passare `--pattern <sottostringa>` o un singolo percorso file per filtrare.
 */
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = path.join(root, "tests");
const filter = process.argv[2] || "";

const files = readdirSync(testsDir)
  .filter((name) => name.endsWith(".test.ts") && (!filter || name.includes(filter)))
  .sort((a, b) => a.localeCompare(b));

if (files.length === 0) {
  console.error(`Nessun test *.test.ts trovato in ${testsDir} con filtro "${filter}".`);
  process.exit(1);
}

const work = mkdtempSync(path.join(tmpdir(), "nina-unit-"));
let exitCode = 0;
const esbuildBin = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "esbuild.cmd" : "esbuild");

try {
  for (const file of files) {
    const src = path.join(testsDir, file);
    const out = path.join(work, file.replace(/\.ts$/, ".mjs"));
    const b = spawnSync(
      esbuildBin,
      [src, "--bundle", "--platform=node", "--format=esm", "--log-level=warning", `--outfile=${out}`],
      { cwd: root, stdio: "inherit" },
    );
    if (b.status !== 0) { exitCode = b.status ?? 1; break; }
    const r = spawnSync(process.execPath, [out], { cwd: root, stdio: "inherit" });
    if (r.status !== 0) exitCode = r.status ?? 1;
    if (exitCode !== 0) break;
  }
} finally {
  try { rmSync(work, { recursive: true, force: true }); } catch { /* pulizia best-effort */ }
}

process.exit(exitCode);
