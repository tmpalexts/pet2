// Oggetti dei giochi disegnati sulla scena. React monta gli elementi quando cambia il gioco; posizione, ombra e
// stato della scatola li aggiorna `paint`, chiamato a ogni fotogramma dal disegno del peluche: così oggetto e
// peluche non si sfasano mai (prima l'oggetto arrivava ~11 volte al secondo, il peluche 60).
import { forwardRef, useImperativeHandle, useRef } from "react";
import palliniaImg from "../../assets/oggetti/pallina.webp";
import stellaRiportoImg from "../../assets/oggetti/stella-riporto.webp";
import farfallaImg from "../../assets/oggetti/farfalla.webp";
import scatolaImg from "../../assets/oggetti/scatola.webp";
import pannoImg from "../../assets/oggetti/panno.webp";
import ossoImg from "../../assets/oggetti/osso.webp";
import pantofolaImg from "../../assets/oggetti/pantofola.webp";
import ninaScatolaImg from "../../assets/oggetti/nina-scatola.webp";
import buddyScatolaImg from "../../assets/oggetti/buddy-scatola.webp";
import cookieScatolaImg from "../../assets/oggetti/cookie-scatola.webp";
import tunnelImg from "../../assets/oggetti/tunnel-3-uscite.webp";
import tunnelFrontImg from "../../assets/oggetti/tunnel-3-uscite-fronte.webp";
import { BATH_MAT, BathMat, ContactShadow, FeatherArt, PawPrintArt, PuddleArt, SplashArt } from "../props/objectArt";
import { CLOTH_SIZE, PRINT_SIZE, PROP_SIZE, placeCloth, placePrint, placeProp } from "./propLayout";
import { isCarriedInMouth, isChewing, isInsideBox, isPeekingFromTunnel, isTunnelBaseAbovePet, PRINTS_MAX, type SessionState } from "./playSession";
import { TUNNEL_PEEK_IMG } from "./tunnelPeek";

type PetId = "nina" | "buddy" | "cookie";

/** Peluche dentro la scatola: immagine quadrata con scatola e animale insieme. */
const BOX_IN_IMG: Record<PetId, string> = { nina: ninaScatolaImg, buddy: buddyScatolaImg, cookie: cookieScatolaImg };
const PET_IN_BOX_W = 1.3;
const PROP_IMG: Record<string, string> = { ball: palliniaImg, star: stellaRiportoImg, butterfly: farfallaImg, bone: ossoImg, slipper: pantofolaImg, tunnel: tunnelImg };
const OFFSTAGE = "translate3d(-9999px, 0, 0)";

export interface SessionPaint {
  sess: SessionState | null;
  petX: number;
  petW: number;
  stageW: number;
  groundY: number;
  /** Il tunnel sta sempre sul tappeto, anche mentre il peluche salta da una panca. */
  tunnelGroundY?: number;
  pointer: { x: number; y: number; t: number } | null;
  now: number;
  reduced: boolean;
}
export interface SessionLayerHandle { paint: (f: SessionPaint) => void }

interface SessionLayerProps { character: PetId; kind: string; bathroom: boolean; petW: number }

export const SessionLayer = forwardRef<SessionLayerHandle, SessionLayerProps>(function SessionLayer({ character, kind, bathroom, petW }, ref) {
  const propRef = useRef<HTMLDivElement>(null);
  const propImgRef = useRef<HTMLImageElement>(null);
  const tunnelFrontRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const boxPetRef = useRef<HTMLDivElement>(null);
  const matRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLImageElement>(null);
  const printsRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    paint({ sess, petX, petW: w, stageW, groundY, tunnelGroundY, pointer, now, reduced }) {
      const prop = propRef.current;
      if (!sess) {
        if (prop) prop.style.zIndex = "";
        for (const el of [prop, tunnelFrontRef.current, shadowRef.current, boxPetRef.current, matRef.current, splashRef.current, clothRef.current]) if (el) el.style.transform = OFFSTAGE;
        for (const el of printsRef.current?.children ?? []) (el as HTMLElement).style.transform = OFFSTAGE;
        return;
      }
      if (matRef.current) matRef.current.style.transform = `translate3d(${(sess.prop.x - (w * BATH_MAT.w) / 2).toFixed(1)}px, ${(groundY - w * BATH_MAT.at).toFixed(1)}px, 0)`;
      if (!prop) return;
      const at = placeProp({
        sess,
        petW: w,
        /* Il tunnel sta sul tappeto anche quando il peluche salta da una panca. */
        groundY: sess.prop.kind === "tunnel" ? tunnelGroundY ?? groundY : groundY,
        t: now / 1000,
        reduced,
      });
      const hiddenByPet = isInsideBox(sess) || isCarriedInMouth(sess) || isChewing(sess);
      prop.style.transform = at.transform;
      prop.style.transformOrigin = at.origin;
      prop.style.visibility = hiddenByPet ? "hidden" : "visible";
      if (propImgRef.current) {
        /* Le nove immagini contengono già tunnel e muso. Durante peek
           sostituiamo soltanto il loro src: nessuna sprite completa passa
           sulla canvas e il tunnel mantiene la stessa posizione. Gli altri
           oggetti mantengono il proprio asset anche dopo una ripetizione. */
        const kind = sess.prop.kind;
        const hole = sess.tunnelHole ?? "middle";
        const src = kind === "tunnel"
          ? isPeekingFromTunnel(sess) ? TUNNEL_PEEK_IMG[character][hole] : tunnelImg
          : kind === "box" ? scatolaImg : PROP_IMG[kind];
        if (src && propImgRef.current.getAttribute("src") !== src) propImgRef.current.src = src;
      }
      /* Il tunnel e la sua variante complete restano sopra la canvas. */
      prop.style.zIndex = sess.prop.kind === "tunnel" ? (isTunnelBaseAbovePet(sess) ? "12" : "9") : "";
      const tunnelFront = tunnelFrontRef.current;
      if (tunnelFront) {
        tunnelFront.style.transform = at.transform;
        tunnelFront.style.transformOrigin = at.origin;
        /* Durante peek la variante completa include già il muso: il front
           layer non va sovrapposto, altrimenti coprirebbe il foro. */
        tunnelFront.style.visibility = sess.prop.kind === "tunnel" && !isPeekingFromTunnel(sess) ? "visible" : "hidden";
      }
      const sh = shadowRef.current;
      if (sh) {
        const sw = isInsideBox(sess) ? w * 0.95 : at.shadowW;
        sh.style.transform = `translate3d(${(at.shadowX - w).toFixed(1)}px, ${(groundY - w * 0.12).toFixed(1)}px, 0) scale(${(sw / (w * 2)).toFixed(3)}, ${Math.min(1, sw / w).toFixed(3)})`;
        /* Il tunnel ha un'ombra agganciata al proprio contorno; la ellissi generica
           resterebbe staccata dalla base curva e lo farebbe sembrare in volo. */
        sh.style.opacity = sess.prop.kind === "tunnel" || isCarriedInMouth(sess) || isChewing(sess) ? "0" : at.shadowO.toFixed(2);
      }
      const inside = boxPetRef.current;
      if (inside) {
        const state = isInsideBox(sess) ? sess.phase : "out";
        if (inside.dataset.boxState !== state) inside.dataset.boxState = state;
        if (prop.dataset.boxState !== state) prop.dataset.boxState = state;
        inside.style.transform = `translate3d(${(sess.prop.x - (w * PET_IN_BOX_W) / 2).toFixed(1)}px, ${(groundY - w * PET_IN_BOX_W + 2).toFixed(1)}px, 0)`;
      }
      const splash = splashRef.current;
      if (splash) {
        const on = sess.phase === "cross" && Math.abs(petX - sess.prop.x) < w * 1.6 ? "on" : "off";
        if (splash.dataset.splash !== on) splash.dataset.splash = on;
        splash.style.transform = `translate3d(${(sess.prop.x - w).toFixed(1)}px, ${(groundY - w * 1.75).toFixed(1)}px, 0)`;
      }
      if (clothRef.current) clothRef.current.style.transform = placeCloth({ sess, petW: w, groundY, W: stageW, pointer: pointer && now - pointer.t < 4000 ? pointer : null });
      const marks = printsRef.current?.children ?? [];
      for (let i = 0; i < marks.length; i++) {
        const p = sess.prints?.[i];
        (marks[i] as HTMLElement).style.transform = p ? placePrint(p, w, groundY) : OFFSTAGE;
      }
    },
  }), [character]);

  const [rw, rh] = PROP_SIZE[kind] ?? [0, 0];
  const size = { width: rw * petW, height: rh * petW, transform: OFFSTAGE };
  /* pozzanghera e tunnel stanno sul tappeto, dietro al peluche; il resto davanti */
  const behind = kind === "puddle" || kind === "tunnel";
  return (
    <>
      {bathroom && (
        <div ref={matRef} aria-hidden="true" data-testid="bathroom-mat" className="pointer-events-none absolute left-0 top-0 z-[3]" style={{ transform: OFFSTAGE }}>
          <BathMat petW={petW} />
        </div>
      )}
      {rw > 0 && (
        <>
          <div ref={shadowRef} className="pointer-events-none absolute left-0 top-0 z-[8]" style={{ width: petW * 2, height: petW * 0.26, transform: OFFSTAGE }} aria-hidden="true">
            <ContactShadow className="h-full w-full" />
          </div>
          <div
            key={kind}
            ref={propRef}
            data-testid="session-prop"
            data-kind={kind}
            aria-hidden="true"
            className={`pointer-events-none absolute left-0 top-0 will-change-transform ${behind ? "z-[9]" : "z-[12]"}`}
            style={{ ...size, filter: kind === "tunnel" ? "drop-shadow(0 2px 1.5px rgba(70,35,20,.38))" : undefined }}
          >
            {kind === "puddle" ? <PuddleArt /> : kind === "lure" ? <FeatherArt />
              : <img ref={propImgRef} src={kind === "box" ? scatolaImg : PROP_IMG[kind]} alt="" draggable={false} className={`block h-full w-full object-contain object-bottom ${kind === "box" ? "box-empty" : ""}`} />}
          </div>
          {kind === "tunnel" && (
            <div
              ref={tunnelFrontRef}
              data-testid="tunnel-front"
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-[12] will-change-transform"
              style={size}
            >
              <img src={tunnelFrontImg} alt="" draggable={false} className="block h-full w-full object-contain object-bottom" />
            </div>
          )}
          {kind === "box" && (
            <div ref={boxPetRef} data-testid="pet-in-box" data-box-state="out" aria-hidden="true" className="box-pet pointer-events-none absolute left-0 top-0 z-[12]" style={{ width: petW * PET_IN_BOX_W, height: petW * PET_IN_BOX_W, transform: OFFSTAGE }}>
              <img src={BOX_IN_IMG[character]} alt="" draggable={false} className="block h-full w-full object-contain object-bottom" />
            </div>
          )}
          {kind === "puddle" && (
            <div ref={splashRef} data-splash="off" aria-hidden="true" className="splash pointer-events-none absolute left-0 top-0 z-[13]" style={{ width: petW * 2, height: petW * 1.875, transform: OFFSTAGE }}>
              <SplashArt />
            </div>
          )}
          {kind === "puddle" && (
            <>
              <div ref={printsRef} aria-hidden="true" data-testid="paw-prints" className="pointer-events-none absolute left-0 top-0 z-[8]">
                {Array.from({ length: PRINTS_MAX }, (_, i) => (
                  <div key={i} className="absolute left-0 top-0" style={{ width: petW * PRINT_SIZE[0], height: petW * PRINT_SIZE[1], transform: OFFSTAGE }}><PawPrintArt long={character === "cookie"} /></div>
                ))}
              </div>
              <img ref={clothRef} data-testid="cloth" src={pannoImg} alt="" draggable={false} aria-hidden="true" className="cloth pointer-events-none absolute left-0 top-0 z-[13] max-w-none will-change-transform" style={{ width: petW * CLOTH_SIZE[0], height: petW * CLOTH_SIZE[1], transform: OFFSTAGE }} />
            </>
          )}
        </>
      )}
    </>
  );
});
