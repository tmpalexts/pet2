// Default centralizzati e normalizzazione righe peluche — modulo PURO (Lotto 3C).
// Usato da `actions.ts`, `profiles.ts`, migrazioni TS e `pet-repository.ts` così non esistono
// 5 copie diverse di `70/75/80` o dei tratti iniziali che poi divergono!

import { BASE_NEEDS } from "./needs";
import { createEmptyStoredBond, parseStoredBond, serializeStoredBond, prizeScore, unlockedGifts } from "./bond";
import { temperOf, type TemperId, type Traits } from "../../../shared/temperament";
import { careProfile, type CareProfile } from "../../../shared/careProfile";
import { createMind, parseMind, serializeMind, type AnimalMind } from "../../../shared/animalMind";
import { parseBrain } from "./brain";

export type CharacterKind = "nina" | "buddy" | "cookie";

export interface PetRow {
  profileId: string;
  satiety: number;
  happiness: number;
  energy: number;
  sleeping: boolean;
  meals: number;
  cuddles: number;
  plays: number;
  sleeps: number;
  ownerName: string | null;
  traitGiocosa: number;
  traitCoccolona: number;
  traitCuriosa: number;
  traitPigra: number;
  traitDispettosa: number;
  traitArrabbiata: number;
  sizeScale: number;
  character: CharacterKind;
  bunnyName: string;
  catName: string;
  dogName: string;
  brainJson: string;
  emotionRing: boolean;
  lifts: number;
  taps: number;
  bondJson: string;
  mindJson: string;
  createdAt: Date;
  updatedAt: Date;
}

export type PetProfileFields = Omit<PetRow, "profileId">;

export const DEFAULT_PET_NAMES: Record<CharacterKind, string> = { nina: "Nina", buddy: "Buddy", cookie: "Cookie" };

export const DEFAULT_TRAITS = Object.freeze({
  traitGiocosa: 50,
  traitCoccolona: 50,
  traitCuriosa: 50,
  traitPigra: 50,
  traitDispettosa: 50,
  traitArrabbiata: 35,
});

export function asCharacterKind(v: unknown, fallback: CharacterKind = "nina"): CharacterKind {
  return v === "nina" || v === "buddy" || v === "cookie" ? v : fallback;
}

export function freshPetProfileFields(
  now: Date,
  overrides: Partial<PetProfileFields> = {},
  previousMind?: AnimalMind,
): PetProfileFields {
  const base: PetProfileFields = {
    satiety: BASE_NEEDS.satiety,
    happiness: BASE_NEEDS.happiness,
    energy: BASE_NEEDS.energy,
    sleeping: false,
    meals: 0, cuddles: 0, plays: 0, sleeps: 0,
    ownerName: null,
    ...DEFAULT_TRAITS,
    sizeScale: 1,
    character: "nina",
    bunnyName: "Cookie",
    catName: "Nina",
    dogName: "Buddy",
    brainJson: "{}",
    emotionRing: false,
    lifts: 0, taps: 0,
    bondJson: serializeStoredBond(createEmptyStoredBond()),
    mindJson: serializeMind(createMind(now.getTime(), previousMind?.syncEpoch ?? previousMind?.ultimaVisitaMs)),
    createdAt: now,
    updatedAt: now,
  };
  return sanitizeFields({ ...base, ...overrides }, now);
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function str(v: unknown, fallback: string, maxLen = 40): string {
  return typeof v === "string" ? v.trim().slice(0, maxLen) || fallback : fallback;
}

function cleanOwner(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim().slice(0, 30);
  return t.length ? t : null;
}

function asDate(v: unknown, fallback: Date): Date {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    // SQLite timestamp_ms salva millisecondi; un numero minuscolo (< 1e11) sarebbe in secondi: trattalo come ms (valori reali ms ~1,7e12).
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date(fallback.getTime());
}

function isBool(v: unknown, fallback: boolean): boolean {
  if (v === true || v === 1 || v === "true") return true;
  if (v === false || v === 0 || v === "false") return false;
  return fallback;
}

/** Applica clamp e validazioni numeriche/tipi a campi già strutturati. */
export function sanitizeFields(fields: PetProfileFields, now: Date): PetProfileFields {
  return {
    satiety: clamp(num(fields.satiety, BASE_NEEDS.satiety), 0, 100),
    happiness: clamp(num(fields.happiness, BASE_NEEDS.happiness), 0, 100),
    energy: clamp(num(fields.energy, BASE_NEEDS.energy), 0, 100),
    sleeping: isBool(fields.sleeping, false),
    meals: Math.floor(Math.max(0, num(fields.meals, 0))),
    cuddles: Math.floor(Math.max(0, num(fields.cuddles, 0))),
    plays: Math.floor(Math.max(0, num(fields.plays, 0))),
    sleeps: Math.floor(Math.max(0, num(fields.sleeps, 0))),
    ownerName: cleanOwner(fields.ownerName),
    traitGiocosa: clamp(num(fields.traitGiocosa, DEFAULT_TRAITS.traitGiocosa), 0, 100),
    traitCoccolona: clamp(num(fields.traitCoccolona, DEFAULT_TRAITS.traitCoccolona), 0, 100),
    traitCuriosa: clamp(num(fields.traitCuriosa, DEFAULT_TRAITS.traitCuriosa), 0, 100),
    traitPigra: clamp(num(fields.traitPigra, DEFAULT_TRAITS.traitPigra), 0, 100),
    traitDispettosa: clamp(num(fields.traitDispettosa, DEFAULT_TRAITS.traitDispettosa), 0, 100),
    traitArrabbiata: clamp(num(fields.traitArrabbiata, DEFAULT_TRAITS.traitArrabbiata), 0, 100),
    sizeScale: clamp(num(fields.sizeScale, 1), 0.7, 1.35),
    character: asCharacterKind(fields.character),
    bunnyName: str(fields.bunnyName, "Cookie"),
    catName: str(fields.catName, "Nina"),
    dogName: str(fields.dogName, "Buddy"),
    brainJson: JSON.stringify(parseBrain(typeof fields.brainJson === "string" ? fields.brainJson : "{}")),
    emotionRing: isBool(fields.emotionRing, false),
    lifts: Math.floor(Math.max(0, num(fields.lifts, 0))),
    taps: Math.floor(Math.max(0, num(fields.taps, 0))),
    bondJson: serializeStoredBond(parseStoredBond(typeof fields.bondJson === "string" ? fields.bondJson : "{}")),
    mindJson: serializeMind(parseMind(typeof fields.mindJson === "string" ? fields.mindJson : "{}", now.getTime())),
    createdAt: asDate(fields.createdAt, now),
    updatedAt: asDate(fields.updatedAt, now),
  };
}

/**
 * Normalizza un oggetto proveniente o dalla riga SQLite legacy `pet_state` (Drizzle o raw),
 * oppure da `user_profiles.state_json` (in cui `createdAt`/`updatedAt` possono essere stringhe ISO
 * o ms numerici e le chiavi camelCase o snake_case) in `PetProfileFields` validi e puliti.
 */
export function normalizeLegacyPetFields(
  raw: Record<string, unknown> | null | undefined,
  now: Date,
  opts: { fallbackOwnerName?: string | null; fallbackBrainJson?: string; fallbackCharacter?: CharacterKind } = {},
): PetProfileFields {
  const r = raw || {};
  const pick = (camel: string, snake: string, def: unknown) =>
    r[camel] !== undefined ? r[camel] : r[snake] !== undefined ? r[snake] : def;

  const base = freshPetProfileFields(now, { character: opts.fallbackCharacter ?? "nina" });
  const fallbackOwner = cleanOwner(opts.fallbackOwnerName ?? null);

  const rawBrain = pick("brainJson", "brain_json", undefined);
  const brainCandidate = typeof rawBrain === "string" && rawBrain.trim()
    ? rawBrain
    : (typeof opts.fallbackBrainJson === "string" && opts.fallbackBrainJson ? opts.fallbackBrainJson : "{}");

  const ownerFromRaw = cleanOwner(pick("ownerName", "owner_name", null));

  return sanitizeFields({
    ...base,
    satiety: num(pick("satiety", "satiety", undefined), base.satiety),
    happiness: num(pick("happiness", "happiness", undefined), base.happiness),
    energy: num(pick("energy", "energy", undefined), base.energy),
    sleeping: isBool(pick("sleeping", "sleeping", false), false),
    meals: num(pick("meals", "meals", undefined), 0),
    cuddles: num(pick("cuddles", "cuddles", undefined), 0),
    plays: num(pick("plays", "plays", undefined), 0),
    sleeps: num(pick("sleeps", "sleeps", undefined), 0),
    ownerName: ownerFromRaw ?? fallbackOwner,
    traitGiocosa: num(pick("traitGiocosa", "trait_giocosa", undefined), base.traitGiocosa),
    traitCoccolona: num(pick("traitCoccolona", "trait_coccolona", undefined), base.traitCoccolona),
    traitCuriosa: num(pick("traitCuriosa", "trait_curiosa", undefined), base.traitCuriosa),
    traitPigra: num(pick("traitPigra", "trait_pigra", undefined), base.traitPigra),
    traitDispettosa: num(pick("traitDispettosa", "trait_dispettosa", undefined), base.traitDispettosa),
    traitArrabbiata: num(pick("traitArrabbiata", "trait_arrabbiata", undefined), base.traitArrabbiata),
    sizeScale: num(pick("sizeScale", "size_scale", undefined), base.sizeScale),
    character: asCharacterKind(pick("character", "character", opts.fallbackCharacter ?? base.character), opts.fallbackCharacter ?? base.character),
    bunnyName: str(pick("bunnyName", "bunny_name", undefined), base.bunnyName),
    catName: str(pick("catName", "cat_name", undefined), base.catName),
    dogName: str(pick("dogName", "dog_name", undefined), base.dogName),
    brainJson: brainCandidate,
    emotionRing: isBool(pick("emotionRing", "emotion_ring", undefined), false),
    lifts: num(pick("lifts", "lifts", undefined), 0),
    taps: num(pick("taps", "taps", undefined), 0),
    bondJson: typeof pick("bondJson", "bond_json", undefined) === "string"
      ? String(pick("bondJson", "bond_json", "{}"))
      : base.bondJson,
    mindJson: typeof pick("mindJson", "mind_json", undefined) === "string"
      ? String(pick("mindJson", "mind_json", "{}"))
      : base.mindJson,
    createdAt: asDate(pick("createdAt", "created_at", undefined), now),
    updatedAt: asDate(pick("updatedAt", "updated_at", undefined), now),
  }, now);
}

export function petNamesOf(row: { catName?: string; dogName?: string; bunnyName?: string }): Record<CharacterKind, string> {
  return {
    nina: row.catName?.trim() || "Nina",
    buddy: row.dogName?.trim() || "Buddy",
    cookie: row.bunnyName?.trim() || "Cookie",
  };
}

export function petNameOf(
  row: { catName?: string; dogName?: string; bunnyName?: string; character?: CharacterKind },
  character?: CharacterKind,
): string {
  const ch = character ?? row.character ?? "nina";
  return petNamesOf(row)[ch];
}

export type CharacterTraitKey = TemperId;
type TraitFields = Pick<PetProfileFields, "traitGiocosa" | "traitCoccolona" | "traitCuriosa" | "traitPigra" | "traitDispettosa" | "traitArrabbiata">;
export const traitsOf = (row: TraitFields): Traits => ({
  giocosa: row.traitGiocosa, coccolona: row.traitCoccolona, curiosa: row.traitCuriosa,
  pigra: row.traitPigra, dispettosa: row.traitDispettosa, arrabbiata: row.traitArrabbiata,
});

/** Carattere e regali già ricevuti dal peluche attivo: decidono quanto valgono le cure e quanto scendono i bisogni. */
export function careProfileOf(row: TraitFields & Pick<PetProfileFields, "bondJson" | "character">): CareProfile {
  return careProfile(traitsOf(row), unlockedGifts(prizeScore(parseStoredBond(row.bondJson), row.character)));
}

export function carattereOf(row: TraitFields): CharacterTraitKey {
  return temperOf(traitsOf(row)).id;
}
