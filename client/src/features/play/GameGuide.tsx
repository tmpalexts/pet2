// Le due figure «come si gioca»: i disegni veri del peluche e degli oggetti, sul tappeto della stanza, più una manina
// che fa il gesto. Non fermano il gioco e non prendono i tocchi: stanno nel cartoncino, al posto della regola scritta.
import type { ReactNode } from "react";
import { gameLabel, type GameId, type PetId } from "../../../../shared/gameCatalog";
import { spriteAnchorOffsetFor, spriteBoxFor, spriteScaleK } from "../../spriteBounds";
import stanzaImg from "../../assets/stanza-nina.webp";
import stanzaWideImg from "../../assets/stanza-nina-wide.webp";
import manina from "../../assets/oggetti/manina.webp";
import pallina from "../../assets/oggetti/pallina.webp";
import piuma from "../../assets/oggetti/piuma.webp";
import corda from "../../assets/oggetti/corda.webp";
import farfalla from "../../assets/oggetti/farfalla.webp";
import pozzanghera from "../../assets/oggetti/pozzanghera.webp";
import panno from "../../assets/oggetti/panno.webp";
import osso from "../../assets/oggetti/osso.webp";
import pantofola from "../../assets/oggetti/pantofola.webp";
import scatola from "../../assets/oggetti/scatola.webp";
import tazza from "../../assets/mondo/tazza.webp";
import scintilla from "../../assets/effetti/scintilla.webp";
import ninaScatola from "../../assets/oggetti/nina-scatola.webp";
import buddyScatola from "../../assets/oggetti/buddy-scatola.webp";
import cookieScatola from "../../assets/oggetti/cookie-scatola.webp";
import tunnel from "../../assets/oggetti/tunnel-3-uscite.webp";
import tunnelFront from "../../assets/oggetti/tunnel-3-uscite-fronte.webp";
import ninaPalla from "../../assets/oggetti/nina-palla.webp";
import buddyPalla from "../../assets/oggetti/buddy-palla.webp";
import cookiePalla from "../../assets/oggetti/cookie-palla.webp";
import ninaRiporto from "../../assets/oggetti/nina-riporto.webp";
import buddyRiporto from "../../assets/oggetti/buddy-riporto.webp";
import cookieRiporto from "../../assets/oggetti/cookie-riporto.webp";
import stellaRiporto from "../../assets/oggetti/stella-riporto.webp";
import { MOUTH_BALL, RUN_MOUTH } from "./propLayout";
import { TUNNEL_ASPECT, TUNNEL_GROUND_OFFSET, tunnelHoleRect } from "./tunnel";
import { TUNNEL_PEEK_IMG } from "./tunnelPeek";
import { GUIDE, type GuideMove, type GuidePose, type GuideProp, type GuideStep } from "./guide";

const IN_BOX: Record<PetId, string> = { nina: ninaScatola, buddy: buddyScatola, cookie: cookieScatola };
const WITH_BALL: Record<PetId, { src: string; ar: number }> = {
  nina: { src: ninaPalla, ar: 300 / 373 }, buddy: { src: buddyPalla, ar: 300 / 366 }, cookie: { src: cookiePalla, ar: 400 / 480 },
};
const WITH_STAR: Record<PetId, { src: string; ar: number }> = {
  nina: { src: ninaRiporto, ar: 300 / 373 }, buddy: { src: buddyRiporto, ar: 300 / 366 }, cookie: { src: cookieRiporto, ar: 400 / 480 },
};
/** immagine e altezza/larghezza */
const PROP: Record<GuideProp, readonly [string, number]> = {
  ball: [pallina, 1], star: [stellaRiporto, 1], lure: [piuma, 521 / 260], rope: [corda, 163 / 760], butterfly: [farfalla, 177 / 240],
  puddle: [pozzanghera, 196 / 560], cloth: [panno, 194 / 420], cup: [tazza, 297 / 320], bone: [osso, 163 / 360], slipper: [pantofola, 164 / 360],
  tunnel: [tunnel, TUNNEL_ASPECT],
};
const HAND_W = 0.42, HAND_AR = 251 / 150, TIP = 0.27;

/** I fotogrammi del peluche che servono alle figure. */
export type GuideFrames = Record<Exclude<GuidePose, "inBox" | "ballMouth" | "starMouth" | "chew" | "peek">, string> & { chew?: string };

/** Fotogramma in scala di gioco: stessi riquadri e stesse proporzioni del peluche sulla scena, zampe su (x, y). */
function Pose({ src, x, y, petW, flip, children }: { src: string; x: number; y: number; petW: number; flip?: boolean; children?: ReactNode }) {
  const [bx, by, , bh] = spriteBoxFor(src) ?? [0, 0, 400, 460];
  const k = (petW / 400) * spriteScaleK(src);
  return (
    <div className="absolute" style={{ left: x, top: y, transform: `scale(${flip ? -k : k}, ${k})`, transformOrigin: "0 0" }}>
      <img src={src} alt="" draggable={false} className="absolute max-w-none" style={{ left: -(bx + spriteAnchorOffsetFor(src)), top: -(by + bh), width: "auto", height: "auto" }} />
      {children}
    </div>
  );
}

/** Nella guida usiamo l'overlay centrale già ritagliato, come nel gioco. */
function TunnelPeek({ character, tunnel, petW, X, Y }: {
  character: PetId;
  tunnel?: { x: number; y?: number; w: number };
  petW: number;
  X: (n: number) => number;
  Y: (n?: number) => number;
}) {
  const at = tunnel ?? { x: 0, y: 0, w: 1.65 };
  const w = at.w * petW, h = w * TUNNEL_ASPECT;
  const left = X(at.x) - w / 2, top = Y(at.y ?? 0) - h + h * TUNNEL_GROUND_OFFSET;
  const opening = tunnelHoleRect(left, top, w, h, "middle");
  return <img src={TUNNEL_PEEK_IMG[character].middle} alt="" draggable={false} className="absolute max-w-none" style={{ left: opening.left, top: opening.top, width: opening.width, height: opening.height }} />;
}

const ARROW: Record<Exclude<GuideMove, "tap" | "still">, string> = {
  sides: "M-26 0H26M-26 0l9 -8M-26 0l9 8M26 0l-9 -8M26 0l-9 8",
  away: "M-20 0H22M22 0l-10 -9M22 0l-10 9",
  up: "M0 20V-20M0 -20l-9 10M0 -20l9 10",
  down: "M0 -20V20M0 20l-9 -10M0 20l9 -10",
  throw: "M-30 14C-12 -24 22 -24 38 4M38 4l-15 -4M38 4l3 -15",
};

/** Freccia (o cerchietto del tocco), disegnata sotto gli oggetti: indica senza coprirli. */
function Arrow({ x, y, move, petW }: { x: number; y: number; move: GuideMove; petW: number }) {
  if (move === "still") return null;
  const k = petW / 62;
  const at = move === "sides" ? [0, -12] : move === "throw" ? [36, -20] : move === "away" ? [-4, -15] : move === "tap" ? [0, 0] : [-46, 0];
  return (
    <svg className="absolute overflow-visible" style={{ left: x + (at[0] as number) * k, top: y + (at[1] as number) * k }} width="1" height="1" aria-hidden="true">
      {move === "tap"
        ? <g className="guide-tap"><circle r={11 * k} fill="none" stroke="#fff" strokeWidth={5 * k} /><circle r={11 * k} fill="none" stroke="#db2777" strokeWidth={2.6 * k} /></g>
        : (
          <g transform={`scale(${k * 0.9})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={ARROW[move]} stroke="#fff" strokeWidth="9" /><path d={ARROW[move]} stroke="#db2777" strokeWidth="4.5" />
          </g>
        )}
    </svg>
  );
}

function Hand({ x, y, move, petW }: { x: number; y: number; move: GuideMove; petW: number }) {
  const w = HAND_W * petW;
  return (
    <img
      src={manina} alt="" draggable={false} className={`guide-hand guide-${move} absolute max-w-none`}
      style={{ left: x - w * TIP, top: y, width: w, height: w * HAND_AR, ["--go" as string]: `${(petW * 0.22).toFixed(1)}px`, filter: "drop-shadow(0 1px 1.5px rgba(70,30,30,.45))" }}
    />
  );
}

export function GuideScene({ step, character, frames, width, height, wide }: { step: GuideStep; character: PetId; frames: GuideFrames; width: number; height: number; wide: boolean }) {
  const petW = Math.min(height * 0.66, width / 2.9), floor = height * 0.92;
  const X = (n: number) => width / 2 + n * petW, Y = (n = 0) => floor - n * petW;
  const { pose, x, y = 0, flip } = step.pet;
  const zoom = height / 330; /* la stanza è alta 1200: se ne vede una striscia col tappeto */
  const run = pose === "run" ? frames.run : null;
  const carried = pose === "starMouth" ? WITH_STAR[character] : WITH_BALL[character];
  const mouth = RUN_MOUTH[character][0]!;
  const box = run ? spriteBoxFor(run) ?? [0, 0, 460, 280] : null;
  const under = step.props?.filter((p) => ["puddle", "tunnel"].includes(p.kind)) ?? [];
  const over = step.props?.filter((p) => !["puddle", "tunnel"].includes(p.kind)) ?? [];
  const prop = (p: NonNullable<GuideStep["props"]>[number], i: number, front = false) => {
    const [src, ar] = PROP[p.kind], w = p.w * petW;
    const groundOffset = p.kind === "tunnel" ? w * ar * TUNNEL_GROUND_OFFSET : 0;
    return <img key={p.kind + i + (front ? "-front" : "")} src={front ? tunnelFront : src} alt="" draggable={false} className="absolute max-w-none" style={{ left: X(p.x) - w / 2, top: Y(p.y) - w * ar + groundOffset, width: w, height: w * ar, transform: p.rot ? `rotate(${p.rot}deg)` : undefined }} />;
  };
  return (
    <div className="relative shrink-0 overflow-hidden rounded-xl ring-1 ring-pink-200" style={{ width, height, backgroundImage: `url(${wide ? stanzaWideImg : stanzaImg})`, backgroundSize: `auto ${1200 * zoom}px`, backgroundPosition: `${width / 2 - (wide ? 990 : 470) * zoom}px ${floor - 1015 * zoom}px` }}>
      <div className="absolute inset-0 bg-[#fff6ee]/25" />
      {under.map((p, i) => prop(p, i))}
      <div className="absolute rounded-full bg-[radial-gradient(ellipse_at_center,rgba(74,38,28,.4)_0%,rgba(74,38,28,0)_70%)]" style={{ left: X(x) - petW * 0.55, top: floor - petW * 0.08, width: petW * 1.1, height: petW * 0.17 }} />
      {pose === "inBox"
        ? <img src={IN_BOX[character]} alt="" draggable={false} className={`absolute max-w-none ${step.hand?.move === "away" ? "guide-shake" : ""}`} style={{ left: X(x) - petW * 0.65, top: Y() - petW * 1.27, width: petW * 1.3, height: petW * 1.3 }} />
        : pose === "ballMouth" || pose === "starMouth"
          ? <img src={carried.src} alt="" draggable={false} className="absolute max-w-none" style={{ left: X(x) - petW * 0.45, top: Y() - (petW * 0.9) / carried.ar, width: petW * 0.9, height: (petW * 0.9) / carried.ar }} />
          : pose === "peek"
            ? <TunnelPeek character={character} tunnel={step.props?.find((p) => p.kind === "tunnel")} petW={petW} X={X} Y={Y} />
            : (
            <Pose src={(pose === "chew" ? frames.chew : frames[pose]) ?? frames.sit} x={X(x)} y={Y(y)} petW={petW} flip={flip}>
              {run && box && <img src={pallina} alt="" draggable={false} className="absolute max-w-none" style={{ left: mouth[0] - box[0] - spriteAnchorOffsetFor(run) - MOUTH_BALL * 200, top: mouth[1] - box[1] - box[3] - MOUTH_BALL * 200, width: MOUTH_BALL * 400, height: MOUTH_BALL * 400 }} />}
            </Pose>
          )}
      {step.hand && step.hand.move !== "tap" && <Arrow x={X(step.hand.x)} y={Y(step.hand.y)} move={step.hand.move} petW={petW} />}
      {over.map((p, i) => prop(p, i))}
      {pose === "peek" && step.props?.filter((p) => p.kind === "tunnel").map((p, i) => prop(p, i, true))}
      {step.hand?.move === "tap" && <Arrow x={X(step.hand.x)} y={Y(step.hand.y)} move="tap" petW={petW} />}
      {step.happy && [[-0.62, 1.12, 0.26], [0.5, 1.2, 0.2], [0.72, 0.86, 0.15]].map(([dx, dy, w], i) => (
        <img key={i} src={scintilla} alt="" draggable={false} className="absolute max-w-none" style={{ left: X(x + (dx as number)) - ((w as number) * petW) / 2, top: Y(dy) - ((w as number) * petW) / 2, width: (w as number) * petW }} />
      ))}
      {step.hand && <Hand x={X(step.hand.x)} y={Y(step.hand.y)} move={step.hand.move} petW={petW} />}
    </div>
  );
}

/** Le due figure affiancate, larghe quanto il cartoncino. Con il telefono girato la scritta sta di fianco: il peluche salta fin lassù. */
export function GameGuide({ id, character, frames, width, low, wide }: { id: GameId; character: PetId; frames: GuideFrames; width: number; /** schermo basso */ low: boolean; wide: boolean }) {
  const w = Math.max(96, Math.floor((width - 8) / 2)), fw = low ? 88 : w, h = low ? 50 : Math.round(Math.min(w * 0.47, 88));
  return (
    <ol data-testid="game-guide" aria-label={`Come si gioca a ${gameLabel(id)}`} className={`${low ? "mt-1" : "mt-1.5"} flex gap-2`}>
      {GUIDE[id].map((step, i) => (
        <li key={i} className={low ? "flex items-center gap-1.5" : "flex flex-col gap-1"} style={{ width: w }}>
          <GuideScene step={step} character={character} frames={frames} width={fw} height={h} wide={wide} />
          <span className="flex items-start gap-1 text-[12px] font-bold leading-tight text-[#5a2b47]">
            <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#be185d] text-[10.5px] font-extrabold leading-none text-white">{i + 1}</span>
            {step.caption}
          </span>
        </li>
      ))}
    </ol>
  );
}

const ICON: Record<Exclude<GameId, "riporto">, string> = {
  agguato: piuma, pallina, scatola, corda, farfalla, nascondino: tunnel, acqua: panno, capricciosa: tazza, rosicchia: osso,
};
/** Il disegno di un gioco nel menu: l'oggetto con cui si gioca. */
export function GameIcon({ id, character }: { id: GameId; character: PetId }) {
  return <img src={id === "riporto" ? WITH_STAR[character].src : ICON[id]} alt="" draggable={false} aria-hidden="true" className="h-8 w-9 object-contain" />;
}
