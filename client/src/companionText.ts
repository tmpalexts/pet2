// Testi e piccoli aiutanti di tono per il legame affettivo fra persona e personaggio.
// Modulo puro (niente React, niente rete): facile da controllare e riusare.
// Regola d'oro: gli aggettivi di genere si concordano SEMPRE col personaggio (Nina femmina,
// Buddy e Cookie maschi), MAI per nome con chi sta giocando (non conosciamo il genere
// della persona e non dobbiamo indovinarlo).

import { isSuggestive } from "../../shared/plainWords";

export type CompanionKind = "nina" | "buddy" | "cookie";

export interface CompanionPersonaInfo {
  speciesLabel: string;
  cardTag: string;
  welcomeBlurb: string;
  wakeBubble: string;
  starterPrompts: (petName: string) => string[];
}

export const COMPANION_PERSONAS: Record<CompanionKind, CompanionPersonaInfo> = {
  nina: {
    speciesLabel: "La gattina di peluche",
    cardTag: "Dolce e coccolona",
    welcomeBlurb:
      "Ama le fusa, le testatine lente e stare raggomitolata vicino a te. Ricorda le tue carezze e il tuo nome.",
    wakeBubble: "Ciao {nome}! Sono felice che ci siamo incontrati.",
    starterPrompts: (petName: string) => [
      "Come stai oggi?",
      `${petName}, raccontami una storia`,
      "Facciamo un indovinello!",
      "Ti voglio bene",
    ],
  },
  buddy: {
    speciesLabel: "Il cagnolino fedele",
    cardTag: "Festoso e leale",
    welcomeBlurb:
      "Ti accoglie con la coda che non smette di scodinzolare. Ama giocare con te e proteggerti con le sue zampette.",
    wakeBubble: "Bau! Che gioia vederti, {nome}! Ho lasciato un posticino bello morbido vicino a me.",
    starterPrompts: (petName: string) => [
      "Come stai oggi?",
      `${petName}, raccontami una storia`,
      "Facciamo un indovinello!",
      "Ti voglio bene",
    ],
  },
  cookie: {
    speciesLabel: "Il coniglietto dolce",
    cardTag: "Timido ma affettuoso",
    welcomeBlurb:
      "All'inizio è un po' timido, poi non si stacca più: ama saltellare, sgranocchiare carotine e farti le testatine.",
    wakeBubble: "Squittio! {nome}, che felicità rivederti! Ho una testatina morbida tutta per te.",
    starterPrompts: (petName: string) => [
      "Come stai oggi?",
      `${petName}, raccontami una storia`,
      "Facciamo un indovinello!",
      "Ti voglio bene",
    ],
  },
};



function cleanFact(fact: string): string {
  return fact.replace(/\s+/g, " ").trim().replace(/[.]+$/g, "");
}

function clipPhrase(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

/**
 * Trasforma una nota di memoria salvata in terza persona ("ama la pizza", "sta studiando storia")
 * in una frase naturale letta dalla persona ("Ami la pizza", "Stai studiando storia").
 */
export function prettyFactLabel(fact: string): string {
  const f = cleanFact(fact);
  if (!f) return "";
  let m: RegExpMatchArray | null;
  if ((m = f.match(/^ha chiesto di ricordare che (.+)$/i))) return `Mi hai detto: «${m[1]}»`;
  if (/^l['’]umano si chiama /i.test(f)) return `Ti chiami ${f.replace(/^l['’]umano si chiama\s+/i, "")}`;
  if ((m = f.match(/^ama (.+)$/i))) return `Ami ${m[1]}`;
  if ((m = f.match(/^non ama (.+)$/i))) return `Non ami ${m[1]}`;
  if ((m = f.match(/^non gli piace:?\s*(.+)$/i))) return `Non ti piace ${m[1]}`;
  if ((m = f.match(/^gli piace (.+)$/i))) return `Ti piace ${m[1]}`;
  if ((m = f.match(/^lavora (.+)$/i))) return `Lavori ${m[1]}`;
  if ((m = f.match(/^sta studiando (.+)$/i))) return `Stai studiando ${m[1]}`;
  if ((m = f.match(/^ha allergia (.+)$/i))) return `Hai allergia ${m[1]}`;
  if ((m = f.match(/^ha ((?:un|una|due)\b.+)$/i))) return `Hai ${m[1]}`;
  return f.charAt(0).toUpperCase() + f.slice(1);
}

/**
 * Battuta spontanea completa (con {nome}) per ricordare un fatto vero senza sembrare un registro contabile.
 * Ritorna null per i fatti da non ripetere a voce alta (es. ripetere "ti chiami…").
 */
export function recallBubbleLine(fact: string): string | null {
  const f = cleanFact(fact);
  if (!f || /^l['’]umano si chiama /i.test(f) || isSuggestive(f)) return null;
  let m: RegExpMatchArray | null;
  if ((m = f.match(/^ha allergia (.+)$/i))) {
    return `Occhio agli alimenti che non ti fanno bene: hai allergia ${clipPhrase(m[1]!, 20)}, {nome}!`;
  }
  if ((m = f.match(/^ama (.+)$/i))) {
    return `Ami ${clipPhrase(m[1]!, 26)}: me lo ricordo sempre, {nome}!`;
  }
  if ((m = f.match(/^non ama (.+)$/i))) {
    return `Non ti piace proprio ${clipPhrase(m[1]!, 22)}, vero? Lo ricordo, {nome}!`;
  }
  if ((m = f.match(/^lavora (.+)$/i))) {
    return `Lavori ${clipPhrase(m[1]!, 24)}: lo ricordo, {nome}!`;
  }
  if ((m = f.match(/^sta studiando (.+)$/i))) {
    return `Stai studiando ${clipPhrase(m[1]!, 22)}: coraggio, {nome}!`;
  }
  if ((m = f.match(/^ha ((?:un|una|due)\b.+)$/i))) {
    return `Hai ${clipPhrase(m[1]!, 26)}: che bello, {nome}!`;
  }
  if ((m = f.match(/^ha chiesto di ricordare che (.+)$/i))) {
    return `Custodisco ancora quella cosa che mi hai chiesto, {nome}.`;
  }
  return `Custodisco ancora le cose che mi racconti, {nome}.`;
}

/**
 * Battuta di saluto all'arrivo in scena: NON blocca mai i pulsanti, usa il fumetto in scena e rispetta
 * la regola "niente pannelli o banner di avvio grandi per chi ha già un nome".
 * Non attribuisce mai genere al nome della persona.
 */
export function arrivalGreetingLine(args: {
  kind: CompanionKind;
  petName: string;
  hoursAway: number;
  dayTogether: number;
}): { text: string; hearts: number } | null {
  const { kind, hoursAway, dayTogether } = args;
  const specialDays = new Set([1, 7, 14, 30, 50, 100, 200, 365]);
  if (dayTogether > 1 && specialDays.has(dayTogether)) {
    const warm = kind === "nina"
      ? `Oggi sono ${dayTogether} giorni insieme, {nome}! Ogni giorno con te mi scalda il cuore.`
      : kind === "buddy"
        ? `Bau! ${dayTogether} giorni insieme, {nome}! Il mio posto preferito è ancora vicino a te!`
        : `Squittio! ${dayTogether} giorni insieme, {nome}! Guarda come siamo cresciuti in affetto!`;
    return { text: warm, hearts: 10 };
  }
  if (hoursAway >= 3) {
    const reunion = kind === "nina"
      ? "Che gioia rivederti, {nome}! Le mie fusa ti stavano proprio aspettando."
      : kind === "buddy"
        ? "Bau! {nome}, che felicità vederti! Scodinzolo di gioia!"
        : "Squittio! {nome}, che bello rivederti! Testatina di benvenuto!";
    return { text: reunion, hearts: 10 };
  }
  if (hoursAway >= 0.5) {
    return { text: COMPANION_PERSONAS[kind].wakeBubble, hearts: 6 };
  }
  return null;
}

export const FIRST_MEET_SALUTI: Record<CompanionKind, string[]> = {
  nina: [
    "Che bello chiamarti {nome}! Mi piace tantissimo. Da oggi siamo una squadra, {nome}!",
    "{nome}… che nome bello! Mi accuccio accanto a te: comincia la nostra amicizia.",
  ],
  buddy: [
    "Bau! {nome}! Che nome stupendo: scodinzolo con tutta la coda! Siamo una squadra, {nome}!",
    "Bau bau, {nome}! È ufficiale: comincia la nostra amicizia, fatta di giochi e coccole!",
  ],
  cookie: [
    "Squittio! {nome}… ho fatto un salto di gioia! Comincia la nostra amicizia, {nome}!",
    "Che bel nome, {nome}! Mi sento già tanto legato a te: saltelliamo insieme?",
  ],
};
