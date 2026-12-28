// Core di simulazione scena (`updateScene`) — Lotto 4C.
// Aggiorna lo stato mutando l'unico oggetto `simState` passato (zero re-render React), SENZA:
// React/hook, DOM (`window`/`document`/`style`), `performance.now` o `new Date()` (usa `now`, `dt`, `input.localHour`),
// né import di immagini `.webp` (i metadati della specie arrivano da `input.meta`).
// Tutti gli effetti esterni escono come eventi su `input.events` (applicati poi dal layer visivo).

import { dailyAnger, isAngry, makePeace, RABBIA_AL_SECONDO, SPAVENTO_IMPATTO, stepAnger, stepBrim, treatWait } from "./anger";
import { depthOf, footY, hopAt, landingLevel, levelOf, makeHop, objectPlaces, routeStep, type LevelId } from "./roomLevels";
import type { SimState, SimInput, SimEvent, Mode, ClipName, Emotion, CharacterId } from "./types";
import { clampN, moveToward, damp, GRAV, applyJump } from "./physics";
import { busyRug, decideNextBehavior, pickLineFor } from "./behavior";
import { gameContactScale } from "./scale";
import type { SayKey } from "./lines";
import { BORED_AT, advanceMind } from "../../../shared/animalMind";
import { startSession, stepSession } from "../features/play/playSession";
import { bathroomSpot } from "../../../shared/bathroom";
import { CHEW_CARRY_S, enforceSessionMode, startMischief } from "./modes";
import { pointerTease } from "./tease";
import { amuse, CHASE_FUN, GAME_END_FUN, GAME_FUN, isBored, runSpeed, WATCHING_S } from "./boredom";
import { displayedBodyMotion } from "./bodyMotion";
import { mealPetX, mealStep, placeMeal } from "./meal";
import { startDrink } from "./drink";
import { TREAT_CHEW_MS, treatBites } from "./treat";
import { temperPause } from "./temperActs";
import { BELLY_HALF } from "./belly";
import { createWorld, bisogniArrabbiato, healthOf, tickAngerDamage, withHealth } from "../../../shared/homeWorld";
import { TOGETHER_MS, WRONGS_TO_ILL, finishRecovery, recoveryActive, tickHealth, type IllCause } from "../../../shared/illness";
import { BEATS, DIZZY_MS, hurt, isIll, mustLieDown } from "./sick";
import { readMind, writeMind } from "./mind";

/** Durata del risveglio in secondi di simulazione (fasi: sleepPose <0.7, yawn 0.7-1.75, drowsy >=1.75). */
const WAKE_SIM_S = 2.4;

/** Agguato: quanta strada copre un giro completo di zampe (in larghezze del peluche) e quanti giri al secondo al massimo. */
const STALK_STRIDE = 0.31;
const STALK_STEPS_S = 1.7;
/* Il galoppo ha quattro pose: 1,5 giri/s = sei cambi gamba al secondo.
   Il limite basso evita lo slittamento a velocità normali; quello alto contiene
   lo sfarfallio negli scatti più veloci. La camminata non usa questi limiti. */
const RUN_MIN_CYCLES_S = 1.5;
const RUN_MAX_CYCLES_S = 1.8;

/** Mentre lo si cura (o beve, o gli gira la testa) il dito sullo schermo non lo fa correre. */
const CARED: ReadonlySet<Mode> = new Set<Mode>(["sick", "dizzy", "gulp", "drink", "care", "groom"]);
/** Cose che fa da solo e che ogni tanto racconta. */
/** Il segno sopra la testa quando sta male o ha sonno: goccia, sbuffo, zeta. */
const moodSign = (e: Emotion) => (e === "arrabbiata" ? "anger" : e === "triste" ? "tear" : e === "spaventata" ? "sweat" : e === "assonnata" ? "zzz" : null);
const NARRATED: ReadonlySet<SayKey> = new Set<SayKey>(["walk", "crouch", "groom", "stretch", "roll", "zoomies", "tail", "headbutt", "watch"]);
/** Quello che si fa solo sul tappeto. Riposare, guardare, pulirsi, fare le fusa e dormire vanno bene anche sulle panche. */
const ON_THE_RUG: ReadonlySet<Mode> = new Set<Mode>(["chase", "stalk", "eat", "ball", "playtime", "roll", "zoomies", "hide", "askFood", "askCuddle", "explore", "mischief", "game", "belly", "drink", "bored"]);

export function updateScene(simState: SimState, dt: number, now: number, input: SimInput): SimEvent[] {
  const s = simState;
  const events = input.events;
  events.length = 0;
  const rt = input.rt;
  const { w: W, h: H } = input;
  const ground = input.groundY;
  const petW0 = input.frontPetW ?? input.ninaW;
  /* piani della stanza: `gY` è la linea delle zampe dove si trova adesso (tappeto o panca) */
  const levels = input.levels ?? [];
  if (s.level && !levelOf(levels, s.level)) { s.level = 0; s.hop = null; s.route = null; }
  if (s.mode === "held") {
    if (s.lastMode !== "held") s.heldFrom = s.level ?? 0;
    s.level = 0; s.hop = null; s.route = null;
  }
  if (s.mode !== "air") s.perch = false;
  else if (s.lastMode === "held") s.perch = true;
  if (s.mode === "air") s.hop = null;
  let gY = footY(levelOf(levels, s.level), s.x, ground);
  const half = input.ninaW / 2;
  const xAtStart = s.x;
  /* spazio degli oggetti in piedi ai bordi; la Capricciosa invece ci va apposta */
  const naughty = s.session?.id === "capricciosa";
  const blockLeft = naughty ? 0 : input.blockLeftPx ?? 0;
  const blockRight = naughty ? 0 : input.blockRightPx ?? 0;
  let bob = 0;
  let rot = 0;
  let squashX = 1;
  let scaleY = 1;
  let clip: ClipName = "idle";
  let steering = false;
  const reduced = input.reduced;
  const rand = input.rng;
  const soundRef = { current: input.soundEnabled };
  const grabRef = { current: input.grab };
  const toyDragRef = { current: input.toyDrag };
  const mustGiveNameRef = { current: input.mustGiveName };
  const chatOpenRef = { current: input.chatOpen };
  const settingsOpenRef = { current: input.settingsOpen };
  const sayRef = { current: (text: string, ms = 3800) => events.push({ type: "say", text, ms }) };
  const burstRef = { current: (kind: string, count: number) => events.push({ type: "burst", kind, count }) };
  const actRef = { current: { mutate: (action: "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap") => events.push({ type: "care", action }) } };
  const playSound = (name: string, ch?: CharacterId) => { if (input.soundEnabled) events.push({ type: "sound", name, character: ch ?? s.character }); };
  const curDef = () => input.meta;
  const pickLine = (key: SayKey) => pickLineFor(s.character, key, rt.lastLineByKey, input.pick);
  const setBallOn = (v: boolean) => events.push({ type: "ui", key: "ballOn", value: v });
  const setBowlOn = (v: boolean) => events.push({ type: "ui", key: "bowlOn", value: v });
  const setSleepUi = (v: boolean | null) => events.push({ type: "ui", key: "sleeping", value: v });

  /* Il riposo dopo la terza pastiglia è autoritario e usa l'epoch, non i 90 secondi di una nanna.
     Se la pagina era chiusa, al primo frame si conclude solo quando è davvero scaduto. */
  const wallMs = input.wallMs;
  const savedHealth = healthOf(s.mindMeta.mondo, s.character);
  const currentHealth = finishRecovery(savedHealth, wallMs);
  if (currentHealth !== savedHealth) {
    if (s.mindMeta.mondo) s.mindMeta.mondo = withHealth(s.mindMeta.mondo, s.character, currentHealth);
    if (savedHealth.riposo > 0 && !recoveryActive(currentHealth, wallMs)) {
      s.sleeping = false;
      s.sleepSince = 0;
      s.sleepOverrideUntil = now + 12000;
      s.mode = "wake"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 2400;
      setSleepUi(false);
    }
  }
  const mandatoryRest = recoveryActive(healthOf(s.mindMeta.mondo, s.character), wallMs);
  if (mandatoryRest) {
    const enteringRest = !s.sleeping || !["sleep", "sleepRitual"].includes(s.mode);
    if (enteringRest) {
      setSleepUi(true);
      /* Una cura già iniziata si interrompe: non può finire o premiare mentre dorme. */
      s.finger = null; s.hover = null; s.hop = null; s.route = null; s.airTarget = null;
      s.session = null; s.ball = null; s.game = null; s.treatX = null;
      s.belly = null; s.giftUse = null; s.careTool = undefined; s.bowlUntil = 0;
      s.leak = false; s.dizzy = false;
      s.level = 0; s.y = ground;
      setBallOn(false); setBowlOn(false);
    }
    s.sleeping = true;
    if (!s.sleepSince) s.sleepSince = now;
    if (!["sleep", "sleepRitual"].includes(s.mode)) {
      s.mode = "sleepRitual"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 4200;
    }
    s.vx = 0; s.vy = 0;
  }

  const jumpRef = { current: (tx: number, ty: number, power = 1) => {
    applyJump(s, tx, ty, now, power);
    if (input.soundEnabled) events.push({ type: "sound", name: "jump", character: s.character });
  } };
  /* balzo fra due piani della stanza: mentre dura, quello che stava per fare aspetta */
  const startHop = (to: LevelId, x: number) => {
    s.hop = makeHop(levels, s.x, s.y, to, x, ground, input.reduced);
    s.vx = 0; s.vy = 0;
    if (input.soundEnabled) events.push({ type: "sound", name: "jump", character: s.character });
  };


    /* PRIORITA' ESPLICITA, una sola regola: sollevata vince su tutto;
       poi la nanna (rituale o palla) vince su azioni e autonomia.
       Nessuna condizione nascosta puo' impedire il cambio clip. */
    if (s.sleeping && !["held", "air", "land", "sleep", "sleepRitual"].includes(s.mode)) {
        s.mode = "sleepRitual";
        s.modeStartWall = now;
        s.modeTime = 0;
        s.modeEnd = now + 4200;
    }
    enforceSessionMode(s);


    if (s.mode !== s.lastMode) {
        s.lastMode = s.mode;
        s.modeTime = 0;
    }


    s.modeTime += dt;
    s.simElapsed = (s.simElapsed ?? 0) + dt;
    /* Un torto: si spaventa, dice quanto gli ha fatto male e, al terzo, si ammala. */
    const wronged = (cause: IllCause) => {
        if (mandatoryRest) return;
        const was = healthOf(s.mindMeta.mondo, s.character), shield = was.scudo && !was.malato; /* visitato: questo non conta */
        const count = hurt(s, cause, wallMs), ill = count >= WRONGS_TO_ILL;
        s.hurtAt = now;
        if (cause === "volo") s.dizzy = true; /* appena è sulle zampe gli gira la testa */
        if (cause === "volo" || ill) { s.emotionOverride = "spaventata"; s.emotionUntil = now + 3200; if (cause !== "volo") burstRef.current("sweat", 4); }
        sayRef.current(pickLine(shield ? "shielded" : ill ? "fellIll" : count === 2 ? (cause === "volo" ? "hurtAgain" : "furiousAgain") : cause === "volo" ? "hurt" : "furious"), 3400);
        events.push({ type: "health", news: shield ? "shield" : ill ? "ill" : "hurt" });
    };
    /* di nuovo sulle zampe dopo una caduta: se è arrabbiato batte la zampa, si scosta un po' e poi tiene il muso */
    const backOnPaws = () => {
        if (!isAngry(s)) { s.mode = "sit"; s.modeEnd = now + 7000; s.nextThink = now + rand(9000, 14000); return; }
        s.mode = "angry"; s.modeEnd = now + Math.min(3000, (s.anger / RABBIA_AL_SECONDO) * 1000); s.lastAngryAt = now;
        if (now - (s.hurtAt ?? -1e9) > 3000) sayRef.current(pickLine(s.brim?.warned && input.leakAllowed ? "inTime" : "putDown"), 2800);
        if (s.brim) s.brim.warned = false;
    };
    /* malato: si sdraia dov'è e aspetta la pastiglia */
    if (mustLieDown(s)) {
        s.mode = "sick"; s.modeTime = 0; s.modeStartWall = now; s.nextThink = now + 9000;
        s.vx = 0; s.route = null; s.belly = null; s.giftUse = null; s.airTarget = null;
        if (s.ball) { s.ball = null; setBallOn(false); }
        makePeace(s);
    }
    else if (s.mode === "sick" && !isIll(s)) { s.mode = "sit"; s.modeTime = 0; s.nextThink = now + 2500; }
    /* Pipì: gli è scappata per la troppa rabbia o per lo spavento (`stepBrim`). Corre sul tappetino appena ha le zampe
       a terra e la stanza è in vista: è una cosa da vedere, non da trovare già fatta. */
    if (s.sleeping) s.leak = false;
    if (s.leak && !s.session && !s.hop && ["sit", "watch", "walk", "loaf", "angry", "scared"].includes(s.mode)
        && !chatOpenRef.current && !settingsOpenRef.current && !mustGiveNameRef.current) {
        const world = s.mindMeta.mondo, petW = input.ninaW;
        const spot = bathroomSpot(world ? [
            ...world.messes.map((m) => m.x * W),
            ...objectPlaces(W, ground, petW0, levels, input.wide ?? false)
                .filter((p) => world.objects.some((o) => o.id === p.id && o.state !== "up"))
                .flatMap((p) => [p.pivot + p.dir * petW * 0.3, p.pivot + p.dir * petW]),
        ] : [], s.x, W, Math.max(W * 0.06, petW * 0.78), petW * 0.95);
        if (s.level) {
            /* è su un mobile: prima scende */
            if (s.route?.level !== 0) { s.mode = "walk"; s.modeTime = 0; s.speed = 100; s.targetX = s.x; s.route = { level: 0, x: clampN(spot, 60, W - 60) }; }
        }
        else {
            s.session = { ...startSession("bagno", W, s.x), prop: { kind: "none", x: spot, y: 0 } };
            s.mode = "session"; s.modeTime = 0; s.modeStartWall = now; s.route = null;
            makePeace(s); /* ha altro a cui pensare: il muso passa e la barra comincia a scendere */
        }
    }


    if (s.mode === "eat" && mealStep(s.modeTime * 1000) === 1 && !s.sleeping && soundRef.current) {
        if (now >= rt.nextEatChewAt) {
            playSound("eat", s.character);
            rt.nextEatChewAt = now + rand(1120, 1320);
        }
    }
    else {
        rt.nextEatChewAt = now + 100;
    }


    if (grabRef.current.pending && s.mode !== "held")
        s.vx = 0;


    /* guida morbida verso un obiettivo a terra: accelerazione e
       decelerazione (arrive), niente partenze/fermate istantanee */
    const steer = (targetX: number, maxSpeed: number, accel: number, arriveK: number) => {
        steering = true;
        const dx = targetX - s.x;
        const desired = clampN(dx * arriveK, -maxSpeed, maxSpeed);
        s.vx = moveToward(s.vx, desired, accel * dt);
        if (Math.abs(s.vx) > 16)
            s.dir = s.vx > 0 ? 1 : -1;
        return dx;
    };


    const locomotionClip = (): ClipName => (Math.abs(s.vx) > 118 ? "run" : "walk");


    const gaitPose = () => {
        /* Passi legati alla distanza percorsa a ritmo umano/leggibile:
           la corsa ha una cadenza minima di ~6 pose/s e un massimo di ~7,2;
           camminata ~4 pose/s. s.phase 0..1 = un ciclo completo di tutte le pose del clip. */
        if (clip === "stalk") {
            /* di soppiatto: un giro di zampe copre il passo vero del disegno, ma mai più in fretta di così */
            s.phase = (s.phase + Math.min(Math.abs(s.vx) / (input.ninaW * STALK_STRIDE), STALK_STEPS_S) * dt) % 1;
            bob = 0; rot = 0; scaleY = 1; squashX = 1;
            return;
        }
        const speed = Math.max(Math.abs(s.vx), 55);
        const run = Math.abs(s.vx) > 118;
        const cookie = s.character === "cookie";
        const cyclePx = run ? (cookie ? 210 : (s.character === "buddy" ? 350 : 395)) : (cookie ? 165 : (s.character === "buddy" ? 230 : 210));
        /* a tutta velocità le zampe girano più svelte, se no sembra scivolare */
        const legs = 1 - 0.28 * clampN((speed - 170) / 170, 0, 1);
        const distanceRate = speed / (cyclePx * legs);
        const phaseRate = run ? clampN(distanceRate, RUN_MIN_CYCLES_S, RUN_MAX_CYCLES_S) : distanceRate;
        s.phase = (s.phase + phaseRate * dt) % 1;
        const cyc = s.phase * Math.PI * 2;
        bob = reduced ? 0 : Math.abs(Math.sin(cyc)) * (cookie ? (run ? 6 : 3) : (run ? 3 : 1.3));
        rot = reduced ? 0 : Math.sin(cyc) * (cookie ? 1.4 : 1.0);
        scaleY = 1;
        squashX = 1;
    };


    /* --- giocattolo / pallina (sotto-passaggi fisici a 240 Hz quando non è in mano all'umano) --- */
    if (s.ball) {
        const b = s.ball;
        if (toyDragRef.current.active) {
            b.vx = 0;
            b.vy = 0;
            b.x = clampN(b.x, 28, W - 28);
            b.y = clampN(b.y, 75, ground);
        }
        else {
            const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
            const h = dt / steps;
            for (let i = 0; i < steps; i++) {
                b.vy += GRAV * 0.85 * h;
                b.x += b.vx * h;
                b.y += b.vy * h;
                if (b.y >= ground) {
                    b.y = ground;
                    b.vy = Math.abs(b.vy) > 180 ? -b.vy * 0.55 : 0;
                    b.vx *= 0.995;
                }
                if (b.x < 28) {
                    b.x = 28;
                    b.vx = Math.abs(b.vx) * 0.8;
                }
                if (b.x > W - 28) {
                    b.x = W - 28;
                    b.vx = -Math.abs(b.vx) * 0.8;
                }
                b.vx *= Math.pow(0.45, h);
            }
        }
        if (s.mode === "game")
            b.until = now + 3600000;
        if (now > b.until && s.mode !== "playtime" && s.mode !== "game") {
            s.ball = null;
            setBallOn(false);
            if (s.mode === "ball") {
                s.mode = "sit";
                s.nextThink = now + 600;
            }
        }
        const dxMove = s.prevBallX ? clampN(b.x - s.prevBallX, -40, 40) : 0;
        s.prevBallX = b.x;
        if (s.character === "cookie") {
            const rock = toyDragRef.current.active
                ? (reduced ? 0 : Math.sin(now / 150) * 14)
                : (s.mode === "game" && !reduced ? Math.sin(now / 360) * 6 : 0) + clampN(b.vx * 0.045, -24, 24);
            s.ballAngle = rock;
        } else if (!reduced) {
            s.ballAngle = (s.ballAngle ?? 0) + (toyDragRef.current.active ? Math.sin(now / 120) * 0.8 : dxMove * (180 / (Math.PI * 23)));
        }
    }


    /* rabbia: dieci punti al secondo in su e in giù; quando si svuota non lascia strascichi */
    if (stepAnger(s, dt, dailyAnger(s, now))) {
        events.push({ type: "mind", kind: "angerPassed" });
        if (s.mode === "angry") { s.mode = "sit"; s.vx = 0; }
        if (s.mode === "sit") { s.nextThink = now + 2600; if (now - (s.hurtAt ?? -1e9) > 4500) sayRef.current(pickLine("calmed"), 2200); }
    }
    else if (isAngry(s) && s.mode === "sit")
        s.nextThink = Math.max(s.nextThink, now + (s.anger / RABBIA_AL_SECONDO) * 1000 + 600); /* il muso si tiene da fermi */


    /* barra piena: un torto per arrabbiatura */
    if (s.anger >= 100 && !s.boiled && !s.sleeping) { s.boiled = true; wronged("rabbia"); }
    else if (s.anger < 50) s.boiled = false;


    /* oltre il pieno: prima avvisa, e chi lo mette giù fa in tempo; se no gli scappa */
    const brim = stepBrim(s, dt);
    if (brim && input.leakAllowed && !s.leak) {
        if (brim === "scappa") s.leak = true;
        sayRef.current(pickLine(s.leak ? "tooLate" : "holdIt"), 3400);
    }


    if (s.bowlUntil && now > s.bowlUntil) {
        s.bowlUntil = 0;
        setBowlOn(false);
    }


    /* Mente animale v22: bisogni e irritazione evolvono nel tempo (presenza, nanna), a passi di ~5 s di
       simulazione con la stessa funzione pura usata dal server. Niente più salti per frame. */
    /* giocando insieme la noia passa sotto gli occhi; chi guarda e basta non lo diverte */
    if (s.session && s.session.id !== "bagno" && s.session.lastInput !== undefined && s.session.t - s.session.lastInput < WATCHING_S) amuse(s, GAME_FUN * dt);
    if (isBored(s)) rt.boredPet = s.character;
    else if (rt.boredPet === s.character && s.needs.noia < 25 && ["sit", "watch"].includes(s.mode) && s.modeTime > 3 && !s.sleeping && !isAngry(s)) {
        rt.boredPet = null; /* prima finisce di dire com'è andato il gioco */
        sayRef.current(pickLine("fun"), 2600);
    }


    if (s.ready) {
        s.mindAcc += dt;
        if (s.mindAcc >= 5) {
            const present = !s.sleeping && s.mode !== "game" && !mustGiveNameRef.current
                && !chatOpenRef.current && !settingsOpenRef.current;
            writeMind(s, advanceMind(readMind(s), s.mindAcc / 60, { sleeping: s.sleeping, present, hour: input.localHour }));
            s.mindAcc = 0;
            /* v23: mondo della casa a passi di 5 s: rabbia da bisogni (sotto 20 fino a recupero) e danni agli oggetti */
            {
                const mm = readMind(s);
                const base = mm.mondo ?? createWorld(now);
                const latch = treatWait(s, now) === 0 && bisogniArrabbiato(base.arrabbiatoBisogni, { satiety: s.satiety, happiness: s.happiness, energy: s.energy });
                /* Buddy non rompe niente: con i bisogni bassi si consola con la pantofola */
                const chews = s.character === "buddy";
                const r = tickAngerDamage({ ...base, arrabbiatoBisogni: latch }, 5, () => rand(0, 1), !chews);
                writeMind(s, { ...mm, mondo: r.world });
                if (chews && r.due && !s.sleeping && !mustGiveNameRef.current && ["sit", "loaf", "watch", "crouch", "angry", "sad"].includes(s.mode)) {
                    startMischief(s, now, 0, W, petW0, "slipper");
                    events.push({ type: "autonomy", mode: "mischief", character: s.character });
                }
                if (latch && !s.sleeping && !isIll(s)) { s.emotionOverride = "arrabbiata"; s.emotionUntil = now + 6000; }
                /* fame, torti e punteggio da recuperare: contano solo i minuti passati davvero insieme, fuori dai giochi */
                const world = s.mindMeta.mondo;
                if (world && present && !s.session && now - s.lastInteract < TOGETHER_MS) {
                    const { health, news } = tickHealth(healthOf(world, s.character), 5, { satiety: s.satiety, owed: input.owed ?? false, wallMs });
                    s.mindMeta.mondo = withHealth(world, s.character, health);
                    if (news === "hungry" || news === "ill") {
                        s.emotionOverride = news === "ill" ? "spaventata" : "affamata"; s.emotionUntil = now + 5000;
                        sayRef.current(pickLine(news === "ill" ? "fellIll" : "starving"), 3600);
                    }
                    if (news === "soon") sayRef.current(pickLine("owedSoon"), 3800); /* il castigo non arriva mai senza preavviso */
                    if (news) events.push({ type: "health", news });
                }
            }
        }
    }
    if (!s.sleeping && s.ready) {
        const inGame = s.mode === "game";
        const nameGate = mustGiveNameRef.current;
        /* Richiamo attivo dell'attenzione "quando ha voglia": ha energia (>36), non dorme,
           non sta già giocando con te, è senza interazioni da un po' ed è annoiato o bisognoso.
           Frasi brevi (pochi caratteri), comportamento leggibile (si volta verso di te e fa un verso),
           e cooldown lungo variabile fra 56 e 92 secondi: MAI spam continuo! */
        const calmIdleMode = ["sit", "loaf", "watch", "crouch", "bored"].includes(s.mode);
        const sincePlay = now - s.lastInteract;
        const wantPlayDrive = s.traits.giocosa * 0.6 + (100 - s.traits.pigra) * 0.3;
        if (!inGame && !nameGate && calmIdleMode && !chatOpenRef.current && !settingsOpenRef.current
            && s.energy > 36 && s.happiness > 18
            && sincePlay > 32000 && now - s.lastCall > rt.nextCallGapMs
            && (s.needs.noia > 50 || sincePlay > 46000)
            && (s.energy > 50 || wantPlayDrive > 52)) {
            s.lastCall = now;
            rt.nextCallGapMs = rand(56000, 92000);
            rt.recallCount += 1;
            const wantCuddleScore = s.needs.coccole * (0.8 + s.traits.coccolona / 120);
            const wantToyScore = s.needs.noia * (0.75 + s.traits.giocosa / 120);
            const wantsCuddles = wantCuddleScore > wantToyScore + 10;
            const sp = s.character === "cookie" ? "cookie" : s.character === "buddy" ? "buddy" : "nina";
            const playLines: Record<string, string[]> = {
                nina: ["{nome}, giochiamo?", "Miao… giochiamo?", "Gomitolo? Dai, giochiamo!"],
                buddy: ["{nome}, giochiamo?", "Bau… lanciamo la pallina?", "Giochiamo dai!"],
                cookie: ["{nome}, saltelliamo?", "Mi annoio… giochiamo?", "Carota-gioco? Dai!"],
            };
            const cuddleLines: Record<string, string[]> = {
                nina: ["{nome}, una coccolina?", "Miao… coccoline?"],
                buddy: ["{nome}, una carezzina?", "Coccole? Bau!"],
                cookie: ["{nome}, una coccolina?", "Grattino sul muso?"],
            };
            const list = wantsCuddles ? cuddleLines[sp]! : playLines[sp]!;
            const phrase = list[Math.floor(rand(0, 1) * list.length)]!;
            rt.lastRecallText = phrase.replaceAll("{nome}", s.name || "ehi");
            s.mode = "meow";
            s.modeTime = 0;
            s.modeStartWall = now;
            s.modeEnd = now + 1700;
            s.nextThink = now + 9000;
            s.vx = 0;
            if (isBored(s)) { s.emotionOverride = "annoiata"; s.emotionUntil = now + 3800; }
            sayRef.current(phrase, 2400);
            s.thought = { icon: wantsCuddles ? "💗" : "🐾", text: wantsCuddles ? "coccole?" : "giochiamo?", until: now + 3400 };
        }
    }


    /* --- energia v12: in nanna sale di 20 punti/minuto (piena in ~5
       minuti), pappa e coccole ne danno un po'; il resto lo dice il server. Quando e' piena dopo una vera nanna si sveglia da sola. --- */
    if (s.ready) {
        if (s.sleeping)
            s.energy = clampN(s.energy + dt * (20 / 60), 0, 100);
        else
            s.energy = clampN(s.energy - dt * (3 / 3600), 0, 100);
        if (s.sleeping && !mandatoryRest && s.energy >= 100 && s.sleepSince && now - s.sleepSince > 90000 && s.mode === "sleep") {
            s.sleeping = false;
            s.sleepSince = 0;
            s.sleepOverrideUntil = now + 12000;
            s.noAutoSleepUntil = now + 240000;
            setSleepUi(false);
            s.mode = "wake";
            s.modeStartWall = now;
            s.modeTime = 0;
            s.modeEnd = now + 2600;
            s.emotionOverride = "felice";
            s.emotionUntil = now + 4000;
            sayRef.current(curDef().masc ? "Energia piena, {nome}! Sono ricaricato!" : "Energia piena, {nome}! Sono ricaricata!", 3000);
            actRef.current.mutate("wake");
        }
    }


    /* --- emozione corrente v15: da bisogni combinati, carattere e
       interazioni, con intensita' continua e transizioni morbide --- */
    {
        let emo: Emotion = "serena";
        if (s.sleeping)
            emo = "dorme";
        else if (isIll(s))
            emo = "malata";
        else if (isAngry(s))
            emo = "arrabbiata";
        else if (s.emotionOverride && now < s.emotionUntil)
            emo = s.emotionOverride;
        else if (s.mode === "angry" || (s.annoyance > 58 - s.traits.arrabbiata * 0.25 && treatWait(s, now) === 0))
            emo = "arrabbiata";
        else if (s.mode === "scared")
            emo = "spaventata";
        else if (s.mode === "headbutt" || s.mode === "purr" || s.mode === "knead" || s.mode === "askCuddle" || s.mode === "belly")
            emo = "amore";
        else if (s.mode === "eat" || s.mode === "drink")
            emo = "felice"; /* sta già mangiando: «Affamata» a pappa quasi finita non avrebbe senso */
        else if (s.satiety < 32 || s.mode === "askFood")
            emo = "affamata";
        else if (s.energy < 32 || (s.energy < 55 && (s.mode === "loaf" || s.mode === "yawn" || s.mode === "crouch")))
            emo = "assonnata";
        else if (s.happiness < 32 || s.mode === "sad")
            emo = "triste";
        else if (isBored(s))
            emo = "annoiata";
        else if (s.happiness > 68 && s.energy > 45)
            emo = "felice";
        const targetIntensity = emo === "arrabbiata" ? clampN(isAngry(s) ? 35 + s.anger * 0.6 : 45 + s.annoyance * 0.55, 0, 100)
            : emo === "amore" ? clampN(55 + s.happiness * 0.45, 0, 100)
                : emo === "affamata" ? clampN(105 - s.satiety, 0, 100)
                    : emo === "assonnata" ? clampN(100 - s.energy, 0, 100)
                        : emo === "triste" ? clampN(100 - s.happiness, 0, 100)
                            : emo === "annoiata" ? clampN(s.needs.noia, 0, 100)
                                : emo === "felice" ? clampN(s.happiness, 0, 100)
                                    : emo === "spaventata" || emo === "malata" ? 85
                                        : emo === "dorme" ? 60 : 38;
        s.emotionIntensity += (targetIntensity - s.emotionIntensity) * damp(3.2, dt);
        const plain = s.dizzy || s.mode === "dizzy" || s.mode === "gulp" || s.mode === "care"; /* pose da guardare: niente cuori o gocce davanti al muso */
        if (emo !== s.emotion) {
            s.emotion = emo;
            s.emotionSince = now;
            /* particelle coerenti al cambio di emozione. Cuori e stelle no: rispondono solo a quello che fa chi gioca */
            if (!s.sleeping && s.ready && s.mode !== "held" && !plain && now - s.lastEmotionParticle > 1100) {
                const kind = moodSign(emo);
                if (kind) {
                    s.lastEmotionParticle = now;
                    burstRef.current(kind, 2);
                }
            }
        }
        /* emissione continua discreta finche' l'emozione e' intensa */
        if (s.ready && !s.sleeping && s.mode !== "held" && !plain && s.emotionIntensity > 78
            && now - s.lastEmotionParticle > 1900) {
            const kind = moodSign(emo);
            if (kind) {
                s.lastEmotionParticle = now;
                burstRef.current(kind, 1);
            }
        }
    }


    /* --- dito: inseguimento con smoothing ma reattivo --- */
    /* il dito appoggiato su di lui non è una preda: aspetta fermo. È una presa solo se il dito l'ha rincorso */
    const fingerActive = !!(s.finger?.down) && !grabRef.current.pending && s.mode !== "held" && !s.sleeping && s.mode !== "sleepRitual" && s.mode !== "sleep";

    /* --- dito o mouse che gli passa davanti: prova ad acchiapparlo --- */
    const tease = pointerTease(s, input, now, gY);
    if (tease) {
        if (tease.kind === "leap")
            jumpRef.current(tease.x, tease.y + input.ninaW * 0.6, 1);
        else {
            s.mode = "bat";
            s.modeTime = 0;
            s.modeEnd = now + 700;
            s.vx = 0;
        }
        s.dir = tease.x >= s.x ? 1 : -1;
        if (now - s.lastCatchMsg > 9000) {
            s.lastCatchMsg = now;
            sayRef.current(pickLine("stalk"), 1500);
        }
    }


    /* pappa, giochi e corse si fanno sul tappeto: se è su una panca prima scende */
    if (s.level && !s.hop && (ON_THE_RUG.has(s.mode) || (s.mode === "session" && !naughty))) {
        const near = clampN(s.targetX, s.x - petW0 * 0.9, s.x + petW0 * 0.9);
        const x = (s.mode === "eat" || s.mode === "drink") && s.bowlX ? mealPetX(s.character, s.mode === "eat" ? 0 : 1, s.bowlX, s.dir, petW0)
            : ["askFood", "explore", "hide", "askCuddle"].includes(s.mode) ? near : s.x;
        startHop(0, clampN(x, Math.min(58, W / 2), Math.max(W - 58, W / 2)));
    }

    if (s.hop) {
        const h = s.hop, ms = dt * 1000;
        h.t += dt;
        const p = hopAt(h);
        s.x = p.x; s.y = p.y; s.vx = 0; s.vy = 0;
        if (Math.abs(h.x1 - h.x0) > 6) s.dir = h.x1 > h.x0 ? 1 : -1;
        clip = reduced ? "walk" : "leap";
        const jumpLen = Math.max(1, input.jumpFrameCount);
        s.playLeapIdx = Math.min(jumpLen - 1, Math.floor(p.k * jumpLen));
        /* il tempo dell'azione in corso non passa mentre è in volo */
        s.modeTime = Math.max(0, s.modeTime - dt);
        s.modeEnd += ms; s.modeStartWall += ms; s.nextThink += ms;
        if (s.bowlUntil) s.bowlUntil += ms;
        if (p.k >= 1) {
            s.level = h.to; s.hop = null;
            gY = footY(levelOf(levels, s.level), s.x, ground);
            s.y = gY;
            if (!reduced) { s.visScaleY = 0.9; s.visSquashX = 1.05; }
            if (soundRef.current) playSound("land", s.character);
        }
    }
    else if (fingerActive && s.finger && s.mode !== "air" && s.mode !== "eat" && s.mode !== "treat" && s.mode !== "purr" && s.mode !== "belly" && !CARED.has(s.mode)) {
        const f = s.finger;
        const dx = f.x - s.x;
        const fingerHigh = f.y < gY - 118;
        if (Math.abs(dx) > 74 || (s.mode === "chase" && Math.abs(dx) > 56 && !fingerHigh)) {
            /* lo dice quando corre davvero, e non a ogni passo */
            if (s.mode !== "chase" && now > (rt.nextChaseLineAt ?? 0)) { rt.nextChaseLineAt = now + rand(6000, 10000); sayRef.current(pickLine("chase"), 1700); }
            s.mode = "chase";
            steer(f.x, runSpeed(s, petW0, reduced), 1900, 3.6);
            amuse(s, CHASE_FUN * dt);
            clip = locomotionClip();
            gaitPose();
        }
        else if (fingerHigh) {
            if (s.mode !== "stalk") {
                s.mode = "stalk";
                s.modeEnd = now + 700;
                sayRef.current(pickLine("stalk"), 1600);
            }
            clip = "stalk";
            rot = Math.sin(s.modeTime * 21) * 2.2;
            scaleY = 0.95;
            s.dir = dx >= 0 ? 1 : -1;
            if (now >= s.modeEnd)
                jumpRef.current(f.x, f.y + 30, 1.02);
        }
        else {
            if (s.mode !== "bat") {
                s.mode = "bat";
                s.modeEnd = now + 650;
                s.dir = dx >= 0 ? 1 : -1;
                if (now - s.lastCatchMsg > 3500) {
                    s.lastCatchMsg = now;
                    if (s.game?.kind === "follow" && now < s.game.until) {
                        s.game.score += 1;
                        if (s.game.score >= 3) {
                            s.game = null;
                            s.emotionOverride = "felice";
                            s.emotionUntil = now + 5000;
                            burstRef.current("sparkle", 8);
                            sayRef.current(`Tre prese, {nome}! Il tuo dito non mi sfugge!`, 3200);
                        }
                        else
                            sayRef.current(pickLine("catch"), 2000);
                    }
                    else
                        sayRef.current(pickLine("catch"), 2000);
                    burstRef.current("heart", 6);
                    if (soundRef.current)
                        playSound("catch", s.character);
                    if (now - s.lastTapCall > 6000) {
                        s.lastTapCall = now;
                        actRef.current.mutate("tap");
                    }
                }
            }
            clip = "bat";
            bob = Math.abs(Math.sin(s.modeTime * 11)) * 11;
            rot = Math.sin(s.modeTime * 11) * 3 * s.dir;
        }
    }
    else {
        switch (s.mode) {
            case "held": {
                /* carezza lenta o pressione lunga ferma: non e' un sollevamento,
                   e' una coccola. Si lascia andare in fusa (memoria del piacere). */
                const heldMs = now - s.grabStart;
                const slowStroke = heldMs > 1400 && s.grabMoved > 30 && s.grabMoved < 190
                    && s.anchor.y > footY(levelOf(levels, s.heldFrom), s.x, ground) - 190;
                const longPress = heldMs > 1050 && s.grabMoved < 26;
                if (!s.sleeping && !s.liftAngry && (slowStroke || longPress)) {
                    s.finger = null;
                    events.push({ type: "mind", kind: "gentle" });
                    s.rewards.cuddle += 1;
                    s.emotionOverride = "amore";
                    s.emotionUntil = now + 6000;
                    s.mode = "purr";
                    s.modeEnd = now + 4600;
                    s.vx = 0;
                    s.vy = 0;
                    s.level = s.heldFrom ?? 0; /* la coccola lo lascia dov'era, anche sulla panca */
                    gY = footY(levelOf(levels, s.level), s.x, ground);
                    s.y = gY;
                    sayRef.current(pickLine("stroke"), 3000);
                    burstRef.current("heart", 8);
                    actRef.current.mutate("cuddle");
                    clip = "purr";
                    break;
                }
                clip = "held";
                const f = s.finger;
                /* Il perno (la collottola, dove il dito la tiene) segue il dito
                   1:1, senza ritardo. Il corpo invece PENZOLA sotto il perno:
                   pendolo vero, guidato da gravita' e dall'accelerazione del dito,
                   cosi' dondola, resta indietro quando la sposti e si assesta
                   quando ti fermi. Le zampe calciano a ritmo del dondolio. */
                if (f) {
                    s.anchor.x = f.x;
                    s.anchor.y = f.y;
                }
                const rawVx = (s.anchor.x - s.prevAnchor.x) / dt;
                const rawVy = (s.anchor.y - s.prevAnchor.y) / dt;
                const kv = damp(22, dt);
                s.anchorVel.x += (clampN(rawVx, -2400, 2400) - s.anchorVel.x) * kv;
                s.anchorVel.y += (clampN(rawVy, -2400, 2400) - s.anchorVel.y) * kv;
                const accX = clampN((s.anchorVel.x - s.prevAnchorVel.x) / dt, -9000, 9000);
                const accY = clampN((s.anchorVel.y - s.prevAnchorVel.y) / dt, -9000, 9000);
                s.prevAnchor = { ...s.anchor };
                s.prevAnchorVel = { ...s.anchorVel };
                const hEst = input.hEst;
                const L = Math.max(46, hEst * 0.55); /* perno -> centro di massa */
                const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
                const hh = dt / steps;
                const cross = s.liftAngry ? 25 + s.anger * 0.6 : s.annoyance; /* si dimena, di più se scocciato */
                for (let i = 0; i < steps; i++) {
                    const struggle = Math.sin(s.modeTime * (8.6 + cross * 0.05)) * (0.85 + cross * 0.03);
                    const alpha = -(GRAV / L) * Math.sin(s.theta)
                        - (accX / L) * Math.cos(s.theta)
                        + (accY / L) * Math.sin(s.theta) * 0.55
                        - 1.7 * s.omega
                        + struggle;
                    s.omega += alpha * hh;
                    s.theta += s.omega * hh;
                    s.theta = clampN(s.theta, -1.25, 1.25);
                }
                s.kickPhase += dt * (2.1 + Math.abs(s.omega) * 1.9 + Math.abs(s.anchorVel.y) / 420);
                const feetLen = hEst * 0.94;
                s.x = s.anchor.x + Math.sin(s.theta) * feetLen;
                s.y = s.anchor.y + Math.cos(s.theta) * feetLen;
                /* se il perno e' basso le zampette toccano terra e il corpo si
                   schiaccia morbido invece di affondare nel pavimento */
                if (s.y > gY) {
                    scaleY = clampN((gY - s.anchor.y) / Math.max(40, feetLen), 0.52, 1);
                    s.y = gY;
                }
                else {
                    /* allungamento elastico: sollevandola e dondolando si stira */
                    scaleY = 1 + clampN(Math.abs(s.omega) * 0.028, 0, 0.075)
                        + clampN(-s.anchorVel.y / 6500, 0, 0.06)
                        + Math.sin(now / 170) * 0.008;
                }
                squashX = 1 - (scaleY - 1) * 0.45;
                break;
            }
            case "air": {
                clip = s.vy > 300 || (s.vy > 120 && Math.abs(s.vx) < 130) ? "fall" : "leap";
                const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
                const h = dt / steps;
                /* lasciato cadere si posa sulla prima panca che trova; se salta da una panca ci ricade, o finisce sul tappeto */
                const under = s.perch ? levels : levels.filter((l) => l.id === s.level);
                gY = ground;
                /* lasciato con le zampe appena sotto il bordo di una panca: ci sale, invece di scivolare davanti al mobile */
                if (s.perch && s.modeTime <= dt * 1.5 && s.vy > -200) {
                    const near = landingLevel(levels, s.x, s.y - petW0 * 0.3, s.y);
                    if (near) s.y = footY(near, s.x, ground) - 1;
                }
                for (let i = 0; i < steps; i++) {
                    const prevY = s.y;
                    s.vy += GRAV * h;
                    s.x += s.vx * h;
                    s.y += s.vy * h;
                    const bench = s.vy > 0 ? landingLevel(under, s.x, prevY, s.y) : null;
                    if (bench) { gY = footY(bench, s.x, ground); s.level = bench.id; break; }
                    if (s.x < half * 0.7) {
                        s.x = half * 0.7;
                        s.vx = Math.abs(s.vx) * 0.65;
                        s.dir = 1;
                    }
                    if (s.x > W - half * 0.7) {
                        s.x = W - half * 0.7;
                        s.vx = -Math.abs(s.vx) * 0.65;
                        s.dir = -1;
                    }
                    if (s.y >= gY && s.vy > 0)
                        break;
                }
                rot = clampN(s.vy * 0.006, -7, 8);
                scaleY = 1;
                if (s.finger?.down && Math.abs(s.finger.x - s.x) < 56 && Math.abs(s.finger.y - (s.y - 90)) < 70) {
                    if (now - s.lastCatchMsg > 3000) {
                        s.lastCatchMsg = now;
                        sayRef.current(pickLine("catch"), 2100);
                        burstRef.current("heart", 8);
                        if (soundRef.current)
                            playSound("catch", s.character);
                        if (now - s.lastTapCall > 6000) {
                            s.lastTapCall = now;
                            actRef.current.mutate("tap");
                        }
                    }
                }
                if (s.y >= gY) {
                    s.y = gY;
                    if (gY === ground) s.level = 0;
                    const impact = s.vy;
                    /* lanciato, o lasciato cadere da molto in alto: è un torto */
                    if (s.perch && !s.sleeping && (s.flung || impact > SPAVENTO_IMPATTO)) { s.flung = false; wronged("volo"); }
                    if (input.leakAllowed && impact > SPAVENTO_IMPATTO && s.anger >= 100 && !s.sleeping) s.leak = true; /* pieno di rabbia e pure un volo: che spavento */
                    if (impact > 1580) {
                        s.vy = -impact * 0.34;
                        s.vx *= 0.6;
                        if (soundRef.current)
                            playSound("land", s.character);
                    }
                    else {
                        s.vy = 0;
                        s.landImpact = impact;
                        s.mode = "land";
                        s.modeEnd = now + 600;
                        if (isAngry(s) || now - (s.hurtAt ?? -1e9) < 2000) { /* arrabbiato: la battuta arriva quando si è sistemato sulle zampe. Fatto male: l'ha già detto */ }
                        else if (impact > 620 && !s.sleeping)
                            if (!rt.temperAct || rand(0, 1) < 0.25) sayRef.current(pickLine("land"), 1900);
                        if (soundRef.current)
                            playSound("land", s.character);
                    }
                }
                break;
            }
            case "land": {
                clip = "land";
                const t = clampN(s.modeTime / 0.5, 0, 1);
                const k = Math.sin(t * Math.PI);
                scaleY = 1 - k * 0.08;
                squashX = 1 + k * 0.05;
                s.landImpact = 0;
                if (now >= s.modeEnd && s.leak) { s.mode = "sit"; s.nextThink = now + 4000; } /* il bagno ha la precedenza sul muso */
                else if (now >= s.modeEnd && s.dizzy && !s.sleeping && now - (s.hurtAt ?? -1e9) < 4000) { s.mode = "dizzy"; s.modeEnd = now + DIZZY_MS; }
                else if (now >= s.modeEnd) backOnPaws();
                if (s.mode !== "land") s.dizzy = false;
                break;
            }
            case "dizzy": {
                /* seduto e stordito: ciondola, con le stelline che girano (le disegna la scena); poi muso, malattia o tutto come prima */
                clip = "dizzy";
                s.vx = 0;
                rot = reduced ? 0 : Math.sin(s.modeTime * 4.4) * 3.4 * clampN((s.modeEnd - now) / 900, 0, 1);
                if (now >= s.modeEnd) backOnPaws();
                break;
            }
            case "gulp": {
                /* la pastiglia va giù: smorfia, poi un sorso d'acqua */
                clip = "gulp";
                s.vx = 0;
                scaleY = reduced ? 1 : 1 - 0.028 * Math.abs(Math.sin(s.modeTime * 7)) * clampN((s.modeEnd - now) / 700, 0, 1);
                if (now >= s.modeEnd) {
                    burstRef.current("heart", 3); /* prima avrebbero coperto la smorfia */
                    startDrink(s, now, petW0, W, busyRug(s, input));
                    events.push({ type: "ui", key: "bowlOn", value: "acqua" });
                }
                break;
            }
            case "drink": {
                /* come la pappa: la ciotola è nella posa e resta ferma, lui le sta accanto */
                clip = "drink";
                s.vx = 0;
                s.x = mealPetX(s.character, 1, s.bowlX, s.dir, petW0);
                if (now >= s.modeEnd) {
                    s.mode = "sit"; s.modeEnd = now + 6000; s.nextThink = now + rand(7000, 11000);
                }
                break;
            }
            case "care": {
                /* cerotto o visita: seduto di fronte. Con lo stetoscopio al collo un cuoricino a ogni battito, poi l'interfaccia dice come sta */
                clip = "care";
                s.vx = 0;
                const ms = s.modeTime * 1000;
                if (s.careTool === "visita" && !reduced) scaleY = 1 + 0.018 * BEATS.reduce((m, b) => Math.max(m, ms >= b ? 1 - (ms - b) / 260 : 0), 0);
                if (s.careTool === "visita" && BEATS.some((b) => ms >= b && ms - dt * 1000 < b)) burstRef.current("heart", 1);
                if (s.careTool === "cerotto" && ms >= 2200 && ms - dt * 1000 < 2200) burstRef.current("heart", 3); /* prima si deve vedere il cerotto */
                if (now >= s.modeEnd) {
                    if (s.careTool === "visita") events.push({ type: "checkup" });
                    s.mode = "sit"; s.nextThink = now + rand(5000, 8000);
                }
                break;
            }
            case "sleep": {
                clip = "sleep";
                const breath = Math.sin(now / 1450);
                bob = breath * 1.6;
                scaleY = 1 + breath * 0.03;
                squashX = 1 + breath * 0.012;
                break;
            }
            case "sleepRitual": {
                clip = "sleepRitual";
                s.vx = 0;
                const t = Math.max(s.modeTime, (now - s.modeStartWall) / 1000);
                if (t < 2.5) {
                    const br = Math.sin(now / 1200);
                    scaleY = 1 + br * 0.02;
                    bob = br * 1.4;
                }
                else if (t < 3.4) {
                    const k = clampN((t - 2.5) / 0.9, 0, 1);
                    scaleY = 1 - Math.sin(k * Math.PI) * 0.03;
                }
                else {
                    const breath = Math.sin(now / 1450);
                    scaleY = 1 + breath * 0.028;
                    squashX = 1 - breath * 0.01;
                    bob = breath * 1.4;
                }
                if (now >= s.modeEnd) {
                    s.mode = "sleep";
                    s.modeStartWall = now;
                    s.modeTime = 0;
                }
                break;
            }
            case "knead": {
                clip = "knead";
                bob = Math.sin(s.modeTime * 3.2) * 1.0;
                rot = Math.sin(s.modeTime * 2.4) * 1.0;
                if (s.giftUse && Math.floor(s.modeTime / 1.3) !== Math.floor((s.modeTime - dt) / 1.3)) burstRef.current("heart", 1);
                if (now >= s.modeEnd) {
                    if (s.giftUse) events.push({ type: "gift", id: s.giftUse.id });
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "nap": {
                clip = "sleep";
                const breath = Math.sin(s.modeTime * 1.9);
                bob = breath * 1.4;
                scaleY = 1 + breath * 0.02;
                squashX = 1 + breath * 0.008;
                s.vx = 0;
                if (Math.floor((s.modeTime + 0.9) / 1.8) !== Math.floor((s.modeTime + 0.9 - dt) / 1.8)) burstRef.current("zzz", 1);
                if (now >= s.modeEnd) {
                    if (s.giftUse) events.push({ type: "gift", id: s.giftUse.id });
                    s.mode = "stretch"; s.modeStartWall = now; s.modeEnd = now + 2200;
                    s.nextThink = now + rand(9000, 13000);
                }
                break;
            }
            case "eat": {
                clip = "eat";
                /* annusa, mangia, si siede soddisfatto: la ciotola resta ferma e il corpo le si accosta
                   (engine/meal.ts). I morsi li disegna la posa: qui niente dondolio, muoverebbe anche la ciotola. */
                const step = mealStep(s.modeTime * 1000);
                if (step === 1 && Math.floor(s.modeTime * 3.6) !== Math.floor((s.modeTime - dt) * 3.6)) playSound("eat");
                s.vx = 0;
                if (!s.bowlX) {
                    const at = placeMeal(s.character, s.x, petW0, W);
                    s.bowlX = at.bowlX; s.dir = at.dir;
                }
                s.x = mealPetX(s.character, step, s.bowlX, s.dir, petW0);
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.thirsty = true; /* dopo la pappa viene sete */
                    s.modeEnd = now + 6000;
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "treat": {
                /* il dolcetto: tre morsi da seduto, poi si lecca i baffi. Il biscotto in bocca lo disegna la scena. */
                clip = "treat";
                s.vx = 0;
                const ms = s.modeTime * 1000, before = ms - dt * 1000;
                if (treatBites(ms) > treatBites(before) && soundRef.current) playSound("eat", s.character);
                if (ms < TREAT_CHEW_MS) scaleY = reduced ? 1 : 1 - 0.022 * Math.abs(Math.sin(s.modeTime * 8.5));
                else if (before < TREAT_CHEW_MS) {
                    s.emotionOverride = "felice"; s.emotionUntil = s.modeEnd + 2600;
                    burstRef.current("heart", 3);
                }
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(6000, 9000);
                }
                break;
            }
            case "sick": {
                /* sdraiato e tranquillo: respira piano e ogni tanto chiede la pastiglia */
                clip = "sick";
                s.vx = 0;
                scaleY = reduced ? 1 : 1 + Math.sin(now / 620) * 0.011;
                if (now >= s.nextThink) {
                    s.nextThink = now + rand(16000, 26000);
                    if (!chatOpenRef.current && !settingsOpenRef.current && !mustGiveNameRef.current) sayRef.current(pickLine("sick"), 3400);
                }
                break;
            }
            case "bored": {
                /* spalmato a terra: ogni tanto un gran sospiro lo sgonfia. Appena si diverte si rialza */
                clip = "bored";
                s.vx = 0;
                if (s.modeTime < 0.07 && soundRef.current) playSound("bored", s.character);
                const edge = Math.min(W / 2, petW0 * 0.72 + 6);
                s.x += (clampN(s.x, edge, W - edge) - s.x) * damp(9, dt);
                const sigh = s.modeTime % 4.2;
                scaleY = 1 + (reduced ? 0 : sigh < 1 ? Math.sin(sigh * Math.PI) * 0.03 : -Math.sin(clampN((sigh - 1) / 1.6, 0, 1) * Math.PI) * 0.018);
                squashX = 2 - scaleY;
                if (now >= s.modeEnd || s.needs.noia < BORED_AT / 2) {
                    s.mode = "sit";
                    s.nextThink = now + rand(5000, 9000);
                }
                break;
            }
            case "game": {
                // Modalita' gioco interattivo vera (non a tempo fisso!): resta attiva finche' l'umano non preme "Ferma gioco"
                // o sceglie un'altra azione di cura. Il giocattolo si muove se l'utente lo trascina, altrimenti obbedisce alla fisica.
                if (!s.ball) {
                    s.ball = { x: clampN(s.x + (s.dir >= 0 ? 95 : -95), 64, W - 64), y: gY, vx: 0, vy: -120, until: now + 3600000 };
                    setBallOn(true);
                }
                const b = s.ball!;
                b.until = now + 3600000;
                s.modeEnd = now + 60000;
                if (!mandatoryRest) s.sleeping = false;
                s.emotionOverride = "felice";
                s.emotionUntil = now + 3000;
                // La noia scende solo giocando davvero col giocattolo (non col bottone e non da seduto fermo).
                s.lastInteract = now;
                const gs = gameContactScale(W, H, s.sizeScale);
                const dxToy = b.x - s.x;
                const distToy = Math.abs(dxToy);
                const liftToy = Math.max(0, gY - b.y); // >0 quando l'utente alza il giocattolo da terra!
                const petRunningToToy = Math.abs(s.vx) > 35 * gs;
                const petLeapingForToy = s.y < gY - 2.5 || Math.abs(s.vy) > 30;
                const toyPlayedNear = distToy < 105 * gs && (toyDragRef.current.active || Math.hypot(b.vx, b.vy) > 25);
                if (petRunningToToy || petLeapingForToy || toyPlayedNear) {
                    amuse(s, CHASE_FUN * dt);
                }
                // 1) Decidiamo la velocita' orizzontale verso il giocattolo:
                //    - lontano (> 62 px): CORSA della specie (run -> COOKIE_SET.run [cRun*] / BUDDY_SET.run [bRun*] / NINA_SET.run)!
                //    - vicino: camminata corta / arresto attorno al giocattolo senza attraversarlo come un fantasma.
                const wantSpeed = distToy > 62 * gs ? (s.character === "cookie" ? 380 : 345) * gs : distToy > 34 * gs ? 115 * gs : 0;
                const targetXpet = distToy > 34 * gs ? (dxToy > 0 ? b.x - 26 * gs : b.x + 26 * gs) : s.x;
                steer(targetXpet, wantSpeed > 0 ? wantSpeed : 60 * gs, distToy > 62 * gs ? 2100 * gs : 1300, distToy > 62 * gs ? 4.2 : 3.0);
                if (distToy > 10)
                    s.dir = dxToy > 0 ? 1 : -1;
                // 2) SALTA DAVVERO quando il giocattolo viene sollevato in alto!
                const airborneBefore = s.y < gY - 2.5 || Math.abs(s.vy) > 25;
                if (!airborneBefore && liftToy > 64 * gs && now >= s.gameJumpAt) {
                    // Altezza del salto proporzionale a quanto viene alzato il giocattolo e alla taglia del peluche.
                    const jumpH = clampN(liftToy * 1.18 + 36 * gs, 108 * gs, 265 * gs);
                    s.vy = -Math.sqrt(2 * GRAV * jumpH);
                    rt.gameJumpT0 = now;
                    (s as unknown as {
                        playLeapIdx?: number;
                    }).playLeapIdx = 0;
                    s.gameJumpAt = now + 820; // intervallo naturale fra un salto e il successivo
                    if (soundRef.current && rand(0, 1) < 0.35)
                        playSound("catch", s.character);
                }
                // 3) Fisica verticale e orizzontale integrata qui (sotto-passaggi da 1/240s, niente trucchetti sul bob!).
                const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
                const h = dt / steps;
                for (let i = 0; i < steps; i++) {
                    if (s.y < gY || s.vy !== 0) {
                        s.vy += GRAV * h;
                        s.y += s.vy * h;
                        if (s.y >= gY) {
                            s.y = gY;
                            s.vy = 0;
                        }
                    }
                }
                const isJumpingNow = s.y < gY - 2.5 || s.vy < -40 || s.vy > 70;
                if (isJumpingNow) {
                    // In volo con il fotogramma di salto della specie giusta (pickFrame("leap") usa set.jump della specie)!
                    clip = "leap";
                    const jumpLen = input.jumpFrameCount;
                    const uJ = clampN((now - rt.gameJumpT0) / 620, 0, 0.999);
                    (s as unknown as {
                        playLeapIdx?: number;
                    }).playLeapIdx = Math.min(Math.max(0, jumpLen - 1), Math.floor(uJ * jumpLen));
                    bob = 0; // l'altezza e' data davvero da s.y, nessun bob finto!
                    rot = reduced ? 0 : clampN(-s.vy * 0.0022, -5, 5) * (s.dir >= 0 ? 1 : 1);
                    // Se durante il salto arriva vicino al giocattolo sollevato lo tocca/raggiunge davvero!
                    const headX = s.x + s.dir * 30 * gs;
                    const headY = s.y - 78 * gs;
                    const tCenterY = b.y - 21 * gs;
                    const dHeadToy = Math.hypot(headX - b.x, headY - tCenterY);
                    if (dHeadToy < 74 * gs && now - s.gameLastNudge > 850) {
                        s.gameLastNudge = now;
                        s.emotionOverride = "felice";
                        s.emotionUntil = now + 2500;
                        burstRef.current("heart", 3);
                        if (!toyDragRef.current.active) {
                            // Giocattolo libero: lo colpisce a mezz'aria e lo rilancia verso l'alto/di lato!
                            b.vx = clampN(b.vx * 0.3 + (rand(0, 1) < 0.5 ? -1 : 1) * rand(170, 280), -360, 360);
                            b.vy = -rand(190, 320);
                            b.until = now + 3600000;
                        }
                    }
                }
                else {
                    // A terra: corre col run della specie quando il giocattolo si sposta via; vicino gioca con la zampata!
                    s.y = gY;
                    if (Math.abs(s.vx) > 32 * gs && distToy > 34 * gs) {
                        clip = locomotionClip(); // "run" se |vx| > 118 (e vengono usati i fotogrammi run della specie!)
                        gaitPose();
                    }
                    else {
                        s.vx = moveToward(s.vx, 0, 1500 * dt);
                        const beat = Math.floor((now - s.modeStartWall) / 1500) % 3;
                        if (beat === 0) {
                            clip = "bat";
                        }
                        else if (beat === 1) {
                            clip = "playbow";
                            bob = reduced ? 0 : Math.abs(Math.sin(now / 160)) * 5;
                        }
                        else {
                            clip = "watch";
                        }
                        // Colpisce giocosamente con la zampata il giocattolo che e' a terra vicino (lo fa schizzare via per rincorrerlo!)
                        if (!toyDragRef.current.active && liftToy < 26 * gs && distToy < 95 * gs && now - s.gameLastNudge > 1250) {
                            s.gameLastNudge = now;
                            const kickDir = b.x >= s.x ? 1 : -1;
                            b.vx = kickDir * rand(150, 260);
                            b.vy = -rand(170, 260);
                            s.dir = kickDir;
                            if (now - s.lastTapCall > 12000) {
                                s.lastTapCall = now;
                                burstRef.current(curDef().ballParticle, 2);
                            }
                        }
                        // Zampate saltellanti di gioia (binky da coniglio felice per Cookie, saltino allegro per Buddy/Nina)
                        if (beat === 0 && reduced === false && now > s.gameNextBinky && gY - b.y < 95 * gs) {
                            s.gameNextBinky = now + rand(4500, 7000);
                            s.vy = -245 * Math.sqrt(gs);
                        }
                    }
                }
                break;
            }
            case "session": {
                /* v23: sessione di gioco a modalità: la macchina a stati decide dove andare, che gesto fare ed eventi */
                if (!s.session) { s.mode = "sit"; s.modeTime = 0; break; }
                /* capricciosa: tazza e vaso stanno sulle panche, prima bisogna salirci */
                const places = objectPlaces(W, ground, petW0, levels, input.wide ?? false);
                const prey = naughty && s.session.phase === "sneak" ? places.find((p) => p.id === s.session?.targetObj) : undefined;
                if (prey && prey.level !== (s.level ?? 0)) {
                    const leg = routeStep(levels, s.level ?? 0, s.x, { level: prey.level, x: prey.x + (prey.x < W / 2 ? 1 : -1) * petW0 * 0.62 }, petW0, W);
                    const dd = leg.walkTo - s.x, pace = Math.sign(dd) * Math.min(Math.abs(dd), 1.25 * petW0 * dt);
                    s.x += pace; s.vx = dt > 0 ? pace / dt : 0;
                    clip = "stalk";
                    if (Math.abs(pace) > 1e-6) { s.dir = pace > 0 ? 1 : -1; gaitPose(); }
                    s.face = s.dir;
                    s.session = { ...s.session, t: s.session.t + dt };
                    if (leg.hop && Math.abs(leg.walkTo - s.x) < 2) startHop(leg.hop.to, leg.hop.x);
                    break;
                }
                const bench = levelOf(levels, s.level);
                const edgeLo = bench ? bench.min : Math.max(half * 0.55, 58) + blockLeft;
                const edgeHi = bench ? bench.max : W - Math.max(half * 0.55, 58) - blockRight;
                const hv = s.hover;
                /* Nascondino usa il tappeto come riferimento anche se il peluche era partito da una panca. */
                const sessionGround = s.session.prop.kind === "tunnel" ? ground : gY;
                const sessionPetW = s.session.prop.kind === "tunnel" ? input.frontPetW ?? input.ninaW : input.ninaW;
                const tick = stepSession(s.session, dt, W, s.x, s.dir, { min: edgeLo, max: edgeHi }, {
                    petW: sessionPetW,
                    pointer: hv ? { x: hv.x, h: sessionGround - hv.y, age: Math.max(0, now - hv.t) / 1000, down: !!hv.pressed } : null,
                    objects: (s.mindMeta.mondo ?? createWorld(now)).objects.map((o) => ({ id: o.id, x: places.find((p) => p.id === o.id)!.x, up: o.state === "up" })),
                });
                s.session = tick.sess;
                clip = tick.clip;
                s.targetX = tick.targetX;
                if (tick.air) {
                    /* balzo verso il dito: la traiettoria è dell'arco. Con «riduci movimento» scatta rasoterra. */
                    s.x = tick.air.x; s.y = gY - (reduced ? 0 : tick.air.lift);
                    s.vx = 0; s.dir = tick.air.dir;
                    const jumpLen = Math.max(1, input.jumpFrameCount);
                    s.playLeapIdx = Math.min(jumpLen - 1, Math.floor(tick.air.k * jumpLen));
                }
                else {
                    const dd = tick.targetX - s.x;
                    const step = Math.sign(dd) * Math.min(Math.abs(dd), tick.speed * dt);
                    s.x = clampN(s.x + step, 14, W - 14);
                    if (Math.abs(step) > 1e-6) s.dir = step > 0 ? 1 : -1;
                    else if (tick.faceX !== undefined && Math.abs(tick.faceX - s.x) > 12) s.dir = tick.faceX > s.x ? 1 : -1;
                    /* Passo reale anche in sessione: la fase del passo avanza solo mentre il peluche si
                       sposta, così la corsa e la camminata scorrono di fotogramma in fotogramma. */
                    if (Math.abs(step) > 1e-6 && dt > 0) { s.vx = step / dt; gaitPose(); }
                    else s.vx = 0;
                }
                if (tick.hold) s.dir = tick.hold;
                if (clip === "tug") rot = reduced ? 0 : Math.sin(tick.sess.t * 11) * 2 * s.dir;
                s.face = s.dir;
                for (const e of tick.events) events.push({ type: "session", id: tick.sess.id, event: e, sess: tick.sess });
                if (tick.sess.phase === "done") {
                    if (tick.sess.id === "bagno") s.leak = false;
                    else if (tick.sess.lastInput !== undefined) amuse(s, GAME_END_FUN);
                    s.session = null; s.mode = "sit"; s.modeTime = 0;
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "playtime": {
                const t = Math.max(s.modeTime, (now - s.modeStartWall) / 1000);
                /* Se manca per qualsiasi motivo anomalo la mettiamo UNA sola volta (mai doppie!). */
                if (!s.ball) {
                    const startLeft = s.dir < 0;
                    s.ball = { x: clampN(startLeft ? 58 : W - 58, 58, W - 58), y: gY - 40, vx: startLeft ? 120 : -120, vy: -160, until: s.modeEnd + 120 };
                    setBallOn(true);
                }
                if (s.ball)
                    s.ball.until = Math.max(s.ball.until, now + 1200);
                if (t < 0.65) {
                    /* 1) Play-bow d'invito verso la pallina (posa singola laterale coerente col verso) */
                    clip = "playbow";
                    s.vx = moveToward(s.vx, 0, 1500 * dt);
                    if (s.ball)
                        s.dir = s.ball.x >= s.x ? 1 : -1;
                    bob = reduced ? 0 : Math.abs(Math.sin(t * 14)) * 4;
                    rot = reduced ? 0 : Math.sin(t * 14) * 2.5;
                }
                else if (t < 2.55) {
                    /* 2) Rincorsa vera dietro la pallina che scappa a rimbalzi controllati sul pavimento */
                    clip = "run";
                    if (s.ball) {
                        const distBall = s.ball.x - s.x;
                        /* Pallina viva: quando viene quasi raggiunta o rallenta troppo scappa nel verso opposto con spazio */
                        const kickKey = Math.floor((t - 0.65) / 0.55);
                        if (Math.abs(distBall) < 68 || (kickKey !== (s as unknown as {
                            playKickKey?: number;
                        }).playKickKey && t - 0.65 > 0.05)) {
                            (s as unknown as {
                                playKickKey?: number;
                            }).playKickKey = kickKey;
                            const away = s.ball.x >= s.x ? 1 : -1;
                            const nearRight = s.ball.x > W - 150, nearLeft = s.ball.x < 150;
                            const dirKick = nearRight ? -1 : nearLeft ? 1 : away;
                            s.ball.vx = dirKick * (230 + (kickKey % 2) * 60);
                            s.ball.vy = -250 - (kickKey % 2) * 70;
                            s.ball.x = clampN(s.ball.x, 46, W - 46);
                        }
                        /* Punto di arrivo davanti alla pallina, senza inversioni frenetiche ogni frame */
                        const chaseX = clampN(s.ball.x + (s.ball.x >= s.x ? -34 : 34), 50, W - 50);
                        steer(chaseX, 295, 1750, 4.2);
                        if (Math.abs(distBall) > 12)
                            s.dir = distBall > 0 ? 1 : -1;
                        gaitPose();
                        clip = "run";
                    }
                }
                else if (t < 3.15) {
                    /* 3) Balzo giocoso finale in avanti sulla pallina: pose di volo dirette da set.jump (profilo destra) */
                    const u = (t - 2.55) / 0.60;
                    const jumpLen = input.jumpFrameCount;
                    if (jumpLen >= 2) {
                        clip = "leap";
                    }
                    (s as unknown as {
                        playLeapIdx?: number;
                    }).playLeapIdx = Math.min(jumpLen - 1, Math.floor(u * jumpLen));
                    bob = reduced ? 0 : Math.sin(u * Math.PI) * 56;
                    rot = 0;
                    s.vx = moveToward(s.vx, 0, 900 * dt);
                }
                else {
                    /* 4) Mezzo secondo di calma prima di sedersi pulito */
                    s.vx = moveToward(s.vx, 0, 1500 * dt);
                    bob = 0;
                    if (s.ball)
                        s.dir = s.ball.x >= s.x ? 1 : -1;
                }
                if (t >= 3.6 || now >= s.modeEnd) {
                    s.mode = "sit";
                    s.modeStartWall = now;
                    s.modeTime = 0;
                    s.modeEnd = now + 2400;
                    s.nextThink = now + rand(2800, 4400);
                    s.vx = 0;
                    s.ball = null;
                    setBallOn(false);
                    s.game = null;
                    (s as unknown as {
                        playKickKey?: number;
                    }).playKickKey = undefined;
                }
                break;
            }
            case "ball": {
                if (!s.ball) {
                    s.mode = "sit";
                    s.nextThink = now + 500;
                    break;
                }
                const dx = s.ball.x - s.x;
                if (Math.abs(dx) > 52) {
                    steer(s.ball.x, 355, 1700, 3.4);
                    clip = locomotionClip();
                    gaitPose();
                }
                else {
                    clip = "bat";
                    bob = Math.abs(Math.sin(s.modeTime * 10.5)) * 13;
                    s.ball.vx = s.dir * rand(240, 380);
                    s.ball.vy = -rand(220, 380);
                    if (s.game?.kind === "fetch" && now < s.game.until) {
                        s.game.score += 1;
                        if (s.game.score >= 3) {
                            s.game = null;
                            s.emotionOverride = "felice";
                            s.emotionUntil = now + 5000;
                            burstRef.current("heart", 9);
                            sayRef.current(`Tre riporti, {nome}! Ho vinto io… o hai vinto tu?`, 3200);
                        }
                        else {
                            sayRef.current(pickLine("fetch"), 2000);
                        }
                    }
                    else if (rand(0, 1) < 0.3)
                        sayRef.current(pickLine("ball"), 1700);
                    s.mode = "bat";
                    s.modeEnd = now + 420;
                }
                break;
            }
            case "bat": {
                clip = "bat";
                bob = Math.abs(Math.sin(s.modeTime * 10.9)) * 11;
                rot = Math.sin(s.modeTime * 10.9) * 3 * s.dir;
                if (now >= s.modeEnd) {
                    if (s.ball && now < s.ball.until)
                        s.mode = "ball";
                    else {
                        s.mode = "sit";
                        s.nextThink = now + rand(400, 1100);
                    }
                }
                break;
            }
            case "walk": {
                /* una meta su un altro piano, o fuori dalla panca: ci si arriva a balzi */
                const at = levelOf(levels, s.level);
                if (!s.route && at && (s.targetX < at.min - 6 || s.targetX > at.max + 6)) s.route = { level: 0, x: s.targetX };
                if (s.route) {
                    const leg = routeStep(levels, s.level ?? 0, s.x, s.route, petW0, W);
                    s.targetX = leg.walkTo;
                    if (leg.hop) {
                        const left = steer(leg.walkTo, s.route.hurry ? 240 : Math.max(90, Math.min(s.speed, 128)), s.route.hurry ? 1500 : 760, 5);
                        clip = locomotionClip();
                        gaitPose();
                        if (Math.abs(left) < 12) startHop(leg.hop.to, leg.hop.x);
                        break;
                    }
                }
                const forcedRun = now < (s.forceRunUntil ?? 0);
                const running = forcedRun || s.speed > 130;
                const walkMaxSpd = forcedRun ? Math.max(s.speed, 230) : (running ? (s.route?.hurry ? 230 : 145) : Math.min(Math.max(s.speed, 48), 95));
                const dash = s.dash?.x === s.targetX ? s.dash.v : 0;
                const dx = dash ? steer(s.targetX, dash, 1900, 4.4) : steer(s.targetX, running ? walkMaxSpd : s.speed, running ? 2800 : 560, running ? (forcedRun ? 3.0 : 7.2) : 2.1);
                if (dash && Math.abs(s.vx) > 118) amuse(s, CHASE_FUN * dt);
                clip = locomotionClip();
                gaitPose();
                if (forcedRun) {
                    if (Math.abs(dx) < 26) {
                        s.targetX = s.x > W / 2 ? 70 : W - 70;
                        s.speed = 280;
                        s.dir = s.targetX > s.x ? 1 : -1;
                    }
                }
                else if (Math.abs(dx) < 14 && Math.abs(s.vx) < 55) {
                    s.x = s.targetX;
                    s.vx = 0;
                    s.speed = 0;
                    s.mode = "sit";
                    s.modeStartWall = now;
                    s.modeTime = 0;
                    s.modeEnd = now + rand(8500, 11000);
                    s.nextThink = now + rand(8500, 11000);
                    if (s.route?.then) {
                        s.mode = s.route.then;
                        s.nextThink = s.modeEnd + 2500;
                    }
                    if (s.route?.dir) s.dir = s.route.dir;
                    s.route = null;
                }
                break;
            }
            case "chase": {
                /* dito rilasciato mentre inseguiva: frenata morbida */
                clip = Math.abs(s.vx) > 40 ? locomotionClip() : "idle";
                if (Math.abs(s.vx) > 40)
                    gaitPose();
                if (Math.abs(s.vx) < 24) {
                    s.mode = "sit";
                    s.nextThink = now + rand(500, 1300);
                }
                break;
            }
            case "crouch": {
                clip = "crouch";
                bob = Math.sin(now / 1500) * 1.1;
                scaleY = 1 + Math.sin(now / 1500) * 0.03; /* accucciato non ha un battito di ciglia: si vede respirare */
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "groom":
            case "sip": {
                clip = s.mode;
                rot = Math.sin(s.modeTime * 2.4) * 1.2;
                bob = Math.sin(s.modeTime * 2.4) * 0.9;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "stretch": {
                clip = "stretch";
                const t = clampN(s.modeTime / 1.9, 0, 1);
                const k = Math.sin(t * Math.PI);
                squashX = 1 + k * 0.13;
                scaleY = 1 - k * 0.1;
                rot = -k * 3 * s.dir;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(7000, 12000);
                }
                break;
            }
            case "roll": {
                clip = "roll";
                const t = clampN(s.modeTime / 2.4, 0, 1);
                rot = Math.sin(t * Math.PI * 1.6) * 6 * s.dir;
                bob = Math.sin(t * Math.PI) * 2;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "belly": {
                clip = "belly";
                const b = s.belly ??= { at: null, careAt: 0 };
                if (!b.asked) { b.asked = true; sayRef.current(pickLine("bellyAsk"), 3000); }
                /* disteso occupa il doppio: rotolando si sposta quanto basta per starci tutto */
                const edge = Math.min(W / 2, petW0 * BELLY_HALF + 6);
                s.x += (clampN(s.x, edge, W - edge) - s.x) * damp(9, dt);
                const flop = reduced ? 0 : 1 - clampN(s.modeTime / 0.35, 0, 1);
                const wriggle = !reduced && b.at !== null && s.modeTime - b.at < 0.5;
                rot = flop * 9 + (wriggle ? Math.sin(s.modeTime * 17) * 0.9 : 0);
                scaleY = 1 + Math.sin(s.modeTime * 2.1) * 0.014;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(6000, 9000);
                }
                break;
            }
            case "stalk": {
                clip = "stalk";
                rot = Math.sin(s.modeTime * 6) * 1.0;
                scaleY = 0.94;
                if (now >= s.modeEnd && s.airTarget) {
                    jumpRef.current(s.airTarget.x, s.airTarget.y, 1);
                    s.airTarget = null;
                    clip = "leap"; /* salto volontario: parte subito con la posa di salto, mai flash di stalk! */
                }
                break;
            }
            case "meow": {
                clip = "meow";
                bob = Math.sin(s.modeTime * 2.4) * 1.2;
                rot = Math.sin(s.modeTime * 2.2) * 1.0;
                if (s.modeTime < 0.07 && soundRef.current)
                    playSound(curDef().voiceSound, s.character);
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "yawn": {
                clip = "yawn";
                scaleY = 1 + Math.sin(clampN(s.modeTime / 1.25, 0, 1) * Math.PI) * 0.03;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "wake": {
                clip = "wake";
                if (s.modeTime > 1.85) {
                    const k = Math.sin(clampN((s.modeTime - 1.85) / 0.65, 0, 1) * Math.PI);
                    squashX = 1 + k * 0.04;
                    scaleY = 1 - k * 0.03;
                }
                /* Fine del risveglio sul tempo di simulazione (come le sue fasi visive): a basso fps
                   il tempo di parete scorre più in fretta e tagliava la fase drowsy. */
                if (s.modeTime >= WAKE_SIM_S || now >= s.modeEnd + 60000) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "purr": {
                clip = "purr";
                rot = Math.sin(now / 1400) * 0.5;
                bob = Math.sin(now / 1200) * 1.1;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.modeEnd = now + 8000;
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "zoomies": {
                const dx = steer(s.targetX, 205, 1100, 3.6);
                clip = "zoomies";
                gaitPose();
                bob += Math.abs(Math.sin(s.phase * Math.PI * 2)) * 5;
                if (Math.abs(dx) < 26) {
                    s.zoomLegs -= 1;
                    if (s.zoomLegs <= 0) {
                        s.mode = "sit";
                        s.nextThink = now + rand(9000, 14000);
                    }
                    else
                        s.targetX = s.targetX > W / 2 ? 54 : W - 54;
                }
                break;
            }
            case "tail": {
                /* gira su sé stesso a saltelli: un giro, si ferma a guardarla, e via di nuovo dall'altra parte */
                clip = "tail";
                const lap = s.modeTime % 2.1, turn = 0.3;
                const spin = lap < 1.5 ? Math.floor(lap / turn) : 5;
                s.dir = (spin + Math.floor(s.modeTime / 2.1)) % 2 ? -1 : 1;
                const hop = lap < 1.5 && !reduced ? Math.sin(((lap % turn) / turn) * Math.PI) : 0;
                bob = hop * 9;
                rot = -hop * 5 * s.dir;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "hide": {
                if (Math.abs(s.targetX - s.x) > 12 && now < s.modeEnd) {
                    steer(s.targetX, 150, 900, 3);
                    clip = locomotionClip();
                    gaitPose();
                }
                else {
                    s.vx = 0;
                    clip = "hide";
                    s.dir = s.hideSide < 0 ? 1 : -1;
                    bob = Math.sin(now / 1500) * 1.0;
                }
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "explore": {
                const dx = steer(s.targetX, s.speed, 620, 2.2);
                clip = locomotionClip();
                gaitPose();
                if ((Math.abs(dx) < 9 && Math.abs(s.vx) < 25) || now >= s.modeEnd) {
                    s.mode = "watch";
                    s.modeEnd = now + rand(7000, 11000);
                    s.nextThink = now + rand(9000, 14000);
                }
                break;
            }
            case "watch": {
                clip = "watch";
                bob = Math.sin(now / 1300) * 1.0;
                rot = Math.sin(now / 2400) * 0.8;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 13000);
                }
                break;
            }
            case "loaf": {
                clip = "crouch";
                bob = Math.sin(now / 1700) * 1.0;
                scaleY = 1 + Math.sin(now / 1700) * 0.03;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(9000, 14000);
                }
                break;
            }
            case "headbutt": {
                clip = "headbutt";
                rot = Math.sin(s.modeTime * 1.8) * 3;
                bob = Math.sin(s.modeTime * 1.8) * 1.8;
                if (now >= s.modeEnd) {
                    s.mode = "purr";
                    s.modeEnd = now + 3600;
                    s.nextThink = now + rand(9000, 14000);
                }
                break;
            }
            case "askFood": {
                if (Math.abs(s.targetX - s.x) > 5 && now < s.modeEnd) {
                    steer(s.targetX, 52, 320, 2.2);
                    clip = "walk";
                    gaitPose();
                }
                else {
                    s.vx = moveToward(s.vx, 0, 700 * dt);
                    s.dir = s.bowlX >= s.x ? 1 : -1;
                    clip = s.character === "nina" ? "hungry" : "idle";
                    bob = Math.sin(now / 1400) * 0.9;
                    if (now >= rt.nextAskSoundAt) {
                        playSound("hungry", s.character);
                        rt.nextAskSoundAt = now + rand(4400, 6000);
                    }
                }
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.modeEnd = now + 8000;
                    s.nextThink = now + rand(9000, 14000);
                }
                break;
            }
            case "askCuddle": {
                if (Math.abs(s.targetX - s.x) > 14 && now < s.modeEnd) {
                    steer(s.targetX, 48, 320, 2.2);
                    clip = "walk";
                    gaitPose();
                }
                else {
                    clip = "idle";
                    bob = Math.sin(now / 1300) * 1.0;
                }
                if (now >= s.modeEnd) {
                    s.needs.coccole = 45;
                    s.mode = "sit";
                    s.modeEnd = now + 8000;
                    s.nextThink = now + rand(9000, 14000);
                    if (!rt.temperAct || rand(0, 1) < 0.35) sayRef.current(curDef().askCuddleFallbackSay, 2400); /* chi le chiede spesso non lo ripete ogni volta */
                }
                break;
            }
            case "angry": {
                clip = "angry";
                rot = Math.sin(s.modeTime * 2.2) * 1.0;
                bob = 0;
                /* Si allontana dal centro: non attacca nessuno, prende le distanze. */
                const awayDir = s.x > W / 2 ? 1 : -1;
                s.x = clampN(s.x + awayDir * 34 * dt, 60, W - 60);
                s.vx = 0;
                s.dir = awayDir;
                if (now >= s.modeEnd) {
                    if (!isAngry(s)) events.push({ type: "mind", kind: "angryEpisodeEnd" });
                    s.mode = "sit";
                    s.vx = 0;
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "scared": {
                clip = "scared";
                bob = 0;
                rot = 0;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            case "sad": {
                clip = "sad";
                bob = Math.sin(now / 1500) * 1.4;
                rot = Math.sin(now / 2100) * 1.0;
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.modeEnd = now + 8000;
                    s.nextThink = now + rand(9000, 14000);
                }
                break;
            }
            case "mischief": {
                if (s.character === "buddy") {
                    /* porta l'osso o la pantofola in un angolo tranquillo, si sdraia e rosicchia */
                    if (s.modeTime < CHEW_CARRY_S && Math.abs(s.targetX - s.x) > 14) {
                        steer(s.targetX, petW0 * 1.7, petW0 * 9, 3.4);
                        clip = "run";
                        gaitPose();
                    }
                    else {
                        s.vx = moveToward(s.vx, 0, 1400 * dt);
                        clip = "chew";
                    }
                    if (now >= s.modeEnd) {
                        s.mode = "sit";
                        s.modeEnd = now + 7000;
                        s.nextThink = now + rand(8000, 12000);
                    }
                    break;
                }
                /* dispetto breve (3,8s): agguato giocoso a scatti e zampate; non lascia palline nuove in scena */
                const fromLeft = s.x > W / 2;
                const targetX = clampN(fromLeft ? 72 : W - 72, 48, W - 48);
                if (s.modeTime < 1.7 && Math.abs(targetX - s.x) > 24) {
                    steer(targetX, 120, 650, 2.6);
                    clip = locomotionClip();
                    gaitPose();
                }
                else {
                    s.vx = moveToward(s.vx, 0, 1200 * dt);
                    clip = "bat";
                    bob = Math.abs(Math.sin(s.modeTime * 11)) * 12;
                    s.dir = s.x < W / 2 ? 1 : -1;
                }
                if (now >= s.modeEnd) {
                    s.mode = "sit";
                    s.modeEnd = now + 7000;
                    s.nextThink = now + rand(8000, 12000);
                }
                break;
            }
            default: {
                clip = "idle";
                bob = reduced ? 0 : Math.sin(now / 1300) * 1.0;
                rot = Math.sin(now / 2800) * 0.6;
                if (s.ready && !s.sleeping && now >= s.nextThink) {
                    const said = events.length;
                    decideNextBehavior(s, now, input);
                    /* ogni tanto racconta quello che fa, se non ha già detto qualcosa */
                    if (NARRATED.has(s.mode as SayKey) && now > (rt.nextNarrationAt ?? 0) && !events.slice(said).some((e) => e.type === "say") && rand(0, 1) < 0.4) {
                        rt.nextNarrationAt = now + rand(25000, 45000);
                        sayRef.current(pickLine(s.mode as SayKey), 2400);
                    }
                    s.recentModes = [...s.recentModes.slice(-2), s.mode];
                    if (now >= s.nextThink)
                        s.nextThink = now + rand(8000, 13000);
                }
            }
        }
    }


    /* finita una cosa scelta dal carattere, la prossima arriva con i suoi tempi */
    if (rt.temperAct && s.mode === "sit" && s.lastMode !== "sit") {
        rt.temperAct = false;
        s.nextThink = Math.min(s.nextThink, now + temperPause(s, rand));
    }
    if (s.giftUse && s.mode !== "knead" && s.mode !== "nap") s.giftUse = null; /* fa altro: il regalo non è più in uso */
    if (s.belly && s.mode !== "belly") s.belly = null;
    if (s.route && s.mode !== "walk") s.route = null; /* ha cambiato idea: la meta non vale più */
    /* integrazione a terra: attrito morbido quando non guida */
    if (!s.hop && s.mode !== "held" && s.mode !== "air") {
        if (!steering)
            s.vx = moveToward(s.vx, 0, 1050 * dt);
        /* la sessione ha già spostato il peluche: qui la velocità serve solo al passo */
        if (s.mode !== "session")
            s.x += s.vx * dt;
        /* sul cuscino o sull'angolino sta seduto più in alto */
        const floor = gY - (s.giftUse ? s.giftUse.seat : 0);
        if (s.giftUse) s.x += (s.giftUse.x - s.x) * damp(7, dt);
        if (s.mode !== "game" && !s.session?.leap) {
            s.y += (floor - s.y) * damp(11, dt);
            if (Math.abs(floor - s.y) < 0.5)
                s.y = floor;
        }
    }


    const standing = levelOf(levels, s.level);
    if (s.hop) { /* in volo fra due piani: la traiettoria è già decisa */ }
    else if (standing && s.mode !== "held" && s.mode !== "air") {
        /* sulla panca non si va oltre il bordo; chi ci cade sull'orlo si sistema con calma */
        if (s.x < standing.min) s.x = Math.min(standing.min, Math.max(s.x, xAtStart) + 160 * dt);
        else if (s.x > standing.max) s.x = Math.max(standing.max, Math.min(s.x, xAtStart) - 160 * dt);
    }
    else if (s.mode !== "held" && s.mode !== "air") {
        const edge = Math.max(half * 0.55, 58);
        s.x = clampN(s.x, edge, W - edge);
        /* accanto agli oggetti in piedi non si entra; chi è già lì (dopo un dispetto) si scosta con calma, senza scatti */
        const lo = edge + blockLeft;
        const hi = W - edge - blockRight;
        if (s.x < lo) s.x = xAtStart < lo ? Math.min(lo, Math.max(s.x, xAtStart) + 160 * dt) : lo;
        else if (s.x > hi) s.x = xAtStart > hi ? Math.max(hi, Math.min(s.x, xAtStart) - 160 * dt) : hi;
    }
    else if (s.mode === "air")
        s.x = clampN(s.x, half * 0.55, W - half * 0.55);


    /* svolta: la faccia ruota passando di profilo, niente flip istantaneo.
       Il minimo resta largo (0.38): mai assottigliarsi fino a sparire. */
    s.face = moveToward(s.face, s.dir, dt * 24);




    /* posa dell'emozione: da fermo/accucciato l'espressione si legge sul
       corpo (supplica se affamata, orecchie basse se triste, ecc.) */
    if (!s.sleeping && s.mode !== "held" && s.mode !== "air"
        && (isAngry(s) || (s.emotionOverride && now < s.emotionUntil))
        && ["sit", "watch"].includes(s.mode)
        && clip !== "walk" && clip !== "run") {
        const emoClip: Partial<Record<Emotion, ClipName>> = {
            arrabbiata: "angry", amore: "love", felice: "happy", triste: "sad",
            spaventata: "scared", affamata: "hungry",
            assonnata: "sleepy", serena: s.mode === "sit" ? "calm" : undefined,
        };
        const mapped = emoClip[s.emotion];
        if (mapped) {
            clip = mapped;
            const t = now / 1000;
            if (mapped === "happy") {
                bob = Math.abs(Math.sin(t * 1.8)) * 2.2;
                rot = Math.sin(t * 1.2) * 1.2;
            }
            else if (mapped === "hungry") {
                bob = Math.sin(t * 1.6) * 1.2;
                rot = Math.sin(t * 0.9) * 0.9;
            }
            else if (mapped === "sleepy") {
                bob = Math.sin(t * 1.2) * 1.4;
                rot = Math.sin(t * 1.1) * 1.8;
            }
            else if (mapped === "angry") {
                rot = Math.sin(t * 2.2) * 1.2;
                bob = 0;
            }
            else if (mapped === "scared") {
                rot = Math.sin(t * 3.0) * 0.8;
                bob = 0;
            }
            else if (mapped === "sad") {
                bob = Math.sin(t * 1.1) * 1.1;
            }
            else if (mapped === "love") {
                rot = Math.sin(t * 1.5) * 2.0;
                bob = Math.abs(Math.sin(t * 1.5)) * 1.6;
            }
            /* transizione: piccolo rimbalzo morbido al cambio emozione */
            const since = (now - s.emotionSince) / 1000;
            if (since < 0.45) {
                const k = Math.sin((since / 0.45) * Math.PI);
                scaleY *= 1 + k * 0.045;
                squashX *= 1 - k * 0.03;
            }
        }
    }

  /* più lontano = un po' più piccolo, senza scatti */
  s.depth = (s.depth ?? 1) + (depthOf(levelOf(levels, s.hop ? s.hop.to : s.level)) - (s.depth ?? 1)) * damp(8, dt);

  /* Valori visivi accumulati: il renderer li legge per disegnare. «Riduci movimento» si applica qui, per tutte le modalità. */
  const shown = displayedBodyMotion({ bob, rot, scaleY, squashX }, { reduced, held: s.mode === "held" });
  s.visBob += (shown.bob - s.visBob) * damp(9, dt);
  s.visRot += (shown.rot - s.visRot) * damp(7, dt);
  s.visScaleY = (s.visScaleY ?? 1) + (shown.scaleY - (s.visScaleY ?? 1)) * damp(14, dt);
  s.visSquashX = (s.visSquashX ?? 1) + (shown.squashX - (s.visSquashX ?? 1)) * damp(14, dt);
  s.simClip = clip;
  return events;
}
