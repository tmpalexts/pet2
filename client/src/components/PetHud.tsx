import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { NeedsBars, type NeedsBarsProps } from "./NeedsBars";
import { StarIcon } from "../features/play/SessionHud";

export interface PetHudProps extends NeedsBarsProps {
  petName: string;
  /** come sta, detto una volta sola */
  mood: string;
  moodColor: string;
  /** salute: com'è adesso, e che cosa serve (pastiglia o punti da recuperare); `stern` = castigo in corso */
  health?: { state: string; note: string | null; stern: boolean; /** porta lo stetoscopio; null se adesso non si può */ onVisit: (() => void) | null };
  /** arrabbiato perché trascurato: al posto dell'umore si legge che cosa gli serve */
  needsCare: boolean;
  masc: boolean;
  /** null finché non è arrivato lo stato */
  growth: { day: number; stage: string; stars: number; done: number; goal: number; temper: string; prize: ReactNode } | null;
  ownerName: string | null;
  onRename: () => void;
  /** gioco in corso con poco spazio in altezza: restano solo nome e umore */
  slim: boolean;
  /** durante un gioco i dettagli restano chiusi */
  playing: boolean;
  cardRef: RefObject<HTMLDivElement | null>;
  /** che cosa è appena cambiato: «Cuore +6» */
  gain: { text: string; id: number } | null;
}

const stageFor = (stage: string, masc: boolean) => (masc ? stage : stage.replace(/o$/, "a"));

/** La scheda in alto: nome, umore e quattro barre. Un tocco apre il resto: giorni insieme, stelline, cure di oggi e il tuo nome. */
export function PetHud({ health, petName, mood, moodColor, needsCare, masc, growth, ownerName, onRename, slim, playing, cardRef, gain, ...bars }: PetHudProps) {
  const [wanted, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const open = wanted && !playing && growth !== null;
  useEffect(() => { if (playing) setOpen(false); }, [playing]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", away, true); window.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={boxRef} className={`relative min-w-0 ${slim ? "max-w-[190px]" : "w-[304px]"}`}>
      <div ref={cardRef} data-avoid data-testid="pet-hud" className="relative rounded-2xl bg-white/93 px-2.5 py-1.5 text-[#33202e] shadow-sm ring-1 ring-pink-200/60 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 truncate font-display text-[18px] font-extrabold leading-[1.15]">{petName}</h1>
          <p data-testid="pet-mood" className={`flex min-w-0 flex-1 items-center gap-1 text-[12px] font-bold leading-tight ${needsCare ? "text-red-800" : "text-[#6b3552]"}`}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: needsCare ? "#e11d48" : moodColor }} aria-hidden="true" />
            <span className="truncate">{needsCare ? "Vuole cure" : mood}</span>
          </p>
          {growth && !playing && (
            <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-extrabold text-[#6b3552]" aria-hidden="true">
              <StarIcon on={growth.stars > 0} size={15} />{growth.stars}
              <svg viewBox="0 0 12 12" className={`h-3 w-3 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}><path d="M2 4.2 6 8l4-3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          )}
        </div>
        {!slim && <div className="mt-1"><NeedsBars {...bars} /></div>}
        {health?.note && !playing && <p data-testid="health-note" className={`mt-1 rounded-lg px-2 py-1 text-[12px] font-extrabold leading-snug ${health.stern ? "bg-[#fde4e8] text-[#9f1239]" : "bg-[#e3f6f8] text-[#0b5563]"}`}>{health.note}</p>}
        {growth && !playing && (
          <button
            type="button" data-testid="pet-hud-toggle" aria-expanded={open} aria-controls="pet-hud-details" onClick={() => setOpen(!open)}
            aria-label={`${open ? "Chiudi" : "Apri"} i dettagli di ${petName}: giorni insieme, stelline, cure di oggi e il tuo nome`}
            className="pointer-events-auto absolute inset-0 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#db2777]"
          />
        )}
      </div>
      {/* sempre presente: così chi usa un lettore di schermo sente il cambiamento */}
      <p role="status" className="pointer-events-none absolute left-2 top-full mt-1">
        {gain && !open && <span key={gain.id} data-testid="stat-gain" className="bubble-pop block whitespace-nowrap rounded-full bg-white/95 px-3 py-1 font-display text-[13px] font-extrabold text-[#0c6b4e] shadow-sm ring-1 ring-emerald-200">{gain.text}</span>}
      </p>
      {open && growth && (
        <div id="pet-hud-details" data-avoid data-testid="pet-hud-details" className="bubble-pop pointer-events-auto absolute inset-x-0 top-full mt-1.5 rounded-2xl bg-white/97 px-3 py-2.5 text-[13px] font-semibold leading-snug text-[#4b2a3d] shadow-md ring-1 ring-pink-200/70">
          <p><b className="font-extrabold">Giorno {growth.day}</b> insieme · {stageFor(growth.stage, masc)}</p>
          <p className="mt-1">Carattere: <b data-testid="pet-temper" className="font-extrabold">{growth.temper}</b></p>
          {health && (
            <div className="mt-1 flex items-center justify-between gap-2">
              <p data-testid="health-state">Salute: {health.state}</p>
              {health.onVisit && <button type="button" data-testid="visit" onClick={() => { setOpen(false); health.onVisit?.(); }} aria-label={`Visita ${petName}: porta lo stetoscopio e ascolta il cuore`} className="min-h-11 shrink-0 rounded-full bg-[#e3f6f8] px-4 font-display text-[13px] font-extrabold text-[#0b5563] ring-1 ring-[#a9dbe2] transition active:scale-95">Visita</button>}
            </div>
          )}
          <div className="mt-1.5">{growth.prize}</div>
          <p className="mt-1.5 flex items-center gap-2">
            Cure di oggi
            <span className="flex items-center gap-1" role="img" aria-label={`${growth.done} su ${growth.goal}`}>
              {Array.from({ length: growth.goal }, (_, i) => <span key={i} className={`h-3 w-3 rounded-full ring-1 ${i < growth.done ? "bg-[#ec4899] ring-[#be2f74]" : "bg-[#fbeaf1] ring-[#e5bccd]"}`} />)}
            </span>
          </p>
          <p className="mt-1.5 flex items-start gap-1.5"><StarIcon on={growth.stars > 0} size={17} /><span>{growth.stars > 0 && `${growth.stars} ${growth.stars === 1 ? "stellina" : "stelline"}. `}{growth.done >= growth.goal ? "Quella di oggi arriva domani!" : `Ogni giornata con ${growth.goal} cure vale una stellina.`}</span></p>
          {ownerName && (
            <button type="button" onClick={() => { setOpen(false); onRename(); }} aria-label={`${petName} ti chiama ${ownerName}. Tocca per cambiare nome`} className="mt-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-[#fff1f6] px-3 text-left text-[#5a2b47] ring-1 ring-pink-200 transition active:scale-[0.98]">
              <span className="min-w-0 truncate">Ti chiama <b className="font-extrabold">{ownerName}</b></span><span className="shrink-0 text-[12px] font-bold text-[#a3195b]">Cambia</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
