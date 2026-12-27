#!/usr/bin/env node
/* Smoke E2E opzionale: avviare prima la demo su PET2_DEMO_URL (default http://127.0.0.1:5174/).
 * Richiede Playwright e Chromium installati nell'ambiente: non modifica salvataggi reali. */
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const browser = await chromium.launch({ headless: true });
try {
  for (const missing of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (missing) await page.route(/piuma-[^/]+\.webp(?:\?.*)?$/, (route) => route.abort());
    await page.goto(process.env.PET2_DEMO_URL || "http://127.0.0.1:5174/", { waitUntil: "networkidle" });
    await page.locator('input[name="name"]').fill("Tester");
    await page.getByRole("button", { name: "Inizia a giocare!" }).click();
    await page.getByTestId("first-minute-skip").click();
    await page.getByRole("button", { name: /Gioca/i }).last().click();
    const menu = page.getByTestId("play-mode-agguato");
    const image = "feather-image";
    await menu.getByTestId(image).waitFor({ state: "visible" });
    await menu.click();
    await page.getByTestId("borrow-game").click();
    const guide = page.getByTestId("game-guide");
    await guide.getByTestId(image).first().waitFor({ state: "visible" });
    await page.getByTestId("session-prop").getByTestId(image).waitFor({ state: "visible" });
    for (const img of await page.getByTestId("feather-image").all()) {
      await img.evaluate((el) => el.decode());
      assert.ok(await img.evaluate((el) => el.complete && el.naturalWidth > 0));
      const src = await img.getAttribute("src");
      assert.ok(src?.startsWith("data:image/webp;base64,"), "la piuma originale deve essere incorporata");
      assert.deepEqual(Buffer.from(src.split(",")[1], "base64"), readFileSync("client/src/assets/oggetti/piuma.webp"), "nessun disegno alternativo");
    }
    assert.deepEqual(errors, []);
    console.log(`✓ Agguato menu, guida e scena: ${missing ? "originale incorporato, anche senza file di rete" : "originale incorporato"}`);
    await page.close();
  }
} finally { await browser.close(); }
