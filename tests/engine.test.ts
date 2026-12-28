// Test deterministici e invarianti del motore di scena puro (`client/src/engine/`) — Lotto 4C.
// Gira in Node senza browser, senza immagini `.webp`, senza DOM e senza database (< 100 ms).
import assert from "node:assert/strict";

import { updateScene } from "../client/src/engine/update";
import { decideNextBehavior } from "../client/src/engine/behavior";
import { createRng } from "../client/src/engine/random";
import { newRest } from "../client/src/engine/restPose";
import { createSimRuntime, type SimState, type SimInput, type FrameDef, type CharacterId } from "../client/src/engine/types";
import { SPECIES_SIM_META } from "../client/src/engine/meta";
import { BEATS, CARE_MS, startCare } from "../client/src/engine/sick";
import { startDrink } from "../client/src/engine/drink";
import { amuse, dashTo, runSpeed, startBored } from "../client/src/engine/boredom";
import { SAY, SAY_BUDDY, SAY_COOKIE } from "../client/src/engine/lines";
import { startSleepStatePure, startWakeStatePure, startWalkToPure } from "../client/src/engine/modes";
import { groundYFor } from "../client/src/engine/roomLayout";
import { displayedBodyMotion, MAX_BODY_STRETCH } from "../client/src/engine/bodyMotion";
import { createWorld, healthOf, homeObjectBlock, knockObject, withHealth, type ObjId } from "../shared/homeWorld";
import { healthy, PILL_REST_MS, takePill, visited } from "../shared/illness";
import { startSession, type SessionId } from "../client/src/features/play/playSession";
import { footY, levelOf, roomLevels, seaSeatX } from "../client/src/engine/roomLevels";
import { angerLevel, FASTIDIO_PRESA, giveTreat, isAngry, isLift, makePeace, MUSO_DA, PACE_SOTTO, provoke, RABBIA_AL_SECONDO, soothe, stepAnger } from "../client/src/engine/anger";
import { readMind } from "../client/src/engine/mind";
import { applyMindEvent } from "../shared/animalMind";
import { cuddledEnough, leaveAfterCuddles } from "../client/src/engine/temperActs";
import { BELLY_ASK_MS, BELLY_CARE_S, BELLY_HALF, BELLY_JOY_MS, bellyFrame, scratchBelly, startBelly } from "../client/src/engine/belly";
import { NEUTRAL_TRAITS, PATIENCE, TEMPER_ORDER, TEMPER_PRESETS, temperLines } from "../shared/temperament";
import { pointerTease } from "../client/src/engine/tease";

const fakeFrame: FrameDef = {
  src: "test-placeholder", w: 1, ar: 400 / 472, img: null, broken: false, retries: 0, nextRetry: 0,
};

function makeSim(character: CharacterId = "nina"): SimState {
  const w = 390;
  const h = 844;
  const gY = groundYFor(w, h, false);
  return {
    x: w / 2, y: gY, vx: 0, vy: 0, dir: 1, face: 1,
    mode: "sit", modeEnd: 3000, modeTime: 0, lastMode: "sit",
    nextThink: 1500, targetX: w / 2, speed: 0,
    finger: null, grabDX: 0, grabDY: 0, grabMoved: 0, grabStart: 0,
    samples: [], rotSmooth: 0,
    theta: 0, omega: 0, kickPhase: 0,
    anchor: { x: w / 2, y: gY - 160 }, anchorVel: { x: 0, y: 0 },
    prevAnchor: { x: w / 2, y: gY - 160 }, prevAnchorVel: { x: 0, y: 0 },
    landImpact: 0, airTarget: null, ball: null,
    bowlUntil: 0, bowlX: w * 0.75,
    lastCatchMsg: 0, lastTapCall: 0, rollStart: 0,
    sleeping: false, energy: 80, happiness: 75, satiety: 70, ready: true,
    name: "Amico", sizeScale: 1, sleepSince: 0,
    traits: { giocosa: 55, coccolona: 55, curiosa: 50, pigra: 40, dispettosa: 40, arrabbiata: 20 },
    character, emotionRing: false, ringStyle: "emotion", lastLocalActionAt: 0,
    emotion: "serena", emotionUntil: 0, emotionOverride: null,
    emotionSince: 0, emotionIntensity: 50, lastEmotionParticle: 0,
    rewards: { feed: 0, cuddle: 0, play: 0, tap: 0 },
    recentModes: [],
    game: null, brainInfo: { favorite: null, usualFeedHour: null, usualPlayHour: null, visits: 1, returns: 0, facts: [] },
    needs: { curiosita: 40, noia: 25, coccole: 30 },
    annoyance: 10, liftTimes: [], anger: 0, angerGoal: 0, sulking: false, liftAngry: false, liftFromY: 0, level: 0, hop: null, route: null, depth: 1,
    mindAcc: 0, lastAngryAt: 0,
    mindMeta: { fiducia: 60, abitudini: new Array<number>(24).fill(0), ultimaVisitaMs: 0, ultimaRabbiaMs: 0 },
    lastInteract: 0, lastCall: 0, noAutoSleepUntil: 0, hideSide: 1, zoomLegs: 0,
    thought: null,
    modeStartWall: 0, sleepOverrideUntil: 0, lastPointerAt: 0,
    rest: newRest(0),
    hover: null,
    clip: "idle", clipTime: 0, phase: 0,
    curDef: fakeFrame, lastGoodDef: null, prevDrawDef: null, fadeStart: 0, visBob: 0, visRot: 0,
    lastRenderedDef: null, lastRenderedPrev: null, lastRenderedCh: character,
    gameNextBinky: 0, gameJumpAt: 0, gameLastNudge: 0,
    smoothW: 100, smoothH: 120,
  };
}

function makeInputFactory(character: CharacterId, seed: number, reduced = false, petW = 126, withLevels = false) {
  const w = 390, h = 844;
  const levels = withLevels ? roomLevels(w, h, false, petW) : [];
  const gY = groundYFor(w, h, false);
  const rng = createRng(seed);
  const rt = createSimRuntime();
  return (now: number): SimInput => ({
    w, h,
    groundY: gY,
    ninaW: petW,
    levels,
    wide: false,
    hEst: 110,
    jumpFrameCount: 4,
    localHour: 10, // ore 10:00 fisse (deterministico!)
    weekday: 3,    // mercoledì fisso
    wallMs: now,   // nei test senza recupero coincide con il clock di simulazione
    reduced,
    soundEnabled: false,
    mustGiveName: false,
    chatOpen: false,
    settingsOpen: false,
    grab: { pending: false },
    toyDrag: { active: false },
    meta: SPECIES_SIM_META[character],
    rt,
    rng,
    pick: (arr) => rng.pickFrom(arr),
    events: [],
  });
}

// 1. Determinismo Mulberry32 stesso seed -> identica sequenza; seed diversi -> sequenza diversa
{
  const a = createRng(4242);
  const b = createRng(4242);
  const c = createRng(999);
  const seqA: number[] = [], seqB: number[] = [], seqC: number[] = [];
  for (let i = 0; i < 1000; i++) {
    seqA.push(a(0, 100));
    seqB.push(b(0, 100));
    seqC.push(c(0, 100));
  }
  assert.deepEqual(seqA, seqB, "stesso seed deve produrre la stessa identica sequenza di numeri casuali");
  assert.notDeepEqual(seqA, seqC, "seed diversi devono produrre sequenze diverse");
}

// 2. Determinismo di `updateScene` su 10.000 step per tutte e 3 le specie + invarianti ad ogni step!
for (const character of ["nina", "buddy", "cookie"] as const) {
  const runOnce = () => {
    const s = makeSim(character);
    const makeInput = makeInputFactory(character, 777);
    const trace: { x: number; y: number; mode: string; sleeping: boolean; emotion: string }[] = [];
    for (let step = 0; step < 10000; step++) {
      const now = 1000 + step * (1000 / 60); // 10.000 frame a 60 fps (~166 secondi simulati)
      // Comandi esterni deterministici e vari: mettono alla prova sleep, nanna, hold, walk, ball, giochi...
      if (step === 400) {
        startSleepStatePure(s, now, groundYFor(390, 844, false));
      }
      if (step === 1400) {
        startWakeStatePure(s, now);
      }
      if (step === 2200) {
        startWalkToPure(s, 60, 95);
      }
      if (step === 3300) {
        // Prendi in braccio il peluche (mano tenuta a coordinate fisse, targetX lontano altrove!)
        s.mode = "held";
        s.sleeping = false;
        s.anchor = { x: 90, y: 210 };
        s.prevAnchor = { ...s.anchor };
        s.theta = 0.1;
        s.omega = 0;
        s.targetX = 370; // lontano da anchor.x = 90!
      }
      if (step === 4500) {
        // Lascia andare il peluche: lo lanci in alto e deve ricadere rispettando groundY
        s.mode = "air";
        s.vy = -650;
        s.vx = 110;
        s.airTarget = { x: 300, y: groundYFor(390, 844, false) };
      }

      const input = makeInput(now);
      updateScene(s, 1 / 60, now, input);

      // Invariante bisogni 0..100
      for (const val of [s.satiety, s.happiness, s.energy, s.needs.curiosita, s.needs.noia, s.needs.coccole]) {
        assert.ok(Number.isFinite(val) && val >= 0 && val <= 100, `${character}: bisogno fuori 0..100 (${val}) allo step ${step}`);
      }
      assert.ok(Number.isFinite(s.annoyance) && s.annoyance >= 0 && s.annoyance <= 100, `annoyance fuori scala allo step ${step}`);

      // Priorità della nanna: se sleeping=true non può stare in eat/game/playtime
      if (s.sleeping) {
        assert.ok(!["eat", "game", "playtime"].includes(s.mode), `dormendo non può essere in modalità ${s.mode} allo step ${step}`);
      }

      // In `held` non deve camminare da solo verso targetX (deve restare appeso al perno `anchor.x`!)
      if (s.mode === "held" && step >= 3300 && step < 3400) {
        assert.ok(Math.abs(s.x - 90) < 70, `in held si è allontanato troppo dal perno x=90 (x=${s.x})`);
        assert.ok(Math.abs(s.x - s.targetX) > 30, `in held non deve camminare da solo verso targetX=${s.targetX}`);
      }

      // Rispetto delle regole fisiche su groundY: fuori da `held` non affonda sotto il pavimento
      if (s.mode !== "held") {
        assert.ok(s.y <= input.groundY + 0.5, `affonda sotto groundY (${input.groundY}): y=${s.y}, mode=${s.mode}, step=${step}`);
      }

      if (step % 50 === 0 || step === 9999) {
        trace.push({ x: s.x, y: s.y, mode: s.mode, sleeping: s.sleeping, emotion: s.emotion });
      }
    }
    return { trace, final: { x: s.x, y: s.y, mode: s.mode, sleeping: s.sleeping, emotion: s.emotion } };
  };

  const runA = runOnce();
  const runB = runOnce();
  assert.deepEqual(runA.final, runB.final, `${character}: dopo 10.000 step stesso seed deve dare lo stesso stato finale`);
  assert.deepEqual(runA.trace, runB.trace, `${character}: l'intera traccia temporale di 10.000 step deve essere identica`);
}

// 3. Sessioni di gioco: una sessione esiste solo in modalità «session» (niente giochi congelati, niente peluche invisibile)
const DT = 1 / 60;
function startSessionSim(id: SessionId, seed = 5) {
  const s = makeSim("nina");
  const makeInput = makeInputFactory("nina", seed);
  let now = 1000;
  const events: string[] = [];
  const step = () => {
    now += DT * 1000;
    const input = makeInput(now);
    updateScene(s, DT, now, input);
    for (const e of input.events) if (e.type === "session") events.push(e.event);
  };
  const stepUntil = (cond: () => boolean, seconds: number) => {
    for (let i = 0; i < seconds * 60 && !cond(); i++) step();
    return cond();
  };
  s.session = startSession(id, 390, s.x);
  s.mode = "session";
  return { s, step, stepUntil, events };
}

{
  // Tocco sul pavimento, presa, chat, cambio profilo, azione della chat: ognuno porta il peluche in un'altra modalità
  for (const mode of ["walk", "held", "meow", "sit", "headbutt", "purr"] as const) {
    const { s, step, stepUntil } = startSessionSim("scatola");
    assert.ok(stepUntil(() => s.session?.phase === "inside", 20), "scatola: il peluche deve entrare nella scatola");
    s.mode = mode;
    step();
    assert.equal(s.session, null, `scatola interrotta da ${mode}: la sessione deve chiudersi (altrimenti il peluche resta invisibile)`);
    assert.notEqual(s.mode, "session", `scatola interrotta da ${mode}: non deve restare in modalità gioco`);
  }
  // Pallina in bocca e poi nanna: la nanna vince e il gioco si chiude
  const { s, step, stepUntil } = startSessionSim("pallina");
  assert.ok(stepUntil(() => s.session?.carrying === true, 20), "pallina: deve prenderla in bocca");
  s.sleeping = true;
  step();
  assert.equal(s.session, null, "nanna durante la pallina: la sessione deve chiudersi");
  assert.ok(["sleep", "sleepRitual"].includes(s.mode), "nanna durante la pallina: deve dormire");
}

{
  // Un gioco che nessuno interrompe NON viene chiuso prima del tempo e finisce da solo
  const { s, stepUntil, events } = startSessionSim("nascondino");
  stepUntil(() => !s.session, 60);
  assert.ok(s.session && s.mode === "session", "nascondino: dopo 60 s il gioco è ancora in corso");
  assert.ok(stepUntil(() => !s.session, 30), "nascondino: finisce da solo entro il tempo massimo");
  assert.ok(events.includes("done"), "nascondino: la fine naturale emette «done»");
}

{
  // Pipì interrotta PRIMA di arrivare: gli scappa ancora e riparte. Interrotta DOPO: fatta, nessun secondo pasticcio.
  const before = startSessionSim("bagno");
  before.s.leak = true;
  before.step();
  before.s.mode = "walk";
  before.step();
  assert.ok(before.s.session?.id === "bagno" && before.s.mode === "session", "bagno interrotto in cammino: riparte");

  const after = startSessionSim("bagno");
  after.s.leak = true;
  assert.ok(after.stepUntil(() => after.s.session?.phase === "pose", 20), "bagno: deve arrivare nell'angolo");
  assert.ok(after.stepUntil(() => after.s.session?.phase === "away", 20), "bagno: ha fatto e si sposta");
  after.s.mode = "walk";
  after.s.targetX = 200; after.s.speed = 60;
  for (let i = 0; i < 60 * 20; i++) after.step();
  assert.ok(!after.s.session, "bagno già fatto: non riparte");
  assert.equal(after.events.filter((e) => e === "relief").length, 1, "bagno già fatto: un solo pasticcio");
}
for (const character of ["nina", "buddy", "cookie"] as const) {
  /* da sopra un mobile: scende, va sul tappetino, si accuccia di lato con il muso verso la stanza e poi si sposta */
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 5, false, 126, true);
  const levels = roomLevels(390, 844, false, 126);
  s.level = 2; s.x = (levelOf(levels, 2)!.min + levelOf(levels, 2)!.max) / 2; s.y = footY(levelOf(levels, 2)!, s.x);
  s.leak = true; s.mindMeta.mondo = createWorld(0);
  const seen: string[] = [], events: string[] = [];
  let now = 10_000, chat = true, faced = true;
  const go = (seconds: number, until: () => boolean = () => false) => {
    for (let i = 0; i < seconds * 60 && !until(); i++, now += DT * 1000) {
      const input = { ...makeInput(now), chatOpen: chat };
      updateScene(s, DT, now, input);
      for (const e of input.events) if (e.type === "session") events.push(e.event);
      if (s.simClip === "potty") { seen.push("potty"); faced &&= s.level === 0 && s.dir === (s.x < 195 ? 1 : -1); }
    }
  };
  go(20);
  assert.equal(events.length, 0, `${character}: con la chat aperta aspetta, non si vedrebbe`);
  chat = false;
  go(60, () => events.includes("done"));
  assert.deepEqual(events, ["hurry", "bathroom", "relief", "done"], `${character}: bagno completo`);
  assert.ok(seen.length > 3.5 * 60 && faced, `${character}: la posa si vede per qualche secondo, sul tappeto e verso la stanza`);
  assert.equal(s.leak, false);
  /* con tazza e vaso rovesciati negli angoli sceglie un posto libero, altrimenti non si vedrebbe */
  s.mindMeta.mondo = knockObject(knockObject(createWorld(0), "tazza", "fallen"), "vaso", "fallen");
  s.leak = true; s.level = 0; s.hop = null; s.route = null; s.mode = "sit"; s.y = groundYFor(390, 844, false); events.length = 0;
  let mat = 0;
  go(60, () => { if (s.session?.phase === "pose") mat = s.session.prop.x; return events.includes("done"); });
  assert.ok(events.includes("relief") && mat > 390 * 0.3 && mat < 390 * 0.7, `${character}: angoli occupati, tappetino in mezzo (${mat.toFixed(0)})`);
}
for (const character of ["nina", "buddy", "cookie"] as const) for (const [how, seconds, allowed, want] of [
  ["troppo a lungo", 17, true, true], ["messo giù dopo l'avviso", 13.5, true, false], ["già capitata oggi", 40, false, false],
] as const) {
  /* tenuto su per davvero, poi posato: scappa solo oltre il limite e solo se oggi non è già capitata */
  const s = makeSim(character), makeInput = makeInputFactory(character, 7, false, 126, true), events: string[] = [];
  const said: string[] = [], floor = groundYFor(390, 844, false);
  let now = 10_000;
  const go = (secs: number) => {
    for (let i = 0; i < secs * 60; i++, now += DT * 1000) {
      const input = { ...makeInput(now), leakAllowed: allowed };
      updateScene(s, DT, now, input);
      for (const e of input.events) { if (e.type === "session") events.push(e.event); else if (e.type === "say") said.push(e.text); }
    }
  };
  s.anchor = { x: 200, y: 300 }; s.prevAnchor = { ...s.anchor }; s.finger = { x: 200, y: 300, id: 1, down: true } as unknown as typeof s.finger;
  s.mode = "held"; s.liftAngry = true; s.heldFrom = 0; s.grabStart = now; s.grabMoved = 300;
  go(seconds);
  assert.equal(events.length, 0, `${character}, ${how}: finché è in mano aspetta`);
  s.finger = null; s.mode = "air"; s.vx = 0; s.vy = 0; s.y = floor - 60;
  go(25);
  assert.equal(events.includes("relief"), want, `${character}, ${how}: ${events.join(",")}`);
  assert.equal(said.some((t) => /pipì/.test(t)), allowed, `${character}, ${how}: avvisa solo se può capitare (${said.join(" | ")})`);
  if (want) assert.ok(s.anger < 100 && !s.sulking, `${character}: dopo il muso gli è passato`);
}
for (const [vy, anger, want] of [[1400, 100, true], [300, 100, false], [1400, 60, false]] as const) {
  /* lo spavento: un volo forte, ma solo a barra già piena */
  const s = makeSim("nina"), makeInput = makeInputFactory("nina", 9, false, 126, true), events: string[] = [];
  s.mode = "air"; s.liftAngry = true; s.anger = anger; s.sulking = true; s.vx = 0; s.vy = vy; s.y = groundYFor(390, 844, false) - 60;
  for (let i = 0, now = 10_000; i < 60 * 25; i++, now += DT * 1000) {
    const input = { ...makeInput(now), leakAllowed: true };
    updateScene(s, DT, now, input);
    for (const e of input.events) if (e.type === "session") events.push(e.event);
  }
  assert.equal(events.includes("relief"), want, `caduta a ${vy} con rabbia ${anger}: ${events.join(",")}`);
}
console.log("✓ Test sessioni nel motore OK: interruzioni, nanna, fine naturale, bagno (anche da un mobile) senza doppio pasticcio.");

// 4. Movimento del corpo: «riduci movimento» ferma ogni oscillazione, altrimenti il molleggio resta entro il limite
const BODY_MODES = [
  "sit", "walk", "eat", "groom", "sip", "knead", "purr", "headbutt", "stretch", "yawn", "meow", "roll", "crouch", "loaf", "tail",
  "watch", "hide", "bat", "land", "wake", "angry", "scared", "sad", "mischief", "askFood", "askCuddle", "sleep", "sleepRitual",
] as const;

/* Il sorso ha una clip propria ma conserva la stessa vita e il movimento di groom. */
for (const character of ["nina", "buddy", "cookie"] as const) {
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 991);
  s.mode = "sip"; s.lastMode = "sit"; s.modeEnd = 5000; s.nextThink = 60000;
  updateScene(s, 1 / 60, 1000, makeInput(1000));
  assert.equal(s.simClip, "sip", `${character}: la tazza non deve riattivare la clip groom`);
  s.modeEnd = 1000;
  updateScene(s, 1 / 60, 1001, makeInput(1001));
  assert.equal(s.mode, "sit", `${character}: il sorso deve terminare come groom`);
}

const EMOTIONS = ["arrabbiata", "amore", "felice", "triste", "spaventata", "annoiata", "affamata", "assonnata"] as const;

/* Esegue 3 s di una modalità e riporta i massimi scostamenti disegnati. */
function measureBody(character: CharacterId, reduced: boolean, prepare: (s: SimState, now: number) => void) {
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 11, reduced);
  const t0 = 1000;
  prepare(s, t0);
  const max = { bob: 0, rot: 0, stretch: 0, clips: new Set<string>() };
  for (let i = 0; i < 180; i++) {
    const now = t0 + i * DT * 1000;
    updateScene(s, DT, now, makeInput(now));
    max.bob = Math.max(max.bob, Math.abs(s.visBob));
    max.rot = Math.max(max.rot, Math.abs(s.visRot));
    max.stretch = Math.max(max.stretch, Math.abs((s.visScaleY ?? 1) - 1), Math.abs((s.visSquashX ?? 1) - 1));
    max.clips.add(String(s.simClip));
  }
  return max;
}

for (const character of ["nina", "buddy", "cookie"] as const) {
  const cases: [string, (s: SimState, now: number) => void][] = [
    ...BODY_MODES.map((mode): [string, (s: SimState, now: number) => void] => [mode, (s, now) => {
      s.mode = mode; s.modeEnd = now + 9000; s.nextThink = now + 60000; s.modeStartWall = now; s.targetX = 330; s.speed = 60;
      if (mode === "sleep" || mode === "sleepRitual") s.sleeping = true;
    }]),
    ...EMOTIONS.map((emotion): [string, (s: SimState, now: number) => void] => [`emozione ${emotion}`, (s, now) => {
      s.emotionOverride = emotion; s.emotionUntil = now + 9000; s.nextThink = now + 60000;
    }]),
  ];
  let moving = 0;
  for (const [label, prepare] of cases) {
    const still = measureBody(character, true, prepare);
    assert.ok(still.bob === 0 && still.rot === 0 && still.stretch === 0, `${character}, ${label}: con «riduci movimento» il corpo deve stare fermo (bob ${still.bob}, rot ${still.rot}, forma ${still.stretch})`);
    const full = measureBody(character, false, prepare);
    assert.ok(full.stretch <= MAX_BODY_STRETCH + 1e-9, `${character}, ${label}: molleggio oltre il limite (${full.stretch})`);
    if (full.bob > 0.2 || full.rot > 0.2) moving += 1;
    if (label === "walk") assert.ok(full.stretch < 1e-9, `${character}: camminando il corpo non deve gonfiarsi`);
    if (label === "sleep" || label === "land") assert.ok(full.stretch > 0.005, `${character}, ${label}: respiro o atterraggio devono vedersi`);
  }
  assert.ok(moving > 20, `${character}: senza «riduci movimento» le animazioni restano vive (${moving})`);
}

{
  // «riduci movimento» non blocca gli spostamenti: il peluche raggiunge comunque il punto toccato
  const s = makeSim("nina");
  const makeInput = makeInputFactory("nina", 11, true);
  startWalkToPure(s, 330, 95);
  s.nextThink = 1e9;
  for (let i = 0; i < 60 * 8; i++) { const now = 1000 + i * DT * 1000; updateScene(s, DT, now, makeInput(now)); }
  assert.ok(Math.abs(s.x - 330) < 45, `riduci movimento: la camminata arriva a destinazione (x=${s.x.toFixed(0)})`);
}

{
  // Giocattolo di Cookie: con «riduci movimento» non dondola da solo
  const swing = (reduced: boolean) => {
    const s = makeSim("cookie");
    const makeInput = makeInputFactory("cookie", 3, reduced);
    s.ball = { x: 200, y: groundYFor(390, 844, false), vx: 0, vy: 0, until: 1e9 };
    let max = 0;
    for (let i = 0; i < 120; i++) {
      const now = 1000 + i * DT * 1000;
      const input = makeInput(now);
      input.toyDrag.active = true;
      updateScene(s, DT, now, input);
      max = Math.max(max, Math.abs(s.ballAngle ?? 0));
    }
    return max;
  };
  assert.equal(swing(true), 0, "giocattolo di Cookie: fermo con «riduci movimento»");
  assert.ok(swing(false) > 5, "giocattolo di Cookie: dondola normalmente");
}

{
  const raw = { bob: 4, rot: 2, scaleY: 0.52, squashX: 1.2 };
  assert.deepEqual(displayedBodyMotion(raw, { reduced: false, held: true }), { bob: 4, rot: 2, scaleY: 1, squashX: 1 }, "in mano: forma originale");
}
console.log("✓ Test movimento del corpo OK: riduci movimento completo, molleggio entro il 3,5%, camminata invariata.");
console.log("✓ Test motore engine OK: Mulberry32 + 10.000 step deterministici × 3 specie + invarianti (bisogni, nanna, held, groundY) verdi.");

// 5. Dito o mouse che passa davanti: il peluche reagisce; se dorme, mangia o il puntatore è fermo no
{
  const pass = (setup: (s: SimState) => void, opts: { reduced?: boolean; height?: number; still?: boolean; pressed?: boolean } = {}) => {
    const s = makeSim("nina");
    const makeInput = makeInputFactory("nina", 5, opts.reduced);
    setup(s);
    let now = 5000;
    const modes = new Set<string>();
    const gY = groundYFor(390, 844, false);
    for (let i = 0; i < 40; i++) {
      now += DT * 1000;
      s.hover = { x: opts.still ? 230 : 60 + i * 8, y: gY - (opts.height ?? 60), t: now, pressed: opts.pressed };
      updateScene(s, DT, now, makeInput(now));
      modes.add(s.mode);
    }
    return modes;
  };
  const awake = (s: SimState) => { s.modeEnd = 99999; s.nextThink = 99999; };
  assert.ok(pass(awake).has("bat"), "passaggio basso: zampata");
  assert.ok(pass(awake, { height: 260 }).has("air"), "passaggio alto: salta per prenderlo");
  assert.ok(pass(awake, { height: 260, reduced: true }).has("bat") && !pass(awake, { height: 260, reduced: true }).has("air"), "riduci movimento: zampata al posto del salto");
  assert.ok(!pass(awake, { still: true }).has("bat"), "puntatore fermo: nessuna reazione");
  assert.ok(!pass((s) => { awake(s); s.sleeping = true; s.mode = "sleep"; }).has("bat"), "mentre dorme non si sveglia per un dito che passa");
  assert.ok(!pass((s) => { awake(s); s.mode = "eat"; s.bowlUntil = 99999; }).has("bat"), "la pappa non viene interrotta");
  const walking = (s: SimState) => { awake(s); s.mode = "walk"; s.targetX = 330; s.speed = 60; };
  assert.ok(pass(walking, { pressed: true }).has("bat"), "dito strisciato dal pavimento: conta anche se si era messo in cammino");
  assert.ok(!pass(walking).has("bat"), "mouse che passa mentre cammina: non lo ferma");
}

// 5b. Finito un gioco il dito è ancora lì che si muove: un attimo di tregua, poi torna a reagire
{
  const s = makeSim("nina");
  const makeInput = makeInputFactory("nina", 5);
  s.energy = 80;
  let now = 1000;
  let sweep = 0;
  const step = () => {
    now += DT * 1000;
    sweep += 1;
    const input = makeInput(now);
    s.hover = { x: s.x + Math.sin(sweep / 6) * 90, y: input.groundY - 60, t: now, pressed: false };
    updateScene(s, DT, now, input);
  };
  s.session = startSession("nascondino", 390, s.x);
  s.mode = "session";
  for (let i = 0; i < 30; i++) step();
  s.session = null; s.mode = "sit"; s.modeEnd = now + 99999; s.nextThink = now + 99999;
  const end = now;
  let reactedAt = 0;
  for (let i = 0; i < 60 * 6 && !reactedAt; i++) { step(); if (s.mode === "bat" || s.mode === "air") reactedAt = now - end; }
  assert.ok(reactedAt >= 2400, `dopo un gioco: tregua prima di reagire al dito (${Math.round(reactedAt)} ms)`);
}

// 6. Capricciosa nel motore: raggiunge gli oggetti veri della stanza e segnala quale ribalta; in piedi, li rispetta
{
  const s = makeSim("nina");
  const makeInput = makeInputFactory("nina", 5);
  s.mindMeta.mondo = createWorld(0);
  s.session = startSession("capricciosa", 390, s.x);
  s.mode = "session";
  const knocked: string[] = [];
  let now = 1000;
  for (let i = 0; i < 60 * 60 && s.session; i++) {
    now += DT * 1000;
    const input = { ...makeInput(now), blockLeftPx: homeObjectBlock(s.mindMeta.mondo, "vaso", 126), blockRightPx: homeObjectBlock(s.mindMeta.mondo, "tazza", 126) };
    updateScene(s, DT, now, input);
    for (const e of input.events) {
      if (e.type !== "session" || e.event !== "knock") continue;
      const id = e.sess.targetObj as ObjId;
      knocked.push(id);
      s.mindMeta.mondo = knockObject(s.mindMeta.mondo!, id, "fallen");
    }
  }
  assert.deepEqual([...knocked].sort(), ["tazza", "vaso"], "capricciosa: ribalta i due oggetti della stanza, una volta ciascuno");
  assert.ok(s.mindMeta.mondo!.objects.every((o) => o.state === "fallen"), "capricciosa: restano per terra finché non si rimettono in piedi");
  // rimessi in piedi mentre è lì accanto: si scosta con calma, senza scatti
  s.mindMeta.mondo = createWorld(0);
  s.x = 60; s.mode = "sit"; s.modeEnd = now + 9999; s.nextThink = now + 9999;
  for (let i = 0; i < 90; i++) {
    now += DT * 1000;
    const before = s.x;
    updateScene(s, DT, now, { ...makeInput(now), blockLeftPx: homeObjectBlock(s.mindMeta.mondo, "vaso", 126), blockRightPx: 0 });
    assert.ok(Math.abs(s.x - before) < 6, `oggetto rimesso in piedi: niente salti (${(s.x - before).toFixed(1)} px)`);
  }
  assert.ok(s.x > 100, "oggetto rimesso in piedi: il peluche gli lascia il posto");
}
console.log("✓ Test interazione OK: dito che passa davanti, capricciosa con tazza e vaso veri.");

// 6b. Buddy non ribalta e non rompe niente: rosicchia. Da solo, nel gioco e quando ha i bisogni bassi
{
  const live = (character: CharacterId, seconds: number, prepare: (s: SimState) => void, seed = 9) => {
    const s = makeSim(character);
    const makeInput = makeInputFactory(character, seed);
    s.mindMeta.mondo = createWorld(0);
    prepare(s);
    let now = 1000, chewing = 0;
    const events: string[] = [], items = new Set<string>();
    for (let i = 0; i < 60 * seconds; i++) {
      now += DT * 1000;
      prepare(s);
      const input = makeInput(now);
      updateScene(s, DT, now, input);
      if (s.simClip === "chew") { chewing += DT; items.add(s.session?.prop.kind ?? s.chewItem ?? "?"); }
      for (const e of input.events) if (e.type === "session") events.push(e.event);
    }
    return { s, chewing, events, items, broken: s.mindMeta.mondo!.objects.filter((o) => o.state !== "up").length };
  };
  const calm = (s: SimState) => { s.satiety = 80; s.happiness = 80; s.energy = 80; s.needs.coccole = 10; s.lastInteract = Infinity; s.traits.dispettosa = 50; };
  /* cinque pomeriggi diversi: in dieci minuti soli può anche non capitare */
  const alone = [1, 3, 4, 5, 12].map((seed) => live("buddy", 600, calm, seed));
  const chewed = alone.reduce((sum, r) => sum + r.chewing, 0);
  assert.ok(chewed > 12 && alone.every((r) => r.broken === 0), `Buddy tranquillo: ogni tanto rosicchia (${chewed.toFixed(0)} s in 50 minuti)`);
  assert.ok(alone.every((r) => r.chewing < 240), "Buddy tranquillo: non rosicchia sempre");
  for (const other of ["nina", "cookie"] as const) assert.equal(live(other, 200, calm).chewing, 0, `${other}: non rosicchia mai`);

  const low = (s: SimState) => { s.satiety = 60; s.happiness = 12; s.energy = 60; };
  const cross = live("buddy", 150, low);
  assert.ok(cross.broken === 0, "Buddy con i bisogni bassi: tazza e vaso restano interi");
  assert.ok(cross.chewing > 3 && cross.items.has("slipper"), `Buddy con i bisogni bassi: si sfoga sulla pantofola (${cross.chewing.toFixed(0)} s)`);
  assert.ok(live("nina", 150, low).broken > 0, "Nina con i bisogni bassi: come prima");

  let started = false;
  const game = live("buddy", 90, (s) => { calm(s); if (!started) { started = true; s.session = startSession("rosicchia", 390, s.x); s.mode = "session"; } });
  assert.ok(game.items.has("bone") && game.items.has("slipper") && game.events.includes("done"), "Rosicchia nel motore: osso e pantofola, poi si chiude");
  assert.ok(game.broken === 0 && !game.events.includes("knock"), "Rosicchia nel motore: la stanza resta in ordine");
}
console.log("✓ Test Buddy OK: rosicchia invece di ribaltare le cose.");

// 7. Rabbia graduale: sale di 10 punti al secondo mentre è per aria, scende di 10 al secondo a terra, senza mai saltare.
for (const character of ["nina", "buddy", "cookie"] as const) {
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 5);
  const gY = groundYFor(390, 844, false);
  s.annoyance = 30;
  const said: string[] = [];
  const minds: string[] = [];
  let now = 1000;
  let last = s.anger;
  const step = () => {
    now += DT * 1000;
    const input = makeInput(now);
    updateScene(s, DT, now, input);
    for (const e of input.events) {
      if (e.type === "say") said.push(e.text);
      if (e.type === "mind") { minds.push(e.kind); s.annoyance = applyMindEvent(readMind(s), e.kind, 0).irritazione; }
    }
    assert.ok(Math.abs(s.anger - last) <= RABBIA_AL_SECONDO * DT + 1e-6, `${character}: mai più di dieci punti al secondo (${last} → ${s.anger})`);
    last = s.anger;
  };
  const seconds = (n: number) => { for (let i = 0; i < Math.round(n / DT); i++) step(); };
  const lift = () => {
    s.mode = "held"; s.grabStart = now; s.liftFromY = gY - 60; s.finger = { x: 195, y: gY - 180, down: true };
    s.anchor = { x: 195, y: gY - 180 }; s.prevAnchor = { ...s.anchor };
    s.liftAngry = true;
  };
  assert.ok(isLift(120, 120), `${character}: 120 px in su sono un sollevamento`);
  lift();
  assert.equal(angerLevel(s), 0, `${character}: appena sollevato la barra è ancora vuota`);
  for (const sec of [1, 2, 3, 4]) {
    seconds(1);
    assert.equal(s.mode, "held", `${character}: mentre lo tieni su non diventa una coccola`);
    assert.ok(Math.abs(s.anger - sec * 10) <= 1, `${character}: dopo ${sec} s è a ${s.anger.toFixed(1)}, atteso ${sec * 10}`);
  }
  assert.equal(s.emotion, "arrabbiata", `${character}: ormai si vede che è arrabbiato`);
  seconds(8);
  assert.equal(angerLevel(s), 100, `${character}: arrivata in cima si ferma`);

  /* lo rimetto giù: scende con lo stesso passo */
  s.finger = null; s.mode = "air"; s.vx = 0; s.vy = 0;
  let landedAt = 0, passedAt = 0, sawAngryPose = false;
  for (let i = 0; i < 60 * 16 && !passedAt; i++) {
    const before = s.anger;
    step();
    if (!landedAt && s.mode === "land") landedAt = now;
    if (!landedAt) continue;
    assert.ok(s.anger <= before, `${character}: a terra la barra scende soltanto`);
    if (s.anger > 0) assert.equal(s.emotion, "arrabbiata", `${character}: finché la barra non è vuota resta arrabbiato`);
    else passedAt = now;
    if (s.simClip === "angry") sawAngryPose = true;
  }
  const lasted = passedAt - landedAt;
  assert.ok(lasted > 9800 && lasted < 10200, `${character}: da piena gli passa in dieci secondi (${Math.round(lasted)} ms)`);
  assert.ok(sawAngryPose, `${character}: si vede la posa arrabbiata`);
  assert.equal(minds.filter((k) => k === "angerPassed").length, 1, `${character}: «gli è passata» una volta sola`);
  assert.ok(said.length >= 1 && !said.some((t) => /colpa|deluso|delusa|cattiv/i.test(t)), `${character}: parla senza far sentire in colpa (${said.join(" / ")})`);
  seconds(1);
  assert.notEqual(s.emotion, "arrabbiata", `${character}: dopo non è più arrabbiato`);

  /* tenuto su due secondi: due secondi per sbollire */
  lift(); seconds(2);
  s.finger = null; s.mode = "sit"; s.y = gY; s.nextThink = now + 60000;
  seconds(1);
  assert.ok(Math.abs(s.anger - 10) <= 1.5, `${character}: un secondo a terra, dieci punti in meno (${s.anger.toFixed(1)})`);
  seconds(1.2);
  assert.equal(angerLevel(s), 0, `${character}: sollevato poco, passa presto`);
}
{
  const mk = () => ({ anger: 0, angerGoal: 0, sulking: false, liftAngry: false, sleeping: false, mode: "sit" as const });
  const run = (s: ReturnType<typeof mk>, sec: number, daily = 0) => { let passed = 0; for (let i = 0; i < sec * 60; i++) if (stepAnger(s, DT, daily)) passed++; return passed; };
  /* preso quando è di cattivo umore: sale fino a lì e poi torna giù da solo */
  const s = mk(); provoke(s);
  assert.equal(s.anger, 0, "un dispetto non fa saltare la barra");
  run(s, 2); assert.ok(Math.abs(s.anger - 20) < 0.5 && isAngry(s), "dopo due secondi è a 20 e tiene il muso");
  let top = 0, passed = 0;
  for (let i = 0; i < 60 * 8; i++) { if (stepAnger(s, DT)) passed++; top = Math.max(top, s.anger); }
  assert.ok(Math.abs(top - FASTIDIO_PRESA) < 0.5 && s.anger === 0 && passed === 1, `sale fino a ${top.toFixed(1)} e passa da sola`);
  /* carezze: sotto la soglia è pace subito, ma la barra scende con calma; sopra bisogna aspettare */
  const calm = { ...mk(), anger: PACE_SOTTO - 1, sulking: true };
  assert.equal(soothe(calm), true); assert.equal(isAngry(calm), false); assert.equal(calm.anger, PACE_SOTTO - 1, "fare pace non fa saltare la barra");
  run(calm, 1); assert.ok(Math.abs(calm.anger - (PACE_SOTTO - 11)) < 0.5);
  const cross = { ...mk(), anger: 90, sulking: true };
  assert.equal(soothe(cross), false); assert.equal(isAngry(cross), true, "troppo arrabbiato: prima deve sbollire");
  makePeace(cross); assert.ok(!isAngry(cross) && cross.anger === 90);
  /* motivo di fondo (bisogni trascurati): la barra sale fin lì, senza muso, e lì si ferma */
  const need = mk(); run(need, 10, 60);
  assert.ok(Math.abs(need.anger - 60) < 1e-6 && !need.sulking);
  assert.equal(run(need, 7), 0, "senza muso non dice «mi è passata»"); assert.equal(need.anger, 0);
  /* sotto la soglia del muso non succede niente di visibile */
  const brief = { ...mk(), mode: "held" as const, liftAngry: true };
  run(brief as never, (MUSO_DA - 2) / RABBIA_AL_SECONDO); assert.equal(brief.sulking, false, "sollevato per un attimo: non tiene il muso");
  /* chi dorme non si arrabbia */
  const asleep = { ...mk(), sleeping: true }; provoke(asleep); run(asleep, 1); assert.equal(asleep.anger, 0);
  assert.equal(isLift(10, 60), false, "una carezza di lato non è un sollevamento");
  assert.equal(isLift(-40, 90), false, "tirare verso il basso non è un sollevamento");
  assert.equal(isLift(5, 200), true, "portarlo in giro sì");
}
console.log("✓ Test rabbia OK: dieci punti al secondo in su e in giù, senza salti; carezze, bisogni e sonno.");

// 8. Regali del Legame nel motore: sale sulla seduta, resta lì per tutto il tempo, l'effetto arriva solo se lo usa fino in fondo
for (const [mode, id] of [["knead", "cushion"], ["nap", "rest"]] as const) {
  const makeInput = makeInputFactory("cookie", 5);
  const gY = groundYFor(390, 844, false);
  const start = () => { const s = makeSim("cookie"); s.x = 150; s.giftUse = { id, x: 140, seat: 20 }; s.mode = mode; s.modeEnd = 6000; s.nextThink = 20000; return s; };
  const s = start();
  let now = 1000, used = 0, zzz = 0;
  for (let i = 0; i < 60 * 9; i++) {
    now += DT * 1000;
    const input = makeInput(now);
    updateScene(s, DT, now, input);
    used += input.events.filter((e) => e.type === "gift" && e.id === id).length;
    zzz += input.events.filter((e) => e.type === "burst" && e.kind === "zzz").length;
    if (now > 2000 && now < 5900) assert.ok(s.mode === mode && Math.abs(s.x - 140) < 2 && Math.abs(gY - 20 - s.y) < 1.5, `${id}: seduto al suo posto (${s.x.toFixed(0)}, ${(gY - s.y).toFixed(1)})`);
  }
  assert.equal(used, 1, `${id}: usato una volta sola`);
  assert.equal(s.giftUse, null, `${id}: alla fine scende`);
  assert.ok(Math.abs(s.y - gY) < 1, `${id}: torna sul pavimento`);
  if (mode === "nap") assert.ok(zzz >= 2 && !s.sleeping, "riposino: si vede che dorme, ma la nanna vera non parte");
  /* interrotto a metà: nessun effetto */
  const cut = start(); now = 1000; used = 0;
  for (let i = 0; i < 60 * 9; i++) {
    now += DT * 1000;
    if (i === 60) { cut.mode = "sit"; cut.nextThink = now + 60000; }
    const input = makeInput(now);
    updateScene(cut, DT, now, input);
    used += input.events.filter((e) => e.type === "gift").length;
  }
  assert.equal(used, 0, `${id}: interrotto, non vale`);
}
console.log("✓ Test regali nel motore OK: cuscino e angolino, seduta, fine e interruzione.");

// 8b. Dolcetto nel motore: mangia da seduto e poi è contento; con la fame che resta la calma dura un minuto, non di più
for (const character of ["nina", "buddy", "cookie"] as const) {
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 5);
  s.satiety = 12;
  let now = 1000;
  const run = (sec: number, each?: () => void) => { for (let i = 0; i < Math.round(sec / DT); i++) { now += DT * 1000; updateScene(s, DT, now, makeInput(now)); each?.(); } };
  run(16);
  assert.ok(s.anger >= 59 && s.mindMeta.mondo?.arrabbiatoBisogni, `${character}: affamato, si arrabbia (${s.anger.toFixed(0)})`);
  const before = { satiety: s.satiety, happiness: s.happiness, energy: s.energy };
  assert.ok(giveTreat(s, now));
  s.mode = "treat"; s.modeTime = 0; s.modeEnd = now + 4300; s.emotionOverride = "serena"; s.emotionUntil = s.modeEnd; s.nextThink = now + 10300;
  const x = s.x;
  run(2.4, () => assert.ok(s.anger === 0 && s.simClip === "treat" && s.x === x, `${character}: mangia fermo e calmo`));
  run(1.6); assert.equal(s.emotion, "felice", `${character}: finito il biscotto è contento`);
  run(1); assert.equal(s.mode, "sit", `${character}: poi si siede`);
  run(53, () => assert.ok(s.anger === 0 && s.mode !== "angry" && s.emotion !== "arrabbiata", `${character}: calmo per un minuto (${s.anger}, ${s.mode}, ${s.emotion})`));
  assert.ok(s.satiety <= before.satiety && s.happiness <= before.happiness && s.energy <= before.energy + 0.5, `${character}: il dolcetto non riempie nessuna barra`);
  run(14); assert.ok(s.anger > 20, `${character}: la fame c'è ancora, dopo il minuto torna arrabbiato (${s.anger.toFixed(0)})`);
}
console.log("✓ Test dolcetto nel motore OK: morsi, contentezza, un minuto di calma e poi il bisogno torna.");

// 9. Stanza su tre piani: sale a gradini, scende con un salto solo, mangia sul tappeto, si posa sulla panca, guarda il mare
{
  const W = 390, H = 844, PW = 86;
  const gY = groundYFor(W, H, false);
  const levels = roomLevels(W, H, false, PW);
  assert.equal(levels.length, 2);
  for (const character of ["nina", "buddy", "cookie"] as const) for (const reduced of [false, true]) {
    const tag = `${character}${reduced ? " (riduci movimento)" : ""}`;
    const makeInput = makeInputFactory(character, 5, reduced, PW, true);
    const s = makeSim(character);
    let now = 1000, prev = { x: s.x, y: s.y };
    const seen: number[] = [];
    const step = () => {
      now += DT * 1000;
      const input = makeInput(now);
      input.ninaW = PW * (s.depth ?? 1);
      updateScene(s, DT, now, input);
      if (s.level !== seen[seen.length - 1]) seen.push(s.level ?? 0);
      assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && s.x >= 0 && s.x <= W, `${tag}: sempre in scena`);
      return input.events;
    };
    const go = (level: 0 | 1 | 2, x: number, sec = 12) => {
      s.mode = "walk"; s.speed = 104; s.targetX = s.x; s.nextThink = now + 1e6; s.route = { level, x };
      for (let i = 0; i < sec * 60 && (s.route || s.hop); i++) { step(); s.nextThink = now + 1e6; }
      assert.equal(s.level, level, `${tag}: arrivato al piano ${level}`);
    };
    seen.push(0);
    go(2, seaSeatX(levels, false)!);
    assert.deepEqual(seen, [0, 1, 2], `${tag}: sale un gradino alla volta (${seen})`);
    assert.ok(Math.abs(s.x - seaSeatX(levels, false)!) < 12, `${tag}: al suo posto davanti al mare (${s.x.toFixed(0)})`);
    for (let i = 0; i < 90; i++) step();
    assert.ok(Math.abs(s.y - footY(levelOf(levels, 2), s.x, gY)) < 1, `${tag}: con le zampe sulla panca`);
    assert.ok(Math.abs((s.depth ?? 1) - levels[1]!.depth) < 0.01, `${tag}: lassù è un po' più piccolo`);
    go(0, 120);
    assert.deepEqual(seen, [0, 1, 2, 0], `${tag}: scende con un salto solo`);
    assert.ok(Math.abs(s.y - gY) < 1, `${tag}: di nuovo sul tappeto`);

    /* sulla panca, arriva la pappa: scende e mangia sul tappeto per tutto il tempo */
    go(1, 100);
    s.mode = "eat"; s.modeTime = 0; s.modeEnd = now + 6000; s.bowlUntil = now + 6000; s.bowlX = 150; s.dir = 1;
    let eating = 0;
    for (let i = 0; i < 60 * 9; i++) { step(); if (s.mode === "eat" && !s.hop) { eating++; assert.ok(s.level === 0 && Math.abs(s.y - gY) < 1.5, `${tag}: mangia sul tappeto`); } }
    assert.ok(eating / 60 > 5.3, `${tag}: la pappa non si accorcia per il salto (${(eating / 60).toFixed(1)} s)`);

    /* scaduta l'emozione del primo morso continua a mangiare: è contento, non «affamato», anche se aveva fame */
    for (const satiety of [90, 30]) {
      s.mode = "eat"; s.modeTime = 0; s.modeEnd = now + 3000; s.bowlUntil = now + 3000; s.emotionOverride = null; s.satiety = satiety; s.anger = 0; s.annoyance = 0;
      for (let i = 0; i < 60; i++) { step(); assert.equal(s.emotion, "felice", `${tag}: mentre mangia, sazietà ${satiety}`); }
      s.mode = "sit"; s.modeEnd = now + 3000; s.satiety = satiety; step();
      assert.equal(s.emotion === "affamata", satiety === 30, `${tag}: finita la pappa conta la fame vera (${satiety}, ${s.emotion})`);
    }
    s.satiety = 80;

    /* lasciato sopra la panca ci si posa sopra; lasciato sopra il tappeto arriva a terra */
    for (const [x, from, want] of [[90, 60, 1], [Math.round((levels[1]!.min + levels[1]!.max) / 2), 60, 2]] as const) {
      const bench = levelOf(levels, want);
      s.mode = "held"; s.finger = { x, y: footY(bench, x, gY) - from, down: true }; s.anchor = { x, y: footY(bench, x, gY) - from }; s.prevAnchor = { ...s.anchor };
      s.x = x; s.y = footY(bench, x, gY) - from + 30; step();
      s.finger = null; s.mode = "air"; s.x = x; s.y = footY(bench, x, gY) - 20; s.vx = 0; s.vy = 0;
      for (let i = 0; i < 60 && (s.mode as string) !== "land"; i++) step();
      assert.equal(s.level, want, `${tag}: si posa sulla panca ${want}`);
    }
    /* con le zampe appena sotto il bordo sale sulla panca; molto più in basso cade sul tappeto */
    for (const [below, want] of [[PW * 0.2, 1], [PW * 0.8, 0]] as const) {
      const y = footY(levelOf(levels, 1), 90, gY) + below;
      s.mode = "held"; s.x = 90; s.y = y; s.finger = { x: 90, y: y - 80, down: true }; s.anchor = { x: 90, y: y - 80 }; s.prevAnchor = { ...s.anchor }; step();
      s.finger = null; s.mode = "air"; s.x = 90; s.y = y; s.vx = 0; s.vy = 0;
      for (let i = 0; i < 90 && (s.mode as string) !== "land"; i++) step();
      assert.equal(s.level, want, `${tag}: lasciato ${Math.round(below)} px sotto il bordo finisce al piano ${want}`);
    }
    prev = { x: s.x, y: s.y };
    for (let i = 0; i < 40; i++) { step(); assert.ok(Math.hypot(s.x - prev.x, s.y - prev.y) < 40, `${tag}: nessuno scatto`); prev = { x: s.x, y: s.y }; }
  }

  /* con qualcuno accanto e lasciato solo: usa tutti e tre i piani, senza mai restare a mezz'aria */
  for (const together of [true, false]) {
    const tag = together ? "in compagnia" : "da solo";
    const time = [0, 0, 0];
    let floating = 0;
    /* tre giornate diverse da venti minuti: in una sola può non passare da una panca */
    for (const seed of [21, 22, 23]) {
      const makeInput = makeInputFactory("nina", seed, false, PW, true);
      const s = makeSim("nina"); s.traits.pigra = 20;
      let now = 1000;
      for (let i = 0; i < 60 * 1200; i++) {
        now += DT * 1000;
        s.energy = 80; s.satiety = 80; s.needs.coccole = 20;
        if (together) { s.lastInteract = now - 5000; s.needs.noia = 20; }
        const input = makeInput(now); input.ninaW = PW * (s.depth ?? 1);
        updateScene(s, DT, now, input);
        time[s.level ?? 0]!++;
        const off = Math.abs(s.y - footY(levelOf(levels, s.level), s.x, gY));
        if (!s.hop && !["air", "session", "held"].includes(s.mode) && !s.airTarget && Math.abs(s.vy) < 1 && off > 4) floating++;
      }
    }
    assert.ok(time.every((t) => t > 60 * 40), `${tag}: usa tutti i piani: ${time.map((t) => Math.round(t / 60)).join(" / ")} s`);
    assert.ok(floating < 60, `${tag}: mai sospeso a mezz'aria (${floating} fotogrammi)`);
  }
}
console.log("✓ Test tre piani OK: gradini, discesa, pappa sul tappeto, posarsi sulle panche, tempo su ogni piano.");

/* ---------------- Grattini sulla pancia ---------------- */
for (const ch of ["nina", "buddy", "cookie"] as const) for (const from of ["bordo", "panca"] as const) {
  const PW = 86, s = makeSim(ch), makeInput = makeInputFactory(ch, 7, false, PW, true);
  s.traits = { ...NEUTRAL_TRAITS };
  let now = 60000; const said: string[] = [];
  const run = (ms: number) => { for (const end = now + ms; now < end;) { now += 1000 / 60; const input = makeInput(now); updateScene(s, 1 / 60, now, input); for (const e of input.events) if (e.type === "say") said.push(e.text); } };
  if (from === "bordo") s.x = 30;
  else { const bench = roomLevels(390, 844, false, PW)[0]!; s.level = bench.id; s.x = (bench.min + bench.max) / 2; s.y = footY(bench, s.x, groundYFor(390, 844, false)); }
  startBelly(s, now);
  run(2500);
  assert.equal(s.mode, "belly"); assert.equal(s.level, 0, "a pancia in su si sta sul tappeto");
  assert.ok(s.x > PW * BELLY_HALF && s.x < 390 - PW * BELLY_HALF, `${ch}, ${from}: disteso ci sta tutto (${Math.round(s.x)})`);
  assert.ok(said.length === 1, "lo chiede una volta sola"); assert.equal(bellyFrame(s, false), 0);
  /* la mano va avanti e indietro: scalcia, e ogni due secondi e mezzo vale una coccola */
  const frames = new Set<number>(); let cares = 0;
  for (let i = 0; i < 100; i++) { if (scratchBelly(s, now)) cares++; run(100); frames.add(bellyFrame(s, false)); assert.equal(bellyFrame(s, true), 2, "con movimento ridotto la zampa resta ferma"); }
  assert.deepEqual([...frames].sort(), [1, 2]);
  assert.ok(cares >= 3 && cares <= Math.floor(12.5 / BELLY_CARE_S), `dieci secondi di grattini: ${cares} coccole`);
  assert.ok(s.mode === "belly", "finché lo gratti resta lì");
  run(1500); assert.equal(bellyFrame(s, false), 1, "tolta la mano resta beato");
  run(BELLY_JOY_MS); assert.ok(s.mode !== "belly" && !s.belly && !scratchBelly(s, now), "poi si rialza da solo");
  /* se nessuno lo gratta si rialza e non è successo niente */
  const before = [s.happiness, s.anger]; s.mode = "sit"; startBelly(s, now); run(BELLY_ASK_MS + 200);
  assert.ok((s.mode as string) !== "belly"); assert.deepEqual([s.happiness, s.anger], before);
}
/* di sua iniziativa lo fa solo dopo il premio, e solo chi ama farsi coccolare */
for (const [id, open, does] of [["coccolona", true, true], ["coccolona", false, false], ["arrabbiata", true, false]] as const) {
  const s = makeSim("nina"), makeInput = makeInputFactory("nina", 3, false, 86, true); s.traits = { ...TEMPER_PRESETS[id] }; s.bellyOpen = open;
  let seen = false;
  for (let i = 0; i < 30 * 400; i++) { s.satiety = 70; s.happiness = 75; s.energy = 80; const now = 60000 + i * (1000 / 30); updateScene(s, 1 / 30, now, makeInput(now)); seen ||= s.mode === "belly"; }
  assert.equal(seen, does, `${id}, premio ${open ? "aperto" : "chiuso"}`);
}

/* ---------------- Carattere: si riconosce guardando, su tutti e tre ---------------- */
{
  const PW = 126, levels = roomLevels(390, 844, false, PW), IDS = ["equilibrata", ...TEMPER_ORDER] as const;
  const traitsFor = (id: (typeof IDS)[number]) => ({ ...(id === "equilibrata" ? NEUTRAL_TRAITS : TEMPER_PRESETS[id]) });
  type Life = { modes: Record<string, number>; high: number; walked: number; climbs: number };
  const live = (ch: CharacterId, id: (typeof IDS)[number]): Life => {
    const out: Life = { modes: {}, high: 0, walked: 0, climbs: 0 };
    let n = 0;
    for (const seed of [1, 2, 3]) {
      const s = makeSim(ch); s.traits = traitsFor(id);
      const makeInput = makeInputFactory(ch, seed, false, PW, true);
      for (let i = 0; i < 30 * 480; i++) {
        const now = 60000 + i * (1000 / 30), x = s.x, onRug = !s.level;
        s.satiety = 70; s.happiness = 75; s.energy = 80;
        const input = makeInput(now); input.ninaW = PW * (s.depth ?? 1);
        updateScene(s, 1 / 30, now, input);
        out.modes[s.mode] = (out.modes[s.mode] ?? 0) + 1; n++;
        if (s.level === 2) out.high++;
        if (onRug && s.level) out.climbs++;
        out.walked += Math.abs(s.x - x);
      }
    }
    for (const k of Object.keys(out.modes)) out.modes[k] = out.modes[k]! / n;
    out.high /= n;
    return out;
  };
  for (const ch of ["nina", "buddy", "cookie"] as const) {
    const all = Object.fromEntries(IDS.map((id) => [id, live(ch, id)])) as Record<(typeof IDS)[number], Life>;
    for (const a of IDS) for (const b of IDS) if (a < b) {
      const keys = new Set([...Object.keys(all[a].modes), ...Object.keys(all[b].modes)]);
      const apart = [...keys].reduce((d, k) => d + Math.abs((all[a].modes[k] ?? 0) - (all[b].modes[k] ?? 0)), 0) / 2;
      assert.ok(apart > 0.25, `${ch}: ${a} e ${b} fanno cose diverse almeno un quarto del tempo (${Math.round(apart * 100)}%)`);
    }
    const share = (id: (typeof IDS)[number], ...modes: string[]) => modes.reduce((t, m) => t + (all[id].modes[m] ?? 0), 0);
    /* i mobili sono di tutti: anche senza toccarlo ogni carattere ci sale, e poi scende (3 vite da 8 minuti) */
    for (const id of IDS) assert.ok(all[id].climbs >= 3, `${ch} ${id}: sale sui mobili da solo (${all[id].climbs} volte in 24 minuti)`);
    /* quello che le impostazioni promettono di ogni carattere si vede davvero */
    const seen = Object.entries(all.equilibrata.modes).filter(([, part]) => part > 0.005).map(([mode]) => mode);
    assert.ok(share("equilibrata", "sit") < 0.75 && seen.length >= 7, `${ch}: chi è equilibrato fa un po' di tutto (${seen.join(", ")})`);
    assert.ok(share("coccolona", "purr", "knead", "askCuddle", "headbutt") > 0.3, `${ch}: Dolce cerca le coccole`);
    assert.ok(all.curiosa.high > 0.15 && share("curiosa", "watch", "explore", "hide") > 0.35, `${ch}: chi esplora sta alla finestra e gira`);
    assert.ok(share("dispettosa", "mischief", "stalk", "hide") > 0.2, `${ch}: dispetti o osso, agguati, nascondigli`);
    assert.ok(all.arrabbiata.high > 0.4 && share("arrabbiata", "angry") > 0.02, `${ch}: sta in alto e sbuffa`);
    assert.ok(all.giocosa.walked > 6 * all.pigra.walked, `${ch}: chi ama giocare corre, il dormiglione no`);
    assert.ok(share("pigra", "loaf", "nap", "crouch", "yawn") > 0.45, `${ch}: accucciato o assopito`);
  }

  /* cambiato nelle impostazioni: alla prima occasione fa la sua cosa e la dice */
  for (const ch of ["nina", "buddy", "cookie"] as const) for (const id of TEMPER_ORDER) {
    const s = makeSim(ch); s.traits = traitsFor(id); s.temperShow = true; s.satiety = 58; s.happiness = 60; s.energy = 72;
    s.nextThink = 60100; s.modeEnd = 0; s.lastInteract = 60000;
    const makeInput = makeInputFactory(ch, 5, false, PW, true);
    const said: string[] = [];
    let changed = false;
    for (let i = 0; i < 60; i++) {
      const input = makeInput(60000 + i * (1000 / 30));
      updateScene(s, 1 / 30, 60000 + i * (1000 / 30), input);
      changed ||= s.mode !== "sit";
      for (const e of input.events) if (e.type === "say") said.push(e.text);
    }
    assert.ok(changed && !s.temperShow, `${ch} ${id}: entro due secondi fa qualcosa di suo`);
    assert.ok(temperLines(id, ch, "idle").some((l) => said.includes(l)), `${ch} ${id}: e lo dice (${said.join(" | ")})`);
  }

  /* pazienza per le coccole: ognuno la sua, e quando basta se ne va senza perdere niente */
  for (const id of IDS) {
    const s = makeSim("nina"); s.traits = traitsFor(id);
    let n = 0;
    while (!cuddledEnough(s, 1000 + n * 500)) n++;
    assert.equal(n, PATIENCE[id], `${id}: ${PATIENCE[id]} coccole al minuto`);
    const before = [s.satiety, s.happiness, s.energy, s.anger];
    assert.ok(leaveAfterCuddles(s, 9000, { w: 390, levels, wide: false, reduced: false, pick: (l) => l[0]! }).length > 10);
    assert.deepEqual([s.satiety, s.happiness, s.energy, s.anger], before, `${id}: dire basta non toglie niente`);
    assert.ok(!cuddledEnough(s, 9000 + 61000), `${id}: dopo un minuto ne vuole ancora`);
  }
  assert.ok(PATIENCE.arrabbiata < PATIENCE.equilibrata && PATIENCE.equilibrata < PATIENCE.coccolona);
}
console.log("✓ Test carattere OK: sette modi di fare diversi su tutti e tre, si vede appena lo cambi, pazienza per le coccole.");

/* Cura: la botta lo stordisce, la pastiglia fa fare la smorfia e poi bere, la sete la passa da solo, cerotto e visita lo tengono fermo */
{
  const PW = 86;
  for (const ch of ["nina", "buddy", "cookie"] as const) for (const reduced of [false, true]) {
    const tag = `cura ${ch}${reduced ? " (movimento ridotto)" : ""}`;
    const makeInput = makeInputFactory(ch, 11, reduced, PW, true);
    let now = 100000;
    const s = makeSim(ch);
    s.mindMeta = { ...s.mindMeta, mondo: createWorld(0) };
    s.lastInteract = now;
    const run = (sec: number) => {
      const seen: string[] = [], events: SimInput["events"] = [];
      for (let i = 0; i < sec * 60; i++) {
        now += DT * 1000;
        const input = makeInput(now);
        updateScene(s, DT, now, input);
        if (seen[seen.length - 1] !== s.mode) seen.push(s.mode);
        events.push(...input.events);
        assert.ok(Number.isFinite(s.x) && s.x >= 0 && s.x <= 390, `${tag}: sempre in scena`);
      }
      return { seen, events };
    };
    const fling = (anger = 0) => { s.mode = "air"; s.modeTime = 0; s.perch = true; s.flung = true; s.y -= 160; s.vx = 60; s.vy = -200; s.anger = anger; s.sulking = anger > 0; };

    fling();
    let r = run(4.5);
    assert.deepEqual(r.seen, ["air", "land", "dizzy", "sit"], `${tag}: dopo un volo gli gira la testa (${r.seen})`);
    assert.equal(s.mindMeta.mondo?.salute[ch]?.torti, 1);
    fling(40);
    r = run(4.5);
    assert.deepEqual(r.seen.slice(0, 4), ["air", "land", "dizzy", "angry"], `${tag}: se era arrabbiato, prima è stordito e poi tiene il muso (${r.seen})`);
    s.anger = 0; s.sulking = false; s.mode = "sit"; s.nextThink = now + 1e6;
    fling();
    r = run(4.5);
    assert.deepEqual(r.seen.filter((m) => m !== "sit"), ["air", "land", "dizzy", "sick"], `${tag}: al terzo si sdraia, ma prima si vede la botta (${r.seen})`);

    /* appoggiato piano: niente giramenti */
    s.mindMeta.mondo = createWorld(0);
    s.mode = "air"; s.modeTime = 0; s.perch = true; s.flung = false; s.y -= 20; s.vx = 0; s.vy = 0; s.nextThink = now + 1e6;
    r = run(1.5);
    assert.ok(!r.seen.includes("dizzy"), `${tag}: appoggiato piano non succede niente (${r.seen})`);

    /* pastiglia: smorfia, poi beve, e la ciotola non esce dallo schermo */
    s.mode = "gulp"; s.modeTime = 0; s.modeEnd = now + 1900; s.nextThink = now + 1e6;
    r = run(7.5);
    assert.deepEqual(r.seen, ["gulp", "drink", "sit"], `${tag}: dopo la pastiglia un sorso d'acqua (${r.seen})`);
    assert.ok(r.events.some((e) => e.type === "ui" && e.key === "bowlOn" && e.value === "acqua"));
    assert.ok(s.bowlX > 20 && s.bowlX < 370 && s.bowlUntil > now, `${tag}: la ciotola resta lì ancora un momento`);
    run(3);
    assert.equal(s.bowlUntil, 0, `${tag}: poi va via`);

    /* la ciotola non finisce su una macchia se dall'altra parte è pulito, e per bere non fa scatti */
    for (const x of [150, 240]) {
      s.mode = "sit"; s.level = 0; s.x = x;
      startDrink(s, now, PW, 390);
      const usual = s.bowlX, k = Math.abs(usual - x);
      startDrink(s, now, PW, 390, [usual]);
      assert.ok(Math.abs(Math.abs(s.bowlX - x) - k) < 1 && Math.sign(s.bowlX - x) !== Math.sign(usual - x), `${tag}: ciotola dal lato pulito (${usual} -> ${s.bowlX})`);
      run(0.2);
      assert.ok(Math.abs(s.x - x) < 2, `${tag}: si china dov'è (${s.x} da ${x})`);
    }
    run(6);

    /* sete: dopo la pappa beve da solo, una volta; senza motivo solo ogni tanto; se è sulla panca prima scende */
    const drinks = (sec: number, keep: () => void = () => {}) => { let n = 0, was = false; for (let i = 0; i < sec; i++) { keep(); const got = run(1).seen.includes("drink"); if (got && !was) n++; was = got; } return n; };
    const fine = () => { s.satiety = 80; s.happiness = 80; s.energy = 80; s.lastInteract = now; };
    s.thirsty = false; s.drankAt = now; s.nextThink = now + 500;
    assert.equal(drinks(200, fine), 0, `${tag}: senza sete non beve di continuo`);
    s.thirsty = true; s.mode = "sit"; s.nextThink = now + 500; s.lastLocalActionAt = 0;
    assert.equal(drinks(60, fine), 1, `${tag}: con la sete beve, una volta sola`);
    s.level = 1; s.x = 100; s.thirsty = true; s.drankAt = now - 1e6; s.mode = "sit"; s.route = null; s.nextThink = now;
    r = run(3);
    assert.ok(r.seen.includes("drink") && s.level === 0, `${tag}: dalla panca scende a bere`);
    run(6);

    /* cerotto e visita: fermo per tutto il tempo, anche se un dito passa sullo schermo; tre battiti e poi dice come sta */
    for (const tool of ["cerotto", "visita"] as const) {
      s.mode = "sit"; s.route = null; s.hop = null; s.level = 0; s.thirsty = false; s.drankAt = now;
      const x = s.x;
      startCare(s, tool, now);
      s.finger = { x: 360, y: 500, down: true, id: 1 };
      const still = run(CARE_MS[tool] / 1000 - 0.1);
      assert.deepEqual([still.seen, Math.abs(s.x - x) < 1], [["care"], true], `${tag}: ${tool}, resta fermo (${still.seen}, ${s.x - x})`);
      s.finger = null;
      r = run(0.3);
      r.events.unshift(...still.events);
      assert.equal(r.events.filter((e) => e.type === "checkup").length, tool === "visita" ? 1 : 0);
      if (tool === "visita") assert.equal(r.events.filter((e) => e.type === "burst" && e.kind === "heart").length, BEATS.length, `${tag}: un cuoricino a battito`);
    }

    /* dopo la visita il primo volo non conta e lo dice, il secondo sì */
    for (const [torti, news] of [[0, "shield"], [1, "hurt"]] as const) {
      if (news === "shield") s.mindMeta.mondo = withHealth(createWorld(0), ch, visited(healthOf(createWorld(0), ch), now));
      s.level = 0; s.anger = 0; s.sulking = false;
      fling();
      r = run(4.5);
      const h = healthOf(s.mindMeta.mondo, ch);
      assert.deepEqual([h.torti, h.scudo, r.events.flatMap((e) => (e.type === "health" ? [e.news] : []))], [torti, false, [news]], `${tag}: volo dopo la visita (${news})`);
      assert.ok(r.seen.includes("dizzy"), `${tag}: la botta si vede lo stesso`);
    }
  }
}
console.log("✓ Test cura OK: stordito dopo un volo, smorfia e acqua, sete da solo, cerotto e visita su tutti e tre, e dopo la visita il primo spavento non conta.");

/* ---------------- Cuori e stelle: solo in risposta a chi gioca ---------------- */
for (const ch of ["nina", "buddy", "cookie"] as const) for (const mood of [75, 98]) {
  const s = makeSim(ch), makeInput = makeInputFactory(ch, mood, false, 100, true), seen = new Set<string>(), modes = new Set<string>();
  s.traits = { ...NEUTRAL_TRAITS, coccolona: 90 }; s.bellyOpen = true;
  for (let i = 0; i < 30 * 900; i++) {
    const now = 60000 + i * (1000 / 30), input = makeInput(now);
    s.satiety = 90; s.happiness = mood; s.energy = 90; s.needs.noia = 10;
    updateScene(s, 1 / 30, now, input);
    modes.add(s.mode);
    for (const e of input.events) if (e.type === "burst") seen.add(e.kind);
  }
  assert.ok(modes.has("headbutt") || modes.has("purr") || modes.has("knead"), `${ch}: in un quarto d'ora qualche gesto affettuoso lo fa (${[...modes]})`);
  assert.deepEqual([...seen].filter((k) => ["heart", "star", "sparkle"].includes(k)), [], `${ch}, Cuore ${mood}: lasciato in pace non escono cuori o stelle`);
}
/* un dito fermo su di lui non è una preda: niente «Preso!», niente cuori e niente salti finché non si alza */
for (const ch of ["nina", "buddy", "cookie"] as const) for (const up of [30, 150]) {
  const s = makeSim(ch), makeInput = makeInputFactory(ch, 80, false, 100, true);
  let now = 60000;
  const run = (sec: number, pending: boolean) => { const out: SimInput["events"] = []; for (let i = 0; i < sec * 60; i++) { now += DT * 1000; const input = makeInput(now); input.grab.pending = pending; updateScene(s, DT, now, input); out.push(...input.events); } return out; };
  s.mode = "sit"; s.nextThink = now + 1e6;
  s.finger = { x: s.x + 8, y: s.y - up, down: true, id: 1 };
  const held = run(2, true);
  assert.deepEqual([s.mode, held.filter((e) => e.type === "burst")], ["sit", []], `${ch}: dito fermo a ${up} px, resta seduto`);
  s.finger = { x: s.x + 150, y: s.y - 20, down: true, id: 2 };
  const caught = run(2, false);
  assert.ok(caught.some((e) => e.type === "burst" && e.kind === "heart"), `${ch}: se invece lo rincorre e lo prende, il cuore c'è`);
}
console.log("✓ Test cuori e stelle OK: da soli non compaiono mai, neanche a Cuore pieno.");

/* ---------------- Noia e corsa dietro al dito ---------------- */
for (const ch of ["nina", "buddy", "cookie"] as const) {
  const makeInput = makeInputFactory(ch, 11, false, 100, true), gY = groundYFor(390, 844, false);
  const s = makeSim(ch); s.traits = { ...NEUTRAL_TRAITS };
  let now = 60000; const said: string[] = [];
  const step = () => { now += 1000 / 60; const input = makeInput(now); updateScene(s, 1 / 60, now, input); for (const e of input.events) if (e.type === "say") said.push(e.text); };
  const lines = ch === "nina" ? SAY : ch === "buddy" ? SAY_BUDDY : SAY_COOKIE;

  /* dito giù sul tappeto: lo rincorre di corsa, lo dice una volta sola e intanto si diverte */
  for (const pigra of [10, 95]) {
    s.traits.pigra = pigra; s.x = 60; s.vx = 0; s.mode = "sit"; s.needs.noia = 50; s.nextThink = now + 60000; s.emotionOverride = null; said.length = 0;
    s.finger = { x: 330, y: gY - 20, down: true, id: 1 };
    let top = 0, ran = 0, ms = 0;
    while (Math.abs(s.x - 330) > 74 && ms < 4000) { step(); ms += 1000 / 60; top = Math.max(top, s.vx); if (s.simClip === "run") ran++; }
    assert.ok(ms < 1300 && top > 250 && ran > 20, `${ch}, pigrizia ${pigra}: corre davvero dietro al dito (${ms.toFixed(0)} ms, ${top.toFixed(0)} px/s, ${ran} fotogrammi di corsa)`);
    assert.ok(said.filter((l) => lines.chase.includes(l)).length <= 1 && s.needs.noia < 50, `${ch}: rincorrere il dito diverte`);
    s.finger = null; now += 20000; for (let i = 0; i < 60; i++) step();
  }
  /* un tocco lontano: ci arriva di corsa e si ferma lì, anche partendo da una panca */
  for (const level of [0, 1] as const) {
    s.traits.pigra = 40; s.level = level; s.hop = null; s.x = level ? 90 : 60; s.y = footY(levelOf(roomLevels(390, 844, false, 100), level), s.x, gY); s.vx = 0;
    dashTo(s, 320, now, runSpeed(s, 100));
    let top = 0, ms = 0;
    while ((s.mode as string) === "walk" && ms < 6000) { step(); ms += 1000 / 60; top = Math.max(top, s.vx); }
    assert.ok(Math.abs(s.x - 320) < 16 && s.level === 0 && top > 230 && ms < (level ? 3600 : 2200), `${ch}, piano ${level}: arriva di corsa al punto toccato (x ${s.x.toFixed(0)}, ${top.toFixed(0)} px/s, ${ms.toFixed(0)} ms)`);
  }

  /* annoiato: si vede e lo dice, da solo non gli passa, giocando sì */
  s.needs.noia = 88; s.mode = "sit"; s.nextThink = now; s.lastLocalActionAt = 0; s.emotionOverride = null; s.satiety = 80; s.happiness = 80; s.energy = 80; s.needs.coccole = 10; said.length = 0;
  let flat = 0;
  for (let i = 0; i < 60 * 180; i++) { s.lastInteract = now; s.satiety = 80; s.energy = 80; step(); if (s.simClip === "bored") flat++; }
  assert.ok(flat > 60 * 8 && s.needs.noia >= 80, `${ch}: annoiato si spalma a terra e da solo non gli passa (${(flat / 60).toFixed(0)} s, noia ${s.needs.noia.toFixed(0)})`);
  assert.equal(s.emotion, "annoiata", `${ch}: la scheda dice che si annoia`);
  assert.ok(said.some((l) => lines.bored.includes(l) || lines.boredTrouble.includes(l)), `${ch}: lo dice`);
  startBored(s, now, 9000); step(); amuse(s, 100); step();
  assert.equal(s.mode, "sit", `${ch}: appena si diverte si rialza`);
  for (let i = 0; i < 240; i++) step();
  assert.ok(said.some((l) => lines.fun.includes(l)), `${ch}: e dice che non si annoia più`);
}
{
  /* un gioco in cui si fa qualcosa toglie la noia; guardare e basta no */
  const play = (touch: boolean) => {
    const s = makeSim("nina"), makeInput = makeInputFactory("nina", 5, false, 100, true); let now = 60000;
    s.needs.noia = 80; s.mode = "session"; s.session = startSession("farfalla", 390, s.x);
    for (let i = 0; i < 60 * 40 && s.session; i++) { now += 1000 / 60; if (touch && i % 90 === 0) s.session.lastInput = s.session.t; updateScene(s, 1 / 60, now, makeInput(now)); }
    return s.needs.noia;
  };
  const active = play(true), idle = play(false);
  assert.ok(active < 60 && idle > active + 8, `noia dopo un gioco: ${active.toFixed(0)} giocando, ${idle.toFixed(0)} guardando`);
}
console.log("✓ Test noia e corsa OK: rincorre il dito di corsa, si annoia da solo, gli passa giocando.");

/* ---------------- Migrazione del vecchio riposo obbligatorio ---------------- */
{
  const s = makeSim("nina"), makeInput = makeInputFactory("nina", 99);
  const start = 1_800_000_000_000;
  const legacy = { ...healthy(), pills: 3, riposo: start + PILL_REST_MS, ciclo: start - 1000 };
  s.mindMeta.mondo = withHealth(createWorld(start), "nina", legacy);
  s.sleeping = true; s.mode = "sleep"; s.sleepSince = 1000;
  const input = makeInput(1000); input.wallMs = start;
  updateScene(s, 1 / 60, 1000, input);
  assert.equal(s.sleeping, false, "il vecchio riposo obbligatorio si chiude subito");
  assert.equal(healthOf(s.mindMeta.mondo, "nina").riposo, 0, "il vecchio timestamp non resta attivo");
}

/* ---------------- Ritmo della corsa: zampe leggibili, niente slittamento ---------------- */
for (const character of ["nina", "buddy", "cookie"] as const) {
  for (const speed of [140, 280, 480]) {
    const s = makeSim(character);
    const makeInput = makeInputFactory(character, 41);
    s.mode = "chase";
    s.phase = 0;
    let now = 1000;
    let previous = 0;
    let changes = 0;
    /* Un secondo a velocità costante, senza arrivare al dito: conta i cambi
       dei quattro fotogrammi di galoppo effettivamente selezionati dal renderer. */
    for (let i = 0; i < 60; i++) {
      s.x = 60;
      s.vx = speed;
      now += DT * 1000;
      updateScene(s, DT, now, makeInput(now));
      const frame = Math.floor(s.phase * 4) % 4;
      if (frame !== previous) changes++;
      previous = frame;
      assert.equal(s.simClip, "run", `${character} ${speed} px/s: resta in corsa`);
    }
    assert.ok(changes >= 5 && changes <= 8,
      `${character} ${speed} px/s: ${changes} cambi posa/s, atteso un galoppo leggibile (5–8)`);
  }
}
/* Con «riduci movimento» le zampe restano leggibili, ma il corpo non oscilla. */
for (const character of ["nina", "buddy", "cookie"] as const) {
  const s = makeSim(character);
  const makeInput = makeInputFactory(character, 41, true);
  s.mode = "chase";
  s.phase = 0;
  let now = 1000;
  const frames = new Set<number>();
  for (let i = 0; i < 60; i++) {
    s.x = 60;
    s.vx = 280;
    now += DT * 1000;
    updateScene(s, DT, now, makeInput(now));
    frames.add(Math.floor(s.phase * 4) % 4);
    assert.equal(s.simClip, "run", `${character}: la corsa resta attiva con movimento ridotto`);
    assert.equal(s.visBob, 0, `${character}: nessun bob con movimento ridotto`);
    assert.equal(s.visRot, 0, `${character}: nessuna rotazione con movimento ridotto`);
  }
  assert.ok(frames.size >= 3, `${character}: con movimento ridotto cambiano ancora le pose di corsa`);
}
console.log("✓ Test ritmo corsa OK: Nina, Buddy e Cookie cambiano zampe senza slittare; reduced motion senza oscillazioni.");

/* Autonomia: una scelta del motore emite al massimo un evento di ricordo. */
{
  const s = makeSim("nina");
  s.temperShow = true;
  const input = makeInputFactory("nina", 123)(100000);
  decideNextBehavior(s, 100000, input);
  const events = input.events.filter((event) => event.type === "autonomy");
  assert.equal(events.length, 1, "il ramo del temperamento non duplica l'evento");

  let genericMemoryEvents = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const generic = makeSim("nina");
    generic.anger = 1; /* forza il ramo generale, senza avviare un temperamento */
    generic.sulking = false;
    generic.traits = { ...generic.traits, dispettosa: 70 };
    generic.needs = { curiosita: 0, noia: 0, coccole: 0 };
    generic.lastInteract = 100000;
    generic.lastCall = 100000;
    generic.lastLocalActionAt = 0;
    generic.thirsty = false;
    generic.drankAt = 100000;
    generic.mode = "sit";
    const genericInput = makeInputFactory("nina", seed)(100000);
    decideNextBehavior(generic, 100000, genericInput);
    const autonomy = genericInput.events.filter((event) => event.type === "autonomy");
    assert.ok(autonomy.length <= 1, `seed ${seed}: nessun doppio evento autonomo`);
    genericMemoryEvents += autonomy.length;
  }
  assert.ok(genericMemoryEvents > 0, "il ramo generale produce eventi per i momenti autonomi");
}
console.log("✓ Test autonomia OK: ogni scelta produce un solo evento di ricordo.");

/* La cura esplicita non viene interrotta dal mouse sul pulsante o da un dito residuo. */
{
  const s = makeSim("nina");
  s.mode = "groom";
  s.modeEnd = 10000;
  s.hover = { x: 195, y: 650, t: 1000, pressed: false };
  const input = makeInputFactory("nina", 5)(1000);
  input.rt.teaseLast = { x: 100, y: 600, t: 900 };
  input.rt.teasePath = 100;
  assert.equal(pointerTease(s, input, 1000), null, "la spazzolatura non si trasforma in una zampata");
  s.mode = "sit";
  assert.ok(pointerTease(s, input, 1000), "il fixture deve essere capace di provocare una zampata fuori dalla cura");

  const cared = makeSim("nina");
  cared.mode = "groom";
  cared.modeEnd = 10000;
  cared.finger = { id: 1, x: 195, y: 650, down: true };
  const caredInput = makeInputFactory("nina", 5)(1000);
  updateScene(cared, DT, 1000, caredInput);
  assert.equal(cared.mode, "groom", "un dito residuo non interrompe la cura dell'umano");
}
console.log("✓ Spazzolatura esplicita: il puntatore non interrompe la cura.");
