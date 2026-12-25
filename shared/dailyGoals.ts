/* Obiettivi facoltativi e sfide personali. Modulo puro e deterministico.
 * Un giorno saltato non produce rimproveri, perdite o serie punitive. */

import { canonicalGameId, FAVORITE_GAMES, type GameId, type PetId } from "./gameCatalog";

export type GoalEvent = "feed" | "cuddle" | "game_win" | "repair" | "autonomy";
export type GoalId = "pappa" | "coccole" | "gioco" | "ordine" | "sfida-personale";

export interface DailyGoal {
  id: GoalId;
  pet: PetId;
  day: number;
  target: number;
  progress: number;
  done: boolean;
  /** sfida personale legata al gioco preferito, non a una serie giornaliera */
  personal?: boolean;
  game?: GameId;
}

export interface GoalDefinition {
  id: GoalId;
  title: string;
  description: string;
  target: number;
  event: GoalEvent;
  personal?: boolean;
  game?: GameId;
}

export const GOAL_IDS = ["pappa", "coccole", "gioco", "ordine", "sfida-personale"] as const;
export const MAX_STORED_GOALS = 120;

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};

const validPet = (value: unknown): value is PetId => value === "nina" || value === "buddy" || value === "cookie";

/** Tre piccoli obiettivi per personaggio e giorno: cura, ordine e sfida personale. */
export function goalDefinitions(pet: PetId, day: number): GoalDefinition[] {
  const favorites = FAVORITE_GAMES[pet];
  const favorite = favorites[Math.floor(hash(`${pet}:${day}:favorite`) * favorites.length) % favorites.length];
  const care: GoalDefinition = pet === "nina"
    ? { id: "coccole", title: "Una carezza in più", description: "Fai due coccole quando vuoi.", target: 2, event: "cuddle" }
    : pet === "buddy"
      ? { id: "gioco", title: "Un giro di pallina", description: "Vinci una partita a Pallina.", target: 1, event: "game_win", game: "pallina" }
      : { id: "pappa", title: "Una carotina buona", description: "Offri una pappa.", target: 1, event: "feed" };
  return [
    care,
    { id: "ordine", title: "Casa in ordine", description: "Rimetti a posto un oggetto o pulisci una macchia.", target: 1, event: "repair" },
    {
      id: "sfida-personale",
      title: `Sfida personale: ${favorite}`,
      description: `Vinci tre partite a ${favorite}, quando ti va.`,
      target: 3,
      event: "game_win",
      personal: true,
      game: favorite,
    },
  ];
}

function cleanGoal(value: unknown): DailyGoal | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  if (!validPet(r.pet) || typeof r.id !== "string" || !(GOAL_IDS as readonly string[]).includes(r.id)) return null;
  const day = typeof r.day === "number" && Number.isFinite(r.day) ? Math.max(1, Math.floor(r.day)) : 1;
  const target = typeof r.target === "number" && Number.isFinite(r.target) ? Math.max(1, Math.min(99, Math.floor(r.target))) : 1;
  const progress = typeof r.progress === "number" && Number.isFinite(r.progress) ? Math.max(0, Math.min(target, Math.floor(r.progress))) : 0;
  const game = canonicalGameId(r.game) ?? undefined;
  return {
    id: r.id as GoalId,
    pet: r.pet,
    day,
    target,
    progress,
    /* Un salvataggio corrotto non può marcarlo come fatto senza progresso reale. */
    done: progress >= target,
    ...(r.personal === true ? { personal: true } : {}),
    ...(game ? { game } : {}),
  };
}

function identity(g: DailyGoal): string {
  return `${g.pet}:${g.day}:${g.id}`;
}

function dedupe(goals: readonly DailyGoal[]): DailyGoal[] {
  const byId = new Map<string, DailyGoal>();
  for (const goal of goals) {
    const key = identity(goal);
    const previous = byId.get(key);
    if (!previous) byId.set(key, { ...goal });
    else {
      const target = Math.max(previous.target, goal.target);
      const progress = Math.min(target, Math.max(previous.progress, goal.progress));
      const done = previous.done || goal.done || progress >= target;
      byId.set(key, { ...goal, target, progress: done ? target : progress, done });
    }
  }
  return [...byId.values()];
}

/** Mantiene i progressi degli altri personaggi e dei giorni precedenti; aggiunge solo ciò che manca. */
export function ensureDailyGoals(existing: readonly DailyGoal[] | undefined, pet: PetId, day: number): DailyGoal[] {
  const current = Array.isArray(existing) ? existing.map(cleanGoal).filter((g): g is DailyGoal => Boolean(g)) : [];
  const next = dedupe(current);
  for (const def of goalDefinitions(pet, day)) {
    if (next.some((g) => g.pet === pet && g.day === day && g.id === def.id)) continue;
    next.push({
      id: def.id,
      pet,
      day,
      target: def.target,
      progress: 0,
      done: false,
      ...(def.personal ? { personal: true } : {}),
      ...(def.game ? { game: def.game } : {}),
    });
  }
  /* Il salvataggio resta limitato: il giorno corrente è sempre conservato, gli altri più recenti prima. */
  const today = next.filter((g) => g.day === day);
  const older = next.filter((g) => g.day !== day).sort((a, b) => b.day - a.day || a.pet.localeCompare(b.pet));
  return dedupe([...today, ...older]).slice(0, MAX_STORED_GOALS);
}

export function advanceDailyGoals(
  existing: readonly DailyGoal[] | undefined,
  pet: PetId,
  day: number,
  event: GoalEvent,
  game?: GameId,
): { goals: DailyGoal[]; completed: DailyGoal[] } {
  const goals = ensureDailyGoals(existing, pet, day).map((g) => ({ ...g }));
  const completed: DailyGoal[] = [];
  const definitions = goalDefinitions(pet, day);
  for (const goal of goals) {
    if (goal.pet !== pet || goal.day !== day || goal.done) continue;
    const def = definitions.find((d) => d.id === goal.id);
    if (!def || def.event !== event) continue;
    /* Un obiettivo su un gioco specifico non avanza per un altro gioco. */
    if (def.game && game !== def.game) continue;
    goal.progress = Math.min(goal.target, goal.progress + 1);
    if (goal.progress >= goal.target) {
      goal.done = true;
      completed.push({ ...goal });
    }
  }
  return { goals: ensureDailyGoals(goals, pet, day), completed };
}

export function goalsForPet(goals: readonly DailyGoal[] | undefined, pet: PetId, day: number): DailyGoal[] {
  return ensureDailyGoals(goals, pet, day).filter((g) => g.pet === pet && g.day === day);
}

export function completedGoalCount(goals: readonly DailyGoal[] | undefined): number {
  const values = Array.isArray(goals) ? goals : [];
  return dedupe(values.map(cleanGoal).filter((g): g is DailyGoal => Boolean(g))).filter((g) => g.done).length;
}

/** Lettura tollerante dei salvataggi: non crea eventi né obiettivi finti. */
export function parseDailyGoals(raw: unknown): DailyGoal[] {
  if (!Array.isArray(raw)) return [];
  return dedupe(raw.map(cleanGoal).filter((g): g is DailyGoal => Boolean(g))).slice(-MAX_STORED_GOALS);
}

/** Selettore deterministico utile anche per una futura rotazione senza salvataggi aggiuntivi. */
export function goalSeed(pet: PetId, day: number): number {
  return Math.floor(hash(`${pet}:${day}`) * 1_000_000);
}
