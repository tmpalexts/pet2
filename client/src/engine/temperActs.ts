// Quello che ogni carattere fa da solo, senza che nessuno lo chiami. Puro: usa solo clock, caso e stanza iniettati.
// Le azioni sono quelle che il motore sa già fare: qui si decide quali, quanto spesso e con quale passo.
import { clampN } from "./physics";
import { startMischief } from "./modes";
import { treatWait } from "./anger";
import { seaSeatX } from "./roomLevels";
import type { Mode, SimInput, SimState } from "./types";
import { startBelly } from "./belly";
import { temperLines, temperOf, PATIENCE, type TemperId } from "../../../shared/temperament";
import { AUTONOMY_MEMORY_MODES, autonomyCooldown, autonomyProfile, autonomyWeight, learnedHabitMode, environmentPhase, isAutonomyMode } from "../../../shared/autonomy";

/** Quanto resta fermo fra una cosa e l'altra (ms). */
const PAUSE: Record<TemperId, readonly [number, number]> = {
  equilibrata: [4000, 8000],
  coccolona: [2600, 5000], curiosa: [1800, 3800], dispettosa: [1600, 3400], arrabbiata: [2600, 5200], giocosa: [1200, 2800], pigra: [3500, 7000],
};
/* Salire sui mobili è di tutti: cambia quanto spesso, dove e perché (tests/engine.test.ts lo controlla). */
/** Passo: il dormiglione se la prende comoda, il giocherellone trotta. */
const PACE: Record<TemperId, number> = { equilibrata: 1, coccolona: 0.95, curiosa: 1.2, dispettosa: 1.15, arrabbiata: 0.85, giocosa: 1.45, pigra: 0.62 };

export function temperPace(s: Pick<SimState, "traits">): number {
  const { id, strength } = temperOf(s.traits);
  return 1 + (PACE[id] - 1) * strength;
}

export function temperPause(s: Pick<SimState, "traits">, rand: SimInput["rng"]): number {
  const [min, max] = PAUSE[temperOf(s.traits).id];
  return rand(min, max);
}

const pickTemperLine = (s: SimState, id: TemperId, key: "idle" | "enough", input: SimInput): string | null => {
  const lines = temperLines(id, s.character, key);
  if (!lines.length) return null;
  const last = input.rt.lastLineByKey;
  const slot = `${s.character}:${id}:${key}`;
  const fresh = lines.filter((l) => l !== last[slot]);
  return (last[slot] = input.pick(fresh.length ? fresh : lines));
};

interface Act { w: number; mode: Mode; run: () => void }

/** Ha ancora voglia di fare qualcosa di suo? Fame, sonno, malumore e nervoso vengono prima. */
const inTheMood = (s: SimState): boolean => s.happiness >= 30 && s.satiety >= 36 && s.energy >= 34 && s.anger <= 0 && s.annoyance < 60;

/**
 * Sceglie un'azione tipica del carattere. Torna falso se non è il momento (stanco, triste, arrabbiato)
 * o se questa volta tocca alla vita di tutti i giorni.
 * `show`: dopo aver cambiato carattere fa subito la cosa che lo distingue di più, e la dice.
 */
export function actByTemper(s: SimState, now: number, input: SimInput, show = false): boolean {
  const { id, strength } = temperOf(s.traits);
  const even = id === "equilibrata";
  if (show ? s.anger > 0 : !inTheMood(s)) return false;
  const rand = input.rng, rt = input.rt, W = input.w, petW = input.frontPetW ?? input.ninaW, reduced = input.reduced;
  const night = input.localHour >= 22 || input.localHour < 6;
  const phase = environmentPhase(input.localHour);
  const autonomyPace = autonomyProfile(s.character).pace;
  const quiet = id === "pigra" || id === "coccolona" || id === "arrabbiata";
  /* di notte e con poca energia anche i più vivaci si danno una calmata */
  const share = (even ? 0.55 : 0.62 + 0.34 * strength) * (!quiet && (night || s.energy < 45) ? 0.55 : 1);
  if (!show && rand(0, 1) > share) return false;

  const levels = input.levels ?? [], here = s.level ?? 0;
  const pace = temperPace(s) * autonomyPace * (reduced ? 0.7 : 1);
  const stay = (mode: Mode, min: number, max = min) => () => { s.mode = mode; s.modeEnd = now + rand(min, max); s.vx = 0; };
  const goTo = (x: number, then?: "loaf" | "watch", speed = 74) => {
    s.mode = "walk"; s.targetX = clampN(x, 60, W - 60); s.speed = speed * pace;
    s.route = { level: 0, x: s.targetX, then };
  };
  const climb = (to: 1 | 2, then?: "loaf" | "watch") => {
    const bench = levels[to - 1]!;
    const x = to === 2 ? seaSeatX(levels, input.wide ?? false)! : rand(bench.min + (bench.max - bench.min) * 0.4, bench.max);
    s.route = { level: to, x, then, ...(then === "watch" ? { dir: 1 as const } : {}) };
    s.mode = "walk"; s.targetX = s.x; s.speed = 100 * pace;
  };
  const hide = () => { s.hideSide = s.x < W / 2 ? -1 : 1; s.targetX = s.hideSide < 0 ? 58 : W - 58; s.mode = "hide"; s.modeEnd = now + 6500; };
  const explore = (speed: number) => () => {
    /* un angolo lontano da dove si trova adesso */
    s.targetX = s.x < W * 0.35 ? W * rand(0.55, 0.88) : s.x > W * 0.65 ? W * rand(0.12, 0.45) : input.pick([58, W - 58]);
    s.speed = speed * pace; s.mode = "explore"; s.modeEnd = now + rand(6000, 9000);
  };
  const zoom = () => { s.mode = "zoomies"; s.zoomLegs = id === "giocosa" ? 4 : 2; s.targetX = s.x < W / 2 ? W - 72 : 72; rt.lastZoomiesAt = now; };
  const roll = () => { s.mode = "roll"; s.rollStart = now; s.modeEnd = now + 2600; };
  const pounce = () => { s.mode = "stalk"; s.modeEnd = now + 1300; s.airTarget = { x: clampN(s.x + (s.x < W / 2 ? 1 : -1) * rand(70, 130), 58, W - 58), y: input.groundY - rand(70, 120) }; };
  const solo = () => {
    s.mode = "playtime"; s.modeStartWall = now; s.modeEnd = now + 3600; s.vx = 0;
    const left = s.x > W / 2;
    s.dir = left ? -1 : 1;
    s.ball = { x: left ? 58 : W - 58, y: input.groundY - 40, vx: left ? 140 : -140, vy: -180, until: now + 3800 };
    input.events.push({ type: "ui", key: "ballOn", value: true });
  };
  const trouble = () => { startMischief(s, now, 4200, W, petW); rt.lastMischiefAt = now; };
  const huff = () => { s.mode = "angry"; s.modeEnd = now + 2600; };
  const love = (mode: Mode, ms: number) => () => {
    s.mode = mode; s.modeEnd = now + ms; s.vx = 0;
  };
  /* si mette a pancia in su da solo; quello che vuole lo dice già lui */
  const flop = () => { startBelly(s, now); rt.nextTemperLineAt = Math.max(rt.nextTemperLineAt ?? 0, now + 12000); };
  const belly = (w: number): Act => ({ w: s.bellyOpen ? w : 0, mode: "belly", run: flop });
  const bench = levels.length > 0;
  const troubleReady = now - rt.lastMischiefAt > autonomyCooldown(s.character, "mischief", phase) / autonomyPace;
  const zoomReady = !reduced && s.energy > 45 && now - rt.lastZoomiesAt > autonomyCooldown(s.character, "zoomies", phase) / autonomyPace;

  /* la prima voce è quella che lo distingue di più */
  const ACTS: Record<TemperId, Act[]> = {
    /* un assaggio di tutto, mai agitato */
    equilibrata: [
      { w: bench && here !== 2 ? 16 : 0, mode: "walk", run: () => climb(2, "watch") },
      { w: 18, mode: "explore", run: explore(54) },
      { w: 14, mode: "groom", run: stay("groom", 5000, 8000) },
      { w: 12, mode: "headbutt", run: love("headbutt", 3800) },
      { w: 12, mode: "playtime", run: solo },
      { w: 10, mode: "loaf", run: stay("loaf", 8000, 12000) },
      { w: 8, mode: "roll", run: roll },
      { w: 6, mode: "stretch", run: stay("stretch", 2500) },
      belly(6),
    ],
    coccolona: [
      { w: 18, mode: "askCuddle", run: () => { s.mode = "askCuddle"; s.targetX = clampN(W / 2 + rand(-30, 30), 60, W - 60); s.modeEnd = now + 6500; } },
      { w: 26, mode: "knead", run: love("knead", 7500) },
      { w: 22, mode: "purr", run: love("purr", 5200) },
      { w: 18, mode: "headbutt", run: love("headbutt", 4200) },
      belly(18),
      { w: Math.abs(s.x - W / 2) > 70 || here ? 18 : 0, mode: "walk", run: () => goTo(W / 2 + rand(-34, 34), "loaf", 66) },
      /* sale per guardarti da vicino, poi torna */
      { w: bench && !here ? 16 : 0, mode: "walk", run: () => climb(1, "loaf") },
    ],
    curiosa: [
      { w: bench && here !== 2 ? 30 : 0, mode: "walk", run: () => climb(2, "watch") },
      { w: 34, mode: "explore", run: explore(66) },
      { w: 18, mode: "hide", run: hide },
      { w: 10, mode: "watch", run: stay("watch", 5000, 8000) },
      { w: 8, mode: "tail", run: stay("tail", 2600) },
    ],
    dispettosa: [
      { w: troubleReady ? 42 : 0, mode: "mischief", run: trouble },
      { w: 24, mode: "stalk", run: pounce },
      { w: 18, mode: "hide", run: hide },
      { w: zoomReady ? 14 : 0, mode: "zoomies", run: zoom },
      { w: 12, mode: "tail", run: stay("tail", 3000) },
      /* va a curiosare vicino alla tazza o al vaso */
      { w: bench ? 18 : 0, mode: "walk", run: () => climb(here === 1 ? 2 : here === 2 ? 1 : input.pick([1, 2] as const)) },
    ],
    arrabbiata: [
      { w: bench && here !== 2 ? 40 : 0, mode: "walk", run: () => climb(2, "loaf") },
      { w: 26, mode: "groom", run: stay("groom", 6500, 9500) },
      { w: 24, mode: "loaf", run: stay("loaf", 9000, 14000) },
      { w: treatWait(s, now) > 0 ? 0 : 16, mode: "angry", run: huff },
      /* senza panche si mette in disparte, lontano dal centro */
      { w: bench ? (here ? 5 : 0) : 20, mode: "walk", run: () => goTo(s.x > W / 2 ? W - 66 : 66, "loaf", 60) },
    ],
    giocosa: [
      { w: zoomReady ? 26 : 0, mode: "zoomies", run: zoom },
      { w: 30, mode: "playtime", run: solo },
      { w: 20, mode: "roll", run: roll },
      { w: 14, mode: "tail", run: stay("tail", 3000) },
      { w: 14, mode: "stalk", run: pounce },
      { w: 10, mode: "explore", run: explore(84) },
      /* su e giù dai mobili: per lui è un gioco */
      { w: bench ? 20 : 0, mode: "walk", run: () => climb(here === 1 ? 2 : 1) },
      belly(8),
    ],
    pigra: [
      { w: 40, mode: "loaf", run: stay("loaf", 14000, 22000) },
      { w: 26, mode: "nap", run: stay("nap", 12000, 18000) },
      { w: 16, mode: "yawn", run: stay("yawn", 1900) },
      belly(10),
      { w: 10, mode: "crouch", run: stay("crouch", 7000, 11000) },
      { w: 8, mode: "stretch", run: stay("stretch", 2500) },
      { w: bench && !here ? 10 : 0, mode: "walk", run: () => climb(1, "loaf") },
      { w: here ? 8 : 0, mode: "walk", run: () => goTo(W / 2 + rand(-60, 60), "loaf", 60) },
    ],
  };
  /* solo quello che si può fare adesso; una cosa appena fatta capita di rado */
  const acts = ACTS[id].filter((a) => a.w > 0);
  const weight = (a: Act) => isAutonomyMode(a.mode)
    ? a.w * autonomyWeight(s.character, a.mode, phase, s.recentModes, learnedHabitMode(s.mindMeta.mondo?.preferenze?.[s.character]))
    : a.w * (s.recentModes.includes(a.mode) ? 0.3 : 1);
  let left = rand(0, 1) * acts.reduce((n, a) => n + weight(a), 0);
  const chosen = show ? acts[0]! : acts.find((a) => (left -= weight(a)) <= 0) ?? acts[acts.length - 1]!;
  chosen.run();
  if (isAutonomyMode(chosen.mode) && AUTONOMY_MEMORY_MODES.has(chosen.mode)) {
    input.events.push({ type: "autonomy", mode: chosen.mode, character: s.character });
  }
  rt.temperAct = true;
  if (show || (now >= (rt.nextTemperLineAt ?? 0) && rand(0, 1) < 0.4)) {
    const line = pickTemperLine(s, id, "idle", input) ?? (show ? "Un po' di questo, un po' di quello: ecco la mia giornata, {nome}!" : null);
    if (line) input.events.push({ type: "say", text: line, ms: 3000 });
    rt.nextTemperLineAt = now + rand(24000, 40000);
  }
  return true;
}

/** Una coccola in più di quante ne vuole in un minuto: vero se adesso basta. Conta anche questa. */
export function cuddledEnough(s: SimState, now: number): boolean {
  const times = (s.cuddleTimes ?? []).filter((t) => now - t < 60000);
  if (times.length >= PATIENCE[temperOf(s.traits).id]) { s.cuddleTimes = times; return true; }
  s.cuddleTimes = [...times, now];
  return false;
}

/** Dopo «basta coccole» se ne va a modo suo: nessuna perdita, solo il suo carattere. */
export function leaveAfterCuddles(s: SimState, now: number, input: Pick<SimInput, "w" | "levels" | "wide" | "reduced" | "pick">): string {
  const { id } = temperOf(s.traits);
  const W = input.w, levels = input.levels ?? [];
  s.vx = 0; s.modeTime = 0; s.modeStartWall = now;
  const act = (mode: Mode, ms: number) => { s.mode = mode; s.modeEnd = now + ms; s.nextThink = now + ms + 5000; };
  const away = (speed: number) => {
    act("walk", 6000); s.speed = speed; s.targetX = s.x;
    s.route = levels.length && s.level !== 2 ? { level: 2, x: seaSeatX(levels, input.wide ?? false)!, then: "loaf" } : { level: 0, x: s.x > W / 2 ? 70 : W - 70, then: "loaf" };
  };
  switch (id) {
    case "arrabbiata": away(88); break;
    case "curiosa": s.speed = 74; s.targetX = s.x > W / 2 ? 62 : W - 62; act("explore", 7000); break;
    case "dispettosa": s.hideSide = s.x < W / 2 ? -1 : 1; s.targetX = s.hideSide < 0 ? 58 : W - 58; act("hide", 6000); break;
    case "giocosa": if (input.reduced) act("roll", 2600); else { s.zoomLegs = 2; s.targetX = s.x < W / 2 ? W - 72 : 72; act("zoomies", 6000); } s.rollStart = now; break;
    case "pigra": act("nap", 9000); break;
    case "coccolona": act("purr", 5000); break;
    default: act("groom", 6000);
  }
  const lines = temperLines(id, s.character, "enough");
  return lines.length ? input.pick(lines) : "Che belle coccole! Adesso basta così, {nome}.";
}
