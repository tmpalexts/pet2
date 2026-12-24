// Malattia nel motore: chi è malato si sdraia dov'è e aspetta la pastiglia. Le regole (torti, fame, tempi) sono in `shared/illness.ts`.
import type { Mode, SimState } from "./types";
import { healthOf, withHealth } from "../../../shared/homeWorld";
import { WRONGS_TO_ILL, wrong, type IllCause } from "../../../shared/illness";

/** Lasciato andare con il dito più veloce di così (px al secondo, di lato o verso l'alto) è un lancio. Nella stanza larga il gesto è più ampio. */
export const isThrow = (vx: number, vy: number, W: number): boolean => Math.hypot(vx, Math.min(0, vy)) > Math.max(620, W * 0.8);

/** Quello che può fare anche da malato, o che deve prima finire. «game» lo chiude l'interfaccia. */
const SICK_KEEPS: ReadonlySet<Mode> = new Set<Mode>(["sick", "held", "air", "land", "eat", "sleep", "sleepRitual", "wake", "treat", "game", "session"]);

export const isIll = (s: Pick<SimState, "mindMeta" | "character">): boolean => Boolean(s.mindMeta.mondo?.salute[s.character]?.malato);

/** Un torto al peluche. Torna quanti ne ha addosso: `WRONGS_TO_ILL` = si è ammalato adesso, 0 = era già malato. */
export function hurt(s: Pick<SimState, "mindMeta" | "character">, cause: IllCause): number {
  const world = s.mindMeta.mondo, before = healthOf(world, s.character);
  if (!world || before.malato) return 0;
  const after = wrong(before, cause);
  s.mindMeta.mondo = withHealth(world, s.character, after);
  return after.malato ? WRONGS_TO_ILL : after.torti;
}

/** Deve sdraiarsi adesso? Chi dorme, mangia o è in mano prima finisce. */
export const mustLieDown = (s: SimState): boolean => isIll(s) && !s.sleeping && !s.hop && !s.session && !SICK_KEEPS.has(s.mode);
