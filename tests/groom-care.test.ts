import assert from "node:assert/strict";
import {
  COAT_COMFORT_FLOOR,
  applyMindEvent,
  advanceMind,
  createMind,
  parseMind,
  serializeMind,
} from "../shared/animalMind";
import { applyCareEffectPure } from "../server/src/domain/needs";
import { applyActionPure } from "../server/src/domain/applyActionPure";
import { freshPetProfileFields, type CharacterKind, type PetRow } from "../server/src/domain/petDefaults";
import { parseBrain } from "../server/src/domain/brain";
import { parseStoredBond } from "../server/src/domain/bond";
import { chatOffers } from "../server/chat-offers";
import { createOfflineBrain } from "../server/offline-brain";

const NOW = new Date("2026-12-23T10:00:00.000Z");
const makeRow = (character: CharacterKind = "nina", pelo = 40): PetRow => ({
  profileId: `groom-${character}`,
  ...freshPetProfileFields(NOW, { character }),
  mindJson: serializeMind({ ...createMind(NOW.getTime()), pelo }),
});

// Il bisogno del pelo evolve con il tempo, senza mai diventare una punizione.
const dirty = advanceMind({ ...createMind(NOW.getTime()), pelo: 80 }, 60, { sleeping: false, present: false });
assert(dirty.pelo < 80, "il pelo si sporca con il tempo");
assert(dirty.pelo >= COAT_COMFORT_FLOOR, "il pelo resta entro il pavimento di comfort");
const cleaned = applyMindEvent({ ...createMind(NOW.getTime()), pelo: 40 }, "groom", NOW.getTime());
assert(cleaned.pelo > 40 && cleaned.pelo <= 100, "la spazzolatura pulisce il pelo");
assert(cleaned.fiducia > createMind(NOW.getTime()).fiducia, "la cura gentile rafforza il legame");

// La formula condivisa vale anche per la risposta immediata del client.
const care = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 40, sleeping: false }, "groom");
assert.equal(care.outcome, "applied");
assert(care.happiness > 50 && care.energy > 40, "la spazzolatura dà gioia senza toccare la pappa");

// Ogni specie registra una cura reale, non una pappa o una coccola fittizia.
for (const character of ["nina", "buddy", "cookie"] as const) {
  const row = makeRow(character);
  const result = applyActionPure(row, "groom", NOW);
  assert.equal(result.kind, "groom", `${character}: reazione groom`);
  assert(parseMind(result.next.mindJson).pelo > 40, `${character}: pelo pulito e salvato`);
  assert.equal(parseBrain(result.next.brainJson).counts.groom, 1, `${character}: memoria dell'azione`);
  assert(parseStoredBond(result.next.bondJson).points[character] > 0, `${character}: Legame per la cura`);
  assert.equal(result.next.meals, row.meals, `${character}: non viene registrata una pappa`);
  assert(result.message.length > 0, `${character}: risposta nella sua voce`);
}

const sleeping = applyActionPure({ ...makeRow(), sleeping: true }, "groom", NOW);
assert.equal(sleeping.kind, "blocked", "durante il recupero la cura è bloccata");
assert.equal(parseMind(sleeping.next.mindJson).pelo, 40, "una cura bloccata non pulisce il pelo");

// La chat propone solo il pulsante autorizzato: mai una finta toelettatura dell'AI.
assert.deepEqual(chatOffers("Puoi spazzolarmi?", "nina"), ["spazzolatura"]);
assert.deepEqual(chatOffers("Ciao", "nina", { pelo: 20 }), ["spazzolatura"]);
assert.deepEqual(chatOffers("Ciao", "nina", { pelo: 80 }), []);
assert.deepEqual(chatOffers("Puoi spazzolarmi?", "nina", { sleeping: true }), []);

const brain = createOfflineBrain();
const answer = brain.respond({
  profile: { kind: "nina", petName: "Nina", masc: false, species: "gattina", carattere: "equilibrata" },
  ownerName: "Anna",
  turns: [{ role: "user", text: "Puoi spazzolarmi?" }],
  facts: [], topics: [], pelo: 30,
});
assert.match(answer.reply, /spazzolatura/i, "l'AI offline richiede la cura con il nome visibile");
assert.equal(answer.action, "nessuna", "l'AI non simula l'azione al posto del giocatore");

console.log("✓ Spazzolatura: bisogno persistente, cura reale e richiesta AI verificati");
