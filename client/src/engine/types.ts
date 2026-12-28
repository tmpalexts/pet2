// Tipi puri del motore di scena (Lotto 4C): zero import di `.webp`, zero `HTMLDivElement`, zero React a runtime.
// Gli unici tipi DOM presenti sono `HTMLImageElement` (solo tipo di tipo, mai costruzione/runtime).

import type { UsableGift } from "../../../shared/roomGifts";
import type { RingStyleId } from "../rings";
import type { MindEvent } from "../../../shared/animalMind";
import type { SessionState, SessionEvent } from "../features/play/playSession";
import type { WorldState } from "../../../shared/homeWorld";
import type { Hop, LevelId, RoomLevel } from "./roomLevels";
import type { RestState } from "./restPose";
export type CharacterId = "nina" | "buddy" | "cookie";

export type ChewItem = "bone" | "slipper";
/** attrezzi della cura: cerotto dopo uno spavento, visita con lo stetoscopio */
export type CareTool = "cerotto" | "visita";
export type ClipName =
  | "idle" | "walk" | "run" | "stalk" | "leap" | "fall" | "held" | "land" | "roll"
  | "eat" | "groom" | "sip" | "purr" | "knead" | "stretch" | "sleep" | "sleepRitual" | "bat" | "meow" | "yawn" | "wake" | "crouch"
  | "zoomies" | "tail" | "hide" | "headbutt" | "watch"
  | "angry" | "love" | "scared" | "sad" | "happy" | "bored" | "hungry" | "sleepy" | "calm" | "playbow" | "treat" | "chew" | "belly" | "potty" | "tug" | "sick"
  | "dizzy" | "gulp" | "drink" | "care";

export type Mode =
  | "sit" | "walk" | "crouch" | "groom" | "sip" | "stretch" | "roll" | "meow"
  | "chase" | "stalk" | "bat" | "air" | "held" | "land" | "eat" | "sleep" | "sleepRitual" | "ball" | "playtime"
  | "yawn" | "wake" | "purr" | "knead"
  | "zoomies" | "tail" | "hide" | "headbutt" | "askFood" | "askCuddle" | "explore" | "watch" | "loaf"
  | "angry" | "scared" | "sad" | "mischief" | "game" | "session"
  /** riposino sull'angolino sbloccato: dorme otto secondi senza che la stanza diventi notte */
  | "nap"
  /** mangia il dolcetto che calma (engine/treat.ts) */
  | "treat"
  /** malato: sta sdraiato finché non prende la pastiglia (sick.ts) */
  | "sick"
  /** stordito dopo un volo, smorfia della pastiglia, beve dalla sua ciotola (drink.ts), cerotto o visita (sick.ts) */
  | "dizzy" | "gulp" | "drink" | "care"
  /** annoiato: spalmato a terra finché qualcuno non gioca (boredom.ts) */
  | "bored"
  /** a pancia in su per i grattini (engine/belly.ts) */
  | "belly";

/** Meta su un piano della stanza; `then` = cosa fa appena arrivato. */
export interface Route { level: LevelId; x: number; then?: "watch" | "loaf"; dir?: 1 | -1; /** ci va di corsa */ hurry?: boolean }

export type Emotion = "arrabbiata" | "amore" | "felice" | "triste" | "spaventata" | "annoiata" | "affamata" | "assonnata" | "serena" | "dorme" | "malata";

export interface FrameDef { src: string; w: number; ar: number; img: HTMLImageElement | null; broken: boolean; retries: number; nextRetry: number }

export interface Sim {
  x: number; y: number; vx: number; vy: number; dir: 1 | -1; face: number;
  drawW?: number; drawH?: number; forceRunUntil?: number;
  mode: Mode; modeEnd: number; modeTime: number; lastMode: Mode;
  nextThink: number; targetX: number; speed: number;
  /** ci va di corsa (boredom.ts): vale finché la meta è ancora quella */
  dash?: { x: number; v: number } | null;
  finger: { x: number; y: number; down: boolean; id: number } | null;
  grabDX: number; grabDY: number; grabMoved: number; grabStart: number;
  samples: { x: number; y: number; t: number }[];
  rotSmooth: number;
  /* penzolamento: perno sul dito, corpo appeso sotto con fisica pendolare */
  theta: number; omega: number; kickPhase: number;
  anchor: { x: number; y: number }; anchorVel: { x: number; y: number };
  prevAnchor: { x: number; y: number }; prevAnchorVel: { x: number; y: number };
  landImpact: number;
  airTarget: { x: number; y: number } | null;
  ball: { x: number; y: number; vx: number; vy: number; until: number } | null;
  /** v23: sessione di gioco a modalità (pallina, agguato, capricciosa, bagno…) */
  session?: SessionState | null;
  /** rabbia oltre il pieno (`stepBrim`): punti sopra 100, secondi passati al massimo, se ha già avvisato */
  brim?: { over: number; held: number; warned: boolean };
  /** gli scappa: appena ha le zampe a terra corre sul tappetino */
  leak?: boolean;
  /** lanciato: lo si scopre quando tocca terra. `hurtAt`: ultimo torto; `boiled`: in questa arrabbiatura è già arrivato al pieno */
  flung?: boolean; hurtAt?: number; boiled?: boolean;
  /** ha preso una botta: appena è sulle zampe gli gira la testa */
  dizzy?: boolean;
  /** attrezzo della cura in corso (mode «care») */
  careTool?: CareTool;
  /** ha sete (dopo la pappa, un gioco o la pastiglia) e quando ha bevuto l'ultima volta */
  thirsty?: boolean; drankAt?: number;
  bowlUntil: number; bowlX: number;
  lastCatchMsg: number; lastTapCall: number; rollStart: number;
  sleeping: boolean; energy: number; happiness: number; satiety: number; ready: boolean;
  /* cervello v9: bisogni interni, carattere, memoria breve, nome dell'umano */
  name: string;
  traits: { giocosa: number; coccolona: number; curiosa: number; pigra: number; dispettosa: number; arrabbiata: number };
  sizeScale: number; sleepSince: number;
  character: CharacterId; emotionRing: boolean; ringStyle: RingStyleId; lastLocalActionAt: number;
  emotion: Emotion; emotionUntil: number; emotionOverride: Emotion | null;
  emotionSince: number; emotionIntensity: number; lastEmotionParticle: number;
  rewards: { feed: number; cuddle: number; play: number; tap: number };
  recentModes: Mode[];
  game: { kind: "fetch" | "follow" | "hide"; score: number; until: number } | null;
  brainInfo: { favorite: string | null; usualFeedHour: number | null; usualPlayHour: number | null;
    visits: number; returns: number; facts: string[] } | null;
  needs: { curiosita: number; noia: number; coccole: number };
  annoyance: number; liftTimes: number[];
  /** coccole dell'ultimo minuto: ogni carattere ha la sua pazienza */
  cuddleTimes?: number[];
  /** grattini sulla pancia sbloccati; e, mentre se li fa fare, quando sono arrivati (secondi di `modeTime`) */
  bellyOpen?: boolean;
  belly?: { /** ultimo grattino, null se aspetta ancora */ at: number | null; /** ultimo contato come coccola */ careAt: number; asked?: boolean } | null;
  /** carattere appena cambiato: alla prima occasione fa vedere com'è */
  temperShow?: boolean;
  /** regalo del Legame in uso: dove si siede e quanto è alta la seduta */
  giftUse?: { id: UsableGift; x: number; seat: number } | null;
  /** rabbia 0–100, fin dove sta salendo (0 = niente la spinge), se tiene il muso, se in questa presa si è già arrabbiato, altezza del dito all'inizio */
  anger: number; angerGoal: number; sulking: boolean; liftAngry: boolean; liftFromY: number;
  /** fino a quando il dolcetto tiene lontani i motivi di fondo (e non ce n'è un altro); dove sta sul tappeto, in pixel */
  calmUntil?: number; treatX?: number | null;
  /** piano della stanza (0 tappeto, 1 panca bassa, 2 panca alta), balzo in corso, meta da raggiungere, grandezza in prospettiva */
  level?: LevelId; hop?: Hop | null; route?: Route | null; depth?: number;
  /** piano da cui è stato preso in mano; se lasciato cadere può posarsi su una panca */
  heldFrom?: LevelId; perch?: boolean;
  /** v22: mente animale — minuti di simulazione accumulati dall'ultimo avanzamento, fiducia/abitudini/date e ultimo sfogo. */
  mindAcc: number;
  /** Orologio di simulazione (secondi): cresce con dt, non con il tempo di parete. Gli intenti della stanza lo usano. */
  simElapsed?: number;
  mindMeta: { fiducia: number; pelo?: number; abitudini: number[]; ultimaVisitaMs: number; ultimaRabbiaMs: number; syncEpoch?: number; mondo?: WorldState };
  lastAngryAt: number;
  lastInteract: number; lastCall: number; noAutoSleepUntil: number; hideSide: 1 | -1; zoomLegs: number;
  thought: { icon: string; text: string; until: number } | null;
  modeStartWall: number; sleepOverrideUntil: number; lastPointerAt: number;
  rest: RestState;
  /** ultimo passaggio del dito o del mouse sulla scena; `pressed` = dito appoggiato o tasto premuto */
  hover: { x: number; y: number; t: number; pressed?: boolean } | null;
  /* stato di rendering (mai in React) */
  clip: ClipName; clipTime: number; phase: number;
  curDef: FrameDef; lastGoodDef: FrameDef | null;
  prevDrawDef: FrameDef | null; fadeStart: number; visBob: number; visRot: number;
  lastRenderedDef: FrameDef | null; lastRenderedPrev: FrameDef | null; lastRenderedCh: CharacterId;
  gameNextBinky: number; gameJumpAt: number; gameLastNudge: number;
  smoothW: number; smoothH: number;
  /** cosa rosicchia Buddy fuori dai giochi (mode «mischief») */
  chewItem?: ChewItem;
  /** fotogramma del balzo in corso */
  playLeapIdx?: number;
  ballAngle?: number; prevBallX?: number; simClip?: ClipName; visScaleY?: number; visSquashX?: number;
}

/** Configurazione geometrica della stanza passata dall'esterno (clock/geometry iniettati). */
export interface RoomConfig {
  w: number;
  h: number;
  groundY: number;
  ninaW: number;
}

/** Metadati puri del personaggio attivo necessari al motore (nessuna immagine!). */
export interface PersonaMeta {
  masc: boolean;
  foodIcon: string;
  mischiefIcon: string;
  ballParticle: "yarn" | "ball" | "carrot";
  voiceSound: "meow" | "bark" | "squeak";
  askCuddleFallbackSay: string;
}

/** Piccoli contatori/temporizzatori volatili che vivevano nelle closure del loop e che ora sono stato esplicito. */
export interface SimRuntime {
  nextCallGapMs: number;
  recallCount: number;
  lastRecallText: string;
  nextEatChewAt: number;
  nextAskSoundAt: number;
  lastMischiefAt: number;
  lastZoomiesAt: number;
  gameJumpT0: number;
  playLeapIdx: number;
  playKickKey: string | number;
  lastLineByKey: Record<string, string>;
  /** Passaggi del dito o del mouse davanti al peluche (vedi `tease.ts`). */
  teaseLast?: { x: number; y: number; t: number };
  teasePath?: number;
  nextTeaseAt?: number;
  /** Carattere: l'ultima azione l'ha scelta lui, e quando può dire la prossima frase. */
  temperAct?: boolean;
  nextTemperLineAt?: number;
  /** quando può di nuovo dire «ti rincorro», e raccontare quello che sta facendo */
  nextChaseLineAt?: number;
  nextNarrationAt?: number;
  /** chi si stava annoiando: quando gli passa lo dice */
  boredPet?: CharacterId | null;
}

export function createSimRuntime(): SimRuntime {
  return {
    nextCallGapMs: 52000,
    recallCount: 0,
    lastRecallText: "",
    nextEatChewAt: 0,
    nextAskSoundAt: 0,
    lastMischiefAt: -1e9,
    lastZoomiesAt: -1e9,
    gameJumpT0: -99999,
    playLeapIdx: 1,
    playKickKey: "",
    lastLineByKey: {},
  };
}

/** Input esterno e di contesto iniettati nel tick (mano, drag giocattolo, modali aperte, clock e bisogni...). */
export interface SimInput {
  w: number;
  h: number;
  groundY: number;
  ninaW: number;
  /** Larghezza del peluche in primo piano, senza la prospettiva del piano su cui sta (come `ninaW` se manca). */
  frontPetW?: number;
  /** Piani rialzati della stanza; vuoto o assente = si vive solo sul tappeto. */
  levels?: readonly RoomLevel[];
  wide?: boolean;
  /** Altezza stimata in px della posa tenuta (usata per il pendolo in `held`, calcolata dal catalogo in vista). */
  hEst: number;
  /** Numero di fotogrammi di salto della specie (indice fase balzo `playLeapIdx`, senza import `.webp`!). */
  jumpFrameCount: number;
  /** Spazio occupato da oggetti in piedi ai bordi (px): il peluche non ci entra né ci si nasconde dietro. */
  blockLeftPx?: number;
  blockRightPx?: number;
  /** Orario locale in ore (0–23) iniettato da chi chiama `updateScene` (mai `new Date()` nel motore!). */
  localHour: number;
  /** Giorno della settimana 0–6 (0 = domenica) iniettato da chi chiama `updateScene`. */
  weekday: number;
  /** Orologio reale epoch ms: il recupero di 30 minuti non dipende dal tempo della pagina.
      Obbligatorio: non usare mai `now`, che nel motore è il clock monotonic di `performance.now()`. */
  wallMs: number;
  reduced: boolean;
  /** oggi la pipì può ancora scappargli (una al giorno, shared/bathroom.ts) */
  leakAllowed?: boolean;
  /** c'è un punteggio da recuperare e il castigo può ancora crescere (shared/illness.ts) */
  owed?: boolean;
  soundEnabled: boolean;
  mustGiveName: boolean;
  chatOpen: boolean;
  settingsOpen: boolean;
  grab: { pending: boolean; downOnPet?: boolean };
  toyDrag: { active: boolean; pointerId?: number; samples?: { x: number; y: number; t: number }[] };
  meta: PersonaMeta;
  rt: SimRuntime;
  /** Generatore Mulberry32 deterministico passato dall'esterno (`rand(min,max)`). */
  rng: (min: number, max: number) => number;
  /** Funzione di scelta array legata al medesimo generatore deterministico. */
  pick: <T>(arr: readonly T[]) => T;
  /** Accumulatore degli effetti di uscita emessi dal motore che il layer visivo esegue dopo `updateScene`. */
  events: SimEvent[];
}

/** Eventi di uscita emessi dalla simulazione: il core NON tocca Audio, DOM o React! */
export type SimEvent =
  | { type: "sound"; name: string; character?: CharacterId }
  | { type: "loopSound"; character: CharacterId; mode: Mode; sleeping: boolean }
  | { type: "burst"; kind: string; count: number }
  | { type: "say"; text: string; ms: number }
  | { type: "care"; action: "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap" }
  | { type: "jump"; tx: number; ty: number; power?: number }
  | { type: "ui"; key: "ballOn" | "sleeping"; value: boolean | null }
  /** la ciotola da sola sul tappeto: quella della pappa, vuota, oppure quella dell'acqua */
  | { type: "ui"; key: "bowlOn"; value: boolean | "acqua" }
  /** visita finita: l'interfaccia dice come sta */
  | { type: "checkup" }
  | { type: "mind"; kind: MindEvent }
  /** regalo usato fino in fondo: il server applica l'effetto */
  | { type: "gift"; id: UsableGift }
  /** torto, fame, malattia o tempo scaduto (shared/illness.ts) */
  | { type: "health"; news: "hurt" | "shield" | "hungry" | "ill" | "late" | "soon" }
  | { type: "session"; id: SessionState["id"]; event: SessionEvent; sess: SessionState }
  /** comportamento autonomo realmente scelto dal motore: utile per ricordi e obiettivi facoltativi */
  | { type: "autonomy"; mode: Mode; character: CharacterId };

export type SimState = Sim;

export type InputState = SimInput;
