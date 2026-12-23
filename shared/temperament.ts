// Carattere del peluche: come si riconosce dai cursori e che cosa cambia davvero.
// Puro, usato da motore, server e chat: il carattere che si legge è sempre quello che si vede in scena.
import type { PetId } from "./gameCatalog";

export type TraitKey = "giocosa" | "coccolona" | "curiosa" | "pigra" | "dispettosa" | "arrabbiata";
export type Traits = Record<TraitKey, number>;
export type TemperId = TraitKey | "equilibrata";

export const NEUTRAL_TRAITS: Readonly<Traits> = Object.freeze({ giocosa: 50, coccolona: 50, curiosa: 50, pigra: 50, dispettosa: 50, arrabbiata: 35 });

/** I caratteri pronti: uno per tratto, ben lontani fra loro. */
export const TEMPER_PRESETS: Readonly<Record<TraitKey, Traits>> = Object.freeze({
  coccolona: { coccolona: 95, curiosa: 40, dispettosa: 10, arrabbiata: 8, giocosa: 50, pigra: 55 },
  curiosa: { coccolona: 45, curiosa: 97, dispettosa: 35, arrabbiata: 20, giocosa: 65, pigra: 15 },
  dispettosa: { coccolona: 45, curiosa: 62, dispettosa: 97, arrabbiata: 40, giocosa: 75, pigra: 20 },
  arrabbiata: { coccolona: 50, curiosa: 35, dispettosa: 45, arrabbiata: 90, giocosa: 35, pigra: 68 },
  giocosa: { coccolona: 55, curiosa: 60, dispettosa: 45, arrabbiata: 15, giocosa: 98, pigra: 8 },
  pigra: { coccolona: 60, curiosa: 25, dispettosa: 12, arrabbiata: 18, giocosa: 22, pigra: 97 },
});
export const TEMPER_ORDER: readonly TraitKey[] = ["coccolona", "curiosa", "dispettosa", "arrabbiata", "giocosa", "pigra"];

/** Di quanto un tratto deve superare la media per diventare il carattere. */
const STANDS_OUT = 12;
/** Vivendo insieme i tratti crescono da soli, ma restano sempre sotto quella soglia: il carattere lo sceglie solo chi gioca. */
export const LEARNED_MAX = 60;
export const learnTrait = (v: number, by: number): number => (v >= LEARNED_MAX ? v : Math.min(LEARNED_MAX, v + by));

/** Il tratto che si allontana di più dalla media. `strength` va da 0 a 1: di quanto si fa notare. */
export function temperOf(t: Traits): { id: TemperId; strength: number } {
  const devs = TEMPER_ORDER.map((id) => ({ id, dev: (Number.isFinite(t[id]) ? t[id] : NEUTRAL_TRAITS[id]) - NEUTRAL_TRAITS[id] })).sort((a, b) => b.dev - a.dev);
  const top = devs[0]!;
  if (top.dev < STANDS_OUT) return { id: "equilibrata", strength: 0 };
  return { id: top.id, strength: Math.min(1, Math.max(0.35, top.dev / 40)) };
}

/** Il carattere scritto in un salvataggio o in una richiesta: qualunque altra parola vale «equilibrata». */
export const asTemperId = (v: string): TemperId => (v === "rosicchione" ? "dispettosa" : TEMPER_ORDER.find((id) => id === v) ?? "equilibrata"); /* «rosicchione»: la dispettosa di Buddy nel prompt */

const NAMES: Record<TemperId, readonly [femm: string, masc: string]> = {
  equilibrata: ["Equilibrata", "Equilibrato"],
  coccolona: ["Dolce", "Dolce"],
  curiosa: ["Esploratrice", "Esploratore"],
  dispettosa: ["Monella", "Monello"],
  arrabbiata: ["Principessa", "Principino"],
  giocosa: ["Giocherellona", "Giocherellone"],
  pigra: ["Dormigliona", "Dormiglione"],
};
export function temperName(id: TemperId, pet: PetId): string {
  if (id === "dispettosa" && pet === "buddy") return "Rosicchione"; /* Buddy non fa dispetti: rosicchia */
  return NAMES[id][pet === "nina" ? 0 : 1];
}

export const TEMPER_COLOR: Readonly<Record<TemperId, string>> = Object.freeze({ equilibrata: "#9ca3af", coccolona: "#ec4899", curiosa: "#0ea5e9", dispettosa: "#8b5cf6", arrabbiata: "#e11d48", giocosa: "#f59e0b", pigra: "#6366f1" });

/** Che cosa si vede in scena: una riga per chi sceglie. */
export function temperSeen(id: TemperId, pet: PetId): string {
  switch (id) {
    case "coccolona": return "Ti viene vicino e chiede coccole: non ne ha mai abbastanza. Se resta senza, il Cuore scende prima.";
    case "curiosa": return "Gira per la stanza, sale alla finestra e sbircia dagli angoli. Consuma più Energia.";
    case "dispettosa": return pet === "buddy"
      ? "Rosicchia spesso l'osso o la pantofola, fa agguati e corre. Ha più fame."
      : "Combina dispetti, fa agguati e si nasconde. Ha più fame e poca pazienza per le coccole.";
    case "arrabbiata": return `Sta sulla panca alta, sbuffa e tiene le distanze: dopo due coccole dice basta. Con la Pappa ${pet === "nina" ? "la" : "lo"} conquisti.`;
    case "giocosa": return "Corre, rotola e rincorre il suo gioco anche senza di te. I giochi riempiono di più il Cuore, ma stancano.";
    case "pigra": return "Si accuccia, sbadiglia e cammina piano. Ha meno fame, ma si stanca prima quando gioca.";
    default: return "Un po' di tutto: gira, guarda il mare, gioca, si pulisce e viene a cercarti. Senza esagerare.";
  }
}

/** Coccole di fila (in un minuto) prima di dire basta. */
export const PATIENCE: Readonly<Record<TemperId, number>> = Object.freeze({ equilibrata: 5, coccolona: 9, curiosa: 3, dispettosa: 3, arrabbiata: 2, giocosa: 4, pigra: 7 });

export type TemperLine = "idle" | "feed" | "cuddle" | "play" | "enough" | "chat";
type Lines = Record<TemperLine, readonly string[]>;
/* {o} segue il genere del peluche, {nome} è il nome di chi gioca */
const LINES: Record<TraitKey, Lines> = {
  coccolona: {
    idle: ["Mi metto vicino a te, {nome}.", "Mi fai compagnia, {nome}?", "Con te sto proprio bene, {nome}."],
    feed: ["Che buona! E dopo, una coccola?", "Me l'hai preparata tu? Ti voglio bene, {nome}!"],
    cuddle: ["Che belle coccole, {nome}!", "Il tappeto è più bello quando ci sei tu.", "Ti voglio bene, {nome}. Tanto."],
    play: ["Con te gioco sempre volentieri, {nome}!"],
    enough: ["Che bello… adesso ho il cuore pieno pieno, {nome}.", "Adesso guardiamo il mare insieme, {nome}?"],
    chat: ["Mi racconti una cosa bella di oggi?", "Sai che ti voglio bene?"],
  },
  curiosa: {
    idle: ["Che cosa c'è laggiù?", "Ho sentito un rumorino…", "Vado a vedere che succede fuori!"],
    feed: ["Che sapore nuovo! Che cosa c'è dentro?", "Annuso, assaggio… approvato!"],
    cuddle: ["Carezza ricevuta! Ora torno a esplorare.", "Il mio naso è curioso, {nome}: da dove arrivi?"],
    play: ["Un gioco? Fammi vedere come funziona!"],
    enough: ["Basta coccole, {nome}: ho una stanza intera da esplorare!", "Un attimo, {nome}: laggiù si è mosso qualcosa!"],
    chat: ["E tu, che cosa hai scoperto oggi?", "Mi racconti qualcosa che non so?"],
  },
  dispettosa: {
    idle: ["Chissà che succede se sposto questo…", "Non sono stat{o} io!", "He he… non guardare, {nome}!"],
    feed: ["Gnam! E adesso ne combino una.", "Il sacchetto di riserva l'ho già trovato, he he."],
    cuddle: ["Una sola, che ho da fare!", "Mentre mi coccoli ti rubo una stringa delle scarpe, he he."],
    play: ["Si gioca! Però stavolta vinco io."],
    enough: ["Basta, basta! Così mi spettini.", "Prova a prendermi, {nome}!"],
    chat: ["Io intanto ne ho combinata una, ma non ti dico quale.", "He he, non guardare sotto il tappeto."],
  },
  arrabbiata: {
    idle: ["Hmpf. Il posto migliore è il mio.", "Chiamami quando è pronto in tavola.", "Oggi non ricevo visite."],
    feed: ["Finalmente! Ti aspettavo.", "Accettabile. Anzi, buonissima. Ma non dirlo in giro."],
    cuddle: ["E va bene. Una coccola sola.", "Attenzione: mi sono appena pettinat{o}."],
    play: ["Gioco, ma le regole le faccio io."],
    enough: ["Ho detto basta, {nome}. Ora voglio stare per conto mio.", "Le visite sono finite. Torna più tardi, {nome}."],
    chat: ["Hmpf. Però mi fa piacere che me lo chiedi.", "Non farci l'abitudine, eh."],
  },
  giocosa: {
    idle: ["Ferm{o} non ci so stare!", "Guarda come corro, {nome}!", "Giochiamo, giochiamo, giochiamo?"],
    feed: ["Pieno fatto! Si gioca?", "Gnam gnam, veloce che poi si corre!"],
    cuddle: ["Coccola veloce e poi si gioca!", "Che ridere, {nome}!"],
    play: ["Evviva, si gioca!"],
    enough: ["Basta coccole, {nome}: adesso si corre!", "Ferm{o} mi stanco! Guarda qui, {nome}!"],
    chat: ["Facciamo una corsa?", "Chi arriva ultimo porta la palla!"],
  },
  pigra: {
    idle: ["Cinque minuti, {nome}…", "Qui sto comod{o}. Non mi muovo.", "Uaaah… che sonno."],
    feed: ["Buona… e adesso un pisolino.", "Me la porti qui? Così non mi alzo."],
    cuddle: ["Uaaah… così mi addormento.", "Una coccola e un pisolino, {nome}…"],
    play: ["Giochiamo, ma piano piano…"],
    enough: ["Basta così, {nome}: ho gli occhi che si chiudono.", "Adesso cinque minuti di silenzio, {nome}…"],
    chat: ["Uaaah… scusa, mi è scappato uno sbadiglio.", "Te lo dico dal cuscino, che si pensa meglio."],
  },
};
/* Buddy non fa dispetti: le stesse situazioni, con la voglia di rosicchiare */
const CHEWER: Lines = {
  idle: ["Dove ho messo il mio osso?", "Quella pantofola mi sta guardando…", "Ho proprio voglia di rosicchiare!"],
  feed: ["Crocchette! E dopo, l'osso.", "Gnam! I denti si tengono in allenamento così."],
  cuddle: ["Una sola, {nome}, che ho l'osso che mi aspetta!", "Mentre mi coccoli posso rosicchiare?"],
  play: ["Si gioca! Porto io la pantofola."],
  enough: ["Basta coccole, {nome}: torno al mio osso!", "Un momento, {nome}: devo controllare la pantofola!"],
  chat: ["Te lo dico mentre rosicchio: gnam.", "Hai mica una pantofola che non usi più?"],
};

export function temperLines(id: TemperId, pet: PetId, key: TemperLine): readonly string[] {
  if (id === "equilibrata") return [];
  const src = id === "dispettosa" && pet === "buddy" ? CHEWER : LINES[id];
  return src[key].map((l) => l.replaceAll("{o}", pet === "nina" ? "a" : "o"));
}

/** Come parla in chat: indicazioni per i motori AI. */
export function temperVoice(id: TemperId, pet: PetId): string {
  switch (id) {
    case "coccolona": return "Parla con tenerezza e di' che ti piace stare insieme.";
    case "curiosa": return "Nota i dettagli, meravigliati e fai una domanda curiosa.";
    case "dispettosa": return pet === "buddy" ? "Sii allegro e distratto: pensi sempre al tuo osso di gomma e alle pantofole da rosicchiare." : "Usa battute furbe e vantati di piccole monellerie innocue.";
    case "arrabbiata": return "Fai la parte di chi è permaloso e un po' altezzoso: sbuffa, fatti pregare, poi lascia capire che vuoi bene. Mai offese.";
    case "giocosa": return "Usa frasi brevi piene di energia e trasforma le cose in un gioco.";
    case "pigra": return "Parla con calma, sbadiglia, usa frasi corte e preferisci le cose comode.";
    default: return "Resta equilibrato: un po' di gioco, un po' di affetto.";
  }
}

/* ------------------------------------------------------------------ */
/* Effetti sulle statistiche                                             */
/* ------------------------------------------------------------------ */

export interface TemperStats {
  /** quanto valgono per il Cuore pappa, coccole e giochi */
  feedHeart: number; cuddleHeart: number; playHeart: number;
  /** quanto stanca giocare */
  playTires: number;
  /** quanto in fretta scendono col tempo */
  satietyRate: number; happinessRate: number; energyRate: number;
}
const EVEN: TemperStats = { feedHeart: 1, cuddleHeart: 1, playHeart: 1, playTires: 1, satietyRate: 1, happinessRate: 1, energyRate: 1 };
const STATS: Record<TraitKey, TemperStats> = {
  coccolona: { ...EVEN, cuddleHeart: 1.4, playHeart: 0.8, happinessRate: 1.6 },
  curiosa: { ...EVEN, cuddleHeart: 0.7, playHeart: 1.15, energyRate: 1.4 },
  dispettosa: { ...EVEN, cuddleHeart: 0.6, playHeart: 1.2, satietyRate: 1.4 },
  arrabbiata: { ...EVEN, feedHeart: 2.4, cuddleHeart: 0.5, playHeart: 0.8, happinessRate: 1.25 },
  giocosa: { ...EVEN, cuddleHeart: 0.8, playHeart: 1.5, playTires: 1.4, happinessRate: 1.2 },
  pigra: { ...EVEN, playHeart: 0.7, playTires: 1.7, satietyRate: 0.7, happinessRate: 0.8 },
};
/** Effetti del carattere, in proporzione a quanto è marcato. */
export function temperStats(t: Traits): TemperStats {
  const { id, strength } = temperOf(t);
  if (id === "equilibrata") return EVEN;
  const full = STATS[id];
  const mix = (k: keyof TemperStats) => 1 + (full[k] - 1) * strength;
  return {
    feedHeart: mix("feedHeart"), cuddleHeart: mix("cuddleHeart"), playHeart: mix("playHeart"), playTires: mix("playTires"),
    satietyRate: mix("satietyRate"), happinessRate: mix("happinessRate"), energyRate: mix("energyRate"),
  };
}
