// Geometria del tunnel fotografico 1200×505. Le frazioni sono le stesse dei
// WebP generati da scripts/prepara-nascondino.py: disegno, muso e area del
// tocco condividono esattamente le stesse aperture.
export const TUNNEL_HOLE_IDS = ["start", "middle", "end"] as const;
export type TunnelHole = (typeof TUNNEL_HOLE_IDS)[number];

/** Larghezza del tunnel in larghezze del peluche; altezza 505/1200. */
export const TUNNEL_WIDTH = 3;
export const TUNNEL_ASPECT = 505 / 1200;
export const TUNNEL_HEIGHT = TUNNEL_WIDTH * TUNNEL_ASPECT;
/** Il WebP ha 15 px transparenti sotto il contorno: l'appoggio è il bordo opaco. */
export const TUNNEL_GROUND_OFFSET = 15 / 505;

/** [centro x, centro y, raggio x, raggio y], normalizzati sull’immagine finale. */
export const TUNNEL_HOLES: Record<TunnelHole, readonly [number, number, number, number]> = {
  start: [0.100833, 0.512871, 0.0625, 0.235644],
  middle: [0.501667, 0.179208, 0.050833, 0.09604],
  end: [0.908333, 0.523762, 0.06, 0.244554],
};

export interface TunnelOpening {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Riquadro di un'immagine completa o di un ritaglio, nella scena. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Rettangolo di un'apertura dentro un riquadro del tunnel arbitrario. */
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
