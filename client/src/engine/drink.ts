// Bere: lo fa da solo, senza che nessuno glielo chieda. Dopo la pappa, dopo un gioco e dopo la pastiglia, oppure ogni tanto.
// Non cambia nessun valore: è una cosa sua, da guardare.
import type { SimState } from "./types";
import { mealPetX, placeMeal } from "./meal";

export const DRINK_MS = 4600;
/** finito di bere, la ciotola resta lì ancora un momento */
export const BOWL_STAYS_MS = 2400;
/** con la sete non beve due volte di fila; senza sete beve comunque ogni tanto */
export const THIRST_GAP_MS = 90_000;
export const SIP_EVERY_MS = 420_000;

/** È ora di bere? La prima volta fa solo partire il conto. */
export function wantsWater(s: Pick<SimState, "thirsty" | "drankAt">, now: number): boolean {
  s.drankAt ??= now - THIRST_GAP_MS;
  const since = now - s.drankAt;
  return since >= SIP_EVERY_MS || (Boolean(s.thirsty) && since >= THIRST_GAP_MS);
}

/**
 * Compare la ciotola dell'acqua accanto a lui e ci si china sopra senza spostarsi. Verso il centro della stanza,
 * oppure dall'altra parte se lì c'è qualcosa da pulire o da raccogliere (`busy`, centri in pixel).
 */
export function startDrink(s: SimState, now: number, petW: number, W: number, busy: readonly number[] = []): void {
  const reach = Math.abs(mealPetX(s.character, 1, 0, 1, petW)), home = s.x < W / 2 ? 1 : -1;
  const free = (x: number) => busy.reduce((m, b) => Math.min(m, Math.abs(b - x)), Infinity);
  const [here, there] = [home, -home].map((d) => placeMeal(s.character, s.x, petW, W, s.x + d * reach)) as [ReturnType<typeof placeMeal>, ReturnType<typeof placeMeal>];
  const still = Math.abs(mealPetX(s.character, 1, there.bowlX, there.dir, petW) - s.x) < petW * 0.3; /* vicino al bordo dovrebbe scivolare: resta di qua */
  const at = still && free(here.bowlX) < petW * 0.6 && free(there.bowlX) > free(here.bowlX) ? there : here;
  s.bowlX = at.bowlX; s.dir = at.dir;
  s.vx = 0; s.route = null;
  s.mode = "drink"; s.modeTime = 0; s.modeStartWall = now; s.modeEnd = now + DRINK_MS;
  s.nextThink = s.modeEnd + 8000;
  s.bowlUntil = s.modeEnd + BOWL_STAYS_MS;
  s.thirsty = false; s.drankAt = now;
}
