/* Feedback aptico opzionale: nessuna rete, nessun dato salvato. */
export type VibrationEvent = "grab" | "point" | "cuddle";
export type VibrationFn = (pattern: number | number[]) => boolean | void;

const PATTERNS: Record<VibrationEvent, number[]> = {
  grab: [12],
  point: [18],
  cuddle: [10, 35, 10],
};

/**
 * Chiamata best-effort: browser senza `navigator.vibrate`, Permessi o con vibrazione disattivata
 * restituiscono false e non bloccano il gioco.
 */
export function vibrateFeedback(enabled: boolean, event: VibrationEvent, vibrate?: VibrationFn): boolean {
  if (!enabled) return false;
  const fn = vibrate ?? (typeof navigator !== "undefined" && typeof navigator.vibrate === "function"
    ? navigator.vibrate.bind(navigator)
    : undefined);
  if (!fn) return false;
  try { return fn(PATTERNS[event]) !== false; } catch { return false; }
}
