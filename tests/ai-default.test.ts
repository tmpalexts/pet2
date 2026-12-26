/**
 * Motore AI predefinito = AI gratuita online. Nessuna chiamata vera: `fetch` è finto e contato.
 * Copre: scelta predefinita, risposta di sicurezza con motore online, ripiego offline.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

import { createLocalChatProvider } from "../server/local-inference";
import { createAiManager, DEFAULT_AI_PROVIDER } from "../server/ai-settings";
import { isCrisisMessage } from "../server/offline-brain";
import type { ChatRequestDto } from "../server/src/domain/chatTypes";
import { grantExternalConsent } from "./aiConsent";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nina-ai-default-"));
const realFetch = globalThis.fetch;
let calls = 0;
globalThis.fetch = (async () => { calls += 1; throw new Error("rete spenta nel test"); }) as typeof fetch;

const base: ChatRequestDto = {
  profileId: "ai-default", kind: "nina", petName: "Nina", masc: false, species: "gattina", speciesNoun: "gattina",
  carattere: "coccolona", ownerName: "Clelia", facts: [], topics: [], mood: "serena",
  satiety: 70, happiness: 75, energy: 80, message: "ciao", turns: [], system: "Sei Nina.",
  localHour: 10, weekday: "mercoledì",
};

(async () => {
  const aiManager = createAiManager({ storageDir: tmp, log: () => {} });
  const provider = createLocalChatProvider({ aiManager, storageDir: tmp });

  assert.equal(DEFAULT_AI_PROVIDER, "free");
  assert.equal(aiManager.loadStored().provider, "free", "Senza file salvato il motore è l'AI gratuita");
  assert.equal(aiManager.loadStored().apiKey, "", "Il motore gratuito non usa chiavi");

  // Sicurezza: la risposta curata arriva anche col motore online, senza passare dalla rete.
  for (const message of ["non voglio più vivere", "penso al suicidio", "ho voglia di farmi del male"]) {
    assert.ok(isCrisisMessage(message));
    const r = await provider.complete({ ...base, message });
    assert.ok(r.reply.includes("112") && r.reply.includes("19696"), `Manca l'aiuto reale per «${message}»: ${r.reply}`);
  }
  assert.equal(calls, 0, "Un messaggio di crisi non deve partire verso i servizi online");
  assert.ok(!isCrisisMessage("mi sono fatto male al ginocchio giocando"), "Un livido non è una crisi");

  // Senza consenso documentato anche il provider predefinito resta locale.
  const blocked = await provider.complete({ ...base, message: "ciao, come stai?" });
  assert.equal(calls, 0, "Senza consenso nessun dato deve partire verso i provider");
  assert.ok(blocked.reply.trim().length > 0, "Il fallback locale risponde anche senza consenso");

  // Il caso online del test usa un consenso esplicito e documentato.
  await grantExternalConsent(aiManager);
  const normal = await provider.complete({ ...base, message: "ciao, come stai?" });
  assert.ok(calls > 0, "Il motore predefinito deve provare la rete");
  assert.ok(normal.reply.trim().length > 0, "Senza rete risponde comunque il motore offline");

  console.log("✓ AI predefinita OK: gratuita online senza file salvato, risposta di crisi sempre locale, ripiego offline");
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => {
  globalThis.fetch = realFetch;
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
