/** Salvataggio portabile SOLO della demo nel browser. AI, consenso e chiavi esclusi. */
export const BACKUP_KEYS = [
  "nina-demo-v1", "nina-giochi-v1", "nina-giochi-aperti-v1", "nina-giochi-aperti-v2",
  "nina-grattini-visti-v1", "nina-come-si-gioca-v1", "nina-ring-v16", "nina-suoni",
  "nina-vibrazione", "nina-special-toy",
] as const;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
type BackupKey = typeof BACKUP_KEYS[number];
type Values = Record<BackupKey, string | null>;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export interface BrowserBackup { format: "pet2-browser-backup"; version: 1; exportedAt: string; values: Values }
const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

function validProfiles(raw: string): number {
  const data: unknown = JSON.parse(raw);
  if (!isRecord(data) || typeof data.active !== "string" || !Array.isArray(data.people) || !isRecord(data.pets)) throw new Error("Dati dei profili non validi.");
  if (data.people.length < 1 || data.people.length > 100) throw new Error("Numero di profili non valido.");
  const ids = new Set<string>();
  for (const person of data.people) {
    if (!isRecord(person) || typeof person.id !== "string" || !person.id || person.id.length > 100 || ids.has(person.id) || typeof person.name !== "string" || !Array.isArray(person.chat) || !Object.hasOwn(data.pets, person.id) || !isRecord(data.pets[person.id])) throw new Error("Un profilo o il suo animale non è valido.");
    ids.add(person.id);
  }
  if (!ids.has(data.active)) throw new Error("Profilo attivo non valido.");
  return ids.size;
}

export function readBrowserBackup(store: Store, now = new Date()): BrowserBackup {
  const values = Object.fromEntries(BACKUP_KEYS.map((key) => [key, store.getItem(key)])) as Values;
  if (!values["nina-demo-v1"]) throw new Error("Nessun profilo salvato in questo browser.");
  validProfiles(values["nina-demo-v1"]);
  const backup: BrowserBackup = { format: "pet2-browser-backup", version: 1, exportedAt: now.toISOString(), values };
  // Usa la stessa validazione e lo stesso limite previsti per il ripristino.
  parseBrowserBackup(JSON.stringify(backup, null, 2));
  return backup;
}

export function parseBrowserBackup(text: string): { backup: BrowserBackup; profiles: number } {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error("Il file è troppo grande (massimo 10 MB).");
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new Error("Il file non è un JSON valido."); }
  if (!isRecord(data) || data.format !== "pet2-browser-backup" || data.version !== 1 || typeof data.exportedAt !== "string" || !isRecord(data.values)) throw new Error("Questo file non è un backup compatibile della demo.");
  const source = data.values;
  if (Object.keys(source).some((key) => !(BACKUP_KEYS as readonly string[]).includes(key))) throw new Error("Il backup contiene dati non riconosciuti.");
  const values = Object.create(null) as Values;
  for (const key of BACKUP_KEYS) {
    const value = source[key];
    if (value !== null && typeof value !== "string") throw new Error("Backup incompleto o non valido.");
    if (typeof value === "string" && key !== "nina-suoni" && key !== "nina-vibrazione" && key !== "nina-special-toy") {
      let parsed: unknown;
      try { parsed = JSON.parse(value); } catch { throw new Error("Un dato del backup è danneggiato."); }
      if (key === "nina-grattini-visti-v1" ? !Array.isArray(parsed) : !isRecord(parsed)) throw new Error("Un dato del backup ha un formato non valido.");
    }
    values[key] = value;
  }
  if (!values["nina-demo-v1"]) throw new Error("Il backup non contiene profili.");
  const profiles = validProfiles(values["nina-demo-v1"]);
  return { backup: { format: "pet2-browser-backup", version: 1, exportedAt: data.exportedAt, values }, profiles };
}

/** Rollback best effort: localStorage non offre transazioni atomiche. */
export function restoreBrowserBackup(store: Store, backup: BrowserBackup): void {
  const checked = parseBrowserBackup(JSON.stringify(backup)).backup;
  const before = Object.fromEntries(BACKUP_KEYS.map((key) => [key, store.getItem(key)])) as Values;
  try {
    for (const key of BACKUP_KEYS) {
      const value = checked.values[key];
      if (value === null) store.removeItem(key); else store.setItem(key, value);
    }
  } catch {
    let rollbackFailed = false;
    for (const key of BACKUP_KEYS) {
      try { const value = before[key]; if (value === null) store.removeItem(key); else store.setItem(key, value); } catch { rollbackFailed = true; }
    }
    throw new Error(rollbackFailed ? "Ripristino interrotto e recupero automatico non riuscito: usa la copia di sicurezza." : "Ripristino non riuscito: i dati precedenti sono stati ripristinati.");
  }
}
