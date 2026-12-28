// Logica pura delle azioni di cura (`applyActionPure`) — Lotto 4A.
// Raccoglie l'effetto di `doAction` sullo stato del peluche SENZA toccare database, `ctx` o React.
// Usata sia da `Actions.doAction` in `server/src/actions.ts` (testata anche con fixture characterization)
// sia come riferimento per la simulazione locale. Formula effetti condivisa: `applyCareEffectPure`.

import {
  applyCareEffectPure,
  PLAY_MIN_ENERGY,
} from "./needs";
import {
  CARE_BOND,
  FEED_REWARD_MIN_GAP_MS,
  applyBondGainPure,
  parseStoredBond,
  serializeStoredBond,
} from "./bond";
import { recordInteractionJson } from "./brain";
import { messagesForRow, fillNameIn, withPetNameIn } from "../personas/petMessages";
import { careProfileOf, traitsOf, type PetRow, type CharacterKind } from "./petDefaults";
import { learnTrait, temperLines, temperOf, type TemperLine } from "../../../shared/temperament";
import { applyMindEvent, parseMind, serializeMind } from "../../../shared/animalMind";

export type CareActionKind = "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap";
export type CareReactionKind = CareActionKind | "blocked";

export interface CareActionResult {
  next: PetRow;
  kind: CareReactionKind;
  message: string;
  outcome: string;
}

/** Due volte su tre risponde con le parole del suo carattere, la terza con quelle di sempre. */
function inCharacter(row: PetRow, key: TemperLine, seed: number, usual: string): string {
  const { id } = temperOf(traitsOf(row));
  const own = temperLines(id, row.character, key);
  return own.length && seed % 3 !== 0 ? own[(seed - Math.floor(seed / 3) - 1) % own.length]! : usual;
}

function pick(list: readonly string[], seed: number): string {
  return list[Math.abs(seed) % list.length] ?? list[0] ?? "";
}

function addBond(row: PetRow, character: CharacterKind, amount: number, opts: Parameters<typeof applyBondGainPure>[3]) {
  const prev = parseStoredBond(row.bondJson);
  const res = applyBondGainPure(prev, character, amount, opts);
  row.bondJson = serializeStoredBond(res.stored);
  return res;
}

/**
 * Calcola il nuovo `PetRow` dopo un'azione di cura su `row` nell'istante `now` (immutabile: non modifica `row`).
 */
export function applyActionPure(row: PetRow, action: CareActionKind, now: Date, mandatorySleep = false): CareActionResult {
  const next: PetRow = { ...row, updatedAt: now };
  let kind: CareReactionKind = action;
  let message = "";

  /* Dopo la terza pastiglia anche Sveglia e Nanna sono bloccate: il riposo dura fino alla scadenza reale. */
  if (mandatorySleep) {
    return {
      next,
      kind: "blocked",
      message: "Sto ancora riposando: per 30 minuti non posso fare nessuna azione.",
      outcome: "blocked_sleep",
    };
  }

  const MSG = messagesForRow(row);
  const care = applyCareEffectPure(
    { satiety: row.satiety, happiness: row.happiness, energy: row.energy, sleeping: row.sleeping },
    action,
    careProfileOf(row),
  );
  const outcome = care.outcome;

  if (outcome === "blocked_sleep") {
    kind = "blocked";
    message = pick(MSG.sleepingBlocked, row.sleeps + row.meals);
  } else {
    next.satiety = care.satiety;
    next.happiness = care.happiness;
    next.energy = care.energy;
    next.sleeping = care.sleeping;
    switch (action) {
      case "feed":
        if (outcome === "full") {
          message = pick(MSG.feedFull, row.meals);
        } else {
          next.meals = row.meals + 1;
          next.traitPigra = learnTrait(row.traitPigra, 0.6);
          message = inCharacter(row, "feed", next.meals, pick(MSG.feed, next.meals));
          addBond(next, next.character, CARE_BOND.feed, {
            nowMs: now.getTime(), feed: true, cooldownMs: FEED_REWARD_MIN_GAP_MS,
          });
        }
        break;
      case "cuddle":
        next.cuddles = row.cuddles + 1;
        next.traitCoccolona = learnTrait(row.traitCoccolona, 1.2);
        message = inCharacter(row, "cuddle", next.cuddles, pick(MSG.cuddle, next.cuddles));
        addBond(next, next.character, CARE_BOND.cuddle, { nowMs: now.getTime(), cuddle: true });
        break;
      case "groom": {
        /* La toelettatura autonoma non conta come cura dell'umano: qui salviamo solo
           la spazzolatura richiesta davvero da chi gioca. */
        const mind = applyMindEvent(parseMind(row.mindJson, now.getTime()), "groom", now.getTime());
        next.mindJson = serializeMind(mind);
        message = pick(MSG.groom, row.meals + row.cuddles + row.plays + row.sleeps);
        addBond(next, next.character, CARE_BOND.groom, { nowMs: now.getTime(), reasonKey: "care:groom", cooldownMs: 3000 });
        break;
      }
      case "tap":
        next.taps = row.taps + 1;
        next.traitCuriosa = learnTrait(row.traitCuriosa, 0.5);
        message = pick(MSG.tap, row.cuddles + row.plays + row.meals);
        break;
      case "play":
        if (outcome === "tired" || row.energy < PLAY_MIN_ENERGY) {
          kind = "blocked";
          message = pick(MSG.playTired, row.plays);
        } else {
          next.plays = row.plays + 1;
          next.traitGiocosa = learnTrait(row.traitGiocosa, 1.2);
          message = inCharacter(row, "play", next.plays, pick(MSG.play, next.plays));
        }
        break;
      case "sleep":
        if (outcome === "already_sleeping" || row.sleeping) {
          kind = "blocked";
          message = pick(MSG.sleepingBlocked, row.sleeps);
        } else {
          next.sleeps = row.sleeps + 1;
          next.traitPigra = learnTrait(row.traitPigra, 0.8);
          message = pick(MSG.sleep, next.sleeps);
        }
        break;
      case "wake":
        if (outcome === "already_awake" || !row.sleeping) {
          kind = "blocked";
          message = row.character === "buddy" ? "Sono già sveglio, {nome}! Bau!"
            : row.character === "cookie" ? "Sono già sveglio, {nome}! Naso che freme!" : "Sono già sveglia, {nome}!";
        } else {
          message = pick(MSG.wake, row.sleeps);
        }
        break;
    }
  }

  if (kind !== "blocked") {
    next.brainJson = recordInteractionJson(next.brainJson, action, now);
  }
  return {
    next,
    kind,
    message: fillNameIn(withPetNameIn(message, next), next),
    outcome,
  };
}
