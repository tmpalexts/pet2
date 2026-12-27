#!/usr/bin/env node
/* Primo incontro, diario e chat su schermi piccoli e desktop. Demo già avviata. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const page = await browser.newPage({ viewport, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.PET2_DEMO_URL || "http://127.0.0.1:5174/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("gate-species-nina").waitFor({ state: "visible" });
    await page.locator('input[name="name"]').fill("Tester");
    await page.getByRole("button", { name: "Inizia a giocare!" }).click();
    await page.getByTestId("first-minute-skip").click();
    await page.getByTestId("open-moments").click();
    await page.getByTestId("together-idea").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Chiudi ricordi e obiettivi" }).click();
    assert.equal(await page.getByTestId("play-picker").count(), 0, "la chiusura dal diario torna alla scena");
    await page.getByTestId("open-moments").click();
    await page.getByTestId("together-idea").getByRole("button", { name: "Fai una coccola" }).click();
    await page.waitForTimeout(900);
    await page.getByTestId("open-moments").click();
    await page.getByTestId("postcard-prime-coccole").waitFor({ state: "visible", timeout: 10000 });
    await page.getByRole("button", { name: "Chiudi ricordi e obiettivi" }).click();
    await page.getByRole("button", { name: /Chatta con/ }).click();
    await page.getByTestId("free-ai-banner").waitFor();
    assert.ok(await page.getByTestId("chat-starter-chip").count() > 0);
    assert.deepEqual(errors, []);
    console.log(`✓ Restyling ${viewport.width}×${viewport.height}: primo incontro, diario, azione, ricordo e chat`);
    await page.close();
  }
} finally { await browser.close(); }
