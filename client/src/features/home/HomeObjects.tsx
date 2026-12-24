// Mondo della casa (v23): oggetti sempre presenti (tazza sulla panca bassa, vaso su quella alta), la pipì da pulire,
// pulsanti «Pulisci» e «Rimetti» per singolo oggetto.
// Caduta animata dalla panca al tappeto; misure in proporzione al peluche, ombra a terra,
// contenuto versato e cocci. Con «riduci movimento» tutte le transizioni sono istantanee.
import { useEffect, useState } from "react";
import type { WorldState, ObjId } from "../../../../shared/homeWorld";
import { WORLD_OBJECTS, WORLD_OBJECT_SIZE } from "../../../../shared/homeWorld";
import type { ObjectPlace } from "../../engine/roomLevels";
import { BATH_MAT, BathMat, ContactShadow, ShardsArt, SpillArt } from "../props/objectArt";
import tazzaImg from "../../assets/mondo/tazza.webp";
import tazzaVuotaImg from "../../assets/mondo/tazza-vuota.webp";
import tazzaRottaImg from "../../assets/mondo/tazza-rotta.webp";
import vasoImg from "../../assets/mondo/vaso.webp";
import vasoRottoImg from "../../assets/mondo/vaso-rotto.webp";
import pipiImg from "../../assets/mondo/pipi.webp";
import scintillaImg from "../../assets/effetti/scintilla.webp";

/* rovesciata, la tazza è vuota: la cioccolata è sul tappeto; la foto «rotta» ha le stesse misure di quella intera */
const OBJ_IMG: Record<ObjId, { up: string; down: string; broken: string }> = {
  tazza: { up: tazzaImg, down: tazzaVuotaImg, broken: tazzaRottaImg },
  vaso: { up: vasoImg, down: vasoImg, broken: vasoRottoImg },
};

/* Rimbalzo leggero all'atterraggio (la curva supera 1 e torna): sembra un oggetto vero che cade. */
const FALL_EASE = "cubic-bezier(.22,1.45,.36,1)";
const reduceMotion = (): boolean =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Pipì di peluche, sul suo tappetino: compare con un piccolo scatto invece di spuntare dal nulla. */
function MessMark({ x, groundPx, petW }: { x: number; groundPx: number; petW: number }) {
  const [shown, setShown] = useState(reduceMotion);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const w = petW * 0.6;
  return (
    <>
    <div aria-hidden="true" className="pointer-events-none absolute z-[3]" style={{ left: x - (petW * BATH_MAT.w) / 2, top: groundPx - petW * BATH_MAT.at }}>
      <BathMat petW={petW} />
    </div>
    <div
      className="pointer-events-none absolute z-[4]"
      style={{
        width: w,
        left: x - w / 2,
        bottom: `calc(100% - ${groundPx + petW * 0.05}px)`,
        opacity: shown ? 1 : 0,
        transform: shown ? "scale(1)" : "scale(0.3)",
        transformOrigin: "bottom center",
        transition: reduceMotion() ? "none" : `transform 360ms ${FALL_EASE}, opacity 200ms ease-out`,
      }}
    >
      <ContactShadow className="absolute -bottom-[8%] left-[-8%] h-[40%] w-[116%]" />
      <img
        src={pipiImg}
        alt=""
        draggable={false}
        data-testid="home-mess-pipi"
        className="relative block w-full"
      />
    </div>
    </>
  );
}

interface HomeObjectsProps {
  world: WorldState;
  stageW: number;
  groundPx: number;
  /** larghezza del peluche in primo piano: gli oggetti la seguono */
  petW: number;
  /** dove stanno tazza e vaso (panche o bordi del tappeto) e dove finiscono se cadono */
  places: readonly ObjectPlace[];
  /** bordo di sopra della barra dei pulsanti: «Rimetti» e «Pulisci» si fermano prima */
  dockTop?: number;
  onClean: () => void;
  onRepair: (id: ObjId) => void;
  /** l'oggetto che servirebbe adesso: luccica */
  hint?: ObjId | null;
  /** si sta giocando sul tappeto: i pulsanti tornano a fine partita */
  busy?: boolean;
}

export function HomeObjects({ world, stageW, groundPx, petW, places, dockTop = Infinity, onClean, onRepair, hint = null, busy = false }: HomeObjectsProps) {
  /* «Pulisci» sta in mezzo; dove la stanza è larga scende sotto l'ultimo tappetino, lontano dalla barra dei pulsanti
     (non se c'è un oggetto a terra: lì sotto c'è già «Rimetti») */
  const last = world.messes[world.messes.length - 1];
  const beside = last && stageW >= 760 && world.objects.every((o) => o.state === "up");
  const above = (top: number) => Math.min(top, dockTop - 46);
  return (
    <>
      {WORLD_OBJECTS.map((def) => {
        const obj = world.objects.find((o) => o.id === def.id);
        const state = obj?.state ?? "up";
        const img = OBJ_IMG[def.id];
        const place = places.find((p) => p.id === def.id)!;
        const w = WORLD_OBJECT_SIZE[def.id].w * petW;
        const h = WORLD_OBJECT_SIZE[def.id].h * petW;
        const fallen = state !== "up";
        const broken = state === "broken";
        /* Cade girando sul suo spigolo: così resta appoggiato al pavimento. */
        const { dir, pivot } = place;
        const left = dir > 0 ? pivot - w : pivot;
        /* dalla panca al tappeto: quando è in piedi la figura è spostata lassù, un po' più piccola */
        const up = { x: place.x - (left + w / 2), y: place.y - groundPx };
        /* il corpo sdraiato occupa da qui verso l'interno, lungo quanto l'oggetto era alto */
        const lyingMid = pivot + (dir * h) / 2;
        const spillW = petW * 0.95;
        const still = reduceMotion();
        const drop = place.level > 0;
        const land = drop ? 360 : 0; /* quanto dura la caduta: liquido e cocci arrivano dopo */
        const at = fallen ? { x: lyingMid, y: groundPx, k: 1 } : { x: place.x, y: place.y, k: place.scale };
        return (
          <div key={def.id} data-level={fallen ? 0 : place.level}>
            <div aria-hidden="true" className="pointer-events-none absolute z-[4]" style={{ left: at.x - w * 0.62 * at.k, top: at.y - petW * 0.07 * at.k, width: w * 1.24 * at.k, height: petW * 0.14 * at.k }}>
              <ContactShadow className="h-full w-full" />
            </div>
            <div
              aria-hidden="true"
              data-testid={`home-spill-${def.id}`}
              className="pointer-events-none absolute z-[4]"
              style={{
                width: spillW, height: spillW * 0.3,
                left: dir > 0 ? pivot + h * 0.8 : pivot - h * 0.8 - spillW,
                top: groundPx - spillW * 0.13,
                transformOrigin: dir > 0 ? "0% 50%" : "100% 50%",
                transform: fallen ? "scale(1)" : "scale(0)",
                opacity: fallen ? 1 : 0,
                transition: still ? "none" : fallen ? `transform 700ms ease-out ${land + 260}ms, opacity 200ms linear ${land + 260}ms` : "opacity 160ms linear",
              }}
            >
              <SpillArt from={def.id} />
            </div>
            {/* fuori: la discesa (accelera come un oggetto che cade); dentro: il giro su se stesso */}
            <div
              className="pointer-events-none absolute z-[5]"
              style={{
                width: w, height: h, left, top: groundPx - h,
                transform: fallen ? "translate3d(0,0,0) scale(1)" : `translate3d(${up.x.toFixed(1)}px, ${up.y.toFixed(1)}px, 0) scale(${place.scale})`,
                transformOrigin: "50% 100%",
                transition: still || !drop ? "none" : fallen ? "transform 380ms cubic-bezier(.45,0,.95,.6)" : "transform 520ms cubic-bezier(.3,.7,.3,1)",
              }}
            >
              <div
                className="h-full w-full"
                style={{
                  transform: `rotate(${fallen ? dir * (broken ? 94 : 86) : 0}deg)`,
                  transformOrigin: dir > 0 ? "100% 100%" : "0% 100%",
                  transition: still ? "none" : `transform 620ms ${FALL_EASE} ${fallen && drop ? 120 : 0}ms`,
                }}
              >
                <img src={broken ? img.broken : fallen ? img.down : img.up} alt="" draggable={false} data-testid={`home-obj-${def.id}`} data-state={state} data-hint={hint === def.id && !fallen ? "true" : undefined} className={`block h-full w-full ${hint === def.id && !fallen ? "gift-hint" : ""}`} />
                {hint === def.id && !fallen && [["-8%", "2%", 16, "0s"], ["82%", "-10%", 13, "0.8s"]].map(([l, t, s, delay]) => (
                  <img key={String(l)} src={scintillaImg} alt="" draggable={false} className="twinkle absolute max-w-none" style={{ left: l, top: t, width: s, height: s, animationDelay: String(delay) }} />
                ))}
              </div>
            </div>
            {broken && (
              <div aria-hidden="true" className="pointer-events-none absolute z-[6]" style={{ width: petW * 0.6, height: petW * 0.14, left: lyingMid - petW * 0.3 + dir * petW * 0.2, top: groundPx - petW * 0.06 }}>
                <ShardsArt from={def.id} />
              </div>
            )}
            {fallen && !busy && (
              <button
                type="button"
                data-ui
                data-avoid
                data-testid={`repair-obj-${def.id}`}
                onClick={() => onRepair(def.id)}
                className="absolute z-[24] min-h-11 rounded-full bg-white/95 px-3 text-xs font-semibold text-[#5a2b47] shadow"
                style={{ ...(left < stageW * 0.3 ? { left: left + 2 } : left > stageW * 0.7 ? { right: stageW - left - w + 2 } : { left: lyingMid, transform: "translateX(-50%)" }), /* sotto la linea del pavimento: non copre mai il muso del peluche */ top: above(groundPx + petW * 0.12) }}
              >
                Rimetti {def.label.toLowerCase()}
              </button>
            )}
          </div>
        );
      })}

      {world.messes.map((m) => (
        <MessMark key={m.id} x={m.x * stageW} groundPx={groundPx} petW={petW} />
      ))}

      {world.messes.length > 0 && !busy && (
        <button
          type="button"
          data-ui
          data-avoid
          data-testid="clean-btn"
          onClick={onClean}
          className="absolute z-[24] min-h-11 -translate-x-1/2 rounded-full bg-white/95 px-4 text-xs font-semibold text-[#5a2b47] shadow"
          style={beside ? { left: Math.min(stageW - 50, Math.max(50, last.x * stageW)), top: above(groundPx + petW * 0.24) } : { left: "50%", top: above(groundPx + petW * 0.12) }}
        >
          Pulisci
        </button>
      )}
    </>
  );
}
