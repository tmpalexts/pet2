import { memoryCardsFor, memoriesFor, type MemoryAlbum } from "../../../../shared/memoryAlbum";
import type { PetId } from "../../../../shared/gameCatalog";

const iso = (at: number): string | null => Number.isFinite(new Date(at).getTime()) ? new Date(at).toISOString() : null;

/** Esportazione del solo diario del personaggio scelto, non della chat o di altri profili. */
export function exportAlbumText(album: MemoryAlbum | undefined, pet: PetId): string {
  const moments = memoriesFor(album, pet).map(({ kind, title, text, at, game }) => ({ kind, title, text, at: iso(at), ...(game ? { game } : {}) }));
  const milestones = memoryCardsFor(album, pet).filter((card) => card.unlocked && card.entry).map((card) => ({ cardId: card.id, title: card.entry!.title, text: card.entry!.text, at: iso(card.entry!.at) }));
  return JSON.stringify({ format: "pet2-diary-export", version: 1, pet, moments, milestones }, null, 2);
}

export function downloadAlbum(album: MemoryAlbum | undefined, pet: PetId): void {
  const url = URL.createObjectURL(new Blob([exportAlbumText(album, pet)], { type: "application/json" }));
  try {
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `diario-${pet}.json`; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
