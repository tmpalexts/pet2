import { parseWorld, type WorldState } from "./homeWorld";
// Mente animale del peluche (v22): bisogni interiori che evolvono anche a pagina chiusa,
// irritazione reale (si arrabbia se maltrattato, si calma con tempo e cure), fiducia appresa
// e memoria delle abitudini dell'umano (a quale ora di solito passa a trovarlo).
//
// Regole di design:
// - Nessuna morte, nessuna punizione permanente: l'ira è un'emozione che passa, non una penalità.
// - Il tempo lontano fa crescere la nostalgia (coccole, noia) con soffitti morbidi, e fa scendere
//   sazietà/energia/felicità fino a pavimenti di conforto (vedi server/src/domain/needs.ts).
// - Il trattamento ruvido pesa di più se la fiducia è bassa; le cure gentili ricostruiscono fiducia.
//
// Funzioni pure: nessun DOM, nessun I/O, nessun Date.now(). Usate identiche da client (simulazione
// in tempo reale) e server (tempo trascorso e persistenza in `pet_profile_state.mind_json`).

export interface AnimalMind {
  /** 0..100: noia. Cresce quando nessuno gioca con lui, cala giocando (pappa e coccole non bastano). */
  noia: number;
  /** 0..100: curiosità verso la stanza e le novità. */
  curiosita: number;
  /** 0..100: desiderio di coccole e vicinanza. */
  coccole: number;
  /** 0..100: irritazione. Sopra ANGER_AT può arrabbiarsi; sopra GRUMPY_AT è scontroso. */
  irritazione: number;
  /** 0..100: fiducia verso l'umano. Cure gentili la alzano, maltrattamenti la abbassano. */
  fiducia: number;
  /** 0..100: pulizia del pelo. Scende con il tempo e sale solo con una cura vera di chi gioca. */
  pelo: number;
  /** 24 pesi, uno per ora locale: quante volte l'umano è passato a quell'ora (decadono piano). */
  abitudini: number[];
  /** Epoch ms dell'ultimo passaggio dell'umano (0 = mai). */
  ultimaVisitaMs: number;
  /** Epoch ms dell'ultima volta che si è arrabbiato (0 = mai). */
  ultimaRabbiaMs: number;
  /** Generazione persistente della mente: cambia solo al reset, per respingere sync obsolete. */
  syncEpoch?: number;
  /** v23: mondo della casa (oggetti, sporco, rabbia da bisogni, crescita). Opzionale per retrocompatibilità. */
  mondo?: WorldState;
}

export type MindEvent =
  | "liftRepeat"      /* sollevato più volte di fila */
  | "liftWhileAngry"  /* sollevato mentre è già irritato */
  | "angerPassed"     /* la barra della rabbia si è svuotata: nessuna tensione resta */
  | "wakeAbrupt"      /* svegliato prima di essersi riposato */
  | "tapRepeat"       /* toccato di continuo */
  | "gentle"          /* coccola lenta, carezza o cuddle */
  | "feed"            /* pappa */
  | "groom"           /* spazzolatura fatta insieme: chi gioca si prende cura del pelo */
  | "play"            /* gioco */
  | "overfill"        /* insiste con pappa/coccole quando è già al massimo */
  | "mischief"        /* ha fatto un dispetto: un oggetto è caduto */
  | "repair"          /* il giocatore ha rimesso a posto: fiducia e calma */
  | "angryEpisodeEnd" /* il momento di rabbia è passato: sfogo, tensione in parte scaricata */;

/** Da qui in su si annoia: si vede, lo dice, e il Cuore scende più in fretta. */
export const BORED_AT = 60;
/** Punti di noia al minuto: insieme senza giocare, da solo, mentre dorme (scende). Da solo si ferma a `BORED_ALONE_MAX`. */
export const BORE_PER_MIN = Object.freeze({ together: 3, away: 0.6, asleep: 1 });
/** Il pelo si sporca lentamente: la cura resta un compito da fare insieme, non una punizione. */
export const COAT_PER_MIN = Object.freeze({ together: 0.08, away: 0.2, asleep: 0.02 });
export const BORED_ALONE_MAX = 80;
/** Sotto questa soglia il peluche chiede gentilmente la spazzolatura, senza rimproveri. */
export const COAT_WISH_THRESHOLD = 55;
/** Il pelo non è una punizione: resta sempre entro un pavimento di comfort. */
export const COAT_COMFORT_FLOOR = 25;
export const ANGER_AT = 60;
export const GRUMPY_AT = 35;
/** Punti al minuto con cui sbollisce da solo finché è scontroso: da furioso a tranquillo in circa sei minuti. */
export const COOL_PER_MIN = 8;
/** Insistere con pappa e coccole quando è pieno lo fa arrabbiare, ma non oltre questo punto: gli passa in un paio di minuti. */
export const OVERFILL_MAX = 70;
/** Tetto di sicurezza per un singolo avanzamento (due settimane): evita salti assurdi da dati corrotti. */
const MAX_ADVANCE_MIN = 60 * 24 * 14;
export const MIND_TYPICAL_VISIT_GAP_MS = 2 * 60 * 60 * 1000;

export const MIND_DEFAULTS = Object.freeze({ noia: 25, curiosita: 40, coccole: 35, irritazione: 0, fiducia: 60, pelo: 78 });

export type MindMood = "dorme" | "arrabbiata" | "scontrosa" | "coccole" | "annoiata" | "serena";

function clamp100(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v));
}

function towards(v: number, target: number, delta: number): number {
  if (v < target) return Math.min(target, v + delta);
  return Math.max(target, v - delta);
}

/** L'irritazione scende in fretta finché è scontroso, poi con il passo lento della situazione (`slow`, punti al minuto). */
function coolDown(irr: number, minutes: number, slow: number): number {
  if (irr <= GRUMPY_AT || slow >= COOL_PER_MIN) return towards(irr, 0, slow * minutes);
  const fast = Math.min(minutes, (irr - GRUMPY_AT) / COOL_PER_MIN);
  return towards(irr - fast * COOL_PER_MIN, 0, slow * (minutes - fast));
}

function cloneHours(h: readonly number[]): number[] {
  return Array.from({ length: 24 }, (_, i) => Math.max(0, Number(h[i]) || 0));
}

export function createMind(nowMs: number, previousSyncEpoch?: number): AnimalMind {
  const previous = typeof previousSyncEpoch === "number" && Number.isFinite(previousSyncEpoch) ? Math.floor(previousSyncEpoch) : 0;
  const epoch = Math.max(Math.floor(nowMs), previous > 0 ? previous + 1 : 0);
  return {
    noia: MIND_DEFAULTS.noia,
    curiosita: MIND_DEFAULTS.curiosita,
    coccole: MIND_DEFAULTS.coccole,
    irritazione: MIND_DEFAULTS.irritazione,
    fiducia: MIND_DEFAULTS.fiducia,
    pelo: MIND_DEFAULTS.pelo,
    abitudini: new Array<number>(24).fill(0),
    /* 0 = mai: applyVisit è l'unico evento che registra un passaggio reale. */
    ultimaVisitaMs: 0,
    ultimaRabbiaMs: 0,
    ...(epoch > 0 ? { syncEpoch: epoch } : {}),
  };
}

/** Quanto le sgarbate pesano su di lui: fiducia bassa = più sensibile (0.8..1.25). */
export function sensitivity(m: Pick<AnimalMind, "fiducia">): number {
  const raw = 1.25 - m.fiducia / 200;
  return Math.max(0.8, Math.min(1.25, raw));
}

/** Quanto è atteso il passaggio dell'umano a quest'ora (0..1), dedotto dalle abitudini apprese. */
export function attesaOra(m: Pick<AnimalMind, "abitudini">, hour: number): number {
  const h = Math.floor(((hour % 24) + 24) % 24);
  let max = 0;
  for (const v of m.abitudini) if (v > max) max = v;
  if (max <= 0) return 0;
  return Math.max(0, Math.min(1, (m.abitudini[h] ?? 0) / max));
}

/**
 * Fa avanzare la mente di `minutes` minuti.
 * - dorme: noia e curiosità si calmano, l'irritazione si scarica in fretta, il desiderio di coccole cala piano.
 * - presente (schermata viva): bisogni salgono con calma.
 * - assente: nostalgia e noia crescono fino a soffitti morbidi (80–85).
 * In ogni caso la rabbia sbollisce da sola in pochi minuti (vedi `coolDown`).
 */
export function advanceMind(
  m: AnimalMind,
  minutes: number,
  opts: { sleeping: boolean; present: boolean; hour?: number },
): AnimalMind {
  const min = Math.max(0, Math.min(MAX_ADVANCE_MIN, Number.isFinite(minutes) ? minutes : 0));
  const base: AnimalMind = {
    ...m,
    noia: clamp100(m.noia),
    curiosita: clamp100(m.curiosita),
    coccole: clamp100(m.coccole),
    irritazione: clamp100(m.irritazione),
    fiducia: clamp100(m.fiducia),
    pelo: clamp100(m.pelo ?? MIND_DEFAULTS.pelo),
    abitudini: cloneHours(m.abitudini),
    mondo: m.mondo,
  };
  if (min <= 0) return base;

  const decayedHabits = base.abitudini.map((v) => v * Math.exp(-min / (60 * 24 * 14)));
  let next: AnimalMind;

  if (opts.sleeping) {
    next = {
      ...base,
      noia: towards(base.noia, 10, BORE_PER_MIN.asleep * min),
      curiosita: towards(base.curiosita, 30, 0.3 * min),
      coccole: towards(base.coccole, 40, 0.2 * min),
      irritazione: coolDown(base.irritazione, min, 4),
      pelo: towards(base.pelo, COAT_COMFORT_FLOOR, COAT_PER_MIN.asleep * min),
    };
  } else if (opts.present) {
    next = {
      ...base,
      noia: clamp100(base.noia + BORE_PER_MIN.together * min),
      curiosita: clamp100(base.curiosita + 0.25 * min),
      coccole: clamp100(base.coccole + 0.35 * min),
      irritazione: coolDown(base.irritazione, min, 0.5),
      fiducia: towards(base.fiducia, 60, 0.01 * min),
      pelo: towards(base.pelo, COAT_COMFORT_FLOOR, COAT_PER_MIN.together * min),
    };
  } else {
    // Assenza: non è una punizione. Sente la mancanza (coccole), si annoia con calma, si calma da solo.
    const attesa = opts.hour === undefined ? 0 : attesaOra(base, opts.hour);
    const growNoia = base.noia < BORED_ALONE_MAX ? Math.min(BORED_ALONE_MAX, base.noia + BORE_PER_MIN.away * min) : base.noia;
    const growCur = base.curiosita < 70 ? Math.min(70, base.curiosita + 0.2 * min) : base.curiosita;
    const growCoc = base.coccole < 85
      ? Math.min(85, base.coccole + (0.4 + 0.3 * attesa) * min)
      : base.coccole;
    next = {
      ...base,
      noia: growNoia,
      curiosita: growCur,
      coccole: growCoc,
      irritazione: coolDown(base.irritazione, min, 1),
      fiducia: towards(base.fiducia, 60, 0.02 * min),
      pelo: towards(base.pelo, COAT_COMFORT_FLOOR, COAT_PER_MIN.away * min),
    };
  }
  next.abitudini = decayedHabits;
  return next;
}

/** Il passaggio dell'umano: aggiorna le abitudini e, dopo un'assenza lunga, dice «ti aspettavo». */
export function applyVisit(m: AnimalMind, nowMs: number, hour: number): AnimalMind {
  const h = Math.floor(((hour % 24) + 24) % 24);
  const gap = m.ultimaVisitaMs > 0 ? nowMs - m.ultimaVisitaMs : 0;
  const habits = cloneHours(m.abitudini);
  habits[h] = Math.min(50, (habits[h] ?? 0) + 1);
  const missed = gap >= MIND_TYPICAL_VISIT_GAP_MS;
  return {
    ...m,
    abitudini: habits,
    ultimaVisitaMs: nowMs,
    coccole: missed ? clamp100(m.coccole + 15) : clamp100(m.coccole),
  };
}

/** Applica un evento di trattamento. Le sgarbate pesano di più se la fiducia è bassa. */
export function applyMindEvent(m: AnimalMind, ev: MindEvent, nowMs: number): AnimalMind {
  const sens = sensitivity(m);
  let irr = m.irritazione;
  let fid = m.fiducia;
  let pelo = m.pelo ?? MIND_DEFAULTS.pelo;
  let noia = m.noia;
  let curiosita = m.curiosita;
  let coccole = m.coccole;
  switch (ev) {
    case "liftRepeat":
      irr += 12 * sens; fid -= 1.5 * sens; break;
    case "liftWhileAngry":
      irr += 14 * sens; fid -= 3 * sens; break;
    case "wakeAbrupt":
      irr += 10 * sens; fid -= 2.5 * sens; break;
    case "tapRepeat":
      irr += 7 * sens; fid -= 1 * sens; break;
    case "gentle":
      irr -= 14 + (m.irritazione >= GRUMPY_AT ? 6 : 0);
      fid += 2.5;
      coccole = Math.max(0, coccole - 35);
      noia = Math.max(0, noia - 5);
      break;
    case "feed":
      irr -= 6; fid += 1; break;
    case "groom":
      /* La spazzolatura è una cura gentile fatta da chi gioca: pulisce il pelo e rafforza il legame. */
      pelo += 38; fid += 2; irr -= 8; coccole = Math.max(0, coccole - 10); break;
    case "mischief":
      irr += 6 * sens; fid -= 1.5 * sens; break;
    case "repair":
      irr -= 4; fid += 2; break;
    case "overfill":
      /* insiste a dare pappa/coccole quando è già pieno: non è un danno, ma è fastidioso e perde fiducia */
      irr = Math.max(irr, Math.min(OVERFILL_MAX, irr + 16 * sens)); fid -= 2 * sens; break;
    case "play":
      /* la noia e la curiosità calano giocando davvero (engine), qui solo serenità e fiducia */
      irr -= 5; fid += 1; break;
    case "angerPassed":
      irr = Math.min(irr, GRUMPY_AT - 15); break;
    case "angryEpisodeEnd":
      irr -= 15; break;
  }
  const newIrr = clamp100(irr);
  const crossedAnger = m.irritazione < ANGER_AT && newIrr >= ANGER_AT;
  return {
    ...m,
    noia: clamp100(noia),
    curiosita: clamp100(curiosita),
    coccole: clamp100(coccole),
    irritazione: newIrr,
    fiducia: clamp100(fid),
    pelo: clamp100(pelo),
    ultimaRabbiaMs: crossedAnger ? nowMs : m.ultimaRabbiaMs,
  };
}

/** Il peluche rifiuta di farsi prendere in braccio solo quando è davvero arrabbiato e sveglio. */
export function rifiutaPresa(m: Pick<AnimalMind, "irritazione">, sleeping: boolean): boolean {
  return !sleeping && m.irritazione >= ANGER_AT;
}

export function mindMood(m: Pick<AnimalMind, "irritazione" | "coccole" | "noia">, sleeping: boolean): MindMood {
  if (sleeping) return "dorme";
  if (m.irritazione >= ANGER_AT) return "arrabbiata";
  if (m.irritazione >= GRUMPY_AT) return "scontrosa";
  if (m.coccole >= 75) return "coccole";
  if (m.noia >= BORED_AT) return "annoiata";
  return "serena";
}

/** Legge in modo tollerante il JSON salvato (o un oggetto già parsato): valori sempre entro limiti. */
export function parseMind(raw: unknown, nowMs: number): AnimalMind {
  let obj: Record<string, unknown> = {};
  if (typeof raw === "string") {
    try {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") obj = p as Record<string, unknown>;
    } catch {
      obj = {};
    }
  } else if (raw && typeof raw === "object") {
    obj = raw as Record<string, unknown>;
  }
  const num = (k: string, fallback: number): number => {
    const v = obj[k];
    return typeof v === "number" && Number.isFinite(v) ? clamp100(v) : fallback;
  };
  const habitsRaw = Array.isArray(obj.abitudini) ? obj.abitudini : [];
  const habits = Array.from({ length: 24 }, (_, i) => {
    const v = habitsRaw[i];
    return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(50, v)) : 0;
  });
  const ts = (k: string): number => {
    const v = obj[k];
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  };
  const base = createMind(nowMs);
  const syncEpoch = ts("syncEpoch");
  return {
    noia: num("noia", base.noia),
    curiosita: num("curiosita", base.curiosita),
    coccole: num("coccole", base.coccole),
    irritazione: num("irritazione", base.irritazione),
    fiducia: num("fiducia", base.fiducia),
    pelo: num("pelo", base.pelo),
    abitudini: habits,
    /* Un campo assente nei legacy non prova una visita precedente:
       non trasformiamo il tempo di lettura in un falso ritorno. */
    ultimaVisitaMs: ts("ultimaVisitaMs"),
    ultimaRabbiaMs: ts("ultimaRabbiaMs"),
    /* Nei salvataggi legacy resta assente: non inventiamo una generation a ogni lettura. */
    ...(syncEpoch > 0 ? { syncEpoch } : {}),
    mondo: parseWorld(obj.mondo, nowMs),
  };
}

export function serializeMind(m: AnimalMind): string {
  /* `ultimaVisitaMs=0` indica «mai»: per un mondo nuovo serve ancora un
     timestamp valido, senza leggere l'orologio nel modulo puro. */
  const worldTimestamp = m.syncEpoch || m.ultimaVisitaMs || m.mondo?.primoGiornoMs || 0;
  return JSON.stringify(parseMind(m, worldTimestamp));
}

/**
 * Nuova giornata (reset «ricomincia la giornata»): bisogni e irritazione tornano al punto di partenza,
 * ma fiducia e abitudini restano: la memoria di come vi trattate non si cancella con un reset del giorno.
 */
export function resetDayMind(m: AnimalMind, nowMs: number): AnimalMind {
  return {
    /* Anche il reset della giornata invalida le sync partite prima di esso.
       La casa resta, ma la generation cambia: così una copia vecchia non può
       reintrodurre needs o un recovery già chiuso. */
    ...createMind(nowMs, m.syncEpoch ?? m.ultimaVisitaMs),
    fiducia: clamp100(m.fiducia),
    pelo: clamp100(m.pelo ?? MIND_DEFAULTS.pelo),
    abitudini: cloneHours(m.abitudini),
    /* Il reset non è una visita: la prossima applyVisit la registrerà da zero. */
    ultimaVisitaMs: 0,
    ultimaRabbiaMs: m.ultimaRabbiaMs,
    mondo: m.mondo, /* la casa resta: il reset giornaliero non tocca oggetti, sporco, stelle */
  };
}
