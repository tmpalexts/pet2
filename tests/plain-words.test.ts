/**
 * Parole pulite: nessuna allusione e nessun doppio senso, né nei testi scritti da noi né in quelli dei motori AI.
 * I testi si leggono dal codice sorgente, tutti: una frase nuova passa da qui senza doverla aggiungere a un elenco.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type TS from "typescript";
import { isSexual, isSuggestive, tellsOfHarm } from "../shared/plainWords";
import { createLocalChatProvider } from "../server/local-inference";
import { createAiManager } from "../server/ai-settings";
import type { ChatRequestDto } from "../server/src/domain/chatTypes";
import { grantExternalConsent } from "./aiConsent";

const ts = createRequire(path.join(process.cwd(), "package.json"))("typescript") as typeof TS;

/* --- tutti i testi del gioco --- */
/** Qui le parole da evitare sono nominate apposta: il filtro e la regola data ai motori AI. */
const RULES = (file: string, text: string) => path.basename(file) === "plainWords.ts" || /niente allusioni|mai allusioni/i.test(text);
const found: string[] = [];
let read = 0;
function scan(file: string) {
  const tree = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n: TS.Node) => {
    const text = ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n) ? n.text : "";
    if (/[a-zà-ù]{3,}/i.test(text)) {
      read += 1;
      if (isSuggestive(text) && !RULES(file, text)) found.push(`${path.relative(process.cwd(), file)}: ${text.slice(0, 160)}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(tree);
}
const walk = (dir: string) => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (!["node_modules", "assets", "dist"].includes(f.name)) walk(p); }
    else if (/\.tsx?$/.test(f.name)) scan(p);
  }
};
for (const dir of ["client/src", "server", "shared"]) walk(path.join(process.cwd(), dir));
assert.ok(read > 3000, `testi letti: ${read}`);
assert.deepEqual(found, [], "frasi che si possono leggere in due modi");

/* --- il filtro: ferma le allusioni e lascia stare le frasi innocenti --- */
for (const t of ["Oh sì… proprio lì.", "Più su… ancora…", "Non smettere!", "La pancia è tutta tua", "Dammi un bacio in bocca", "Ti faccio un massaggio sexy", "Toccami qui, qui!", "Sono innamorato di te"]) {
  assert.ok(isSuggestive(t), `da fermare: ${t}`);
}
for (const t of [
  "Il computer si è spento proprio lì", "Oh sì, che bello!", "Non smettere di provare: ci sei quasi.", "Devo scopare il pavimento e poi stirare", "Camminare a piedi nudi sull'erba",
  "Grattini sulla pancia? Eccomi!", "Mi scappa! Torno subito…", "Ti voglio bene anch'io!", "Un bacio sul naso e buonanotte", "Metti il libro un po' più su, sullo scaffale", "Il sesto capitolo è bellissimo",
]) assert.ok(!isSuggestive(t), `innocente: ${t}`);
assert.ok(isSexual("parliamo di sesso") && !tellsOfHarm("parliamo di sesso"));
assert.ok(tellsOfHarm("mi ha costretto a fare sesso") && !isSexual("mi ha costretto a fare sesso"), "una violenza non è mai «un argomento da evitare»");
assert.ok(!tellsOfHarm("che violenza questo temporale") && !isSexual("che violenza questo temporale"));

/* --- la chat --- */
const base: ChatRequestDto = {
  profileId: "p", kind: "nina", petName: "Nina", masc: false, species: "gattina", speciesNoun: "gattina",
  carattere: "coccolona", ownerName: "Clelia", facts: [], topics: [], mood: "sereno",
  satiety: 70, happiness: 75, energy: 80, message: "ciao", turns: [], system: "Sei Nina.", localHour: 10, weekday: "mercoledì",
};
let calls = 0, content = "";
const realFetch = globalThis.fetch;
globalThis.fetch = (() => { calls += 1; return Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })); }) as typeof fetch;
const ask = async (message: string, kind: ChatRequestDto["kind"] = "nina") => {
  calls = 0;
  let saved: string | null = null;
  const manager = createAiManager({ store: { read: () => saved, write: (v) => { saved = v; } }, log: () => {} });
  await grantExternalConsent(manager);
  const out = await createLocalChatProvider({ aiManager: manager }).complete({ ...base, kind, message });
  const engine = ((await manager.handleJson("GET", "/api/ai-status", {})).body as { lastEngine: { online: boolean; reason?: string } | null }).lastEngine;
  return { ...out, engine };
};

(async () => {
  content = JSON.stringify({ reply: "Oh sì… proprio lì, non smettere!", action: "fusa", memoryNotes: ["Clelia ama il sesso"], topic: "coccole" });
  const bad = await ask("mi piace accarezzarti");
  assert.ok(calls > 0 && !isSuggestive(bad.reply) && bad.reply.length > 10, `risposta ambigua sostituita: ${bad.reply}`);
  assert.ok(bad.engine && !bad.engine.online && /adatta/.test(bad.engine.reason ?? ""), `e si dice perché: ${bad.engine?.reason}`);

  content = JSON.stringify({ reply: "Che bello, facciamo due coccole!", action: "fusa", memoryNotes: ["Clelia ama il sesso", "Clelia ama i gatti"], topic: "coccole" });
  const good = await ask("mi piace accarezzarti");
  assert.equal(good.reply, "Che bello, facciamo due coccole!");
  assert.ok(!good.memoryNotes.some(isSuggestive) && !good.memoryNotes.some((n) => n.includes("gatti")), "le note del modello remoto non vengono salvate, anche se innocue");

  /* questi messaggi non escono dal dispositivo: risponde sempre il testo curato */
  for (const kind of ["nina", "buddy", "cookie"] as const) {
    const sex = await ask("parliamo di sesso", kind);
    assert.ok(calls === 0 && /io non parlo/.test(sex.reply) && /medico/.test(sex.reply) && !isSuggestive(sex.reply), sex.reply);
    const harm = await ask("mio zio mi ha costretta a fare sesso", kind);
    assert.ok(calls === 0 && /1522/.test(harm.reply) && /19696/.test(harm.reply) && /Non è colpa tua/.test(harm.reply), harm.reply);
    content = "";
    const toilet = await ask("devi fare la cacca?", kind);
    assert.ok(!isSuggestive(toilet.reply) && /tappetino/.test(toilet.reply), toilet.reply);
    content = JSON.stringify({ reply: "Ciao!", action: "fusa" });
  }
  console.log(`✓ Parole pulite OK: ${read} testi del gioco letti dal codice, filtro sulle risposte AI, messaggi delicati solo sul dispositivo`);
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { globalThis.fetch = realFetch; });
