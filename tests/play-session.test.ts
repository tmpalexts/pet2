// Test puri delle sessioni di gioco (v23): pallina in bocca, riporto, agguato, capricciosa, bagno.
// Eseguito da `npm test` (runner esbuild -> os.tmpdir(), Node).

import {
  PLAY_SESSION_MODES,
  startSession,
  stepSession,
  tickBladder,
  BLADDER_TRIP_AT,
  type SessionEvent,
  type SessionId,
  type SessionState,
} from "../client/src/features/play/playSession";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): void {
  if (cond) passed += 1;
  else { failed += 1; console.error("✗ " + message); }
}

const W = 390;
const DT = 1 / 30;

/* Il peluche insegue davvero il targetX alla velocità restituita dal passo. */
function run(id: SessionId, seconds: number, petX0 = W * 0.2) {
  let sess: SessionState = startSession(id, W, petX0);
  let petX = petX0;
  let dir = 1;
  const events: SessionEvent[] = [];
  const carryFrames: { petX: number; propX: number }[] = [];
  let clip = "";
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    const tick = stepSession(sess, DT, W, petX, dir);
    sess = tick.sess;
    events.push(...tick.events);
    clip = tick.clip;
    const d = tick.targetX - petX;
    const move = Math.sign(d) * Math.min(Math.abs(d), tick.speed * DT);
    petX += move;
    if (Math.abs(move) > 1e-6) dir = move > 0 ? 1 : -1;
    if (sess.carrying) carryFrames.push({ petX, propX: sess.prop.x });
    if (!Number.isFinite(petX) || !Number.isFinite(sess.prop.x)) throw new Error(`NaN in ${id} al passo ${i}`);
    if (sess.phase === "done") break;
  }
  return { sess, petX, events, carryFrames, clip };
}

/* 1. Catalogo: 9 modalità scelte + bagno automatico, con etichette e suggerimenti */
{
  assert(PLAY_SESSION_MODES.length === 9, `catalogo: 9 modalità (sono ${PLAY_SESSION_MODES.length})`);
  const ids = new Set(PLAY_SESSION_MODES.map((m) => m.id));
  for (const want of ["agguato", "pallina", "scatola", "corda", "farfalla", "percorsi", "riporto", "acqua", "capricciosa"]) {
    assert(ids.has(want as SessionId), `catalogo contiene ${want}`);
  }
  assert(PLAY_SESSION_MODES.every((m) => m.label.length > 0 && m.hint.length > 0), "catalogo: etichette e suggerimenti presenti");
}

/* 2. Pallina: la prende, la tiene in bocca e la porta via; la pallina segue il muso */
{
  const r = run("pallina", 12);
  assert(r.events.includes("grab"), "pallina: la prende");
  assert(r.events.includes("drop"), "pallina: la lascia cadere dopo averla tenuta");
  assert(r.sess.score >= 1, "pallina: almeno un punto");
  assert(r.carryFrames.length > 10, "pallina: la tiene in bocca per un po'");
  assert(r.carryFrames.every((f) => Math.abs(f.propX - f.petX) < 60), "pallina: in bocca resta vicino al muso");
}

/* 3. Riporto: la porta al centro (proprietario) */
{
  const r = run("riporto", 16);
  assert(r.events.includes("grab") && r.events.includes("drop"), "riporto: prende e riporta");
  const lastDrop = r.carryFrames[r.carryFrames.length - 1];
  assert(lastDrop && Math.abs(lastDrop.petX - W * 0.5) < 60, "riporto: lascia la pallina vicino al proprietario");
}

/* 4. Agguato: si apposta (stalk → crouch) e poi scatta */
{
  const r = run("agguato", 14);
  assert(r.events.includes("pounce"), "agguato: scatta");
  assert(r.sess.score >= 1, "agguato: almeno una preda presa");
}

/* 5. Capricciosa: fa cadere un oggetto, conta il danno, poi finisce */
{
  const r = run("capricciosa", 14);
  assert(r.events.includes("knock"), "capricciosa: fa cadere un oggetto");
  assert(r.sess.danni === 1 && r.sess.prop.fallen, "capricciosa: danno contato e oggetto a terra");
  assert(r.events.includes("done"), "capricciosa: la sessione si chiude");
}

/* 6. Bagno: cammina nell'angolo, fa la pausa e finisce */
{
  const r = run("bagno", 12, W * 0.5);
  assert(r.events.includes("bathroom"), "bagno: arriva e fa la pausa");
  assert(r.events.includes("done"), "bagno: finisce");
  assert(Math.abs(r.petX - (W * 0.06)) < 40 || Math.abs(r.petX - W * 0.94) < 40, "bagno: va in un angolo");
}

/* 7. Tutte le modalità: niente NaN, durata massima rispettata */
{
  for (const m of PLAY_SESSION_MODES) {
    const r = run(m.id, 120, W * 0.4);
    assert(r.sess.t <= 75 + 1, `${m.id}: non supera la durata massima (${r.sess.t.toFixed(1)}s)`);
  }
}

/* 8. Vescica: cresce da sveglio, ferma da addormentato, limitata a 100 */
{
  let v = 0;
  let minutesToTrip = -1;
  for (let i = 0; i < 4 * 60 * 60; i++) {
    v = tickBladder(v, 1, true);
    if (minutesToTrip < 0 && v >= BLADDER_TRIP_AT) minutesToTrip = i / 60;
  }
  assert(minutesToTrip > 60 && minutesToTrip < 100, `vescica: scatta il bagno dopo circa 1h15 da svegli (${minutesToTrip.toFixed(0)} min)`);
  assert(v <= 100, "vescica: resta ≤100");
  const asleep = tickBladder(10, 3600, false);
  assert(asleep === 10, "vescica: non cresce mentre dorme");
  assert(tickBladder(99.9, 3600, true) === 100, "vescica: tetto a 100");
}

if (failed > 0) {
  console.error(`Test sessioni di gioco falliti: ${failed} (passati ${passed})`);
  process.exit(1);
}
console.log(`✓ Test sessioni di gioco OK: ${passed} asserzioni verdi (9 modalità, pallina in bocca, riporto, capricciosa, bagno, vescica).`);
