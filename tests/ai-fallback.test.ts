/**
 * AI gratuita in difficoltà: limite raggiunto (429), servizio muto, risposta vuota o rovinata.
 * In ogni caso chi scrive riceve una risposta in italiano. `fetch` è finto: nessuna chiamata vera.
 */
import assert from "node:assert/strict";
import { createLocalChatProvider } from "../server/local-inference";
import { createAiManager, FREE_CANDIDATES } from "../server/ai-settings";
import type { ChatRequestDto } from "../server/src/domain/chatTypes";
import { grantExternalConsent } from "./aiConsent";

type Reply = { status?: number; content?: string; raw?: string } | "timeout" | "muto";
type Engine = { online: boolean; fallback: boolean; label: string; reason?: string };
const base: ChatRequestDto = {
  profileId: "profilo-segreto-42", kind: "buddy", petName: "Buddy", masc: true, species: "cagnolino", speciesNoun: "cagnolino",
  carattere: "coccolona", ownerName: "Clelia", facts: [], topics: [], mood: "sereno",
  satiety: 70, happiness: 75, energy: 80, message: "ciao, come stai?", turns: [], system: "Sei Buddy.", localHour: 10, weekday: "mercoledì",
};
const GOOD = JSON.stringify({ reply: "Sto benissimo, e tu?", action: "fusa", memoryNotes: [], topic: "saluti" });

/** Un motore nuovo per ogni caso; `answer` riceve modello e numero della chiamata. */
async function setup(answer: (model: string, n: number) => Reply) {
  const calls: { model: string; body: string }[] = [];
  globalThis.fetch = ((_url: unknown, init: RequestInit) => {
    const body = String(init.body), model = (JSON.parse(body) as { model: string }).model;
    calls.push({ model, body });
    const r = answer(model, calls.length);
    if (r === "timeout") return Promise.reject(Object.assign(new Error("signal timed out"), { name: "TimeoutError" }));
    if (r === "muto") return new Promise((_ok, no) => init.signal!.addEventListener("abort", () => no(init.signal!.reason as Error)));
    return Promise.resolve(new Response(r.raw ?? JSON.stringify({ choices: [{ message: { content: r.content ?? "" } }] }), { status: r.status ?? 200 }));
  }) as typeof fetch;
  let saved: string | null = null;
  const manager = createAiManager({ store: { read: () => saved, write: (v) => { saved = v; } }, log: () => {} });
  const provider = createLocalChatProvider({ aiManager: manager });
  await grantExternalConsent(manager);
  return {
    calls,
    say: (message = base.message) => provider.complete({ ...base, message }),
    engine: async () => ((await manager.handleJson("GET", "/api/ai-status", {})).body as { lastEngine: Engine }).lastEngine,
  };
}
const italian = (t: string) => t.trim().length > 10 && !/undefined|null|\[object|HTTP|429|timeout|JSON|[{}]/.test(t);
const realFetch = globalThis.fetch;

(async () => {
  /* un modello al limite: risponde il successivo, e al messaggio dopo quello al limite non si disturba */
  const busy = await setup((model) => (model === FREE_CANDIDATES[0]!.model ? { status: 429, raw: "{}" } : { content: GOOD }));
  assert.equal((await busy.say()).reply, "Sto benissimo, e tu?");
  assert.ok(busy.calls.length === 2 && busy.calls[0]!.model !== busy.calls[1]!.model);
  await busy.say("e adesso?");
  assert.equal(busy.calls.filter((c) => c.model === FREE_CANDIDATES[0]!.model).length, 1);
  assert.ok((await busy.engine()).online);
  assert.ok(busy.calls.every((c) => !c.body.includes(base.profileId)), "l'identificativo del profilo non esce");

  /* tutti al limite, tutti rotti, tutti fuori tempo: una prova a testa, poi il motore integrato, e lo stato lo dice */
  for (const [name, r, why] of [["429", { status: 429, raw: "{}" }, /affollati/], ["500", { status: 500, raw: "<html>errore</html>" }, /canali AI gratuiti/], ["tempo", "timeout", /canali AI gratuiti/], ["vuota", { content: "  " }, /canali AI gratuiti/], ["non JSON", { raw: "<html>portale wifi</html>" }, /canali AI gratuiti/]] as [string, Reply, RegExp][]) {
    const all = await setup(() => r);
    const out = await all.say();
    assert.ok(italian(out.reply), `${name}: ${out.reply}`);
    assert.equal(new Set(all.calls.map((c) => c.model)).size, all.calls.length, `${name}: nessun modello chiamato due volte`);
    assert.equal(all.calls.length, FREE_CANDIDATES.length, name);
    const e = await all.engine();
    assert.ok(e.fallback && !e.online && why.test(e.reason ?? ""), `${name}: ${e.reason}`);
  }

  /* un servizio che accetta e non risponde: si aspetta meno di 6 secondi, poi tocca al successivo */
  const mute = await setup((_m, n) => (n === 1 ? "muto" : { content: GOOD }));
  const t0 = Date.now();
  assert.equal((await mute.say()).reply, "Sto benissimo, e tu?");
  assert.ok(Date.now() - t0 < 6000, `attesa ${Date.now() - t0} ms`);

  /* testo del modello: si legge quello che si può, il resto lo sostituisce il motore integrato */
  for (const [name, content, want] of [
    ["recinto di codice", "```json\n" + GOOD + "\n```", "Sto benissimo, e tu?"],
    ["solo testo", "Sto benissimo, e tu?", "Sto benissimo, e tu?"],
    ["azione inventata", JSON.stringify({ reply: "Ciao Clelia!", action: "cancella" }), "Ciao Clelia!"],
    ["tagliata", '{"reply": "Ciao, sono Bud', null],
    ["battuta vuota", JSON.stringify({ reply: "", action: "fusa" }), null],
    ["battuta di soli segni", JSON.stringify({ reply: " ** ", action: "fusa" }), null],
    ["senza battuta", JSON.stringify({ action: "fusa" }), null],
  ] as [string, string, string | null][]) {
    const c = await setup(() => ({ content }));
    const out = await c.say();
    assert.ok(want ? out.reply === want : italian(out.reply), `${name}: ${out.reply}`);
    if (name === "azione inventata") assert.equal(out.action, "nessuna");
    assert.equal((await c.engine()).fallback, want === null, `${name}: chi ha risposto`);
  }
  const long = await setup(() => ({ content: JSON.stringify({ reply: "bla ".repeat(5000), action: "fusa" }) }));
  assert.ok((await long.say()).reply.length <= 3500);

  console.log("✓ AI in difficoltà OK: 429, errori, attese e risposte rovinate finiscono sempre in una risposta");
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { globalThis.fetch = realFetch; });
