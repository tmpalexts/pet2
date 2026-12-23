import { useState } from "react";
import creditsText from "../assets/sounds/CREDITS.md?raw";

/**
 * Mostra nel gioco (non solo nel sorgente!) le attribuzioni dei 50 suoni.
 * Importando CREDITS.md con ?raw il testo entra nel bundle JS compilato,
 * così ogni build distribuita contiene le attribuzioni CC BY 4.0 richieste.
 */
export function SoundCredits() {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl bg-white/90 p-3 ring-1 ring-pink-200/70">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-[13px] font-extrabold text-[#33202e]">Crediti e licenze dei suoni</p>
          <p className="text-[11px] font-medium leading-snug text-[#7c4a63]">
            50 suoni veri registrati · CC0 e CC BY 4.0 (con attribuzioni incluse nella build)
          </p>
        </div>
        <button
          type="button"
          data-testid="toggle-sound-credits"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="shrink-0 rounded-full bg-pink-100 px-3 py-1.5 font-display text-xs font-extrabold text-[#9d174d] transition active:scale-95"
        >
          {open ? "Chiudi" : "Mostra"}
        </button>
      </div>
      {open && (
        <div
          data-testid="sound-credits-body"
          className="mt-2 max-h-[240px] overflow-y-auto rounded-xl bg-[#fff8fb] p-2.5 ring-1 ring-pink-100"
          tabIndex={0}
          role="region"
          aria-label="Attribuzioni complete dei suoni con licenze CC0 e CC BY 4.0"
        >
          <pre className="whitespace-pre-wrap break-words font-sans text-[11px] leading-relaxed text-[#4b2a3d]">{creditsText}</pre>
        </div>
      )}
    </div>
  );
}
