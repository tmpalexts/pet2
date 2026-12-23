// Modulo puro condiviso client/server: calcolo dell'umore e parole gentili da mostrare.
// Nessun import Node, React o asset: importabile sia da server sia da client sia da test Node.

export type MoodKey = "dorme" | "affamata" | "stanca" | "triste" | "felice" | "serena";

export interface MoodInput {
  satiety: number;
  happiness: number;
  energy: number;
  sleeping: boolean;
}

/**
 * Stessa logica dei tipi enum di stateSchema (nessuna nuova chiave che rompa i client):
 * la differenza è solo che il client può calcolarla sui valori vivi in RAM ogni mezzo secondo.
 */
export function moodFromStats(p: MoodInput): MoodKey {
  if (p.sleeping) return "dorme";
  if (p.satiety < 30) return "affamata";
  if (p.energy < 30) return "stanca";
  if (p.happiness < 30) return "triste";
  if (p.satiety > 60 && p.happiness > 60 && p.energy > 60) return "felice";
  return "serena";
}

const MOOD_TEXT_FEMM: Record<MoodKey, string> = {
  dorme: "Sta dormendo",
  affamata: "Vorrebbe la pappa",
  stanca: "È assonnata",
  triste: "Vuole coccole",
  felice: "Felicissima",
  serena: "Serena",
};

const MOOD_TEXT_MASC: Record<MoodKey, string> = {
  dorme: "Sta dormendo",
  affamata: "Vorrebbe la pappa",
  stanca: "È assonnato",
  triste: "Vuole coccole",
  felice: "Felicissimo",
  serena: "Sereno",
};

/** Etichetta italiana morbida (zero parole ansiogene sullo schermo). */
export function moodLabelIt(mood: MoodKey, masc: boolean): string {
  return (masc ? MOOD_TEXT_MASC : MOOD_TEXT_FEMM)[mood] ?? "Serena";
}
