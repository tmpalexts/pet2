// Fisica pura della scena (Lotto 4C): nessun DOM, nessun `performance.now`, nessuna immagine `.webp`.
// Usata sia dal motore di scena (`update.ts`) sia dai comandi utente in `App.tsx` tramite funzioni pure.

import type { Sim } from "./types";

export const GRAV = 2400;
export const clampN = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const moveToward = (v: number, target: number, maxDelta: number): number =>
  v < target ? Math.min(target, v + maxDelta) : Math.max(target, v - maxDelta);
export const damp = (k: number, dt: number): number => 1 - Math.exp(-k * dt);

/**
 * Calcola l'impulso di salto verso `(tx, ty)` mutando lo stato passato (`Sim` puro).
 * `now` è iniettato dall'esterno (non chiama `performance.now()`), esattamente come richiede il Lotto 4C.
 */
export function computeJumpVelocity(
  s: Pick<Sim, "x" | "y">,
  tx: number,
  ty: number,
  power = 1,
): { vx: number; vy: number; dir: 1 | -1 } {
  const rise = Math.max(60, s.y - ty);
  const vy = -Math.sqrt(2 * GRAV * rise) * power;
  const tAir = (2 * Math.abs(vy)) / GRAV;
  const vx = clampN((tx - s.x) / Math.max(0.35, tAir), -460, 460);
  return { vx, vy, dir: vx >= 0 ? 1 : -1 };
}

/**
 * Esegue il salto sullo stato `s` (mutazione controllata dell'unico oggetto `Sim`, senza React né DOM).
 * Il suono di salto non viene riprodotto qui ma restituito come indicazione al chiamante (`shouldPlaySound`).
 */
export function applyJump(
  s: Sim,
  tx: number,
  ty: number,
  now: number,
  power = 1,
): { vx: number; vy: number; dir: 1 | -1 } {
  const res = computeJumpVelocity(s, tx, ty, power);
  s.vy = res.vy;
  s.vx = res.vx;
  s.dir = res.dir;
  s.mode = "air";
  s.modeTime = 0;
  s.modeStartWall = now;
  s.airTarget = { x: tx, y: ty };
  return res;
}

/**
 * Passo fisico del giocattolo lanciato nella stanza (`s.ball`) con sotto-passaggi fissi a 240 Hz.
 * Identico alle leggi fisiche della v21 (gravità 0.85*GRAV, rimbalzo 0.55, attrito muri e pavimento), ma pura.
 */
export function stepToyBallPhysics(
  b: { x: number; y: number; vx: number; vy: number },
  dt: number,
  W: number,
  gY: number,
  dragging: boolean,
): void {
  if (dragging) {
    b.vx = 0;
    b.vy = 0;
    b.x = clampN(b.x, 28, W - 28);
    b.y = clampN(b.y, 75, gY);
    return;
  }
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    b.vy += GRAV * 0.85 * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    if (b.y >= gY) {
      b.y = gY;
      b.vy = Math.abs(b.vy) > 180 ? -b.vy * 0.55 : 0;
      b.vx *= 0.995;
    }
    if (b.x < 28) {
      b.x = 28;
      b.vx = Math.abs(b.vx) * 0.8;
    }
    if (b.x > W - 28) {
      b.x = W - 28;
      b.vx = -Math.abs(b.vx) * 0.8;
    }
    b.vx *= Math.pow(0.45, h);
  }
}

/** Integrazione a terra con attrito morbido (chiamata da `update.ts` nelle modalità non `held`/`air`). */
export function integrateGroundedMotion(
  s: Sim,
  dt: number,
  W: number,
  gY: number,
  half: number,
  steering: boolean,
): void {
  if (s.mode !== "held" && s.mode !== "air") {
    if (!steering) s.vx = moveToward(s.vx, 0, 1050 * dt);
    s.x += s.vx * dt;
    if (s.mode !== "game") {
      s.y += (gY - s.y) * damp(11, dt);
      if (Math.abs(gY - s.y) < 0.5) s.y = gY;
    }
  }
  if (s.mode !== "held" && s.mode !== "air") {
    s.x = clampN(s.x, Math.max(half * 0.55, 58), W - Math.max(half * 0.55, 58));
  } else if (s.mode === "air") {
    s.x = clampN(s.x, half * 0.55, W - half * 0.55);
  }
}
