// Geometria pura della stanza (portrait originale e nuova panoramica wide 16:10).
// Zero dipendenze React, DOM o file immagine: solo numeri e formule matematiche standard
// di CSS `object-fit: cover` con la stessa `object-position` passata al JSX.

import { WIDE_ASPECT_THRESHOLD, isWideStage } from "./scale";

export interface RoomImageSpec {
  width: number;
  height: number;
  posX: number;
  posY: number;
}

export const ROOM_WIDE_IMAGE: RoomImageSpec = { width: 1920, height: 1200, posX: 0.5, posY: 0.5 };
export const ROOM_PORTRAIT_IMAGE: RoomImageSpec = { width: 960, height: 1200, posX: 0.5, posY: 0.78 };

export { isWideStage, WIDE_ASPECT_THRESHOLD };

export interface ProjectedRoomPoint {
  x: number;
  y: number;
  scale: number;
  dispW: number;
  dispH: number;
  ox: number;
  oy: number;
}

/** Formula esatta di CSS object-fit: cover con object-position (posX, posY) frazionari 0..1. */
export function projectRoomPoint(
  nx: number,
  ny: number,
  containerW: number,
  containerH: number,
  wide: boolean,
): ProjectedRoomPoint {
  const img = wide ? ROOM_WIDE_IMAGE : ROOM_PORTRAIT_IMAGE;
  const cw = Math.max(1, containerW);
  const ch = Math.max(1, containerH);
  const scale = Math.max(cw / img.width, ch / img.height);
  const dispW = img.width * scale;
  const dispH = img.height * scale;
  const ox = (cw - dispW) * img.posX;
  const oy = (ch - dispH) * img.posY;
  return { x: ox + nx * dispW, y: oy + ny * dispH, scale, dispW, dispH, ox, oy };
}

export function roomObjectPosition(wide: boolean): string {
  const img = wide ? ROOM_WIDE_IMAGE : ROOM_PORTRAIT_IMAGE;
  return `${Math.round(img.posX * 100)}% ${Math.round(img.posY * 100)}%`;
}

/**
 * Linea del suolo (piedi) nel cuore del tappeto rosa, sempre sopra la dock azioni.
 * Su portrait resta identica a v21: h - 140.
 */
export function groundYFor(containerW: number, containerH: number, wide: boolean): number {
  const H = Math.max(1, containerH);
  if (!wide) return H - 140;
  if (H < 520) return H - 126;
  const tappeto = projectRoomPoint(0.51, 0.82, containerW, H, true).y;
  return Math.round(Math.max(H - 176, Math.min(H - 132, tappeto)));
}

export type RoomHotspotId = "basket" | "window" | "cushions";

interface HotspotShape {
  fxMin: number;
  fxMax: number;
  fyMin: number;
  fyMax: number;
  /** x frazionario immagine dove il peluche si avvicina quando l'oggetto viene toccato */
  walkNx: number;
}

export interface RoomHotspotTarget {
  id: RoomHotspotId;
  /** Destinazione a terra in coordinate schermo/stage (0..W), calcolata dalla proiezione reale */
  walkXFracOfProjected: number;
}

// Coordinate misurate sulle due immagini reali con griglia frazionaria sovrapposta ai pixel:
// Wide (1920x1200 -> 16:10 su PC): cestino in vimini nx 0.87..0.99, ny 0.665..0.81; finestra/mare nx 0.775..0.955;
// cuscini rosa+menta nx 0.03..0.20, ny 0.62..0.80; tappeto nx 0.29..0.73.
// Portrait (960x1200 originale telefono): sul ritaglio 390px il bordo sinistro del cesto è ~nx 0.762,
// il lato visibile dei cuscini a sinistra è nx 0.20..0.33, finestra/mare nx 0.60..0.92.
const SHAPES_WIDE: Record<RoomHotspotId, HotspotShape> = {
  basket: { fxMin: 0.87, fxMax: 0.992, fyMin: 0.665, fyMax: 0.81, walkNx: 0.78 },
  window: { fxMin: 0.775, fxMax: 0.955, fyMin: 0.08, fyMax: 0.53, walkNx: 0.77 },
  cushions: { fxMin: 0.03, fxMax: 0.2, fyMin: 0.62, fyMax: 0.8, walkNx: 0.295 },
};

const SHAPES_PORTRAIT: Record<RoomHotspotId, HotspotShape> = {
  basket: { fxMin: 0.755, fxMax: 0.995, fyMin: 0.635, fyMax: 0.79, walkNx: 0.66 },
  window: { fxMin: 0.6, fxMax: 0.92, fyMin: 0.12, fyMax: 0.52, walkNx: 0.64 },
  cushions: { fxMin: 0.2, fxMax: 0.335, fyMin: 0.62, fyMax: 0.77, walkNx: 0.31 },
};

export interface RoomHotspotRect {
  id: RoomHotspotId;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  walkX: number;
  ariaLabel: string;
}

const HOTSPOT_LABELS: Record<RoomHotspotId, string> = {
  basket: "Cesta con le coperte morbide",
  window: "Finestra con vista sul mare",
  cushions: "Cuscini e plaid sul pavimento",
};

export function roomHotspotLabel(id: RoomHotspotId): string {
  return HOTSPOT_LABELS[id];
}

/**
 * Rettangoli sensibili al tocco calcolati sulla zona del dipinto proiettata sullo schermo,
 * intersecata con l'area scena libera (sotto la testata e sopra la dock) e con una
 * superficie minima di tocco comoda anche per le mani piccole di un bambino.
 */
export function computeRoomHotspotRects(
  containerW: number,
  containerH: number,
  wide: boolean,
  opts?: { topSafe?: number; bottomSafe?: number; minTouchW?: number; minTouchH?: number },
): RoomHotspotRect[] {
  const W = Math.max(1, containerW);
  const H = Math.max(1, containerH);
  const shapes = wide ? SHAPES_WIDE : SHAPES_PORTRAIT;
  const minTouchW = opts?.minTouchW ?? 52;
  const minTouchH = opts?.minTouchH ?? 56;
  const topSafe = Math.max(110, Math.min(H - 200, opts?.topSafe ?? (wide ? 152 : 158)));
  const bottomSafe = Math.max(topSafe + 40, opts?.bottomSafe ?? groundYFor(W, H, wide) + 6);
  const order: RoomHotspotId[] = ["window", "cushions", "basket"];

  return order.map((id) => {
    const s = shapes[id];
    const p1 = projectRoomPoint(s.fxMin, s.fyMin, W, H, wide);
    const p2 = projectRoomPoint(s.fxMax, s.fyMax, W, H, wide);
    let left = Math.max(4, Math.min(p1.x, p2.x));
    let right = Math.min(W - 4, Math.max(p1.x, p2.x));
    let top = Math.max(topSafe, Math.min(p1.y, p2.y));
    let bottom = Math.min(bottomSafe, Math.max(p1.y, p2.y));

    if (right < left + 12) {
      const mid = Math.max(4, Math.min(W - 4, (left + right) / 2));
      left = mid; right = mid;
    }
    if (bottom < top + 12) {
      const mid = Math.max(topSafe, Math.min(bottomSafe, (top + bottom) / 2));
      top = mid; bottom = mid;
    }

    const w = Math.max(right - left, Math.min(minTouchW, W - 8));
    const h = Math.max(bottom - top, Math.min(minTouchH, bottomSafe - topSafe));
    let cx = (left + right) / 2;
    let cy = (top + bottom) / 2;
    cx = Math.max(4 + w / 2, Math.min(W - 4 - w / 2, cx));
    cy = Math.max(topSafe + h / 2, Math.min(bottomSafe - h / 2, cy));
    if (W - w - 4 < 4) cx = W / 2;

    const rawWalk = projectRoomPoint(s.walkNx, 0.8, W, H, wide).x;
    const walkX = Math.round(Math.max(70, Math.min(W - 70, rawWalk)));

    return {
      id,
      x: Math.round((cx - w / 2) * 10) / 10,
      y: Math.round((cy - h / 2) * 10) / 10,
      w: Math.round(w * 10) / 10,
      h: Math.round(h * 10) / 10,
      cx: Math.round(cx * 10) / 10,
      cy: Math.round(cy * 10) / 10,
      walkX,
      ariaLabel: HOTSPOT_LABELS[id],
    };
  });
}

export function hitTestRoomHotspots(
  px: number,
  py: number,
  rects: RoomHotspotRect[],
): RoomHotspotId | null {
  // Finestra ha priorita' piu' alta verso l'alto della parete; gli hotspot non si sovrappongono
  // sui layout previsti, ma in caso di strettezza estrema restituiamo il centro piu' vicino.
  let found: RoomHotspotId | null = null;
  let bestDist = Infinity;
  for (const r of rects) {
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
      const d = Math.hypot(px - r.cx, py - r.cy);
      if (d < bestDist) { bestDist = d; found = r.id; }
    }
  }
  return found;
}
