// Che cosa si può proporre con un pulsante sotto una risposta in chat. Puro.
// Decide quello che ha scritto chi gioca, mai il testo di un'AI: vale uguale con qualsiasi motore
// e le uniche voci possibili sono quelle dell'elenco chiuso `CHAT_OFFERS`.
import { GAME_ORDER, pointsFor } from "../shared/gameUnlocks";
import { gameLabel, offerLabel, plays, type ChatOffer, type GameId, type PetId } from "../shared/gameCatalog";
import { normalizeIt } from "./offline-tools";
import { COAT_WISH_THRESHOLD } from "../shared/animalMind";

/** Aperture e code che non cambiano la domanda: «ma sei stanco oggi?», «ciao Nina, chi sei?». */
const ASK_LEAD = "^(?:(?:ciao|ehi|hey|ma|e|allora|scusa|dimmi|senti|dai|nina|buddy|cookie|tu)[ ,.?]+){0,4}";
const ASK_TAIL = "(?: (?:tu|oggi|adesso|ora|davvero|un po|con me|per me|di me|insieme|molto|tanto|ancora|di preciso|esattamente|nina|buddy|cookie))*[ ,.?]*$";
export const asks = (body: string) => new RegExp(`${ASK_LEAD}(?:${body})${ASK_TAIL}`);

export const ASKS_TIRED = asks("(?:sei|ti senti|non sei) (?:un po )?(?:stanc[oa]|assonnat[oa]|esaust[oa])|hai (?:un po di )?sonno|vuoi (?:dormire|riposare|fare la nanna|andare a nanna)");
/** «Giochiamo?», «ti va di giocare a palla?»: i giochi stanno nella stanza, quelli a parole (indovinelli) in chat. */
const ASKS_PLAY = new RegExp(`${ASK_LEAD}(?:giochiamo|facciamo (?:un(?: altro| bel)? gioco|una partita|qualche gioco)|gioca con me|giochi con me|(?:ti va|hai voglia|vuoi|ho voglia|mi va|voglio|andiamo)(?: di| a)? giocare|(?:a )?(?:che )?cosa giochiamo|a che gioco giochiamo|che giochi (?:ci sono|facciamo|conosci))(?: .*)?[ ?.]*$`);
const WORD_GAMES = /indovin|parole|quiz|in chat|storia/;
const wantsPlay = (norm: string) => ASKS_PLAY.test(norm) && !WORD_GAMES.test(norm) && norm.split(" ").length <= 9;
/** «Facciamo qualcosa di tranquillo?» */
const ASKS_CALM = asks("(?:facciamo|giochiamo a|voglio|vorrei|mi va|ti va|ho voglia)(?: di)?(?: fare| giocare a)? (?:qualcosa|qualche cosa|una cosa|un gioco) (?:di |piu |un po )*(?:tranquill[oa]|calm[oa]|rilassante|dolce)");
/** Richieste esplicite di toelettatura: il pulsante, non il testo dell'AI, avvia la cura. */
export const ASKS_GROOM = /\b(?:spazzol\w*|toelett\w*|pulisci(?:\s+(?:il|la))?\s+pelo|pulizia\s+del\s+pelo)\b/;

/** «Andiamo a dormire»: ci va anche il peluche. */
export const SAYS_NIGHT = asks("andiamo a (?:dormire|nanna|letto|fare la nanna)|(?:facciamo|fai) (?:la )?nanna|vai a (?:dormire|nanna)|e? ?ora di (?:dormire|fare la nanna|andare a nanna)|dormiamo|(?:vado|sto andando) a (?:dormire|letto|nanna)|buonanotte|buona notte");

/** Come si chiamano i giochi parlando. */
const SAID: readonly [RegExp, readonly GameId[]][] = [
  [/\briport|\blanci/, ["riporto", "pallina"]],
  [/\bpall(?:a|ina|e|ine)\b/, ["pallina", "riporto"]],
  [/\bagguato|\bpium/, ["agguato"]],
  [/\bscatol/, ["scatola"]],
  [/\bcorda|tira e molla/, ["corda"]],
  [/\bfarfall/, ["farfalla"]],
  [/\bnascondin|\btunnel\b/, ["nascondino"]],
  [/\bacqua|\bschizz|\bpozzangher|\bbagnat|\basciug|\bpanno\b|\bimpront/, ["acqua"]],
  [/\bcapricc|\bdispett/, ["capricciosa"]],
  [/\brosicch|\bosso\b|\bpantofol/, ["rosicchia"]],
];
/** Sotto questa energia il peluche chiede la nanna, sopra l'altra ha voglia di giocare. */
export const TIRED_BELOW = 32, LIVELY_ABOVE = 72;

export type ChatWish = "calma" | "gioco" | "notte" | "stanco" | "groom";
export function chatWish(norm: string): ChatWish | null {
  if (ASKS_GROOM.test(norm)) return "groom";
  if (ASKS_CALM.test(norm)) return "calma";
  if (wantsPlay(norm)) return "gioco";
  if (SAYS_NIGHT.test(norm)) return "notte";
  return ASKS_TIRED.test(norm) ? "stanco" : null;
}

const saidGames = (norm: string, pet: PetId): GameId[] => SAID.find(([re]) => re.test(norm))?.[1].filter((id) => plays(pet, id)) ?? [];

/** Ha chiesto per nome un gioco che questo peluche non ha ancora imparato. */
export function lockedGameAsked(message: string, pet: PetId, open?: readonly GameId[]): GameId | null {
  const norm = normalizeIt(message);
  if (!open || chatWish(norm) !== "gioco") return null;
  const said = saidGames(norm, pet);
  return said.length && !said.some((id) => open.includes(id)) ? said[0]! : null;
}

/** `open`: giochi già sbloccati (assente = tutti). Un gioco ancora chiuso non diventa mai un pulsante. */
export function chatOffers(message: string, pet: PetId, state: { energy?: number; sleeping?: boolean; open?: readonly GameId[]; pelo?: number } = {}): ChatOffer[] {
  const norm = normalizeIt(message);
  const isOpen = (id: GameId) => !state.open || state.open.includes(id);
  /* prima i due che gli somigliano di più, se li ha già; la pallina c'è sempre */
  const best = [...GAME_ORDER[pet].slice(1), "pallina" as const].filter(isOpen).slice(0, 2);
  const { energy = 60, sleeping = false, pelo } = state;
  if (sleeping) return [];
  const nap: ChatOffer[] = ["nanna"];
  switch (chatWish(norm)) {
    case "groom": return ["spazzolatura"];
    case "calma": return isOpen("nascondino") ? ["coccole", "nascondino"] : ["coccole"];
    case "gioco": {
      if (energy < TIRED_BELOW) return nap;
      const said = saidGames(norm, pet).filter(isOpen);
      return said.length ? said : best;
    }
    case "notte": return nap;
    case "stanco": return energy < TIRED_BELOW ? nap : energy > LIVELY_ABOVE ? best : [];
    default: return pelo !== undefined && pelo < COAT_WISH_THRESHOLD ? ["spazzolatura"] : [];
  }
}

/** Per i motori online: quali pulsanti vedrà chi legge, così la risposta non ne promette altri. */
export function offersHint(offers: readonly ChatOffer[], locked: GameId | null = null): string {
  const later = locked ? ` Il gioco «${gameLabel(locked)}» non è ancora aperto: si apre giocando insieme e facendo punti di Legame, oppure si prova per un giorno scegliendolo in «Gioca». Dillo con allegria.` : "";
  if (!offers.length) return later;
  return `${later} Sotto la tua risposta l'app mostra ${offers.length > 1 ? "i pulsanti" : "il pulsante"} ${offers.map((o) => `«${offerLabel(o)}»`).join(" e ")}: invita a toccar${offers.length > 1 ? "ne uno" : "lo"} e non proporre altri giochi o attività.`;
}

/** Che cosa risponde se gli chiedono un gioco ancora chiuso. */
export function lockedText(id: GameId, pet: PetId): string {
  return `«${gameLabel(id)}» non lo so ancora fare: lo imparo a ${pointsFor(pet, id)} punti di Legame, giocando e stando insieme. Ma ogni giorno te ne presto uno da provare: scegli in «Gioca».`;
}
