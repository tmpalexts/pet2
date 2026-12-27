// Comportamento autonomo e personalità di scena (Lotto 4C): estratto dalla funzione `think` della v21.
// Modulo PURO: nessun React, DOM, `window`, `performance.now`, `new Date()` o immagine `.webp`.
// Muta l'unico oggetto `s` passato per reference ed emette effetti esterni come `SimEvent` su `input.events`.

import { recallBubbleLine } from "../companionText";
import { linesForCharacter, type SayKey } from "./lines";
import { clampN } from "./physics";
import { askForMeal } from "./meal";
import { startMischief } from "./modes";
import { startDrink, wantsWater } from "./drink";
import { treatWait } from "./anger";
import { actByTemper } from "./temperActs";
import { amuse, isBored, startBored, TROUBLE_AT } from "./boredom";
import { objectPlaces, seaSeatX } from "./roomLevels";
import type { SimState, SimInput, Mode } from "./types";
import { GRUMPY_AT, sensitivity } from "../../../shared/animalMind";
import { AUTONOMY_MEMORY_MODES, autonomyWeight, learnedHabitMode, environmentPhase, isAutonomyMode } from "../../../shared/autonomy";

export function pickLineFor(
  character: "nina" | "buddy" | "cookie",
  key: SayKey,
  lastByKey: Record<string, string>,
  pick: <T>(arr: readonly T[]) => T,
): string {
  const lines = linesForCharacter(character)[key] || ["Miao!"];
  const id = `${character}:${key}`;
  const fresh = lines.filter((l) => l !== lastByKey[id]);
  const chosen = pick(fresh.length ? fresh : lines);
  lastByKey[id] = chosen;
  return chosen;
}

/** Dove il tappeto è già occupato (macchie, oggetti caduti, biscotto), in pixel: lì niente ciotole. */
export function busyRug(s: SimState, input: SimInput): number[] {
    const W = input.w, petW = input.frontPetW ?? input.ninaW, world = s.mindMeta.mondo;
    if (!world) return [];
    return [
        ...world.messes.map((m) => m.x * W),
        ...objectPlaces(W, input.groundY, petW, input.levels ?? [], input.wide ?? false)
            .filter((p) => world.objects.some((o) => o.id === p.id && o.state !== "up"))
            .flatMap((p) => [p.pivot, p.pivot + p.dir * petW]),
        ...(s.treatX == null ? [] : [s.treatX]),
    ];
}

export function decideNextBehavior(s: SimState, now: number, input: SimInput): void {
  const rt = input.rt;
  const groundY = () => input.groundY;
  const sizeRef = { current: { w: input.w, h: input.h } };
  const rand = input.rng;
  const pickFrom = input.pick;
  const mustGiveNameRef = { current: input.mustGiveName };
  const sayRef = { current: (text: string, ms = 3800) => input.events.push({ type: "say", text, ms }) };
  const burstRef = { current: (kind: string, count: number) => input.events.push({ type: "burst", kind, count }) };
  const actRef = { current: { mutate: (action: "feed" | "cuddle" | "play" | "sleep" | "wake" | "tap") => input.events.push({ type: "care", action }) } };
  const curDef = () => input.meta;
  const setBowlOn = (v: boolean) => input.events.push({ type: "ui", key: "bowlOn" as const, value: v });
  const setSleepUi = (v: boolean | null) => input.events.push({ type: "ui", key: "sleeping" as const, value: v });
  const reduced = input.reduced;
  const pickLine = (key: SayKey) => pickLineFor(s.character, key, rt.lastLineByKey, input.pick);
  const autonomyEvent = (mode: Mode) => {
    if (isAutonomyMode(mode) && AUTONOMY_MEMORY_MODES.has(mode)) {
      input.events.push({ type: "autonomy", mode, character: s.character });
    }
  };

        if (mustGiveNameRef.current || s.mode === "game") {
        s.mode = s.mode === "game" ? "game" : "sit";
        s.nextThink = now + 3500;
        return;
    }
    if (!s.name) {
        /* sta aspettando di sapere come chiamarti: resta vicina e guarda */
        if (Math.abs(s.x - sizeRef.current.w / 2) > 46) {
            s.targetX = sizeRef.current.w / 2;
            s.speed = 240;
            s.mode = "walk";
        }
        else {
            s.mode = "watch";
            s.modeEnd = now + 6000;
        }
        return;
    }
    /* Se l'utente ha cliccato sul pavimento, arriva fino a quel punto prima di pensare ad altro! */
    if (s.mode === "walk" && now < s.nextThink && Math.abs(s.targetX - s.x) > 18) {
        s.nextThink = now + 500;
        return;
    }
    /* carattere appena cambiato: si fa vedere subito com'è */
    if (s.temperShow) {
        s.temperShow = false;
        if (actByTemper(s, now, input, true)) return;
    }
    /* Dopo che l'umano ha appena premuto Pappa, Gioca, Coccole o Nanna resta tranquillo:
       niente dispetti o modalità a sorpresa che gli rubano la scena! */
    if (now - s.lastLocalActionAt < 14000) {
        s.mode = "sit";
        s.modeEnd = now + 6000;
        s.nextThink = now + rand(7000, 11000);
        return;
    }
    const W = sizeRef.current.w;
    const hour = input.localHour;
    const phase = environmentPhase(hour);
    const notte = hour >= 22 || hour < 6;
    const mattina = hour >= 6 && hour < 11;
    const sera = hour >= 18 && hour < 22;
    const dow = input.weekday;
    const weekend = dow === 0 || dow === 6;
    const brainInfo = s.brainInfo;
    const tr = s.traits;
    const say = (t: string, ms = 2400) => sayRef.current(t, ms);
    /* le panche: su quella bassa si accuccia, da quella alta guarda il mare. Falso se lo schermo ha un piano solo. */
    const levels = input.levels ?? [];
    const climbTo = (to: 1 | 2): boolean => {
        const bench = levels[to - 1];
        if (!bench) return false;
        const x = to === 2 ? seaSeatX(levels, input.wide ?? false)! : rand(bench.min + (bench.max - bench.min) * 0.4, bench.max);
        s.route = to === 2 ? { level: 2, x, then: "watch", dir: 1 } : { level: 1, x, then: "loaf" };
        s.mode = "walk"; s.speed = rand(84, 104) * (reduced ? 0.7 : 1); s.targetX = s.x;
        return true;
    };
    /* da giù sale volentieri; da su dopo un po' scende o si sposta di gradino */
    const changeLevel = () => {
        const to = s.level ? (rand(0, 1) < 0.55 ? 0 : s.level === 1 ? 2 : 1) : rand(0, 1) < 0.4 ? 1 : 2;
        if (to && climbTo(to as 1 | 2)) return;
        s.mode = "walk"; s.speed = rand(60, 80); s.targetX = s.x;
        s.route = { level: 0, x: rand(W * 0.25, W * 0.75) };
    };
    /* 1. fame: va alla ciotola e chiede pappa per nome */
    if (s.satiety < 36) {
        const petW = input.frontPetW ?? input.ninaW;
        const at = askForMeal(s.character, s.x, petW, W, busyRug(s, input));
        s.bowlX = at.bowlX;
        s.bowlUntil = now + 7000;
        setBowlOn(true);
        s.targetX = clampN(at.petX, 52, W - 52);
        s.mode = "askFood";
        s.modeEnd = now + 7000;
        rt.nextAskSoundAt = now + 700;
        const usual = brainInfo?.usualFeedHour;
        if (usual !== null && usual !== undefined && Math.abs(usual - hour) <= 1) {
            {
            }
            say(pickLine("routine"), 3200);
        }
        else if (s.energy < 40 && sera) {
            {
            }
            say(`Ho fame e sono ${curDef().masc ? "stanco" : "stanca"}, {nome}: prima la pappa, poi la nanna?`, 3400);
        }
        else {
            {
            }
            say(pickLine("askFood"), 3000);
        }
        return;
    }
    /* 1b. sete: beve da solo dalla sua ciotola */
    if (wantsWater(s, now)) {
        startDrink(s, now, input.frontPetW ?? input.ninaW, W, busyRug(s, input));
        input.events.push({ type: "ui", key: "bowlOn", value: "acqua" });
        say(pickLine("drink"), 2600);
        return;
    }
    /* 2. stanchezza: si accuccia da sola; se e' notte o e' sfinita, nanna vera */
    if ((s.energy < 20 || (notte && s.energy < 42)) && now > s.noAutoSleepUntil) {
        {
        }
        say(notte ? "È tardi, {nome}… mi accuccio e dormo." : (curDef().masc ? "Sono stanchissimo, {nome}. Nanna da solo." : "Sono stanchissima, {nome}. Nanna da sola."), 3000);
        setSleepUi(true);
        s.sleeping = true;
        s.sleepSince = now;
        s.sleepOverrideUntil = now + 12000;
        s.mode = "sleepRitual";
        s.modeStartWall = now;
        s.modeTime = 0;
        s.modeEnd = now + 4300;
        s.vx = 0;
        s.vy = 0;
        actRef.current.mutate("sleep");
        return;
    }
    if (s.energy < 34) {
        s.mode = "loaf";
        s.modeEnd = now + rand(9000, 15000);
        s.nextThink = now + rand(12000, 18000);
        {
        }
        if (rand(0, 1) < 0.35)
            say(pickLine("loaf"), 2600);
        return;
    }
    /* 1b. si annoia, e si vede. Da solo non gli passa: ci vuole qualcuno che giochi con lui */
    if (isBored(s)) {
        if (s.needs.noia >= TROUBLE_AT && now - rt.lastMischiefAt > 75000 && rand(0, 1) < 0.4) {
            rt.lastMischiefAt = now;
            startMischief(s, now, 4200, W, input.frontPetW ?? input.ninaW);
            autonomyEvent("mischief");
            say(pickLine("boredTrouble"), 2800);
            return;
        }
        if (rand(0, 1) < 0.55) {
            startBored(s, now, rand(8000, 13000));
            if (rand(0, 1) < 0.6) say(pickLine("bored"), 3000);
            return;
        }
    }
    /* 2a. il suo carattere: la maggior parte del tempo fa quello che piace a lui, anche se nessuno lo tocca
       (chi è equilibrato, una volta su due) */
    if (actByTemper(s, now, input)) return;
    /* Inattività vera dell'umano: il pet non organizza feste da solo che cancellano la noia;
       aspetta la persona. */
    if (now - s.lastInteract > 30000 || s.needs.noia > 65) {
        /* ogni tanto cambia posto dove aspettare: davanti al mare, sulla panca bassa o di nuovo giù. La noia non cala. */
        if (levels.length && rand(0, 1) < 0.22) { changeLevel(); if (s.route) delete s.route.then; return; }
        /* aspetta seduto; ogni tanto si accuccia o si stira, poi torna a guardarsi intorno */
        const k = s.traits.pigra > 70 ? 0 : rand(0, 1);
        s.mode = k < 0.24 ? "loaf" : k < 0.32 ? "stretch" : "sit";
        s.modeEnd = now + (s.mode === "stretch" ? 2500 : rand(12000, 18000));
        s.nextThink = now + rand(12000, 18000);
        return;
    }
    /* 2b. giu' di morale: testa bassa, chiede coccole con la posa triste */
    if (s.happiness < 30) {
        s.mode = "sad";
        s.modeEnd = now + rand(3800, 5600);
        {
        }
        say(pickLine("sad"), 3000);
        return;
    }
    /* 2c. dispettosa: ogni tanto parte il dispetto (gomitolo rubato,
       agguato al dito immaginario, nascondino lampo) */
    if (tr.dispettosa > 70 && s.energy > 45 && now - rt.lastMischiefAt > 50000 && rand(0, 1) < (tr.dispettosa - 60) / 180) {
        rt.lastMischiefAt = now;
        startMischief(s, now, 4200, input.w, input.frontPetW ?? input.ninaW);
        autonomyEvent("mischief");
        {
        }
        say(pickLine("mischief"), 2600);
        return;
    }
    /* 3. voglia di coccole (cresce col tempo, sera e carattere coccolona la amplificano) */
    const coccoleScore = s.needs.coccole * (0.7 + tr.coccolona / 100) * (sera ? 1.35 : 1);
    if (coccoleScore > 78) {
        s.targetX = clampN(W / 2 + rand(-40, 40), 60, W - 60);
        s.mode = "askCuddle";
        s.modeEnd = now + 4800;
        {
        }
        say(pickLine("askCuddle"), 3000);
        return;
    }
    /* 4. noia + energia: zoomies, caccia alla coda o porta il gomitolo */
    const noiaScore = s.needs.noia * (0.7 + tr.giocosa / 100) * (mattina ? 1.3 : 1);
    if (noiaScore > 74 && s.energy > 55) {
        amuse(s, 6); /* si arrangia da solo: gli passa solo un pochino */
        const r = rand(0, 1);
        if (r < 0.14 && now - rt.lastZoomiesAt > 75000) {
            rt.lastZoomiesAt = now;
            s.mode = "zoomies";
            s.zoomLegs = 2;
            s.targetX = s.x < W / 2 ? W - 72 : 72;
            autonomyEvent("zoomies");
        }
        else if (r < 0.55) {
            s.mode = rand(0, 1) < 0.5 ? "knead" : "groom";
            s.modeEnd = now + rand(5500, 8000);
        }
        else {
            s.mode = "watch";
            s.modeEnd = now + rand(7000, 11000);
            s.nextThink = now + rand(10000, 15000);
        }
        return;
    }
    /* 5. curiosita': esplora gli angoli o si nasconde sbirciando */
    const curScore = s.needs.curiosita * (0.7 + tr.curiosa / 100);
    if (curScore > 70) {
        s.needs.curiosita = 14;
        if (levels.length && s.level !== 2 && rand(0, 1) < 0.5) { climbTo(2); return; }
        if (rand(0, 1) < 0.35) {
            s.hideSide = s.x < W / 2 ? -1 : 1;
            s.targetX = s.hideSide < 0 ? 58 : W - 58;
            s.mode = "hide";
            s.modeEnd = now + 6000;
            autonomyEvent("hide");
            {
            }
            say(pickLine("hide"), 2600);
        }
        else {
            s.targetX = pickFrom([56, W - 56, W * rand(0.15, 0.85)]);
            s.speed = rand(34, 50);
            s.mode = "explore";
            s.modeEnd = now + rand(6000, 9000);
            autonomyEvent("explore");
            {
            }
            if (rand(0, 1) < 0.6)
                say(pickLine("explore"), 2200);
        }
        return;
    }
    /* 5b. bisogni combinati + contesto: ragiona, non reagisce a soglie singole */
    if (sera && s.energy < 48 && s.happiness > 35 && rand(0, 1) < 0.5) {
        s.mode = "askCuddle";
        s.targetX = clampN(W / 2 + rand(-36, 36), 60, W - 60);
        s.modeEnd = now + 4500;
        {
        }
        say(pickLine("evening"), 3200);
        return;
    }
    if (mattina && s.energy > 62 && s.needs.noia > 34 && rand(0, 1) < 0.45) {
        s.mode = "stretch";
        s.modeEnd = now + 2200;
        {
        }
        say(pickLine("morning"), 3000);
        return;
    }
    if (weekend && s.energy > 48 && s.needs.curiosita > 38 && rand(0, 1) < 0.4) {
        s.hideSide = s.x < W / 2 ? -1 : 1;
        s.targetX = s.hideSide < 0 ? 58 : W - 58;
        s.mode = "hide";
        s.modeEnd = now + 4500;
        autonomyEvent("hide");
        {
        }
        say(pickLine("weekend"), 3200);
        return;
    }
    /* iniziative: propone un mini-gioco con obiettivo */
    if (s.needs.noia > 62 && s.energy > 62 && !s.game && rand(0, 1) < 0.12) {
        const kind = pickFrom(["fetch", "follow", "hide"] as const);
        s.game = kind === "follow" ? { kind, score: 0, until: now + 6000 } : null;
        {
        }
        say(pickLine("proposal"), 3600);
        s.game = null;
        if (kind === "hide") {
            s.hideSide = s.x < W / 2 ? -1 : 1;
            s.targetX = s.hideSide < 0 ? 58 : W - 58;
            s.mode = "hide";
            s.modeEnd = now + 5200;
            autonomyEvent("hide");
        }
        else {
            s.mode = "watch";
            s.modeEnd = now + rand(6500, 9500);
            s.nextThink = now + rand(9000, 14000);
        }
        return;
    }
    /* ricorda: richiama preferenze e fatti con naturalezza */
    if (brainInfo && (brainInfo.favorite || brainInfo.facts.length > 0) && rand(0, 1) < 0.14) {
        s.mode = "watch";
        s.modeEnd = now + rand(3200, 4800);
        {
        }
        const tellable = brainInfo.facts.filter((f) => recallBubbleLine(f) !== null);
        if (tellable.length > 0 && rand(0, 1) < 0.65) {
            say(recallBubbleLine(pickFrom(tellable)) || pickLine("memory"), 4600);
        }
        else {
            say(pickLine("memory"), 3600);
        }
        return;
    }
    /* 6. vita quotidiana pesata dal carattere, da cio' che l'utente premia
       (apprendimento) e senza ripetere le ultime azioni (anti-ripetizione) */
    /* Quanto le sgarbate lo toccano davvero: dipende dalla fiducia appresa (v22). */
    const irrSens = sensitivity({ fiducia: s.mindMeta.fiducia });
    const calm = treatWait(s, now) > 0; /* ha appena mangiato il dolcetto: niente sfoghi */
    const options: {
        w: number;
        run: () => void;
    }[] = [
        { w: 26 + tr.pigra * 0.45, run: () => { s.mode = "loaf"; s.modeEnd = now + rand(7000, 11000); if (rand(0, 1) < 0.25)
                say(pickLine("loaf"), 2400); } },
        { w: 15 + tr.pigra * 0.2, run: () => { s.mode = "groom"; s.modeEnd = now + rand(5500, 8000); } },
        { w: 12 + tr.coccolona * 0.22, run: () => { s.mode = "knead"; s.modeEnd = now + rand(5500, 8000); s.needs.coccole = Math.max(0, s.needs.coccole - 16); } },
        { w: 5 + tr.coccolona * 0.12, run: () => { s.mode = "headbutt"; s.modeEnd = now + rand(3600, 5000); s.needs.coccole = Math.max(0, s.needs.coccole - 20); } },
        { w: 20 + tr.curiosa * 0.16, run: () => { s.mode = "watch"; s.modeEnd = now + rand(7000, 11000); } },
        { w: 10, run: () => { s.targetX = rand(64, Math.max(90, W - 64)); s.speed = rand(36, 54) * (reduced ? 0.6 : 1); s.mode = "walk"; } },
        { w: 1.6, run: () => { s.mode = "stalk"; s.modeEnd = now + 1100; s.airTarget = { x: clampN(s.x + rand(-90, 90), 58, W - 58), y: groundY() - rand(70, 120) }; } },
        { w: 2.5 + tr.giocosa * 0.04, run: () => { s.mode = "roll"; s.rollStart = now; s.modeEnd = now + 2600; } },
        { w: 6, run: () => { s.mode = "stretch"; s.modeEnd = now + 2500; } },
        { w: 7 + (notte ? 6 : 0), run: () => { s.mode = "yawn"; s.modeEnd = now + 1900; if (rand(0, 1) < 0.35)
                say("Uaaah… che sbadiglio!", 2000); } },
        { w: 5, run: () => { s.mode = "meow"; s.modeEnd = now + 2300; if (rand(0, 1) < 0.4)
                say(pickLine("meow"), 2400); } },
        { w: 8, run: () => { s.mode = "crouch"; s.modeEnd = now + rand(5000, 8000); } },
        /* per Buddy rosicchiare è un gioco di tutti i giorni, non un dispetto: lo fa anche con un carattere tranquillo */
        { w: s.character === "buddy" ? 5 + tr.dispettosa * 0.07 : Math.max(0, tr.dispettosa - 58) * 0.1, run: () => {
            startMischief(s, now, 3800, input.w, input.frontPetW ?? input.ninaW);
            if (s.character === "buddy" && rand(0, 1) < 0.45) say(pickLine("mischief"), 2400);
        } },
        { w: calm ? 0 : Math.max(0, tr.arrabbiata - 68) * 0.06, run: () => { s.mode = "angry"; s.modeEnd = now + 2800; s.emotionOverride = "arrabbiata"; s.emotionUntil = now + 2800; } },
        /* v22: rabbia e ritiro nascono dall'irritazione reale (non solo dal tratto). Dopo uno sfogo c'è una pausa. */
        { w: calm ? 0 : Math.max(0, s.annoyance - 45) * 0.6 * irrSens * (now - s.lastAngryAt > 60000 ? 1 : 0), run: () => {
            s.mode = "angry"; s.modeEnd = now + 3800; s.lastAngryAt = now;
            s.emotionOverride = "arrabbiata"; s.emotionUntil = now + 3800;
            say(pickLine("angry"), 3000);
        } },
        /* Scontroso: non attacca, va a stare lontano dal centro della stanza. */
        { w: Math.max(0, s.annoyance - GRUMPY_AT) * 0.3 * irrSens, run: () => {
            s.mode = "walk"; s.targetX = s.x > input.w / 2 ? 70 : input.w - 70; s.speed = rand(44, 60);
        } },
        { w: levels.length ? 14 + tr.curiosa * 0.14 : 0, run: changeLevel },
    ];
    const learn = (n: number) => 1 + Math.min(n, 14) * 0.07;
    const optionModes: Mode[] = ["loaf", "groom", "knead", "headbutt", "watch", "walk",
        "stalk", "roll", "stretch", "yawn", "meow", "crouch", "mischief", "angry", "angry", "walk", "walk"];
    options.forEach((o, i) => {
        if (i === 2 || i === 3)
            o.w *= learn(s.rewards.cuddle);
        if (i === 6 || i === 7)
            o.w *= learn(s.rewards.play);
        if (i === 0)
            o.w *= learn(s.rewards.feed) * 0.7 + 0.3;
        const m = optionModes[i];
        if (m && s.recentModes.includes(m))
            o.w *= 0.28;
    });
    /* Il carattere e il momento della giornata modulano le stesse azioni del motore.
       L'anti-ripetizione già presente resta invariata; qui si aggiungono solo i pesi specifici. */
    options.forEach((o, i) => {
        const mode = optionModes[i];
        if (mode) o.w *= autonomyWeight(s.character, mode, phase, [], learnedHabitMode(s.mindMeta.mondo?.preferenze?.[s.character]));
    });
    const total = options.reduce((a, o) => a + o.w, 0);
    let roll = rand(0, 1) * total;
    for (let i = 0; i < options.length; i++) {
        const o = options[i]!;
        roll -= o.w;
        if (roll <= 0) {
            o.run();
            autonomyEvent(optionModes[i] ?? s.mode);
            return;
        }
    }
    s.mode = "sit";
    s.nextThink = now + rand(8000, 13000);

}
