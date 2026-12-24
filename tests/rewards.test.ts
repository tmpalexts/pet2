// Statistiche veritiere, premi un gioco alla volta, oggetti che aiutano, carattere letto dai cursori.
import assert from "node:assert/strict";
import { applyEffect, changeText, FULL_AT, heartLimit, raise } from "../shared/petStats";
import { BELLY_POINTS, GAME_ORDER, nextPrize, openGames, pointsFor, prizePath } from "../shared/gameUnlocks";
import { FAVORITE_GAMES, GAME_IDS, plays, type PetId } from "../shared/gameCatalog";
import { borrow, canBorrow, loanNow, parseLoan } from "../shared/gameLoan";
import { createWorld, parseWorld } from "../shared/homeWorld";
import { applyBondGainPure, bondViewFromStored, createEmptyStoredBond, DAILY_BOND_MAX, parseStoredBond, serializeStoredBond, toggleAllPrizes } from "../server/src/domain/bond";
import { createHash } from "node:crypto";
import { isTestCode, sha256 } from "../shared/testCode";
import { GIFT_IDS } from "../shared/roomGifts";
import { applyRoomObject, ROOM_OBJECT_IDS, ROOM_OBJECTS } from "../shared/roomObjects";
import { careProfile } from "../shared/careProfile";
import { asTemperId, learnTrait, LEARNED_MAX, NEUTRAL_TRAITS, PATIENCE, TEMPER_ORDER, TEMPER_PRESETS, temperName, temperOf, temperSeen } from "../shared/temperament";
import { advanceNeedsPure, applyCareEffectPure, BASE_NEEDS } from "../server/src/domain/needs";
import { besideObject, hitObject } from "../client/src/features/home/objectTap";
import { decideRoomIntentProgress, makeRoomIntent } from "../client/src/features/room/roomLogic";
import { footY, levelOf, objectPlaces, roomLevels } from "../client/src/engine/roomLevels";
import { groundYFor } from "../client/src/engine/roomLayout";
import { keptOpen } from "../client/src/features/bond/unlockedGames";
import { EMPTY_RECORDS } from "../client/src/features/play/gameRecords";
import { createBrowserBackend, DEMO_STORAGE_KEY } from "../client/src/demo/browserBackend";

const PETS = ["nina", "buddy", "cookie"] as const;
const near = (a: number, b: number, by: number, why: string) => assert.ok(Math.abs(a - b) <= by, `${why}: ${a}`);

/* 1. Le barre non si riempiono in un attimo */
{
  const start = { ...BASE_NEEDS, sleeping: false };
  assert.ok([start.satiety, start.happiness, start.energy].every((v) => v < 75), "si parte con qualcosa da fare");
  let s = start as ReturnType<typeof applyCareEffectPure> | typeof start;
  for (const a of ["feed", "cuddle", "cuddle", "feed", "cuddle", "play"] as const) s = applyCareEffectPure(s, a);
  assert.ok(s.satiety < 85 && s.happiness < 85 && s.energy < 85, `sei cure di fila non portano al massimo: ${JSON.stringify(s)}`);
  for (let i = 0; i < PATIENCE.equilibrata; i++) s = applyCareEffectPure(s, "cuddle");
  assert.ok(s.happiness < 92, `altre cinque coccole di fila non riempiono il Cuore: ${s.happiness}`);
  let last = 100;
  for (const from of [40, 60, 75, 90]) { const got = raise(from, 10) - from; assert.ok(got > 0 && got <= last, "più è alto, meno sale"); last = got; }
  assert.ok(raise(99.9, 500) <= 100 && raise(NaN, 5) >= 0);
  /* pancia vuota o sonno: il Cuore non può essere pieno, e il limite non toglie niente di colpo */
  assert.ok(heartLimit(20, 80) < 80 && heartLimit(80, 20) < 80 && heartLimit(60, 60) === 100);
  const hungry = applyCareEffectPure({ satiety: 10, happiness: 90, energy: 80, sleeping: false }, "cuddle");
  assert.equal(hungry.happiness, 90, "a pancia vuota la coccola non riempie, ma non toglie");
  const later = advanceNeedsPure({ satiety: 36, happiness: 95, energy: 80 }, 5, { sleeping: false, mode: "together" });
  assert.ok(later.happiness < 88, "a pancia vuota il Cuore scende più in fretta");
  assert.equal(applyCareEffectPure({ ...start, satiety: FULL_AT }, "feed").outcome, "full");
  assert.equal(changeText({ satiety: 50, happiness: 60, energy: 70 }, { satiety: 50, happiness: 66.4, energy: 67 }), "Cuore +6, Energia −3");
}

/* 2. Il carattere cambia le barre, e giocando non si trasforma in un altro */
{
  const after = (id: (typeof TEMPER_ORDER)[number]) => advanceNeedsPure({ satiety: 75, happiness: 75, energy: 75 }, 10, { sleeping: false, mode: "together", profile: careProfile(TEMPER_PRESETS[id], []) });
  assert.ok(after("coccolona").happiness < after("pigra").happiness - 3, "chi vuole coccole resta senza prima");
  assert.ok(after("dispettosa").satiety < after("pigra").satiety - 5 && after("curiosa").energy < after("pigra").energy - 2);
  const cuddle = (id: (typeof TEMPER_ORDER)[number]) => applyCareEffectPure({ satiety: 70, happiness: 50, energy: 70, sleeping: false }, "cuddle", careProfile(TEMPER_PRESETS[id], [])).happiness;
  assert.ok(cuddle("coccolona") > cuddle("arrabbiata") + 6);
  assert.equal(temperOf(NEUTRAL_TRAITS).id, "equilibrata");
  for (const id of TEMPER_ORDER) {
    assert.equal(temperOf(TEMPER_PRESETS[id]).id, id);
    const t = { ...TEMPER_PRESETS[id] };
    for (let i = 0; i < 400; i++) for (const k of TEMPER_ORDER) t[k] = learnTrait(t[k], 0.6);
    assert.equal(temperOf(t).id, id, `${id}: resta quello scelto`);
    for (const pet of PETS) assert.ok(temperName(id, pet).length > 3 && temperSeen(id, pet).length > 30);
  }
  assert.ok(LEARNED_MAX < 90);
  /* da neutro, giocando sempre alla stessa cosa, il carattere non cambia da solo */
  for (const id of TEMPER_ORDER) if (id !== "arrabbiata") { /* «Principessa» non si impara mai: si sceglie */
    let v = NEUTRAL_TRAITS[id]; for (let i = 0; i < 400; i++) v = learnTrait(v, 0.6);
    assert.equal(temperOf({ ...NEUTRAL_TRAITS, [id]: v }).id, "equilibrata", `${id}: imparato, non scelto`);
  }
  assert.deepEqual([asTemperId("rosicchione"), asTemperId("pigra"), asTemperId("boh")], ["dispettosa", "pigra", "equilibrata"]);
  assert.equal(temperName("dispettosa", "buddy"), "Rosicchione");
  assert.ok(!/dispett/i.test(temperSeen("dispettosa", "buddy")));
}

/* 3. Un gioco alla volta: la pallina subito, poi mai due premi insieme */
for (const pet of PETS) {
  const all = GAME_IDS.filter((id) => plays(pet, id));
  assert.deepEqual([...GAME_ORDER[pet]].sort(), [...all].sort(), `${pet}: ogni suo gioco ha un posto`);
  assert.deepEqual(openGames(pet, 0), ["pallina"], `${pet}: si parte con la sola pallina`);
  assert.deepEqual(GAME_ORDER[pet].slice(1, 3), FAVORITE_GAMES[pet], `${pet}: i due preferiti sono i primi da conquistare`);
  const path = prizePath(pet);
  assert.equal(new Set(path.map((p) => p.at)).size, path.length, `${pet}: un premio alla volta`);
  assert.deepEqual(path.filter((p) => p.kind === "belly").map((p) => p.at), [BELLY_POINTS], `${pet}: i grattini sulla pancia sono un premio`);
  let open = 1;
  for (let points = 0; points <= 160; points++) {
    const now = openGames(pet, points).length;
    assert.ok(now >= open && now - open <= 1, `${pet}: a ${points} punti se ne apre al massimo uno`);
    open = now;
    const next = nextPrize(pet, points);
    if (next) assert.ok(next.missing > 0 && next.prize.at === points + next.missing && next.from <= points);
  }
  assert.equal(open, all.length, `${pet}: alla fine sono tutti aperti`);
  assert.equal(nextPrize(pet, 200), null);
  /* con il tetto del giorno arriva almeno un premio al giorno, e per averli tutti servono otto giorni */
  for (let day = 1; day <= 8; day++) assert.ok(path.some((p) => p.at > (day - 1) * DAILY_BOND_MAX && p.at <= day * DAILY_BOND_MAX), `${pet}: un premio il giorno ${day}`);
  assert.ok(path.at(-1)!.at > 7 * DAILY_BOND_MAX && path.at(-1)!.at <= 8 * DAILY_BOND_MAX);
  /* giochi già vinti: aperti, e non tornano come premio */
  const kept = GAME_ORDER[pet][2]!;
  assert.ok(openGames(pet, 0, [kept]).includes(kept) && nextPrize(pet, 0, [kept])!.prize.id !== kept);
}
{
  const records = { ...EMPTY_RECORDS, stelle: { corda: 2, pallina: 0 } };
  const first = keptOpen({}, "anna", records);
  assert.deepEqual([first.ids, first.fresh], [["corda"], true], "solo i giochi vinti davvero");
  const again = keptOpen(first.all, "anna", { ...records, stelle: { corda: 2, acqua: 3 } });
  assert.deepEqual([again.ids, again.fresh], [["corda"], false], "la fotografia si fa una volta sola");
  assert.deepEqual(keptOpen(first.all, "bruno", EMPTY_RECORDS).ids, []);
  assert.deepEqual(keptOpen("rotto", "anna", EMPTY_RECORDS).ids, []);
  assert.deepEqual(keptOpen({}, "anna", { ...EMPTY_RECORDS, stelle: { agguato: 1 } }, { anna: ["corda"] }).ids.sort(), ["agguato", "corda"], "passando alla sola pallina, chi giocava già tiene quello che ha vinto");
  const oldList = keptOpen({ anna: ["percorsi"] }, "anna", EMPTY_RECORDS);
  assert.deepEqual(oldList.ids, ["nascondino"], "il gioco già aperto con il vecchio nome resta aperto");
  assert.equal(oldList.fresh, true, "la lista migrata viene riscritta con il nuovo ID");
  assert.deepEqual(oldList.all.anna, ["nascondino"]);
  assert.deepEqual(keptOpen(oldList.all, "anna", EMPTY_RECORDS).fresh, false, "dopo la migrazione la fotografia non si rifà");
  assert.deepEqual(keptOpen({}, "anna", EMPTY_RECORDS, { anna: ["percorsi"] }).ids, ["nascondino"], "anche l'elenco della prima versione viene migrato");
}
/* 3b. Il prestito: un gioco chiuso al giorno, a scelta, fino a mezzanotte */
{
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
  const loan = borrow("rosicchia", at(23, 9));
  assert.ok(canBorrow(null, at(23, 9)) && !canBorrow(loan, at(23, 23)) && canBorrow(loan, at(24, 0)));
  assert.deepEqual([loanNow(loan, "buddy", at(23, 23)), loanNow(loan, "buddy", at(24, 0)), loanNow(loan, "nina", at(23, 10))], ["rosicchia", null, null]);
  assert.deepEqual(parseWorld(JSON.parse(JSON.stringify({ ...createWorld(0), prestito: loan })), 0).prestito, loan, "si salva con la casa");
  for (const bad of [null, "x", { gioco: "divano", giorno: "2026-12-23" }, { gioco: "corda", giorno: 5 }, { gioco: "corda", giorno: "oggi" }]) assert.equal(parseLoan(bad), null);
}
/* 3c. Venti punti al giorno per peluche: oltre, il Legame aspetta domani e non si perde niente */
{
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
  let s = createEmptyStoredBond();
  const give = (pet: PetId, points: number, when: number) => { const r = applyBondGainPure(s, pet, points, { nowMs: when }); s = r.stored; return r; };
  assert.deepEqual([give("nina", 18, at(23, 9)).gained, give("nina", 12, at(23, 10)).gained], [18, 2]);
  const over = give("nina", 12, at(23, 11));
  assert.ok(over.gained === 0 && over.counted && s.points.nina === 20 && bondViewFromStored(s, at(23, 12)).nina.dayFull);
  assert.equal(give("buddy", 12, at(23, 11)).gained, 12, "ognuno ha i suoi");
  s = parseStoredBond(serializeStoredBond(s));
  assert.equal(give("nina", 4, at(23, 20)).gained, 0, "anche dopo aver chiuso e riaperto");
  assert.ok(!bondViewFromStored(s, at(24, 0)).nina.dayFull && give("nina", 4, at(24, 0)).gained === 4 && s.points.nina === 24);
}

/* 4. Gli oggetti: effetto, attesa, tocco e arrivo */
for (const id of ROOM_OBJECT_IDS) {
  const low = { satiety: 45, happiness: 45, energy: 45 }, use = ROOM_OBJECTS[id];
  const res = applyRoomObject(low, id, 0, 1_000_000);
  assert.ok(res.applied && Object.entries(use.effect).some(([k, v]) => v > 0 && res.stats[k as keyof typeof low] > low[k as keyof typeof low]), `${id}: migliora qualcosa`);
  const soon = applyRoomObject(low, id, 1_000_000, 1_000_000 + use.cooldownMs - 1);
  assert.ok(!soon.applied && soon.stats === low && soon.waitMs === 1, `${id}: prima dell'attesa niente, e niente si perde`);
  assert.ok(applyRoomObject(low, id, 9_000_000, 1_000_000).applied, `${id}: orologio tornato indietro`);
}
assert.equal(applyEffect({ satiety: 50, happiness: 50, energy: 25 }, { energy: -3 }).energy, 25, "un effetto negativo non scende sotto 30");
for (const [W, H] of [[320, 640], [390, 844], [844, 390], [1280, 800], [1920, 1080]] as const) {
  const wide = W >= 900 && W > H, gY = groundYFor(W, H, wide), petW = wide ? 170 : 96, tag = `${W}x${H}`;
  const levels = roomLevels(W, H, wide, petW), places = objectPlaces(W, gY, petW, levels, wide);
  const up = () => true;
  for (const p of places) {
    assert.equal(hitObject(p.x, p.y - 6, places, petW, up), p.id, `${tag}: toccando ${p.id}`);
    assert.equal(hitObject(p.x, p.y - 6, places, petW, () => false), null, `${tag}: caduto non si usa`);
    assert.equal(hitObject(p.x, p.y - 6, places, petW, up, { x: p.x, y: p.y, w: petW, h: petW }), null, `${tag}: il peluche davanti ha la precedenza`);
    /* col margine del dito a zero (sopra a un regalo) conta solo l'oggetto vero */
    assert.equal(hitObject(p.x, p.y - 6, places, petW, up, undefined, 0), p.id, `${tag}: ${p.id} resta toccabile`);
    const at = besideObject(p, levels, petW, W), bench = levelOf(levels, at.level);
    assert.ok(at.x > 20 && at.x < W - 20 && (!bench || (at.x >= bench.min && at.x <= bench.max)), `${tag}: posto raggiungibile per ${p.id} (${Math.round(at.x)})`);
    assert.ok(Math.sign(p.x - at.x) === at.dir || Math.abs(p.x - at.x) < petW * 0.3, `${tag}: guarda verso ${p.id}`);
    assert.ok(Number.isFinite(footY(bench, at.x, gY)));
  }
  assert.equal(hitObject(W / 2, 40, places, petW, up), null);
}
{
  const intent = { ...makeRoomIntent("cup", 200, 390, 0, 1), targetX: 200, lookDir: -1 as const };
  const there = { x: 200, mode: "walk", sleeping: false, inGame: false, modalOpen: false, held: false, airborne: false, level: 1 } as unknown as Parameters<typeof decideRoomIntentProgress>[1];
  const done = decideRoomIntentProgress(intent, there, 100);
  assert.equal(done.kind, "start_sip", "arrivato alla tazza beve");
}

/* 5. Server: useObject migliora e conta l'attesa; la chat non offre un gioco chiuso */
{
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type S = { satiety: number; happiness: number; energy: number; bond: Record<string, { points: number }>; traits: Record<string, number> };
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
  const before = (await run<{ state: S }>("getState", {}, activeId)).state;
  const cup = await run<{ state: S; applied: boolean; change: string }>("useObject", { object: "tazza" }, activeId);
  assert.ok(cup.applied && cup.state.satiety > before.satiety + 5 && /Pappa \+\d/.test(cup.change), cup.change);
  const twice = await run<{ state: S; applied: boolean; change: string }>("useObject", { object: "tazza" }, activeId);
  assert.ok(!twice.applied && twice.change === "" && twice.state.satiety <= cup.state.satiety);
  assert.ok((await run<{ applied: boolean }>("useObject", { object: "vaso" }, activeId)).applied, "ogni oggetto ha la sua attesa");
  await assert.rejects(() => run("useObject", { object: "divano" }, activeId));
  await backend.ai.handleJson("POST", "/api/ai-settings", { provider: "offline" });
  type Talk = { reply: string; offers: string[] };
  const shut = await run<Talk>("chatNina", { message: "Giochiamo a corda?", history: [] }, activeId);
  assert.ok(!shut.offers.includes("corda") && shut.reply.includes(String(pointsFor("nina", "corda"))), `gioco chiuso: dice a quanti punti si apre (${shut.reply})`);
  const won = await run<Talk>("chatNina", { message: "Giochiamo a corda?", history: [], wonGames: ["corda"] }, activeId);
  assert.ok(won.offers.includes("corda"), "già vinto prima dei premi: resta aperto");
  type Win = { state: S; gained: number; change: string };
  const win = await run<Win>("gameReward", { game: "sfida", stars: 3 }, activeId);
  assert.ok(win.gained > 0 && /^Cuore \+\d+$/.test(win.change), `vincere si vede sulla barra: ${win.change}`);
  const echo = await run<Win>("gameReward", { game: "sfida", stars: 3 }, activeId);
  assert.deepEqual([echo.gained, echo.change], [0, ""], "una risposta doppia non premia due volte");
  assert.ok(mem.has(DEMO_STORAGE_KEY));
  near((await run<{ state: S }>("getState", {}, activeId)).state.traits.dispettosa!, 50, 1, "gli oggetti non cambiano il carattere");
}
/* codice di prova: apre tutto a tutti e tre e poi rimette i punti di prima (il codice vero non si scrive qui) */
{
  for (const t of ["", "abc", "è già lunedì", "x".repeat(55), "x".repeat(56), "x".repeat(64), "x".repeat(200)]) assert.equal(sha256(t), createHash("sha256").update(t).digest("hex"));
  for (const t of ["", "Nina", "Buddy", "Cookie", "1234", "0000"]) assert.ok(!isTestCode(t), t);
  const start = { ...createEmptyStoredBond(), points: { nina: 12, buddy: 0, cookie: 400 } };
  const up = toggleAllPrizes(start);
  assert.ok(up.open && up.stored.points.cookie === 400);
  const kept = parseStoredBond(serializeStoredBond(up.stored));
  for (const pet of ["nina", "buddy", "cookie"] as const) {
    assert.deepEqual([...openGames(pet, kept.points[pet], [])].sort(), [...GAME_ORDER[pet]].sort(), pet);
    assert.equal(nextPrize(pet, kept.points[pet], []), null);
    assert.equal(bondViewFromStored(kept)[pet].unlockedIds.length, GIFT_IDS.length);
  }
  const played = applyBondGainPure(kept, "nina", 8, { nowMs: 1_800_000_000_000 }).stored;
  const down = toggleAllPrizes(parseStoredBond(serializeStoredBond(played)));
  assert.deepEqual([down.open, down.stored.points, down.stored.veri], [false, start.points, undefined]);
}
console.log("✓ Test premi OK: barre che salgono piano, carattere, un gioco alla volta, oggetti utili, chat con i giochi chiusi.");
