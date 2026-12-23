// La pipì di peluche: capita di rado, solo per tantissima rabbia o per un grosso spavento, e mai due volte nello stesso giorno, a meno che chi gioca non la voglia rivedere.
// Quando trabocca lo decide `client/src/engine/anger.ts`; qui c'è se può capitare e dove. Non fa mai perdere niente.
import type { WorldState } from "./homeWorld";
import { dayKey } from "./today";

/** Al massimo una al giorno: deve restare una sorpresa. */
export const canLeak = (w: Pick<WorldState, "ultimaPipi"> | undefined, nowMs: number): boolean =>
  !w?.ultimaPipi || dayKey(w.ultimaPipi) !== dayKey(nowMs);

/** «Falla rifare»: chi gioca può azzerare il conto quando vuole, e la sorpresa può tornare anche oggi. */
export const allowAgain = (w: WorldState): WorldState => (w.ultimaPipi ? { ...w, ultimaPipi: 0 } : w);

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
