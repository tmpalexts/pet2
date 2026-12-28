// Schema Zod pubblico dello stato del peluche ritornato dalle azioni (`getState`, `doAction`, profili, …).
// Separato da `actions.ts` così sia `actions.ts` sia `profileActions.ts` lo importano SENZA cicli.

import { z } from "zod";

const bondEntrySchema = z.object({
  points: z.number(),
  best: z.number(),
  owed: z.object({ left: z.number(), late: z.number() }).nullable(),
  dayFull: z.boolean(),
  unlockedIds: z.array(z.enum(["cushion", "toy", "rest"])),
});

/** v22: mente animale come appare nello stato e nel salvataggio (valori già limitati lato dominio). */
export const animalMindSchema = z.object({
  noia: z.number(),
  curiosita: z.number(),
  coccole: z.number(),
  irritazione: z.number(),
  fiducia: z.number(),
  /** pulizia del pelo: absent nei salvataggi legacy, normalizzato da parseMind */
  pelo: z.number().optional(),
  abitudini: z.array(z.number()).max(24),
  ultimaVisitaMs: z.number(),
  ultimaRabbiaMs: z.number(),
  /* generation del reset: assente nei salvataggi precedenti */
  syncEpoch: z.number().optional(),
  /* mondo della casa (v23): validato e normalizzato da parseMind/parseWorld */
  mondo: z.any().optional(),
});

export const stateSchema = z.object({
  satiety: z.number(),
  happiness: z.number(),
  energy: z.number(),
  sleeping: z.boolean(),
  meals: z.number(),
  cuddles: z.number(),
  plays: z.number(),
  sleeps: z.number(),
  dayTogether: z.number(),
  mood: z.enum(["dorme", "affamata", "stanca", "triste", "felice", "serena"]),
  idleMessage: z.string(),
  ownerName: z.string().nullable(),
  traits: z.object({
    giocosa: z.number(), coccolona: z.number(), curiosa: z.number(), pigra: z.number(),
    dispettosa: z.number(), arrabbiata: z.number(),
  }),
  sizeScale: z.number(),
  character: z.enum(["nina", "buddy", "cookie"]),
  bunnyName: z.string(),
  petNames: z.object({ nina: z.string(), buddy: z.string(), cookie: z.string() }),
  brain: z.object({
    visits: z.number(), returns: z.number(), totalInteractions: z.number(),
    favorite: z.enum(["feed", "cuddle", "groom", "play", "tap"]).nullable(),
    usualFeedHour: z.number().nullable(), usualPlayHour: z.number().nullable(),
    facts: z.array(z.string()), lastAwayHours: z.number(), chatCount: z.number(),
  }),
  emotionRing: z.boolean(),
  carattere: z.enum(["giocosa", "coccolona", "curiosa", "pigra", "dispettosa", "arrabbiata", "equilibrata"]),
  hoursAway: z.number(),
  // Lotto 2D: Legame per personaggio di QUESTO profilo (persistito in pet_profile_state.bond_json).
  bond: z.object({ nina: bondEntrySchema, buddy: bondEntrySchema, cookie: bondEntrySchema }),
  mind: animalMindSchema.optional(),
});

export type PetState = z.infer<typeof stateSchema>;
