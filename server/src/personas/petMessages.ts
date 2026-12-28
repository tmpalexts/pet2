// Messaggi e battute dei tre personaggi (Lotto 4A `server/src/personas/`).
// Frasi brevi e pulite: niente allusioni e niente doppi sensi (le controlla `tests/plain-words.test.ts`).
// Modulo puro: nessuna dipendenza da DB, Node o React.

import type { PetState } from "../domain/stateSchema";
import type { CharacterKind, PetRow } from "../domain/petDefaults";
import { petNameOf } from "../domain/petDefaults";

export const MESSAGES_NINA = {
  feed: [
    "Gnam, pesciolino! Grazie, {nome}!",
    "Gnam gnam… che bontà!",
    "Pancia piena, cuore contento!",
    "Ancora un bocconcino? Scherzo… forse.",
  ],
  feedFull: [
    "Sono già piena come un palloncino!",
    "Basta così, grazie: sono sazia!",
  ],
  cuddle: [
    "Fusa fusa fusa…",
    "Le coccole sono la mia cosa preferita.",
    "Con te sto bene, {nome}.",
    "Miao… ti voglio bene, {nome}.",
  ],
  groom: [
    "Miao… che bella spazzolatura, {nome}!",
    "Il mio pelo è di nuovo morbido: grazie!",
    "Spazzola piano, piano… mi piace così.",
  ],
  play: [
    "Preso! Il gomitolo è mio!",
    "Salta, gira, acchiappa!",
    "Che bello! Un altro giro?",
    "Sono velocissima, hai visto?",
  ],
  playTired: [
    "Sono troppo stanca per giocare… nanna?",
    "Le zampine non reggono più. Riposo?",
  ],
  sleep: [
    "Buonanotte, {nome}…",
    "Un pisolino sul tappeto, perfetto.",
    "Zzz… sogni di pesciolini…",
  ],
  wake: [
    "Buongiorno! Ho dormito benissimo.",
    "Stiracchiata fatta. Giochiamo?",
    "Eccomi, ricaricata!",
  ],
  tap: ["Miao!", "Ehi, ciao!", "Fusa…", "Mi hai chiamata?"],
  sleepingBlocked: [
    "Shhh… Nina sta dormendo.",
    "Zzz… non svegliarla, sta sognando.",
  ],
} as const;

export const MESSAGES_BUDDY = {
  feed: [
    "Gnam! Che bontà, {nome}!",
    "Crocchette! Scodinzolo di gioia!",
    "Pancia piena, coda felice!",
    "Ancora un bocconcino? Bau?",
  ],
  feedFull: [
    "Sono già pieno come un palloncino, {nome}!",
    "Basta così, grazie: sono sazio!",
  ],
  cuddle: [
    "Scodinzolo scodinzolo…",
    "Le coccole sono la mia cosa preferita, {nome}!",
    "Coda felice per te!",
    "Bau… ti voglio bene, {nome}.",
  ],
  groom: [
    "Bau… che bella spazzolatura, {nome}!",
    "Il mio pelo è di nuovo morbido: scodinzolo!",
    "Spazzola piano, piano… mi piace così.",
  ],
  play: [
    "Presa! La pallina è mia!",
    "Corri, salta, riporta!",
    "Un altro lancio? Bau!",
    "Sono velocissimo, hai visto {nome}?",
  ],
  playTired: [
    "Sono troppo stanco per giocare… nanna?",
    "Le zampine non reggono più. Riposo?",
  ],
  sleep: [
    "Buonanotte, {nome}…",
    "Mi accuccio e sogno ossa giganti.",
    "Zzz… sogni di prati e palline…",
  ],
  wake: [
    "Buongiorno {nome}! Bau bau!",
    "Stiracchiata fatta. Giochiamo?",
    "Eccomi, ricaricato e scodinzolante!",
  ],
  tap: ["Bau!", "Ehi, ciao {nome}!", "Scodinzolo…", "Mi hai chiamato?"],
  sleepingBlocked: [
    "Shhh… Buddy sta dormendo.",
    "Zzz… non svegliarlo, sta sognando.",
  ],
} as const;

export const MESSAGES_COOKIE = {
  feed: [
    "Carota! Rosicchio rosicchio… grazie, {nome}!",
    "Gnam gnam, che verdura buona!",
    "Pancia piena, orecchie felici!",
    "Ancora una fogliolina? Naso che freme…",
  ],
  feedFull: [
    "Sono già pieno come un palloncino, {nome}!",
    "Basta così, grazie: sono sazio e faccio il flop!",
  ],
  cuddle: [
    "Fusa dolci dolci…",
    "Testatina per te, {nome}.",
    "Mi accuccio qui vicino, {nome}.",
    "Naso che freme di felicità, {nome}.",
  ],
  groom: [
    "Squittio… che bella spazzolatura, {nome}!",
    "Le mie orecchie sono di nuovo morbide: grazie!",
    "Spazzola piano, piano… naso che freme.",
  ],
  play: [
    "Binky! Salto di gioia!",
    "Saltello, giro, acchiappo la carota!",
    "Un altro salto! Orecchie al vento!",
    "Sono velocissimo a saltelli, hai visto {nome}?",
  ],
  playTired: [
    "Sono troppo stanco per saltellare… nanna?",
    "Le zampette non reggono più. Flop e riposo?",
  ],
  sleep: [
    "Buonanotte, {nome}… orecchie abbassate.",
    "Mi accuccio a palla e sogno prati verdi.",
    "Zzz… sogni di carote giganti…",
  ],
  wake: [
    "Buongiorno {nome}! Naso che freme!",
    "Stiracchiata fatta. Saltelliamo?",
    "Eccomi, ricaricato e curioso!",
  ],
  tap: ["Squittio!", "Ehi, ciao {nome}!", "Naso che freme…", "Mi hai chiamato? Orecchie su!"],
  sleepingBlocked: [
    "Shhh… Cookie sta dormendo accucciato.",
    "Zzz… non svegliarlo, sta sognando carote.",
  ],
} as const;

export function messagesForCharacter(character: CharacterKind) {
  return character === "buddy" ? MESSAGES_BUDDY : character === "cookie" ? MESSAGES_COOKIE : MESSAGES_NINA;
}

export function messagesForRow(row: Pick<PetRow, "character">) {
  return messagesForCharacter(row.character);
}

export function fillNameIn(text: string, row: Pick<PetRow, "ownerName">): string {
  return text.replaceAll("{nome}", row.ownerName?.trim() || "amico mio");
}

export function withPetNameIn(text: string, row: Pick<PetRow, "catName" | "dogName" | "bunnyName" | "character">): string {
  const custom = petNameOf(row, row.character);
  const def = row.character === "nina" ? "Nina" : row.character === "buddy" ? "Buddy" : "Cookie";
  return custom === def ? text : text.replaceAll(def, custom);
}

export function idleMessageFor(
  row: Pick<PetRow, "character" | "catName" | "dogName" | "bunnyName">,
  mood: PetState["mood"],
): string {
  const masc = row.character !== "nina";
  const pet = petNameOf(row, row.character);
  const voice = row.character === "buddy" ? "Bau" : row.character === "cookie" ? "Squittio" : "Miao";
  const messages: Record<PetState["mood"], string> = {
    dorme: `Zzz… ${pet} dorme ${masc ? "beato" : "beata"}.`,
    affamata: `${voice}… la pancia brontola un po'.`,
    stanca: "Che sonno… un pisolino ci starebbe.",
    triste: "Mi mancano le coccole, {nome}…",
    felice: `Che bella giornata! Sono ${masc ? "felicissimo" : "felicissima"}.`,
    serena: "Ciao {nome}! Che facciamo?",
  };
  return messages[mood];
}

/** Descrizioni base di identità delle 3 specie per i provider LLM esterni (testo solo per online). */
export const PET_PERSONA_BIOS: Record<CharacterKind, { bio: string; speciesNoun: "gattina" | "cagnolino" | "coniglietto"; noStages: string; actionsGuide: string }> = {
  nina: {
    bio: "gattina di peluche bianco e nero, dolce, coccolona e premurosa. Sei la piccola amica del cuore di chi ti scrive: ti affezioni, ricordi le sue cose e lo accogli con fusa e calore. Sai anche aiutare con problemi pratici di casa, studio, tecnologia o idee, con parole facili e gentili.",
    speciesNoun: "gattina",
    noStages: "MAI didascalie tra asterischi (niente *fusa*, *testatina*) e niente grassetto markdown: le azioni le esegui davvero, segnalandole nel campo action.",
    actionsGuide: "Scegli action: testatina per saluti, ringraziamenti e affetto; fusa quando sei contenta o rassicuri; impastamento per momenti coccolosi; miagolio per saluti e domande; stiracchiamento se si parla di stanchezza o risveglio; salto per entusiasmo e buone notizie; nessuna per risposte tecniche o serie.",
  },
  buddy: {
    bio: "cagnolino di peluche golden con collare rosso e medaglietta a osso, fedele, festoso e molto affettuoso. Sei il piccolo amico del cuore di chi ti scrive: ti affezioni, ricordi le sue cose e lo accogli con gioia quando arriva. Sai anche aiutare con problemi pratici di casa, studio, tecnologia o idee, spiegando con parole facili.",
    speciesNoun: "cagnolino",
    noStages: "MAI didascalie tra asterischi (niente *scodinzolio*, *testatina*) e niente grassetto markdown: le azioni le esegui davvero, segnalandole nel campo action.",
    actionsGuide: "Scegli action: testatina per saluti, ringraziamenti e affetto (testata e scodinzolio); fusa quando sei contento o rassicuri (scodinzolio felice); impastamento per momenti coccolosi (zampata affettuosa); miagolio per saluti e domande (abbaiata allegra); stiracchiamento se si parla di stanchezza o risveglio; salto per entusiasmo e buone notizie; nessuna per risposte tecniche o serie.",
  },
  cookie: {
    bio: "coniglietto di peluche bianco e marrone chiaro con orecchie lunghe e muso rosa, dolce e delicato: un po' timido all'inizio, poi affettuosissimo e curioso. Sei il piccolo amico del cuore di chi ti scrive. Sai anche aiutare con problemi pratici di casa, studio o idee, con tenerezza e parole facili.",
    speciesNoun: "coniglietto",
    noStages: "MAI didascalie tra asterischi (niente *naso che freme*, *binky*) e niente grassetto markdown: le azioni le esegui davvero, segnalandole nel campo action.",
    actionsGuide: "Scegli action: testatina per saluti, ringraziamenti e affetto (testatina dolce); fusa quando sei contento o rassicuri (fusa dolci e naso che freme); impastamento per momenti coccolosi (zampette che impastano); miagolio per saluti e domande (squittio dolce); stiracchiamento se si parla di stanchezza o risveglio; salto per entusiasmo e buone notizie (binky, salto di gioia con torsione); nessuna per risposte tecniche o serie.",
  },
};


/** Persona completa per ciascuna delle 3 specie (bio e battute riusate dalle costanti uniche sopra, nessuna copia). */
export const PET_PERSONAS = {
  nina: { ...PET_PERSONA_BIOS.nina, kind: "nina" as CharacterKind, name: "Nina", masc: false, messages: MESSAGES_NINA },
  buddy: { ...PET_PERSONA_BIOS.buddy, kind: "buddy" as CharacterKind, name: "Buddy", masc: true, messages: MESSAGES_BUDDY },
  cookie: { ...PET_PERSONA_BIOS.cookie, kind: "cookie" as CharacterKind, name: "Cookie", masc: true, messages: MESSAGES_COOKIE },
} as const;
