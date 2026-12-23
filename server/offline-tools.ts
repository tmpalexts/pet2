// Strumenti deterministici del motore offline (v16):
// - tokenizzazione italiana e stem leggeri per pertinenza semantica dei ricordi
// - calcolatrice esatta senza eval (virgola italiana, %, sconti, ^, radici, parentesi)
// - riassunto estrattivo dei testi incollati (frasi chiave non ridondanti, ordine logico)
// - orologio e date vere nel fuso orario italiano
// Nessun dato personale viene salvato qui in file: i ricordi arrivano da brain.facts nel DB.

export const STOPWORDS_IT = new Set([
  "il", "lo", "la", "i", "gli", "le", "un", "uno", "una", "di", "del", "dello", "della", "dei", "degli", "delle",
  "a", "al", "allo", "alla", "ai", "agli", "alle", "da", "dal", "dallo", "dalla", "dai", "dagli", "dalle",
  "in", "nel", "nello", "nella", "nei", "negli", "nelle", "con", "col", "colla", "su", "sul", "sullo", "sulla",
  "sui", "sugli", "sulle", "per", "fra", "tra", "e", "ed", "che", "chi", "cui", "non", "ma", "se", "come", "cosa",
  "cos", "anche", "ancora", "piu", "più", "meno", "molto", "poco", "tanto", "troppo", "po", "mi", "ti", "si", "ci",
  "vi", "ne", "me", "te", "noi", "voi", "loro", "mio", "mia", "miei", "mie", "tuo", "tua", "tuoi", "tue", "suo",
  "sua", "suoi", "sue", "nostro", "nostra", "questo", "questa", "questi", "queste", "quello", "quella", "quei",
  "quelle", "qui", "qua", "li", "la", "lo", "sono", "sei", "siamo", "siete", "essere", "stato", "stata", "era",
  "ero", "eravamo", "ho", "hai", "ha", "abbiamo", "avete", "hanno", "avere", "avuto", "avuta", "sto", "stai",
  "sta", "stiamo", "stanno", "stare", "fare", "faccio", "fai", "fa", "fanno", "fatto", "puoi", "puo", "può",
  "posso", "possiamo", "potete", "possono", "potere", "devo", "devi", "deve", "dobbiamo", "dovete", "devono",
  "volere", "voglio", "vuoi", "vuole", "vogliono", "vorrei", "volevo", "allora", "quindi", "perche", "perché",
  "quando", "dove", "quanto", "quanti", "quante", "quale", "quali", "ogni", "tutto", "tutta", "tutti", "tutte",
  "niente", "nulla", "alcuni", "alcune", "qualcosa", "qualcuno", "qualcuna", "proprio", "sempre", "mai", "gia",
  "già", "adesso", "ora", "oggi", "ieri", "domani", "solo", "sola", "anche", "pure", "beh", "eh", "ah", "oh",
  "dai", "prego", "grazie", "ciao", "salve", "buongiorno", "buonasera", "piacere", "dunque", "insomma", "cioe",
  "cioè", "ovvero", "ossia", "mentre", "invece", "dopo", "prima", "sotto", "sopra", "senza", "contro", "verso",
  "fino", "attraverso", "tramite", "riguardo", "riguarda", "dire", "detto", "dice", "dimmi", "spiegami",
]);

export function normalizeIt(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, " ")
    .replace(/[^a-z0-9\s+\-*/^%(),.?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stemIt(word: string): string {
  let w = normalizeIt(word).replace(/\s+/g, "");
  if (w.length <= 4) return w;
  w = w
    .replace(/(zione|zioni|sione|sioni|mente|imento|imenti|amento|amenti|mente)$/, "")
    .replace(/(andosi|endosi|arsi|ersi|irsi|are|ere|ire|ato|ata|ati|ate|uto|uta|iti|ite|ando|endo|ano|ono)$/g, "")
    .replace(/(ita|ità|ica|ico|iche|ichi|ie|io|ii|ia)$/g, (m) => (w.length - m.length >= 4 ? "" : m));
  if (w.length > 4 && /[ei]$/.test(w)) w = w.slice(0, -1);
  else if (w.length > 3 && /[oa]$/.test(w)) w = w.slice(0, -1);
  return w.length >= 3 ? w : normalizeIt(word).slice(0, Math.max(3, normalizeIt(word).length - 1));
}

export function keywordStems(text: string): string[] {
  const norm = normalizeIt(text);
  const words = norm.match(/[a-z]{3,}/g) || [];
  const out: string[] = [];
  for (const w of words) {
    if (STOPWORDS_IT.has(w) || STOPWORDS_IT.has(w.replace(/[aei]$/, ""))) continue;
    const st = stemIt(w);
    if (st.length >= 3 && !out.includes(st)) out.push(st);
  }
  return out;
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** Trasforma i nostri memoryNotes in terza persona in frasi rivolte all'umano (2ª persona), senza errori di coniugazione. */
export function factToSecondPerson(fact: string): string | null {
  const f = fact.trim().replace(/\.$/, "");
  const rules: [RegExp, string][] = [
    [/^Ha chiesto di ricordare che (.+)$/i, "$1"],
    [/^gli piace (.+)$/i, "ti piace $1"],
    [/^Non gli piace: (.+)$/i, "non ti piace $1"],
    [/^non gli piace (.+)$/i, "non ti piace $1"],
    [/^ama (.+)$/i, "ami $1"],
    [/^non ama (.+)$/i, "non ti piace $1"],
    [/^lavora come (.+)$/i, "lavori come $1"],
    [/^lavora in (.+)$/i, "lavori in $1"],
    [/^lavora da (.+)$/i, "lavori da $1"],
    [/^sta studiando (.+)$/i, "stai studiando $1"],
    [/^ha un /i, f.replace(/^ha /i, "hai ")],
    [/^ha una /i, f.replace(/^ha /i, "hai ")],
    [/^ha due /i, f.replace(/^ha /i, "hai ")],
    [/^ha allergia (.+)$/i, "hai allergia $1"],
    [/^ha chiesto di ricordare che /i, f],
  ];
  for (const [re, rep] of rules) {
    if (re.test(f)) return f.replace(re, rep);
  }
  return null;
}

export function formatFactsForUser(facts: string[]): string[] {
  return facts.map((f) => {
    const second = factToSecondPerson(f);
    if (second) return second;
    return capitalize(f.trim().replace(/[.;]+$/, ""));
  });
}

/**
 * Seleziona fino a `max` ricordi pertinenti all'argomento (in ordine di pertinenza),
 * non semplicemente l'ultimo salvato. Bonus piccolo ai più recenti solo come spareggio.
 */
export function selectRelevantFacts(queryText: string, facts: string[], max = 3): string[] {
  const cleanFacts = facts.map((f) => f.trim()).filter((f) => f.length >= 4);
  if (!cleanFacts.length) return [];
  const qStems = new Set(keywordStems(queryText));
  if (!qStems.size) return [];

  const factStems = cleanFacts.map((f) => new Set(keywordStems(f)));
  // IDF semplificato sui ricordi: premia le parole che non compaiono in tutti i fatti
  const idf = new Map<string, number>();
  for (const st of qStems) {
    let df = 0;
    for (const s of factStems) if (s.has(st)) df++;
    idf.set(st, Math.log((cleanFacts.length + 1) / (df + 1)) + 1);
  }

  const scored = cleanFacts.map((f, idx) => {
    const s = factStems[idx]!;
    let score = 0;
    for (const st of qStems) {
      if (s.has(st)) score += idf.get(st) ?? 1;
      else {
        // compatibilità fra radici parzialmente diverse (es. "lavor" vs "lavora" già unite da stem)
        for (const fs of s) {
          if (st.length >= 5 && fs.length >= 5 && (st.startsWith(fs) || fs.startsWith(st))) {
            score += 0.45 * (idf.get(st) ?? 1);
          }
        }
      }
    }
    if (score > 0) score += (idx / cleanFacts.length) * 0.15; // spareggio: leggermente più recente
    return { f, score, idx };
  });

  return scored
    .filter((x) => x.score >= 0.8)
    .sort((a, b) => b.score - a.score || b.idx - a.idx)
    .slice(0, max)
    .map((x) => x.f);
}

/* ============================================================================
   CALCOLI ESATTI
   ========================================================================== */

export type MathResult =
  | { kind: "ok"; value: number; exact: boolean; detail?: string }
  | { kind: "divzero" }
  | null;

function formatNumberIt(n: number): string {
  if (!Number.isFinite(n)) return "infinito";
  const rounded = Math.round(n * 1_000_000_000) / 1_000_000_000;
  const abs = Math.abs(rounded);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-6)) {
    return rounded.toExponential(4).replace(".", ",");
  }
  return String(rounded).replace(".", ",");
}

function hasPureMathShape(text: string): boolean {
  // Deve esserci almeno un numero e non deve esserci una sequenza di parole discorsive sconosciute
  if (!/\d/.test(text)) return false;
  const stripped = text.replace(/\d+(?:\.\d+)?/g, " ").replace(/[\d\s+\-*/^%().,]/g, "");
  return stripped.length === 0;
}

export function tryMath(raw: string): MathResult {
  let t = raw.toLowerCase().trim();
  t = t.replace(/(?<=\d),(?=\d)/g, ".");

  // 1) Radice quadrata semplice
  const rm = t.match(/radice\s+(?:quadrata\s+)?di\s+(\d+(?:\.\d+)?)/);
  if (rm?.[1]) {
    const v = Number(rm[1]);
    const root = Math.sqrt(v);
    const exact = Number.isInteger(root);
    const val = exact ? root : Math.round(root * 1000) / 1000;
    return { kind: "ok", value: val, exact, detail: exact ? "È un quadrato perfetto" : "Approssimando alle millesime" };
  }

  // 2) Sconto: "sconto del 30% su 120 euro" / "capo da 80 euro scontato del 20%"
  const sc1 = t.match(/sconto\s+del\s+(\d+(?:\.\d+)?)\s*%\s*(?:su|di|sul)\s*(\d+(?:\.\d+)?)/);
  const sc2 = t.match(/(\d+(?:\.\d+)?)\s*(?:euro|€)?\s+scontat[oa]\s+del\s+(\d+(?:\.\d+)?)\s*%/);
  const sp = sc1 ? [sc1[1], sc1[2]] : sc2 ? [sc2[2], sc2[1]] : null;
  if (sp && sp[0] && sp[1]) {
    const pct = Number(sp[0]);
    const price = Number(sp[1]);
    if (Number.isFinite(pct) && Number.isFinite(price)) {
      const saving = (price * pct) / 100;
      const finalPrice = price - saving;
      return {
        kind: "ok",
        value: finalPrice,
        exact: true,
        detail: `Risparmi ${formatNumberIt(saving)} e paghi ${formatNumberIt(finalPrice)} invece di ${formatNumberIt(price)}!`,
      };
    }
  }

  // Pulizia del testo verso un'espressione pura
  t = t
    .replace(/quanto\s+(?:fa|è|e|viene|costa|risulta)\s*/gi, " ")
    .replace(/calcola\s*/gi, " ")
    .replace(/risultato\s+(?:di|della\s+moltiplicazione)\s*/gi, " ")
    .replace(/\beuro\b|\b€\b/g, " ")
    .replace(/(\d)\s*x\s*(?=\d)/g, "$1 * ")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/(\d)\s+(?:per|volte)\s+(?=\d|\()/g, "$1 * ")
    .replace(/(\))\s+(?:per|volte)\s+(?=\d|\()/g, "$1 * ")
    .replace(/(?<=[\d)])\s+piu\s+(?=[\d(])/g, " + ")
    .replace(/(?<=[\d)])\s+più\s+(?=[\d(])/g, " + ")
    .replace(/(?<=[\d)])\s+meno\s+(?=[\d(])/g, " - ")
    .replace(/(?<=[\d)])\s+diviso\s+(?=[\d(])/g, " / ")
    .replace(/\s+di\s+(?=\d|\()/g, " ")
    .replace(/\s*(elevato\s+alla\s+|alla\s+potenza\s+)/g, "^")
    .replace(/[?=?!;:\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.$/, "");

  // Gesti di espressione con percentuale semplice "20% di 150" rimosso sopra "di": gestiamo qui "20% 150"
  const simplePct = t.match(/^(\d+(?:\.\d+)?)\s*%\s+(\d+(?:\.\d+)?)$/);
  if (simplePct?.[1] && simplePct[2]) {
    const p = Number(simplePct[1]);
    const base = Number(simplePct[2]);
    return {
      kind: "ok",
      value: (p * base) / 100,
      exact: true,
      detail: `Il ${formatNumberIt(p)}% di ${formatNumberIt(base)} si calcola così: ${formatNumberIt(base)} × ${formatNumberIt(p)} ÷ 100.`,
    };
  }

  if (!hasPureMathShape(t)) return null;
  if (t.length > 120) return null;
  if (!/\d/.test(t) || !/[+\-*/^%]/.test(t.slice(1))) {
    // anche singola operazione "8 : 2" non prevista per non confondere l'orario; OK numeri espliciti
    return null;
  }

  let pos = 0;
  let divZero = false;
  const skip = () => {
    while (pos < t.length && t[pos] === " ") pos++;
  };

  function parseFactor(): number | null {
    skip();
    if (t[pos] === "+") { pos++; return parseFactor(); }
    if (t[pos] === "-") { pos++; const v = parseFactor(); return v === null ? null : -v; }
    if (t[pos] === "(") {
      pos++;
      const v = parseExpr();
      skip();
      if (t[pos] !== ")") return null;
      pos++;
      return v;
    }
    const m = t.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!m?.[0]) return null;
    pos += m[0].length;
    return Number(m[0]);
  }

  function parsePostfix(): number | null {
    let v = parseFactor();
    if (v === null) return null;
    for (;;) {
      skip();
      if (t[pos] === "%") {
        pos++;
        v = v / 100;
      } else break;
    }
    return v;
  }

  function parsePower(): number | null {
    const base = parsePostfix();
    if (base === null) return null;
    skip();
    if (t[pos] === "^") {
      pos++;
      const exp = parsePower();
      if (exp === null) return null;
      const r = Math.pow(base, exp);
      return Number.isFinite(r) ? r : null;
    }
    return base;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;
    for (;;) {
      skip();
      const ch = t[pos];
      if (ch !== "*" && ch !== "/") break;
      pos++;
      const right = parsePower();
      if (right === null) return null;
      if (ch === "/" && Math.abs(right) < 1e-15) {
        divZero = true;
        return 0;
      }
      left = ch === "*" ? left * right : left / right;
    }
    return left;
  }

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    for (;;) {
      skip();
      const ch = t[pos];
      if (ch !== "+" && ch !== "-") break;
      pos++;
      skip();
      const pctMatch = t.slice(pos).match(/^(\d+(?:\.\d+)?)\s*%(?!\s*[*/^])/);
      if (pctMatch?.[1]) {
        pos += pctMatch[0].length;
        const pctVal = Number(pctMatch[1]) / 100;
        left = ch === "+" ? left + left * pctVal : left - left * pctVal;
        continue;
      }
      const right = parseTerm();
      if (right === null) return null;
      left = ch === "+" ? left + right : left - right;
    }
    return left;
  }

  const value = parseExpr();
  skip();
  if (divZero) return { kind: "divzero" };
  if (value === null || pos !== t.length || !Number.isFinite(value)) return null;
  const isIntegerResult = Math.abs(value - Math.round(value)) < 1e-9;
  const cleanVal = isIntegerResult ? Math.round(value) : Math.round(value * 1_000_000_000) / 1_000_000_000;
  return { kind: "ok", value: cleanVal, exact: isIntegerResult };
}

export function formatMathAnswer(raw: string): { reply: string; isDivZero: boolean } | null {
  const r = tryMath(raw);
  if (!r) return null;
  if (r.kind === "divzero") {
    return {
      isDivZero: true,
      reply: "Dividere per zero non si può: anche se provi con tutta la forza, non ha soluzione nella matematica! Se cambi il divisore (per esempio 1 o 2), faccio subito il conto esatto.",
    };
  }
  const numStr = formatNumberIt(r.value);
  if (r.detail) {
    if (r.detail.startsWith("Risparmi")) {
      return { isDivZero: false, reply: `Conto fatto! ${r.detail}` };
    }
    if (r.detail.includes("Approssimando")) {
      return { isDivZero: false, reply: `La radice quadrata vale circa ${numStr} (${r.detail})` };
    }
    if (r.detail.startsWith("È un quadrato")) {
      return { isDivZero: false, reply: `La radice quadrata è ${numStr}: è un quadrato perfetto!` };
    }
    return { isDivZero: false, reply: `${r.detail} Il risultato è ${numStr}!` };
  }
  return {
    isDivZero: false,
    reply: r.exact
      ? `Conto fatto con precisione! Il risultato esatto è ${numStr}.`
      : `Il risultato è circa ${numStr} (approssimato alle cifre decimali utili).`,
  };
}

/* ============================================================================
   RIASSUNTO ESTRATTIVO DEI TESTI INCOLLATI
   ========================================================================== */

function splitSentencesIt(text: string): string[] {
  const clean = text.replace(/\r/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  // Proteggi abbreviazioni comuni per non spezzare frasi a metà
  const placeholders: [string, string][] = [
    ["dott.", "DOTTpUNTO"], ["dottoressa", "DOTTorESSA"], ["prof.", "PROFpUNTO"],
    ["sig.", "SIGpUNTO"], ["es.", "ESESEMPLO"], ["ecc.", "ECCpUNTO"], ["dr.", "DRpUNTO"],
    ["ing.", "INGpUNTO"], ["avv.", "AVVpUNTO"], ["n.", "NpUNTO"], ["pag.", "PAGpUNTO"],
  ];
  let work = clean;
  for (const [a, b] of placeholders) {
    work = work.split(a).join(b);
  }
  work = work.replace(/(\d)\.(\d)/g, "$1pUNTODEC$2");

  const rough = work.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const restored = rough.map((s) =>
    s.replace(/DOTTpUNTO/g, "dott.")
      .replace(/DOTTorESSA/g, "dottoressa")
      .replace(/PROFpUNTO/g, "prof.")
      .replace(/SIGpUNTO/g, "sig.")
      .replace(/ESESEMPLO/g, "es.")
      .replace(/ECCpUNTO/g, "ecc.")
      .replace(/DRpUNTO/g, "dr.")
      .replace(/INGpUNTO/g, "ing.")
      .replace(/AVVpUNTO/g, "avv.")
      .replace(/NpUNTO/g, "n.")
      .replace(/PAGpUNTO/g, "pag.")
      .replace(/(\d+)pUNTODEC(\d+)/g, "$1.$2"),
  );

  // Spezza anche sui newline che non contenevano punto finale (elenchi incollati)
  const out: string[] = [];
  for (const s of restored) {
    const parts = s.split(/\n+/).map((p) => p.trim()).filter(Boolean);
    out.push(...parts);
  }
  return out;
}

function jaccardOfStems(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function ensureEnding(s: string): string {
  const t = s.trim();
  if (!t) return t;
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function softTrim(s: string, maxChars = 210): string {
  const clean = s.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  // Taglio SOLO su confini sintattici veri (virgola, punto e virgola, congiunzione) per non lasciare
  // spezzoni mozzi come "dopo tre." oppure "dedicato agli.".
  const window = clean.slice(0, Math.min(clean.length, maxChars + 12));
  const cuts: number[] = [];
  for (const m of window.matchAll(/[,;]\s+|\s+(?:e|ed|ma|che|perché|perche|quindi|mentre|quando|dove|anche se)\s+/g)) {
    if (m.index !== undefined && m.index >= maxChars * 0.48) cuts.push(m.index);
  }
  if (!cuts.length) return clean; // meglio una frase completa leggermente più lunga che una frase rotta!
  const cut = Math.max(...cuts);
  return clean.slice(0, cut).replace(/[,;\s]+$/, "").trim();
}

export interface SummaryResult {
  points: string[];
  oneSentence: string;
  sentenceCount: number;
  originalChars: number;
}

export function summarizeItalianText(rawText: string, forceOneSentence = false): SummaryResult | null {
  const cleanedSource = rawText
    .replace(/\r/g, "")
    .replace(/^[ \t]*[•*\-–—]\s+/gm, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
  if (cleanedSource.length < 140) return null;

  const sentencesAll = splitSentencesIt(cleanedSource);
  if (!sentencesAll.length) return null;
  const candidates = sentencesAll
    .map((s, index) => ({ text: s, index }))
    .filter((c) => keywordStems(c.text).length >= 3 || (candidatesNeeded(sentencesAll) && c.text.length >= 15));

  const pool = candidates.length >= 2 ? candidates : sentencesAll.map((s, index) => ({ text: s, index }));

  // TF sul corpus per pesare i concetti centrali (non articoli/preposizioni)
  const tf = new Map<string, number>();
  for (const s of pool) {
    for (const st of keywordStems(s.text)) tf.set(st, (tf.get(st) || 0) + 1);
  }

  const scored = pool.map((item, idxInPool) => {
    const stems = keywordStems(item.text);
    let score = 0;
    for (const st of stems) score += (tf.get(st) || 1);
    const nWords = Math.max(4, item.text.split(/\s+/).length);
    let val = score / Math.pow(nWords, 0.45);
    if (item.index === 0) val *= 1.55; // l'apertura introduce chi/che cosa è il tema principale
    else if (item.index <= 2) val *= 1.12;
    // Leggero bonus per frasi che nominano esplicitamente un nome proprio presente nell'apertura
    const openerCap = sentencesAll[0]!.match(/\b([A-Z][a-zà-öø-ÿ]{3,18})\b/);
    if (openerCap?.[1] && item.index !== 0 && item.text.includes(openerCap[1])) val *= 1.15;
    if (/\b(in conclusione|in sintesi|in breve|complessivamente|il risultato|l'obiettivo|l'importante|per questo motivo|percio|perciò)\b/i.test(item.text)) {
      val *= 1.2;
    }
    return { ...item, stems: new Set(stems), score: val, poolIdx: idxInPool };
  });

  scored.sort((a, b) => b.score - a.score);
  const totalChars = cleanedSource.length;
  const kMax = forceOneSentence
    ? 1
    : totalChars < 650
      ? Math.min(2, pool.length)
      : totalChars < 1800
        ? Math.min(3, pool.length)
        : totalChars < 3500
          ? Math.min(4, pool.length)
          : Math.min(5, pool.length);
  // Per testi brevi non serve tagliare via forbice il lessico: scegliamo frasi complete, ma in numero
  // tale da restare nettamente PIU' CORTI dell'originale (budget punti ~58% dei caratteri originali).
  const maxSentenceKeep = totalChars < 650 ? 240 : 210;
  const bulletsBudget = Math.max(120, Math.round(totalChars * (forceOneSentence ? 0.48 : 0.58)));

  const chosen: typeof scored = [];
  const openerCandidate = scored.find((c) => c.index === 0);
  if (!forceOneSentence && openerCandidate && openerCandidate.text.length >= 25 && kMax >= 2) {
    chosen.push(openerCandidate);
  }
  for (const cand of scored) {
    if (chosen.length >= kMax) break;
    const redundant = chosen.some((c) => jaccardOfStems(c.stems, cand.stems) > 0.58);
    if (!redundant) chosen.push(cand);
  }
  if (chosen.length < kMax) {
    for (const cand of scored) {
      if (chosen.length >= kMax) break;
      if (!chosen.includes(cand)) chosen.push(cand);
    }
  }
  chosen.sort((a, b) => a.index - b.index);

  // Se solo il punto più alto basta a contenere i concetti principali (alta densità di parole chiave del testo),
  // un punto solo è più pulito di due inutilmente lunghi; altrimenti ne mettiamo 2 se non sforano il budget.
  const points: string[] = [];
  for (const c of chosen) {
    const text = c.text.trim();
    const piece = ensureEnding(softTrim(text, Math.min(maxSentenceKeep, Math.max(115, Math.floor(bulletsBudget * 0.78)))));
    if (points.length === 0) {
      points.push(piece);
      continue;
    }
    const used = points.join(" ").length;
    if (points.length < kMax && used + piece.length <= bulletsBudget) points.push(piece);
  }
  return {
    points,
    oneSentence: ensureEnding(softTrim(
      (forceOneSentence
        ? (scored.find((c) => c.index === 0 && c.text.length >= 22)?.text || chosen[0]?.text || pool[0]!.text)
        : (chosen[0]?.text || pool[0]!.text)).trim(),
      220,
    )),
    sentenceCount: sentencesAll.length,
    originalChars: totalChars,
  };
}

function candidatesNeeded(arr: string[]): boolean {
  return arr.filter((s) => s.length >= 15).length >= 2;
}

/** Estrae il testo da riassumere via il comando ("riassumi: ...", "fammi un riassunto di ..."). */
const WRAPPER_WORDS = new Set([
  "ciao", "salve", "buongiorno", "buonasera", "hey", "ehi", "sento", "scusa", "scusami",
  "puoi", "potresti", "mi", "me", "lo", "la", "li", "le", "ne", "può", "puo", "potete", "potreste",
  "fai", "fammi", "fare", "prepara", "preparami", "fate", "fatemi", "dai", "dammi", "da",
  "un", "uno", "una", "il", "lo", "la", "i", "gli", "le", "del", "della", "dello", "di", "dei", "degli", "delle",
  "un", "bel", "bella", "bravo", "brava", "corto", "breve", "piccolo", "sintesi", "sintetico",
  "riassunto", "riassumi", "riassumimi", "riassumermi", "riassumilo", "riassumila", "sintetizza", "sintetizzami",
  "questo", "questa", "questi", "queste", "quel", "quella", "quello", "testo", "testi", "articolo", "brano",
  "paragrafo", "documento", "messaggio", "pezzo", "pagina", "paginetta", "componimento", "materiale", "dispensa",
  "appunti", "parole", "seguente", "segue", "che", "sotto", "qui", "qui", "sopra", "mio", "mia", "miei", "mie",
  "leggere", "leggi", "leggilo", "trovato", "incollato", "incollo", "invio", "mando", "ecco", "te", "ti",
  "per", "favore", "piacere", "cortesia", "grazie", "mille", "gentilmente", "perch", "perche", "perché", "ho",
  "necessita", "bisogno", "aiuto", "aiutami", "riassumere", "sintetizzare", "capire", "principale", "principali",
  "punti", "chiave", "tema", "idee", "solo", "essenza", "cos", "cosa", "c'è", "c'e", "siano", "sia", "sono",
  "di", "del", "dei", "il", "in", "poche", "righe", "riga", "frase", "parole",
]);

function isWrapperOnlyLine(line: string): boolean {
  const words = normalizeIt(line).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  return words.every((w) => WRAPPER_WORDS.has(w) || WRAPPER_WORDS.has(w.replace(/[aei]$/, "")));
}

export function extractSummaryTarget(userMessage: string): string {
  const text = userMessage.replace(/\r/g, "");
  const cmdRegex = /\b(riassumermi|riassumimi|riassumilo|riassumila|riassumi|riassumere|sintetizzami|sintetizza|sintetizzare|riassunto|sunto)\b|\bpunti\s+chiave\b/gi;
  let lastCmdStart = -1;
  let lastCmdEnd = -1;
  let m: RegExpExecArray | null;
  while ((m = cmdRegex.exec(text)) !== null) {
    lastCmdStart = m.index ?? 0;
    lastCmdEnd = (m.index ?? 0) + m[0].length;
  }
  const cleanLoose = (s: string): string => s
    .replace(/^[.,!?;:–—\s-]+/, "")
    .replace(/\s+(?:per\s+favore|per\s+piacere|grazie\s*(?:mille)?)\s*[?!.]?\s*$/i, "")
    .trim();

  // Caso A: l'utente ha scritto prima il testo (lungo) e poi in fondo «...riassumimi questo per favore»
  if (lastCmdStart > 200) {
    const before = text.slice(0, lastCmdStart).trim();
    // Togliamo dalla prima parte eventuali righe iniziali di solo saluto/comando
    const beforeLines = before.split("\n").filter((l) => l.trim().length > 0);
    while (beforeLines.length > 1 && isWrapperOnlyLine(beforeLines[0]!)) beforeLines.shift();
    const joinedBefore = cleanLoose(beforeLines.join("\n"));
    if (joinedBefore.length >= 150) return joinedBefore;
  }

  // Partiamo da dopo l'ultimo comando trovato (o tutto il messaggio se non c'era parola chiave specifica)
  let rest = lastCmdEnd >= 0 ? text.slice(lastCmdEnd) : text;

  // Se sulla prima riga residua c'è ancora un riferimento breve (es. "questo testo per favore?\n<TESTO VERO>") e la riga successiva è lunga:
  const firstNl = rest.indexOf("\n");
  if (firstNl !== -1) {
    const firstChunk = rest.slice(0, firstNl).trim();
    const afterFirstLine = rest.slice(firstNl + 1).trim();
    if (afterFirstLine.length >= 110 && (firstChunk.length < 110 || isWrapperOnlyLine(firstChunk))) {
      rest = afterFirstLine;
    }
  }

  // Togli riferimenti espliciti residui alla testa come "questo testo", "il seguente brano", "il mio articolo", ecc.
  // Se poco sotto c'è un ":" che precede il testo incollato vero (es. "articolo che ti incollo: ..."), tagliamo dopo quel ":"
  const firstColon = rest.slice(0, 95).match(/\s*:\s*/);
  if (firstColon && firstColon.index !== undefined) {
    const beforeColon = rest.slice(0, firstColon.index).trim();
    const afterColon = rest.slice(firstColon.index + firstColon[0].length).trim();
    if (afterColon.length >= 80 && !/^\d+$/.test(beforeColon) && beforeColon.length <= 65) {
      rest = afterColon;
    }
  }
  let prev = "";
  let cur = cleanLoose(rest);
  while (prev !== cur) {
    prev = cur;
    cur = cur
      .replace(/^(?:di\s+|del\s+|dello\s+|della\s+)?(?:quest[oa]\s+|il\s+|lo\s+|l['’]\s*)?(?:mio\s+|mia\s+)?(?:testo|articolo|brano|paragrafo|documento|messaggio|pezzo|pagina|materiale)\b\s*/i, "")
      .replace(/^(?:che\s+segue|seguente|qui\s+sotto|sotto|qui)\b\s*/i, "")
      .replace(/^(?:per\s+favore|per\s+piacere|grazie\s*(?:mille)?)\b\s*/i, "")
      .replace(/^[,:–—;\s-]+/, "")
      .trim();
  }

  // Se sulla prima riga restano parole SOLO dell'involucro della richiesta e dopo c'è un testo lungo, usa quello dopo
  const lines = cur.split("\n");
  if (lines.length > 1 && isWrapperOnlyLine(lines[0]!)) {
    const shifted = lines.slice(1).join("\n").trim();
    if (shifted.length >= 110) cur = shifted;
  }

  // Se non è passato il filtro della riga e il testo comincia con parole di richiesta prima di una "?" + newline, toglilo
  // Se comincia ancora con "che ti incollo" o simili con ":" usiamo la parte dopo i due punti quando è lunga
  const col2 = cur.slice(0, 60).match(/^[^\n]{0,55}:\s*/);
  if (col2 && cur.slice(col2[0].length).trim().length >= 80) {
    const before = col2[0].slice(0, col2[0].indexOf(":"));
    if (before.split(/\s+/).filter(Boolean).every((w) => WRAPPER_WORDS.has(normalizeIt(w)) || ["ti","mi","ci","vi","puoi","potresti","piacere"].includes(normalizeIt(w)))) {
      cur = cur.slice(col2[0].length).trim();
    }
  }
  cur = cur.replace(/^[^?\n]{0,90}\?\s*\n/, (whole) => {
    const firstPart = whole.slice(0, whole.indexOf("?"));
    return isWrapperOnlyLine(firstPart) ? "" : whole;
  });

  return cleanLoose(cur);
}

/* ============================================================================
   OROLOGIO E DATE VERI (Europe/Rome)
   ========================================================================== */

function romeNowParts(now: Date): { year: number; month: number; day: number; hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat("it-IT", {
      timeZone: "Europe/Rome",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(now);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
    return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour") % 24, minute: get("minute") };
  } catch {
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(), hour: now.getHours(), minute: now.getMinutes() };
  }
}

export function answerClockOrDate(message: string): string | null {
  const t = normalizeIt(message);
  const now = new Date();
  const rp = romeNowParts(now);

  const romeFormatter = (opts: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", ...opts }).format(now);
    } catch {
      return now.toLocaleDateString("it-IT");
    }
  };

  if (/\b(che ore sono|che ora e|che ora è|orario attuale|dammi l ora|dimmi l ora|mi dici l ora|l ora di adesso)\b/.test(t)) {
    const hh = String(rp.hour).padStart(2, "0");
    const mm = String(rp.minute).padStart(2, "0");
    return `Secondo l'orologio del tuo computer in questo momento sono le ${hh}:${mm}. ${rp.hour < 6 ? "Siamo in piena notte: non dimenticarti di riposare!" : rp.hour < 13 ? "È mattina, buona giornata!" : rp.hour < 18 ? "È pomeriggio!" : "È sera!"}`;
  }

  if (/\b(che giorno (e|è) oggi|che giorno siamo|data di oggi|che data (e|è)|oggi che giorno|mese siamo|che anno (e|è))\b/.test(t)) {
    const dStr = romeFormatter({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return `Oggi è ${dStr}. Controllato sull'orologio del computer!`;
  }

  const hAggiungi = t.match(/tra\s+(\d+)\s+giorni/);
  if (hAggiungi?.[1]) {
    const n = Number(hAggiungi[1]);
    const target = new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
    let formatted = "";
    try {
      formatted = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" }).format(target);
    } catch {
      formatted = target.toLocaleDateString("it-IT");
    }
    return `Tra ${n} giorni (sempre contando dal calendario di oggi) arriveremo a ${formatted}!`;
  }

  const holidays: { label: string; m: number; d: number }[] = [
    { label: "a Natale", m: 12, d: 25 },
    { label: "a Capodanno", m: 1, d: 1 },
    { label: "a Halloween", m: 10, d: 31 },
    { label: "a Ferragosto", m: 8, d: 15 },
  ];
  for (const h of holidays) {
    if (!t.includes(h.label.slice(2))) continue;
    if (!/quanto|mancano|manca|giorni|giorno/.test(t)) continue;
    // Base mezzanotte locale per differenza pura in giorni di calendario
    const todayUtc = Date.UTC(rp.year, rp.month - 1, rp.day);
    let targetYear = rp.year;
    if (h.m === 1 && rp.month === 12) targetYear = rp.year + 1;
    else if (!(h.m > rp.month || (h.m === rp.month && h.d >= rp.day))) targetYear = rp.year + 1;
    const targetUtc = Date.UTC(targetYear, h.m - 1, h.d);
    const diffDays = Math.round((targetUtc - todayUtc) / 86_400_000);
    return diffDays === 0
      ? `È oggi il giorno! ${capitalize(h.label.replace(/^a\s/, ""))} è proprio oggi: da festeggiare!`
      : `Contati sul calendario: mancano esattamente ${diffDays} giorni ${h.label}!`;
  }

  return null;
}
