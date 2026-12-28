import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { NeedsBars, type NeedsBarsProps } from "./NeedsBars";
import { CARE_PRIZE } from "../../../shared/homeWorld";
import { COAT_WISH_THRESHOLD } from "../../../shared/animalMind";

export interface PetHudProps extends NeedsBarsProps {
  petName: string;
  /** come sta, detto una volta sola */
  mood: string;
  moodColor: string;
  /** salute: com'è adesso, e che cosa serve (pastiglia o punti da recuperare); `stern` = castigo in corso */
  health?: { state: string; note: string | null; stern: boolean; /** spaventi non ancora passati: quanti, a quanti si ammala, e che cosa fa il cerotto */ scares: { n: number; of: number; hint: string } | null; /** a che cosa serve la visita, o quando torna */ visit: string | null; /** porta lo stetoscopio; null se adesso non si può */ onVisit: (() => void) | null };
  /** arrabbiato perché trascurato: al posto dell'umore si legge che cosa gli serve */
  needsCare: boolean;
  masc: boolean;
  /** null finché non è arrivato lo stato */
  growth: { /** punti di Legame: aprono i premi */ points: number; day: number; stage: string; done: number; goal: number; /** i punti delle cure di oggi sono già arrivati */ paid: boolean; temper: string; prize: ReactNode } | null;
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

/** Il gettone dei punti di Legame: una zampa. */
const PointCoin = () => (
  <svg viewBox="0 0 24 24" className="h-[15px] w-[15px] shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="10.6" fill="#ec4899" stroke="#be185d" strokeWidth="1.6" />
    <path d="M12 11.6c-2.4 0-4.4 2-4.4 3.8 0 1.4 1.1 1.9 2.2 1.9.8 0 1.4-.4 2.2-.4s1.4.4 2.2.4c1.1 0 2.2-.5 2.2-1.9 0-1.8-2-3.8-4.4-3.8Z" fill="#fff" />
    <g fill="#fff"><ellipse cx="7" cy="10.6" rx="1.35" ry="1.75" /><ellipse cx="10.2" cy="7.6" rx="1.4" ry="1.85" /><ellipse cx="13.8" cy="7.6" rx="1.4" ry="1.85" /><ellipse cx="17" cy="10.6" rx="1.35" ry="1.75" /></g>
  </svg>
);

/** La scheda in alto: nome, umore e sei barre. Un tocco apre il resto: giorni insieme, salute, punti, cure di oggi e il tuo nome. */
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
      <div ref={cardRef} data-avoid data-testid="pet-hud" className="pet-hud relative rounded-2xl bg-white/93 px-2.5 py-1.5 text-[#33202e] shadow-sm ring-1 ring-pink-200/60 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 truncate font-display text-[18px] font-extrabold leading-[1.15]">{petName}</h1>
          <p data-testid="pet-mood" className={`flex min-w-0 flex-1 items-center gap-1 text-[12px] font-bold leading-tight ${needsCare ? "text-red-800" : "text-[#6b3552]"}`}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: needsCare ? "#e11d48" : moodColor }} aria-hidden="true" />
            <span className="truncate">{needsCare ? "Vuole cure" : mood}</span>
          </p>
          {growth && !playing && (
            <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-extrabold text-[#6b3552]" aria-hidden="true">
              <PointCoin />{growth.points}
              <svg viewBox="0 0 12 12" className={`h-3 w-3 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}><path d="M2 4.2 6 8l4-3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          )}
        </div>
        {!slim && <div className="mt-1"><NeedsBars {...bars} /></div>}
        {health?.note && !playing && <p data-testid="health-note" className={`mt-1 rounded-lg px-2 py-1 text-[12px] font-extrabold leading-snug ${health.stern ? "bg-[#fde4e8] text-[#9f1239]" : "bg-[#e3f6f8] text-[#0b5563]"}`}>{health.note}</p>}
        {health?.scares && !playing && (
          <p data-testid="scares" className="mt-1 flex flex-wrap items-center gap-x-1.5 rounded-lg bg-[#fff1dc] px-2 py-1 text-[12px] font-extrabold leading-snug text-[#7c3a06]">
            <span className="flex items-center gap-1" role="img" aria-label={`Spaventi: ${health.scares.n} su ${health.scares.of}. Al ${health.scares.of === 3 ? "terzo" : "limite"} si ammala`}>
              <span aria-hidden="true">Spaventi</span>
              {Array.from({ length: health.scares.of }, (_, i) => <span key={i} aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ring-1 ${i < health.scares!.n ? "bg-[#e11d48] ring-[#9f1239]" : "bg-white ring-[#d9a878]"}`} />)}
            </span>
            <span>{health.scares.hint}</span>
          </p>
        )}
        {growth && !playing && (
          <button
            type="button" data-testid="pet-hud-toggle" aria-expanded={open} aria-controls="pet-hud-details" onClick={() => setOpen(!open)}
            aria-label={`${open ? "Chiudi" : "Apri"} i dettagli di ${petName}. ${growth.points} ${growth.points === 1 ? "punto" : "punti"} di Legame`}
            className="pointer-events-auto absolute inset-0 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#db2777]"
          />
        )}
      </div>
      {/* sempre presente: così chi usa un lettore di schermo sente il cambiamento */}
      <p role="status" className="pointer-events-none absolute left-2 top-full mt-1">
        {gain && !open && <span key={gain.id} data-testid="stat-gain" className="bubble-pop block whitespace-nowrap rounded-full bg-white/95 px-3 py-1 font-display text-[13px] font-extrabold text-[#0c6b4e] shadow-sm ring-1 ring-emerald-200">{gain.text}</span>}
      </p>
      {open && growth && (
        <div id="pet-hud-details" data-avoid data-testid="pet-hud-details" className="bubble-pop pointer-events-auto absolute inset-x-0 top-full mt-1.5 max-h-[calc(100dvh-8.5rem)] touch-pan-y overflow-y-auto overscroll-contain [@media(max-height:480px)]:right-auto [@media(max-height:480px)]:w-[min(600px,72vw)] [@media(max-height:480px)]:columns-2 [@media(max-height:480px)]:gap-5 rounded-2xl bg-white/97 px-3 py-2.5 text-[13px] font-semibold leading-snug text-[#4b2a3d] shadow-md ring-1 ring-pink-200/70">
          <p><b className="font-extrabold">Giorno {growth.day}</b> insieme · {stageFor(growth.stage, masc)}</p>
          <p className="mt-1">Carattere: <b data-testid="pet-temper" className="font-extrabold">{growth.temper}</b></p>
          {health && (
            <div className="mt-1 flex items-center justify-between gap-2">
              <p data-testid="health-state">Salute: {health.state}</p>
              {health.onVisit && <button type="button" data-testid="visit" onClick={() => { setOpen(false); health.onVisit?.(); }} aria-label={`Visita ${petName}: porta lo stetoscopio. ${health.visit ?? ""}`} className="min-h-11 shrink-0 rounded-full bg-[#e3f6f8] px-4 font-display text-[13px] font-extrabold text-[#0b5563] ring-1 ring-[#a9dbe2] transition active:scale-95">Visita</button>}
            </div>
          )}
          {health?.visit && <p data-testid="visit-hint" className="mt-0.5 text-[12px] leading-snug text-[#0b5563]">{health.visit}</p>}
          {health && <details className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-[12px] leading-snug text-[#573a50]">
            <summary className="cursor-pointer font-extrabold">Come funzionano salute e cure</summary>
            <p className="mt-1">Nel gioco, tre spaventi fanno ammalare il peluche. Con calma, uno passa ogni 5 minuti.</p>
            <p className="mt-1"><b>Cerotto:</b> quando compare sul tappeto, toccalo o trascinalo sul peluche: toglie uno spavento.</p>
            <p className="mt-1"><b>Visita:</b> quando disponibile, premi Visita e poi usa lo stetoscopio sul tappeto: protegge dal prossimo spavento.</p>
            <p className="mt-1"><b>Pastiglia:</b> appare quando sta male e lo guarisce gratuitamente. Non impone un riposo obbligatorio.</p>
          </details>}
          {health?.scares && <p className="mt-0.5 text-[12px] leading-snug text-[#6b3552]">Un volo o una rabbia piena sono uno spavento: al terzo si ammala. Il cerotto ne toglie uno subito, e uno passa ogni 5 minuti di calma.</p>}
          <p data-testid="bond-points" className="mt-1 flex items-center gap-1.5"><PointCoin /><span><b className="font-extrabold">{growth.points} {growth.points === 1 ? "punto" : "punti"}</b> di Legame</span></p>
          <div className="mt-0.5">{growth.prize}</div>
          <p className="mt-1.5 flex break-inside-avoid items-center gap-2">
            Cure di oggi
            <span className="flex items-center gap-1" role="img" aria-label={`${growth.done} su ${growth.goal}`}>
              {Array.from({ length: growth.goal }, (_, i) => <span key={i} className={`h-3 w-3 rounded-full ring-1 ${i < growth.done ? "bg-[#ec4899] ring-[#be2f74]" : "bg-[#fbeaf1] ring-[#e5bccd]"}`} />)}
            </span>
          </p>
          <p data-testid="care-prize" className="mt-0.5 break-inside-avoid text-[12px] leading-snug text-[#6b3552]">{growth.paid ? `Fatte tutte: hai preso ${CARE_PRIZE} punti. Domani si ricomincia.` : `Pappa, coccole, gioco o Spazzolatura: alla terza ricevi ${CARE_PRIZE} punti.`}</p>
          <p className="mt-0.5 break-inside-avoid text-[12px] leading-snug text-[#6b3552]">Pelo: {bars.coat < COAT_WISH_THRESHOLD ? "ha bisogno di una Spazzolatura, fatta da te con delicatezza." : "è in ordine. La toelettatura autonoma non sostituisce la tua cura."}</p>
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
