import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Legacy v21 single-row table (id = 1). Kept INTACT as automatic migration history/backup
// (never dropped): after migration 0009 + TS backfill the active game reads and writes ONLY
// `pet_profile_state` keyed by `profile_id`. Never written by the active game anymore.
export const petState = sqliteTable("pet_state", {
  id: integer("id").primaryKey(),
  satiety: real("satiety").notNull(),
  happiness: real("happiness").notNull(),
  energy: real("energy").notNull(),
  sleeping: integer("sleeping", { mode: "boolean" }).notNull().default(false),
  meals: integer("meals").notNull().default(0),
  cuddles: integer("cuddles").notNull().default(0),
  plays: integer("plays").notNull().default(0),
  sleeps: integer("sleeps").notNull().default(0),
  ownerName: text("owner_name"),
  traitGiocosa: real("trait_giocosa").notNull().default(50),
  traitCoccolona: real("trait_coccolona").notNull().default(50),
  traitCuriosa: real("trait_curiosa").notNull().default(50),
  traitPigra: real("trait_pigra").notNull().default(50),
  traitDispettosa: real("trait_dispettosa").notNull().default(50),
  traitArrabbiata: real("trait_arrabbiata").notNull().default(35),
  sizeScale: real("size_scale").notNull().default(1),
  character: text("character", { enum: ["nina", "buddy", "cookie"] }).notNull().default("nina"),
  bunnyName: text("bunny_name").notNull().default("Cookie"),
  catName: text("cat_name").notNull().default("Nina"),
  dogName: text("dog_name").notNull().default("Buddy"),
  brainJson: text("brain_json").notNull().default("{}"),
  emotionRing: integer("emotion_ring", { mode: "boolean" }).notNull().default(false),
  lifts: integer("lifts").notNull().default(0),
  taps: integer("taps").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Unica fonte di verità dello stato del peluche PER PROFILO (Lotto 3B + 2D).
 * Una riga per `profile_id`: statistiche, contatori, tratti, specie/nomi, `brainJson`
 * (ricordi episodici) e `bondJson` (Legame in colonna dedicata: NON in brainJson, così
 * `clearMemory` che azzera i ricordi della chat non cancella mai regali né Amicizia).
 */
export const petProfileState = sqliteTable("pet_profile_state", {
  profileId: text("profile_id").primaryKey(),
  satiety: real("satiety").notNull(),
  happiness: real("happiness").notNull(),
  energy: real("energy").notNull(),
  sleeping: integer("sleeping", { mode: "boolean" }).notNull().default(false),
  meals: integer("meals").notNull().default(0),
  cuddles: integer("cuddles").notNull().default(0),
  plays: integer("plays").notNull().default(0),
  sleeps: integer("sleeps").notNull().default(0),
  ownerName: text("owner_name"),
  traitGiocosa: real("trait_giocosa").notNull().default(50),
  traitCoccolona: real("trait_coccolona").notNull().default(50),
  traitCuriosa: real("trait_curiosa").notNull().default(50),
  traitPigra: real("trait_pigra").notNull().default(50),
  traitDispettosa: real("trait_dispettosa").notNull().default(50),
  traitArrabbiata: real("trait_arrabbiata").notNull().default(35),
  sizeScale: real("size_scale").notNull().default(1),
  character: text("character", { enum: ["nina", "buddy", "cookie"] }).notNull().default("nina"),
  bunnyName: text("bunny_name").notNull().default("Cookie"),
  catName: text("cat_name").notNull().default("Nina"),
  dogName: text("dog_name").notNull().default("Buddy"),
  brainJson: text("brain_json").notNull().default("{}"),
  emotionRing: integer("emotion_ring", { mode: "boolean" }).notNull().default(false),
  lifts: integer("lifts").notNull().default(0),
  taps: integer("taps").notNull().default(0),
  bondJson: text("bond_json").notNull().default("{}"),
  /** v22: mente animale (bisogni interiori, irritazione, fiducia, abitudini) in colonna dedicata. */
  mindJson: text("mind_json").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/**
 * Anagrafica dei profili + cronologia chat (`chat_json` è specifica per profilo).
 * `state_json` e `brain_json` restano le colonne legacy lasciate in tabella per non rompere
 * vecchi database (mai più lette/scritte come fonte di verità dopo la migrazione 3B):
 * lo stato vive in `pet_profile_state` e i fatti nel `brain_json` di `pet_profile_state`.
 * `createdAt` e `updatedAt` qui sono numeri interi in millisecondi (NON `timestamp_ms`/Date)!
 */
export const userProfiles = sqliteTable("user_profiles", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default(""),
  stateJson: text("state_json").notNull().default("{}"),
  brainJson: text("brain_json").notNull().default("{}"),
  chatJson: text("chat_json").notNull().default("[]"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const profileKv = sqliteTable("profile_kv", {
  k: text("k").primaryKey(),
  v: text("v").notNull(),
});
