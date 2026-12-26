/* Collezione estetica della stanza: nessun vantaggio di gioco, solo personalizzazione.
 * Usa asset già presenti e non duplica i regali del Legame.
 *
 * Gli sblocchi sono permanenti: `decorSbloccati` nel mondo conserva gli ID già
 * ottenuti, mentre la finestra dei goal può essere ridotta senza richiuderli. */

import { completedGoalCount, type DailyGoal } from "./dailyGoals";
import type { PetId } from "./gameCatalog";

export const COLLECTION_ITEM_IDS = ["luna", "scintilla", "cuore", "pesciolino", "adesivi", "guirlanda"] as const;
export type CollectionItemId = (typeof COLLECTION_ITEM_IDS)[number];

export interface CollectionItemDefinition {
  id: CollectionItemId;
  label: string;
  description: string;
  /** null significa che lo sblocco dipende soltanto dagli obiettivi */
  bondAt: number | null;
  goalsAt: number | null;
}

export const COLLECTION_ITEMS: readonly CollectionItemDefinition[] = [
  { id: "luna", label: "Luna della stanza", description: "Una piccola luna per la sera.", bondAt: 36, goalsAt: null },
  { id: "scintilla", label: "Scintille affettuose", description: "Un dettaglio luminoso per il tuo angolo.", bondAt: 72, goalsAt: null },
  { id: "cuore", label: "Cuore nella stanza", description: "Un ricordo tenero da vedere ogni giorno.", bondAt: 120, goalsAt: null },
  { id: "pesciolino", label: "Pesciolino decorativo", description: "Un dettaglio piccolo per il tuo angolo.", bondAt: 180, goalsAt: null },
  { id: "adesivi", label: "Adesivi dei momenti", description: "Completa un obiettivo facoltativo.", bondAt: null, goalsAt: 1 },
  { id: "guirlanda", label: "Guirlanda di luci", description: "Completa tre obiettivi facoltativi.", bondAt: null, goalsAt: 3 },
];

export function isCollectionItem(value: unknown): value is CollectionItemId {
  return COLLECTION_ITEM_IDS.includes(value as CollectionItemId);
}

export function uniqueCollectionItems(values: readonly unknown[]): CollectionItemId[] {
  return [...new Set(values.filter(isCollectionItem))];
}

/** Unica normalizzazione per pannello, salvataggio e rendering: validi, sbloccati, unici, max tre. */
export function normalizeCollectionSelection(
  selected: readonly CollectionItemId[] | undefined,
  unlocked: readonly CollectionItemId[] = COLLECTION_ITEM_IDS,
): CollectionItemId[] {
  const allowed = new Set(unlocked);
  return uniqueCollectionItems(selected ?? [])
    .filter((id) => allowed.has(id))
    .slice(-3);
}

/**
 * Sblocca in base al Legame e ai goal, con due parametri opzionali per la migrazione:
 * `pet` isola il conteggio e `permanent` conserva gli ID già ottenuti.
 * Le chiamate a due argomenti mantengono il comportamento legacy di test e integratori.
 */
export function unlockedCollectionItems(
  bondBest: number,
  goals: readonly DailyGoal[] | undefined,
  pet?: PetId,
  permanent: readonly CollectionItemId[] = [],
): CollectionItemId[] {
  const values = Array.isArray(goals) ? goals : [];
  const relevant = pet ? values.filter((goal) => goal.pet === pet) : values;
  const done = completedGoalCount(relevant);
  const bond = Number.isFinite(bondBest) ? Math.max(0, bondBest) : 0;
  const unlocked = COLLECTION_ITEMS.filter((item) =>
    (item.bondAt !== null && bond >= item.bondAt) || (item.goalsAt !== null && done >= item.goalsAt),
  ).map((item) => item.id);
  /* `decorSbloccati` contiene solo premi legati ai goal; un campo corrotto
     non può trasformare un premio del Legame in uno sblocco gratuito. */
  const permanentGoals = uniqueCollectionItems(permanent).filter((id) =>
    COLLECTION_ITEMS.some((item) => item.id === id && item.goalsAt !== null),
  );
  return uniqueCollectionItems([...unlocked, ...permanentGoals]);
}

export function toggleCollectionSelection(
  selected: readonly CollectionItemId[] | undefined,
  id: CollectionItemId,
  unlocked: readonly CollectionItemId[],
  _pet: PetId,
): CollectionItemId[] {
  const current = normalizeCollectionSelection(selected, unlocked);
  if (!unlocked.includes(id)) return current.slice(-3);
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  /* massimo tre oggetti per non coprire la stanza o gli hotspot */
  return next.slice(-3);
}

export function collectionLabel(id: CollectionItemId): string {
  return COLLECTION_ITEMS.find((item) => item.id === id)?.label ?? id;
}

export function collectionForPet(_pet: PetId): readonly CollectionItemDefinition[] {
  return COLLECTION_ITEMS;
}
