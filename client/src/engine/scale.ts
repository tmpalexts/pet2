// Taglia adattiva pura (nessun import DOM, CSS o .webp -> eseguibile nei test Node).
// Telefono e tablet verticale: identici alla v21 (0.22 * W limitato a 68..102, poi * sizeScale).
// Schermi orizzontali (rapporto W/H >= 1.25, stessa soglia della stanza wide 5/4):
// base piu' generosa tarata per ~160 px di corpo seduto su 1440x900 e ~140 px su 1366x768.

export const WIDE_ASPECT_THRESHOLD = 1.25;
export const WIDE_MEDIA_QUERY = "(min-aspect-ratio: 5/4)";

export function clampScaleValue(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function isWideStage(W: number, H: number): boolean {
  return W / Math.max(1, H) >= WIDE_ASPECT_THRESHOLD;
}

/** Base nominale (senza lo slider sizeScale) passata al fattore di scala isotropa degli sprite. */
export function computeBasePetWidth(W: number, H: number): number {
  if (!isWideStage(W, H)) {
    return clampScaleValue(W * 0.22, 68, 102);
  }
  const raw = Math.min(W * 0.1, H * 0.16);
  // Su telefoni ruotati in landscape (H bassa) non superiamo l'altezza libera della scena.
  const minWide = H < 560 ? 72 : 110;
  return clampScaleValue(raw, minWide, 206);
}

/** Larghezza nominale di calibrazione degli sprite (= ninaW() del motore). */
export function computePetWidth(W: number, H: number, sizeScale = 1): number {
  const ss = clampScaleValue(Number.isFinite(sizeScale) ? sizeScale : 1, 0.7, 1.35);
  return computeBasePetWidth(W, H) * ss;
}

/** Larghezza nominale di riferimento usata dalla v21 sul telefono (102 px). */
export const V21_DESKTOP_NOMINAL_WIDTH = 102;

/**
 * Fattore visivo di ciotola (contenitore 76x53 scalato attorno alla sua base).
 * Sul telefono verticale resta 1 come in v21.
 */
export function bowlVisualScale(W: number, H: number, sizeScale = 1): number {
  if (!isWideStage(W, H)) return 1;
  return computePetWidth(W, H, sizeScale) / V21_DESKTOP_NOMINAL_WIDTH;
}

/**
 * Fattore proporzionale per contatti, offset della testa e soglie del gioco interattivo.
 * Su telefono verticale vale sempre 1 -> offset invariati rispetto alla v21.
 */
export function gameContactScale(W: number, H: number, sizeScale = 1): number {
  if (!isWideStage(W, H)) return 1;
  return computePetWidth(W, H, sizeScale) / V21_DESKTOP_NOMINAL_WIDTH;
}
