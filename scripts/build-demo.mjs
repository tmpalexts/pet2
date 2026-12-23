#!/usr/bin/env node
// Demo online senza server: scrive in `docs/` le pagine che GitHub Pages pubblica così come sono.
// Uso: `npm run build:demo`. Gli altri file di `docs/` non vengono toccati.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs");
process.env.NINA_PROJECT_ROOT = root;
fs.rmSync(path.join(out, "assets"), { recursive: true, force: true });
for (const page of ["index.html", "pose.html"]) fs.rmSync(path.join(out, page), { force: true });
await build({ configFile: path.join(root, "vite.config.ts"), mode: "demo" });
fs.writeFileSync(path.join(out, ".nojekyll"), ""); /* niente elaborazione Jekyll */
