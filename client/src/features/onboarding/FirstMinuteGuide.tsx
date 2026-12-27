import { firstMinuteResult } from "./firstMinuteResult";

export type FirstMinuteStep = "cuddle" | "game" | "done";

/** Guida leggera: non oscura la scena né intercetta i tocchi fuori dal pannello. */
export function FirstMinuteGuide({ open, step, stars, interrupted, recorded, petName, onCuddle, onPlay, onSkip, onClose, onRepeat }: {
  open: boolean; step: FirstMinuteStep; stars: number; interrupted: boolean; recorded: boolean; petName: string; petThumb: string;
  onCuddle: () => void; onPlay: () => void; onSkip: () => void; onClose: () => void; onRepeat: () => void;
}) {
  if (!open) return null;
  const result = firstMinuteResult(stars, interrupted, recorded, petName);
  return <div className="pointer-events-none absolute inset-0 z-50" data-testid="first-minute-guide">
    <section data-ui role="region" aria-label="Il primo minuto con il peluche" className="pointer-events-auto absolute right-2 top-[max(7.5rem,env(safe-area-inset-top))] w-[min(220px,65vw)] rounded-2xl bg-white/95 p-3 text-left shadow-lg ring-1 ring-pink-200">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-pink-700">{step === "done" ? "Il vostro primo incontro" : `Primo incontro · ${step === "cuddle" ? "1" : "2"}/2`}</p>
      {step === "cuddle" && <>
        <h2 className="mt-1 text-sm font-extrabold text-[#33202e]">Ciao, {petName}!</h2>
        <p className="mt-1 text-xs leading-snug text-[#6d4a5e]">Facciamo una carezza: guarda come reagisce nella stanza.</p>
        <button type="button" data-testid="first-minute-cuddle" onClick={onCuddle} className="mt-2 min-h-11 w-full rounded-full bg-pink-600 px-3 text-xs font-extrabold text-white">Fai una carezza</button>
        <button type="button" data-testid="first-minute-skip" onClick={onSkip} className="min-h-10 w-full text-xs font-bold text-[#6d4a5e] underline">Salta la guida</button>
      </>}
      {step === "game" && <>
        <h2 className="mt-1 text-sm font-extrabold text-[#33202e]">Ora osserva {petName}</h2>
        <p className="mt-1 text-xs leading-snug text-[#6d4a5e]">Quando vuoi, provate Pallina: trascinala e lasciala andare.</p>
        <button type="button" data-testid="first-minute-play" onClick={onPlay} className="mt-2 min-h-11 w-full rounded-full bg-emerald-700 px-3 text-xs font-extrabold text-white">Apri Pallina</button>
        <button type="button" data-testid="first-minute-skip-game" onClick={onSkip} className="min-h-10 w-full text-xs font-bold text-[#6d4a5e] underline">Per ora basta</button>
      </>}
      {step === "done" && <>
        <h2 className="mt-1 text-sm font-extrabold text-[#33202e]">{result.title}</h2>
        <p className="mt-1 text-xs leading-snug text-[#6d4a5e]">{result.text}</p>
        <button type="button" data-testid="first-minute-close" onClick={onClose} className="mt-2 min-h-11 w-full rounded-full bg-[var(--shell)] px-3 text-xs font-extrabold text-white">Chiudi</button>
        <button type="button" data-testid="first-minute-repeat" onClick={onRepeat} className="min-h-10 w-full text-xs font-bold text-[#6d4a5e] underline">Ripeti la prova</button>
      </>}
    </section>
  </div>;
}
