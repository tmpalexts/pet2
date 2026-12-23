// Dove e quanto grande si disegna l'oggetto di una sessione. Puro: solo numeri e stringhe CSS.
// Le misure sono in proporzione al peluche, così telefono e PC mostrano gli stessi rapporti.
import type { SessionState } from "./playSession";

/** Larghezza e altezza in multipli della larghezza del peluche. */
export const PROP_SIZE: Record<string, readonly [number, number]> = {
  ball: [0.42, 0.42],
  lure: [0.5, 1],
  butterfly: [0.72, 0.531],
  rope: [1.1, 0.66],
  box: [1.2, 1.06],
  puddle: [1.7, 0.595],
  marker: [0.66, 0.66],
  bone: [0.56, 0.254],
  slipper: [0.6, 0.273],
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
  petX: number;
  petW: number;
  dir: number;
  groundY: number;
  /** dito o mouse in coordinate della scena, se presente */
  pointer: { x: number; y: number } | null;
  /** secondi, per ali e dondolii */
  t: number;
  reduced: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const px = (n: number) => `${n.toFixed(1)}px`;

export function placeProp({ sess, petX, petW, dir, groundY, pointer, t, reduced }: PlacementInput): PropPlacement {
  const { kind, x, y } = sess.prop;
  const [rw, rh] = PROP_SIZE[kind] ?? [0, 0];
  const w = rw * petW;
  const h = rh * petW;
  const lift = clamp(y / (petW * 3), 0, 1);
  const shadow = { shadowX: x, shadowW: w * (1 - lift * 0.4), shadowO: 0.9 - lift * 0.6 };
  switch (kind) {
    case "ball":
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h)}, 0) rotate(${((x * 150) / petW % 360).toFixed(1)}deg)`, origin: "50% 50%", ...shadow };
    case "lure": {
      const tilt = reduced ? 0 : Math.sin(t * 3) * 5 + clamp((sess.ptrV ?? 0) * 0.03, -26, 26);
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h)}, 0) rotate(${tilt.toFixed(1)}deg)`, origin: "50% 0%", ...shadow };
    }
    case "butterfly": {
      const flap = reduced ? 1 : 0.68 + 0.32 * Math.abs(Math.sin(t * 9));
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - y - h / 2)}, 0) rotate(${(reduced ? 0 : Math.sin(t * 2.3) * 7).toFixed(1)}deg) scaleX(${flap.toFixed(3)})`, origin: "50% 50%", ...shadow, shadowO: shadow.shadowO * 0.7 };
    }
    case "rope": {
      if (sess.phase === "tug") {
        /* tesa dal muso al dito: si capisce chi sta tirando */
        const ax = petX + dir * petW * 0.2;
        const ay = groundY - petW * 0.62;
        const dx = pointer ? pointer.x - ax : dir * petW;
        const dy = pointer ? pointer.y - ay : petW * 0.2;
        const len = clamp(Math.hypot(dx, dy), petW * 0.7, petW * 2.2);
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const flip = Math.abs(deg) > 90 ? -1 : 1;
        return { transform: `translate3d(${px(ax)}, ${px(ay - h / 2)}, 0) rotate(${deg.toFixed(1)}deg) scale(${(len / w).toFixed(3)}, ${flip})`, origin: "0% 50%", shadowX: ax + dx / 2, shadowW: w, shadowO: 0.35 };
      }
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h * 0.86)}, 0) rotate(${(reduced ? 0 : Math.sin(t * 4) * 5).toFixed(1)}deg)`, origin: "50% 80%", ...shadow, shadowO: 0.8 };
    }
    case "puddle":
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h * 0.5)}, 0)`, origin: "50% 50%", shadowX: x, shadowW: 0, shadowO: 0 };
    case "marker":
      return { transform: `translate3d(${px(x - w / 2)}, ${px(groundY - h - petW * 0.06)}, 0)`, origin: "50% 100%", ...shadow };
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
