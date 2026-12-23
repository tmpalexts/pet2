// Test deterministici e invarianti del motore di scena puro (`client/src/engine/`) — Lotto 4C.
// Gira in Node senza browser, senza immagini `.webp`, senza DOM e senza database (< 100 ms).
import assert from "node:assert/strict";

import { updateScene } from "../client/src/engine/update";
import { createRng } from "../client/src/engine/random";
import { createSimRuntime, type SimState, type SimInput, type FrameDef, type CharacterId } from "../client/src/engine/types";
import { SPECIES_SIM_META } from "../client/src/engine/meta";
import { startSleepStatePure, startWakeStatePure, startWalkToPure } from "../client/src/engine/modes";
import { groundYFor } from "../client/src/engine/roomLayout";

const fakeFrame: FrameDef = {
  src: "test-placeholder", w: 1, ar: 400 / 472, img: null, broken: false, retries: 0, nextRetry: 0,
};

function makeSim(character: CharacterId = "nina", seedHint = 1): SimState {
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
    annoyance: 10, liftTimes: [], tapTimes: [],
    mindAcc: 0, lastAngryAt: 0,
    mindMeta: { fiducia: 60, abitudini: new Array<number>(24).fill(0), ultimaVisitaMs: 0, ultimaRabbiaMs: 0 },
    lastInteract: 0, lastCall: 0, noAutoSleepUntil: 0, hideSide: 1, zoomLegs: 0,
    thought: null,
    modeStartWall: 0, sleepOverrideUntil: 0, lastPointerAt: 0,
    nextBlink: seedHint * 1000, blinkStart: 0, earUntil: 0, nextEar: 3000,
    hover: null,
    clip: "idle", clipTime: 0, phase: 0,
    curDef: fakeFrame, lastGoodDef: null, prevDrawDef: null, fadeStart: 0, visBob: 0, visRot: 0,
    lastRenderedDef: null, lastRenderedPrev: null, lastRenderedCh: character,
    gameNextBinky: 0, gameJumpAt: 0, gameLastNudge: 0,
    smoothW: 100, smoothH: 120,
  };
}

function makeInputFactory(character: CharacterId, seed: number) {
  const w = 390, h = 844;
  const gY = groundYFor(w, h, false);
  const rng = createRng(seed);
  const rt = createSimRuntime();
  return (now: number): SimInput => ({
    w, h,
    groundY: gY,
    ninaW: 126,
    hEst: 110,
    jumpFrameCount: 4,
    localHour: 10, // ore 10:00 fisse (deterministico!)
    weekday: 3,    // mercoledì fisso
    reduced: false,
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
    const s = makeSim(character, 42);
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
console.log("✓ Test motore engine OK: Mulberry32 + 10.000 step deterministici × 3 specie + invarianti (bisogni, nanna, held, groundY) verdi.");
