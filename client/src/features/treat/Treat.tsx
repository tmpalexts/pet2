import { useRef, useState } from "react";
import type { CharacterId } from "../../engine/types";
import { TREAT_FLOOR } from "../../engine/treat";
import { TREAT_H, TREAT_IMG } from "./treatArt";
import pastiglia from "../../assets/oggetti/pastiglia.webp";
import { CEROTTO, STETOSCOPIO } from "./careArt";

/** Attrezzi della cura: stesso gesto del biscotto. `k` = larghezza in multipli del peluche, `ratio` = altezza su larghezza. */
const TOOLS = {
  pastiglia: { id: "pill", img: pastiglia, k: 0.42, ratio: 179 / 240, tag: "Pastiglia: 1 punto", aria: (n: string) => `Dai la pastiglia a ${n}: guarisce e costa 1 punto di Legame` },
  cerotto: { id: "plaster", img: CEROTTO, k: 0.5, ratio: 84 / 220, tag: "Cerotto: via 1 spavento", aria: (n: string) => `Metti il cerotto a ${n}: toglie uno spavento, e con tre si ammala` },
  visita: { id: "stethoscope", img: STETOSCOPIO, k: 0.74, ratio: 178 / 220, tag: "Visita di oggi", aria: (n: string) => `Ascolta il cuore di ${n} con lo stetoscopio: ti dice come sta, e il prossimo spavento non conta` },
} as const;

export interface TreatProps {
  /** un attrezzo della cura al posto del biscotto */
  tool?: keyof typeof TOOLS;
  character: CharacterId;
  petName: string;
  /** centro e linea d'appoggio sul tappeto, in pixel della scena */
  x: number;
  floorY: number;
  petW: number;
  /** secondi che mancano al prossimo (0 = si può dare) */
  wait: number;
  /** sta già arrivando a prenderselo */
  coming: boolean;
  onGrab: () => void;
  onTap: () => void;
  /** lasciato dopo averlo trascinato: centro del biscotto; `null` = gesto annullato */
  onDrop: (p: { x: number; y: number } | null) => void;
}

/** Il biscotto sul tappeto: si trascina fino al peluche, oppure si tocca e viene a prenderselo lui. Pastiglia, cerotto e stetoscopio: si trascinano o si toccano. */
export function Treat({ tool, character, petName, x, floorY, petW, wait, coming, onGrab, onTap, onDrop }: TreatProps) {
  const drag = useRef<{ id: number; x0: number; y0: number; moved: boolean; lift: number } | null>(null);
  const skipClick = useRef(false);
  const [off, setOff] = useState<{ x: number; y: number } | null>(null);
  const t = tool ? TOOLS[tool] : null;
  const w = petW * (t?.k ?? TREAT_FLOOR);
  const h = w * (t?.ratio ?? TREAT_H[character] / 240);
  const boxW = Math.max(68, w + 16);
  const boxH = Math.max(64, h + 34);

  const end = (e: React.PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    e.stopPropagation();
    drag.current = null;
    setOff(null);
    if (!d.moved) { if (cancelled) onDrop(null); return; }
    skipClick.current = true;
    onDrop(cancelled ? null : { x: x + e.clientX - d.x0, y: floorY - h / 2 + e.clientY - d.y0 - d.lift });
  };

  return (
    <button
      type="button"
      data-ui
      data-avoid
      data-testid={t?.id ?? "treat"}
      aria-label={t ? t.aria(petName) : wait > 0 ? `Dolcetto per ${petName}: il prossimo fra ${wait} secondi` : `Dai il dolcetto a ${petName}: la rabbia passa subito`}
      onPointerDown={(e) => {
        e.stopPropagation();
        skipClick.current = false;
        if (wait > 0 || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
        drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, lift: e.pointerType === "touch" ? 26 : 0 };
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* webview vecchi */ }
        onGrab();
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        e.stopPropagation();
        const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
        if (!d.moved && Math.hypot(dx, dy) < 8) return;
        d.moved = true;
        setOff({ x: dx, y: dy - d.lift });
      }}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onClick={(e) => { e.stopPropagation(); if (skipClick.current) { skipClick.current = false; return; } onTap(); }}
      className={`absolute left-0 top-0 block touch-none select-none ${off ? "z-[24] cursor-grabbing" : "z-[13] ease-in motion-safe:transition-transform motion-safe:duration-[260ms]"} ${wait > 0 ? "cursor-default" : off ? "" : "cursor-grab"}`}
      style={{
        width: boxW, height: boxH,
        transform: `translate3d(${(x - boxW / 2 + (off?.x ?? 0)).toFixed(1)}px, ${(floorY - boxH + (off?.y ?? 0)).toFixed(1)}px, 0)`,
      }}
    >
      {!off && wait === 0 && (
        <span aria-hidden="true" className="toy-halo pointer-events-none absolute left-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,250,235,0.9)_0%,rgba(255,250,235,0)_72%)]" style={{ width: w * 1.5, height: w * 0.5, marginLeft: -w * 0.75, bottom: -w * 0.14 }} />
      )}
      {!off && <span aria-hidden="true" className="pointer-events-none absolute left-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(74,38,28,0.42)_0%,rgba(74,38,28,0)_72%)]" style={{ width: w * 1.05, height: w * 0.2, marginLeft: -w * 0.525, bottom: -w * 0.07 }} />}
      <img
        src={t?.img ?? TREAT_IMG[character][0]} alt="" draggable={false}
        className="pointer-events-none absolute bottom-0 left-1/2 max-w-none"
        style={{ width: w, height: h, marginLeft: -w / 2, transform: off ? "scale(1.14)" : undefined, opacity: wait > 0 ? 0.45 : 1 }}
      />
      {!off && !coming && (
        <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/92 px-2 py-0.5 font-display text-[10.5px] font-extrabold leading-tight text-[#6b3552] shadow-sm" style={{ bottom: h + 5 }}>
          {t ? t.tag : wait > 0 ? `fra ${wait} s` : "Dolcetto"}
        </span>
      )}
    </button>
  );
}
