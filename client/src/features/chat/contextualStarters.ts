import type { CompanionKind } from "../../companionText";
import { COMPANION_PERSONAS } from "../../companionText";
import { APPETITE_THRESHOLD, REST_WISH_THRESHOLD } from "../../../../server/src/domain/needs";
import { COAT_WISH_THRESHOLD } from "../../../../shared/animalMind";

/** Suggerimenti sul dispositivo, senza inviare dati né inventare ricordi. */
export function contextualStarters(character: CompanionKind, petName: string, state: { satiety: number; energy: number; boredom: number; sleeping: boolean; coat?: number }): string[] {
  const first = state.sleeping ? "Stai facendo una bella nanna?"
    : state.coat !== undefined && state.coat < COAT_WISH_THRESHOLD ? "Vuoi che ti spazzoli?"
    : state.satiety < APPETITE_THRESHOLD ? "Hai fame?"
    : state.energy < REST_WISH_THRESHOLD ? "Hai sonno?"
    : state.boredom >= 60 ? "A cosa giochiamo?"
    : "Come stai oggi?";
  const rest = COMPANION_PERSONAS[character].starterPrompts(petName).filter((text) => text !== "Come stai oggi?" && text !== first);
  return [first, ...rest].slice(0, 4);
}
