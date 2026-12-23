import type { CSSProperties, RefObject } from "react";
import { wishPhrase, wishAriaLabel, type WishKind, type WishCharacter } from "./wishLogic";

export type { WishKind };

export function WishIconArt({ kind, character, size = 48 }: { kind: WishKind; character: WishCharacter; size?: number }) {
  if (kind === "play") {
    if (character === "buddy") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
          <defs>
            <radialGradient id="wb-ball" cx="0.35" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#f7fee7" /><stop offset="0.45" stopColor="#bef264" /><stop offset="1" stopColor="#65a30d" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="23" fill="url(#wb-ball)" stroke="#4d7c0f" strokeWidth="2" />
          <path d="M17 17 C29 27 29 37 17 47 M47 17 C35 27 35 37 47 47" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="24" cy="21" rx="6" ry="3.4" transform="rotate(-30 24 21)" fill="#ffffff" opacity="0.6" />
        </svg>
      );
    }
    if (character === "cookie") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
          <g transform="rotate(-22 32 40)">
            <path d="M32 21 C22 18 15 11 17 5 C24 5 29 12 32 21 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.8" />
            <path d="M33 21 C30 10 34 3 38 3 C43 9 39 17 33 21 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.8" />
            <path d="M34 21 C41 13 49 12 51 16 C48 21 40 23 34 21 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.8" />
            <path d="M32 19 C22 19 20 26 23 36 C26 46 30 54 32 57 C34 54 39 46 41 36 C44 26 42 19 32 19 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="2" strokeLinejoin="round" />
            <path d="M27 30 Q32 32 37 30 M27 39 Q32 41 37 39" stroke="#fed7aa" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      );
    }
    // Nina: gomitolo rosa con filo srotolato
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <defs>
          <radialGradient id="wb-yarn" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#fce7f3" /><stop offset="0.5" stopColor="#f472b6" /><stop offset="1" stopColor="#be185d" />
          </radialGradient>
          <clipPath id="wb-yc"><circle cx="31" cy="30" r="21" /></clipPath>
        </defs>
        <circle cx="31" cy="30" r="21" fill="url(#wb-yarn)" stroke="#9d174d" strokeOpacity="0.45" strokeWidth="1.6" />
        <g clipPath="url(#wb-yc)" stroke="#fbcfe8" strokeWidth="2.6" fill="none" strokeLinecap="round">
          <path d="M8 22 Q31 32 54 20" /><path d="M7 32 Q31 42 55 29" /><path d="M10 41 Q31 50 52 39" />
          <path d="M24 8 Q32 30 22 52" /><path d="M38 9 Q44 30 36 52" /><path d="M15 46 C24 28 40 20 49 19" />
        </g>
        <path d="M43 49 C50 56 59 50 59 55 C59 59 48 59 50 54" stroke="#ec4899" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "food") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        {/* Ciotola ambra calda con cibo della specie che sporge sopra l'orlo */}
        {character === "nina" ? (
          <g>
            <path d="M15 27 C22 19 35 18 42 25 L51 19 L50 32 L42 27 C34 32 22 32 15 27 Z" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="21" cy="25" r="1.8" fill="#92400e" />
          </g>
        ) : character === "buddy" ? (
          <path d="M22 21 a5 5 0 0 1 6-6 a5 5 0 0 1 7 3 l4 1 a5 5 0 0 1 4 6 a5 5 0 0 1-6 5 l-2-1 a5 5 0 0 1-8-1 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
        ) : (
          <g transform="rotate(18 32 25)">
            <path d="M24 22 C20 18 17 13 20 10 C23 10 26 15 27 20 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.5" />
            <path d="M26 21 C30 16 31 9 35 9 C38 13 34 19 29 22 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.5" />
            <path d="M21 22 C19 29 24 34 28 36 C32 33 36 28 33 22 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="1.6" />
          </g>
        )}
        <path d="M9 33 h46 c-1 12-9 20-23 20 S10 45 9 33 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="2" strokeLinejoin="round" />
        <path d="M8 33 h48" stroke="#fef3c7" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M24 47 q8 3 16 0" stroke="#fde68a" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "cuddle") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <defs>
          <radialGradient id="wb-heart" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fda4af" /><stop offset="0.55" stopColor="#f43f5e" /><stop offset="1" stopColor="#be123c" />
          </radialGradient>
        </defs>
        <path d="M32 53 C15 41 7 31 7 21 C7 13 13 8 21 8 C26 8 30 11 32 15 C34 11 38 8 43 8 C51 8 57 13 57 21 C57 31 49 41 32 53 Z" fill="url(#wb-heart)" stroke="#9f1239" strokeOpacity="0.4" strokeWidth="1.5" />
        <ellipse cx="20" cy="17" rx="6" ry="3.4" transform="rotate(-28 20 17)" fill="#ffffff" opacity="0.45" />
        <circle cx="51" cy="48" r="2.4" fill="#f472b6" />
        <circle cx="12" cy="46" r="1.9" fill="#fb7185" />
      </svg>
    );
  }

  // rest: luna addormentata morbida con due stelline
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <path d="M40 8 C22 8 11 21 11 35 C11 48 22 58 35 58 C47 58 55 50 56 41 C48 45 39 43 34 36 C27 27 30 15 40 8 Z" fill="#fde68a" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 30 q3 3 6 0" stroke="#92400e" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="18" cy="36" r="2.8" fill="#fda4af" opacity="0.75" />
      <path d="M45 12 l1.6 4.4 L51 18 l-4.4 1.6 L45 24 l-1.6-4.4 L39 18 l4.4-1.6 Z" fill="#fbbf24" />
      <circle cx="53" cy="29" r="2.4" fill="#fbbf24" />
    </svg>
  );
}

export interface WishBubbleProps {
  kind: WishKind | null;
  character: WishCharacter;
  petName: string;
  posRef: RefObject<HTMLDivElement | null>;
  onSatisfy: (kind: WishKind) => void;
  style?: CSSProperties;
}

/**
 * Fumetto illustrato dei desideri: coda verso il peluche, icona SVG 48–52 px adatta alla specie,
 * frase 2–5 parole a 16px, classe `bubble-pop` (già spenta da theme.css se prefers-reduced-motion: reduce).
 * Il contenitore esterno ha pointer-events-none: non ruba MAI tocchi/drag sul palco, salvo il <button> stesso.
 */
export function WishBubble({ kind, character, petName, posRef, onSatisfy, style }: WishBubbleProps) {
  return (
    <div
      ref={posRef}
      data-ui="wish-layer"
      className={`pointer-events-none absolute left-0 top-0 z-[21] w-[204px] will-change-transform ${kind ? "" : "invisible"}`}
      style={{ transform: "translate3d(-999px, -999px, 0)", ...style }}
      aria-hidden={kind ? undefined : true}
    >
      {kind && (
        <div key={`${kind}-${character}`} className="bubble-pop relative mx-auto w-fit max-w-[210px]">
          <button
            type="button"
            data-testid="wish-bubble"
            data-wish-kind={kind}
            onPointerDown={(e) => { e.stopPropagation(); }}
            onClick={(e) => { e.stopPropagation(); onSatisfy(kind); }}
            aria-label={wishAriaLabel(kind, character, petName)}
            className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-[1.35rem] bg-[#fffdf9]/96 px-3 py-1.5 text-left shadow-[0_6px_20px_rgba(110,60,80,0.18)] ring-2 ring-[#f3c6d6]/85 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#db2777] motion-safe:hover:-translate-y-0.5 motion-safe:hover:scale-[1.02] motion-reduce:transition-none"
          >
            <WishIconArt kind={kind} character={character} size={50} />
            <span className="max-w-[112px] font-display text-[15.5px] font-extrabold leading-[1.15] text-[#422433]">
              {wishPhrase(kind, character)}
            </span>
          </button>
          {/* Coda morbida del fumetto rivolta verso il pelo della testa */}
          <div aria-hidden="true" className="wish-tail mx-auto -mt-[7px] h-4 w-4 rotate-45 rounded-br-[4px] bg-[#fffdf9] ring-2 ring-[#f3c6d6]/85 [clip-path:polygon(0_0,100%_0,100%_100%)] [transform:rotate(45deg)_scaleX(-1)]" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)", boxShadow: "3px 3px 5px rgba(110,60,80,0.06)" }} />
        </div>
      )}
    </div>
  );
}
