// Malattia, pastiglia e castigo. Regole pure, uguali per il server e per il gioco.
// - Si ammala se viene trattato male: tre torti ravvicinati (un volo o una rabbia piena), oppure la fame lasciata lì.
// - Finché è malato sta sdraiato e non gioca. Guarisce solo con la pastiglia, che costa 1 punto di Legame.
// - Il punteggio di prima va recuperato in fretta. Se il tempo scade perde un altro punto e i giochi restano chiusi
//   finché non torna: è il castigo. I premi già aperti non si perdono, e pappa e coccole bastano sempre per rimediare.
// Tutti i tempi contano solo mentre si sta insieme: lontani dal gioco non ci si ammala e non scade niente.
// Ogni peluche ha la sua salute (`salute` in `homeWorld.ts`), come ha i suoi punti.

/** Sotto questa Pappa la fame è un torto: è poco sopra il punto in cui si ferma da sola mentre si sta insieme (34). */
export const HUNGER_AT = 35;
/** Secondi insieme con quella fame, senza pappa, prima che si ammali. A metà avvisa. */
export const HUNGER_S = 180;
/** Al terzo torto si ammala. */
export const WRONGS_TO_ILL = 3;
/** Secondi tranquilli per dimenticare un torto. */
export const FORGET_S = 300;
/** Quanto costa la pastiglia. */
export const PILL_COST = 1;
/** Secondi insieme per tornare al punteggio di prima; poi si ricomincia da capo, con un punto in meno. */
export const DEBT_S = 180;
/** Oltre questi punti il castigo non cresce più. */
export const MAX_LATE = 3;
/** «Insieme» vuol dire con una carezza, un tocco o una cura da poco (ms). È meno di `HUNGER_S` e `DEBT_S`: lo schermo lasciato acceso da solo non basta mai. */
export const TOGETHER_MS = 120_000;

export type IllCause = "fame" | "volo" | "rabbia";
export interface Health {
  /** torti non ancora dimenticati, 0–2 */
  torti: number;
  /** secondi dall'ultimo torto */
  calma: number;
  /** secondi passati insieme con la pancia vuota */
  fame: number;
  /** perché è malato (null = sta bene) */
  malato: IllCause | null;
  /** secondi passati senza aver recuperato il punteggio */
  ritardo: number;
}

/** Il punteggio da recuperare dopo la pastiglia: quanti punti mancano e quante volte è scaduto il tempo. */
export interface Owed { left: number; late: number }

export const healthy = (): Health => ({ torti: 0, calma: 0, fame: 0, malato: null, ritardo: 0 });

export function parseHealth(raw: unknown): Health {
  const o = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const num = (k: string, max: number) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? Math.min(max, Math.max(0, o[k] as number)) : 0);
  return {
    torti: Math.floor(num("torti", WRONGS_TO_ILL - 1)), calma: num("calma", FORGET_S), fame: num("fame", HUNGER_S),
    malato: o.malato === "fame" || o.malato === "volo" || o.malato === "rabbia" ? o.malato : null,
    ritardo: num("ritardo", DEBT_S),
  };
}

/** Un torto: al terzo si ammala. Chi è già malato non può stare peggio. */
export function wrong(h: Health, cause: IllCause): Health {
  if (h.malato) return h;
  const torti = h.torti + 1;
  return torti >= WRONGS_TO_ILL ? { ...healthy(), malato: cause } : { ...h, torti, calma: 0 };
}

export type HealthNews = "hungry" | "ill" | "late" | null;

/** Passano `s` secondi insieme. `owed`: c'è un punteggio da recuperare e il castigo può ancora crescere. */
export function tickHealth(h: Health, s: number, now: { satiety: number; owed: boolean }): { health: Health; news: HealthNews } {
  if (h.malato || s <= 0) return { health: h, news: null };
  const next = { ...h, calma: h.torti ? h.calma + s : 0 };
  if (next.calma >= FORGET_S) { next.torti -= 1; next.calma = 0; }
  next.ritardo = now.owed ? h.ritardo + s : 0;
  next.fame = now.satiety < HUNGER_AT ? h.fame + s : 0;
  if (next.fame >= HUNGER_S) return { health: { ...healthy(), malato: "fame" }, news: "ill" };
  if (next.ritardo >= DEBT_S) return { health: { ...next, ritardo: 0 }, news: "late" };
  return { health: next, news: h.fame < HUNGER_S / 2 && next.fame >= HUNGER_S / 2 ? "hungry" : null };
}

/** Presa la pastiglia: sta bene e i torti sono dimenticati. */
export const cured = (): Health => healthy();

/** «2:35»: quanto resta per recuperare. */
export function debtClock(h: Pick<Health, "ritardo">): string {
  const s = Math.max(0, Math.ceil(DEBT_S - h.ritardo));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
