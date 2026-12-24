// Giochi già vinti prima che esistessero i premi: restano aperti a chi li giocava, per profilo e solo in questo browser.
// Si fotografano una volta sola: da lì in poi un gioco si apre soltanto con i punti di Legame.
// La «v2» è di quando si parte con la sola pallina: chi giocava già tiene tutto quello che aveva vinto fino a quel giorno.
import { canonicalGameId, GAME_IDS, type GameId } from "../../../../shared/gameCatalog";
import type { GameRecords } from "../play/gameRecords";

const KEY = "nina-giochi-aperti-v2", OLD_KEY = "nina-giochi-aperti-v1";

/** Converte una lista salvata senza perdere i giochi già aperti; segnala se serve riscriverla. */
function savedIds(raw: unknown): { ids: GameId[]; changed: boolean } | null {
  if (!Array.isArray(raw)) return null;
  const canonical = raw.map(canonicalGameId).filter((id): id is GameId => id !== null);
  const changed = raw.some((value) => typeof value !== "string" || canonicalGameId(value) !== value)
    || new Set(canonical).size !== canonical.length;
  return { ids: GAME_IDS.filter((id) => canonical.includes(id)), changed };
}

/** Legge l'elenco del profilo; se `raw` non ce l'ha ancora lo crea dai record di adesso e dall'elenco di prima (`before`). */
export function keptOpen(raw: unknown, profileId: string, records: GameRecords, before: unknown = null): { ids: GameId[]; all: Record<string, unknown>; fresh: boolean } {
  const all = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const saved = savedIds(all[profileId]);
  if (saved) return { ids: saved.ids, all: saved.changed ? { ...all, [profileId]: saved.ids } : all, fresh: saved.changed };
  const old = before && typeof before === "object" ? (before as Record<string, unknown>)[profileId] : null;
  const oldSaved = savedIds(old);
  const ids = GAME_IDS.filter((id) => (records.stelle[id] ?? 0) > 0 || oldSaved?.ids.includes(id));
  return { ids, all: { ...all, [profileId]: ids }, fresh: true };
}

const readAll = (key = KEY): unknown => JSON.parse(window.localStorage.getItem(key) ?? "{}");

/** «Ricomincia da capo»: si riparte dalla pallina. */
export function forgetKeptOpen(profileId: string): void {
  try {
    const { all } = keptOpen(readAll(), profileId, { stelle: {}, serie: 0, serieMax: 0 });
    window.localStorage.setItem(KEY, JSON.stringify({ ...all, [profileId]: [] }));
  } catch { /* memoria del browser non disponibile */ }
}

/* I grattini si annunciano una volta sola, anche a chi aveva già i punti quando sono arrivati. */
const BELLY_KEY = "nina-grattini-visti-v1";
/** Vero la prima volta che lo si chiede per quel profilo e quel peluche; da lì in poi falso. */
export function firstBellyNews(profileId: string, pet: string): boolean {
  if (!profileId) return false;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(BELLY_KEY) ?? "[]");
    const seen = Array.isArray(raw) ? raw : [], me = `${profileId}:${pet}`;
    if (seen.includes(me)) return false;
    window.localStorage.setItem(BELLY_KEY, JSON.stringify([...seen, me]));
    return true;
  } catch { return false; }
}

export function loadKeptOpen(profileId: string, records: GameRecords): GameId[] {
  if (!profileId) return []; /* profilo non ancora caricato */
  try {
    const { ids, all, fresh } = keptOpen(readAll(), profileId, records, readAll(OLD_KEY));
    if (fresh) window.localStorage.setItem(KEY, JSON.stringify(all));
    return ids;
  } catch { return []; }
}
