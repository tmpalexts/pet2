/* Atmosfera della stanza: regole pure, condivise con i test.
 * Il rendering legge solo la fascia oraria; non contiene DOM, React o timer. */

import { environmentPhase, type EnvironmentPhase } from "../../../shared/autonomy";

export type AmbientPhase = EnvironmentPhase;

export interface AmbientStyle {
  phase: AmbientPhase;
  /** tinta sottile applicata all'intera scena, senza filtri CSS. */
  color: string;
  opacity: number;
  /** alone della finestra: cambia con la luce esterna, non con il peluche. */
  windowGlow: string;
}

const STYLES: Readonly<Record<AmbientPhase, AmbientStyle>> = {
  mattina: {
    phase: "mattina",
    color: "#ffd7a3",
    opacity: 0.08,
    windowGlow: "rgba(255, 214, 150, 0.32)",
  },
  giorno: {
    phase: "giorno",
    color: "#fff7e8",
    opacity: 0.025,
    windowGlow: "rgba(255, 255, 255, 0.16)",
  },
  sera: {
    phase: "sera",
    color: "#e98b68",
    opacity: 0.11,
    windowGlow: "rgba(255, 154, 104, 0.38)",
  },
  notte: {
    phase: "notte",
    color: "#26365f",
    opacity: 0.22,
    windowGlow: "rgba(130, 155, 220, 0.42)",
  },
};

/** Ora locale in ore decimali; valori non finiti cadono sul giorno neutro. */
export function ambientStyleAt(hour: number): AmbientStyle {
  const phase = environmentPhase(hour);
  return { ...STYLES[phase] };
}

/** Il componente usa la data locale del dispositivo, senza salvare preferenze. */
export function ambientStyleAtDate(date: Date): AmbientStyle {
  const hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  return ambientStyleAt(hour);
}
