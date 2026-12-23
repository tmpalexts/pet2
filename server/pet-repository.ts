// Implementazione SQLite/Drizzle di `PetRepository` sulla tabella `pet_profile_state` (una riga per `profile_id`).
// NON usa mai la vecchia `pet_state` condivisa, NON usa `user_profiles.state_json` come fonte di verità e NON fa swap!
// Ogni salvataggio è una breve transazione sulla sola riga di quel `profileId` (con sincronizzazione del nome
// anagrafico in `user_profiles.name` nella stessa transazione, così le due tabelle non divergono mai sul nome).

import { eq } from "drizzle-orm";
import * as schema from "./src/schema";
import {
  freshPetProfileFields,
  sanitizeFields,
  type PetRow,
} from "./src/domain/petDefaults";
import type { PetRepository } from "./src/domain/petRepositoryPort";

// Usiamo il tipo Drizzle specifico passato da local-backend; accettiamo `any` anche nei test con transazioni fittizie.
type DrizzleLike = {
  select: (...args: any[]) => any;
  insert: (...args: any[]) => any;
  update: (...args: any[]) => any;
  delete: (...args: any[]) => any;
  transaction: <T>(fn: (tx: any) => T) => T;
};

export function createPetRepository(db: DrizzleLike, onSaved?: (profileId: string) => void): PetRepository {
  function mapDbRow(r: any): PetRow {
    return {
      profileId: String(r.profileId),
      satiety: r.satiety, happiness: r.happiness, energy: r.energy,
      sleeping: Boolean(r.sleeping),
      meals: r.meals, cuddles: r.cuddles, plays: r.plays, sleeps: r.sleeps,
      ownerName: r.ownerName ?? null,
      traitGiocosa: r.traitGiocosa, traitCoccolona: r.traitCoccolona, traitCuriosa: r.traitCuriosa,
      traitPigra: r.traitPigra, traitDispettosa: r.traitDispettosa, traitArrabbiata: r.traitArrabbiata,
      sizeScale: r.sizeScale,
      character: r.character === "buddy" || r.character === "cookie" ? r.character : "nina",
      bunnyName: r.bunnyName, catName: r.catName, dogName: r.dogName,
      brainJson: r.brainJson || "{}", emotionRing: Boolean(r.emotionRing),
      lifts: r.lifts ?? 0, taps: r.taps ?? 0,
      bondJson: typeof r.bondJson === "string" ? r.bondJson : "{}",
      mindJson: typeof r.mindJson === "string" ? r.mindJson : "{}",
      createdAt: r.createdAt instanceof Date ? r.createdAt : new Date(r.createdAt),
      updatedAt: r.updatedAt instanceof Date ? r.updatedAt : new Date(r.updatedAt),
    };
  }

  function insertFreshSync(tx: any, profileId: string, overrides?: Partial<Omit<PetRow, "profileId">>): PetRow {
    const now = overrides?.updatedAt instanceof Date ? overrides.updatedAt : new Date();
    const defaults = freshPetProfileFields(now, {
      ownerName: overrides?.ownerName ?? null,
      ...overrides,
    });
    const payload: Record<string, unknown> = {
      profileId,
      ...defaults,
    };
    tx.insert(schema.petProfileState).values(payload).onConflictDoNothing().run();
    const found = tx.select().from(schema.petProfileState).where(eq(schema.petProfileState.profileId, profileId)).limit(1).all();
    return mapDbRow(found[0]);
  }

  async function loadOne(profileId: string): Promise<PetRow> {
      const id = String(profileId || "default");
      const rows = db.select().from(schema.petProfileState).where(eq(schema.petProfileState.profileId, id)).limit(1).all();
      if (rows.length && rows[0]) return mapDbRow(rows[0]);

      // Se esiste l'anagrafica in user_profiles ne ereditiamo il nome; altrimenti nome nullo.
      const u = db.select().from(schema.userProfiles).where(eq(schema.userProfiles.id, id)).limit(1).all();
      const ownerName = u[0] && typeof u[0].name === "string" && u[0].name.trim() ? u[0].name.trim() : null;
      return insertFreshSync(db, id, { ownerName });
  }

  async function saveOne(profileId: string, data: PetRow): Promise<void> {
      const id = String(profileId || "default");
      const clean = sanitizeFields(data, data.updatedAt || new Date());
      const dbVals = {
        satiety: clean.satiety, happiness: clean.happiness, energy: clean.energy,
        sleeping: clean.sleeping,
        meals: clean.meals, cuddles: clean.cuddles, plays: clean.plays, sleeps: clean.sleeps,
        ownerName: clean.ownerName,
        traitGiocosa: clean.traitGiocosa, traitCoccolona: clean.traitCoccolona, traitCuriosa: clean.traitCuriosa,
        traitPigra: clean.traitPigra, traitDispettosa: clean.traitDispettosa, traitArrabbiata: clean.traitArrabbiata,
        sizeScale: clean.sizeScale, character: clean.character,
        bunnyName: clean.bunnyName, catName: clean.catName, dogName: clean.dogName,
        brainJson: clean.brainJson, emotionRing: clean.emotionRing,
        lifts: clean.lifts, taps: clean.taps, bondJson: clean.bondJson, mindJson: clean.mindJson,
        createdAt: clean.createdAt, updatedAt: clean.updatedAt,
      };
      db.transaction((tx) => {
        const existing = tx.select({ profileId: schema.petProfileState.profileId })
          .from(schema.petProfileState)
          .where(eq(schema.petProfileState.profileId, id))
          .limit(1).all();
        if (existing.length) {
          tx.update(schema.petProfileState).set(dbVals).where(eq(schema.petProfileState.profileId, id)).run();
        } else {
          tx.insert(schema.petProfileState).values({ profileId: id, ...dbVals }).run();
        }
        // Tiene sincronizzato `user_profiles.name` SOLO per questo profilo (l'ananda `name` dell'umano).
        const u = tx.select({ name: schema.userProfiles.name }).from(schema.userProfiles).where(eq(schema.userProfiles.id, id)).limit(1).all();
        if (u.length && u[0]) {
          const currentName = typeof u[0].name === "string" ? u[0].name : "";
          const nextName = clean.ownerName ?? "";
          if (currentName !== nextName) {
            tx.update(schema.userProfiles)
              .set({ name: nextName, updatedAt: Date.now() })
              .where(eq(schema.userProfiles.id, id))
              .run();
          }
        }
      });
      onSaved?.(id);
  }

  return {
    load: loadOne,
    save: saveOne,
    loadForProfile: loadOne,
    saveForProfile: saveOne,
  };
}
