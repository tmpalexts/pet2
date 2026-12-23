import type { CSSProperties } from "react";
import { roundToyTitle, type RoundPhase } from "./roundLogic";

export type GameCharacter = "nina" | "buddy" | "cookie";

function MiniToyGlyph({ character, filled }: { character: GameCharacter; filled: boolean }) {
  if (character === "buddy") {
    return (
      <svg width={20} height={20} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <circle cx="16" cy="16" r="12" fill={filled ? "#a3e635" : "#ecfccb"} stroke={filled ? "#4d7c0f" : "#bef264"} strokeWidth="2" />
        <path d="M8 8 C14 13 14 19 8 24 M24 8 C18 13 18 19 24 24" stroke={filled ? "#fefce8" : "#ffffff"} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (character === "cookie") {
    return (
      <svg width={20} height={20} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0" style={{ transform: "rotate(-20deg)" }}>
        <path d="M16 9 C11 8 8 4 10 2 C13 2 15 6 16 9 Z" fill={filled ? "#4ade80" : "#dcfce7"} />
        <path d="M16 9 C15 5 17 1 20 2 C21 5 19 8 16 9 Z" fill={filled ? "#22c55e" : "#bbf7d0"} />
        <path d="M16 8 C10 8 9 12 11 19 C12.5 24 15 28 16 29 C17 28 19.5 24 21 19 C23 12 22 8 16 8 Z" fill={filled ? "#fb923c" : "#ffedd5"} stroke={filled ? "#c2410c" : "#fdba74"} strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={20} height={20} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <circle cx="15" cy="15" r="11" fill={filled ? "#f472b6" : "#fce7f3"} stroke={filled ? "#9d174d" : "#f9a8d4"} strokeWidth="1.8" />
      <path d="M5 12 Q15 17 25 11 M4 17 Q15 23 26 17 M11 5 Q17 15 11 26 M19 5 Q23 15 19 26" stroke={filled ? "#fbcfe8" : "#f9a8d4"} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {filled && <path d="M23 24 C27 28 30 25 29 28" stroke="#ec4899" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

export interface GameGoalHudProps {
  character: GameCharacter;
  petName: string;
  score: number;
  target: number;
  phase: RoundPhase;
  timedOut?: boolean;
  ownerName?: string;
  style?: CSSProperties;
  onAgain: () => void;
}

/**
 * Piccolo cartoncino del round dei 5 punti: solo 5 icone SVG del giocattolo giusto che si riempiono una a una
 * (niente numeri astratti da cruscotto), al traguardo festeggia e offre «Ancora!». Nessuna sconfitta, nessun countdown.
 */
export function GameGoalHud({ character, petName, score, target, phase, timedOut, ownerName, style, onAgain }: GameGoalHudProps) {
  const celebrating = phase === "celebrating";
  const done = phase === "done";
  const title = celebrating
    ? `Bravi! Cinque prese!`
    : timedOut && done
      ? "Quando vuoi, giochiamo ancora!"
      : done
        ? "Che bel gioco insieme!"
        : roundToyTitle(character);

  return (
    <div
      data-ui
      data-avoid
      data-testid="game-goal-hud"
      data-phase={phase}
      className="pointer-events-auto absolute z-[20] flex max-w-[calc(100vw-1rem)] flex-col items-center gap-0.5 rounded-2xl bg-[#fffdf9]/95 px-2.5 py-1.5 shadow-md ring-1 ring-pink-200/80 backdrop-blur-[1px]"
      style={style}
    >
      <div className="flex items-center gap-2">
        <span className="whitespace-nowrap font-display text-[12.5px] font-extrabold leading-tight text-[#43253a]">
          {title}
        </span>
        {(done || celebrating) && (
          <button
            type="button"
            data-testid="round-again-btn"
            onClick={(e) => { e.stopPropagation(); onAgain(); }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={`Gioca un altro giro a ${roundToyTitle(character).replace("!", "").toLowerCase()} con ${petName}`}
            className="whitespace-nowrap rounded-full bg-emerald-500 px-2.5 py-0.5 font-display text-[12px] font-extrabold text-white shadow-sm transition active:scale-95 motion-safe:transition"
          >
            Ancora!
          </button>
        )}
      </div>
      <div
        role="group"
        aria-label={`Punti del gioco: ${score} su ${target}`}
        className="flex items-center justify-center gap-1.5"
      >
        {Array.from({ length: target }, (_, i) => {
          const filled = i < score;
          return (
            <span
              key={`${i}-${filled ? "on" : "off"}`}
              data-testid={`round-dot-${i}`}
              data-filled={filled ? "true" : "false"}
              aria-hidden="true"
              className={filled ? "inline-flex motion-safe:animate-bounce [animation-iteration-count:1] [animation-duration:380ms]" : "inline-flex opacity-85"}
            >
              <MiniToyGlyph character={character} filled={filled} />
            </span>
          );
        })}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {celebrating
          ? `Traguardo raggiunto! Cinque prese con ${petName}!`
          : done
            ? `Round terminato con ${petName}. Puoi continuare a giocare liberamente o premere Ancora.`
            : `${score} su ${target} prese fatte con ${petName}`}
      </span>
      {celebrating && ownerName ? <span className="sr-only">{ownerName}</span> : null}
    </div>
  );
}
