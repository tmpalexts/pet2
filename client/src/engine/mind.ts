// Ponte fra lo stato della simulazione (SimState) e la mente animale pura (shared/animalMind).
// I bisogni noia/curiosità/coccole e l'irritazione restano in `s.needs` e `s.annoyance` (lettura diretta
// dal motore); fiducia, abitudini e date stanno in `s.mindMeta`.

import { type AnimalMind } from "../../../shared/animalMind";
import type { SimState } from "./types";

export function readMind(s: SimState): AnimalMind {
  return {
    noia: s.needs.noia,
    curiosita: s.needs.curiosita,
    coccole: s.needs.coccole,
    irritazione: s.annoyance,
    fiducia: s.mindMeta.fiducia,
    pelo: s.mindMeta.pelo ?? 78,
    abitudini: s.mindMeta.abitudini.slice(),
    ultimaVisitaMs: s.mindMeta.ultimaVisitaMs,
    ultimaRabbiaMs: s.mindMeta.ultimaRabbiaMs,
    syncEpoch: s.mindMeta.syncEpoch,
    mondo: s.mindMeta.mondo,
  };
}

export function writeMind(s: SimState, m: AnimalMind): void {
  s.needs.noia = m.noia;
  s.needs.curiosita = m.curiosita;
  s.needs.coccole = m.coccole;
  s.annoyance = m.irritazione;
  s.mindMeta = {
    fiducia: m.fiducia,
    pelo: m.pelo,
    abitudini: m.abitudini.slice(),
    ultimaVisitaMs: m.ultimaVisitaMs,
    ultimaRabbiaMs: m.ultimaRabbiaMs,
    syncEpoch: m.syncEpoch,
    mondo: m.mondo ?? s.mindMeta.mondo,
  };
}

/** Mente iniziale della simulazione (prima di ricevere quella del server). */
export function initialMindMeta(): SimState["mindMeta"] {
  return { fiducia: 60, pelo: 78, abitudini: new Array<number>(24).fill(0), ultimaVisitaMs: 0, ultimaRabbiaMs: 0 };
}
