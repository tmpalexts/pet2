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
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/* Libreria e non `node_modules/.bin/esbuild`: su Windows quello è un file .cmd, che Node rifiuta di avviare (EINVAL). */
const esbuild = createRequire(import.meta.url)("esbuild");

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

try {
  for (const file of files) {
    const src = path.join(testsDir, file);
    const out = path.join(work, file.replace(/\.ts$/, ".mjs"));
    try {
      await esbuild.build({ entryPoints: [src], outfile: out, absWorkingDir: root, bundle: true, platform: "node", format: "esm", logLevel: "warning" });
    } catch {
      console.error(`✗ ${file}: compilazione fallita`); /* il motivo lo ha già scritto esbuild */
      exitCode = 1;
      break;
    }
    const r = spawnSync(process.execPath, [out], { cwd: root, stdio: "inherit" });
    if (r.status !== 0) {
      console.error(`✗ ${file}: ${r.error?.message ?? `uscito con codice ${r.status ?? r.signal}`}`);
      exitCode = r.status ?? 1;
      break;
    }
  }
} finally {
  try { rmSync(work, { recursive: true, force: true }); } catch { /* pulizia best-effort */ }
}

process.exit(exitCode);
