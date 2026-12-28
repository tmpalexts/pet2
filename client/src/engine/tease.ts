// Dito o mouse che passa davanti al peluche fuori dai giochi: lui prova ad acchiapparlo.
// Puro: legge `s.hover` (già aggiornato dalla scena) e il clock iniettato, nessun DOM.

import type { Mode, Sim, SimInput } from "./types";

/** Momenti tranquilli in cui può distrarsi. Pappa, coccole, nanna, bisogni e giochi non vengono mai interrotti. */
/* La spazzolatura richiesta da chi gioca non è una posa autonoma da interrompere:
   il movimento del mouse sul pulsante non può trasformarla in una zampata. */
const CALM_MODES: readonly Mode[] = ["sit", "watch", "loaf", "crouch", "tail", "sip", "bored"];
/** Fra due mosse movimenti più lontani di così sono passaggi diversi. */
const PASS_GAP_MS = 160;
const COOLDOWN_MIN_MS = 3200;
const COOLDOWN_MAX_MS = 6000;

export interface TeaseMove { kind: "swat" | "leap"; x: number; y: number }

/** Decide se il puntatore, in questo istante, gli è passato davanti abbastanza in fretta da farlo reagire. */
export function pointerTease(s: Sim, input: SimInput, now: number, floorY = input.groundY): TeaseMove | null {
  const h = s.hover;
  const rt = input.rt;
  if (!h) return null;
  const last = rt.teaseLast;
  if (!last || last.t !== h.t) {
    /* strada percorsa in questo passaggio: un mouse fermo o un tocco singolo non contano */
    const joined = !!last && h.t - last.t < PASS_GAP_MS;
    rt.teasePath = joined ? (rt.teasePath ?? 0) + Math.hypot(h.x - last.x, h.y - last.y) : 0;
    rt.teaseLast = { x: h.x, y: h.y, t: h.t };
  }
  /* appena finito un gioco il dito è ancora lì vicino: un attimo di tregua prima di ricominciare */
  if (s.session) rt.nextTeaseAt = Math.max(rt.nextTeaseAt ?? 0, now + 2500);
  if (now - h.t > 80 || now < (rt.nextTeaseAt ?? 0)) return null;
  if (s.sleeping || !s.ready || s.hop || s.route || s.finger || s.session || input.chatOpen || input.settingsOpen || input.mustGiveName) return null;
  /* col dito si parte per forza da un tocco sul pavimento, che lo mette in cammino: lo strisciare conta lo stesso */
  if (!(CALM_MODES.includes(s.mode) || (s.mode === "walk" && h.pressed)) || s.energy < 15 || s.emotion === "arrabbiata") return null;
  const petW = input.ninaW;
  const above = floorY - h.y;
  if ((rt.teasePath ?? 0) < petW * 0.8) return null;
  if (Math.abs(h.x - s.x) > petW * 1.25 || above < -petW * 0.3 || above > petW * 2.8) return null;
  rt.teasePath = 0;
  rt.nextTeaseAt = now + input.rng(COOLDOWN_MIN_MS, COOLDOWN_MAX_MS);
  const high = above > petW * 1.45;
  return { kind: high && !input.reduced ? "leap" : "swat", x: h.x, y: h.y };
}
