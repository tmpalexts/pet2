/* Sessioni di gioco e bisogni a tempo (v23). Modulo PURO: nessun DOM, nessun React.
 * Ogni modalità è una piccola macchina a stati: il motore (update.ts) chiama stepSession ogni frame,
 * usa targetX/clip/speed per muovere il peluche e legge sess.prop per disegnare l'oggetto.
 * Tempi in secondi di simulazione (dt), quindi restano coerenti anche a basso fps. */

export type SessionId =
  | "pallina" | "riporto" | "agguato" | "scatola" | "corda"
  | "farfalla" | "percorsi" | "acqua" | "capricciosa" | "bagno";

/** Modalità selezionabili dal giocatore (il bagno è automatico, non scelto). */
export const PLAY_SESSION_MODES: { id: SessionId; label: string; hint: string }[] = [
  { id: "agguato", label: "Agguato", hint: "Si apposta e poi scatta" },
  { id: "pallina", label: "Pallina", hint: "La rincorre e la porta via" },
  { id: "scatola", label: "Scatola", hint: "Si nasconde e rispunta" },
  { id: "corda", label: "Corda", hint: "Morde la corda che oscilla" },
  { id: "farfalla", label: "Farfalla", hint: "Insegue la farfalla" },
  { id: "percorsi", label: "Percorsi", hint: "Corre tra i punti" },
  { id: "riporto", label: "Riporto", hint: "Ti riporta la pallina" },
  { id: "acqua", label: "Acqua", hint: "Schizza nella pozzanghera" },
  { id: "capricciosa", label: "Capricciosa", hint: "Fa dispetti… e qualche danno" },
];

export type SessionClip = "walk" | "run" | "stalk" | "crouch" | "leap" | "bat" | "playbow" | "hide" | "idle";

export interface SessionProp {
  kind: "ball" | "box" | "rope" | "butterfly" | "puddle" | "cup" | "marker" | "none";
  /** posizione orizzontale in px dello stage */
  x: number;
  /** altezza sopra il suolo in px */
  y: number;
  fallen: boolean;
}

export interface SessionState {
  id: SessionId;
  /** tempo trascorso nella sessione (secondi di simulazione) */
  t: number;
  phase: string;
  timer: number;
  prop: SessionProp;
  carrying: boolean;
  /** punti della sessione: pallina riportata, cicli, percorsi, schizzi... */
  score: number;
  /** oggetti fatti cadere (capricciosa) */
  danni: number;
  cycle: number;
  markerIdx: number;
  /* rilevazione di blocco: se il peluche non si muove più il bersaglio è considerato raggiunto */
  stillFor?: number;
  lastPetX?: number;
  /** richiesta del giocatore (tap sulla scatola): il peluche esce subito dalla scatola */
  popReq?: boolean;
  /** istante (t) dell'ultima cattura della farfalla: niente punti a raffica */
  lastCatch?: number;
}

export interface SessionTick {
  sess: SessionState;
  targetX: number;
  clip: SessionClip;
  speed: number;
  /** eventi del frame: il motore li traduce in suoni, bolle e mente */
  events: SessionEvent[];
}

export type SessionEvent =
  | "grab" | "drop" | "pounce" | "hide" | "splash" | "knock" | "bark"
  | "marker" | "bathroom" | "done";

const SESSION_MAX_S = 75;

/* numeri pseudo-casuali deterministici dal ciclo (niente Math.random: test ripetibili) */
function frac(n: number): number {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export function startSession(id: SessionId, W: number, petX: number): SessionState {
  const left = petX < W / 2;
  const base: SessionState = {
    id, t: 0, phase: "start", timer: 0, carrying: false, score: 0, danni: 0, cycle: 0, markerIdx: 0,
    prop: { kind: "none", x: W / 2, y: 0, fallen: false },
  };
  switch (id) {
    case "pallina":
    case "riporto":
      return { ...base, phase: "throw", timer: 0.9, prop: { kind: "ball", x: left ? W * 0.72 : W * 0.28, y: 0, fallen: false } };
    case "agguato":
      return { ...base, phase: "stalk", prop: { kind: "ball", x: W * 0.7, y: 0, fallen: false } };
    case "scatola":
      return { ...base, phase: "toBox", prop: { kind: "box", x: W * 0.22, y: 0, fallen: false } };
    case "corda":
      return { ...base, phase: "swing", prop: { kind: "rope", x: W * 0.5, y: 120, fallen: false } };
    case "farfalla":
      return { ...base, phase: "flutter", prop: { kind: "butterfly", x: W * 0.5, y: 120, fallen: false } };
    case "percorsi":
      return { ...base, phase: "run", prop: { kind: "marker", x: W * 0.15, y: 0, fallen: false } };
    case "acqua":
      return { ...base, phase: "toPuddle", prop: { kind: "puddle", x: W * 0.72, y: 0, fallen: false } };
    case "capricciosa":
      return { ...base, phase: "toCup", prop: { kind: "cup", x: W * 0.86, y: 0, fallen: false } };
    case "bagno":
      return { ...base, phase: "toCorner", prop: { kind: "none", x: left ? W * 0.06 : W * 0.94, y: 0, fallen: false } };
  }
}

/** Avanza una sessione di dt secondi. W = larghezza stage; petX/dir = posizione e direzione del peluche. */
export function stepSession(
  sess0: SessionState, dt: number, W: number, petX: number, dir: number,
  bounds: { min: number; max: number } = { min: 14, max: W - 14 },
): SessionTick {
  const s: SessionState = { ...sess0, prop: { ...sess0.prop } };
  /* limiti reali della scena: il motore non lascia il peluche più vicino al bordo */
  const clampX = (x: number) => Math.min(bounds.max, Math.max(bounds.min, x));
  const events: SessionEvent[] = [];
  s.t += dt;
  s.timer -= dt;
  /* il motore può tenere il peluche più lontano dai bordi del previsto: se è fermo da un po' ed è
     vicino al bersaglio, il bersaglio è raggiunto (niente sessioni bloccate). */
  const moved = Math.abs(petX - (s.lastPetX ?? petX)) > 0.2;
  s.stillFor = moved ? 0 : (s.stillFor ?? 0) + dt;
  s.lastPetX = petX;
  const stuck = s.stillFor > 0.6;
  const near = (x: number, eps: number) => Math.abs(petX - x) <= eps || (stuck && Math.abs(petX - x) <= 60);
  let targetX = petX;
  let clip: SessionClip = "idle";
  let speed = 130;

  const enter = (phase: string, timer = 0) => { s.phase = phase; s.timer = timer; };
  const nextCycle = () => { s.cycle += 1; };

  switch (s.id) {
    case "pallina": {
      if (s.phase === "throw") {
        clip = "idle";
        if (s.timer <= 0) enter("chase");
      } else if (s.phase === "chase") {
        targetX = s.prop.x; clip = "run"; speed = 190;
        if (near(s.prop.x, 26)) {
          s.carrying = true; events.push("grab");
          enter("keep", 2.6);
        }
      } else if (s.phase === "keep") {
        /* in bocca: corre dall'altra parte, come nei giochi veri */
        targetX = petX < W / 2 ? W * 0.86 : W * 0.14; clip = "run"; speed = 200;
        s.prop.x = petX + dir * 36; s.prop.y = 0;
        if (s.timer <= 0) {
          s.carrying = false; s.score += 1; events.push("drop"); nextCycle();
          s.prop.x = petX; enter("throw", 1.0);
        }
      }
      break;
    }
    case "riporto": {
      if (s.phase === "throw") {
        clip = "idle";
        if (s.timer <= 0) {
          const place = W * (0.22 + 0.56 * frac(s.cycle + 1));
          s.prop.x = place; enter("fetch");
        }
      } else if (s.phase === "fetch") {
        targetX = s.prop.x; clip = "run"; speed = 200;
        if (near(s.prop.x, 26)) { s.carrying = true; events.push("grab"); enter("bring"); }
      } else if (s.phase === "bring") {
        /* torna dal proprietario, al centro, con la pallina in bocca */
        targetX = W * 0.5; clip = "walk"; speed = 150;
        s.prop.x = petX + dir * 36;
        if (near(W * 0.5, 40)) {
          s.carrying = false; s.score += 1; events.push("drop"); nextCycle();
          s.prop.x = petX; enter("throw", 0.8);
        }
      }
      break;
    }
    case "agguato": {
      /* il bersaglio (una pallina) ondeggia appena, come una preda */
      s.prop.x = W * 0.7 + Math.sin(s.t * 2.1) * W * 0.02;
      if (s.phase === "stalk") {
        targetX = s.prop.x - 80; clip = "stalk"; speed = 45;
        if (near(targetX, 20)) enter("crouch", 1.8);
      } else if (s.phase === "crouch") {
        clip = "crouch"; targetX = petX;
        if (s.timer <= 0) { enter("pounce"); events.push("pounce"); }
      } else if (s.phase === "pounce") {
        targetX = s.prop.x; clip = "leap"; speed = 300;
        if (near(s.prop.x, 22)) { s.score += 1; events.push("grab"); enter("rest", 1.6); }
      } else if (s.phase === "rest") {
        clip = "playbow"; targetX = petX;
        if (s.timer <= 0) { nextCycle(); enter("stalk"); }
      }
      break;
    }
    case "scatola": {
      if (s.phase === "toBox") {
        targetX = s.prop.x; clip = "walk"; speed = 120;
        if (near(s.prop.x, 22)) { enter("inside", 2.4); events.push("hide"); }
      } else if (s.phase === "inside") {
        clip = "hide"; targetX = s.prop.x;
        /* esce quando il tempo è scaduto oppure quando il giocatore tocca la scatola */
        if (s.popReq || s.timer <= 0) {
          if (s.popReq) events.push("pounce");
          s.popReq = false;
          s.score += 1; nextCycle(); s.prop.x = W * (0.2 + 0.6 * frac(s.cycle + 7)); enter("toBox", 0.6);
        }
      }
      break;
    }
    case "corda": {
      s.prop.x = W * 0.5 + Math.sin(s.t * 1.6) * W * 0.25;
      targetX = s.prop.x;
      const close = near(s.prop.x, 34);
      /* quando il peluche la morde la corda si tira verso di lui */
      if (close) s.prop.x += (petX - s.prop.x) * 0.3;
      clip = close ? "bat" : "walk";
      speed = 150;
      if (close && !s.carrying) { s.carrying = true; s.score += 1; events.push("bark"); }
      if (!close) s.carrying = false;
      break;
    }
    case "farfalla": {
      /* La farfalla svolazza. Se il peluche le si avvicina scappa dall'altro lato; se la raggiunge
         conta una cattura e lei vola via subito (fase «caught»): niente farfalla tenuta in bocca. */
      const base = W * 0.5 + Math.sin(s.t * 0.9) * W * 0.3;
      s.prop.y = 110 + Math.sin(s.t * 1.7) * 30;
      if (s.phase === "caught") {
        const away = Math.sign(s.prop.x - petX || 1);
        s.prop.x = clampX(s.prop.x + away * 260 * dt);
        targetX = petX; clip = "leap"; speed = 120;
        if (s.timer <= 0) enter("flutter");
      } else {
        const d = petX - base;
        let fx = base;
        if (Math.abs(d) < 90) {
          const away = Math.sign(-d || 1);
          fx = base + away * (90 - Math.abs(d));
          if (fx <= bounds.min + 6 || fx >= bounds.max - 6) fx = base - away * (90 - Math.abs(d));
        }
        s.prop.x = clampX(fx);
        targetX = s.prop.x; clip = near(s.prop.x, 40) ? "leap" : "run"; speed = 170;
        if (near(s.prop.x, 40) && s.t - (s.lastCatch ?? -99) > 2.5) {
          s.lastCatch = s.t; s.score += 1; events.push("pounce"); enter("caught", 0.7);
        }
      }
      break;
    }
    case "percorsi": {
      const marks = [W * 0.15, W * 0.5, W * 0.85];
      s.prop.x = marks[s.markerIdx % 3]!;
      targetX = s.prop.x; clip = "run"; speed = 210;
      if (near(s.prop.x, 22)) {
        s.markerIdx += 1; s.score += 1; events.push("marker");
      }
      break;
    }
    case "acqua": {
      if (s.phase === "toPuddle") {
        targetX = s.prop.x; clip = "walk"; speed = 150;
        if (near(s.prop.x, 22)) { enter("splash", 1.6); events.push("splash"); s.score += 1; }
      } else if (s.phase === "splash") {
        clip = "playbow"; targetX = petX;
        if (s.timer <= 0) { nextCycle(); s.prop.x = W * (0.18 + 0.6 * frac(s.cycle + 3)); enter("toPuddle"); }
      }
      break;
    }
    case "capricciosa": {
      const cup = s.prop.x;
      if (s.phase === "toCup") {
        /* si avvicina di soppiatto */
        targetX = cup - 34; clip = "stalk"; speed = 60;
        if (near(targetX, 18)) enter("knock", 0.9);
      } else if (s.phase === "knock") {
        clip = "bat"; targetX = petX;
        if (s.timer <= 0 && !s.prop.fallen) {
          s.prop.fallen = true; s.danni += 1; events.push("knock");
          enter("gloat", 3.0);
        }
      } else if (s.phase === "gloat") {
        clip = "idle"; targetX = petX;
        if (s.timer <= 0) { nextCycle(); enter("done"); events.push("done"); }
      }
      break;
    }
    case "bagno": {
      if (s.phase === "toCorner") {
        targetX = s.prop.x; clip = "walk"; speed = 140;
        if (near(s.prop.x, 16)) { enter("pose", 3.4); events.push("bathroom"); }
      } else if (s.phase === "pose") {
        clip = "crouch"; targetX = petX;
        if (s.timer <= 0) { enter("done"); events.push("done"); }
      }
      break;
    }
  }

  targetX = clampX(targetX);
  s.prop.x = clampX(s.prop.x);
  /* fine sessione per tempo (le modalità a turni non finiscono da sole) */
  if (s.id !== "bagno" && s.id !== "capricciosa" && s.t >= SESSION_MAX_S && s.phase !== "done") {
    enter("done"); events.push("done");
  }
  return { sess: s, targetX, clip, speed, events };
}

/** Bisogno di bagno: cresce da sveglio, 0..100. Ritorna il nuovo valore. */
export const BLADDER_TRIP_AT = 85;
export function tickBladder(value: number, dtSeconds: number, awake: boolean): number {
  if (!awake) return value;
  return Math.min(100, Math.max(0, value + (dtSeconds / 60) * 1.1));
}
