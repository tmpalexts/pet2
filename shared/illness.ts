// Salute del peluche: spaventi, cure e riposo. Regole pure condivise.
// La pastiglia è gratuita e non genera debiti; i campi di debito legacy restano leggibili.
// I vecchi riposi obbligatori vengono chiusi alla prima lettura.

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
/** Dopo queste pastiglie il peluche deve recuperare dormendo, senza azioni. */
export const PILL_REST_COUNT = 3;
export const PILL_REST_S = 30 * 60;
export const PILL_REST_MS = PILL_REST_S * 1000;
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
  /** pastiglie presi dall'ultimo recupero: al terzo arriva il sonno obbligatorio */
  pills: number;
  /** epoch ms in cui finisce il recupero di 30 minuti (0 = nessun recupero) */
  riposo: number;
  /** Identificativo opzionale del ciclo di pastiglie: distingue una sync del ciclo vecchio
      dalla prima pastiglia del ciclo successivo. Assente nei salvataggi precedenti. */
  ciclo?: number;
}

/** Il punteggio da recuperare dopo la pastiglia: quanti punti mancano e quante volte è scaduto il tempo. */
export interface Owed { left: number; late: number }

export const healthy = (): Health => ({ torti: 0, calma: 0, fame: 0, malato: null, ritardo: 0, cerotto: 0, scudo: false, visita: 0, pills: 0, riposo: 0 });
/** Tutto dimenticato, ma visita e il conto delle pastiglie restano quelli del recupero. */
const afresh = (h: Health): Health => ({
  ...healthy(), scudo: h.scudo, visita: h.visita, pills: h.pills, riposo: h.riposo,
  ...(h.ciclo ? { ciclo: h.ciclo } : {}),
});

export function parseHealth(raw: unknown): Health {
  const o = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const num = (k: string, max: number) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? Math.min(max, Math.max(0, o[k] as number)) : 0);
  const health: Health = {
    torti: Math.floor(num("torti", WRONGS_TO_ILL - 1)), calma: num("calma", FORGET_S), fame: num("fame", HUNGER_S),
    malato: o.malato === "fame" || o.malato === "volo" || o.malato === "rabbia" ? o.malato : null,
    ritardo: num("ritardo", DEBT_S), cerotto: num("cerotto", PLASTER_S),
    scudo: o.scudo === true, visita: Math.floor(num("visita", 8.64e15)),
    pills: Math.floor(num("pills", PILL_REST_COUNT)), riposo: num("riposo", 8.64e15),
  };
  if (typeof o.ciclo === "number" && Number.isFinite(o.ciclo) && o.ciclo > 0) health.ciclo = Math.floor(o.ciclo);
  return health;
}

/** Un torto: al terzo si ammala. Chi è già malato non può stare peggio; dopo la visita il primo non conta. */
export function wrong(h: Health, cause: IllCause, nowMs?: number): Health {
  const base = nowMs === undefined ? h : finishRecovery(h, nowMs);
  if (base.malato || (nowMs === undefined ? base.riposo > 0 : recoveryActive(base, nowMs))) return h;
  if (base.scudo) return { ...base, scudo: false, calma: 0 };
  const torti = base.torti + 1;
  return torti >= WRONGS_TO_ILL ? { ...afresh(base), malato: cause } : { ...base, torti, calma: 0 };
}

/** Quanto manca alla scadenza quando il peluche lo ricorda. */
export const REMIND_S = 60;
export type HealthNews = "hungry" | "ill" | "late" | "soon" | null;

/** Passano `s` secondi insieme. `owed`: c'è un punteggio da recuperare e il castigo può ancora crescere. */
export function tickHealth(h: Health, s: number, now: { satiety: number; owed: boolean; wallMs?: number }): { health: Health; news: HealthNews } {
  /* Il recupero usa l'orologio reale: qui non si conta il tempo "insieme" e non si ammala di nuovo. */
  if (now.wallMs !== undefined) h = finishRecovery(h, now.wallMs);
  const resting = now.wallMs === undefined ? h.riposo > 0 : recoveryActive(h, now.wallMs);
  if (h.malato || resting || s <= 0) return { health: h, news: null };
  const next = { ...h, calma: h.torti ? h.calma + s : 0, cerotto: Math.max(0, h.cerotto - s) };
  if (next.calma >= FORGET_S) { next.torti -= 1; next.calma = 0; }
  next.ritardo = 0; /* i vecchi timer non producono più penalità */
  next.fame = now.satiety < HUNGER_AT ? h.fame + s : 0;
  if (next.fame >= HUNGER_S) return { health: { ...afresh(next), malato: "fame" }, news: "ill" };
  return { health: next, news: h.fame < HUNGER_S / 2 && next.fame >= HUNGER_S / 2 ? "hungry" : null };
}

/** Il cerotto serve solo a chi ha un torto addosso e non è già malato. */
export const plasterReady = (h: Health, nowMs?: number): boolean => {
  const base = nowMs === undefined ? h : finishRecovery(h, nowMs);
  return !base.malato && (nowMs === undefined ? !base.riposo : !recoveryActive(base, nowMs)) && base.torti > 0 && base.cerotto === 0;
};
/** Messo il cerotto: un torto in meno, e la calma ricomincia per quello che resta. */
export const plaster = (h: Health, nowMs?: number): Health => {
  const base = nowMs === undefined ? h : finishRecovery(h, nowMs);
  return plasterReady(base, nowMs) ? { ...base, torti: base.torti - 1, calma: 0, cerotto: PLASTER_S } : base;
};

/** Una visita al giorno, e serve solo se non è già protetto. Il malato ha bisogno della pastiglia. */
export const visitReady = (h: Health, nowMs: number): boolean => {
  const base = finishRecovery(h, nowMs);
  return !base.malato && !recoveryActive(base, nowMs) && !base.scudo && (!base.visita || dayKey(base.visita) !== dayKey(nowMs));
};
export const visited = (h: Health, nowMs: number): Health => {
  const base = finishRecovery(h, nowMs);
  return visitReady(base, nowMs) ? { ...base, scudo: true, visita: nowMs } : base;
};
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

/** Presa la pastiglia: sta bene e i torti sono dimenticati; il conto delle pastiglie resta. */
export const cured = (h: Health): Health => afresh(h);

/** Il recupero è attivo solo prima del timestamp salvato: funziona anche a pagina chiusa. */
export const recoveryActive = (h: Health, nowMs: number): boolean => h.riposo > nowMs;
/** Un reset completo tocca tutti i peluche: blocca anche un recovery di quello non attivo. */
export function anyRecoveryActive(
  world: { salute?: Partial<Record<"nina" | "buddy" | "cookie", Health>> } | null | undefined,
  nowMs: number,
): boolean {
  return (["nina", "buddy", "cookie"] as const).some((pet) => recoveryActive(world?.salute?.[pet] ?? healthy(), nowMs));
}
/** Migra anche i vecchi riposi ancora attivi: non sono più obbligatori. */
export function finishRecovery(h: Health, _nowMs: number): Health {
  return h.riposo ? { ...h, riposo: 0, pills: 0 } : h;
}
/** Una cura gratuita guarisce senza imporre un sonno a tempo. */
export function takePill(h: Health, nowMs: number): Health {
  const base = finishRecovery(h, nowMs);
  if (!base.malato) return base;
  const ciclo = Math.max(Number.isFinite(nowMs) ? Math.floor(nowMs) : 0, (base.ciclo ?? 0) + 1);
  return { ...cured(base), pills: 0, riposo: 0, ...(ciclo > 0 ? { ciclo } : {}) };
}
/** Una copia precedente non può riattivare il riposo legacy o annullare una cura più recente. */
export function mergeHealthForSync(saved: Health, incoming: Health, nowMs: number): Health {
  const oldRest = saved.riposo > 0, incomingRest = incoming.riposo > 0;
  const current = finishRecovery(saved, nowMs), next = finishRecovery(incoming, nowMs);
  const previousCycle = current.ciclo ?? 0, incomingCycle = next.ciclo ?? 0;
  if (previousCycle !== incomingCycle) return previousCycle > incomingCycle ? current : next;
  if (incomingRest && !oldRest) return current;
  return next;
}

/** Tempo rimanente in ms; utile alla scheda e ai test. */
export const recoveryLeft = (h: Health, nowMs: number): number => Math.max(0, h.riposo - nowMs);
/** «29:59» oppure «0:00»: il tempo reale del recupero, senza confonderlo con i minuti insieme. */
export function recoveryClock(h: Health, nowMs: number): string {
  const seconds = Math.ceil(recoveryLeft(h, nowMs) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const clock = (secs: number): string => { const s = Math.max(0, Math.ceil(secs)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
/** «2:35»: quanto resta per recuperare. */
export const debtClock = (h: Pick<Health, "ritardo">): string => clock(DEBT_S - h.ritardo);
/** Accanto ai pallini degli spaventi: che cosa fa il cerotto, o quando torna. */
export const plasterHint = (h: Health): string => (plasterReady(h) ? "Il cerotto ne toglie uno" : `Cerotto fra ${clock(h.cerotto)}`);
