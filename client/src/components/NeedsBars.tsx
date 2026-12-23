import type { ReactNode } from "react";

/**
 * Le 3 barre dei bisogni e quella della rabbia, pensate per essere capite da un bambino di 5 anni:
 * icona SVG chiara per la specie + barra morbida + parolina semplice, zero numeri "%".
 * Accessibili con role="meter", aria-valuenow/min/max e aria-label parlante in italiano.
 */
export interface NeedsBarsProps {
  satiety: number;
  happiness: number;
  energy: number;
  /** 0 = calmo; sale di dieci punti al secondo finché lo tieni su e scende di dieci al secondo quando è a terra */
  anger: number;
  sleeping: boolean;
  moodLabel: string;
  character: "nina" | "buddy" | "cookie";
}

const clampPct = (v: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 0)));

function FoodIcon({ character }: { character: NeedsBarsProps["character"] }) {
  if (character === "buddy") {
    // Osso / crocchetta nel piattino
    return (
      <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
        <path d="M3 17h22c-.6 4-4 7-11 7S3.6 21 3 17Z" fill="#f59e0b" />
        <path d="M2.5 16.5h23" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M10 10.5c-1.6-.8-1-3.2.8-2.7 1-.8 2.5.4 1.7 1.7l4 1c.8-1.2 2.8-.3 2.2 1.2 1.2.9.3 2.8-1.2 2.2l-5.5-1.4c-1.4.3-2.7-1.3-2-2Z" fill="#92400e" />
      </svg>
    );
  }
  if (character === "cookie") {
    return (
      <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
        <path d="M3 17h22c-.6 4-4 7-11 7S3.6 21 3 17Z" fill="#f59e0b" />
        <path d="M14 12c-2.6-1-5 .2-6.2 2.5L14 13l5.8 1.5c-1-2.3-3.4-3.4-5.8-2.5Z" fill="#fb923c" />
        <path d="M13.5 9.5c-2-1.4-3.6-.7-4.2-.2 1.2.6 2.6.8 4.2.2ZM14.8 9.5c1.8-1.8 3.8-1.2 4.5-.8-1.1.9-2.7 1.2-4.5.8Z" fill="#22c55e" />
        <path d="M2.5 16.5h23" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  // Nina: ciotolina col pesciolino
  return (
    <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
      <path d="M3 17h22c-.6 4-4 7-11 7S3.6 21 3 17Z" fill="#f59e0b" />
      <path d="M6 13.5c2.2-2.4 5.2-3.4 8.4-3.4 2.2 0 3.9.8 5 2.6L23 10v6.5l-3.6-2.7c-1.1 1.8-2.8 2.7-5 2.7-3.2 0-6.2-1-8.4-3Z" fill="#fffbeb" stroke="#b45309" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="9.2" cy="12.6" r="0.8" fill="#b45309" />
      <path d="M2.5 16.5h23" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function BarMeter({
  label,
  shortLabel,
  value,
  color,
  trackColor,
  icon,
  extraHint,
  steady = false,
}: {
  label: string;
  shortLabel: string;
  value: number;
  color: string;
  trackColor: string;
  icon: ReactNode;
  extraHint?: string;
  /** scorre a velocità costante (la rabbia), invece di assestarsi con dolcezza */
  steady?: boolean;
}) {
  const v = clampPct(value);
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5">
      <div className="flex items-center justify-center" aria-hidden="true">{icon}</div>
      <div
        role="meter"
        aria-label={`${label}: ${v} su 100`}
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        title={extraHint ? `${extraHint} (${v} su 100)` : `${label}: ${v} su 100`}
        className="h-[7px] w-full overflow-hidden rounded-full ring-1 ring-inset ring-black/5"
        style={{ backgroundColor: trackColor }}
      >
        <div
          className={`h-full rounded-full motion-safe:transition-[width] ${steady ? "motion-safe:duration-[420ms] motion-safe:ease-linear" : "motion-safe:duration-500"}`}
          style={{ width: `${v}%`, backgroundColor: color }}
        />
      </div>
      <span className="font-display text-[10.5px] font-extrabold leading-tight text-[#6b3552]">{shortLabel}</span>
    </div>
  );
}

export function NeedsBars({ satiety, happiness, energy, anger, sleeping, moodLabel, character }: NeedsBarsProps) {
  const e = clampPct(energy);
  const a = clampPct(anger);
  return (
    <div
      data-testid="needs-bars"
      className="pointer-events-none flex w-[304px] max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-[1.1rem] bg-white/93 px-2.5 py-1.5 shadow-sm ring-1 ring-pink-200/65 backdrop-blur-sm"
    >
      <div className="grid flex-1 grid-cols-4 gap-2.5">
        <BarMeter
          label="Sazietà (pappa)"
          shortLabel="Pappa"
          value={satiety}
          color="#f59e0b"
          trackColor="#fef3c7"
          icon={<FoodIcon character={character} />}
        />
        <BarMeter
          label="Felicità (amore e gioia)"
          shortLabel="Cuore"
          value={happiness}
          color="#ec4899"
          trackColor="#fce7f3"
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 7 5.5 5 8 5c1.7 0 3.2.9 4 2.2C12.8 5.9 14.3 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.7-3.5 6.9-8.5 10.9Z" fill="#f472b6" stroke="#db2777" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          }
        />
        <BarMeter
          label={sleeping ? "Energia in ricarica durante la nanna" : "Energia"}
          shortLabel={sleeping ? "Riposo" : "Energia"}
          value={e}
          color="#10b981"
          trackColor="#d1fae5"
          extraHint={sleeping ? "La nanna la ricarica in fretta" : undefined}
          icon={
            sleeping ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z" fill="#a7f3d0" stroke="#059669" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M13.5 2.5 5 13.5h6L10 21.5l8.5-11H12l1.5-8Z" fill="#34d399" stroke="#059669" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            )
          }
        />
        <BarMeter
          label="Rabbia"
          shortLabel="Rabbia"
          value={a}
          color="#e11d48"
          trackColor="#ffe4e6"
          steady
          extraHint={a > 0 ? "Gli passa da sola; una carezza aiuta e il dolcetto la toglie subito" : "Si arrabbia se lo sollevi"}
          icon={
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M12 2.8c.6 3-3.9 4.9-5.4 8.3C4.7 15.6 7.4 21 12.1 21c4.6 0 7.3-3.8 6.6-8-.4-2.4-1.8-3.8-2.4-5.6-.9.9-1.3 1.9-1.4 3C13.9 8.3 14.3 5 12 2.8Z" fill={a > 0 ? "#fb7185" : "#fff1f2"} stroke={a > 0 ? "#e11d48" : "#d9a3b0"} strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          }
        />
      </div>
      <span className="sr-only">{moodLabel}</span>
    </div>
  );
}
