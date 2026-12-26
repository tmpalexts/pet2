// Test puri del mondo della casa (v23): oggetti che cadono, sporco, rabbia da bisogni, crescita.
import {
  createWorld, parseWorld, bisogniArrabbiato, knockObject, repairObject, addMess, cleanMesses,
  tickAngerDamage, registerCare, dayNumber, growthStage, goalToday, careCard, carePrizeDue, carePrizeTaken, ANGER_ENTER_AT, ANGER_EXIT_AT,
} from "../shared/homeWorld";
import { parseMind, createMind, serializeMind, advanceMind, resetDayMind } from "../shared/animalMind";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): void {
  if (cond) passed += 1;
  else { failed += 1; console.error("✗ " + message); }
}
const NOW = Date.UTC(2026, 11, 21, 9, 0, 0);
const DAY = 24 * 3600 * 1000;

/* 1. Oggetti: ci sono sempre, cadono, si rimettono a posto uno alla volta */
{
  let w = createWorld(NOW);
  assert(w.objects.length === 2 && w.objects.every((o) => o.state === "up"), "oggetti: tazza e vaso in piedi all'inizio");
  w = knockObject(w, "tazza", "fallen");
  assert(w.objects.find((o) => o.id === "tazza")!.state === "fallen", "dispetto: la tazza cade");
  assert(w.objects.find((o) => o.id === "vaso")!.state === "up", "un oggetto che cade non tocca gli altri");
  const again = knockObject(w, "tazza", "broken");
  assert(again.objects.find((o) => o.id === "tazza")!.state === "fallen", "un oggetto già a terra non si rompe due volte");
  w = repairObject(w, "tazza");
  assert(w.objects.find((o) => o.id === "tazza")!.state === "up", "rimesso a posto: la tazza torna in piedi");
  const broken = knockObject(createWorld(NOW), "vaso", "broken");
  assert(broken.danniTotali === 1, "rottura: conta nei danni");
}

/* 2. Sporco: la pipì, pulisci tutto, tetto di sicurezza */
{
  let w = addMess(createWorld(NOW), 0.4);
  assert(w.messes.length === 1 && w.messes[0]!.kind === "pipi", "sporco: pipì registrata");
  for (let i = 0; i < 20; i++) w = addMess(w, 0.5);
  assert(w.messes.length === 1, "sporco: mai più di una, anche se nessuno pulisce");
  assert(cleanMesses(w).messes.length === 0, "pulisci: via tutto lo sporco");
}

/* 3. Rabbia da bisogni: entra sotto 20, resta finché non si recupera (esce sopra 25) */
{
  assert(bisogniArrabbiato(false, { satiety: 15, happiness: 80, energy: 80 }) === true, "sotto 20 si arrabbia");
  assert(bisogniArrabbiato(false, { satiety: 22, happiness: 80, energy: 80 }) === false, "sopra 20 non si arrabbia");
  assert(bisogniArrabbiato(true, { satiety: 22, happiness: 80, energy: 80 }) === true, "arrabbiato resta tale finché non recupera");
  assert(bisogniArrabbiato(true, { satiety: 26, happiness: 80, energy: 80 }) === false, "recuperato sopra 25: torna calmo");
  assert(ANGER_ENTER_AT === 20 && ANGER_EXIT_AT === 25, "soglie 20 e 25");
}

/* 4. Rabbia che fa danni: rompe oggetti in piedi, uno alla volta, ogni 20–30 s */
{
  let w = { ...createWorld(NOW), arrabbiatoBisogni: true };
  let knocks = 0;
  let t = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const r = tickAngerDamage(w, 1, () => 0.5);
    w = r.world; if (r.knocked) knocks += 1; t += 1;
  }
  assert(knocks === 2, `rabbia: in 30 minuti rompe entrambi gli oggetti e poi si ferma (${knocks})`);
  assert(w.objects.every((o) => o.state === "broken"), "rabbia: gli oggetti sono rotti");
  assert(w.danniTotali === 2, "rabbia: i danni sono contati");
  const calm = tickAngerDamage(createWorld(NOW), 1000, () => 0.5);
  assert(calm.knocked === null, "calmo: nessun danno");
}

/* 5. Crescita: giorni, stadi e cure di oggi */
{
  assert(dayNumber(NOW, NOW) === 1 && dayNumber(NOW + 3 * DAY + 5, NOW) === 4, "giorni: 1 il primo, poi uno per giorno");
  const night = new Date(2026, 5, 3, 23, 50).getTime();
  assert(dayNumber(night + 20 * 60_000, night) === 2 && dayNumber(night - 8 * 3600_000 + DAY, night - 8 * 3600_000 - 60_000) === 2, "il giorno cambia a mezzanotte, non all'ora in cui si è cominciato");
  assert(growthStage(1) === "Cucciolo" && growthStage(3) === "Giovane" && growthStage(10) === "Adulto", "stadi: cucciolo, giovane, adulto");
  let w = createWorld(NOW);
  w = registerCare(w, NOW); w = registerCare(w, NOW + 1000); w = registerCare(w, NOW + 2000);
  assert(goalToday(w).done === 3, "obiettivo: 3 cure oggi");
  w = registerCare(w, NOW + DAY + 1000);
  assert(w.cureOggi === 1 && w.giornoCorrente === 2, "giorno dopo: cure azzerate");
}

/* 6. Persistenza tollerante dentro la mente */
{
  let w = knockObject(createWorld(NOW), "vaso", "broken");
  w = addMess(w, 0.3);
  const m = { ...createMind(NOW), mondo: w };
  const round = parseMind(serializeMind(m), NOW);
  assert(round.mondo && round.mondo.objects.find((o) => o.id === "vaso")!.state === "broken", "salvataggio: il vaso rotto resta rotto");
  assert(round.mondo && round.mondo.messes.length === 1, "salvataggio: lo sporco resta");
  const junk = parseWorld({ objects: [{ id: "tazza", state: "boh" }, 7], messes: [{ id: "x" }, { id: 2, kind: "pipi", x: 9 }], cureOggi: -5 }, NOW);
  assert(junk.objects.every((o) => o.state === "up"), "dati corrotti: stato sconosciuto diventa in piedi");
  assert(junk.messes.length === 1 && junk.messes[0]!.x === 1, "dati corrotti: macchie non valide scartate, posizione limitata");
  assert(junk.cureOggi === 0, "dati corrotti: valori negativi azzerati");
  const invalidCounters = parseWorld({
    messes: [{ id: Number.NaN, kind: "pipi", x: 0.2 }, { id: 4.8, kind: "pipi", x: 0.4 }],
    nextMessId: 1.9,
    cureOggi: 2.9,
    giornoCorrente: 3.8,
    premioCure: 4.7,
    danniTotali: 5.6,
  }, NOW);
  assert(invalidCounters.messes[0]?.id === 4 && Number.isFinite(invalidCounters.messes[0]?.id), "ID della macchia: numeri non finiti scartati");
  assert(invalidCounters.nextMessId === 5 && invalidCounters.cureOggi === 2 && invalidCounters.giornoCorrente === 3, "contatori e nextMessId diventano interi e coerenti");
  assert(invalidCounters.premioCure === 4 && invalidCounters.danniTotali === 5, "premio e danni non conservano valori decimali");
  const nextMess = addMess(invalidCounters, 0.2);
  assert(nextMess.messes[0]?.id === 5 && nextMess.nextMessId === 6, "una nuova macchia non riusa un ID salvato");
}

/* 6 bis. La scheda: alla terza cura i punti sono dovuti, una volta sola; il giorno dopo si riparte da zero */
{
  let w = createWorld(NOW);
  for (let i = 0; i < 3; i++) w = registerCare(w, NOW + i);
  const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
  assert(!carePrizeDue(registerCare(createWorld(NOW), NOW), 1), "con una cura sola niente punti");
  assert(same(careCard(w, 1), { done: 3, goal: 3, paid: false }) && carePrizeDue(w, 1), "tre cure: i punti arrivano oggi stesso");
  const paid = parseWorld(JSON.parse(JSON.stringify(carePrizeTaken(w, 1))), NOW);
  assert(same(careCard(paid, 1), { done: 3, goal: 3, paid: true }) && !carePrizeDue(registerCare(paid, NOW + 9), 1), "presi una volta, per oggi basta: anche dopo un salvataggio");
  assert(same(careCard(paid, 2), { done: 0, goal: 3, paid: false }), "il giorno dopo si riparte da zero");
  assert(parseWorld({ ...w, premioCure: undefined, stelle: 4 }, NOW).premioCure === 0, "vecchi salvataggi con le stelline: si leggono lo stesso");
}

/* 7. Regressione: il tempo e il reset giornaliero non devono cancellare la casa */
{
  const w = knockObject(createWorld(NOW), "tazza", "fallen");
  const m = { ...createMind(NOW), mondo: w };
  const later = advanceMind(m, 90, { sleeping: false, present: false, hour: 10 });
  assert(later.mondo && later.mondo.objects.find((o) => o.id === "tazza")!.state === "fallen", "regressione: l'assenza conserva la casa");
  const reset = resetDayMind(later, NOW + DAY);
  assert(reset.mondo && reset.mondo.objects.find((o) => o.id === "tazza")!.state === "fallen", "regressione: il reset giornaliero conserva la casa");
}

if (failed > 0) {
  console.error(`Test mondo della casa falliti: ${failed} (passati ${passed})`);
  process.exit(1);
}
console.log(`✓ Test mondo della casa OK: ${passed} asserzioni verdi (oggetti, sporco, rabbia da bisogni, danni, crescita, persistenza).`);
