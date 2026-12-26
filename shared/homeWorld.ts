/* Mondo della casa (v23): oggetti lasciati in giro, sporco della toilette, rabbia da bisogni,
 * crescita giorno per giorno. Modulo PURO e condiviso (client e server): nessun DOM, nessun React.
 * Vive dentro la mente animale (campo opzionale `mondo`), quindi viene salvato con animalSync. */

import { parseLoan, type Loan } from "./gameLoan";
import { healthy, parseHealth, type Health } from "./illness";
import type { PetId } from "./gameCatalog";
import { createMemoryAlbum, parseMemoryAlbum, type MemoryAlbum } from "./memoryAlbum";
import { parseGameDifficulty, type GameDifficulty } from "./gameDifficulty";
import { parsePreferences, type PetPreferences } from "./personalPreferences";
import { isCollectionItem, normalizeCollectionSelection, uniqueCollectionItems, unlockedCollectionItems, type CollectionItemId } from "./collection";
import { parseDailyGoals, type DailyGoal } from "./dailyGoals";

export type ObjState = "up" | "fallen" | "broken";
export type ObjId = "tazza" | "vaso";

export interface WorldObject { id: ObjId; state: ObjState; }
export interface Mess { id: number; kind: "pipi"; x: number; }

export interface WorldState {
  objects: WorldObject[];
  messes: Mess[];
  /** true = arrabbiato per i bisogni: sotto 20 finché non si recupera (esce sopra 25). */
  arrabbiatoBisogni: boolean;
  nextMessId: number;
  /** epoch ms del primo giorno con il peluche (0 = non ancora). */
  primoGiornoMs: number;
  /** cure fatte nel giorno corrente (pappa, coccole, gioco). */
  cureOggi: number;
  /** giorno (1-based) a cui si riferiscono cureOggi. */
  giornoCorrente: number;
  /** ultimo giorno (1-based) in cui le cure hanno già dato i loro punti (0 = mai) */
  premioCure: number;
  /** oggetti rotti dalla rabbia (per il diario). */
  danniTotali: number;
  /** secondi accumulati dalla rabbia dall'ultimo danno. */
  dannoTimer: number;
  /** epoch ms dell'ultima pipì (0 = mai): al massimo una al giorno (shared/bathroom.ts). */
  ultimaPipi: number;
  /** il gioco chiuso preso in prestito, e in che giorno (shared/gameLoan.ts). */
  prestito: Loan | null;
  /** di ogni peluche: torti, malattia e tempo per recuperare i punti della pastiglia (shared/illness.ts). Assente = sta bene. */
  salute: Partial<Record<PetId, Health>>;
  /** nuovi campi opzionali: i salvataggi precedenti restano leggibili senza migrazione distruttiva. */
  difficolta?: Partial<Record<PetId, GameDifficulty>>;
  album?: MemoryAlbum;
  preferenze?: Partial<Record<PetId, PetPreferences>>;
  obiettivi?: DailyGoal[];
  decorScelti?: Partial<Record<PetId, CollectionItemId[]>>;
  /** ID estetici già sbloccati: non dipendono dalla finestra dei goal salvati. */
  decorSbloccati?: Partial<Record<PetId, CollectionItemId[]>>;
}

/* Dove stanno (panca bassa, panca alta, o ai bordi del tappeto) lo decide `client/src/engine/roomLevels.ts`. */
export const WORLD_OBJECTS: { id: ObjId; label: string }[] = [
  { id: "tazza", label: "Tazza" },
  { id: "vaso", label: "Vaso" },
];
/** Misure degli oggetti in proporzione al peluche (larghezza e altezza), così su PC non restano minuscoli. */
export const WORLD_OBJECT_SIZE: Record<ObjId, { w: number; h: number }> = {
  tazza: { w: 0.58, h: (0.58 * 297) / 320 },
  vaso: { w: 0.36, h: (0.36 * 539) / 260 },
};
export const WORLD_OBJECT_EDGE = 4;

/** Spazio occupato a terra da un oggetto in piedi: il peluche non ci entra. */
export function homeObjectBlock(w: WorldState | undefined, id: ObjId, petW: number): number {
  if (!w?.objects.some((o) => o.id === id && o.state === "up")) return 0;
  return WORLD_OBJECT_SIZE[id].w * petW + WORLD_OBJECT_EDGE;
}
export const ANGER_ENTER_AT = 20;
export const ANGER_EXIT_AT = 25;
export const CARE_GOAL = 3;
/** Punti di Legame alla terza cura del giorno, in più dei soliti e oltre il tetto di ogni giorno. */
export const CARE_PRIZE = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Chi non pulisce non trova la stanza invasa: ne resta una sola. */
const MAX_MESSES = 1;
/** ID salvabili senza perdere precisione anche da input estremi. */
const MAX_MESS_ID = Number.MAX_SAFE_INTEGER - 1;

export function createWorld(nowMs: number): WorldState {
  return {
    objects: WORLD_OBJECTS.map((o) => ({ id: o.id, state: "up" as ObjState })),
    messes: [],
    arrabbiatoBisogni: false,
    nextMessId: 1,
    primoGiornoMs: nowMs,
    cureOggi: 0,
    giornoCorrente: 1,
    premioCure: 0,
    danniTotali: 0,
    dannoTimer: 0,
    ultimaPipi: 0,
    prestito: null,
    salute: {},
    difficolta: {},
    album: createMemoryAlbum(),
    preferenze: {},
    obiettivi: [],
    decorScelti: {},
    decorSbloccati: {},
  };
}

function parseAllHealth(raw: unknown): WorldState["salute"] {
  const o = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const out: WorldState["salute"] = {};
  for (const pet of ["nina", "buddy", "cookie"] as const) if (o[pet]) out[pet] = parseHealth(o[pet]);
  return out;
}
export const healthOf = (w: WorldState | null | undefined, pet: PetId): Health => w?.salute[pet] ?? healthy();
export const withHealth = (w: WorldState, pet: PetId, health: Health): WorldState => ({ ...w, salute: { ...w.salute, [pet]: health } });

/** Lettura tollerante (JSON corrotto, campi mancanti, valori fuori scala): torna sempre un mondo valido. */
export function parseWorld(raw: unknown, nowMs: number): WorldState {
  const base = createWorld(nowMs);
  let obj: Record<string, unknown> = {};
  if (typeof raw === "string") {
    try { const p = JSON.parse(raw); if (p && typeof p === "object") obj = p as Record<string, unknown>; } catch { obj = {}; }
  } else if (raw && typeof raw === "object") obj = raw as Record<string, unknown>;
  const num = (k: string, fb: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const v = obj[k];
    return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;
  };
  const count = (k: string, fb: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const v = obj[k];
    return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fb;
  };
  const objectsRaw = Array.isArray(obj.objects) ? obj.objects : [];
  const objects = WORLD_OBJECTS.map((def) => {
    const found = objectsRaw.find((o) => o && typeof o === "object" && (o as { id?: unknown }).id === def.id) as { state?: unknown } | undefined;
    const st = found && (found.state === "fallen" || found.state === "broken" || found.state === "up") ? found.state : "up";
    return { id: def.id, state: st as ObjState };
  });
  const messesRaw = Array.isArray(obj.messes) ? obj.messes : [];
  const messes: Mess[] = messesRaw.flatMap((m) => {
    if (!m || typeof m !== "object") return [];
    const r = m as { id?: unknown; kind?: unknown; x?: unknown };
    if (typeof r.id !== "number" || !Number.isFinite(r.id) || r.kind !== "pipi" || typeof r.x !== "number" || !Number.isFinite(r.x)) return [];
    return [{ id: Math.min(MAX_MESS_ID, Math.max(1, Math.floor(r.id))), kind: "pipi" as const, x: Math.min(1, Math.max(0, r.x)) }];
  }).slice(-MAX_MESSES);
  const nextMessId = Math.min(MAX_MESS_ID, Math.max(1, count("nextMessId", 1), ...messes.map((mess) => mess.id + 1)));
  const album = parseMemoryAlbum(obj.album);
  const obiettivi = parseGoals(obj.obiettivi);
  /* La migrazione legge anche i goal prima del prune: se un vecchio salvataggio
     aveva già completato una decorazione, lo sblocco viene conservato. */
  const rawGoals = Array.isArray(obj.obiettivi) ? obj.obiettivi as DailyGoal[] : [];
  return {
    objects,
    messes,
    arrabbiatoBisogni: obj.arrabbiatoBisogni === true,
    nextMessId,
    primoGiornoMs: Math.floor(num("primoGiornoMs", base.primoGiornoMs, 0)),
    cureOggi: count("cureOggi", 0, 0, 999),
    giornoCorrente: count("giornoCorrente", 1, 1, 100000),
    premioCure: count("premioCure", 0, 0, 100000),
    danniTotali: count("danniTotali", 0, 0, 100000),
    dannoTimer: num("dannoTimer", 0, 0, 1e6),
    ultimaPipi: num("ultimaPipi", 0),
    prestito: parseLoan(obj.prestito),
    salute: parseAllHealth(obj.salute),
    difficolta: parseDifficulties(obj.difficolta),
    album,
    preferenze: parseAllPreferences(obj.preferenze),
    obiettivi,
    decorScelti: parseSelectedDecor(obj.decorScelti),
    decorSbloccati: parseDecorUnlocked(obj.decorSbloccati, [...rawGoals, ...obiettivi]),
  };
}

function parseDifficulties(raw: unknown): WorldState["difficolta"] {
  const out: NonNullable<WorldState["difficolta"]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    const value = (raw as Record<string, unknown>)[pet];
    if (value !== undefined) out[pet] = parseGameDifficulty(value);
  }
  return out;
}

function parseAllPreferences(raw: unknown): WorldState["preferenze"] {
  const out: NonNullable<WorldState["preferenze"]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    const value = (raw as Record<string, unknown>)[pet];
    if (value !== undefined) out[pet] = parsePreferences(value, pet);
  }
  return out;
}

function parseGoals(raw: unknown): DailyGoal[] {
  return parseDailyGoals(raw);
}

function parseSelectedDecor(raw: unknown): WorldState["decorScelti"] {
  const out: NonNullable<WorldState["decorScelti"]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    const value = (raw as Record<string, unknown>)[pet];
    if (!Array.isArray(value)) continue;
    out[pet] = normalizeCollectionSelection(value.filter(isCollectionItem));
  }
  return out;
}

function parseDecorUnlocked(raw: unknown, goals: readonly DailyGoal[]): NonNullable<WorldState["decorSbloccati"]> {
  const out: NonNullable<WorldState["decorSbloccati"]> = {};
  const saved = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    const value = Array.isArray(saved[pet]) ? saved[pet] : [];
    const unlocked = unlockedCollectionItems(0, goals, pet, uniqueCollectionItems(value));
    if (unlocked.length > 0) out[pet] = unlocked;
  }
  return out;
}

/**
 * Merge di una sync fra due versioni della casa. I vecchi client non conoscono i nuovi
 * campi: i valori mancanti vengono conservati, mentre gli eventi e i progressi si uniscono.
 * La salute resta gestita separatamente dal merge temporale di `illness.ts`.
 */
export function mergeWorldForSync(
  saved: WorldState | null | undefined,
  incoming: WorldState | null | undefined,
  nowMs: number,
): WorldState {
  if (!incoming) return saved ? parseWorld(saved, nowMs) : createWorld(nowMs);
  const next = parseWorld(incoming, nowMs);
  if (!saved) return next;
  const previous = parseWorld(saved, nowMs);
  const pets = ["nina", "buddy", "cookie"] as const;

  const difficolta: NonNullable<WorldState["difficolta"]> = { ...previous.difficolta };
  const preferenze: NonNullable<WorldState["preferenze"]> = { ...previous.preferenze };
  const decorScelti: NonNullable<WorldState["decorScelti"]> = { ...previous.decorScelti };
  const decorSbloccati: NonNullable<WorldState["decorSbloccati"]> = { ...previous.decorSbloccati };
  for (const pet of pets) {
    if (next.difficolta?.[pet] !== undefined) difficolta[pet] = next.difficolta[pet];
    const oldPreference = previous.preferenze?.[pet];
    const newPreference = next.preferenze?.[pet];
    if (newPreference && oldPreference) {
      preferenze[pet] = {
        ...newPreference,
        food: newPreference.foodKnown ? newPreference.food : oldPreference.foodKnown ? oldPreference.food : newPreference.food,
        game: newPreference.gameKnown ? newPreference.game : oldPreference.gameKnown ? oldPreference.game : newPreference.game,
        foodKnown: newPreference.foodKnown || oldPreference.foodKnown,
        gameKnown: newPreference.gameKnown || oldPreference.gameKnown,
      };
    } else if (newPreference) preferenze[pet] = newPreference;
    if (next.decorScelti?.[pet] !== undefined) decorScelti[pet] = next.decorScelti[pet];
  }

  /* La finestra ordinaria conserva i momenti più recenti, non l'ordine arbitrario
     dei due client. Traguardi e ricevute si uniscono senza essere troncati. */
  const albumEntries = [...(previous.album?.entries ?? []), ...(next.album?.entries ?? [])]
    .sort((a, b) => a.at - b.at);
  const album = parseMemoryAlbum({
    entries: albumEntries,
    milestones: [...(previous.album?.milestones ?? []), ...(next.album?.milestones ?? [])],
    receipts: [...(previous.album?.receipts ?? []), ...(next.album?.receipts ?? [])],
  });
  const obiettivi = parseDailyGoals([...(previous.obiettivi ?? []), ...(next.obiettivi ?? [])]);
  for (const pet of pets) {
    const permanent = uniqueCollectionItems([
      ...(previous.decorSbloccati?.[pet] ?? []),
      ...(next.decorSbloccati?.[pet] ?? []),
    ]);
    const unlocked = unlockedCollectionItems(0, obiettivi, pet, permanent);
    if (unlocked.length > 0) decorSbloccati[pet] = unlocked;
  }
  return { ...next, difficolta, preferenze, decorScelti, decorSbloccati, album, obiettivi };
}

export function withDifficulty(w: WorldState, pet: PetId, level: GameDifficulty): WorldState {
  return { ...w, difficolta: { ...w.difficolta, [pet]: level } };
}

/** Il peluche è arrabbiato per i bisogni? Entra sotto 20, esce solo quando recuperi (sopra 25). */
export function bisogniArrabbiato(prevLatch: boolean, needs: { satiety: number; happiness: number; energy: number }): boolean {
  const min = Math.min(needs.satiety, needs.happiness, needs.energy);
  if (prevLatch) return min < ANGER_EXIT_AT;
  return min < ANGER_ENTER_AT;
}

/** Oggetto lasciato cadere (dispetto o rabbia). Solo se è in piedi. */
export function knockObject(w: WorldState, id: ObjId, how: "fallen" | "broken"): WorldState {
  const cur = w.objects.find((o) => o.id === id);
  if (!cur || cur.state !== "up") return w;
  return {
    ...w,
    objects: w.objects.map((o) => (o.id === id ? { ...o, state: how } : o)),
    danniTotali: how === "broken" ? w.danniTotali + 1 : w.danniTotali,
  };
}

/** Rimette a posto un singolo oggetto (il giocatore lo tocca). */
export function repairObject(w: WorldState, id: ObjId): WorldState {
  return { ...w, objects: w.objects.map((o) => (o.id === id ? { ...o, state: "up" as ObjState } : o)) };
}

export function addMess(w: WorldState, x: number): WorldState {
  const savedNext = Number.isFinite(w.nextMessId) ? Math.max(1, Math.floor(w.nextMessId)) : 1;
  const nextMessId = Math.min(MAX_MESS_ID, Math.max(savedNext, ...w.messes.map((mess) => Number.isFinite(mess.id) ? mess.id + 1 : 1), 1));
  const px = Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
  const messes = [...w.messes, { id: nextMessId, kind: "pipi" as const, x: px }].slice(-MAX_MESSES);
  return { ...w, messes, nextMessId: Math.min(MAX_MESS_ID, nextMessId + 1) };
}

/** Gli è scappata: la lascia sul tappetino, e per oggi basta. */
export function relieve(w: WorldState, x: number, nowMs: number): WorldState {
  return { ...addMess(w, x), ultimaPipi: nowMs };
}

export function cleanMesses(w: WorldState): WorldState {
  return w.messes.length ? { ...w, messes: [] } : w;
}

/** Rabbia da bisogni: ogni ~20–30 s butta giù un oggetto ancora in piedi (oppure lo rompe).
 * Con `breaks` falso (Buddy) non tocca la stanza: `due` dice solo che è il momento di sfogarsi in un altro modo. */
export function tickAngerDamage(w: WorldState, dtSeconds: number, rnd: () => number, breaks = true): { world: WorldState; knocked: ObjId | null; due?: boolean } {
  if (!w.arrabbiatoBisogni) return { world: w.dannoTimer === 0 ? w : { ...w, dannoTimer: 0 }, knocked: null };
  const timer = w.dannoTimer + dtSeconds;
  const threshold = 20 + rnd() * 10;
  if (timer < threshold) return { world: { ...w, dannoTimer: timer }, knocked: null };
  if (!breaks) return { world: { ...w, dannoTimer: 0 }, knocked: null, due: true };
  const up = w.objects.filter((o) => o.state === "up");
  if (up.length === 0) return { world: { ...w, dannoTimer: 0 }, knocked: null };
  const pick = up[Math.min(up.length - 1, Math.floor(rnd() * up.length))]!;
  return { world: { ...knockObject(w, pick.id, "broken"), dannoTimer: 0 }, knocked: pick.id };
}

/** I giorni cambiano a mezzanotte, come per tutto quello che capita una volta al giorno (`today.ts`). */
const calendarDay = (ms: number): number => { const d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS); };
export function dayNumber(nowMs: number, primoMs: number): number {
  if (!primoMs || nowMs < primoMs) return 1;
  return calendarDay(nowMs) - calendarDay(primoMs) + 1;
}

/** Crescita: giorno per giorno. */
export function growthStage(day: number): "Cucciolo" | "Giovane" | "Adulto" {
  if (day >= 10) return "Adulto";
  if (day >= 3) return "Giovane";
  return "Cucciolo";
}

/** Registra una cura (pappa, coccola, gioco). Il giorno dopo si riparte da zero. */
export function registerCare(w: WorldState, nowMs: number): WorldState {
  const day = dayNumber(nowMs, w.primoGiornoMs);
  return { ...w, giornoCorrente: day, cureOggi: Math.min(999, (day === w.giornoCorrente ? w.cureOggi : 0) + 1) };
}

export function goalToday(w: WorldState): { done: number; goal: number } {
  return { done: Math.min(w.cureOggi, CARE_GOAL), goal: CARE_GOAL };
}

/** Cure da mostrare nel giorno `day`, e se i loro punti sono già arrivati. Le cure di ieri oggi non si vedono più. */
export function careCard(w: WorldState, day: number): { done: number; goal: number; paid: boolean } {
  const { done, goal } = goalToday(w);
  return { done: day === w.giornoCorrente ? done : 0, goal, paid: w.premioCure === day };
}
/** Tre cure fatte e punti ancora da prendere. */
export const carePrizeDue = (w: WorldState, day: number): boolean => { const c = careCard(w, day); return c.done >= c.goal && !c.paid; };
export const carePrizeTaken = (w: WorldState, day: number): WorldState => ({ ...w, premioCure: day });
