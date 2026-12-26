import { createWorld, mergeWorldForSync } from "../shared/homeWorld";
import {
  createMemoryAlbum,
  MAX_MEMORY_ENTRIES,
  memoryCardsFor,
  parseMemoryAlbum,
  recordMemory,
  serializeMemoryAlbum,
} from "../shared/memoryAlbum";
import { applyProgressEvent } from "../shared/progress";

const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};
const NOW = 1_800_000_000_000;

/* Una cartolina è un traguardo, non una voce che può essere evicted dall'album. */
let album = recordMemory(createMemoryAlbum(), {
  pet: "nina", kind: "sleep", at: NOW, title: "Prima nanna", key: "prima-nanna",
});
for (let i = 0; i < MAX_MEMORY_ENTRIES + 12; i += 1) {
  album = recordMemory(album, { pet: "nina", kind: "cuddle", at: NOW + i + 1, title: `Coccola ${i}` });
}
const nap = memoryCardsFor(album, "nina").find((card) => card.id === "prima-nanna");
check(Boolean(nap?.unlocked && nap.entry?.at === NOW), "la prima nanna non deve richiudersi dopo le voci evicted");
check(album.entries.length === MAX_MEMORY_ENTRIES, "le voci ordinarie restano limitate a 48");

/* La migrazione legge i traguardi dei personaggi in modo separato. */
const legacy = parseMemoryAlbum({ entries: [
  { pet: "buddy", kind: "sleep", at: NOW, title: "Prima nanna Buddy" },
  { pet: "nina", kind: "sleep", at: NOW + 1, title: "Prima nanna Nina" },
  ...Array.from({ length: MAX_MEMORY_ENTRIES + 4 }, (_, i) => ({
    pet: i % 2 ? "buddy" : "nina", kind: "cuddle", at: NOW + i + 2, title: `Coccola ${i}`,
  })),
] });
const buddyNap = memoryCardsFor(legacy, "buddy").find((card) => card.id === "prima-nanna");
const ninaNap = memoryCardsFor(legacy, "nina").find((card) => card.id === "prima-nanna");
check(Boolean(buddyNap?.unlocked && buddyNap.entry?.pet === "buddy" && buddyNap.entry.at === NOW), "migrazione del traguardo Buddy");
check(Boolean(ninaNap?.unlocked && ninaNap.entry?.pet === "nina" && ninaNap.entry.at === NOW + 1), "migrazione del traguardo Nina senza confusione");
const roundTrip = parseMemoryAlbum(serializeMemoryAlbum(album));
check(memoryCardsFor(roundTrip, "nina").find((card) => card.id === "prima-nanna")?.unlocked === true, "il traguardo sopravvive al salvataggio serializzato");

/* Un ID già elaborato non diventa nuova azione quando la sua voce è evicted. */
let firstWorld = createWorld(NOW);
firstWorld = applyProgressEvent({
  world: firstWorld,
  pet: "nina",
  event: "cuddle",
  memory: { kind: "cuddle", title: "Azione originale", eventId: "care-original" },
  at: NOW,
  petName: "Nina",
});
let floodedAlbum = firstWorld.album;
for (let i = 0; i < MAX_MEMORY_ENTRIES + 8; i += 1) {
  floodedAlbum = recordMemory(floodedAlbum, {
    pet: "nina", kind: "cuddle", at: NOW + i + 10, title: `Voce ${i}`, eventId: `altra-${i}`,
  });
}
const floodedWorld = { ...firstWorld, album: floodedAlbum };
const repeated = applyProgressEvent({
  world: floodedWorld,
  pet: "nina",
  event: "cuddle",
  memory: { kind: "cuddle", title: "Duplica non ammessa", eventId: "care-original" },
  at: NOW + 1000,
  petName: "Nina",
});
check(repeated === floodedWorld, "lo stesso eventId evicted non riapplica l'evento");
check(!repeated.album?.entries.some((entry) => entry.title === "Duplica non ammessa"), "nessuna copia del ricordo già elaborato");

/* La sync conserva sia i traguardi sia gli ID già elaborati. */
const saved = createWorld(NOW);
saved.album = parseMemoryAlbum({
  entries: [...album.entries, ...floodedAlbum.entries],
  milestones: [...(album.milestones ?? []), ...(floodedAlbum.milestones ?? [])],
  receipts: [...(album.receipts ?? []), ...(floodedAlbum.receipts ?? [])],
});
const incoming = createWorld(NOW + 1000);
const merged = mergeWorldForSync(saved, incoming, NOW + 1000);
check(memoryCardsFor(merged.album, "nina").find((card) => card.id === "prima-nanna")?.unlocked === true, "sync non richiude la cartolina");
const mergedRepeated = applyProgressEvent({
  world: merged,
  pet: "nina",
  event: "cuddle",
  memory: { kind: "cuddle", title: "Duplica sync", eventId: "care-original" },
  at: NOW + 2000,
  petName: "Nina",
});
check(mergedRepeated === merged, "sync conserva il registro degli eventId");

console.log("Regressioni persistenza ricordi OK");
