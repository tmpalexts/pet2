import type { DailyGoal } from "../../../../shared/dailyGoals";
import { APPETITE_THRESHOLD, REST_WISH_THRESHOLD } from "../../../../server/src/domain/needs";
import { FULL_AT } from "../../../../shared/petStats";

export type TogetherAction = "feed" | "cuddle" | "play" | "sleep";
export interface IdeaContext { satiety: number; happiness: number; energy: number; boredom: number; sleeping: boolean; unavailable: boolean; gamesBlocked: boolean }
export interface TogetherIdea { action: TogetherAction; title: string; button: string; reason: string }
const IDEA: Record<TogetherAction, Omit<TogetherIdea, "reason">> = {
  feed: { action: "feed", title: "Una pausa pappa insieme?", button: "Offri la pappa" },
  cuddle: { action: "cuddle", title: "Un momento di coccole?", button: "Fai una coccola" },
  play: { action: "play", title: "Una partita a Pallina?", button: "Apri Pallina" },
  sleep: { action: "sleep", title: "Un pisolino tranquillo?", button: "Prepara la nanna" },
};

/** Un solo suggerimento facoltativo, basato su bisogni di gioco reali, senza usare la chat. */
export function togetherIdea(goals: readonly DailyGoal[], context?: IdeaContext): TogetherIdea | null {
  if (context?.sleeping || context?.unavailable) return null;
  if (context) {
    if (context.satiety < APPETITE_THRESHOLD) return { ...IDEA.feed, reason: "La barra della pappa è un po' bassa." };
    if (context.energy < REST_WISH_THRESHOLD) return { ...IDEA.sleep, reason: "Un po' di riposo può ricaricare l'energia." };
    if (context.boredom >= 60 && !context.gamesBlocked) return { ...IDEA.play, reason: "Un gioco può aiutare a scacciare la noia." };
    if (context.happiness < 45) return { ...IDEA.cuddle, reason: "Una coccola può rallegrare il momento." };
  }
  const goal = goals.find((item) => !item.done && (
    (item.id === "pappa" && (!context || context.satiety < FULL_AT)) || item.id === "coccole" ||
    (item.id === "gioco" && (!context || (!context.gamesBlocked && context.energy >= REST_WISH_THRESHOLD)))
  ));
  if (!goal) return null;
  const action = goal.id === "pappa" ? "feed" : goal.id === "coccole" ? "cuddle" : "play";
  return { ...IDEA[action], reason: "È una delle piccole idee del vostro diario." };
}
