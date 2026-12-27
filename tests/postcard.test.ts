import assert from "node:assert/strict";
import { MEMORY_CARDS } from "../shared/memoryAlbum";
import { postcardDetails } from "../client/src/features/play/postcardDetails";

for (const pet of ["nina", "buddy", "cookie"] as const) {
  for (const card of MEMORY_CARDS) {
    const result = postcardDetails(pet, card.id, MEMORY_CARDS);
    assert.equal(result?.title, card.title);
    assert.ok(["Nina", "Buddy", "Cookie"].includes(result!.characterName));
    assert.deepEqual(Object.keys(result!).sort(), ["characterName", "title"]);
  }
}
assert.equal(postcardDetails("nina", "sconosciuta", MEMORY_CARDS), null);
console.log("✓ Cartoline: solo titoli predefiniti e nomi originali, nessun dato personale");
