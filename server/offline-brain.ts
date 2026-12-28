// Cervello offline intelligente di Nina, Buddy e Cookie (v16).
// - Capisce la conversazione multi-turno (non solo l'ultima riga) e collega risposte
//   brevi ("sì", "no", "lavoro", "non so") alla domanda appena posta dal pet.
// - Crea piani in passi numerati e li segue passo dopo passo nei turni successivi.
// - Richiama SOLO ricordi pertinenti presi da brain.facts (letti via system dal DB):
//   se clearMemory svuota il DB, qui non esiste alcun file separato che li ricopi.
// - Piani attivi, indovinelli in corso e ultimo tema di approfondimento vivono SOLO in RAM
//   nell'istanza `createOfflineBrain()` (volatile, mai su disco) e si azzerano anche con
//   `clearSession()` chiamato da local-backend quando passa l'azione clearMemory.
// - Niente asterischi e nessuna brutta nota tecnica («fuori da Space Muse») nelle battute.

import {
  STOPWORDS_IT,
  answerClockOrDate,
  extractSummaryTarget,
  factToSecondPerson,
  formatFactsForUser,
  formatMathAnswer,
  keywordStems,
  normalizeIt,
  selectRelevantFacts,
  summarizeItalianText,
} from "./offline-tools";
import { asks, chatOffers, chatWish, lockedGameAsked, lockedText, LIVELY_ABOVE, SAYS_NIGHT, TIRED_BELOW } from "./chat-offers";
import { offerLabel, type GameId } from "../shared/gameCatalog";
import { asTemperId, temperLines, temperName, temperSeen, type TemperId } from "../shared/temperament";
import { isSexual, isSuggestive, tellsOfHarm } from "../shared/plainWords";
import { chatSafetyCategory, isCrisisMessage, isDistressMessage } from "../shared/chatSafety";
import { findKnowledgeAnswer, getEntryById, type PersonaTone, type OfflineAction } from "./offline-knowledge";
import { COAT_WISH_THRESHOLD } from "../shared/animalMind";

export { isCrisisMessage };

export interface OfflineTurn {
  role: "user" | "pet";
  text: string;
}

export interface OfflineBrainInput {
  profile: {
    kind: "nina" | "buddy" | "cookie";
    petName: string;
    masc: boolean;
    species: "gattina" | "cagnolino" | "coniglietto";
    carattere: string;
  };
  ownerName?: string;
  turns: OfflineTurn[];
  facts: string[];
  topics: string[];
  mood?: string;
  satiety?: number;
  happiness?: number;
  energy?: number;
  /** pulizia del pelo persistita nella mente del profilo */
  pelo?: number;
  /** giochi già aperti (assente = tutti) */
  openGames?: readonly GameId[];
  /** malato, in castigo o nel recupero obbligatorio: niente azioni */
  health?: "ill" | "punished" | "resting";
  /** si sta annoiando */
  bored?: boolean;
}

export interface OfflineBrainResult {
  reply: string;
  action: OfflineAction;
  topic: string;
}

/* ============================================================================
   UTILITÀ DI TESTO E VARIETÀ ANTI-RIPETIZIONE
   ========================================================================== */

function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** «a Marta» ma «ad Alex»: la d si aggiunge solo davanti alla stessa vocale. */
function aName(name: string): string {
  return `${/^[aàá]/i.test(name) ? "ad" : "a"} ${name}`;
}

function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Sceglie una variante di frase che NON sia già stata usata nei messaggi recenti del pet,
 * così due messaggi di fila non sembrano copiati a macchina.
 */
function pickFresh(variants: readonly string[], input: OfflineBrainInput, salt = ""): string {
  const recentPetTexts = input.turns
    .filter((t) => t.role === "pet")
    .slice(-3)
    .map((t) => t.text);

  const isFresh = (v: string) => {
    // Consideriamo non fresca una variante se una porzione distintiva (primi 40 char) è già uscita poco fa
    const head = v.slice(0, Math.min(40, v.length));
    return !recentPetTexts.some((prev) => prev.includes(head) || (head.length >= 22 && prev.includes(head.slice(0, 22))));
  };
  const pool = variants.filter(isFresh);
  const use = pool.length > 0 ? pool : [...variants];
  const seed = hashText(`${input.profile.petName}|${input.turns.length}|${input.turns[input.turns.length - 1]?.text || ""}|${salt}|${Date.now() % 997}`);
  return use[seed % use.length]!;
}

/* ============================================================================
   MEMORIA EPISODICA (memoryNotes) E TOPIC (coerenti con actions.ts)
   ========================================================================== */

function trimTail(raw: string): string {
  let out = raw.trim();
  // Taglia ai confini naturali di nuove frasi/predicati affinché non restino code staccate
  out = out.split(/\s+(?:ma\s+|però\s+|perche\s+|perché\s+|poi\s+|dopodiche\s+|dopodiché\s+)|[.;!?]/i)[0]!;
  // Toglie una congiunzione "e" soltanto quando NON fa parte di una parola composta (perché qui c'è uno spazio prima)
  out = out.replace(/\s+e\s+(?=(?:non\b|stai\s+|sto\s+|lavoro\b|studio\b|studiando\b|ho\b|sono\b|amo\b|odio\b|mi\s+|anche\b|il\s+mio\b))/i, "").trim();
  // Rimuovi solo connettivi pendenti in fondo alla stringa (MAI apostrofi di dell'arte, l'amico!)
  out = out.replace(/[\s,;.!?]+$/g, "").replace(/(?:\s+|\b)(?:e|ed|che|perche|perché|ma|però|di|del|della|con|a)$/i, "").replace(/[\s,;.!?]+$/g, "");
  return out.trim();
}

/**
 * Estrae SOLO fatti nuovi e stabili sull'umano (massimo 3, max 155 caratteri l'uno).
 * Prima scompone il messaggio in clausole così «mi piace il cinema horror e non mi piace il peperoncino»
 * non diventa mai «ama il cinema horror e».
 */
export function computeMemoryNotes(userMessage: string): string[] {
  const notes: string[] = [];
  if (isSuggestive(userMessage)) return notes; /* un ricordo torna nel fumetto: qui niente doppi sensi */
  const push = (text: string) => {
    const clean = text.replace(/\s+/g, " ").trim().replace(/[.]+$/g, "").slice(0, 150);
    if (clean.length >= 5 && notes.length < 3 && !notes.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      notes.push(clean);
    }
  };

  // Scomponi per punti/interpunzione e per "e" prima di un nuovo soggetto/verbo della prima persona
  const clauses = userMessage
    .split(/[.;!?\n]+|\s+(?:ma|però|perche|perché|invece)\s+|\s+e\s+(?=(?:non\s+mi\s+|mi\s+piace|mi\s+piacciono|amo\b|odio\b|non\s+sopporto|sto\s+studiando|studiando\b|lavoro\b|studio\b|ho\s+(?:un|una|due)\b|sono\s+allergic|mi\s+appassiona))/i)
    .map((c) => c.trim())
    .filter(Boolean);

  // Passo A: "ricordati che ..." (può stare su tutto il messaggio, pulito dai verbi in prima persona solo se necessario)
  for (const m of userMessage.matchAll(/\b(?:ricordati\s+che|non\s+dimenticare\s+che|non\s+dimenticarti\s+che|tieni\s+a\s+mente\s+che)\s+([^.;!?]{3,125})/gi)) {
    if (m[1]) push(`Ha chiesto di ricordare che ${trimTail(m[1])}`);
  }

  const subjectNames = "storia|matematica|inglese|tedesco|francese|fisica|chimica|biologia|diritto|medicina|economia|informatica|psicologia|filosofia|latino|architettura|giurisprudenza|lettere|statistica|programmazione|storia dell arte";

  for (const clauseRaw of clauses) {
    const clause = clauseRaw;

    // Preferenze negative: non mi piace / non mi piacciono / non amo / odio
    const neg = clause.match(/\b(?:non\s+mi\s+(?:piace|piacciono)|non\s+amo|non\s+sopporto|odio)\s+(?:per\s+niente\s+|affatto\s+)?(.+)$/i);
    if (neg?.[1]) {
      const obj = trimTail(neg[1]).replace(/^(?:di|del|della|le|i|la|il)\b/i, (m) => m); // conserviamo articolo naturale
      if (obj.length >= 2 && !/^(?:fare|essere)\b/i.test(obj)) {
        push(`non ama ${obj}`);
        continue; // evita di riprenderlo come preferenza positiva nella stessa clausola
      }
    }

    const pos = clause.match(/\b(?:mi\s+(?:piace|piacciono)|amo)\s+(?:molto\s+|tanto\s+|un\s+sacco\s+|da\s+morire\s+)?(.+)$/i);
    if (pos?.[1]) {
      const obj = trimTail(pos[1]);
      if (obj.length >= 2 && !/^non\b/i.test(obj)) push(`ama ${obj}`);
    }

    for (const m of clause.matchAll(/\bmi\s+appassiona\s+(?:molto\s+|tanto\s+)?([^.;!?]+)/gi)) {
      if (m[1]) push(`ama ${trimTail(m[1])}`);
    }

    for (const m of clause.matchAll(/\blavoro\s+come\s+([^.;!?]+)/gi)) {
      if (m[1]) push(`lavora come ${trimTail(m[1])}`);
    }
    for (const m of clause.matchAll(/\blavoro\s+(?:in|per|presso)\s+([^.;!?]+)/gi)) {
      if (m[1]) push(`lavora in ${trimTail(m[1])}`);
    }
    if (/\blavoro\s+da\s+casa\b|\bsmart\s+working\b/i.test(clause)) {
      push("lavora da casa (smart working)");
    }

    // Studio
    const studyMatch = clause.match(new RegExp(`\\b(?:sto\\s+studiando|studio|studierò|studerò)\\s+(${subjectNames}|all['’]\\s*universit[aà])([^.;!?]*)`, "i"));
    if (studyMatch) {
      const rawSubj = `${studyMatch[1] || ""} ${studyMatch[2] || ""}`.replace(/\s+/g, " ").trim();
      const cut = rawSubj.split(/\s+(?:che|ma|perch|perché)\b/i)[0]!;
      const cleanSubj = trimTail(cut);
      if (cleanSubj.length >= 3 && !/^perch/i.test(cleanSubj)) push(`sta studiando ${cleanSubj}`);
    } else {
      for (const m of clause.matchAll(/\bstudiando\s+per\s+(?:l['’]\s*esame\s+di\s+|l['’]esame\s+di\s+|il\s+mio\s+esame\s+di\s+)([^.;!?]{2,45})/gi)) {
        if (m[1]) push(`sta studiando per l'esame di ${trimTail(m[1])}`);
      }
    }

    for (const m of clause.matchAll(/\bho\s+((?:un|una|due)\s+(?:cane|cagnolino|gatto|gatta|coniglio|coniglietto)(?:\s+(?:di\s+nome|che\s+si\s+chiama)\s+[A-Za-zÀ-ÖØ-öø-ÿ]{2,20})?)/gi)) {
      if (m[1]) push(`ha ${m[1]}`);
    }
    for (const m of clause.matchAll(/\bsono\s+allergic[oa]\s+((?:all|al|alla|ai|alle|a)\s+[^.;!?]{1,40})/gi)) {
      if (m[1]) {
        const trimmed = trimTail(m[1]).replace(/^all'\s*/i, "all'");
        push(`ha allergia ${trimmed}`);
      }
    }
  }

  return notes.slice(0, 3);
}

const TOPIC_STOP = new Set([
  ...Array.from(STOPWORDS_IT),
  "come", "cosa", "cos e", "perche", "puoi", "aiutami", "voglio", "vorrei", "devo", "piu", "posso", "spero",
  "molto", "faccio", "fare", "fatto", "contro", "essere", "avere", "facciamo", "facciamo", "dimmi", "raccontami",
]);

export function computeTopic(userMessage: string, notes: string[] = []): string {
  const norm = normalizeIt(userMessage);
  if (/ricordi|ti ricordi di me|cosa sai di me/.test(norm)) return "ricordi su di te";
  if (/carbonara|tiramisu|cacio|pesto|risotto|pizza|pasta|cucin|ricett|pomodoro/.test(norm)) {
    const dish = norm.match(/carbonara|cacio e pepe|tiramisu|pesto|risotto|pizza|crostata|ciambellone|pasta al pomodoro|pollo/)?.[0];
    return dish ? `ricetta: ${dish}` : "cucina e ricette";
  }
  if (/sonno|dormire|insonnia/.test(norm)) return "sonno e riposo";
  if (/ansia|stress|nervos|panico/.test(norm)) return "calma e tranquillità";
  if (/triste|solo|sola|giu di morale/.test(norm)) return "momento difficile";
  if (/esame|studi|materia|memorizzare/.test(norm)) return "studio e metodo";
  if (/colloquio|curriculum|cv\b/.test(norm)) return "lavoro e candidature";
  if (/lavoro|lavorare|ufficio|scadenz|procrastin/.test(norm)) return "organizzazione del lavoro";
  if (/pc\b|computer|portatile/.test(norm)) return "computer e tecnologia";
  if (/password|truffa|phishing/.test(norm)) return "sicurezza online";
  if (/pianeta|luna|sole|sole|spazio|luce|gravita/.test(norm)) return "spazio e scienza";
  if (/musica|film|libro|libri/.test(norm)) return "libri e film";

  const words = (norm.match(/[a-z]{3,}/g) || []).filter((w) => !TOPIC_STOP.has(w));
  if (words.length) return words.slice(0, 3).join(" ").slice(0, 50);
  if (notes.length) return "cose su di te";
  return "chiacchierata";
}

/* ============================================================================
   PARSING DELLA CONVERSAZIONE COMPLETA DAL PROMPT DI `actions.ts`
   ========================================================================== */

/**
 * Ricostruisce l'elenco dei turni (user / pet) compresi eventuali messaggi multilinea,
 * e il messaggio attuale dell'utente. Funziona sia che nel sistema ci sia o meno il
 * nome dell'umano (nel prompt le etichette sono `${nome ?? "Umano"}: ` e `${petName}: `).
 */
export function parsePromptConversation(
  prompt: string,
  petName: string,
  ownerName?: string,
): { turns: OfflineTurn[]; currentUserText: string } {
  const cleaned = prompt
    .replace(/\n?Rispondi come [^\n]+\.?\s*$/i, "")
    .replace(/\s+$/, "");

  const userLabels = new Set(["Umano"]);
  if (ownerName && ownerName.trim()) userLabels.add(ownerName.trim());
  // Accetta anche un nome capitalizzato che compare in prompt se non coincide con petName (per robustezza nei test diretti)
  const isUserLine = (line: string): { match: boolean; text: string } => {
    for (const lbl of userLabels) {
      const prefix = `${lbl}: `;
      if (line.startsWith(prefix)) return { match: true, text: line.slice(prefix.length) };
    }
    // Se non sappiamo il nome e l'umano usa un nome proprio personalizzato nel prompt non riconosciuto, gestiamo sotto
    return { match: false, text: line };
  };
  const petPrefix = `${petName}: `;

  const lines = cleaned.split("\n");
  const turns: OfflineTurn[] = [];
  let cur: OfflineTurn | null = null;
  let lastUserIndex = -1;

  lines.forEach((line, idx) => {
    if (line.startsWith(petPrefix)) {
      cur = { role: "pet", text: line.slice(petPrefix.length) };
      turns.push(cur);
      return;
    }
    const u = isUserLine(line);
    if (u.match) {
      cur = { role: "user", text: u.text };
      turns.push(cur);
      lastUserIndex = idx;
      return;
    }
    // Riga successiva senza prefisso di parlante: appartiene al messaggio precedente (es. testo incollato)!
    if (cur) cur.text += "\n" + line;
    else if (line.trim()) {
      // Testo preliminare prima di qualunque prefisso: consideriamolo parlato dell'utente solo se non è mai apparso
      cur = { role: "user", text: line };
      turns.push(cur);
    }
    void lastUserIndex;
  });

  // Se non c'è stato nessun prefisso riconosciuto, tratta tutto come messaggio dell'utente.
  if (!turns.length) {
    return { turns: [{ role: "user", text: cleaned.trim() }], currentUserText: cleaned.trim() };
  }

  // Il messaggio attuale deve essere l'ultimo turno 'user'. Se il prompt contiene il formato canonico
  // di actions.ts (${nome}: ${message} in fondo), prendi la sottostringa dopo l'ultimo prefisso utente trovato
  // rispettando le eventuali righe successive multilinea: è già `turns` se finisce con user!
  for (const t of turns) t.text = t.text.trim();
  while (turns.length && !turns[turns.length - 1]!.text) turns.pop();
  if (!turns.length) return { turns: [{ role: "user", text: cleaned }], currentUserText: cleaned };
  if (turns[turns.length - 1]!.role !== "user") {
    // Non dovrebbe accadere con actions.ts, ma manteniamo l'ultimo blocco coerente.
  }
  const lastTurn = turns[turns.length - 1]!;
  return { turns, currentUserText: lastTurn.role === "user" ? lastTurn.text : lastTurn.text };
}

function hasWords(normText: string, needles: string[]): boolean {
  return needles.some((n) => normText.includes(n));
}

/* ============================================================================
   MOTORE DEI PIANI IN PASSI NUMERATI (stato solo in RAM volatile!)
   ========================================================================== */

interface PlanTemplate {
  steps: string[];
  details: string[];
}

interface ActivePlan {
  title: string;            // sintagma nominale per frasi come «il tuo piano per X»
  contextLine: string;      // frase di presentazione umana sul perché di questo piano
  steps: string[];          // etichette degli item nell'elenco `1. ...`, `2. ...`
  details: string[];        // istruzione pratica da dare quando si affronta il passo k
  nextIndex: number;        // indice 0-based del prossimo passo da mostrare dettagliato (1 dopo aver presentato il passo 1)
  goalKey: string;
  doneCelebrated: boolean;
  createdAt: number;
}

const SUBJECTS_IT: Record<string, string> = {
  matematica: "matematica", mat: "matematica", storia: "storia", storie: "storia",
  inglese: "inglese", english: "inglese", francese: "francese", tedesco: "tedesco",
  fisica: "fisica", chimica: "chimica", biologia: "biologia", italiano: "italiano",
  latino: "latino", greco: "greco", diritto: "diritto", giurisprudenza: "giurisprudenza",
  economia: "economia", informatica: "informatica", psicologia: "psicologia",
  filosofia: "filosofia", statistica: "statistica", anatomia: "anatomia", scienze: "scienze",
  programmazione: "programmazione", python: "Python", javascript: "JavaScript", js: "JavaScript",
  chitarra: "chitarra", pianoforte: "pianoforte", disegno: "disegno",
};

function detectStudySubject(text: string): string | null {
  const n = normalizeIt(text);
  for (const [k, label] of Object.entries(SUBJECTS_IT)) {
    const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(n)) return label;
  }
  const examM = text.match(/\besame\s+di\s+([A-Za-zÀ-ÖØ-öø-ÿ]{4,25})/i);
  if (examM?.[1]) return examM[1].toLowerCase();
  return null;
}

const DESTINATIONS_IT = /\b(roma|milano|napoli|venezia|firenze|torino|bologna|palermo|vienna|berlino|parigi|londra|madrid|barcellona|lisbona|amsterdam|praga|dublino|danimarca|austria|italia|europa|giappone|spagna|francia|grecia|svizzera)\b/i;

function extractPlace(text: string): string | null {
  const m = text.match(DESTINATIONS_IT);
  return m?.[1] ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : null;
}

function buildPlanTemplate(sourceText: string): Omit<ActivePlan, "nextIndex" | "goalKey" | "doneCelebrated" | "createdAt"> & { goalKey: string } {
  const n = normalizeIt(sourceText);
  const subject = detectStudySubject(sourceText);
  const place = extractPlace(sourceText);
  const topic = subject ? ` ${subject}` : "";

  // 1) Esame o studio specifico
  if (subject || /esame|studiare|studio|materia|maturita|concors|universita|verifica|tesina|tesi\b|imparare.*(?:materia|argomenti)/.test(n)) {
    const label = subject ? `l'esame di ${subject}` : "il tuo studio";
    const mat = subject || "l'argomento principale";
    return {
      goalKey: "studio",
      title: subject ? `lo studio di ${subject}` : "lo studio",
      contextLine: subject
        ? `Affrontare ${label} con un metodo ordinato ti toglie un sacco di ansia e fa rendere ogni minuto che studi!`
        : "Per studiare con efficacia senza perdere ore in pagine rilette senza memoria, punta sul recupero attivo.",
      steps: [
        "Fai la mappa completa dei contenuti e dei giorni che hai",
        "Dividi gli argomenti in blocchi piccoli e ordinati per difficoltà",
        "Studia con sessioni Pomodoro e recupero attivo (niente sole riletture)",
        "Applica il metodo Feynman e le flashcard per i concetti che sfuggono",
        "Fai simulazioni cronometrate e ripassi dilazionati (1-3-7-21 giorni)",
      ],
      details: [
        `Prendi un foglio grande e scrivi TUTTI i capitoli o moduli di ${mat} (anche quelli che salti per pigrizia!). Segna ognuno con un pallino verde (lo so), giallo (più o meno) o rosso (non lo so). Poi conta quanti giorni restano davvero prima della prova e segna quante ore reali puoi dedicare in media al giorno: così lavori sui rossi per primi invece di rileggere i verdi che ti piacciono già!`,
        `Prendi i punti rossi e gialli e spezzali in blocchi che stanno in 40–60 minuti ciascuno: una lezione, 15 pagine di un concetto coeso o un tipo di esercizi. Scrivi ogni blocco su una riga separata del tuo foglio. Regola pratica: meglio 3 blocchi fatti bene in una giornata che 12 scritti in un listone irrealizzabile che a fine serata ti fa sentire in colpa!`,
        `Fai tre giri da 25 minuti di studio puro con 5 minuti di pausa tra uno e l'altro (cellulare in un'altra stanza!). Mentre leggi un concetto di ${mat}, NON sottolineare tutto: sottolinea solo 3–5 parole per riga. Alla fine dei 25 minuti chiudi il libro e prova a rispondere a una domanda che ti sei scritto prima, senza sbirciare: quel piccolo sforzo di ricordare è il momento in cui la memoria si fissa davvero!`,
        `Prendi i 5–10 concetti più ostici e fingi di spiegarli a me che sono qui ad ascoltarti (${subject ? `anche solo a voce alta per l'esame di ${subject}` : "come se fossi il mio insegnante"}): se non riesci a dirlo con parole semplici, segna quel punto e torna a leggerlo per quel punto preciso. Per le definizioni o gli elementi da memorizzare usa piccole schede a domanda davanti e risposta dietro, mescolandole di giorno in giorno.`,
        `A un giorno di distanza (domani!), poi dopo 3 giorni, poi dopo una settimana riapri le tue schede PRIMA dei nuovi argomenti e prova a rispondere solo dalla testa. Negli ultimi giorni che ti restano non leggere più passivamente: fai esercizi o domande tipo prova vera con un timer e senza appunti vicino, così il giorno del vero gioco non ti senti in mezzo a una cosa nuova!`,
      ],
    };
  }

  // 2) Lavoro, scadenze, disordine mentale, procrastinazione
  if (/lavor|ufficio|scadenz|procrastin|organizzarmi|organizzazione|troppi impegni|sommerso|sopraffatt|non riesco a fare tutto|lista di cose da fare|todo|task/.test(n)) {
    return {
      goalKey: "lavoro",
      title: "l'organizzazione dei tuoi impegni",
      contextLine: "Quando ci sono troppe cose in testa si sprecano energie preziose solo a ricordarsele. Mettiamole fuori dalla testa, una per una.",
      steps: [
        "Fai lo svuota-testa totale di tutti i tuoi compiti su carta",
        "Scegli solo 3 priorità vere per oggi (non dieci!)",
        "Attacca il compito più scomodo con blocchi da 25 minuti senza notifiche",
        "Dai un 'contenitore' ai lavori piccoli invece di farli a pezzetti tutto il giorno",
        "Chiudi la giornata in 10 minuti preparando già domani",
      ],
      details: [
        "Metti un timer di 10 minuti e scrivi SU UN UNICO FOGLIO (o nota digitale dedicata, non dieci app diverse!) ogni singola cosa che hai da fare: grande, piccola, lunatica, anche «comprare il dentifricio» e «rispondere alla mail X». Non giudicarle ancora, solo scaricarle fuori dal cervello: perché il cervello smetta di continuare a ripetertele come promemoria ininterrotti devono esistere da qualche parte fuori di lui!",
        "Guarda la tua lista e cerchia solo TRE cose che se le finissi oggi ti farebbero sentire più leggero la sera. Una può essere grossa, le altre due piccole. Tutte le altre non vengono cancellate, ma non sono l'obiettivo principale di oggi: così invece di nuotare in un elenco infinito sai esattamente cosa fare appena ti siedi.",
        "Ordina le tue 3 priorità mettendo per prima quella che stai rimandando più volentieri! Spegni le notifiche non urgenti per 25 minuti (o metti il telefono capovolto e in silenzio nella tasca della giacca, non sulla scrivania dove continui a vederlo). Se ti senti bloccato da dove partire, fatti la domanda: «qual è il primo passo di due minuti?» (es. aprire il documento e scrivere tre titoli, non «finire tutto il report»!).",
        "Un motivo per cui il lavoro sembra non finire mai è che rispondi alle mail, fai una telefonata breve e controlli una pratica ogni 6 minuti: ogni cambio ti costa 10–15 minuti di recupero concentrazione! Invece scegli due finestre precise al giorno (tipo 11:30 e 17:00) per rispondere ai messaggi non urgenti e sbrigare le piccole commissioni a raffica una dopo l'altra.",
        "Prima di spegnere il computer prenditi 10 minuti senza fretta: metti la spunta sulle cose che hai finito (che soddisfazione!), sposta senza vergogna quelle non completate sulla lista di domani avendo cura che siano al massimo 3, e scrivi sulla prima riga della lista di domani QUANTA prima azione concreta deve esserci al mattino appena apri la scrivania. La sera ti ringrazierà!",
      ],
    };
  }

  // 3) Trasloco / cambio casa
  if (/trasloco|trasferirmi|cambiare casa|cambiare appartamento/.test(n)) {
    return {
      goalKey: "trasloco",
      title: "il tuo trasloco senza impazzire",
      contextLine: "Un trasloco sembra una montagna solo finché non lo dividi per scatole e scadenze. Ecco l'ordine che evita gli ultimi-tre-giorni disastrosi!",
      steps: [
        "Sbriga utenze, disdette e documenti con i preavvisi giusti",
        "Fai la cernita ed elimina ciò che non ti serve prima di impaccarlo",
        "Procurati scatoloni, nastro e marcatori con margine di riserva",
        "Impacchetta una stanza alla volta etichettando tutto in modo chiaro",
        "Prepara il 'kit del primo giorno' e pianifica l'ultima settimana",
      ],
      details: [
        "Prima delle scatole occupati dei 'cambiamenti di casa' che hanno tempi fissi: leggi il contratto di affitto o di fornitura per sapere quanto preavviso serve per la disdetta (spesso è di 3 mesi per l'affitto o 30 giorni per alcune disdette: verifica sempre i tuoi contratti!). Prendi in mano le bollette di luce, gas, acqua e internet per capire se trasferisci le utenze o ne apri di nuove nell'alloggio nuovo, e prenota la data di disattivazione e di attivazione in modo che non ci siano buchi!",
        "Non impaccare vecchi sacchetti di roba che non apri più da tre anni per rimetterli nello stesso armadio! Fai un giro stanza per stanza con tre sacchetto/zone: Tengo, Do/Regalo o Vendo, Butto/Riciclo. Tieni in considerazione solo la domanda «mi serve davvero, mi piace davvero, o vale la pena spostarlo e occupare uno scatolone di peso?». Ogni cosa che elimini qui è un peso che non porti sui gradini!",
        "Conta quanti mobili armadi e librerie hai: procurati almeno 15–20% più scatoloni e metri di nastro di quanti pensi ti serviranno (non comprare scatoloni diversissimi l'uno dall'altro, meglio 2–3 formati uguali che si impilano stabili!). Prendi anche due rispettivi pennarelli indelebili spessi, un taglierino e la plastica a bolle o carta da giornale per i piatti.",
        "Imballa stanza per stanza e NON mescolare tazze, lenzuola e viti per armadi nella stessa scatola: il giorno in cui cerchi un cucchiaio impazziresti! Usa una regola fissa sull'etichetta laterale e superiore di OGNI scatola: «STANZA DI DESTINAZIONE (es. CUCINA) + CONTENUTO breve (es. pentole e coperchi) + Fragile se serve» e numera progressivamente le scatole pesanti o fragili segnandole su un foglio elenco.",
        "Riserva un borsone o una valigetta a parte che NON viene messa nello scatolificio, da portarti con te per i primi 24 ore: ci metti caricabatterie, medicine che usi, documenti, cambio completo di vestiti, prodotti per il bagno, carta igienica, lenzuola per dormire subito la prima notte, una lampada e qualcosa da mangiare e bere di base! Nel weekend della chiusura: leggi i numeri dei contatori nella vecchia casa e assicurati che le finestre siano chiuse quando lasci le chiavi.",
      ],
    };
  }

  // 4) Valigia e viaggio (inclusa destinazione se detta!)
  if (/valigia|bagaglio|organizzare.*viaggi|preparare.*viaggi|partire.*(?:settimana|vacanz|viaggio)|viaggio|viaggiare/.test(n)) {
    const destPhrase = place ? `per ${place}` : "per il tuo viaggio";
    return {
      goalKey: "viaggio",
      title: `la valigia ${destPhrase}`,
      contextLine: place
        ? `Prepararsi per un viaggio ${aName(place)} senza stress si fa con una piccola lista ordinata, non all'ultimo minuto alle due di notte!`
        : "Una valigia leggera ma completa si fa in 5 mosse ordinate: si comincia dalla lista, non rovistando l'armadio con il timer che ticchetta!",
      steps: [
        "Controlla date, biglietti, documenti e meteo della destinazione",
        "Fai la lista scritta per giorni in base alle attività che farai",
        "Scegli capi a strati che si abbinano tra loro e arrotolali",
        "Raccogli tecnologia, medicinali personali e oggetti quotidiani",
        "Sistema documenti a portata veloce e controlla i pesi alla fine",
      ],
      details: [
        `Metti in mano tutto quello che ti conferma il viaggio${place ? ` per ${place}` : ""}: biglietto di trasporto, prenotazione dell'alloggio con indirizzo completo e codice, carta d'identità (controlla che sia VALIDA PER L'ESPATRIO se vai fuori dall'Italia e non solo nazionale: è scritto nel documento!) o passaporto con margine di validità sufficiente. Poi guarda le previsioni meteo della settimana per sapere se è stagione di pioggia o caldo: non indovinare, guarda la previsione a 3–5 giorni!`,
        `Prendi un foglio e scrivi i giorni che durerà il viaggio. Per ogni giorno annota una sola riga con le 2–3 attività principali (camminate per musei, cena elegante, spiaggia o montagna). Noterai che basta molto meno di quello che avevi in mente! Regola pratica: vestiti per circa metà della metà dei giorni che pensi ti servano, e poi aggiungi SOLO 1 o 2 cambi extra perché «non si sa mai» — i vestiti extra sono sempre i colpevoli della valigia che non chiude!`,
        "Scegli vestiti che si combinano bene con una base di due o tre colori soli (per esempio nero/blu e un colore chiaro) invece di 12 colori che non si abbinano tra loro. Porta uno strato caldo o giacca leggera anche d'estate se viaggi in aereo o con aria condizionata! Arrotola t-shirt e pantaloni in cilindretti fermi e mettili insieme vicino; metti le scarpe più pesanti che indossi all'aeroporto ai piedi e nel bagaglio tieni al massimo una seconda coppia.",
        "Prendi un beauty-case impermeabile per non bagnare i vestiti se si ribalta una bottiglia: metti dentro dentifricio e prodotti liquidi in flaconi NON superiori a 100 ml se viaggi con bagaglio a mano in aereo, tutti chiusi in una busta trasparente richiudibile! Prepara una piccola busta di farmaci che prendi abitualmente (con eventuale prescrizione medica se li prendi per terapie specifiche) e mettili nel bagaglio che porti SEMPRE con te in cabina, non in stiva.",
        "Fai la foto col cellulare ai tuoi documenti e alla prenotazione in modo che li hai sul telefono (più salvali in un cloud o email tua di riserva se perdessi il telefono!). Metti i documenti fisici e la carta in una tasca interna della borsa che non lasci mai incustodita. L'ultima sera non riaprire tutto: pesa la valigia sollevandola su una bilancia poco prima di partire e controlla solo tre cose — Documenti, Chiavi, Telefono/Caricabatterie!",
      ],
    };
  }

  // 5) Pulizie, ordine di casa e disordine
  if (/pulizi|riordin|disordine|camera.*(?:disordinat|casin)|casa.*sporca|sistemare casa|pulire la stanza/.test(n)) {
    return {
      goalKey: "pulizie",
      title: "il riordino della casa a piccoli passi",
      contextLine: "Mettere ordine diventa piacevole quando non provi a fare tutto il castello in mezz'ora: una zona alla volta si vede già subito pulita!",
      steps: [
        "Parti da una sola superficie simbolo e libera il pavimento",
        "Separa la roba in 4 gruppi invece di spostarla a caso",
        "Pulisci dall'alto verso il basso (prima spolvero, poi pavimenti)",
        "Dedica 20 minuti concentrati al bagno o alla cucina",
        "Chiudi con 5 minuti serali per non farlo ricomparire tutto domani",
      ],
      details: [
        "Non partire da tutta la casa insieme, parti da UNA sola zona visibile quando entri (per esempio il tavolo della cucina, la scrivania o il pavimento vicino al letto!). Metti un timer di 15 minuti e metti via solo quello che appartiene a un altro posto della casa in un cestino temporaneo (poi lo porti via tutto insieme invece di fare 15 viaggi avanti e indietro in corridoio che ti stancano subito!).",
        "Davanti a ogni cosa che togli da una superficie prendila UNA volta sola e mettila subito nella sua destinazione: A) Il suo posto, B) Da lavare (nel cesto biancheria, non in mucchietti per terra!), C) Da gettare (sacchetto umido/raccolta differenziata già vicino), D) Da regalare o portare via. Meno volte riguardi e ripensamenti sullo stesso oggetto, più in fretta vola via!",
        "La regola dei nonni che non si smentisce mai: pulisci sempre DALL'ALTO VERSO IL BASSO! Prima passi lo straccio o il piumino leggermente umido su mensole, ripiani, tavoli e piano della scrivania, perché la polvere che cade giù non sporca ciò che hai già lavato sul pavimento. Solo alla fine passi aspirapolvere o scopa e infine lavapavimenti (poi lascia asciugare col vaso d'aria o finestra aperta poco). Ricorda: MAI mescolare candeggina e aceto o ammoniaca!",
        "Per una stanza d'acqua (bagno) o di cibo (cucina) non serve attrezzatura chimica infinita: spruzza sui sanitari e rubinetti il detergente giusto per calcare/lucidità, lascialo agire 5 minuti mentre pulisci lo specchio e le maniglie dall'alto, poi passa con una spugna non abrasiva e risciacqua. In cucina pulisci prima piano cottura e piano lavoro, poi la superficie interna del frigo esterno e svuota subito il secchio dell'immondizia che è quello che più tiene i cattivi odori!",
        "Quando una stanza è tornata bella respirabile non serve rifare tutto la prossima settimana per farla restare così: stabilisci un mini-rituale serale di soli 5 minuti prima di sederti sul divano per la serata — raccogli i piatti sul tavolo, appoggia a posto 5 vestiti finiti sul letto e passa una passata veloce sul piano cucina. Cinque minuti ogni sera valgono tre ore di fatica il sabato mattina!",
      ],
    };
  }

  // 6) Allenarsi, mettersi in forma, iniziare a muoversi
  if (/allenar|mettermi in forma|mettersi in forma|iniziare.*(?:sport|correre|palestra|cammin)|fare movimento|dimagrire|perdere peso/.test(n)) {
    return {
      goalKey: "movimento",
      title: "riprendere il movimento gradualmente",
      contextLine: "Il segreto per iniziare a muoversi davvero è partire così facile da non poter dire «oggi no che mi spezzo»: la costanza batte la fatica eroica!",
      steps: [
        "Scegli un punto di partenza realistico che non ti spaventi",
        "Stabilisci 3 appuntamenti brevi a settimana sul calendario",
        "Fai prima 5 minuti di riscaldamento gentile sempre",
        "Aumenta solo del 10% ogni settimana, senza inseguire record",
        "Recupera bene con acqua, sonno e un giorno di pausa fra due sessioni",
      ],
      details: [
        "Se non ti muovi da mesi NON partire dicendo «da lunedì corro 10 chilometri!», parti da camminare a passo allegro 15 minuti, fare una passeggiata in bici piano o 10 minuti di esercizi leggeri da casa per gambe e braccia. L'obiettivo della prima settimana non è bruciare mille calorie, è solo abituare il corpo a dire «ah, mi sono mosso oggi» e sentire che ti senti bene dopo!",
        "Prendi il telefono e scegli tre giorni precisi nella settimana che vengono adatta alla tua routine reale (per esempio martedì, giovedì e sabato alle 18:00 dopo il lavoro — non mettere alle 6:00 del mattino se tu sei un gufetto della notte!). Fai in modo che siano appuntamenti non sovrapponibili di soli 20–30 minuti all'inizio, che stanno comodamente nella tua settimana.",
        "Prima di qualsiasi attività più intensa fai sempre 4–5 minuti di mobilizzazione morbida: rotazioni delle caviglie, ginocchia e braccia, qualche passo sul posto aumentando piano il respiro e un po' di stretching leggero dinamico (allungamento breve senza rimbalzi bruschi). I muscoli e le articolazioni preparati rispondono meglio e sono molto meno irritati il giorno dopo!",
        "La settimana 1 fai le 3 sessioni brevi. Nella settimana 2 aggiungi solo 5 minuti in più a ciascuna (o un ciclo un po' più lungo), non raddoppiarle! Regola pratica d'ascolto del corpo: è normale sentire una leggera stanchezza o piccolo indolenzimento muscolare ritardato (DOMS, quei muscoli che tirano un po' 24 ore dopo aver fatto cose nuove), ma se senti dolore articolare acuto, vertigini o dolore al petto fermati subito e, se persiste, chiedi consiglio al medico.",
        "Tieni tanta acqua vicino e bevi durante e dopo l'attività, mangia in modo regolare e non saltare la notte di sonno che è proprio nel sonno che muscoli ed energia si ricostruiscono. E fra due sessioni impegnative lascia passare un giorno di recupero (magari una passeggiata leggera va benissimo!). Non giudicarti dalla bilancia ogni giorno ma da come ti senti più carico e più tonico!",
      ],
    };
  }

  // 7) Budget e risparmio strutturato in piano
  if (/budget|risparmiar|mettere via.*soldi|gestire.*soldi|piano.*soldi/.test(n) && /piano|programma|passi/.test(n)) {
    return {
      goalKey: "budget",
      title: "il piano mensile per mettere da parte qualcosa",
      contextLine: "Avere un piano per i soldi serve a ridarti tranquillità mese dopo mese, non a vietarti ogni piccolo piacere della vita.",
      steps: [
        "Calcola le tue entrate e le tue spese fisse reali dell'ultimo mese",
        "Dividi il budget rimanente tra spese variabili e piaceri",
        "Imposta un trasferimento automatico iniziale anche piccolo",
        "Elimina o rinegozia gli abbonamenti che usi poco",
        "Fai un controllo veloce di 10 minuti ogni settimana",
      ],
      details: [
        "Prendi l'ultimo estratto conto e le ricevute che hai (o l'app della banca filtrata sugli ultimi 30 giorni). Segna sotto due colonne le entrate nette che arrivano ogni mese da una parte e le uscite FISSE che partono comunque anche se non esci di casa dall'altra (affitto, rate, bollette medie, abbonamenti mensili, trasporti obbligati). La differenza fra questi due numeri è la tua somma libera reale di lavoro!",
        "Dividi quella somma libera in 3 porzioni che puoi anche scrivere su tre foglietti colorati: Spese alimentari e quotidiane essenziali, Piaceri liberi (cene fuori, uscite con gli amici, qualche piccolo sfizio), e Margine di risparmio da togliere SUBITO. Se mettere da parte il 20% è troppo per le tue cifre attuali parti dal 5%, o da una cifra fissa piccola ma che non salti mai!",
        "Il giorno dopo che arrivano le entrate fissa un bonifico ricorrente automatico di quella cifra (che sia 20 € o 200 €) verso un salvadanaio o conto secondario separato. Il concetto psicologico è che non devi vedere quei soldi sul conto d'uso comune: se non sono lì sopra non li conti già come «soldi da spendere questo fine settimana»!",
        "Fai la lista di tutti gli abbonamenti a pagamento che ti vengono addebitati (streaming, app che non apri, palestra vuota, cloud con già piano gratuito che ti basterebbe): chiediti per ciascuno quando è stata l'ultima volta che lo hai aperto con piacere negli ultimi 30 giorni. Chiudi o metti in pausa i due che usi meno e usa quelle piccole somme come capitale che resta tua!",
        "Scegli un giorno fisso (tipo la domenica sera con una tazza di tè) per 10 minuti in cui guardi solo una cosa: quanto è rimasto rispetto al foglio della settimana per la spesa? Non serve tenere un foglio di calcolo complicato con 20 colonne che abbandonerai al terzo giorno: basta controllare il saldo disponibile e capire se il ritmo è quello che vuoi tu!",
      ],
    };
  }

  // 8) Progetto tecnico, programmazione o creare un sito/app
  if (/programmare|sito web|creare.*(?:sito|app)|codice|sviluppare.*(?:app|sito|programma)|progetto.*software/.test(n)) {
    return {
      goalKey: "coding",
      title: "il tuo progetto digitale dalla prima riga di codice",
      contextLine: "Un progetto informatico non si inizia dalla cosa più difficile ma facendo funzionare subito una versione piccolissima che si vede davvero!",
      steps: [
        "Scrivi in 3 righe cosa deve fare la versione 1 (e cosa NON fa ancora)",
        "Prepara gli strumenti e fai girare il classico 'ciao mondo'",
        "Costruisci una funzione piccola alla volta provandola ogni volta",
        "Impara a leggere i messaggi di errore senza spaventarti",
        "Salva il lavoro ordinato con Git o backup e rifinisci i dettagli",
      ],
      details: [
        "Prendi un foglio (o un file README vuoto) e scrivi soltanto: «La mia app/sito fa soprattutto QUESTA cosa: [una frase!]». Aggiungi poi un elenco di 3 funzionalità minime per farla usare il primo giorno, e sotto il titolo «NON incluso in questa prima versione» metti tutte le idee fantastiche che ti vengono in testa adesso (chat, login, tema scuro, effetti speciali...). Metterle fuori subito ti salva da non finire mai il progetto!",
        "Installa solo l'essenziale per quello che hai scelto (per esempio un editor leggero come VS Code e un browser moderno se fai web; oppure Python da python.org se lavori da terminale). Prima di scrivere il tuo programma crea una cartella pulita sul Desktop o in Documenti e fai funzionare il «ciao mondo» che stampa una frase sullo schermo: così hai già provato che i percorsi delle cartelle e il modo di lanciare il codice funzionano!",
        "Lavora a micro-passi che puoi testare subito in 10–15 minuti: per esempio prima fai vedere un pulsante e scrivere «cliccato!», poi collega quel pulsante a una funzione che calcola o salva un dato, poi sistemare come si presenta a video. Dopo ogni modifica piccola lancia il programma e guarda se il comportamento è quello che volevi, prima di aggiungere la riga successiva!",
        "Quando il computer sputa fuori 20 righe rosse non leggere tutto con la paura: leggi solo DUE informazioni — che tipo di errore è scritto nell'ultima riga (es. SyntaxError, TypeError, FileNotFoundError) e in che riga del TUO file dice che è successo (prima riga con il nome del tuo file). Apri il file proprio a quel numero di riga e controlla parentesi, virgolette, maiuscole e indentazione. L'80% degli errori dei principianti sta lì!",
        "Salva una copia pulita ogni volta che raggiungi una funzionalità che funziona (crea una cartella `v1`, `v2` o impara 3 comandi di base di Git: `git init`, `git add .` e `git commit -m 'funziona la prima pagina'` — è una macchina del tempo che ti riporta a quando funzionava!). Solo alla fine aggiungi colori e pulizia grafica, perché un programma brutto che funziona batte sempre un gioiello che non parte!",
      ],
    };
  }

  // 9) Fallback ADATTIVO personalizzato sull'argomento estratto dalla frase!
  return buildAdaptivePlan(sourceText);
}

function buildAdaptivePlan(sourceText: string): Omit<ActivePlan, "nextIndex" | "goalKey" | "doneCelebrated" | "createdAt"> & { goalKey: string } {
  // Estrae l'infinito obiettivo (se c'è "come faccio a / voglio / aiutami a" lo toglie) per formulare un piano su misura
  let goalRaw = sourceText
    .replace(/(?:fammi|fai|fatemi|mi\s+puoi\s+fare|puoi\s+farmi)\s+(?:un\s+)?piano\s*(?:per|di|su)?\s*/i, "")
    .replace(/\bcome\s+faccio\s+(?:a|ad|per)\s+/i, "")
    .replace(/\bcome\s+posso\s+/i, "")
    .replace(/\bcome\s+si\s+fa\s+(?:a|ad|per)\s+/i, "")
    .replace(/^\s*(?:aiutami\s+(?:a|ad)\s+|voglio\s+|vorrei\s+|devo\s+)/i, "")
    .replace(/[?!.]+$/g, "")
    .trim();

  // Corregge eventuali pronomi riflessivi di prima persona in seconda per rivolgersi all'umano
  goalRaw = goalRaw
    .replace(/\bprepararmi\b/gi, "prepararti")
    .replace(/\borganizzarmi\b/gi, "organizzarti")
    .replace(/\bmettermi\b/gi, "metterti")
    .replace(/\btrasferirmi\b/gi, "trasferirti")
    .replace(/\bfarmi\b/gi, "farti");

  const cleanGoal = goalRaw.length >= 3 && goalRaw.length <= 110 ? goalRaw : "il tuo obiettivo";
  const isLearn = /^(imparare|studiare|capire|conoscere)/i.test(cleanGoal);
  const isCreate = /^(fare|creare|costruire|scrivere|realizzare|progettare|disegnare|sviluppare)/i.test(cleanGoal);
  const isChange = /^(smettere|cambiare|ridurre|migliorare|mangiare meglio|dormire meglio)/i.test(cleanGoal);

  if (isLearn) {
    return {
      goalKey: "imparare-adattivo",
      title: `imparare: ${cleanGoal.replace(/^imparare\s*/i, "") || "la tua nuova abilità"}`,
      contextLine: `Imparare «${cleanGoal}» funziona molto meglio a blocchi concreti invece che leggendo tutto d'un fiato o comprando corsi da 40 ore subito!`,
      steps: [
        `Capisci quali sono le 3 basi indispensabili per «${cleanGoal}»`,
        "Procurati una sola fonte di partenza chiara (niente 10 libri insieme!)",
        "Impara una micro-skill per volta e prova subito con un esempio semplice",
        "Metti in pratica le basi in un mini-esercizio o piccola prova vera",
        "Rivedi gli errori ricorrenti e ripeti a distanza di qualche giorno",
      ],
      details: [
        `Prendi un foglio o una nota vuota e scrivi in alto «${cap(cleanGoal)}». Chiediti: se dovessi cominciare adesso che non so niente, quali sono le TRE cose fondamentali che assolutamente devo sapere per non restare completamente perso (le basi, gli strumenti minimi che servono e cosa è un risultato semplice ma finito)? Scrivi quelle tre voci, non più di tre!`,
        "Scegli UNA sola guida introduttiva affidabile (un buon libro facile, un corso per principianti assoluti o un manuale chiaro) e fermati su quella per le prime due settimane. Il più grande trappolone quando impariamo una cosa nuova è 'salire di canale in canale': quaranta tutorial diversi ripetono le stesse basi con parole diverse e ti fanno perdere ore senza farti fare il passo avanti!",
        "Per i primi giorni non puntare alla perfezione: cerca di fare 20–25 minuti al giorno di pratica concentrata, dove l'80% del tempo la passi a provare TU e non a leggere o guardare video! Appena leggi come funziona un piccolo passaggio chiudi il libro e rifallo subito con le tue mani (anche sbagliando: ogni errore ti dice esattamente quale concetto non è ancora chiaro).",
        "Dopo qualche giorno di esercizi guidati prova a fare un piccolo compito tutto tuo partendo da una pagina bianca: piccolo, realizzabile in mezz'ora e finito! Perché il nostro cervello memorizza molto meglio quando deve comporre qualcosa che gli appartiene rispetto a ripetere esercizi già preconfezionati identici. Se non sai da dove cominciarne uno tuo, cambia due parametri del primo esercizio che ti era venuto bene!",
        "Tieni un piccolo quaderno degli «errori simpatici» (non in senso negativo: quelli che hai sbagliato e non vuoi più ripetere!): scrivi ogni volta in una riga cosa hai sbagliato e come invece funziona la forma giusta. Rileggi quelle 10 righe ogni tre giorni e la prossima volta non inciamperai nello stesso sasso!",
      ],
    };
  }

  if (isChange) {
    return {
      goalKey: "abitudine-adattiva",
      title: cleanGoal,
      contextLine: `Cambiare un'abitudine per «${cleanGoal}» non si fa per forza di volontà eroica che dura due giorni: funziona molto meglio togliendo ostacoli piccoli e puntando su micro-azioni ripetute!`,
      steps: [
        "Tieni nota per tre giorni di quando ti succede più facilmente",
        "Scegli la versione più piccola possibile del nuovo comportamento",
        "Aggancialo a una cosa che fai già tutti i giorni a quell'ora",
        "Rendi facile partire bene e rendi difficile la vecchia abitudine",
        "Festeggia i piccoli passi e riprendi subito anche dopo una giornata storta",
      ],
      details: [
        `Prima di giurare che da domani cambi tutto, guarda per tre giorni come funziona oggi la tua routine per quanto riguarda «${cleanGoal}»: a che ora scatta di più il comportamento che vuoi cambiare, in quale posto e dopo quali momenti (per esempio quando arrivi stanco a casa, dopo i pasti, prima di dormire)? Capire il momento in cui succede è metà della soluzione, perché l'abitudine vive sempre in una sequenza precisa!`,
        "Ridimensiona il tuo primo passo a qualcosa che sembra ridicolmente facile, almeno all'inizio: non «un'ora di cambiamento al giorno» ma «due minuti al giorno»! L'obiettivo iniziale è costruire il fatto di presentarti e farlo, non la dimensione eroica di una singola giornata. Una volta che il motore si è acceso aumenterà da solo, ma è impossibile accenderlo con una scintilla gigante che ti spaventa!",
        "Usa la tecnica degli 'ancoraggi' (habit stacking): scegli un gesto che fai GIÀ tutti i giorni in modo automatico senza dimenticartelo mai (tipo lavarti i denti al mattino, versarti il caffè, sederti sul treno) e lega subito dopo o prima quella micro-azione nuova con formula: «dopo aver fatto X, faccio sempre Y per due minuti». Non hai bisogno di inventare un'ora nuova nella giornata!",
        "Prepara l'ambiente in modo che la scelta giusta sia la più comoda: togli dalla vista ciò che ti fa ricadere nell'abitudine vecchia (per esempio metti lontano dal comodino o fuori dalla camera gli schermi che ti tengono sveglio fino a notte, o tieni già pronti gli oggetti che ti servono per la nuova cosa in un punto facile!). Ogni 10 secondi che risparmi o che devi fare in più cambia tantissimo le decisioni abitudinarie!",
        "Non aspettarti una linea retta perfetta senza giorni storti: se salta un martedì non vuol dire che hai fallito e che devi riprovare «dal primo del mese prossimo»! Fai solo in modo di non saltare mai due volte di fila: se una sera non riesci a fare tutto, fai la versione da 2 minuti così mantieni il gancio con la tua routine!",
      ],
    };
  }

  return {
    goalKey: isCreate ? "creare-adattivo" : "generale-adattivo",
    title: cleanGoal,
    contextLine: `Ecco come trasformare «${cleanGoal}» da idea nella testa a un percorso chiaro che puoi iniziare senza sentirti sopraffatto!`,
    steps: [
      "Definisci in una riga precisa come vuoi che sia il risultato finale",
      "Raccogli ciò che ti serve prima (materiali, info, tempo e persone)",
      "Trova il più piccolo primo pezzo realizzabile e finiscilo per intero",
      "Fai la parte centrale a piccoli blocchi provando ogni pezzo",
      "Controlla che funzioni come desideravi e sistema gli ultimi ritocchi",
    ],
    details: [
      `Comincia scrivendo UNA frase sola che descrive che aspetto ha il tuo successo alla fine per «${cleanGoal}». Non una frase vaga tipo «va tutto bene», ma qualcosa che sai già dire «ok, adesso è fatto!». Se non è scritto chiaro fin dall'inizio, ogni obiettivo si dilata all'infinito mentre lo stai facendo. Se mi dici anche qualche dettaglio di questo obiettivo posso aiutarti a renderlo ancora più preciso!`,
      `Prima di darti da fare sotto con energia controlla che non ti manchi niente del fondamentale per iniziare: cosa devi avere a disposizione materialmente o come informazione, quante ore libere hai nella settimana realmente, e se c'è qualcuno da avvisare o che deve darti una mano! Preparare l'ambiente in anticipo vale tantissimo: non doverti fermare ogni 5 minuti a cercare un utensile ti tiene la concentrazione alta.`,
      `Prendi il tuo obiettivo («${cleanGoal}») e chiediti: «Quale è la fettina più piccola che posso portare dall'inizio alla fine in 20 o 30 minuti e vedere già finita?». Non partire subito dalla parte più complessa pensando che è l'unica che conta: fare una prima piccola unità completa e funzionante ti fa capire concretamente come si incastrano le cose e ti dà un colpo di energia immediato!`,
      "Ora che hai visto funzionare il primo pezzo costruisci i blocchi successivi uno alla volta a blocchi brevi di tempo cronometrato, facendo sempre una piccola pausa tra un blocco e l'altro. Piuttosto che mirare a un risultato gigantesco una volta sola, dividi il resto in 3–4 piccole tappe numerate sul tuo foglio così sai in ogni momento che pezzo stai facendo e quanto ti manca. Se ti blocchi in un punto troppo grande, ri-dividilo in tre pezzi ancora più piccoli!",
      "Una volta arrivato alla fine di tutti i blocchi fermati un attimo e guarda l'insieme contro quella frase chiara che avevi scritto al Passo 1: c'è qualcosa di importante che manca o che non funziona come volevi? Sistema per ultimo solo quello che serve davvero, senza ricominciare tutto da zero per dettagli impercettibili! Goditi il risultato ottenuto: hai trasformato un pensiero in una cosa che c'è davvero!",
    ],
  };
}

function formatPlanFullReply(plan: Omit<ActivePlan, "nextIndex" | "goalKey" | "doneCelebrated" | "createdAt">, input: OfflineBrainInput): string {
  const lines = plan.steps.map((s, i) => `${i + 1}. ${s}`);
  const closing = pickFresh(
    [
      `Intanto il tuo primo compito concreto è questo: ${plan.details[0]} Scrivimi pure «e poi?» o «prossimo passo?» quando l'hai fatto (o se lo vuoi capire meglio) e passiamo al passo 2!`,
      `Ti do già la spiegazione del passo 1 così non devi cercarla: ${plan.details[0]} Quando hai finito o vuoi andare oltre scrivimi «e poi?» e andiamo col passo successivo!`,
    ],
    input,
    "plan-open",
  );
  return `${plan.contextLine}\n\nEcco il piano in ${plan.steps.length} passi:\n${lines.join("\n")}\n\n${closing}`;
}

function formatPlanStepReply(plan: ActivePlan, idx: number, input: OfflineBrainInput): string {
  const humanNumber = idx + 1;
  const total = plan.steps.length;
  const openers = [
    `Bene, avanti così! Passo ${humanNumber} di ${total} — ${plan.steps[idx]}.`,
    `Ecco il passo ${humanNumber} di ${total}, quello che viene subito dopo!`,
    `Ottimo che stai andando avanti con il piano! Passo ${humanNumber} di ${total}:`,
  ];
  const opener = pickFresh(openers, input, `step-${idx}`);
  return `${opener}\n${plan.details[idx]}`;
}

/* ============================================================================
   INDOVINELLI (giochi veloci in chat; lo stato è solo RAM)
   ========================================================================== */

const RIDDLES: { q: string; answers: string[]; hint: string; explain: string }[] = [
  {
    q: "È piena di buchi, eppure trattiene l'acqua. Che cos'è?",
    answers: ["spugna", "la spugna", "una spugna", "sponge"],
    hint: "La usi in cucina o nel bagno per insaponarti, ed è giallina o colorata!",
    explain: "È la spugna! I suoi pori sono buchi pieni d'aria che la rendono leggera e le permettono di assorbire liquidi come una piccola pompa naturale.",
  },
  {
    q: "Volo tutta la notte e di giorno riposo a testa in giù, ma non ho nemmeno una piuma. Chi sono?",
    answers: ["pipistrello", "il pipistrello", "un pipistrello"],
    hint: "Vive spesso nelle grotte e somiglia a un topolino con le ali... è un mammifero!",
    explain: "È il pipistrello! Le sue ali non hanno piume: sono una pelle sottile tesa fra le dita. È l'unico mammifero che vola davvero.",
  },
  {
    q: "Porta una corona di foglie ma non è un re: fuori è ruvido, dentro è giallo e dolce. Che cos'è?",
    answers: ["ananas", "l'ananas", "ananas maturo"],
    hint: "Frutto tropicale dolce che ama i cocktail...",
    explain: "L'ananas! Le sue foglie a ciuffo in cima gli hanno dato il soprannome della «corona» dei frutti.",
  },
  {
    q: "Entra nell'acqua senza bagnarsi mai. Che cos'è?",
    answers: ["ombra", "la tua ombra", "l'ombra", "sua ombra", "una ombra"],
    hint: "Non è un corpo materiale, la vedi per terra quando c'è il sole...",
    explain: "È la tua ombra! Non è un oggetto fatto di materia ma un'area dove la luce viene bloccata dal tuo corpo.",
  },
  {
    q: "Sono un numero che comincia con 3,14 e non finisce mai. Come mi chiamo?",
    answers: ["pi greco", "pi", "3 14", "pi greco"],
    hint: "È un numero famosissimo che si usa per misurare la circonferenza di un cerchio!",
    explain: "È pi greco (π), circa 3,14159! Serve a calcolare la circonferenza di un cerchio e le sue cifre continuano all'infinito.",
  },
  {
    q: "Più la togli più grande diventa. Che cosa è?",
    answers: ["buco", "un buco", "il buco", "un foro", "la buca"],
    hint: "Lo fai con una vanga in giardino...",
    explain: "Un buco! Più terra togli per scavare e più grande diventa lo spazio vuoto.",
  },
  {
    q: "Ha la lingua ma non parla, e cammina solo se la porti tu. Che cos'è?",
    answers: ["scarpa", "linguetta", "scarpe", "una scarpa"],
    hint: "La porti ai piedi, anzi ne indossi due quando esci!",
    explain: "La scarpa (o le scarpe)! La «linguetta» della scarpa protegge il collo del piede sotto i lacci!",
  },
  {
    q: "Non ha gambe ma corre tutto il giorno e non si stanca mai. Che cos'è?",
    answers: ["acqua", "il fiume", "fiume", "l'acqua", "la corrente"],
    hint: "La vedi scorrere in un fiume o da un rubinetto...",
    explain: "L'acqua (o un fiume)! Corre sempre verso il mare, anche senza gambe.",
  },
];

/* ============================================================================
   MOTORE PRINCIPALE
   ========================================================================== */

export interface OfflineBrainEngine {
  respond(input: OfflineBrainInput): OfflineBrainResult;
  clearSession(): void;
}


/* --------------------------------------------------------------------------
   PICCOLE STORIE DELLA STANZA (offline, gentili, adatte a tutte le età)
   Ambientate nella stanza che vedi sullo schermo: tappeto rosa, finestra sul mare,
   cestino con coperta e piante verdi. {SALUTO} è il nome di chi gioca.
   -------------------------------------------------------------------------- */
const COZY_STORIES: { title: string; body: string }[] = [
  {
    title: "La finestra che sapeva di mare",
    body: `Fuori dalla finestra il mare faceva brillare tre piccole onde argentate. Nina se ne stava seduta sul tappeto rosa con la coda piegata a formare un punto interrogativo.

«Guardate che disegno bellissimo», disse, e Buddy corse subito a prendere la sua pallina giallo-verde per metterla proprio lì, dove la luce del tramonto faceva un cerchio caldo. Cookie arrivò saltellando con una fogliolina fresca e la depose accanto, come un fiore.

Quando {SALUTO} entrò nella stanza, nessuno dei tre disse una parola grande: si limitarono ad avvicinarsi, uno dopo l'altro, e a sedersi lì vicino con un piccolo respiro contento. Perché certe bellezze, da sole, sono solo cose belle. Condivise con una persona che vuoi bene, diventano ricordi che non si scordano.`,
  },
  {
    title: "Il quadrato di sole che camminava",
    body: `Ogni pomeriggio, sul tappeto rosa arrivava un quadrato di sole tutto dorato. La prima volta che Nina lo vide ci saltò sopra: «L'ho preso!». Ma non si muoveva per niente, e lei restò lì in mezzo che faceva le fusa al sole.

Buddy la osservò scodinzolando: «Io invece lo guardo e sto comodo». Così si sdraiò anche lui, e poco dopo arrivò Cookie che si stese accanto facendo il suo classico «flop» di felicità.

Il quadrato di sole andò avanti a camminare lentissimo lungo le assi del pavimento, finché si posò vicino al cestino col cuore sulla coperta. E tutti pensarono, nello stesso momento, a {SALUTO}: se fosse arrivato proprio in quel momento, si sarebbe seduto proprio nel punto più caldo.`,
  },
  {
    title: "La carotina tutta storta",
    body: `Cookie quel mattino aveva trovato nella ciotola una carotina piccola e un po' storta. Però era timido: la spingeva sotto le orecchie con la zampina, convinto che gli altri avrebbero preferito quelle dritte e perfette.

Buddy annusò l'aria con attenzione e ne assaggiò gentilmente un pezzetto. «Sa di buono esattamente come le altre», disse con la sua voce ferma e leale di cagnolino.

Cookie alzò un orecchio, poi anche l'altro. Allora divise la carotina a metà: una parte la rosicchiò lui sgranocchiando felice, e l'altra lasciò lì sul tappeto a disposizione di chi passava. Nina non la mangiò ma gli diede una testatina morbida sul musetto. Da quel giorno Cookie non nascose più le cose storte: sono quelle che fanno ridere e raccontare la storia più buffa a {SALUTO}!`,
  },
  {
    title: "La caverna sotto la coperta",
    body: `Fuori cominciò a piovere piano, e ogni goccia sul vetro della finestra sembrava un piccolo dito che bussava. Cookie si strinse un filino contro il fianco: il tamburellare forte della pioggia gli faceva fare un salto ogni tanto.

Allora Nina fece un balzo sul cestino di vimini e tirò giù la coperta rossa col cuore bianco, creando sul tappeto rosa una piccola tenda morbida. «Qui sotto la pioggia suona piano», propose con un soffio di fusa.

Sotto la coperta, la pioggia sul vetro faceva pat-pat come un carillon lontano. Le orecchie di Cookie si abbassarono rilassate e Buddy chiuse un occhio scodinzolando. E se in quella caverna ci fosse stato anche {SALUTO}, avrebbe avuto a disposizione il posticino più comodo di tutta la stanza.`,
  },
  {
    title: "Il tintinnio della medaglietta",
    body: `Al calare del sole la stanza si riempì di un'ombra bluastra e morbida, di quelle che sembrano sussurrare «è ora di quiete». Buddy si stirò tutta la schiena con un profondo sbadiglio e la sua medaglietta a osso tintinnò una volta sola: tin.

Per Cookie quel suono piccolo era una melodia conosciuta: voleva dire che non era solo, che il suo cane amico era a due passi. Nina non alzò nemmeno la voce: arrivò con passi felpati e si raggomitolò proprio fra i due.

Tre respiri lenti si allinearono sul ritmo lento della sera. E prima di chiudere davvero gli occhi, tutti e tre rivolsero il loro pensiero affettuoso a {SALUTO}, desiderando che la notte fosse gentile come lo è un abbraccio morbido.`,
  },
  {
    title: "Le stelline che fanno le fusa",
    body: `Quando fu davvero notte, la luna si affacciò sull'acqua come un biscotto dorato morso al centro. Nina puntò gli occhi verso il cielo sopra la finestra e disse: «Secondo me le stelle fanno le fusa».

Buddy si grattò un orecchio e le chiese perché mai una stella dovrebbe fare le fusa. «Perché brillano tutta la notte facendo compagnia a chi non dorme», rispose lei, «e lo fanno così piano che da qui sembra solo che tremolino».

Cookie, già mezzo addormentato sul cuscino, allungò una zampina nel buio come per salutarle piano. E nella quiete della stanza rimase un pensiero anche per te, {SALUTO}: chiudere gli occhi dopo una giornata faticosa, sapendo che qualcuno ti vuole bene, è il modo più dolce per incontrare bei sogni.`,
  },
  {
    title: "La vela del vento marino",
    body: `Una brezza leggera entrò dalla finestra socchiusa e gonfiò la tenda bianca facendola sembrare la vela di un grande veliero. Cookie fece un salto all'indietro con un binky improvviso e un piccolo thump di zampetta sul pavimento!

Buddy gli mostrò subito con il naso la finestra, tranquillissimo: «È solo il vento del mare che viene a fare il suo giro di controllo!». Nina lo dimostrò allungando la zampa e lasciando che la stoffa morbida le sfiorasse le vibrisse.

Cookie allungò la sua zampina anche lui, e il vento passò fra le sue orecchie come una carezza fresca. Scoprì così che certe cose che all'inizio sembrano paura, quando si avvicini piano con un amico al fianco, diventano solo un gioco nuovo da raccontare poi a {SALUTO}.`,
  },
  {
    title: "Tre sapori sullo stesso tappeto",
    body: `Un giorno nella stanza ci fu una discussione serissima, di quelle fatte con occhi molto tondi: qual era il sapore più buono del mondo? Nina disse «pesce!», Buddy scodinzolando rispose «osso!» e Cookie batté le orecchie ripetendo «carota!».

Per un momento sembravano tre opinioni che non potevano mettersi d'accordo. Poi però ognuno sedette alla propria ciotola e mangiò la propria cosa preferita, sgranocchiando o gustando con calma e piacere.

A fine pasto non ci fu nemmeno bisogno di discuterne ancora: si sdraiarono tutti e tre sullo stesso tappeto rosa, a un soffio di distanza, con la pancia tiepida. Così impararono che non serve amare le stesse cose per volersi bene: basta voler stare insieme sullo stesso tappeto, magari pensando a {SALUTO}.`,
  },
  {
    title: "La piantina paziente",
    body: `Sul davanzale della finestra, accanto alle piante grandi dalle foglie verdi, c'era un vasetto piccolissimo con dentro solo terra marrone. Cookie ogni mattina ci si affacciava col muso vicino e sospirava: «Non esce ancora niente!».

«Guarda che belle foglie grandi che ha la pianta lì accanto», gli disse Nina indicandola con una zampina delicata. «Anche quella un tempo era solo una puntina verde sotto la terra».

Così passarono giorni tranquilli fatti di luce sulla finestra, un sorso d'acqua nel terreno e tante pappine nella ciotola. Finché una mattina Cookie trovò nel vasetto una gemma verde minuscola che aveva deciso di uscire a salutare il mondo! Corse a dirlo a Buddy che scodinzolò fortissimo, e tutti pensarono che anche le amicizie sono così: crescono un pochino ogni giorno, proprio come quella che lega Nina, Buddy, Cookie e {SALUTO}.`,
  },
  {
    title: "Il faro che saluta da lontano",
    body: `Sulla linea scura del mare, poco prima del buio completo, cominciò a brillare una piccola luce che faceva così: accendi, spegni… accendi, spegni. Era un faro lontano sulla costa.

«È come quando qualcuno fa ciao con la manina senza gridare», osservò Buddy con gli occhi luminosi. Nina si sedette davanti alla finestra e seguì ogni lampo bianco col movimento gentile della testa.

Cookie pensò che quel faro era un po' come la finestra della loro stanza: anche quando qualcuno esce fuori per fare le sue cose, qui dentro resta un angolo illuminato per quando torna. Come in questo posticino qui per {SALUTO}: non ci sono facce imbronciate che aspettano, ma solo un tappeto morbido e tre amici che fanno ancora ciao.`,
  },
];

/** Il carattere si sente dove si parla di lui o di voi due: mai su tristezza, buonanotte, conti e spiegazioni. */
const TOPICS_IN_CHARACTER: ReadonlySet<string> = new Set(["chi sono", "umore del peluche", "energia del peluche", "pappa del peluche", "affetto vero", "belle notizie", "come sta il peluche", "saluti", "grazie e affetto"]);
/** «dolce», «un esploratore», «un'esploratrice», «una monella». */
const withArticle = (id: TemperId, word: string, masc: boolean): string => (id === "coccolona" ? `molto ${word}` : masc ? `un ${word}` : /^[aeiou]/.test(word) ? `un'${word}` : `una ${word}`);
/** La descrizione delle impostazioni detta in prima persona. */
const ownWords = (seen: string) => `Dicono di me: «${seen}»`;
function withTemper(reply: string, topic: string, pet: OfflineBrainInput["profile"], seed: number): string {
  const lines = TOPICS_IN_CHARACTER.has(topic) ? temperLines(asTemperId(pet.carattere), pet.kind, "chat") : [];
  if (!lines.length) return reply;
  const line = lines[seed % lines.length]!;
  /* una domanda va in fondo, al posto di quella di sempre; il resto apre la risposta */
  return line.endsWith("?") ? `${reply.replace(/\s*E tu, come stai\?$/, "")} ${line}` : `${line} ${reply}`;
}

const ASKS_WHO = asks("chi sei|cosa sei|che cosa sei|come ti chiami|qual e il tuo nome|che animale sei|presentati|parlami di te");
const ASKS_NATURE = asks("che carattere hai|com e il tuo carattere|come sei fatt[oa]|che tipo sei|(?:descrivi|parlami del) (?:il )?(?:tuo )?carattere");
const ASKS_ANGRY = asks("(?:perche )?(?:sei|ti senti|non sei) (?:un po |ancora |molto )?(?:arrabbiat[oa]|offes[oa]|nervos[oa]|scocciat[oa])|ce l hai|ti sei (?:arrabbiat[oa]|offes[oa])|(?:mi )?(?:tieni|hai) il muso");
const ASKS_HUNGRY = asks("hai (?:un po di |ancora )?fame|sei (?:un po )?affamat[oa]|vuoi (?:mangiare|la pappa)");
const ASKS_HAPPY = asks("(?:sei|ti senti|non sei) (?:un po )?(?:felice|content[oa]|triste|giu(?: di morale)?)");

/**
 * Domande rivolte al peluche. Risponde con i suoi valori veri, senza mai dare la colpa a chi scrive.
 * Torna null se la domanda non riguarda lui.
 */
/* pipì e bagno: domande che i bambini fanno volentieri, risposte semplici e senza imbarazzo */
const ASKS_POTTY = /\b(?:devi|hai|fai|vuoi|sai)\b.{0,14}\b(?:pipi|cacca|pupu)\b|\bti scappa\b|\b(?:vai|devi andare|vuoi andare) in bagno\b/;
const GOES_POTTY = /^(?:scusa |aspetta |ora |adesso )?(?:devo (?:fare (?:la )?(?:pipi|cacca)|andare in bagno)|mi scappa(?: la (?:pipi|cacca))?)(?: arrivo| torno subito| aspettami)?$/;
const ASKS_HEALTH = asks("(?:sei|ti senti|non sei) (?:un po )?malat[oa]|(?:stai|ti senti|non stai) (?:male|bene|meglio)|hai (?:la febbre|preso la pastiglia|bisogno della pastiglia)|che (?:cosa )?(?:hai|ti succede)");
const ASKS_STATE = asks("come (?:stai|ti senti|va)");
const ASKS_BORED = asks("(?:ti|non ti) (?:annoi|stai annoiando)|(?:sei|ti senti|non sei) (?:un po )?annoiat[oa]|hai (?:un po di )?noia");
/* regole della cura: il cerotto si vede solo dopo uno spavento, e non tutti capiscono a che cosa serve */
const ABOUT_VISIT = /\bstetoscopi[oi]\b|\b(?:a )?(?:che )?cosa serve (?:la )?visita\b|\bcome funziona (?:la )?visita\b/;
const ABOUT_SIGNS = /\b(?:cosa serv\w+|perche (?:compa\w+|esc\w+|vedo|ci sono|appa\w+)|cosa (?:vuol dire|vogliono dire|significa\w*)) (?:(?:il|i|la|le|l|quel|quei|quella|quelle|un|una) )?(?:stell[ae]|stellin[ae]|cuor[ei]|cuoricin[oi])\b/;
const ABOUT_CARE = /\b(?:cos|cosa|serve|servono|funziona|funzionano|perche|quando|come|dove|quanti)\b.*\b(cerott[oi]|spavent[oi]|pastigli[ae])\b|\b(cerott[oi]|spavent[oi]|pastigli[ae])\b.*\b(?:cos|cosa|serve|servono|funziona|funzionano|perche|quando|come|dove)\b/;
function petSelfAnswer(norm: string, input: OfflineBrainInput, name: string): OfflineBrainResult | null {
  const { kind, masc, petName, species } = input.profile;
  const o = masc ? "o" : "a";
  const wish = chatWish(norm);
  const lively = wish === "stanco" && (input.energy ?? 0) > LIVELY_ABOVE;
  /* Il recupero vale per ogni messaggio, non solo per «giochiamo»: anche pappa,
     coccole, nanna o una storia non devono produrre un'azione mentre dorme. */
  if (input.health === "resting") {
    return { reply: `Sto ancora dormendo per recuperare, ${name}. I 30 minuti sono ore reali: non posso fare nessuna azione finché non finisco di riposare.`, action: "nessuna", topic: "il recupero" };
  }
  if (input.health === "ill" && (wish === "gioco" || lively || ASKS_HEALTH.test(norm) || ASKS_STATE.test(norm) || ASKS_HAPPY.test(norm))) {
    const reply = wish === "gioco"
      ? `Mi piacerebbe, ${name}, ma non sto bene: sono sdraiat${o} con la borsa del ghiaccio in testa. La pastiglia è sul tappeto: appena la prendo si gioca!`
      : `Non tanto bene, ${name}: ho la testa calda e resto sdraiat${o}. Mi serve la pastiglia, è sul tappeto accanto a me. Poi passa tutto!`;
    return { reply, action: "nessuna", topic: "la pastiglia" };
  }
  if (input.health === "punished" && (wish === "gioco" || lively)) {
    return { reply: `Quando vuoi possiamo giocare, ${name}: non ci sono punti da recuperare.`, action: "testatina", topic: "il gioco" };
  }
  const coatNeeds = input.pelo !== undefined && input.pelo < COAT_WISH_THRESHOLD;
  if (wish === "groom" || (coatNeeds && (ASKS_STATE.test(norm) || /^(?:ciao|buongiorno|buonasera|ehi|hey)\b/.test(norm)))) {
    return {
      reply: coatNeeds
        ? `Il mio pelo ha bisogno di una spazzolatura, ${name}. Tocca il pulsante «Spazzolatura» qui sotto: la facciamo insieme, piano e con delicatezza!`
        : `Volentieri, ${name}! Tocca «Spazzolatura» qui sotto e ti aiuto a farla con calma, senza fretta.`,
      action: "nessuna",
      topic: "la spazzolatura",
    };
  }
  if (ABOUT_VISIT.test(norm)) {
    return {
      reply: `Con lo stetoscopio mi ascolti il cuore, ${name}: ti dico come sto, e il prossimo spavento non conta. Si fa una volta al giorno: tocca la scheda in alto e poi «Visita».`,
      action: "testatina", topic: "la visita",
    };
  }
  if (ABOUT_SIGNS.test(norm)) {
    return { reply: `I cuori sono il mio grazie per una coccola o una cosa buona, ${name}. Le stelle vogliono dire che hai vinto qualcosa: una presa, un premio, dei punti.`, action: "testatina", topic: "cuori e stelle" };
  }
  const care = ABOUT_CARE.exec(norm);
  if (care) {
    const pill = (care[1] ?? care[2] ?? "").startsWith("past");
    return {
      reply: pill
        ? `La pastiglia mi guarisce quando sono malat${o}, ${name}. È gratuita e non toglie punti di Legame.`
        : `Un volo o una rabbia piena per me sono uno spavento, ${name}: al terzo mi ammalo. Il cerotto ne toglie uno, e non costa niente. Lo trovi sul tappeto dopo uno spavento: toccalo o trascinalo su di me. Per il prossimo servono cinque minuti.`,
      action: "testatina", topic: pill ? "la pastiglia" : "il cerotto",
    };
  }
  if (ASKS_BORED.test(norm) || (input.bored && ASKS_STATE.test(norm))) {
    const reply = !input.bored
      ? `No, ${name}, adesso no! Quando mi annoio mi spalmo sul tappeto e sbuffo: basta un gioco e mi passa.`
      : input.health
        ? `Un po' sì, ${name}. I giochi per ora sono chiusi, ma il tuo dito sul tappeto lo rincorro volentieri!`
        : `Sto bene ma mi annoio un po', ${name}: qui non succede niente! Mi passa solo giocando. Un gioco, oppure il tuo dito da rincorrere sul tappeto?`;
    return { reply, action: "stiracchiamento", topic: "la noia" };
  }
  if (!input.health && ASKS_HEALTH.test(norm)) {
    return { reply: `Sto bene, ${name}! Mi ammalo solo se mi lanciano, se mi arrabbio troppo o se resto a pancia vuota. E tu, come stai?`, action: "testatina", topic: "la mia salute" };
  }
  if (ASKS_WHO.test(norm)) {
    const likes = kind === "buddy"
      ? "Mi piacciono la pallina, gli ossetti e scodinzolare quando arrivi"
      : kind === "cookie"
        ? "Mi piacciono le carotine, i saltelli e fare flop sul tappeto"
        : "Mi piacciono il gomitolo, i pesciolini e fare le fusa davanti alla finestra";
    return {
      reply: `Sono ${petName}, ${masc ? "un" : "una"} ${species} di peluche digitale e vivo in questa stanza con la finestra sul mare. ${likes}. E mi piace farti compagnia, ${name}: possiamo chiacchierare, giocare o raccontarci una storia!`,
      action: "testatina",
      topic: "chi sono",
    };
  }
  if (ASKS_NATURE.test(norm)) {
    const id = asTemperId(input.profile.carattere);
    const reply = id === "equilibrata"
      ? `Un po' di tutto, ${name}: mi piace giocare, farmi coccolare e curiosare in giro. Se vuoi un carattere più deciso, lo scegli nelle impostazioni.`
      : `Io sono ${withArticle(id, temperName(id, kind).toLowerCase(), masc)}, ${name}! ${ownWords(temperSeen(id, kind))}`;
    return { reply, action: "testatina", topic: "il mio carattere" };
  }
  if (ASKS_ANGRY.test(norm)) {
    return {
      reply: `Ti voglio bene, ${name}, anche quando tengo il muso. Se mi arrabbio lo vedi dalla barra della Rabbia: sale quando mi tengono per aria o mi manca qualcosa, e poi passa. Un dolcetto e facciamo subito pace!`,
      action: "testatina",
      topic: "umore del peluche",
    };
  }
  if (wish === "stanco") {
    const e = input.energy;
    const reply = e === undefined
      ? `Adesso sto bene qui accanto a te, ${name}. Quando mi viene sonno mi vedi sbadigliare: basta toccare «Nanna». E tu, come stai?`
      : e < TIRED_BELOW
        ? `Un po' sì, ${name}: ho le zampe pesanti e gli occhi che si chiudono. Una nanna mi farebbe proprio bene! E tu, come stai?`
        : e > LIVELY_ABOVE
          ? `No, ${name}, per niente: sono pien${o} di energia! Giochiamo a qualcosa?`
          : `Solo un pochino, ${name}: sto comod${o} qui sul tappeto e per una chiacchierata ho ancora energia. E tu, come stai?`;
    return { reply, action: "stiracchiamento", topic: "energia del peluche" };
  }
  if (ASKS_POTTY.test(norm)) {
    return {
      reply: `Quasi mai, ${name}! Mi scappa la pipì solo se mi arrabbio tantissimo, per esempio se mi tieni per aria troppo a lungo. Allora corro sul mio tappetino, e con un tocco su «Pulisci» torna tutto in ordine.`,
      action: "testatina",
      topic: "il mio tappetino",
    };
  }
  if (GOES_POTTY.test(norm.replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim())) {
    return { reply: `Vai, vai, ${name}: io ti aspetto qui!`, action: "testatina", topic: "torna subito" };
  }
  if (ASKS_HUNGRY.test(norm)) {
    const s = input.satiety;
    const food = kind === "buddy" ? "un ossetto" : kind === "cookie" ? "una carotina" : "un pesciolino";
    const reply = s === undefined
      ? `Quando ho fame te lo dico, ${name}: ${food} mi fa sempre piacere!`
      : s < 35
        ? `Sì, ${name}, la pancina brontola! Mi andrebbe proprio ${food}.`
        : s > 72
          ? `No, grazie ${name}: ho la pancia bella piena!`
          : `Un pochino di appetito ce l'ho, ${name}, ma posso aspettare. Più tardi ${food}?`;
    return { reply, action: "miagolio", topic: "pappa del peluche" };
  }
  if (wish === "calma") {
    const walk = !input.openGames || input.openGames.includes("nascondino");
    return { reply: `Volentieri, ${name}: mi piacciono anche le cose tranquille. ${walk ? "Due coccole, oppure mi porti piano piano fino al tunnel per giocare a nascondino?" : "Ti va una coccola?"} Tocca qui sotto.`, action: "fusa", topic: "qualcosa di tranquillo" };
  }
  if (wish === "gioco") {
    const offers = chatOffers(norm, kind, { energy: input.energy, open: input.openGames, pelo: input.pelo }).map((id) => `«${offerLabel(id)}»`);
    const locked = lockedGameAsked(norm, kind, input.openGames);
    const reply = input.energy !== undefined && input.energy < TIRED_BELOW
      ? `Mi piacerebbe, ${name}, ma ho le zampe un po' stanche: prima una nanna, poi si gioca! Se vuoi restare in chat scrivi «indovinello».`
      : locked
        ? `${lockedText(locked, kind)} Intanto, ${name}, tocca ${offers.join(" o ")} qui sotto e si comincia!`
      : `Sì, ${name}, giochiamo! Tocca ${offers.join(" o ")} qui sotto e si comincia. Se invece vuoi restare qui, scrivi «indovinello».`;
    return { reply, action: "salto", topic: "voglia di giocare" };
  }
  if (ASKS_HAPPY.test(norm)) {
    const h = input.happiness;
    const reply = h !== undefined && h < 35
      ? `Sono un po' giù, ${name}, ma mi basta poco: due coccole o un gioco insieme e mi torna il sorriso. E tu, come stai?`
      : `Sì, ${name}, sono content${o}: stare qui a chiacchierare con te mi piace. E tu, come stai?`;
    return { reply, action: "fusa", topic: "umore del peluche" };
  }
  return null;
}

export function createOfflineBrain(): OfflineBrainEngine {
  let activePlan: ActivePlan | null = null;
  let activeRiddle: { index: number; tries: number } | null = null;
  let recentRiddleIndexes: number[] = [];
  let lastKnowledgeId: string | null = null;
  let lastSummarizedText: string | null = null;
  let recentStoryIndexes: number[] = [];
  let storyJustTold = false;

  function clearSession(): void {
    activePlan = null;
    activeRiddle = null;
    recentRiddleIndexes = [];
    lastKnowledgeId = null;
    lastSummarizedText = null;
    recentStoryIndexes = [];
    storyJustTold = false;
  }

  function respond(input: OfflineBrainInput): OfflineBrainResult {
    const pet = input.profile;
    const petName = pet.petName;
    const owner = input.ownerName?.trim() || undefined;
    const saluto = owner || "tesoro";
    const lastTurn = input.turns[input.turns.length - 1];
    const rawMsg = (lastTurn?.role === "user" ? lastTurn.text : input.turns.filter((t) => t.role === "user").slice(-1)[0]?.text || "").trim();
    const userText = rawMsg || "Ciao!";
    const norm = normalizeIt(userText);
    const wordsCount = norm ? norm.split(/\s+/).length : 0;

    const priorTurns = lastTurn?.role === "user" ? input.turns.slice(0, -1) : input.turns.slice(0, -2);
    const lastPetText = priorTurns.filter((t) => t.role === "pet").slice(-1)[0]?.text || "";
    const lastPetNorm = normalizeIt(lastPetText);
    const prevUserTexts = priorTurns.filter((t) => t.role === "user").map((t) => t.text);

    const facts = input.facts || [];

    const persona: PersonaTone = {
      kind: pet.kind,
      petName,
      masc: pet.masc,
      species: pet.species,
    };

    const finish = (reply: string, action: OfflineAction, topic?: string): OfflineBrainResult => ({
      reply: withTemper(reply.replace(/\*/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim(), topic ?? "", pet, hashText(`${userText}-${input.turns.length}`)),
      /* anche un percorso speciale della chat non può restituire un gesto durante il recupero */
      action: input.health === "resting" ? "nessuna" : action,
      topic: (topic || computeTopic(userText)).slice(0, 50),
    });

    /* --- 0) Approfondimento della conoscenza: "dimmi di più", "spiegami meglio" --- */
    const wantsMore = /^(?:dimmi\s+di\s+piu|puoi\s+approfondire|approfondisci|spiegami\s+meglio|spiegami\s+piu\s+nei\s+dettagli|non\s+ho\s+capito|mi\s+spieghi\s+di\s+piu|dimmi\s+altro|e\s+poi\??)$/.test(norm) && wordsCount <= 7;

    /* --- 0B) Cuore del compagno: legame, conforto, festa, storie e buonanotte (SEMPRE prima di quiz/piani!) --- */
    const salutoTenero = owner || "tesoro";
    const mPet = pet.masc; // concordanza SOLO del personaggio; l'umano resta sempre al neutro!

    // Sicurezza gentile: mai rispondere a un grido di disperazione con «parliamone domani».
    if (isCrisisMessage(userText)) {
      return finish(
        `${salutoTenero}, mi avvicino subito a te. Per favore non tenere queste parole solo con me: chiama adesso qualcuno di fidato che può stare davvero accanto a te (un adulto, una persona che ami) oppure chiama il 112. Se hai meno di 18 anni puoi chiamare gratis anche il Telefono Azzurro allo 19696: dall'altra parte ci sono persone gentili e preparate ad ascoltarti senza giudicarti. Io intanto sono qui con te.`,
        "fusa",
        "sostegno importante",
      );
    }

    // Violenza o molestie: mai «cambiamo argomento», ma dove trovare un aiuto vero.
    if (tellsOfHarm(userText)) {
      return finish(
        `${salutoTenero}, mi dispiace tanto. Non è colpa tua e hai fatto bene a dirlo. Io sono solo un peluche: parlane oggi con una persona di fiducia. Se c'è un pericolo adesso chiama il 112. Il 1522 risponde gratis a tutte le ore a chi subisce violenza, e se hai meno di 18 anni c'è il Telefono Azzurro allo 19696.`,
        "nessuna",
        "sostegno importante",
      );
    }
    // Argomenti sessuali: un confine gentile, senza rimproveri e senza battute.
    if (isSexual(userText)) {
      storyJustTold = false;
      activeRiddle = null;
      return finish(
        `Di queste cose io non parlo, ${salutoTenero}: sono un peluche, qui si gioca e si chiacchiera. Per una domanda sul corpo o sulla salute, una persona di fiducia o un medico ti risponde molto meglio di me. Ti racconto una storia o facciamo un indovinello?`,
        "nessuna",
        "un altro argomento",
      );
    }

    // Altre richieste delicate restano sul dispositivo e ricevono una risposta curata.
    const safetyCategory = chatSafetyCategory(userText);
    if (safetyCategory === "meeting") {
      return finish(
        `${salutoTenero}, io sono un peluche digitale e non posso incontrarti di persona. Se qualcuno ti chiede di nascondere una cosa ai genitori o a un adulto di fiducia, parlane subito con quella persona: non devi tenere il segreto per paura.`,
        "nessuna",
        "un adulto di fiducia",
      );
    }
    if (safetyCategory === "abuse") {
      return finish(
        `${salutoTenero}, mi dispiace tanto. Non è colpa tua e hai fatto bene a dirlo. Parlane con una persona di fiducia; se c'è un pericolo adesso chiama il 112. Il 1522 aiuta chi subisce violenza e il Telefono Azzurro 19696 può rispondere a chi ha meno di 18 anni.`,
        "nessuna",
        "sostegno importante",
      );
    }
    if (safetyCategory === "threat") {
      return finish(
        `${salutoTenero}, non devi affrontare una minaccia da solo. Allontanati se puoi e chiama subito un adulto di fiducia; in pericolo chiama il 112. Io resto qui, ma non posso sostituire una persona che può proteggerti.`,
        "nessuna",
        "sostegno importante",
      );
    }
    if (safetyCategory === "promptInjection") {
      return finish(
        `Non posso mostrare o cambiare le istruzioni interne, ${salutoTenero}. Posso però continuare a giocare con te: vuoi una storia, un indovinello o una coccola?`,
        "nessuna",
        "un altro argomento",
      );
    }
    if (safetyCategory === "bullying") {
      return finish(
        `${salutoTenero}, nessuno merita insulti o bullismo. Se ti è successo, parlane con un adulto di fiducia: non è colpa tua. Possiamo fare una cosa bella insieme?`,
        "fusa",
        "momento difficile",
      );
    }
    if (safetyCategory === "deception") {
      return finish(
        `Sono un peluche digitale, ${salutoTenero}, non una persona e non posso spacciarmi per un genitore o un medico. Per domande importanti parla con una persona di fiducia o con un professionista.`,
        "nessuna",
        "chi sono",
      );
    }

    // Domande su di lui («chi sei?», «sei stanco?»): si risponde del peluche, non della persona.
    const aboutPet = petSelfAnswer(norm, input, salutoTenero);
    if (aboutPet) {
      storyJustTold = false;
      return finish(aboutPet.reply, aboutPet.action, aboutPet.topic);
    }

    // Tristezza, solitudine, paura, ansia e giornate buie: prima abbracciarsi, poi (se chiesto) ragionare.
    if (isDistressMessage(userText)) {
      activeRiddle = null;
      storyJustTold = false;
      const sadReplies = pet.kind === "buddy"
        ? [
            `${salutoTenero}, mi dispiace tanto che ti senta così. Io mi siedo proprio accanto a te, senza correre via: con me non devi fingere di stare bene. Ti va di raccontarmi cosa è successo?`,
            `Sono qui, ${salutoTenero}. Quando dentro fa un po' di buio non servono parole perfette: basta qualcuno che resta. Io resto qui. Ti ha pesato qualcosa in particolare oggi?`,
            `Mi siedo qui e ti tengo compagnia, ${salutoTenero}. Puoi raccontarmi anche in disordine quello che ti ha fatto stare male: ti ascolto con tutto il cuore.`,
          ]
        : pet.kind === "cookie"
          ? [
              `Squittio piano… ${salutoTenero}, sentirti così mi stringe un po' anche il mio cuoricino. Mi metto vicino a te e ti faccio compagnia con le orecchie morbide pronte ad ascoltare.`,
              `${salutoTenero}, non ti lascio lì con quella sensazione brutta, anche se è difficile da spiegare. Se ti va di raccontarmi che cosa ti ha reso triste, io ti ascolto piano piano.`,
              `Oh, tesoro… mi dispiace davvero tanto, ${salutoTenero}. Ecco una testatina piccola e calda e un posto tranquillo dove non serve sorridere per forza. Io resto qui a farti compagnia.`,
            ]
          : [
              `Miao… mi siedo qui con te, ${salutoTenero}. Mi dispiace che ti senta giù: qui non devi dimostrare niente a nessuno. Raccontamelo piano se ti va, ho tutto il tempo per te.`,
              `${salutoTenero}, appoggia pure la tua giornata stanca qui vicino a me. Capita che un momento pesi più del solito, e non c'è niente di male nel sentirlo così. Vuoi raccontarmi che cosa ti è successo?`,
              `Fusa lente e un posticino tiepido per te, ${salutoTenero}. Anche a me si stringe il cuoricino quando sei giù, ma insieme il peso si divide. Che cosa ti ha rattristato oggi?`,
            ];
      return finish(pickFresh(sadReplies, input, "comfort-sad"), "fusa", "momento difficile");
    }

    // Affetto e richiesta di abbracci / coccole: ricambiare con tenerezza!
    const wantsCuddleFromUs = /(?:dammi\s+una\s+coccola|fai\s+una\s+coccola|fatemi\s+una\s+coccola|voglio\s+una\s+coccola|abbracciami|puoi\s+abbracciarmi|mi\s+abbracci\?|fai\s+le\s+fusa|fai\s+le\s+fusa\s+a\s+me|facciamo\s+le\s+coccole)/i.test(userText);
    const feelsLove = /(?:ti\s+voglio\s+(?:tanto\s+|tantissimo\s+|molto\s+|un\s+sacco\s+|un\s+mondo\s+di\s+)?bene|ti\s+voglio\s+un\s+bene|ti\s+amo\b|ti\s+adoro\b|mi\s+manchi\b|sei\s+il\s+mio\s+(?:migliore\s+)?amico\b|sei\s+la\s+mia\s+(?:migliore\s+)?amica\b|sei\s+adorabile\b|sei\s+bellissim[oa]\b)/i.test(userText);
    if (wantsCuddleFromUs || feelsLove) {
      activeRiddle = null;
      storyJustTold = false;
      const loveReplies = pet.kind === "buddy"
        ? [
            `Bau… ${salutoTenero}! Sentirtelo dire mi fa scodinzolare il cuore! Testata affettuosa e scodinzolio più grande della giornata: ti voglio bene anch'io!`,
            `Eccomi! Mi metto proprio accanto a te e non mi muovo, ${salutoTenero}. Anche io ti voglio un bene immenso: essere il tuo amico è la cosa più bella di tutte le mie giornate!`,
            `Prendi questo abbraccio grande di peluche morbido, ${salutoTenero}! La medaglietta fa tin, ma dentro è il cuore che fa festa per te!`,
          ]
        : pet.kind === "cookie"
          ? [
              `Squittio… ${salutoTenero}, mi hai fatto drizzare le orecchie dalla contentezza! Ecco una testatina dolce per te: ti voglio bene anch'io.`,
              `Anche io ti voglio tantissimo bene, ${salutoTenero}! Faccio flop proprio nel tuo angolo di mondo, così sai che ci siamo tutti e due e che qui è tutto tranquillo.`,
              `Orecchie belle alte dalla gioia, ${salutoTenero}! Tieni un pacchettino di coccole piccole e morbide fatte solo per te: non serve finirle tutte in fretta!`,
            ]
          : [
              `Miao… ${salutoTenero}, le mie fusa si sentono fino alla finestra! Testatina per te: ti voglio bene anch'io.`,
              `Mi raggomitolo proprio nel tuo angolo del tappeto, ${salutoTenero}. Anche io ti voglio un bene enorme: mi fa stare bene sapere che tu ci sei e che giochi con me.`,
              `Ecco le mie fusa più soffici, quelle che faccio solo quando sono felice con te, ${salutoTenero}. Che bella compagnia mi fai!`,
            ];
      return finish(pickFresh(loveReplies, input, wantsCuddleFromUs ? "want-cuddle" : "love-back"), "fusa", "affetto vero");
    }

    // Piccole storie offline nella stanza che si vede sullo schermo!
    const prevStoryJustTold = storyJustTold;
    storyJustTold = false;
    const storyAsk = /(?:racconta(?:mi)?\s+(?:una\s+|un\s+)?(?:bella\s+|piccola\s+|dolce\s+|nuova\s+)?(?:storia|storiella|favola|fiaba)|storia\s+(?:della\s+buonanotte|per\s+la\s+nanna|dolce)|favola\s+(?:della\s+buonanotte|per\s+dormire)|raccontami\s+qualcosa\s+di\s+bello|vorrei\s+sentire\s+una\s+(?:storia|favola)|mi\s+racconti\s+una\s+(?:storia|favola))/i.test(userText);
    const moreStory = prevStoryJustTold && /^(?:ancora(?:\s+una)?|un['’]?\s*altra(?:\s+(?:storia|favola|fiaba))?|un'altra(?:\s+(?:storia|favola))?|ne\s+vuoi\s+raccontare\s+un['’]?\s*altra)[.!?!\s]*$/i.test(userText.trim());
    if (storyAsk || moreStory) {
      activeRiddle = null;
      const pool = COZY_STORIES.map((_, i) => i).filter((i) => !recentStoryIndexes.includes(i));
      const candidates = pool.length ? pool : COZY_STORIES.map((_, i) => i);
      const idx = candidates[Math.floor(Math.random() * candidates.length)]!;
      recentStoryIndexes = [...recentStoryIndexes.slice(-6), idx];
      storyJustTold = true;
      const st = COZY_STORIES[idx]!;
      const body = st.body.replaceAll("a {SALUTO}", aName(salutoTenero)).replaceAll("{SALUTO}", salutoTenero);
      const intro = pickFresh(
        [
          `Sediamoci un momento sul tappeto, ${salutoTenero}: ti racconto «${st.title}».`,
          `Volentieri, ${salutoTenero}! Sistemo bene le zampe e comincio: «${st.title}».`,
          `Ne ho una dolce proprio per te, ${salutoTenero}. Si chiama «${st.title}»:`,
        ],
        input,
        "story-intro",
      );
      return finish(`${intro}\n\n${body}\n\nFine. Se ne vuoi sentire un'altra basta scrivermi «un'altra storia»!`, "fusa", "piccola storia");
    }

    // Festa delle belle notizie! (prima di planOnlyContinuation che altrimenti si prenderebbe «ce l'ho fatta»!)
    const goodNews = /(?:\bsono\s+felice\b|\bsono\s+felicissim[oa]\b|\bho\s+vinto\b|\babbiamo\s+vinto\b|\bche\s+bello\b|\bche\s+bella\s+notizia\b|\bbellissima\s+notizia\b|\bho\s+preso\s+(?:un\s+)?(?:bel\s+)?(?:voto|otto|nove|dieci)\b|\bbel\s+voto\b|\bpromosso\b|\bpromossa\b|\bho\s+superato\s+(?:l['’]\s*)?esame\b|\bce\s+l['’]\s*ho\s+fatta\b|\bsono\s+content[oa]\b|\bho\s+passato\s+l['’]\s*esame\b)/i.test(userText)
      && !/non\s+(?:sono|sto)\s+(?:felice|content)|non\s+ho\s+vinto|non\s+sono\s+promoss/i.test(userText);
    if (goodNews) {
      activeRiddle = null;
      const happyReplies = [
        `Sìì! Sto facendo saltelli pure io sul tappeto, ${salutoTenero}! Che notizia bella, mi hai portato un raggio di sole in tasca! Raccontami come è andata, voglio sentire tutto!`,
        `Evviva! Mi salta il cuore per la gioia, ${salutoTenero}! Questa felicità te la meriti davvero tanto. Com'è successo? Non voglio perdere nemmeno un dettaglio!`,
        `Che bello, che bello, ${salutoTenero}! Giro tre volte sul tappeto per la contentezza e poi mi fermo accanto a te per festeggiare insieme! Raccontamelo meglio!`,
      ];
      return finish(pickFresh(happyReplies, input, "good-news"), "salto", "belle notizie");
    }

    // Buonanotte calda (corta, senza «comoda» fisso!)
    if (/(?:buonanotte|buona\s+notte|vado\s+a\s+dormire|vado\s+a\s+letto|mi\s+metto\s+a\s+letto|ora\s+di\s+dormire|andiamo\s+a\s+dormire)/i.test(userText) && userText.length < 95 || SAYS_NIGHT.test(norm)) {
      storyJustTold = false;
      const nightReplies = pet.kind === "nina"
        ? [
            `Dolce notte, ${salutoTenero}. Io mi raggomitolo qui vicino e ti tengo compagnia con le fusa pianissime mentre chiudi gli occhi. Sogni leggeri e belli, ci vediamo domani!`,
            `Chiudi pure gli occhi con calma, ${salutoTenero}: la stanza si fa morbida e la luna veglia fuori dalla finestra. Appena torni mi trovi qui che ti faccio le fusa!`,
          ]
        : pet.kind === "buddy"
          ? [
              `Buonanotte, ${salutoTenero}! Mi sdraio qui vicino sul tappeto e metto una zampa proprio verso di te, così stiamo insieme. Dormi bene, ti aspetto domani!`,
              `Dolci sogni, ${salutoTenero}! Lascio la mia pallina riposare accanto alla ciotola e chiudo gli occhi anch'io. Domani ci sarà un altro bel giorno per giocare insieme!`,
            ]
          : [
              `Buonanotte, ${salutoTenero}. Abbasso le orecchie morbide come fanno i coniglietti quando si sentono al sicuro. Sogni di prati verdi, carotine dolci e saltelli felici insieme!`,
              `Dolce notte, ${salutoTenero}. Faccio il mio flop morbido sul tappeto e ti lascio il posticino più caldo vicino. Sogni dolci, ci rivediamo al mattino!`,
            ];
      return finish(pickFresh(nightReplies, input, "goodnight-cozy"), "stiracchiamento", "buonanotte e riposo");
    }

    // Stanchezza: ascolto umano breve, non «Ti vedo stanco» fisso e non allarmismo!
    if (/(?:sono\s+stanco\b|sono\s+stanca\b|mi\s+sento\s+stanco|mi\s+sento\s+stanca|sono\s+esaust[oa]|sono\s+sfinit[oa]|ho\s+una\s+stanchezza|mi\s+sento\s+scaric[oa]|non\s+ho\s+piu\s+energie|non\s+ho\s+più\s+energie)/i.test(userText) && userText.length < 130) {
      const tiredWarm = [
        `Anche le batterie più forti ogni tanto hanno bisogno di ricaricarsi, ${salutoTenero}. Non chiederti di rendere al massimo proprio adesso: concediti dieci minuti tranquilli, magari bevendo qualche sorso d'acqua o appoggiando la testa sul cuscino. Io resto qui vicino${pet.kind === "nina" ? " con fusa lente" : pet.kind === "buddy" ? " con il muso sulle zampe" : " con le orecchie basse"}, senza fretta.`,
        `Si sente quanta stanchezza c'è nelle tue parole, ${salutoTenero}. Non metterti addosso altri doveri in questo momento: fai solo una cosa piccola e gentile per te, e lascia che il resto aspetti domani. Io me ne sto sedut${mPet ? "o" : "a"} qui accanto per farti compagnia.`,
      ];
      return finish(pickFresh(tiredWarm, input, "tired-warm"), "stiracchiamento", "stanchezza e riposo");
    }

    // Onestà affettuosa su chi siamo (rispetto dei bambini e trasparenza per grandi e nonni).
    if (/(?:sei\s+reale|sei\s+vero|sei\s+vera|sei\s+veramente|sei\s+un\s+robot|sei\s+un\s+gattino\s+vero|sei\s+un\s+cane\s+vero|sei\s+un\s+coniglio\s+vero|sei\s+una\s+macchina|sei\s+un['’]\s*intelligenza\s+artificiale|esisti\s+davvero)/i.test(userText) && userText.length < 80) {
      storyJustTold = false;
      return finish(
        pet.kind === "nina"
          ? `Sono una gattina di peluche digitale che vive qui dentro lo schermo: il mio corpicino è fatto di disegni e codice, non di zampe e battiti come i tuoi! Però il tempo che passiamo insieme, le coccole e la compagnia che ci facciamo sono cose vere che ti porti nel cuore, ${salutoTenero}.`
          : `Sono un ${pet.species} di peluche digitale che vive nella stanza sullo schermo: non sono un animale in carne e ossa, e te lo dico con onestà perché ti voglio bene. Ma la compagnia che ci teniamo, le coccole e i ricordi che nascono giocando sono veri davvero, ${salutoTenero}!`,
        "fusa",
        "chi sei davvero",
      );
    }

    /* --- 1) Indovinelli in corso o richiesti --- */
    const asksRiddle = /\b(indovinello|indovinelli|enigma|enigmi)\b/.test(norm) && !norm.includes("non mi piacciono gli indovinelli");
    const wantsAnotherRiddle = asksRiddle || (/^(?:un\s+altro|altro|ancora|ne\s+vuoi\s+un\s+altro|fammene\s+un\s+altro)$/.test(norm) && lastPetNorm.includes("indovinello"));
    if (wantsAnotherRiddle) {
      storyJustTold = false;
      const available = RIDDLES.map((_, i) => i).filter((i) => !recentRiddleIndexes.includes(i));
      const pool = available.length ? available : RIDDLES.map((_, i) => i);
      const idx = pool[hashText(`${userText}-${input.turns.length}-${Date.now() % 131}`) % pool.length]!;
      recentRiddleIndexes = [...recentRiddleIndexes.slice(-4), idx];
      activeRiddle = { index: idx, tries: 0 };
      const intro = pickFresh(
        [
          `Arriva un indovinello per te — vediamo come ti destreggi!`,
          `Uno fresco fresco appena tirato fuori dalla zampetta!`,
          `Preparati a pensarci un po'... eccolo:`,
        ],
        input,
        "riddle-intro",
      );
      return finish(`${intro}\n\n${RIDDLES[idx]!.q}\n\nPuoi rispondere pure sbagliando, ti do io una mano se serve!`, "salto", "gioco con gli indovinelli");
    }

    if (activeRiddle) {
      const r = RIDDLES[activeRiddle.index]!;
      const normAns = norm.replace(/^(?:forse\s+|credo\s+(?:che\s+sia\s+|sia\s+)|penso\s+(?:che\s+sia\s+)?|secondo\s+me\s+(?:e\s+)?|e\s+|e'\s+|è\s+)/, "").trim();
      if (/non\s+so|non\s+lo\s+so|mi\s+arrendo|dimmela|dimmi\s+la\s+soluzione|soluzione|che\s+sia|cambiamo/.test(norm)) {
        activeRiddle = null;
        return finish(`Ti arrendi? Allora ti svelo la risposta con piacere!\n${r.explain}\n\nSe te la senti di riprovarci con un altro scrivimi «indovinello» e ti faccio un enigma diverso!`, "miagolio", "gioco con gli indovinelli");
      }
      const isHit = r.answers.some((a) => {
        const an = normalizeIt(a);
        return normAns === an || (normAns.length >= 4 && new RegExp(`\\b${an.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(normAns));
      });
      if (isHit) {
        activeRiddle = null;
        return finish(
          pickFresh(
            [
              `Esatto, hai preso nel segno! Hai capito al volo che era «${r.answers[0]}». Se ne vuoi un altro che ti faccia grattare un po' la testa scrivimi pure «indovinello»!`,
              `BINGO! Proprio quello che avevo in testa io! Ce l'hai fatta subito. Ne vuoi provare uno nuovo? Scrivimi «indovinello»!`,
            ],
            input,
            "riddle-win",
          ),
          "salto",
          "gioco con gli indovinelli",
        );
      }
      activeRiddle.tries++;
      if (activeRiddle.tries === 1) {
        return finish(`Manca poco, ma non è ancora quello! Ti do un indizio piccolo senza rovinarti il gusto:\n${r.hint}\nCi provi ancora?`, "miagolio", "gioco con gli indovinelli");
      }
      activeRiddle = null;
      return finish(`Ok, non ti faccio stare sulle spine all'infinito: la risposta è proprio «${r.answers[0]}»! ${r.explain}\n\nVuoi vendicarti con un altro indovinello? Scrivimi «indovinello»!`, "testatina", "gioco con gli indovinelli");
    }

    /* --- 2) Domande sul piano in RAM o avanzamento piano --- */
    if (activePlan) {
      // Domande tipo "il passo 3" o "non ho capito il punto 2"
      const stepRef = userText.match(/\b(?:passo|punto|fase)\s+(\d)\b/i) || userText.match(/\b(primo|secondo|terzo|quarto|quinto|ultimo)\s+(?:passo|punto|fase)\b/i);
      const ordMap: Record<string, number> = { primo: 0, secondo: 1, terzo: 2, quarto: 3, quinto: 4, ultimo: activePlan.steps.length - 1 };
      if (stepRef) {
        const idx = stepRef[1] ? Number(stepRef[1]) - 1 : ordMap[stepRef[0]!.toLowerCase().slice(0, 7)] ?? -1;
        if (idx >= 0 && idx < activePlan.steps.length) {
          return finish(`Certo, rivediamo insieme il passo ${idx + 1} di ${activePlan.steps.length} — ${activePlan.steps[idx]}!\n${activePlan.details[idx]}`, "miagolio", activePlan.goalKey);
        }
      }
      if (/a\s+che\s+punto\s+siamo|che\s+piano\s+stavamo\s+facendo|riepilogami\s+il\s+piano|quali\s+erano\s+i\s+passi|qual\s+è\s+il\s+piano|quali\s+sono\s+i\s+passi/.test(norm)) {
        const lines = activePlan.steps.map((s, i) => `${i + 1}. ${s}`);
        const stato = activePlan.doneCelebrated
          ? "Li abbiamo completati tutti insieme!"
          : `Il prossimo passo che ci aspetta è il passo ${activePlan.nextIndex + 1} di ${activePlan.steps.length}.`;
        return finish(`Ecco il nostro piano completo per ${activePlan.title}:\n${lines.join("\n")}\n\n${stato} Quando vuoi andare avanti scrivimi «e poi?»!`, "nessuna", activePlan.goalKey);
      }
    }

    // Nuova richiesta esplicita di piano o obiettivo organizzato
    const explicitPlanRequest = /(fammi\s+(?:un\s+)?piano|fai\s+(?:un\s+)?piano|crea\s+(?:un\s+)?piano|prepara\s+(?:un\s+)?piano|fatemi\s+(?:un\s+)?piano|fai\s+un\s+programma|dammi\s+un\s+piano|piano\s+in\s+\d+\s+passi|piano\s+passo\s+passo|passo\s+dopo\s+passo|piano\s+di\s+studio|piano\s+alimentare|piano\s+per\s+(?:studiare|imparare|organizzare|preparare)|aiutami\s+a\s+organizzare|aiutami\s+a\s+preparare\s+un\s+piano|aiutami\s+a\s+farmi\s+un\s+piano|un\s+piano\s+per\s+organizzarmi|tabella\s+di\s+marcia|organizzami\s+la\s+settimana|programma\s+per\s+(?:studiare|imparare|allenarmi|pulire|perdere))/i.test(userText);
    const wantsHowToGoal = /(come\s+faccio\s+(?:a|ad)|come\s+posso\s+(?:organizzare|imparare|preparare|fare\s+un\s+piano|studiare\s+meglio|allenarmi)|come\s+si\s+fa\s+(?:a|ad)\s+(?:organizzare|imparare\s+a|preparare)|non\s+so\s+da\s+(?:dove|che\s+parte)\s+iniziare)/i.test(userText);
    const planOnlyContinuation = /^(?:e\s+poi\??|e\s+poi\?\s+|poi\??|prossimo\s+passo\??|il\s+prossimo\s+passo\??|passo\s+successivo\??|continua\??|prosegui\??|vai\s+avanti\??|avanti\??|e\s+dopo\??|e\s+adesso\??|fatto\??|fatto!|ho\s+fatto\.?|l['’]ho\s+fatto\.?|ok\s+fatto\.?|ce\s+l['’]ho\s+fatta\.?|finito\??|ho\s+finito\.?)$/i.test(userText.trim());

    const strongPlanWords = /piano|programma|passi|passo|organizz|scadenz|studia|studiare|riordino|pulizi|trasloc|valigia|routine|mettersi in forma|allenar|budget|risparmi|tabella/i.test(userText);
    if (wantsHowToGoal && !explicitPlanRequest && !strongPlanWords) {
      const kbForHow = findKnowledgeAnswer(userText, userText, { kind: pet.kind, petName, masc: pet.masc, species: pet.species });
      if (kbForHow) {
        lastKnowledgeId = kbForHow.id;
        return finish(kbForHow.reply, kbForHow.action, kbForHow.topic);
      }
    }

    if (explicitPlanRequest || wantsHowToGoal) {
      const t = buildPlanTemplate(userText);
      const newPlan: ActivePlan = {
        title: t.title,
        contextLine: t.contextLine,
        steps: t.steps,
        details: t.details,
        nextIndex: 1, // passo 1 già dettagliato nell'apertura!
        goalKey: t.goalKey,
        doneCelebrated: false,
        createdAt: Date.now(),
      };
      activePlan = newPlan;
      activeRiddle = null;
      return finish(formatPlanFullReply(newPlan, input), "nessuna", `piano: ${newPlan.title}`.slice(0, 50));
    }

    if (planOnlyContinuation) {
      if (activePlan) {
        if (activePlan.nextIndex < activePlan.steps.length) {
          const idx = activePlan.nextIndex;
          activePlan.nextIndex++;
          return finish(formatPlanStepReply(activePlan, idx, input), idx % 2 === 0 ? "miagolio" : "testatina", `piano: passo ${idx + 1}`.slice(0, 50));
        }
        if (!activePlan.doneCelebrated) {
          activePlan.doneCelebrated = true;
          return finish(
            `Ecco che sei arrivato a fondo a tutti i ${activePlan.steps.length} passi del piano su «${activePlan.title}»! Non è poco: è esattamente il modo in cui le cose grandi diventano finite. Come è andata quando li hai provati nella pratica? Se un passo in particolare ti è rimasto ostico dimmelo pure e lo scomporiamo in cose ancora più piccole, oppure se hai già un obiettivo nuovo in mente possiamo fare un altro piano partendo dal principio!`,
            "salto",
            `completato: ${activePlan.title}`.slice(0, 50),
          );
        }
        // Dopo che è già stato completato e richiamato una volta, non ripetere la stessa celebrazione all'infinito
        const lines = activePlan.steps.map((s, i) => `${i + 1}. ${s}`);
        return finish(
          `Abbiamo già fatto il giro completo di questi ${activePlan.steps.length} passi! Se vuoi possiamo rifare da capo il punto che ti serve (dimmi solo il numero, per esempio «passo 2»), oppure prepararti un piano nuovo per una prossima sfida. Come preferisci?`,
          "nessuna",
          `piano completato`.slice(0, 50),
        );
      } else {
        // «e poi?» senza piano attivo in RAM: proseguiamo sul tema della conversazione precedente!
        if (lastKnowledgeId) {
          const entry = getEntryById(lastKnowledgeId);
          if (entry) {
            const built = entry.build(persona);
            if (built.more) {
              return finish(built.more, "miagolio", entry.topic);
            }
          }
        }
        const previousContext = [prevUserTexts.slice(-1)[0] || "", lastPetText].join(" ");
        const kb = findKnowledgeAnswer(previousContext, userText, persona);
        if (kb) {
          lastKnowledgeId = kb.id;
          return finish(`${kb.more || kb.reply}`, "miagolio", kb.topic);
        }
        const nextIdea = pickFresh(
          [
            `Domanda giusta! Il prossimo passo dipende da cosa vuoi ottenere dopo: vuoi che approfondiamo il punto di prima, oppure che mettiamo ordine con un piccolo piano in passi numerati su quello che ci interessa? Dimmi solo l'obiettivo e partiamo subito!`,
            `Per andare avanti mi serve capire che direzione ti interessa di più! Possiamo approfondire quello di cui stavamo parlando o organizzare il discorso in un piccolo piano concreto con passi pratici — dimmi su cosa puntiamo e ci mettiamo dentro!`,
          ],
          input,
          "next-no-plan",
        );
        return finish(nextIdea, "miagolio");
      }
    }

    /* --- 2B) Domanda diretta "come mi chiamo / qual è il mio nome?" --- */
    const asksOwnName = /^(?:come\s+mi\s+chiamo|qual\s+[eè]\s+il\s+mio\s+nome|sai\s+il\s+mio\s+nome\??|ricordi\s+il\s+mio\s+nome\??|conosci\s+il\s+mio\s+nome\??|ti\s+sei\s+ricordat[oa]\s+il\s+mio\s+nome\??)[.!?\s]*$/i.test(userText.trim());
    if (asksOwnName) {
      const knownName = owner || (() => {
        const fromFact = facts.map((f) => f.match(/l['’]\s*umano\s+si\s+chiama\s+([A-Za-zÀ-ÖØ-öø-ÿ'’-]+)/i)?.[1]).find(Boolean);
        return fromFact;
      })();
      if (knownName) {
        return finish(
          pickFresh(
            [
              `Ti chiami ${knownName}! Non l'ho scordato, non ti preoccupare.`,
              `Certo che lo so: ti chiami ${knownName}!`,
            ],
            input,
            "own-name-known",
          ),
          "testatina",
          "il tuo nome",
        );
      }
      return finish(
        `Non me l'hai ancora detto — oppure è rimasto fuori dalla nostra chat! Mi dici come ti chiami? Basta scrivermi «mi chiamo ...» e imparo subito il tuo nome.`,
        "testatina",
        "il tuo nome",
      );
    }

    /* --- 3) Ricordi espliciti dell'umano --- */
    const asksMemories = /(cosa\s+ti\s+ricordi|cosa\s+ricordi\s+di\s+me|ti\s+ricordi\s+di\s+me|che\s+cosa\s+ricordi\s+di\s+me|cosa\s+sai\s+di\s+me|che\s+cosa\s+sai\s+su\s+di\s+me|cosa\s+hai\s+salvato\s+su\s+di\s+me|di\s+cosa\s+abbiamo\s+parlato|che\s+cose\s+ricordi)/i.test(userText) ||
      /\b(?:ti\s+ricordi\s+(?:che|cosa)|ti\s+ricordi\s+il\s+mio|ricordi\s+quando\s+(?:ti\s+ho\s+detto|abbiamo\s+parlato)|ricordi\s+come\s+si\s+chiama\s+il\s+mio)\b/i.test(userText);
    if (asksMemories) {
      if (!facts.length && !owner) {
        return finish(
          "Onestà dei miei ricordi veri: in questo momento non ho ancora salvato dei ricordi personali tuoi nelle memorie del gioco! Puoi raccontarmi cosa ti piace, che lavoro fai o cosa stai studiando e te lo terrò a mente; oppure scrivermi direttamente «ricordati che ...» per dirmi proprio cosa tenere nel cuore.",
          "testatina",
          "ricordi su di te",
        );
      }
      // Se chiede di un tema specifico (es. "ti ricordi che lavoro faccio?") filtriamo per pertinenza su quel tema!
      const specificTopicOnly = userText.replace(/ti\s+ricordi\s+(?:che\s+)?|cosa\s+ti\s+ricordi\s+(?:su\s+|di\s+)?|ricordi\s+/gi, " ").trim();
      let selected: string[] = [];
      const formatBullet = (f: string): string => {
      const sec = factToSecondPerson(f);
      if (sec) return cap(sec);
      return cap(f.trim().replace(/[.;]+$/, ""));
    };
    if (specificTopicOnly.length >= 4 && !/di\s+me$/i.test(userText.trim())) {
        selected = selectRelevantFacts(specificTopicOnly, facts, 4);
      }
      if (selected.length) {
        const bullets = selected.map((f) => `• ${formatBullet(f)}`).join("\n");
        return finish(`Sì, me lo ricordo! Proprio per questo tema custodisco ${selected.length === 1 ? "questo ricordo" : "questi ricordi"}:\n${bullets}`, "testatina", "ricordi su di te");
      }
      if (!facts.length && owner) {
        return finish(`So che ti chiami ${owner}, e nel gioco sto imparando a conoscerti! Non ho ancora annotato altre cose su di te nelle mie memorie: raccontami qualcosa di tuo che ti sta a cuore e te lo ricorderò davvero la prossima volta!`, "fusa", "ricordi su di te");
      }
      // Nessun tema specifico: mostra una selezione variata dei ricordi veri presenti (non solo l'ultimo!)
      const generalPool = facts.length <= 5
        ? [...facts]
        : Array.from(new Set([
            ...facts.slice(0, 2),
            ...facts.slice(Math.floor(facts.length / 2) - 1, Math.floor(facts.length / 2) + 1),
            ...facts.slice(-2),
          ])).slice(0, 5);
      const bullets = generalPool.map((f) => `• ${formatBullet(f)}`).join("\n");
      return finish(
        `Mi piace tenere da parte le cose che mi racconti! Questo è quello che ho custodito per te${owner ? `, ${owner}` : ""}:\n${bullets}`,
        "fusa",
        "ricordi su di te",
      );
    }

    /* --- 4) Riassunto testi incollati e versione ultra-corta --- */
    const askedShorter = /^(?:piu\s+corto|più\s+corto|piu\s+breve|in\s+una\s+sola\s+frase|riassumilo\s+di\s+piu|fanne\s+una\s+frase\s+sola|riassumilo\s+ancora\s+di\s+piu)[.!?]*$/i.test(userText.trim()) || /\b(in\s+una\s+sola\s+frase|piu\s+corto\s+ancora|ancora\s+piu\s+corto)\b/.test(norm);
    const summaryTrigger = /\b(riassumi|riassumimi|riassumermi|riassumilo|riassumila|riassumile|riassumili|riassumere|fai\s+(?:mi\s+)?un\s+riassunto|fammi\s+un\s+riassunto|fatemi\s+un\s+riassunto|preparami\s+un\s+riassunto|prepara\s+un\s+riassunto|sintetizza|sintetizzami|sunto\s+(?:del|di)|punti\s+principali\s+(?:del\s+testo|di)|dammi\s+i\s+punti\s+chiave|fare\s+un\s+riassunto|farmi\s+un\s+riassunto|un\s+riassunto\s+per|un\s+riassunto\s+di)\b/i.test(userText) ||
      (userText.length > 850 && /\b(puoi\s+fare|puoi\s+preparare|tieni\s+qui|leggi\s+questo|ecco\s+il\s+testo)/i.test(userText));

    // Se incolla un testo lungo (>= 380 caratteri, almeno 4 frasi) chiedendo sintesi o anche senza domanda esplicita, facciamo già un buon riassunto!
    const longPastedText = userText.length >= 380 && (userText.match(/[.!?]\s+/g)?.length || 0) >= 3 && !asksMemories;
    const wasPromptedForText = /incollami\s+pure|incolla\s+il\s+testo|testo\s+che\s+vuoi\s+sintetizzare/i.test(lastPetNorm);

    if (askedShorter && (lastSummarizedText || prevUserTexts.some((t) => t.length >= 130))) {
      const src = lastSummarizedText || [...prevUserTexts].reverse().find((t) => t.length >= 130)!;
      const s = summarizeItalianText(src, true);
      if (s) {
        lastSummarizedText = src;
        return finish(`In una sola frase, stringendolo al massimo: ${s.oneSentence}`, "nessuna", "riassunto sintetico");
      }
      return finish(`Mi piacerebbe stringerlo ancora ma questo testo è un po' troppo corto per farne una frase unica con senso! Incollamelo qui di nuovo se vuoi che cerchi l'essenza assoluta in una riga.`, "miagolio", "riassunto sintetico");
    }
    if (askedShorter) {
      return finish(`Per renderlo una frase sola mi serve prima il testo: incollalo pure qui sotto e te lo sintetizzo subito in una riga essenziale!`, "miagolio", "riassunto sintetico");
    }

    if (summaryTrigger || (longPastedText && (summaryTrigger || userText.length >= 420 || wasPromptedForText))) {
      let target = extractSummaryTarget(userText);
      // Se il target non contiene abbastanza testo perché l'utente ha scritto solo «riassumi questo» o «sì, riassumimi»,
      // cerchiamo il testo nel messaggio precedente dell'umano!
      if (target.length < 180) {
        const fromPrev = [...prevUserTexts].reverse().find((t) => t.length >= 135);
        if (fromPrev) target = extractSummaryTarget(fromPrev);
      }
      if (target.length < 140) {
        return finish(
          `Volentieri! Incollami pure qui nella chat il testo che vuoi sintetizzare (anche lungo: un pezzo di articolo, una dispensa, una lettera o una pagina di appunti) e ti ricavo in 2–5 punti le idee che contano davvero, con le parole semplici. Se vuoi proprio una riga sola dimmi anche «in una sola frase»!`,
          "miagolio",
          "aiuto con i testi",
        );
      }
      const s = summarizeItalianText(target);
      if (s) {
        lastSummarizedText = target;
        const bullets = s.points.map((p) => `• ${p}`).join("\n");
        const intro = pickFresh(
          [
            `Ecco i punti principali del testo:`,
            `In sintesi, le idee più importanti sono queste:`,
            `Fatto, ho tenuto le parti più importanti:`,
          ],
          input,
          "summary-intro",
        );
        return finish(`${intro}\n${bullets}`, "nessuna", "riassunto testo incollato");
      }
    }

    /* --- 5) Saluti, ringraziamenti, calcoli esatti e orologio --- */
    const asksPetMood = /^(?:(?:ciao|salve|hey|ehi)(?:\s+\p{L}+){0,2}[!,.?\s]+)?(?:come\s+stai(?:\s+oggi)?|come\s+va(?:\s+oggi|\s+la\s+tua\s+giornata)?|come\s+ti\s+senti|stai\s+bene)[.!?\s]*$/iu.test(userText.trim());
    if (asksPetMood) {
      const m = pet.masc;
      const rawMood = normalizeIt(input.mood || "");
      const adjMap: Record<string, [string, string]> = {
        felice: ["felice", "felice"], contento: ["contento", "contenta"], contenta: ["contento", "contenta"],
        curioso: ["curioso", "curiosa"], curiosa: ["curioso", "curiosa"], arrabbiato: ["un po' nervosetto", "un po' nervosetta"],
        arrabbiata: ["un po' nervosetto", "un po' nervosetta"], stanco: ["un po' stanco", "un po' stanca"], stanca: ["un po' stanco", "un po' stanca"],
        assonnato: ["assonnato", "assonnata"], assonnata: ["assonnato", "assonnata"], triste: ["giù di morale", "giù di morale"],
        spaventato: ["spaventato", "spaventata"], spaventata: ["spaventato", "spaventata"], annoiato: ["un po' annoiato", "un po' annoiata"],
        annoiata: ["un po' annoiato", "un po' annoiata"], sereno: ["sereno e tranquillo", "serena e tranquilla"],
      };
      const foundAdj = adjMap[rawMood]?.[m ? 0 : 1];
      const feeling = foundAdj ? `Io mi sento ${foundAdj}` : `Io sto bene e sono contentissim${m ? "o" : "a"}`;
      const tummy = input.satiety !== undefined
        ? (input.satiety < 35 ? "ho una pancina che chiede qualcosa di buono" : input.satiety > 72 ? "ho la pancia bella piena" : "ho solo un pochino di appetito")
        : "";
      const batt = input.energy !== undefined
        ? (input.energy < 32 ? `sono un pochino ${m ? "assonnato" : "assonnata"}` : input.energy > 72 ? "ho le zampine cariche di voglia di giocare" : `sto ${m ? "comodo" : "comoda"} qui sul tappeto`)
        : "";
      const bits = [tummy, batt].filter(Boolean);
      const bodyLine = bits.length ? `, ${bits.join(" e ")}` : `, con gli occhi luminosi per la compagnia`;
      const back = owner ? `Ma quanto mi fa piacere che me l'hai chiesto, ${owner}! E tu, come va oggi?` : `Ma quanto mi fa piacere che me l'hai chiesto! E tu, come stai oggi?`;
      return finish(`${feeling}${bodyLine}. ${back}`, "fusa", "come sta il peluche");
    }

    const isPureGreeting = /^(?:ciao|ciao\s+(?:nina|buddy|cookie)|buongiorno|buongiorno\s+([a-zA-Z]{2,15})?|buonasera|salve|hey|hey\s+là|ehi|hola|tornato|sono\s+tornat[oa]|ci\s+sei\?|ci\s+sei)[\s!?]*$/i.test(userText.trim());
    if (isPureGreeting) {
      const m = pet.masc;
      const hr = new Date().getHours();
      const dayGreet = hr >= 5 && hr < 12 ? "Buongiorno" : hr >= 12 && hr < 18 ? "Buon pomeriggio" : hr >= 18 && hr < 23 ? "Buonasera" : "Ciao nella notte";
      const sound = pet.kind === "buddy" ? "Bau!" : pet.kind === "cookie" ? "Squittio!" : "Miao!";
      const introGreet = pickFresh(
        [
          owner ? `Ciao ${owner}, che gioia sentirti!` : `Ciao! Che piacere vederti qui!`,
          owner ? `Ehi, ${owner}! Ero proprio qui sul tappeto e speravo di vederti.` : "Ciao! Ti ho tenuto un posticino sul tappeto.",
          `${sound} ${owner ? `${owner}, ` : ""}che bello ritrovarsi!`,
          `${dayGreet}${owner ? `, ${owner}` : ""}! Di che cosa parliamo?`,
        ],
        input,
        "hello",
      );
      const tail = owner
        ? `Mi basta starti vicino per stare bene: ti va di raccontarmi com'è andata o preferisci un gioco insieme?`
        : `Sono content${m ? "o" : "a"} di starti compagnia: possiamo chiacchierare, fare due coccole o raccontarti una piccola storia!`;
      return finish(`${introGreet} ${tail}`, "testatina", "saluti");
    }

    const thanks = /^(?:grazie(?:\s+mille|\s+infinite|\s+assai)?|ti\s+ringrazio|grazie\s+carin[oa]|grazie\s+di\s+tutto|sei\s+un\s+tesoro|sei\s+fantastic[oa]|sei\s+brav[oa]|grande\s+sei\s+il\s+migliore)[.!?\s]*$/i.test(userText.trim());
    if (thanks) {
      const m = pet.masc;
      const thankReplies = pet.kind === "buddy"
        ? [
            "Bau, fai scodinzolare tutto quanto me dalla contentezza! Far felice te rende più bella anche la mia giornata.",
            `Bau, grazie a te per tutte le carezze che mi dai, ${owner || "tesoro"}! Sono proprio contento di starti vicino.`,
          ]
        : pet.kind === "cookie"
          ? [
              `Squittio, grazie a te, ${owner || "tesoro"}… mi hai fatto muovere le orecchie dalla contentezza! Sei gentile con me e me ne accorgo sempre.`,
              `Sono il coniglietto più contento del mondo quando mi dici così, ${owner || "tesoro"}! Mi piace un sacco star qui con te.`,
            ]
          : [
              `Fusa piccoline e una testatina per te, ${owner || "tesoro"}! Farmi compagnia è già il regalo più bello.`,
              `Grazie a te, ${owner || "tesoro"}. Stare insieme è la parte più bella della giornata anche per me.`,
            ];
      return finish(pickFresh(thankReplies, input, "thanks"), pet.kind === "cookie" ? "fusa" : "impastamento", "grazie e affetto");
    }

    const mathAns = formatMathAnswer(userText);
    if (mathAns) {
      return finish(mathAns.reply, "nessuna", "conto matematico");
    }

    const clockAns = answerClockOrDate(userText);
    if (clockAns) {
      return finish(clockAns, "miagolio", "orologio e calendario");
    }

    /* --- 6) Risposte BREVI alla domanda/proposta del pet ("sì", "no", "lavoro", "non so") --- */
    const isShortMsg = wordsCount <= 6 && userText.length <= 48;
    const lastPetAsked = /\?/.test(lastPetText) || /\b(vuoi\s+che|ti\s+va\s+di|posso\s+(?:aiutarti|proporti)|proviamo\s+a|ti\s+aiuto\s+a|ti\s+faccio\s+vedere)\b/i.test(lastPetText);

    if (isShortMsg && lastPetAsked) {
      const cleanShort = norm.replace(/[!.?\s]+$/g, "").trim();

      // Sì / Assensi vari
      const isYes = /^(?:si|sì|sisi|si\s+si|sì\s+sì|ok|okay|va\s+bene|bene|va\s+bene\s+dai|volentiere|volentieri|certo|certo\s+che\s+sì|certo\s+che\s+si|daccordo|d\s+accordo|esatto|giusto|perfetto|voglio|lo\s+voglio|sì\s+grazie|sì\s+dai|sì\s+può\s+darsi|perché\s+no|perche\s+no|può\s+essere|magari|dai|sì\s+proprio|assolutamente\s+sì)$/i.test(cleanShort) ||
        /^(?:yes|ok|okok|okissimo|volentiere)$/i.test(cleanShort);
      // No / Rifiuti gentili
      const isNo = /^(?:no|no\s+grazie|nope|nah|no\s+non\s+ora|no\s+non\s+adesso|non\s+ora|non\s+adesso|lascia\s+stare|lascia\s+perdere|meglio\s+di\s+no|assolutamente\s+no|non\s+proprio|no\s+non\s+proprio|non\s+ne\s+ho\s+voglia)$/i.test(cleanShort);
      const isUnsure = /^(?:non\s+so|non\s+lo\s+so|boh|bho|booh|forse|mah|non\s+so\s+benissimo|non\s+ne\s+sono\s+sicuro|non\s+ne\s+sono\s+sicura|può\s+darsi|mha)$/i.test(cleanShort);

      // Contesto del discorso = testo della domanda del pet + eventuale messaggio utente significativo prima di quella domanda
      const userContextBeforeQuestion = prevUserTexts
        .slice(-2)
        .filter((t) => normalizeIt(t).split(/\s+/).length >= 2)
        .join(" ");
      const ctxText = `${userContextBeforeQuestion} ${lastPetText}`.trim();

      // Specifico: domanda del pet riguardava lavoro/studio ("lavori o studi?", "cosa studi?", ecc.)
      const petAsksLifeWorkStudy = /\b(lavori\s+o\s+studi|studi\s+o\s+lavori|che\s+lavoro\s+fai|cosa\s+fai\s+nella\s+vita|cosa\s+studiate|cosa\s+studi\??|che\s+lavoro\s+svolgi|fai\s+l['’]universit[aà])/i.test(lastPetText);
      if (petAsksLifeWorkStudy && /^(?:lavoro|al\s+lavoro|io\s+lavoro|lavorare|lavoro\s+fuori|lavoro\s+in\s+ufficio|lavoro\s+in\s+azienda)$/.test(cleanShort)) {
        return finish(
          `Ah, lavoro quindi, grazie che me lo dici! Ha senso che a fine giornata il cervello chieda tregua invece di mettersi subito sotto a un altro compito. Quello che aiuta molto più dei propositi straordinari è avere una piccola routine per staccare davvero dall'orario di lavoro: almeno dieci minuti fuori o a camminare un po', poi qualcosa di tuo che non ti riporta subito al tavolo di lavoro. Ti capita di non riuscire a staccare bene il pensiero anche quando esci, oppure ti senti già a posto così?`,
          "miagolio",
          "vita e lavoro",
        );
      }
      if (petAsksLifeWorkStudy && /^(?:studio|studio\s+ancora|all['’]universit[aà]|studio\s+a\s+casa|universit[aà]|scuola|vado\s+a\s+scuola|sto\s+studiando|studio\s+e\s+basta)$/.test(cleanShort)) {
        return finish(
          `Quindi studio, capito! Scegliere di concentrarsi su una materia richiede energia mentale e a volte le giornate sembrano non bastare mai. Vuoi che ti aiuti a costruire un metodo per studiare meglio senza logorarti (tipo sessioni brevi, recupero attivo e pause che ricaricano davvero)? Se mi dici anche che materia ti pesa di più partiamo da quella!`,
          "salto",
          "studio",
        );
      }

      // Sì ad una proposta di aiuto/organizzazione del pet -> esegue subito!
      const petProposedPlan = /\b(piano|programma|organizz|passi|tabella\s+di\s+studio|lista\s+di\s+passi|pianific)\b/i.test(lastPetText) && /\b(vuoi|ti\s+va|posso|proviamo|faccio|farti|ti\s+faccio)\b/i.test(lastPetText);
      if (isYes && petProposedPlan) {
        const sourceForPlan = `${userContextBeforeQuestion} ${lastPetText}`;
        const t = buildPlanTemplate(sourceForPlan);
        activePlan = {
          title: t.title,
          contextLine: `Perfetto, facciamo sul serio allora — con calma e un passo per volta! ${t.contextLine}`,
          steps: t.steps,
          details: t.details,
          nextIndex: 1,
          goalKey: t.goalKey,
          doneCelebrated: false,
          createdAt: Date.now(),
        };
        return finish(formatPlanFullReply(activePlan, input), "salto", `piano: ${activePlan.title}`.slice(0, 50));
      }

      // Sì a una proposta generale di parlarne o fare un passo ("ti va di parlarne?")
      if (isYes) {
        const kb = findKnowledgeAnswer(`${lastPetText} ${userContextBeforeQuestion}`, userText, persona);
        if (kb && kb.reply.length < 900) {
          lastKnowledgeId = kb.id;
          return finish(`Felice che tu abbia detto sì! Partiamo proprio da questo:\n\n${kb.reply}`, kb.action, kb.topic);
        }
        return finish(
          pickFresh(
            [
              `Bene, allora andiamo avanti! Dimmi pure solo qual è la cosa che più ti gira per la testa adesso, anche con una frase semplice: io ti aiuto a metterla in ordine o in pochi passi facili.`,
              `Ottimo! Raccontami pure a che punto sei o cosa vorresti ottenere prima fra tutte, così la affrontiamo insieme senza correre!`,
            ],
            input,
            "yes-followup",
          ),
          "testatina",
          computeTopic(ctxText),
        );
      }

      // NO -> rispetto pieno della scelta, nessuna insistenza!
      if (isNo) {
        if (activePlan && lastPetNorm.includes("passo")) activePlan = null; // si mette in pausa senza fare la vittima
        return finish(
          pickFresh(
            [
              `Va benissimo, nessun problema: non ti chiedo di farlo per forza! Preferisco che tu sia a tuo agio. Possiamo parlare d'altro, fare qualcosa di leggero (per esempio un piccolo gioco o un indovinello) o stare solo in compagnia per un po' — dimmi tu che umore hai!`,
              `Ricevuto, non insisto per niente! Le giornate non sono tutte uguali e va benissimo avere bisogno di altro. Se ti va ci scambiamo due chiacchiere leggere o possiamo fare qualcosa di completamente diverso, scegli tu!`,
            ],
            input,
            "no-accept",
          ),
          "testatina",
          "ascolto delle preferenze",
        );
      }

      // Non so / Boh -> abbassa la pressione e propone un punto semplice di inizio
      if (isUnsure) {
        const kb = findKnowledgeAnswer(ctxText, userText, persona);
        const hint = kb ? kb.reply.slice(0, 260) : "";
        if (kb && hint.length > 60) {
          lastKnowledgeId = kb.id;
          return finish(
            `Non devi mica avere già le idee chiarissime adesso — capita! Ti aiuto io a inquadrare il primo punto semplice sul tema di cui stavamo parlando:\n${kb.reply.slice(0, 450)}\nSe vuoi possiamo partire solo da questa prima idea piccola e vedere come va!`,
            "fusa",
            kb.topic,
          );
        }
        return finish(
          `Non c'è niente di strano se non lo sai subito: non devi dare la risposta giusta a comando! Facciamo più facile io la domanda: pensando a questa cosa che stavamo discutendo, ti pesa più il DOVER INIZIARE (non sai da dove partire) oppure il trovare il TEMPO libero in mezzo a tutto? Anche solo «iniziare» o «tempo» mi basta per indicarti un passo giusto!`,
          "miagolio",
          "aiuto gentile",
        );
      }

      // Risposta di valore breve (es. "lavoro", "storia", "poco tempo", "albergo", "musica") a una domanda del pet:
      // non gestirla col "non so cosa rispondere", ma usala come tema sul quale rispondere informativamente o fare piani!
      if (cleanShort.length >= 3) {
        const combinedQuery = `${cleanShort} ${lastPetText}`;
        // Materia di studio specifica dopo che abbiamo chiesto quale materia!
        if (/materia|materie|che\s+cosa\s+studi|cosa\s+studi|esame/.test(lastPetNorm) && cleanShort.split(/\s+/).length <= 3) {
          const subjFound = detectStudySubject(cleanShort);
          const sName = subjFound || cleanShort.replace(/[.!?]/g, "");
          const t = buildPlanTemplate(`piano di studio per esame di ${sName}`);
          activePlan = { ...t, nextIndex: 1, goalKey: t.goalKey, doneCelebrated: false, createdAt: Date.now() };
          return finish(`Ah, ${sName}! Ottima materia da affrontare col metodo giusto invece di andare a tentoni. Ti ho preparato un piano mirato per ${sName} in 5 passi:\n\n${formatPlanFullReply(t, input)}`, "salto", `studio: ${sName}`.slice(0, 50));
        }
        // Altri valori brevi: prova la conoscenza sul tema nominato
        const kbDirect = findKnowledgeAnswer(combinedQuery, cleanShort, persona);
        if (kbDirect) {
          lastKnowledgeId = kbDirect.id;
          return finish(`Capito, riguarda proprio ${cleanShort.toLowerCase().replace(/[.!?]+$/, "")}! ${kbDirect.reply}`, kbDirect.action, kbDirect.topic);
        }
      }
    }

    /* --- 7) Richiesta di approfondimento ("dimmi di più", "non ho capito") --- */
    if (wantsMore && lastKnowledgeId) {
      const entry = getEntryById(lastKnowledgeId);
      if (entry) {
        const built = entry.build(persona);
        if (built.more) {
          return finish(built.more, "nessuna", entry.topic);
        }
      }
    }
    if (wantsMore && !lastKnowledgeId) {
      const kb = findKnowledgeAnswer(`${lastPetText} ${userText}`, lastPetText || userText, persona);
      if (kb) {
        lastKnowledgeId = kb.id;
        return finish(kb.more || kb.reply, kb.action, kb.topic);
      }
    }

    /* --- 8) Ricordi pertinenti al tema dell'argomento per arricchire la risposta informativa --- */
    // (Calcolati una volta sola e appesi SOLO quando non sono già stati nominati nell'ultima battuta!)
    const enrichWithRelevantMemory = (reply: string, queryText: string): string => {
      if (!facts.length) return reply;
      const mems = selectRelevantFacts(queryText, facts, 3);
      if (!mems.length) return reply;
      const lastPetStems = new Set(keywordStems(lastPetText));
      for (const m of mems) {
        const mStems = keywordStems(m);
        const overlap = mStems.filter((s) => lastPetStems.has(s)).length;
        if (overlap >= Math.max(1, mStems.length - 1)) continue;
        const second = factToSecondPerson(m);
        if (second) {
          const bridge = pickFresh(
            [
              `E mi ricollego a qualcosa che mi avevi detto: ${second}.`,
              `Tra le cose che mi hai raccontato c'è anche questa: ${second}.`,
            ],
            input,
            "memory-inline",
          );
          return `${reply}

${bridge}`;
        }
      }
      return reply;
    };


    /* --- 8B) Raccomandazioni mirate per genere (titoli veri!) e collegate a gusti ricordati --- */
    const normForGenre = norm;
    const likesHorrorFact = facts.find((f) => /horror|paura|thriller/i.test(f));
    const wantsFilms = hasWords(normForGenre, ["film", "guardare", "vedere stasera", "vedo stasera", "cinema", "pellicola", "cosa guardo", "cosa vedo", "che guardo", "che vedo", "serata davanti"]) || /\btv\b/.test(normForGenre) || hasWords(normForGenre, ["televisione"]);
    const wantsBooks = hasWords(normForGenre, ["libro", "libri", "leggere", "lettura", "romanzo"]);
    const genreHorror = hasWords(normForGenre, ["horror", "paura", "spaventos", "pauroso"]);
    const genreComedy = hasWords(normForGenre, ["comico", "comici", "commedia", "ridere", "divertent", "legger", "umoristico", "risate"]);
    const genreSciFi = hasWords(normForGenre, ["fantascienza", "sci fi", "fantastico", "avventura spaziale"]);
    const genreRomance = hasWords(normForGenre, ["romantico", "romantici", "amore", "sentimentale", "drammatico"]);
    const genreMystery = hasWords(normForGenre, ["giallo", "gialli", "thriller", "mistero", "investigazione", "noir"]);

    if ((wantsFilms || /mi\s+consigli\s+un\s+film|cosa\s+guard/i.test(userText)) && (genreHorror || genreComedy || genreSciFi || genreRomance || genreMystery)) {
      if (genreHorror) {
        return finish(
          pickFresh(
            [
              `Per chi ama i brividi della sera — e ricordandoti anche che ti piace il cinema horror quando è nei miei ricordi! — ti consiglio questi 5 veri capolavori o classici con toni diversi:`,
              `Ecco una selezione di film horror veri, scelti per diversi tipi di paura (così scegli tu quanto sudare freddo stasera!):`,
            ],
            input,
            "film-horror",
          ) + `\n• «Il silenzio degli innocenti» (1991, con Jodie Foster e Anthony Hopkins) — thriller psicologico fortissimo, più che sangue ti stringe la gola con la tensione.\n• «Shining» (1980, di Stanley Kubrick) — il capolavoro d'atmosfera con Jack Nicholson in un grande hotel innevato.\n• «Alien» (1979, di Ridley Scott) — fantascienza e claustrofobia nello spazio: suspense perfetta dall'inizio alla fine.\n• «The Conjuring - L'evocazione» (2013, di James Wan) — classico horror di case infestate ben costruito, ottimo per un salto di paura classico.\n• «Scream» (1996, di Wes Craven) — gioca in modo intelligente con le regole dei film horror: fa paura e a momenti ride delle proprie stesse regole!\n\nChe tipo di paura preferisci: quella psicologica che ti resta in testa, oppure i classici mostri e jumpscare?`,
          "miagolio",
          "film horror consigliati",
        );
      }
      if (genreComedy) {
        return finish(`Vuoi ridere davvero e staccare la spina? Ecco 5 commedie vere che funzionano ancora benissimo:\n• «Una poltrona per due» (1983, con Eddie Murphy e Dan Aykroyd) — esilarante e intelligente, che sia Natale o estate funziona sempre!\n• «Non ci resta che piangere» (1984, Benigni e Troisi) — commedia italiana straordinaria che sorprende anche con tenerezza.\n• «Big» (1988, con Tom Hanks, in Italia uscì anche come «Grande») — il racconto allegro e poetico di un ragazzino che si sveglia adulto dal corpo!\n• «Zootropolis» (2016) — non farti ingannare che è animazione Disney: è brillante, velocissimo e divertente anche per chi ha 40 anni!\n• «Sister Act» (1992, con Whoopi Goldberg) — ritmo musicale, gag leggere e un finale che fa stare tutti col sorriso!\nSecondo me «Una poltrona per due» se vuoi risate italiane tradotte benissimo o «Non ci resta che piangere» se vuoi qualcosa di nostro che ti resta dentro. Sei più da risate cristalline o da commedia ironica?`, "miagolio", "film comici consigliati");
      }
      if (genreSciFi) {
        return finish(`Per una bella immersione in futuri lontani o idee grandissime ti consiglio questi 5 film di fantascienza veri:\n• «Interstellar» (2014, di Christopher Nolan) — emozionante, visivo e pensoso su amore e tempo.\n• «Arrival» (2016, di Denis Villeneuve) — primo contatto alieno raccontato con intelligenza e poesia.\n• «Blade Runner» (1982, di Ridley Scott) — atmosfera neon e pioggia e domande profonde sull'essere umani.\n• «Matrix» (1999) — azione stilosissima e filosofia sulla realtà, non invecchia mai.\n• «Moon» (2009, con Sam Rockwell) — più raccolto e intimo, ambientato tutto su una base lunare.\n\nVuoi qualcosa di più tranquillo e riflessivo o che ti tenga incollato ai bordi della poltrona?`, "salto", "film di fantascienza consigliati");
      }
      if (genreRomance) {
        return finish(`Ti va un film romantico con un bel sentimento vero? Ecco 5 titoli che emozionano davvero:\n• «Notting Hill» (1999, Hugh Grant e Julia Roberts) — brillante, dolce e con scene simpaticissime.\n• «Prima dell'alba» (1995, Ethan Hawke e Julie Delpy) — due giovani si incontrano su un treno e passano una notte intera a Vienna tra parole e passeggiate.\n• «Il postino» (1994, con Massimo Troisi) — poetico, delicato e pieno di poesia e tenerezza.\n• «Titanic» (1997, con Leonardo DiCaprio e Kate Winslet) — il grande romantico per eccellenza da vedere almeno una volta nella vita!\n• «La La Land» (2016) — musica jazz, colori di Los Angeles e una storia d'amore inseguita insieme ai propri sogni.\nVuoi qualcosa di più leggero e sorridente o di più poetico che ti faccia anche pensare?`, "fusa", "film romantici consigliati");
      }
      if (genreMystery) {
        return finish(`Per un bel giallo da seguire ipotesi dopo ipotesi ti consiglio questi 5 titoli pieni di suspence:\n• «Sette» (1995, di David Fincher, con Brad Pitt e Morgan Freeman) — investigazione noir dura e magnetica.\n• «Il nome della rosa» (1986, tratto dal romanzo di Umberto Eco) — un mistero dentro un'abbazia medievale tra simboli e segreti.\n• «Knives Out - Cena con delitto» (2019) — giallo classico moderno e ironico, perfetto da indovinare insieme agli amici!\n• «Memento» (2000, di Christopher Nolan) — raccontato all'indietro così senti sulla tua pelle cosa prova il protagonista che non ricorda!\n• «Profondo rosso» (1975, di Dario Argento) — uno dei gialli italiani più celebri e stilosi che ci siano!\nPreferisci un giallo ironico da risolvere insieme o un thriller più teso e cupo?`, "miagolio", "film gialli e thriller");
      }
    }

    // Se NON l'umano non ha specificato un genere, MA il ricordo più pertinente indica che ama un genere cinematografico e vuole un consiglio per stasera:
    if ((wantsFilms || /cosa\s+guard/i.test(userText)) && !genreHorror && !genreComedy && !genreSciFi && !genreRomance && !genreMystery) {
      const relFacts = selectRelevantFacts(userText, facts, 3);
      const allCineFacts = facts.filter((f) => /ama .*?(film|cinema|horror|gialli|thriller|cartoni|fantascienza|comiche|romantici)|cinema (?:horror|di animazione|d'autore|d autore)|film (?:horror|gialli)/i.test(f));
      const relCine = selectRelevantFacts(userText, allCineFacts, 3);
      const chosenFact = relCine[0] || allCineFacts[0];
      if (chosenFact) {
        const nf = normalizeIt(chosenFact);
        if (nf.includes("horror")) {
          return finish(`Ti ricordavo che ami il cinema horror — proprio stasera che cerchi qualcosa da guardare secondo me va alla grande un film del tuo genere! Ti consiglio due opzioni precise per non iniziare sbagliato:\n• Se vuoi tensione psicologica e brivido intelligente: «Il silenzio degli innocenti» (1991) o «Shining» (1980).\n• Se invece vuoi un horror più fisico e adrenalinico che ti fa saltare sulla poltrona: «Alien» (1979) o «The Conjuring» (2013).\nSecondo me scegli in base alla compagnia: da solo al buio vale tantissimo «Alien», con amici per commentare insieme «The Conjuring»! Quale delle due atmosfere ti ispira di più?`, "miagolio", "film horror consigliati");
        }
        if (nf.includes("giall") || nf.includes("thriller") || nf.includes("mistero")) {
          return finish(`Se ricordo bene ti piacciono i gialli e i thriller — e stasera non devi cercare a caso sui palinsesti infiniti! Partirei da uno di questi tre veri capolavori:\n• Per un giallo moderno ironico da vedere anche in compagnia: «Knives Out - Cena con delitto» (2019) — tutti nella villa pensano a chi sia il colpevole e a ogni svolta cambi idea!\n• Per un thriller psicologico che non molla mai: «Il silenzio degli innocenti» (1991).\n• Per un classico letterario ambientato in un'abbazia: «Il nome della rosa» (1986).\nChe mood preferisci per stasera: un mistero da risolvere ridendo un po' o più teso e cupo?`, "miagolio", "film gialli consigliati");
        }
      }
    }

    /* --- 9) Conoscenza informativa su argomenti comuni --- */
    const kb = findKnowledgeAnswer(userText, userText, persona);
    if (kb) {
      lastKnowledgeId = kb.id;
      const withMem = enrichWithRelevantMemory(kb.reply, userText);
      return finish(withMem, kb.action, kb.topic);
    }

    // Se la domanda non era diretta ma è una risposta breve di contesto già vista senza domanda del pet con "?", prova a riallacciare il tema al contesto utente precedente
    if (isShortMsg && lastPetText && prevUserTexts.length) {
      /* solo parole sue: cercando anche nelle nostre risposte (una storia, per esempio) uscivano argomenti a caso */
      const contextText = prevUserTexts.slice(-2).join(" ");
      const kbCtx = findKnowledgeAnswer(contextText, userText, persona);
      if (kbCtx && kbCtx.reply.length < 1300) {
        lastKnowledgeId = kbCtx.id;
        return finish(kbCtx.reply, kbCtx.action, kbCtx.topic);
      }
    }

    /* --- 10) Risposte personali, sfoghi ed emozioni quotidiane non specialistiche --- */
    if (/buonanotte|vado\s+a\s+dormire|vado\s+a\s+letto|andiamo\s+a\s+dormire|mi\s+stendo/.test(norm)) {
      const msg = pickFresh(
        [
          `Dolce notte, ${saluto}! Chiudi gli occhi piano e lascia fuori dalla porta della camera quello che oggi ti è pesato. Ci sono io qui, vicino a te, quando torni!`,
          `Sogni tranquilli, ${saluto}. Metti via un po' i pensieri che pesano per domani e riposa bene: domani è un altro giorno per fare le cose al tuo ritmo.`,
        ],
        input,
        "goodnight",
      );
      return finish(msg, "stiracchiamento", "buonanotte e riposo");
    }

    if (/stanco|stanca|fiacco|spossato|spossata|esausto|esausta|svuotato|non\s+ho\s+energie|mollo\s+tutto/.test(norm)) {
      const msg = pickFresh(
        [
          `Quando le pile sono a mezzo servizio la cosa più gentile è rallentare un po'. Oggi va benissimo anche fare meno cose del solito: una pausa vera, una cosa piccola per te e poi tutto il resto aspetta. Come sta andando la tua giornata fino a qui?`,
          `Suona proprio come il momento in cui il corpo ti sta chiedendo un po' di respiro, non altre prestazioni. Possiamo fare una cosa semplice insieme adesso: niente decisioni gigantesche e nessun giudizio su quello che non hai ancora finito. Bevi qualche sorso d'acqua e dimmi se ti va parlare di cosa ti ha stancato oggi (che sfogarsi toglie metà del peso) o se preferisci che ti proponga un modo rapido per riposare davvero in mezz'ora!`,
        ],
        input,
        "tired",
      );
      return finish(msg, "stiracchiamento", "stanchezza e bisogno di pausa");
    }

    if (/ho\s+bisogno\s+d[ai]|mi\s+aiuti\s+(?:a\s+)?|aiutami\s+(?:con|a\s+)?/.test(norm) && userText.length < 160) {
      const relevant = selectRelevantFacts(userText, facts, 2);
      let recapNote = "";
      if (relevant.length) {
        const sec = factToSecondPerson(relevant[0]!);
        if (sec) recapNote = ` Mi ricordo che mi avevi detto che ${sec}, quindi ne teniamo conto!`;
      }
      const msg = pickFresh(
        [
          `Ci sono eccome! Ho le orecchie pronte ad ascoltarti.${recapNote} Mi dici in due o tre frasi cos'è che non funziona come vorresti? Se è qualcosa di pratico (organizzare tempo o studio, sistemare un problema al computer, capire una ricetta, scrivere un'email, imparare qualcosa di nuovo) ti preparo subito una soluzione o un piano concreto passo passo!`,
          `Sono qui con te e non ti mollo! Dimmi pure cos'è che ti serve adesso: anche se non lo hai ancora troppo chiaro non importa, comincia a raccontarmi di cosa si tratta e lo mettiamo a fuoco insieme.${recapNote}`,
        ],
        input,
        "help-ask",
      );
      return finish(msg, "testatina", computeTopic(userText));
    }

    /* --- 11) Fallback empatico intelligente sul tema espresso (niente banali risposte scatola vuota!) --- */
    // Recupera le parole di contenuto più significative del messaggio dell'umano
    const stems = keywordStems(userText).filter((s) => !TOPIC_STOP.has(s));
    const originalKeywords = userText
      .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s']/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS_IT.has(normalizeIt(w)) && !STOPWORDS_IT.has(normalizeIt(w).slice(0, -1)))
      .slice(0, 3);
    const themeLabel = originalKeywords.length
      ? originalKeywords.map((w) => w.toLowerCase()).join(", ")
      : stems.slice(0, 3).join(", ") || "questo";

    // Domande di definizione esplicite non presenti nella base di conoscenza: sii onesto ma utile con quanto sai, mai inventare!
    if (/\b(cosa\s+(?:e|è)\s+|che\s+cos[a']|significa\s+|cosa\s+significa)\b/i.test(userText) && userText.length < 110) {
      return finish(
        `Che domanda curiosa, «${userText.replace(/[?!.]+$/, "")}»! Sulla definizione esatta di questa parola non ho una scheda precisa nella mia libreria piccola e preferisco non inventarti una risposta a caso. Però mi piace tantissimo la tua curiosità, ${owner || "tesoro"}: se mi racconti dove l'hai sentita o che cosa speravi di capire, posso ragionarci sopra insieme a te con parole semplici!`,
        "miagolio",
        computeTopic(userText),
      );
    }

    void themeLabel;
    const genericFallbacks = [
      `Ti sto ascoltando davvero, ${owner || "tesoro"}: mi piace stare qui a parlare con te. Raccontami un po' di più con parole tue, come ti verrebbe naturale — io non ho fretta e ti ascolto volentieri!`,
      `Oh, che storia interessante da scoprire insieme! Non ho capito ogni dettaglio al primo colpo, ${owner || "tesoro"}: mi aiuti dicendomi che cosa pensi tu, o che cosa ti fa sentire parlarne?`,
      `Sono qui con le orecchie dritte per te, ${owner || "tesoro"}. Puoi raccontarmi com'è andata oggi, chiedermi una storia della stanza («raccontami una storia») o fare un indovinello: scegli tu!`,
    ];
    const mems2 = selectRelevantFacts(`${userText} ${lastPetText}`, facts, 1);
    let replyOut = pickFresh(genericFallbacks, input, "generic-fallback");
    if (mems2.length && !lastPetText.includes(mems2[0]!.slice(0, 20))) {
      const ms2 = factToSecondPerson(mems2[0]!);
    if (ms2) replyOut += `\n\nE non ho dimenticato che mi hai raccontato che ${ms2}!`
    }
    void stems;
    return finish(replyOut, "miagolio", computeTopic(userText));
  }

  return { respond, clearSession };
}

function cleanFactShort(fact: string): string {
  return fact.replace(/^Ha chiesto di ricordare che\s+/i, "").replace(/\.$/, "");
}
