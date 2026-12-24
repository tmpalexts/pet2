// Logica pura «Un desiderio per volta» (Lotto 2A).
// Zero React, zero DOM, zero emoji asset: sceglie AL MASSIMO un desiderio concreto
// fra food / play / cuddle / rest, rispetta nanna, modali, pause e cooldown gentili.

import { APPETITE_THRESHOLD, REST_WISH_THRESHOLD } from "../../../../server/src/domain/needs";
import { BORED_AT } from "../../../../shared/animalMind";

export type WishKind = "food" | "play" | "cuddle" | "rest";

export const WISH_KINDS: readonly WishKind[] = ["food", "play", "cuddle", "rest"];

export type WishCharacter = "nina" | "buddy" | "cookie";

export interface WishPetStats {
  satiety: number;
  happiness: number;
  energy: number;
  sleeping: boolean;
}

export interface WishInnerNeeds {
  coccole: number;
  noia: number;
  curiosita?: number;
}

export interface WishPickContext {
  now: number;
  /** Cooldown globale dopo che un desiderio è stato appena esaudito (silenzio soddisfatto!). */
  cooldownUntil?: number;
  /** Cooldown individuali per non riproporre subito la stessa categoria ignorata. */
  kindCooldownUntil?: Partial<Record<WishKind, number>>;
  lastSatisfiedKind?: WishKind | null;
  lastSatisfiedAt?: number;
  lastOfferedKind?: WishKind | null;
  snoozeUntil?: number;
  mode?: string;
  mustGiveName?: boolean;
  chatOpen?: boolean;
  settingsOpen?: boolean;
  heldOrBusy?: boolean;
}

/** Modalità in cui il peluche sta facendo qualcosa di fisico/gioco: il fumetto non deve disturbare. */
const BUSY_MODES = new Set([
  "held", "air", "land", "eat", "game", "playtime", "sleep", "sleepRitual", "wake",
  "zoomies", "mischief", "scared", "angry", "chase", "stalk", "ball", "nap", "treat", "belly", "sick",
  "dizzy", "gulp", "drink", "care",
]);

const KIND_LABEL_ARIA: Record<WishKind, string> = {
  food: "ha voglia di pappa",
  play: "ha voglia di giocare",
  cuddle: "vuole una coccola",
  rest: "ha sonno e vorrebbe fare un pisolino",
};

const DEFAULT_NAMES: Record<WishCharacter, string> = { nina: "Nina", buddy: "Buddy", cookie: "Cookie" };

/** Frase corta in italiano da bambini (2–5 parole), senza emoji nel testo. */
export function wishPhrase(kind: WishKind, character: WishCharacter): string {
  if (kind === "food") return "Ho voglia di pappa";
  if (kind === "cuddle") return "Mi fai una coccola?";
  if (kind === "rest") return "Faccio un pisolino?";
  if (character === "buddy") return "Pallina? Dai gioca!";
  if (character === "cookie") return "Salta per la carota!";
  return "Gomitolo? Dai gioca!";
}

export function wishAriaLabel(kind: WishKind, character: WishCharacter, petName?: string): string {
  const nm = (petName || DEFAULT_NAMES[character]).trim() || DEFAULT_NAMES[character];
  return `${nm} ${KIND_LABEL_ARIA[kind]}. Tocca il fumetto per accontentar${character === "nina" ? "la" : "lo"} subito`;
}

export function wishActionFor(kind: WishKind): "feed" | "cuddle" | "play" | "sleep" {
  if (kind === "food") return "feed";
  if (kind === "cuddle") return "cuddle";
  if (kind === "rest") return "sleep";
  return "play";
}

/**
 * Sceglie UN SOLO desiderio (stringa `WishKind`) oppure `null` se non ce n'è uno sensato adesso.
 * Non punisce mai se ignorato, non si ripete identico subito dopo essere stato esaudito, non chiede
 * pappa o giochi mentre dorme.
 */
export function pickWish(
  state: WishPetStats,
  needs: WishInnerNeeds,
  context: WishPickContext,
  random: () => number = Math.random,
): WishKind | null {
  const now = context.now;
  if (state.sleeping) return null;
  if (context.mustGiveName || context.chatOpen || context.settingsOpen || context.heldOrBusy) return null;
  if (context.mode && BUSY_MODES.has(context.mode)) return null;
  if (typeof context.cooldownUntil === "number" && now < context.cooldownUntil) return null;

  const cands: { kind: WishKind; score: number }[] = [];

  if (state.satiety < APPETITE_THRESHOLD) {
    const score = 36 + (APPETITE_THRESHOLD - state.satiety) * 2.3;
    cands.push({ kind: "food", score });
  }

  if (state.energy < REST_WISH_THRESHOLD) {
    const score = 30 + (REST_WISH_THRESHOLD - state.energy) * 2.1 + (state.satiety >= APPETITE_THRESHOLD ? 7 : 0);
    cands.push({ kind: "rest", score });
  }

  if (needs.coccole >= 58 || state.happiness < 50) {
    const score =
      Math.max(0, needs.coccole - 40) * 0.95 +
      (state.happiness < 50 ? (50 - state.happiness) * 1.5 + 18 : 0);
    cands.push({ kind: "cuddle", score });
  }

  if ((needs.noia >= 50 || state.happiness < 58) && state.energy >= 36) {
    const score =
      Math.max(0, needs.noia - 38) * 0.95 +
      (state.happiness < 58 ? (58 - state.happiness) * 0.7 : 0);
    cands.push({ kind: "play", score });
  }

  /* annoiato, col cuore a posto: chiede di giocare, perché con le coccole la noia non passa */
  const play = cands.find((c) => c.kind === "play"), cuddle = cands.find((c) => c.kind === "cuddle");
  if (play && cuddle && needs.noia >= BORED_AT && state.happiness >= 50) play.score = Math.max(play.score, cuddle.score + 6);

  const viable = cands.filter((c) => {
    const kindCd = context.kindCooldownUntil?.[c.kind];
    if (typeof kindCd === "number" && now < kindCd) return false;
    return true;
  });

  if (viable.length === 0) return null;

  let best: WishKind | null = null;
  let bestScore = -Infinity;
  const rng = Number.isFinite(random()) ? random() : 0.5;
  for (let i = 0; i < viable.length; i++) {
    const c = viable[i]!;
    let s = c.score;
    if (context.lastSatisfiedKind === c.kind && typeof context.lastSatisfiedAt === "number" && now - context.lastSatisfiedAt < 20 * 60_000) {
      s -= 14;
    }
    if (context.lastOfferedKind === c.kind && typeof context.snoozeUntil === "number" && now < context.snoozeUntil) {
      s -= 40;
    }
    s += (i === 0 ? rng * 4 : (((rng * (i + 7) * 13) % 1 + 1) % 1) * 4);
    if (s > bestScore) { bestScore = s; best = c.kind; }
  }

  if (!best || bestScore < 25) return null;
  return best;
}

/** Durata naturale del fumetto prima di ritirarsi senza drammaticità (prosegue serena). */
export const WISH_DISPLAY_MS = 14_000;
/** Cooldown dopo un desiderio appena esaudito (momento di godersi il piacere!). */
export const WISH_FULFILLED_COOLDOWN_MS = 150_000;
/** Attesa gentile prima di riproporre un desiderio che è scaduto ignorato (zero capricci). */
export const WISH_IGNORED_SNOOZE_MS = 180_000;
/** Intervallo minimo di valutazione dei nuovi desideri (evita sfarfallii del fumetto). */
export const WISH_RECHECK_MS = 2_500;

export interface WishSlotState {
  current: WishKind | null;
  shownAt: number;
  cooldownUntil: number;
  lastSatisfiedKind: WishKind | null;
  lastSatisfiedAt: number;
  lastOfferedKind: WishKind | null;
  snoozeUntil: number;
  lastCheckAt: number;
  kindCooldownUntil: Partial<Record<WishKind, number>>;
}

export function createWishSlot(): WishSlotState {
  return {
    current: null,
    shownAt: 0,
    cooldownUntil: 0,
    lastSatisfiedKind: null,
    lastSatisfiedAt: 0,
    lastOfferedKind: null,
    snoozeUntil: 0,
    lastCheckAt: -999_999,
    kindCooldownUntil: {},
  };
}

/** Aggiorna lo slot desiderio ad intervalli controllati: ritorna il desiderio attivo (o null). */
export function stepWishSlot(
  slot: WishSlotState,
  state: WishPetStats,
  needs: WishInnerNeeds,
  ctx: Omit<WishPickContext, "cooldownUntil" | "lastSatisfiedKind" | "lastSatisfiedAt" | "lastOfferedKind" | "snoozeUntil" | "kindCooldownUntil">,
  random: () => number = Math.random,
): { wish: WishKind | null; slot: WishSlotState } {
  const now = ctx.now;
  const next: WishSlotState = {
    ...slot,
    kindCooldownUntil: { ...slot.kindCooldownUntil },
  };

  // Se c'è un desiderio aperto, resta visibile finché non è soddisfatto o scaduto con dolcezza.
  if (next.current !== null) {
    const mustHideNow =
      state.sleeping ||
      ctx.mustGiveName || ctx.chatOpen || ctx.settingsOpen || ctx.heldOrBusy ||
      Boolean(ctx.mode && BUSY_MODES.has(ctx.mode));
    if (mustHideNow) {
      next.kindCooldownUntil[next.current] = Math.max(next.kindCooldownUntil[next.current] ?? 0, now + 15_000);
      next.current = null;
      return { wish: null, slot: next };
    }
    if (now - next.shownAt >= WISH_DISPLAY_MS) {
      const expiredKind = next.current;
      next.snoozeUntil = now + WISH_IGNORED_SNOOZE_MS;
      next.lastOfferedKind = expiredKind;
      next.kindCooldownUntil[expiredKind] = now + WISH_IGNORED_SNOOZE_MS;
      next.current = null;
      next.lastCheckAt = now;
      return { wish: null, slot: next };
    }
    return { wish: next.current, slot: next };
  }

  if (now - next.lastCheckAt < WISH_RECHECK_MS && next.lastCheckAt > 0) {
    return { wish: null, slot: next };
  }
  next.lastCheckAt = now;
  const picked = pickWish(state, needs, {
    ...ctx,
    cooldownUntil: next.cooldownUntil,
    kindCooldownUntil: next.kindCooldownUntil,
    lastSatisfiedKind: next.lastSatisfiedKind,
    lastSatisfiedAt: next.lastSatisfiedAt,
    lastOfferedKind: next.lastOfferedKind,
    snoozeUntil: next.snoozeUntil,
  }, random);
  next.current = picked;
  if (picked) {
    next.shownAt = now;
    next.lastOfferedKind = picked;
  }
  return { wish: next.current, slot: next };
}

/** Registra che l'umano ha accontentato un desiderio: chiude il fumetto e avvia il cooldown felice. */
export function satisfyWishSlot(slot: WishSlotState, kind: WishKind | null, now: number): WishSlotState {
  const doneKind = kind ?? slot.current;
  return {
    ...slot,
    current: null,
    cooldownUntil: now + WISH_FULFILLED_COOLDOWN_MS,
    lastSatisfiedKind: doneKind,
    lastSatisfiedAt: now,
    kindCooldownUntil: doneKind
      ? { ...slot.kindCooldownUntil, [doneKind]: now + WISH_FULFILLED_COOLDOWN_MS }
      : { ...slot.kindCooldownUntil },
  };
}

/**
 * Piano di gratitudine speciale dopo un desiderio esaudito: usa SOLO modalità `Mode` e clip `ClipName`
 * realmente esistenti e calibrate per tutte le tre specie (nessun fotogramma nuovo, nessun `playbow` finto `Mode`).
 */
export type WishAfterMode = "sit" | "purr" | "knead" | "play" | "sleep";

export interface WishRewardPlan {
  kind: WishKind;
  /** Modalità di gioco vera da avviare subito dopo la reazione affettuosa. */
  primaryAction: "feed" | "cuddle" | "play" | "sleep";
  /** Clip speciale di gratitudine mostrata dopo l'azione principale (solo per food/cuddle; gioco/nanna hanno il loro). */
  bonusMode: WishAfterMode;
  bonusClip: "happy" | "love" | "purr" | "knead" | null;
  bonusMs: number;
  phrase: string;
  particle: "fish" | "bone" | "carrot" | "heart" | "star" | "yarn" | "ball";
}

export function wishRewardPlan(kind: WishKind, character: WishCharacter): WishRewardPlan {
  if (kind === "food") {
    return {
      kind,
      primaryAction: "feed",
      bonusMode: character === "nina" ? "knead" : "sit",
      bonusClip: character === "nina" ? "knead" : character === "buddy" ? "happy" : "love",
      bonusMs: 2400,
      phrase: character === "buddy"
        ? "Bau! Che bontà, {nome}! Sono felice!"
        : character === "cookie"
          ? "Carotina buona… naso che balla per te, {nome}!"
          : "Che pappa buona, {nome}! Ora fusa e zampette felici!",
      particle: character === "buddy" ? "bone" : character === "cookie" ? "carrot" : "fish",
    };
  }
  if (kind === "cuddle") {
    return {
      kind,
      primaryAction: "cuddle",
      bonusMode: "purr",
      bonusClip: "purr",
      bonusMs: 3000,
      phrase: character === "buddy"
        ? "Bau… che carezze belle, {nome}! Scodinzolo per te!"
        : character === "cookie"
          ? "Ti voglio bene, {nome}! Flop dolce vicino a te…"
          : "Miao… che belle coccole, {nome}! Fusa per te.",
      particle: "heart",
    };
  }
  if (kind === "rest") {
    return {
      kind,
      primaryAction: "sleep",
      bonusMode: "sleep",
      bonusClip: null,
      bonusMs: 0,
      phrase: "Nanna nella mia cuccia morbida… buonanotte, {nome}!",
      particle: "star",
    };
  }
  return {
    kind: "play",
    primaryAction: "play",
    bonusMode: "play",
    bonusClip: "happy",
    bonusMs: 3200,
    phrase: character === "buddy"
      ? "Bau! La nostra pallina, che festa, {nome}!"
      : character === "cookie"
        ? "Binky di gioia! Saltiamo, {nome}!"
        : "Preso! Il gomitolo è nostro, {nome}!",
    particle: character === "buddy" ? "ball" : character === "cookie" ? "carrot" : "yarn",
  };
}
