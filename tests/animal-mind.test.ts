// Test unitari puri della mente animale (v22): bisogni che evolvono anche a pagina chiusa,
// irritazione reale e non punitiva, fiducia appresa, abitudini dell'umano.
// Eseguito da `npm test` (runner esbuild -> os.tmpdir(), Node).

import {
  ANGER_AT,
  GRUMPY_AT,
  advanceMind,
  OVERFILL_MAX,
  applyMindEvent,
  applyVisit,
  attesaOra,
  createMind,
  mindMood,
  parseMind,
  rifiutaPresa,
  resetDayMind,
  sensitivity,
  serializeMind,
  type AnimalMind,
} from "../shared/animalMind";
import { COMFORT_FLOORS, advanceNeedsPure } from "../server/src/domain/needs";
import { readMind, writeMind } from "../client/src/engine/mind";
import type { SimState } from "../client/src/engine/types";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): void {
  if (cond) passed += 1;
  else { failed += 1; console.error("✗ " + message); }
}

const NOW = Date.UTC(2026, 11, 21, 18, 0, 0);
const HOUR = 60 * 60 * 1000;

/* ---------- 1. Bisogni che evolvono anche a pagina chiusa, senza punizione ---------- */
{
  // Il decadimento d'assenza deve essere percepibile in una giornata, ma non far soffrire.
  const away = advanceNeedsPure({ satiety: 70, happiness: 75, energy: 80 }, 8 * 60, { sleeping: false, mode: "away" });
  assert(away.satiety < 50 && away.satiety >= COMFORT_FLOORS.satiety, `8h via: sazietà scende in modo visibile (${away.satiety.toFixed(1)})`);
  assert(away.happiness < 60 && away.happiness >= COMFORT_FLOORS.happiness, `8h via: felicità scende in modo visibile (${away.happiness.toFixed(1)})`);
  assert(away.energy < 60 && away.energy >= COMFORT_FLOORS.energy, `8h via: energia scende in modo visibile (${away.energy.toFixed(1)})`);
  const longAway = advanceNeedsPure({ satiety: 70, happiness: 75, energy: 80 }, 72 * 60, { sleeping: false, mode: "away" });
  assert(longAway.satiety >= 20 && longAway.happiness >= 20 && longAway.energy >= 20, "tre giorni via: mai sotto 20 (nessuna sofferenza)");
  assert(Math.abs(longAway.satiety - COMFORT_FLOORS.satiety) < 0.01, "tre giorni via: la sazietà si ferma al pavimento di conforto");
}
{
  // La mente cresce con il tempo lontano: noia e nostalgia salgono, ma con soffitti morbidi.
  const m = createMind(NOW);
  m.noia = 20; m.coccole = 30;
  const gone = advanceMind(m, 120, { sleeping: false, present: false, hour: 18 });
  assert(gone.noia > 60 && gone.noia <= 80, `2h via: la noia cresce fino a 80 al massimo (${gone.noia.toFixed(1)})`);
  assert(gone.coccole > 60 && gone.coccole <= 85, `2h via: sente la mancanza, coccole fino a 85 (${gone.coccole.toFixed(1)})`);
  const gone2 = advanceMind(gone, 24 * 60, { sleeping: false, present: false, hour: 18 });
  assert(gone2.noia <= 80 && gone2.coccole <= 85, "un giorno in più via: i soffitti morbidi restano rispettati");
}
{
  // Mentre dorme la mente si calma e l'irritazione si scarica.
  const angry = { ...createMind(NOW), irritazione: 80 };
  const sleep = advanceMind(angry, 30, { sleeping: true, present: false });
  assert(sleep.irritazione < 20, `nanna di 30 minuti: l'irritazione si scarica (${sleep.irritazione.toFixed(1)})`);
  const calm = advanceMind(angry, 30, { sleeping: false, present: true });
  assert(calm.irritazione < GRUMPY_AT, `presenza calma: dopo mezz'ora non è più scontroso (${calm.irritazione.toFixed(1)})`);
  /* sbollisce in pochi minuti, non di colpo: furioso -> sotto la soglia della barra (49) fra 5 e 8 minuti, da sveglio o a pagina chiusa */
  for (const present of [true, false]) {
    const after = (min: number) => { let m: AnimalMind = { ...createMind(NOW), irritazione: 100 }; for (let i = 0; i < min * 60; i++) m = advanceMind(m, 1 / 60, { sleeping: false, present }); return m.irritazione; };
    assert(after(1) > 85, `dopo un minuto è ancora arrabbiato (${after(1).toFixed(1)})`);
    assert(after(5) > 49 && after(8) < 49, `gli passa in pochi minuti (${after(5).toFixed(1)}, ${after(8).toFixed(1)})`);
    const once = advanceMind({ ...createMind(NOW), irritazione: 100 }, 8, { sleeping: false, present }).irritazione;
    assert(Math.abs(once - after(8)) < 0.01, `un salto di 8 minuti o 480 passi da un secondo: stesso risultato (${once.toFixed(2)})`);
  }
  const mild = advanceMind({ ...createMind(NOW), irritazione: 30 }, 10, { sleeping: false, present: true });
  assert(Math.abs(mild.irritazione - 25) < 0.01, "sotto la soglia resta il passo lento");
  for (const start of [100, 60, 36, 20]) for (const min of [1, 5, 20]) {
    const awake = advanceMind({ ...createMind(NOW), irritazione: start }, min, { sleeping: false, present: true }).irritazione;
    assert(advanceMind({ ...createMind(NOW), irritazione: start }, min, { sleeping: true, present: false }).irritazione <= awake, `dormendo si calma almeno come da sveglio (${start}, ${min} min)`);
  }
}
{
  // Clamp e robustezza: nessun valore fuori scala anche con input assurdi.
  const weird = advanceMind({ ...createMind(NOW), noia: 999, irritazione: -50 }, Number.NaN, { sleeping: false, present: true });
  assert(weird.noia === 100 && weird.irritazione === 0, "input fuori scala: valori limitati a 0..100");
  const huge = advanceMind(createMind(NOW), 1e9, { sleeping: false, present: false });
  assert(Number.isFinite(huge.noia) && huge.noia <= 80, "avanzamento enorme: limitato e finito");
}

/* ---------- 2. Irritazione reale: si arrabbia se maltrattato, si calma se trattato bene ---------- */
{
  // Sollevamenti ripetuti: dopo qualche sgarbo si arrabbia; uno solo non basta.
  let m = createMind(NOW);
  m = applyMindEvent(m, "liftRepeat", NOW);
  assert(m.irritazione < GRUMPY_AT, `un solo sollevamento ripetuto non lo fa scontroso (${m.irritazione.toFixed(1)})`);
  for (let i = 0; i < 5; i++) m = applyMindEvent(m, "liftRepeat", NOW + i * 1000);
  assert(m.irritazione >= ANGER_AT, `sollevato in continuazione: si arrabbia davvero (${m.irritazione.toFixed(1)})`);
  assert(m.ultimaRabbiaMs > 0, "il momento della rabbia viene registrato");
  assert(rifiutaPresa(m, false), "arrabbiato e sveglio: rifiuta di essere preso in braccio");
  assert(!rifiutaPresa(m, true), "dormendo non rifiuta niente (la nanna non si interrompe da sola)");
}
{
  // Un sollevamento mentre è già irritato pesa di più, e la carezza lenta riporta la calma.
  let m: AnimalMind = { ...createMind(NOW), irritazione: 62 };
  const before = m.irritazione;
  m = applyMindEvent(m, "liftWhileAngry", NOW);
  assert(m.irritazione > before, "preso in braccio mentre è arrabbiato: l'ira cresce");
  const soothed = applyMindEvent(m, "gentle", NOW);
  assert(soothed.irritazione < m.irritazione - 14, `carezza gentile: si calma sensibilmente (${m.irritazione.toFixed(1)} -> ${soothed.irritazione.toFixed(1)})`);
  assert(soothed.coccole <= m.coccole, "la carezza soddisfa il desiderio di coccole");
}
{
  // Lo sfogo passa: dopo un episodio d'ira l'irritazione scende ma non sparisce d'un colpo.
  const end = applyMindEvent({ ...createMind(NOW), irritazione: 75 }, "angryEpisodeEnd", NOW);
  assert(end.irritazione === 60, "fine dell'episodio d'ira: tensione scaricata di 15 punti");
}
{
  // Mai sotto zero e mai sopra 100, anche con sequenze brutali.
  let m = createMind(NOW);
  for (let i = 0; i < 300; i++) {
    const evs = ["liftRepeat", "liftWhileAngry", "wakeAbrupt", "tapRepeat", "gentle", "feed", "play", "angryEpisodeEnd"] as const;
    m = applyMindEvent(m, evs[i % evs.length]!, NOW + i);
    m = advanceMind(m, 3, { sleeping: i % 7 === 0, present: i % 3 === 0, hour: i % 24 });
    for (const k of ["noia", "curiosita", "coccole", "irritazione", "fiducia"] as const) {
      assert(m[k] >= 0 && m[k] <= 100 && Number.isFinite(m[k]), `sequenza ${i}: ${k} dentro 0..100`);
    }
  }
}

/* ---------- 2b. Insistere oltre il massimo (overfill) ---------- */
{
  const base = { ...createMind(NOW), irritazione: 20, fiducia: 50 };
  const once = applyMindEvent(base, "overfill", NOW);
  assert(once.irritazione > base.irritazione + 10, `overfill: l'insistenza irrita (${base.irritazione} -> ${once.irritazione.toFixed(1)})`);
  assert(once.fiducia < base.fiducia, "overfill: la fiducia scende");
  let m = base;
  for (let i = 0; i < 10; i++) m = applyMindEvent(m, "overfill", NOW + i);
  assert(m.irritazione === OVERFILL_MAX && m.fiducia >= 0, `insistere all'infinito non lo rende furioso (${m.irritazione})`);
  assert(advanceMind(m, 3, { sleeping: false, present: true }).irritazione < 49, "e in tre minuti gli è passata");
  assert(applyMindEvent({ ...base, irritazione: 90 }, "overfill", NOW).irritazione === 90, "chi è già furioso non si calma perché insisti");
}

/* ---------- 2c. Dispetti e rimettere a posto ---------- */
{
  const base = { ...createMind(NOW), irritazione: 10, fiducia: 60 };
  const prank = applyMindEvent(base, "mischief", NOW);
  assert(prank.irritazione > base.irritazione && prank.irritazione < ANGER_AT, "dispetto: irrita ma non fa arrabbiare da solo");
  assert(prank.fiducia < base.fiducia, "dispetto: la fiducia scende");
  const fixed = applyMindEvent(prank, "repair", NOW);
  assert(fixed.irritazione < prank.irritazione && fixed.fiducia > prank.fiducia, "rimettere a posto: calma e fiducia risalgono");
}

/* ---------- 3. Fiducia appresa: chi è stato maltrattato si arrabbia prima ---------- */
{
  const lowTrust: AnimalMind = { ...createMind(NOW), fiducia: 5 };
  const highTrust: AnimalMind = { ...createMind(NOW), fiducia: 95 };
  assert(sensitivity(lowTrust) > sensitivity(highTrust), "fiducia bassa = più sensibile");
  const a = applyMindEvent(lowTrust, "wakeAbrupt", NOW).irritazione - lowTrust.irritazione;
  const b = applyMindEvent(highTrust, "wakeAbrupt", NOW).irritazione - highTrust.irritazione;
  assert(a > b, `stesso sgarbo pesa di più se la fiducia è bassa (${a.toFixed(2)} > ${b.toFixed(2)})`);
  const gentle = applyMindEvent({ ...createMind(NOW), fiducia: 40 }, "gentle", NOW);
  assert(gentle.fiducia > 40, "le cure gentili ricostruiscono fiducia");
  const rough = applyMindEvent({ ...createMind(NOW), fiducia: 60 }, "tapRepeat", NOW);
  assert(rough.fiducia < 60, "il maltrattamento erode fiducia");
}

/* ---------- 4. Abitudini: impara a che ora di solito passi ---------- */
{
  let m = createMind(NOW);
  for (let d = 0; d < 6; d++) m = applyVisit(m, NOW + d * 24 * HOUR, 19);
  m = applyVisit(m, NOW + 6 * 24 * HOUR, 8);
  assert(attesaOra(m, 19) === 1, "l'ora tipica (19) ha attesa massima");
  assert(attesaOra(m, 8) < attesaOra(m, 19) && attesaOra(m, 8) > 0, "un'ora occasionale ha attesa minore ma non zero");
  assert(attesaOra(m, 3) === 0, "un'ora mai frequentata non genera attesa");
  const cur = applyVisit({ ...createMind(NOW), ultimaVisitaMs: NOW - 3 * HOUR }, NOW, 19);
  assert(cur.coccole === createMind(NOW).coccole + 15, "dopo un'assenza lunga («ti aspettavo») le coccole salgono");
  const quick = applyVisit({ ...createMind(NOW), ultimaVisitaMs: NOW - 10 * 60 * 1000 }, NOW, 19);
  assert(quick.coccole === createMind(NOW).coccole, "un ritorno dopo poco non fa il drammatico");
}
{
  // Un passaggio a un'ora tipica nel tempo lontano fa crescere di più il desiderio di coccole.
  const trained = { ...createMind(NOW), abitudini: Array.from({ length: 24 }, (_, i) => (i === 19 ? 10 : 0)) };
  const atVisitHour = advanceMind(trained, 60, { sleeping: false, present: false, hour: 19 });
  const offHour = advanceMind(trained, 60, { sleeping: false, present: false, hour: 4 });
  assert(atVisitHour.coccole > offHour.coccole, "all'ora in cui di solito passi, aspetta di più");
}

/* ---------- 5. Umore leggibile e reset giornaliero ---------- */
{
  assert(mindMood({ irritazione: 70, coccole: 0, noia: 0 }, false) === "arrabbiata", "umore: irritazione alta = arrabbiata");
  assert(mindMood({ irritazione: 40, coccole: 0, noia: 0 }, false) === "scontrosa", "umore: irritazione media = scontrosa");
  assert(mindMood({ irritazione: 70, coccole: 0, noia: 0 }, true) === "dorme", "umore: dormendo prevale il sonno");
  assert(mindMood({ irritazione: 0, coccole: 80, noia: 0 }, false) === "coccole", "umore: voglia di coccole");
}
{
  const lived = { ...createMind(NOW), irritazione: 70, fiducia: 88, noia: 60, abitudini: Array.from({ length: 24 }, (_, i) => (i === 7 ? 4 : 0)) };
  const reset = resetDayMind(lived, NOW + HOUR);
  assert(reset.irritazione === 0 && reset.noia !== 60, "nuova giornata: irritazione e bisogni tornano al punto di partenza");
  assert(reset.fiducia === 88, "nuova giornata: la fiducia si conserva");
  assert(reset.abitudini[7] === 4, "nuova giornata: le abitudini si conservano");
  assert(reset.syncEpoch !== undefined && reset.syncEpoch > (lived.syncEpoch ?? 0), "nuova giornata: la generation invalida le sync precedenti");
}

/* ---------- 6. Persistenza tollerante ---------- */
{
  const m = advanceMind({ ...createMind(NOW), irritazione: 42, fiducia: 33 }, 5, { sleeping: false, present: true });
  const round = parseMind(serializeMind(m), NOW);
  assert(Math.abs(round.irritazione - m.irritazione) < 1e-9 && round.fiducia === m.fiducia, "salvataggio e rilettura conservano i valori");
  const garbage = parseMind("{non json", NOW);
  assert(garbage.noia === createMind(NOW).noia && garbage.abitudini.length === 24, "JSON corrotto: torna alla mente di partenza");
  assert(parseMind({ noia: 10 }, NOW).syncEpoch === undefined, "i salvataggi legacy restano senza generation inventata");
  const tampered = parseMind({ irritazione: "999", abitudini: [1, "x", -5] }, NOW);
  assert(tampered.irritazione === 0, "valore non numerico ignorato (torna al default)");
  assert(tampered.abitudini[0] === 1 && tampered.abitudini[1] === 0 && tampered.abitudini[2] === 0, "abitudini: valori non validi azzerati, mai negativi");
}

/* ---------- 7. Ponte con lo stato del motore (SimState) ---------- */
{
  const s = {
    needs: { noia: 10, curiosita: 20, coccole: 30 },
    annoyance: 44,
    mindMeta: { fiducia: 70, abitudini: new Array<number>(24).fill(0), ultimaVisitaMs: NOW, ultimaRabbiaMs: 0 },
  } as unknown as SimState;
  const m = readMind(s);
  assert(m.noia === 10 && m.irritazione === 44 && m.fiducia === 70, "lettura dal motore: campi allineati");
  writeMind(s, { ...m, irritazione: 12, noia: 55, syncEpoch: NOW });
  assert(s.annoyance === 12 && s.needs.noia === 55, "scrittura nel motore: irritazione e noia aggiornate");
  assert(readMind(s).syncEpoch === NOW, "la generation attraversa lettura e scrittura della mente");
  assert(readMind(s).abitudini !== s.mindMeta.abitudini, "le abitudini vengono copiate, non condivise per riferimento");
}

/* ---------- 8. Coerenza col decadimento d'assenza del server ---------- */
{
  const r = advanceNeedsPure({ satiety: 25, happiness: 40, energy: 30 }, 6 * 60, { sleeping: false, mode: "away" });
  assert(r.satiety >= COMFORT_FLOORS.satiety, "pavimento sazietà rispettato anche da valori bassi");
}

if (failed > 0) {
  console.error(`Test mente animale falliti: ${failed} (passati ${passed})`);
  process.exit(1);
}
console.log(`✓ Test mente animale OK: ${passed} asserzioni verdi (bisogni in assenza, irritazione, fiducia, abitudini, persistenza).`);
