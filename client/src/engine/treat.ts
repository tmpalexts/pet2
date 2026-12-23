// Il dolcetto che calma: dove si posa, quanto dura e come sta in bocca. Puro: solo numeri, nessun .webp.
// Non è un pasto: toglie la rabbia di colpo (vedi `giveTreat` in anger.ts) e non cambia nessun valore.
import type { CharacterId } from "./types";

/** Fine di ogni morso, fine della masticazione e fine dell'azione, in millisecondi. */
export const TREAT_BITES = [750, 1400, 2050] as const;
export const TREAT_CHEW_MS = 2500;
export const TREAT_MS = 4300;
/** Lunghezza del biscotto intero sul tappeto, in multipli della larghezza del peluche. */
export const TREAT_FLOOR = 0.56;

/** Morsi già dati: 0 = intero, 3 = finito. */
export function treatBites(ms: number): 0 | 1 | 2 | 3 {
  return ms < TREAT_BITES[0] ? 0 : ms < TREAT_BITES[1] ? 1 : ms < TREAT_BITES[2] ? 2 : 3;
}

/**
 * Come lo tiene in bocca, in pixel della posa seduta frontale (larga 400).
 * `lip` è il bordo di sotto del musetto: quel che sta sopra copre il biscotto, che così sembra stretto fra i denti.
 */
export const TREAT_MOUTH: Record<CharacterId, { x: number; y: number; len: number; lip: readonly (readonly [number, number])[] }> = {
  nina: { x: 238, y: 196, len: 148, lip: [[178, 150], [184, 176], [192, 190], [207, 197], [215, 201], [222, 203], [231, 201], [238, 196], [246, 201], [254, 203], [262, 201], [270, 195], [282, 186], [289, 172], [293, 150]] },
  buddy: { x: 204, y: 209, len: 170, lip: [[136, 170], [140, 200], [149, 213], [158, 217], [168, 219], [180, 220], [195, 214], [207, 207], [213, 201], [222, 202], [237, 203], [250, 202], [262, 194], [270, 180], [272, 160]] },
  cookie: { x: 200, y: 256, len: 148, lip: [[143, 226], [150, 246], [158, 257], [170, 262], [185, 259], [200, 255], [212, 259], [226, 262], [240, 258], [248, 246], [256, 226]] },
};

/** Tratto di tappeto che il peluche può raggiungere: gli stessi margini usati da `updateScene`. */
export function treatRange(stageW: number, petW: number, blockLeft = 0, blockRight = 0): { lo: number; hi: number } {
  const edge = Math.max(petW * 0.275, 58);
  const lo = edge + blockLeft, hi = stageW - edge - blockRight;
  return lo > hi ? { lo: stageW / 2, hi: stageW / 2 } : { lo, hi };
}

/**
 * Posto libero sul tappeto: a due passi dal peluche, dalla parte dove c'è più spazio, e non sopra la ciotola
 * o quello che c'è per terra (`busy`, centri in pixel).
 */
export function treatSpot(range: { lo: number; hi: number }, petX: number, petW: number, busy: readonly number[] = []): number {
  const side = petX < (range.lo + range.hi) / 2 ? 1 : -1;
  const spots = [1.7, -1.7, 2.6, -2.6, 1.2, -1.2, 3.5, -3.5].map((k) => Math.min(range.hi, Math.max(range.lo, petX + side * k * petW)));
  const free = (x: number) => [petX, ...busy].reduce((m, b) => Math.min(m, Math.abs(b - x)), Infinity);
  return spots.find((x) => free(x) >= petW * 0.85) ?? spots.reduce((a, b) => (free(b) > free(a) ? b : a));
}

/** Il peluche si è seduto o sdraiato sul biscotto: va spostato, se no gli copre il muso o le zampe. */
export function treatHidden(treatX: number, petX: number, petW: number): boolean {
  return Math.abs(treatX - petX) < petW * 0.62;
}

/** Il biscotto è stato lasciato su di lui? Misura generosa: con il dito non si vede bene cosa c'è sotto. */
export function isOnPet(p: { x: number; y: number }, pet: { x: number; y: number; w: number; h: number }): boolean {
  return Math.abs(p.x - pet.x) < pet.w / 2 + 34 && p.y > pet.y - pet.h - 34 && p.y < pet.y + 30;
}
