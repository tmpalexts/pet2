// Giochi già vinti prima che esistessero i premi: restano aperti a chi li giocava, per profilo e solo in questo browser.
// Si fotografano una volta sola: da lì in poi un gioco si apre soltanto con i punti di Legame.
import { GAME_IDS, type GameId } from "../../../../shared/gameCatalog";
import type { GameRecords } from "../play/gameRecords";

const KEY = "nina-giochi-aperti-v1";

/** Legge l'elenco del profilo; se `raw` non ce l'ha ancora lo crea dai record di adesso. */
export function keptOpen(raw: unknown, profileId: string, records: GameRecords): { ids: GameId[]; all: Record<string, unknown>; fresh: boolean } {
  const all = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const saved = all[profileId];
  if (Array.isArray(saved)) return { ids: GAME_IDS.filter((id) => saved.includes(id)), all, fresh: false };
  const ids = GAME_IDS.filter((id) => (records.stelle[id] ?? 0) > 0);
  return { ids, all: { ...all, [profileId]: ids }, fresh: true };
}

const readAll = (): unknown => JSON.parse(window.localStorage.getItem(KEY) ?? "{}");

/** «Ricomincia da capo»: si riparte dai due giochi preferiti. */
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
    const { ids, all, fresh } = keptOpen(readAll(), profileId, records);
    if (fresh) window.localStorage.setItem(KEY, JSON.stringify(all));
    return ids;
  } catch { return []; }
}
