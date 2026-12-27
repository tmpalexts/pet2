// Dove e quanto grande si disegna l'oggetto di una sessione. Puro: solo numeri e stringhe CSS.
// Le misure sono in proporzione al peluche, così telefono e PC mostrano gli stessi rapporti.
import type { PawPrint, SessionState } from "./playSession";
import { TUNNEL_GROUND_OFFSET, TUNNEL_HEIGHT, TUNNEL_WIDTH } from "./tunnel";

export { tunnelOpening } from "./tunnel";
export type { TunnelHole } from "./tunnel";

/** Larghezza e altezza in multipli della larghezza del peluche. */
export const PROP_SIZE: Record<string, readonly [number, number]> = {
  ball: [0.42, 0.42],
  /** Riporto usa una stella propria, non la pallina di Pallina. */
  star: [0.5, 0.5],
  lure: [0.5, 1],
  butterfly: [0.72, 0.531],
  box: [1.2, 1.06],
  puddle: [1.7, 0.595],
  bone: [0.56, 0.254],
  slipper: [0.6, 0.273],
  tunnel: [TUNNEL_WIDTH, TUNNEL_HEIGHT],
};

export interface PropPlacement {
  transform: string;
  origin: string;
  /** ombra a terra: centro, larghezza e opacità (0 = nessuna) */
  shadowX: number;
  shadowW: number;
  shadowO: number;
}

export interface PlacementInput {
  sess: SessionState;
  petW: number;
  groundY: number;
  /** secondi, per ali e dondolii */
  t: number;
  reduced: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const px = (n: number) => `${n.toFixed(1)}px`;

export function placeProp({ sess, petW, groundY, t, reduced }: PlacementInput): PropPlacement {
  const { x, y } = sess.prop;
  /* Compatibilità con gli stati intermedi vecchi di Riporto. */
  const kind = sess.id === "riporto" && sess.prop.kind === "ball" ? "star" : sess.prop.kind;
  const [rw, rh] = PROP_SIZE[kind] ?? [0, 0];
  const w = rw * petW;
  const h = rh * petW;
  const lift = clamp(y / (petW * 3), 0, 1);
  const shadow = { shadowX: x, shadowW: w * (1 - lift * 0.4), shadowO: 0.9 - lift * 0.6 };
  switch (kind) {
    case "ball":
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h)}, 0) rotate(${((x * 150) / petW % 360).toFixed(1)}deg)`, origin: "50% 50%", ...shadow };
    case "star": {
      /* La stella dondola invece di rotolare come la pallina. */
      const tilt = reduced ? 0 : Math.sin(t * 3 + x * 0.01) * 8;
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h)}, 0) rotate(${tilt.toFixed(1)}deg)`, origin: "50% 50%", ...shadow };
    }
    case "lure": {
      const tilt = reduced ? 0 : Math.sin(t * 3) * 5 + clamp((sess.ptrV ?? 0) * 0.03, -26, 26);
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h)}, 0) rotate(${tilt.toFixed(1)}deg)`, origin: "50% 0%", ...shadow };
    }
    case "butterfly": {
      const flap = reduced ? 1 : 0.68 + 0.32 * Math.abs(Math.sin(t * 9));
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h / 2)}, 0) rotate(${(reduced ? 0 : Math.sin(t * 2.3) * 7).toFixed(1)}deg) scaleX(${flap.toFixed(3)})`, origin: "50% 50%", ...shadow, shadowO: shadow.shadowO * 0.7 };
    }
    case "puddle": {
      /* si allarga quando cade e si ritira mentre la si asciuga */
      const fresh = reduced ? 1 : clamp((sess.t - (sess.born ?? 0)) / 0.35, 0.05, 1), wet = sess.wet ?? 1;
      const k = wet <= 0 ? 0 : fresh * (0.4 + 0.6 * wet);
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h * 0.5)}, 0) scale(${k.toFixed(3)})`, origin: "50% 50%", shadowX: x, shadowW: 0, shadowO: 0 };
    }
    case "tunnel":
      return {
        transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h + h * TUNNEL_GROUND_OFFSET)}, 0)`,
        origin: "50% 100%",
        ...shadow,
      };
    case "bone":
    case "slipper": {
      /* mentre l'annusa l'oggetto si muove sotto il naso: è il momento di toccarlo */
      const nudge = reduced || sess.phase !== "sniff" ? 0 : Math.sin(t * 17) * 5;
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h + petW * 0.05)}, 0) rotate(${nudge.toFixed(1)}deg)`, origin: "50% 100%", ...shadow };
    }
    default:
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h)}, 0)`, origin: "50% 100%", ...shadow };
  }
}

/** Punto della bocca (pixel dell'immagine sorgente) nei quattro fotogrammi di corsa: la pallina segue il muso passo per passo. */
export const RUN_MOUTH: Record<"nina" | "buddy" | "cookie", readonly (readonly [number, number])[]> = {
  nina: [[418, 168], [424, 152], [424, 148], [412, 162]],
  buddy: [[418, 180], [412, 162], [412, 179], [410, 176]],
  cookie: [[436, 262], [436, 256], [424, 166], [390, 196]],
};
/** Osso o pantofola in bocca mentre Buddy li porta in giro: larghezza in multipli della larghezza del peluche. */
export const MOUTH_CHEW = 0.42;
/** Diametro della pallina in bocca, in multipli della larghezza del peluche. */
export const MOUTH_BALL = 0.27;
/** Bocca nella posa «tira», dove tiene la corda. */
export const TUG_MOUTH: Record<"nina" | "buddy" | "cookie", readonly [number, number]> = { nina: [441, 190], buddy: [417, 142], cookie: [452, 138] };

/** Panno del gioco «Zampe bagnate» e impronte: larghezza e altezza in multipli della larghezza del peluche. */
export const CLOTH_SIZE = [0.78, 0.36] as const;
export const PRINT_SIZE = [0.3, 0.17] as const;

/** Il panno sta sotto il dito, appoggiato al tappeto; senza dito aspetta accanto alla pozzanghera. */
export function placeCloth({ sess, petW, groundY, W, pointer }: { sess: SessionState; petW: number; groundY: number; W: number; pointer: { x: number; y: number } | null }): string {
  const [w, h] = [CLOTH_SIZE[0] * petW, CLOTH_SIZE[1] * petW];
  const side = sess.prop.x < W / 2 ? 1 : -1;
  const cx = pointer ? pointer.x : clamp(sess.prop.x + side * petW * 1.15, w / 2, W - w / 2);
  const cy = pointer ? Math.min(groundY + petW * 0.3, pointer.y) : groundY + petW * 0.12;
  const tilt = clamp((sess.ptrV ?? 0) * 0.012, -12, 12);
  return `translate3d(${px(cx - w / 2)}, ${px(cy - h * 0.62)}, 0) rotate(${tilt.toFixed(1)}deg)`;
}

/** Un'impronta sul tappeto, schiacciata dalla prospettiva e girata nel verso del passo. */
export const placePrint = (p: PawPrint, petW: number, groundY: number): string =>
  `translate3d(${px(p.x - (PRINT_SIZE[0] * petW) / 2)}, ${px(groundY + (p.near ? 0.12 : -0.08) * petW - (PRINT_SIZE[1] * petW) / 2)}, 0) scaleX(${p.dir})`;
