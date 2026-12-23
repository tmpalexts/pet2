// Regola pura dello sguardo: quale posa seduta usare per guardare verso un punto.

/** Pose sedute dello sguardo nei FrameSet: 4 = destra dell'immagine, 5 = sinistra dell'immagine. */
export type GazeIdleIndex = 4 | 5;

/** Il peluche rivolto a sinistra (face < 0) è disegnato specchiato, quindi la posa va scelta al contrario. */
export function gazeIdleIndex(lookX: number, petX: number, face: number): GazeIdleIndex {
  const pointIsRight = lookX > petX;
  const mirrored = face < 0;
  return pointIsRight !== mirrored ? 4 : 5;
}
