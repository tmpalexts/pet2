// Il cerotto sulla fronte del peluche seduto, e le stelline di chi è stordito. Disegni sul canvas della scena.
import type { CharacterId } from "../../engine/types";
import { CARE_MS } from "../../engine/sick";
import CEROTTO from "../../assets/oggetti/cerotto.webp";
import STETOSCOPIO from "../../assets/oggetti/stetoscopio.webp";
import scintilla from "../../assets/effetti/scintilla.webp";

export { CEROTTO, STETOSCOPIO };

type Img = (src: string) => HTMLImageElement | null;

/** Fronte, in pixel della posa seduta frontale; `k` = pixel della posa per pixel del cerotto. */
const BROW: Record<CharacterId, { at: readonly [number, number]; k: number }> = {
  nina: { at: [236, 100], k: 0.5 },
  buddy: { at: [196, 62], k: 0.5 },
  cookie: { at: [200, 136], k: 0.44 },
};

const easeIn = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** `px(x, y)` porta un punto della posa sullo schermo, `sc` è la sua scala; l'origine è già ai piedi del peluche. */
export function drawPlaster(ctx: CanvasRenderingContext2D, who: CharacterId, ms: number, px: (x: number, y: number) => readonly [number, number], sc: number, img: Img, reduced: boolean): void {
  const pic = img(CEROTTO);
  if (!pic) return;
  const into = reduced ? 1 : easeIn(ms / 320), out = Math.min(1, Math.max(0, (CARE_MS.cerotto - ms) / 260));
  const k = BROW[who].k * sc * (1 + (1 - into) * 0.9); /* arriva un po' grande e si appiccica */
  ctx.save();
  ctx.globalAlpha *= Math.min(into, out);
  ctx.translate(...px(...BROW[who].at));
  ctx.rotate(-0.24);
  ctx.drawImage(pic, (-pic.naturalWidth * k) / 2, (-pic.naturalHeight * k) / 2, pic.naturalWidth * k, pic.naturalHeight * k);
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
