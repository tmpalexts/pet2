// Come salgono e scendono Pappa, Cuore ed Energia. Una sola regola per server e gioco.
// Vicino al massimo ogni cura vale sempre meno: a 100 ci si arriva solo con una nanna intera,
// e il Cuore non può essere pieno se la pancia è vuota o se ha sonno.

export type StatKey = "satiety" | "happiness" | "energy";
export interface Stats3 { satiety: number; happiness: number; energy: number }
export const STAT_LABEL: Readonly<Record<StatKey, string>> = { satiety: "Pappa", happiness: "Cuore", energy: "Energia" };

/** Sotto questo valore una cura vale per intero; sopra, sempre meno. */
export const FULL_VALUE_UP_TO = 50;
/** Sopra questo valore il peluche ha mangiato abbastanza e rifiuta la pappa. */
export const FULL_AT = 92;

/** Il Cuore è il più difficile da riempire: ripetere sempre la stessa cosa non basta, serve un po' di tutto. */
const HEART_STEEP = 2;

const clamp = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));

/** Aggiunge `amount` punti a un valore: per intero fino a 50, poi con sempre meno effetto. `steep` alto = rallenta prima. */
export function raise(value: number, amount: number, steep = 1): number {
  let v = clamp(value);
  for (let left = Math.max(0, amount); left > 0; left -= 1) {
    const above = Math.max(0, v - FULL_VALUE_UP_TO) / (100 - FULL_VALUE_UP_TO);
    const share = 0.06 + 0.94 * Math.pow(1 - above, steep);
    v += Math.min(1, left) * share;
  }
  return Math.min(100, v);
}

/** Fin dove può arrivare il Cuore con questa pancia e questa energia: 100 se entrambe sono almeno a 55. */
export function heartLimit(satiety: number, energy: number): number {
  const low = Math.min(clamp(satiety), clamp(energy));
  return low >= 55 ? 100 : 60 + (40 * low) / 55;
}

/** Il Cuore dopo qualcosa di bello, con il limite della pancia e dell'energia. Non toglie mai niente. */
export function raiseHeart(s: Stats3, amount: number): number {
  return Math.max(clamp(s.happiness), Math.min(heartLimit(s.satiety, s.energy), raise(s.happiness, amount, HEART_STEEP)));
}

/** Applica un effetto misto (un oggetto, un premio): i valori positivi rallentano verso il massimo, i negativi si fermano a 30. */
export function applyEffect<T extends Stats3>(s: T, e: Partial<Stats3>): T {
  const step = (v: number, by = 0) => (by >= 0 ? raise(v, by) : Math.max(v + by, Math.min(v, 30)));
  const satiety = step(s.satiety, e.satiety), energy = step(s.energy, e.energy);
  const heart = e.happiness ?? 0;
  return { ...s, satiety, energy, happiness: heart >= 0 ? raiseHeart({ satiety, energy, happiness: s.happiness }, heart) : step(s.happiness, heart) };
}

/** «Cuore +6, Energia -3»: solo quello che è cambiato davvero, arrotondato. */
export function changeText(before: Stats3, after: Stats3): string {
  return (["satiety", "happiness", "energy"] as const)
    .map((k) => ({ k, d: Math.round(after[k]) - Math.round(before[k]) }))
    .filter(({ d }) => d !== 0)
    .map(({ k, d }) => `${STAT_LABEL[k]} ${d > 0 ? "+" : "−"}${Math.abs(d)}`)
    .join(", ");
}
