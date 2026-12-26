/* Progressi del gioco come funzione pura.
 * L'evento reale entra qui, il mondo aggiornato ne esce: niente React, timer o API.
 * La coordinazione con il motore e il salvataggio resta nel client; il modulo è puro,
 * così client e test usano esattamente le stesse regole. */

import type { GameId, PetId } from "./gameCatalog";
import { dayNumber, type WorldState } from "./homeWorld";
import { advanceDailyGoals, goalDefinitionForGoal, type GoalEvent } from "./dailyGoals";
import { hasMemoryEvent, recordMemory, type MemoryInput, type MemoryKind } from "./memoryAlbum";
import { discoverFood, discoverGame, preferenceLine } from "./personalPreferences";
import { unlockedCollectionItems } from "./collection";

export type ProgressEvent = GoalEvent | "sleep" | "return";

export interface ProgressMemory {
  kind: MemoryKind;
  title: string;
  text?: string;
  /** Chiave di deduplica di un traguardo. */
  key?: string;
  /** Identificativo dell'azione reale: la stessa risposta non la applica due volte. */
  eventId?: string;
  game?: GameId;
}

export interface ApplyProgressEventInput {
  world: WorldState;
  pet: PetId;
  event: ProgressEvent;
  game?: GameId;
  memory: ProgressMemory;
  /** epoch ms dell'evento reale */
  at: number;
  /** nome visualizzato usato nelle preferenze e nei testi */
  petName: string;
  /** giochi realmente aperti per questo personaggio e questo profilo */
  availableGames?: readonly GameId[];
}

/** Applica un solo evento reale al mondo, senza inventare attività o penalità. */
export function applyProgressEvent({
  world,
  pet,
  event,
  game,
  memory,
  at,
  petName,
  availableGames,
}: ApplyProgressEventInput): WorldState {
  const eventAt = Number.isFinite(at) && at > 0 ? Math.floor(at) : 0;
  if (!eventAt) return world;
  const { eventId: rawEventId, ...memoryInput } = memory;
  const eventId = rawEventId?.replace(/\s+/g, " ").trim().slice(0, 100) || undefined;
  /* L'ID appartiene all'azione, non al testo: una risposta ritardata o una
     sync ripetuta non deve avanzare di nuovo obiettivi e preferenze. */
  if (eventId && hasMemoryEvent(world.album, pet, eventId)) return world;
  /* Migra anche i goal già presenti nel mondo prima che ensureDailyGoals
     li pruni o sostituisca una sfida su un gioco ora chiuso. */
  const pets = ["nina", "buddy", "cookie"] as const;
  const permanentBefore = new Map<PetId, ReturnType<typeof unlockedCollectionItems>>();
  for (const pet of pets) {
    permanentBefore.set(pet, unlockedCollectionItems(0, world.obiettivi, pet, world.decorSbloccati?.[pet]));
  }
  const day = dayNumber(eventAt, world.primoGiornoMs);
  const oldPreferences = world.preferenze?.[pet];
  const preferences: NonNullable<WorldState["preferenze"]> = { ...world.preferenze };
  if (event === "feed") preferences[pet] = discoverFood(oldPreferences, pet);
  if (event === "game_win" && game) preferences[pet] = discoverGame(oldPreferences, pet, game);
  const nextPreferences = preferences[pet];
  const memories: MemoryInput[] = [];
  const addMemory = (input: Omit<MemoryInput, "pet" | "at">) => {
    /* Le chiavi dei traguardi valgono una sola volta. Un pasto, una coccola o
       una vittoria reale sono momenti distinti anche nello stesso giorno;
       eventId identifica invece l'azione stessa. */
    memories.push({
      ...input,
      pet,
      at: eventAt,
      ...(input.key ? { key: input.key } : {}),
    });
  };

  addMemory({
    ...memoryInput,
    ...(game ? { game } : {}),
    ...(eventId ? { eventId } : {}),
  });
  let next = world;
  if (event !== "sleep" && event !== "return") {
    const advanced = advanceDailyGoals(next.obiettivi, pet, day, event, game, availableGames);
    next = { ...next, obiettivi: advanced.goals };
    for (const goal of advanced.completed) {
      const definition = goalDefinitionForGoal(pet, day, goal, availableGames);
      addMemory({
        kind: "goal",
        title: definition?.title ?? "Obiettivo completato",
        text: definition?.description,
        key: `goal:${pet}:${day}:${goal.id}`,
      });
    }
  }

  next = { ...next, preferenze: preferences };
  if (nextPreferences && !oldPreferences?.foodKnown && nextPreferences.foodKnown) {
    addMemory({
      kind: "preference",
      title: "Il suo preferito",
      text: preferenceLine(pet, "food", petName, nextPreferences),
      key: `preference:food:${pet}`,
    });
  }
  if (nextPreferences && !oldPreferences?.gameKnown && nextPreferences.gameKnown) {
    addMemory({
      kind: "preference",
      title: "Il suo preferito",
      text: preferenceLine(pet, "game", petName, nextPreferences),
      key: `preference:game:${pet}`,
    });
  }
  for (const input of memories) next = { ...next, album: recordMemory(next.album, input) };
  /* Gli sblocchi estetici entrano in un campo permanente: il prune dei vecchi
     goal non può più richiuderli, e la sync unirà gli ID per personaggio. */
  const decorSbloccati = { ...next.decorSbloccati };
  let collectionChanged = false;
  for (const pet of pets) {
    const unlocked = unlockedCollectionItems(0, next.obiettivi, pet, [
      ...(permanentBefore.get(pet) ?? []),
      ...(next.decorSbloccati?.[pet] ?? []),
    ]);
    if (unlocked.length > 0) {
      decorSbloccati[pet] = unlocked;
      collectionChanged = true;
    }
  }
  if (collectionChanged) next = { ...next, decorSbloccati };
  return next;
}
