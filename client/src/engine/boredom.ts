// La noia nel motore: sale da sola (shared/animalMind.ts), scende solo giocando. Da annoiato si spalma a terra e sbuffa.
import { BORED_AT } from "../../../shared/animalMind";
import { clampN } from "./physics";
import { temperPace } from "./temperActs";
import type { SimState } from "./types";

/** Punti di noia tolti in un secondo: a un gioco in cui la persona fa qualcosa, e rincorrendo il dito o il giocattolo. */
export const GAME_FUN = 1.3;
/** E tutti insieme quando il gioco finisce, vinto o perso. */
export const GAME_END_FUN = 25;
export const CHASE_FUN = 4;
/** Secondi senza un gesto: poi il gioco non lo diverte più. */
export const WATCHING_S = 8;
/** Da qui in su ogni tanto si trova qualcosa da combinare. */
export const TROUBLE_AT = 80;

export const isBored = (s: Pick<SimState, "needs">): boolean => s.needs.noia >= BORED_AT;
export function amuse(s: Pick<SimState, "needs">, points: number): void { s.needs.noia = Math.max(0, s.needs.noia - points); }

/** Si spalma sul tappeto a pancia in giù e aspetta che qualcuno giochi con lui. */
export function startBored(s: SimState, now: number, ms: number): void {
  s.mode = "bored"; s.modeTime = 0; s.modeStartWall = now;
  s.modeEnd = now + ms; s.nextThink = s.modeEnd + 3000;
  s.vx = 0; s.route = null;
}

/** Di corsa: verso il dito, o verso il punto toccato. Ogni carattere ha il suo passo, ma corre davvero anche il più pigro. */
export const runSpeed = (s: Pick<SimState, "traits">, petW: number, reduced = false): number =>
  clampN(petW * 2.6, 335, 560) * (1 + (temperPace(s) - 1) * 0.4) * (reduced ? 0.6 : 1);
/** Corre fino a `x` e lì si ferma. */
export function dashTo(s: SimState, x: number, now: number, speed: number): void {
  s.targetX = x; s.dash = { x, v: speed };
  s.speed = speed; s.dir = x >= s.x ? 1 : -1; s.forceRunUntil = 0;
  s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 8500;
}
