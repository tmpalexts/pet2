/* Preferenze personali scoperte giocando e mangiando.
 * Non sono rivelate all'inizio e non producono penalità. Modulo puro. */

import { FAVORITE_GAMES, gameLabel, plays, type GameId, type PetId } from "./gameCatalog";

export type PetFood = "pesce" | "osso" | "carota";

export interface PetPreferences {
  food: PetFood;
  game: GameId;
  foodKnown: boolean;
  gameKnown: boolean;
  /** Vittorie per gioco, non una deduzione su emozioni o gusti reali. */
  gameWins?: Partial<Record<GameId, number>>;
  /** Generazione di reset, impedisce a una vecchia scheda di ripristinare i conteggi. */
  habitEpoch?: number;
}

export const DEFAULT_PREFERENCES: Readonly<Record<PetId, PetPreferences>> = {
  nina: { food: "pesce", game: FAVORITE_GAMES.nina[0], foodKnown: false, gameKnown: false },
  buddy: { food: "osso", game: FAVORITE_GAMES.buddy[0], foodKnown: false, gameKnown: false },
  cookie: { food: "carota", game: FAVORITE_GAMES.cookie[0], foodKnown: false, gameKnown: false },
};

export const FOOD_LABEL: Readonly<Record<PetFood, string>> = {
  pesce: "pesciolino",
  osso: "ossetto",
  carota: "carotina",
};

const FOODS: readonly PetFood[] = ["pesce", "osso", "carota"];

function objectOf(raw: unknown): Record<string, unknown> {
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    } catch { /* preferenze vuote */ }
    return {};
  }
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
}

export function parsePreferences(raw: unknown, pet: PetId): PetPreferences {
  const base = DEFAULT_PREFERENCES[pet];
  const r = objectOf(raw);
  const food: PetFood = FOODS.includes(r.food as PetFood) ? r.food as PetFood : base.food;
  const game = typeof r.game === "string" && plays(pet, r.game as GameId) ? r.game as GameId : base.game;
  const wins: Partial<Record<GameId, number>> = {};
  if (r.gameWins && typeof r.gameWins === "object" && !Array.isArray(r.gameWins)) {
    for (const [id, value] of Object.entries(r.gameWins)) {
      if (plays(pet, id as GameId) && typeof value === "number" && Number.isFinite(value) && value > 0) wins[id as GameId] = Math.min(999999, Math.floor(value));
    }
  }
  const epoch = typeof r.habitEpoch === "number" && Number.isFinite(r.habitEpoch) && r.habitEpoch > 0 ? Math.min(Number.MAX_SAFE_INTEGER - 1, Math.floor(r.habitEpoch)) : 0;
  return { food, game, foodKnown: r.foodKnown === true, gameKnown: r.gameKnown === true, ...(Object.keys(wins).length ? { gameWins: wins } : {}), ...(epoch ? { habitEpoch: epoch } : {}) };
}

/** Dopo un pasto reale si scopre il cibo che il personaggio predilige. */
export function discoverFood(raw: PetPreferences | undefined, pet: PetId, food: PetFood = DEFAULT_PREFERENCES[pet].food): PetPreferences {
  const current = parsePreferences(raw, pet);
  const chosen = FOODS.includes(food) ? food : current.food;
  return { ...current, food: chosen, foodKnown: true };
}

/** Conta vittorie effettive: due occorrenze sono necessarie per indicare una tendenza. */
export function discoverGame(raw: PetPreferences | undefined, pet: PetId, game: GameId): PetPreferences {
  const current = parsePreferences(raw, pet);
  if (!plays(pet, game)) return current;
  const gameWins = { ...current.gameWins, [game]: Math.min(999999, (current.gameWins?.[game] ?? 0) + 1) };
  const existingCount = gameWins[current.game] ?? 0;
  const winner = (gameWins[game] ?? 0) > existingCount ? game : current.game;
  return { ...current, game: winner, gameWins, gameKnown: current.gameKnown || (gameWins[winner] ?? 0) >= 2 };
}

/** Azzera soltanto le abitudini di gioco; diario, premi e pappa restano. */
export function resetGameHabits(raw: PetPreferences | undefined, pet: PetId, nowMs: number): PetPreferences {
  const current = parsePreferences(raw, pet);
  const epoch = Math.min(Number.MAX_SAFE_INTEGER - 1, Math.max(Number.isFinite(nowMs) ? Math.floor(nowMs) : 1, (current.habitEpoch ?? 0) + 1));
  return { food: current.food, foodKnown: current.foodKnown, game: DEFAULT_PREFERENCES[pet].game, gameKnown: false, habitEpoch: epoch };
}

/** La sync mantiene il massimo osservato per gioco senza sommare copie della stessa cronologia. */
export function mergePreferences(oldRaw: PetPreferences, newRaw: PetPreferences, pet: PetId): PetPreferences {
  const old = parsePreferences(oldRaw, pet), next = parsePreferences(newRaw, pet);
  const oldEpoch = old.habitEpoch ?? 0, nextEpoch = next.habitEpoch ?? 0;
  if (oldEpoch !== nextEpoch) {
    const latest = oldEpoch > nextEpoch ? old : next;
    return { ...latest, food: next.foodKnown ? next.food : old.foodKnown ? old.food : next.food, foodKnown: old.foodKnown || next.foodKnown };
  }
  const gameWins: Partial<Record<GameId, number>> = { ...old.gameWins };
  for (const [key, count] of Object.entries(next.gameWins ?? {})) {
    const game = key as GameId;
    gameWins[game] = Math.max(gameWins[game] ?? 0, count ?? 0);
  }
  let game = next.gameKnown ? next.game : old.gameKnown ? old.game : next.game;
  for (const [key, count] of Object.entries(gameWins)) if ((count ?? 0) > (gameWins[game] ?? 0)) game = key as GameId;
  return { ...next, food: next.foodKnown ? next.food : old.foodKnown ? old.food : next.food,
    foodKnown: next.foodKnown || old.foodKnown, game, gameKnown: next.gameKnown || old.gameKnown || (gameWins[game] ?? 0) >= 2,
    ...(Object.keys(gameWins).length ? { gameWins } : {}) };
}

export function preferenceLine(
  pet: PetId,
  kind: "food" | "game",
  name: string,
  raw?: PetPreferences,
): string {
  const p = parsePreferences(raw, pet);
  if (kind === "food") return `${name} sembra molto content${pet === "nina" ? "a" : "o"} del ${FOOD_LABEL[p.food]}!`;
  return `Avete vinto più volte a ${gameLabel(p.game)} con ${name}.`;
}

export function preferenceSummary(raw: PetPreferences | undefined, pet: PetId): { food: string; game: string } {
  const p = parsePreferences(raw, pet);
  return {
    food: p.foodKnown ? FOOD_LABEL[p.food] : "ancora da scoprire",
    game: p.gameKnown ? gameLabel(p.game) : "ancora da scoprire",
  };
}
