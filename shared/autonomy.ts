/* Profili di autonomia e ciclo ambientale, condivisi senza dipendere dal DOM.
 * Il motore esistente resta la fonte delle azioni: qui sta soltanto il loro bilanciamento. */

import type { GameId, PetId } from "./gameCatalog";

export type EnvironmentPhase = "mattina" | "giorno" | "sera" | "notte";
export type AutonomyMode =
  | "playtime" | "zoomies" | "explore" | "hide" | "loaf" | "nap"
  | "groom" | "mischief" | "watch" | "askCuddle" | "stretch" | "roll";

export interface AutonomyProfile {
  pace: number;
  weights: Partial<Record<AutonomyMode, number>>;
  cooldowns: Partial<Record<AutonomyMode, number>>;
}

export const AUTONOMY_LABEL: Readonly<Record<AutonomyMode, string>> = {
  playtime: "gioco da solo",
  zoomies: "corsa",
  explore: "esplorazione",
  hide: "nascondino",
  loaf: "riposo accucciato",
  nap: "nanna",
  groom: "toelettatura",
  mischief: "dispetto",
  watch: "guardare",
  askCuddle: "richiesta di coccole",
  stretch: "allungamento",
  roll: "rotolamento",
};

export const AUTONOMY_PROFILES: Readonly<Record<PetId, AutonomyProfile>> = {
  nina: {
    pace: 1,
    weights: { playtime: 1.15, zoomies: 1.1, explore: 1.05, groom: 1, mischief: 0.8, askCuddle: 1.1 },
    cooldowns: { zoomies: 18_000, mischief: 35_000, playtime: 20_000 },
  },
  buddy: {
    pace: 1.08,
    weights: { playtime: 1.25, mischief: 1.3, explore: 0.9, loaf: 0.8, zoomies: 1.15 },
    cooldowns: { mischief: 24_000, playtime: 16_000, zoomies: 22_000 },
  },
  cookie: {
    pace: 0.96,
    weights: { explore: 1.35, hide: 1.25, nap: 1.1, playtime: 0.9, roll: 1.2 },
    cooldowns: { explore: 20_000, hide: 28_000, nap: 30_000 },
  },
};

const PHASE_WEIGHTS: Readonly<Record<EnvironmentPhase, Partial<Record<AutonomyMode, number>>>> = {
  mattina: { playtime: 1.2, zoomies: 1.15, explore: 1.1, stretch: 1.2, nap: 0.55 },
  giorno: { explore: 1.1, groom: 1.05, watch: 1.05 },
  sera: { askCuddle: 1.3, groom: 1.15, loaf: 1.1, zoomies: 0.75, mischief: 0.8 },
  notte: { nap: 1.8, loaf: 1.25, playtime: 0.35, zoomies: 0.25, mischief: 0.35, explore: 0.55 },
};

export function environmentPhase(hour: number): EnvironmentPhase {
  if (!Number.isFinite(hour)) return "giorno";
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 6 && h < 11) return "mattina";
  if (h >= 18 || h < 6) return h >= 22 || h < 6 ? "notte" : "sera";
  return "giorno";
}

export function autonomyProfile(pet: PetId): AutonomyProfile {
  return AUTONOMY_PROFILES[pet];
}

/** Peso moltiplicativo: i comportamenti recenti sono meno probabili, senza bloccarli mai del tutto. */
const AUTONOMY_MODES: ReadonlySet<string> = new Set<AutonomyMode>([
  "playtime", "zoomies", "explore", "hide", "loaf", "nap",
  "groom", "mischief", "watch", "askCuddle", "stretch", "roll",
]);

export function isAutonomyMode(mode: string): mode is AutonomyMode {
  return AUTONOMY_MODES.has(mode);
}

/** Le vittorie ripetute influenzano lievemente solo azioni già possibili nel motore. */
export function learnedHabitMode(p: { game?: GameId; gameKnown?: boolean; gameWins?: Partial<Record<GameId, number>> } | undefined): AutonomyMode | null {
  const game = p?.game;
  if (!game || !p?.gameKnown || (p.gameWins?.[game] ?? 0) < 2) return null;
  if (game === "nascondino" || game === "scatola") return "hide";
  if (game === "agguato" || game === "farfalla" || game === "capricciosa") return "explore";
  return "playtime";
}

export function autonomyWeight(
  pet: PetId,
  mode: AutonomyMode | string,
  phase: EnvironmentPhase,
  recentModes: readonly string[] = [],
  habit: AutonomyMode | null = null,
): number {
  if (!isAutonomyMode(mode)) return 1;
  const profile = autonomyProfile(pet);
  const base = profile.weights[mode] ?? 1;
  const seasonal = PHASE_WEIGHTS[phase][mode] ?? 1;
  const repetition = recentModes.includes(mode) ? 0.28 : 1;
  return Math.max(0, base * seasonal * repetition * (habit === mode ? 1.35 : 1));
}

export function autonomyCooldown(pet: PetId, mode: AutonomyMode, phase: EnvironmentPhase): number {
  const base = autonomyProfile(pet).cooldowns[mode] ?? 0;
  return phase === "notte" ? base * 1.5 : base;
}

/** Eventi degni di un ricordo autonomo, non ogni piccola pausa. */
export const AUTONOMY_MEMORY_MODES: ReadonlySet<AutonomyMode> = new Set<AutonomyMode>([
  "playtime", "zoomies", "explore", "hide", "nap", "mischief",
]);
