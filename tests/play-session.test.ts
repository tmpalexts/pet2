// Test puri delle sessioni di gioco (v23): pallina in bocca, riporto, agguato, capricciosa, bagno.
// Eseguito da `npm test` (runner esbuild -> os.tmpdir(), Node).

import {
  PLAY_SESSION_MODES,
  modesFor,
  isChewing,
  isBallInMouth,
  isStarInMouth,
  isCarriedInMouth,
  isHiddenInTunnel,
  isPeekingFromTunnel,
  isTunnelBaseAbovePet,
  tunnelHoleForCycle,
  startSession,
  stepSession,
  PUNTI_META,
  VITE_MAX,
  sessionStars,
  type SessionEvent,
  type SessionId,
  type SessionState,
} from "../client/src/features/play/playSession";
import { applyResult, parseRecords, EMPTY_RECORDS } from "../client/src/features/play/gameRecords";
import { sessionEndLine, sessionLine } from "../client/src/features/play/sessionLines";
import { PROP_SIZE, placeCloth, placeProp, RUN_MOUTH, TUG_MOUTH, tunnelOpening } from "../client/src/features/play/propLayout";
import { TUNNEL_GROUND_OFFSET, TUNNEL_HEIGHT, TUNNEL_HOLES, TUNNEL_WIDTH } from "../client/src/features/play/tunnel";
import { createRope, ropeLength, ropeSlices, ROPE_LEN, stepRope } from "../client/src/features/play/ropeSim";
import { sfidaBond } from "../shared/gameRewards";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): void {
  if (cond) passed += 1;
  else { failed += 1; console.error("✗ " + message); }
}

const W = 390;
const DT = 1 / 30;

/* Il peluche insegue davvero il targetX alla velocità restituita dal passo. */
function run(id: SessionId, seconds: number, petX0 = W * 0.2) {
  let sess: SessionState = startSession(id, W, petX0);
  let petX = petX0;
  let dir = 1;
  const events: SessionEvent[] = [];
  const carryFrames: { petX: number; propX: number }[] = [];
  let clip = "";
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    const tick = stepSession(sess, DT, W, petX, dir);
    sess = tick.sess;
    events.push(...tick.events);
    clip = tick.clip;
    const d = tick.targetX - petX;
    const move = Math.sign(d) * Math.min(Math.abs(d), tick.speed * DT);
    petX += move;
    if (Math.abs(move) > 1e-6) dir = move > 0 ? 1 : -1;
    if (sess.carrying) carryFrames.push({ petX, propX: sess.prop.x });
    if (!Number.isFinite(petX) || !Number.isFinite(sess.prop.x)) throw new Error(`NaN in ${id} al passo ${i}`);
    if (sess.phase === "done") break;
  }
  return { sess, petX, events, carryFrames, clip };
}

/* 1. Catalogo: 9 modalità per ogni peluche + bagno automatico. Buddy non ribalta la stanza: ha Rosicchia al posto di Capricciosa */
{
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    const ids = new Set(modesFor(pet).map((m) => m.id));
    assert(modesFor(pet).length === 9 && ids.size === 9, `catalogo ${pet}: 9 modalità (sono ${modesFor(pet).length})`);
    for (const want of ["agguato", "pallina", "scatola", "corda", "farfalla", "nascondino", "riporto", "acqua"]) assert(ids.has(want as SessionId), `catalogo ${pet} contiene ${want}`);
    assert(ids.has("rosicchia") === (pet === "buddy") && ids.has("capricciosa") === (pet !== "buddy"), `catalogo ${pet}: dispetti o rosicchiate, secondo il carattere`);
  }
  assert(PLAY_SESSION_MODES.every((m) => m.label.length > 0 && m.hint.length > 0), "catalogo: etichette e suggerimenti presenti");
}

/* 2. Pallina: la prende, la tiene in bocca e la porta via; la pallina segue il muso */
{
  const r = run("pallina", 12);
  assert(r.events.includes("grab"), "pallina: la prende");
  assert(r.events.includes("drop"), "pallina: la lascia cadere dopo averla tenuta");
  assert(r.sess.score >= 1, "pallina: almeno un punto");
  assert(r.carryFrames.length > 10, "pallina: la tiene in bocca per un po'");
  assert(r.carryFrames.every((f) => Math.abs(f.propX - f.petX) < 60), "pallina: in bocca resta vicino al muso");
}

/* 3. Riporto: la porta al centro (proprietario) */
{
  const r = run("riporto", 16);
  assert(r.events.includes("grab") && r.events.includes("drop"), "riporto: prende e riporta");
  const lastDrop = r.carryFrames[r.carryFrames.length - 1];
  assert(lastDrop && Math.abs(lastDrop.petX - W * 0.5) < 60, "riporto: lascia la stella vicino al proprietario");
}

/* Pallina e Riporto hanno oggetti e stati in bocca separati, anche negli salvataggi intermedi. */
{
  const pallina = startSession("pallina", W, W * 0.5);
  const riporto = startSession("riporto", W, W * 0.5);
  assert(pallina.prop.kind === "ball" && riporto.prop.kind === "star", "riporto: la sessione parte con la stella, non con la pallina");
  const pallinaInMouth = { ...pallina, carrying: true };
  const stellaInMouth = { ...riporto, carrying: true };
  assert(isBallInMouth(pallinaInMouth) && !isStarInMouth(pallinaInMouth) && isCarriedInMouth(pallinaInMouth), "pallina: solo la pallina usa lo stato della palla in bocca");
  assert(isStarInMouth(stellaInMouth) && !isBallInMouth(stellaInMouth) && isCarriedInMouth(stellaInMouth), "riporto: solo la stella usa il proprio stato in bocca");
  const legacy = stepSession({ ...riporto, prop: { ...riporto.prop, kind: "ball" } }, DT, W, W * 0.5).sess;
  assert(legacy.prop.kind === "star", "riporto: il vecchio stato intermedio con kind ball viene convertito in stella");
  assert(PROP_SIZE.star[0] !== PROP_SIZE.ball[0] || PROP_SIZE.star[1] !== PROP_SIZE.ball[1], "riporto: stella e pallina hanno misure visive distinte");
}

/* Oggetto in mano: si afferra, si trascina, si lancia. Vale per Riporto e Pallina, su telefono e PC. */
{
  type Finger = { x: number; h: number; down: boolean };
  /** Esegue un gesto: a ogni passo il dito è dove dice `path`; torna gli eventi e la sessione. */
  const gesture = (id: SessionId, stageW: number, petW: number, path: (t: number, ball: { x: number; y: number }) => Finger | null, seconds: number, start?: SessionState) => {
    let sess = start ?? startSession(id, stageW, stageW * 0.5);
    let petX = stageW * 0.5;
    let wasDown = false;
    let age = 99;
    let last: Finger = { x: 0, h: 0, down: false };
    const events: SessionEvent[] = [];
    let landed: number | null = null;
    let inHand = 0;
    for (let i = 0; i < seconds / DT; i++) {
      const f = path(i * DT, sess.prop);
      if (f) {
        age = Math.abs(f.x - last.x) + Math.abs(f.h - last.h) > 0.5 || f.down !== last.down ? 0 : age + DT;
        if (f.down && !wasDown) sess.tap = { x: f.x, h: f.h };
        wasDown = f.down; last = f;
      } else age += DT;
      const tick = stepSession(sess, DT, stageW, petX, 1, { min: 58, max: stageW - 58 }, { petW, pointer: age < 50 ? { ...last, age } : null });
      sess = tick.sess;
      events.push(...tick.events);
      if (sess.phase === "hand") { inHand += 1; assert(Math.abs(sess.prop.x - Math.min(stageW - 20, Math.max(20, last.x))) < 1, `${id}: la palla in mano segue il dito`); }
      if (sess.toss) landed = sess.toss.x1;
      const d = tick.targetX - petX;
      petX += Math.sign(d) * Math.min(Math.abs(d), tick.speed * DT);
    }
    return { sess, events, landed, inHand, petX };
  };
  for (const [device, stageW, petW] of [["telefono", 390, 86], ["PC", 1440, 160]] as const) {
    for (const id of ["riporto", "pallina"] as const) {
      /* lancio a destra: presa a 0,3 s, trascinata per 0,2 s, lasciata in corsa */
      const ball0 = startSession(id, stageW, stageW * 0.5).prop.x;
      const flick = (dirX: number) => (t: number): Finger | null => {
        if (t < 0.3) return null;
        const k = Math.min(0.2, t - 0.3);
        return { x: ball0 + dirX * k * petW * 7, h: petW * 0.2 + k * petW * 4, down: t < 0.5 };
      };
      const right = gesture(id, stageW, petW, flick(1), 0.9);
      assert(right.inHand > 3 && right.events.filter((e) => e === "throw").length === 1, `${device} ${id}: il trascinamento la tiene in mano e poi la lancia una volta`);
      assert(right.landed !== null && right.landed > ball0 + petW, `${device} ${id}: lanciata a destra vola a destra (${ball0.toFixed(0)} → ${right.landed?.toFixed(0)})`);
      const left = gesture(id, stageW, petW, flick(-1), 0.9);
      assert(left.landed !== null && left.landed <= Math.max(58, ball0 - petW), `${device} ${id}: lanciata a sinistra vola a sinistra (${ball0.toFixed(0)} → ${left.landed?.toFixed(0)})`);
      /* tenuta ferma a lungo: non parte da sola */
      const hold = gesture(id, stageW, petW, () => ({ x: ball0, h: petW * 0.3, down: true }), 9);
      assert(hold.sess.phase === "hand" && !hold.events.includes("throw"), `${device} ${id}: finché la tieni non parte`);
      /* un tocco solo sulla palla la fa partire lo stesso */
      const tapOnly = gesture(id, stageW, petW, (t) => ({ x: ball0, h: petW * 0.2, down: t < 0.1 }), 0.6);
      assert(tapOnly.events.includes("throw") && Math.abs((tapOnly.landed ?? ball0) - ball0) > petW, `${device} ${id}: anche un tocco la lancia`);
      /* tocco sul pavimento: arriva lì */
      const floor = gesture(id, stageW, petW, (t) => ({ x: stageW * 0.88, h: 4, down: t < 0.1 }), 0.6);
      assert(floor.landed !== null && Math.abs(floor.landed - Math.min(stageW - 58, stageW * 0.88)) < 30, `${device} ${id}: il tocco sul pavimento la manda lì (${floor.landed?.toFixed(0)})`);
    }
    /* quando la riporta: gliela prendi dalla bocca e nello stesso gesto la rilanci */
    let offer: SessionState | null = null;
    {
      let sess = startSession("riporto", stageW, stageW * 0.5);
      let petX = stageW * 0.5;
      for (let i = 0; i < 20 / DT && !offer; i++) {
        const tick = stepSession(sess, DT, stageW, petX, 1, { min: 58, max: stageW - 58 }, { petW });
        sess = tick.sess;
        petX += Math.sign(tick.targetX - petX) * Math.min(Math.abs(tick.targetX - petX), tick.speed * DT);
        if (sess.phase === "offer") offer = sess;
      }
    }
    assert(offer, `${device} riporto: arriva a offrire la stella`);
    const again = gesture("riporto", stageW, petW, (t) => ({ x: stageW * 0.5 + Math.min(t, 0.25) * petW * 7, h: petW * 0.5, down: t < 0.25 }), 0.5, offer!);
    assert(again.sess.punti >= 1 && again.events.includes("throw"), `${device} riporto: presa dalla bocca, conta il punto e riparte con lo stesso gesto`);
  }
}

/* 4. Agguato: si apposta (stalk → crouch) e poi scatta */
{
  const r = run("agguato", 14);
  assert(r.events.includes("pounce"), "agguato: scatta");
  assert(r.sess.score >= 1, "agguato: almeno una preda presa");
}

/* 5. Capricciosa: ribalta SOLO gli oggetti veri della stanza che sono in piedi, uno alla volta, e non ne porta altri */
{
  const objects = [{ id: "tazza", x: W - 32, up: true }, { id: "vaso", x: 24, up: true }];
  const knocked: string[] = [];
  let sess = startSession("capricciosa", W, W * 0.5);
  let petX = W * 0.5;
  let nearest = 0;
  for (let i = 0; i < 60 / DT && sess.phase !== "done"; i++) {
    const tick = stepSession(sess, DT, W, petX, 1, { min: 58, max: W - 58 }, { petW: 86, objects });
    sess = tick.sess;
    assert(sess.prop.kind === "none", "capricciosa: nessun oggetto portato in scena") ;
    if (tick.events.includes("knock")) {
      const target = objects.find((o) => o.id === sess.targetObj)!;
      assert(target.up, `capricciosa: ${target.id} era in piedi quando lo ribalta`);
      nearest = Math.max(nearest, Math.abs(target.x - petX));
      target.up = false;
      knocked.push(target.id);
    }
    petX += Math.sign(tick.targetX - petX) * Math.min(Math.abs(tick.targetX - petX), tick.speed * DT);
  }
  assert(knocked.sort().join() === "tazza,vaso", `capricciosa: ribalta tazza e vaso (${knocked.join()})`);
  assert(sess.danni === 2, `capricciosa: due danni contati (${sess.danni})`);
  assert(nearest < 86, `capricciosa: li ribalta stando lì accanto (${nearest.toFixed(0)} px)`);
  const empty = run("capricciosa", 5);
  assert(empty.events.includes("nothing") && !empty.events.includes("knock"), "capricciosa senza oggetti in piedi: non inventa niente e si ferma");
  assert(empty.sess.phase === "done", "capricciosa senza oggetti in piedi: si chiude");
}

/* 6. Bagno: cammina nell'angolo, fa la pausa e finisce */
{
  const r = run("bagno", 12, W * 0.5);
  assert(["hurry", "bathroom", "relief", "done"].every((e) => r.events.filter((x) => x === e).length === 1), `bagno: gli scappa, si accuccia, ha fatto, finisce (${r.events.join()})`);
  const mat = r.sess.prop.x;
  assert(mat > W * 0.7 && mat + 86 * 0.6 <= W, `bagno: in un angolo, con il tappetino tutto dentro lo schermo (${mat.toFixed(0)})`);
  assert(Math.abs(r.petX - mat) > 86 * 1.1, "bagno: alla fine si sposta e quello che ha fatto resta in vista");
}

/* 7. Tutte le modalità: niente NaN, durata massima rispettata */
{
  for (const m of PLAY_SESSION_MODES) {
    const r = run(m.id, 120, W * 0.4);
    assert(r.sess.t <= 75 + 1, `${m.id}: non supera la durata massima (${r.sess.t.toFixed(1)}s)`);
  }
}

/* 9. Punti e cuori. Un giocatore simulato con riflessi umani contro uno che non reagisce, su telefono e su PC. */
type Bot = "sveglio" | "imbambolato" | "assente";
function play(id: SessionId, bot: Bot, stageW: number, petW: number, difficulty: "tranquillo" | "normale" | "svelto" = "normale") {
  const objects = [{ id: "tazza", x: stageW - petW * 0.33, up: true }, { id: "vaso", x: petW * 0.24, up: true }];
  const edge = Math.max(petW * 0.28, 58);
  let sess = startSession(id, stageW, stageW * 0.4, false, difficulty);
  let petX = stageW * 0.4;
  let dir = 1;
  const px = { x: stageW * 0.6, h: petW * 0.6, age: 99 };
  const move = (x: number, h: number, speed: number) => {
    const dx = Math.max(-speed * DT, Math.min(speed * DT, x - px.x));
    const dh = Math.max(-speed * DT, Math.min(speed * DT, h - px.h));
    if (Math.abs(dx) + Math.abs(dh) > 0.5) { px.x += dx; px.h += dh; px.age = 0; } else px.age += DT;
  };
  let phase = "";
  let inPhase = 0;
  let sweep = 1;
  const count: Partial<Record<SessionEvent, number>> = {};
  for (let i = 0; i < 80 / DT && sess.phase !== "done"; i++) {
    inPhase = sess.phase === phase ? inPhase + DT : 0;
    phase = sess.phase;
    const wiggle = Math.sin(sess.t * 9);
    if (bot === "assente") px.age = 99;
    else if (bot === "imbambolato") {
      /* gioca, ma non scappa mai: gli balla davanti al muso */
      move(petX + dir * petW * 0.3 + wiggle * 12, petW * 0.6, 900);
      if (id === "capricciosa" || id === "corda") { px.x = stageW * 0.5 + wiggle; px.age = 0; }
      if (id === "nascondino") { px.x = stageW * 0.5 + wiggle; px.age = 0; }
      /* tamburella sull'oggetto otto volte al secondo, qualunque cosa sia */
      if (id === "rosicchia" && i % 7 === 0) sess.tap = { x: sess.prop.x, h: 8 };
      if (id === "acqua") { px.x = sess.prop.x + wiggle * 12; px.age = 0; }
      if (id === "pallina" || id === "riporto") { if (sess.phase === "throw" && inPhase > 0.6) sess.tap = { x: stageW * 0.7, h: 5 }; }
    } else {
      /* riflessi umani: reagisce 0,18 s dopo aver visto il segnale, dito a 1100 px/s.
         Su Svelto serve reagire al segnale, non aspettare che il peluche sia già troppo vicino. */
      const seen = inPhase > 0.18;
      /* scappa in alto e dalla parte opposta al peluche; se lì c'è il muro, dall'altra. Sceglie una volta sola. */
      const side = px.x >= petX ? 1 : -1;
      const room = side > 0 ? stageW - px.x : px.x;
      if (inPhase === 0 && (sess.phase === "pounce" || (id === "farfalla" && sess.phase === "ready"))) sweep = room > petW * 0.9 ? side : -side;
      const away = sweep > 0 ? stageW : 0;
      if (id === "pallina" || id === "riporto") {
        if (sess.phase === "throw" && inPhase > 0.5) sess.tap = { x: petX < stageW / 2 ? stageW * 0.85 : stageW * 0.15, h: 10 };
        if ((sess.phase === "keep" || sess.phase === "offer") && inPhase > 0.9) sess.tap = { x: petX, h: petW * 0.5 };
      } else if (id === "agguato") {
        if (sess.phase === "pounce") { if (seen) move(away, petW * 2.6, 1100); else px.age += DT; }
        else move(petX + (petX < stageW / 2 ? 1 : -1) * petW * 1.9 + wiggle * 20, sess.phase === "rest" ? petW * 2 : petW * 0.4, 700);
      } else if (id === "scatola") {
        /* passa davanti da un lato all'altro e tira dritto; finché il peluche è fuori aspetta lontano */
        if (sess.phase === "ready" || sess.phase === "lunge" || (sess.phase === "inside" && inPhase > 0.5)) move(sweep > 0 ? stageW : 0, petW, 1100);
        else { sweep = px.x < stageW / 2 ? 1 : -1; move(sweep > 0 ? 0 : stageW, petW, 1100); }
      } else if (id === "corda") {
        move(sess.phase === "tug" ? petX + Math.sign(Math.sin(sess.t * 11)) * petW * 1.1 : petX + dir * petW * 0.4, petW * 0.6, 1100);
      } else if (id === "farfalla") {
        if (sess.phase === "ready" || sess.phase === "lunge") move(away, petW * 2.9, 1100);
        else move(stageW * 0.5 + Math.sin(sess.t * 1.5) * stageW * 0.35, petW * 1.4, 700);
      } else if (id === "nascondino") {
        const opening = tunnelOpening(sess.prop.x, petW, 0, sess.tunnelHole ?? "middle");
        move(opening.cx, -opening.cy, 1100);
        if (sess.phase === "peek" && seen) sess.tap = { x: opening.cx, h: -opening.cy };
      } else if (id === "acqua") {
        /* strofina avanti e indietro; quando il peluche è vicino, un tocco per fermarlo */
        /* Cacciarlo appena si avvicina: aspettare che l'acqua sia quasi finita può far perdere un cuore. */
        if (sess.phase === "sneak" && seen && Math.abs(petX - sess.prop.x) < petW * 1.1) sess.tap = { x: petX, h: petW * 0.4 };
        else { if (Math.abs(px.x - sess.prop.x) > petW * 0.6) sweep = px.x > sess.prop.x ? -1 : 1; move(sess.prop.x + sweep * petW * 0.7, petW * 0.2, 900); }
      } else if (id === "rosicchia") {
        if (sess.phase === "sniff" && sess.prop.kind === "slipper" && seen) sess.tap = { x: sess.prop.x, h: 8 };
      } else if (id === "capricciosa") {
        const danger = sess.phase === "windup" && seen;
        move(danger ? petX + wiggle * 20 : stageW * 0.5, danger ? petW * 0.6 : petW * 3, 1100);
      }
    }
    const tick = stepSession(sess, DT, stageW, petX, dir, { min: edge, max: stageW - edge }, { petW, pointer: px.age < 50 ? { ...px } : null, objects });
    sess = tick.sess;
    for (const e of tick.events) count[e] = (count[e] ?? 0) + 1;
    if (tick.events.includes("knock")) objects.find((o) => o.id === sess.targetObj)!.up = false;
    if (tick.air) { petX = tick.air.x; dir = tick.air.dir; }
    else {
      const d = tick.targetX - petX;
      const m = Math.sign(d) * Math.min(Math.abs(d), tick.speed * DT);
      petX += m;
      if (Math.abs(m) > 1e-6) dir = m > 0 ? 1 : -1;
    }
    assert(petX >= edge - 1 && petX <= stageW - edge + 1, `${id}: il peluche resta sulla scena`);
    if (sess.vite < 0 || sess.vite > VITE_MAX || sess.punti > PUNTI_META) throw new Error(`${id}: punti o cuori fuori scala`);
  }
  return { sess, count };
}
const rows: string[] = [];
for (const [device, stageW, petW] of [["piccolo", 320, 86], ["telefono", 390, 86], ["PC", 1440, 160]] as const) {
  for (const difficulty of ["tranquillo", "normale", "svelto"] as const) {
    for (const pet of ["nina", "buddy", "cookie"] as const) {
      for (const { id } of modesFor(pet)) {
        const good = play(id, "sveglio", stageW, petW, difficulty).sess;
        const slow = play(id, "imbambolato", stageW, petW, difficulty).sess;
        const none = play(id, "assente", stageW, petW, difficulty).sess;
        const context = `${device}/${pet}/${difficulty}/${id}`;
        rows.push(`${context.padEnd(42)} sveglio ${good.esito} ${good.punti}p ${good.vite}v ${good.t.toFixed(0)}s · imbambolato ${slow.esito} ${slow.punti}p ${slow.vite}v ${slow.t.toFixed(0)}s · assente ${none.esito} ${none.punti}p ${none.vite}v`);
        assert(good.esito === "vinta" && sessionStars(good) >= 1, `${context}: chi reagisce può vincere`);
        assert(slow.esito === "persa" && sessionStars(slow) === 0, `${context}: chi non reagisce perde i cuori`);
        assert(none.punti === 0 && none.vite === VITE_MAX && none.esito === "pari", `${context}: chi guarda non vince e non perde niente`);
      }
    }
  }
}
if (process.env.BILANCIO || process.env.GAME_QA_MATRIX || failed > 0) console.log(rows.join("\n"));

/* 10. Scatola: il dito che passa davanti fa scattare il peluche verso il dito, non altrove */
{
  for (const side of [1, -1]) {
    let sess = startSession("scatola", W, W * 0.5);
    let landed = NaN;
    for (let i = 0; i < 12 / DT && Number.isNaN(landed); i++) {
      const inside = sess.phase === "inside";
      const pointer = sess.phase === "toBox" || (inside && sess.timer > 4) ? null : { x: W * 0.5 + side * 80, h: 70 + (i % 2) * 3, age: 0 };
      const tick = stepSession(sess, DT, W, sess.phase === "lunge" ? sess.lastPetX ?? W * 0.5 : W * 0.5, 1, { min: 58, max: W - 58 }, { petW: 86, pointer });
      sess = tick.sess;
      if (tick.air) landed = sess.leap ? sess.leap.x1 : tick.air.x;
    }
    assert(Math.sign(landed - W * 0.5) === side && Math.abs(landed - (W * 0.5 + side * 80)) < 30, `scatola: salta verso il dito (${side > 0 ? "destra" : "sinistra"}, arrivo ${landed.toFixed(0)})`);
  }
  const alone = run("scatola", 30);
  assert(alone.sess.vite === VITE_MAX && alone.sess.punti === 0, "scatola senza dito: gioca da solo, nessuna penalità");
}

/* 10a. Nascondino: tre uscite automatiche, muso da toccare e giro perso con penalità */
{
  const petW = 86, tunnelX = 250;
  const at = (phase: string, timer: number, hole: "start" | "middle" | "end" = "middle"): SessionState => ({
    ...startSession("nascondino", W, tunnelX), phase, timer, t: 10, lastInput: 9, tunnelHole: hole,
    prop: { kind: "tunnel", x: tunnelX, y: 0 }, life: phase === "peek" ? 2 : undefined,
  });
  const go = (s: SessionState, tap?: { x: number; h: number }) => stepSession(
    { ...s, tap }, DT, W, tunnelX, 1, { min: 58, max: W - 58 }, { petW },
  );
  const nose = (hole: "start" | "middle" | "end") => {
    const opening = tunnelOpening(tunnelX, petW, 0, hole);
    return { x: opening.cx, h: -opening.cy };
  };
  const early = go(at("hide", 1), nose("middle"));
  assert(early.sess.phase === "hide" && early.sess.punti === 0, "nascondino: il tocco prima dell'uscita non vale");
  const automatic = go(at("toTunnel", 0.01, "end"));
  assert(automatic.sess.phase === "hide" && automatic.sess.tunnelHole === "end", "nascondino: il tunnel porta automaticamente al nascondimento");
  const automaticPeek = go({ ...automatic.sess, timer: 0.01 });
  assert(automaticPeek.sess.phase === "peek" && automaticPeek.sess.tunnelHole === "end" && isPeekingFromTunnel(automaticPeek.sess), "nascondino: dopo il nascondimento esce senza un tocco");
  const hidden = go(at("hide", 0.01, "start"));
  assert(hidden.sess.phase === "peek" && hidden.sess.tunnelHole === "start" && isHiddenInTunnel(hidden.sess) && isPeekingFromTunnel(hidden.sess), "nascondino: esce automaticamente dalla prima uscita");
  const other = nose("end");
  const wrong = go(hidden.sess, other);
  assert(wrong.sess.punti === 0 && wrong.sess.phase === "peek", "nascondino: toccare un altro buco non fa punti");
  const wiggle = stepSession(hidden.sess, DT, W, tunnelX, 1, { min: 58, max: W - 58 }, {
    petW, pointer: { x: other.x, h: other.h, age: 0 },
  });
  assert(wiggle.sess.punti === 0 && wiggle.sess.phase === "peek", "nascondino: muovere il dito senza toccare il muso non fa punti");
  const floor = go(hidden.sess, { x: nose("start").x, h: 0 });
  assert(floor.sess.punti === 0 && floor.sess.phase === "peek", "nascondino: toccare il pavimento non è toccare il muso");
  const found = go(hidden.sess, nose("start"));
  assert(found.sess.punti === 1 && found.sess.phase === "found" && found.events.includes("point"), "nascondino: il muso della prima uscita vale un punto");
  assert(!isPeekingFromTunnel(found.sess) && found.sess.prop.kind === "tunnel", "nascondino: dopo il muso resta visibile solo il tunnel");
  assert(isTunnelBaseAbovePet(found.sess), "nascondino: dopo il muso il tunnel resta sopra la canvas");
  assert(isTunnelBaseAbovePet(at("toTunnel", 1)), "nascondino: durante la pausa il tunnel copre la canvas");
  assert(isTunnelBaseAbovePet(at("peek", 1)), "nascondino: anche nel muso la variante completa resta sopra la canvas");
  assert(isTunnelBaseAbovePet(at("retreat", 1)), "nascondino: durante la pausa di fine giro il tunnel resta fermo");
  assert(!isPeekingFromTunnel(at("toTunnel", 1)) && !isPeekingFromTunnel(at("found", 1)) && !isPeekingFromTunnel(at("retreat", 1)), "nascondino: solo peek mostra una delle tre varianti");
  assert(isHiddenInTunnel(at("hide", 1)) && isPeekingFromTunnel(at("peek", 1)), "nascondino: hide resta nascosto e peek usa l'immagine completa già pronta");
  const next = go({ ...found.sess, timer: 0.01 });
  assert(next.sess.phase === "toTunnel" && next.sess.prop.kind === "tunnel" && next.sess.prop.x === tunnelX, "nascondino: il prossimo giro lascia il tunnel nella stessa posizione");
  assert(next.sess.tunnelHole === tunnelHoleForCycle(found.sess.cycle), "nascondino: il nuovo giro sceglie automaticamente l'uscita");
  const missed = go({ ...at("peek", 0.01, "end"), vite: 3 });
  assert(missed.sess.vite === 2 && missed.sess.phase === "retreat" && missed.sess.prop.kind === "tunnel", "nascondino: se si ritira scende un cuore");
  assert(go({ ...missed.sess, timer: 0.01 }).sess.phase === "toTunnel", "nascondino: dopo la pausa riparte da un nuovo giro");
  for (const phase of ["toTunnel", "hide", "peek", "found", "retreat"]) {
    const tick = go(at(phase, 1));
    assert(tick.targetX === tunnelX && tick.speed === 0 && tick.clip !== "run", `nascondino ${phase}: il peluche non si muove`);
    assert(isHiddenInTunnel(tick.sess) && tick.sess.prop.x === tunnelX, `nascondino ${phase}: corpo nascosto e tunnel fermo`);
  }
  for (const hole of ["start", "middle", "end"] as const) {
    const hit = go(at("peek", 1, hole), nose(hole));
    assert(hit.sess.punti === 1 && hit.sess.phase === "found", `nascondino: il muso dell'uscita ${hole} vale un punto`);
    const opening = tunnelOpening(tunnelX, petW, 700, hole);
    assert(Number.isFinite(opening.cx + opening.cy + opening.rx + opening.ry) && opening.rx > 0 && opening.ry > 0, `nascondino: geometria ${hole} valida`);
  }
  const start = tunnelOpening(tunnelX, petW, 700, "start"), middle = tunnelOpening(tunnelX, petW, 700, "middle"), end = tunnelOpening(tunnelX, petW, 700, "end");
  assert(start.cx < middle.cx && middle.cx < end.cx && middle.cy < start.cy && middle.cy < end.cy, "nascondino: inizio, centro e fine sono distinti");
  const chosen = new Set(Array.from({ length: 40 }, (_, i) => tunnelHoleForCycle(i)));
  assert(chosen.size === 3 && ["start", "middle", "end"].every((h) => chosen.has(h as "start" | "middle" | "end")), "nascondino: la scelta automatica copre tutti e tre i fori");
  const initialHoles = new Set([startSession("nascondino", 390, 156).tunnelHole, startSession("nascondino", 390, 200).tunnelHole, startSession("nascondino", 1440, 576).tunnelHole]);
  assert(initialHoles.size > 1, "nascondino: il primo giro non è sempre lo stesso foro");

  /* Il bordo opaco, non i 15 px transparenti della tela, appoggia al tappeto.
     Disegno e aperture condividono lo stesso offset: il muso resta nel foro. */
  const tunnelH = TUNNEL_HEIGHT * petW;
  const tunnelTop = 700 - tunnelH + tunnelH * TUNNEL_GROUND_OFFSET;
  const placed = placeProp({ sess: at("peek", 1, "middle"), petW, groundY: 700, t: 0, reduced: true });
  assert(placed.transform === `translate3d(${(tunnelX - TUNNEL_WIDTH * petW / 2).toFixed(1)}px, ${tunnelTop.toFixed(1)}px, 0)`, "nascondino: il tunnel usa il bordo opaco come appoggio");
  assert(Math.abs(tunnelTop + tunnelH * (1 - TUNNEL_GROUND_OFFSET) - 700) < 1e-9, "nascondino: il bordo opaco tocca il pavimento");
  const placedOpening = tunnelOpening(tunnelX, petW, 700, "middle");
  assert(Math.abs(tunnelTop + tunnelH * TUNNEL_HOLES.middle[1] - placedOpening.cy) < 1e-9, "nascondino: disegno e hit area usano la stessa geometria");
}

/* 10b. Rosicchia: scambio, osso lasciato a lui, tocchi sbagliati. Niente oggetti della stanza in gioco */
{
  const at = (kind: "bone" | "slipper", timer: number): SessionState => ({ ...startSession("rosicchia", W, 150), phase: "sniff", timer, life: 1.5, t: 10, lastInput: 9, prop: { kind, x: 180, y: 0 } });
  const go = (s: SessionState, tap?: { x: number; h: number }) => stepSession({ ...s, tap }, DT, W, 150, 1, { min: 58, max: W - 58 }, { petW: 86, objects: [{ id: "tazza", x: 180, up: true }] });
  const swap = go(at("slipper", 1), { x: 185, h: 10 });
  assert(swap.sess.punti === 1 && swap.sess.prop.kind === "bone" && isChewing(swap.sess) && sessionLine("rosicchia", "point", swap.sess)!.includes("Scambio"), "rosicchia: toccare la pantofola la scambia con l'osso");
  const late = go(at("slipper", 0.001));
  assert(late.sess.vite === VITE_MAX - 1 && late.sess.prop.kind === "slipper" && late.sess.phase === "chew", "rosicchia: troppo tardi, si gode la pantofola");
  const mine = go(at("bone", 1), { x: 180, h: 10 });
  assert(mine.sess.vite === VITE_MAX - 1 && sessionLine("rosicchia", "miss", mine.sess)!.includes("mio osso"), "rosicchia: l'osso è suo, non si tocca");
  assert(go(at("bone", 0.001)).sess.punti === 1, "rosicchia: lasciargli l'osso vale un punto");
  assert(go({ ...at("slipper", 1), tapAt: 9.8 }, { x: 180, h: 10 }).sess.phase === "sniff", "rosicchia: un tocco subito dopo un altro non vale");
  assert(go(at("slipper", 1), { x: 340, h: 10 }).sess.phase === "sniff", "rosicchia: toccare altrove non fa niente");
  const kinds: string[] = [];
  let sess = startSession("rosicchia", W, 100), petX = 100, last = "";
  for (let i = 0; i < 70 / DT && sess.phase !== "done"; i++) {
    const tick = stepSession(sess, DT, W, petX, 1, { min: 58, max: W - 58 }, { petW: 86 });
    sess = tick.sess; petX += Math.sign(tick.targetX - petX) * Math.min(Math.abs(tick.targetX - petX), tick.speed * DT);
    if (sess.phase === "sniff" && last !== "sniff") kinds.push(sess.prop.kind);
    if (sess.phase === "chew" && tick.clip === "chew") assert(Math.abs(petX - sess.prop.x) < 60, "rosicchia: l'oggetto è fra le sue zampe");
    if (tick.events.includes("knock")) assert(false, "rosicchia: non ribalta niente");
    last = sess.phase;
  }
  assert(kinds.length > 8 && kinds[0] === "slipper" && kinds.includes("bone") && !/bone,bone/.test(kinds.join()), `rosicchia: pantofole e ossi si alternano (${kinds.join()})`);
}

/* 11. Record e serie: la vittoria li alza, la sconfitta azzera solo la serie, dati rovinati non fanno danni */
{
  let r = applyResult(EMPTY_RECORDS, "scatola", "vinta", 2);
  r = applyResult(r, "scatola", "vinta", 1);
  assert(r.stelle.scatola === 2 && r.serie === 2, "record: resta il migliore, la serie sale");
  r = applyResult(r, "corda", "pari", 0);
  assert(r.serie === 2 && r.stelle.corda === undefined, "pari: non cambia niente");
  r = applyResult(r, "corda", "persa", 0);
  assert(r.serie === 0 && r.serieMax === 2 && r.stelle.scatola === 2, "sconfitta: azzera la serie, non le stelle");
  assert(JSON.stringify(parseRecords({ stelle: { scatola: 99, boh: 3, corda: "x" }, serie: -4 })) === JSON.stringify({ stelle: { scatola: 3 }, serie: 0, serieMax: 0 }), "record rovinati: ripuliti");
  assert(parseRecords("rotto") === EMPTY_RECORDS, "record illeggibili: si riparte da vuoto");
  const migrated = parseRecords({ stelle: { percorsi: 2 } });
  assert(migrated.stelle.nascondino === 2, "il vecchio record Percorsi diventa Nascondino");
  assert(parseRecords({ stelle: { percorsi: 1, nascondino: 3 } }).stelle.nascondino === 3, "se ci sono entrambe le chiavi vale il miglior record");
}

/* 12. Frasi: ogni gioco ha la sua per punto e cuore perso; chi guarda non viene chiamato in causa */
{
  for (const { id } of PLAY_SESSION_MODES) {
    const s: SessionState = { ...startSession(id, W, 100), lastInput: 1 };
    assert(sessionLine(id, "point", s), `${id}: frase per il punto`);
    assert(sessionLine(id, id === "capricciosa" ? "knock" : "miss", s), `${id}: frase per il cuore perso`);
  }
  const lost: SessionState = { ...startSession("scatola", W, 100), lastInput: 1, esito: "persa" };
  assert(!/colpa|brav[oa]|delus|trist|cattiv/i.test(sessionEndLine(lost)), "sconfitta: nessun rimprovero");
  assert(sfidaBond(3) > sfidaBond(2) && sfidaBond(2) > sfidaBond(1) && sfidaBond(NaN) === sfidaBond(1) && sfidaBond(99) === sfidaBond(3), "premio: cresce con le stelle e resta nei limiti");
}

/* 12b. Corda: comunque la si tiri resta lunga uguale (prima si stirava fino al doppio), e i due capi restano dove sono tenuti */
{
  for (const petW of [86, 160]) {
    const len = petW * ROPE_LEN, floor = 700;
    let rope = createRope({ x: 200, y: 700 - petW }, len, floor);
    let worst = 0, off = 0, bend = 0;
    const go = (n: number, pins: (i: number) => { mouth?: { x: number; y: number }; hand?: { x: number; y: number } }) => {
      for (let i = 0; i < n; i++) {
        const { mouth = null, hand = null } = pins(i);
        rope = stepRope(rope, 1 / 60, { mouth, hand, floor, len });
        worst = Math.max(worst, Math.abs(ropeLength(rope) / len - 1));
        if (mouth && i > 20) off = Math.max(off, Math.hypot(rope.p[1]!.x - mouth.x, rope.p[1]!.y - mouth.y));
        if (rope.p.some((q) => !Number.isFinite(q.x + q.y) || q.y > floor + len * 0.06)) throw new Error("corda fuori posto");
      }
    };
    const mouth = { x: 200, y: 700 - petW * 0.5 };
    go(60, () => ({ hand: { x: 260, y: 700 - petW } }));
    assert(Math.max(...rope.p.map((q) => q.y)) > 700 - petW * 0.4, `corda ${petW}: penzola verso il tappeto`);
    go(60, () => ({ mouth, hand: { x: 200 + petW * 6, y: 700 - petW * 0.6 } }));
    const slices = ropeSlices(rope, 40);
    for (const q of slices.slice(6, 33)) bend = Math.max(bend, Math.abs(q.rot));
    assert(bend < 0.25, `corda ${petW}: tirata lontano è tesa e dritta (${bend.toFixed(2)})`);
    go(300, (i) => ({ mouth, hand: { x: 200 + Math.sin(i / 3) * petW * 1.8, y: 700 - petW * (0.6 + Math.cos(i / 5) * 0.5) } }));
    go(90, (i) => ({ mouth: { x: 200 + i * 3, y: mouth.y } }));
    go(60, () => ({ hand: { x: 40, y: 600 } }));
    go(1, () => ({}));
    assert(worst < 0.001, `corda ${petW}: la lunghezza non cambia mai (scarto ${worst.toFixed(4)})`);
    assert(off < 0.5, `corda ${petW}: resta fra i denti (${off.toFixed(2)} px)`);
  }
  const bigger = stepRope(createRope({ x: 100, y: 600 }, 129, 700), 1 / 60, { mouth: null, hand: { x: 100, y: 600 }, floor: 700, len: 240 });
  assert(Math.abs(ropeLength(bigger) - 240) < 1, "corda: se il peluche cambia misura si rifà");
  /* mentre tira guarda sempre la corda, anche se viene trascinato all'indietro */
  let sess: SessionState = { ...startSession("corda", W, 195), phase: "tug", timer: 3, side: 1 };
  const at = (x: number) => { const t = stepSession(sess, DT, W, 195, 1, { min: 58, max: W - 58 }, { petW: 86, pointer: { x, h: 60, age: 0 } }); sess = t.sess; return t; };
  assert(at(300).hold === 1 && at(180).hold === 1 && at(100).hold === -1 && at(210).hold === -1 && at(290).hold === 1, "corda: si gira solo quando passa davvero dall'altra parte");
}

/* 12c. Zampe bagnate: tu asciughi, lui ci vuole passare sopra */
{
  const at = (over: Partial<SessionState>): SessionState => ({ ...startSession("acqua", W, 80), t: 5, lastInput: 5, phase: "sneak", timer: 2, prop: { kind: "puddle", x: 260, y: 0 }, ...over });
  const go = (s: SessionState, petX: number, pointer: { x: number; h: number; age: number } | null, tap?: { x: number; h: number }) => stepSession({ ...s, tap }, DT, W, petX, 1, { min: 58, max: W - 58 }, { petW: 86, pointer });
  let s = at({}), sweep = 0;
  while ((s.wet ?? 1) > 0 && sweep < 200) { sweep += 1; s = go({ ...s, timer: 2 }, 80, { x: 260 + (sweep % 2 ? 30 : -30), h: 10, age: 0 }).sess; }
  assert(s.punti === 1 && s.phase === "dry" && sweep > 12 && sweep < 40, `acqua: strofinando si asciuga e vale un punto (${sweep} passate)`);
  assert(go(at({}), 80, { x: 260, h: 10, age: 0 }).sess.wet === 1, "acqua: tenere fermo il dito non asciuga");
  let far = at({});
  for (let i = 0; i < 20; i++) far = go({ ...far, timer: 2 }, 80, { x: 60 + (i % 2) * 60, h: 10, age: 0 }).sess;
  assert(far.wet === 1, "acqua: strofinare altrove non asciuga");
  const shoo = go(at({}), 150, { x: 150, h: 40, age: 0 }, { x: 150, h: 40 });
  assert(shoo.events.includes("shoo") && shoo.sess.phase === "shooed" && shoo.targetX < 150, "acqua: un tocco su di lui e torna indietro");
  assert(!go(at({}), 150, { x: 262, h: 10, age: 0 }, { x: 262, h: 10 }).events.includes("shoo"), "acqua: il dito che si appoggia sull'acqua non lo caccia via");
  let wade = go(at({}), 260 - 86 * 0.45, null).sess, petX = 260 - 86 * 0.45;
  assert(wade.phase === "cross" && wade.vite === VITE_MAX - 1, "acqua: se ci entra perdi un cuore");
  for (let i = 0; i < 90 && wade.phase === "cross"; i++) { const t = go(wade, petX, null); wade = t.sess; petX += Math.sign(t.targetX - petX) * Math.min(Math.abs(t.targetX - petX), t.speed * DT); }
  const marks = wade.prints ?? [];
  assert(marks.length >= 3 && marks.some((p) => p.near) && marks.some((p) => !p.near) && wade.wet === 0, `acqua: lascia le impronte fuori dalla pozzanghera (${marks.length})`);
  const wiped = go(wade, petX, { x: marks[0]!.x, h: 5, age: 0 }).sess.prints!.length;
  assert(wiped < marks.length, "acqua: anche le impronte si puliscono");
  assert(!/NaN/.test(placeCloth({ sess: wade, petW: 86, groundY: 700, W, pointer: null }) + placeCloth({ sess: wade, petW: 86, groundY: 700, W, pointer: { x: 10, y: 650 } })), "acqua: il panno ha sempre un posto");
}

/* 13. Oggetti disegnati: numeri validi in ogni momento, pallina in bocca per ogni fotogramma */
{
  for (const { id } of PLAY_SESSION_MODES) {
    let sess = startSession(id, W, 150);
    for (let i = 0; i < 20 / DT && sess.phase !== "done"; i++) {
      sess = stepSession(sess, DT, W, 150 + Math.sin(i / 20) * 60, 1, { min: 58, max: W - 58 }, { petW: 86 }).sess;
      if (sess.prop.kind !== "none" && sess.prop.kind !== "rope" && !PROP_SIZE[sess.prop.kind]) { assert(false, `${id}: manca la misura di ${sess.prop.kind}`); break; }
      const at = placeProp({ sess, petW: 86, groundY: 700, t: sess.t, reduced: i % 2 === 0 });
      if (/NaN|Infinity/.test(at.transform) || !Number.isFinite(at.shadowW + at.shadowX + at.shadowO)) { assert(false, `${id}: posizione non valida`); break; }
    }
  }
  assert(Object.values(TUG_MOUTH).every(([x, y]) => x > 380 && y > 100 && y < 220), "corda: il punto della bocca sta sul muso della posa «tira»");
  assert(Object.values(RUN_MOUTH).every((f) => f.length === 4), "pallina in bocca: un punto per ogni fotogramma di corsa");
}

/* 14. Difficoltà: la tolleranza agisce sul gesto realmente richiesto. */
{
  const cordaAt = (difficulty: "tranquillo" | "svelto"): SessionState => {
    const sess: SessionState = {
      ...startSession("corda", W, 195, false, difficulty),
      phase: "tug", timer: 3, side: 1, t: 5, lastInput: 5, carrying: true, pull: 0,
      ptrX: 180, ptrH: 100,
    };
    return stepSession(sess, DT, W, 195, 1, { min: 14, max: W - 14 }, {
      petW: 86, pointer: { x: 190, h: 100, down: true, age: 0 },
    }).sess;
  };
  const easyCorda = cordaAt("tranquillo");
  const hardCorda = cordaAt("svelto");
  assert((easyCorda.gauge ?? 0) > (hardCorda.gauge ?? 0), "corda: lo stesso gesto vale più su Tranquillo che su Svelto");

  const wetAt = (difficulty: "tranquillo" | "svelto"): SessionState => {
    let sess: SessionState = {
      ...startSession("acqua", W, 80, false, difficulty),
      phase: "sneak", timer: 2, t: 5, lastInput: 5, wet: 1, prints: [], ptrX: 250, ptrH: 10,
      prop: { kind: "puddle", x: 260, y: 0 },
    };
    sess = stepSession(sess, DT, W, 80, 1, { min: 14, max: W - 14 }, {
      petW: 86, pointer: { x: 260, h: 10, down: true, age: 0 },
    }).sess;
    return stepSession(sess, DT, W, 80, 1, { min: 14, max: W - 14 }, {
      petW: 86, pointer: { x: 270, h: 10, down: true, age: 0 },
    }).sess;
  };
  assert((wetAt("tranquillo").wet ?? 1) < (wetAt("svelto").wet ?? 1), "acqua: lo stesso strofinio asciuga di più su Tranquillo");
}

if (failed > 0) {
  console.error(`Test sessioni di gioco falliti: ${failed} (passati ${passed})`);
  process.exit(1);
}
console.log(`✓ Test sessioni di gioco OK: ${passed} asserzioni verdi (9 modalità, punti e cuori su telefono e PC, scatola verso il dito, capricciosa con gli oggetti veri, record, frasi, oggetti).`);
