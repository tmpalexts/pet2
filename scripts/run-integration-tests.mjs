#!/usr/bin/env node
/**
 * Esegue i test di integrazione in `tests/integration/*.test.ts` su database SQLite reali ma
 * temporanei (creati sempre in `os.tmpdir()`, cancellati in `finally` con `maxRetries` per Windows).
 * Compatibile sia con Ubuntu/Linux/macOS sia con Windows (`path.join`, nessun path `/tmp` hardcoded,
 * `node_modules` collegato nella cartella temporanea tramite junction/symlink per risolvere `better-sqlite3`).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = path.join(root, "tests", "integration");
const filterArg = process.argv[2] || "";

const files = fs.readdirSync(testsDir)
  .filter((f) => f.endsWith(".test.ts") && (!filterArg || f.includes(filterArg)))
  .sort((a, b) => a.localeCompare(b));

if (files.length === 0) {
  console.error(`Nessun test di integrazione trovato in ${testsDir} (filtro "${filterArg}").`);
  process.exit(1);
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), "nina-integration-runner-"));
let exitCode = 0;

try {
  // Collegamento a `node_modules` del repo nella cartella temporanea: su Windows `junction` non richiede diritti admin!
  const linkPath = path.join(work, "node_modules");
  try {
    fs.symlinkSync(path.join(root, "node_modules"), linkPath, process.platform === "win32" ? "junction" : "dir");
  } catch {
    // Fallback (es. filesystem senza link): crea un package.json che redirige, altrimenti le importazioni di better-sqlite3 fallirebbero.
    fs.mkdirSync(linkPath, { recursive: true });
  }
  fs.writeFileSync(path.join(work, "package.json"), JSON.stringify({ type: "commonjs" }));

  for (const file of files) {
    const src = path.join(testsDir, file);
    const out = path.join(work, file.replace(/\.ts$/, ".cjs"));
    await esbuild.build({
      entryPoints: [src],
      outfile: out,
      bundle: true,
      platform: "node",
      format: "cjs",
      target: "node20",
      logLevel: "warning",
      // Modulo nativo C++: non bundlerizzarlo, verrà caricato via `node_modules` collegato sopra.
      external: ["better-sqlite3"],
    });

    const r = spawnSync(process.execPath, [out], {
      cwd: work,
      env: { ...process.env, NINA_TEST_REPO_ROOT: root },
      stdio: "inherit",
      timeout: 120_000,
    });
    if (r.status !== 0) {
      console.error(`✗ ${file}: ${r.error?.message ?? `uscito con codice ${r.status ?? r.signal}`}`);
      exitCode = r.status ?? 1;
      break;
    }
  }
} finally {
  try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* pulizia best-effort */ }
}

process.exit(exitCode);
