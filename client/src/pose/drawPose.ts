// Disegna una posa come fa il gioco: stesso ritaglio, stessa scala, piedi sulla linea e petto sull'asse.
import type { FrameDef } from "../engine/types";
import { DRINK_POSE, MEAL_POSES, mealScale, type MealPose } from "../engine/meal";
import { spriteAnchorOffsetFor, spriteBoxFor, spriteScaleK } from "../spriteBounds";
import type { CharacterDef } from "../App";

const images = new Map<string, HTMLImageElement>();
export function poseImage(src: string, onReady: () => void): HTMLImageElement | null {
  let img = images.get(src);
  if (!img) { img = new Image(); img.src = src; images.set(src, img); }
  if (img.complete && img.naturalWidth > 0) return img;
  img.addEventListener("load", onReady, { once: true });
  return null;
}

export interface PoseBox { sx: number; sy: number; sw: number; sh: number; /** asse del petto e linea dei piedi, nell'immagine */ axis: number; foot: number; scale: number }

export function poseBox(pet: CharacterDef, d: FrameDef, img: HTMLImageElement, refW: number, petW: number): PoseBox {
  const meal = d === pet.frames.drink ? DRINK_POSE[pet.id] : MEAL_POSES[pet.id][pet.frames.meal.indexOf(d)] as MealPose | undefined;
  if (meal) return { sx: 0, sy: 0, sw: meal.w, sh: meal.h, axis: meal.bodyX, foot: meal.footY, scale: mealScale(meal, petW) };
  const [sx, sy, sw, sh] = spriteBoxFor(d.src) ?? [0, 0, img.naturalWidth, img.naturalHeight];
  return { sx, sy, sw, sh, axis: sx + spriteAnchorOffsetFor(d.src), foot: sy + sh, scale: (petW / refW) * spriteScaleK(d.src) };
}

export function drawPose(g: CanvasRenderingContext2D, img: HTMLImageElement, b: PoseBox, x: number, y: number, alpha = 1): void {
  g.globalAlpha = alpha;
  g.drawImage(img, b.sx, b.sy, b.sw, b.sh, x - (b.axis - b.sx) * b.scale, y - (b.foot - b.sy) * b.scale, b.sw * b.scale, b.sh * b.scale);
  g.globalAlpha = 1;
}

/** Righe vuote fra l'ultimo pixel visibile e il bordo inferiore del ritaglio: se non sono zero il peluche sembra sospeso. */
export function gapUnderFeet(img: HTMLImageElement, b: PoseBox): number {
  const c = document.createElement("canvas");
  c.width = b.sw; c.height = b.sh;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return 0;
  g.drawImage(img, b.sx, b.sy, b.sw, b.sh, 0, 0, b.sw, b.sh);
  const { data } = g.getImageData(0, 0, b.sw, b.sh);
  for (let i = data.length - 1; i >= 3; i -= 4) if (data[i]! > 60) return b.sh - 1 - Math.floor(i / 4 / b.sw);
  return b.sh;
}
