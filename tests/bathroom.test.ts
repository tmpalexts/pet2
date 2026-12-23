/** La pipì (shared/bathroom.ts, `stepBrim`): quando scappa, al massimo una al giorno, dove, e salvataggio con la casa. */
import assert from "node:assert/strict";
import { allowAgain, bathroomSpot, canLeak } from "../shared/bathroom";
import { cleanMesses, createWorld, parseWorld, relieve } from "../shared/homeWorld";
import { RESISTE_S, stepAnger, stepBrim } from "../client/src/engine/anger";

/* per quanti secondi si può tenerlo su, partendo tranquillo: prima l'avviso, poi scappa, una volta sola */
type Held = Parameters<typeof stepAnger>[0] & Parameters<typeof stepBrim>[0];
const DT = 1 / 60;
const pet = (): Held => ({ anger: 0, angerGoal: 0, sulking: false, liftAngry: true, sleeping: false, mode: "held" });
{
  const s = pet(), seen: [string, number][] = [];
  for (let t = 0; t < 40; t += DT) { stepAnger(s, DT); const e = stepBrim(s, DT); if (e) seen.push([e, Math.round(t)]); }
  assert.deepEqual(seen, [["trabocca", 12], ["scappa", 12 + RESISTE_S]], "dieci secondi per riempire la barra, due per traboccare, quattro di resistenza");
  assert.equal(s.anger, 100, "la barra che si vede resta a 100");
}
{
  /* messo giù dopo l'avviso: fa in tempo, e quello che traboccava torna indietro */
  const s = pet(); let leaked = false;
  for (let t = 0; t < 30; t += DT) {
    if (t > 14) s.mode = "sit";
    stepAnger(s, DT); leaked ||= stepBrim(s, DT) === "scappa";
    if (t > 14 && t < 15.5) assert.ok(s.brim!.warned, "quando tocca terra sa ancora di aver avvisato: dice che ha fatto in tempo");
  }
  assert.ok(!leaked && s.brim!.over === 0 && !s.brim!.warned);
  /* e chi dorme o è arrabbiato per altro, senza essere tenuto su, non c'entra */
  for (const over of [{ sleeping: true }, { mode: "angry" as const }, { liftAngry: false }]) {
    const p = { ...pet(), anger: 100, ...over };
    for (let t = 0; t < 30; t += DT) assert.equal(stepBrim(p, DT), null);
  }
}

/* al massimo una al giorno: conta il giorno del calendario di chi gioca */
const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
let w = createWorld(at(23, 9));
assert.ok(canLeak(w, at(23, 9)) && canLeak(undefined, at(23, 9)));
w = relieve(w, 0.1, at(23, 10));
assert.ok(!canLeak(w, at(23, 10)) && !canLeak(w, at(23, 23)) && canLeak(w, at(24, 0)));
assert.deepEqual(w.messes.map((m) => [m.kind, m.x]), [["pipi", 0.1]]);
w = relieve(w, 0.7, at(24, 10));
assert.deepEqual(w.messes.map((m) => m.x), [0.7], "chi non pulisce ne trova una sola");
assert.equal(cleanMesses(w).messes.length, 0);

/* dove: l'angolo più vicino; se è occupato l'altro, poi il mezzo; se è tutto pieno, dove c'è più spazio */
const spot = (busy: number[], x: number) => bathroomSpot(busy, x, 400, 60, 100);
assert.equal(spot([], 80), 60);
assert.equal(spot([], 320), 340);
assert.equal(spot([70], 80), 340);
assert.equal(spot([330], 320), 60);
assert.equal(spot([40, 90, 310, 360], 80), 200);
assert.equal(spot([60, 200, 340], 80), 144);

/* salvata con la casa; dai salvataggi di prima spariscono la cacca e il vecchio bisogno, e la prima pipì può capitare */
const back = parseWorld(JSON.parse(JSON.stringify(w)), at(24, 11));
assert.ok(back.ultimaPipi === w.ultimaPipi && !canLeak(back, at(24, 11)));
const old = parseWorld({ objects: [], bisogno: 63, mangiato: true, ultimo: "pupu", messes: [{ id: 1, kind: "pipi", x: 0.2 }, { id: 2, kind: "pupu", x: 0.5 }] }, at(24, 11));
assert.deepEqual(old.messes.map((m) => m.id), [1]);
assert.ok(!("bisogno" in old) && !("ultimo" in old) && canLeak(old, at(24, 11)));

/* «Falla rifare»: si azzera solo il conto, la casa resta com'è, e può scappargli di nuovo nello stesso giorno */
{
  const now = at(24, 11), once = relieve(createWorld(now), 0.4, now), again = allowAgain(once);
  assert.ok(!canLeak(once, now) && canLeak(again, now));
  assert.deepEqual({ ...again, ultimaPipi: 0 }, { ...once, ultimaPipi: 0 });
  assert.equal(allowAgain(again), again, "senza niente da azzerare non cambia nulla");
  assert.ok(!canLeak(relieve(again, 0.6, now), now), "e il conto riparte");
}
/* e ogni volta avvisa prima, anche quando la volta prima gli è scappata */
{
  const s = { anger: 100, liftAngry: true, sleeping: false, mode: "held" } as Parameters<typeof stepBrim>[0];
  const up = () => { s.mode = "held"; s.anger = 100; const seen: string[] = []; for (let i = 0; i < 60 * (RESISTE_S + 6); i++) { const e = stepBrim(s, 1 / 60); if (e) seen.push(e); } return seen; };
  assert.deepEqual(up(), ["trabocca", "scappa"]);
  s.mode = "sit"; for (let i = 0; i < 60 * 4; i++) stepBrim(s, 1 / 60);
  assert.deepEqual(up(), ["trabocca", "scappa"], "la seconda volta avvisa di nuovo");
}
console.log("✓ Pipì OK: solo oltre il pieno della rabbia, con l'avviso prima, al massimo una al giorno");
