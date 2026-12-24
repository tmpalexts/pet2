// Stanza toccabile — decisioni pure sui tre gesti reali della stanza (Lotto 2C):
// - cestino con coperte -> nanna vera collegata al server (applyLocalAction("sleep"))
// - finestra sul mare    -> sale sulla panca alta (o si ferma sotto la finestra se non c'è) ed entra in mode "watch" rivolta al mare
// - cuscini a sinistra  -> cammina verso i cuscini e fa una festa allegra (playtime con salto finale, o roll se in cura)
//
// Funzioni pure, zero React, zero DOM: ricevono coordinate e stato in ingresso.

export type TappableRoomId = "basket" | "window" | "cushions";
/** mete raggiungibili: gli oggetti dipinti nella stanza e i regali del Legame su cui si sale */
export type RoomGoal = TappableRoomId | "giftCushion" | "giftRest" | "treat" | "cup" | "vase";

export interface RoomIntent {
  kind: RoomGoal;
  targetX: number;
  createdAt: number;
  expiresAt: number;
  /** Direzione della finestra sguardo una volta arrivati (la finestra sta a destra in entrambi i quadri). */
  lookDir: 1 | -1;
  /** piano della stanza su cui si trova la meta (0 = tappeto) */
  level: 0 | 1 | 2;
}

export const ROOM_INTENT_TIMEOUT_MS = 11_000;
export const ROOM_ARRIVE_EPSILON_PX = 24;
export const ROOM_WATCH_MS = 10_500;

export interface RoomTapGuardInput {
  sleeping: boolean;
  inGame: boolean;
  mustGiveName: boolean;
  modalOpen: boolean;
  mode: string;
  onPet: boolean;
}

/** Regola pura: quando è lecito avviare l'azione di uno hotspot della stanza? */
export function canTriggerRoomHotspot(g: RoomTapGuardInput): boolean {
  if (g.sleeping || g.inGame || g.mustGiveName || g.modalOpen || g.onPet) return false;
  if (["held", "air", "land", "eat", "sleep", "sleepRitual", "playtime", "nap", "session", "treat", "sick", "dizzy", "gulp", "drink", "care"].includes(g.mode)) return false;
  return true;
}

/** Crea l'intento di camminare verso il punto coerente della stanza prima di eseguire l'azione dell'oggetto. */
export function makeRoomIntent(kind: RoomGoal, walkX: number, stageW: number, now: number, level: 0 | 1 | 2 = 0): RoomIntent {
  const minX = Math.min(64, stageW * 0.18);
  const maxX = Math.max(stageW - minX, minX);
  const tx = Math.max(minX, Math.min(maxX, walkX));
  return {
    kind,
    targetX: tx,
    createdAt: now,
    expiresAt: now + ROOM_INTENT_TIMEOUT_MS,
    level,
    lookDir: 1, // la finestra con il mare è sulla parete destra sia nel quadro wide sia nel portrait
  };
}

export interface RoomIntentDecision {
  kind: "keep_walking" | "start_watch" | "start_play" | "start_sleep" | "start_cushion" | "start_nap" | "start_treat" | "start_sip" | "start_sniff" | "none";
  dir?: 1 | -1;
}

/** Decide se Nina/Buddy/Cookie deve ancora camminare verso l'oggetto o se è arrivato e può fare la sua azione. */
export function decideRoomIntentProgress(
  intent: RoomIntent | null,
  sim: { x: number; mode: string; sleeping: boolean; /** piano su cui sta; -1 = in volo fra due piani */ level?: number },
  now: number,
): RoomIntentDecision {
  if (!intent) return { kind: "none" };
  if (sim.sleeping) return { kind: "none" };
  if (sim.mode === "held" || sim.mode === "air" || sim.mode === "eat" || sim.mode === "game" || sim.mode === "session") {
    return { kind: "none" };
  }
  const dist = Math.abs(sim.x - intent.targetX);
  // Per la nanna (cestino) camminiamo semplice finché siamo vicini; per finestra/cuscini `walk` finisce in sit all'arrivo.
  const there = (sim.level ?? 0) === intent.level;
  const arrived = intent.kind === "basket"
    ? (dist <= ROOM_ARRIVE_EPSILON_PX + 18 || now >= intent.expiresAt || now - intent.createdAt >= 2600)
    : ((there && dist <= ROOM_ARRIVE_EPSILON_PX) || sim.mode !== "walk" || now >= intent.expiresAt);
  if (arrived) {
    if (intent.kind === "window") return { kind: "start_watch", dir: intent.lookDir };
    if (intent.kind === "basket") return { kind: "start_sleep" };
    if (intent.kind === "giftCushion") return { kind: "start_cushion" };
    if (intent.kind === "giftRest") return { kind: "start_nap" };
    if (intent.kind === "treat") return { kind: "start_treat" };
    if (intent.kind === "cup") return { kind: "start_sip", dir: intent.lookDir };
    if (intent.kind === "vase") return { kind: "start_sniff", dir: intent.lookDir };
    return { kind: "start_play" };
  }
  return { kind: "keep_walking" };
}

/** Frasi calde della finestra con vista mare (cambia con la specie, parla al femminile solo a Nina!). */
export const WINDOW_MARE_LINES: Record<"nina" | "buddy" | "cookie", string[]> = {
  nina: [
    "Guarda che bel mare, {nome}! Che luce rosa…",
    "Miao… da qui vedo le barchette sul mare!",
    "Mi siedo qui a guardare il tramonto con te, {nome}!",
  ],
  buddy: [
    "Bau! Che bel mare da guardare, {nome}!",
    "Vedo l'acqua luccicare laggiù, {nome}! Bau!",
    "Che vista bella dalla finestra, {nome}! Mi siedo qui!",
  ],
  cookie: [
    "Squittio… che mare tranquillo, {nome}! Naso che freme piano.",
    "Che luce dolce fuori dalla finestra, {nome}!",
    "Sto qui a vedere il mare coi miei occhioni!",
  ],
};
