// Cerotto e stetoscopio addosso al peluche seduto, e le stelline di chi è stordito. Disegni sul canvas della scena.
import type { CareTool, CharacterId } from "../../engine/types";
import { BEATS, CARE_MS } from "../../engine/sick";
import CEROTTO from "../../assets/oggetti/cerotto.webp";
import STETOSCOPIO from "../../assets/oggetti/stetoscopio.webp";
import scintilla from "../../assets/effetti/scintilla.webp";

export { CEROTTO, STETOSCOPIO };

type Img = (src: string) => HTMLImageElement | null;

/** Fronte e petto, in pixel della posa seduta frontale; `k` = pixel della posa per pixel del cerotto. */
const SPOT: Record<CharacterId, { brow: readonly [number, number]; chest: readonly [number, number]; k: number }> = {
  nina: { brow: [236, 100], chest: [237, 285], k: 0.5 },
  buddy: { brow: [196, 62], chest: [200, 322], k: 0.5 },
  cookie: { brow: [200, 136], chest: [200, 350], k: 0.44 },
};
/** I due dischi dello stetoscopio nell'immagine (centro e raggio): quello grande sta sul petto. */
const DISCS = [[38, 228, 38], [111, 196, 41]] as const;
const STETH_K = 0.62;
const STETH_TURN = 155 * (Math.PI / 180); /* il tubo scende verso chi ascolta, così non copre il muso */

const easeIn = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** `px(x, y)` porta un punto della posa sullo schermo, `sc` è la sua scala; l'origine è già ai piedi del peluche. */
export function drawCare(ctx: CanvasRenderingContext2D, who: CharacterId, tool: CareTool, ms: number, px: (x: number, y: number) => readonly [number, number], sc: number, img: Img, reduced: boolean): void {
  const at = SPOT[who], pic = img(tool === "cerotto" ? CEROTTO : STETOSCOPIO);
  if (!pic) return;
  const into = reduced ? 1 : easeIn(ms / 320), out = Math.min(1, Math.max(0, (CARE_MS[tool] - ms) / 260));
  ctx.save();
  ctx.globalAlpha *= Math.min(into, out);
  if (tool === "cerotto") {
    /* arriva un po' grande e si appiccica */
    const k = at.k * sc * (1 + (1 - into) * 0.9);
    ctx.translate(...px(...at.brow));
    ctx.rotate(-0.24);
    ctx.drawImage(pic, (-pic.naturalWidth * k) / 2, (-pic.naturalHeight * k) / 2, pic.naturalWidth * k, pic.naturalHeight * k);
  } else {
    /* a ogni battito il disco si gonfia un attimo */
    const beat = reduced ? 0 : BEATS.reduce((m, b) => Math.max(m, ms >= b ? 1 - (ms - b) / 260 : 0), 0);
    const k = STETH_K * sc, [bx, by] = [DISCS[1][0], DISCS[1][1]];
    const [cx, cy] = px(at.chest[0], at.chest[1] + (1 - into) * 60);
    ctx.translate(cx, cy);
    ctx.save();
    ctx.rotate(STETH_TURN);
    ctx.drawImage(pic, -bx * k, -by * k, pic.naturalWidth * k, pic.naturalHeight * k);
    ctx.restore();
    /* i dischi di nuovo, dritti: il cuore ricamato resta all'insù */
    for (const [x, y, r] of DISCS) {
      const dx = (x - bx) * k, dy = (y - by) * k, g = x === bx ? 1 + beat * 0.13 : 1;
      ctx.save();
      ctx.translate(dx * Math.cos(STETH_TURN) - dy * Math.sin(STETH_TURN), dx * Math.sin(STETH_TURN) + dy * Math.cos(STETH_TURN));
      ctx.beginPath(); ctx.arc(0, 0, r * k * g, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(pic, x - r, y - r, r * 2, r * 2, -r * k * g, -r * k * g, r * 2 * k * g, r * 2 * k * g);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Tre stelline in giro sopra la testa di chi è stordito; quelle dietro sono più piccole e chiare. */
export function drawDizzyStars(ctx: CanvasRenderingContext2D, x: number, y: number, petW: number, seconds: number, leftMs: number, img: Img, reduced: boolean): void {
  const pic = img(scintilla);
  if (!pic) return;
  const show = Math.min(1, seconds / 0.25, Math.max(0, leftMs / 400));
  for (let i = 0; i < 3; i++) {
    const a = (reduced ? 0.5 : seconds * 3.6) + (i * Math.PI * 2) / 3, near = (Math.sin(a) + 1) / 2;
    const w = petW * (0.13 + near * 0.08), h = (w * pic.naturalHeight) / pic.naturalWidth;
    ctx.globalAlpha = show * (0.45 + near * 0.55);
    ctx.drawImage(pic, x + Math.cos(a) * petW * 0.4 - w / 2, y + Math.sin(a) * petW * 0.1 - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
}
