// Regole pure del minigioco breve «Prendi il gomitolo 5 volte» (e varianti pallina/carota).
// Zero React, zero DOM: simulabile con clock finto, deterministico e testabile su Node in pochi millisecondi.
// Nessun timer che punisce, nessuna vita che finisce, nessun "game over": solo un traguardo festoso!

export type RoundPhase = "idle" | "playing" | "celebrating" | "done";

export interface RoundState {
  phase: RoundPhase;
  score: number;
  target: number;
  startedAt: number;
  lastPointAt: number;
  celebrateUntil: number;
  lastActivityAt: number;
  lastScoreToyX: number;
  lastScoreToyY: number;
  roundsCompleted: number;
  timedOut: boolean;
}

export const ROUND_TARGET = 5;
/** Cooldown minimo fra un punto e l'altro (~1,2 s) per non contare 5 volte sullo stesso rimbalzo. */
export const ROUND_POINT_COOLDOWN_MS = 1_200;
/** Dopo un punto occorre che il giocattolo si sia mosso di almeno 36 px (non tenerlo immobile sul muso!). */
export const ROUND_MIN_MOVE_FROM_LAST_PX = 36;
/** Dopo 60 s senza toccare/lanciare il giocattolo il round si chiude dolcemente in pausa. */
export const ROUND_IDLE_TIMEOUT_MS = 60_000;
/** Durata della festa al 5° punto (~3,2 secondi). */
export const ROUND_CELEBRATE_MS = 3_200;

export function createIdleRound(): RoundState {
  return {
    phase: "idle",
    score: 0,
    target: ROUND_TARGET,
    startedAt: 0,
    lastPointAt: -1e12,
    celebrateUntil: 0,
    lastActivityAt: 0,
    lastScoreToyX: -10_000,
    lastScoreToyY: -10_000,
    roundsCompleted: 0,
    timedOut: false,
  };
}

/** Avvia (o riavvia col tasto «Ancora!») un round da 5 punti. */
export function startRound(now: number, prev?: RoundState | null): RoundState {
  const base = prev ?? createIdleRound();
  return {
    phase: "playing",
    score: 0,
    target: ROUND_TARGET,
    startedAt: now,
    lastPointAt: now - ROUND_POINT_COOLDOWN_MS, // il primo contatto conta subito
    celebrateUntil: 0,
    lastActivityAt: now,
    lastScoreToyX: -10_000,
    lastScoreToyY: -10_000,
    roundsCompleted: base.roundsCompleted,
    timedOut: false,
  };
}

/** Ferma il round senza nessuna sconfitta o messaggio negativo (torna in `idle`). */
export function stopRound(prev: RoundState): RoundState {
  return { ...createIdleRound(), roundsCompleted: prev.roundsCompleted };
}

export function roundToyTitle(character: "nina" | "buddy" | "cookie"): string {
  if (character === "buddy") return "Prendi la pallina!";
  if (character === "cookie") return "Prendi la carota!";
  return "Prendi il gomitolo!";
}

export function roundToyNameLower(character: "nina" | "buddy" | "cookie"): string {
  if (character === "buddy") return "pallina";
  if (character === "cookie") return "carota";
  return "gomitolo";
}

export interface RoundContactOutcome {
  round: RoundState;
  scored: boolean;
  completed: boolean;
}

/**
 * Chiama a ogni fotogramma in cui c'è un contatto reale fra Nina/Buddy/Cookie e il giocattolo
 * (modalità `game`, NON quando dorme/è in mano `held`).
 * Conta +1 solo se passato il cooldown (~1,2s) e il giocattolo non è rimasto piantato sullo stesso pixel
 * dopo l'ultimo punto (basta spostarlo un po' o farlo rimbalzare via!).
 */
export function registerRoundContact(
  round: RoundState,
  now: number,
  toy: { x: number; y: number },
): RoundContactOutcome {
  if (round.phase !== "playing") return { round, scored: false, completed: false };
  if (now - round.lastPointAt < ROUND_POINT_COOLDOWN_MS) return { round, scored: false, completed: false };

  const moved = Math.hypot(toy.x - round.lastScoreToyX, toy.y - round.lastScoreToyY);
  if (moved < ROUND_MIN_MOVE_FROM_LAST_PX) {
    // Aggiorna solo l'attività (il bambino sta giocando), non regalare punti sullo stesso punto fermo.
    return { round: { ...round, lastActivityAt: now }, scored: false, completed: false };
  }

  const score = Math.min(round.target, round.score + 1);
  const nextScoreBase: RoundState = {
    ...round,
    score,
    lastPointAt: now,
    lastActivityAt: now,
    lastScoreToyX: toy.x,
    lastScoreToyY: toy.y,
  };

  if (score >= round.target) {
    return {
      round: {
        ...nextScoreBase,
        phase: "celebrating",
        celebrateUntil: now + ROUND_CELEBRATE_MS,
        roundsCompleted: round.roundsCompleted + 1,
        timedOut: false,
      },
      scored: true,
      completed: true,
    };
  }

  return { round: nextScoreBase, scored: true, completed: false };
}

/** Segnala che il bambino sta muovendo/trascinando il giocattolo: tiene vivo il round senza assegnare punti a vuoto. */
export function touchRoundActivity(round: RoundState, now: number): RoundState {
  if (round.phase !== "playing") return round;
  return { ...round, lastActivityAt: now };
}

/** Avanzamento temporale a tempo simulato (`now`): gestisce fine festa e chiusura dolce dopo inattività. */
export function tickRound(round: RoundState, now: number): RoundState {
  if (round.phase === "celebrating" && now >= round.celebrateUntil) {
    return { ...round, phase: "done" };
  }
  if (round.phase === "playing" && now - round.lastActivityAt >= ROUND_IDLE_TIMEOUT_MS) {
    return { ...round, phase: "done", timedOut: true };
  }
  return round;
}
