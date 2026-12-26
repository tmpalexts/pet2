/* Album dei ricordi: soltanto eventi realmente occorsi.
 * Modulo puro e limitato: non legge la chat e non inventa attività per riempire le cartoline. */

import { canonicalGameId, type GameId, type PetId } from "./gameCatalog";

export const MEMORY_KINDS = [
  "return", "feed", "cuddle", "sleep", "game_win", "preference", "repair", "goal", "autonomy",
] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];

export interface MemoryEntry {
  id: string;
  /** chiave di deduplica facoltativa per un traguardo una sola volta */
  key?: string;
  /** ID dell'azione reale, distinto dalle chiavi dei traguardi */
  eventId?: string;
  pet: PetId;
  kind: MemoryKind;
  game?: GameId;
  title: string;
  text: string;
  /** epoch ms dell'evento reale */
  at: number;
}

export interface MemoryAlbum {
  entries: MemoryEntry[];
}

export const MAX_MEMORY_ENTRIES = 48;

export function createMemoryAlbum(): MemoryAlbum {
  return { entries: [] };
}

const cleanText = (value: unknown, max = 180): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
const validKind = (value: unknown): value is MemoryKind => MEMORY_KINDS.includes(value as MemoryKind);
const validPet = (value: unknown): value is PetId => value === "nina" || value === "buddy" || value === "cookie";

function albumObject(raw: unknown): Record<string, unknown> {
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
      if (Array.isArray(parsed)) return { entries: parsed };
    } catch { /* album vuoto */ }
    return {};
  }
  if (Array.isArray(raw)) return { entries: raw };
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  return {};
}

/** Lettura tollerante: JSON rotto, campi mancanti e valori strani non cancellano l'album. */
export function parseMemoryAlbum(raw: unknown): MemoryAlbum {
  const obj = albumObject(raw);
  const entries: MemoryEntry[] = [];
  const seenKeys = new Set<string>();
  const seenEvents = new Set<string>();
  const seenFallback = new Set<string>();
  const ids = new Set<string>();
  for (const value of Array.isArray(obj.entries) ? obj.entries : []) {
    if (!value || typeof value !== "object") continue;
    const r = value as Record<string, unknown>;
    const at = typeof r.at === "number" && Number.isFinite(r.at) && r.at > 0 ? Math.floor(r.at) : 0;
    const pet = validPet(r.pet) ? r.pet : null;
    const kind = validKind(r.kind) ? r.kind : null;
    if (!pet || !kind || !at) continue;
    const title = cleanText(r.title, 80) || "Un momento insieme";
    const text = cleanText(r.text, 180) || title;
    const key = cleanText(r.key, 100) || undefined;
    const eventId = cleanText(r.eventId, 100) || undefined;
    const keyIdentity = key ? `${pet}:key:${key}` : "";
    const eventIdentity = eventId ? `${pet}:event:${eventId}` : "";
    const fallbackIdentity = `${pet}:${kind}:${at}:${title}`;
    /* key e eventId sono namespace distinti: lo stesso testo può identificare
       un traguardo e un'azione reale senza cancellare l'uno o l'altro. */
    if ((keyIdentity && seenKeys.has(keyIdentity)) || (eventIdentity && seenEvents.has(eventIdentity)) || (!key && !eventId && seenFallback.has(fallbackIdentity))) continue;
    if (keyIdentity) seenKeys.add(keyIdentity);
    if (eventIdentity) seenEvents.add(eventIdentity);
    if (!key && !eventId) seenFallback.add(fallbackIdentity);
    const identity = eventIdentity || (key ? `${pet}:${key}` : fallbackIdentity);
    const baseId = cleanText(r.id, 100) || identity;
    let id = baseId;
    let suffix = 2;
    while (ids.has(id)) id = `${baseId}-${suffix++}`;
    ids.add(id);
    const entry: MemoryEntry = { id, pet, kind, title, text, at, ...(key ? { key } : {}), ...(eventId ? { eventId } : {}) };
    const game = canonicalGameId(r.game);
    if (game) entry.game = game;
    entries.push(entry);
  }
  return { entries: entries.slice(-MAX_MEMORY_ENTRIES) };
}

export function serializeMemoryAlbum(album: MemoryAlbum | null | undefined): string {
  return JSON.stringify(parseMemoryAlbum(album));
}

export interface MemoryInput {
  pet: PetId;
  kind: MemoryKind;
  at: number;
  title: string;
  text?: string;
  game?: GameId;
  /** se presente, lo stesso traguardo non viene registrato due volte */
  key?: string;
  /** se presente, la stessa azione reale non viene applicata due volte */
  eventId?: string;
}

/** Aggiunge un solo evento reale, con un tetto piccolo per non far crescere il salvataggio. */
export function recordMemory(album: MemoryAlbum | null | undefined, input: MemoryInput): MemoryAlbum {
  const current = parseMemoryAlbum(album);
  if (!validPet(input.pet) || !validKind(input.kind)) return current;
  const key = cleanText(input.key, 100) || undefined;
  const eventId = cleanText(input.eventId, 100) || undefined;
  if (key && current.entries.some((e) => e.key === key && e.pet === input.pet)) return current;
  if (eventId && current.entries.some((e) => e.pet === input.pet && e.eventId === eventId)) return current;
  const at = Number.isFinite(input.at) && input.at > 0 ? Math.floor(input.at) : 0;
  if (!at) return current;
  const title = cleanText(input.title, 80) || "Un momento insieme";
  const identity = key ?? eventId;
  const baseId = identity ? `${input.pet}:${identity}` : `${input.pet}:${input.kind}:${at}:${current.entries.length}`;
  let id = baseId;
  let suffix = 2;
  while (current.entries.some((e) => e.id === id)) id = `${baseId}-${suffix++}`;
  const game = canonicalGameId(input.game);
  const entry: MemoryEntry = {
    id,
    pet: input.pet,
    kind: input.kind,
    title,
    text: cleanText(input.text, 180) || title,
    at,
    ...(key ? { key } : {}),
    ...(eventId ? { eventId } : {}),
    ...(game ? { game } : {}),
  };
  return { entries: [...current.entries, entry].slice(-MAX_MEMORY_ENTRIES) };
}

export interface MemoryCardDefinition {
  id: string;
  kind: MemoryKind;
  title: string;
  hint: string;
}

/** Otto cartoline iniziali: sono suggerimenti, non eventi finti. */
export const MEMORY_CARDS: readonly MemoryCardDefinition[] = [
  { id: "primo-saluto", kind: "return", title: "Il primo saluto", hint: "Torna a trovarlo dopo un po' di tempo." },
  { id: "prima-pappa", kind: "feed", title: "La prima pappa", hint: "Offri un pasto con il pulsante Pappa." },
  { id: "prime-coccole", kind: "cuddle", title: "Le prime coccole", hint: "Fai una carezza o usa Coccole." },
  { id: "prima-nanna", kind: "sleep", title: "La prima nanna", hint: "Avvia una nanna tranquilla." },
  { id: "prima-vittoria", kind: "game_win", title: "La prima vittoria", hint: "Vinci una partita senza perdere progressi." },
  { id: "preferito", kind: "preference", title: "Il suo preferito", hint: "Gioca o offri la pappa: imparerai il suo preferito." },
  { id: "casa-in-ordine", kind: "repair", title: "Casa in ordine", hint: "Rimetti a posto un oggetto della stanza." },
  { id: "piccola-sfida", kind: "goal", title: "Una piccola sfida", hint: "Completa un obiettivo facoltativo." },
];

export function memoryCardsFor(album: MemoryAlbum | null | undefined, pet: PetId): Array<MemoryCardDefinition & { unlocked: boolean; entry?: MemoryEntry }> {
  const parsed = parseMemoryAlbum(album);
  return MEMORY_CARDS.map((card) => {
    const entry = parsed.entries
      .filter((e) => e.pet === pet && e.kind === card.kind)
      .sort((a, b) => b.at - a.at)[0];
    return { ...card, unlocked: Boolean(entry), ...(entry ? { entry } : {}) };
  });
}

export function memoriesFor(album: MemoryAlbum | null | undefined, pet: PetId): MemoryEntry[] {
  return parseMemoryAlbum(album).entries
    .filter((e) => e.pet === pet)
    .sort((a, b) => b.at - a.at);
}
