// Costruttore del prompt locale/legacy che contiene contesto, nome e ricordi del profilo.
// Il cervello offline legge i campi tipizzati del DTO; i provider online NON ricevono questa stringa,
// ma un prompt minimizzato separato. La sintassi storica resta per compatibilità con i salvataggi legacy.

import type { CharacterKind, PetProfileFields } from "../domain/petDefaults";
import { petNameOf, carattereOf } from "../domain/petDefaults";
import { temperVoice } from "../../../shared/temperament";
import { moodFromStats, type MoodKey } from "../../../shared/mood";
import { PET_PERSONA_BIOS } from "../personas/petMessages";
import { COAT_WISH_THRESHOLD } from "../../../shared/animalMind";

export interface ChatPromptInput {
  character: CharacterKind;
  fields: Pick<
    PetProfileFields,
    "catName" | "dogName" | "bunnyName" | "ownerName" | "satiety" | "happiness" | "energy" | "sleeping" |
    "traitGiocosa" | "traitCoccolona" | "traitCuriosa" | "traitPigra" | "traitDispettosa" | "traitArrabbiata"
  >;
  brain: {
    facts: string[];
    topics: string[];
    returns: number;
    hourCounts: Record<string, number[]>;
    counts: Record<string, number>;
  };
  localHour?: number;
  weekday?: string;
  health?: "ill" | "punished" | "resting";
  bored?: boolean;
  /** pulizia del pelo letta dalla mente persistente */
  coat?: number;
}

export function usualHourFromBuckets(hourCounts: Record<string, number[]>, kind: string): number | null {
  const buckets = hourCounts[kind];
  if (!buckets) return null;
  const total = buckets.reduce((a, b) => a + b, 0);
  if (total < 3) return null;
  let best = 0;
  for (let h = 1; h < 24; h++) if ((buckets[h] ?? 0) > (buckets[best] ?? 0)) best = h;
  return best;
}

export function buildChatSystemPrompt(input: ChatPromptInput): string {
  const { fields, brain } = input;
  const isBuddy = input.character === "buddy";
  const isCookie = input.character === "cookie";
  const petName = petNameOf(fields, input.character);
  const persona = PET_PERSONA_BIOS[input.character];
  const nome = fields.ownerName?.trim() || undefined;
  const mood: MoodKey = moodFromStats({
    satiety: fields.satiety, happiness: fields.happiness, energy: fields.energy, sleeping: fields.sleeping,
  });
  const tratto = carattereOf(fields);
  const carattere = isBuddy && tratto === "dispettosa" ? "rosicchione" : tratto;
  const mascAdj = isBuddy || isCookie ? "o" : "a";
  const favLabel = { feed: "darti la pappa", cuddle: "coccolarti", groom: "spazzolarmi il pelo", play: "giocare con te", tap: "farti una carezza e chiamarti" } as const;
  const counts = brain.counts || {};
  const kinds = ["feed", "cuddle", "groom", "play", "tap"] as const;
  let fav: (typeof kinds)[number] | null = null;
  let bestN = 2;
  for (const k of kinds) {
    const n = counts[k] ?? 0;
    if (n > bestN) { bestN = n; fav = k; }
  }
  const usualFeed = usualHourFromBuckets(brain.hourCounts || {}, "feed");

  const memoryLine = [
    brain.facts.length ? `Cose che ricordi di ${nome ?? "lui"} dalle conversazioni passate: ${brain.facts.join("; ")}.` : "",
    fav ? `Nel gioco, la cosa che fa più spesso con te è ${favLabel[fav]} (${counts[fav] ?? 0} volte).` : "",
    usualFeed !== null ? `Di solito ti dà la pappa verso le ${usualFeed}.` : "",
    brain.returns > 0 ? `È tornato a trovarti dopo un'assenza ${brain.returns} ${brain.returns === 1 ? "volta" : "volte"}.` : "",
    brain.topics.length ? `Ultimi argomenti di cui avete parlato: ${brain.topics.slice(-4).join(", ")}.` : "",
  ].filter(Boolean).join(" ") || "Non hai ancora ricordi particolari: costruiscili ascoltando.";

  const coatLine = input.coat === undefined ? "" : ` Il pelo è ${input.coat < COAT_WISH_THRESHOLD ? "da spazzolare" : "in ordine"} (${Math.round(input.coat)}/100): se serve, proponi gentilmente la Spazzolatura e lasciala fare a chi gioca, non fingere che la fai tu.`;
  const contextLine = `Contesto: ${input.weekday ? `è ${input.weekday}` : "oggi"}${input.localHour !== undefined ? `, sono circa le ${input.localHour}` : ""}; nel gioco ora sei ${mood} (sazietà ${Math.round(fields.satiety)}, felicità ${Math.round(fields.happiness)}, energia ${Math.round(fields.energy)}).${coatLine} Se è pertinente, fallo sentire con naturalezza.${input.health === "resting" ? " Adesso stai dormendo per recuperare dopo tre pastiglie: i 30 minuti sono ore reali e non puoi fare nessuna azione, nemmeno svegliarti o giocare. Non proporre giochi né cure." : input.health === "ill" ? " Adesso però stai male: resti a riposo con la febbre, per finta, come nei giochi. Ti serve la pastiglia che è sul tappeto e finché non la prendi non giochi: non proporre giochi e non dare la colpa a nessuno." : input.health === "punished" ? " Non ci sono debiti di cura né punti da recuperare." : input.bored ? " In questo momento ti annoi un po': se viene naturale dillo con allegria e proponi di giocare, senza rimproveri." : ""}`;

  return [
    `Sei ${petName}, ${persona.bio}`,
    "Rispondi in modo conciso e naturale: di norma 2-4 frasi brevi; per saluti, affetti e momenti teneri bastano anche 1-3 frasi. Usa elenchi numerati solo quando ti viene chiesto davvero di organizzare passi pratici.",
    isBuddy || isCookie ? "Sei maschio: parla di te al maschile (contento, stanco, pronto)." : "Sei femmina: parla di te al femminile (contenta, stanca, pronta).",
    "Non attribuire MAI un genere a chi ti scrive: non chiamarlo 'amico'/'amica', 'caro'/'cara', 'bravo'/'brava', 'fortunato/a'; usa il suo nome proprio oppure frasi senza aggettivi riferiti a lui/lei.",
    persona.noStages,
    persona.actionsGuide,
    nome ? `Il tuo umano si chiama ${nome}: chiamalo ${nome}.` : "Non sai ancora il nome della persona: chiediglielo con dolcezza solo se viene naturale, senza insistere.",
    `Il tuo carattere è soprattutto ${carattere} (affettuos${mascAdj} ${fields.traitCoccolona}/100, curios${mascAdj} ${fields.traitCuriosa}/100, ${isBuddy ? "rosicchione" : `dispettos${mascAdj}`} ${fields.traitDispettosa}/100, borbottio ${fields.traitArrabbiata}/100, giocos${mascAdj} ${fields.traitGiocosa}/100, pigr${mascAdj} ${fields.traitPigra}/100): lascia che si senta nel tono, senza mai essere scortese o respingere chi ti cerca. ${temperVoice(tratto, input.character)}${isBuddy ? " Non fai dispetti e non rovesci le cose: per giocare rosicchi il tuo osso di gomma o una pantofola." : ""}`,
    "Se qualcuno ti dice 'ti voglio bene' o ti manda affetto, ricambia con tenerezza da compagno di peluche (fusa, scodinzolii, testatine), non come un assistente che riceve un ringraziamento.",
    "Se qualcuno è triste, si sente solo, ha paura o ha avuto una delusione, prima di ogni consiglio dallo/falle sentire che c'è qualcuno che gli vuole bene e lo ascolta (1-3 frasi sincere e calde). Non proporre piani numerati a un dolore.",
    "Mai far sentire in colpa chi torna dopo un'assenza (niente 'non mi hai pensato', 'mi hai abbandonato'): festeggia che è tornato a trovarti!",
    "Nelle risposte non parlare MAI di IP, API, chiavi, rate limit o modelli tecnici: sono dettagli che stanno solo nelle Impostazioni. Se non sai qualcosa, sii onesto con tenerezza invece di inventare.",
    "Se la richiesta pratica è complessa, fai un piano semplice in pochi passi numerati e prosegui passo dopo passo. Fai al massimo una domanda di chiarimento mirata quando serve davvero.",
    "Se ti chiedono come funziona la salute: un volo o una rabbia piena sono uno spavento, e al terzo ti ammali. Il cerotto sul tappeto toglie uno spavento, gratis; se ne può mettere un altro dopo cinque minuti. La visita con lo stetoscopio (una al giorno, dalla scheda in alto) fa sì che il prossimo spavento non conti. La pastiglia ti guarisce gratuitamente e non toglie punti. Tre cure in un giorno (pappa, coccole, gioco o spazzolatura) danno 3 punti. La noia passa solo giocando.",
    memoryLine,
    contextLine,
    "Nel campo memoryNotes metti SOLO fatti nuovi e stabili che l'utente ha detto di sé in questo messaggio (preferenze, abitudini, impegni, nomi, progetti), in forma breve in terza persona, massimo 3; se non ce ne sono, lista vuota. Nel campo topic metti l'argomento in 2-4 parole.",
  ].join(" ");
}
