// Mondo della casa (v23): oggetti sempre presenti (tazza, vaso), pipì/pupù da pulire,
// pulsanti «Pulisci» e «Rimetti» per singolo oggetto, chip di rabbia e crescita.
// v26: caduta animata (rimbalzo sul pavimento), verso l'interno della stanza, comparsa
// morbida delle macchie. Con «riduci movimento» tutte le transizioni sono istantanee.
import { useEffect, useState } from "react";
import type { WorldState, ObjId, MessKind } from "../../../../shared/homeWorld";
import { WORLD_OBJECTS, goalToday, growthStage } from "../../../../shared/homeWorld";
import tazzaImg from "../../assets/mondo/tazza.webp";
import vasoImg from "../../assets/mondo/vaso.webp";
import pupuImg from "../../assets/mondo/pupu.webp";
import pipiImg from "../../assets/mondo/pipi.webp";

const OBJ_IMG: Record<ObjId, { src: string; w: number }> = {
  tazza: { src: tazzaImg, w: 56 },
  vaso: { src: vasoImg, w: 40 },
};

/* Rimbalzo leggero all'atterraggio (la curva supera 1 e torna): sembra un oggetto vero che cade. */
const FALL_EASE = "cubic-bezier(.22,1.45,.36,1)";
const reduceMotion = (): boolean =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Macchia (pipì/pupù) che compare con un piccolo scatto invece di spuntare dal nulla. */
function MessMark({ kind, left, top }: { kind: MessKind; left: number; top: number }) {
  const [shown, setShown] = useState(reduceMotion);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <img
      src={kind === "pupu" ? pupuImg : pipiImg}
      alt=""
      draggable={false}
      data-testid={`home-mess-${kind}`}
      className="pointer-events-none absolute z-[4] w-[40px]"
      style={{
        left,
        top,
        opacity: shown ? 1 : 0,
        transform: shown ? "scale(1)" : "scale(0.3)",
        transformOrigin: "bottom center",
        transition: reduceMotion() ? "none" : `transform 360ms ${FALL_EASE}, opacity 200ms ease-out`,
      }}
    />
  );
}

interface HomeObjectsProps {
  world: WorldState;
  stageW: number;
  groundPx: number;
  day: number;
  stars: number;
  onClean: () => void;
  onRepair: (id: ObjId) => void;
}

export function HomeObjects({ world, stageW, groundPx, day, stars, onClean, onRepair }: HomeObjectsProps) {
  const goal = goalToday(world);
  const stage = growthStage(day);
  return (
    <>
      {WORLD_OBJECTS.map((def) => {
        const obj = world.objects.find((o) => o.id === def.id);
        const state = obj?.state ?? "up";
        const img = OBJ_IMG[def.id];
        const h = img.w * (def.id === "tazza" ? 182 / 220 : 220 / 142);
        const fallen = state !== "up";
        const left = def.lato === "sx" ? 4 : stageW - img.w - 4;
        /* Cade verso l'interno della stanza: il vaso (a sinistra) ruota in senso orario sul suo spigolo
           sinistro, la tazza (a destra) in senso antiorario sul suo spigolo destro. Così resta sul pavimento
           e non finisce nel muro né sul peluche. */
        const dir = def.lato === "sx" ? 1 : -1;
        const deg = state === "broken" ? 96 : 82;
        return (
          <div key={def.id}>
            <img
              src={img.src}
              alt=""
              draggable={false}
              data-testid={`home-obj-${def.id}`}
              data-state={state}
              className="pointer-events-none absolute z-[5]"
              style={{
                width: img.w,
                left,
                top: groundPx - h,
                transform: fallen ? `rotate(${dir * deg}deg)` : "rotate(0deg)",
                transformOrigin: def.lato === "sx" ? "bottom left" : "bottom right",
                transition: reduceMotion() ? "none" : `transform 620ms ${FALL_EASE}, filter 400ms ease-out`,
                filter: state === "broken" ? "grayscale(0.6) brightness(0.85)" : "none",
              }}
            />
            {fallen && (
              <button
                type="button"
                data-ui
                data-testid={`repair-obj-${def.id}`}
                onClick={() => onRepair(def.id)}
                className="absolute z-[30] rounded-full bg-white/92 px-2 py-0.5 text-[11px] font-semibold text-[#5a2b47] shadow"
                style={{ left: Math.max(4, Math.min(stageW - 120, left - 20)), top: groundPx - h - 30 }}
              >
                Rimetti {def.label.toLowerCase()}
              </button>
            )}
          </div>
        );
      })}

      {world.messes.map((m) => (
        <MessMark key={m.id} kind={m.kind} left={m.x * stageW - 20} top={groundPx - 22} />
      ))}

      {world.messes.length > 0 && (
        <button
          type="button"
          data-ui
          data-testid="clean-btn"
          onClick={onClean}
          className="absolute right-3 z-[30] rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#5a2b47] shadow"
          style={{ bottom: 112 }}
        >
          Pulisci
        </button>
      )}

      {world.arrabbiatoBisogni && (
        <div
          data-testid="anger-chip"
          className="pointer-events-none absolute left-3 z-[30] rounded-full bg-red-100/95 px-2 py-0.5 text-[11px] font-semibold text-red-800 shadow"
          style={{ bottom: 112 }}
        >
          Arrabbiata: ha bisogno di cure
        </div>
      )}

      <div
        data-testid="home-growth"
        className="pointer-events-none absolute left-3 z-[30] rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-[#5a2b47] shadow"
        style={{ top: 166 }}
      >
        Giorno {day} · {stage} · ★ {stars} · cure {goal.done}/{goal.goal}
      </div>
    </>
  );
}
