import assert from "node:assert/strict";
import { applyResult, EMPTY_RECORDS, gameRecordKey, parseRecords, recordStars } from "../client/src/features/play/gameRecords";
import { needsGuide, rememberGuide } from "../client/src/features/play/guide";
import { vibrateFeedback } from "../client/src/engine/vibration";
import { modesFor, startSession } from "../client/src/features/play/playSession";
import { endSession, enforceSessionMode } from "../client/src/engine/modes";
import type { Sim } from "../client/src/engine/types";

// Record separati per personaggio e difficoltà; i vecchi ID restano Normale.
let records = applyResult(EMPTY_RECORDS, "scatola", "vinta", 2, "nina", "normale");
records = applyResult(records, "scatola", "vinta", 3, "nina", "svelto");
records = applyResult(records, "scatola", "vinta", 1, "buddy", "normale");
assert.equal(recordStars(records, "nina", "normale", "scatola"), 2);
assert.equal(recordStars(records, "nina", "svelto", "scatola"), 3);
assert.equal(recordStars(records, "buddy", "normale", "scatola"), 1);
assert.equal(recordStars(records, "buddy", "svelto", "scatola"), 0);
assert.equal(gameRecordKey("nina", "tranquillo", "scatola"), "nina:tranquillo:scatola");
const legacy = parseRecords({ stelle: { scatola: 2 }, serie: 1, serieMax: 1 });
assert.equal(recordStars(legacy, "nina", "normale", "scatola"), 2);
assert.equal(recordStars(legacy, "nina", "svelto", "scatola"), 0);
const zeroRecords = parseRecords({ stelle: { scatola: 0, "nina:normale:scatola": 0, "nina:svelto:scatola": 0 } });
assert.equal(recordStars(zeroRecords, "nina", "normale", "scatola"), 0, "lo zero legacy non diventa un record");
assert.equal(recordStars(zeroRecords, "nina", "svelto", "scatola"), 0, "lo zero di Svelto resta isolato");
assert.deepEqual(zeroRecords.stelle, {}, "gli zeri corrotti non occupano le chiavi dei record");
const zeroWin = applyResult(EMPTY_RECORDS, "pallina", "vinta", 0, "nina", "svelto");
assert.equal(recordStars(zeroWin, "nina", "svelto", "pallina"), 0);
assert.equal(recordStars(parseRecords(JSON.parse(JSON.stringify(zeroWin))), "nina", "svelto", "pallina"), 0, "uno zero salvato non diventa un record positivo");
const migrated = applyResult(legacy, "scatola", "vinta", 1, "nina", "normale");
assert.equal(recordStars(migrated, "nina", "normale", "scatola"), 2, "la vittoria nuova non cancella il record legacy");
assert.equal(migrated.stelle.scatola, 2, "il vecchio dato resta leggibile");
const roundTrip = parseRecords(JSON.parse(JSON.stringify(records)));
assert.deepEqual(roundTrip, records);

// La guida si ricorda per contesto, ma i vecchi marcatori continuano a funzionare.
const values = new Map<string, string>();
const store = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v); } };
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", store, "nina", "normale"));
rememberGuide("agguato", "anna", store, "nina", "normale");
assert.ok(!needsGuide("agguato", EMPTY_RECORDS, "anna", store, "nina", "normale"));
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", store, "buddy", "normale"));
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", store, "nina", "svelto"));

// Vibrazione: opzionale, breve e mai bloccante.
const calls: Array<number | number[]> = [];
const vibrate = (pattern: number | number[]) => { calls.push(pattern); return true; };
assert.equal(vibrateFeedback(false, "point", vibrate), false);
assert.equal(calls.length, 0);
assert.equal(vibrateFeedback(true, "point", vibrate), true);
assert.equal(vibrateFeedback(true, "grab", vibrate), true);
assert.equal(vibrateFeedback(true, "cuddle", vibrate), true);
assert.deepEqual(calls, [[18], [12], [10, 35, 10]]);
assert.equal(vibrateFeedback(true, "point", () => { throw new Error("non supportato"); }), false);

// Avvio, uscita e interruzione del motore per ogni contesto della matrice.
let lifecycleChecks = 0;
for (const width of [320, 390, 1440]) {
  for (const difficulty of ["tranquillo", "normale", "svelto"] as const) {
    for (const character of ["nina", "buddy", "cookie"] as const) {
      for (const { id } of modesFor(character)) {
        const session = startSession(id, width, width * 0.4, false, difficulty);
        assert.equal(session.id, id);
        assert.equal(session.difficulty, difficulty);
        assert.notEqual(session.phase, "done");
        const exited = { session, mode: "session" } as unknown as Sim;
        endSession(exited);
        assert.equal(exited.session, null);
        assert.equal(exited.mode, "sit");
        const focusLost = { session, mode: "sit" } as unknown as Sim;
        enforceSessionMode(focusLost);
        assert.equal(focusLost.session, null);
        const stillPlaying = { session, mode: "session" } as unknown as Sim;
        enforceSessionMode(stillPlaying);
        assert.equal(stillPlaying.session, session);
        lifecycleChecks += 6;
      }
    }
  }
}
console.log(`✓ Lotto 3 giocabilità OK: record per contesto, guida, vibrazione opzionale e ${lifecycleChecks} controlli di ciclo di gioco.`);
