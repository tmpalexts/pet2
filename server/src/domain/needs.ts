// Bisogni del peluche — UNICA formula pura condivisa fra server (SQLite) e simulazione locale del client.
// Filosofia «Amore senza sensi di colpa»:
// - Nessuna morte e nessun ricatto da assenza. Ci si ammala solo per i maltrattamenti fatti insieme (`shared/illness.ts`).
// - In assenza vera (`away`: pagina chiusa, scheda lasciata ferma, tempo lungo dall'ultimo contatto) le statistiche
//   scendono lentissimamente e si fermano ai pavimenti di conforto (COMFORT_FLOORS).
// - In presenza attiva (`together`: schermata viva e interazioni recenti) i bisogni si muovono in modo dolce ma
//   finalmente percepibile nell'arco di 20–30 minuti insieme, così pappa/riposo hanno senso — senza mai far scendere
//   il decadimento passivo sotto 34 sazietà / 46 felicità / 32 energia (niente stati di sofferenza).
// - In nanna l'energia sale di 20 punti al minuto (piena in pochi minuti), esattamente come in RATES.asleep storico.
//
// - Le cure rallentano verso il massimo (`shared/petStats.ts`) e contano il carattere e i regali (`shared/careProfile.ts`).
//
// Importa solo moduli puri (né Node, né React, né Drizzle, né immagini): è importabile ovunque e testabile in ms.
import { FULL_AT, heartLimit, raise, raiseHeart } from "../../../shared/petStats";
import type { CareProfile } from "../../../shared/careProfile";

export interface NeedsStats {
  satiety: number;
  happiness: number;
  energy: number;
}

export interface NeedsAdvanceOptions {
  sleeping: boolean;
  mode: "together" | "away";
  /** true mentre il bambino sta giocando davvero col giocattolo: consuma un po' più appetito/energia e dà gioia. */
  playing?: boolean;
  /** si annoia (shared/animalMind.ts, `BORED_AT`): il Cuore scende più in fretta */
  bored?: boolean;
  /** carattere e regali: quanto in fretta scendono i bisogni (assente = nella media) */
  profile?: Pick<CareProfile, "satietyRate" | "happinessRate" | "energyRate">;
}

export type CareActionKind = "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap";

export type CareOutcome =
  | "applied"
  | "full"
  | "tired"
  | "already_sleeping"
  | "already_awake"
  | "blocked_sleep";

export const BASE_NEEDS: Readonly<NeedsStats> = Object.freeze({ satiety: 58, happiness: 60, energy: 72 });

/** Quanto vale ogni cura quando il bisogno è basso; verso il massimo vale sempre meno. */
export const CARE_VALUES = Object.freeze({
  feed: { satiety: 26, happiness: 5, energy: 6 },
  cuddle: { happiness: 14, energy: 2 },
  groom: { happiness: 10, energy: 1 },
  tap: { happiness: 2 },
  play: { happiness: 12, energy: -7, satiety: -8 },
  wake: { happiness: 3 },
});

/** Pavimenti di assenza: non scende mai sotto queste soglie mentre sei via (le soglie "sofferenza" sono a 30). */
export const COMFORT_FLOORS: Readonly<NeedsStats> = Object.freeze({ satiety: 22, happiness: 32, energy: 26 });

/** Pavimenti del solo trascorrere del tempo in sessione attiva (tutti >= 30 -> mai umore "affamata/triste/stanca" col tempo). */
export const TOGETHER_FLOORS: Readonly<NeedsStats> = Object.freeze({ satiety: 34, happiness: 46, energy: 32 });

/** Sotto questa soglia compare il desiderio gentile di pappa («languorino», non fame drammatica). */
export const APPETITE_THRESHOLD = 48;

/** Sotto questa soglia può nascere il desiderio «Faccio un pisolino?». */
export const REST_WISH_THRESHOLD = 42;

/** Energia minima sotto la quale non parte gioco attivo (era e resta 8 come in v21). */
export const PLAY_MIN_ENERGY = 8;
/* Il gioco stanca e affama, ma non è un maltrattamento: sazietà ed energia non scendono
   sotto questo pavimento per effetto del solo gioco (la rabbia scatta sotto 20). */
export const PLAY_FLOOR = 30;

/** Punti di Cuore in più al minuto che perde quando si annoia. */
export const BORED_HEART = 0.8;

/** Un salto temporale > 30 minuti in una singola rilettura è trattato come assenza protetta, anche se mode="together". */
export const MAX_TOGETHER_JUMP_MINUTES = 30;

export function clampNeed(v: number): number {
  if (!Number.isFinite(v)) return 50;
  return Math.max(0, Math.min(100, v));
}

function towardFloor(val: number, delta: number, floor: number): number {
  if (delta >= 0) return clampNeed(val + delta);
  return clampNeed(Math.max(Math.min(val, floor), val + delta));
}

/**
 * Fa avanzare i bisogni di `elapsedMinutes` minuti senza mutare l'oggetto in ingresso.
 * - together: sazietà -1,5/min (in riposo) o -2,4/min (giocando); partendo da 70 scende sotto 48 in ~15 min!
 *   Il Cuore scende di 0,7/min, più in fretta se ha fame o sonno (non può restare pieno a pancia vuota) o se si annoia.
 * - away (v22): tassi orari -4/h sazietà, -3/h felicità, -3/h energia, fermati ai pavimenti di conforto
 *   22 / 32 / 26 (COMFORT_FLOORS): dopo una giornata lontano il bisogno si sente, ma non fa soffrire.
 *   La mente animale (shared/animalMind.ts) evolve in parallelo noia, nostalgia e irritazione.
 * - nanna: energia +20/min, sazietà piano verso 35, felicità leggermente in salita.
 * Se una statistica era già sotto il pavimento per le attività fatte insieme, il tempo NON la cura gratis
 * (stessa regola storica di v21) e NON la spinge più giù col solo passare del tempo.
 */
export function advanceNeedsPure(
  stats: NeedsStats,
  elapsedMinutes: number,
  opts: NeedsAdvanceOptions,
): NeedsStats {
  const minutes = Number.isFinite(elapsedMinutes) ? Math.max(0, elapsedMinutes) : 0;
  const cur: NeedsStats = {
    satiety: clampNeed(stats.satiety),
    happiness: clampNeed(stats.happiness),
    energy: clampNeed(stats.energy),
  };
  if (minutes <= 0) return cur;
  const rate = opts.profile ?? { satietyRate: 1, happinessRate: 1, energyRate: 1 };

  if (opts.sleeping) {
    return {
      energy: clampNeed(cur.energy + 20 * minutes),
      satiety: towardFloor(cur.satiety, -(1.5 / 60) * minutes, COMFORT_FLOORS.satiety),
      happiness: clampNeed(cur.happiness + (2 / 60) * minutes),
    };
  }

  const useAway = opts.mode === "away" || minutes > MAX_TOGETHER_JUMP_MINUTES;
  if (useAway) {
    // v22: decadimento percepibile anche a pagina chiusa (≈ -4 sazietà, -3 felicità, -3 energia all'ora),
    // fino a pavimenti di conforto. Mai sotto 22: la fame/stanchezza è un invito, non una sofferenza.
    return {
      satiety: towardFloor(cur.satiety, -(4 / 60) * minutes * rate.satietyRate, COMFORT_FLOORS.satiety),
      happiness: towardFloor(cur.happiness, -(3 / 60) * minutes * rate.happinessRate, COMFORT_FLOORS.happiness),
      energy: towardFloor(cur.energy, -(3 / 60) * minutes * rate.energyRate, COMFORT_FLOORS.energy),
    };
  }

  // Sessione attiva insieme: movimento gentile e visibile in 15–30 minuti, con pavimenti protetti >= 32.
  const satietyRate = (opts.playing ? -2.4 : -1.5) * rate.satietyRate;
  const energyRate = (opts.playing ? -2.4 : -1.1) * rate.energyRate;
  const uneasy = (cur.happiness > heartLimit(cur.satiety, cur.energy) ? 1.2 : 0) + (opts.bored ? BORED_HEART : 0);
  return {
    satiety: towardFloor(cur.satiety, satietyRate * minutes, TOGETHER_FLOORS.satiety),
    happiness: opts.playing
      ? clampNeed(cur.happiness + 0.4 * minutes)
      : towardFloor(cur.happiness, -(0.7 * rate.happinessRate + uneasy) * minutes, TOGETHER_FLOORS.happiness),
    energy: towardFloor(cur.energy, energyRate * minutes, TOGETHER_FLOORS.energy),
  };
}

/** Modalità da usare per l'avanzamento server dato l'intervallo dall'ultimo salvataggio e l'attività reale riportata. */
export function decayModeForRead(elapsedMinutes: number, userActiveNow: boolean): "together" | "away" {
  if (!userActiveNow) return "away";
  if (elapsedMinutes > MAX_TOGETHER_JUMP_MINUTES) return "away";
  return "together";
}

/**
 * Effetto puro delle 7 azioni di cura: STESSA formula usata da `doAction` sul server e da `applyLocalAction`
 * nel client per la risposta visiva immediata (niente più valori che ballano 70 -> 98 diversi da quelli locali).
 * Non tocca contatori, tratti né ricordi: quelli restano al dominio di `actions.ts`.
 */
export function applyCareEffectPure(
  current: NeedsStats & { sleeping: boolean },
  action: CareActionKind,
  profile?: Pick<CareProfile, "feedHeart" | "cuddleHeart" | "playHeart" | "playTires">,
): NeedsStats & { sleeping: boolean; outcome: CareOutcome } {
  const base = {
    satiety: clampNeed(current.satiety),
    happiness: clampNeed(current.happiness),
    energy: clampNeed(current.energy),
    sleeping: Boolean(current.sleeping),
  };
  const done = (patch: Partial<NeedsStats & { sleeping: boolean }>, outcome: CareOutcome) => ({
    satiety: clampNeed(patch.satiety ?? base.satiety),
    happiness: clampNeed(patch.happiness ?? base.happiness),
    energy: clampNeed(patch.energy ?? base.energy),
    sleeping: patch.sleeping ?? base.sleeping,
    outcome,
  });

  if (base.sleeping && action !== "wake" && action !== "sleep") {
    return done({}, "blocked_sleep");
  }

  const who = profile ?? { feedHeart: 1, cuddleHeart: 1, playHeart: 1, playTires: 1 };
  const V = CARE_VALUES;
  switch (action) {
    case "feed": {
      if (base.satiety >= FULL_AT) return done({}, "full");
      const satiety = raise(base.satiety, V.feed.satiety), energy = raise(base.energy, V.feed.energy);
      return done({ satiety, energy, happiness: raiseHeart({ satiety, energy, happiness: base.happiness }, V.feed.happiness * who.feedHeart) }, "applied");
    }
    case "cuddle":
      return done({ happiness: raiseHeart(base, V.cuddle.happiness * who.cuddleHeart), energy: raise(base.energy, V.cuddle.energy) }, "applied");
    case "groom":
      return done({ happiness: raiseHeart(base, V.groom.happiness * who.cuddleHeart), energy: raise(base.energy, V.groom.energy) }, "applied");
    case "tap":
      return done({ happiness: raiseHeart(base, V.tap.happiness) }, "applied");
    case "play":
      if (base.energy < PLAY_MIN_ENERGY) return done({}, "tired");
      return done({
        happiness: raiseHeart(base, V.play.happiness * who.playHeart),
        energy: Math.max(base.energy + V.play.energy * who.playTires, Math.min(base.energy, PLAY_FLOOR)),
        satiety: Math.max(base.satiety + V.play.satiety, Math.min(base.satiety, PLAY_FLOOR)),
      }, "applied");
    case "sleep":
      if (base.sleeping) return done({}, "already_sleeping");
      return done({ sleeping: true }, "applied");
    case "wake":
      if (!base.sleeping) return done({}, "already_awake");
      return done({ sleeping: false, happiness: raiseHeart(base, V.wake.happiness) }, "applied");
  }
}
