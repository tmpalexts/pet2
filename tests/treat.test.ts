// Il dolcetto che calma: rabbia a zero di colpo, nessun altro valore toccato, uno al minuto, posto e tempi.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CALMA_DOLCETTO_MS, dailyAnger, giveTreat, isAngry, isUpset, makePeace, stepAnger, treatWait } from "../client/src/engine/anger";
import { isOnPet, treatHidden, TREAT_BITES, TREAT_CHEW_MS, TREAT_FLOOR, TREAT_MOUTH, TREAT_MS, treatBites, treatRange, treatSpot } from "../client/src/engine/treat";
import { linesForCharacter } from "../client/src/engine/lines";
import { canTriggerRoomHotspot, decideRoomIntentProgress, makeRoomIntent } from "../client/src/features/room/roomLogic";
import { createWorld } from "../shared/homeWorld";
import { applyMindEvent, createMind } from "../shared/animalMind";

const DT = 1 / 60;
const furious = () => ({
  anger: 100, angerGoal: 100, sulking: true, liftAngry: true, sleeping: false, mode: "sit" as "sit" | "held" | "angry",
  annoyance: 90, satiety: 11, happiness: 22, energy: 33, traits: { arrabbiata: 35 } as never,
  emotionOverride: "arrabbiata" as "arrabbiata" | null, emotionUntil: 9_000, calmUntil: 0,
  mindMeta: { fiducia: 60, abitudini: [], ultimaVisitaMs: 0, ultimaRabbiaMs: 0, mondo: { ...createWorld(0), arrabbiatoBisogni: true } },
});

// 1. Da cento a zero in un istante; Pappa, Cuore, Energia, fiducia e oggetti di casa restano com'erano
{
  const s = furious(), before = structuredClone(s);
  assert.equal(giveTreat(s as never, 1_000), true);
  assert.equal(s.anger, 0, "di colpo, senza scendere di dieci in dieci");
  assert.ok(!isAngry(s) && !s.liftAngry && s.angerGoal === 0 && s.emotionOverride === null, "niente muso");
  for (const k of ["satiety", "happiness", "energy"] as const) assert.equal(s[k], before[k], `${k} non cambia`);
  assert.deepEqual({ ...s.mindMeta, mondo: null }, { ...before.mindMeta, mondo: null }, "fiducia e abitudini non cambiano");
  assert.deepEqual({ ...s.mindMeta.mondo, arrabbiatoBisogni: true }, before.mindMeta.mondo, "cure di oggi, stelle e oggetti non cambiano");
}

// 2. Uno al minuto; per quel minuto fame e malumore non la fanno risalire, un dispetto nuovo sì
{
  const s = furious(); giveTreat(s as never, 1_000);
  assert.equal(treatWait(s, 1_000), CALMA_DOLCETTO_MS);
  s.anger = 50;
  assert.equal(giveTreat(s as never, 30_000), false, "troppo presto per un altro");
  assert.equal(s.anger, 50, "rifiutato: non cambia niente");
  s.anger = 0; s.mindMeta.mondo.arrabbiatoBisogni = true;
  assert.equal(dailyAnger(s as never, 60_000), 0, "ha ancora fame e malumore, ma è calmo");
  for (let i = 0; i < 600; i++) stepAnger(s as never, DT, dailyAnger(s as never, 60_000));
  assert.equal(s.anger, 0);
  s.mode = "held"; s.liftAngry = true;
  for (let i = 0; i < 120; i++) stepAnger(s as never, DT, dailyAnger(s as never, 60_000));
  assert.ok(Math.abs(s.anger - 20) < 0.5, `sollevarlo lo fa arrabbiare anche dopo il dolcetto (${s.anger.toFixed(1)})`);
  assert.ok(dailyAnger(s as never, 61_001) >= 60, "passato il minuto il bisogno torna a farsi sentire");
  assert.equal(giveTreat(s as never, 61_000), true, "e se ne può dare un altro");
}

// 2 bis. Le coccole calmano sempre, anche a Cuore pieno: irritazione accumulata compresa, non la fame
{
  const s = furious(); s.mindMeta.mondo.arrabbiatoBisogni = false; s.emotionOverride = null;
  const tense = { ...s, anger: 0, angerGoal: 0, sulking: false, liftAngry: false };
  assert.ok(isUpset(tense as never, 1_000), "solo irritazione, barra ancora vuota: una coccola serve lo stesso");
  assert.ok(isUpset({ ...tense, annoyance: 0, anger: 3 } as never, 1_000), "la barra che scende conta ancora");
  assert.ok(!isUpset({ ...tense, annoyance: 0 } as never, 1_000), "sereno: a Cuore pieno può dire basta");
  assert.ok(!isUpset({ ...s, sleeping: true } as never, 1_000), "chi dorme non è arrabbiato");
  makePeace(s as never);
  s.annoyance = applyMindEvent(applyMindEvent({ ...createMind(0), irritazione: s.annoyance }, "angerPassed", 0), "gentle", 0).irritazione;
  for (let i = 0; i < 60 * 11; i++) stepAnger(s as never, DT, dailyAnger(s as never, 1_000));
  assert.ok(s.anger === 0 && !isUpset(s as never, 1_000), `da furioso a sereno in undici secondi (${s.anger})`);
}

// 3. Tre morsi in ordine, poi mastica, poi si lecca i baffi; il disegno del musetto è ben formato
{
  let last = 0;
  for (let ms = 0; ms <= TREAT_MS; ms += 10) { const b = treatBites(ms); assert.ok(b === last || b === last + 1, "un morso alla volta"); last = b; }
  assert.equal(last, 3);
  assert.ok(TREAT_BITES[2] < TREAT_CHEW_MS && TREAT_CHEW_MS < TREAT_MS);
  const names = { nina: "pesciolino", buddy: "ossetto", cookie: "carotina" } as const;
  for (const who of ["nina", "buddy", "cookie"] as const) {
    const { lip, x, y, len } = TREAT_MOUTH[who];
    assert.ok(lip.every(([px], i) => i === 0 || px > lip[i - 1]![0]), `${who}: il musetto va da sinistra a destra`);
    assert.ok(x > lip[0]![0] && x < lip[lip.length - 1]![0], `${who}: il biscotto sta sotto il musetto`);
    assert.ok(Math.abs(y - lip.find(([px]) => px >= x)![1]) < 14 && len > 100 && len < 200, `${who}: all'altezza della bocca`);
    for (const bite of ["", "-1", "-2"]) assert.ok(readFileSync(path.join(process.cwd(), "client/src/assets/oggetti", `biscotto-${names[who]}${bite}.webp`)).length > 800, `${who}: immagine${bite}`);
    const said = (["treatGo", "treat", "treatHungry", "treatSleepy", "treatCuddle", "treatHeld"] as const).flatMap((k) => linesForCharacter(who)[k]);
    assert.ok(said.length >= 8 && !said.some((t) => /colpa|deluso|delusa|cattiv|triste/i.test(t)), `${who}: parla senza far sentire in colpa`);
  }
}

// 4. Dove si posa: raggiungibile, dentro lo schermo, mai sotto il peluche, lontano da quello che c'è per terra
for (const [device, W, petW, bl, br] of [["telefono", 390, 86, 0, 0], ["telefono stretto", 320, 70, 0, 0], ["orizzontale basso", 844, 72, 60, 50], ["PC", 1440, 144, 0, 0]] as const) {
  const range = treatRange(W, petW, bl, br);
  for (let x = range.lo; x <= range.hi; x += 7) {
    const at = treatSpot(range, x, petW);
    assert.ok(at >= range.lo && at <= range.hi, `${device}: raggiungibile`);
    assert.ok(at - (petW * TREAT_FLOOR) / 2 >= 0 && at + (petW * TREAT_FLOOR) / 2 <= W, `${device}: tutto dentro lo schermo`);
    assert.ok(Math.abs(at - x) >= petW * 0.85, `${device}: non sotto il peluche (${x} → ${at.toFixed(0)})`);
    assert.ok(Math.abs(at - x) <= Math.max(petW * 2.7, W * 0.4), `${device}: a due passi`);
  }
  const mid = (range.lo + range.hi) / 2, first = treatSpot(range, mid, petW);
  const other = treatSpot(range, mid, petW, [first]);
  assert.ok(Math.abs(other - first) > petW * 0.8, `${device}: se lì c'è qualcosa ne sceglie un altro`);
}

// 5. Trascinato su di lui o toccato: chi mangia, dorme, gioca o è in braccio non viene interrotto; altrimenti ci arriva e lo mangia
{
  const pet = { x: 200, y: 700, w: 86, h: 100 };
  assert.ok(isOnPet({ x: 210, y: 640 }, pet) && isOnPet({ x: 265, y: 690 }, pet), "presa generosa");
  assert.ok(!isOnPet({ x: 320, y: 690 }, pet) && !isOnPet({ x: 200, y: 520 }, pet));
  const ok = { sleeping: false, inGame: false, mustGiveName: false, modalOpen: false, mode: "angry", onPet: false };
  assert.ok(canTriggerRoomHotspot(ok), "da arrabbiato viene a prenderselo");
  for (const mode of ["held", "air", "eat", "session", "treat"]) assert.ok(!canTriggerRoomHotspot({ ...ok, mode }), `non in ${mode}`);
  const go = makeRoomIntent("treat", 90, 390, 0);
  assert.equal(decideRoomIntentProgress(go, { x: 300, mode: "walk", sleeping: false }, 100).kind, "keep_walking");
  assert.equal(decideRoomIntentProgress(go, { x: 96, mode: "walk", sleeping: false }, 100).kind, "start_treat");
}
// Il peluche si siede sul biscotto: si sposta dove si vede, e da lì non si muove più
for (const [stageW, petW] of [[320, 66], [390, 80], [844, 66], [1280, 110], [1920, 130]] as const) {
  const range = treatRange(stageW, petW);
  for (let x = range.lo; x <= range.hi; x += 7) {
    assert.ok(treatHidden(x + petW * 0.3, x, petW) && !treatHidden(x + petW * 0.7, x, petW));
    const spot = treatSpot(range, x, petW);
    assert.ok(!treatHidden(spot, x, petW), `${stageW}: con il peluche a ${Math.round(x)} il biscotto resta sotto di lui`);
  }
}

console.log("✓ Test dolcetto OK: rabbia a zero di colpo, valori invariati, uno al minuto, posto, morsi e consegna.");
