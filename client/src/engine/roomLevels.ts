// La stanza su tre piani: tappeto (0), panca bassa (1) e panca alta sotto la finestra (2).
// Puro: dice dove si sta in piedi, come si sale e si scende e dove stanno le cose. Le misure vengono dai due dipinti
// (`stanza-nina.webp`, `stanza-nina-wide.webp`) e passano dalla stessa proiezione che li disegna.
import { groundYFor, projectRoomPoint } from "./roomLayout";
import { clampN } from "./physics";
import type { ObjId } from "../../../shared/homeWorld";
import { WORLD_OBJECT_EDGE, WORLD_OBJECT_SIZE } from "../../../shared/homeWorld";
import type { UsableGift } from "../../../shared/roomGifts";

export type LevelId = 0 | 1 | 2;

export interface RoomLevel {
  id: 1 | 2;
  /** piano visibile, in pixel della scena */
  x0: number; x1: number;
  /** dove può stare il centro del peluche */
  min: number; max: number;
  /** altezza della seduta ai due capi: la panca bassa del telefono è in prospettiva */
  y0: number; y1: number;
  /** dove il mobile tocca il pavimento */
  base: number;
  /** più in fondo alla stanza, un po' più piccolo */
  depth: number;
}

interface Shape { nx0: number; nx1: number; ny0: number; ny1: number; base: number; depth: number }
/* linea delle zampe sulle due sedute, frazioni dell'immagine */
const WIDE: readonly [Shape, Shape] = [
  { nx0: 0.492, nx1: 0.694, ny0: 0.641, ny1: 0.641, base: 0.75, depth: 0.92 },
  { nx0: 0.71, nx1: 0.978, ny0: 0.592, ny1: 0.622, base: 0.79, depth: 0.95 },
];
const PORTRAIT: readonly [Shape, Shape] = [
  { nx0: 0.05, nx1: 0.468, ny0: 0.638, ny1: 0.592, base: 0.72, depth: 0.92 },
  { nx0: 0.492, nx1: 0.85, ny0: 0.516, ny1: 0.536, base: 0.72, depth: 0.9 },
];

/** Con meno dislivello di così salire non si vedrebbe (schermi minuscoli): si resta su un piano solo. */
const MIN_RISE = 40;

/** I due piani rialzati, o un elenco vuoto quando lo schermo è troppo basso per usarli. */
export function roomLevels(W: number, H: number, wide: boolean, petW: number): readonly RoomLevel[] {
  const ground = groundYFor(W, H, wide);
  const out = (wide ? WIDE : PORTRAIT).map((s, i): RoomLevel => {
    const a = projectRoomPoint(s.nx0, s.ny0, W, H, wide), b = projectRoomPoint(s.nx1, s.ny1, W, H, wide);
    const x0 = Math.max(0, a.x), x1 = Math.min(W, b.x);
    const at = (x: number) => a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
    const mid = (x0 + x1) / 2, side = Math.min((x1 - x0) / 2, petW * 0.46 * s.depth);
    return { id: (i + 1) as 1 | 2, x0, x1, min: Math.min(mid, x0 + side), max: Math.max(mid, x1 - side), y0: at(x0), y1: at(x1), base: projectRoomPoint(0, s.base, W, H, wide).y, depth: s.depth };
  });
  /* sopra la panca alta il peluche deve starci tutto, sotto la testata */
  const headroom = Math.min(petW * 2.2, 100 + petW * 1.2);
  const fits = out.every((l) => ground - Math.max(l.y0, l.y1) >= MIN_RISE && l.x1 - l.x0 >= petW * 1.2) && Math.min(out[1]!.y0, out[1]!.y1) > headroom;
  return fits ? out : [];
}

export function levelOf(levels: readonly RoomLevel[], id: LevelId | undefined): RoomLevel | null {
  return id ? levels[id - 1] ?? null : null;
}

/** Linea delle zampe in quel punto del piano; sul tappeto è la linea del pavimento. */
export function footY(level: RoomLevel | null, x: number, groundY: number): number {
  if (!level) return groundY;
  return level.y0 + (clampN(x, level.x0, level.x1) - level.x0) / Math.max(1, level.x1 - level.x0) * (level.y1 - level.y0);
}

export function depthOf(level: RoomLevel | null): number {
  return level?.depth ?? 1;
}

/** Piano sotto il dito: la seduta (con un po' di margine) o il fronte del mobile. */
export function hitLevel(px: number, py: number, levels: readonly RoomLevel[]): RoomLevel | null {
  return levels.find((l) => px >= l.x0 && px <= l.x1 && py > footY(l, px, 0) - 34 && py < l.base) ?? null;
}

/** Piano su cui si posa cadendo da `prevY` a `y`: il primo incontrato dall'alto. */
export function landingLevel(levels: readonly RoomLevel[], x: number, prevY: number, y: number): RoomLevel | null {
  let best: RoomLevel | null = null;
  for (const l of levels) {
    const f = footY(l, x, 0);
    if (x > l.x0 && x < l.x1 && prevY <= f + 1 && y >= f && (!best || f < footY(best, x, 0))) best = l;
  }
  return best;
}

export interface Hop { x0: number; y0: number; x1: number; y1: number; to: LevelId; t: number; dur: number; peak: number }
export interface RouteStep { /** dove camminare sul piano di adesso */ walkTo: number; /** balzo da fare arrivati lì */ hop: { to: LevelId; x: number } | null }

/**
 * Prossima mossa per arrivare a `goal`. In su si sale a gradini (tappeto, panca bassa, panca alta),
 * in giù si salta direttamente: come fa un gatto.
 */
export function routeStep(levels: readonly RoomLevel[], from: LevelId, x: number, goal: { level: LevelId; x: number }, petW: number, W: number): RouteStep {
  const here = levelOf(levels, from);
  const inHere = (v: number) => (here ? clampN(v, here.min, here.max) : clampN(v, Math.min(58, W / 2), Math.max(W - 58, W / 2)));
  if (goal.level === from || (goal.level > 0 && !levelOf(levels, goal.level))) return { walkTo: inHere(goal.x), hop: null };
  if (goal.level < from) {
    if (goal.level === 0) {
      const walkTo = inHere(x);
      return { walkTo, hop: { to: 0, x: clampN(clampN(goal.x, walkTo - petW * 0.9, walkTo + petW * 0.9), Math.min(58, W / 2), Math.max(W - 58, W / 2)) } };
    }
    const down = levelOf(levels, goal.level)!;
    return { walkTo: here!.min, hop: { to: goal.level, x: clampN(goal.x, Math.max(down.min, down.max - petW * 0.8), down.max) } };
  }
  const to = (from + 1) as 1 | 2;
  const up = levelOf(levels, to)!;
  if (from === 0) {
    const land = clampN(goal.level === 1 ? goal.x : up.max, up.min, up.max);
    return { walkTo: inHere(clampN(x, land - petW * 0.7, land + petW * 0.7)), hop: { to, x: land } };
  }
  return { walkTo: here!.max, hop: { to, x: clampN(goal.x, up.min, Math.min(up.max, up.min + petW * 0.8)) } };
}

/** Il balzo fra due piani: su con slancio, giù morbido. Con «riduci movimento» è uno spostamento breve senza arco. */
export function makeHop(levels: readonly RoomLevel[], x: number, y: number, to: LevelId, toX: number, groundY: number, reduced: boolean): Hop {
  const y1 = footY(levelOf(levels, to), toX, groundY);
  const rise = y - y1;
  return { x0: x, y0: y, x1: toX, y1, to, t: 0, dur: reduced ? 0.22 : rise > 0 ? 0.5 : 0.44, peak: reduced ? 0 : rise > 0 ? 34 + rise * 0.18 : 26 };
}

export function hopAt(h: Hop): { x: number; y: number; k: number } {
  const k = clampN(h.t / h.dur, 0, 1);
  return { x: h.x0 + (h.x1 - h.x0) * k, y: h.y0 + (h.y1 - h.y0) * k - h.peak * 4 * k * (1 - k), k };
}

/* ------------------------------------------------------------------ */
/* Dove stanno le cose                                                   */
/* ------------------------------------------------------------------ */

export interface ObjectPlace {
  id: ObjId;
  /** quando è in piedi: piano, centro, linea d'appoggio e grandezza */
  level: LevelId; x: number; y: number; scale: number;
  /** quando è a terra: spigolo su cui gira e verso in cui cade (1 = a destra) */
  pivot: number; dir: 1 | -1;
}

/** Tazza sulla panca bassa, vaso sulla panca alta. Rovesciati finiscono sul pavimento, sotto il loro posto. */
export function objectPlaces(W: number, groundY: number, petW: number, levels: readonly RoomLevel[], wide: boolean): ObjectPlace[] {
  const size = (id: ObjId) => WORLD_OBJECT_SIZE[id].w * petW;
  const low = levelOf(levels, 1), high = levelOf(levels, 2);
  const floorT = { pivot: WORLD_OBJECT_EDGE + size("tazza"), dir: 1 as const };
  const floorV = { pivot: W - WORLD_OBJECT_EDGE - size("vaso"), dir: -1 as const };
  if (!low || !high) {
    return [
      { id: "tazza", level: 0, x: WORLD_OBJECT_EDGE + size("tazza") / 2, y: groundY, scale: 1, ...floorT },
      { id: "vaso", level: 0, x: W - WORLD_OBJECT_EDGE - size("vaso") / 2, y: groundY, scale: 1, ...floorV },
    ];
  }
  /* sul telefono la tazza sta al capo libero della panca, sul PC contro la panca alta: così l'angolino ha il suo spazio */
  const tw = size("tazza") * low.depth, vw = size("vaso") * high.depth;
  const tx = wide ? low.x1 - tw / 2 - 6 : low.x0 + tw / 2 + 5;
  const vx = high.x1 - vw / 2 - (wide ? petW * 0.12 : 7);
  return [
    { id: "tazza", level: 1, x: tx, y: footY(low, tx, groundY), scale: low.depth, ...(wide ? { pivot: tx, dir: 1 as const } : floorT) },
    { id: "vaso", level: 2, x: vx, y: footY(high, vx, groundY), scale: high.depth, ...floorV },
  ];
}

export interface GiftSpot { gift: UsableGift; level: LevelId; x: number; y: number; scale: number }

/** Regali del Legame: l'angolino per il riposo sulla panca bassa, il cuscino davanti al mare. */
export function giftSpots(W: number, groundY: number, petW: number, levels: readonly RoomLevel[], wide: boolean): GiftSpot[] | null {
  const low = levelOf(levels, 1), high = levelOf(levels, 2);
  if (!low || !high) return null;
  const mug = objectPlaces(W, groundY, petW, levels, wide)[0]!;
  const gap = (WORLD_OBJECT_SIZE.tazza.w * petW * low.depth) / 2;
  const rx = wide ? (low.x0 + mug.x - gap) / 2 : (mug.x + gap + low.x1) / 2;
  const cx = high.x0 + (high.x1 - high.x0) * (wide ? 0.27 : 0.32);
  return [
    { gift: "rest", level: 1, x: rx, y: footY(low, rx, groundY), scale: low.depth },
    { gift: "cushion", level: 2, x: cx, y: footY(high, cx, groundY), scale: high.depth },
  ];
}

/** Dove si siede a guardare il mare: fra il cuscino e il vaso. */
export function seaSeatX(levels: readonly RoomLevel[], wide: boolean): number | null {
  const high = levelOf(levels, 2);
  return high ? clampN(high.x0 + (high.x1 - high.x0) * (wide ? 0.62 : 0.66), high.min, high.max) : null;
}
