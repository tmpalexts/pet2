// Movimento decorativo del corpo: unico punto in cui le oscillazioni calcolate dalle modalità
// diventano valori disegnabili. Puro: nessun DOM, nessun React.

import { clampN } from "./physics";

export interface BodyMotion {
  /** px verso l'alto */
  bob: number;
  /** gradi */
  rot: number;
  /** fattori di scala con perno ai piedi (1 = forma originale) */
  scaleY: number;
  squashX: number;
}

/** Forma massima concessa: sotto il 4% si legge come peso e respiro, oltre sembra un corpo che si gonfia. */
export const MAX_BODY_STRETCH = 0.035;
const STRETCH_GAIN = 0.5;

/**
 * Da seduto ad accucciato (o viceversa) la dissolvenza mostrerebbe due peluche, uno sopra l'altro: si cambia posa di netto.
 * Fra pose sedute l'altezza varia al massimo del 15%, quelle a terra sono più basse di oltre il 20%.
 */
export function posesClash(heightA: number, heightB: number): boolean {
  return Math.min(heightA, heightB) < Math.max(heightA, heightB) * 0.82;
}

const soften = (v: number): number => 1 + clampN((v - 1) * STRETCH_GAIN, -MAX_BODY_STRETCH, MAX_BODY_STRETCH);

/**
 * `reduced`: con «riduci movimento» il corpo resta fermo; pose, spostamenti e reazioni continuano a funzionare.
 * `held`: in mano il corpo segue già il pendolo, con il perno sul dito e non ai piedi.
 */
export function displayedBodyMotion(raw: BodyMotion, opts: { reduced: boolean; held: boolean }): BodyMotion {
  if (opts.reduced) return { bob: 0, rot: 0, scaleY: 1, squashX: 1 };
  if (opts.held) return { ...raw, scaleY: 1, squashX: 1 };
  return { ...raw, scaleY: soften(raw.scaleY), squashX: soften(raw.squashX) };
}
