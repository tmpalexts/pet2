// Regole pure di transizione e priorità delle modalità di scena (Lotto 4C).
// Zero React, zero DOM, zero `window`, zero `performance.now` (usa sempre il parametro `now` iniettato!).

import type { ChewItem, Sim } from "./types";
import { clampN, moveToward } from "./physics";

/** Priorità esplicita della nanna: se dorme, la modalità deve essere sonno/rituale (salvo mani o caduta in corso). */
export function enforceSleepPriority(s: Sim, now: number): void {
  if (s.sleeping && !["held", "air", "land", "sleep", "sleepRitual"].includes(s.mode)) {
    s.mode = "sleepRitual";
    s.modeStartWall = now;
    s.modeTime = 0;
    s.modeEnd = now + 4200;
  }
}

/** Chiude la sessione di gioco (o il bagno) in corso, da qualunque parte arrivi l'interruzione.
 *  Il bagno già avvenuto (fase «away») conta come fatto; se lo si interrompe prima, gli scappa ancora e ci torna. */
export function endSession(s: Sim): void {
  if (!s.session) return;
  if (s.session.id === "bagno" && s.session.phase === "away") s.leak = false;
  s.session = null;
  if (s.mode === "session") { s.mode = "sit"; s.modeTime = 0; }
}

/** Tempo massimo per portare l'oggetto nell'angolo scelto, e durata intera di una rosicchiata. */
export const CHEW_CARRY_S = 1.7;
const CHEW_MODE_MS = 9000;
/** Dispetto di Nina e Cookie (dura `ms`). Buddy non fa dispetti: prende l'osso o la pantofola, a turno, e li rosicchia. */
export function startMischief(s: Sim, now: number, ms: number, W: number, petW: number, item?: ChewItem): void {
  s.mode = "mischief"; s.modeTime = 0;
  s.modeEnd = now + (s.character === "buddy" ? CHEW_MODE_MS : ms);
  if (s.character !== "buddy") return;
  s.chewItem = item ?? (s.chewItem === "bone" ? "slipper" : "bone");
  const step = Math.min(W * 0.36, petW * 2);
  s.targetX = clampN(s.x > W / 2 ? s.x - step : s.x + step, W * 0.24, W * 0.76); /* lontano da tazza e vaso */
}

/** Una sessione vive solo in modalità «session»: se un tocco, una presa, la chat o un cambio profilo
 *  portano altrove il peluche, il gioco finisce (prima restava congelato, anche con lui nascosto nella scatola). */
export function enforceSessionMode(s: Sim): void {
  if (s.session && s.mode !== "session") endSession(s);
}

/** Stato immediato della nanna vera (usato da «Nanna» della UI e dalla stanza toccabile cestino, e da `clearState`). */
export function startSleepStatePure(s: Sim, now: number, groundY: number): void {
  s.lastLocalActionAt = now;
  s.sleeping = true;
  s.sleepSince = now;
  s.sleepOverrideUntil = now + 12000;
  s.mode = "sleepRitual";
  s.modeStartWall = now;
  s.modeTime = 0;
  s.modeEnd = now + 4200;
  s.vx = 0;
  s.vy = 0;
  s.y = groundY;
  s.ball = null;
  s.bowlUntil = 0;
  s.game = null;
  s.emotionOverride = "assonnata";
  s.emotionUntil = now + 8000;
}

/** Ingresso in modalità di camminata verso `targetX` a velocità indicata (usato anche dalla stanza toccabile!). */
export function startWalkToPure(s: Sim, targetX: number, speed: number): void {
  s.targetX = targetX;
  s.speed = speed;
  s.mode = "walk";
  s.modeTime = 0;
  s.vx = s.targetX >= s.x ? Math.abs(s.vx) : -Math.abs(s.vx);
}

/** Sveglia morbida pura dallo stato di riposo. */
export function startWakeStatePure(s: Sim, now: number): void {
  s.sleeping = false;
  s.sleepOverrideUntil = now + 15000;
  s.mode = "wake";
  s.modeStartWall = now;
  s.modeTime = 0;
  s.modeEnd = now + 2800;
  s.emotionOverride = "assonnata";
  s.emotionUntil = now + 3200;
}

/** Svolta morbida della faccia (`face` passa da -1 a 1 senza schiacciare il sprite a 0!). */
export function advanceFaceTurn(s: Pick<Sim, "face" | "dir">, dt: number): number {
  s.face = moveToward(s.face, s.dir, dt * 24);
  return Math.abs(s.face) < 0.8 ? 0.8 * s.dir : s.face;
}

