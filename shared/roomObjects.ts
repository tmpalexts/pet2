// Gli oggetti della stanza aiutano a stare bene: ognuno muove una o più statistiche.
// Usarli è sempre permesso; se l'attesa non è passata il peluche ci va lo stesso, solo senza effetto.
// L'attesa la conta il server.
import { applyEffect, type Stats3 } from "./petStats";

export type RoomObjectId = "finestra" | "cuscini" | "tazza" | "vaso" | "ordine";
export const ROOM_OBJECT_IDS = ["finestra", "cuscini", "tazza", "vaso", "ordine"] as const satisfies readonly RoomObjectId[];

export interface RoomObjectUse { effect: Partial<Stats3>; cooldownMs: number; does: string }
export const ROOM_OBJECTS: Readonly<Record<RoomObjectId, RoomObjectUse>> = Object.freeze({
  finestra: { effect: { happiness: 9 }, cooldownMs: 120_000, does: "Guarda il mare e il Cuore si riempie." },
  cuscini: { effect: { happiness: 10, energy: -3 }, cooldownMs: 90_000, does: "Una festa sui cuscini: più Cuore, un po' meno Energia." },
  tazza: { effect: { satiety: 11, happiness: 2 }, cooldownMs: 240_000, does: "Un sorso caldo: aiuta la Pappa." },
  vaso: { effect: { happiness: 7, energy: 3 }, cooldownMs: 180_000, does: "Annusa il fiore: più Cuore e un po' di Energia." },
  ordine: { effect: { happiness: 6 }, cooldownMs: 60_000, does: "Rimettere a posto fa piacere a tutti e due." },
});

/** Effetto di un oggetto usato fino in fondo. `lastMs` è l'ultima volta che ha fatto effetto (0 = mai). */
export function applyRoomObject<T extends Stats3>(stats: T, id: RoomObjectId, lastMs: number, nowMs: number): { stats: T; applied: boolean; waitMs: number } {
  const use = ROOM_OBJECTS[id];
  const since = nowMs - lastMs;
  const waitMs = lastMs > 0 && since >= 0 ? Math.max(0, use.cooldownMs - since) : 0;
  return waitMs > 0 ? { stats, applied: false, waitMs } : { stats: applyEffect(stats, use.effect), applied: true, waitMs: 0 };
}
