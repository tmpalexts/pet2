// La pappa in tre pose (annusa, mangia, soddisfatto) con la ciotola vera dentro l'immagine.
// Puro: solo numeri, nessun .webp, così i test Node possono usarlo.
// La ciotola è il punto fermo: ogni posa si disegna a partire da lei, quindi non si sposta mai;
// è il peluche ad avvicinarsi e, alla fine, a sedersi. Le misure arrivano da `scripts/prepara-oggetti.py`.

export type MealCharacter = "nina" | "buddy" | "cookie";
export type MealStep = 0 | 1 | 2;

export interface MealPose {
  /** misure dell'immagine (rivolta a destra), in pixel */
  w: number; h: number;
  /** pixel dell'immagine -> quattrocentesimi della larghezza del peluche */
  k: number;
  /** centro della ciotola e centro del corpo */
  bowlX: number; bodyX: number;
  /** riga delle zampe: poggia sulla linea del pavimento */
  footY: number;
  /** sopra questa riga il corpo si muove mentre mastica; sotto (zampe e ciotola) resta fermo */
  chewY: number;
}

export const MEAL_POSES: Record<MealCharacter, readonly [MealPose, MealPose, MealPose]> = {
  nina: [
    { w: 354, h: 230, k: 1.6, bowlX: 292, bodyX: 175, footY: 212, chewY: 158 },
    { w: 350, h: 230, k: 1.5, bowlX: 280, bodyX: 170, footY: 216, chewY: 158 },
    { w: 183, h: 246, k: 2, bowlX: 108, bodyX: 108, footY: 221, chewY: 196 },
  ],
  buddy: [
    { w: 458, h: 257, k: 1.55, bowlX: 390, bodyX: 230, footY: 252, chewY: 184 },
    { w: 423, h: 295, k: 1.5, bowlX: 344, bodyX: 205, footY: 283, chewY: 224 },
    { w: 248, h: 318, k: 1.5, bowlX: 116, bodyX: 116, footY: 290, chewY: 245 },
  ],
  cookie: [
    { w: 336, h: 258, k: 1.55, bowlX: 288, bodyX: 170, footY: 236, chewY: 184 },
    { w: 293, h: 286, k: 1.55, bowlX: 234, bodyX: 135, footY: 257, chewY: 222 },
    { w: 252, h: 297, k: 1.65, bowlX: 156, bodyX: 78, footY: 276, chewY: 240 },
  ],
};

/** Ciotola piena da sola (quando chiede la pappa): stessa misura di quella nella posa «annusa». */
export const BOWL_ONLY: Record<MealCharacter, { w: number; h: number; bowlX: number; k: number; drop: number }> = {
  nina: { w: 122, h: 69, bowlX: 61, k: 1.6, drop: 16 },
  buddy: { w: 141, h: 73, bowlX: 71, k: 1.55, drop: 3 },
  cookie: { w: 130, h: 69, bowlX: 87, k: 1.55, drop: 20 },
};

/** Bere: la posa «mangia» con la ciotola dell'acqua (`scripts/prepara-beve.py`), stesse misure e stesso punto fermo. */
export const DRINK_POSE: Record<MealCharacter, MealPose> = { nina: MEAL_POSES.nina[1], buddy: MEAL_POSES.buddy[1], cookie: MEAL_POSES.cookie[1] };
/** La ciotola dell'acqua da sola: stessa misura e stesso posto di quella nella posa. */
export const WATER_ONLY: Record<MealCharacter, { w: number; h: number; bowlX: number; k: number; drop: number }> = {
  nina: { w: 134, h: 75, bowlX: 66, k: 1.5, drop: 12 },
  buddy: { w: 151, h: 81, bowlX: 74, k: 1.5, drop: 9 },
  cookie: { w: 107, h: 75, bowlX: 50, k: 1.55, drop: 19 },
};

/** Durata della pappa e fine di «annusa» e «mangia», in millisecondi. */
export const MEAL_MS = 5400;
const SNIFF_MS = 1100;
const CHEW_MS = 3900;

export function mealStep(ms: number): MealStep {
  return ms < SNIFF_MS ? 0 : ms < CHEW_MS ? 1 : 2;
}

/** Pixel dello schermo per pixel dell'immagine. */
export function mealScale(p: { k: number }, petW: number): number {
  return (p.k * petW) / 400;
}

/** Dove sta il corpo del peluche, data la ciotola ferma. `dir` = 1 se la ciotola è alla sua destra. */
export function mealPetX(ch: MealCharacter, step: MealStep, bowlX: number, dir: number, petW: number): number {
  const p = MEAL_POSES[ch][step];
  return bowlX - dir * (p.bowlX - p.bodyX) * mealScale(p, petW);
}

/**
 * Posa la ciotola accanto al peluche, verso il centro della stanza, abbastanza dentro
 * perché nessuna delle tre pose esca dallo schermo. Se una ciotola è già lì vicino resta da quel lato.
 */
export function placeMeal(ch: MealCharacter, petX: number, petW: number, stageW: number, nearBowlX = 0): { bowlX: number; dir: 1 | -1 } {
  const near = nearBowlX > 0 && Math.abs(nearBowlX - petX) < petW * 1.4 && Math.abs(nearBowlX - petX) > 4;
  const dir: 1 | -1 = (near ? nearBowlX >= petX : petX < stageW / 2) ? 1 : -1;
  const wanted = near ? nearBowlX : petX + (petX - mealPetX(ch, 0, petX, dir, petW));
  return { bowlX: insideStage(ch, wanted, dir, petW, stageW), dir };
}

/**
 * Quando chiede la pappa la ciotola è dall'altra parte del tappeto, lontana dagli oggetti ai bordi,
 * e il peluche si ferma a un passo, pronto ad annusarla. Se lì c'è qualcosa da pulire o da raccogliere
 * (`busy`, centri in pixel) sceglie il punto più pulito.
 */
export function askForMeal(ch: MealCharacter, petX: number, petW: number, stageW: number, busy: readonly number[] = []): { bowlX: number; petX: number } {
  const first: 1 | -1 = petX < stageW / 2 ? 1 : -1;
  const spots = ([[first, 0.64], [-first, 0.64], [first, 0.5], [-first, 0.5], [first, 0.78], [-first, 0.78]] as [1 | -1, number][])
    .map(([dir, at]) => ({ dir, bowlX: insideStage(ch, stageW * (dir > 0 ? at : 1 - at), dir, petW, stageW) }));
  const free = (x: number) => busy.reduce((m, b) => Math.min(m, Math.abs(b - x)), Infinity);
  const clean = spots.find((p) => free(p.bowlX) >= petW * 0.75) ?? spots.reduce((a, b) => (free(b.bowlX) > free(a.bowlX) ? b : a));
  /* seduto un passo indietro: la ciotola vuota si vede tutta */
  return { bowlX: clean.bowlX, petX: mealPetX(ch, 0, clean.bowlX, clean.dir, petW) - clean.dir * petW * 0.2 };
}

function insideStage(ch: MealCharacter, wanted: number, dir: 1 | -1, petW: number, stageW: number): number {
  let rear = 0, front = 0;
  for (const p of MEAL_POSES[ch]) {
    const k = mealScale(p, petW);
    rear = Math.max(rear, p.bowlX * k);
    front = Math.max(front, (p.w - p.bowlX) * k);
  }
  const lo = (dir > 0 ? rear : front) + 2;
  const hi = stageW - (dir > 0 ? front : rear) - 2;
  return lo > hi ? stageW / 2 : Math.min(hi, Math.max(lo, wanted));
}

/** Quanto si allunga il corpo sopra la ciotola a ogni boccone (1 = fermo). */
export function mealChew(step: MealStep, seconds: number, reduced: boolean): number {
  if (reduced) return 1;
  if (step === 1) return 1 - 0.035 * Math.abs(Math.sin(seconds * 7.2));
  return 1 + 0.008 * Math.sin(seconds * (step === 0 ? 5 : 2.2));
}
