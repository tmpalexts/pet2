import type { PetId } from "../../../../shared/gameCatalog";
import type { MemoryCardDefinition } from "../../../../shared/memoryAlbum";

/** Solo etichette predefinite: mai testo libero, chat, nome modificato o data. */
export function postcardDetails(pet: PetId, cardId: string, cards: readonly MemoryCardDefinition[]) {
  const card = cards.find((item) => item.id === cardId);
  if (!card) return null;
  const names: Record<PetId, string> = { nina: "Nina", buddy: "Buddy", cookie: "Cookie" };
  return { title: card.title, characterName: names[pet] };
}
