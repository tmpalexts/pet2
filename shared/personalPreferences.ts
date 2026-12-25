/* Preferenze personali scoperte giocando e mangiando.
 * Non sono rivelate all'inizio e non producono penalità. Modulo puro. */

import { FAVORITE_GAMES, gameLabel, plays, type GameId, type PetId } from "./gameCatalog";

export type PetFood = "pesce" | "osso" | "carota";

export interface PetPreferences {
  food: PetFood;
  game: GameId;
  foodKnown: boolean;
  gameKnown: boolean;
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
  return { food, game, foodKnown: r.foodKnown === true, gameKnown: r.gameKnown === true };
}

/** Dopo un pasto reale si scopre il cibo che il personaggio predilige. */
export function discoverFood(raw: PetPreferences | undefined, pet: PetId, food: PetFood = DEFAULT_PREFERENCES[pet].food): PetPreferences {
  const current = parsePreferences(raw, pet);
  const chosen = FOODS.includes(food) ? food : current.food;
  return { ...current, food: chosen, foodKnown: true };
}

/** Dopo una vittoria reale si impara il gioco che il personaggio ha scelto di ripetere. */
export function discoverGame(raw: PetPreferences | undefined, pet: PetId, game: GameId): PetPreferences {
  const current = parsePreferences(raw, pet);
  if (!plays(pet, game)) return current;
  return { ...current, game, gameKnown: true };
}

export function preferenceLine(
  pet: PetId,
  kind: "food" | "game",
  name: string,
  raw?: PetPreferences,
): string {
  const p = parsePreferences(raw, pet);
  if (kind === "food") return `${name} sembra molto content${pet === "nina" ? "a" : "o"} del ${FOOD_LABEL[p.food]}!`;
  return `${name} ha scelto di nuovo ${gameLabel(p.game)}: il suo gioco preferito!`;
}

export function preferenceSummary(raw: PetPreferences | undefined, pet: PetId): { food: string; game: string } {
  const p = parsePreferences(raw, pet);
  return {
    food: p.foodKnown ? FOOD_LABEL[p.food] : "ancora da scoprire",
    game: p.gameKnown ? gameLabel(p.game) : "ancora da scoprire",
  };
}
