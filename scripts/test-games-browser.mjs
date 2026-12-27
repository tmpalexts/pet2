#!/usr/bin/env node
/* Smoke visivo automatico dei nove giochi per ciascun peluche. Richiede Playwright e demo avviata. */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const common = ["pallina", "agguato", "scatola", "corda", "farfalla", "nascondino", "riporto", "acqua"];
const jobs = ["nina", "buddy", "cookie"].flatMap((pet) => [...common, pet === "buddy" ? "rosicchia" : "capricciosa"].map((game) => ({ pet, game })));
const browser = await chromium.launch({ headless: true });
const failures = [];
async function run({ pet, game }) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(process.env.PET2_DEMO_URL || "http://127.0.0.1:5174/", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.getByTestId(`gate-species-${pet}`).click();
    await page.locator('input[name="name"]').fill("Tester");
    await page.getByRole("button", { name: "Inizia a giocare!" }).click();
    await page.getByTestId("first-minute-skip").click();
    await page.getByRole("button", { name: /Gioca/i }).last().click();
    const item = page.getByTestId(`play-mode-${game}`);
    await item.waitFor();
    await item.click();
    if (game !== "pallina") await page.getByTestId("borrow-game").click();
    await page.getByTestId("game-guide").waitFor({ state: "visible" });
    await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="game-guide"] img, [data-testid="session-prop"] img')].every((img) => img.complete), null, { timeout: 30000 });
    const broken = await page.locator("img").evaluateAll((images) => images.filter((img) => img.complete && img.naturalWidth === 0 && getComputedStyle(img).display !== "none").map((img) => img.currentSrc));
    if (broken.length || errors.length) throw Error(JSON.stringify({ broken, errors }));
    console.log(`✓ ${pet} / ${game}: avvio e immagini`);
  } catch (error) { failures.push(`${pet}/${game}: ${error.message}`); }
  finally { await page.close(); }
}
try {
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(run));
  if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
} finally { await browser.close(); }
