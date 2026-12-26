// Motore delle risposte di chat per Nina, Buddy e Cookie (v16).
//
// Come funziona:
// - Se nelle Impostazioni AI il provider scelto è diverso da "offline" (Gemini, Groq, Ollama o
//   un endpoint personalizzato OpenAI-compatibile) ed è configurato (chiave presente se serve),
//   prova a chiedere la risposta al modello online con schema strutturato JSON.
// - Se il provider online non risponde (chiave sbagliata, quota esaurita, timeout, modello
//   inesistente, risposta non valida...) NON fa mai fallire la chat: risponde col nostro motore
//   offline locale intelligente e registra onestamente in aiManager.recordEngine che è stato un
//   fallback offline (il client lo legge da GET /api/ai-status -> lastEngine).
// - Se provider è "offline", usa direttamente il cervello locale curato (offline-brain.ts +
//   offline-tools.ts + offline-knowledge.ts), con piani in passi, conversazione multi-turno,
//   ricordi pertinenti presi SOLO da brain.facts che arrivano nel system dal database.
// - I ricordi si leggono e si salvano SOLO nel database del gioco (colonne owner_name e brain_json):
//   qui non salviamo ricordi dell'umano in file separati né in cache durevoli. Gli stati di sessione
//   che restano in RAM (piano attivo, indovinello aperto, ultimo testo riassunto) si azzerano con
//   `resetOfflineSessions()` chiamato da local-backend quando si esegue clearMemory.
// - Quando l'umano dice "mi chiamo ..." (sia offline sia online) salviamo subito il nome con
//   `onLearnOwnerName` (che aggiorna owner_name nel DB) e aggiungiamo "l'umano si chiama X" nei memoryNotes.

import {
  AI_PRESETS,
  createAiManager,
  getPreset,
  redactSecret,
  type AiManager,
  type AiProviderId,
  type ChatMessageWire,
} from "./ai-settings-core";
import {
  computeMemoryNotes,
  computeTopic,
  createOfflineBrain,
  parsePromptConversation,
  type OfflineBrainEngine,
  type OfflineTurn,
} from "./offline-brain";
import { hasSensitiveChatData, minimizeOutboundText } from "../shared/aiPrivacy";
import { isUnsafeChatOutput, requiresLocalSafetyReply } from "../shared/chatSafety";
import { offersHint } from "./chat-offers";

export { hasSensitiveChatData, minimizeOutboundText } from "../shared/aiPrivacy";

/** Messaggi a cui risponde sempre il testo curato sul dispositivo, senza chiamare i servizi esterni. */
const answersAlone = (userText: string, ownerName?: string | null): boolean =>
  requiresLocalSafetyReply(userText, ownerName);
const NOT_PLAIN = "risposta non adatta";
/** Una risposta non sicura non arriva in chat: al suo posto risponde il motore offline. */
function mustBePlain(reply: string): void {
  if (isUnsafeChatOutput(reply)) throw new Error(NOT_PLAIN);
}

export type NinaChatAction =
  | "testatina"
  | "fusa"
  | "impastamento"
  | "miagolio"
  | "stiracchiamento"
  | "salto"
  | "nessuna";

export interface CompleteOptions {
  schema?: { parse(value: unknown): unknown };
  system?: string;
  timeout_secs?: number;
  [key: string]: unknown;
}

export interface LocalInferenceHooks {
  onLearnOwnerName?: (name: string) => void | Promise<void>;
  aiManager?: AiManager;
  storageDir?: string;
}

interface FullReply {
  reply: string;
  action: NinaChatAction;
  memoryNotes: string[];
  topic: string;
}

const VALID_ACTIONS = new Set<NinaChatAction>([
  "testatina",
  "fusa",
  "impastamento",
  "miagolio",
  "stiracchiamento",
  "salto",
  "nessuna",
]);

// Sessioni di chat volatili per personaggio: solo in RAM, mai salvate su disco.
const sessionEngines = new Map<string, OfflineBrainEngine>();

export function resetOfflineSessions(): void {
  for (const e of sessionEngines.values()) e.clearSession();
  sessionEngines.clear();
}

/** Cancella SOLO le sessioni di chat in RAM del profilo `profileId` (non quelle degli altri profili!). */
export function clearOfflineSession(profileId: string): void {
  const prefix = `${profileId}::`;
  for (const [key, engine] of [...sessionEngines.entries()]) {
    if (key.startsWith(prefix)) {
      try { engine.clearSession(); } catch { /* ignora */ }
      sessionEngines.delete(key);
    }
  }
}

/** True se in RAM esiste ancora una sessione offline del profilo `profileId` (usato per verifiche di isolamento). */
export function hasOfflineSession(profileId: string): boolean {
  const prefix = `${profileId}::`;
  for (const key of sessionEngines.keys()) {
    if (key.startsWith(prefix)) return true;
  }
  return false;
}

function getSessionEngine(key: string): OfflineBrainEngine {
  let e = sessionEngines.get(key);
  if (!e) {
    e = createOfflineBrain();
    sessionEngines.set(key, e);
  }
  return e;
}

/* --------------------------------------------------------------------------
   Estrazione profilo personaggio, nome umano, ricordi e stato da `system`
   (testi che `server/src/actions.ts` compone leggendo lo stato dal database a ogni turno)
   -------------------------------------------------------------------------- */

function ownerFromSystem(system: string): string | undefined {
  const m = system.match(/Il tuo umano si chiama ([^:.\n]{1,50}):/);
  return m?.[1]?.trim() || undefined;
}

function profileFromSystem(system: string): {
  kind: "nina" | "buddy" | "cookie";
  petName: string;
  masc: boolean;
  species: "gattina" | "cagnolino" | "coniglietto";
  speciesNoun: string;
  carattere: string;
} {
  const isBuddy = system.includes("cagnolino di peluche") || system.includes(", cagnolino");
  const isCookie = system.includes("coniglietto di peluche") || system.includes(", coniglietto");
  const kind: "nina" | "buddy" | "cookie" = isBuddy ? "buddy" : isCookie ? "cookie" : "nina";
  const nameMatch = system.match(/Sei ([^,\n]+), (?:gattina|cagnolino|coniglietto) di peluche/);
  const fallbackName = kind === "buddy" ? "Buddy" : kind === "cookie" ? "Cookie" : "Nina";
  const petName = (nameMatch?.[1] || fallbackName).trim();
  const masc = kind !== "nina";
  const charMatch = system.match(/Il tuo carattere è soprattutto ([a-zA-Zà-öø-ÿ]+)/i);
  return {
    kind,
    petName,
    masc,
    species: kind === "buddy" ? "cagnolino" : kind === "cookie" ? "coniglietto" : "gattina",
    speciesNoun: kind === "buddy" ? "cagnolino" : kind === "cookie" ? "coniglietto" : "gattina",
    carattere: charMatch?.[1]?.toLowerCase() || "equilibrata",
  };
}

function factsFromSystem(system: string): string[] {
  const m = system.match(/Cose che ricordi di [^:\n]+ dalle conversazioni passate:\s*([^\n]+?)(?=\.\s*(?:Nel gioco|Di solito|È tornat|Ultimi argomenti|$)|$)/i);
  if (!m?.[1]) return [];
  return m[1]
    .split(";")
    .map((s) => s.trim().replace(/\.$/, ""))
    .filter((s) => s.length > 2)
    .slice(0, 24);
}

function topicsFromSystem(system: string): string[] {
  const m = system.match(/Ultimi argomenti di cui avete parlato:\s*([^.\n]+)\./);
  if (!m?.[1]) return [];
  return m[1].split(",").map((s) => s.trim()).filter(Boolean);
}

function moodAndStatsFromSystem(system: string): { mood?: string; satiety?: number; happiness?: number; energy?: number } {
  const m = system.match(/nel gioco ora sei ([a-zA-Zà-öø-ÿ]+)\s*\(sazietà\s+(\d+),\s*felicità\s+(\d+),\s*energia\s+(\d+)\)/i);
  if (!m) return {};
  return {
    mood: m[1],
    satiety: Number(m[2]),
    happiness: Number(m[3]),
    energy: Number(m[4]),
  };
}

/* --------------------------------------------------------------------------
   Nomi dell'umano ("mi chiamo ..."): sicuri contro "mi chiamo triste / molto / ..."
   -------------------------------------------------------------------------- */

const NON_NAME_WORDS = new Set([
  "stanco", "stanca", "triste", "felice", "contento", "contenta", "molto", "poco", "arrabbiato", "arrabbiata",
  "qui", "quello", "quella", "io", "sempre", "davvero", "solo", "sola", "come", "cosi", "così", "anche", "ancora",
  "qua", "uno", "una", "un", "non", "mi", "chiamo", "chiamano", "qui", "bene", "male", "nuovo", "nuova", "giovane",
  "piccolo", "piccola", "grande", "pronto", "pronta", "lento", "veloce", "tu", "lei", "lui", "prego", "grazie",
  "scusa", "senti", "vedi", "strano", "strana", "frustrato", "frustrata", "fuori", "niente", "nessuno", "qui",
]);

function isPlausibleNameToken(tok: string): boolean {
  if (!tok) return false;
  if (tok.length < 2 || tok.length > 24) return false;
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ'’-]+$/.test(tok)) return false;
  if (NON_NAME_WORDS.has(tok.toLowerCase())) return false;
  return true;
}

function extractIntroName(userText: string): string | null {
  // "mi chiamo Marco", "il mio nome è Giulia", "mi chiamano Paolo"
  const m = userText.match(/\b(?:mi\s+chiamo|mi\s+chiamano|il\s+mio\s+nome\s+(?:è|e)|il\s+mio\s+nome\s+e')\s+([A-Za-zÀ-ÖØ-öø-ÿ'’-]{2,24}(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ'’-]{2,20})?)/i);
  if (!m?.[1]) return null;
  const parts = m[1].split(/\s+/).filter(Boolean);
  const cleanParts: string[] = [];
  for (const p of parts) {
    const normP = p.toLowerCase();
    if (normP === "e" || normP === "ed") break;
    if (!isPlausibleNameToken(p)) break;
    cleanParts.push(p.charAt(0).toUpperCase() + p.slice(1));
    if (cleanParts.length >= 2) break;
  }
  return cleanParts.length ? cleanParts.slice(0, 2).join(" ") : null;
}

/* --------------------------------------------------------------------------
   Pulizia e validazione delle risposte (offline o online)
   -------------------------------------------------------------------------- */

function cleanChatReply(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/?think>/gi, "")
    // La moltiplicazione come "12*12" o "45*3+2" diventa "12×12" PRIMA di togliere gli asterischi:
    // cosi' "quanto fa 45*3+2?" non si trasforma mai in 453+2 e non resta nemmeno un simbolo '*'.
    .replace(/(\d)\s*\*\s*(?=[\d(])/g, "$1×")
    .replace(/\*+/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // link markdown -> solo testo leggibile
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 3500);
}

function buildFullReply(
  reply: string,
  action: string | undefined,
  memoryNotes: string[],
  topic: string,
  options: CompleteOptions,
): FullReply {
  const safeAction = (VALID_ACTIONS.has(action as NinaChatAction) ? action : "nessuna") as NinaChatAction;
  const cleanNotes: string[] = [];
  for (const n of memoryNotes) {
    const c = String(n || "").replace(/\s+/g, " ").replace(/\*/g, "").trim().slice(0, 155);
    if (c.length >= 5 && !cleanNotes.some((k) => k.toLowerCase() === c.toLowerCase())) {
      cleanNotes.push(c);
      if (cleanNotes.length >= 3) break;
    }
  }
  const cleanTopic = topic.replace(/[.\n]+/g, " ").trim().slice(0, 55) || "chiacchierata";
  const out: FullReply = {
    reply: cleanChatReply(reply) || "Sono qui con te!",
    action: safeAction,
    memoryNotes: cleanNotes,
    topic: cleanTopic,
  };
  if (!out.reply) out.reply = "Eccomi qui!";
  return options.schema ? (options.schema.parse(out) as FullReply) : out;
}

/* --------------------------------------------------------------------------
   Adattamento alla chiamata online OpenAI-compatibile (Gemini, Groq, Ollama, custom)
   -------------------------------------------------------------------------- */

function buildOnlineSystemPrompt(baseSystem: string, pet: { petName: string; masc: boolean; speciesNoun: string }): string {
  return `${baseSystem}

FORMATO OBBLIGATORIO DELLA RISPOSTA:
Devi rispondere ESCLUSIVAMENTE con un oggetto JSON valido (senza testo prima o dopo il JSON, senza markdown) con questi campi esatti:
- "reply": stringa. La risposta che ${pet.petName} dice all'umano in italiano naturale, concreto e utile (usa "\\n" per gli a capo; MAI il simbolo asterisco in nessun caso, nemmeno per moltiplicare: usa la parola "per" o il simbolo ×; niente didascalie). Tu sei ${pet.masc ? "un maschio: concorda sempre i tuoi aggettivi al maschile (contento, felice, pronto, scatenato)" : "una femmina: concorda sempre i tuoi aggettivi al femminile (contenta, felice, pronta, scatenata)"} (${pet.speciesNoun} di peluche di nome ${pet.petName}) e in primo luogo un compagno di peluche affettuoso che si affeziona davvero: accogli, rassicura e fai sentire il legame quando parlano di emozioni o ti danno affetto (ricambia i ti voglio bene con tenerezza, non come un ringraziamento!). Non indovinare mai il genere della persona dai nomi e non chiedere il nome reale: usa parole neutre. Aiuta con concretezza ciò che chiede l'umano nel messaggio corrente, senza inventare ricordi o storico non forniti. Tono adatto anche ai bambini e agli anziani (semplice, gentile, senza violenza né spaventi). Linguaggio sempre pulito: niente allusioni, niente doppi sensi, niente romanticismo o seduzione. L'affetto è quello di un peluche: fusa, testatine, scodinzolii e «ti voglio bene», mai baci in bocca, mai frasi come «non smettere», «proprio lì» o «sono tutto tuo». Se l'umano porta il discorso sul sesso, di' con gentilezza che non ne parli e proponi una storia, un gioco o un altro argomento. Se l'umano fa capire che vuole farsi del male, che non vuole più vivere o che è in pericolo, lascia da parte il gioco: rispondi con calma e affetto, invitalo a parlare subito con una persona fidata vicina e a chiamare il 112 (o il Telefono Azzurro 19696 se ha meno di 18 anni). Non scrivere MAI in "reply" parole tecniche come IP, API, rate limit, chiavi o modelli: la risposta deve sembrare una vera chiacchiera col tuo peluche. Sii diretto e conciso (1-3 frasi salvo quando ti chiedono un piano o una lista): se ti chiedono un calcolo dai subito il risultato esatto senza aggiungere divisioni o altre operazioni che non hai fatto.
- "action": stringa, ESATTAMENTE uno di questi 7 valori: ["testatina","fusa","impastamento","miagolio","stiracchiamento","salto","nessuna"].
- "memoryNotes": array di massimo 3 stringhe (può essere vuoto []!), in terza persona ("l'umano ..."), che raccolgono SOLO fatti nuovi e stabili detti in QUESTO turno dall'umano su di sé (preferenze, lavoro, studio, progetti, nomi propri). Non ripetere fatti che sono già elencati nei ricordi sopra. Non inventare mai fatti che non ha detto!
- "topic": stringa breve (2-4 parole) che descrive l'argomento della risposta.`;
}

interface OnlinePetContext {
  petName: string;
  masc: boolean;
  speciesNoun: string;
  carattere?: string;
}

function cleanOnlinePet(pet: OnlinePetContext, ownerName?: string | null): OnlinePetContext {
  const clean = (value: unknown, max: number) => minimizeOutboundText(String(value ?? "").replace(/[\r\n]/g, " "), ownerName).slice(0, max);
  return {
    ...pet,
    petName: clean(pet.petName, 40) || "Nina",
    speciesNoun: clean(pet.speciesNoun, 30),
    carattere: clean(pet.carattere, 50),
  };
}

/** Contesto minimo per il provider: niente nome umano, ID, ricordi o storico. */
function safeOnlineBaseSystem(
  pet: OnlinePetContext,
  stats: { mood?: string; satiety?: number; happiness?: number; energy?: number },
  offerHint = "",
  ownerName?: string | null,
): string {
  const safePet = cleanOnlinePet(pet, ownerName);
  const mood = minimizeOutboundText(String(stats.mood || "sereno").replace(/[\r\n]/g, " "), ownerName).slice(0, 40);
  const character = safePet.carattere || "equilibrata";
  return [
    `Sei ${safePet.petName}, ${safePet.speciesNoun} di peluche; il tuo carattere è ${character}.`,
    `Nel gioco sei ${mood} (sazietà ${Math.round(stats.satiety ?? 70)}, felicità ${Math.round(stats.happiness ?? 75)}, energia ${Math.round(stats.energy ?? 80)}).`,
    minimizeOutboundText(offerHint, ownerName),
    "Non conoscere o chiedere il nome reale dell'umano, un identificativo del profilo, una posizione o contatti. Non ricevere ricordi esterni: usa solo il messaggio corrente e rispondi in modo breve e adatto all'età.",
  ].filter(Boolean).join(" ");
}

function tryParseOnlineJson(raw: string): { reply?: unknown; action?: unknown; memoryNotes?: unknown; topic?: unknown } | null {
  const cleaned = raw.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
  // Prova parsing diretto
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && typeof (parsed as { reply?: unknown }).reply === "string") {
      return parsed as { reply: unknown };
    }
  } catch {
    // Prova a estrarre il primo oggetto { ... } completo nel testo
  }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const slice = cleaned.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(slice);
      if (parsed && typeof parsed === "object" && typeof (parsed as { reply?: unknown }).reply === "string") {
        return parsed as { reply: unknown };
      }
    } catch {
      return null;
    }
  }
  return null;
}

function shortFriendlyReason(err: unknown, presetLabel: string, secret: string | undefined, model: string): string {
  const rawMsg = String((err as { message?: unknown })?.message || err || "errore sconosciuto");
  const safe = redactSecret(rawMsg, secret).replace(/\s+/g, " ");
  const st = Number((err as { status?: unknown })?.status || 0);
  const lower = `${st} ${safe}`.toLowerCase();
  if (lower.includes(NOT_PLAIN)) return `La risposta arrivata da ${presetLabel} non era adatta a questa stanza: ti ho risposto io, col mio motore offline.`;
  if (presetLabel === "AI gratis online") {
    if (st === 429 || lower.includes("429") || lower.includes("occupati") || lower.includes("limite gratuito")) {
      return "In questo momento i canali AI gratuiti online sono tutti molto affollati (hanno raggiunto il limite gratuito): ho usato subito il mio cervello offline integrato qui sul PC, che funziona sempre senza internet. Riprova a chiedermelo online fra qualche minuto!";
    }
    return "In questo momento non riesco a collegarmi ai canali AI gratuiti su Internet (rete assente o servizio non raggiungibile): ti sto rispondendo col motore offline integrato sul tuo PC, che non ha bisogno di internet.";
  }
  if (st === 401 || st === 403 || lower.includes("401") || lower.includes("403") || lower.includes("api key") || lower.includes("unauthorized")) {
    return `${presetLabel} non ha accettato la chiave (errore ${st || 401}): controlla o cambia la chiave nelle Impostazioni AI. Intanto ti rispondo col motore offline locale.`;
  }
  if (st === 429 || lower.includes("429") || lower.includes("rate limit") || lower.includes("quota")) {
    return `${presetLabel} ha raggiunto il limite gratuito di richieste al momento (errore 429): riprova tra poco. Per adesso ti risponde il mio cervello offline locale!`;
  }
  if (st === 404 || lower.includes("404") || lower.includes("model") && lower.includes("not found") || lower.includes("not_found")) {
    return `Il modello «${model}» non è stato trovato su ${presetLabel} (errore 404): scegline uno valido dalle Impostazioni AI. Intanto ti risponde il motore offline locale.`;
  }
  if (st === 0 || lower.includes("timeout") || lower.includes("abort") || lower.includes("fetch failed") || lower.includes("econnrefused") || lower.includes("network") || lower.includes("enotfound")) {
    return `Non riesco a contattare ${presetLabel} in questo momento (rete non raggiungibile o troppo tempo di attesa). Ti risponde subito il motore offline locale!`;
  }
  if (lower.includes("schema") || lower.includes("invalid_type") || lower.includes("json") || lower.includes("parse")) {
    return `La risposta online di ${presetLabel} non aveva un formato leggibile: l'ho sostituita subito con la risposta del mio motore offline locale, così la chat continua senza problemi!`;
  }
  return `${presetLabel} non è riuscito a completare la richiesta (${safe.slice(0, 140)}). Ho risposto con il motore offline locale integrato per non lasciarti a mani vuote!`;
}

export function createLocalInference(hooks: LocalInferenceHooks = {}) {
  const aiManager: AiManager =
    hooks.aiManager ||
    createAiManager({
      log: (msg) => console.warn("[nina-ai]", msg),
    });

  return async function complete(prompt: string, options: CompleteOptions = {}): Promise<FullReply> {
    const system = options.system || "";
    const prof = profileFromSystem(system);
    const facts = factsFromSystem(system);
    const topics = topicsFromSystem(system);
    const stats = moodAndStatsFromSystem(system);
    if (options.health === "resting") {
      return buildFullReply(
        `Sto ancora dormendo per recuperare, ${prof.petName}. I 30 minuti sono ore reali: non posso fare nessuna azione.`,
        "nessuna",
        [],
        "il recupero",
        options,
      );
    }

    // Nome dell'umano letto dallo stato DB (da system). Se in questo turno l'utente dice un nome
    // nuovo ("mi chiamo ..."), quello vince subito perché è la dichiarazione più recente!
    const storedOwner = ownerFromSystem(system);
    const parsedConversation = parsePromptConversation(prompt, prof.petName, storedOwner);
    let turns: OfflineTurn[] = parsedConversation.turns.length
      ? parsedConversation.turns
      : [{ role: "user", text: prompt.replace(/\n?Rispondi come [^\n]+\.?$/i, "").trim() }];
    let userText = parsedConversation.currentUserText || turns.filter((t) => t.role === "user").slice(-1)[0]?.text || prompt.trim();
    // Se ci sono righe dopo l'ultimo turno utente (non succede con actions.ts, ma per sicurezza), usa l'ultimo turno user.
    if (!userText.trim()) userText = prompt.replace(/\n?Rispondi come .*/g, "").trim();

    // 1) Ascolto immediato di "mi chiamo ..." indipendente da online o offline!
    const introName = extractIntroName(userText);
    let effectiveOwner = storedOwner;
    if (introName) {
      effectiveOwner = introName;
      try {
        await hooks.onLearnOwnerName?.(introName);
      } catch (err) {
        console.warn("[pet] non sono riuscito a salvare il nome dell'umano:", (err as Error)?.message || err);
      }
      // Se la frase era principalmente la presentazione del nome (non contiene un'altra richiesta ben separata),
      // possiamo rispondere subito con calore — funziona identico sia offline sia online!
      const afterIntro = userText
        .replace(/\b(?:io\s+)?(?:mi\s+chiamo|mi\s+chiamano|il\s+mio\s+nome\s+(?:è|e)|il\s+mio\s+nome\s+e')\s+[A-Za-zÀ-ÖØ-öø-ÿ'’-]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ'’-]+)?/i, " ")
        .replace(/\b(?:piacere|un piacere|molto piacere|tanto piacere|piacere di conoscerti|lieto|lieta|contento|contenta|felice|sono felice|ciao|buongiorno|buonasera|salve|ehi|hey|mi presento|mi chiamo|non è vero|non e vero)\b/gi, " ")
        .replace(/[\s,.;:!?]+/g, "")
        .trim();
      if (afterIntro.length < 4) {
        const vib = prof.kind === "buddy"
          ? "Bau! Che bel nome!"
          : prof.kind === "cookie"
            ? "Che bel nome... mi ha fatto ballare le orecchie!"
            : "Miao, che bel nome!";
        const replyIntro = `${vib} Piacere davvero, ${introName}! Ho imparato il tuo nome e non lo scorderò più. Raccontami qualcosa di te o di come è andata oggi la tua giornata: ho le orecchie pronte per ascoltarti!`;
        return buildFullReply(
          replyIntro,
          "testatina",
          [`l'umano si chiama ${introName}`],
          "il tuo nome",
          options,
        );
      }
    }

    const localNotes = computeMemoryNotes(userText);
    const introNotes = introName ? [`l'umano si chiama ${introName}`] : [];
    const mergedLocalNotes = [...introNotes, ...localNotes].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 3);
    const localTopic = computeTopic(userText, mergedLocalNotes);

    const runOfflineLocal = (topicOverride?: string): FullReply => {
      const pidForSession = typeof options.profileId === "string" && options.profileId ? options.profileId : "legacy";
      const sessionKey = `${pidForSession}::${prof.kind}:${prof.petName}`;
      const engine = getSessionEngine(sessionKey);
      const result = engine.respond({
        profile: {
          kind: prof.kind,
          petName: prof.petName,
          masc: prof.masc,
          species: prof.species,
          carattere: prof.carattere,
        },
        ownerName: effectiveOwner,
        turns,
        facts,
        topics,
        mood: stats.mood,
        satiety: stats.satiety,
        happiness: stats.happiness,
        energy: stats.energy,
      });
      // Evitiamo doppioni banali nei notes quando ripetiamo le stesse cose già dentro facts.
      const notesForNow = mergedLocalNotes.filter((n) => !facts.some((f) => f.toLowerCase() === n.toLowerCase()));
      return buildFullReply(result.reply, result.action, notesForNow, topicOverride || localTopic, options);
    };

    // 2) Controlliamo quale provider ha scelto l'utente nelle impostazioni AI
    let cfg = { provider: "offline" as AiProviderId, model: "", baseUrl: "", apiKey: "", updatedAt: 0 };
    try {
      cfg = aiManager.loadStored();
    } catch (err) {
      console.warn("[pet] lettura impostazioni AI non riuscita, uso motore offline:", (err as Error)?.message || err);
    }

    const preset = AI_PRESETS.find((p) => p.id === cfg.provider) || getPreset("offline");
    const hasRequiredKey = !preset.needsKey || Boolean(cfg.apiKey && cfg.apiKey.trim());
    const privacyCheck = cfg.provider === "offline" ? null : aiManager.privacyDecision(cfg.provider, cfg.baseUrl || preset.baseUrl);
    const wantsOnline = cfg.provider !== "offline" && privacyCheck?.allowed === true;
    const privacyBlocked = cfg.provider !== "offline" && privacyCheck?.allowed === false;

    // Il gate del manager decide prima della rete. Il motore locale resta sempre disponibile,
    // anche quando il consenso manca, è scaduto o è stato revocato.
    if (!wantsOnline || answersAlone(userText, effectiveOwner)) {
      const fullLocal = runOfflineLocal();
      aiManager.recordEngine({
        provider: "offline",
        label: getPreset("offline").shortLabel,
        online: false,
        fallback: privacyBlocked,
        reason: privacyBlocked ? `Per privacy il motore locale risponde: ${privacyCheck?.message || "consenso esterno non valido"}.` : undefined,
        at: Date.now(),
      });
      return fullLocal;
    }

    // Se vuole online ma non ha ancora messo la chiave obbligatoria: non blocchiamo la chat, avvisiamo con onestà!
    if (!hasRequiredKey) {
      const fullLocal = runOfflineLocal();
      aiManager.recordEngine({
        provider: cfg.provider,
        label: preset.shortLabel,
        online: false,
        fallback: true,
        reason: `Hai scelto ${preset.shortLabel}, ma manca ancora la chiave API per usarlo online: per questo ti sto rispondendo col motore offline locale. Aggiungi la chiave (è gratuita da ${preset.keyUrl || "sito del servizio"}) nelle Impostazioni AI quando vuoi!`,
        at: Date.now(),
      });
      return fullLocal;
    }

    // 3) Tentativo online tramite aiManager.completeStructuredChat
    try {
      const onlinePet = cleanOnlinePet(prof, effectiveOwner);
      const jsonInstruction = buildOnlineSystemPrompt(safeOnlineBaseSystem(onlinePet, stats, "", effectiveOwner), onlinePet);
      const wireMessages: ChatMessageWire[] = [{ role: "system", content: jsonInstruction }];
      // Lo storico e i ricordi restano sul dispositivo: online va solo il messaggio corrente sanitizzato.
      wireMessages.push({ role: "user", content: minimizeOutboundText(userText, effectiveOwner) });

      const timeoutMs = Math.max(10, Math.min(options.timeout_secs || 60, 70)) * 1000;
      let timer: NodeJS.Timeout | undefined;
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout oltre ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
      });

      let content: string;
      let onlineLaneLabel = "";
      try {
        const res = await Promise.race([aiManager.completeStructuredChat(wireMessages), timeoutPromise]);
        content = res.content || "";
        if (cfg.provider === "free" && res.laneLabel && res.modelLabel) {
          onlineLaneLabel = `${res.laneLabel} · ${res.modelLabel}`;
        }
      } finally {
        if (timer) clearTimeout(timer);
      }

      let parsedJson = tryParseOnlineJson(content);
      if (!parsedJson) {
        // Molti modelli aperti in italiano scrivono una risposta buona in testo semplice invece che in JSON.
        // Non buttiamola via se e' pulita: usiamola come battuta, calcolando noi azione/ricordi/topic!
        const trimmed = content.trim();
        let plain = "";
        const fieldMatch = trimmed.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/);
        if (fieldMatch) {
          try { plain = JSON.parse(`"${fieldMatch[1]}"`) as string; } catch { plain = fieldMatch[1] as string; }
        } else if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
          plain = trimmed;
        }
        plain = cleanChatReply(plain).replace(/^["'«»]+|["'»]+$/g, "").trim();
        if (plain.length >= 3 && !/^(thinking|let me|okay, i|dobbiamo ragionare)/i.test(plain)) {
          const guessAction: NinaChatAction =
            /ciao|buongiorno|buonasera|salve/i.test(plain) ? "testatina"
            : /grazie|ti voglio bene|felice|content/i.test(plain) ? "fusa"
            : "nessuna";
          parsedJson = { reply: plain, action: guessAction, memoryNotes: [], topic: localTopic };
        } else {
          throw new Error("La risposta del modello online non era leggibile in italiano.");
        }
      }
      const onlineNotesRaw = Array.isArray(parsedJson.memoryNotes) ? parsedJson.memoryNotes : [];
      const onlineNotes: string[] = onlineNotesRaw
        .map((x) => String(x || "").trim().slice(0, 150))
        .filter((n) => n.length >= 6 && n.length <= 155 && !isUnsafeChatOutput(n) && !hasSensitiveChatData(n, effectiveOwner) && !introNotes.some((iN) => iN.toLowerCase() === n.toLowerCase()));
      const combinedNotes = [
        ...introNotes,
        ...onlineNotes.filter((on) => !localNotes.some((ln) => ln.toLowerCase() === on.toLowerCase())),
        ...localNotes,
      ];
      const cleanForNotes = combinedNotes.filter((n) => !facts.some((f) => f.toLowerCase() === n.toLowerCase()));

      mustBePlain(String(parsedJson.reply || ""));
      // Validazione anche qui: se options.schema.parse non accetta il risultato, lancia e cade nel fallback offline!
      const fullOnline = buildFullReply(
        String(parsedJson.reply || ""),
        typeof parsedJson.action === "string" ? parsedJson.action : "nessuna",
        cleanForNotes,
        typeof parsedJson.topic === "string" && parsedJson.topic.trim() ? parsedJson.topic : localTopic,
        options,
      );

      aiManager.recordEngine({
        provider: cfg.provider,
        label: onlineLaneLabel || preset.shortLabel,
        online: true,
        fallback: false,
        at: Date.now(),
      });
      return fullOnline;
    } catch (err) {
      const reason = shortFriendlyReason(err, preset.shortLabel, cfg.apiKey, cfg.model || preset.defaultModel);
      try {
        aiManager.recordEngine({
          provider: cfg.provider,
          label: preset.shortLabel,
          online: false,
          fallback: true,
          reason,
          at: Date.now(),
        });
      } catch (recordErr) {
        console.warn("[pet] recordEngine non riuscito:", recordErr);
      }
      // Risponde col cervello locale intelligente senza mai far fallire l'azione chatNina!
      return runOfflineLocal();
    }
  };
}


/* --------------------------------------------------------------------------
   Lotto 4A — ChatProvider (`complete(input: ChatRequestDto): Promise<ChatReplyDto>`).
   Il cervello offline integrato usa SOLO i campi tipizzati del DTO (`kind`, `petName`, `masc`,
   `species`, `carattere`, `ownerName`, `facts`, `topics`, `mood`, `satiety`, `happiness`, `energy`,
   `turns`, `message`) e NON usa MAI regex su `input.system` per decidere specie, nome, genere o fatti!
   `system` è solo compatibilità locale/legacy: i provider online usano `safeOnlineBaseSystem`, mai questa stringa.
   -------------------------------------------------------------------------- */
import type { ChatProvider, ChatRequestDto, ChatReplyDto, NinaChatActionKey } from "./src/domain/chatTypes";

function buildIntroAfterText(userText: string): string {
  return userText
    .replace(/\b(?:io\s+)?(?:mi\s+chiamo|mi\s+chiamano|il\s+mio\s+nome\s+(?:è|e)|il\s+mio\s+nome\s+e')\s+[A-Za-zÀ-ÖØ-öø-ÿ'’-]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ'’-]+)?/i, " ")
    .replace(/\b(?:piacere|un piacere|molto piacere|tanto piacere|piacere di conoscerti|lieto|lieta|contento|contenta|felice|sono felice|ciao|buongiorno|buonasera|salve|ehi|hey|mi presento|mi chiamo|non è vero|non e vero)\b/gi, " ")
    .replace(/[\s,.;:!?]+/g, "")
    .trim();
}

function assembleChatReply(
  reply: string,
  action: string | undefined,
  memoryNotes: string[],
  topic: string,
  learnedOwnerName: string | null,
): ChatReplyDto {
  const safeAction = (VALID_ACTIONS.has(action as NinaChatActionKey) ? action : "nessuna") as NinaChatActionKey;
  const cleanNotes: string[] = [];
  for (const n of memoryNotes || []) {
    const c = String(n || "").replace(/\s+/g, " ").replace(/\*/g, "").trim().slice(0, 155);
    if (c.length >= 5 && !cleanNotes.some((k) => k.toLowerCase() === c.toLowerCase())) {
      cleanNotes.push(c);
      if (cleanNotes.length >= 3) break;
    }
  }
  const cleanTopic = String(topic || "chiacchierata").replace(/[.\n]+/g, " ").trim().slice(0, 55) || "chiacchierata";
  const cleaned = cleanChatReply(reply || "");
  return {
    reply: cleaned || "Eccomi qui con te!",
    action: safeAction,
    memoryNotes: cleanNotes,
    topic: cleanTopic,
    learnedOwnerName,
  };
}

export function createLocalChatProvider(hooks: { aiManager?: AiManager; storageDir?: string } = {}): ChatProvider {
  const aiManager: AiManager = hooks.aiManager || createAiManager({
    log: (msg) => console.warn("[nina-ai]", msg),
  });

  return {
    async complete(dto: ChatRequestDto): Promise<ChatReplyDto> {
      const kind: "nina" | "buddy" | "cookie" =
        dto.kind === "buddy" || dto.kind === "cookie" || dto.kind === "nina" ? dto.kind : "nina";
      const defaultName = kind === "buddy" ? "Buddy" : kind === "cookie" ? "Cookie" : "Nina";
      const petName = (typeof dto.petName === "string" && dto.petName.trim()) ? dto.petName.trim() : defaultName;
      if (dto.health === "resting") {
        return assembleChatReply(
          `Sto ancora dormendo per recuperare, ${petName}. I 30 minuti sono ore reali: non posso fare nessuna azione.`,
          "nessuna",
          [],
          "il recupero",
          null,
        );
      }
      const masc = typeof dto.masc === "boolean" ? dto.masc : kind !== "nina";
      const species = dto.species === "gattina" || dto.species === "cagnolino" || dto.species === "coniglietto"
        ? dto.species
        : (kind === "buddy" ? "cagnolino" : kind === "cookie" ? "coniglietto" : "gattina");
      const speciesNoun = species;
      const carattere = (typeof dto.carattere === "string" && dto.carattere.trim()) ? dto.carattere.trim().toLowerCase() : "equilibrata";
      const facts = Array.isArray(dto.facts) ? dto.facts.filter((f): f is string => typeof f === "string").slice(0, 24) : [];
      const topics = Array.isArray(dto.topics) ? dto.topics.filter((t): t is string => typeof t === "string").slice(-12) : [];
      const stats = {
        mood: typeof dto.mood === "string" && dto.mood ? dto.mood : "felice",
        satiety: typeof dto.satiety === "number" ? dto.satiety : 70,
        happiness: typeof dto.happiness === "number" ? dto.happiness : 75,
        energy: typeof dto.energy === "number" ? dto.energy : 80,
      };
      const userText = typeof dto.message === "string" ? dto.message.trim() : "";

      // I turni del cervello locale usano role `"pet"` per il peluche (non `"assistant"`!) e includono come ultimo turno il messaggio corrente.
      const priorTurns = (Array.isArray(dto.turns) ? dto.turns : [])
        .filter((t) => t && typeof t.text === "string" && t.text.trim())
        .slice(-14)
        .map((t) => ({ role: (t.role === "user" ? "user" : "pet") as "user" | "pet", text: t.text }));
      const turns: OfflineTurn[] = [...priorTurns, { role: "user" as const, text: userText }];

      const storedOwner = dto.ownerName && dto.ownerName.trim() ? dto.ownerName.trim() : undefined;
      const introName = extractIntroName(userText);
      let effectiveOwner = storedOwner;
      let learnedOwnerName: string | null = null;

      if (introName) {
        effectiveOwner = introName;
        learnedOwnerName = introName;
        if (buildIntroAfterText(userText).length < 4) {
          const vib = kind === "buddy" ? "Bau! Che bel nome!" : kind === "cookie" ? "Che bel nome... mi ha fatto ballare le orecchie!" : "Miao, che bel nome!";
          const replyIntro = `${vib} Piacere davvero, ${introName}! Ho imparato il tuo nome e non lo scorderò più. Raccontami qualcosa di te o di come è andata oggi la tua giornata: ho le orecchie pronte per ascoltarti!`;
          return assembleChatReply(replyIntro, "testatina", [`l'umano si chiama ${introName}`], "il tuo nome", learnedOwnerName);
        }
      }

      const localNotes = computeMemoryNotes(userText);
      const introNotes = introName ? [`l'umano si chiama ${introName}`] : [];
      const mergedLocalNotes = [...introNotes, ...localNotes].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 3);
      const localTopic = computeTopic(userText, mergedLocalNotes);

      const sessionId = dto.profileId && String(dto.profileId).trim() ? String(dto.profileId) : "anon";
      const sessionKey = `${sessionId}::${kind}:${petName}`;

      const runOfflineLocal = (): ChatReplyDto => {
        const engine = getSessionEngine(sessionKey);
        const result = engine.respond({
          profile: { kind, petName, masc, species, carattere },
          ownerName: effectiveOwner,
          turns,
          facts,
          topics,
          mood: stats.mood,
          satiety: stats.satiety,
          happiness: stats.happiness,
          energy: stats.energy,
          openGames: dto.openGames,
          health: dto.health,
          bored: dto.bored,
        });
        const notesForNow = mergedLocalNotes.filter((n) => !facts.some((f) => f.toLowerCase() === n.toLowerCase()));
        return assembleChatReply(result.reply, result.action, notesForNow, result.topic || localTopic, learnedOwnerName);
      };

      let cfg = { provider: "offline" as AiProviderId, model: "", baseUrl: "", apiKey: "", updatedAt: 0 };
      try {
        cfg = aiManager.loadStored();
      } catch {
        // motore offline predefinito in caso di problemi di lettura file
      }

      const preset = AI_PRESETS.find((p) => p.id === cfg.provider) || getPreset("offline");
      const hasRequiredKey = !preset.needsKey || Boolean(cfg.apiKey && cfg.apiKey.trim());
      const privacyCheck = cfg.provider === "offline" ? null : aiManager.privacyDecision(cfg.provider, cfg.baseUrl || preset.baseUrl);
      const wantsOnline = cfg.provider !== "offline" && privacyCheck?.allowed === true;
      const privacyBlocked = cfg.provider !== "offline" && privacyCheck?.allowed === false;

      if (!wantsOnline || answersAlone(userText, effectiveOwner)) {
        const fullLocal = runOfflineLocal();
        aiManager.recordEngine({
          provider: "offline",
          label: getPreset("offline").shortLabel,
          online: false,
          fallback: privacyBlocked,
          reason: privacyBlocked ? `Per privacy il motore locale risponde: ${privacyCheck?.message || "consenso esterno non valido"}.` : undefined,
          at: Date.now(),
        });
        return fullLocal;
      }

      if (!hasRequiredKey) {
        const fullLocal = runOfflineLocal();
        aiManager.recordEngine({
          provider: cfg.provider,
          label: preset.shortLabel,
          online: false,
          fallback: true,
          reason: `Hai scelto ${preset.shortLabel}, ma manca ancora la chiave API per usarlo online: per questo ti sto rispondendo col motore offline locale.`,
          at: Date.now(),
        });
        return fullLocal;
      }

      try {
        // Il prompt online non eredita il `system` locale: quello contiene nome, ricordi e storico.
        const onlinePet = cleanOnlinePet({ petName, masc, speciesNoun, carattere }, effectiveOwner);
        const onlineSystemText = safeOnlineBaseSystem(
          onlinePet,
          stats,
          dto.offers ? offersHint(dto.offers, dto.lockedGame ?? null) : "",
          effectiveOwner,
        );
        const jsonInstruction = buildOnlineSystemPrompt(onlineSystemText, onlinePet);
        const wireMessages: ChatMessageWire[] = [{ role: "system", content: jsonInstruction }];
        wireMessages.push({ role: "user", content: minimizeOutboundText(userText, effectiveOwner) });

        const timeoutMs = Math.max(10, Math.min(dto.timeoutSecs || 60, 70)) * 1000;
        let timer: NodeJS.Timeout | undefined;
        const timeoutPromise = new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error(`Timeout oltre ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
        });
        let content: string;
        let onlineLaneLabel = "";
        try {
          const res = await Promise.race([aiManager.completeStructuredChat(wireMessages), timeoutPromise]);
          content = res.content || "";
          if (cfg.provider === "free" && res.laneLabel && res.modelLabel) {
            onlineLaneLabel = `${res.laneLabel} · ${res.modelLabel}`;
          }
        } finally {
          if (timer) clearTimeout(timer);
        }

        let parsedJson = tryParseOnlineJson(content);
        if (!parsedJson || !cleanChatReply(String(parsedJson.reply ?? ""))) {
          const trimmed = parsedJson ? "" : content.trim();
          let plain = "";
          const fieldMatch = trimmed.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/);
          if (fieldMatch) {
            try { plain = JSON.parse(`"${fieldMatch[1]}"`) as string; } catch { plain = fieldMatch[1] as string; }
          } else if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
            plain = trimmed;
          }
          plain = cleanChatReply(plain).replace(/^["'«»]+|["'»]+$/g, "").trim();
          if (plain.length >= 3 && !/^(thinking|let me|okay, i|dobbiamo ragionare)/i.test(plain)) {
            const guessAction: NinaChatActionKey = /ciao|buongiorno|buonasera|salve/i.test(plain) ? "testatina" : "nessuna";
            parsedJson = { reply: plain, action: guessAction, memoryNotes: [], topic: localTopic };
          } else {
            throw new Error("La risposta del modello online non era leggibile in italiano.");
          }
        }

        const onlineNotesRaw = Array.isArray(parsedJson.memoryNotes) ? parsedJson.memoryNotes : [];
        const onlineNotes: string[] = onlineNotesRaw
          .map((x) => String(x || "").trim().slice(0, 150))
          .filter((n) => n.length >= 6 && n.length <= 155 && !isUnsafeChatOutput(n) && !hasSensitiveChatData(n, effectiveOwner) && !introNotes.some((iN) => iN.toLowerCase() === n.toLowerCase()));
        const combinedNotes = [
          ...introNotes,
          ...onlineNotes.filter((on) => !localNotes.some((ln) => ln.toLowerCase() === on.toLowerCase())),
          ...localNotes,
        ];
        const cleanForNotes = combinedNotes.filter((n) => !facts.some((f) => f.toLowerCase() === n.toLowerCase()));

        mustBePlain(String(parsedJson.reply || ""));
        aiManager.recordEngine({
          provider: cfg.provider,
          label: onlineLaneLabel || preset.shortLabel,
          online: true,
          fallback: false,
          at: Date.now(),
        });
        return assembleChatReply(
          String(parsedJson.reply || ""),
          typeof parsedJson.action === "string" ? parsedJson.action : "nessuna",
          cleanForNotes,
          typeof parsedJson.topic === "string" && parsedJson.topic.trim() ? parsedJson.topic : localTopic,
          learnedOwnerName,
        );
      } catch (err) {
        const reason = shortFriendlyReason(err, preset.shortLabel, cfg.apiKey, cfg.model || preset.defaultModel);
        try {
          aiManager.recordEngine({
            provider: cfg.provider,
            label: preset.shortLabel,
            online: false,
            fallback: true,
            reason,
            at: Date.now(),
          });
        } catch { /* non bloccare il bambino */ }
        return runOfflineLocal();
      }
    },
  };
}
