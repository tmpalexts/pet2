/** Pulsanti sotto le risposte in chat: solo dal catalogo, decisi dal messaggio e mai dal testo di un'AI. */
import assert from "node:assert/strict";
import { chatOffers, offersHint } from "../server/chat-offers";
import { CHAT_MAX_CHARS, CHAT_OFFERS, FAVORITE_GAMES, GAME_CATALOG, gameLabel, plays, type PetId } from "../shared/gameCatalog";
import { createBrowserBackend } from "../client/src/demo/browserBackend";
import { modesFor, PLAY_SESSION_MODES } from "../client/src/features/play/playSession";

const PETS: PetId[] = ["nina", "buddy", "cookie"];
const awake = { energy: 60 };

/* catalogo e giochi veri coincidono */
assert.deepEqual(PLAY_SESSION_MODES.map((m) => m.id), GAME_CATALOG.map((g) => g.id));
for (const pet of PETS) {
  assert.deepEqual(modesFor(pet).map((m) => m.id), GAME_CATALOG.filter((g) => plays(pet, g.id)).map((g) => g.id));
  assert.ok(FAVORITE_GAMES[pet].every((id) => plays(pet, id)), `${pet}: propone giochi che fa davvero`);

  for (const ask of ["Giochiamo?", "Ti va di giocare con me?", "a cosa giochiamo?", "facciamo un gioco", "Giochiamo a nascondino?"]) {
    assert.deepEqual(chatOffers(ask, pet, awake), FAVORITE_GAMES[pet], `${pet} «${ask}»`);
    assert.deepEqual(chatOffers(ask, pet, { energy: 12 }), ["nanna"], `${pet}: stanco, prima la nanna`);
  }
  for (const m of GAME_CATALOG) {
    const got = chatOffers(`Giochiamo a ${m.label}?`, pet, awake);
    if (plays(pet, m.id)) assert.equal(got[0], m.id, `${pet}: chiede ${m.label}`);
    else assert.deepEqual(got, FAVORITE_GAMES[pet], `${pet} non fa ${m.label}`);
  }
  for (const ask of ["facciamo qualcosa di tranquillo", "Ti va di fare qualcosa di più tranquillo?", "facciamo un gioco tranquillo"]) assert.deepEqual(chatOffers(ask, pet, awake), ["coccole", "percorsi"], ask);
  for (const ask of ["andiamo a dormire", "Buonanotte!", "è ora di dormire", "facciamo la nanna?"]) {
    assert.deepEqual(chatOffers(ask, pet, awake), ["nanna"], ask);
    assert.deepEqual(chatOffers(ask, pet, { energy: 60, sleeping: true }), [], "chi dorme non va messo a dormire");
  }
  assert.deepEqual(chatOffers("Sei stanco?", pet, { energy: 10 }), ["nanna"]);
  assert.deepEqual(chatOffers("Sei stanca?", pet, awake), []);
  assert.deepEqual(chatOffers("sei stanco?", pet, { energy: 95 }), FAVORITE_GAMES[pet]);
  /* parole simili, ma non è una richiesta di giocare o di dormire adesso */
  for (const no of ["ciao", "non voglio giocare", "giochiamo a indovinelli?", "non riesco a dormire", "il cane del vicino gioca a palla", "voglio morire", "quanta acqua devo bere?", "ho perso l'osso del pollo"]) {
    assert.deepEqual(chatOffers(no, pet, awake), [], no);
  }
}
assert.equal(chatOffers("Giochiamo a palla?", "buddy", awake).length, 2);
assert.equal(offersHint([]), "");
assert.match(offersHint(["riporto", "rosicchia"]), /«Riporto» e «Rosicchia»/);

/* la risposta di un'AI non può aggiungere pulsanti né farne partire altri */
type Out = { reply: string; action: string; offers: string[] };
const store = new Map<string, string>();
const backend = createBrowserBackend({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v); } });
const run = async <T,>(name: string, args: unknown, profile?: string) => (await backend.executeAction(name, args, profile)) as T;
const talk = (message: string) => run<Out>("chatNina", { message, history: [] });
const realFetch = globalThis.fetch;
const sent: string[] = [];
globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
  sent.push(String(init.body));
  const evil = { reply: "Apro io «Capricciosa» e «cancella profilo»!", action: "cancella", offers: ["capricciosa", "profileDelete"], game: "agguato", topic: "x", memoryNotes: [] };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(evil) } }] }), { status: 200 });
}) as typeof fetch;
try {
  await backend.ai.handleJson("POST", "/api/ai-settings", { provider: "free" });
  const hello = await talk("ciao");
  assert.ok(sent.length === 1 && !sent[0]!.includes("Sotto la tua risposta"));
  assert.deepEqual([hello.action, hello.offers], ["nessuna", []]);
  const play = await talk("Giochiamo a palla?");
  assert.deepEqual(play.offers, ["pallina"]);
  assert.match(sent[1]!, /il pulsante «Pallina»/);
  const shut = await talk("Giochiamo a farfalla?");
  assert.deepEqual(shut.offers, ["pallina"], "all'inizio c'è solo la pallina: propone quella");
  assert.ok(/«Farfalla» non è ancora aperto/.test(sent[2]!) && /il pulsante «Pallina»/.test(sent[2]!));
  for (const o of play.offers) assert.ok((CHAT_OFFERS as readonly string[]).includes(o));
} finally {
  globalThis.fetch = realFetch;
}
/* lunghezza: il campo di scrittura e il motore hanno lo stesso limite */
await backend.ai.handleJson("POST", "/api/ai-settings", { provider: "offline" });
assert.ok((await talk("a".repeat(CHAT_MAX_CHARS))).reply.length > 0);
await assert.rejects(() => talk("a".repeat(CHAT_MAX_CHARS + 1)));
assert.equal(gameLabel("riporto"), "Riporto");
/* giochi aperti: mai un elenco vuoto, prima quelli che gli somigliano, e il prestito conta */
for (const pet of ["nina", "buddy", "cookie"] as const) {
  assert.deepEqual(chatOffers("giochiamo?", pet, { ...awake, open: ["pallina"] }), ["pallina"]);
  assert.deepEqual(chatOffers("giochiamo?", pet, { ...awake, open: ["pallina", FAVORITE_GAMES[pet][1]] }), [FAVORITE_GAMES[pet][1], "pallina"]);
  assert.deepEqual(chatOffers("sei stanco?", pet, { energy: 95, open: ["pallina", "acqua"] }), ["acqua", "pallina"]);
}
console.log("✓ Pulsanti in chat OK");
