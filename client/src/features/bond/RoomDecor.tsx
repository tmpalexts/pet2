import { useEffect, useState } from "react";
import { computeRoomDecorSpots } from "./decorSpots";
import { groundYFor } from "../../engine/roomLayout";
import { bondGiftName, type BondGiftId } from "../../../../server/src/domain/bond";
import { ToyPropIllustration } from "../../Props";

export type DecorCharacter = "nina" | "buddy" | "cookie";

/** Palette pastello ad acquerello per ogni peluche (coerenti col dipinto). */
function cushionPalette(character: DecorCharacter) {
  if (character === "buddy") return { top: "#d9f0d5", bottom: "#b6dcc0", edge: "#7da88b", accent: "#fffbeb" };
  if (character === "cookie") return { top: "#efe6fb", bottom: "#d6c4ef", edge: "#9b85c9", accent: "#fff7ed" };
  return { top: "#fde2ec", bottom: "#f5bfd3", edge: "#cc89a3", accent: "#fff7ed" };
}

/** Cuscino morbido ovale visto in leggera prospettiva a terra, con un piccolo fiocco sul cuscino (NON sul pelo!). */
export function CushionArt({ character, className }: { character: DecorCharacter; className?: string }) {
  const p = cushionPalette(character);
  return (
    <svg viewBox="0 0 150 74" className={className ?? "h-auto w-full"} aria-hidden="true">
      <defs>
        <radialGradient id={`cu-${character}`} cx="0.45" cy="0.34" r="0.68">
          <stop offset="0" stopColor={p.top} />
          <stop offset="1" stopColor={p.bottom} />
        </radialGradient>
      </defs>
      <ellipse cx="75" cy="58" rx="66" ry="11" fill="#8a5560" opacity="0.14" />
      {/* Forma morbida a quattro angoli piumati */}
      <path
        d="M22 30 C20 14 40 10 75 12 C110 10 130 14 128 30 C137 36 135 51 120 56 C100 64 50 64 30 56 C15 51 13 36 22 30 Z"
        fill={`url(#cu-${character})`}
        stroke={p.edge}
        strokeOpacity="0.35"
        strokeWidth="1.4"
      />
      <path d="M32 32 C45 25 105 25 118 32" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* Cucitura centrale leggera */}
      <path d="M75 15 Q73 38 75 60" stroke={p.edge} strokeOpacity="0.18" strokeWidth="1.4" strokeDasharray="3 4" fill="none" />
      {/* Piccolo fiocco sul cuscino (decorazione morbida) */}
      <g transform="translate(75 29)">
        <path d="M0 0 C-12 -9 -18 -5 -15 3 C-13 8 -6 5 0 0 Z" fill={p.accent} stroke={p.edge} strokeOpacity="0.45" strokeWidth="1.1" />
        <path d="M0 0 C12 -9 18 -5 15 3 C13 8 6 5 0 0 Z" fill={p.accent} stroke={p.edge} strokeOpacity="0.45" strokeWidth="1.1" />
        <circle cx="0" cy="0" r="3.6" fill={p.bottom} stroke={p.edge} strokeOpacity="0.4" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** Angolino riposo sbloccabile al 3° traguardo: cuscino + copertina morbida sul tappeto. */
export function RestNookArt({ character }: { character: DecorCharacter }) {
  const p = cushionPalette(character);
  return (
    <svg viewBox="0 0 210 96" className="h-auto w-full" aria-hidden="true">
      <ellipse cx="105" cy="80" rx="95" ry="12" fill="#8a5560" opacity="0.13" />
      {/* Coperta piegata morbida in primo piano */}
      <path d="M34 56 C52 47 155 47 178 58 C184 67 175 80 158 83 C120 88 64 87 40 80 C25 75 24 62 34 56 Z" fill="#fff1d6" stroke="#d9b98a" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M42 66 C75 73 130 73 170 66" stroke={p.bottom} strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.65" />
      <path d="M50 75 C85 80 125 80 162 75" stroke="#f9a8d4" strokeOpacity="0.5" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* Frangia della coperta */}
      {[38, 48, 58, 148, 158, 168].map((x, i) => (
        <path key={i} d={`M${x} 79 l${i < 3 ? -2 : 2} 6`} stroke="#e5cfa8" strokeWidth="2.4" strokeLinecap="round" />
      ))}
      {/* Cuscino del rito di nanna */}
      <g transform="translate(105 34) scale(0.95) translate(-75 -29)">
        <path d="M22 30 C20 14 40 10 75 12 C110 10 130 14 128 30 C137 36 135 51 120 56 C100 64 50 64 30 56 C15 51 13 36 22 30 Z" fill={p.bottom} stroke={p.edge} strokeOpacity="0.38" strokeWidth="1.5" />
        <path d="M34 31 C52 24 98 24 116 31" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
      {/* Lunita ricamata */}
      <path d="M122 29 A8 8 0 1 0 130 41 A6 6 0 1 1 122 29 Z" fill="#fde68a" opacity="0.95" />
    </svg>
  );
}

/** Icona carina per la scheda di sblocco e per «La vostra storia» nelle Impostazioni. */
export function RoomGiftPreview({ gift, character }: { gift: BondGiftId; character: DecorCharacter }) {
  if (gift === "cushion") return <div className="h-16 w-32"><CushionArt character={character} /></div>;
  if (gift === "rest") return <div className="h-20 w-44"><RestNookArt character={character} /></div>;
  return <div className="h-20 w-20"><ToyPropIllustration character={character} variant="special" /></div>;
}

export interface RoomDecorProps {
  character: DecorCharacter;
  wide: boolean;
  unlockedIds: readonly BondGiftId[];
}

/**
 * Strato decorativo sul tappeto posizionato FRA `<picture>` (sfondo) e `<canvas>` di Nina:
 * così i cuscini sono davvero a pavimento sotto i suoi piedini, mai sopra la sua faccia!
 * pointer-events-none: non ruba mai il tocco al peluche o agli oggetti della stanza.
 */
export function RoomDecor({ character, wide, unlockedIds }: RoomDecorProps) {
  const [size, setSize] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 390,
    h: typeof window !== "undefined" ? window.innerHeight : 844,
  }));

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const hasCushion = unlockedIds.includes("cushion");
  const hasRest = unlockedIds.includes("rest");
  if (!hasCushion && !hasRest) return null;

  const groundY = groundYFor(size.w, size.h, wide);
  const spots = computeRoomDecorSpots(size.w, size.h, wide, groundY);
  const cSpot = spots.find((s) => s.id === "cushion")!;
  const rSpot = spots.find((s) => s.id === "restNook")!;
  const k = size.w / (wide ? 1440 : 390);

  return (
    <div data-testid="room-decor" className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {hasCushion && (
        <div
          data-testid="room-gift-cushion"
          title={bondGiftName("cushion")}
          className="absolute left-0 top-0 w-[132px] -translate-x-1/2 -translate-y-[72%] opacity-95"
          style={{
            transform: `translate3d(${(cSpot.x - 66 * Math.min(1.25, Math.max(0.8, k))).toFixed(1)}px, ${(cSpot.y - 50 * Math.min(1.25, Math.max(0.8, k))).toFixed(1)}px, 0)`,
            width: `${Math.round(132 * Math.min(1.25, Math.max(0.8, k)))}px`,
          }}
        >
          <CushionArt character={character} />
        </div>
      )}
      {hasRest && (
        <div
          data-testid="room-gift-rest"
          title={bondGiftName("rest")}
          className="absolute left-0 top-0"
          style={{
            transform: `translate3d(${(rSpot.x - 96 * Math.min(1.2, Math.max(0.75, k))).toFixed(1)}px, ${(rSpot.y - 62 * Math.min(1.2, Math.max(0.75, k))).toFixed(1)}px, 0)`,
            width: `${Math.round(192 * Math.min(1.2, Math.max(0.75, k)))}px`,
          }}
        >
          <RestNookArt character={character} />
        </div>
      )}
    </div>
  );
}
