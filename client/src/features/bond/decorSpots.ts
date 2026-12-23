// Posizioni dei regali sbloccati sul tappeto della stanza (coordinate schermo esatte).
// Usa projectRoomPoint di engine/roomLayout (puro, senza .webp) così wide e portrait
// concordano col ritaglio object-cover realmente mostrato dall'<img> del <picture>.
// I cuscini vengono disegnati SOTTO il canvas del peluche: quando Nina ci cammina davanti gli sta sopra!

import { projectRoomPoint } from "../../engine/roomLayout";

export interface DecorItemSpot {
  id: "cushion" | "restNook";
  x: number;
  y: number;
  scale: number;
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
