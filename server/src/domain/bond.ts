// Sistema «Legame» (Amicizia) — puro, senza Node/DOM/React, condiviso fra server e client.
// Regole non negoziabili:
// - Non scade e non cala stando lontani. Scende solo per la pastiglia (1 punto) e, se il punteggio di prima non torna
//   in tempo, per il castigo: `spendForPill` e `missDeadline`, regole in `shared/illness.ts`.
// - Un premio aperto resta aperto: vale il punteggio più alto raggiunto (`prizeScore`).
// - Salvato per personaggio (nina, buddy, cookie) e per profilo (nella colonna dedicata bond_json
//   di pet_profile_state): clearMemory che azzera brainJson NON tocca mai Legame né regali!
// - NON salvato in brainJson per quel preciso motivo.

import { BELLY_POINTS, GAME_POINTS } from "../../../shared/gameUnlocks";
import { GIFT_IDS, GIFT_POINTS, type RoomGiftId } from "../../../shared/roomGifts";
import { dayKey } from "../../../shared/today";
import { MAX_LATE, PILL_COST, type Owed } from "../../../shared/illness";

export type BondCharacter = "nina" | "buddy" | "cookie";
export type BondGiftId = RoomGiftId;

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
  round_complete: 8,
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

/** Punti che ogni peluche può dare in un giorno: i premi si conquistano nel tempo, non in un pomeriggio. */
export const DAILY_BOND_MAX = 20;

export interface BondEntryView {
  points: number;
  /** il punteggio che conta per i premi: non scende con la pastiglia */
  best: number;
  /** punti da recuperare dopo la pastiglia, null se è tutto a posto */
  owed: Owed | null;
  /** per oggi ha dato tutti i punti che poteva: si continua domani */
  dayFull: boolean;
  unlockedIds: BondGiftId[];
}

export type BondMapView = Record<BondCharacter, BondEntryView>;

export interface StoredBondData {
  points: Record<BondCharacter, number>;
  /** Timestamp ms delle ultime coccole che hanno già dato briciole di Legame (finestra 5 min). */
  recentCuddles: number[];
  /** Ultimo momento (ms) in cui un certo motivo ha dato bonus, per anti-doppione. */
  lastByReason: Record<string, number>;
  /** Punti già dati oggi da ognuno (`giorno` = `dayKey`). */
  oggi: { giorno: string; punti: Record<BondCharacter, number> };
  /** i punti veri, messi da parte mentre il codice di prova tiene aperti tutti i premi (shared/testCode.ts) */
  veri?: Record<BondCharacter, number>;
  /** punteggio dei premi già aperti, quando è più alto dei punti; `bestVeri` come `veri` */
  best?: Partial<Record<BondCharacter, number>>;
  bestVeri?: Partial<Record<BondCharacter, number>>;
  /** dopo la pastiglia: il punteggio a cui tornare e quante volte è scaduto il tempo */
  debiti?: Partial<Record<BondCharacter, { meta: number; ritardi: number }>>;
}

export interface BondGainResult {
  stored: StoredBondData;
  gained: number;
  /** falso solo per un doppione o una coccola di troppo; con i punti del giorno finiti resta vero (il Cuore sale lo stesso) */
  counted: boolean;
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
    oggi: { giorno: "", punti: { nina: 0, buddy: 0, cookie: 0 } },
  };
}

const PETS: readonly BondCharacter[] = ["nina", "buddy", "cookie"];
/** Il punteggio che apre i premi. */
export const prizeScore = (stored: StoredBondData, ch: BondCharacter): number => Math.max(stored.points[ch], stored.best?.[ch] ?? 0);

const givenToday = (stored: StoredBondData, ch: BondCharacter, nowMs: number): number =>
  stored.oggi.giorno === dayKey(nowMs) ? stored.oggi.punti[ch] : 0;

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
    const d = raw.oggi as { giorno?: unknown; punti?: Record<string, unknown> } | undefined;
    if (d && typeof d.giorno === "string" && d.punti && typeof d.punti === "object") {
      out.oggi = { giorno: d.giorno.slice(0, 10), punti: { nina: finiteNonNeg(d.punti.nina), buddy: finiteNonNeg(d.punti.buddy), cookie: finiteNonNeg(d.punti.cookie) } };
    }
    const v = raw.veri as Record<string, unknown> | undefined;
    if (v && typeof v === "object") out.veri = { nina: finiteNonNeg(v.nina), buddy: finiteNonNeg(v.buddy), cookie: finiteNonNeg(v.cookie) };
    for (const k of ["best", "bestVeri"] as const) {
      const r = raw[k] as Record<string, unknown> | undefined;
      const kept = Object.fromEntries(PETS.map((c) => [c, finiteNonNeg(r?.[c])]).filter(([, n]) => (n as number) > 0));
      if (Object.keys(kept).length) out[k] = kept;
    }
    const owed = raw.debiti as Record<string, { meta?: unknown; ritardi?: unknown } | undefined> | undefined;
    for (const c of PETS) {
      const meta = finiteNonNeg(owed?.[c]?.meta);
      if (meta > out.points[c]) out.debiti = { ...out.debiti, [c]: { meta, ritardi: Math.min(MAX_LATE, Math.floor(finiteNonNeg(owed?.[c]?.ritardi))) } };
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
  return (1 + unlockedGifts(points).length) as 1 | 2 | 3 | 4;
}

export function unlockedGifts(points: number): BondGiftId[] {
  const p = finiteNonNeg(points);
  return GIFT_IDS.filter((id) => p >= GIFT_POINTS[id]);
}

export function owedOf(stored: StoredBondData, ch: BondCharacter): Owed | null {
  const d = stored.debiti?.[ch];
  return d ? { left: Math.max(1, Math.ceil(d.meta - stored.points[ch])), late: d.ritardi } : null;
}

/** Toglie punti: i premi restano aperti, e il tetto di oggi si abbassa uguale, così si possono sempre recuperare. */
function takePoints(prev: StoredBondData, ch: BondCharacter, amount: number): StoredBondData {
  const lost = Math.min(amount, prev.points[ch]);
  return {
    ...prev,
    points: { ...prev.points, [ch]: Math.round((prev.points[ch] - lost) * 10) / 10 },
    best: { ...prev.best, [ch]: prizeScore(prev, ch) },
    oggi: { ...prev.oggi, punti: { ...prev.oggi.punti, [ch]: Math.max(0, prev.oggi.punti[ch] - lost) } },
  };
}

/** La pastiglia: costa un punto, e si torna al punteggio di prima. Chi è a zero la riceve lo stesso, e ne deve uno. */
export function spendForPill(prev: StoredBondData, character: BondCharacter): StoredBondData {
  const ch = asChar(character), old = prev.debiti?.[ch];
  const meta = Math.max(old?.meta ?? 0, Math.round(prev.points[ch]), PILL_COST);
  return { ...takePoints(prev, ch, PILL_COST), debiti: { ...prev.debiti, [ch]: { meta, ritardi: old?.ritardi ?? 0 } } };
}

/** Il tempo per recuperare è scaduto: un altro punto in meno, fino a `MAX_LATE` volte. Senza debito non succede niente. */
export function missDeadline(prev: StoredBondData, character: BondCharacter): StoredBondData {
  const ch = asChar(character), owed = prev.debiti?.[ch];
  if (!owed || owed.ritardi >= MAX_LATE) return prev;
  return { ...takePoints(prev, ch, 1), debiti: { ...prev.debiti, [ch]: { ...owed, ritardi: owed.ritardi + 1 } } };
}

export function bondViewFromStored(stored: StoredBondData, nowMs = 0): BondMapView {
  const make = (ch: BondCharacter): BondEntryView => ({
    points: Math.round(finiteNonNeg(stored.points[ch])),
    best: Math.round(prizeScore(stored, ch)),
    owed: owedOf(stored, ch),
    dayFull: givenToday(stored, ch, nowMs) >= DAILY_BOND_MAX,
    unlockedIds: unlockedGifts(prizeScore(stored, ch)),
  });
  return { nina: make("nina"), buddy: make("buddy"), cookie: make("cookie") };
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

/** Codice di prova: la prima volta apre tutti i premi a tutti e tre, la seconda rimette i punti di prima. */
export function toggleAllPrizes(prev: StoredBondData): { stored: StoredBondData; open: boolean } {
  const { veri, bestVeri, best, ...all } = prev;
  const { debiti: _forgiven, ...rest } = all; /* il codice azzera anche i punti da recuperare */
  if (veri) return { stored: { ...rest, points: { ...veri }, ...(bestVeri ? { best: bestVeri } : {}) }, open: false };
  const top = Math.max(...GAME_POINTS, ...GIFT_IDS.map((id) => GIFT_POINTS[id]), BELLY_POINTS);
  const up = (n: number) => Math.max(n, top);
  return { stored: { ...rest, veri: { ...prev.points }, ...(best ? { best, bestVeri: best } : {}), points: { nina: up(prev.points.nina), buddy: up(prev.points.buddy), cookie: up(prev.points.cookie) } }, open: true };
}

/**
 * Aggiunge punti Legame a UN personaggio specifico (mai a tutti insieme!).
 * - `cuddle: true`: rispetta il tetto morbido di coccole premiabili ogni 5 minuti (nessuna sottrazione!).
 * - mai più di `DAILY_BOND_MAX` punti al giorno per peluche: quelli in più non si danno.
 * - `dayPrize`: il premio per le tre cure di oggi; una volta sola al giorno, e non entra nel tetto.
 * - `reasonKey` + `cooldownMs`: impedisce che lo stesso evento conti due volte a pochi secondi di distanza.
 */
export function applyBondGainPure(
  prev: StoredBondData,
  character: BondCharacter,
  amount: number,
  opts: { nowMs?: number; cuddle?: boolean; feed?: boolean; reasonKey?: string; cooldownMs?: number; /** una volta al giorno, oltre il tetto */ dayPrize?: boolean } = {},
): BondGainResult {
  const nowMs = typeof opts.nowMs === "number" && Number.isFinite(opts.nowMs) ? opts.nowMs : 0;
  const next: StoredBondData = {
    points: { ...prev.points },
    recentCuddles: prev.recentCuddles.filter((t) => nowMs >= t || nowMs - t < CUDDLE_WINDOW_MS).filter((t) => nowMs - t < CUDDLE_WINDOW_MS),
    lastByReason: { ...prev.lastByReason },
    oggi: prev.oggi,
    ...(prev.veri ? { veri: prev.veri } : {}),
    ...(prev.best ? { best: prev.best } : {}),
    ...(prev.bestVeri ? { bestVeri: prev.bestVeri } : {}),
    ...(prev.debiti ? { debiti: { ...prev.debiti } } : {}),
  };
  const ch = asChar(character);
  const beforeUnlocked = unlockedGifts(prizeScore(next, ch));
  const wanted = Math.max(0, Math.round(finiteNonNeg(amount)));
  const none: BondGainResult = { stored: next, gained: 0, counted: false, unlockedNow: [] };

  if (wanted <= 0) return none;

  if (opts.cuddle) {
    next.recentCuddles = next.recentCuddles.filter((t) => nowMs - t < CUDDLE_WINDOW_MS);
    if (next.recentCuddles.length >= CUDDLE_MAX_REWARDED_IN_WINDOW) return none;
  }

  if (opts.reasonKey) {
    const last = next.lastByReason[opts.reasonKey] ?? -1e15;
    const cd = Math.max(0, opts.cooldownMs ?? 0);
    if (nowMs - last < cd || (opts.dayPrize && dayKey(last) === dayKey(nowMs))) return none;
    next.lastByReason[opts.reasonKey] = nowMs;
  }

  if (opts.feed && (opts.cooldownMs ?? 0) > 0) {
    const lastFeed = next.lastByReason["care:feed"] ?? -1e15;
    if (nowMs - lastFeed < (opts.cooldownMs as number)) return none;
    next.lastByReason["care:feed"] = nowMs;
  }

  const today = givenToday(next, ch, nowMs);
  const gained = opts.dayPrize ? wanted : Math.min(wanted, Math.max(0, DAILY_BOND_MAX - today));
  const giorno = dayKey(nowMs);
  next.oggi = { giorno, punti: { ...(next.oggi.giorno === giorno ? next.oggi.punti : { nina: 0, buddy: 0, cookie: 0 }), [ch]: today + (opts.dayPrize ? 0 : gained) } };
  next.points[ch] = Math.round((finiteNonNeg(next.points[ch]) + gained) * 10) / 10;
  if (opts.cuddle) next.recentCuddles = [...next.recentCuddles.slice(-15), nowMs];

  if (next.debiti?.[ch] && next.points[ch] >= next.debiti[ch]!.meta) delete next.debiti[ch]; /* recuperato: il castigo finisce */
  const afterUnlocked = unlockedGifts(prizeScore(next, ch));
  const unlockedNow = afterUnlocked.filter((g) => !beforeUnlocked.includes(g));
  return { stored: next, gained, counted: true, unlockedNow };
}
