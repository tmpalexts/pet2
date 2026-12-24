// Logica pura della vista di stato pubblica `PetState` e dell'umore del peluche (Lotto 4A).
// Niente React, niente DB, niente `ctx`: prende la riga tipizzata `PetRow` e ritorna il DTO puro.

import { moodFromStats, type MoodKey } from "../../../shared/mood";
import { carattereOf, petNamesOf, type PetRow, type CharacterKind } from "./petDefaults";
import { parseBrain, favoriteOf, usualHourOf } from "./brain";
import { bondViewFromStored, parseStoredBond } from "./bond";
import { parseMind } from "../../../shared/animalMind";
import { dayNumber } from "../../../shared/homeWorld";
import { idleMessageFor, fillNameIn } from "../personas/petMessages";
import type { PetState } from "./stateSchema";

export function moodOf(p: { satiety: number; happiness: number; energy: number; sleeping: boolean }): MoodKey {
  return moodFromStats(p);
}

export function brainSummaryOf(row: Pick<PetRow, "brainJson">): PetState["brain"] {
  const brain = parseBrain(row.brainJson);
  return {
    visits: brain.visits,
    returns: brain.returns,
    totalInteractions: Object.values(brain.counts).reduce((a, b) => a + b, 0),
    favorite: favoriteOf(brain),
    usualFeedHour: usualHourOf(brain, "feed"),
    usualPlayHour: usualHourOf(brain, "play"),
    facts: brain.facts,
    lastAwayHours: Math.round(brain.lastAwayHours * 10) / 10,
    chatCount: brain.chatCount,
  };
}

export function toStatePure(row: PetRow, now: Date, hoursAway = 0): PetState {
  const mood = moodOf(row);
  const dayTogether = dayNumber(now.getTime(), row.createdAt.getTime()); /* come nella scheda in alto */
  return {
    satiety: Math.round(row.satiety),
    happiness: Math.round(row.happiness),
    energy: Math.round(row.energy),
    sleeping: row.sleeping,
    meals: row.meals,
    cuddles: row.cuddles,
    plays: row.plays,
    sleeps: row.sleeps,
    dayTogether,
    mood,
    idleMessage: fillNameIn(idleMessageFor(row, mood), row),
    ownerName: row.ownerName,
    traits: {
      giocosa: Math.round(row.traitGiocosa),
      coccolona: Math.round(row.traitCoccolona),
      curiosa: Math.round(row.traitCuriosa),
      pigra: Math.round(row.traitPigra),
      dispettosa: Math.round(row.traitDispettosa),
      arrabbiata: Math.round(row.traitArrabbiata),
    },
    sizeScale: row.sizeScale,
    character: row.character as CharacterKind,
    bunnyName: row.bunnyName,
    petNames: petNamesOf(row),
    brain: brainSummaryOf(row),
    emotionRing: row.emotionRing,
    carattere: carattereOf(row),
    hoursAway: Math.round(hoursAway * 10) / 10,
    bond: bondViewFromStored(parseStoredBond(row.bondJson), now.getTime()),
    mind: parseMind(row.mindJson, now.getTime()),
  };
}
