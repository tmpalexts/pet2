/* Sessioni di gioco e bisogni a tempo (v23, interattive dalla v27). Modulo PURO: nessun DOM, nessun React.
 * Ogni modalità è una piccola macchina a stati: il motore (update.ts) chiama stepSession ogni frame,
 * usa targetX/clip/speed per muovere il peluche e legge sess.prop per disegnare l'oggetto.
 * Tempi in secondi di simulazione (dt), quindi restano coerenti anche a basso fps.
 *
 * Il giocatore entra in scena con `world.pointer` (dito o mouse che passa) e `sess.tap` (tocco):
 * guadagna `punti`, perde `vite`. Chi guarda soltanto non guadagna e non perde niente. */

import { GAME_CATALOG, type GameId, type PetId } from "../../../../shared/gameCatalog";
import { DEFAULT_GAME_DIFFICULTY, difficultyAnticipation, difficultySpeed, difficultyTolerance, difficultyWindow, parseGameDifficulty, type GameDifficulty } from "../../../../shared/gameDifficulty";
import { tunnelOpening, TUNNEL_HOLE_IDS, TUNNEL_WIDTH, type TunnelHole } from "./tunnel";

export type SessionId = GameId | "bagno";

export type PlayPet = PetId;
export interface PlayMode { id: GameId; label: string; hint: string; rule: string; /** chi lo gioca; assente = tutti */ only?: readonly PlayPet[] }
const RULES: Record<GameId, { hint: string; rule: string }> = {
  agguato: { hint: "Muovi la preda e schiva il balzo", rule: "Muovi la piuma vicino al pavimento: quando salta, scappa!" },
  pallina: { hint: "Lanciala, poi riprendila", rule: "Trascina la palla e lasciala andare per lanciarla, poi tocca chi l'ha rubata!" },
  scatola: { hint: "Passa davanti e scappa", rule: "Passa davanti alla scatola e non farti prendere!" },
  corda: { hint: "Tiro alla fune con te", rule: "Quando la morde, muovi veloce avanti e indietro!" },
  farfalla: { hint: "Guida la farfalla in salvo", rule: "Abbassa la farfalla: al salto, falla volare via!" },
  nascondino: { hint: "Guarda i tre buchi del tunnel", rule: "Esce da un buco a caso: tocca il muso prima che si ritiri!" },
  riporto: { hint: "Lancia la stella e riprendila", rule: "Trascina la stella e lanciala lontano. Quando te la riporta, prendigliela!" },
  acqua: { hint: "Asciuga prima che ci passi sopra", rule: "Strofina l'acqua finché sparisce. Se si avvicina, un tocco e scappa via!" },
  capricciosa: { hint: "Salva la tazza e il vaso dai dispetti", rule: "Quando alza la zampa, passa lì davanti: il dispetto sfuma!" },
  rosicchia: { hint: "Scambia la pantofola con il suo osso", rule: "Quando annusa la pantofola, toccala: la scambi con il suo osso. L'osso invece lascialo a lui!" },
};
/** Modalità selezionabili dal giocatore (il bagno è automatico, non scelto). `rule` è la regola mostrata durante il gioco. */
export const PLAY_SESSION_MODES: PlayMode[] = GAME_CATALOG.map((g) => ({ ...g, ...RULES[g.id] }));
/** I giochi di un personaggio: Buddy non ribalta le cose della stanza, rosicchia. */
export const modesFor = (pet: PlayPet): PlayMode[] => PLAY_SESSION_MODES.filter((m) => !m.only || m.only.includes(pet));

export type SessionClip = "walk" | "run" | "stalk" | "crouch" | "leap" | "bat" | "playbow" | "hide" | "idle" | "chew" | "potty" | "tug";

export interface SessionProp {
  kind: "ball" | "star" | "lure" | "box" | "rope" | "butterfly" | "puddle" | "bone" | "slipper" | "tunnel" | "none";
  /** posizione orizzontale in px dello stage */
  x: number;
  /** altezza sopra il suolo in px */
  y: number;
}

/** Dito o mouse sulla scena: `h` è l'altezza sopra il pavimento, `age` i secondi dall'ultimo movimento. */
export interface SessionPointer { x: number; h: number; age: number; /** dito appoggiato o tasto premuto */ down?: boolean }

/** Oggetto vero della stanza (tazza, vaso): la Capricciosa ribalta questi e non ne porta altri. */
export interface SessionObject { id: string; x: number; up: boolean }

export interface SessionWorld {
  /** larghezza del peluche in px: tutte le distanze di gioco sono proporzionali */
  petW?: number;
  pointer?: SessionPointer | null;
  objects?: readonly SessionObject[];
}

export type SessionOutcome = "vinta" | "persa" | "pari";
export const PUNTI_META = 5;
export const VITE_MAX = 3;

/** Impronta sul tappeto. `near`: le due file di zampe, una più vicina e una più lontana. */
export interface PawPrint { x: number; dir: 1 | -1; near: boolean }

interface Arc { x0: number; x1: number; h: number; t: number; dur: number; /** altezza di partenza (la palla lasciata dalla mano) */ y0?: number }

export interface SessionState {
  id: SessionId;
  /** tempo trascorso nella sessione (secondi di simulazione) */
  t: number;
  phase: string;
  timer: number;
  prop: SessionProp;
  carrying: boolean;
  /** prese e giri riusciti AL PELUCHE (anche se il giocatore guarda soltanto) */
  score: number;
  /** oggetti della stanza ribaltati (capricciosa) */
  danni: number;
  cycle: number;
  /** punti, vite e serie del GIOCATORE */
  punti: number;
  vite: number;
  serie: number;
  /** quanta acqua resta per terra, 1..0 (acqua) */
  wet?: number;
  /** impronte sporche lasciate in giro (acqua): posizione, verso del passo e zampa */
  prints?: readonly PawPrint[];
  /** istante (t) in cui è comparsa la pozzanghera (acqua) */
  born?: number;
  /** da che parte sta chi tira (corda) */
  side?: 1 | -1;
  /** uscita scelta automaticamente per il giro di Nascondino */
  tunnelHole?: TunnelHole;
  esito?: SessionOutcome;
  /** portafortuna (giocattolo speciale sbloccato): true = pronto, false = già usato, assente = non ce l'ha */
  scudo?: boolean;
  /** ultimo istante (t) in cui il giocatore ha mosso il dito o toccato */
  lastInput?: number;
  /** tocco del giocatore, consumato al passo successivo */
  tap?: { x: number; h: number } | null;
  /** barra 0..1 da mostrare (tiro alla fune, obiettivo che si spegne, tempo per riprendere la pallina…) */
  gauge?: number;
  /** balzo del peluche in corso */
  leap?: (Arc & { hit: boolean }) | null;
  /** volo della pallina lanciata */
  toss?: Arc | null;
  /** palla in mano al giocatore: da dove l'ha presa, quando e quanto l'ha mossa */
  grip?: { from: "floor" | "mouth"; t0: number; moved: number } | null;
  /** oggetto della stanza preso di mira (capricciosa) */
  targetObj?: string;
  /** com'è finito l'ultimo giro (rosicchia) */
  giro?: "scambio" | "lasciato" | "preso" | "tirato";
  /** istante (t) dell'ultimo tocco (rosicchia): i tocchi a raffica non valgono */
  tapAt?: number;
  lastSaved?: string;
  /** il giocatore era già lì all'inizio del momento buono (capricciosa), o l'ultimo oggetto era l'osso (rosicchia) */
  flag?: boolean;
  pull?: number;
  flee?: number;
  fleeAt?: number;
  far?: boolean;
  ptrX?: number;
  ptrV?: number;
  ptrH?: number;
  ptrVh?: number;
  life?: number;
  /* rilevazione di blocco: se il peluche non si muove più il bersaglio è considerato raggiunto */
  stillFor?: number;
  lastPetX?: number;
  /** istante (t) dell'ultimo balzo sulla farfalla: niente raffiche */
  lastCatch?: number;
  /** livello scelto per questa partita; assente nei salvataggi vecchi = Normale */
  difficulty?: GameDifficulty;
}

export interface SessionTick {
  sess: SessionState;
  targetX: number;
  clip: SessionClip;
  speed: number;
  /** punto da guardare quando il peluche è fermo */
  faceX?: number;
  /** durante un balzo la posizione la decide l'arco, non la corsa */
  air?: { x: number; lift: number; k: number; dir: 1 | -1 };
  /** muso sempre da questa parte, anche se il corpo si sposta dall'altra (tiro alla fune) */
  hold?: 1 | -1;
  /** eventi del frame: il motore li traduce in suoni, bolle e mente */
  events: SessionEvent[];
}

export type SessionEvent =
  | "grab" | "drop" | "pounce" | "hide" | "splash" | "knock" | "bark" | "done"
  /* pipì: gli scappa, si accuccia, ha fatto */
  | "hurry" | "bathroom" | "relief"
  | "throw" | "alert" | "nothing" | "slip"
  /* acqua: ne ha rovesciata altra; un tocco lo ha fatto tornare indietro */
  | "spill" | "shoo"
  /* esiti per il giocatore */
  | "point" | "miss" | "heart"
  /** il portafortuna ha salvato un cuore */
  | "saved";

const SESSION_MAX_S = 75;
/** oltre questi secondi senza muovere il dito il giocatore sta guardando, non giocando */
const ACTIVE_S = 4;
const CHEW_ACTIVE_S = 13;
/** Rosicchia: pausa minima prima di un tocco buono, quanto dura una rosicchiata e a che distanza ha l'oggetto fra le zampe */
const CHEW_TAP_GAP_S = 0.45;
const CHEW_S = 2.3;
const CHEW_REACH = 0.36;
/** se nessuno la lancia, dopo questi secondi la fa partire da solo: con il dito in scena aspetta sempre te */
const THROW_WAIT_S = 5;
const DEFAULT_PET_W = 86;
/** Acqua: secondi prima che arrivi alla pozzanghera, quanto bisogna strofinare (larghezze del peluche) e passo delle impronte */
const WADE_S = 3.1;
const RUB_NEED = 12;
const PRINT_GAP = 0.4;
export const PRINTS_MAX = 16;
/** quanto resta accucciato sul tappetino */
const BATHROOM_S = 4.2;

/* numeri pseudo-casuali deterministici dal ciclo (niente Math.random: test ripetibili) */
function frac(n: number): number {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* Hash intero deterministico: a differenza di Math.random i test e i salvataggi
   restano ripetibili, ma le tre uscite non seguono una sequenza predeterminata. */
function hash01(n: number): number {
  let x = (Math.floor(n) + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

/** Uscita automatica del giro: inizio, centro o fine, senza scelta del giocatore. */
export function tunnelHoleForCycle(cycle: number): TunnelHole {
  const index = Math.floor(hash01(cycle + 1) * TUNNEL_HOLE_IDS.length);
  return TUNNEL_HOLE_IDS[index] ?? "middle";
}

/** Il tunnel intero deve restare visibile; il peluche può comunque arrivare al suo centro. */
function tunnelSafeX(x: number, W: number, petW: number): number {
  const half = TUNNEL_WIDTH * petW / 2 + 8;
  return W <= half * 2 ? W / 2 : clampN(x, half, W - half);
}

/** Il corpo del peluche è disegnato dall'immagine della scatola: il motore visivo non deve disegnarlo due volte. */
export function isInsideBox(s: SessionState | null | undefined): boolean {
  return !!s && s.id === "scatola" && (s.phase === "inside" || s.phase === "ready");
}

/** Nel tunnel il corpo resta nascosto; solo durante «peek» il muso viene disegnato all'apertura. */
export function isHiddenInTunnel(s: SessionState | null | undefined): boolean {
  return !!s && s.id === "nascondino" && (s.phase === "hide" || s.phase === "peek");
}
export function isPeekingFromTunnel(s: SessionState | null | undefined): boolean {
  return !!s && s.id === "nascondino" && s.phase === "peek";
}

/**
 * La base del tunnel ha i fori opachi: fuori dal muso sbircia deve stare sopra
 * la canvas, così la sprite non si vede attraverso i buchi. Nel «peek» resta
 * dietro: il front layer ha i fori trasparenti e lascia vedere solo il muso.
 */
export function isTunnelBaseAbovePet(s: SessionState | null | undefined): boolean {
  return !!s && s.id === "nascondino" && s.prop.kind === "tunnel" && !isPeekingFromTunnel(s);
}

/** Pallina tenuta in bocca: solo Pallina, non Riporto. */
export function isBallInMouth(s: SessionState | null | undefined): boolean {
  return !!s && s.carrying && s.id === "pallina";
}

/** Stella tenuta in bocca: solo Riporto, con il proprio oggetto e la propria posa. */
export function isStarInMouth(s: SessionState | null | undefined): boolean {
  return !!s && s.carrying && s.id === "riporto";
}

/** L'oggetto è nel muso e non va disegnato due volte dal layer degli oggetti. */
export function isCarriedInMouth(s: SessionState | null | undefined): boolean {
  return isBallInMouth(s) || isStarInMouth(s);
}

/** Buddy ha l'osso o la pantofola fra le zampe: l'oggetto è già nel suo disegno. */
export function isChewing(s: SessionState | null | undefined): boolean {
  return !!s && s.id === "rosicchia" && s.phase === "chew";
}

/** Stelle del premio: una per ogni vita rimasta, solo se si vince. */
export function sessionStars(s: Pick<SessionState, "esito" | "vite">): number {
  return s.esito === "vinta" ? clampN(s.vite, 1, VITE_MAX) : 0;
}

export function startSession(id: SessionId, W: number, petX: number, lucky = false, difficulty: GameDifficulty = DEFAULT_GAME_DIFFICULTY): SessionState {
  const left = petX < W / 2;
  const level = parseGameDifficulty(difficulty);
  const base: SessionState = {
    id, t: 0, phase: "start", timer: 0, carrying: false, score: 0, danni: 0, cycle: 0,
    punti: 0, vite: VITE_MAX, serie: 0, difficulty: level, ...(lucky && id !== "bagno" ? { scudo: true } : {}),
    prop: { kind: "none", x: W / 2, y: 0 },
  };
  switch (id) {
    case "pallina":
      return { ...base, phase: "throw", timer: difficultyWindow(level, THROW_WAIT_S), prop: { kind: "ball", x: left ? W * 0.72 : W * 0.28, y: 0 } };
    case "riporto":
      return { ...base, phase: "throw", timer: difficultyWindow(level, THROW_WAIT_S), prop: { kind: "star", x: left ? W * 0.72 : W * 0.28, y: 0 } };
    case "agguato":
      return { ...base, phase: "stalk", prop: { kind: "lure", x: W * 0.7, y: 0 } };
    case "scatola":
      return { ...base, phase: "toBox", prop: { kind: "box", x: W * 0.5, y: 0 } };
    case "corda":
      return { ...base, phase: "swing", prop: { kind: "rope", x: W * 0.5, y: 0 } };
    case "farfalla":
      return { ...base, phase: "flutter", prop: { kind: "butterfly", x: W * 0.5, y: 120 } };
    case "nascondino":
      /* Il peluche va al tunnel; a ogni giro esce automaticamente da uno dei tre fori.
         Il seed iniziale dipende da posizione e schermo: la partita è ripetibile,
         ma non comincia sempre dall'uscita centrale. */
      return {
        ...base, phase: "toTunnel", timer: 8, tunnelHole: tunnelHoleForCycle(Math.floor(petX * 0.37 + W * 0.11)),
        prop: { kind: "tunnel", x: left ? W * 0.68 : W * 0.32, y: 0 },
      };
    case "acqua":
      return { ...base, phase: "wait", timer: 1.1, wet: 1, born: 0, prints: [], prop: { kind: "puddle", x: left ? W * 0.68 : W * 0.32, y: 0 } };
    case "capricciosa":
      return { ...base, phase: "plan" };
    case "rosicchia":
      return { ...base, phase: "plan", prop: { kind: "none", x: left ? W * 0.72 : W * 0.28, y: 0 } };
    case "bagno":
      return { ...base, phase: "toCorner", prop: { kind: "none", x: left ? W * 0.06 : W * 0.94, y: 0 } };
  }
}

/** Avanza una sessione di dt secondi. W = larghezza stage; petX/dir = posizione e direzione del peluche. */
export function stepSession(
  sess0: SessionState, dt: number, W: number, petX: number, dir: number,
  bounds: { min: number; max: number } = { min: 14, max: W - 14 },
  world: SessionWorld = {},
): SessionTick {
  const s: SessionState = { ...sess0, prop: { ...sess0.prop } };
  /* Salvataggi intermedi della vecchia Riporto usavano kind "ball": li
     convertiamo alla stella senza cambiare punteggio o fasi della partita. */
  if (s.id === "riporto" && s.prop.kind === "ball") s.prop.kind = "star";
  const petW = world.petW ?? DEFAULT_PET_W;
  const level = parseGameDifficulty(s.difficulty);
  s.difficulty = level;
  const pace = clampN(petW / DEFAULT_PET_W, 1, 2);
  const reactionWindow = (seconds: number) => difficultyWindow(level, seconds);
  const anticipation = (seconds: number) => difficultyAnticipation(level, seconds);
  const gameSpeed = (speed: number) => difficultySpeed(level, speed);
  const gestureTolerance = difficultyTolerance(level, 1);
  /* limiti reali della scena: il motore non lascia il peluche più vicino al bordo */
  const clampX = (x: number) => clampN(x, bounds.min, bounds.max);
  const events: SessionEvent[] = [];
  s.t += dt;
  s.timer -= dt;
  s.gauge = undefined;
  /* il motore può tenere il peluche più lontano dai bordi del previsto: se è fermo da un po' ed è
     vicino al bersaglio, il bersaglio è raggiunto (niente sessioni bloccate). */
  const moved = Math.abs(petX - (s.lastPetX ?? petX)) > 0.2;
  s.stillFor = moved ? 0 : (s.stillFor ?? 0) + dt;
  s.lastPetX = petX;
  const stuck = s.stillFor > 0.6;
  const near = (x: number, eps: number) => Math.abs(petX - x) <= eps || (stuck && Math.abs(petX - x) <= 60);

  /* --- giocatore --- */
  const tap = s.tap ?? null;
  s.tap = null;
  const ptr = world.pointer && (world.pointer.down || world.pointer.age < ACTIVE_S) ? world.pointer : null;
  const moving = !!ptr && ptr.age < 0.18;
  if (moving || tap || ptr?.down) s.lastInput = s.t;
  /* in Rosicchia lasciare stare l'osso è una mossa: chi non tocca per un giro sta comunque giocando */
  const active = s.t - (s.lastInput ?? -99) < (s.id === "rosicchia" ? CHEW_ACTIVE_S : ACTIVE_S);
  let travelled = 0;
  /* velocità un istante prima: chi lascia la palla spesso ha già fermato il dito in quel fotogramma */
  const lastV = { x: s.ptrV ?? 0, h: s.ptrVh ?? 0 };
  if (ptr) {
    /* velocità del dito, smussata; un salto improvviso (dito alzato e riappoggiato) non è velocità */
    const dx = s.ptrX === undefined ? 0 : ptr.x - s.ptrX;
    const jumped = Math.abs(dx) > petW * 1.6;
    travelled = jumped ? 0 : Math.abs(dx);
    const raw = jumped || dt <= 0 ? 0 : dx / dt;
    s.ptrV = (s.ptrV ?? 0) + (raw - (s.ptrV ?? 0)) * Math.min(1, dt * 14);
    s.ptrX = ptr.x;
    const dh = s.ptrH === undefined || jumped || Math.abs(ptr.h - s.ptrH) > petW * 1.6 || dt <= 0 ? 0 : (ptr.h - s.ptrH) / dt;
    s.ptrVh = (s.ptrVh ?? 0) + (dh - (s.ptrVh ?? 0)) * Math.min(1, dt * 14);
    s.ptrH = ptr.h;
  } else {
    s.ptrV = 0; s.ptrVh = 0;
    s.ptrX = undefined; s.ptrH = undefined;
  }
  const inZone = (p: { x: number; h: number } | null, x: number, rx: number, h: number) =>
    !!p && Math.abs(p.x - x) <= rx && p.h <= h && p.h >= -petW * 0.6;

  let targetX = petX;
  let clip: SessionClip = "idle";
  /* px al secondo reali, riferiti alla taglia da telefono: alla fine crescono con il peluche */
  let speed = 200;
  let faceX: number | undefined;
  let air: SessionTick["air"];
  let hold: SessionTick["hold"];

  const enter = (phase: string, timer = 0) => { s.phase = phase; s.timer = timer; };
  /* premio: punto, e ogni tre di fila torna un cuore */
  const win = (n = 1) => {
    if (!active) return;
    s.punti = Math.min(PUNTI_META, s.punti + n);
    s.serie += 1;
    events.push("point");
    if (s.serie % 3 === 0 && s.vite < VITE_MAX) { s.vite += 1; events.push("heart"); }
    if (s.punti >= PUNTI_META) s.esito = "vinta";
  };
  /* penalità: via un cuore e la serie riparte. Vale solo dentro il gioco: Legame e bisogni non scendono. */
  const lose = () => {
    if (!active) return;
    s.serie = 0;
    events.push("miss");
    if (s.scudo) { s.scudo = false; events.push("saved"); return; }
    s.vite -= 1;
    if (s.vite <= 0) s.esito = "persa";
  };

  /* --- balzo sul bersaglio: parte un po' in anticipo su chi si muove, poi non può più cambiare idea --- */
  const startLeap = (aimX: number, aimH: number, aimV = 0) => {
    const reach = Math.min(W * 0.42, petW * 3.4);
    const lead = clampN(aimV * 0.16, -petW * 0.9, petW * 0.9);
    s.leap = {
      x0: petX, x1: clampX(petX + clampN(aimX + lead - petX, -reach, reach)),
      /* più su di così non arriva: in alto c'è sempre una via di fuga, anche su uno schermo stretto */
      h: clampN(aimH - petW * 0.5, petW * 0.35, petW * 1.25),
      t: 0, dur: reactionWindow(Math.max(0.42, 0.58 - s.punti * 0.025)), hit: false,
    };
    events.push("pounce");
  };
  /** Avanza il balzo; `aim` è il bersaglio in questo istante. true = atterrato. */
  const flyLeap = (aim: { x: number; h: number } | null): boolean => {
    const L = { ...s.leap! };
    L.t += dt;
    const k = Math.min(1, L.t / L.dur);
    const x = L.x0 + (L.x1 - L.x0) * k;
    const lift = L.h * 4 * k * (1 - k);
    if (aim && k > 0.3 && Math.abs(aim.x - x) <= petW * 0.45 + 8 && Math.abs(aim.h - (lift + petW * 0.5)) <= petW * 0.55 + 8) L.hit = true;
    air = { x, lift, k, dir: L.x1 === L.x0 ? (dir < 0 ? -1 : 1) : L.x1 > L.x0 ? 1 : -1 };
    clip = "leap";
    s.leap = L;
    return k >= 1;
  };
  /** Fine del balzo: preso (cuore in meno), schivato (punto) o nessuno in gioco. Torna true se ha preso. */
  const settleLeap = (hasRival: boolean): boolean => {
    const hit = s.leap!.hit;
    s.leap = null;
    s.cycle += 1;
    if (hit) { s.score += 1; events.push("grab"); lose(); }
    else if (hasRival) win();
    return hit;
  };
  const startToss = (x1: number, up = 0) => {
    const to = clampX(x1);
    const h = Math.min(petW * 3, petW * 0.9 + Math.abs(to - s.prop.x) * 0.18 + up);
    s.toss = { x0: s.prop.x, x1: to, h, t: 0, dur: 0.55 + Math.min(0.3, up / (petW * 9)), y0: s.prop.y };
    s.grip = null;
    events.push("throw");
  };
  const flyToss = (): boolean => {
    const T = { ...s.toss! };
    T.t += dt;
    const k = Math.min(1, T.t / T.dur);
    s.prop.x = T.x0 + (T.x1 - T.x0) * k;
    s.prop.y = (T.y0 ?? 0) * (1 - k) + T.h * 4 * k * (1 - k);
    s.toss = k >= 1 ? null : T;
    return k >= 1;
  };
  /** La palla passa al dito: da terra o dalla bocca. Se era solo un tocco (dito già alzato) torna false. */
  const grabBall = (from: "floor" | "mouth"): boolean => {
    if (!ptr?.down) return false;
    s.toss = null; s.carrying = false;
    s.grip = { from, t0: s.t, moved: 0 };
    s.prop.x = clampN(ptr.x, 20, W - 20); s.prop.y = clampN(ptr.h - petW * 0.21, 0, petW * 3.2);
    enter("hand");
    return true;
  };
  const onBall = () => inZone(tap, s.prop.x, petW * 0.5 + 16, petW * 1.1);
  /** Un tocco sulla palla, senza trascinarla, la fa partire verso il lato opposto della stanza. */
  const farSide = () => W * (s.prop.x < W / 2 ? 0.82 : 0.18);
  /** Attesa del lancio, uguale per Pallina e Riporto. Torna dove è stata lanciata, se è appena partita. */
  const waitThrow = (): number | null => {
    faceX = ptr ? ptr.x : s.prop.x;
    if (tap && onBall()) {
      if (grabBall("floor")) return null;
      const to = farSide(); startToss(to); enter("fly"); return to;
    }
    if (tap) { startToss(tap.x); enter("fly"); return tap.x; }
    if (s.timer <= 0 && !active) { startToss(W * (petX < W / 2 ? 0.8 : 0.2)); enter("fly"); }
    return null;
  };
  /** Palla in mano: segue il dito; quando lo alzi parte con la stessa velocità. */
  const handBall = (): number | null => {
    const g = s.grip!;
    clip = "playbow"; faceX = s.prop.x;
    if (ptr) {
      const nx = clampN(ptr.x, 20, W - 20), nh = clampN(ptr.h - petW * 0.21, 0, petW * 3.2); /* il centro della palla sta sotto il dito */
      s.grip = { ...g, moved: g.moved + Math.abs(nx - s.prop.x) + Math.abs(nh - s.prop.y) };
      s.prop.x = nx; s.prop.y = nh;
      if (ptr.down) return null;
    }
    const vx = Math.abs(lastV.x) > Math.abs(s.ptrV ?? 0) ? lastV.x : s.ptrV ?? 0;
    const vh = Math.max(lastV.h, s.ptrVh ?? 0);
    let to = s.prop.x;
    if (Math.abs(vx) > petW * 1.4) to = s.prop.x + vx * 0.55 + Math.sign(vx) * petW * 0.8;
    else if (s.t - g.t0 < 0.35 && g.moved < petW) {
      /* solo un tocco: presa dalla bocca resta ai suoi piedi, presa da terra parte */
      if (g.from === "mouth") { s.grip = null; s.prop.y = 0; enter("throw", reactionWindow(THROW_WAIT_S)); return null; }
      to = farSide();
    }
    startToss(to, clampN(vh * 0.22, 0, petW * 1.8));
    if (Math.abs(to - s.prop.x) < 1) { s.toss!.h = 0; s.toss!.dur = 0.2 + Math.min(0.3, s.prop.y / (petW * 8)); }
    enter("fly");
    return to;
  };
  const holdBall = () => { s.prop.x = petX + dir * petW * 0.42; s.prop.y = petW * 0.45; };
  const holdStar = () => { s.prop.x = petX + dir * petW * 0.42; s.prop.y = petW * 0.52; };
  const follow = (cur: number, to: number, maxSpeed: number) => cur + clampN(to - cur, -maxSpeed * dt, maxSpeed * dt);

  switch (s.id) {
    case "pallina": {
      if (s.phase === "throw") {
        waitThrow();
      } else if (s.phase === "hand") {
        handBall();
      } else if (s.phase === "fly" || s.phase === "chase") {
        /* finché non l'ha presa puoi riafferrarla o rilanciarla altrove */
        if (tap && onBall() && grabBall("floor")) break;
        if (tap) startToss(tap.x);
        if (s.toss) flyToss();
        s.phase = s.toss ? "fly" : "chase";
        targetX = s.prop.x; clip = "run"; speed = gameSpeed(310);
        if (!s.toss && near(s.prop.x, 26)) {
          s.carrying = true; events.push("grab");
          s.flee = petX < W / 2 ? 1 : -1;
          s.life = reactionWindow(Math.max(2.8, 4.4 - s.punti * 0.25));
          enter("keep", s.life);
        }
      } else if (s.phase === "keep") {
        /* in bocca: scappa da te; toccalo per riprenderla */
        if (petX >= bounds.max - 8) s.flee = -1;
        else if (petX <= bounds.min + 8) s.flee = 1;
        else if (moving && inZone(ptr, petX, petW * 1.2, petW * 2) && Math.sign(ptr!.x - petX) === s.flee && s.t - (s.fleeAt ?? -9) > 0.7) {
          s.flee = -(s.flee ?? 1); s.fleeAt = s.t;
        }
        targetX = (s.flee ?? 1) > 0 ? bounds.max : bounds.min; clip = "run"; speed = gameSpeed(165 + s.punti * 12);
        holdBall();
        s.gauge = clampN(s.timer / Math.max(0.05, s.life ?? 4.4), 0, 1);
        const stolen = inZone(tap, petX, petW * 0.75 + 14, petW * 1.7);
        if (stolen || s.timer <= 0) {
          s.carrying = false; s.score += 1; s.cycle += 1; s.prop.y = 0;
          events.push("drop");
          if (stolen) win(); else lose();
          if (!stolen || !grabBall("mouth")) enter("throw", reactionWindow(THROW_WAIT_S));
        }
      }
      break;
    }
    case "riporto": {
      if (s.phase === "throw") {
        const to = waitThrow();
        s.far = to !== null && Math.abs(clampX(to) - W * 0.5) > W * 0.3;
      } else if (s.phase === "hand") {
        const to = handBall();
        if (to !== null) s.far = Math.abs(clampX(to) - W * 0.5) > W * 0.3;
      } else if (s.phase === "fly" || s.phase === "fetch") {
        if (tap && onBall() && grabBall("floor")) break;
        if (s.toss) flyToss();
        s.phase = s.toss ? "fly" : "fetch";
        targetX = s.prop.x; clip = "run"; speed = gameSpeed(330);
        if (!s.toss && near(s.prop.x, 26)) { s.carrying = true; events.push("grab"); enter("bring"); }
      } else if (s.phase === "bring") {
        /* torna dal proprietario, al centro, con la stella in bocca */
        targetX = W * 0.5; clip = "run"; speed = gameSpeed(240);
        holdStar();
        if (near(W * 0.5, 30)) { s.life = reactionWindow(Math.max(2.2, 3.6 - s.punti * 0.25)); enter("offer", s.life); events.push("alert"); }
      } else if (s.phase === "offer") {
        /* te la offre la stella: se non la prendi in tempo la lascia lì */
        holdStar();
        s.gauge = clampN(s.timer / Math.max(0.05, s.life ?? 2.8), 0, 1);
        const taken = inZone(tap, petX, petW * 0.8 + 14, petW * 1.8);
        if (taken || s.timer <= 0) {
          s.carrying = false; s.score += 1; s.cycle += 1; s.prop.y = 0;
          events.push("drop");
          /* lancio lungo riportato: vale doppio */
          if (taken) win(s.far ? 2 : 1); else lose();
          if (!taken || !grabBall("mouth")) enter("throw", reactionWindow(THROW_WAIT_S));
        }
      }
      break;
    }
    case "agguato": {
      /* la preda sei tu: la piuma segue il dito; se non c'è nessuno ondeggia da sola */
      const lx = ptr ? ptr.x : W * 0.7 + Math.sin(s.t * 2.1) * W * 0.02;
      s.prop.x = follow(s.prop.x, lx, 1500);
      s.prop.y = follow(s.prop.y, ptr ? clampN(ptr.h, 0, petW * 2.8) : 0, 1500);
      const side = s.prop.x >= petX ? 1 : -1;
      const dist = Math.abs(s.prop.x - petX);
      faceX = s.prop.x;
      if (s.phase === "stalk") {
        targetX = clampX(s.prop.x - side * petW * 1.05); clip = "stalk"; speed = gameSpeed(active ? 120 : 85);
        if (near(targetX, 20) || dist < petW * 1.25) { enter("crouch", anticipation(0.7 + frac(s.cycle + 2) * 0.9)); events.push("alert"); }
      } else if (s.phase === "crouch") {
        clip = "crouch";
        if (dist > petW * 3) enter("stalk");
        /* se la preda è troppo in alto aspetta che scenda: per fare punti bisogna rischiare */
        else if (s.timer <= 0 && s.prop.y < petW * 1.6) { startLeap(s.prop.x, s.prop.y, s.ptrV); enter("pounce"); }
      } else if (s.phase === "pounce") {
        if (flyLeap({ x: s.prop.x, h: s.prop.y + petW * 0.3 })) enter("rest", settleLeap(!!ptr) ? 1.3 : 0.7);
      } else if (s.phase === "rest") {
        clip = "playbow";
        if (s.timer <= 0) enter("stalk");
      }
      break;
    }
    case "scatola": {
      const box = s.prop.x;
      if (s.phase === "toBox") {
        targetX = box; clip = "run"; speed = gameSpeed(210);
        if (near(box, 16)) { enter("inside", 6); events.push("hide"); }
      } else if (s.phase === "inside") {
        clip = "hide"; targetX = box;
        /* resta nascosto un attimo (mai uguale), poi scatta appena gli passi davanti */
        const hidden = 6 - s.timer;
        const front = petW * 1.05;
        const teased = (moving && inZone(ptr, box, front, petW * 2.1)) || inZone(tap, box, front, petW * 2.1);
        if (teased && hidden > 0.3 + frac(s.cycle + 3) * 0.3) enter("ready", anticipation(0.16));
        else if (s.timer <= 0) { s.flag = true; startLeap(petX + (s.cycle % 2 ? -1 : 1) * petW * 1.7, petW * 1.3); enter("lunge"); }
      } else if (s.phase === "ready") {
        /* la scatola trema: è il segnale per scappare */
        clip = "hide"; targetX = box;
        if (s.timer <= 0) { s.flag = false; startLeap(ptr ? ptr.x : box + petW * 1.4, ptr ? ptr.h : petW, s.ptrV); enter("lunge"); }
      } else if (s.phase === "lunge") {
        const solo = !!s.flag;
        if (flyLeap(solo || !ptr ? null : ptr)) enter("land", settleLeap(!solo && !!ptr) ? 1.2 : 0.55);
      } else if (s.phase === "land") {
        clip = "playbow"; faceX = ptr ? ptr.x : undefined;
        if (s.timer <= 0) enter("toBox");
      }
      break;
    }
    case "corda": {
      /* la corda ha un capo in mano a te (prop) e l'altro libero o fra i suoi denti: la disegna ropeSim.ts */
      const handH = ptr ? clampN(ptr.h, petW * 0.25, petW * 1.8) : petW * (1.05 + Math.sin(s.t * 2.2) * 0.08);
      if (s.phase === "swing") {
        s.prop.x = follow(s.prop.x, ptr ? ptr.x : W * 0.5 + Math.sin(s.t * 1.1) * W * 0.25, ptr ? 900 : 260);
        s.prop.y = follow(s.prop.y, handH, 900);
        targetX = s.prop.x; clip = "run"; speed = gameSpeed(230); faceX = s.prop.x;
        if (s.timer <= 0 && near(s.prop.x, petW * 0.5)) {
          s.carrying = true; s.pull = 0; s.life = reactionWindow(3.4);
          s.side = dir < 0 ? -1 : 1;
          enter("tug", s.life); events.push("bark");
        }
      } else if (s.phase === "tug") {
        /* l'ha morsa: per liberarla devi muovere il dito avanti e indietro */
        clip = "tug"; speed = gameSpeed(105);
        s.pull = (s.pull ?? 0) + travelled;
        const need = petW * (5 + s.punti * 0.6) * gestureTolerance;
        s.gauge = clampN(s.pull / need, 0, 1);
        /* si gira solo quando la corda è passata davvero dall'altra parte */
        let side = s.side ?? 1;
        if (ptr && (ptr.x - petX) * side < -petW * 0.4) side = side > 0 ? -1 : 1;
        s.side = side; hold = side;
        s.prop.x = ptr ? ptr.x : petX + side * petW * (1.45 + Math.sin(s.t * 6) * 0.08);
        s.prop.y = ptr ? clampN(ptr.h, petW * 0.05, petW * 1.8) : petW * 0.62;
        /* indietreggia finché la corda è tesa; se la porti più lontano di così è lui a farsi trascinare */
        const away = clampX(s.prop.x - side * petW * 1.6), dragged = (away - petX) * side > 0;
        targetX = ptr ? away : petX + Math.sin(s.t * 6) * petW * 0.06;
        if (dragged) speed = gameSpeed(260);
        if (s.pull >= need) { s.carrying = false; s.cycle += 1; win(); events.push("slip"); enter("rest", 0.9); }
        else if (s.timer <= 0) {
          s.carrying = false; s.cycle += 1; s.score += 1; lose(); events.push("grab");
          /* se la porta via, dalla parte dove c'è più posto */
          s.flee = clampX(petX + (petX < W / 2 ? 1 : -1) * petW * 2.4);
          enter("proud", 1.3);
        }
      } else if (s.phase === "proud") {
        targetX = s.flee ?? petX; clip = Math.abs(targetX - petX) > 4 ? "run" : "playbow"; speed = gameSpeed(210);
        s.prop.x = petX; s.prop.y = handH;
        if (s.timer <= 0) enter("swing", 0.7);
      } else {
        /* la corda è scappata: resta in mano a te */
        clip = "playbow"; faceX = s.prop.x;
        s.prop.x = follow(s.prop.x, ptr ? ptr.x : W * 0.5, 700);
        s.prop.y = follow(s.prop.y, handH, 700);
        if (s.timer <= 0) enter("swing", 0.7);
      }
      break;
    }
    case "farfalla": {
      /* La farfalla segue il dito (con un filo di ritardo) o svolazza da sola. Mai tenuta in bocca. */
      const flapH = Math.sin(s.t * 6) * petW * 0.05;
      const goalX = s.phase === "caught" ? s.prop.x + Math.sign(s.prop.x - petX || 1) * petW : ptr ? ptr.x : W * 0.5 + Math.sin(s.t * 0.9) * W * 0.3;
      const goalH = s.phase === "caught" ? petW * 2.4 : (ptr ? clampN(ptr.h, petW * 0.6, petW * 2.9) : petW * 1.35 + Math.sin(s.t * 1.7) * petW * 0.35) + flapH;
      const prevX = s.prop.x;
      s.prop.x = clampX(follow(s.prop.x, goalX, ptr ? 800 * pace : 230));
      s.prop.y = follow(s.prop.y, goalH, ptr ? 800 * pace : 230);
      const bv = dt > 0 ? (s.prop.x - prevX) / dt : 0;
      const dist = Math.abs(s.prop.x - petX);
      faceX = s.prop.x;
      if (s.phase === "flutter") {
        targetX = s.prop.x; clip = dist > petW * 0.3 ? "run" : "idle"; speed = 230;
        if (dist < petW * 0.75 && s.prop.y < petW * 1.9 && s.t - (s.lastCatch ?? -99) > 1.1) { s.lastCatch = s.t; enter("ready", 0.3); events.push("alert"); }
      } else if (s.phase === "ready") {
        clip = "crouch";
        if (s.timer <= 0) { startLeap(s.prop.x, s.prop.y, bv); enter("lunge"); }
      } else if (s.phase === "lunge") {
        if (flyLeap({ x: s.prop.x, h: s.prop.y })) {
          s.lastCatch = s.t;
          enter(settleLeap(!!ptr) ? "caught" : "flutter", 1);
        }
      } else if (s.phase === "caught") {
        clip = "playbow";
        if (s.timer <= 0) enter("flutter");
      }
      break;
    }
    case "nascondino": {
      /* Una piccola macchina a quattro stati: avvicinamento, attesa, apparizione,
         uscita. Le nove sprite sono overlay già pronti, quindi il motore non
         deve più conoscere ritagli, maschere o transizioni del muso. */
      const tunnelDuration = reactionWindow(8);
      const currentHole: TunnelHole = s.tunnelHole ?? tunnelHoleForCycle(s.cycle);
      if (!s.tunnelHole) s.tunnelHole = currentHole;
      s.prop.x = tunnelSafeX(s.prop.x, W, petW);
      const at = tunnelOpening(s.prop.x, petW, 0, currentHole);
      const nextRound = () => {
        const old = s.prop.x;
        let nx = tunnelSafeX(W * (0.24 + 0.52 * frac(s.cycle + 11)), W, petW);
        if (Math.abs(nx - old) < W * 0.22) nx = tunnelSafeX(old < W / 2 ? W * 0.76 : W * 0.24, W, petW);
        s.prop = { kind: "tunnel", x: nx, y: 0 };
        s.tunnelHole = tunnelHoleForCycle(s.cycle);
        s.life = undefined;
        enter("toTunnel", tunnelDuration);
      };
      const leaveTunnel = () => {
        const direction = currentHole === "start" ? -1 : currentHole === "end" ? 1 : at.cx < W / 2 ? -1 : 1;
        const out = clampX(at.cx + direction * petW * 2.2);
        targetX = out;
        clip = Math.abs(out - petX) > 8 ? "run" : "playbow";
        speed = gameSpeed(220);
        faceX = out;
      };
      switch (s.phase) {
        case "toTunnel":
          targetX = s.prop.x; clip = "run"; speed = gameSpeed(215); faceX = s.prop.x;
          if (near(s.prop.x, petW * 0.42) || s.timer <= 0) {
            enter("hide", 0.65 + frac(s.cycle + 5) * 0.85);
            events.push("hide");
          }
          break;
        case "hide":
          targetX = s.prop.x; clip = "hide"; faceX = s.prop.x;
          if (s.timer <= 0) {
            s.life = reactionWindow(Math.max(1.6, 2.35 - s.punti * 0.12));
            enter("peek", s.life);
            events.push("alert");
          }
          break;
        case "peek": {
          targetX = s.prop.x; clip = "idle"; faceX = at.cx;
          s.gauge = clampN(s.timer / Math.max(0.05, s.life ?? 2.35), 0, 1);
          /* groundY=0: -cy è l'altezza del muso sopra il tappeto. */
          const noseH = -at.cy;
          const hitRx = Math.max(petW * 0.26, at.rx * 1.2);
          const hitRy = Math.max(petW * 0.26, at.ry * 1.1);
          const found = !!tap && ((tap.x - at.cx) / hitRx) ** 2 + ((tap.h - noseH) / hitRy) ** 2 <= 1;
          if (found) {
            s.cycle += 1; s.score += 1; win(); enter("found", 1.05);
          } else if (s.timer <= 0) {
            s.cycle += 1; s.score += 1; lose();
            if (!s.esito) enter("retreat", 0.7);
          }
          break;
        }
        case "found":
        case "retreat":
          leaveTunnel();
          if (s.timer <= 0 && !s.esito) nextRound();
          break;
        default:
          /* Un vecchio stato intermedi riparte in sicurezza, senza appesi. */
          nextRound();
      }
      break;
    }
    case "acqua": {
      /* tu asciughi, lui per dispetto ci vuole passare sopra e lasciare le impronte per tutta la casa */
      const water = s.prop.x;
      const from: 1 | -1 = petX < water ? -1 : 1;
      const open = s.phase === "wait" || s.phase === "sneak" || s.phase === "shooed";
      if (open && inZone(ptr, water, petW * 1.1, petW * 0.9)) s.wet = Math.max(0, (s.wet ?? 1) - travelled / (petW * (RUB_NEED + s.punti * 1.2) * gestureTolerance));
      s.gauge = 1 - (s.wet ?? 1);
      faceX = water;
      /* anche le impronte si puliscono strofinando */
      if (moving && s.prints?.length) s.prints = s.prints.filter((p) => !inZone(ptr, p.x, petW * 0.3, petW * 0.5));
      if (open && s.wet === 0) {
        s.cycle += 1; win(); enter("dry", 1.2);
      } else if (s.phase === "wait") {
        clip = "playbow";
        if (s.timer <= 0) { events.push("alert"); enter("sneak", WADE_S - s.punti * 0.12); }
      } else if (s.phase === "sneak") {
        /* arriva quando scade il tempo, da qualunque distanza parta */
        const gap = Math.abs(petX - water) - petW * 0.5;
        targetX = water; clip = "stalk"; speed = gameSpeed(clampN(gap / Math.max(0.25, s.timer) / pace, 34, 260));
        const caught = !!tap && Math.abs(tap.x - petX) <= petW * 0.6 && Math.abs(tap.x - water) > petW * 0.45 && tap.h <= petW * 1.5;
        if (caught) { events.push("shoo"); s.flee = targetX = clampX(petX + from * petW * 1.3); clip = "run"; enter("shooed", 0.75); }
        else if (gap <= 2 || s.timer < -1.5) {
          /* dentro! */
          events.push("splash"); s.score += 1; s.cycle += 1; lose();
          s.fleeAt = petX;
          s.flee = clampX(water < W / 2 ? W : 0);
          enter("cross", 2.6);
        }
      } else if (s.phase === "shooed") {
        targetX = s.flee ?? petX; clip = "run"; speed = gameSpeed(250);
        if (s.timer <= 0) enter("sneak", Math.max(1.5, 2.1 - s.punti * 0.1));
      } else if (s.phase === "cross") {
        targetX = s.flee ?? petX; clip = "run"; speed = gameSpeed(235); faceX = undefined;
        s.wet = Math.max(0, (s.wet ?? 1) - dt * 1.6);
        /* le zampe bagnate lasciano il segno, a passi uguali */
        if (Math.abs(petX - (s.fleeAt ?? petX)) >= petW * PRINT_GAP) {
          const to: 1 | -1 = petX > (s.fleeAt ?? petX) ? 1 : -1;
          s.fleeAt = petX;
          if (Math.abs(petX - water) > petW * 0.7) s.prints = [...(s.prints ?? []), { x: petX, dir: to, near: (s.prints?.length ?? 0) % 2 === 0 }].slice(-PRINTS_MAX);
        }
        if (Math.abs(targetX - petX) < 4 || s.timer <= 0) enter("proud", 1.1);
      } else {
        /* dry: ci è rimasto male; proud: si gode il disastro */
        clip = s.phase === "dry" ? "idle" : "playbow"; faceX = W / 2;
        if (s.timer <= 0) {
          /* ne rovescia ancora, abbastanza lontano da dover fare un pezzo di strada */
          let nx = W * (0.24 + 0.52 * frac(s.cycle + 3));
          if (Math.abs(nx - petX) < petW * 2) nx = petX < W / 2 ? W * 0.74 : W * 0.26;
          s.prop.x = clampX(nx);
          s.wet = 1; s.born = s.t; events.push("spill");
          enter("wait", 0.8);
        }
      }
      break;
    }
    case "capricciosa": {
      const objects = world.objects ?? [];
      const obj = objects.find((o) => o.id === s.targetObj);
      if (s.phase === "plan") {
        const up = objects.filter((o) => o.up);
        if (up.length === 0) {
          /* niente da ribaltare: non porta oggetti suoi, si ferma */
          if (s.danni === 0 && s.punti === 0) events.push("nothing");
          s.esito = s.danni > 0 && s.lastInput !== undefined && s.punti < 3 ? "persa" : "pari";
        } else {
          /* cambia bersaglio dopo una distrazione, altrimenti il più vicino */
          const fresh = up.filter((o) => o.id !== s.lastSaved);
          const pool = fresh.length ? fresh : up;
          s.targetObj = [...pool].sort((a, b) => Math.abs(a.x - petX) - Math.abs(b.x - petX))[0]!.id;
          enter("sneak");
        }
      } else if (!obj || (!obj.up && (s.phase === "sneak" || s.phase === "windup"))) {
        enter("plan");
      } else if (s.phase === "sneak") {
        /* si avvicina di soppiatto all'oggetto vero della stanza */
        targetX = clampX(obj.x + (obj.x < W / 2 ? 1 : -1) * petW * 0.62); clip = "stalk"; speed = gameSpeed(110);
        if (near(targetX, 10)) {
          s.life = reactionWindow(Math.max(0.75, 1.35 - s.punti * 0.12));
          /* se il dito è già lì fermo non sorprende nessuno: bisogna togliersi e ripassare */
          s.flag = inZone(ptr, petX, petW * 1.3, petW * 2.2);
          enter("windup", s.life); events.push("alert");
        }
      } else if (s.phase === "windup") {
        clip = "bat"; faceX = obj.x;
        s.gauge = clampN(s.timer / Math.max(0.05, s.life ?? 1.35), 0, 1);
        const inFront = inZone(ptr, petX, petW * 1.3, petW * 2.2);
        if (s.flag && !inFront) s.flag = false;
        const distracted = (!s.flag && moving && inFront) || inZone(tap, petX, petW * 1.3, petW * 2.2) || inZone(tap, obj.x, petW * 0.7, petW * 1.6);
        if (distracted) { s.lastSaved = obj.id; s.cycle += 1; win(); enter("startled", 1); }
        else if (s.timer <= 0) {
          s.danni += 1; s.score += 1; s.cycle += 1; s.lastSaved = undefined;
          events.push("knock"); lose(); enter("gloat", 2.2);
        }
      } else {
        /* startled: colto sul fatto, ti guarda; gloat: contempla il danno */
        clip = s.phase === "startled" ? "playbow" : "idle";
        faceX = s.phase === "startled" ? ptr?.x : obj.x;
        if (s.timer <= 0) enter("plan");
      }
      break;
    }
    case "rosicchia": {
      const p = s.prop;
      /* un tocco vale solo dopo una breve pausa: tamburellare a caso non fa punti */
      const touched = inZone(tap, p.x, Math.max(26, petW * 0.55), petW * 1.1);
      const clean = touched && s.t - (s.tapAt ?? -9) > CHEW_TAP_GAP_S;
      if (tap) s.tapAt = s.t;
      const chew = (giro: NonNullable<SessionState["giro"]>) => { s.giro = giro; s.cycle += 1; s.score += 1; enter("chew", CHEW_S); events.push("grab"); };
      if (s.phase === "plan") {
        /* il primo è sempre la pantofola, e mai due ossi di fila */
        const bone = s.cycle > 0 && !s.flag && frac(s.cycle + 7) < 0.42;
        s.flag = bone;
        let nx = W * (0.24 + 0.52 * frac(s.cycle + 2));
        if (Math.abs(nx - petX) < W * 0.24) nx = petX < W / 2 ? petX + W * 0.34 : petX - W * 0.34;
        s.prop = { kind: bone ? "bone" : "slipper", x: clampN(clampX(nx), petW * 0.5, W - petW * 0.5), y: 0 };
        enter("trot");
      } else if (s.phase === "trot") {
        targetX = clampX(p.x + (petX < p.x ? -1 : 1) * petW * CHEW_REACH); clip = "run"; speed = gameSpeed(190); faceX = p.x;
        if (near(targetX, 8)) { s.life = reactionWindow(Math.max(0.95, 1.5 - s.punti * 0.11)); enter("sniff", s.life); events.push("alert"); }
      } else if (s.phase === "sniff") {
        clip = "playbow"; faceX = p.x;
        s.gauge = clampN(s.timer / Math.max(0.05, s.life ?? 1.5), 0, 1);
        if (clean && p.kind === "slipper") { p.kind = "bone"; chew("scambio"); win(); }
        else if (touched && p.kind === "bone") { chew("tirato"); lose(); }
        else if (s.timer <= 0) {
          if (p.kind === "bone") { chew("lasciato"); win(); } else { chew("preso"); lose(); }
        }
      } else {
        clip = "chew"; faceX = p.x;
        if (s.timer <= 0) enter("plan");
      }
      break;
    }
    case "bagno": {
      /* tutto dentro lo schermo: il tappetino, lui e quello che lascia si devono vedere */
      const side = s.prop.x < W / 2 ? 1 : -1;
      const edge = Math.max(W * 0.06, petW * 0.78);
      s.prop.x = clampN(s.prop.x, edge, W - edge);
      if (s.phase === "toCorner") {
        if (s.t <= dt) events.push("hurry");
        targetX = s.prop.x; clip = "run"; speed = 250; /* di corsa: gli scappa! */
        if (near(clampX(s.prop.x), 16)) { enter("pose", BATHROOM_S); events.push("bathroom"); }
      } else if (s.phase === "pose") {
        /* di lato, con il muso verso la stanza */
        clip = "potty"; targetX = petX; faceX = W / 2;
        if (s.timer <= 0) { enter("away", 4); events.push("relief"); }
      } else if (s.phase === "away") {
        /* si sposta: quello che ha fatto resta sul tappetino, in vista */
        targetX = s.prop.x + side * petW * 1.3; clip = "walk"; speed = 95;
        if (near(clampX(targetX), 6) || s.timer <= 0) { enter("done"); events.push("done"); }
      }
      break;
    }
  }

  targetX = clampX(targetX);
  if (s.phase !== "hand" && s.id !== "corda") s.prop.x = clampX(s.prop.x); /* in mano arriva fin dove arriva il dito */
  if (s.id !== "bagno" && s.phase !== "done") {
    /* a tempo scaduto si aspetta solo di finire il balzo in corso */
    if (!s.esito && s.t >= SESSION_MAX_S && !s.leap) s.esito = "pari";
    if (s.esito) { s.carrying = false; s.leap = null; enter("done"); events.push("done"); }
  }
  return { sess: s, targetX, clip, speed: speed * pace, faceX, air, hold, events };
}
