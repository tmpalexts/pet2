import type { EnvironmentPhase } from "../../../shared/autonomy";

export interface SpriteTint {
  r: number;
  g: number;
  b: number;
  /** Alfa della tinta, non opacita' dell'intero sprite. */
  a: number;
}

/** Tinte volutamente leggere: la stanza ha gia' il proprio ciclo ambientale. */
export function spriteTintForPhase(phase: EnvironmentPhase): SpriteTint {
  switch (phase) {
    case "mattina": return { r: 255, g: 190, b: 120, a: 0.045 };
    case "sera": return { r: 255, g: 125, b: 75, a: 0.075 };
    case "notte": return { r: 35, g: 50, b: 95, a: 0.16 };
    case "giorno": return { r: 255, g: 247, b: 232, a: 0 };
  }
}

let images = new WeakMap<HTMLImageElement, Partial<Record<EnvironmentPhase, HTMLCanvasElement>>>();

/**
 * Restituisce una copia tintata solo dove esistono pixel del peluche.
 * La cache e' per immagine e fase: il lavoro avviene una volta per immagine,
 * non a ogni frame. Se il canvas non e' disponibile si usa l'originale.
 */
export function tintedSprite(image: HTMLImageElement, phase: EnvironmentPhase): CanvasImageSource {
  const tint = spriteTintForPhase(phase);
  if (!image.naturalWidth || !image.naturalHeight || tint.a === 0 || typeof document === "undefined") return image;
  const cached = images.get(image)?.[phase];
  if (cached) return cached;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) return image;
    context.drawImage(image, 0, 0);
    context.globalCompositeOperation = "source-atop";
    context.fillStyle = `rgba(${tint.r}, ${tint.g}, ${tint.b}, ${tint.a})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const byPhase = images.get(image) ?? {};
    byPhase[phase] = canvas;
    images.set(image, byPhase);
    return canvas;
  } catch {
    /* Immagini cross-origin o canvas bloccato: non si interrompe il gioco. */
    return image;
  }
}

/** Utile solo ai test browser quando si sostituiscono gli asset durante una sessione. */
export function clearSpriteTintCache(): void {
  images = new WeakMap();
}
