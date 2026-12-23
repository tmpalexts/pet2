// Il bisogno di andare in bagno: quando gli scappa, che cosa lascia e in quale angolo. Puro: vale per gioco, server e demo.
// Non fa mai perdere niente: si vede, si pulisce con un tocco, e chi guarda soltanto non viene penalizzato.
import type { MessKind, WorldState } from "./homeWorld";

/** Quando arriva qui ci va, appena non sta facendo altro. */
export const BLADDER_TRIP_AT = 85;
/** A digiuno passano circa 20 minuti da sveglio; con una pappa in mezzo circa 15. */
const PER_MINUTE = 4.25;
const FIRST_MEAL = 20;
const MORE_FOOD = 4;

/** Cresce da sveglio, 0..100. Ritorna il nuovo valore. */
export function tickBladder(value: number, dtSeconds: number, awake: boolean): number {
  if (!awake) return value;
  return Math.min(100, Math.max(0, value + (dtSeconds / 60) * PER_MINUTE));
}

/** Dopo una pappa si avvicina il momento, ma mai subito: prima finisce di mangiare e si gode la pancia piena. */
export function bladderAfterMeal(value: number, alreadyAte: boolean): number {
  return Math.max(value, Math.min(BLADDER_TRIP_AT - PER_MINUTE * 1.5, value + (alreadyAte ? MORE_FOOD : FIRST_MEAL)));
}

/** La cacca solo se ha mangiato, e mai due volte di fila. */
export const nextMess = (w: Pick<WorldState, "mangiato" | "ultimo">): MessKind => (w.mangiato && w.ultimo === "pipi" ? "pupu" : "pipi");

/**
 * Dove mette il tappetino: l'angolo più vicino, poi l'altro, poi il mezzo. Salta i posti già occupati da un altro
 * tappetino o da tazza e vaso rovesciati, dove non si vedrebbe; se non ce n'è uno libero, quello più lontano dal resto.
 * Tutto in pixel: `busy` sono i centri occupati, `edge` quanto stare lontano dal bordo, `gap` quanto dal resto.
 */
export function bathroomSpot(busy: readonly number[], petX: number, W: number, edge: number, gap: number): number {
  const corners = petX < W / 2 ? [edge, W - edge] : [W - edge, edge];
  const spots = [...corners, W * 0.5, W * 0.36, W * 0.64];
  const room = (x: number) => Math.min(Infinity, ...busy.map((b) => Math.abs(b - x)));
  return spots.find((x) => room(x) >= gap) ?? spots.reduce((a, b) => (room(b) > room(a) ? b : a));
}
