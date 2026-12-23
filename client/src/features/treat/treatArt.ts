// Il biscotto fotografato, intero e dopo i morsi, e come si disegna fra i denti del peluche.
import type { CharacterId } from "../../engine/types";
import { TREAT_BITES, TREAT_MOUTH, treatBites } from "../../engine/treat";
import pesciolino from "../../assets/oggetti/biscotto-pesciolino.webp";
import pesciolino1 from "../../assets/oggetti/biscotto-pesciolino-1.webp";
import pesciolino2 from "../../assets/oggetti/biscotto-pesciolino-2.webp";
import ossetto from "../../assets/oggetti/biscotto-ossetto.webp";
import ossetto1 from "../../assets/oggetti/biscotto-ossetto-1.webp";
import ossetto2 from "../../assets/oggetti/biscotto-ossetto-2.webp";
import carotina from "../../assets/oggetti/biscotto-carotina.webp";
import carotina1 from "../../assets/oggetti/biscotto-carotina-1.webp";
import carotina2 from "../../assets/oggetti/biscotto-carotina-2.webp";

/** intero, dopo un morso, dopo due: tutti nella stessa scala (il biscotto intero è largo 240) */
export const TREAT_IMG: Record<CharacterId, readonly [string, string, string]> = {
  nina: [pesciolino, pesciolino1, pesciolino2],
  buddy: [ossetto, ossetto1, ossetto2],
  cookie: [carotina, carotina1, carotina2],
};
const WHOLE_W = 240;
/** altezza dell'immagine intera, larga 240 */
export const TREAT_H: Record<CharacterId, number> = { nina: 146, buddy: 122, cookie: 112 };

/** briciole di un morso: direzione e grandezza, sempre le stesse */
const CRUMBS = [[-1, -0.3, 1], [-0.45, -0.75, 0.75], [0.1, -0.35, 1.1], [0.55, -0.8, 0.7], [1.05, -0.25, 0.9]] as const;

/**
 * Disegna il biscotto sopra la posa seduta, con l'origine del contesto già ai piedi del peluche.
 * `px(x, y)` porta un punto della posa (in pixel dell'immagine) sullo schermo; `sc` è la sua scala.
 */
export function drawTreatInMouth(
  ctx: CanvasRenderingContext2D, who: CharacterId, ms: number,
  px: (x: number, y: number) => readonly [number, number], sc: number,
  img: (src: string) => HTMLImageElement | null, reduced: boolean,
): void {
  const mouth = TREAT_MOUTH[who];
  const bites = treatBites(ms);
  const [mx, my] = px(mouth.x, mouth.y);
  const pic = bites === 3 ? null : img(TREAT_IMG[who][bites]);
  if (pic) {
    const k = (mouth.len / WHOLE_W) * sc;
    const w = pic.naturalWidth * k, h = pic.naturalHeight * k;
    const first = mouth.lip[0]!, last = mouth.lip[mouth.lip.length - 1]!;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...px(first[0] - 200, first[1]));
    for (const [x, y] of mouth.lip) ctx.lineTo(...px(x, y));
    ctx.lineTo(...px(last[0] + 200, last[1]));
    ctx.lineTo(...px(last[0] + 200, 480));
    ctx.lineTo(...px(first[0] - 200, 480));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(pic, mx - w / 2, my - h * 0.3, w, h);
    ctx.restore();
  }
  if (reduced) return;
  for (const at of TREAT_BITES) {
    const t = (ms - at) / 520;
    if (t < 0 || t > 1) continue;
    ctx.save();
    ctx.fillStyle = "#d9994b";
    ctx.globalAlpha *= 1 - t * t;
    for (const [dx, dy, r] of CRUMBS) {
      ctx.beginPath();
      ctx.arc(mx + dx * 60 * sc * (0.35 + t), my + (26 + dy * 46 * t + 190 * t * t) * sc, Math.max(1, 5.5 * sc) * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
