// Porta (interfaccia TypeScript pura) per la persistenza dello stato del peluche per profilo (Lotti 3B e 4A).
// Nessun dettaglio di SQLite/Drizzle nella firma: il dominio parla solo di `profileId` e `PetRow`.

import type { PetRow } from "./petDefaults";

export interface PetRepository {
  /** Legge la riga di `profileId` (creandola con default sereni se non esiste ancora). */
  load(profileId: string): Promise<PetRow>;
  /** Salva la riga del solo `profileId` nella tabella per-profilo (mai su righe di altri profili). */
  save(profileId: string, data: PetRow): Promise<void>;
  /** Alias esplicito di `load` per chiarezza (`loadForProfile(profileId)`). */
  loadForProfile(profileId: string): Promise<PetRow>;
  /** Alias esplicito di `save` per chiarezza (`saveForProfile(profileId, data)`). */
  saveForProfile(profileId: string, data: PetRow): Promise<void>;
}
