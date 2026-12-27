import type { ProgressEvent } from "../../../../shared/progress";
import type { PetId } from "../../../../shared/gameCatalog";
import type { MemoryEntry } from "../../../../shared/memoryAlbum";

export type RitualStep = "cuddle" | "visit" | "done";
export interface Ritual { pet: PetId; step: RitualStep }

/** Progredisce solo con eventi già registrati dal gioco, non con un clic sul suggerimento. */
export function advanceRitual(ritual: Ritual | null, pet: PetId, event: ProgressEvent): Ritual | null {
  if (!ritual || ritual.pet !== pet) return ritual;
  if (ritual.step === "cuddle" && event === "cuddle") return { ...ritual, step: "visit" };
  if (ritual.step === "visit" && event === "room_visit") return { ...ritual, step: "done" };
  return ritual;
}

/** Una frase basata su un momento registrato, mai su un ricordo inventato. */
export function ritualMemory(entries: readonly MemoryEntry[], pet: PetId): string {
  const item = entries.filter((entry) => entry.pet === pet && ["feed", "cuddle", "game_win", "sleep"].includes(entry.kind))
    .sort((a, b) => b.at - a.at)[0];
  if (!item) return "Il nostro primo momento è tutto da scoprire.";
  const day = new Date(item.at).toLocaleDateString("it-IT", { day: "numeric", month: "long" });
  return `Il ${day}: ${item.title.toLocaleLowerCase("it-IT")}.`;
}
