// Posizioni dei regali sbloccati nella stanza (coordinate schermo esatte): l'angolino sulla panca bassa, il cuscino
// su quella alta davanti al mare. Se lo schermo è troppo basso per le panche stanno sul tappeto, come prima.
// Usa la stessa proiezione del dipinto, così wide e portrait concordano col ritaglio object-cover dell'<img>.
// I cuscini vengono disegnati SOTTO il canvas del peluche: quando Nina ci cammina davanti gli sta sopra!

import { projectRoomPoint } from "../../engine/roomLayout";
import { footY, giftSpots, levelOf, roomLevels, type LevelId } from "../../engine/roomLevels";
import { computePetWidth } from "../../engine/scale";
import type { UsableGift } from "../../../../shared/roomGifts";

export interface DecorItemSpot {
  id: "cushion" | "restNook";
  x: number;
  y: number;
  scale: number;
}

/** Riquadro disegnato di un regalo, in pixel della scena. */
export interface GiftRect { gift: UsableGift; x: number; y: number; w: number; h: number; cx: number; /** piano su cui sta */ level: LevelId; /** altezza della seduta rispetto a quel piano */ seat: number }

/** Dove stanno i regali: la stessa geometria per disegnarli, toccarli e salirci sopra. */
export function giftRects(W: number, H: number, wide: boolean, groundY: number, petW = computePetWidth(W, H)): GiftRect[] {
  const levels = roomLevels(W, H, wide, petW);
  const placed = giftSpots(W, groundY, petW, levels, wide);
  if (placed) return placed.map((p) => {
    const low = levelOf(levels, p.level)!;
    const room = p.gift === "rest" ? 2 * Math.min(p.x - low.x0, low.x1 - p.x) : low.x1 - low.x0;
    /* larghi come il peluche che ci deve stare, ma mai più della panca */
    const w = Math.min(room, petW * p.scale * (p.gift === "rest" ? 1.62 : 1.16));
    const h = w * (p.gift === "rest" ? 234 / 458 : 204 / 420);
    const y = footY(low, p.x, groundY) + h * (p.gift === "rest" ? 0.16 : 0.2) - h;
    return { gift: p.gift, level: p.level, x: p.x - w / 2, y, w, h, cx: p.x, seat: h * (p.gift === "rest" ? 0.4 : 0.2) };
  });
  const spots = computeRoomDecorSpots(W, H, wide, groundY);
  const k = W / (wide ? 1440 : 390);
  /* in verticale il tappeto è stretto: regali un po' più piccoli, in proporzione al peluche */
  const kCushion = Math.min(1.25, Math.max(0.8, k)) * (wide ? 1 : 0.82);
  const kRest = Math.min(1.2, Math.max(0.75, k)) * (wide ? 1 : 0.82);
  const c = spots.find((s) => s.id === "cushion")!;
  const r = spots.find((s) => s.id === "restNook")!;
  const cushion = { x: c.x - 66 * kCushion, y: c.y - 50 * kCushion, w: 132 * kCushion, h: (132 * kCushion * 204) / 420 };
  const rest = { x: r.x - 96 * kRest, y: r.y - 62 * kRest, w: 192 * kRest, h: (192 * kRest * 234) / 458 };
  return [
    { gift: "cushion", level: 0, ...cushion, cx: cushion.x + cushion.w / 2, seat: Math.max(0, groundY - (cushion.y + cushion.h * 0.62)) },
    { gift: "rest", level: 0, ...rest, cx: rest.x + rest.w * 0.5, seat: Math.max(0, groundY - (rest.y + rest.h * 0.46)) },
  ];
}

/** Regalo sotto il dito, con un margine comodo per i polpastrelli. Il corpo del peluche ha la precedenza. */
export function hitGift(px: number, py: number, rects: readonly GiftRect[], unlocked: readonly string[], pet?: { x: number; y: number; w: number; h: number }): GiftRect | null {
  if (pet && Math.abs(px - pet.x) < pet.w * 0.36 && py > pet.y - pet.h && py < pet.y + 6) return null;
  const hits = rects.filter((r) => unlocked.includes(r.gift) && px > r.x - 6 && px < r.x + r.w + 6 && py > r.y - 8 && py < r.y + r.h + 10);
  hits.sort((a, b) => Math.abs(px - a.cx) - Math.abs(px - b.cx));
  return hits[0] ?? null;
}

export function computeRoomDecorSpots(
  W: number,
  H: number,
  wide: boolean,
  groundY: number,
): DecorItemSpot[] {
  const w = Math.max(1, W);
  const h = Math.max(1, H);
  const g = Math.max(h * 0.35, groundY);
  // Cuscino nuovo sul lato sinistro-centrale del tappeto rosa (libero dal centro dove Nina spesso si siede).
  const cProj = projectRoomPoint(wide ? 0.375 : 0.39, 0.8, w, h, wide);
  // Angolino riposo (cuscino+copertina) sul lato destro del tappeto (lontano dal cestino e dalla finestra).
  const rProj = projectRoomPoint(wide ? 0.635 : 0.54, 0.8, w, h, wide);
  const minX = 76;
  const maxX = Math.max(minX, w - 76);
  const clampX = (v: number) => Math.max(minX, Math.min(maxX, v));

  return [
    { id: "cushion", x: clampX(cProj.x), y: g - 14, scale: cProj.scale },
    { id: "restNook", x: clampX(rProj.x), y: g - 6, scale: rProj.scale },
  ];
}
