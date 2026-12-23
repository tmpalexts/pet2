/* A cosa servono i regali del Legame. Una sola tabella per server (effetto e attesa) e client (testi).
   Regole: usarli è sempre permesso e non toglie mai niente; se non è ancora passata l'attesa il peluche
   ci va lo stesso, solo senza recuperare altro. L'attesa la conta il server. */

import { applyEffect, type Stats3 } from "./petStats";

export type RoomGiftId = "cushion" | "toy" | "rest";
/** regali su cui il peluche sale; il giocattolo invece lavora da solo durante i giochi */
export type UsableGift = "cushion" | "rest";

export const GIFT_IDS = ["cushion", "toy", "rest"] as const satisfies readonly RoomGiftId[];
/** Punti di Legame a cui arrivano i regali. */
export const GIFT_POINTS: Readonly<Record<RoomGiftId, number>> = Object.freeze({ cushion: 18, toy: 54, rest: 108 });

/** Quello che un regalo fa da solo, da quando c'è: Cuore ed Energia scendono più piano, giocare stanca meno. */
export const GIFT_ALWAYS = Object.freeze({ cushionHeartRate: 0.75, restEnergyRate: 0.75, toyTires: 0.7 });

export type GiftStats = Stats3;

export const GIFT_USES: Readonly<Record<UsableGift, { happiness: number; energy: number; cooldownMs: number; useMs: number }>> = {
  cushion: { happiness: 20, energy: 4, cooldownMs: 60_000, useMs: 5_200 },
  rest: { happiness: 4, energy: 32, cooldownMs: 180_000, useMs: 8_000 },
};

export const GIFT_PURPOSE: Readonly<Record<RoomGiftId, { does: string; action: string }>> = {
  cushion: { does: "Ci sale a fare le fusa: più Cuore e pace fatta. Da quando c'è, il Cuore scende più piano.", action: "Fallo salire" },
  rest: { does: "Un riposino di otto secondi ridà Energia. Da quando c'è, l'Energia scende più piano.", action: "Fagli fare un riposino" },
  toy: { does: "Portafortuna: in ogni gioco il primo cuore perso torna da te, e giocare stanca meno.", action: "Scegli il giocattolo" },
};

/** Effetto di un regalo usato fino in fondo. `lastMs` è l'ultima volta che ha fatto effetto (0 = mai). */
export function applyGiftUse<T extends GiftStats>(stats: T, gift: UsableGift, lastMs: number, nowMs: number): { stats: T; applied: boolean; waitMs: number } {
  const use = GIFT_USES[gift];
  /* un orologio tornato indietro non deve bloccare il regalo per sempre */
  const since = nowMs - lastMs;
  const waitMs = lastMs > 0 && since >= 0 ? Math.max(0, use.cooldownMs - since) : 0;
  if (waitMs > 0) return { stats, applied: false, waitMs };
  return { stats: applyEffect(stats, { happiness: use.happiness, energy: use.energy }), applied: true, waitMs: 0 };
}

/** Quale regalo è utile adesso: la stanza lo fa brillare piano. La rabbia viene prima di tutto. */
export function usefulGift(now: { anger: number; happiness: number; energy: number; sleeping: boolean }, unlocked: readonly RoomGiftId[]): UsableGift | null {
  if (now.sleeping) return null;
  if (unlocked.includes("cushion") && now.anger > 0) return "cushion";
  if (unlocked.includes("rest") && now.energy < 45) return "rest";
  if (unlocked.includes("cushion") && now.happiness < 60) return "cushion";
  return null;
}
