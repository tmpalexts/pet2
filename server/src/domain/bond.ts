// Sistema «Legame» (Amicizia) — puro, senza Node/DOM/React, condiviso fra server e client.
// Regole non negoziabili:
// - Cresce SOLO: non scende MAI, non scade, niente streak da non perdere, nessun senso di colpa.
// - Salvato per personaggio (nina, buddy, cookie) e per profilo (nella colonna dedicata bond_json
//   di pet_profile_state): clearMemory che azzera brainJson NON tocca mai Legame né regali!
// - NON salvato in brainJson per quel preciso motivo.

import { GIFT_IDS, GIFT_POINTS } from "../../../shared/roomGifts";

export type BondCharacter = "nina" | "buddy" | "cookie";
export type BondGiftId = "cushion" | "toy" | "rest";

export const BOND_GIFT_IDS: readonly BondGiftId[] = GIFT_IDS;

/** Soglie generose: il primo round dei 5 punti completato (+18) sblocca subito il primo cuscino sul tappeto! */
export const BOND_THRESHOLDS: Readonly<Record<BondGiftId, number>> = GIFT_POINTS;

/** Briciole quotidiane (oltre ai bonus grossi di round e desideri esauditi). */
export const CARE_BOND = Object.freeze({ feed: 4, cuddle: 2 });

/** Bonus affettuoso quando si accontenta un desiderio chiesto davvero dal peluche. */
export const WISH_BOND_REASONS = ["wish_food", "wish_cuddle", "wish_play", "wish_rest", "round_complete", "game_palla", "game_sfida"] as const;
export type BondRewardReason = (typeof WISH_BOND_REASONS)[number];

export const REWARD_BOND_POINTS: Readonly<Record<BondRewardReason, number>> = Object.freeze({
  wish_food: 10,
  wish_cuddle: 10,
  wish_play: 12,
  wish_rest: 8,
  round_complete: 18,
  game_palla: 12,
  game_sfida: 12,
});

/** Cooldown anti-raffica/doppio click per non moltiplicare i punti dello stesso evento per sbaglio. */
export const REWARD_COOLDOWN_MS: Readonly<Record<BondRewardReason, number>> = Object.freeze({
  wish_food: 90_000,
  wish_cuddle: 90_000,
  wish_play: 90_000,
  wish_rest: 120_000,
  round_complete: 12_000,
  game_palla: 45_000,
  game_sfida: 12_000,
});

/** Coccole ravvicinate: al massimo 4 coccole su 5 minuti danno briciole di Legame (le altre restano coccole con cuoricini!). */
export const CUDDLE_WINDOW_MS = 5 * 60_000;
export const CUDDLE_MAX_REWARDED_IN_WINDOW = 4;
export const FEED_REWARD_MIN_GAP_MS = 25_000;

export interface BondEntryView {
  points: number;
  unlockedIds: BondGiftId[];
}

export type BondMapView = Record<BondCharacter, BondEntryView>;

export interface StoredBondData {
  points: Record<BondCharacter, number>;
  /** Timestamp ms delle ultime coccole che hanno già dato briciole di Legame (finestra 5 min). */
  recentCuddles: number[];
  /** Ultimo momento (ms) in cui un certo motivo ha dato bonus, per anti-doppione. */
  lastByReason: Record<string, number>;
}

export interface BondGainResult {
  stored: StoredBondData;
  gained: number;
  unlockedNow: BondGiftId[];
}

function finiteNonNeg(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
}

function asChar(c: unknown): BondCharacter {
  return c === "buddy" || c === "cookie" ? c : "nina";
}

export function createEmptyStoredBond(): StoredBondData {
  return {
    points: { nina: 0, buddy: 0, cookie: 0 },
    recentCuddles: [],
    lastByReason: {},
  };
}

export function parseStoredBond(json: string | null | undefined): StoredBondData {
  const out = createEmptyStoredBond();
  if (!json) return out;
  try {
    const raw = JSON.parse(json) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return out;
    const p = raw.points as Record<string, unknown> | undefined;
    if (p && typeof p === "object") {
      out.points.nina = finiteNonNeg(p.nina);
      out.points.buddy = finiteNonNeg(p.buddy);
      out.points.cookie = finiteNonNeg(p.cookie);
    }
    if (Array.isArray(raw.recentCuddles)) {
      out.recentCuddles = raw.recentCuddles
        .map((x) => finiteNonNeg(x))
        .filter((x) => x > 0)
        .slice(-32);
    }
    const lbr = raw.lastByReason as Record<string, unknown> | undefined;
    if (lbr && typeof lbr === "object") {
      for (const [k, v] of Object.entries(lbr)) {
        const n = finiteNonNeg(v);
        if (n > 0 && k.length <= 40) out.lastByReason[k] = n;
      }
    }
  } catch { /* JSON corrotto -> riparte da 0 senza mai crashare */ }
  return out;
}

export function serializeStoredBond(stored: StoredBondData): string {
  return JSON.stringify(stored);
}

export function bondLevel(points: number): 1 | 2 | 3 | 4 {
  const p = finiteNonNeg(points);
  if (p >= BOND_THRESHOLDS.rest) return 4;
  if (p >= BOND_THRESHOLDS.toy) return 3;
  if (p >= BOND_THRESHOLDS.cushion) return 2;
  return 1;
}

export function unlockedGifts(points: number): BondGiftId[] {
  const p = finiteNonNeg(points);
  const list: BondGiftId[] = [];
  if (p >= BOND_THRESHOLDS.cushion) list.push("cushion");
  if (p >= BOND_THRESHOLDS.toy) list.push("toy");
  if (p >= BOND_THRESHOLDS.rest) list.push("rest");
  return list;
}

export function bondViewFromStored(stored: StoredBondData): BondMapView {
  const make = (pts: number): BondEntryView => ({
    points: Math.round(finiteNonNeg(pts)),
    unlockedIds: unlockedGifts(pts),
  });
  return {
    nina: make(stored.points.nina),
    buddy: make(stored.points.buddy),
    cookie: make(stored.points.cookie),
  };
}

export function bondTitleIt(level: number): string {
  if (level >= 4) return "Migliori amici!";
  if (level === 3) return "Grandi amici";
  if (level === 2) return "Amici del cuore";
  return "Nuovi amici";
}

export function bondGiftName(gift: BondGiftId): string {
  if (gift === "cushion") return "Cuscino morbido della stanza";
  if (gift === "toy") return "Giocattolo speciale";
  return "Angolino del riposo";
}

/**
 * Aggiunge punti Legame a UN personaggio specifico (mai a tutti insieme!).
 * - `cuddle: true`: rispetta il tetto morbido di coccole premiabili ogni 5 minuti (nessuna sottrazione!).
 * - `reasonKey` + `cooldownMs`: impedisce che lo stesso evento conti due volte a pochi secondi di distanza.
 */
export function applyBondGainPure(
  prev: StoredBondData,
  character: BondCharacter,
  amount: number,
  opts: { nowMs?: number; cuddle?: boolean; feed?: boolean; reasonKey?: string; cooldownMs?: number } = {},
): BondGainResult {
  const nowMs = typeof opts.nowMs === "number" && Number.isFinite(opts.nowMs) ? opts.nowMs : 0;
  const next: StoredBondData = {
    points: { ...prev.points },
    recentCuddles: prev.recentCuddles.filter((t) => nowMs >= t || nowMs - t < CUDDLE_WINDOW_MS).filter((t) => nowMs - t < CUDDLE_WINDOW_MS),
    lastByReason: { ...prev.lastByReason },
  };
  const ch = asChar(character);
  const beforeUnlocked = unlockedGifts(next.points[ch]);
  let wanted = Math.max(0, Math.round(finiteNonNeg(amount)));

  if (wanted <= 0) return { stored: next, gained: 0, unlockedNow: [] };

  if (opts.cuddle) {
    next.recentCuddles = next.recentCuddles.filter((t) => nowMs - t < CUDDLE_WINDOW_MS);
    if (next.recentCuddles.length >= CUDDLE_MAX_REWARDED_IN_WINDOW) {
      return { stored: next, gained: 0, unlockedNow: [] };
    }
  }

  if (opts.reasonKey) {
    const last = next.lastByReason[opts.reasonKey] ?? -1e15;
    const cd = Math.max(0, opts.cooldownMs ?? 0);
    if (nowMs - last < cd) {
      return { stored: next, gained: 0, unlockedNow: [] };
    }
    next.lastByReason[opts.reasonKey] = nowMs;
  }

  if (opts.feed && (opts.cooldownMs ?? 0) > 0) {
    const lastFeed = next.lastByReason["care:feed"] ?? -1e15;
    if (nowMs - lastFeed < (opts.cooldownMs as number)) {
      return { stored: next, gained: 0, unlockedNow: [] };
    }
    next.lastByReason["care:feed"] = nowMs;
  }

  next.points[ch] = Math.round((finiteNonNeg(next.points[ch]) + wanted) * 10) / 10;
  wanted = next.points[ch];
  if (opts.cuddle) next.recentCuddles = [...next.recentCuddles.slice(-15), nowMs];

  const afterUnlocked = unlockedGifts(wanted);
  const unlockedNow = afterUnlocked.filter((g) => !beforeUnlocked.includes(g));
  return { stored: next, gained: Math.max(0, amount), unlockedNow };
}
