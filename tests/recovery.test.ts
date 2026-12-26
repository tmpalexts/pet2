import assert from "node:assert/strict";
import {
  PILL_REST_MS,
  finishRecovery,
  healthy,
  mergeHealthForSync,
  recoveryActive,
  recoveryClock,
  recoveryLeft,
  takePill,
  tickHealth,
  wrong,
  type Health,
} from "../shared/illness";
import { createWorld, healthOf, withHealth } from "../shared/homeWorld";
import { applyActionPure } from "../server/src/domain/applyActionPure";
import { freshPetProfileFields } from "../server/src/domain/petDefaults";
import { createBrowserBackend } from "../client/src/demo/browserBackend";
import type { AnimalMind } from "../shared/animalMind";
import { createLocalChatProvider } from "../server/local-inference";

const START = 1_800_000_000_000;

/* Il ciclo delle cure: tre pastiglie, poi esattamente 30 minuti reali senza azioni. */
{
  let h: Health = { ...healthy(), malato: "volo" };
  for (let i = 1; i <= 3; i += 1) {
    h = takePill({ ...h, malato: "volo" }, START + i * 1000);
    assert.equal(h.pills, i, `pastiglia ${i}: il conto resta`);
    assert.equal(h.malato, null, `pastiglia ${i}: la malattia passa`);
    if (i < 3) assert.equal(h.riposo, 0, `pastiglia ${i}: ancora sveglio`);
  }
  const end = START + 3000 + PILL_REST_MS;
  assert.equal(h.riposo, end, "il terzo sorso avvia il recupero");
  assert.equal(recoveryLeft(h, end - 1000), 1000, "manca un secondo");
  assert.equal(recoveryClock(h, end - 1000), "0:01", "il contatore è in tempo reale");
  assert.equal(recoveryActive(h, end - 1), true, "prima della scadenza dorme");
  assert.equal(recoveryActive(h, end), false, "alla scadenza si sveglia");
  assert.equal(wrong(h, "volo", end - 1), h, "durante il recupero non arriva un nuovo torto");
  const resting = tickHealth(h, 5, { satiety: 0, owed: true, wallMs: end - 1 });
  assert.equal(resting.health, h, "durante il recupero non avanzano fame o castigo");
  assert.equal(resting.news, null, "nessun avviso durante il sonno");
  const expired = finishRecovery(h, end);
  assert.deepEqual([expired.pills, expired.riposo], [0, 0], "alla scadenza riparte il ciclo delle cure");
  const next = takePill({ ...expired, malato: "volo" }, end);
  assert.deepEqual([next.pills, next.riposo], [1, 0], "dopo il recupero si può iniziare un nuovo ciclo");
}

/* Anche il dominio delle azioni rifiuta tutto, compresa la richiesta di svegliarsi. */
{
  const row = { profileId: "recovery", ...freshPetProfileFields(new Date(START), { sleeping: true }) };
  for (const action of ["feed", "cuddle", "play", "sleep", "wake", "tap"] as const) {
    const result = applyActionPure(row, action, new Date(START), true);
    assert.equal(result.kind, "blocked", `${action}: azione bloccata`);
    assert.equal(result.outcome, "blocked_sleep", `${action}: motivo del blocco`);
    assert.equal(result.next.satiety, row.satiety, `${action}: nessuna pappa`);
    assert.equal(result.next.happiness, row.happiness, `${action}: nessuna coccola`);
  }
  assert.equal(applyActionPure(row, "wake", new Date(START), false).kind, "wake", "senza recupero la nanna normale può finire");
}

/* Backend dello stesso codice usato online e in demo: il terzo sorso è persistito e non può essere aggirato. */
{
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type State = { sleeping: boolean; satiety: number; happiness: number; mind: AnimalMind; bond: Record<string, { points: number }> };
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
  await run("chooseCharacter", { character: "nina" }, activeId);
  const initial = (await run<{ state: State }>("getState", {}, activeId)).state;
  const healthyPill = (await run<{ state: State }>("health", { event: "pill" }, activeId)).state;
  assert.equal(healthyPill.bond.nina!.points, initial.bond.nina!.points, "backend: una pastiglia a un peluche sano non costa punti");
  assert.equal(healthOf(healthyPill.mind.mondo, "nina").pills, 0, "backend: una pastiglia a un peluche sano non avvia il ciclo");
  const now = Date.now();
  const sick: Health = { ...healthy(), malato: "volo", pills: 2 };
  await run("animalSync", { mind: { ...initial.mind, mondo: withHealth(initial.mind.mondo ?? createWorld(now), "nina", sick) } }, activeId);
  const third = (await run<{ state: State }>("health", { event: "pill" }, activeId)).state;
  const rest = healthOf(third.mind.mondo, "nina");
  assert.equal(rest.pills, 3, "backend: terzo sorso salvato");
  assert.ok(rest.riposo > now, "backend: timestamp futuro per 30 minuti");
  assert.equal(third.sleeping, true, "backend: il peluche risulta dormiente");
  const points = third.bond.nina!.points;

  for (const action of ["feed", "cuddle", "play", "sleep", "wake", "tap"] as const) {
    const result = await run<{ state: State; reaction: { kind: string } }>("doAction", { action }, activeId);
    assert.equal(result.reaction.kind, "blocked", `backend: ${action} è bloccato`);
    assert.equal(result.state.sleeping, true, `backend: ${action} non lo sveglia`);
  }
  const identifiedAction = await run<{ reaction: { eventId?: string } }>("doAction", { action: "feed", eventId: "care-test-1" }, activeId);
  assert.equal(identifiedAction.reaction.eventId, "care-test-1", "backend: l'ID collega la risposta all'azione locale");
  const anotherPill = (await run<{ state: State }>("health", { event: "pill" }, activeId)).state;
  assert.equal(anotherPill.bond.nina!.points, points, "backend: un'altra pastiglia non costa durante il riposo");

  for (const [name, args] of [
    ["completeGame", {}],
    ["gameReward", { game: "sfida", stars: 3 }],
    ["dayCares", {}],
    ["fulfillWish", { kind: "food" }],
  ] as const) {
    const result = await run<{ state: State }>(name, args, activeId);
    assert.equal(result.state.bond.nina!.points, points, `backend: ${name} non assegna punti durante il riposo`);
  }
  const object = await run<{ applied: boolean }>("useObject", { object: "tazza" }, activeId);
  assert.equal(object.applied, false, "backend: gli oggetti della stanza sono bloccati");
  const gift = await run<{ applied: boolean }>("useGift", { gift: "cushion" }, activeId);
  assert.equal(gift.applied, false, "backend: i regali sono bloccati");
  const chat = await run<{ action: string; offers: string[]; reply: string }>("chatNina", { message: "Giochiamo?", history: [] }, activeId);
  assert.equal(chat.action, "nessuna", "backend: la chat non propone un'azione durante il recupero");
  assert.deepEqual(chat.offers, [], "backend: la chat non mostra pulsanti durante il recupero");
  assert.match(chat.reply, /30 minuti/, "backend: la chat spiega il recupero reale");

  /* Una sincronizzazione della mente prima del terzo sorso non cancella il recupero. */
  await run("animalSync", { mind: initial.mind }, activeId);
  const afterStaleSync = (await run<{ state: State }>("getState", {}, activeId)).state;
  assert.equal(afterStaleSync.sleeping, true, "backend: sync vecchia non lo sveglia");
  assert.equal(recoveryActive(healthOf(afterStaleSync.mind.mondo, "nina"), Date.now()), true, "backend: sync vecchia non cancella il timestamp");
}

/* Il merging distingue una sync del ciclo vecchio dalla prima pastiglia del ciclo nuovo. */
{
  const first = takePill({ ...healthy(), malato: "volo" }, START + 1000);
  const second = takePill({ ...first, malato: "volo" }, START + 2000);
  const third = takePill({ ...second, malato: "volo" }, START + 3000);
  assert.ok(first.ciclo && second.ciclo === first.ciclo && third.ciclo === first.ciclo, "un solo identificativo per il ciclo");
  const duringGap = mergeHealthForSync(first, { ...healthy(), malato: "volo" }, START + 1500);
  assert.equal(duringGap.pills, 1, "una sync prima della prima pastiglia non azzera il contatore");
  const staleDuringRest = mergeHealthForSync(third, second, START + 4000);
  assert.equal(staleDuringRest.pills, 3, "una sync della seconda pastiglia non annulla il terzo sorso");
  assert.equal(recoveryActive(staleDuringRest, START + 4000), true, "il recovery resta attivo");

  const end = third.riposo;
  const afterExpiration = mergeHealthForSync(third, second, end + 1);
  assert.deepEqual([afterExpiration.pills, afterExpiration.riposo], [0, 0], "dopo la scadenza una sync vecchia non riapre il ciclo");
  const nextFirst = takePill({ ...finishRecovery(third, end + 1), malato: "volo" }, end + 2000);
  assert.notEqual(nextFirst.ciclo, third.ciclo, "la prima pastiglia del nuovo ciclo ha un nuovo identificativo");
  const newCycle = mergeHealthForSync(third, nextFirst, end + 3000);
  assert.deepEqual([newCycle.pills, newCycle.riposo, newCycle.ciclo], [1, 0, nextFirst.ciclo], "il nuovo ciclo passa attraverso il merging");
}

/* Sync vecchia prima, durante e dopo il terzo sorso; anche cambio personaggio e reset non bypassano. */
{
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type State = { character: string; sleeping: boolean; ownerName: string | null; mind: AnimalMind };
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
  await run("chooseCharacter", { character: "nina" }, activeId);
  const get = async () => (await run<{ state: State }>("getState", {}, activeId)).state;
  const initial = await get();
  const syncHealth = async (health: Health) => {
    const current = await get();
    await run("animalSync", { mind: { ...current.mind, mondo: withHealth(current.mind.mondo ?? createWorld(Date.now()), "nina", health) } }, activeId);
    return get();
  };
  const pill = async () => (await run<{ state: State }>("health", { event: "pill" }, activeId)).state;

  await syncHealth({ ...healthy(), malato: "volo" });
  let state = await pill();
  assert.equal(healthOf(state.mind.mondo, "nina").pills, 1, "prima pastiglia");
  const afterFirst = state.mind;
  await syncHealth({ ...healthOf(state.mind.mondo, "nina"), malato: "volo" });
  state = await pill();
  assert.equal(healthOf(state.mind.mondo, "nina").pills, 2, "seconda pastiglia dopo una nuova malattia");
  const afterSecond = state.mind;
  await syncHealth({ ...healthOf(state.mind.mondo, "nina"), malato: "volo" });
  state = await pill();
  assert.equal(healthOf(state.mind.mondo, "nina").pills, 3, "terza pastiglia naturale");
  assert.equal(recoveryActive(healthOf(state.mind.mondo, "nina"), Date.now()), true, "recovery attivo");

  for (const [label, mind] of [["prima", initial.mind], ["dopo la prima", afterFirst], ["dopo la seconda", afterSecond]] as const) {
    await run("animalSync", { mind }, activeId);
    const current = await get();
    assert.equal(healthOf(current.mind.mondo, "nina").pills, 3, `${label}: il contatore non scende`);
    assert.equal(recoveryActive(healthOf(current.mind.mondo, "nina"), Date.now()), true, `${label}: recovery conservato`);
    assert.equal(current.sleeping, true, `${label}: sonno e mente coerenti`);
  }
  await run("animalSync", { mind: { ...state.mind, mondo: undefined } }, activeId);
  assert.equal(recoveryActive(healthOf((await get()).mind.mondo, "nina"), Date.now()), true, "una sync senza mondo non cancella il recovery");

  const chosen = await run<{ state: State; reaction: { message: string } }>("chooseCharacter", { character: "buddy" }, activeId);
  assert.equal(chosen.state.character, "nina", "cambio personaggio bloccato");
  assert.match(chosen.reaction.message, /recuper/, "il cambio personaggio spiega il recovery");
  const dayReset = await run<{ state: State }>("resetPet", {}, activeId);
  assert.equal(recoveryActive(healthOf(dayReset.state.mind.mondo, "nina"), Date.now()), true, "reset giornaliero bloccato");
  const fullReset = await run<{ state: State }>("profileResetAll", {}, activeId);
  assert.equal(fullReset.state.ownerName, "Anna", "reset completo bloccato senza cancellare il profilo");
  assert.equal(recoveryActive(healthOf(fullReset.state.mind.mondo, "nina"), Date.now()), true, "reset completo non bypassa il recovery");
}

/* Una sync vecchia consegnata dopo la fine del recovery e un reset non resuscita il ciclo.
   Il clock finto rende deterministico anche il caso in cui la visita sarebbe più recente. */
{
  const RealDate = globalThis.Date;
  let clock = START;
  class FakeDate extends RealDate {
    constructor(value?: string | number) { super(value === undefined ? clock : value); }
    static now(): number { return clock; }
  }
  globalThis.Date = FakeDate as DateConstructor;
  try {
    const mem = new Map<string, string>();
    const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
    const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
    type State = { ownerName: string | null; sleeping: boolean; mind: AnimalMind };
    const { activeId } = await run<{ activeId: string }>("profileList");
    await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
    let current = (await run<{ state: State }>("getState", {}, activeId)).state;
    const syncHealth = async (health: Health) => {
      current = (await run<{ state: State }>("getState", {}, activeId)).state;
      await run("animalSync", { mind: { ...current.mind, mondo: withHealth(current.mind.mondo ?? createWorld(clock), "nina", health) } }, activeId);
    };
    const pill = async () => (await run<{ state: State }>("health", { event: "pill" }, activeId)).state;

    clock += 1000;
    await syncHealth({ ...healthy(), malato: "volo" });
    current = await pill();
    const staleMind = current.mind; /* prima pastiglia: ciclo vecchio, nessuna scadenza */
    assert.equal(healthOf(staleMind.mondo, "nina").pills, 1, "copia della prima pastiglia salvata");
    for (const at of [2000, 3000]) {
      clock = START + at;
      await syncHealth({ ...healthOf(current.mind.mondo, "nina"), malato: "volo" });
      current = await pill();
    }
    const end = healthOf(current.mind.mondo, "nina").riposo;
    assert.ok(end > clock, "il recupero è attivo prima della scadenza");
    clock = end + 1;
    current = (await run<{ state: State }>("getState", {}, activeId)).state;
    assert.deepEqual([healthOf(current.mind.mondo, "nina").pills, healthOf(current.mind.mondo, "nina").riposo], [0, 0], "il recovery è chiuso");
    await run("animalSync", { mind: { ...staleMind, ultimaVisitaMs: clock + 1000 } }, activeId);
    const afterExpiry = (await run<{ state: State }>("getState", {}, activeId)).state;
    const expiredHealth = healthOf(afterExpiry.mind.mondo, "nina");
    assert.deepEqual([expiredHealth.pills, expiredHealth.riposo], [0, 0], "dopo la scadenza la sync vecchia non riapre il contatore");
    assert.equal(afterExpiry.sleeping, false, "dopo la scadenza la sync vecchia non rimette il sonno");
    const reset = await run<{ state: State }>("profileResetAll", {}, activeId);
    assert.equal(reset.state.ownerName, null, "il reset dopo la scadenza è consentito");
    const resetMind = reset.state.mind;

    /* La copia vecchia finge una visita appena fatta: il vecchio guard sul timestamp non basterebbe. */
    await run("animalSync", { mind: { ...staleMind, ultimaVisitaMs: clock + 1000 } }, activeId);
    const after = (await run<{ state: State }>("getState", {}, activeId)).state;
    const health = healthOf(after.mind.mondo, "nina");
    assert.deepEqual([health.pills, health.riposo, health.ciclo], [0, 0, undefined], "la sync della generation precedente non riapre il ciclo");
    assert.equal(after.sleeping, false, "la sync vecchia non rimette il sonno");
    assert.equal(after.mind.syncEpoch, resetMind.syncEpoch, "resta la generation del reset");
    assert.equal(after.mind.mondo?.primoGiornoMs, resetMind.mondo?.primoGiornoMs, "non torna la casa del vecchio profilo");

    /* La generation nuova continua a salvare normalmente. */
    await run("animalSync", { mind: { ...resetMind, noia: 33 } }, activeId);
    const saved = (await run<{ state: State }>("getState", {}, activeId)).state;
    assert.equal(saved.mind.noia, 33, "la sync della generation corrente non è bloccata");
  } finally {
    globalThis.Date = RealDate;
  }
}

/* Il reset completo non cancella nemmeno il recovery di un personaggio non attivo. */
{
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type State = { character: string; ownerName: string | null; mind: AnimalMind };
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Anna" }, activeId);
  const current = (await run<{ state: State }>("getState", {}, activeId)).state;
  const buddyRest = takePill({ ...healthy(), malato: "volo", pills: 2 }, Date.now());
  await run("animalSync", { mind: { ...current.mind, mondo: withHealth(current.mind.mondo ?? createWorld(Date.now()), "buddy", buddyRest) } }, activeId);
  const reset = await run<{ state: State }>("profileResetAll", {}, activeId);
  assert.equal(reset.state.ownerName, "Anna", "il reset non cancella il profilo se Buddy sta recuperando");
  assert.equal(recoveryActive(healthOf(reset.state.mind.mondo, "buddy"), Date.now()), true, "il recovery di Buddy resta salvato");
}

/* Anche l'early return della presentazione del nome rispetta il recovery. */
{
  const provider = createLocalChatProvider({ aiManager: {} as never });
  const result = await provider.complete({
    profileId: "recovery-chat", kind: "nina", petName: "Nina", masc: false,
    species: "gattina", speciesNoun: "gattina", carattere: "equilibrata", ownerName: null,
    facts: [], topics: [], mood: "dorme", satiety: 70, happiness: 70, energy: 20,
    message: "Mi chiamo Marco", turns: [], system: "", health: "resting",
  });
  assert.equal(result.action, "nessuna", "nessuna azione dalla presentazione del nome");
  assert.equal(result.learnedOwnerName, null, "durante il recovery non si salva un nuovo nome da questa risposta");
  assert.match(result.reply, /30 minuti/, "la risposta spiega il recovery");
}

/* Due schede nella stessa generation non si bloccano per una visita più vecchia:
   la generation protegge il reset, mentre la visita più recente resta la più recente. */
{
  const mem = new Map<string, string>();
  const backend = createBrowserBackend({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); } });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  type State = { mind: AnimalMind };
  const { activeId } = await run<{ activeId: string }>("profileList");
  const initial = (await run<{ state: State }>("getState", {}, activeId)).state;
  const visit = initial.mind.ultimaVisitaMs;
  await run("animalSync", { mind: { ...initial.mind, ultimaVisitaMs: visit + 10_000, noia: 44 } }, activeId);
  await run("animalSync", { mind: { ...initial.mind, ultimaVisitaMs: visit + 1_000, noia: 33 } }, activeId);
  const saved = (await run<{ state: State }>("getState", {}, activeId)).state;
  assert.equal(saved.mind.noia, 33, "la stessa generation accetta la sync di una seconda scheda");
  assert.equal(saved.mind.ultimaVisitaMs, visit + 10_000, "la visita più recente non torna indietro");
  assert.equal(saved.mind.syncEpoch, initial.mind.syncEpoch, "la generation resta invariata");
}

console.log("✓ Test recupero OK: tre pastiglie, 30 minuti reali, azioni, sync e reset protetti.");
