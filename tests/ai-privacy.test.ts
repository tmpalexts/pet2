import assert from "node:assert/strict";
import { AI_PRESETS, createAiManager } from "../server/ai-settings";
import { createLocalChatProvider } from "../server/local-inference";
import { AI_PRIVACY_INFORMATIVE_VERSION, evaluateAiPrivacy, hasSensitiveChatData, minimizeOutboundText } from "../shared/aiPrivacy";
import type { ChatRequestDto } from "../server/src/domain/chatTypes";
import { grantExternalConsent } from "./aiConsent";

const FREE_URL = AI_PRESETS.find((p) => p.id === "free")!.baseUrl;
const base: ChatRequestDto = {
  profileId: "privacy-test", kind: "nina", petName: "Nina", masc: false, species: "gattina", speciesNoun: "gattina",
  carattere: "equilibrata", ownerName: null, facts: [], topics: [], mood: "serena", satiety: 70, happiness: 75, energy: 80,
  message: "ciao", turns: [], system: "Sei Nina.",
};
const GOOD = JSON.stringify({ reply: "Ciao, eccomi qui!", action: "nessuna", memoryNotes: [], topic: "saluti" });
const realFetch = globalThis.fetch;

function memoryManager() {
  let saved: string | null = null;
  return createAiManager({ store: { read: () => saved, write: (value) => { saved = value; } }, log: () => {} });
}

(async () => {
  // Pure: una base API copre i suoi endpoint, non un dominio o un prefisso arbitrario.
  const consent = {
    externalEnabled: true,
    consent: { provider: "free", baseUrl: FREE_URL, informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION, grantedAt: 1, parentalConfirmation: true },
  };
  assert.equal(evaluateAiPrivacy({ privacy: consent, provider: "free", url: `${FREE_URL}/chat/completions`, allowedBaseUrls: [FREE_URL] }).allowed, true);
  assert.equal(evaluateAiPrivacy({ privacy: consent, provider: "free", url: `${FREE_URL}/chat/completions` }).allowed, false, "il pool free senza allowlist non è un'autorizzazione implicita");
  assert.equal(evaluateAiPrivacy({ privacy: consent, provider: "free", url: "https://evil.example/v1/chat/completions", allowedBaseUrls: [FREE_URL] }).allowed, false);
  assert.equal(evaluateAiPrivacy({ privacy: consent, provider: "free", url: `${FREE_URL}evil/chat/completions`, allowedBaseUrls: [FREE_URL] }).allowed, false);
  const forgedPoolConsent = {
    ...consent,
    consent: { ...consent.consent, baseUrl: "https://attacker.example/v1" },
  };
  assert.equal(evaluateAiPrivacy({ privacy: forgedPoolConsent, provider: "free", url: `${FREE_URL}/chat/completions`, allowedBaseUrls: [FREE_URL] }).allowed, false);
  assert.equal(hasSensitiveChatData("Ciao Clelia, mi chiamo Clelia", "Clelia"), true);
  assert.equal(hasSensitiveChatData("Ciao Clelia", "Clelia"), false, "il solo nome può essere anonimizzato senza disattivare l'AI gratuita");
  assert.equal(hasSensitiveChatData("Scrivi a clelia@example.com"), true);
  assert.equal(minimizeOutboundText("Ciao Clelia, scrivi a clelia@example.com", "Clelia"), "Ciao l'umano, scrivi a [contatto rimosso]");

  const manager = memoryManager();
  const provider = createLocalChatProvider({ aiManager: manager });
  let calls = 0;
  let lastBody = "";
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    calls += 1;
    lastBody = String(init.body || "");
    return new Response(JSON.stringify({ choices: [{ message: { content: GOOD } }] }), { status: 200 });
  }) as typeof fetch;

  // La preference free resta, ma senza consenso il manager non fa alcuna richiesta.
  const blocked = await provider.complete(base);
  assert.equal(calls, 0);
  assert.ok(blocked.reply.length > 0);
  const initialStatus = (await manager.handleJson("GET", "/api/ai-status", {})).body as { provider: string; externalAuthorized: boolean };
  assert.equal(initialStatus.provider, "free");
  assert.equal(initialStatus.externalAuthorized, false);

  const incomplete = await manager.handleJson("POST", "/api/ai-settings", {
    provider: "free",
    privacy: { action: "grant", provider: "free", baseUrl: FREE_URL, informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION, parentalConfirmation: false },
  });
  assert.equal(incomplete.status, 400);
  assert.equal(calls, 0);

  await grantExternalConsent(manager);
  const online = await provider.complete(base);
  assert.equal(online.reply, "Ciao, eccomi qui!");
  assert.equal(calls, 1);

  await provider.complete({
    ...base,
    ownerName: "Clelia",
    facts: ["Clelia adora i pasticcini"],
    turns: [{ role: "user", text: "storico segreto" }],
  });
  assert.ok(!lastBody.includes("Clelia") && !lastBody.includes("pasticcini") && !lastBody.includes("storico segreto"), "nome, ricordi e storico non escono online");
  assert.ok(!lastBody.includes(base.profileId), "l'ID profilo non esce");
  await provider.complete({ ...base, ownerName: "Clelia", petName: "Clelia clelia@example.com" });
  assert.ok(!lastBody.includes("Clelia") && !lastBody.includes("clelia@example.com"), "anche i campi personaggio personalizzati vengono sanitizzati");
  const beforeSensitive = calls;
  await provider.complete({ ...base, ownerName: "Clelia", message: "mi chiamo Clelia" });
  assert.equal(calls, beforeSensitive, "i dati personali restano sul dispositivo");

  // La revoca vale per il messaggio successivo, senza una nuova chiamata esterna.
  await manager.handleJson("POST", "/api/ai-settings", { provider: "free", privacy: { action: "revoke" } });
  const revoked = await provider.complete(base);
  assert.equal(calls, beforeSensitive);
  assert.ok(revoked.reply.length > 0);
  const revokedStatus = (await manager.handleJson("GET", "/api/ai-status", {})).body as { externalAuthorized: boolean; privacy: { externalEnabled: boolean } };
  assert.equal(revokedStatus.externalAuthorized, false);
  assert.equal(revokedStatus.privacy.externalEnabled, false);

  // Una richiesta già in corso viene annullata alla revoca e finisce sul motore locale.
  await grantExternalConsent(manager);
  let abortSeen = false;
  globalThis.fetch = ((_url: unknown, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init.signal?.addEventListener("abort", () => { abortSeen = true; reject(init.signal?.reason); }, { once: true });
  })) as typeof fetch;
  const pending = provider.complete(base);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await manager.handleJson("POST", "/api/ai-settings", { provider: "free", privacy: { action: "revoke" } });
  const interrupted = await pending;
  assert.ok(abortSeen, "la fetch in corso deve essere annullata");
  assert.ok(interrupted.reply.length > 0);

  // Ollama/custom su loopback sono locali e non richiedono il consenso per Internet.
  const localManager = memoryManager();
  const localSave = await localManager.handleJson("POST", "/api/ai-settings", {
    provider: "custom", baseUrl: "http://127.0.0.1:11434/v1", model: "test-local",
  });
  assert.equal(localSave.status, 200);
  let localCalls = 0;
  globalThis.fetch = (async () => {
    localCalls += 1;
    return new Response(JSON.stringify({ choices: [{ message: { content: GOOD } }] }), { status: 200 });
  }) as typeof fetch;
  const localProvider = createLocalChatProvider({ aiManager: localManager });
  const local = await localProvider.complete(base);
  assert.equal(local.reply, "Ciao, eccomi qui!");
  assert.equal(localCalls, 1);

  const ollamaManager = memoryManager();
  const ollamaSave = await ollamaManager.handleJson("POST", "/api/ai-settings", { provider: "ollama" });
  assert.equal(ollamaSave.status, 200);
  const ollama = await createLocalChatProvider({ aiManager: ollamaManager }).complete(base);
  assert.equal(ollama.reply, "Ciao, eccomi qui!");
  assert.equal(localCalls, 2, "Ollama loopback non richiede consenso esterno");

  const remoteManager = memoryManager();
  await remoteManager.handleJson("POST", "/api/ai-settings", { provider: "custom", baseUrl: "https://remote.example/v1" });
  let remoteCalls = 0;
  globalThis.fetch = (async () => { remoteCalls += 1; throw new Error("non deve partire"); }) as typeof fetch;
  const remote = await createLocalChatProvider({ aiManager: remoteManager }).complete(base);
  assert.equal(remoteCalls, 0, "un endpoint remoto custom resta fail-closed");
  assert.ok(remote.reply.length > 0);

  // Anche l'elenco modelli in corso viene annullato dalla revoca, non solo la chat.
  const modelsManager = memoryManager();
  const customUrl = "https://models.example/v1";
  await grantExternalConsent(modelsManager, "custom", customUrl);
  let modelsAbortSeen = false;
  globalThis.fetch = ((_url: unknown, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init.signal?.addEventListener("abort", () => { modelsAbortSeen = true; reject(init.signal?.reason); }, { once: true });
  })) as typeof fetch;
  const modelsPending = modelsManager.handleJson("POST", "/api/ai-models", { provider: "custom", baseUrl: customUrl, apiKey: "test-key" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await modelsManager.handleJson("POST", "/api/ai-settings", { provider: "custom", privacy: { action: "revoke" } });
  const modelsReply = await modelsPending;
  assert.ok(modelsAbortSeen, "la richiesta elenco modelli deve essere annullata");
  assert.equal((modelsReply.body as { models?: string[] }).models?.length, 0);

  const boundedManager = memoryManager();
  const boundedUrl = "https://bounded.example/v1";
  await boundedManager.handleJson("POST", "/api/ai-settings", { provider: "custom", baseUrl: boundedUrl, model: "bounded-test" });
  await grantExternalConsent(boundedManager, "custom", boundedUrl);
  let boundedBody = "";
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    boundedBody = String(init.body || "");
    return new Response(JSON.stringify({ choices: [{ message: { content: GOOD } }] }), { status: 200 });
  }) as typeof fetch;
  await createLocalChatProvider({ aiManager: boundedManager }).complete(base);
  const limitedBody = JSON.parse(boundedBody) as { max_tokens: number; messages: { role: string; content: string }[] };
  assert.ok(limitedBody.max_tokens <= 2000, "anche i provider personalizzati hanno un tetto di token");
  assert.ok(limitedBody.messages.length <= 16, "i messaggi esterni sono limitati");
  assert.ok(limitedBody.messages.every((m) => m.content.length <= (m.role === "system" ? 12000 : 2500)), "ogni messaggio ha un tetto di caratteri");
  assert.equal(limitedBody.messages.some((m) => /Sotto la tua risposta/.test(m.content)), false, "le istruzioni del modello non entrano nel payload");

  console.log("✓ AI privacy OK: gate fail-closed, consenso, revoca, annulla richiesta e provider locale");
})().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => { globalThis.fetch = realFetch; });
