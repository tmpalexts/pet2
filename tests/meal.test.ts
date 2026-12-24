// Pappa in tre pose: la ciotola è il punto fermo, il peluche le si avvicina e niente esce dallo schermo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { askForMeal, BOWL_ONLY, DRINK_POSE, WATER_ONLY, MEAL_MS, MEAL_POSES, mealChew, mealPetX, mealScale, mealStep, placeMeal, type MealCharacter, type MealStep } from "../client/src/engine/meal";
import { computePetWidth } from "../client/src/engine/scale";

const PETS: MealCharacter[] = ["nina", "buddy", "cookie"];
const STEPS: MealStep[] = [0, 1, 2];
const NAMES = ["annusa", "mangia", "sazio"];

/* larghezza e altezza scritte nell'intestazione del file webp (VP8X, VP8 oppure VP8L) */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const v = b.readUInt32LE(21);
  return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)];
}

// 1) le misure del motore sono quelle dei file: se si rifanno i ritagli il test lo segnala
const dir = path.join(process.cwd(), "client/src/assets/pasto");
for (const ch of PETS) {
  for (const i of STEPS) {
    const p = MEAL_POSES[ch][i];
    assert.deepEqual(webpSize(path.join(dir, `${ch}-${NAMES[i]}.webp`)), [p.w, p.h], `misure di ${ch}-${NAMES[i]}`);
    assert(p.chewY < p.footY && p.footY <= p.h && p.bodyX <= p.bowlX && p.bowlX < p.w, `punti dentro l'immagine: ${ch} ${NAMES[i]}`);
  }
  assert.deepEqual(webpSize(path.join(dir, `ciotola-${ch}.webp`)), [BOWL_ONLY[ch].w, BOWL_ONLY[ch].h], `misure della ciotola di ${ch}`);
}

// 1b) bere: la posa è quella di «mangia», e la ciotola dell'acqua da sola sta esattamente dove sta nella posa
for (const ch of PETS) {
  const p = DRINK_POSE[ch], w = WATER_ONLY[ch];
  assert.deepEqual(webpSize(path.join(dir, `${ch}-beve.webp`)), [p.w, p.h], `misure di ${ch}-beve`);
  assert(w.k === p.k && w.bowlX < w.w && p.bowlX - w.bowlX + w.w <= p.w && p.footY + w.drop <= p.h, `ciotola dell'acqua dentro la posa: ${ch}`);
}

// 2) l'ordine è sempre annusa -> mangia -> soddisfatto, e tutte e tre si vedono
const seen: number[] = [];
for (let ms = 0; ms <= MEAL_MS; ms += 50) if (seen[seen.length - 1] !== mealStep(ms)) seen.push(mealStep(ms));
assert.deepEqual(seen, [0, 1, 2]);

// 3) su ogni schermo e da ogni punto della stanza nessuna posa esce dal bordo
for (const [W, H] of [[320, 700], [390, 844], [834, 1112], [1440, 900], [2560, 1440]] as const) {
  for (const scale of [0.7, 1, 1.35]) {
    const petW = computePetWidth(W, H, scale);
    for (const ch of PETS) {
      for (let x = 58; x <= W - 58; x += 17) {
        const { bowlX, dir: d } = placeMeal(ch, x, petW, W);
        for (const i of STEPS) {
          const p = MEAL_POSES[ch][i], k = mealScale(p, petW);
          const a = bowlX - d * p.bowlX * k, b = bowlX + d * (p.w - p.bowlX) * k;
          assert(Math.min(a, b) >= -0.5 && Math.max(a, b) <= W + 0.5, `${ch} ${NAMES[i]} dentro lo schermo ${W}px (x ${x}, taglia ${scale})`);
        }
        const xs = STEPS.map((i) => d * (bowlX - mealPetX(ch, i, bowlX, d, petW)));
        assert(xs[0]! > xs[1]! && xs[1]! > xs[2]! - 1e-9 && xs[2]! >= 0, `${ch}: a ogni passo più vicino alla ciotola`);
      }
    }
  }
}

// 4) se la ciotola è già lì perché l'ha chiesta, resta dov'è
for (const ch of PETS) {
  const petW = computePetWidth(390, 844, 1);
  assert.deepEqual(placeMeal(ch, 170, petW, 390, 230), { bowlX: 230, dir: 1 });
  assert.deepEqual(placeMeal(ch, 220, petW, 390, 160), { bowlX: 160, dir: -1 });
}

// 4b) la richiesta di pappa: ciotola dal lato opposto, lontana dai bordi; dando la pappa non salta nulla
for (const [W, H] of [[320, 700], [390, 844], [1440, 900]] as const) {
  const petW = computePetWidth(W, H, 1);
  for (const ch of PETS) for (const x of [70, W / 2 - 20, W / 2 + 20, W - 70]) {
    const ask = askForMeal(ch, x, petW, W);
    assert.equal(ask.bowlX > W / 2, x < W / 2, `${ch}: ciotola dall'altra parte (${W}px, x ${x})`);
    assert(ask.petX >= 52 && ask.petX <= W - 52, `${ch}: il posto dove si ferma è raggiungibile (${W}px)`);
    const meal = placeMeal(ch, ask.petX, petW, W, ask.bowlX);
    assert(Math.abs(meal.bowlX - ask.bowlX) < 0.01, `${ch}: la ciotola non si sposta quando mangia (${W}px)`);
  }
}

// 5) «riduci movimento»: le pose cambiano ma il corpo sta fermo
for (const i of STEPS) assert.equal(mealChew(i, 1.234, true), 1);
assert.notEqual(mealChew(1, 0.2, false), 1);

/* pavimento sporco: la ciotola non finisce sopra un pasticcio se c'è un posto pulito */
for (const [W, petW] of [[390, 86], [1440, 185]] as const) for (const ch of ["nina", "buddy", "cookie"] as const) {
  assert.deepEqual(askForMeal(ch, W * 0.7, petW, W, []), askForMeal(ch, W * 0.7, petW, W), `${ch}: pavimento pulito, posto di sempre`);
  const dirty = [W * 0.36];
  const at = askForMeal(ch, W * 0.7, petW, W, dirty);
  assert.ok(Math.abs(at.bowlX - dirty[0]!) >= petW * 0.75, `${ch} a ${W}: ciotola lontana dal pasticcio (${at.bowlX.toFixed(0)})`);
  assert.ok(Number.isFinite(askForMeal(ch, 100, petW, W, [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => k * W)).bowlX), `${ch}: tutto sporco, sceglie comunque`);
}
console.log("✓ Test pappa OK: tre pose in ordine, ciotola ferma, nessuna posa fuori schermo.");
