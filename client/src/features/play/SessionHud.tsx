// Cartoncino del gioco in corso (regola, punti, cuori, barra) e cartoncino del risultato con le stelle.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PetId } from "../../../../shared/gameCatalog";
import { GameGuide, type GuideFrames } from "./GameGuide";
import { PLAY_SESSION_MODES, PUNTI_META, VITE_MAX, type SessionOutcome } from "./playSession";
import type { GameId } from "../../../../shared/gameCatalog";

/** le figure che si aprono da sole se ne vanno anche da sole */
const GUIDE_SECONDS = 12;
const modeOf = (id: string) => PLAY_SESSION_MODES.find((m) => m.id === id);

export function StarIcon({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M12 2.6 14.8 8.7 21.4 9.4 16.4 13.8 17.9 20.4 12 17 6.1 20.4 7.6 13.8 2.6 9.4 9.2 8.7Z" fill={on ? "#f9c23c" : "#f6e9e0"} stroke={on ? "#d98a1f" : "#dcc4b6"} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
export function starCountLabel(count: number): string {
  return `${count} ${count === 1 ? "stella" : "stelle"}`;
}
function HeartPip({ on }: { on: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M12 20.4 C5 15.4 2.6 11.8 2.6 8.4 C2.6 5.4 4.9 3.4 7.4 3.4 C9.4 3.4 11.1 4.5 12 6.2 C12.9 4.5 14.6 3.4 16.6 3.4 C19.1 3.4 21.4 5.4 21.4 8.4 C21.4 11.8 19 15.4 12 20.4 Z" fill={on ? "#ec4899" : "#fbeaf1"} stroke={on ? "#be2f74" : "#e5bccd"} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export interface SessionHudProps {
  id: string; punti: number; vite: number; serie: number; gauge?: number;
  /** portafortuna: true = pronto, false = già usato in questa partita */
  scudo?: boolean; toy?: ReactNode;
  style: CSSProperties & { width: number }; onStop: () => void;
  /** figure «come si gioca»: aperte da sole solo finché non si conosce il gioco */
  guide: { character: PetId; frames: GuideFrames; wide: boolean; low: boolean; first: boolean; onLearned: () => void };
}

export function SessionHud({ id, punti, vite, serie, gauge, scudo, toy, style, onStop, guide }: SessionHudProps) {
  const mode = modeOf(id);
  const compact = guide.low;
  const [open, setOpen] = useState(guide.first);
  /* aperte da sole si chiudono al primo punto (il gesto è riuscito), con «?» o dopo poco; se il punto non è arrivato
     tornano alla partita dopo. Riaperte con «?» restano finché servono */
  const alone = useRef(guide.first);
  const learned = () => { if (alone.current) { alone.current = false; guide.onLearned(); } };
  useEffect(() => { if (punti > 0 && alone.current) { learned(); setOpen(false); } }, [punti]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!guide.first) return;
    const t = window.setTimeout(() => { if (alone.current) { alone.current = false; setOpen(false); } }, GUIDE_SECONDS * 1000);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-avoid data-testid="session-hud" className={`pointer-events-none absolute z-[21] rounded-2xl bg-[#fffdf9]/95 px-3 ${compact ? "py-1.5" : "py-2"} shadow-md ring-1 ring-pink-200/80`} style={style}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-[14px] font-extrabold leading-tight text-[#43253a]">{mode?.label ?? "In bagno"}</span>
        <span className="flex items-center gap-1.5">
        {mode && (
          <button
            type="button"
            data-ui
            data-testid={open ? "session-guide-close" : "session-guide"}
            onClick={() => { learned(); setOpen((v) => !v); }}
            aria-expanded={open}
            aria-label={open ? `Chiudi la guida e torna alla partita di ${mode.label}` : `Come si gioca a ${mode.label}`}
            className={`pointer-events-auto ${open ? "min-h-11 rounded-full px-3 text-xs" : compact ? "h-8 w-8" : "h-9 w-9"} rounded-full font-display text-[15px] font-extrabold ring-1 ring-pink-200 ${open ? "bg-[#be185d] text-white" : "bg-[#fff1f6] text-[#5a2b47]"}`}
          >
            {open ? "Chiudi ×" : "?"}
          </button>
        )}
        <button type="button" data-ui data-testid="session-stop" onClick={onStop} aria-label={`Ferma ${mode?.label ?? "gioco"}`} className={`pointer-events-auto ${compact ? "min-h-8" : "min-h-9"} rounded-full bg-[#fff1f6] px-3 text-xs font-bold text-[#5a2b47] ring-1 ring-pink-200`}>
          Ferma ×
        </button>
        </span>
      </div>
      {mode && (
        <>
          {open && <GameGuide id={mode.id} character={guide.character} frames={guide.frames} width={style.width - 24} low={guide.low} wide={guide.wide} />}
          <p className={open ? "sr-only" : "mt-1 text-[12px] font-semibold leading-snug text-[#6d4a5e]"}>{mode.rule}</p>
          <div className={`${compact ? "mt-1" : "mt-1.5"} flex items-center justify-between gap-3`}>
            <div key={`p${punti}`} className={`flex items-center gap-0.5 ${punti > 0 ? "hud-pop" : ""}`}>
              {Array.from({ length: PUNTI_META }, (_, i) => <StarIcon key={i} on={i < punti} />)}
              {serie >= 2 && <span className="ml-1 rounded-full bg-[#fff0c9] px-1.5 text-[11px] font-extrabold text-[#8a5510]">{serie} di fila</span>}
            </div>
            <div key={`v${vite}`} data-testid="session-hearts" className={`flex items-center gap-0.5 ${vite < VITE_MAX ? "hud-shake" : ""}`}>
              {scudo !== undefined && (
                <span data-testid="session-charm" data-ready={scudo ? "true" : "false"} className={`mr-1 flex h-6 w-6 items-center justify-center rounded-full ring-1 ${scudo ? "bg-[#fff0c9] ring-[#e9b949]" : "bg-[#f6eef2] opacity-45 ring-[#e0ccd6] grayscale"}`} title={scudo ? "Portafortuna pronto: salva il primo cuore perso" : "Portafortuna già usato in questa partita"}>
                  <span className="block h-[18px] w-[18px] origin-[50%_61%] -translate-y-[11%] scale-[1.9]">{toy}</span>
                </span>
              )}
              {Array.from({ length: VITE_MAX }, (_, i) => <HeartPip key={i} on={i < vite} />)}
            </div>
          </div>
          <div className={`${compact ? "hidden" : "mt-1.5"} h-1.5 overflow-hidden rounded-full bg-[#f8e3da]`} style={{ opacity: gauge === undefined ? 0 : 1 }} aria-hidden="true">
            <div className="h-full w-full origin-left rounded-full bg-[#f59e0b]" style={{ transform: `scaleX(${(gauge ?? 0).toFixed(3)})` }} />
          </div>
          <span className="sr-only" role="status">{`Punti ${punti} su ${PUNTI_META}, cuori ${Math.max(0, vite)} su ${VITE_MAX}${scudo ? ", portafortuna pronto" : ""}`}</span>
        </>
      )}
    </div>
  );
}

export interface SessionResultView {
  id: GameId; esito: SessionOutcome; stars: number; serie: number;
  /** Legame ricevuto: null = in arrivo o non previsto */
  gained: number | null; capReached: boolean;
}

export function SessionResult({ result, petName, prize, style, onAgain, onClose }: { result: SessionResultView; petName: string; /** quanto manca al prossimo premio */ prize?: ReactNode; style?: CSSProperties; onAgain: () => void; onClose: () => void }) {
  const { id, esito, stars, serie, gained, capReached } = result;
  const title = esito === "vinta" ? "Hai vinto tu!" : esito === "persa" ? `Stavolta vince ${petName}` : "Pari e patta";
  const note = esito === "vinta"
    ? gained ? `Premio: +${gained} di Legame` : capReached ? "Il Legame di oggi è al massimo, le stelle restano tue." : "Le stelle restano tue."
    : esito === "persa" ? "Niente premio, e la serie di vittorie riparte. Rivincita?" : "Niente premio, ma la serie resta intatta.";
  return (
    <div data-ui data-avoid data-testid="session-result" data-esito={esito} role="status" onPointerDown={(e) => e.stopPropagation()} className="bubble-pop absolute z-[23] rounded-2xl bg-[#fffdf9]/97 px-4 py-3 text-center shadow-lg ring-1 ring-pink-200" style={style}>
      <p className="font-display text-[16px] font-extrabold text-[#43253a]">{title}</p>
      {esito === "vinta" && (
        <div className="my-1 flex justify-center gap-1" role="img" aria-label={`${starCountLabel(stars)} su ${VITE_MAX}`}>
          {Array.from({ length: VITE_MAX }, (_, i) => <StarIcon key={i} on={i < stars} size={30} />)}
        </div>
      )}
      <p className="text-[12.5px] font-semibold leading-snug text-[#6d4a5e]">{note}{esito === "vinta" && serie >= 2 ? ` ${serie} vittorie di fila!` : ""}</p>
      {prize && <div className="mt-1.5">{prize}</div>}
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" data-testid="session-again" onClick={onAgain} aria-label={`Gioca ancora a ${modeOf(id)?.label ?? "questo gioco"}`} className="min-h-11 rounded-full bg-[#0c7f5b] px-4 font-display text-[13px] font-extrabold text-white shadow-sm active:scale-95">Ancora</button>
        <button type="button" data-testid="session-close" onClick={onClose} className="min-h-11 rounded-full bg-[#fff1f6] px-4 text-[13px] font-bold text-[#5a2b47] ring-1 ring-pink-200 active:scale-95">Chiudi</button>
      </div>
    </div>
  );
}
