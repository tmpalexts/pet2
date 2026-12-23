// Riposo da svegli: una posa neutra a occhi aperti e, ogni tanto, un piccolo gesto che finisce da solo.
// Puro: decide solo quale posa, non quale immagine. Mentre dorme, mangia o gioca il renderer non lo chiama.
import type { GazeIdleIndex } from "../features/scene/gaze";

export type RestPose = "base" | "half" | "closed" | "ear" | "right" | "left" | "smile" | "wink";
export type RestMove = "blink" | "look" | "ear" | "smile" | "wink";
/** «watch» = si guarda intorno: più sguardi e più lunghi */
export type RestStyle = "sit" | "watch";

export interface RestState {
  move: RestMove | null; pose: RestPose;
  from: number; until: number;
  /** quando comincia il prossimo gesto */
  next: number;
  /** ultimo istante in cui era a riposo: dopo un'altra animazione si riparte dalla posa neutra */
  seen: number;
  gazing: boolean;
  lastWink: number;
}

export const BLINK_MS = 200;
/** palpebra a metà all'inizio e alla fine del battito */
const HALF_MS = 45;
/** fra due occhiolini passa almeno un minuto */
export const WINK_GAP_MS = 60_000;
/** pausa sulla posa neutra fra un gesto e l'altro */
const PAUSE: readonly [number, number] = [2000, 5000];

const WEIGHTS: Record<RestStyle, Record<RestMove, number>> = {
  sit: { blink: 62, look: 21, ear: 10, smile: 5, wink: 2 },
  watch: { blink: 34, look: 55, ear: 9, smile: 0, wink: 2 },
};
const LASTS: Record<Exclude<RestMove, "blink">, readonly [number, number]> = {
  look: [450, 800], ear: [260, 420], smile: [800, 1200], wink: [320, 460],
};
const WATCH_LOOK: readonly [number, number] = [1000, 1700];

export function newRest(now: number): RestState {
  return { move: null, pose: "base", from: now, until: now, next: now + 1800, seen: now, gazing: false, lastWink: -WINK_GAP_MS };
}

export interface RestInput {
  now: number;
  rng: (min: number, max: number) => number;
  style: RestStyle;
  /** pose che questo personaggio non ha */
  missing: ReadonlySet<RestPose>;
  /** verso il dito o il mouse, se c'è: ha la precedenza su tutto */
  gaze: GazeIdleIndex | null;
  /** dito appoggiato: il gesto in corso si ferma subito */
  touched: boolean;
  /** «riduci movimento»: restano solo i battiti di ciglia */
  reduced: boolean;
}

/** Aggiorna `r` e dice quale posa mostrare in questo istante. */
export function restPose(r: RestState, i: RestInput): RestPose {
  const { now, rng } = i;
  const back = now - r.seen > 300;
  r.seen = now;
  if (back || i.touched) { r.move = null; r.next = now + rng(...PAUSE) * 0.6; }
  if (i.gaze !== null) {
    r.move = null;
    r.gazing = true;
    return i.gaze === 4 ? "right" : "left";
  }
  if (i.touched) return "base";
  if (r.gazing) {
    /* torna a guardare davanti: il battito copre la testa che si raddrizza */
    r.gazing = false;
    start(r, "blink", now, rng, i);
  } else if (r.move && now >= r.until) {
    r.move = null;
    r.next = now + rng(...PAUSE);
  } else if (!r.move && now >= r.next) {
    start(r, choose(r, i), now, rng, i);
  }
  if (!r.move) return "base";
  if (r.move !== "blink") return r.pose;
  const t = now - r.from;
  return t < HALF_MS || t >= BLINK_MS - HALF_MS ? "half" : "closed";
}

function start(r: RestState, move: RestMove, now: number, rng: RestInput["rng"], i: RestInput): void {
  r.move = move;
  r.from = now;
  r.until = now + (move === "blink" ? BLINK_MS : rng(...(move === "look" && i.style === "watch" ? WATCH_LOOK : LASTS[move])));
  r.pose = move === "blink" ? "half" : move === "look" ? side(rng, i.missing) : move;
  if (move === "wink") r.lastWink = now;
}

function side(rng: RestInput["rng"], missing: ReadonlySet<RestPose>): RestPose {
  return missing.has("right") ? "left" : missing.has("left") ? "right" : rng(0, 1) < 0.5 ? "right" : "left";
}

function choose(r: RestState, i: RestInput): RestMove {
  if (i.reduced) return "blink";
  const w = WEIGHTS[i.style];
  const free = (Object.keys(w) as RestMove[]).filter((m) => m === "blink" || m === "look"
    ? m === "blink" || !(i.missing.has("left") && i.missing.has("right"))
    : !i.missing.has(m) && (m !== "wink" || i.now - r.lastWink >= WINK_GAP_MS));
  let k = i.rng(0, free.reduce((a, m) => a + w[m], 0));
  for (const m of free) { k -= w[m]; if (k < 0) return m; }
  return "blink";
}
