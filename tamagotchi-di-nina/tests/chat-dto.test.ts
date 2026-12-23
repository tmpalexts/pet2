/**
 * Lotto 4A — Verifica che il `ChatProvider` (`createLocalChatProvider`) legga il `ChatRequestDto`
 * strutturato e NON le espressioni regolari sulla stringa `system`.
 * Per ogni prova cambiamo deliberatamente `system` mettendo specie, nome persona, ricordi e genere
 * grammaticale completamente SBAGLIATI (mentitori) e verifichiamo che la risposta continui a
 * rispettare specie, nome della persona, ricordi `facts` e concordanza di genere del DTO.
 * Windows-safe: cartella temporanea creata con `os.tmpdir()` + `path.join`, cancellata in `finally`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

import { createLocalChatProvider } from "../server/local-inference";
import { createAiManager } from "../server/ai-settings";
import type { ChatRequestDto } from "../server/src/domain/chatTypes";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nina-chat-dto-"));
try {
  fs.writeFileSync(path.join(tmp, "ai-settings.json"), JSON.stringify({
    provider: "offline", model: "", baseUrl: "", apiKey: "", updatedAt: Date.now(),
  }));
  const aiManager = createAiManager({ storageDir: tmp, log: () => {} });
  const provider = createLocalChatProvider({ aiManager, storageDir: tmp });

  const LYING_SYSTEM = [
    "Sei Luna, una gattina bianca e nera femmina che si chiama Luna.",
    "Il nome della persona che ti scrive è Marco e ti ha detto che il suo nome è Marco.",
    "Le uniche cose che sai su di lei sono: Marco adora le arance amare amarissime.",
    "Sei sempre stanca e affamata.",
  ].join(" ");

  const baseBuddy: ChatRequestDto = {
    profileId: "dto-buddy-a",
    kind: "buddy",
    petName: "Biscotto",
    masc: true,
    species: "cagnolino",
    speciesNoun: "cagnolino",
    carattere: "coccolone",
    ownerName: "Clelia",
    facts: ["Clelia adora i pasticcini al limone"],
    topics: [],
    mood: "stanco",
    satiety: 70,
    happiness: 75,
    energy: 25,
    message: "Sei vero o un robot?",
    turns: [],
    system: LYING_SYSTEM,
    localHour: 10,
    weekday: "mercoledì",
  };

  (async () => {
    // 1) Specie (`kind`/`species` del DTO = cagnolino, `system` mente dicendo che è una gattina!)
    const rSpeciesA = await provider.complete({ ...baseBuddy, message: "Sei vero o un robot?", system: "stringa A arbitraria" });
    const rSpeciesB = await provider.complete({ ...baseBuddy, profileId: "dto-buddy-b", message: "Sei vero o un robot?", system: LYING_SYSTEM });
    assert.ok(rSpeciesA.reply.toLowerCase().includes("cagnolino"), `Buddy deve dirsi cagnolino, ha detto: ${rSpeciesA.reply}`);
    assert.ok(!rSpeciesA.reply.toLowerCase().includes("gattina"), "Buddy non deve essere cambiato in gattina dal system");
    assert.ok(rSpeciesB.reply.toLowerCase().includes("cagnolino"), `Buddy resta cagnolino anche col system menzognero: ${rSpeciesB.reply}`);

    // 2) Nome della persona (`ownerName: "Clelia"`, `system` mente dicendo che si chiama Marco!)
    const rNameTrue = await provider.complete({ ...baseBuddy, profileId: "dto-name-1", message: "come mi chiamo?", system: "Prompt A" });
    const rNameLie = await provider.complete({ ...baseBuddy, profileId: "dto-name-2", message: "come mi chiamo?", system: LYING_SYSTEM });
    assert.ok(rNameTrue.reply.includes("Clelia") && !rNameTrue.reply.includes("Marco"), `Nome da DTO Clelia, ottenuto: ${rNameTrue.reply}`);
    assert.ok(rNameLie.reply.includes("Clelia") && !rNameLie.reply.includes("Marco"), `Col system che dice Marco deve comunque rispondere Clelia, ha detto: ${rNameLie.reply}`);
    assert.equal(rNameLie.topic, rNameTrue.topic);

    // 3) Ricordi (`facts` del DTO, non quelli scritti nella stringa `system`!)
    const rFactTrue = await provider.complete({ ...baseBuddy, profileId: "dto-fact-1", message: "cosa ti ricordi di me?", system: "Prompt pulito senza ricordi scritti." });
    const rFactLie = await provider.complete({ ...baseBuddy, profileId: "dto-fact-2", message: "cosa ti ricordi di me?", system: LYING_SYSTEM });
    assert.ok(rFactTrue.reply.toLowerCase().includes("limone") || rFactTrue.reply.includes("pasticcini"), `Deve ricordare i pasticcini al limone dal DTO, ha detto: ${rFactTrue.reply}`);
    assert.ok(rFactLie.reply.toLowerCase().includes("limone") || rFactLie.reply.includes("pasticcini"), `Deve usare dto.facts e non il system (limone assente in: ${rFactLie.reply})`);
    assert.ok(!rFactLie.reply.includes("arance amare"), "Non deve inventare ricordi letti da una stringa `system` non conforme");

    // 4) Genere grammaticale del personaggio (`masc: true` per Buddy e Cookie anche se il nome/prompt suggeriscono altro!)
    const rMascBuddy = await provider.complete({ ...baseBuddy, profileId: "dto-g-b1", message: "come stai?", mood: "stanco", system: LYING_SYSTEM });
    const rMascCookie = await provider.complete({ ...baseBuddy, profileId: "dto-g-c1", kind: "cookie", petName: "Carota", masc: true, species: "coniglietto", speciesNoun: "coniglietto", message: "come stai?", mood: "assonnato", energy: 20, system: LYING_SYSTEM });
    const rFemNina = await provider.complete({
      ...baseBuddy,
      profileId: "dto-g-n1", kind: "nina", petName: "Nina", masc: false, species: "gattina", speciesNoun: "gattina",
      message: "come stai?", mood: "stanca", energy: 20,
      system: "Sei un cane maschio che si chiama Fido, sei un po' stanco!",
    });

    assert.ok(rMascBuddy.reply.includes("stanco") && !rMascBuddy.reply.includes("stanca"), `Buddy maschio deve concordare al maschile ('stanco'), ha detto: ${rMascBuddy.reply}`);
    assert.ok(rMascCookie.reply.includes("assonnato") && !rMascCookie.reply.includes("assonnata"), `Cookie maschio deve concordare al maschile ('assonnato'), ha detto: ${rMascCookie.reply}`);
    assert.ok(rFemNina.reply.includes("stanca") && !rFemNina.reply.includes("stanco"), `Nina femmina deve concordare al femminile ('stanca'), ha detto: ${rFemNina.reply}`);

    // 5) Stesso `system` diverso non deve cambiare nemmeno `topic` e `action` per domande identiche sullo stesso DTO!
    const rC1 = await provider.complete({ ...baseBuddy, profileId: "dto-same-1", message: "Sei vero o un robot?", system: "A" });
    const rC2 = await provider.complete({ ...baseBuddy, profileId: "dto-same-1", message: "Sei vero o un robot?", system: LYING_SYSTEM });
    assert.equal(rC1.topic, "chi sei davvero");
    assert.equal(rC2.topic, "chi sei davvero");
    assert.equal(rC1.action, rC2.action);

    console.log("✓ Test ChatProvider DTO (4A) OK: cambia `system`, risposta offline continua a rispettare specie, nome persona, ricordi e genere grammaticale!");
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  }).finally(() => {
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* ok */ }
  });
} catch (e) {
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* ok */ }
  throw e;
}
