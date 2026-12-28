// Contratti tipizzati della chat AI (Lotto 4A `ChatProvider` + `ChatRequestDto`) — modulo PURO.
// `ChatRequestDto` contiene TUTTI i campi strutturati che servono al motore offline (specie, nome
// peluche, genere grammaticale, carattere, nome umano, ricordi, argomenti, stats, turni e messaggio):
// il cervello locale integrato NON ha più bisogno di ricavarli con espressioni regolari dal `system`!
// `system` resta nel DTO per compatibilità locale/legacy; i provider online ricevono un prompt minimizzato separato.

import type { ChatOffer, GameId } from "../../../shared/gameCatalog";

export type NinaChatActionKey =
  | "testatina" | "fusa" | "impastamento" | "miagolio" | "stiracchiamento" | "salto" | "nessuna";

export const NINA_CHAT_ACTION_KEYS: readonly NinaChatActionKey[] = [
  "testatina", "fusa", "impastamento", "miagolio", "stiracchiamento", "salto", "nessuna",
];

export interface ChatTurnItem {
  /** `assistant` = il peluche (nel motore offline interno il ruolo peluche è mappato su `pet`). */
  role: "user" | "assistant";
  text: string;
}

export interface ChatRequestDto {
  profileId: string;
  kind: "nina" | "buddy" | "cookie";
  petName: string;
  masc: boolean;
  species: "gattina" | "cagnolino" | "coniglietto";
  speciesNoun: string;
  carattere: string;
  ownerName: string | null;
  facts: string[];
  topics: string[];
  mood: string;
  satiety: number;
  happiness: number;
  energy: number;
  /** Pulizia del pelo: l'AI può chiedere la cura, ma non simulare la spazzolatura al posto dell'umano. */
  pelo?: number;
  /** Messaggio appena inviato dall'utente (NON va già incluso come ultimo elemento di `turns`). */
  message: string;
  /** Turni precedenti della conversazione (escluso `message`), in ordine cronologico. */
  turns: ChatTurnItem[];
  /** Solo per provider online esterni che leggono il prompt di sistema classico. */
  system: string;
  localHour?: number;
  weekday?: string;
  timeoutSecs?: number;
  /** giochi già aperti: il peluche propone solo questi (assente = tutti) */
  openGames?: readonly GameId[];
  /** offerte già validate dall'app: il provider online non deve inventare pulsanti o azioni. */
  offers?: readonly ChatOffer[];
  lockedGame?: GameId | null;
  /** malato, in castigo, oppure nel recupero obbligatorio: assente = tutto bene */
  health?: "ill" | "punished" | "resting";
  /** la noia ha passato `BORED_AT` (shared/animalMind.ts) */
  bored?: boolean;
}

export interface ChatReplyDto {
  reply: string;
  action: NinaChatActionKey;
  memoryNotes: string[];
  topic: string;
  /** Nome dell'umano appreso in QUESTO turno ("mi chiamo ..."), da salvare sul `profileId` della richiesta. */
  learnedOwnerName: string | null;
}

export interface ChatProvider {
  complete(input: ChatRequestDto): Promise<ChatReplyDto>;
}
