// Stelle migliori per gioco e serie di vittorie, per profilo. Vivono solo in questo browser (localStorage):
// il salvataggio del peluche non cambia formato. Letture sempre difensive.
import { canonicalGameId } from "../../../../shared/gameCatalog";
import { VITE_MAX, type SessionId, type SessionOutcome } from "./playSession";

const KEY = "nina-giochi-v1";

export interface GameRecords { stelle: Partial<Record<SessionId, number>>; serie: number; serieMax: number }
export const EMPTY_RECORDS: GameRecords = { stelle: {}, serie: 0, serieMax: 0 };

const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export function parseRecords(raw: unknown): GameRecords {
  if (!raw || typeof raw !== "object") return EMPTY_RECORDS;
  const o = raw as { stelle?: unknown; serie?: unknown; serieMax?: unknown };
  const src = (o.stelle && typeof o.stelle === "object" ? o.stelle : {}) as Record<string, unknown>;
  const stelle: GameRecords["stelle"] = {};
  /* Il vecchio ID viene convertito in lettura; se ci sono entrambe le chiavi vale il record migliore. */
  for (const [rawId, value] of Object.entries(src)) {
    const id = canonicalGameId(rawId);
    if (!id) continue;
    const n = int(value, VITE_MAX);
    if (n > 0) stelle[id] = Math.max(stelle[id] ?? 0, n);
  }
  const serie = int(o.serie, 9999);
  return { stelle, serie, serieMax: Math.max(serie, int(o.serieMax, 9999)) };
}

/** Vittoria: allunga la serie e tiene il record. Sconfitta: la serie riparte da zero. Pari: non cambia niente. */
export function applyResult(r: GameRecords, id: SessionId, esito: SessionOutcome, stars: number): GameRecords {
  if (esito === "pari") return r;
  if (esito === "persa") return { ...r, serie: 0 };
  const serie = r.serie + 1;
  return { stelle: { ...r.stelle, [id]: Math.max(r.stelle[id] ?? 0, int(stars, VITE_MAX)) }, serie, serieMax: Math.max(r.serieMax, serie) };
}

export function totalStars(r: GameRecords): number {
  return Object.values(r.stelle).reduce((a, b) => a + (b ?? 0), 0);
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
export function saveRecords(profileId: string, r: GameRecords): void {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [profileId || "ospite"]: r })); } catch { /* memoria del browser non disponibile */ }
}
