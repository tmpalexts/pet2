// Geometria del tunnel laterale 1200×505. Le frazioni sono le stesse dei WebP
// generati da scripts/prepara-nascondino.py: base e front layer condividono qui
// le aperture, così disegno e tocco non si discostano.
export const TUNNEL_HOLE_IDS = ["start", "middle", "end"] as const;
export type TunnelHole = (typeof TUNNEL_HOLE_IDS)[number];

/** Larghezza del tunnel in larghezze del peluche; l'altezza segue il rapporto 1200:505. */
export const TUNNEL_WIDTH = 3;
export const TUNNEL_ASPECT = 505 / 1200;
export const TUNNEL_HEIGHT = TUNNEL_WIDTH * TUNNEL_ASPECT;
/** Il WebP ha 15 px transparenti sotto il contorno: l'appoggio è il bordo opaco, non la tela vuota. */
export const TUNNEL_GROUND_OFFSET = 15 / 505;

/** [centro x, centro y, raggio x, raggio y], normalizzati sull’immagine finale. */
export const TUNNEL_HOLES: Record<TunnelHole, readonly [number, number, number, number]> = {
  start: [0.100833, 0.512871, 0.0625, 0.235644],
  middle: [0.501667, 0.179208, 0.050833, 0.09604],
  end: [0.908333, 0.523762, 0.06, 0.244554],
};

/** Apertura di una delle tre uscite nelle coordinate della scena. */
export function tunnelOpening(x: number, petW: number, groundY: number, hole: TunnelHole = "middle") {
  const tw = TUNNEL_WIDTH * petW;
  const th = TUNNEL_HEIGHT * petW;
  const left = x - tw / 2;
  const top = groundY - th + th * TUNNEL_GROUND_OFFSET;
  const [u, v, ru, rv] = TUNNEL_HOLES[hole];
  return { cx: left + tw * u, cy: top + th * v, rx: tw * ru, ry: th * rv };
}
