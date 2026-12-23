/* A cosa servono i regali del Legame. Una sola tabella per server (effetto e attesa) e client (testi).
   Regole: usarli è sempre permesso e non toglie mai niente; se non è ancora passata l'attesa il peluche
   ci va lo stesso, solo senza recuperare altro. L'attesa la conta il server. */

export type RoomGiftId = "cushion" | "toy" | "rest";
/** regali su cui il peluche sale; il giocattolo invece lavora da solo durante i giochi */
export type UsableGift = "cushion" | "rest";

export interface GiftStats { satiety: number; happiness: number; energy: number }

export const GIFT_USES: Readonly<Record<UsableGift, { happiness: number; energy: number; cooldownMs: number; useMs: number }>> = {
  cushion: { happiness: 18, energy: 4, cooldownMs: 60_000, useMs: 5_200 },
  rest: { happiness: 4, energy: 30, cooldownMs: 180_000, useMs: 8_000 },
};

export const GIFT_PURPOSE: Readonly<Record<RoomGiftId, { does: string; action: string }>> = {
  cushion: { does: "Ci sale a fare le fusa: il Cuore si riempie e fate subito pace.", action: "Fallo salire" },
  rest: { does: "Un riposino di otto secondi e recupera Energia, senza fare tutta la nanna.", action: "Fagli fare un riposino" },
  toy: { does: "Portafortuna: in ogni gioco il primo cuore perso torna da te.", action: "Scegli il giocattolo" },
};

const clamp = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));

/** Effetto di un regalo usato fino in fondo. `lastMs` è l'ultima volta che ha fatto effetto (0 = mai). */
export function applyGiftUse<T extends GiftStats>(stats: T, gift: UsableGift, lastMs: number, nowMs: number): { stats: T; applied: boolean; waitMs: number } {
  const use = GIFT_USES[gift];
  /* un orologio tornato indietro non deve bloccare il regalo per sempre */
  const since = nowMs - lastMs;
  const waitMs = lastMs > 0 && since >= 0 ? Math.max(0, use.cooldownMs - since) : 0;
  if (waitMs > 0) return { stats, applied: false, waitMs };
  return { stats: { ...stats, happiness: clamp(stats.happiness + use.happiness), energy: clamp(stats.energy + use.energy) }, applied: true, waitMs: 0 };
}

/** Quale regalo è utile adesso: la stanza lo fa brillare piano. La rabbia viene prima di tutto. */
export function usefulGift(now: { anger: number; happiness: number; energy: number; sleeping: boolean }, unlocked: readonly RoomGiftId[]): UsableGift | null {
  if (now.sleeping) return null;
  if (unlocked.includes("cushion") && now.anger > 0) return "cushion";
  if (unlocked.includes("rest") && now.energy < 45) return "rest";
  if (unlocked.includes("cushion") && now.happiness < 60) return "cushion";
  return null;
}
