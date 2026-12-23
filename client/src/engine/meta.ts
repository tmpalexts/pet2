// Metadati puri delle tre specie per il core del motore di scena (Lotto 4C).
// Nessuna immagine `.webp`! Il dizionario `CHARACTERS` dei fotogrammi in vista usa gli stessi valori.

import type { PersonaMeta } from "./types";
import type { CharacterId } from "./types";

export const SPECIES_SIM_META: Record<CharacterId, PersonaMeta & {
  foodIcon: string;
  mischiefIcon: string;
}> = {
  nina: {
    masc: false,
    foodIcon: "🐟",
    mischiefIcon: "😼",
    ballParticle: "yarn",
    voiceSound: "meow",
    askCuddleFallbackSay: "Va bene, impasto da sola… per ora.",
  },
  buddy: {
    masc: true,
    foodIcon: "🦴",
    mischiefIcon: "🥿",
    ballParticle: "ball",
    voiceSound: "bark",
    askCuddleFallbackSay: "Va bene, mi accuccio da solo… per ora.",
  },
  cookie: {
    masc: true,
    foodIcon: "🥕",
    mischiefIcon: "🐰",
    ballParticle: "carrot",
    voiceSound: "squeak",
    askCuddleFallbackSay: "Va bene, faccio il flop da solo… per ora.",
  },
};
