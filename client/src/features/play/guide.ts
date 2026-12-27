// «Come si gioca» in due figure per gioco. Puro: qui ci sono solo le scene e chi le ha già imparate.
// Misure in larghezze del peluche: x dal centro della figura, y dal tappeto in su.
import { canonicalGameId, type GameId } from "../../../../shared/gameCatalog";
import { recordStars, type GameRecords } from "./gameRecords";
import type { CharacterId } from "../../engine/types";
import { parseGameDifficulty, type GameDifficulty } from "../../../../shared/gameDifficulty";

export type GuidePose = "sit" | "crouch" | "leap" | "run" | "walk" | "bat" | "bow" | "tug" | "happy" | "chew" | "peek" | "inBox" | "ballMouth" | "starMouth";
export type GuideProp = "ball" | "star" | "lure" | "rope" | "butterfly" | "puddle" | "cloth" | "cup" | "bone" | "slipper" | "tunnel";
/** Il gesto da fare: la manina si muove così e una freccia lo dice anche da ferma. */
export type GuideMove = "sides" | "up" | "down" | "away" | "throw" | "tap" | "still";

export interface GuideStep {
  caption: string;
  pet: { pose: GuidePose; x: number; y?: number; flip?: boolean };
  props?: readonly { kind: GuideProp; x: number; y?: number; w: number; rot?: number }[];
  /** punta del dito; assente = in questo momento non si tocca niente */
  hand?: { x: number; y: number; move: GuideMove };
  /** scintille intorno al peluche: sta andando bene così */
  happy?: boolean;
}

export const GUIDE: Record<GameId, readonly [GuideStep, GuideStep]> = {
  agguato: [
    { caption: "Muovi la piuma", pet: { pose: "crouch", x: -0.62 }, props: [{ kind: "lure", x: 0.62, y: 0.12, w: 0.5 }], hand: { x: 0.74, y: 0.62, move: "sides" } },
    { caption: "Salta? Scappa!", pet: { pose: "leap", x: -0.5, y: 0.2 }, props: [{ kind: "lure", x: 0.78, y: 0.34, w: 0.5 }], hand: { x: 0.9, y: 0.8, move: "away" } },
  ],
  pallina: [
    { caption: "Trascina e lancia", pet: { pose: "bow", x: 0.86, flip: true }, props: [{ kind: "ball", x: -0.95, y: 0.12, w: 0.42 }], hand: { x: -0.88, y: 0.32, move: "throw" } },
    { caption: "L'ha presa? Tocca!", pet: { pose: "run", x: -0.25 }, hand: { x: 0.52, y: 0.4, move: "tap" } },
  ],
  scatola: [
    { caption: "Passa qui davanti", pet: { pose: "inBox", x: -0.55 }, hand: { x: 0.6, y: 0.5, move: "sides" } },
    { caption: "Trema? Scappa via!", pet: { pose: "inBox", x: -0.7 }, hand: { x: 0.72, y: 0.8, move: "away" } },
  ],
  corda: [
    { caption: "Aspetta che la morda", pet: { pose: "crouch", x: -0.7 }, props: [{ kind: "rope", x: 0.46, w: 1.1 }], hand: { x: 1.02, y: 0.34, move: "still" } },
    { caption: "Poi avanti e indietro!", pet: { pose: "tug", x: -0.62 }, props: [{ kind: "rope", x: 0.6, y: 0.33, w: 1.35, rot: -5 }], hand: { x: 1.16, y: 0.54, move: "sides" } },
  ],
  farfalla: [
    { caption: "Falla scendere", pet: { pose: "sit", x: -0.72 }, props: [{ kind: "butterfly", x: 0.42, y: 0.5, w: 0.72 }], hand: { x: 0.62, y: 0.66, move: "down" } },
    { caption: "Salta? Vola su!", pet: { pose: "leap", x: -0.42, y: 0.12 }, props: [{ kind: "butterfly", x: 0.6, y: 0.86, w: 0.72 }], hand: { x: 0.82, y: 1.0, move: "up" } },
  ],
  nascondino: [
    { caption: "Si nasconde nel tunnel", pet: { pose: "walk", x: -0.9 }, props: [{ kind: "tunnel", x: 0.55, y: 0.04, w: 1.65 }], hand: { x: 0.55, y: 0.5, move: "still" } },
    { caption: "Esce a caso? Tocca!", pet: { pose: "peek", x: 0.55, y: 0.18 }, props: [{ kind: "tunnel", x: 0.55, y: 0.04, w: 1.65 }], hand: { x: 0.55, y: 0.65, move: "tap" }, happy: true },
  ],
  riporto: [
    { caption: "Trascina e lancia", pet: { pose: "bow", x: 0.86, flip: true }, props: [{ kind: "star", x: -0.95, y: 0.12, w: 0.5 }], hand: { x: -0.88, y: 0.32, move: "throw" } },
    { caption: "Te la porta? Prendila!", pet: { pose: "starMouth", x: -0.3 }, hand: { x: 0.06, y: 0.4, move: "tap" } },
  ],
  acqua: [
    { caption: "Strofina via l'acqua", pet: { pose: "bow", x: -0.92 }, props: [{ kind: "puddle", x: 0.5, y: -0.12, w: 1.5 }, { kind: "cloth", x: 0.5, y: -0.02, w: 0.8 }], hand: { x: 0.56, y: 0.42, move: "sides" } },
    { caption: "Arriva? Un tocco!", pet: { pose: "walk", x: -0.5 }, props: [{ kind: "puddle", x: 0.82, y: -0.12, w: 1.3 }], hand: { x: -0.36, y: 0.5, move: "tap" } },
  ],
  capricciosa: [
    { caption: "Alza la zampa?", pet: { pose: "bat", x: -0.4 }, props: [{ kind: "cup", x: 0.62, w: 0.6 }] },
    { caption: "Passa lì davanti!", pet: { pose: "sit", x: -0.72 }, props: [{ kind: "cup", x: 1.05, w: 0.6 }], hand: { x: 0.24, y: 0.62, move: "sides" }, happy: true },
  ],
  rosicchia: [
    { caption: "Pantofola? Toccala!", pet: { pose: "bow", x: -0.42 }, props: [{ kind: "slipper", x: 0.52, w: 0.74 }], hand: { x: 0.82, y: 0.24, move: "tap" } },
    { caption: "Osso? Lascialo a lui", pet: { pose: "chew", x: 0.05 }, happy: true },
  ],
};

const KEY = "nina-come-si-gioca-v1";
/** giochi rifatti da capo: le figure nuove si rivedono una volta anche se il vecchio gioco si conosceva */
const REDONE: readonly GameId[] = ["corda", "acqua", "nascondino", "riporto"];
const mark = (id: GameId) => id === "nascondino" ? "nascondino-4" : REDONE.includes(id) ? `${id}-2` : id;
type Store = Pick<Storage, "getItem" | "setItem">;
const local = (): Store | null => { try { return window.localStorage; } catch { return null; } };

function readAll(store: Store | null): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(store?.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch { return {}; }
}
const listOf = (all: Record<string, unknown>, profileId: string): string[] => {
  const v = all[profileId || "ospite"];
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").map((x) => {
    /* Il vecchio «percorsi» era la guida del vecchio gioco: diventa il nome base;
       le revisioni successive usano marcatori come «nascondino-4» e «riporto-2». */
    const id = canonicalGameId(x);
    return id && !x.includes("-") ? id : x;
  });
};

/** Le figure servono finché non si è segnato il primo punto in quel gioco; chi ha già vinto delle stelle lo conosce. */
const contextualMark = (id: GameId, character: CharacterId, difficulty: GameDifficulty): string =>
  `${character}:${parseGameDifficulty(difficulty)}:${mark(id)}`;

export function needsGuide(id: GameId, records: GameRecords, profileId: string, store: Store | null = local(), character?: CharacterId, difficulty?: GameDifficulty): boolean {
  const seen = listOf(readAll(store), profileId);
  const legacySeen = seen.includes(mark(id));
  const contextSeen = character && difficulty
    ? seen.includes(contextualMark(id, character, difficulty)) || (parseGameDifficulty(difficulty) === "normale" && legacySeen)
    : legacySeen;
  const known = character && difficulty
    ? recordStars(records, character, difficulty, id) > 0
    : (records.stelle[id] ?? 0) > 0;
  return (REDONE.includes(id) || !known) && !contextSeen;
}
export function rememberGuide(id: GameId, profileId: string, store: Store | null = local(), character?: CharacterId, difficulty?: GameDifficulty): void {
  const all = readAll(store), seen = listOf(all, profileId);
  const marker = character && difficulty ? contextualMark(id, character, difficulty) : mark(id);
  if (seen.includes(marker)) return;
  try { store?.setItem(KEY, JSON.stringify({ ...all, [profileId || "ospite"]: [...seen, marker] })); } catch { /* memoria del browser non disponibile: si rivedono la prossima volta */ }
}
