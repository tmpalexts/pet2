// Grattini sulla pancia, il premio di `shared/gameUnlocks.ts`: si sdraia a pancia in su, aspetta la mano, si gode i
// grattini e poi si rialza da solo. I tempi stanno su `modeTime` e `modeEnd`, che si fermano mentre scende da una panca.
import type { SimState } from "./types";

/** Quanto aspetta il primo grattino, e quanto resta beato dopo l'ultimo. */
export const BELLY_ASK_MS = 9000;
export const BELLY_JOY_MS = 3200;
/** Un grattino lungo vale una coccola ogni due secondi e mezzo. */
export const BELLY_CARE_S = 2.5;
/** Mezzo corpo disteso, in larghezze del peluche: serve a tenerlo tutto dentro lo schermo. */
export const BELLY_HALF = 0.98;
/** Dopo l'ultimo grattino la zampa scalcia ancora un momento. */
const KICK_S = 0.7;

export function startBelly(s: SimState, now: number): void {
  s.mode = "belly"; s.vx = 0; s.modeTime = 0; s.modeStartWall = now;
  s.modeEnd = now + BELLY_ASK_MS; s.nextThink = s.modeEnd + 5000;
  s.belly = { at: null, careAt: 0 };
}

/** Un grattino. Vero quando è ora di contarlo come una coccola. */
export function scratchBelly(s: SimState, now: number): boolean {
  if (s.mode !== "belly" || !s.belly) return false;
  s.belly.at = s.modeTime;
  s.modeEnd = now + BELLY_JOY_MS; s.nextThink = s.modeEnd + 5000;
  if (s.modeTime - s.belly.careAt < BELLY_CARE_S) return false;
  s.belly.careAt = s.modeTime;
  return true;
}

/** 0 aspetta a occhi aperti, 1 beato, 2 scalcia. Con movimento ridotto la zampa si alza una volta e resta ferma. */
export function bellyFrame(s: SimState, reduced: boolean): 0 | 1 | 2 {
  const at = s.belly?.at;
  if (at == null) return 0;
  if (s.modeTime - at > KICK_S) return 1;
  return reduced || Math.floor(s.modeTime / 0.13) % 2 ? 2 : 1;
}
