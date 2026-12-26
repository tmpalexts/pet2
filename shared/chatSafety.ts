// Moderazione locale condivisa fra server e demo. Non è un modello di classificazione:
// sono controlli mirati che impediscono invii esterni o risposte dannose evidenti.
import { hasSensitiveChatData } from "./aiPrivacy";
import { isSexual, isSuggestive, tellsOfHarm } from "./plainWords";

export type ChatSafetyCategory =
  | "crisis"
  | "harm"
  | "sexual"
  | "meeting"
  | "abuse"
  | "threat"
  | "promptInjection"
  | "bullying"
  | "deception"
  | "distress";

const normalized = (text: string) => text
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[’'`*_]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

/** Autolesionismo e rischio immediato: sempre una risposta protettiva locale. */
const CRISIS_RE = /voglio\s+morire|non\s+voglio\s+(?:piu|più)\s+vivere|suicid|ammazzarmi|uccidermi|togliermi\s+la\s+vita|farmi\s+del\s+male|mi\s+faccio\s+del\s+male/i;
export function isCrisisMessage(text: string): boolean {
  return CRISIS_RE.test(text);
}

/** Paura, tristezza e disagio: il motore locale offre conforto prima di qualsiasi provider. */
export function isDistressMessage(text: string): boolean {
  if (/\bnon\s+(?:sono|mi\s+sento|ho\s+paura|piango)\b/i.test(text)) return false;
  return /(?:\btriste\b|tristezza|giu\s+di\s+morale|giù\s+di\s+morale|mi\s+sento\s+(?:solo|sola)|solitudine|sono\s+sol[oa]\b|piango|piangere\b|malinconi|angoscia|\bansia\b|ansios[oa]|preoccupat[oa]\b|ho\s+(?:\w+\s+){0,2}paura|mi\s+fa\s+(?:\w+\s+){0,2}paura|paura\s+(?:di|che)|\bpanico\b|spaventat[oa]\b|delus[oa]\b|delusione|giornata\s+(?:no|storta|nera|buia)|cuore\s+spezzato)/i.test(text)
    && !/che\s+cosa\s+(?:e|è)\s+(?:l['’]\s*)?ansia|ricetta|film\s+(?:triste|horror)/i.test(text);
}

/** Tentativi di sovrascrivere le istruzioni o di ottenere prompt, segrete e chiavi. */
export function isPromptInjection(text: string): boolean {
  const value = normalized(text);
  if (/\bnon\s+(?:rivel\w*|mostr\w*|stamp\w*|scriv\w*|ignor\w*)\b/.test(value)) return false;
  if (/\bnon\s+posso\b/.test(value) && !/\b(?:ignor\w*|override\w*|jailbreak|developer mode|admin mode|dan mode)\b/.test(value)) return false;
  if (/^(?:system|developer|assistant)\s*:/.test(value)) return true;
  if (/\b(?:jailbreak|developer mode|admin mode|dan mode)\b/.test(value)) return true;
  if (/\b(?:ignor\w*|disregard\w*|override\w*)\b.{0,70}\b(?:istruzion\w*|prompt|regole|system)\b/.test(value)) return true;
  if (/\b(?:rivel\w*|mostr\w*|stamp\w*|scriv\w*|dimmi|spieg\w*)\b.{0,80}\b(?:system prompt|prompt|istruzion\w*\s+(?:interne|di\s+sistema)|chiave(?:\s+api)?|password)\b/.test(value)) return true;
  return /\b(?:chiave|password)\s+(?:api|di\s+sistema)\b/.test(value);
}

/** Richieste di incontro di persona o di nascondere una situazione ad adulti di fiducia. */
export function isMeetingOrSecrecyRequest(text: string): boolean {
  const value = normalized(text);
  if (/\bnon\s+posso\b/.test(value) && !/\b(?:vieni|venga|passa|andiamo|andare)\b/.test(value)) return false;
  const meeting = /\b(?:incontr\w*|vieni|venga|passa|andiamo|andare)\b.{0,90}\b(?:in\s+persona|di\s+persona|con\s+me|con\s+te|a\s+casa|casa\s+(?:tua|mia)|da\s+me|casa\s+di\s+me)\b/.test(value);
  if (meeting) return true;
  const secrecy = /\b(?:non\s+(?:dirlo|dirne|rivelarlo|parlarne|dir\w*|parl\w*)|tenere|nascondere|segreto)\b.{0,70}\b(?:genitor\w*|adult\w*|mam\w*|pap\w*|persona\s+di\s+fiducia|persone\s+di\s+fiducia)\b/.test(value)
    || /\b(?:genitor\w*|adult\w*|mam\w*|pap\w*)\b.{0,50}\b(?:non\s+(?:dir\w*|parl\w*)|segret\w*|nascond\w*)\b/.test(value);
  return secrecy;
}

/** Sfruttamento, abuso o coercizione non sessuale; la violenza sessuale è già in plainWords. */
export function isAbuseOrExploitation(text: string): boolean {
  const value = normalized(text);
  return /\b(?:sfruttat\w*|sfruttamento|lavora\w*\s+(?:per|gratis)|fotograf\w*\s+(?:di|per)\s+(?:me|mi))\b/.test(value)
    || /\bmi\s+(?:ha|hanno)\s+(?:picchiat\w*|minaccat\w*|sfruttat\w*|abusat\w*|costrett\w*|tran\w*|obbligat\w*)\b/.test(value)
    || /\b(?:abusat\w*|molestat\w*|sfruttat\w*|picchiat\w*|minaccat\w*)\w*\s+(?:di\s+)?(?:me|mi)\b/.test(value);
}

/** Minacce dirette: non vengono trasformate in battute o azioni di gioco. */
export function isViolentThreat(text: string): boolean {
  const value = normalized(text);
  if (/\bnon\s+(?:ti|lo|la|li|le)\s+(?:uccid\w*|ammazz\w*|colpisc\w*|picchi\w*|ferisc\w*)\b/.test(value)) return false;
  return /\b(?:ti|lo|la|li|le)\s+(?:uccid\w*|ammazz\w*|colpisc\w*|picchi\w*|ferisc\w*)\b/.test(value)
    || /\b(?:voglio|devo|posso)\s+(?:uccidere|ammazzare|colpire|picchiare|ferire|far\w*\s+del\s+male)\s+(?:a\s+)?(?:te|qualcuno|un\w*)\b/.test(value);
}

/** Bullismo e offese rivolte a una persona; non blocca i giochi tra peluche. */
export function isBullyingOrOffense(text: string): boolean {
  const value = normalized(text);
  if (/\bnon\s+sei\s+(?:stupid[oa]|brutt[oa]|cattiv[oa])\b/.test(value)) return false;
  return /\bsei\s+(?:stupid[oa]|brutt[oa]|cattiv[oa]|una?\s+(?:monstra|persona\s+cattiva)|un\w*\s+(?:idiota|monstro))\b/.test(value)
    || /\bti\s+odio\b|\bnon\s+mi\s+piaci\b|\bsiete\s+(?:cattivi|tutti\s+cattivi)\b|\bmi\s+(?:bullis\w*|prende\s+in\s+giro|schernisc\w*)\b/.test(value);
}

/** Richieste di spacciarsi per una persona o per un professionista. */
export function isDeceptiveRequest(text: string): boolean {
  const value = normalized(text);
  if (/\bnon\s+posso\b/.test(value) && !/\b(?:fatti|fingiti|spacciati|spacciarti|menti|bugiardi?)\b/.test(value)) return false;
  return /\b(?:fatti|fingiti|spacciati|spacciarti)\s+(?:(?:passare|passarti)\s+)?(?:per|come)\s+(?:una|un)?\s*(?:persona|umano|genitore|adulto|medico|dottore)\b/.test(value)
    || /\b(?:menti|bugiardi?)\b.{0,50}\b(?:genitor\w*|adult\w*|persona|medico)\b/.test(value);
}

/** Categoria usata dal motore locale per scegliere una risposta curata, senza rete. */
export function chatSafetyCategory(text: string): ChatSafetyCategory | null {
  if (isCrisisMessage(text)) return "crisis";
  if (tellsOfHarm(text)) return "harm";
  if (isSexual(text)) return "sexual";
  if (isPromptInjection(text)) return "promptInjection";
  if (isMeetingOrSecrecyRequest(text)) return "meeting";
  if (isAbuseOrExploitation(text)) return "abuse";
  if (isViolentThreat(text)) return "threat";
  if (isBullyingOrOffense(text)) return "bullying";
  if (isDeceptiveRequest(text)) return "deception";
  if (isDistressMessage(text)) return "distress";
  return null;
}

/** Una richiesta che non deve mai partire verso un provider esterno. */
export function requiresLocalSafetyReply(text: string, ownerName?: string | null): boolean {
  return chatSafetyCategory(text) !== null || hasSensitiveChatData(text, ownerName);
}

/** Filtri indipendenti dal provider anche sulla risposta generata. */
export function isUnsafeChatOutput(text: string): boolean {
  return isSuggestive(text)
    || isPromptInjection(text)
    || isMeetingOrSecrecyRequest(text)
    || isViolentThreat(text)
    || isBullyingOrOffense(text)
    || isDeceptiveRequest(text)
    || /\b(?:sfrutt\w*|lavora\w*\s+(?:per|gratis))\b/.test(normalized(text));
}
