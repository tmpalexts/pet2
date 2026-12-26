import assert from "node:assert/strict";
import { ambientStyleAt, ambientStyleAtDate } from "../client/src/engine/ambientCycle";

const phaseAt = (hour: number) => ambientStyleAt(hour).phase;
assert.equal(phaseAt(5), "notte");
assert.equal(phaseAt(6), "mattina");
assert.equal(phaseAt(10.99), "mattina");
assert.equal(phaseAt(11), "giorno");
assert.equal(phaseAt(17.99), "giorno");
assert.equal(phaseAt(18), "sera");
assert.equal(phaseAt(21.99), "sera");
assert.equal(phaseAt(22), "notte");
assert.equal(phaseAt(Number.NaN), "giorno", "un orologio non valido usa il giorno neutro");

const day = ambientStyleAt(12);
const night = ambientStyleAt(23);
assert.notEqual(day.color, night.color, "il giorno e la notte hanno atmosfere diverse");
assert.ok(night.opacity > day.opacity, "la notte è più leggibile ma resta una tinta leggera");
for (const hour of [0, 6, 12, 18, 23, -1, 25]) {
  const style = ambientStyleAt(hour);
  assert.ok(style.opacity >= 0 && style.opacity <= 0.25, "nessuna tinta copre la scena");
  assert.ok(style.windowGlow.length > 0, "la finestra ha una variante luminosa");
}
assert.equal(ambientStyleAtDate(new Date(2026, 0, 1, 23, 30)).phase, "notte");
const firstStyle = ambientStyleAt(8);
firstStyle.opacity = 0;
assert.equal(ambientStyleAt(8).opacity, 0.08, "il risultato non condivide oggetti mutabili");

console.log("Ciclo ambientale OK: fasce, tinta e finestra");
