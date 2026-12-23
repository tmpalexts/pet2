// Base di conoscenza locale curata per il motore offline (v16).
// Tutte le regex di `match` lavorano sul testo NORMALIZZATO (minuscolo, SENZA accenti,
// apostrofi sostituiti da spazi, quindi "cos'è" -> "cos e", "perché" -> "perche").
// Nessuna risposta contiene didascalie tra asterischi né note tecniche tipo "Space Muse".

import { normalizeIt } from "./offline-tools";

export type OfflineAction =
  | "testatina" | "fusa" | "impastamento" | "miagolio" | "stiracchiamento" | "salto" | "nessuna";

export interface PersonaTone {
  kind: "nina" | "buddy" | "cookie";
  petName: string;
  masc: boolean;
  species: "gattina" | "cagnolino" | "coniglietto";
}

export interface KnowledgeHit {
  id: string;
  topic: string;
  action: OfflineAction;
  reply: string;
  more?: string;
}

interface KnowledgeEntry {
  id: string;
  topic: string;
  action: OfflineAction;
  match: RegExp | ((norm: string) => number);
  build: (p: PersonaTone) => { reply: string; more?: string };
}

function sound(p: PersonaTone): { hi: string; thanks: string; encourage: string; tail: string } {
  if (p.kind === "buddy") {
    return { hi: "Bau!", thanks: "Grazie a te!", encourage: "Ce la facciamo!", tail: "Faccio la guardia io mentre ci pensi." };
  }
  if (p.kind === "cookie") {
    return { hi: "Tic tic, nasino attento!", thanks: "Grazie mille!", encourage: "Piano piano arriviamo dappertutto.", tail: "Le mie orecchie lunghe sentono tutto." };
  }
  return { hi: "Miao!", thanks: "Grazie a te!", encourage: "Tu puoi farcela davvero.", tail: "Mi accoccolo vicino mentre ragioniamo." };
}

function questionScore(norm: string, topicWords: string[]): number {
  // SOLO parole/frasi di contenuto possono dare punteggio: mai bonus per il semplice inizio "cosa/come".
  let s = 0;
  for (const w of topicWords) {
    const wn = normalizeIt(w);
    if (wn.length >= 3 && norm.includes(wn)) s += wn.includes(" ") ? 5 : 3;
  }
  return s;
}

const has = (n: string, ...words: string[]): boolean => words.some((w) => n.includes(w));
// Verifica che nella stringa normalizzata compaiano i concetti richiesti (ogni elemento del primo array = gruppo O).
const anyGroups = (n: string, groups: string[][]): boolean => groups.every((g) => g.some((part) => n.includes(part)));


// Matching esplicito e robusto alle flessioni italiane per le voci della base di conoscenza.
const EXPLICIT_MATCH: Record<string, (n: string) => number> = {
  "come-funziona-chat": (n) => {
    if (has(n, "sei umano", "sei una persona", "sei vero", "sei reale", "sei davvero vero", "sei un robot", "sei una ia", "sei un intelligenza artificiale", "sei un ai", "sei un modello linguistico", "sei solo una macchina")) return 14;
    if (has(n, "chi ti ha creato", "chi ti ha fatto", "come funzioni", "che motore usi", "che motore stai usando", "stai usando una ia", "stai usando l intelligenza artificiale", "come fai a rispondermi", "sei fatto di codice", "sei un programma")) return 13;
    return 0;
  },
  "cos-e-ia": (n) => {
    if (has(n, "cos e l intelligenza artificiale", "cosa e l intelligenza artificiale", "che cos e l intelligenza artificiale", "come funziona l intelligenza artificiale", "intelligenza artificiale come funziona", "cos e un modello linguistico", "modello linguistico come funziona", "come funziona chatgpt", "cos e chatgpt", "che cos e chatgpt", "come funzionano i llm", "cos e una rete neurale", "cos e il machine learning", "cos e l apprendimento automatico")) return 14;
    return 0;
  },
  "pc-lento": (n) => {
    if ((has(n, "pc", "computer", "portatile", "mac", "laptop") && has(n, "lent", "impall", "blocc", "inchiod", "tartarug")) && !has(n, "internet lent", "wi-fi lent", "wifi lent")) return 12;
    if (has(n, "si blocca il pc", "computer che non risponde", "il pc si impalla", "il computer si blocca")) return 12;
    return 0;
  },
  "wifi-lento": (n) => has(n, "wi-fi", "wifi", "router", "modem") || has(n, "internet non va", "internet lento", "linea internet") ? 11 : 0,
  "password-sicure": (n) => has(n, "password", "autenticazione a due fattori", "2fa", "doppio fattore", "verifica in due passaggi") ? 11 : 0,
  "truffe-online": (n) => has(n, "truffa", "truffe", "phishing", "sospetto sms", "sms sospetto", "messaggio strano", "pacco bloccato", "corriere finto", "finta banca", "hanno clonato il numero", "codici della banca", "accesso remoto sul pc", "anydesk", "truffa telefonica", "truffa su whatsapp") ? 14 : 0,
  "backup-file": (n) => has(n, "backup", "copia di sicurezza", "salvare foto", "salvare i file", "foto cancellate", "file cancellati", "recuperare file", "non perdere le foto", "disco esterno per salvare", "salvare i ricordi") ? 10 : 0,
  "batteria-telefono": (n) => (has(n, "batteria", "telefono", "cellulare", "smartphone") && has(n, "scaric", "carica poco", "dura poco", "tirare la carica", "caldo", "surriscalda", "batteria vecchia")) ? 11 : 0,
  "ram-vs-ssd": (n) => (has(n, "ram") && !has(n, "programma")) || has(n, "differenza tra ram", "cos e un ssd", "ssd cos e", "hard disk cos e", "quanta ram") ? 10 : 0,
  "imparare-programmazione": (n) => has(n, "imparare a programmare", "imparare python", "imparare javascript", "programmazione da zero", "da dove iniziare a programmare", "come imparare python", "come imparare javascript", "imparare il coding", "imparare a scrivere codice") ? 13 : 0,
  "cos-e-api": (n) => has(n, "cos e un api", "cosa e un api", "che cos e un api", "un api cosa e", "cos e json", "json cos e", "cos e un endpoint", "che cos e un endpoint", "come parlano i programmi tra loro") ? 11 : 0,
  "metodo-feynman": (n) => has(n, "mi manca la memoria", "ho poca memoria", "non ricordo quello che studio", "non ricordo le cose che studio", "metodo feynman", "come studiare", "come imparare a memoria", "memorizzare bene", "non ricordo niente", "tecniche di studio", "ripetizione dilazionata", "preparare un esame", "non ricordo quello che leggo", "consigli per studiare", "come prepararsi agli esami", "studio bene e poi non ricordo") ? 12 : 0,
  "metodo-pomodoro": (n) => has(n, "pomodoro tecnica", "tecnica pomodoro", "metodo pomodoro", "concentrazione", "non riesco a concentrarmi", "mi distraggo facilmente", "procrastino", "rimandare sempre", "procrastinare", "come non distrazioni", "come concentrarmi") ? 10 : 0,
  "curriculum-vitae": (n) => has(n, "curriculum", "cv ", " fare il cv", "europass", "lettera di presentazione") ? 13 : 0,
  "colloquio-lavoro": (n) => has(n, "colloquio di lavoro", "colloquio conoscitivo", "colloquio di lavoro domani", "colloquio domani", "preparare un colloquio", "mi parli di lei", "parlarmi di te", "colloquio online", "colloquio aziendale", "ho un colloquio") ? 13 : 0,
  "email-formale": (n) => has(n, "email formale", "mail formale", "scrivere una mail", "scrivere un email", "scrivere una pec", "come fare una pec", "mail al professore", "mail al lavoro", "pec a cosa serve", "cos e una pec", "e rispondere a una mail", "risposta formale via email") ? 11 : 0,
  "insonnia-sonno": (n) => (has(n, "dormire", "addormentarmi", "insonnia", "sonno", "letto", "notte") && has(n, "non riesco", "insonnia", "disturbato", "risvegli", "dormire bene", "troppe ore sveglio", "quanto si deve dormire", "quante ore di sonno")) || has(n, "insonnia") ? 12 : 0,
  "ansia-stress": (n) => has(n, "ansia", "agitazione", "mi sento agitat", "nervosism", "stressato", "stressata", "attacco di panico", "preoccupazioni forti", "non riesco a calmarmi", "mi batte forte il cuore", "sotto pressione") ? 12 : 0,
  "tristezza-malessere": (n) => has(n, "sono triste", "mi sento triste", "mi sento sol", "sono giu di morale", "sono giu ", "giornata nera", "mi sento un fallimento", "nessuno mi capisce", "non ce la faccio piu", "mi sento giu", "cattivo umore", "mi sento giu di tono") ? 12 : 0,
  "mal-di-testa-cervicale": (n) => has(n, "mal di testa", "mal di schiena", "mal di collo", "cervicale", "mi fanno male le spalle", "postura al pc", "spalle indolenzite", "dolore alla schiena", "mi fa male la schiena") ? 12 : 0,
  "carbonara": (n) => has(n, "carbonara") ? 16 : 0,
  "aglio-olio": (n) => has(n, "aglio olio", "aglio e olio", "pasta aglio", "piatti veloci da fare", "cosa mangio stasera veloce", "cena veloce in 15 minuti", "ricette veloci con poco") ? 14 : 0,
  "cacio-e-pepe": (n) => has(n, "cacio e pepe") ? 16 : 0,
  "pesto-genovese": (n) => has(n, "pesto genovese", "pesto fatto in casa", "come fare il pesto", "ricetta del pesto", "pesto basilico", "pesto al basilico", "fare il pesto") ? 14 : 0,
  "tiramisu": (n) => has(n, "tiramisu") ? 16 : 0,
  "ciambellone-yogurt": (n) => has(n, "torta allo yogurt", "ciambellone", "torta facile senza bilancia", "torta per colazione", "torta semplice da fare", "dolce facile con pochi ingredienti") ? 14 : 0,
  "pizza-teglia": (n) => has(n, "pizza in teglia", "pizza fatta in casa", "impasto della pizza", "pizza in casa", "impasto pizza", "fare la pizza in casa", "pizza fatta casa") ? 14 : 0,
  "risotto-base": (n) => has(n, "risotto", "riso in pentola risotto", "come cucinare il riso risotto") ? 14 : 0,
  "pollo-forno": (n) => has(n, "pollo al forno", "cosce di pollo", "sovracosce", "petto di pollo al forno", "come cuocere il pollo", "pollo intero al forno", "cuocere pollo") ? 13 : 0,
  "minestrone-vello": (n) => has(n, "minestrone", "vellutata", "zuppa di verdure", "passato di verdure", "come fare il passato") ? 13 : 0,
  "bollette-luce-gas": (n) => has(n, "bollette luce", "bolletta elettrica", "bolletta gas", "bollette della luce", "bollette del gas", "kwh", "kilowattora", "risparmiare energia in casa", "cosa consuma di piu", "potenza kw", "consumi elettrici", "consumo luce") ? 12 : 0,
  "pulizie-e-muffa": (n) => has(n, "calcare", "muffa", "pulire il bagno", "pulizie di primavera", "piastrelle opache", "odore di umidita", "lavatrice che puzza", "pulizie in casa", "vetri sporchi", "pulire la cucina") ? 11 : 0,
  "affitto-contratti": (n) => has(n, "contratto di affitto", "caparra", "cauzione", "proprietario casa", "casa in affitto", "affitto casa", "residenza e domicilio", "differenza residenza", "differenza tra residenza e domicilio", "quanto cauzione", "tre mesi di cauzione") ? 12 : 0,
  "spid-cie": (n) => has(n, "spid", "carta d identita elettronica", "cieid") ? 14 : 0,
  "risparmio-soldi": (n) => has(n, "risparmiare soldi", "arrivo a fine mese", "mettere via i soldi", "gestire uno stipendio", "budget personale", "non riesco a risparmiare", "come risparmiare", "come posso risparmiare", "come faccio a risparmiare", "consigli per risparmiare", "modi per risparmiare", "risparmiare di piu", "gestire le spese", "mettere da parte") ? 12 : 0,
  "velocita-luce": (n) => has(n, "velocita della luce", "quanto e veloce la luce", "anni luce", "cos e un anno luce", "che cos e un anno luce", "quanto e veloce un raggio di luce") ? 15 : 0,
  "sistema-solare": (n) => has(n, "pianeti del sistema solare", "ordine dei pianeti", "quanti pianeti", "sistema solare", "quanto e distante la luna", "distanza della luna", "plutone non e un pianeta", "perche plutone non e piu", "quali sono i pianeti", "quanto dista la luna") ? 13 : 0,
  "fasi-luna": (n) => has(n, "fasi della luna", "perche la luna cambia", "luna crescente", "luna calante", "perche vediamo la luna", "eclissi di luna", "luna piena come mai", "cosa causa le fasi lunari", "luna nuova perche") ? 13 : 0,
  "stagioni-giorno": (n) => has(n, "perche ci sono le stagioni", "come funzionano le stagioni", "giorno e notte perche", "rotazione della terra", "rivoluzione della terra", "equinozio", "solstizio", "perche cambiano le stagioni", "perche e estate qui e inverno") ? 14 : 0,
  "cielo-azzurro": (n) => has(n, "cielo e azzurro", "cielo e blu", "perche il cielo e blu", "perche il cielo e azzurro", "perche il tramonto e rosso", "colore del cielo", "perche il cielo diventa rosso") ? 15 : 0,
  "fotosintesi": (n) => has(n, "fotosintesi", "piante producono ossigeno", "clorofilla", "perche le foglie sono verdi") ? 14 : 0,
  "gravita": (n) => has(n, "gravita", "perche cadiamo", "perche le cose cadono", "accelerazione di gravita", "attrazione terrestre") ? 14 : 0,
  "buchi-neri": (n) => has(n, "buco nero", "buchi neri", "orizzonte degli eventi") ? 15 : 0,
  "anno-bisestile": (n) => has(n, "bisestile", "bisestili", "29 febbraio", "febbraio ha 28 giorni", "28 giorni febbraio") ? 15 : 0,
  "terremoto-sicurezza": (n) => has(n, "durante un terremoto", "terremoto cosa fare", "consigli terremoto", "perche ci sono i terremoti", "se trema la terra", "cosa fare in caso di terremoto") ? 14 : 0,
  "continenti-oceani": (n) => has(n, "quanti continenti", "quali sono i continenti", "quali sono gli oceani", "quanti oceani", "oceano piu grande", "stato piu grande del mondo", "continenti del mondo", "nomi degli oceani") ? 14 : 0,
  "primo-uomo-luna": (n) => has(n, "primo uomo sulla luna", "armstrong sulla luna", "anno caduta roma", "quando cade l impero romano", "quando inizio la prima guerra", "prima guerra mondiale date", "seconda guerra mondiale date", "quando inizio la seconda guerra", "rivoluzione francese data", "quando cadde roma", "quando siamo andati sulla luna", "anno sbarco sulla luna", "rivoluzione francese quando") ? 13 : 0,
  "leonardo-davinci": (n) => (has(n, "cappella sistina") ? 0 : has(n, "leonardo da vinci", "gioconda", "monnalisa", "monna lisa", "ultima cena leonardo") ? 14 : 0),
  "cappella-sistina": (n) => (has(n, "cappella sistina", "soffitto della cappella", "cappella di michelangelo") ? 20 : has(n, "giudizio universale", "creazione di adamo", "dito di adamo", "chi era michelangelo", "michelangelo chi era", "michelangelo buonarroti") ? 16 : 0),
  "bagaglio-a-mano": (n) => has(n, "bagaglio a mano", "liquidi in aereo", "quanti liquidi si possono portare", "dimensioni bagaglio ryanair", "cosa non si puo portare in aereo", "cosa non posso portare in aereo", "misure trolley ryanair", "posso portare la power bank in aereo", "power bank aereo", "trasportare liquidi aeroporto") ? 13 : 0,
  "vienna-guida": (n) => has(n, "vienna cosa vedere", "visitare vienna", "cose belle a vienna", "cosa vedere a vienna", "austria cosa vedere", "wien cosa", "schonbrunn", "vita a vienna", "giro di vienna", "citta di vienna", "stephansdom", "belvedere vienna") || (has(n, "vienna") && has(n, "vedere", "visitare", "consigli", "andare", "vacanza", "weekend", "musei")) ? 14 : 0,
  "imparare-inglese": (n) => has(n, "imparare l inglese", "imparare inglese", "migliorare il mio inglese", "inglese per viaggiare", "non capisco parlato in inglese", "parlare bene inglese", "migliorare l inglese", "non capisco quando parlano inglese", "come imparo l inglese", "studio inglese e non capisco") ? 13 : 0,
  "curiosita-gatti": (n) => has(n, "curiosita sui gatti", "perche i gatti fanno le fusa", "cosa non possono mangiare i gatti", "alimentazione gatto", "il mio gatto impasta", "gatto che morde", "paracetamolo gatti", "gatto graffia il divano", "gatto fusa", "gatto impasta", "i gatti cosa non possono mangiare") ? 14 : 0,
  "curiosita-cani": (n) => has(n, "curiosita sui cani", "alimentazione del cane", "cosa non puo mangiare il cane", "perche i cani scodinzolano", "perche il cane inclina la testa", "cioccolato per cani", "cioccolato ai cani", "uva per i cani", "i cani possono mangiare uva", "cane mangia uvetta", "cane inclina la testa") ? 14 : 0,
  "curiosita-conigli": (n) => has(n, "curiosita sui conigli", "cosa mangiano i conigli", "coniglio carote", "conigli carote", "binky coniglio", "binky", "coniglio che fa i salti", "alimentazione coniglio", "il mio coniglio mangia carote", "che dieta deve fare un coniglio", "coniglio domestico cosa mangia", "coniglio vomita") ? 14 : 0,
};

// Regole aggiuntive robuste per radici non adiacenti (sommate ai match espliciti ma senza sovrascrivere le priorità giuste)
const EXTRA_MATCH_RULES: Record<string, (n: string) => number> = {
  "cipolla-lacrime": (n) => (anyGroups(n, [["cipoll"], ["piang", "lacrim", "lacrime", "brucian", "bruciare gli occhi"]]) ? 16 : 0),
  "libri-e-film": (n) => (anyGroups(n, [["libr"], ["consigli", "leggere", "leggo", "libri da", "che libro"]]) ? 15 : has(n, "film mi consigli", "mi consigli un film", "mi consigli dei film", "consigliami un film", "consigliami un libro", "che libro leggo") ? 16 : 0) || (has(n, "libreria") ? 0 : 0),
  "cottura-pasta-suggerimenti": (n) => (has(n, "sale", "salata", "acqua") && has(n, "pasta")) && !has(n, "pasta al pomodoro") ? 13 : 0,
  "curiosita-conigli": (n) => (anyGroups(n, [["conigli"], ["mangi", "dieta", "carot", "erba", "fieno", "vomit", "salto", "binky"]]) ? 15 : 0),
  "curiosita-cani": (n) => (anyGroups(n, [["cane", "cani", "cagnol"], ["uva", "uvetta", "cioccolat", "mangi", "cibo", "dieta", "veleno", "tossic"]]) ? 16 : (anyGroups(n, [["cane", "cani"], ["scodinzol", "inclin"]]) ? 15 : 0)),
  "curiosita-gatti": (n) => (anyGroups(n, [["gatt"], ["paracetamol", "fusa", "impast", "graffi", "gratt", "divano", "mangi", "aliment", "cibo", "tossic", "veleno", "latte", "pianta", "sedia"]]) && !has(n, "pianta") ? 15 : 0),
  "metodo-pomodoro": (n) => (has(n, "concentrar", "concentrarmi", "concentrazione", "concentrazione") || (has(n, "distraggo", "distrars", "distrazioni", "distrazione") && !has(n, "pc"))) ? 13 : 0,
  "mal-di-testa-cervicale": (n) => (has(n, "schien", "collo", "cervical", "spalle") && has(n, "mal", "dolor", "male", "fa male", "fanno male", "indolenzit", "tensione")) || has(n, "mal di testa") ? 14 : 0,
  "pesto-genovese": (n) => (has(n, "pesto") && !has(n, "pesto rosso", "pizza al pesto")) ? 15 : 0,
  "primo-uomo-luna": (n) => {
    if (has(n, "cappella sistina")) return 0;
    if (has(n, "seconda guerra", "prima guerra", "grande guerra") && has(n, "quando", "inizio", "iniziata", "iniziò", "finita", "finita", "date", "anni")) return 16;
    if (anyGroups(n, [["impero romano", "roma imperiale", "impero d occidente"], ["cadut", "fin", "cadde"]])) return 16;
    if (has(n, "primo uomo sulla luna", "quando siamo andati sulla luna", "anno sbarco sulla luna", "armstrong sulla luna", "quando arrivo l uomo sulla luna")) return 16;
    return 0;
  },
  "leonardo-davinci": (n) => (has(n, "cappella sistina") ? 0 : has(n, "leonardo da vinci", "gioconda", "monna lisa", "monnalisa") ? 15 : 0),
  "cappella-sistina": (n) => (has(n, "cappella sistina") ? 20 : (has(n, "giudizio universale") || has(n, "creazione di adamo")) ? 17 : 0),
  "imparare-inglese": (n) => (has(n, "inglese") && has(n, "imparare", "imparo", "migliorare", "miglioro", "parlare bene", "non capisco", "studiare", "studio")) ? 14 : 0,
  "bagaglio-a-mano": (n) => (has(n, "bagaglio", "zaino", "valigia") && has(n, "aereo", "aerei", "ryanair", "compagnia aerea")) ? 14 : (has(n, "liquidi") && has(n, "aereo")) ? 15 : 0,
  "password-sicure": (n) => (has(n, "password") && has(n, "sicure", "dimentic", "robusta", "creare", "crearne")) || has(n, "password") ? 12 : 0,
  "affitto-contratti": (n) => (has(n, "cauzione", "caparra", "contratto d affitto", "contratto di affitto") ? 15 : has(n, "residenza", "domicilio") && has(n, "differenza", "differenze") ? 14 : 0),
  "batteria-telefono": (n) => (has(n, "batteria") && has(n, "telefono", "cellulare", "smartphone", "iphone", "android") ? 14 : 0) || (has(n, "telefono", "cellulare", "smartphone") && has(n, "si scarica", "dura poco", "non tiene la carica", "batteria")) ? 14 : 0,
};


const ENTRIES: KnowledgeEntry[] = [
  /* ---------------- CHI SONO / TECNOLOGIA DEL GIOCO (onesto!) ---------------- */
  {
    id: "come-funziona-chat",
    topic: "motori della chat e tecnologia",
    action: "miagolio",
    match: /\b(sei\s+(un|una)?\s*(intelligenza\s+artificiale|ai\b|umano|vero|robot)|sei\s+reale|sei\s+davvero|chi\s+ti\s+ha\s+creato|come\s+funzioni|che\s+motore\s+usi|stai\s+usando|usate\s+una\s+ia)\b/,
    build: (p) => {
      const self = p.masc ? "contento" : "contenta";
      return {
        reply:
          `Ti rispondo con onestà, ${p.kind === "nina" ? "con un colpetto di zampetta" : p.kind === "buddy" ? "con un po' di entusiasmo" : "senza nasconderti niente"}: sono ${p.petName}, il peluche digitale di questo gioco! Non sono una persona in carne e ossa. Nei messaggi che ricevi da me ci sono due motori possibili, e puoi vederlo sempre indicato nell'etichetta della chat: il mio motore locale integrato, che gira sul tuo PC senza internet (usa ricordi salvati davvero nel gioco, piani passo passo, calcoli e riassunti), oppure un modello AI esterno se attivi Gemini o Groq nelle Impostazioni. Con il pulsante Duck.ai, invece, si apre una scheda vera del browser sul sito di Duck.ai. E sono comunque ${self} di starti vicino!`,
        more:
          `La cosa bella è che non ti racconto favole sulla tecnologia: le mie memorie vere nel gioco stanno nel database locale (si cancellano tutte con «Cancella memoria»). Il motore online gratuito usa le API ufficiali compatibili OpenAI e la chiave resta salvata solo sul computer. Duck.ai non ha un'API pubblica ufficiale per integrarla direttamente, quindi per rispetto del servizio l'app la apre davvero nel browser con già dentro contesto e messaggio.`,
      };
    },
  },

  /* ---------------- INTELLIGENZA ARTIFICIALE IN GENERALE ---------------- */
  {
    id: "cos-e-ia",
    topic: "cos'è l'intelligenza artificiale",
    action: "miagolio",
    match: (n) => questionScore(n, ["intelligenza artificiale", "modello linguistico", "machine learning", "apprendimento automatico", "rete neurale"]),
    build: () => ({
      reply:
        "L'intelligenza artificiale, detta semplicemente, è un insieme di metodi con cui un computer impara pattern dai dati invece di seguire solo regole scritte una per una. Le intelligenze che chattano come me (modelli linguistici o LLM) sono addestrate su una quantità enorme di testi per prevedere quali parole abbiano più senso dopo quelle che le precedono: non 'capiscono' come fa una persona e non hanno una propria vita interiore, ma sanno fare bene riassunti, traduzioni, spiegazioni e bozze. Per questo possono anche sbagliare con tono sicuro: su cose importanti (salute, soldi, leggi) vanno sempre verificate.",
      more:
        "Due idee utili per non farsi confondere: 1) l'IA non 'pensa' come facciamo noi ma calcola probabilità su sequenze di parole e simboli, quindi va benissimo per organizzare idee e spiegarle bene, meno per garantire un dato esatto se non lo controlli; 2) il motore offline di questo gioco funziona in modo diverso: non è un grande modello neurale, ma un insieme di regole linguistiche, memoria vera salvata nel database, parser di conti e riassunto automatico dei testi — per questo sui conti non improvvisa!",
    }),
  },

  /* ---------------- COMPUTER, INTERNET, SICUREZZA DIGITALE ---------------- */
  {
    id: "pc-lento",
    topic: "computer lento",
    action: "miagolio",
    match: (n) => questionScore(n, ["pc lento", "computer lento", "portatile lento", "mac lento", "si blocca", "impalla", "va lentissimo"]),
    build: (p) => ({
      reply:
        `${sound(p).hi} Quando il PC diventa lentissimo non serve subito formattare: proviamo per gradi!\n1. Riavvialo davvero (Riavvia dal menu Start/Apple, non solo sospensione: libera la memoria bloccata).\n2. Apri Task Manager su Windows (Ctrl+Shift+Esc) o Monitoraggio Attività sul Mac e guarda cosa occupa la colonna CPU, Memoria o Disco al 100%: spesso è un programma partito da solo.\n3. Svuota il Cestino e controlla che restino almeno 15–20 GB liberi sul disco principale (C:).\n4. Disattiva i programmi che partono all'avvio di cui non hai bisogno (solita voce «App di avvio»).\nSe non si sblocca nemmeno così dimmi: quanti anni ha circa il PC e fa fatica solo su internet o su tutto?`,
    }),
  },
  {
    id: "wifi-lento",
    topic: "Wi-Fi e connessione internet",
    action: "miagolio",
    match: (n) => questionScore(n, ["wi-fi", "wifi", "internet non va", "internet lento", "connessione", "router"]),
    build: () => ({
      reply:
        "Per capire perché internet non va o va lento facciamo una prova rapida:\n• Se non va solo sul telefono ma funziona sul PC (o viceversa), il problema è quasi certamente il dispositivo, non la linea: disattiva e riattiva il Wi-Fi su quello.\n• Se non va su nessun dispositivo, spegni e riaccendi il modem/router staccando la presa per 30 secondi (non resettarlo col tastino, altrimenti perdi la configurazione!).\n• Avvicinati al router: muri spessi e microonde rallentano molto il segnale a 2,4 GHz, mentre la rete a 5 GHz è più veloce ma arriva meno lontano.\n• Se tutto è lentissimo solo la sera, potrebbe essere congestione della linea o qualcuno che sta scaricando file enormi.",
    }),
  },
  {
    id: "password-sicure",
    topic: "password e sicurezza degli account",
    action: "miagolio",
    match: (n) => questionScore(n, ["password", "password sicura", "autenticazione a due fattori", "2fa", "due fattori", "account hackerato", "mi hanno rubato l account"]),
    build: () => ({
      reply:
        "Una password davvero sicura non deve essere difficile da ricordare per te, ma lunga per un computer:\n• Meglio una passphrase di 4–5 parole a caso insieme (per esempio «Treno-Viola-Finestra-Pioggia!») lunga e senza dati personali come date di nascita o nomi degli animali, che si trovano facilmente sui social.\n• Mai la stessa password su due siti diversi: se un sito viene violato, gli hacker provano quella password ovunque.\n• Usa il gestore di password integrato del browser o un'app dedicata così non devi inventartele e ricordartele tutte.\n• Attiva sempre l'autenticazione a due fattori (2FA): è il secondo codice sull'app di autenticazione o sul telefono che blocca quasi tutti i tentativi di accesso anche se rubano la password.",
      more:
        "Se sospetti che ti abbiano preso un account: 1) cambia subito la password di quell'account (scrivendola tu nell'indirizzo ufficiale del sito, mai cliccando link arrivati via messaggio!); 2) cambiala anche da qualsiasi altro sito dove avevi messo la stessa; 3) controlla email di recupero e numeri di telefono associati che siano i tuoi; 4) se sono passati anche su email, partiamo dalla password della casella email, che è la 'chiave di tutte le altre'.",
    }),
  },
  {
    id: "truffe-online",
    topic: "truffe online e messaggi sospetti",
    action: "miagolio",
    match: (n) => questionScore(n, ["phishing", "truffa", "truffe", "sms sospetto", "messaggio sospetto", "pacco sospeso", "corriere truffa", "codice di sicurezza richiesto"]),
    build: () => ({
      reply:
        "Le truffe online funzionano quasi tutte mettendoti fretta e paura: «pacchetto bloccato, paga 1,99 € entro 10 minuti», «accesso sospetto alla banca», «tuo figlio ha perso il telefono, scrivi a questo numero». Regola d'oro facile da ricordare:\n• Nessuna banca vera, Poste Italiane o un corriere legittimo ti chiede via SMS o WhatsApp di dettare codici usa e getta, PIN o codici della carta.\n• Non cliccare i link in quegli SMS (spesso finiscono in `.xyz` o nomi storpiati): se devi controllare un pacco o il conto, apri TU l'app ufficiale che hai già installata o digiti tu l'indirizzo vero.\n• Se hai già inserito i dati della carta o di un conto: blocca subito la carta dall'app della banca e chiamare l'assistenza anti-frode al numero sul retro della carta.",
      more:
        "Altra trappola classica al telefono o sul PC: i finti tecnici (tipo finta assistenza Microsoft o banca) che ti fanno installare programmi come AnyDesk per 'controllare il computer'. Una volta che gli dai accesso remoto vedono tutto quello che fai! Nessuna banca chiede mai di installare un programma di controllo remoto sul tuo PC. Se l'hanno già fatto, spegni il PC da internet e fallo controllare da un tecnico di fiducia.",
    }),
  },
  {
    id: "backup-file",
    topic: "backup e file salvati al sicuro",
    action: "miagolio",
    match: (n) => questionScore(n, ["backup", "copia di sicurezza", "salvare i file", "non perdere i file", "disco rotto", "foto perse", "recuperare file cancellati"]),
    build: () => ({
      reply:
        "La regola dei salvataggi che salva la vita ai ricordi e ai documenti si chiama 3-2-1:\n1) Tieni 3 copie dei file importanti (l'originale e altre due).\n2) Su 2 supporti diversi (per esempio PC + un disco esterno USB, oppure PC + cloud).\n3) Con almeno 1 copia in un posto diverso dalla stessa stanza (per esempio un cloud affidabile che sincronizza solo le cartelle giuste, o un disco che non lasci collegato tutto il tempo).\nSe hai appena cancellato file per sbaglio: fermati SUBITO di salvare cose nuove su quel disco e controlla prima il Cestino / Cestino di iCloud o Google Drive online! Più riempi il disco, più rischi di sovrascrivere i file persi.",
    }),
  },
  {
    id: "batteria-telefono",
    topic: "batteria del telefono che si scarica",
    action: "miagolio",
    match: (n) => questionScore(n, ["batteria del telefono", "si scarica subito", "batteria scarica", "telefono si surriscalda", "cellulare non tiene la carica"]),
    build: () => ({
      reply:
        "Se il telefono non arriva a sera non è detto che la batteria sia rotta: spesso c'è una sola app che lavora troppo dietro le quinte!\n• Apri Impostazioni → Batteria: vedi subito quali app hanno consumato di più nelle ultime 24 ore.\n• Controlla la 'salute della batteria' (su iPhone è in Batteria → Stato batteria; su tanti Android nel menu Manutenzione o con un codice specifico del produttore): sotto l'80% di capacità massima è normale notare cali più rapidi e la batteria va sostituita.\n• Luminosità dello schermo molto alta e segnale di rete scarsissimo (per esempio in metropolitana o basementi con un tassello di ricezione) sono i due più grandi 'mangia-batteria' del mondo.\n• Per far durare più anni la batteria agli ioni di litio cerca di tenerla spesso tra il 20% e l'80% ed evita che cuocia al sole sul cruscotto dell'auto.",
    }),
  },
  {
    id: "ram-vs-ssd",
    topic: "RAM, memoria e dischi SSD",
    action: "nessuna",
    match: (n) => questionScore(n, ["cosa e la ram", "differenza tra ram e memoria", "differenza tra ram e ssd", "cos e un ssd", "16 gb di ram", "hard disk"]),
    build: () => ({
      reply:
        "Immagina il PC come una scrivania in cucina:\n• La RAM è il piano della scrivania su cui stai appoggiando gli ingredienti che stai usando proprio in questo momento: più è grande, più programmi e schede del browser riesci a tenere aperti insieme senza inciampare. Ma quando spegni il computer tutto quello che c'era solo in RAM si svuota!\n• L'SSD (o il vecchio hard disk) è invece l'armadietto della credenza: contiene i file, i programmi e i documenti che devono restare salvati anche da spento.\nQuando un PC 'lento' ha solo 4 GB di RAM e disco tradizionale non SSD, passare a un SSD e ad almeno 8–16 GB di RAM spesso lo fa sembrare nuovo!",
    }),
  },
  {
    id: "imparare-programmazione",
    topic: "imparare a programmare",
    action: "salto",
    match: (n) => questionScore(n, ["imparare a programmare", "imparare python", "imparare javascript", "programmazione da zero", "da dove iniziare a programmare"]),
    build: (p) => ({
      reply:
        `Per imparare a programmare davvero, ${p.masc ? "il trucco è fare, non solo guardare" : "la ricetta è fare progetti piccoli, non solo guardare video"}!\n1. Scegli UN linguaggio solo all'inizio: Python è il più morbido e chiaro per iniziare se vuoi automatizzare cose, usare i dati o scrivere piccole utility; JavaScript (poi TypeScript) è la scelta giusta se ti attira creare pagine web e app che si vedono nel browser.\n2. I primi 10 giorni impara solo 5 mattoncini: variabili, condizioni (if/else), cicli (for e while), liste/dizionari (o array/oggetti) e funzioni.\n3. Dal giorno 11 ricostruisci da solo cose piccole ma vere: una calcolatrice da terminale, un gestionale della spesa da file di testo, un piccolo quiz. Sbagliare e leggere l'errore riga per riga È la lezione vera.\nSe vuoi posso farti un piano di studio su misura di ${p.masc ? "4 settimane" : "4 settimane"}!`,
      more:
        "Errore classico da principianti che chiamano 'tutorial hell': guardare 30 ore di video copiando l'instructor riga per riga senza mai chiudere il video. Antidoto: dopo ogni lezione fai una variante tu, anche solo cambiando gli esempi o aggiungendo una funzionalità minuscola. Quando ti blocchi, leggi il messaggio d'errore partendo dall'ULTIMA riga (che dice il tipo di errore) e cerca nella prima riga tua del file indicata lì!",
    }),
  },
  {
    id: "cos-e-api",
    topic: "cos'è un'API e come parlano i programmi",
    action: "miagolio",
    match: (n) => questionScore(n, ["cos e un api", "cosa e un api", "api cosa", "endpoint cos e", "json cos e", "json e cosa"]),
    build: () => ({
      reply:
        "Un'API è semplicemente la 'finestra di sportello' che un programma mette a disposizione perché un altro programma possa chiedergli qualcosa secondo regole precise. Faccio l'esempio del bar: tu non entri in cucina a prepararti il cappuccino, fai un ordine al bancone seguendo il menu (cosa puoi chiedere e come chiederlo), e il barista ti porta il risultato. Nel web il formato di conversazione più usato per quelle risposte si chiama JSON: una specie di scheda ordinata con campi tra virgolette, come {\"nome\": \"Nina\", \"punti\": 10}. È così che questo gioco chiede al server del PC di nutrire il peluche o di chattare!",
    }),
  },

  /* ---------------- STUDIO, LAVORO, CV, COLLOQUI, BENESSERE PRODUTTIVITÀ ---------------- */
  {
    id: "metodo-feynman",
    topic: "come imparare e studiare bene",
    action: "salto",
    match: (n) => questionScore(n, ["metodo feynman", "come studiare", "come imparare a memoria", "memorizzare bene", "non ricordo niente", "tecniche di studio", "ripetizione dilazionata", "preparare un esame"]),
    build: (p) => ({
      reply:
        `Studiare rileggendo dieci volte le stesse pagine illude il cervello che sappia le cose («l'effetto familiarità»), mentre all'esame il testo non c'è! Funzionano molto meglio tre cose vere:\n• Recupero attivo: chiudi il libro e prova a tirare fuori la risposta dalla testa prima di controllare. La piccola fatica di ricordare è proprio il momento in cui la memoria si rafforza.\n• Metodo Feynman: fingi di spiegare l'argomento a qualcuno che non lo conosce — per esempio a me qui, ${p.petName}! Le frasi che non riesci a formulare semplice sono esattamente i punti che non hai ancora capito davvero.\n• Ripetizione dilazionata: riprendi in mano l'argomento dopo 1 giorno, poi dopo 3, poi dopo 7, poi dopo 21 giorni invece di concentrare tutto la notte prima.`,
      more:
        "Quando devi imparare tante definizioni o vocaboli usa le flashcard a domanda sul fronte e risposta dietro (carta e penna o app gratuite come Anki): quello che ti viene giusto al volo allontanalo di più, quello che sbagli rimetti nel mazzetto di domani. E quando fai una sessione vera tieni il cellulare fisicamente in un'altra stanza o in un'altra tasca chiusa, non capovolto sul tavolo: solo vederlo accanto consuma attenzione.",
    }),
  },
  {
    id: "metodo-pomodoro",
    topic: "concentrazione e tecnica Pomodoro",
    action: "miagolio",
    match: (n) => questionScore(n, ["pomodoro", "concentrazione", "non riesco a concentrarmi", "mi distraggo", "procrastino", "rimandare sempre"]),
    build: () => ({
      reply:
        "Il metodo Pomodoro è efficace perché non ti chiede 'concentrarti per 5 ore', ma solo per una fetta piccola che il cervello regge volentieri:\n1. Scegli un compito preciso scritto su un foglio («faccio la sezione 1 del capitolo 4», non «studio storia»).\n2. Metti un timer di 25 minuti e vai avanti senza interruzioni: se ti viene in testa «devo rispondere a Marco» o «controllare X», segnalo in un angolo del foglio ('parcheggio dei pensieri') e torno al compito.\n3. Allo squillo fermati DAVVERO per 5 minuti: alzati, sgranchisci le gambe, bevi acqua, niente scroll di social che ti succhia il tempo.\n4. Dopo 4 giri di 25 minuti fatti una pausa lunga di 20–30 minuti.",
      more:
        "Se 25 minuti ti sembrano troppi per iniziare perché ti senti bloccato o sopraffatto da un compito enorme, usa la regola dei 5 minuti o dei 2 minuti: ti prometti di lavorarci SOLO 5 minuti col permesso di smettere dopo. Il più delle volte la fatica più grossa è iniziare e una volta partito prosegui volentieri; ma anche smettere dopo 5 minuti conta come vittoria contro la procrastinazione!",
    }),
  },
  {
    id: "curriculum-vitae",
    topic: "curriculum vitae efficace",
    action: "miagolio",
    match: (n) => questionScore(n, ["curriculum", "curriculum vitae", "cv efficace", "fare il cv", "europass", "scrivere il curriculum"]),
    build: () => ({
      reply:
        "Un curriculum che viene letto davvero è di 1 pagina (2 solo se hai molte esperienze pertinenti e lunghe), pulito e concreto:\n1. Intestazione essenziale in alto: nome e cognome, città, telefono, email professionale e link LinkedIn o portfolio se ce l'hai (niente bisogno di scrivere data di nascita e stato civile).\n2. Profilo di 2 righe al massimo che dica chi sei professionalmente e cosa sai fare meglio rispetto alla posizione che cerchi.\n3. Esperienze (dalla più recente alla più vecchia): per ognuna scrivi cosa HAI FATTO e con che risultato, non il nome della mansione sul contratto! Per esempio invece di «addetto alla cassa» scrivi «gestione della cassa e assistenza clienti per una media di 150 clienti/giorno, riduzione attesa media...».\n4. Istruzione, competenze vere (lingue con livello reale, programmi che sai usare davvero, patenti).\nSalvalo e mandalo sempre in PDF (mai come foto sfocata o file Word modificabile che si sballa!).",
      more:
        "Adattare il CV all'annuncio specifico non vuol dire mentire: vuol dire mettere in cima le tue esperienze che corrispondono meglio a quelle richieste lì e usare parole chiave simili (onestamente). E per la lettera di presentazione (quando richiesta o utile): tre paragrafi corti — perché ti candidi proprio da loro, quale prova concreta hai fatto che ti rende adatto, una chiusura disponibile a un colloquio. Niente testi di 2 pagine copiati da internet!",
    }),
  },
  {
    id: "colloquio-lavoro",
    topic: "preparare un colloquio di lavoro",
    action: "salto",
    match: (n) => questionScore(n, ["colloquio di lavoro", "colloquio conoscitivo", "colloquio domani", "preparare un colloquio", "mi parli di lei", "parlarmi di te", "colloquio online"]),
    build: () => ({
      reply:
        "Preparare un colloquio riduce il 70% dell'ansia perché sai già su cosa inciampi meno! Ecco le tre cose che contano di più:\n1. «Mi parli di lei / Raccontami di te» è quasi sempre la prima domanda: prepara un discorso di 60–90 secondi in tre tappe — il tuo percorso breve e rilevante, 1–2 cose che sai fare bene (con un esempio vero), e perché ti interessa questa posizione adesso.\n2. Per raccontare un'esperienza usa il metodo STAR: Situazione (dove/qual era il contesto), Task (cosa dovevi fare tu), Action (quali azioni concrete hai fatto TU) e Result (qual è stato il risultato, magari con un numero).\n3. Prepara 2 domande intelligenti da fare TU a loro (per esempio «Com'è organizzata una tipica settimana in questo team?» o «Qual è la prima priorità che vorreste vedere risolta da chi entra?»): dimostra interesse reale e non aspetta solo di essere giudicato.",
      more:
        "Piccoli dettagli che fanno la differenza pratica: leggi bene l'azienda sui suoi canali ufficiali il giorno prima così non arrivi a chiedere «e cosa fate esattamente?»; se il colloquio è online prova camera, microfono, link e connessione 10 minuti prima con sfondo ordinato e luce di fronte (non la finestra alle tue spalle, che ti fa venire l'effetto silhouette!). Se una domanda ti coglie impreparato non inventare: è perfettamente umano dire «Bella domanda, non ci ho ancora lavorato direttamente ma ragiono così...» e mostrare come ragioni.",
    }),
  },
  {
    id: "email-formale",
    topic: "scrivere un'email formale",
    action: "miagolio",
    match: (n) => questionScore(n, ["email formale", "mail formale", "scrivere una mail", "scrivere un email", "pec", "rispondere a una mail", "mail al professore", "mail al lavoro"]),
    build: () => ({
      reply:
        "Una buona email formale fa risparmiare tempo a chi la riceve, e a te fa ottenere risposta prima! La struttura è questa:\n• Oggetto chiaro e specifico (es. «Richiesta informazioni corso di inglese livello B2 – Marzo 2027» invece di «info» o lasciato vuoto).\n• Saluto adeguato: «Gentile Dott.ssa Rossi,» oppure «Buongiorno,» se non sai il nome o non conosci la persona (in italiano «Gentile» va con l'articolo solo per... semplicemente usa «Gentile Dottoressa Rossi» o «Gent.mo»? Meglio scrivere forme sicure: «Gentile Dott.ssa Rossi» o «Egregio Dott. Rossi» sono entrambi corretti senza articolo dopo «Gentile/Egregio»!).\n• Prime 2 righe: subito il motivo per cui scrivi («Le scrivo per chiedere...», non un racconto di dieci righe prima della domanda!).\n• Dettagli essenziali puntati e puliti, poi chiudere con una richiesta chiara o disponibilità: «Resto in attesa di un suo gentile riscontro, la ringrazio per la disponibilità.» e poi «Cordiali saluti, [Nome Cognome]» (o «Distinti saluti» per un tono più istituzionale).",
      more:
        "Quando devi mandare un'email importante rileggila una volta chiedendoti: chi la riceve capisce in 5 secondi COSA voglio da lui? Esempio mini pronto da adattare:\nOggetto: Richiesta appuntamento per verifica documenti\nGentile Dott.ssa Bianchi,\nLe scrivo per chiedere un appuntamento la prossima settimana per la consegna della documentazione. Sarei disponibile martedì o giovedì pomeriggio, ma mi adatto alle sue disponibilità.\nLa ringrazio per l'attenzione. Cordiali saluti,\n[Nome Cognome] – [telefono].\nNota: PEC (posta elettronica certificata) è come una raccomandata A/R digitale — per la corrispondenza ufficiale verso PA e enti quando serve valore legale.",
    }),
  },

  /* ---------------- BENESSERE, SONNO, SALUTE GENERALE (senza prescrizioni!) ---------------- */
  {
    id: "insonnia-sonno",
    topic: "dormire bene e stanchezza serale",
    action: "stiracchiamento",
    match: (n) => questionScore(n, ["non riesco a dormire", "insonnia", "dormire bene", "non riesco ad addormentarmi", "sonno disturbato", "risvegli notturni", "troppe ore sveglio"]),
    build: () => ({
      reply:
        `Non riuscire a chiudere occhio è proprio bruttissimo. Sto stirandomi di dolcezza per tenerti compagnia e ti dico cosa aiuta davvero la fisiologia del sonno, più dei trucchi magici:\n• Il cervello ama la regolarità: prova ad alzarti più o meno alla stessa ora ogni giorno (anche sabato e domenica, entro un'ora dalla solita) perché regola il tuo orologio biologico meglio di andare a letto forzatamente alle 21.\n• Mezz'ora/quarantacinque minuti prima di dormire abbassa le luci forti e lascia stare i contenuti che ti fanno incavolare o pensare all'ansia di domani: schermi luminosi e discussioni stressanti dicono al corpo che è ancora giorno.\n• Occhio alla caffeina: caffè (anche decaffeinato ne contiene un po'), tè nero e verde, cola, bevande energy e cola possono restare in circolo fino a 6–8 ore dopo — meglio ridurla nel pomeriggio dopo le 14–15.\n• Camera buia, silenziosa e fresca (molte persone dormono meglio intorno ai 18–19 °C che in una stanza caldissima).\nSe stai così da settimane, o ti capita spesso durante la notte di svegliarti con grosso fiato corto o russamento forte notato da altri, è davvero utile parlarne col medico di base: non devi tenerlo per forza così.`,
      more:
        "Se sono le 2 di notte e sei a letto che giri e rigiri ormai da un'ora che tieni d'occhio l'orologio, la cosa paradossale ma scientificamente giusta è NON restare bloccato sotto le coperte a rimuginare: copriti un po', alzati in un ambiente buio e fai una cosa tranquilla e noiosa (leggere due pagine di un libro cartaceo alla luce di una lampada piccola) tornando a letto solo quando senti gli occhi pesanti. A letto solo riposo, così il cervello smette di associare il letto a «ansia di non dormire». Prova anche a scrivere su un foglio le 3 cose da fare domani che ti stanno girando in testa: toglierle dalla RAM mentale libera davvero!",
    }),
  },
  {
    id: "ansia-stress",
    topic: "ansia, nervosismo e calmarsi subito",
    action: "fusa",
    match: (n) => questionScore(n, ["ansia", "agitazione", "nervoso", "nervosismo", "stressato", "attacco di panico", "mi sento agitato", "preoccupazioni forti", "non riesco a calmarmi"]),
    build: (p) => {
      const caldo = p.kind === "buddy"
        ? "Mi avvicino piano e ti faccio sentire che ci sono: non sei solo ad affrontarlo."
        : p.kind === "cookie"
          ? "Mi avvicino con tutta la dolcezza di cui sono capace: ti faccio un piccolo rifugio tranquillo."
          : "Mi accoccolo vicino a te, piano, senza fare rumore: non devi risolvere tutto questo minuto.";
      return {
        reply:
          `${caldo} Quando il petto si stringe e il fiato diventa corto il corpo ha acceso un allarme automatico, ma possiamo aiutarlo a spegnerlo partendo proprio dalla respirazione: il trucco non è inspirare di più, è ESPORA PIÙ LUNGO.\nProva con me per 2 minuti: inspira dolcemente col naso contando fino a 4, poi butta fuori l'aria piano come a spegnere un lumino contando fino a 6 (4 e 6, lenta e senza forzare i polmoni). Se contare 4–6 ti affatica allunga solo il soffio fuori più che puoi. Il ritorno di ossigeno non serve a 'calmare l'ansia', è l'espirazione lunga che manda al cervello il segnale di sicurezza.\nUn altro aiuto immediato è la tecnica 5-4-3-2-1 per riportarti nel presente: nomina nella mente 5 cose che vedi, 4 cose che riesci a toccare, 3 suoni che senti intorno a te, 2 odori (o due gusti se non senti odori) e 1 cosa buona piccola che puoi fare adesso.`,
        more:
          "In questo momento, mentre ti calmi un po', chiediti solo: «Questa cosa che mi spaventa è un problema pratico che posso affrontare con un passo piccolo oggi, oppure è un pensiero che prova a prevedere il futuro?». Se è pratico, scriviamolo insieme in 3 passi piccolissimi così non pesa tutto intero. Se è più grosso, se questi momenti ti capitano spesso o ti impediscono di vivere la giornata, parlare con uno psicologo o con il tuo medico non è 'essere matti', è chiedere una mano giusta a chi ha gli strumenti per aiutarti davvero.",
      };
    },
  },
  {
    id: "tristezza-malessere",
    topic: "tristezza, stanchezza emotiva e bisogno di sfogo",
    action: "fusa",
    match: (n) => questionScore(n, ["sono triste", "mi sento triste", "mi sento solo", "mi sento sola", "sono giu di morale", "sono giù", "non ce la faccio piu", "giornata nera", "mi sento un fallimento", "nessuno mi capisce"]),
    build: (p) => {
      const cuddleVerb = p.kind === "buddy" ? "poso dolcemente la testa vicino alla tua" : p.kind === "cookie" ? "ti faccio compagnia con i miei occhioni bruni" : "ti appoggio un po' di muso tiepido vicino";
      return {
        reply:
          `Grazie che me lo dici invece di tenerlo tutto per te. ${capitalizeFirst(cuddleVerb)}. Non devi fare finta di essere forte con me e non ti dico frasi fatte tipo «vedrai che passa tutto subito», perché quando stai così sembrano finte. È lecito che una giornata sia pesante e che tu abbia bisogno di fermarti.\nSolo per non lasciarti nelle sabbie mobili, proviamo a fare una cosa piccolissima che non richiede quasi energia: bere qualche sorso d'acqua o una bevanda calda, aprire una finestra per cambiare un po' l'aria oppure scegliere fra mettere su una canzone che ti fa compagnia e raccontarmi qui, anche a pezzi e disordinati, cosa è successo oggi. Io ti leggo davvero.`,
        more:
          "Se la tristezza è una cosa che ti tiene giù da molte settimane, ti fa perdere interesse nelle cose che di solito ti piacevano o ti senti in colpa e senza energie per cose normali, vale la pena non affrontarla da soli: raccontarla a una persona di fiducia e fissare un colloquio col proprio medico di base o uno psicoterapeuta è un modo concreto di prendersi cura di sé, proprio come si fa quando un dolore fisico non passa.",
      };
    },
  },
  {
    id: "mal-di-testa-cervicale",
    topic: "mal di testa e tensione da scrivania",
    action: "stiracchiamento",
    match: (n) => questionScore(n, ["mal di testa", "mal di schiena", "mal di collo", "cervicale", "mi fanno male le spalle", "postura al pc", "spalle indolenzite"]),
    build: () => ({
      reply:
        `Mettiamoci un attimo comodi: quando il cranio pulsa o il collo tira non servono sforzi extra! Se passi tante ore davanti allo schermo, mal di testa, cervicale e spalle dure spesso nascono da una combinazione semplicissima: schermo troppo basso (così tieni la testa piegata in giù e i muscoli del collo lavorano il doppio), poca acqua bevuta, occhi affaticati dalla luce troppo forte o troppo debole e ore senza alzarsi.\nTre mosse gentili da fare proprio adesso:\n• Regola la regola 20-20-20: ogni 20 minuti guarda per 20 secondi qualcosa a circa 6 metri (20 piedi) di distanza per rilassare i muscoli degli occhi.\n• Porta lo schermo all'altezza degli occhi (basta qualche libro sotto il monitor o sollevare la sedia con i piedi appoggiati bene) e lascia che le spalle scendano giù lontano dalle orecchie.\n• Fai un giro lento di collo e spalle senza forzare fino al dolore e bevi un bicchiere d'acqua.\nSe il mal di testa è improvviso e violentissimo («mai sentito prima»), o accompagnato da febbre alta, rigidità del collo, difficoltà a parlare o a muovere un lato del corpo, o visione doppia, non aspettare consigli online: serve valutazione medica urgente.`,
    }),
  },
  /* ---------------- CUCINA E RICETTE VERE CON DOSI CORRETTE ---------------- */
  {
    id: "carbonara",
    topic: "ricetta della carbonara",
    action: "salto",
    match: (n) => questionScore(n, ["carbonara", "come fare la carbonara", "ricetta carbonara", "pasta alla carbonara"]),
    build: (p) => ({
      reply:
        `${p.kind === "buddy" ? "Bau, che profumino" : p.kind === "cookie" ? "Mi vengono i luccichini negli occhi" : "Miao, una delle mie preferite"}! Carbonara vera in 4 passi (per 2 persone generose) — il segreto è non strapazzare l'uovo!\nIngredienti: 200 g di spaghetti (o rigatoni/mezze maniche), 100–120 g di guanciale (o pancetta tesa in alternativa), 2 tuorli + 1 uovo intero, 50 g di pecorino romano (o metà pecorino e metà parmigiano), pepe nero macinato fresco abbondante. Sale SOLO nell'acqua e pochissimo perché guanciale e pecorino salano già!\nProcedimento:\n1. Metti una pentola grande d'acqua a bollire (poco salata!). Taglia il guanciale a listarelle o cubetti non troppo sottili e fallo rosolare in una padella grande a fuoco medio-basso senza olio (o con un goccio d'olio) per 8–10 minuti: deve diventare croccantino fuori ma morbido dentro, non bruciato! Toglilo dal fuoco e tieni da parte un cucchiaio del suo grasso dorato.\n2. In una ciotola sbatti bene con una forchetta i 2 tuorli, l'uovo intero, il pecorino grattugiato e una macinata generosa di pepe: deve venire una crema densa.\n3. Quando la pasta è quasi al dente (toglila 1–2 minuti prima della fine della busta!) scolala conservando una tazzina d'acqua di cottura. Buttala nella padella tiepida fuori dal fuoco col guanciale (lascia che la padella non sia bollente o l'uovo diventa una frittata!).\n4. Versa la crema d'uovo e pecorino sulla pasta girando velocemente fuori fuoco, unendo 1–2 cucchiai dell'acqua di cottura calda finché diventa lucida e cremosa. Servi subito con un po' di pecorino e pepe in più!`,
      more:
        "I tre errori che rovinano una carbonara e come evitarli: 1) pasta troppo bollente messa nell'uovo dentro una padella sul fuoco vivo → l'uovo coagula e si fa la frittata: tieni sempre la padella FUORI dal fuoco e se necessario riscalda 10 secondi spostando via! 2) panna: non serve e non è nella ricetta originale; è l'amido dell'acqua di cottura + grasso del guanciale + formaggio che fanno l'emulsione vellutata! 3) l'acqua della pasta deve essere tiepida/liscia ma non acidula: meglio prendere l'acqua un attimo prima di scolare, mentre è limpida.",
    }),
  },
  {
    id: "aglio-olio",
    topic: "ricetta pasta aglio olio e peperoncino",
    action: "salto",
    match: (n) => questionScore(n, ["aglio e olio", "aglio olio", "pasta aglio", "aglio olio e peperoncino", "piatti veloci da fare", "cosa mangio stasera veloce"]),
    build: () => ({
      reply:
        `Spaghetti aglio, olio e peperoncino: 15 minuti e salvano qualsiasi sera! Per 2 persone servono: 200 g di spaghetti, 3–4 spicchi d'aglio, olio extravergine d'oliva buono (circa 4 cucchiai generosi), peperoncino (fresco o in polvere/peperoncino di Calabria, a piacere), prezzemolo fresco tritato e acqua di cottura.\n1. Porta a bollore la pentola d'acqua ben salata e butta gli spaghetti (tempo sulla confezione meno 1 minuto).\n2. Nel frattempo taglia l'aglio a lamelle sottili (non a pezzettini minuscoli che bruciano subito!). Mettilo in una padella larga coperta a filo da abbondante olio evo a fuoco dolce-medio: deve diventare dorato e trasparente, quasi a crema, NON marrone scuro (se brucia diventa amarissimo e devi rifarlo: buttarlo via e ricominciare costa meno!).\n3. Aggiungi il peperoncino nell'olio in fondo, solo un minuto prima di scolare, così sprigiona il profumo senza bruciare.\n4. Quando gli spaghetti sono al dente versali direttamente nella padella con un mestolino di acqua di cottura e salta tutto 30–40 secondi girando: l'amido lega l'olio formando una salsina cremosa! Spolvera di prezzemolo e portala in tavola.`,
    }),
  },
  {
    id: "cacio-e-pepe",
    topic: "ricetta cacio e pepe",
    action: "miagolio",
    match: (n) => questionScore(n, ["cacio e pepe", "ricetta cacio e pepe"]),
    build: () => ({
      reply:
        "Cacio e pepe sembra fatta di 3 ingredienti e infatti lo è — l'arte sta tutta nella temperatura!\nPer 2 persone: 200 g di tonnarelli o spaghetti (meglio tonnarelli o spaghetti quadrati!), 150–160 g di pecorino romano DOP grattugiato fine (fresco, non pre-grattugiato da busta che tende a fare grumi), pepe nero intero macinato al momento (circa 2 cucchiaini, tostato un 30 secondi in padella a secco finché non profuma!).\n1. Cuoci la pasta in acqua non troppo salata perché il pecorino salerà da padrone (per esempio usa una pentola più piccola con meno acqua: così hai acqua più ricca d'amido!).\n2. Metti il pecorino grattugiato in una ciotola grande (o tegame tiepido, NON bollente) e uniscilo pian piano con qualche cucchiaio dell'acqua di cottura calda NON bollente, mescolando con la frusta finché non viene una crema liscia e soda.\n3. Trasferisci la pasta in quella ciotola (lasciando scolare via il fuoco — tutto fuori dai fornelli o il formaggio si scioglie in fili collosi!). Mescola energicamente con la pinza/posate aggiungendo altri cucchiai d'acqua calda un po' per volta finché ogni pasta è avvolta nella crema lucida. Gira ancora 20 secondi a 'mantecare' e servi subito, bollente e filante!",
    }),
  },
  {
    id: "pesto-genovese",
    topic: "ricetta pesto alla genovese",
    action: "salto",
    match: (n) => questionScore(n, ["pesto alla genovese", "pesto fatto in casa", "come fare il pesto", "ricetta del pesto", "pesto basilico"]),
    build: () => ({
      reply:
        `Fare il pesto in casa profuma tutta la cucina d'estate! Per circa 4 porzioni di pasta ti servono: 50 g di foglie di basilico fresco verissimo (lavato e asciugato tamponando piano, non strofinandolo che fa il nero), 30 g di pinoli (freschi!), 1 piccolo spicchio d'aglio senza anima verde interna se ti dà fastidio, 70 g di parmigiano grattugiato + 20 g di pecorino (oppure 90 g di solo parmigiano se vuoi un gusto più morbido), un pizzico di sale grosso e circa 100 ml di olio extravergine d'oliva buono (il pesto deve essere morbido, non una purea secca né una zuppa!).\nProcedimento:\n• Il nemico numero 1 del pesto verde è il calore che lo ossida e lo scurisce. Tieni la ciotola del frullatore a immersione fresca o sciacquale lama sotto acqua fredda prima di partire.\n• Metti nel mortaio (il vero metodo tradizionale a mano) o nel frullatore basilico e sale con un po' di olio: trita a impulsi brevi e non lunghi continui che scaldano le lame, aggiungendo pinoli e aglio, poi i formaggi e infine l'olio a filo fino a ottenere una crema verde brillante e omogenea.\n• Non cuocerlo MAI sul fuoco! Mettilo direttamente in una ciotola grande con un cucchiaio d'olio e 2–3 cucchiai di acqua di cottura della pasta ben al dente (trenette, trofie, linguine, spaghetti — magari con patate a cubetti e fagiolini lessati nella stessa pentola!), unisci la pasta e gira velocemente a mano senza farla friggere in padella calda.`,
    }),
  },
  {
    id: "tiramisu",
    topic: "ricetta tiramisù classico",
    action: "salto",
    match: (n) => questionScore(n, ["tiramisu", "tiramisù", "ricetta tiramisù", "dolce al cucchiaio", "dessert facile per cena"]),
    build: () => ({
      reply:
        `Tiramisù di quelli veri, cremoso e che non affoga nei liquidi! Ti do la versione classica e sicura per 4–6 persone (ingredienti per una teglia da circa 20×30 cm):\n• 5 uova freschissime (se la servi a bambini, anziani o persone immunodepresse usa uova pastorizzate o preparane una variante con panna montata e 500 g di mascarpone + zucchero a velo!).\n• 450–500 g di mascarpone a temperatura ambiente e 100–120 g di zucchero semolato (per i tuorli) — dosi precise: 5 tuorli con 80–90 g di zucchero e 450 g mascarpone, 5 albumi montati con 30–40 g di zucchero a fine montaggio.\n• 250 ml circa di caffè espresso moka (o macchina, NON bollente ma tiepido!) leggermente zuccherato se ti piace più dolce, 1 cucchiaio di liquore al caffè o Marsala solo se vuoi e per adulti (senza è buonissimo lo stesso!).\n• 300 g di savoiardi (o pavesini, che sono più morbidi).\n\nPreparazione:\n1. Fai il caffè e lascialo raffreddare nella sua caffettiera o tazza.\n2. Monta i tuorli con lo zucchero (80–90 g) con le fruste elettriche finché diventano chiari, spumosi e si allargano un po'; aggiungi il mascarpone a cucchiaiate incorporate poco alla volta aiutandoti con una spatola dal basso verso l'alto, delicatamente per non smontarlo e non farlo venire liquido. Se usi gli albumi, montali a neve ben ferma con una presina di sale e i restanti 30–40 g di zucchero, e incorporali alla crema di mascarpone SEMPRE mescolando piano dal basso verso l'alto.\n3. Componi la prima fila: intingi i savoiardi nel caffè TIEPOLO una sola immersione velocissima per lato (mezzo secondo, non immergerli fino al midollo o sott'acqua!). Disponili in uno strato sul fondo della teglia.\n4. Spalma metà crema sopra e livella. Fai una seconda fila di savoiardi intinti velocemente nel caffè e copri con tutta la restante crema, livellando bella liscia.\n5. Metti la teglia IN FRIGORIFERO per almeno 4 ore (anche tutta la notte: più riposa e più si solidifica e i sapori si sposano!). Spolvera abbondante cacao amaro in polvere setacciato SOLO poco prima di portarlo in tavola così resta asciutto e profumato.`,
    }),
  },
  {
    id: "ciambellone-yogurt",
    topic: "ricetta ciambellone allo yogurt",
    action: "miagolio",
    match: (n) => questionScore(n, ["torta allo yogurt", "ciambellone", "torta facile senza bilancia", "torta per colazione", "torta semplice da fare"]),
    build: () => ({
      reply:
        `La torta allo yogurt dosata col bicchiere dello yogurt è il salvagente per chi non ama stare coi grammi precisi al millimetro! Ti serve uno yogurt bianco intero o greco da 125 g (o un vasetto da circa 125 g come misurino, e lascialo pulito da gustare prima: quel vasetto vuoto è il tuo cucchiaio-misura!).\nIngredienti: 1 vasetto di yogurt bianco (125 g), 3 vasetti di farina 00, 2 vasetti di zucchero (o 1,5 se non la ami troppo dolce), mezzo vasetto di olio di semi (delicato!), 3 uova, 1 bustina di lievito per dolci (16 g) e la buccia grattugiata di un limone non trattato (o un cucchiaino di essenza di vaniglia).\nProcedimento:\n1. Scalda il forno statico a 180 °C (ventilato 170 °C) e imburra e infarina uno stampo per ciambella da circa 22–24 cm (o la teglia da plumcake medio).\n2. Con le fruste sbatti le 3 uova con lo zucchero per 3–4 minuti finché il composto diventa più chiaro e spumoso. Aggiungi lo yogurt e l'olio e mescola ancora poco, poi unisci la buccia del limone.\n3. Setaccia o unisci la farina col lievito poco per volta mescolando dal basso verso l'alto con una spatola finché non spariscono i grumi (non sbattere all'infinito dopo aver messo la farina!).\n4. Versa l'impasto nello stampo e inforna a 180 °C per circa 35–40 minuti (per uno stampo ciambellone controlla anche solo la punta di un coltello o stecchino in fondo: deve uscire asciutto!). Se dopo 25 minuti è già troppo scura sopra coprila con un foglio di carta alluminio. Sforna, lascia raffreddare 10 minuti prima di sformarla su una gratella e spolverizzala con zucchero a velo!`,
    }),
  },
  {
    id: "pizza-teglia",
    topic: "pizza in teglia fatta in casa",
    action: "salto",
    match: (n) => questionScore(n, ["pizza in teglia", "pizza fatta in casa", "impasto della pizza", "pizza in casa", "impasto pizza"]),
    build: () => ({
      reply:
        `Pizza morbida in teglia per 4 persone (circa 1 teglia da forno rettangolare 30×40 cm, non troppo sottile e non gommone):\nIngredienti: 500 g di farina per pizza o farina 00 (o 400 g 00 + 100 g manitoba, che dà più struttura), 325 ml di acqua tiepida (65% di idratazione: morbida ma non impossibile da lavorare), 6–8 g di sale fine, 1 cucchiaio di olio extravergine d'oliva, lievito di birra fresco 4 g oppure lievito secco in granuli 1,5–2 g (NON confondere col lievito per dolci!).\nProcedimento:\n1. Sciogli il lievito in circa metà dell'acqua tiepida (tiepida vuol dire come la mano, non calda che ammazza il lievito!). In una ciotola unisci farina e l'altra acqua, aggiungi il sale e il lievito disciolto e infine l'olio: mescola a mano con energia per 3 minuti finché non forma un impasto uniforme (non deve essere liscio perfetto appena fatto, rilassandosi poi sì).\n2. Copri la ciotola con pellicola trasparente o canovaccio bagnato strizzato e lasciala lievitare a temperatura ambiente circa 20 °C per 2 ore, poi raccoglila bene a pagnotta con un paio di pieghe, ungila leggermente e lasciala lievitare altre 2 ore (o mettila in frigo in un contenitore alto per 16–24 ore e toglila fuori 3 ore prima di stenderla: così lievita più piano e digerisci molto meglio!).\n3. Condimento semplice che non bagna: stendi sulla teglia oliata schiacciando dolcemente con le dita (non con il mattarello che sbatte via tutta l'aria delle bollicine!), lasciando il bordo alto più pieno. Stendi passata di pomodoro ben salata con un filo d'olio e 1 o due cucchiai di sugo in meno del solito perché non si voglia acquosa. Fai lievitare nella teglia altri 20–30 minuti.\n4. Cuoci nel forno già ben caldo a 220 °C (statico): mettila sul ripiano basso per i primi 12–15 minuti in modo che il fondo si dori bene; poi estrai la teglia con delicatezza, distribuisci la mozzarella a cubetti ben strizzata dall'acqua (o fior di latte asciutto) e rimettila 5–7 minuti più in alto finché il bordo è dorato e il formaggio fonde. Fai riposare 3–4 minuti prima di tagliarla!`,
    }),
  },
  {
    id: "risotto-base",
    topic: "ricetta base del risotto",
    action: "miagolio",
    match: (n) => questionScore(n, ["risotto", "come fare il risotto", "risotto alla milanese", "risotto ai funghi", "risotto semplice", "riso in pentola risotto"]),
    build: () => ({
      reply:
        "Il risotto vero nasce dalla cottura del riso CHE RILASCIA L'AMIDO mescolato a brodo caldo: non è riso bollito che poi si condisce!\nPer 4 persone prendi 320–350 g di riso adatto (Carnaroli per risotti cremosi che reggono bene, Arborio se non lo trovi), 1 litro circa di brodo vegetale o di carne tenuto BOLLENTE in un tegame a parte, 1 cipolla piccola (o scalogno) tritata finissima, 60–80 g di burro + olio evo, vino bianco secco ½ bicchiere (circa 60 ml), 70–80 g di parmigiano reggiano grattugiato fresco.\n1. In una casseruola larga soffriggi dolcemente la cipolla con un filo d'olio e metà del burro finché è trasparente senza bruciare.\n2. Aggiungi il riso crudo e fallo tostare 1–2 minuti girando: i chicchi diventano leggermente traslucidi ai bordi ma restano bianchi in mezzo.\n3. Sfuma col vino bianco e fai evaporare l'alcol a fuoco vivace (sulle pentole a induzione a tavola: quando non senti più odore pungente di alcool!).\n4. Abbassa a fuoco medio e copri di brodo caldo un mestolo alla volta: mescola e non lasciare mai che si asciughi completamente prima di rimettere liquido, ma nemmeno che sembri una zuppa! Cuoci il tempo indicato sulla confezione (circa 16–18 minuti secondo varietà), girando spesso. Sala poco alla fine perché il parmigiano salerà.\n5. FUORI DAL FUOCO, quando il riso è morbido fuori ma ancora leggermente consistente al cuore, fai la mantecatura: aggiungi il burro rimanente a pezzetti freddi e il parmigiano, scuoti e gira energicamente il tegame 1–2 minuti finché diventa ondoso e cremoso. Servi subito!",
    }),
  },
  {
    id: "pollo-forno",
    topic: "cuocere pollo al forno sicuro e morbido",
    action: "miagolio",
    match: (n) => questionScore(n, ["pollo al forno", "cosce di pollo", "petto di pollo al forno", "come cuocere il pollo", "pollo intero al forno"]),
    build: () => ({
      reply:
        "Il pollo in forno viene secco solo quando lo cucini troppo o a temperatura sbagliata per quel taglio!\nPer 4 persone: 8 sovracosce (o 1,2 kg di pezzi con osso), 2 patate grandi (o 500 g) a pezzi, 4 cucchiai d'olio evo, sale, pepe, rosmarino, aglio a spicchi interi e un goccio di vino bianco o brodo.\n• Per le sovracosce/cosce con pelle (che restano morbide grazie al grasso della pelle!): condiscile bene con olio, sale e rosmarino sotto la pelle. Disponile in una teglia leggermente oliata pelle in su, circondate dalle patate a spicchi condite a loro volta con olio e sale (non ammucchiarle troppo fitte o stufano invece di dorarsi!).\n• Inforna a 190–200 °C statico ben caldo per 40–50 minuti. Controlla che il fondo delle patate sia cotto girandole a metà cottura.\n• Come capire che il pollo è pronto e SICURO: trafiggi il punto più spesso (evitando di toccare l'osso col coltello, o usa un termometro da cucina che è il top): il succo che esce deve essere trasparente e non rosa sangue e la carne vicino all'osso non deve essere ancora rosa cruda. Se hai un termometro a sonda, la temperatura sicura al centro è almeno 74 °C.\n• Lascia riposare i pezzi 5 minuti fuori dal forno sotto un foglio di alluminio coperto alla leggera prima di servire: i succhi si distribuiscono e la carne è più succosa.",
      more:
        "Il petto di pollo è molto più magro delle cosce e quindi si secca in un lampo: va messo a fettine o filetti spessi non più di 2 cm a circa 180–190 °C per soli 18–22 minuti (non 45 minuti!) e preferibilmente marinato per 30 minuti prima in olio, succo di limone, sale, erbe aromatiche e un cucchiaio di yogurt o paprika che lo proteggono dall'essiccarsi!",
    }),
  },
  {
    id: "minestrone-vello",
    topic: "minestrone e vellutata di verdure",
    action: "fusa",
    match: (n) => questionScore(n, ["minestrone", "vellutata", "zuppa di verdure", "passato di verdure", "come fare il minestrone"]),
    build: () => ({
      reply:
        "Una buona vellutata di verdure è un abbraccio caldo e l'hai pronta in 30 minuti con quello che c'è nel cassetto della verdura!\nBase per 4 ciotole generose: 1 patata media (è lei che fa la cremosità naturale senza panna!), 2 carote, 2 zucchine o 300 g di verdure miste a pezzi (porri, spinaci freschi o surgelati, broccoli, sedano, finocchi vanno benissimo, metà cavolfiore, o 300 g di zucca di stagione), 1 cipolla o porro tagliato sottile, 1 cucchiaio di olio evo, brodo caldo (vegetale o dado leggero, quantità: circa 600–800 ml fino a coprire a malapena le verdure, meglio metterne meno all'inizio e aggiungerne dopo se vuoi che sia più liquida!).\n1. In una pentola capiente fai appassire dolcemente la cipolla con l'olio e qualche cucchiaio d'acqua per 5 minuti (non farla bruciare).\n2. Metti le verdure tagliate a pezzi grossolani non microscopici (così non diventano poltiglia prima di cuocersi tutte) e mescolale 2 minuti con la cipolla.\n3. Copri con il brodo caldo fino al livello delle verdure e cuoci a fuoco medio con il coperchio semi-socchiuso per 20–25 minuti, finché la patata si schiaccia schiacciandola con la forchetta.\n4. Per la vellutata frulli tutto con il minipimer direttamente nella pentola (levando prima dal fuoco o inclinandolo piano senza schizzi pericolosi bollenti!), assaggiando di sale e aggiungendo olio a crudo sulle ciotole. Se la vuoi più rustica lascia una parte delle verdure a pezzi prima di frullare il resto e riunirle. Buonissima con crostini caldi di pane tostato con un filo d'olio e pepe!",
    }),
  },

  /* ---------------- CASA, BOLLETTE, PULIZIE, CONTRATTI E SOLDI ---------------- */
  {
    id: "bollette-luce-gas",
    topic: "bollette luce e gas, consumi e risparmio",
    action: "nessuna",
    match: (n) => questionScore(n, ["bollette luce", "bolletta elettrica", "bolletta gas", "kwh", "kilowattora", "risparmiare energia in casa", "cosa consuma di piu", "potenza kw vs consumo"]),
    build: () => ({
      reply:
        "Capire una bolletta non serve solo per risparmiare, serve a non prendere bidoni quando cambi offerta!\n• kW (kilowatt) è la POTENZA istantanea: cioè quanta energia un apparecchio usa 'in un dato momento' (per esempio una lavatrice che assorbe 2 kW quando scalda l'acqua).\n• kWh (kilowattora) è l'ENERGIA consumata col tempo, ed è quello che paghi! Formula magica: kWh = potenza in kW × ore di funzionamento. Esempio: un ferro da stiro da 2.000 W (= 2 kW) usato per 30 minuti (0,5 ore) consuma 2 × 0,5 = 1 kWh. Se la tua tariffa energia pura sta intorno ai 25 centesimi a kWh, quell'ora e mezza... anzi quei 30 minuti ti costano circa 25 centesimi di energia (più quote fisse e imposte che trovi in bolletta!).\n• Chi consuma tanto sono gli apparecchi che fanno CALORE: phon, forno, forno a microonde, lavatrice a 60 °C, asciugatrice, scaldabagno, condizionatore d'estate.\n• Invece i 'falsi consumi' dispositivi in stand-by spesso non sono il motivo delle bollette di 200 euro, ma spegnere del tutto le ciabatte quando non servono e lavare a 30 °C aiuta davvero.",
    }),
  },
  {
    id: "pulizie-e-muffa",
    topic: "pulizie in casa, calcare e muffa",
    action: "miagolio",
    match: (n) => questionScore(n, ["calcare", "muffa in casa", "pulire il bagno", "pulizie di primavera", "vetri che non si sporcano", "piastrelle opache", "odore di umidità", "lavatrice sporca"]),
    build: () => ({
      reply:
        `La prima regola della pulizia seria vale più di qualsiasi prodotto costoso: non mescolare MAI candeggina (ipoclorito) con aceto, ammoniaca o anticalcare! Insieme producono gas tossici che irritano fortemente occhi e polmoni. Tienili separati e tieni sempre una finestra aperta mentre pulisci.\nPoi tre rimedi che funzionano davvero per problemi comuni:\n• Calcare su rubinetti, doccia e macchinetta del caffè: usa l'acido citrico (in polvere, diluito in acqua calda secondo dosi sulla confezione — è naturale e non lascia puzza) oppure un anticalcare specifico per quella superficie. NON versare aceto o acidi forti sulla marmo o pietra naturale: li incide e li opaca per sempre!\n• Umidità e muffa dietro mobili o sui muri freddi: la muffa nasce dove l'aria umida tocca una parete fredda e gocciola condensa. La mossa pratica quotidiana è aprire le finestre in largo per 5–10 minuti a 'corrente' mattina e sera invece di lasciare le finestre socchiuse per 2 ore (che riscalda poco e raffredda le pareti facendo entrare l'umidità esterna quando piove!) e tirare fuori i mobili di 5–8 cm dalle pareti esterne.\n• Bagno e vetri: passa dopo l'ultimo utilizzo la doccia con un tergivetro scopa in 30 secondi e il calcare non attacca quasi più.`,
      more:
        "Per la lavatrice che puzza: svuota il cassetto del detersivo e lavalo sotto acqua corrente, pulisci il pannello di gomma tra oblò e cestello dove si annidano peli e sapone vecchio, e fai un ciclo a vuoto ad alta temperatura (60–90 °C) ogni tanto con un specifico disincrostante per lavatrici o lasciando lo sportello leggermente aperto dopo ogni bucato ad asciugare. Consiglio extra di buon senso: non riempire il dispenser di detersivo liquido troppo ('più ne metto e più è pulito' è falso: il troppo detersivo resta nei tessuti e lascia la cartella di sporco!).",
    }),
  },
  {
    id: "affitto-contratti",
    topic: "affitto casa, cauzione e cambio contratto",
    action: "miagolio",
    match: (n) => questionScore(n, ["contratto di affitto", "caparra", "cauzione affitto", "caparra affitto", "proprietario casa", "casa in affitto", "residenza e domicilio", "differenza residenza"]),
    build: () => ({
      reply:
        "Trovare casa è bellissimo ma leggere bene i numeri prima di firmare ti risparmia grane nere!\n• Cauzione (o deposito cauzionale): in Italia per legge la caparra confirmatoria/cauzione per l'affitto di un immobile residenziale non può essere fissata a una somma superiore a tre mensilità di canone (questo è un limite scritto nella legge 392/1978 modificata dalla legge 431/1998). Diffida di richieste di 6 mesi anticipati chieste a chi non ha garanzie tradizionali se non è valutata bene la situazione. La cauzione serve a coprire danni non normali o canoni non pagati, NON ad anticipare automaticamente l'ultimo mese di affitto se il contratto non lo prevede espressamente (quella è un'altra cosa chiamata canone anticipato!).\n• Sotto contratto: leggi durata (i tipici contratti residenziali sono 4 anni rinnovabili 4+4, oppure transitori per motivi specifici non inventati, con durata compresa tra 1 e 18 mesi e registrazione specifica), chi paga le spese ordinarie di condominio e come (es. forfait mese con conguaglio annuale sui consumi reali con fatture/ripartizione del condominio).\n• Prima di entrare: fai FOTO e video datati a tutto (pareti, infissi, mobili, fornelli, contatori per la lettura dei numeri iniziali di luce e gas) e fai firmare un verbale di consegna delle chiavi. Fatti registrare il contratto all'Agenzia delle Entrate (l'obbligo della registrazione entro 30 giorni è del locatore proprietario, normalmente a sue spese a meno di diverso accordo legale scritto).",
      more:
        "Residenza e domicilio non sono sinonimi a livello legale in Italia (anche se poi spesso coincidono!): la residenza è il luogo di abituale dimora — cioè dove vivi davvero la maggior parte del tempo ed è quella che si chiede all'Anagrafe del Comune — mentre il domicilio è il luogo che stabilisci per i rapporti giuridici e per ricevere notifiche o contenziosi. Puoi avere residenza a Bologna e domicilio professionale/commerciale a Milano, ma la residenza anagrafica va sempre nei luoghi della tua vita reale.",
    }),
  },
  {
    id: "spid-cie",
    topic: "SPID, CIE e identità digitale",
    action: "miagolio",
    match: (n) => questionScore(n, ["cos e spid", "spid cos e", "carta d identita elettronica", "cie come funziona", "come prendere lo spid", "differenza spid e cie"]),
    build: () => ({
      reply:
        "SPID e CIE sono i due modi più usati in Italia per entrare online nei siti della Pubblica Amministrazione (INPS, Agenzia delle Entrate, Fascicolo Sanitario, Comuni, università...) senza dover dimostrare la tua identità ogni volta mandando la carta d'identità.\n• SPID (Sistema Pubblico di Identità Digitale) è un nome utente e una password forte associati a un secondo fattore di sicurezza (codice sul telefono o app) gestito da gestori privati riconosciuti e accreditati dall'AgID (puoi trovare l'elenco dei provider pubblici sul sito spid.gov.it). Si richiede online e serve un riconoscimento di persona (dal vivo o video riconoscimento). Funziona anche su telefono e PC.\n• CIE (Carta d'Identità Elettronica) è la tessera fisica della carta d'identità moderna con chip: per usarla come 'SPID della carta' sul PC serve un lettore di smart card (oppure tramite app CieID e smartphone con lettore NFC compatibile in molti casi per collegarsi via NFC)! In più la CIE fisica ti serve anche come documento per viaggiare.\nSe non hai urgenza immediata di un ufficio, verifica sempre le procedure sul sito ufficiale spid.gov.it o cieid.gov.it e non inserire mai PIN o credenziali su link arrivati da SMS strani.",
    }),
  },
  {
    id: "risparmio-soldi",
    topic: "organizzare i soldi e risparmiare senza privazioni",
    action: "miagolio",
    match: (n) => questionScore(n, ["come risparmiare soldi", "arrivo a fine mese", "mettere via i soldi", "gestire uno stipendio", "budget personale", "non riesco a risparmiare"]),
    build: () => ({
      reply:
        `Risparmiare non significa diventare tristi e non comprarsi mai niente: significa decidere prima dove vanno i soldi invece di scoprirlo il 20 del mese con il conto corrente scoperto! Prova questo sistema semplice da fare in 20 minuti:\n1. Fotografia un mese reale: prendi le ultime 4 settimane del conto o delle app di pagamento e dividi ogni uscita in tre colonne: Spese fisse essenziali (affitto/mutuo, bollette, trasporti lavoro, spesa alimentare base), Spese di piacere/vita (uscite, vestiti, delivery, svago) e Spese 'a sorpresa ricorrenti' (piccole spese non previste o abbonamenti che non ricordavi nemmeno di avere!).\n2. Separa il risparmio all'inizio, non con quel che avanza: anche 30–50 € automatici il giorno in cui arriva lo stipendio verso un conto secondario o salvadanaio valgono 10 volte più dei 10 € che 'forse avanzeranno' il giorno 28.\n3. Usa i 7 giorni di riflessione per gli acquisti non urgenti sopra una soglia che scegli tu (per esempio 50 €): li annoti nella lista dei desideri e se dopo 7 giorni non ci stai nemmeno pensando, non era un vero desiderio ma un impulso!`,
      more:
        "La regola indicativa 50-30-20 (50% per le necessità, 30% per piaceri e svago, 20% per risparmio e fondo di emergenza) è uno schema didattico carino, ma non un giudizio: se l'affitto in città si mangia il 50% e passa non devi sentirti in colpa, si parte dalla propria situazione vera e si cerca prima il primo piccolo obiettivo (per esempio un fondo di emergenza pari a una o due mensilità essenziali). Controllare una volta al mese e non punirsi se un mese costa di più funziona molto meglio dei piani da monaco che durano 5 giorni!",
    }),
  },

  /* ---------------- SCIENZA, SPAZIO, MONDO, STORIA, GEOGRAFIA ---------------- */
  {
    id: "velocita-luce",
    topic: "velocità della luce e tempo luce",
    action: "salto",
    match: (n) => questionScore(n, ["velocita della luce", "quanto e veloce la luce", "anni luce", "che cos e un anno luce"]),
    build: () => ({
      reply:
        "La velocità della luce nel vuoto è di circa 299.792 chilometri al secondo — cioè quasi 300.000 km al secondo! Per farti capire quanto è assurda: in un solo secondo la luce farebbe circa 7 volte e mezzo il giro completo della Terra all'altezza dell'equatore!\nUna curiosità fondamentale per non confondersi: l'anno luce NON è un tempo, è una DISTANZA! È lo spazio che la luce percorre in un anno intero, circa 9.460 miliardi di chilometri (o meglio 9,46 milioni di milioni). La luce del Sole impiega circa 8 minuti e 20 secondi ad arrivare alla Terra: quindi quando guardiamo il Sole (senza mai guardarlo direttamente! soprattutto con gli strumenti ottici si rischia di perdere la vista) stiamo vedendo la sua luce di 8 minuti e 20 secondi fa. Ecco una cosa che fa effetto: se qualcuno ci guardasse da un pianeta distante 10 anni luce con un telescopio superpotente, vedrebbe noi com'eravamo 10 anni fa, non come siamo adesso!",
    }),
  },
  {
    id: "sistema-solare",
    topic: "pianeti del Sistema Solare e Luna",
    action: "salto",
    match: (n) => questionScore(n, ["pianeti del sistema solare", "ordine dei pianeti", "quanti pianeti", "sistema solare", "quanto e distante la luna", "distanza della luna", "plutone non e un pianeta", "perche plutone non"]),
    build: () => ({
      reply:
        "Partendo dal Sole più vicino e andando verso l'esterno, i 8 pianeti del nostro Sistema Solare in ordine esatto sono: 1) Mercurio, 2) Venere, 3) Terra, 4) Marte, 5) Giove, 6) Saturno, 7) Urano e 8) Nettuno (piccolo trucco mnemonico che usiamo da bambini: «Mia Zia Frugherà Juke-Box Su Una Nave» — oppure semplicemente ricordare che i primi 4 sono pianeti rocciosi più piccoli e gli ultimi 4 giganti gassosi o ghiacciati!).\nE Plutone? Dal 2006 l'Unione Astronomica Internazionale lo classifica come pianeta nano perché orbita nella fascia di Kuiper insieme ad altri oggetti simili e non ha 'ripulito' la sua zona orbitale da altri corpi simili, pur essendo una palla rotonda ben riconoscibile.\nLa Luna dista in media dalla Terra circa 384.400 km — dentro quella distanza ci starebbero allineati più o meno tutti gli altri pianeti messi uno dopo l'altro, seppur di poco di sforo sui diametri in fila!",
    }),
  },
  {
    id: "fasi-luna",
    topic: "perché la Luna cambia fase",
    action: "miagolio",
    match: (n) => questionScore(n, ["fasi della luna", "perche la luna cambia", "luna crescente luna calante", "perche vediamo la luna", "eclissi di luna", "luna piena come mai"]),
    build: () => ({
      reply:
        "Molti credono che le fasi della Luna dipendano dall'ombra della Terra — non è così (l'ombra della Terra che entra sulla Luna è invece un'eclissi di Luna, rara!).\nLe fasi nascono semplicemente dal fatto che la Luna gira intorno a noi una volta circa ogni 29,5 giorni (un mese sinodico): mezza Luna è illuminata dal Sole in qualsiasi momento, ma vedendola noi da Terra da angolazioni diverse vediamo più o meno di quella parte illuminata!\nCosì la luna nuova è tra noi e il Sole (abbiamo illuminata la faccia che non vediamo), poi viene la fase di falce crescente («crescente» perché si vede in cielo la sera e cresce fino alla mezzaluna di quadratura e poi al piena il 14–15 giorno circa), poi falce calante che si vede prima all'alba, fino a ricominciare il giro. La parte nera non sparisce nel nulla: c'è sempre, è solo la sua ombra sul suo stesso globo che non riceve luce diretta dal Sole in quel punto.",
    }),
  },
  {
    id: "stagioni-giorno",
    topic: "perché ci sono il giorno, la notte e le stagioni",
    action: "miagolio",
    match: (n) => questionScore(n, ["perche ci sono le stagioni", "come funzionano le stagioni", "giorno e notte perche", "rotazione della terra", "rivoluzione della terra", "equinozio solstizio"]),
    build: () => ({
      reply:
        "Sono due movimenti diversi della Terra, non confondiamoli:\n• Il GIORNO e la NOTTE nascono perché la Terra GIRA SU SE STESSA da ovest verso est in poco meno di 24 ore (esattamente 23 ore, 56 minuti e 4 secondi rispetto alle stelle lontane — le cosiddette 24 ore sono rispetto al Sole!).\n• Le STAGIONI e l'ANNO nascono perché la Terra GIRA INTORNO AL SOLE in circa 365 giorni e un quarto (per questo ogni 4 anni sommiamo un giorno a febbraio!) e perché il suo asse non sta dritto in verticale ma è inclinato di circa 23,5 gradi rispetto al piano dell'orbita!\nNon è che d'estate siamo più vicini al Sole: l'Europa e l'Italia d'estate hanno l'estate proprio perché il nostro emisfero è rivolto più direttamente verso il Sole (i raggi arrivano più a picco e le giornate durano di più, dando più calore). Mentre noi abbiamo estate, a Sydney e in Sudamerica hanno inverno!",
    }),
  },
  {
    id: "cielo-azzurro",
    topic: "perché il cielo è azzurro e tramonto rosso",
    action: "salto",
    match: (n) => questionScore(n, ["cielo e azzurro", "perche il cielo e blu", "perche il tramonto e rosso", "colore del cielo"]),
    build: (p) => ({
      reply:
        `La luce bianca del Sole sembra incolore ma contiene in realtà tutti i colori dell'arcobaleno insieme, cioè onde luminose di lunghezze d'onda diverse! Quando arriva nell'atmosfera urta contro le molecole di azoto e ossigeno che sono MOLTO più piccole della lunghezza d'onda della luce.\nQueste molecole piccolissime diffondono molto più facilmente le onde corte della luce (che sono blu e viola) rispetto a quelle lunghe (rosso, arancione e giallo) che passano quasi indisturbate dritte: questo fenomeno si chiama diffusione di Rayleigh, dal fisico che l'ha studiato. Quindi la luce blu viene sparsa un po' ovunque nel cielo e ci arriva agli occhi da tutte le direzioni: ecco perché guardando il cielo non dove c'è il Sole lo vediamo azzurro!\nE al tramonto? La luce passa attraverso uno strato d'aria molto più spesso perché arriva rasente all'orizzonte: così il blu viene diffuso via prima e lungo il percorso riescono ad arrivare direttamente ai tuoi occhi soprattutto i rossi e gli arancioni caldi. ${sound(p).tail}`,
    }),
  },
  {
    id: "fotosintesi",
    topic: "cos'è la fotosintesi",
    action: "miagolio",
    match: (n) => questionScore(n, ["fotosintesi", "come fanno le piante", "piante producono ossigeno", "clorofilla cos e"]),
    build: () => ({
      reply:
        `La fotosintesi clorofilliana è il modo geniale con cui le piante verdi fabbricano il loro cibo usando la luce del sole! Usano tre ingredienti che prendono dal mondo intorno: acqua dalle radici nel terreno, anidride carbonica (CO₂) dall'aria che entra da piccoli pori sulle foglie, e energia luminosa catturata dal pigmento verde delle foglie, la clorofilla (che è contenuta in piccolissime strutture dentro le cellule chiamate cloroplasti).\nLa magia chimica trasforma acqua e anidride carbonica in glucosio (uno zucchero semplice, che è la loro energia e serve a farle crescere, far fiori, frutti e semi) e rilascia ossigeno (O₂) nell'aria come prodotto di scarto — lo stesso ossigeno che noi animali respiriamo! Per questo foresta e mare con alghe e fitoplancton sono così importanti per l'aria che respiriamo: non solo le grandi foreste producono ossigeno, una buona parte la fanno anche gli organismi microscopici negli oceani.`,
    }),
  },
  {
    id: "gravita",
    topic: "cos'è la gravità",
    action: "miagolio",
    match: (n) => questionScore(n, ["gravita", "perche cadiamo", "perche le cose cadono", "accelerazione di gravita", "9 81"]),
    build: () => ({
      reply:
        "La gravità è l'attrazione reciproca che esiste fra tutti i corpi che hanno massa: più un corpo è massiccio e più è grande la sua forza gravitazionale. La Terra attira noi e le mele che cadono dall'albero — e noi attiriamo a nostra volta la Terra verso di noi con la stessa identica forza, solo che essendo la Terra enormemente più massiccia non se ne accorge per niente mentre noi cadiamo!\nSulla superficie della Terra la forza di gravità ci 'tira' verso il centro facendo cadere gli oggetti con un'accelerazione media di circa 9,81 m/s²: tradotto in parole semplici, in assenza di aria che frena ogni secondo che cade un oggetto aumenta la sua velocità verso terra di circa 9,8 metri al secondo! Per questo in vuoto assoluto — dove non c'è resistenza dell'aria — una piuma e una palla di piombo lasciate cadere insieme arrivano in fondo ESATTAMENTE nello stesso istante!",
      more:
        "Il genio di Isaac Newton (che pubblicò la sua legge della gravitazione universale nel 1687) fu di capire che la forza che tira giù una mela che cade in un campo inglese è la STESSA forza che tiene la Luna in orbita attorno alla Terra e i pianeti attorno al Sole. La Luna non 'fluttua sospesa senza peso', anzi sta continuamente cadendo verso la Terra, ma viaggia così veloce di lato (~1 km al secondo!) che continua a mancare la Terra girando intorno: è come lanciare una palla così forte da farle fare una curva che continua a girare attorno al mondo!",
    }),
  },
  {
    id: "buchi-neri",
    topic: "cosa sono i buchi neri",
    action: "miagolio",
    match: (n) => questionScore(n, ["buco nero", "buchi neri", "orizzonte degli eventi", "cos e una stella", "nebulosa e supernova"]),
    build: () => ({
      reply:
        `Un buco nero non è un buco nel senso di una voragine vuota in una grana di formaggio: è una quantità enorme di materia compressa in uno spazio così minuscolo da produrre una gravità altissima. Vicino a un buco nero lo spazio e il tempo vengono curvati così tanto che oltre una certa linea — chiamata orizzonte degli eventi — nemmeno la luce, che è la cosa più veloce che esiste, riesce più a uscirne fuori! Per questo non lo vediamo direttamente, ma vediamo le sue tracce: le stelle vicine che gli girano attorno e il disco luminoso di gas che si riscalda miliardi di gradi prima di finirci dentro.\nCome nascono quelli 'normali' (stellar: di diverse volte la massa del Sole)? Quando una stella molto più massiccia del nostro Sole esaurisce il suo combustibile alla fine della sua vita e crolla sotto il proprio stesso peso, l'interno crolla così violentemente da dar vita a un buco nero (o a una stella di neutroni). Ne esistono anche di supermassicci — da milioni a miliardi di volte la massa del Sole — al centro di molte galassie, compresa la nostra Via Lattea che al suo centro ha Sagittario A (detto anche Sagittario A Star in inglese)!`,
    }),
  },
  {
    id: "anno-bisestile",
    topic: "perché esistono gli anni bisestili",
    action: "miagolio",
    match: (n) => questionScore(n, ["anno bisestile", "anni bisestili", "perche il 29 febbraio", "perche febbraio ha 28 giorni"]),
    build: () => ({
      reply:
        "Un anno astronomico — il tempo reale che la Terra impiega a fare un giro completo attorno al Sole — non dura esattamente 365 giorni secchi, ma circa 365 giorni e 6 ore (esattamente circa 365,2422 giorni solari medi!).\nSe usassimo soltanto 365 giorni di calendario ogni anno le stagioni scivolerebbero di circa un quarto di giornata all'anno: dopo 100 anni gli equinozi e la primavera sarebbero fuori posto di quasi un mese! Per recuperare quelle quasi 6 ore aggiungiamo un giorno extra a fine febbraio (il 29 febbraio) ogni 4 anni.\nMa siccome 6 ore in realtà è un po' troppo poco di 6 ore vere, la regola esatta introdotta col calendario gregoriano è precisissima: sono bisestili gli anni divisibili per 4, ECCETTO quelli divisibili per 100 che NON sono bisestili (come il 1700, 1800, 1900 e sarà il 2100), salvo quelli divisibili anche per 400 che sono bisestili (come il 2000)! Geniale e preciso.",
    }),
  },
  {
    id: "terremoto-sicurezza",
    topic: "cosa fare durante un terremoto",
    action: "nessuna",
    match: (n) => questionScore(n, ["cosa fare durante un terremoto", "terremoto cosa fare", "consigli terremoto", "perche ci sono i terremoti"]),
    build: () => ({
      reply:
        "Informarsi prima e avere le idee chiare è la cosa più utile (le indicazioni ufficiali di riferimento sono quelle del Dipartimento della Protezione Civile):\n• DURANTE la scossa resta lontano da vetri, finestre, armadi alti e oggetti che possono cadere. Se sei dentro mettiti subito sotto un tavolo robusto o in un vano porta, proteggendoti la testa e il collo con le braccia (mettersi sotto le scale o sotto balconi esterni è sconsigliato; in edifici più vulnerabili segui le indicazioni delle autorità locali).\n• NON prendere l'ascensore e NON correre in massa per le scale durante il tremore (puoi inciampare o scontrarti con le persone).\n• Se sei all'aperto spostati in una zona libera lontano da palazzi, facciate, alberi alti e linee elettriche.\n• NON usare accendini o accendi il gas dopo una forte scossa finché non hai controllato che non ci siano odore di gas o fughe, e rimani pronto per eventuali scosse di assestamento.\nCapire il 'perché': le placche della crosta terrestre si muovono lentissime schiacciandosi; quando l'attrito accumula troppa tensione, un blocco scivola improvvisamente lungo una faglia liberando energia in onde sismiche.",
    }),
  },
  {
    id: "continenti-oceani",
    topic: "continenti, oceani e geografia",
    action: "miagolio",
    match: (n) => questionScore(n, ["quanti continenti", "quali sono i continenti", "quali sono gli oceani", "quanti oceani", "oceano piu grande", "stato piu grande del mondo"]),
    build: () => ({
      reply:
        "Domande belle perché hanno una risposta che dipende un po' dal modello geografico usato a scuola in giro per il mondo — te la dico precisa così non cadi in trabocchetti!\n• Continenti: nella tradizione scolastica italiana si insegna di solito che i continenti sono 6: Europa, Asia, Africa, America (unita come un unico grande continente collegato!), Oceania e Antartide. Nei paesi di lingua inglese invece si contano spesso 7 continenti separando America del Nord e America del Sud.\n• Oceani: oggi si riconoscono generalmente 5 grandi oceani: Oceano Pacifico (di gran lunga il più grande e profondo — arriva a quasi 11.000 metri nella fossa delle Marianne!), Oceano Atlantico, Oceano Indiano, Oceano Artico (il più piccolo e ghiacciato al polo Nord) e Oceano Antartico (o Oceano Australe, intorno all'Antartide).",
    }),
  },
  {
    id: "primo-uomo-luna",
    topic: "data dello sbarco sulla Luna e storia essenziale",
    action: "salto",
    match: (n) => questionScore(n, ["primo uomo sulla luna", "armstrong luna", "anno caduta roma", "quando cade l impero romano", "quando inizio la prima guerra", "prima guerra mondiale date", "seconda guerra mondiale date", "rivoluzione francese data", "colombo 1492"]),
    build: () => ({
      reply:
        "Ecco delle pietre miliari della storia che vale sempre la pena avere a portata:\n• L'uomo arrivò sulla Luna per la prima volta con la missione Apollo 11: l'allunaggio avvenne il 20 luglio 1969 alle 20:17 (ora UTC) e il primo passo fu fatto da Neil Armstrong alle 20:56 UTC — cioè alle 2:56 del mattino del 21 luglio ora italiana! Con lui sulla Luna scese anche Buzz Aldrin, mentre Michael Collins orbitava intorno alla Luna.\n• La caduta tradizionale dell'Impero romano d'Occidente si fa coincidere con il 476 d.C. (quando Romolo Augustolo venne deposto da Odoacre), mentre l'Impero romano d'Oriente (Bizantino) durò molto di più, fino al 1453!\n• La prima guerra mondiale (Grande Guerra) fu dal 28 luglio 1914 all'11 novembre 1918 (armistizio). La seconda guerra mondiale durò dal 1° settembre 1939 (invasione tedesca della Polonia) al 2 settembre 1945 (resa formale del Giappone, dopo il cessate il fuoco europeo l'8 maggio 1945). E la Rivoluzione Francese iniziò il 14 luglio 1789 con la presa della Bastiglia!",
    }),
  },
  {
    id: "leonardo-davinci",
    topic: "Leonardo da Vinci e artisti italiani",
    action: "salto",
    match: (n) => (has(n, "cappella sistina") ? 0 : questionScore(n, ["leonardo da vinci", "chi era leonardo", "gioconda", "monna lisa", "monnalisa", "ultima cena di leonardo", "ultima cena leonardo"])),
    build: () => ({
      reply:
        "Leonardo da Vinci (Vinci, vicino a Firenze, 15 aprile 1452 – Amboise in Francia, 2 maggio 1519) non era solo un pittore: era anche scienziato, anatomista, ingegnere, disegnatore di macchine e urbanista del Rinascimento italiano. I due capolavori pittorici che quasi tutti conoscono sono La Gioconda (detta anche Monna Lisa, conservata al Louvre di Parigi) e L'Ultima Cena (un affresco dipinto nel refettorio di Santa Maria delle Grazie a Milano, sfortunatamente dipinto con una tecnica mista sperimentale che cominciò a degradarsi quasi subito!).\nLui scriveva nei suoi taccuini in caratteri 'speculari' letti allo specchio, studiava volo degli uccelli e corpi umani osservando con cura pazzesca la natura.\nSe per caso avevi dubbi su Michelangelo Buonarroti: fu lui a dipingere il soffitto della Cappella Sistina e Il Giudizio Universale a Roma, oltre ad essere uno dei più grandi scultori della storia (la Pietà in San Pietro e il David a Firenze sono suoi!).",
    }),
  },

  /* ---------------- VIAGGI, AUSTRIA/VIENNA E LINGUE ---------------- */
  {
    id: "bagaglio-a-mano",
    topic: "bagaglio a mano in aereo e cosa non metterci",
    action: "miagolio",
    match: (n) => questionScore(n, ["bagaglio a mano", "liquidi in aereo", "quanti liquidi si possono portare", "dimensioni bagaglio ryanair", "cosa non si puo portare in aereo"]),
    build: () => ({
      reply:
        `Per non avere sorprese al banco dei controlli aeroportuali tieni a mente la regola europea dei liquidi per il bagaglio a mano: i liquidi (e sono liquidi anche creme, dentifricio, gel, mascara liquido, shampoo, spray, miele o zuppe!) devono stare in contenitori con capacità massima di 100 ml ciascuno, messi tutti dentro UNA busta trasparente richiudibile da un litro (più o meno 20×20 cm), una per passeggero, da tirare fuori dalla borsa durante i controlli.\nTre cose che salvano sempre:\n• Le medicine liquide per uso personale con prescrizione medica (e i latte di formule per neonati o alimenti speciali) sono di norma consentite oltre i 100 ml ma vanno dichiarate ai controllori di sicurezza per essere verificate.\n• Power bank e batterie al litio di riserva vanno SEMPRE nel bagaglio a mano, MAI in quello in stiva (per la sicurezza antincendio in volo!).\n• Le dimensioni del bagaglio a mano gratis cambiano tantissimo da compagnia a compagnia: Ryanair permette gratis un piccolo zainetto sotto il sedile (misura tipica 40×20×25 cm, verifica sempre l'ultima misura sul sito ufficiale o nella tua prenotazione perché cambiano presto!), mentre altre compagnie includono anche un trolley più grande. Comprare il bagaglio grande in aeroporto costa caro: misuralo a casa col metro prima!`,
      more:
        "Un trucco di imballaggio che lascia spazio e non ti fa trovare magliette sgualcite: arrotola gli indumenti tipo magliette e pantaloni morbidi tipo jeans in 'involtini' (roll) invece di piegarli piatte sull'asse lungo — si infilano negli angolini vuoti della valigia e tengono meno pieghe. Metti le scarpe pulite dentro un sacchetto vicino alle ruote che è la zona più rigida della trolley e non dimenticare adattatori di presa e lista dei documenti.",
    }),
  },
  {
    id: "vienna-guida",
    topic: "cosa vedere a Vienna e Austria",
    action: "salto",
    match: (n) => questionScore(n, ["vienna cosa vedere", "visitare vienna", "cose belle a vienna", "austria cosa vedere", "wien", "schonbrunn", "palazzo schonbrunn", "vita a vienna"]),
    build: () => ({
      reply:
        `Vienna (Wien in tedesco, perciò sull'anello della metro o nelle fermate trovi «U» per le linee metropolitane) è una città bellissima dove i monumenti grandiosi convivono con una cultura rilassata dei Kaffeehäuser, i caffè storici dove non hai fretta di andartene!\nI posti iconici che meritano davvero:\n• Stephansdom (la Cattedrale di Santo Stefano) nel cuore del centro città: il tetto fatto di 230.000 tegole colorate a zig-zag e motivi è un segno inconfondibile di Vienna. Attorno ti muovi a piedi nella prima cintura pedonale e monumentale.\n• Schloss Schönbrunn (il Palazzo di Schönbrunn), l'estate residenza imperiale degli Asburgo, Patrimonio UNESCO: i giardini esterni sono meravigliosi da visitare e in cima al giardino trovi la Gloriette con una vista panoramica sui tetti e sullo Stadtpark.\n• Palazzo Imperiale di Hofburg e il museo Sisi per chi ama la storia dell'Impero austro-ungarico.\n• Oberes Belvedere (Belvedere Superiore) per vedere dal vivo il bacio di Gustav Klimt (Der Kuss) e le sue tele dorate.\n• Il Prater, il grande parco pubblico cittadino con il famosissimo Wiener Riesenrad (la ruota panoramica ferris wheel!) che dà una vista splendida della città, soprattutto vicino al tramonto.`,
      more:
        "Consigli pratici da chi ama godersi Vienna senza correre: i musei di belle arti (Kunsthistorisches Museum, ricchissimo soprattutto di dipinti del Bruegel il Vecchio!) meritano mezza mattinata; per il cibo tipico cerca un Beisl (osteria tradizionale viennese) per Wiener Schnitzel (vitella originale secondo la tradizione, molto soffice e dorata con patatine e insalata d'insalata) e non dimenticare di assaggiare un Apfelstrudel e un Sachertorte con una Melange (il caffè con latte viennese) in un caffè storico come Café Central, Café Sacher o un classico barretto meno turistico. Per gli spostamenti i mezzi di Vienna (Wiener Linien: U-Bahn, tram e bus) sono puntualissimi, puliti e funzionano anche di notte nei weekend — ricordati di comprare e convalidare il biglietto prima di salire (o regolarmente nell'app ufficiale)!",
    }),
  },
  {
    id: "imparare-inglese",
    topic: "imparare bene l'inglese da autodidatta",
    action: "salto",
    match: (n) => questionScore(n, ["imparare l inglese", "imparare inglese", "migliorare il mio inglese", "inglese per viaggiare", "non capisco parlato in inglese", "parlare bene inglese"]),
    build: () => ({
      reply:
        `Per migliorare in inglese il segreto non è imparare 5.000 regole di grammatica a memoria ma allenare il filo «orecchio → bocca» tutti i giorni un pochino, anche 20 minuti al giorno valgono più di 5 ore la domenica!\n1. Ascolto con supporto (comprensione): guarda serie che ti piacciono davvero o video brevi in inglese mettendo i sottotitoli IN INGLESE (non in italiano: così il cervello collega la parola scritta a quella parlata e non traduce tutto due volte!). Se inglese-inglese è troppo difficile all'inizio usa i sottotitoli inglesi sulle serie che HAI GIÀ visto in italiano e sai già cosa stanno dicendo.\n2. Shadowing (ripetizione 'a specchio'): scegli 30 secondi di audio di un madrelingua parlata ben pronunciata e ripeti ad alta voce subito dopo di lui imitando il ritmo, le pause e l'intonazione, non solo le singole parole!\n3. Chunks (blocchi di frasi pronti) invece di parole sciolte: impara direttamente blocchi utili («Could I have...?», «What time does it leave?», «I was wondering if...», «Could you speak a bit more slowly?») che ti fanno parlare fluido senza fermarti a montare le frasi parola per parola.\nSe vuoi che ne facciamo un gioco qui in chat posso farti mini-domande in inglese semplice e correggertele!`,
      more:
        "Se quando un inglese ti parla ti perdi subito non preoccuparti: il parlato reale unisce le parole (il link connecting sounds: «an apple» non si sente 'an / mela' staccato ma come 'anapple') e ingoia alcune consonanti. Allenati a riconoscere queste fusioni, e se non hai capito impara queste due frasi che salvano qualsiasi conversazione nel mondo reale senza fare brutte figure: «Sorry, could you repeat that, please?» (Scusi, potrebbe ripetere?) e «Sorry, I didn't catch the last part» (Mi è sfuggita l'ultima parte). Non è sbagliato chiedere di ripetere, è naturale!",
    }),
  },

  /* ---------------- ANIMALI VERI (gatti, cani, conigli) ---------------- */
  {
    id: "curiosita-gatti",
    topic: "curiosità e cura dei gatti veri",
    action: "fusa",
    match: (n) => questionScore(n, ["curiosita sui gatti", "perche i gatti fanno le fusa", "cosa non possono mangiare i gatti", "alimentazione gatto", "il mio gatto impasta", "gatto che morde"]),
    build: (p) => ({
      reply:
        `Non ti voglio offendere ma devo confessartelo: pure io da ${p.masc ? "peluche" : "gattina"} di peluche non so ribattere su certe superiorità feline!\nCuriosità vere e utili sui gatti:\n• Le fusa non nascono 'solo quando sono felici': nascono da vibrazioni ritmiche della muscolatura della laringe — i gatti le usano per comunicare piacere, ma anche per autocalmarsi quando sono nervosi o sofferenti, e le gatte le fanno ai gattini appena nati per rassicurarli.\n• Quando un gatto 'impasta' con le zampe anteriori premendo su coperte, maglioni o sulle tue gambe sta riproducendo l'istinto che aveva da piccolo per stimolare la montata del latte della mamma: lo fa quasi sempre quando si sente davvero rilassato e sicuro.\n• Cose MOLTO tossiche per i gatti da non dare mai e da tenere fuori portata: paracetamolo (l'acetaminofene delle pastiglie per la febbre umane può essere letale per un gatto in dosi minuscele!), cioccolato, aglio e cipolla, uva e uva passa, alcol e lattosio del latte vaccino per molti gatti adulti che non lo digeriscono bene. Per qualunque farmaco chiedi SEMPRE al veterinario!`,
      more:
        "Se il gatto graffia divani o pareti non lo fa 'per vendicarsi' o per far arrabbiare te: affila le unghie, stira muscoli e tendini e lascia segni di comunicazione olfattiva e visiva in territorio proprio. La soluzione giusta è mettere dei tiragraffi stabili e alti (o tappeti sisal) proprio accanto ai posti che ama grattare o vicino alle stanze dove dorme/entra, incoraggiandolo con qualche leccornia lì quando li usa — non amputare le unghie, pratica dolorosa e vietata in molti paesi.",
    }),
  },
  {
    id: "curiosita-cani",
    topic: "curiosità e salute dei cani",
    action: "salto",
    match: (n) => questionScore(n, ["curiosita sui cani", "alimentazione del cane", "cosa non puo mangiare il cane", "perche i cani scodinzolano", "perche il cane inclina la testa", "cioccolato per cani", "uva per i cani"]),
    build: (p) => ({
      reply:
        `Come ${p.kind === "buddy" ? "collega canino qui presente" : "amica di un cagnolino bellissimo"}, ti racconto cose vere importanti!\n• Veleni da non dare MAI a un cane: uva e uvetta (possono provocare insufficienza renale acuta anche in piccole quantità!), cioccolato (soprattutto fondente, per colpa della teobromina che il cane metabolizza malissimo), cipolla e aglio (rovine per i globuli rossi), xilitolo (l'edicolente delle chewing-gum e dei dolci 'senza zucchero' abbassa pericolosamente la glicemia in pochissimo!). Se un cane ingerisce uno di questi chiama subito il veterinario d'urgenza senza aspettare che stia male! Non fargli mai vomitare da solo col sale che è pericoloso, solo seguendo le istruzioni del veterinario.\n• Scodinzolare non vuol dire sempre solo «sono felice»: vuol dire emozione ed eccitazione di comunicazione (un cane che scodinzola rigido tenendo la coda molto alta può essere in allerta tesa!). Per capire come sta osserva sempre tutto il corpo: la postura morbida, la bocca rilassata e lo sguardo sereno sono segnali migliori di solo movimento della coda.\n• Perché inclinano la testa da una parte? Oltre ad ascoltare una frequenza nuova cercando di localizzare meglio da dove arriva, a volte inclinano per spostare il muso o per vedere meglio le espressioni del tuo viso e capirti.`,
    }),
  },
  {
    id: "curiosita-conigli",
    topic: "curiosità sui conigli veri",
    action: "salto",
    match: (n) => questionScore(n, ["curiosita sui conigli", "cosa mangiano i conigli", "coniglio carote", "binky coniglio", "coniglio che fa i salti", "alimentazione coniglio"]),
    build: (p) => ({
      reply:
        `${p.kind === "cookie" ? "Tic tic! Finalmente si parla del mio popolo (quello di peluche che rappresenta con affetto i conigli veri)!" : "Ti faccio conoscere una bellezza sui conigli che molti non sanno!"}\nLe carote non sono il cibo principale dei conigli veri — è solo un grande classico dei cartoni animati! In natura e nella cura giusta del coniglio domestico, circa l'80–90% della loro dieta deve essere FIENO fresco a volontà (essenziale per far lavorare i denti che crescono continuamente per tutta la vita e per far funzionare bene l'intestino), più erbe fresche e verdure a foglia verde adatte (come cicoria, indivia, finocchio, rucola o basilico) in quantità giusta e acqua fresca sempre pulita. Le carote contengono parecchi zuccheri, quindi sono solo una leccornia piccolissima, non la base dei pasti!\nAltra curiosità da scienziato peloso: i conigli non possono fisicamente vomitare (hanno uno sfintere dello stomaco molto forte che non si rilassa in quel modo) — per questo i cambiamenti improvvisi di dieta e la mangiata di cose sbagliate per loro sono così pericolosi, perché possono causare grave blocco digestivo! E quando un coniglio fa grandi saltelli in aria con una piccola torsione laterale del corpo e delle zampe (si chiama 'binky') è uno dei massimi segni di felicità e gioia, come fare un salto gioioso di entusiasmo!`,
      more:
        "Dato utilissimo sui conigli veri: non possono mangiare solo pellet industriali in ciotola grande perché crescono male i denti e ingrassano troppo; e la lettiera nel coniglio domestico si abitua facilmente a usarla negli angoli che sceglie lui. Non portarlo fuori su prati trattati con diserbanti o antiparassitari e parla sempre col veterinario esperto in animali esotici per controlli dei denti e vaccinazioni specifiche (mixomatosi ed emorragica virale per chi esce o vive dove è a rischio).",
    }),
  },
];


const EXTRA_KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "cappella-sistina",
    topic: "soffitto della Cappella Sistina e Michelangelo",
    action: "miagolio",
    match: (n) => (has(n, "cappella sistina", "soffitto della cappella", "giudizio universale", "creazione di adamo") ? 20 : 0),
    build: () => ({
      reply: `Il soffitto della Cappella Sistina, in Vaticano, fu dipinto da Michelangelo Buonarroti tra il 1508 e il 1512, su commissione di papa Giulio II!\n• Il suo affresco più celebre della volta è La Creazione di Adamo, con la famosa immagine delle due dita che quasi si toccano.\n• Lo stesso Michelangelo dipinse più tardi anche Il Giudizio Universale sulla parete dietro l'altare, tra il 1536 e il 1541.`,
      more: `Volentieri, ti racconto gli altri particolari della cappella che spesso si confondono con la volta:\n• Le pareti laterali non sono di Michelangelo: furono affrescate prima della sua volta (tra il 1481 e il 1483) da Botticelli, Perugino, Ghirlandaio e altri artisti.\n• Il nome Cappella Sistina deriva da papa Sisto IV, che la fece costruire e consacrare.\n• Per ricapitolare in tre righe: soffitto = Michelangelo, 1508–1512; Giudizio Universale = sempre Michelangelo, 1536–1541; La Gioconda e L'Ultima Cena = quelle sono di Leonardo da Vinci.`,
    }),
  },
  {
    id: "pasta-pomodoro",
    topic: "ricetta pasta al pomodoro semplice",
    action: "miagolio",
    match: (n) => (has(n, "pasta al pomodoro", "pomodoro fresco", "sugo di pomodoro semplice", "come fare il sugo al pomodoro", "sugo al pomodoro", "come fare la pasta al pomodoro", "sugo veloce per la pasta") ? 14 : 0),
    build: () => ({
      reply: `Sugo semplice di pomodoro in 15 minuti: il piatto che non tradisce mai, perfetto quando non hai idee e vuoi qualcosa di buono vero! Per 2 persone:\nIngredienti: 200 g di pasta (spaghetti, penne o fusilli che trattengono benissimo il sugo), 400 g di pomodori pelati (oppure 350 g di passata di pomodoro buona, oppure 500 g di pomodori freschi maturi da sbollentare 30 secondi e spellare), mezza cipolla piccola (o 1 piccolo spicchio d'aglio intero che poi togli), 3 cucchiai di olio extravergine d'oliva buono, sale e basilico fresco.\n1. Metti l'acqua della pasta a bollire in una pentola grande. Nel frattempo in una padella capiente fai soffriggere dolcemente la mezza cipolla tritata finissima (o lo spicchio d'aglio intero schiacciato) con l'olio evo a fuoco basso per 5–6 minuti: deve diventare trasparente e dolce, non scura!\n2. Versa i pomodori (se pelati schiacciali dentro la padella coi bordi della forchetta o schiacciateli prima) e un pizzico di sale. Fai cuocere il sugo scoperto a fuoco vivace/medio per 10–15 minuti girando ogni tanto: deve restringersi finché non vedi l'olio che torna a galla e il sugo non bagna più la superficie.\n3. Butta la pasta nell'acqua ben salata (circa 10 g di sale per litro) e scolala 2 minuti prima dell'orario indicato sulla confezione, conservando un mestolo di acqua di cottura.\n4. Trasferisci la pasta direttamente nella padella del sugo con 2 cucchiai di acqua di cottura e salta tutto a fuoco vivo per 1–2 minuti girando: il condimento si lega alla pasta come al ristorante! Spegni il fuoco, aggiungi tante foglie di basilico spezzettate a mano e un filo d'olio a crudo. Buon appetito!`,
    }),
  },
  {
    id: "crostata-marmellata",
    topic: "ricetta crostata di marmellata e pasta frolla",
    action: "miagolio",
    match: (n) => (has(n, "crostata", "pasta frolla", "crostatina", "torta di mele", "come fare una crostata") ? 14 : 0),
    build: () => ({
      reply: `La crostata di marmellata classica, frolla e friabile come quella delle pasticcerie — il segreto è usare il burro FREDDO e non scaldare troppo l'impasto con le mani!\nIngredienti per una crostata nello stampo da 22–24 cm:\n• 200 g di farina 00 (o mezza 00 e mezza 0)\n• 100 g di burro FREDDO di frigorifero tagliato in cubetti piccoli (non fuso e non morbido!)\n• 100 g di zucchero (meglio a velo che non fa grumi, ma va benissimo semolato fino)\n• 1 uovo intero (oppure 2 tuorli con 1 cucchiaio di latte se vuoi una frolla ancora più ricca)\n• Scorza grattugiata di mezzo limone non trattato e un pizzico di sale\n• 250–300 g di marmellata (albicocche, visciole o frutti di bosco sono perfette).\nProcedimento:\n1. Fai la 'sabbiatura': in una ciotola metti la farina e i cubetti di burro freddo e lavorali con la punta delle dita (o con la planetaria col gancio a foglia) in pochi secondi veloci finché il burro è spezzettato in chicchi della dimensione di piselli con la farina che sembra sabbia. Non impastare a lungo con il palmo caldo della mano!\n2. Aggiungi lo zucchero, la scorza di limone, il sale e l'uovo sbattuto: mescola brevemente con una forchetta o i polpastrelli solo finché i pezzi si compattano in un panetto. Non aggiungere acqua se non proprio un cucchiaino quando non si unisce per niente.\n3. Forma una palla schiacciata in disco, avvolgila in pellicola trasparente e mettila in FRIGORIFERO per almeno 45 minuti (questo riposo rassoda il burro e fa rilassare il glutine: così in forno la frolla non si ritrae!).\n4. Accendi il forno statico a 180 °C. Prendi i due terzi della frolla e stendila tra due fogli di carta forno (o sul piano leggermente infarinato) a uno spessore di 3–4 mm. Rivesti lo stampo da crostata imburrato e infarinato, premi leggermente senza tirare la pasta, taglia via l'eccesso col coltello passandolo sul bordo dello stampo e bucherella il fondo coi rebbi della forchetta.\n5. Stendi la marmellata lasciando libero l'ultimo mezzocentimetro del bordo. Con la frolla che resta ricava strisce larghe circa 1 cm (che avrai steso a 3 mm di spessore) e disponile a losanga o a croce sulla marmellata intrecciandole leggermente sopra.\n6. Inforna per 35–40 minuti finché bordo e grata sono belli dorati. Lasciala RAFFREDDARE del tutto (almeno un'ora) prima di sformarla e tagliarla: quando è calda la marmellata scivola e la frolla è morbida, solo da fredda ha quella friabilità buonissima!`,
    }),
  },
  {
    id: "cipolla-lacrime",
    topic: "perché tagliando la cipolla piangiamo e come evitarlo",
    action: "miagolio",
    match: (n) => (has(n, "tagliare la cipolla", "lacrime con la cipolla", "piango quando taglio la cipolla", "occhi che bruciano con la cipolla", "taglio la cipolla e piango", "tagliando la cipolla", "cipolla che fa piangere", "cipolla piangere rimedi", "smettere di piangere con la cipolla") ? 15 : 0),
    build: () => ({
      reply: `Non stai piangendo perché sei sentimentale in cucina — è pura chimica dell'occhio che si difende! Quando affetti una cipolla rompi le sue cellule e metti a contatto due sostanze che nella pianta erano tenute separate in sacche diverse: degli enzimi (allinasi) e aminoacidi solforati. Reagendo insieme producono un composto volatile solforato irritante (il famoso fattore lacrimogeno della cipolla), leggerissimo e che va su nell'aria proprio dritto dritto verso la cornea dei tuoi occhi. Quando tocca l'occhio stimola i recettori nervosi del bruciore, e le ghiandole lacrimali si mettono subito in moto per 'sciacquare via' l'irritante con le lacrime!\nCome ridurre al minimo le lacrime con metodi che funzionano davvero:\n1. Raffredda la cipolla prima di tagliarla: tienila in frigorifero 30 minuti prima (o lasciala 10 minuti nel freezer senza che congeli tutta). Il freddo rallenta l'attività degli enzimi e rende meno volatile la sostanza irritante.\n2. Usa un coltello molto affilato: taglia netto le pareti delle cellule invece di strapparle e schiacciarle (più cellule spappolate a forza = più lacrimogeno nell'aria!).\n3. Lascia per ultima la radice (il fondo spesso della cipolla dove attaccano le radichette): è la parte dove sono concentrate più sostanze che fanno piangere, quindi tagliala per ultima così non resta esposta ad aspettarti sul tagliere mentre fai le fette.\n4. Posizione e flusso d'aria: taglia leggermente più lontano dal viso e tieni accesa la cappa della cucina (che aspira via i vapori) o sotto la finestra aperta con una leggera brezza che porta via l'aria del tagliere lontano dagli occhi.`,
    }),
  },
  {
    id: "ciclo-acqua",
    topic: "come nasce la pioggia e il ciclo dell'acqua",
    action: "miagolio",
    match: (n) => (has(n, "ciclo dell acqua", "come nasce la pioggia", "perche piove", "evaporazione e pioggia", "perche si forma la pioggia", "come si forma la pioggia", "come nascono le nuvole", "cos e una nuvola", "come si formano le nuvole", "da dove arriva la pioggia") ? 14 : 0),
    build: () => ({
      reply: `La pioggia è l'ultimo passo di un ciclo meraviglioso chiamato ciclo idrologico (o ciclo dell'acqua), che funziona come una grande macchina climatica alimentata dal Sole e dalla gravità:\n1. Evaporazione: il calore del Sole riscalda gli oceani, i laghi e i fiumi e fornisce l'energia perché milioni di tonnellate di acqua liquida si trasformino in vapore acqueo (un gas invisibile) che si mescola con l'aria e sale verso l'alto. Anche le piante rilasciano vapore con le foglie (transpirazione).\n2. Salita e raffreddamento (condensazione): nell'atmosfera più si sale di quota più l'aria è fredda e meno pressione c'è. Il vapore sale, si espande e si raffredda fino a non riuscire più a restare sotto forma di vapore: si condensa (torna a stato liquido in micro-gocce o ghiaccia in minuscoli cristalli) attorno a piccolissimi granelli di polvere o sale marino sospesi nell'aria! Milioni di queste minuscole gocce o cristalli tutti insieme formano le nuvole — che quindi non sono fatte di fumo bianco ma di micro-gocce liquide e/o cristalli di ghiaccio sospesi in cielo!\n3. Crescita delle gocce e pioggia: le goccioline singole da sole sono troppo piccole e leggere per cadere: restano sospese e rimbalzano su e giù sollevate dalle correnti d'aria calda che salgono dentro la nuvola. Mentre si urtano e si fondono insieme diventano gocce sempre più grandi e pesanti. Arriva il momento in cui la loro gravità supera la spinta delle correnti d'aria che le teneva su: cadono! Se mentre cadono incontrano aria sotto lo zero tornano ghiaccio (neve), altrimenti restano liquide e arrivano a terra come pioggia.`,
    }),
  },
  {
    id: "internet-vs-wifi",
    topic: "differenza tra internet e Wi-Fi e come funziona internet",
    action: "nessuna",
    match: (n) => (has(n, "cos e internet", "cosa e internet", "che cos e internet", "come funziona internet", "differenza internet e wi-fi", "differenza tra internet e wifi", "differenza fra internet e wifi", "internet e wifi sono la stessa cosa", "wi-fi come funziona", "cos e il wi-fi", "qual e la differenza fra internet e wifi") ? 14 : 0),
    build: () => ({
      reply: `Sveliamo subito un equivoco che crea confusione a tanti: internet e Wi-Fi non sono la stessa cosa! Sono due pezzi della stessa catena, ma molto diversi:\n• Internet è la rete mondiale dei dati: un'enorme infrastruttura fisica fatta di cavi in fibra ottica (anche cavi sottomarini che attraversano gli oceani!), router delle grandi dorsali, server e datacenter collegati in tutto il globo.\n• Il Wi-Fi è semplicemente la connessione wireless 'corto raggio' (qualche decina di metri dentro casa) che permette a telefono, PC e tablet di parlare col tuo router di casa tramite onde radio senza cavetto.\nVedi come funziona la catena completa? Quando guardi un video: il sito web ti manda i dati attraverso Internet fino al provider della tua linea → da lì arrivano in casa tua con il cavo della fibra o della linea ADSL ottica → entrano nel tuo modem/router → il router li trasmette in onde radio via Wi-Fi al tuo telefono! Ecco perché può capitare che l'icona Wi-Fi sia piena (sei collegato perfettamente al router in salotto!) ma non si apra nessuna pagina perché la linea verso internet è andata giù: la catena è spezzata fra il router e il mondo esterno, non fra te e il router!`,
    }),
  },
  {
    id: "scottatura-primo-soccorso",
    topic: "primo soccorso per piccole scottature domestiche",
    action: "nessuna",
    match: (n) => (has(n, "mi sono scottato", "mi sono scottata", "mi sono bruciato", "mi sono bruciata", "scottato la mano", "bruciata la mano", "bruciato la mano", "bruciato con acqua bollente", "scottatura", "scottato col ferro", "scottato dal forno", "bruciatura piccola", "cosa mettere su una scottatura", "ho toccato il forno caldo", "scottata con il caffe", "scottato con il caffe") ? 15 : 0),
    build: () => ({
      reply: `Prenditi cura di quella zona subito: la cosa più importante nei primi minuti non sono le pomate che credi magiche, ma raffreddare la pelle con l'acqua giusta! Ecco le regole di primo soccorso usate nei manuali dei corpi sanitari:\n1. Acqua corrente fresca SUBITO per 10–20 minuti: passa subito la parte sotto acqua corrente fresca o a temperatura ambiente. Non usare ghiaccio né acqua gelata direttamente sulla pelle scottata, perché il freddo eccessivo riduce troppo la circolazione e può danneggiare ulteriormente i tessuti. L'acqua fresca continua lava via il calore che è rimasto immagazzinato sotto la pelle e che continuerebbe a fare danno anche se hai già tolto la mano dalla pentola!\n2. Togli subito anelli, orologi o cinture che stringono vicino alla zona mentre la rinfreschi (non quando è già gonfia!), e se ci sono vestiti larghi o che non aderiscono toglili con delicatezza. Se qualche stoffa si è incollata sulla carne NON strapparla via tu, taglia il tessuto attorno.\n3. MAI burro, olio, dentifricio, ghiaccio diretto o rimedi della nonna: burro e oli sono grassi che trattengono il calore invece di farlo uscire e favoriscono infezioni! Non bucare MAI le bolle (vescicole) che si formano: sono l'involucro sterile che protegge la pelle sotto mentre guarisce. Se hai una pompa specifica indicata per scottature di piccole dimensioni (tipo spray idrogel specifico in farmacia) usala solo dopo il raffreddamento ad acqua fresca.\nQuando chiamare un medico o andare al Pronto Soccorso senza aspettare: se la zona bruciata è estesa (più del palmo della tua mano), profonda, con pelle bianca/nera, dura o insensibile al tatto, se interessa viso, mani, articolazioni, genitali, o se la persona coinvolta è un bambino molto piccolo o anziano. In caso di emergenza il numero unico europeo è il 112!`,
    }),
  },
  {
    id: "idee-anti-noia",
    topic: "cosa fare quando ci si annoia",
    action: "salto",
    match: (n) => (has(n, "mi annoio", "sono annoiato", "sono annoiata", "non so cosa fare", "cosa facciamo", "che facciamo", "cosa facciamo di bello", "idee per oggi pomeriggio", "non so come passare la serata", "non so come occupare il tempo", "troppo noioso", "sono a casa che faccio") ? 13 : 0),
    build: (p) => ({
      reply: `${sound(p).hi} Mi piace che tu mi abbia chiesto di tenermi compagnia! Non facciamo 50 cose complicate, scegli il livello di energia che hai ADESSO e ne facciamo una sola:\n• Modalità divano (energia zero): possiamo giocare qui in chat! Scrivimi «indovinello» e ti propongo un indovinello divertente (devi indovinare tu e io non faccio la spia finché non ti arrendi!). Oppure mettici 10 minuti di musica nuova: cerca un brano consigliato da un amico che non hai mai ascoltato.\n• Modalità «mi serve muovere le mani» (5 minuti): riordina UN SOLO cassetto piccolo o il comodino (non tutta la stanza!). Tieni un sacchetto per la carta da buttare e restituisci 5 oggetti al loro posto. La soddisfazione di chiudere un cassetto ordinato dà subito energia.\n• Modalità «ho voglia di creare» (20–30 minuti): prepara una tazza di tè, cioccolata o camomilla e disegna su un foglio libero tre personaggi buffi senza preoccuparti che non siano perfetti, oppure proponiti di cucinare un dolcino facile — se vuoi ti do subito la ricetta di un dolce semplice che fa profumo di casa!\nTu come ti senti di muoverti adesso: più voglia di stare quieto e chiacchierare, o di fare una cosa concreta?`,
    }),
  },
  {
    id: "libri-e-film",
    topic: "consigli di libri e film veri",
    action: "miagolio",
    match: (n) => (has(n, "film mi consigli", "mi consigli un film", "mi consigli dei film", "consigliami un film", "consigliami un libro", "che libro leggo", "consigli di libri", "libri da leggere", "che film vedo stasera", "film da vedere", "consigliami un film", "film consigliati", "film carino da vedere", "film per stasera", "cosa vedere stasera in tv") ? 14 : 0),
    build: () => ({
      reply: `Ecco titoli veri che meritano, suddivisi per umore così non devi scrollare un catalogo infinito!\nSe cerchi un film per stasera:\n• Per sorridere e vedere Parigi con occhi pieni di magia: «Il favoloso mondo di Amélie» (2001, regia di Jean-Pierre Jeunet) — delicato, poetico, buon umore puro.\n• Per una storia che ti entra nel petto e non ti molla più: «La vita è bella» (1997, con Roberto Benigni) o «Forrest Gump» (1994, di Robert Zemeckis).\n• Per viaggiare nello spazio e farti domande enormi: «Interstellar» (2014, di Christopher Nolan) — oppure «Arrival» (2016, di Denis Villeneuve) se vuoi fantascienza più intima, intelligente e sorprendente.\nSe invece cercavi un libro da leggere:\n• Corto, intenso, che si legge in poche ore ma resta per anni: «Il vecchio e il mare» di Ernest Hemingway.\n• Un piccolo gioiello che sembra per bambini e invece capiscono solo gli adulti: «Il piccolo principe» di Antoine de Saint-Exupéry.\n• Storia d'amore brillante con dialoghi affilati e ironia tutta da scoprire: «Orgoglio e pregiudizio» di Jane Austen.\n• Per stupirti di come la storia umana ci abbia portati fin qui: «Sapiens. Da animali a dèi» di Yuval Noah Harari (saggistica che si legge come un romanzo).\n• Mistero medioevale pieno di biblioteche, enigmi e suspence: «Il nome della rosa» di Umberto Eco.\nDimmi che umore hai adesso — risate leggere, emozioni forti, mistero o viaggi con la fantasia — e ti scelgo il titolo migliore solo per te!`,
    }),
  },
  {
    id: "meteo-tempo-fuori",
    topic: "meteo e previsioni del tempo di oggi",
    action: "miagolio",
    match: (n) => (has(n, "meteo a", "previsioni meteo", "che tempo fa oggi", "piove oggi", "piove domani", "che tempo fara domani", "che tempo fa domani", "meteo di domani", "che tempo c e fuori", "meteo di oggi", "meteo roma", "meteo vienna", "meteo milano", "il meteo") ? 15 : 0),
    build: (p) => ({
      reply: `Te lo dico con franchezza da ${p.kind === "buddy" ? "amico fedele" : p.kind === "cookie" ? "orecchie lunghe sincere" : "gattina sincera"}: qui in modalità locale non leggo i satelliti meteo e non voglio inventarti «sole splendente» quando forse fuori grandina! La vera previsione che non sbaglia mai parte dalla tua finestra: un'occhiata al cielo e due dita fuori per tastare la temperatura ci vogliono 5 secondi!\nPer le previsioni ufficiali di oggi e domani (con allerte per vento, pioggia forte o neve e fasce orarie precise) i riferimenti giusti sono i siti delle istituzioni meteo nazionali: per l'Austria e Vienna c'è GeoSphere Austria (sito geosphere.at — il servizio meteorologico e geofisico austriaco ufficiale), mentre per l'Italia ci sono le allerte e bollettini del Dipartimento della Protezione Civile e dell'Aeronautica Militare.\nSe invece ti va comodo chiederlo in italiano libero puoi toccare il pulsante «Duck.ai» in alto nella chat: si apre una scheda reale del browser sul sito di Duck.ai con già pronta la domanda sul meteo e la posizione che vedi di internet!`,
    }),
  },
  {
    id: "sbadigli-perche",
    topic: "perché si sbadiglia",
    action: "stiracchiamento",
    match: (n) => (has(n, "perche si sbadiglia", "perche sbadigliamo", "perche sbadiglio", "che cos e uno sbadiglio", "sbadigli contagiosi") ? 14 : 0),
    build: () => ({
      reply: `Quell'affare della storia «sbadiglio perché non ho abbastanza ossigeno nel sangue» è un vecchio mito difficilissimo da far sparire! Gli studi fisiologici hanno visto che respirare aria più ricca di ossigeno non riduce gli sbadigli come dovrebbe se fosse questione di poco O₂.\nCosa pensano invece oggi molti ricercatori? Che sbadigliare aiuti il cervello a mantenere una temperatura e uno stato di attività adeguati: ispirando forte si fa entrare aria fresca e il movimento veloce delle mascelle e della gola favorisce un po' il flusso sanguigno che aiuta a smaltire il calore cerebrale. E spesso sbadigliamo nei passaggi di stato: prima di addormentarci, appena svegli o quando siamo annoiati o calmi, momenti in cui il cervello deve riorganizzare un po' il livello di attenzione.\nPerché è così contagioso? Guardare qualcuno sbadigliare attiva circuiti di imitazione motoria e sociale che sono legati proprio all'empatia: non è raro farlo dopo averne visto o letto uno — e probabilmente l'hai già sentito salire adesso che ne abbiamo parlato due volte! Se ce l'hai in punta di naso lascialo uscire: non facciamo gli eroi coi muscoli della faccia.`,
    }),
  },
  {
    id: "cottura-pasta-suggerimenti",
    topic: "come cuocere la pasta al dente perfetta",
    action: "miagolio",
    match: (n) => (has(n, "come cuocere la pasta", "quanto sale nell acqua della pasta", "sale per la pasta", "quanta acqua per la pasta", "pasta al dente", "tempi di cottura della pasta", "come non fare la pasta scotta", "quanto sale per la pasta") ? 13 : 0),
    build: () => ({
      reply: `Tre numeri magici da ricordare e non sbaglierai mai più: 100 grammi — 1 litro — 10 grammi (di sale)!\nTradotto: per ogni 100 grammi di pasta metti circa 1 litro di acqua e circa 10 grammi di sale grosso (in cucina pratica: 1 litro per persona con 100 g di pasta; come sale indicativo ricordati «circa un cucchiaino e mezzo da caffè colmo a raso» che dà più o meno 8–10 grammi, o pesa una volta sola con la bilancia così cali a occhio). Se poi il sugo che usi è già molto saporito o salato (come cacio e pepe o acciughe) riduci leggermente il sale nell'acqua.\nLe altre 4 cose che fanno la differenza in pentola:\n• Acqua bollente vera, non solo calda: aspetta i primi bozzi a borbottare forte! La pasta buttata in acqua a 80 °C diventa molliccia fuori e si cuoce male.\n• Niente olio nell'acqua! Perché la pasta non si incolli non serve l'olio, serve mescolarla bene dopo il primo minuto con una forchetta lunga o un cucchiaio di legno. L'olio invece resta galleggiante e fa anche scivolare via la salsa dalla pasta dopo lo scolamento.\n• «Al dente» non vuol dire «dura cruda»: vuol dire cotta nel centro con un punto di consistenza leggermente soda che si sente al morso, senza quella polvere bianca e stoppica di amido crudo. Consiglio sicuro: inizia ad assaggiarla 2 minuti prima della fine dei minuti minimi indicati sulla confezione!\n• L'acqua di cottura non è un nemico, è oro! Prelevane sempre 1 mestolo prima di scolare: è leggermente salata e piena di amido, e mescolandola nel condimento caldo con la pasta per l'ultimo minuto crea una salsina legata e lucida invece che liquida sul fondo del piatto.`,
    }),
  },
];

const ALL_ENTRIES: KnowledgeEntry[] = [...ENTRIES, ...EXTRA_KNOWLEDGE];

/* Utilità */
function capitalizeFirst(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function findKnowledgeAnswer(
  normInput: string,
  originalMessage: string,
  persona: PersonaTone,
): KnowledgeHit | null {
  const norm = normalizeIt(normInput || originalMessage);
  let best: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of ALL_ENTRIES) {
    let s = 0;
    if (typeof entry.match === "function") s = entry.match(norm);
    else if (entry.match.test(norm)) s = 9;
    if (EXPLICIT_MATCH[entry.id]) s = Math.max(s, EXPLICIT_MATCH[entry.id]!(norm));
    if (EXTRA_MATCH_RULES[entry.id]) s = Math.max(s, EXTRA_MATCH_RULES[entry.id]!(norm));
    if (s > bestScore) {
      bestScore = s;
      best = entry;
    }
  }

  if (!best || bestScore < 2) return null;
  const built = best.build(persona);
  return {
    id: best.id,
    topic: best.topic,
    action: best.action,
    reply: built.reply.replace(/\s+\n/g, "\n").trim(),
    more: built.more,
  };
}

export function getEntryById(id: string): KnowledgeEntry | undefined {
  return ALL_ENTRIES.find((e) => e.id === id);
}

export function knowledgeEntryCount(): number {
  return ALL_ENTRIES.length;
}
