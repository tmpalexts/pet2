/** Inventario delle immagini complete di Nascondino: tre uscite per ciascun peluche, nove file in totale. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetDir = path.join(root, "client/src/assets/nascondino");
const expected = [
  "buddy-end.webp", "buddy-middle.webp", "buddy-start.webp",
  "cookie-end.webp", "cookie-middle.webp", "cookie-start.webp",
  "nina-end.webp", "nina-middle.webp", "nina-start.webp",
];
assert.deepEqual(readdirSync(assetDir).sort(), expected, "Nascondino deve contenere esattamente 3 immagini complete per pet e 9 in totale");

for (const file of expected) {
  const data = readFileSync(path.join(assetDir, file));
  assert.ok(data.length > 50000, `${file}: immagine completa del tunnel, non un ritaglio piccolo`);
  assert.equal(data.subarray(0, 4).toString("ascii"), "RIFF", `${file}: intestazione RIFF`);
  assert.equal(data.subarray(8, 12).toString("ascii"), "WEBP", `${file}: formato WebP`);
}

const objects = path.join(root, "client/src/assets/oggetti");
for (const file of ["tunnel-3-uscite.webp", "tunnel-3-uscite-fronte.webp", "stella-riporto.webp", "nina-riporto.webp", "buddy-riporto.webp", "cookie-riporto.webp"]) {
  assert.ok(existsSync(path.join(objects, file)) && readFileSync(path.join(objects, file)).length > 1000, `${file}: asset presente`);
}
for (const file of [
  "client/src/assets/frames2/nascondi-0.webp",
  "client/src/assets/buddy/nascondi-0.webp",
  "client/src/assets/coniglio/nascondi-0.webp",
  "client/src/assets/frames2/tunnel-peek.webp",
  "client/src/assets/buddy/tunnel-peek.webp",
  "client/src/assets/coniglio/tunnel-peek.webp",
  "client/src/assets/oggetti/tunnel-lato.webp",
  "client/src/assets/oggetti/tunnel-lato-fronte.webp",
]) assert.ok(!existsSync(path.join(root, file)), `${file}: vecchio asset rimosso`);

const imports = readFileSync(path.join(root, "client/src/features/play/tunnelPeek.ts"), "utf8");
assert.equal((imports.match(/assets\/nascondino\//g) ?? []).length, 9, "il client importa esattamente 9 immagini complete");
for (const pet of ["nina", "buddy", "cookie"]) for (const hole of ["start", "middle", "end"]) {
  assert.ok(imports.includes(`${pet}-${hole}.webp`), `${pet}-${hole}: immagine completa importata`);
}
for (const pet of ["nina", "buddy", "cookie"]) {
  assert.ok(existsSync(path.join(root, `sprite-src-nascondino/${pet}-nascondi.webp`)), `${pet}: sorgente della posa laterale presente`);
}
const generator = readFileSync(path.join(root, "scripts/prepara-nascondino.py"), "utf8");
assert.ok(generator.includes("def make_composites"), "il generatore produce le immagini complete");

console.log("✓ Asset Nascondino: 9 immagini complete, tunnel e Riporto separati OK");
