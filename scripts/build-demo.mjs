#!/usr/bin/env node
// Costruisce separatamente; la demo pubblicata resta intatta se la build fallisce.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { publishDemoBuild } from "./lib/publish-demo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs");
const stage = fs.mkdtempSync(path.join(root, ".demo-build-"));
process.env.NINA_PROJECT_ROOT = root;
try {
  await build({ configFile: path.join(root, "vite.config.ts"), mode: "demo", build: { outDir: stage, emptyOutDir: true } });
  publishDemoBuild(stage, out);
} finally { fs.rmSync(stage, { recursive: true, force: true }); }
