// Malattia, pastiglia e castigo: regole pure, punti sul server, motore di scena e chat.
import assert from "node:assert/strict";
import { cured, debtClock, DEBT_S, FORGET_S, healthy, HUNGER_AT, HUNGER_S, MAX_LATE, checkup, parseHealth, REMIND_S, plaster, plasterHint, plasterReady, PLASTER_S, tickHealth, TOGETHER_MS, visited, visitHint, visitReady, wrong, WRONGS_TO_ILL, type Health } from "../shared/illness";
import { CARE_PRIZE, createWorld, healthOf, parseWorld, withHealth, type WorldState } from "../shared/homeWorld";
import { applyBondGainPure, bondViewFromStored, createEmptyStoredBond, DAILY_BOND_MAX, missDeadline, owedOf, parseStoredBond, prizeScore, serializeStoredBond, spendForPill, toggleAllPrizes, unlockedGifts } from "../server/src/domain/bond";
import { BASE_NEEDS } from "../server/src/domain/needs";
import { nextPrize, openGames } from "../shared/gameUnlocks";
import { GIFT_IDS, GIFT_POINTS } from "../shared/roomGifts";
import type { AnimalMind } from "../shared/animalMind";
import { createBrowserBackend } from "../client/src/demo/browserBackend";
import { hurt, isIll, isThrow, mustLieDown } from "../client/src/engine/sick";
import type { CharacterId, SimState } from "../client/src/engine/types";
import { SAY, SAY_BUDDY, SAY_COOKIE } from "../client/src/engine/lines";

const PETS: readonly CharacterId[] = ["nina", "buddy", "cookie"];
const NOW = 1_800_000_000_000;
/** passano `s` secondi, a passi di 5 come nel motore */
function live(h: Health, s: number, now: { satiety: number; owed: boolean }) {
  const news: string[] = [];
  for (let i = 0; i < s; i += 5) { const r = tickHealth(h, 5, now); h = r.health; if (r.news) news.push(r.news); }
  return { h, news };
}
const calm = { satiety: 80, owed: false };

/* 1. torti */
{
  let h = healthy();
  for (let i = 1; i < WRONGS_TO_ILL; i++) { h = wrong(h, i % 2 ? "volo" : "rabbia"); assert.deepEqual([h.torti, h.malato], [i, null]); }
  assert.equal(wrong(h, "volo").malato, "volo", "al terzo torto si ammala");
  assert.deepEqual(live(h, FORGET_S, calm).h.torti, WRONGS_TO_ILL - 2, "un torto si dimentica con la calma");
  assert.deepEqual(live(h, FORGET_S * 5, calm), { h: healthy(), news: [] });
  const ill = wrong(h, "rabbia");
  assert.equal(wrong(ill, "volo"), ill, "chi è già malato non sta peggio");
  assert.deepEqual(live(ill, 3600, { satiety: 5, owed: true }), { h: ill, news: [] }, "da malato non scade niente");
  assert.deepEqual(cured(ill), healthy());
}
/* 1b. cerotto: un torto in meno subito, ma non a ogni volo */
{
  const once = wrong(healthy(), "volo"), twice = wrong(once, "volo");
  assert.deepEqual([plasterReady(healthy()), plasterReady(once), plasterReady(wrong(twice, "volo"))], [false, true, false], "serve solo a chi ha un torto e non è malato");
  const p = plaster(twice);
  assert.deepEqual([p.torti, p.calma, p.cerotto, plasterReady(p)], [1, 0, PLASTER_S, false]);
  assert.equal(plaster(p), p, "due cerotti di fila non valgono");
  assert.deepEqual([plasterHint(once), plasterHint(p), plasterHint({ ...p, cerotto: 65 })], ["Il cerotto ne toglie uno", "Cerotto fra 5:00", "Cerotto fra 1:05"], "la scheda dice sempre che cosa fa e quando torna");
  assert.equal(wrong(wrong(p, "volo"), "volo").malato, "volo", "con il cerotto appena messo i torti contano come prima");
  assert.deepEqual([live(p, PLASTER_S - 5, calm).h.cerotto, live(p, PLASTER_S, calm).h.cerotto], [5, 0]);
  assert.deepEqual(parseHealth(JSON.parse(JSON.stringify(p))), p);
  assert.equal(parseHealth({ torti: 1 }).cerotto, 0, "vecchi salvataggi: il cerotto c'è");
  /* visita: una al giorno, e il prossimo torto non conta */
  const DAY = 86_400_000, v = visited(once, NOW), used = wrong(v, "volo");
  assert.deepEqual([visitReady(once, NOW), visitReady(v, NOW), v.scudo, v.torti], [true, false, true, 1]);
  assert.deepEqual([used.torti, used.scudo, used.calma, wrong(used, "volo").torti], [1, false, 0, 2], "il primo non conta, il secondo sì");
  assert.deepEqual([visited(used, NOW + 1000), visitReady(used, NOW + DAY)], [used, true], "un'altra solo domani");
  assert.equal(visitReady(v, NOW + DAY), false, "se è ancora protetto non serve");
  const later = cured(wrong(wrong(used, "volo"), "volo"));
  assert.deepEqual([later.torti, visitReady(later, NOW + 1000)], [0, false], "ammalarsi non regala un'altra visita");
  assert.equal(live(v, HUNGER_S, { satiety: 5, owed: false }).h.malato, "fame", "la visita non protegge dalla fame");
  assert.deepEqual(parseHealth(JSON.parse(JSON.stringify(v))), v);
  assert.deepEqual([once, v, used].map((h) => visitHint(h, NOW)), ["Una visita al giorno: dopo, il prossimo spavento non conta.", "Visita fatta: il prossimo spavento non conta.", "La prossima visita è domani."]);
  /* e dice sempre la cosa che serve di più */
  const well = { satiety: 80, energy: 80, happiness: 80 };
  assert.match(checkup(healthy(), well), /sto bene/);
  assert.match(checkup(twice, well), /2 spaventi\. Un cerotto/);
  assert.match(checkup(p, well), /uno spavento\. Con la calma ne passa uno fra 5 minuti, \{nome\}\. Il prossimo non conta/);
  assert.match(checkup({ ...p, calma: FORGET_S - 20 }, well), /fra 1 minuto,/);
  assert.match(checkup(healthy(), { ...well, satiety: HUNGER_AT - 1 }), /pappa/);
  assert.match(checkup(healthy(), { ...well, energy: 10 }), /sonno/);
  assert.match(checkup(healthy(), { ...well, happiness: 10 }), /coccole/);
}
/* 2. fame */
{
  const r = live(healthy(), HUNGER_S, { satiety: HUNGER_AT - 1, owed: false });
  assert.deepEqual([r.h.malato, r.news], ["fame", ["hungry", "ill"]], "prima avvisa, poi si ammala");
  const half = live(healthy(), HUNGER_S - 5, { satiety: HUNGER_AT - 1, owed: false }).h;
  assert.deepEqual([half.malato, live(half, 5, { satiety: HUNGER_AT, owed: false }).h.fame], [null, 0], "una pappa e il conto riparte");
  assert.deepEqual(live(healthy(), 7200, { satiety: HUNGER_AT, owed: false }).news, []);
  assert.ok(BASE_NEEDS.satiety > HUNGER_AT + 15, "chi comincia non ha già fame");
  assert.ok(TOGETHER_MS / 1000 < Math.min(HUNGER_S, DEBT_S), "lo schermo lasciato acceso non basta a farlo ammalare");
}
/* 3. tempo per recuperare */
{
  const r = live(healthy(), DEBT_S, { satiety: 80, owed: true });
  assert.deepEqual([r.news, r.h.ritardo], [["soon", "late"], 0], "un minuto prima lo ricorda");
  assert.deepEqual(live(healthy(), DEBT_S - REMIND_S - 5, { satiety: 80, owed: true }).news, []);
  assert.deepEqual([debtClock({ ritardo: 0 }), debtClock({ ritardo: 25 }), debtClock({ ritardo: DEBT_S })], ["3:00", "2:35", "0:00"]);
}
/* 4. salvataggio: ogni peluche ha la sua salute, e i dati rotti non fanno danni */
{
  const w = withHealth(createWorld(NOW), "buddy", { ...healthy(), malato: "volo" });
  const back = parseWorld(JSON.stringify(w), NOW);
  assert.deepEqual(back.salute, w.salute);
  assert.deepEqual([healthOf(back, "nina"), healthOf(null, "nina")], [healthy(), healthy()]);
  assert.deepEqual(parseWorld({ ...w, salute: "x" }, NOW).salute, {}, "vecchi salvataggi: stanno bene");
  assert.deepEqual(parseHealth({ torti: 99, calma: -4, fame: "x", malato: "raffreddore", ritardo: Number.NaN }), { ...healthy(), torti: WRONGS_TO_ILL - 1 });
}
/* 5. punti: la pastiglia ne toglie uno, il castigo un altro alla volta, i premi restano aperti e si recupera sempre */
for (const pet of PETS) {
  const top = GIFT_POINTS[GIFT_IDS[0]!];
  let day = applyBondGainPure({ ...createEmptyStoredBond(), points: { nina: top - 4, buddy: top - 4, cookie: top - 4 } }, pet, 4, { nowMs: NOW }).stored;
  for (let i = 0; i < 12; i++) day = applyBondGainPure(day, pet, 4, { nowMs: NOW }).stored; /* punti di oggi finiti */
  const had = day.points[pet];
  assert.ok(bondViewFromStored(day, NOW)[pet].dayFull && had >= top + DAILY_BOND_MAX - 4);
  let b = parseStoredBond(serializeStoredBond(spendForPill(day, pet)));
  assert.deepEqual([b.points[pet], owedOf(b, pet), prizeScore(b, pet)], [had - 1, { left: 1, late: 0 }, had]);
  for (let i = 1; i <= MAX_LATE + 2; i++) {
    b = parseStoredBond(serializeStoredBond(missDeadline(b, pet)));
    const n = Math.min(i, MAX_LATE);
    assert.deepEqual([b.points[pet], owedOf(b, pet)], [had - 1 - n, { left: 1 + n, late: n }], "un punto alla volta, con un limite");
  }
  const view = bondViewFromStored(b, NOW)[pet];
  assert.deepEqual([view.best, view.unlockedIds], [had, unlockedGifts(had)]);
  assert.deepEqual(openGames(pet, view.best, []), openGames(pet, had, []));
  assert.equal(nextPrize(pet, view.points, [], view.best)?.at, nextPrize(pet, had, [])?.at, "il prossimo premio non torna indietro");
  for (const other of PETS) if (other !== pet) assert.deepEqual([b.points[other], owedOf(b, other)], [day.points[other], null], "gli altri non c'entrano");
  let got = 0;
  while (owedOf(b, pet) && got < 20) { b = applyBondGainPure(b, pet, 4, { nowMs: NOW }).stored; got++; }
  assert.deepEqual([b.points[pet], owedOf(b, pet), got], [had, null, 1], "anche a punti del giorno finiti basta una pappa");
  assert.equal(missDeadline(b, pet), b, "senza debito il castigo non esiste");
}
{
  const zero = spendForPill(createEmptyStoredBond(), "nina");
  assert.deepEqual([zero.points.nina, owedOf(zero, "nina")], [0, { left: 1, late: 0 }], "a zero punti la pastiglia c'è lo stesso");
  assert.equal(owedOf(applyBondGainPure(zero, "nina", 1, { nowMs: NOW }).stored, "nina"), null);
  const start = spendForPill({ ...createEmptyStoredBond(), points: { nina: 28, buddy: 3, cookie: 0 } }, "nina");
  const down = toggleAllPrizes(parseStoredBond(serializeStoredBond(toggleAllPrizes(start).stored))).stored;
  assert.deepEqual([down.points, prizeScore(down, "nina"), owedOf(down, "nina")], [start.points, 28, null], "il codice di prova rimette punti e premi com'erano");
}
/* 6. motore: al terzo torto si sdraia, ma prima finisce quello che non si può interrompere */
for (const pet of PETS) {
  const s = { mindMeta: { mondo: createWorld(NOW) as WorldState }, character: pet, mode: "sit", sleeping: false, hop: null, session: null } as unknown as SimState;
  assert.deepEqual([hurt(s, "volo"), hurt(s, "rabbia"), isIll(s), mustLieDown(s)], [1, 2, false, false]);
  assert.deepEqual([hurt(s, "volo"), isIll(s), mustLieDown(s), hurt(s, "volo")], [WRONGS_TO_ILL, true, true, 0]);
  for (const mode of ["held", "air", "land", "eat", "sleep", "sick", "dizzy", "gulp", "drink", "care"] as const) assert.ok(!mustLieDown({ ...s, mode } as SimState), mode);
  assert.ok(!mustLieDown({ ...s, sleeping: true } as SimState));
  for (const other of PETS) if (other !== pet) assert.ok(!isIll({ ...s, character: other } as SimState), "si ammala solo lui");
  for (const key of ["hurt", "hurtAgain", "furious", "furiousAgain", "starving", "fellIll", "sick", "sickStroke", "sickFeed", "sickPlay", "cured", "patched", "visit", "drink", "owedSoon"] as const) assert.ok({ nina: SAY, buddy: SAY_BUDDY, cookie: SAY_COOKIE }[pet][key].length > 0, `${pet}: ${key}`);
}
assert.deepEqual([isThrow(700, 0, 390), isThrow(0, -700, 390), isThrow(0, 2000, 390), isThrow(300, 0, 390), isThrow(700, 0, 1280), isThrow(1100, 0, 1280)], [true, true, false, false, false, true], "appoggiarlo in fretta non è un lancio");
/* 7. server e chat */
for (const pet of PETS) {
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type S = { mind: AnimalMind; bond: Record<string, { points: number; best: number; owed: { left: number; late: number } | null }> };
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
  await run("chooseCharacter", { character: pet }, activeId);
  await backend.ai.handleJson("POST", "/api/ai-settings", { provider: "offline" });
  type Talk = { reply: string; offers: string[] };
  const talk = (message: string) => run<Talk>("chatNina", { message, history: [] }, activeId);
  const { state } = await run<{ state: S }>("getState", {}, activeId);
  const setHealth = (h: Health) => run("animalSync", { mind: { ...state.mind, mondo: withHealth(state.mind.mondo ?? createWorld(Date.now()), pet, h) } }, activeId);
  /* noia e cerotto: risponde con com'è adesso e con le regole vere */
  const setBored = (noia: number) => run("animalSync", { mind: { ...state.mind, noia } }, activeId);
  await setBored(80);
  for (const q of ["Come stai?", "Ti annoi?"]) assert.match((await talk(q)).reply, /annoio un po'.*rincorrere/, `${pet}: ${q}`);
  await setBored(10);
  assert.match((await talk("Ti stai annoiando?")).reply, /adesso no/);
  assert.doesNotMatch((await talk("Come stai?")).reply, /annoi/);
  assert.doesNotMatch((await talk("Mi annoio, che faccio?")).reply, /mi spalmo/, "la noia di chi scrive non è la sua");
  for (const q of ["A cosa serve il cerotto?", "Cos'è il cerotto?", "Quanti spaventi hai?"]) assert.match((await talk(q)).reply, /al terzo mi ammalo\. Il cerotto ne toglie uno/, `${pet}: ${q}`);
  for (const q of ["A cosa serve lo stetoscopio?", "a che cosa serve la visita?"]) assert.match((await talk(q)).reply, /prossimo spavento non conta/, `${pet}: ${q}`);
  assert.doesNotMatch((await talk("Ho fatto una visita al museo")).reply, /spavento/);
  for (const q of ["A cosa servono le stelline?", "Perché compare il cuore?"]) assert.match((await talk(q)).reply, /I cuori sono il mio grazie/, `${pet}: ${q}`);
  assert.doesNotMatch((await talk("Cosa sono le stelle nel cielo?")).reply, /il mio grazie/);
  assert.match((await talk("Perché devi prendere la pastiglia?")).reply, /costa 1 punto/i);
  await setHealth({ ...healthy(), malato: "volo" });
  for (const q of ["Giochiamo?", "Giochiamo a corda?"]) {
    const t = await talk(q);
    assert.ok(t.offers.length === 0 && /pastiglia/.test(t.reply) && !/qui sotto/.test(t.reply), `${pet}, malato, «${q}»: ${t.reply}`);
  }
  for (const q of ["Come stai?", "Stai male?", "Sei stanco?".replace("stanco", pet === "nina" ? "malata" : "malato")]) assert.match((await talk(q)).reply, /pastiglia/, `${pet}: ${q}`);
  assert.ok((await talk("Facciamo qualcosa di tranquillo?")).offers.includes("coccole"));
  const pill = (await run<{ state: S }>("health", { event: "pill" }, activeId)).state.bond[pet]!;
  await setHealth(cured({ ...healthy(), malato: "volo" }));
  assert.deepEqual(pill.owed, { left: 1, late: 0 });
  assert.ok((await talk("Giochiamo?")).offers.length > 0, "guarito: si gioca, mentre si recupera");
  const late = (await run<{ state: S }>("health", { event: "late" }, activeId)).state.bond[pet]!;
  assert.equal(late.owed?.late, 1);
  const shut = await talk("Giochiamo?");
  assert.ok(shut.offers.length === 0 && /recuperiamo/.test(shut.reply) && !/qui sotto/.test(shut.reply), shut.reply);
  await run("doAction", { action: "feed" }, activeId);
  const after = (await run<{ state: S }>("getState", {}, activeId)).state.bond[pet]!;
  assert.ok(after.owed === null && after.points >= 1, "una pappa chiude il castigo");
  assert.ok((await talk("Giochiamo?")).offers.length > 0);
  assert.match((await talk("Stai male?")).reply, /Sto bene/);
  /* tre cure di oggi: 3 punti subito, una volta al giorno, anche a punti del giorno finiti */
  const points = async () => (await run<{ state: S }>("getState", {}, activeId)).state.bond[pet]!.points;
  for (let i = 0; i < 3; i++) await run("fulfillWish", { kind: (["food", "cuddle", "play"] as const)[i] }, activeId);
  const had = await points();
  const prize = await run<{ gained: number }>("dayCares", {}, activeId), again = await run<{ gained: number }>("dayCares", {}, activeId);
  assert.deepEqual([prize.gained, again.gained, (await points()) - had], [CARE_PRIZE, 0, CARE_PRIZE], `${pet}: premio delle cure`);
  await assert.rejects(() => run("health", { event: "altro" }, activeId));
}
console.log("✓ Test malattia OK: torti, fame, pastiglia, recupero, castigo, chat.");
