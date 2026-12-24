// Malattia, pastiglia e castigo. Regole pure, uguali per il server e per il gioco.
// - Si ammala se viene trattato male: tre torti ravvicinati (un volo o una rabbia piena), oppure la fame lasciata lì.
// - Dopo un torto accanto a lui c'è un cerotto: metterglielo ne cancella uno subito, ma poi per un po' non ce n'è un altro.
// - Finché è malato sta sdraiato e non gioca. Guarisce solo con la pastiglia, che costa 1 punto di Legame.
// - Il punteggio di prima va recuperato in fretta. Se il tempo scade perde un altro punto e i giochi restano chiusi
//   finché non torna: è il castigo. I premi già aperti non si perdono, e pappa e coccole bastano sempre per rimediare.
// - La visita con lo stetoscopio, una al giorno, viene prima: il prossimo torto non conta.
// Tutti i tempi contano solo mentre si sta insieme: lontani dal gioco non ci si ammala e non scade niente.
// Ogni peluche ha la sua salute (`salute` in `homeWorld.ts`), come ha i suoi punti.
import { dayKey } from "./today";

/** Sotto questa Pappa la fame è un torto: è poco sopra il punto in cui si ferma da sola mentre si sta insieme (34). */
export const HUNGER_AT = 35;
/** Secondi insieme con quella fame, senza pappa, prima che si ammali. A metà avvisa. */
export const HUNGER_S = 180;
/** Al terzo torto si ammala. */
export const WRONGS_TO_ILL = 3;
/** Secondi tranquilli per dimenticare un torto. */
export const FORGET_S = 300;
/** Messo un cerotto, secondi insieme prima del prossimo: chiedere scusa va bene, farlo a ogni volo no. */
export const PLASTER_S = 300;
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
  /** secondi insieme prima del prossimo cerotto (0 = c'è) */
  cerotto: number;
  /** fatta la visita: il prossimo torto non conta */
  scudo: boolean;
  /** epoch ms dell'ultima visita (0 = mai): una al giorno */
  visita: number;
}

/** Il punteggio da recuperare dopo la pastiglia: quanti punti mancano e quante volte è scaduto il tempo. */
export interface Owed { left: number; late: number }

export const healthy = (): Health => ({ torti: 0, calma: 0, fame: 0, malato: null, ritardo: 0, cerotto: 0, scudo: false, visita: 0 });
/** Tutto dimenticato, ma la visita di oggi resta fatta. */
const afresh = (h: Health): Health => ({ ...healthy(), scudo: h.scudo, visita: h.visita });

export function parseHealth(raw: unknown): Health {
  const o = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const num = (k: string, max: number) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? Math.min(max, Math.max(0, o[k] as number)) : 0);
  return {
    torti: Math.floor(num("torti", WRONGS_TO_ILL - 1)), calma: num("calma", FORGET_S), fame: num("fame", HUNGER_S),
    malato: o.malato === "fame" || o.malato === "volo" || o.malato === "rabbia" ? o.malato : null,
    ritardo: num("ritardo", DEBT_S), cerotto: num("cerotto", PLASTER_S),
    scudo: o.scudo === true, visita: Math.floor(num("visita", 8.64e15)),
  };
}

/** Un torto: al terzo si ammala. Chi è già malato non può stare peggio; dopo la visita il primo non conta. */
export function wrong(h: Health, cause: IllCause): Health {
  if (h.malato) return h;
  if (h.scudo) return { ...h, scudo: false, calma: 0 };
  const torti = h.torti + 1;
  return torti >= WRONGS_TO_ILL ? { ...afresh(h), malato: cause } : { ...h, torti, calma: 0 };
}

/** Quanto manca alla scadenza quando il peluche lo ricorda. */
export const REMIND_S = 60;
export type HealthNews = "hungry" | "ill" | "late" | "soon" | null;

/** Passano `s` secondi insieme. `owed`: c'è un punteggio da recuperare e il castigo può ancora crescere. */
export function tickHealth(h: Health, s: number, now: { satiety: number; owed: boolean }): { health: Health; news: HealthNews } {
  if (h.malato || s <= 0) return { health: h, news: null };
  const next = { ...h, calma: h.torti ? h.calma + s : 0, cerotto: Math.max(0, h.cerotto - s) };
  if (next.calma >= FORGET_S) { next.torti -= 1; next.calma = 0; }
  next.ritardo = now.owed ? h.ritardo + s : 0;
  next.fame = now.satiety < HUNGER_AT ? h.fame + s : 0;
  if (next.fame >= HUNGER_S) return { health: { ...afresh(next), malato: "fame" }, news: "ill" };
  if (next.ritardo >= DEBT_S) return { health: { ...next, ritardo: 0 }, news: "late" };
  const left = DEBT_S - REMIND_S;
  return { health: next, news: h.fame < HUNGER_S / 2 && next.fame >= HUNGER_S / 2 ? "hungry" : h.ritardo < left && next.ritardo >= left ? "soon" : null };
}

/** Il cerotto serve solo a chi ha un torto addosso e non è già malato. */
export const plasterReady = (h: Health): boolean => !h.malato && h.torti > 0 && h.cerotto === 0;
/** Messo il cerotto: un torto in meno, e la calma ricomincia per quello che resta. */
export const plaster = (h: Health): Health => (plasterReady(h) ? { ...h, torti: h.torti - 1, calma: 0, cerotto: PLASTER_S } : h);

/** Una visita al giorno, e serve solo se non è già protetto. Il malato ha bisogno della pastiglia. */
export const visitReady = (h: Health, nowMs: number): boolean => !h.malato && !h.scudo && (!h.visita || dayKey(h.visita) !== dayKey(nowMs));
export const visited = (h: Health, nowMs: number): Health => (visitReady(h, nowMs) ? { ...h, scudo: true, visita: nowMs } : h);
/** Nella scheda, accanto al pulsante «Visita»: a che cosa serve, o quando torna. */
export const visitHint = (h: Health, nowMs: number): string => (h.scudo ? "Visita fatta: il prossimo spavento non conta."
  : visitReady(h, nowMs) ? "Una visita al giorno: dopo, il prossimo spavento non conta." : "La prossima visita è domani.");

/** Finita la visita: com'è adesso, detto da lui, e che da ora è protetto. Il gioco mette il nome al posto di {nome}. */
export function checkup(h: Health, now: { satiety: number; energy: number; happiness: number }): string {
  if (h.torti) {
    const min = Math.max(1, Math.ceil((FORGET_S - h.calma) / 60));
    return `Ho ancora ${h.torti === 1 ? "uno spavento" : `${h.torti} spaventi`}. ${plasterReady(h) ? "Un cerotto ne toglie uno" : `Con la calma ne passa uno fra ${min} ${min === 1 ? "minuto" : "minuti"}`}, {nome}. Il prossimo non conta.`;
  }
  const need = now.satiety < HUNGER_AT ? "Il cuore batte forte, ma mi serve la pappa, {nome}." : now.energy < HUNGER_AT ? "Il cuore batte piano piano: ho sonno, {nome}."
    : now.happiness < HUNGER_AT ? "Il cuore batte, ma gli mancano le coccole, {nome}." : "Il cuore batte forte: sto bene, {nome}!";
  return `${need} Il prossimo spavento non conta.`;
}

/** Presa la pastiglia: sta bene e i torti sono dimenticati. */
export const cured = (h: Health): Health => afresh(h);

const clock = (secs: number): string => { const s = Math.max(0, Math.ceil(secs)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
/** «2:35»: quanto resta per recuperare. */
export const debtClock = (h: Pick<Health, "ritardo">): string => clock(DEBT_S - h.ritardo);
/** Accanto ai pallini degli spaventi: che cosa fa il cerotto, o quando torna. */
export const plasterHint = (h: Health): string => (plasterReady(h) ? "Il cerotto ne toglie uno" : `Cerotto fra ${clock(h.cerotto)}`);
