// Sequenze da riprodurre nell'anteprima: stesse immagini e stessi tempi di `pickFrame` in App.tsx.
import type { FrameDef } from "../engine/types";
import type { RestStyle } from "../engine/restPose";
import type { FrameSet } from "../App";

export type Step = readonly [FrameDef, number];
export interface Clip { id: string; label: string; /** riposo vero, con gesti a caso */ rest?: RestStyle; steps: Step[] }

const loop = (frames: FrameDef[], ms: number): Step[] => frames.map((d) => [d, ms] as const);

export function clipsOf(s: FrameSet): Clip[] {
  const base = s.idle[0]!;
  return [
    { id: "riposo", label: "Riposo", rest: "sit", steps: [] },
    { id: "guarda", label: "Si guarda intorno", rest: "watch", steps: [] },
    { id: "accucciato", label: "Si accuccia", steps: [[base, 1600], [s.loaf, 3200]] },
    { id: "sbadiglio", label: "Sbadiglio", steps: [[base, 900], [s.yawn, 1050], [s.idle[2]!, 850]] },
    { id: "sonno", label: "Assonnato", steps: loop([s.drowsy, s.drowsy, s.yawn], 2400) },
    { id: "nanna", label: "Va a nanna", steps: [[s.nannaRitual[0]!, 1100], [s.nannaRitual[1]!, 1400], [s.nannaRitual[2]!, 900], [s.sleepPose, 2600]] },
    { id: "sveglia", label: "Si sveglia", steps: [[s.sleepPose, 700], [s.yawn, 1050], [s.drowsy, 850], [base, 1400]] },
    { id: "cammina", label: "Cammina", steps: loop(s.walk, 95) },
    { id: "corre", label: "Corre", steps: loop(s.run, 90) },
    { id: "malato", label: "Malato", steps: [[s.sick, 3000]] },
    { id: "stordito", label: "Stordito", steps: [[base, 500], [s.dizzy, 2600]] },
    { id: "visita", label: "Visita", steps: [[base, 600], [s.visit, 3400]] },
    { id: "noia", label: "Si annoia", steps: [[base, 900], [s.bored, 3600]] },
    { id: "coda", label: "Caccia alla coda", steps: [[base, 600], [s.tail, 2600]] },
    { id: "nascondino", label: "Nascondino", steps: [[s.stalk, 2600], [base, 800]] },
    { id: "pastiglia", label: "Pastiglia", steps: [[s.sick, 1400], [s.gulp, 1900], [s.drink, 3000]] },
    { id: "agguato", label: "Agguato", steps: [...loop([...s.sneak, ...s.sneak], 80), [s.stalk, 700], [s.ready, 900], ...loop(s.jump, 200), [s.landPose, 480]] },
    { id: "zampata", label: "Zampata", steps: loop(s.bat, 420) },
    { id: "rotola", label: "Rotola", steps: loop(s.roll4, 270) },
    { id: "stira", label: "Si stira", steps: [[base, 900], [s.stretch, 2500]] },
    { id: "pulizia", label: "Pulizia", steps: loop(s.groom.slice(0, 2), 1000) },
    { id: "spazzolatura", label: "Spazzolatura", steps: loop((s.brush?.length ? s.brush : s.groom).slice(0, 2), 1000) },
    { id: "fusa", label: "Fusa", steps: loop(s.purr, 1400) },
    { id: "pancia", label: "Grattini sulla pancia", steps: [[s.belly[0]!, 1600], ...loop([s.belly[1]!, s.belly[2]!, s.belly[1]!, s.belly[2]!, s.belly[1]!, s.belly[2]!], 130), [s.belly[1]!, 1400]] },
    { id: "bagno", label: "In bagno", steps: [[s.walk[0]!, 500], [s.potty, 4200]] },
    { id: "tira", label: "Tira la corda", steps: [[s.tug, 3400]] },
    { id: "impasta", label: "Impasta", steps: loop(s.knead, 850) },
    { id: "voce", label: "Ti chiama", steps: loop([s.voice, s.voice, base], 850) },
    { id: "pappa", label: "Pappa", steps: [[s.meal[0]!, 1100], [s.meal[1]!, 2800], [s.meal[2]!, 1500], [s.drink, 3000]] },
    { id: "emozioni", label: "Emozioni", steps: loop([s.happy, base, s.love, base, s.sad, base, s.scared, base, s.angry, base, s.hungry, base], 1100) },
    ...(s.chew ? [{ id: "rosicchia", label: "Rosicchia", steps: [...loop(s.chew.bone, 280), ...loop(s.chew.bone, 280), ...loop(s.chew.slipper, 280), ...loop(s.chew.slipper, 280)] }] : []),
    { id: "in-mano", label: "In mano", steps: loop(s.held, 160) },
  ];
}

const USED: Partial<Record<keyof FrameSet, string>> = {
  idle: "riposo", smile: "sorriso", wink: "occhiolino", walk: "cammina", run: "corre", stalk: "agguato", sneak: "agguato", sick: "malato", dizzy: "stordito", gulp: "pastiglia", visit: "visita", drink: "beve", jump: "salto", bat: "zampata",
  roll: "rotola", roll4: "rotola", eat: "leccarsi", groom: "pulizia", brush: "spazzolatura", knead: "impasta", stretch: "stiracchiamento", yawn: "sbadiglio",
  voice: "richiamo", held: "in mano", purr: "fusa", angry: "arrabbiato", love: "amore", scared: "spaventato", sad: "triste", happy: "felice",
  drowsy: "assonnato", hungry: "affamato", tail: "coda", bored: "annoiato", loaf: "accucciato", ready: "pronto a scattare", playBow: "invito al gioco",
  landPose: "atterraggio", meal: "pappa", sleepPose: "dorme", nannaRitual: "va a nanna", chew: "rosicchia", belly: "grattini sulla pancia", potty: "in bagno", tug: "tira la corda",
};

/** Ogni immagine una volta sola, con le animazioni che la usano davvero. */
export function posesOf(s: FrameSet): { def: FrameDef; uses: string[] }[] {
  const out = new Map<string, { def: FrameDef; uses: string[] }>();
  for (const [key, label] of Object.entries(USED) as [keyof FrameSet, string][]) {
    const frames = key === "chew" ? (s.chew ? [...s.chew.bone, ...s.chew.slipper] : []) : ([] as (FrameDef | undefined)[]).concat(s[key] as FrameDef | FrameDef[] | undefined ?? []);
    for (const def of frames) {
      if (!def) continue;
      const seen = out.get(def.src) ?? { def, uses: [] };
      if (!seen.uses.includes(label)) seen.uses.push(label);
      out.set(def.src, seen);
    }
  }
  return [...out.values()];
}

/** `…/idle-0-BxY12_ab.webp` -> `idle-0` */
export function poseName(src: string): string {
  return (src.split("/").pop() ?? src).replace(/\.webp.*$/, "").replace(/-(?=[\w-]{8}$)[\w-]{8}$/, "");
}
