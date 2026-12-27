// Stelle migliori per gioco, personaggio e difficoltà, per profilo. Vivono solo in questo browser
// (localStorage): il salvataggio del peluche non cambia formato. I vecchi ID sono letti come Normale.
// Letture sempre difensive: un valore corrotto non impedisce di giocare.
import { canonicalGameId } from "../../../../shared/gameCatalog";
import { parseGameDifficulty, type GameDifficulty } from "../../../../shared/gameDifficulty";
import { VITE_MAX, type SessionId, type SessionOutcome } from "./playSession";

const KEY = "nina-giochi-v1";
const CHARACTERS = new Set(["nina", "buddy", "cookie"]);

export interface GameRecords {
  /** Chiave legacy `gioco` oppure `personaggio:difficoltà:gioco`. */
  stelle: Partial<Record<string, number>>;
  serie: number;
  serieMax: number;
}
export const EMPTY_RECORDS: GameRecords = { stelle: {}, serie: 0, serieMax: 0 };

export function gameRecordKey(character: string, difficulty: GameDifficulty, id: SessionId): string {
  return `${character}:${parseGameDifficulty(difficulty)}:${id}`;
}

/** Le stelle di un vecchio salvataggio appartengono al livello Normale, non a tutti i livelli. */
export function recordStars(r: GameRecords, character: string, difficulty: GameDifficulty, id: SessionId): number {
  const level = parseGameDifficulty(difficulty);
  const specific = r.stelle[gameRecordKey(character, level, id)] ?? 0;
  return level === "normale" ? Math.max(specific, r.stelle[id] ?? 0) : specific;
}

const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const legacyId = (rawId: string): string | null => canonicalGameId(rawId);
const contextualId = (rawId: string): string | null => {
  const parts = rawId.split(":");
  if (parts.length !== 3 || !CHARACTERS.has(parts[0]!)) return null;
  const level = parseGameDifficulty(parts[1] as GameDifficulty);
  const id = canonicalGameId(parts[2]!) ?? (parts[2] === "bagno" ? "bagno" : null);
  return id ? `${parts[0]}:${level}:${id}` : null;
};

export function parseRecords(raw: unknown): GameRecords {
  if (!raw || typeof raw !== "object") return EMPTY_RECORDS;
  const o = raw as { stelle?: unknown; serie?: unknown; serieMax?: unknown };
  const src = (o.stelle && typeof o.stelle === "object" ? o.stelle : {}) as Record<string, unknown>;
  const stelle: GameRecords["stelle"] = {};
  for (const [rawId, value] of Object.entries(src)) {
    const id = contextualId(rawId) ?? legacyId(rawId);
    if (!id) continue;
    const n = int(value, VITE_MAX);
    if (n > 0) stelle[id] = Math.max(stelle[id] ?? 0, n);
  }
  const serie = int(o.serie, 9999);
  return { stelle, serie, serieMax: Math.max(serie, int(o.serieMax, 9999)) };
}

/** Vittoria: allunga la serie e tiene il record. Sconfitta: la serie riparte da zero. Pari: non cambia niente. */
export function applyResult(r: GameRecords, id: SessionId, esito: SessionOutcome, stars: number, character?: string, difficulty?: GameDifficulty): GameRecords {
  if (esito === "pari") return r;
  if (esito === "persa") return { ...r, serie: 0 };
  const serie = r.serie + 1;
  const key = character && difficulty ? gameRecordKey(character, difficulty, id) : id;
  const previous = character && difficulty && parseGameDifficulty(difficulty) === "normale"
    ? Math.max(r.stelle[key] ?? 0, r.stelle[id] ?? 0)
    : r.stelle[key] ?? 0;
  return { stelle: { ...r.stelle, [key]: Math.max(previous, int(stars, VITE_MAX)) }, serie, serieMax: Math.max(r.serieMax, serie) };
}

export function totalStars(r: GameRecords): number {
  return Object.values(r.stelle).reduce<number>((a, b) => a + (b ?? 0), 0);
}

function readAll(): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch { return {}; }
}
export function loadRecords(profileId: string): GameRecords {
  return parseRecords(readAll()[profileId || "ospite"]);
}
/** «Ricomincia da capo»: niente stelle né serie di prima. */
export function clearRecords(profileId: string): void { saveRecords(profileId, EMPTY_RECORDS); }
export function saveRecords(profileId: string, r: GameRecords): boolean {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [profileId || "ospite"]: r })); return true; } catch { return false; /* memoria del browser non disponibile */ }
}
