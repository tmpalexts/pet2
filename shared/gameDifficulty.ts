/* Livelli di difficoltà dei giochi già presenti.
 * Modulo puro: nessun DOM, React o salvataggio. `normale` conserva i tempi originali;
 * i salvataggi senza il campo leggono automaticamente questo livello. */

export const GAME_DIFFICULTIES = ["tranquillo", "normale", "svelto"] as const;
export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];
export type DifficultyLevel = GameDifficulty;

export const DEFAULT_GAME_DIFFICULTY: GameDifficulty = "normale";
export const DIFFICULTY_LABEL: Readonly<Record<GameDifficulty, string>> = {
  tranquillo: "Tranquillo",
  normale: "Normale",
  svelto: "Svelto",
};
export const DIFFICULTY_HINT: Readonly<Record<GameDifficulty, string>> = {
  tranquillo: "Tempi più ampi e indizi più chiari.",
  normale: "Il ritmo abituale del gioco.",
  svelto: "Tempi più brevi e ritmo più vivace.",
};

export interface DifficultyRules {
  /** finestra di reazione: più alto significa più facile */
  window: number;
  /** velocità del peluche, senza cambiare le hitbox */
  speed: number;
  /** durata dei segnali visivi */
  anticipation: number;
  /** quantità di gesto richiesta */
  tolerance: number;
}

const RULES: Readonly<Record<GameDifficulty, DifficultyRules>> = {
  tranquillo: { window: 1.35, speed: 0.9, anticipation: 1.25, tolerance: 0.8 },
  normale: { window: 1, speed: 1, anticipation: 1, tolerance: 1 },
  svelto: { window: 0.8, speed: 1.12, anticipation: 0.8, tolerance: 1.15 },
};

const ALIASES: Readonly<Record<string, GameDifficulty>> = {
  facile: "tranquillo",
  easy: "tranquillo",
  normale: "normale",
  normal: "normale",
  svelto: "svelto",
  veloce: "svelto",
  hard: "svelto",
};

/** Lettura difensiva: un valore sconosciuto non blocca una partita né un salvataggio. */
export function parseGameDifficulty(value: unknown): GameDifficulty {
  if (typeof value !== "string") return DEFAULT_GAME_DIFFICULTY;
  const normalized = value.trim().toLowerCase();
  if ((GAME_DIFFICULTIES as readonly string[]).includes(normalized)) return normalized as GameDifficulty;
  return ALIASES[normalized] ?? DEFAULT_GAME_DIFFICULTY;
}

export function difficultyRules(value: unknown): DifficultyRules {
  return RULES[parseGameDifficulty(value)];
}

export function difficultyWindow(value: unknown, seconds: number): number {
  const base = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return Math.max(0.05, base * difficultyRules(value).window);
}

export function difficultySpeed(value: unknown, speed: number): number {
  const base = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  return Math.max(1, base * difficultyRules(value).speed);
}

export function difficultyAnticipation(value: unknown, seconds: number): number {
  const base = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return Math.max(0.05, base * difficultyRules(value).anticipation);
}

export function difficultyTolerance(value: unknown, amount: number): number {
  const base = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return Math.max(0.1, base * difficultyRules(value).tolerance);
}

/** Legge il livello di un personaggio da una mappa salvata, senza inventare preferenze. */
export function difficultyOf(values: unknown, pet: string): GameDifficulty {
  if (!values || typeof values !== "object") return DEFAULT_GAME_DIFFICULTY;
  return parseGameDifficulty((values as Record<string, unknown>)[pet]);
}
