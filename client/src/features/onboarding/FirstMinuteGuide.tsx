export type FirstMinuteStep = "cuddle" | "game" | "done";

export function FirstMinuteGuide({
  open, step, stars, petName, onCuddle, onPlay, onSkip, onClose, onRepeat,
}: {
  open: boolean;
  step: FirstMinuteStep;
  stars: number;
  petName: string;
  onCuddle: () => void;
  onPlay: () => void;
  onSkip: () => void;
  onClose: () => void;
  onRepeat: () => void;
}) {
  if (!open) return null;
  return (
    <div data-ui data-testid="first-minute-guide" role="dialog" aria-modal="true" aria-label="Il primo minuto con il peluche"
      className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#4c2340]/45 px-3 py-4 backdrop-blur-[2px] touch-pan-y">
      <section className="bubble-pop my-auto w-full max-w-[360px] rounded-[1.8rem] bg-white p-5 text-center shadow-2xl ring-1 ring-pink-100">
        {step === "cuddle" && <>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-pink-700">Benvenuto/a</p>
          <h2 className="mt-1 font-display text-[23px] font-extrabold leading-tight text-[#33202e]">Il primo minuto con {petName}</h2>
          <p className="mt-2 text-[14px] font-medium leading-snug text-[#6d4a5e]">Una carezza, poi una partita a Pallina. Due piccoli passi, senza chat e senza fretta.</p>
          <ol className="mt-3 space-y-1.5 text-left text-[13px] font-semibold leading-snug text-[#5c3650]">
            <li>1 · Tocca «Fai una carezza».</li>
            <li>2 · Apri Pallina e prova il gioco.</li>
            <li>3 · Ricevi le stelle della prova.</li>
          </ol>
          <button type="button" data-testid="first-minute-cuddle" onClick={onCuddle} className="mt-4 min-h-12 w-full rounded-full bg-pink-600 px-4 font-display text-[15px] font-extrabold text-white shadow active:scale-95">Fai una carezza</button>
          <button type="button" data-testid="first-minute-skip" onClick={onSkip} className="mt-2 min-h-11 w-full rounded-full bg-black/5 px-4 font-display text-[13px] font-bold text-[#5c3650] active:scale-95">Salta la guida</button>
        </>}
        {step === "game" && <>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-pink-700">Passo 2 di 3</p>
          <h2 className="mt-1 font-display text-[23px] font-extrabold leading-tight text-[#33202e]">Ora giochiamo a Pallina</h2>
          <p className="mt-2 text-[14px] font-medium leading-snug text-[#6d4a5e]">Trascina la pallina e lasciala andare. Quando te la riporta, toccala. Puoi uscire in qualsiasi momento.</p>
          <button type="button" data-testid="first-minute-play" onClick={onPlay} className="mt-4 min-h-12 w-full rounded-full bg-emerald-600 px-4 font-display text-[15px] font-extrabold text-white shadow active:scale-95">Apri Pallina</button>
          <button type="button" data-testid="first-minute-skip-game" onClick={onSkip} className="mt-2 min-h-11 w-full rounded-full bg-black/5 px-4 font-display text-[13px] font-bold text-[#5c3650] active:scale-95">Salta la partita</button>
        </>}
        {step === "done" && <>
          <div aria-hidden="true" className="text-[30px]">♥ ★</div>
          <h2 className="mt-1 font-display text-[23px] font-extrabold leading-tight text-[#33202e]">Prova completata!</h2>
          <p className="mt-2 text-[14px] font-medium leading-snug text-[#6d4a5e]">{petName} ha gradito giocare con te. Hai ottenuto <strong>{stars} {stars === 1 ? "stella" : "stelle"}</strong>: la ricompensa resta nei record di questo livello.</p>
          <button type="button" data-testid="first-minute-close" onClick={onClose} className="mt-4 min-h-12 w-full rounded-full bg-[var(--shell)] px-4 font-display text-[15px] font-extrabold text-white shadow active:scale-95">Chiudi</button>
          <button type="button" data-testid="first-minute-repeat" onClick={onRepeat} className="mt-2 min-h-11 w-full rounded-full bg-black/5 px-4 font-display text-[13px] font-bold text-[#5c3650] active:scale-95">Ripeti la prova</button>
        </>}
      </section>
    </div>
  );
}
