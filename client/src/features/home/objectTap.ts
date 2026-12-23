// Tazza e fiore si usano: dove si toccano e dove si mette il peluche. Puro, stessa geometria di `HomeObjects`.
import { WORLD_OBJECT_SIZE, type ObjId } from "../../../../shared/homeWorld";
import { levelOf, type LevelId, type ObjectPlace, type RoomLevel } from "../../engine/roomLevels";

/** Lato minimo da toccare con un dito. */
const TOUCH = 44;

/** Oggetto in piedi sotto il dito, con almeno `minSide` pixel per lato da toccare. Il corpo del peluche ha la precedenza. */
export function hitObject(px: number, py: number, places: readonly ObjectPlace[], petW: number, standing: (id: ObjId) => boolean, pet?: { x: number; y: number; w: number; h: number }, minSide = TOUCH): ObjId | null {
  if (pet && Math.abs(px - pet.x) < pet.w * 0.36 && py > pet.y - pet.h && py < pet.y + 6) return null;
  for (const p of places) {
    const w = WORLD_OBJECT_SIZE[p.id].w * petW * p.scale, h = WORLD_OBJECT_SIZE[p.id].h * petW * p.scale;
    const mx = Math.max(4, (minSide - w) / 2), my = Math.max(4, (minSide - h) / 2);
    if (standing(p.id) && Math.abs(px - p.x) < w / 2 + mx && py > p.y - h - my && py < p.y + my) return p.id;
  }
  return null;
}

/** Accanto all'oggetto, dal lato libero, con il muso verso di lui. */
export function besideObject(place: ObjectPlace, levels: readonly RoomLevel[], petW: number, W: number): { x: number; level: LevelId; dir: 1 | -1 } {
  const bench = levelOf(levels, place.level);
  const middle = bench ? (bench.x0 + bench.x1) / 2 : W / 2;
  const side = place.x > middle ? -1 : 1;
  const gap = (WORLD_OBJECT_SIZE[place.id].w / 2 + 0.4) * petW * place.scale;
  const x = place.x + side * gap;
  return { x: bench ? Math.max(bench.min, Math.min(bench.max, x)) : x, level: place.level, dir: side > 0 ? -1 : 1 };
}
