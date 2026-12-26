/** Demo online: le azioni vere girano nel browser e si salvano nel localStorage (vedi client/src/demo/browserBackend.ts). */
import assert from "node:assert/strict";
import { createBrowserBackend, DEMO_STORAGE_KEY } from "../client/src/demo/browserBackend";
import { DEMO_AI_STORAGE_KEY } from "../client/src/demo/browserAi";
import { grantExternalConsent } from "./aiConsent";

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

/* chat senza rete: risponde il motore integrato */
const realFetch = globalThis.fetch;
globalThis.fetch = (() => { throw new TypeError("Failed to fetch"); }) as typeof fetch;
const chat = await run<{ reply: string }>(a, "chatNina", { message: "Ciao, come stai?", history: [] }, bruno);
globalThis.fetch = realFetch;
assert.ok(chat.reply.trim().length > 2);

/* motori AI: gli stessi dell'app, chiamati dal browser */
type Call = { url: string; headers: Record<string, string>; body: string };
type Status = { provider: string; hasKey: boolean; externalAuthorized?: boolean; updatedAt: number; lastEngine: { online: boolean; fallback: boolean; label: string } | null; providers: { id: string; label: string; hint: string }[] };
const aiStore = fakeStorage();
const ai = createBrowserBackend(aiStore, "https://esempio.github.io");
const me = (await run<Bundle>(ai, "profileList")).activeId;
await run(ai, "profileConfirmName", { id: me, name: "Dora" }, me);
const status = async (b = ai) => (await b.ai.handleJson("GET", "/api/ai-status", {})).body as Status;
const settings = (body: Record<string, unknown>) => ai.ai.handleJson("POST", "/api/ai-settings", body);
const talk = (message: string) => run<{ reply: string }>(ai, "chatNina", { message, history: [] }, me);
/** Finge la rete: `answer` dice cosa risponde ogni indirizzo, `null` = richiesta fermata dal browser. */
const online = async <T>(answer: (url: string) => string | null, fn: () => Promise<T>): Promise<{ out: T; calls: Call[] }> => {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: String(init.body ?? "") });
    const text = answer(String(url));
    if (text === null) throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: text, action: "nessuna", memoryNotes: [], topic: "" }) } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  try { return { out: await fn(), calls }; } finally { globalThis.fetch = realFetch; }
};

/* senza una scelta si usa l'AI gratuita, come nell'app: nessuna domanda e nessuna chiave */
const atStart = await status();
assert.equal(atStart.provider, "free");
assert.ok(atStart.updatedAt === 0 && !atStart.hasKey);
assert.equal(atStart.providers.length, 6, "ci sono tutti i motori dell'app");
for (const p of atStart.providers) assert.ok(!/sul PC|predefinita/.test(`${p.label} ${p.hint}`), `${p.id}: testo dell'app nella demo`);
await grantExternalConsent(ai.ai);
const reopenedConsent = await status(createBrowserBackend(aiStore));
assert.equal(reopenedConsent.externalAuthorized, true, "il consenso attivo sopravvive alla riapertura della demo");
const firstTalk = await online(() => "Ciao Dora, eccomi!", () => talk("Ciao!"));
assert.match(firstTalk.out.reply, /eccomi/);
assert.equal(firstTalk.calls.length, 1);
/* chi sceglie il motore integrato non manda più niente, anche riaprendo la pagina */
await settings({ provider: "offline" });
assert.equal((await status(createBrowserBackend(aiStore))).provider, "offline");
assert.equal((await online(() => "no", () => talk("Ciao!"))).calls.length, 0);

/* AI gratuita: se un servizio non accetta richieste dai siti si passa subito all'altro, e poi non lo si riprova */
assert.equal((await settings({ provider: "free" })).status, 200);
await grantExternalConsent(ai.ai);
const kiloOnly = (url: string) => (url.includes("kilo.ai") ? "Che bella giornata per giocare insieme!" : null);
const freeA = await online(kiloOnly, () => talk("Che facciamo oggi?"));
assert.match(freeA.out.reply, /bella giornata/);
assert.equal(freeA.calls.filter((c) => c.url.includes("ovh.net")).length, 1);
for (const c of freeA.calls) assert.deepEqual(Object.keys(c.headers), ["Content-Type"], "intestazioni che superano il controllo CORS, nessuna chiave");
const engine = (await status()).lastEngine!;
assert.ok(engine.online && !engine.fallback && engine.label.startsWith("Kilo"));
const freeB = await online(kiloOnly, () => talk("E dopo?"));
assert.ok(freeB.calls.length > 0 && freeB.calls.every((c) => c.url.includes("kilo.ai")));

/* messaggi di crisi mai in rete; senza rete risponde il motore integrato e lo dice */
const crisis = await online(() => "no", () => talk("voglio morire"));
assert.equal(crisis.calls.length, 0);
assert.match(crisis.out.reply, /112/);
const down = await online(() => null, () => talk("Ci sei?"));
assert.ok(down.out.reply.trim().length > 2);
assert.ok((await status()).lastEngine!.fallback);

await ai.ai.handleJson("POST", "/api/ai-settings", { provider: "free", privacy: { action: "revoke" } });
assert.equal((await status(createBrowserBackend(aiStore))).externalAuthorized, false, "anche la revoca è persistita");

/* la demo non accetta né persistenza di chiavi: quelle enterprise stanno solo sul server */
const KEY = "AIza-prova-1234567890";
const saved = await settings({ provider: "gemini", apiKey: KEY });
assert.equal(saved.status, 400);
assert.ok(!JSON.stringify(saved.body).includes(KEY));
assert.ok(![...aiStore.raw.values()].some((v) => v.includes(KEY)), "la chiave non entra in localStorage");
const legacyStore = fakeStorage();
legacyStore.raw.set(DEMO_AI_STORAGE_KEY, JSON.stringify({ provider: "gemini", apiKey: KEY, model: "x", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai" }));
const legacyBackend = createBrowserBackend(legacyStore);
assert.ok(![...legacyStore.raw.values()].some((v) => v.includes(KEY)), "una chiave legacy viene rimossa all'avvio");
assert.equal((await status(legacyBackend)).hasKey, false);
await settings({ provider: "offline" });
assert.equal((await online(() => "no", () => talk("Ciao di nuovo"))).calls.length, 0);
assert.ok((await status()).updatedAt > 0, "la scelta è salvata");

/* salvataggio bloccato: la scelta vale finché la pagina resta aperta */
const noStore = createBrowserBackend({ getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } });
await noStore.ai.handleJson("POST", "/api/ai-settings", { provider: "free" });
assert.equal((await status(noStore)).provider, "free");
assert.equal((await noStore.ai.handleJson("DELETE", "/api/ai-status", {})).status, 405);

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
