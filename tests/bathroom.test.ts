/** Bisogno di bagno (shared/bathroom.ts): tempi, che cosa lascia, dove, e salvataggio con la casa. */
import assert from "node:assert/strict";
import { BLADDER_TRIP_AT, bathroomSpot, bladderAfterMeal, nextMess, tickBladder } from "../shared/bathroom";
import { cleanMesses, createWorld, parseWorld, relieve } from "../shared/homeWorld";

/** Minuti da sveglio fra una volta e l'altra, con le pappe ai minuti indicati. */
function minutes(meals: number[]): number {
  let v = 0, ate = false;
  for (let s = 1; s < 3600; s++) {
    v = tickBladder(v, 1, true);
    if (meals.includes(s / 60)) { v = bladderAfterMeal(v, ate); ate = true; assert.ok(v < BLADDER_TRIP_AT, "mai appena finito di mangiare"); }
    if (v >= BLADDER_TRIP_AT) return s / 60;
  }
  return Infinity;
}
const empty = minutes([]), one = minutes([5]), many = minutes([2, 5, 8]);
assert.ok(empty >= 18 && empty <= 21, `a digiuno circa 20 minuti (${empty.toFixed(1)})`);
assert.ok(one >= 14 && one <= 17, `con una pappa circa 15 minuti (${one.toFixed(1)})`);
assert.ok(many >= 12 && many < one, `con tante pappe un po' prima, non di continuo (${many.toFixed(1)})`);
assert.equal(tickBladder(40, 8 * 3600, false), 40, "di notte non cresce: niente sorprese al risveglio");
assert.ok(bladderAfterMeal(84, false) >= 84, "la pappa non fa tornare indietro");

/* la prima volta arriva presto; pipì e cacca si alternano solo se ha mangiato */
let w = createWorld(0);
assert.ok((BLADDER_TRIP_AT - w.bisogno) / 4.25 < 12, "la prima volta entro 12 minuti");
const kinds: string[] = [];
for (let i = 0; i < 6; i++) {
  w = { ...w, bisogno: 90, mangiato: true };
  w = relieve(w, 0.1);
  kinds.push(w.messes.at(-1)!.kind);
  assert.equal(w.bisogno, 0);
}
assert.deepEqual(kinds, ["pipi", "pupu", "pipi", "pupu", "pipi", "pupu"]);
assert.equal(nextMess({ mangiato: false, ultimo: "pipi" }), "pipi", "a digiuno solo pipì");
assert.equal(w.messes.length, 3, "chi non pulisce non trova la stanza invasa");
assert.equal(cleanMesses(w).messes.length, 0);

/* dove: l'angolo più vicino; se è occupato l'altro, poi il mezzo; se è tutto pieno, dove c'è più spazio */
const spot = (busy: number[], x: number) => bathroomSpot(busy, x, 400, 60, 100);
assert.equal(spot([], 80), 60);
assert.equal(spot([], 320), 340);
assert.equal(spot([70], 80), 340);
assert.equal(spot([330], 320), 60);
assert.equal(spot([40, 90, 310, 360], 80), 200);
assert.equal(spot([60, 200, 340], 80), 144);

/* salvato con la casa; un salvataggio di prima parte dal valore iniziale */
const back = parseWorld(JSON.parse(JSON.stringify({ ...w, bisogno: 63, mangiato: true })), 0);
assert.ok(back.bisogno === 63 && back.mangiato && back.ultimo === "pupu");
const old = parseWorld({ objects: [], messes: [] }, 0);
assert.ok(old.bisogno === createWorld(0).bisogno && !old.mangiato && old.ultimo === null);
assert.equal(parseWorld({ bisogno: 900, ultimo: "boh" }, 0).bisogno, 100);

console.log(`✓ Bagno OK: ${empty.toFixed(0)} minuti a digiuno, ${one.toFixed(0)} con una pappa, salvato alla chiusura`);
