// Geometria del nuovo tunnel vettoriale 1200×480. Le frazioni sono le stesse
// degli asset generati da scripts/prepara-nascondino.py: disegno, overlay e
// area del tocco condividono esattamente le stesse aperture.
export const TUNNEL_HOLE_IDS = ["start", "middle", "end"] as const;
export type TunnelHole = (typeof TUNNEL_HOLE_IDS)[number];

/** Larghezza del tunnel in larghezze del peluche; altezza 480/1200. */
export const TUNNEL_WIDTH = 3;
export const TUNNEL_ASPECT = 480 / 1200;
export const TUNNEL_HEIGHT = TUNNEL_WIDTH * TUNNEL_ASPECT;
/** Il disegno ha 40 px transparenti sotto il contorno: l'appoggio è il bordo opaco. */
export const TUNNEL_GROUND_OFFSET = 40 / 480;

/** [centro x, centro y, raggio x, raggio y], normalizzati sull'immagine finale.
 * Sono i bordi esterni delle ellissi: ogni overlay include già questo bordo. */
export const TUNNEL_HOLES: Record<TunnelHole, readonly [number, number, number, number]> = {
  start: [150 / 1200, 260 / 480, 105 / 1200, 145 / 480],
  middle: [600 / 1200, 135 / 480, 110 / 1200, 85 / 480],
  end: [1050 / 1200, 260 / 480, 105 / 1200, 145 / 480],
};

export interface TunnelOpening {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Riquadro dell'overlay già ritagliato, nelle coordinate della scena. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Rettangolo di un'apertura dentro un riquadro del tunnel arbitrario.
 * La guida usa questo helper con una larghezza diversa da quella di gioco. */
export function tunnelHoleRect(left: number, top: number, width: number, height: number, hole: TunnelHole = "middle"): TunnelOpening {
  const [u, v, ru, rv] = TUNNEL_HOLES[hole];
  return {
    cx: left + width * u,
    cy: top + height * v,
    rx: width * ru,
    ry: height * rv,
    left: left + width * (u - ru),
    top: top + height * (v - rv),
    width: width * ru * 2,
    height: height * rv * 2,
  };
}

/** Apertura di una delle tre uscite nelle coordinate della scena. */
export function tunnelOpening(x: number, petW: number, groundY: number, hole: TunnelHole = "middle"): TunnelOpening {
  const width = TUNNEL_WIDTH * petW;
  const height = TUNNEL_HEIGHT * petW;
  const left = x - width / 2;
  const top = groundY - height + height * TUNNEL_GROUND_OFFSET;
  return tunnelHoleRect(left, top, width, height, hole);
}
