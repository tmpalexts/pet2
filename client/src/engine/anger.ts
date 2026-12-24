// La rabbia, graduale: sale di 10 punti al secondo finché c'è un motivo e scende di 10 al secondo quando non c'è più.
// Puro: nessun DOM, il tempo arriva da fuori. Lo stesso numero (0–100) muove la barra «Rabbia», la posa e l'umore,
// e non fa mai salti: né quando lo sollevi, né quando fate pace. Unica eccezione il dolcetto, che la toglie di colpo.
import type { SimState } from "./types";

/** Punti al secondo, in su e in giù. */
export const RABBIA_AL_SECONDO = 10;
/** Da qui in su si vede che è arrabbiato; poi il muso resta finché la barra non è vuota. */
export const MUSO_DA = 10;
/** Sotto questo livello una carezza basta a fare pace. */
export const PACE_SOTTO = 40;
/** Quanto lo infastidisce essere preso quando è già di cattivo umore. */
export const FASTIDIO_PRESA = 30;
/** Di quanto deve salire il dito perché sia un sollevamento e non una carezza. */
export const SOLLEVA_PX = 28;
/** Il dolcetto calma per un minuto; nello stesso minuto non ce n'è un altro. */
export const CALMA_DOLCETTO_MS = 60_000;
/** La barra si ferma a 100, ma se nessuno lo mette giù la rabbia trabocca: di nascosto continua fino a qui… */
export const RABBIA_TRABOCCO = 120;
/** …e lassù resiste ancora questi secondi. Poi gli scappa la pipì (shared/bathroom.ts). */
export const RESISTE_S = 4;
/** Cadere più forte di così a barra piena è un grosso spavento, e basta quello. */
export const SPAVENTO_IMPATTO = 1250;
/** Oltre questo tragitto lo si sta portando in giro, anche senza alzarlo. */
export const TRASCINA_PX = 190;

type Anger = Pick<SimState, "anger" | "angerGoal" | "sulking" | "liftAngry" | "sleeping" | "mode">;

export function isLift(rise: number, moved: number): boolean {
  return rise > SOLLEVA_PX || moved >= TRASCINA_PX;
}

export function isAngry(s: Pick<SimState, "sulking" | "sleeping">): boolean {
  return !s.sleeping && s.sulking;
}

/** C'è qualcosa da calmare: il muso, la barra non vuota o l'irritazione che la terrebbe su. In questo caso le coccole non sono mai troppe. */
export function isUpset(s: Pick<SimState, "anger" | "sulking" | "sleeping" | "annoyance" | "traits" | "mindMeta" | "mode" | "emotionOverride" | "emotionUntil" | "calmUntil">, now: number): boolean {
  return !s.sleeping && (s.sulking || s.anger > 0 || dailyAnger(s, now) > 0);
}

/** Un dispetto breve: la rabbia sale fin lì, con calma, e poi scende da sola. Chi dorme non se ne accorge. */
export function provoke(s: Pick<SimState, "anger" | "angerGoal" | "sleeping">, points = FASTIDIO_PRESA): void {
  if (!s.sleeping) s.angerGoal = Math.min(100, Math.max(s.angerGoal, s.anger + points));
}

/** Pappa, coccole e giochi: smette subito di tenere il muso. La barra finisce di scendere con il suo passo. */
export function makePeace(s: Pick<SimState, "angerGoal" | "sulking" | "liftAngry">): void {
  s.angerGoal = 0; s.sulking = false; s.liftAngry = false;
}

/** Una carezza mentre è arrabbiato. Torna true se basta a fare pace; se è troppo arrabbiato deve prima sbollire. */
export function soothe(s: Pick<SimState, "anger" | "angerGoal" | "sulking" | "liftAngry">): boolean {
  s.angerGoal = 0;
  if (s.anger >= PACE_SOTTO) return false;
  makePeace(s);
  return true;
}

/** Quanto manca al prossimo dolcetto, in millisecondi (0 = si può dare). */
export function treatWait(s: Pick<SimState, "calmUntil">, now: number): number {
  return Math.max(0, (s.calmUntil ?? 0) - now);
}

/**
 * Il dolcetto: la rabbia va a zero subito e per un minuto fame, stanchezza e malumore non la fanno risalire.
 * Non tocca sazietà, felicità, energia o Legame: se il bisogno c'è ancora, dopo un minuto si arrabbia di nuovo.
 * Torna false se è troppo presto per darne un altro.
 */
export function giveTreat(s: Pick<SimState, "anger" | "angerGoal" | "sulking" | "liftAngry" | "calmUntil" | "emotionOverride" | "emotionUntil" | "mindMeta">, now: number): boolean {
  if (treatWait(s, now) > 0) return false;
  makePeace(s);
  s.anger = 0;
  s.calmUntil = now + CALMA_DOLCETTO_MS;
  if (s.emotionOverride === "arrabbiata") { s.emotionOverride = null; s.emotionUntil = 0; }
  if (s.mindMeta.mondo?.arrabbiatoBisogni) s.mindMeta.mondo = { ...s.mindMeta.mondo, arrabbiatoBisogni: false };
  return true;
}

/** Quanto lo arrabbia la vita di tutti i giorni (irritazione accumulata, bisogni trascurati), 0 = niente. */
export function dailyAnger(s: Pick<SimState, "annoyance" | "traits" | "mindMeta" | "mode" | "sulking" | "emotionOverride" | "emotionUntil" | "calmUntil">, now: number): number {
  if (s.mode === "sick") return 0; /* sta male: non ha la forza di arrabbiarsi */
  const calm = treatWait(s, now) > 0; /* il dolcetto copre i motivi di fondo, non un dispetto nuovo */
  const tense = !calm && s.annoyance > 58 - s.traits.arrabbiata * 0.25 ? 45 + s.annoyance * 0.55 : 0;
  const neglected = !calm && s.mindMeta.mondo?.arrabbiatoBisogni ? 60 : 0;
  /* uno sfogo di pochi secondi (troppa pappa, brutto carattere): la barra comincia a salire e poi torna giù */
  const outburst = !s.sulking && (s.mode === "angry" || (s.emotionOverride === "arrabbiata" && now < s.emotionUntil)) ? 40 : 0;
  return Math.min(100, Math.max(tense, neglected, outburst));
}

/**
 * Un fotogramma. `daily` è il motivo di fondo (vedi `dailyAnger`), `dt` in secondi.
 * Torna true una volta sola, nell'istante in cui il muso passa.
 */
export function stepAnger(s: Anger, dt: number, daily = 0): boolean {
  if (s.sleeping) { s.anger = Math.max(0, s.anger - RABBIA_AL_SECONDO * dt); s.angerGoal = 0; s.sulking = false; s.liftAngry = false; return false; }
  const up = s.mode === "held" || s.mode === "air";
  if (!up) s.liftAngry = false;
  if (s.anger >= s.angerGoal) s.angerGoal = 0;
  const goal = s.liftAngry ? 100 : Math.max(s.angerGoal, daily);
  const step = RABBIA_AL_SECONDO * dt;
  const rising = goal > s.anger;
  s.anger = rising ? Math.min(goal, s.anger + step) : Math.max(goal, s.anger - step);
  /* il muso comincia per un dispetto o un sollevamento; i motivi di fondo hanno già le loro pose */
  if (rising && s.anger >= MUSO_DA && (s.liftAngry || s.angerGoal > 0)) s.sulking = true;
  if (!s.sulking || rising || s.anger > daily) return false;
  s.sulking = false;
  return daily === 0; /* se resta un motivo di fondo il muso cambia posa, ma non è ancora passata */
}

/**
 * Quello che succede oltre il pieno. Torna «trabocca» quando arriva a 120 (è ora di avvisare: chi lo mette giù
 * adesso fa in tempo) e «scappa» se resta lassù per altri quattro secondi. Una volta sola per presa.
 */
export function stepBrim(s: Pick<SimState, "anger" | "liftAngry" | "sleeping" | "mode" | "brim">, dt: number): "trabocca" | "scappa" | null {
  const b = s.brim ??= { over: 0, held: 0, warned: false };
  const up = !s.sleeping && s.mode === "held" && s.liftAngry && s.anger >= 100;
  const top = RABBIA_TRABOCCO - 100;
  b.over = up ? Math.min(top, b.over + RABBIA_AL_SECONDO * dt) : Math.max(0, b.over - RABBIA_AL_SECONDO * dt);
  if (!b.over) b.warned = false; /* tutto passato: la prossima volta avvisa di nuovo */
  if (!up || b.over < top) { b.held = 0; return null; }
  const before = b.held;
  b.held += dt;
  if (!b.warned) { b.warned = true; return "trabocca"; }
  return before < RESISTE_S && b.held >= RESISTE_S ? "scappa" : null;
}

/** Valore della barra, 0–100. */
export function angerLevel(s: Pick<SimState, "anger">): number {
  return Math.round(Math.max(0, Math.min(100, s.anger)));
}
