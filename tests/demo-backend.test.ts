/** Demo online: le azioni vere girano nel browser e si salvano nel localStorage (vedi client/src/demo/browserBackend.ts). */
import assert from "node:assert/strict";
import { createBrowserBackend, DEMO_STORAGE_KEY } from "../client/src/demo/browserBackend";

const fakeStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, raw: m };
};
type Bundle = { activeId: string; needsName: boolean; newProfileId?: string; profiles: { id: string; name: string }[]; chat: { text: string }[]; state?: { ownerName: string | null } };
type State = { state: { satiety: number; meals: number; cuddles: number; character: string } };
type Backend = ReturnType<typeof createBrowserBackend>;
const run = <T>(b: Backend, name: string, args: unknown = {}, tab?: string) => b.executeAction(name, args, tab) as Promise<T>;

const store = fakeStorage();
const a = createBrowserBackend(store);

/* primo avvio: un profilo senza nome, poi il nome resta salvato anche riaprendo la pagina */
const first = await run<Bundle>(a, "profileList");
assert.equal(first.profiles.length, 1);
assert.equal(first.needsName, true);
const anna = first.activeId;
await run(a, "profileConfirmName", { id: anna, name: "Anna" }, anna);
const reopened = createBrowserBackend(store);
const again = await run<Bundle>(reopened, "profileList", {}, anna);
assert.equal(again.activeId, anna);
assert.equal(again.profiles[0]!.name, "Anna");
assert.equal(again.needsName, false);

/* la pappa cambia lo stato e il cambio resta */
const before = await run<State>(a, "getState", {}, anna);
await run(a, "doAction", { action: "feed" }, anna);
const after = await run<State>(createBrowserBackend(store), "getState", {}, anna);
assert.ok(after.state.satiety > before.state.satiety);

/* due persone: stato e chat separati */
const made = await run<Bundle>(a, "profileCreate", { name: "Bruno" }, anna);
const bruno = made.newProfileId!;
await run(a, "chooseCharacter", { character: "buddy" }, bruno);
assert.equal((await run<State>(a, "getState", {}, anna)).state.character, "nina");
assert.equal((await run<State>(a, "getState", {}, bruno)).state.character, "buddy");

/* chat: risponde il motore integrato, senza rete */
const realFetch = globalThis.fetch;
globalThis.fetch = (() => { throw new Error("la demo non deve usare la rete"); }) as typeof fetch;
const chat = await run<{ reply: string }>(a, "chatNina", { message: "Ciao, come stai?", history: [] }, bruno);
globalThis.fetch = realFetch;
assert.ok(chat.reply.trim().length > 2);

/* mosse contemporanee: nessuna si perde */
const pre = (await run<State>(a, "getState", {}, anna)).state;
await Promise.all([run(a, "doAction", { action: "cuddle" }, anna), run(a, "doAction", { action: "tap" }, anna), run(a, "getState", {}, bruno), run(a, "doAction", { action: "cuddle" }, anna)]);
const post = (await run<State>(a, "getState", {}, anna)).state;
assert.equal(post.cuddles, pre.cuddles + 2);
assert.equal(post.meals, pre.meals);

/* cancellare un profilo lascia l'altro; l'ultimo non si cancella */
await run(a, "profileDelete", { id: bruno }, anna);
assert.equal((await run<Bundle>(a, "profileList", {}, anna)).profiles.length, 1);
await assert.rejects(() => run(a, "profileDelete", { id: anna }, anna));

/* errori come sul server */
await assert.rejects(() => run(a, "nonEsiste"), (e: { statusCode?: number }) => e.statusCode === 404);
await assert.rejects(() => run(a, "toString"), (e: { statusCode?: number }) => e.statusCode === 404);

/* dati rovinati o salvataggio bloccato: si gioca lo stesso */
const broken = fakeStorage();
broken.raw.set(DEMO_STORAGE_KEY, "{non json");
assert.equal((await run<Bundle>(createBrowserBackend(broken), "profileList")).profiles.length, 1);
const blocked = createBrowserBackend({ getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } });
const id = (await run<Bundle>(blocked, "profileList")).activeId;
await run(blocked, "profileConfirmName", { id, name: "Carla" }, id);
assert.equal((await run<Bundle>(blocked, "profileList")).profiles[0]!.name, "Carla");

console.log("demo-backend: ok");
