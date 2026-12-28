/* Album dei ricordi: soltanto eventi realmente occorsi.
 * Modulo puro e limitato: non legge la chat e non inventa attività per riempire le cartoline.
 *
 * Le 48 voci ordinarie sono una finestra per la UI. I traguardi e le identità
 * degli eventi già elaborati hanno campi separati e permanenti: evictare una
 * voce non deve richiudere una cartolina o far riapplicare la stessa azione. */

import { canonicalGameId, type GameId, type PetId } from "./gameCatalog";

export const MEMORY_KINDS = [
  "return", "feed", "cuddle", "groom", "sleep", "game_win", "preference", "repair", "goal", "autonomy",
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

/** Copia duratura del primo evento che ha sbloccato una cartolina. */
export interface MemoryMilestone {
  cardId: string;
  pet: PetId;
  at: number;
  entry: MemoryEntry;
}

/** Identità minima di un evento o chiave già registrati; nessun testo della chat. */
export interface MemoryReceipt {
  pet: PetId;
  at: number;
  key?: string;
  eventId?: string;
}

/** Segnaposto privo di testo per impedire che vecchie sync ripristinino un ricordo cancellato. */
export interface MemoryTombstone { pet: PetId; identity: string }
export interface MemoryEdit { pet: PetId; identity: string; title: string; text: string; at: number }
export interface MemoryAlbum {
  /** Finestra degli ultimi momenti mostrati nella UI. */
  entries: MemoryEntry[];
  /** Traguardi permanenti, uno per personaggio e cartolina. */
  milestones?: MemoryMilestone[];
  /** Registro durevole delle deduplicazioni, distinto dalle voci evicted. */
  receipts?: MemoryReceipt[];
  deleted?: MemoryTombstone[];
  edits?: MemoryEdit[];
}

export const MAX_MEMORY_ENTRIES = 48;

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

export function createMemoryAlbum(): MemoryAlbum {
  return { entries: [] };
}

const cleanText = (value: unknown, max = 180): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
const validKind = (value: unknown): value is MemoryKind => MEMORY_KINDS.includes(value as MemoryKind);
const validPet = (value: unknown): value is PetId => value === "nina" || value === "buddy" || value === "cookie";
const validAt = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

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

/** Normalizza una voce senza perdere il namespace fra chiave e ID evento. */
function cleanEntry(value: unknown): MemoryEntry | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const at = validAt(r.at) ? Math.floor(r.at) : 0;
  const pet = validPet(r.pet) ? r.pet : null;
  const kind = validKind(r.kind) ? r.kind : null;
  if (!pet || !kind || !at) return null;
  const title = cleanText(r.title, 80) || "Un momento insieme";
  const text = cleanText(r.text, 180) || title;
  const key = cleanText(r.key, 100) || undefined;
  const eventId = cleanText(r.eventId, 100) || undefined;
  const fallbackIdentity = `${pet}:${kind}:${at}:${title}`;
  const identity = eventId ? `${pet}:event:${eventId}` : key ? `${pet}:key:${key}` : fallbackIdentity;
  const entry: MemoryEntry = {
    id: cleanText(r.id, 100) || identity,
    pet,
    kind,
    title,
    text,
    at,
    ...(key ? { key } : {}),
    ...(eventId ? { eventId } : {}),
  };
  const game = canonicalGameId(r.game);
  if (game) entry.game = game;
  return entry;
}

function cleanMilestone(value: unknown): MemoryMilestone | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const cardId = cleanText(r.cardId ?? r.id, 100);
  const card = MEMORY_CARDS.find((item) => item.id === cardId);
  const pet = validPet(r.pet) ? r.pet : null;
  if (!card || !pet) return null;
  const rawEntry = r.entry && typeof r.entry === "object" ? r.entry as Record<string, unknown> : {};
  const at = validAt(r.at) ? Math.floor(r.at) : validAt(rawEntry.at) ? Math.floor(rawEntry.at) : 0;
  if (!at) return null;
  const entry = cleanEntry({
    ...rawEntry,
    id: cleanText(rawEntry.id, 100) || `milestone:${pet}:${cardId}`,
    pet,
    kind: card.kind,
    at,
    title: cleanText(rawEntry.title, 80) || card.title,
    text: cleanText(rawEntry.text, 180) || card.title,
  });
  if (!entry) return null;
  return { cardId, pet, at, entry: { ...entry, pet, kind: card.kind, at } };
}

function cleanReceipt(value: unknown): MemoryReceipt | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const pet = validPet(r.pet) ? r.pet : null;
  const at = validAt(r.at) ? Math.floor(r.at) : 0;
  const key = cleanText(r.key, 100) || undefined;
  const eventId = cleanText(r.eventId, 100) || undefined;
  if (!pet || !at || (!key && !eventId)) return null;
  return { pet, at, ...(key ? { key } : {}), ...(eventId ? { eventId } : {}) };
}

function addMilestone(map: Map<string, MemoryMilestone>, milestone: MemoryMilestone): void {
  const key = `${milestone.pet}:${milestone.cardId}`;
  const previous = map.get(key);
  /* La data più vecchia è quella del vero primo traguardo. */
  if (!previous || milestone.at < previous.at) map.set(key, milestone);
}

function receiptIdentity(receipt: MemoryReceipt): string {
  return JSON.stringify([receipt.pet, receipt.key ?? "", receipt.eventId ?? ""]);
}

function addReceipt(map: Map<string, MemoryReceipt>, receipt: MemoryReceipt): void {
  const key = receiptIdentity(receipt);
  const previous = map.get(key);
  if (!previous || receipt.at < previous.at) map.set(key, receipt);
}

function receiptFromEntry(entry: MemoryEntry): MemoryReceipt | null {
  if (!entry.key && !entry.eventId) return null;
  return {
    pet: entry.pet,
    at: entry.at,
    ...(entry.key ? { key: entry.key } : {}),
    ...(entry.eventId ? { eventId: entry.eventId } : {}),
  };
}

function memoryIdentity(entry: MemoryEntry): string {
  return entry.eventId ? `event:${entry.eventId}` : entry.key ? `key:${entry.key}` : `id:${entry.id}`;
}
function deletionKey(pet: PetId, identity: string): string { return JSON.stringify([pet, identity]); }

/** Elimina contenuto ordinario e copie dei traguardi; il segnaposto non contiene testo. */
export function deleteMemory(album: MemoryAlbum | undefined, pet: PetId, id: string): MemoryAlbum {
  const current = parseMemoryAlbum(album);
  const entry = current.entries.find((item) => item.pet === pet && item.id === id)
    ?? current.milestones?.find((item) => item.pet === pet && item.entry.id === id)?.entry;
  if (!entry) return current;
  return parseMemoryAlbum({ ...current, deleted: [...(current.deleted ?? []), { pet, identity: memoryIdentity(entry) }] });
}

/** Cambia soltanto le parole visibili: evento, data e identità restano invariati. */
export function editMemory(album: MemoryAlbum | undefined, pet: PetId, id: string, title: string, text: string, at: number): MemoryAlbum {
  const current = parseMemoryAlbum(album);
  const entry = current.entries.find((item) => item.pet === pet && item.id === id)
    ?? current.milestones?.find((item) => item.pet === pet && item.entry.id === id)?.entry;
  const cleanTitle = cleanText(title, 80), cleanBody = cleanText(text, 180);
  if (!entry || !cleanTitle || !cleanBody || !validAt(at)) return current;
  const old = current.edits?.find((item) => item.pet === pet && item.identity === memoryIdentity(entry));
  const stamp = Math.max(Math.floor(at), (old?.at ?? 0) + 1);
  return parseMemoryAlbum({ ...current, edits: [...(current.edits ?? []), { pet, identity: memoryIdentity(entry), title: cleanTitle, text: cleanBody, at: stamp }] });
}

/** Lettura tollerante: JSON rotto o campi mancanti non cancellano i dati permanenti. */
export function parseMemoryAlbum(raw: unknown): MemoryAlbum {
  const obj = albumObject(raw);
  const deleted = new Map<string, MemoryTombstone>();
  for (const raw of Array.isArray(obj.deleted) ? obj.deleted : []) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const pet = validPet(item.pet) ? item.pet : null;
    const identity = cleanText(item.identity, 220);
    if (pet && /^(event|key|id):.+/.test(identity)) deleted.set(deletionKey(pet, identity), { pet, identity });
  }
  const isDeleted = (entry: MemoryEntry) => deleted.has(deletionKey(entry.pet, memoryIdentity(entry)));
  const edits = new Map<string, MemoryEdit>();
  for (const raw of Array.isArray(obj.edits) ? obj.edits : []) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const pet = validPet(item.pet) ? item.pet : null;
    const identity = cleanText(item.identity, 220), title = cleanText(item.title, 80), text = cleanText(item.text, 180);
    const at = validAt(item.at) ? Math.floor(item.at) : 0;
    if (!pet || !/^(event|key|id):.+/.test(identity) || !title || !text || !at || deleted.has(deletionKey(pet, identity))) continue;
    const key = deletionKey(pet, identity), previous = edits.get(key), edit = { pet, identity, title, text, at };
    if (!previous || at > previous.at || (at === previous.at && JSON.stringify(edit) > JSON.stringify(previous))) edits.set(key, edit);
  }
  const applyEdit = (entry: MemoryEntry): MemoryEntry => {
    const edit = edits.get(deletionKey(entry.pet, memoryIdentity(entry)));
    return edit ? { ...entry, title: edit.title, text: edit.text } : entry;
  };
  const allEntries: MemoryEntry[] = [];
  for (const value of Array.isArray(obj.entries) ? obj.entries : []) {
    const entry = cleanEntry(value);
    if (entry && !isDeleted(entry)) allEntries.push(applyEdit(entry));
  }

  const milestones = new Map<string, MemoryMilestone>();
  for (const value of Array.isArray(obj.milestones) ? obj.milestones : []) {
    const milestone = cleanMilestone(value);
    if (milestone && !isDeleted(milestone.entry)) addMilestone(milestones, { ...milestone, entry: applyEdit(milestone.entry) });
  }
  const receipts = new Map<string, MemoryReceipt>();
  for (const value of Array.isArray(obj.receipts) ? obj.receipts : []) {
    const receipt = cleanReceipt(value);
    if (receipt) addReceipt(receipts, receipt);
  }

  /* La migrazione legge tutte le voci prima del tetto di 48: una vecchia entry
     evicted non può impedire di recuperare il primo traguardo ancora presente. */
  for (const entry of allEntries) {
    const receipt = receiptFromEntry(entry);
    if (receipt) addReceipt(receipts, receipt);
    for (const card of MEMORY_CARDS) {
      if (entry.kind === card.kind) {
        addMilestone(milestones, { cardId: card.id, pet: entry.pet, at: entry.at, entry: { ...entry } });
      }
    }
  }

  const entries: MemoryEntry[] = [];
  const seenKeys = new Set<string>();
  const seenEvents = new Set<string>();
  const seenFallback = new Set<string>();
  const ids = new Set<string>();
  for (const entry of allEntries) {
    const keyIdentity = entry.key ? `${entry.pet}:key:${entry.key}` : "";
    const eventIdentity = entry.eventId ? `${entry.pet}:event:${entry.eventId}` : "";
    const fallbackIdentity = `${entry.pet}:${entry.kind}:${entry.at}:${entry.title}`;
    if ((keyIdentity && seenKeys.has(keyIdentity)) || (eventIdentity && seenEvents.has(eventIdentity)) || (!entry.key && !entry.eventId && seenFallback.has(fallbackIdentity))) continue;
    if (keyIdentity) seenKeys.add(keyIdentity);
    if (eventIdentity) seenEvents.add(eventIdentity);
    if (!entry.key && !entry.eventId) seenFallback.add(fallbackIdentity);
    const baseId = entry.id;
    let id = baseId;
    let suffix = 2;
    while (ids.has(id)) id = `${baseId}-${suffix++}`;
    ids.add(id);
    entries.push({ ...entry, id });
  }

  const result: MemoryAlbum = { entries: entries.slice(-MAX_MEMORY_ENTRIES) };
  if (milestones.size > 0) result.milestones = [...milestones.values()];
  if (receipts.size > 0) result.receipts = [...receipts.values()];
  if (deleted.size > 0) result.deleted = [...deleted.values()];
  if (edits.size > 0) result.edits = [...edits.values()];
  return result;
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

/** True anche quando la voce originale è già evicted dall'album. */
export function hasMemoryEvent(album: MemoryAlbum | null | undefined, pet: PetId, eventId: string): boolean {
  const id = cleanText(eventId, 100);
  if (!id) return false;
  return Boolean(parseMemoryAlbum(album).receipts?.some((receipt) => receipt.pet === pet && receipt.eventId === id));
}

/** Aggiunge un solo evento reale e la sua ricevuta durevole, se ha un’identità. */
export function recordMemory(album: MemoryAlbum | null | undefined, input: MemoryInput): MemoryAlbum {
  const current = parseMemoryAlbum(album);
  if (!validPet(input.pet) || !validKind(input.kind)) return current;
  const key = cleanText(input.key, 100) || undefined;
  const eventId = cleanText(input.eventId, 100) || undefined;
  const alreadySaved = Boolean(current.receipts?.some((receipt) => receipt.pet === input.pet
    && ((key && receipt.key === key) || (eventId && receipt.eventId === eventId))));
  if (alreadySaved) return current;
  const at = validAt(input.at) ? Math.floor(input.at) : 0;
  if (!at) return current;
  const title = cleanText(input.title, 80) || "Un momento insieme";
  const identity = key ?? eventId;
  const baseId = identity ? `${input.pet}:${identity}` : `${input.pet}:${input.kind}:${at}:${current.entries.length}`;
  let id = baseId;
  let suffix = 2;
  while (current.entries.some((entry) => entry.id === id)) id = `${baseId}-${suffix++}`;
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
  const receipt: MemoryReceipt | null = key || eventId
    ? { pet: input.pet, at, ...(key ? { key } : {}), ...(eventId ? { eventId } : {}) }
    : null;
  return parseMemoryAlbum({
    entries: [...current.entries, entry],
    milestones: current.milestones ?? [],
    receipts: [...(current.receipts ?? []), ...(receipt ? [receipt] : [])],
    deleted: current.deleted ?? [],
    edits: current.edits ?? [],
  });
}

export function memoryCardsFor(album: MemoryAlbum | null | undefined, pet: PetId): Array<MemoryCardDefinition & { unlocked: boolean; entry?: MemoryEntry }> {
  const parsed = parseMemoryAlbum(album);
  return MEMORY_CARDS.map((card) => {
    const milestone = parsed.milestones?.find((item) => item.pet === pet && item.cardId === card.id);
    return milestone
      ? { ...card, unlocked: true, entry: milestone.entry }
      : { ...card, unlocked: false };
  });
}

export function memoriesFor(album: MemoryAlbum | null | undefined, pet: PetId): MemoryEntry[] {
  return parseMemoryAlbum(album).entries
    .filter((entry) => entry.pet === pet)
    .sort((a, b) => b.at - a.at);
}
