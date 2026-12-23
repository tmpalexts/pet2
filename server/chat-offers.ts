// Che cosa si può proporre con un pulsante sotto una risposta in chat. Puro.
// Decide quello che ha scritto chi gioca, mai il testo di un'AI: vale uguale con qualsiasi motore
// e le uniche voci possibili sono quelle dell'elenco chiuso `CHAT_OFFERS`.
import { FAVORITE_GAMES, offerLabel, plays, type ChatOffer, type GameId, type PetId } from "../shared/gameCatalog";
import { normalizeIt } from "./offline-tools";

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
  [/\bpercors|\bstell/, ["percorsi"]],
  [/\bacqua|\bschizz|\bpozzangher/, ["acqua"]],
  [/\bcapricc|\bdispett/, ["capricciosa"]],
  [/\brosicch|\bosso\b|\bpantofol/, ["rosicchia"]],
];
/** Sotto questa energia il peluche chiede la nanna, sopra l'altra ha voglia di giocare. */
export const TIRED_BELOW = 32, LIVELY_ABOVE = 72;

export type ChatWish = "calma" | "gioco" | "notte" | "stanco";
export function chatWish(norm: string): ChatWish | null {
  if (ASKS_CALM.test(norm)) return "calma";
  if (wantsPlay(norm)) return "gioco";
  if (SAYS_NIGHT.test(norm)) return "notte";
  return ASKS_TIRED.test(norm) ? "stanco" : null;
}

export function chatOffers(message: string, pet: PetId, state: { energy?: number; sleeping?: boolean } = {}): ChatOffer[] {
  const norm = normalizeIt(message);
  const { energy = 60, sleeping = false } = state;
  const nap: ChatOffer[] = sleeping ? [] : ["nanna"];
  switch (chatWish(norm)) {
    case "calma": return ["coccole", "percorsi"];
    case "gioco": {
      if (energy < TIRED_BELOW) return nap;
      const said = SAID.find(([re]) => re.test(norm))?.[1].filter((id) => plays(pet, id)) ?? [];
      return said.length ? [...said] : [...FAVORITE_GAMES[pet]];
    }
    case "notte": return nap;
    case "stanco": return energy < TIRED_BELOW ? nap : energy > LIVELY_ABOVE ? [...FAVORITE_GAMES[pet]] : [];
    default: return [];
  }
}

/** Per i motori online: quali pulsanti vedrà chi legge, così la risposta non ne promette altri. */
export function offersHint(offers: readonly ChatOffer[]): string {
  if (!offers.length) return "";
  return ` Sotto la tua risposta l'app mostra ${offers.length > 1 ? "i pulsanti" : "il pulsante"} ${offers.map((o) => `«${offerLabel(o)}»`).join(" e ")}: invita a toccar${offers.length > 1 ? "ne uno" : "lo"} e non proporre altri giochi o attività.`;
}
