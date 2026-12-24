/**
 * Integrazione T2 concorrenza (`chatNina` lenta 500 ms su A NON blocca `doAction("feed")` su B — e nemmeno su A!),
 * isolamento delle sessioni offline in RAM per `profileId`, protezioni di rete (Lotto 3E: CSRF con header
 * `x-nina-client: 1` anche contro form `text/plain` JSON, `Sec-Fetch-Site: cross-site`, rotte `/api/ai-*`,
 * SSRF IPv6 ULA `fc`/`fd` e metadata `169.254.*`, `redirect: "error"` che non segue un `302` verso loopback e
 * fallback sul cervello offline che continua a parlare al bambino, rate-limit 30 req/min → 429).
 * Path Windows-safe (`os.tmpdir()` + `path.join`) e server HTTP solo su porte effimere loopback (`listen(0)`).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { createLocalBackend } from "../../server/local-backend";
import { hasOfflineSession } from "../../server/local-inference";
import { assertSafeAiUrl } from "../../server/ai-settings";
import type { ChatProvider } from "../../server/src/domain/chatTypes";

function makeWorkspace(name: string) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), `nina-it-${name}-`));
  const proj = path.join(base, "proj");
  const drizzleDir = path.join(proj, "drizzle");
  const dataDir = path.join(proj, "db");
  fs.mkdirSync(drizzleDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  const repoDrizzle = path.join(process.env.NINA_TEST_REPO_ROOT || "", "drizzle");
  for (const f of fs.readdirSync(repoDrizzle)) {
    if (f.endsWith(".sql")) fs.copyFileSync(path.join(repoDrizzle, f), path.join(drizzleDir, f));
  }
  fs.writeFileSync(path.join(dataDir, "ai-settings.json"), JSON.stringify({
    provider: "offline", model: "", baseUrl: "", apiKey: "", updatedAt: Date.now(),
  }));
  return { base, proj, drizzleDir, dataDir, dbPath: path.join(dataDir, "nina.sqlite") };
}

function rmWorkspace(base: string) {
  try { fs.rmSync(base, { recursive: true, force: true, maxRetries: 6, retryDelay: 100 }); } catch { /* best effort */ }
}


async function getSt(backend: { executeAction: (a: string, args?: unknown, pid?: string) => Promise<unknown> }, pid?: string): Promise<any> {
  const res = (await backend.executeAction("getState", {}, pid)) as { state?: unknown };
  return (res && typeof res === "object" && res.state !== undefined ? res.state : res) as any;
}

function httpCall(
  port: number,
  opts: { method?: string; path?: string; headers?: Record<string, string>; body?: string },
): Promise<{ status: number; headers: http.IncomingHttpHeaders; text: string; json: any }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        method: opts.method || "GET",
        path: opts.path || "/",
        headers: opts.headers || {},
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json: any = null;
          try { json = JSON.parse(text); } catch { json = null; }
          resolve({ status: res.statusCode || 0, headers: res.headers, text, json });
        });
      },
    );
    req.on("error", reject);
    if (opts.body !== undefined) req.write(opts.body);
    req.end();
  });
}

async function listenServer(handler: (req: http.IncomingMessage, res: http.ServerResponse) => void): Promise<{ server: http.Server; port: number }> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const port = (server.address() as AddressInfo).port;
  return { server, port };
}

async function closeServer(server: http.Server) {
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

async function runSuite() {
  // ---------------------------------------------------------------------------------------------
  // 1. T2: chat lenta 500 ms su A non blocca Pappa su B né sullo stesso A (<50 ms)! Sessioni RAM isolate!
  // ---------------------------------------------------------------------------------------------
  const w = makeWorkspace("conc");
  let slowCounter = 0;
  let slowStillRunning = false;

  const slowMock: ChatProvider = {
    async complete(dto) {
      if (dto.message.includes("__LENTA_500__")) {
        slowCounter += 1;
        slowStillRunning = true;
        await new Promise((r) => setTimeout(r, 500));
        slowStillRunning = false;
        return { reply: `Ho finito di pensare piano: ${dto.petName} c'è ancora!`, action: "nessuna", memoryNotes: [], topic: "calma", learnedOwnerName: null };
      }
      return { reply: `Ciao ${dto.ownerName || "amico"}, sono ${dto.petName}!`, action: "nessuna", memoryNotes: [], topic: "saluto", learnedOwnerName: null };
    },
  };

  const backend = createLocalBackend({ projectRoot: w.proj, dbPath: w.dbPath, chatProvider: slowMock });
  try {
    // Crea due profili puliti con nome e specie differenti
    const pA = await backend.executeAction("profileCreate", { name: "Alba" }) as any;
    const pB = await backend.executeAction("profileCreate", { name: "Bino" }) as any;
    const idA: string = pA.newProfileId || pA.stateProfileId;
    const idB: string = pB.newProfileId || pB.stateProfileId;
    assert.ok(idA && idB && idA !== idB, "Due profili distinti devono esistere con id diversi");

    // Specie diverse per i due profili!
    await backend.executeAction("chooseCharacter", { character: "buddy" }, idA);
    await backend.executeAction("chooseCharacter", { character: "cookie" }, idB);

    // Sui nostri due profili usiamo il provider reale? No: il mock ha sessioni diverse — testiamo `clearOfflineSession` isolato
    // direttamente su una chat reale in `local-inference` tramite chatNina con mock che delega a runOffline? Più diretto:
    // verifichiamo `hasOfflineSession` dopo aver parlato con il backend REALE su un DB temporaneo dedicato sotto.
    const w2 = makeWorkspace("conc-offline");
    const backendOffline = createLocalBackend({ projectRoot: w2.proj, dbPath: w2.dbPath });
    try {
      const p1 = await backendOffline.executeAction("profileCreate", { name: "Prima" }) as any;
      const p2 = await backendOffline.executeAction("profileCreate", { name: "Seconda" }) as any;
      const id1: string = p1.newProfileId || p1.stateProfileId;
      const id2: string = p2.newProfileId || p2.stateProfileId;
      await backendOffline.executeAction("chatNina", { message: "Mi piacciono le stelle luminose", history: [] }, id1);
      await backendOffline.executeAction("chatNina", { message: "Mi piace correre nei prati", history: [] }, id2);
      assert.ok(hasOfflineSession(id1), "La chat offline su id1 deve aver creato una sessione RAM per id1");
      assert.ok(hasOfflineSession(id2), "La chat offline su id2 deve aver creato una sessione RAM per id2");

      // `clearMemory` sul profilo id1 pulisce SOLO la sessione di id1, MAI quella di id2!
      await backendOffline.executeAction("clearMemory", {}, id1);
      assert.equal(hasOfflineSession(id1), false, "clearMemory deve pulire la sessione del richiedente");
      assert.equal(hasOfflineSession(id2), true, "clearMemory del profilo A non deve resettare la sessione offline di B!");
    } finally {
      backendOffline.close();
      rmWorkspace(w2.base);
    }

    // Adesso il test T2 di concorrenza con `slowMock`:
    // Lanciamo `chatNina` (che nel mock dorme 500 ms) sul profilo A.
    const slowChatPromise = backend.executeAction("chatNina", { message: "Ehi __LENTA_500__ ascoltami", history: [] }, idA) as Promise<any>;
    await new Promise((r) => setTimeout(r, 30)); // siamo ormai certi che siamo nel mezzo dei 500 ms di attesa del provider!
    assert.equal(slowStillRunning, true, "La chat su A deve essere ancora in corso quando misuriamo la Pappa");

    // Durante quei 500 ms, `doAction("feed")` sul profilo B deve rispondere SUBITO (<50 ms) e non dopo 500 ms!
    const t0B = performance.now();
    const feedB = await backend.executeAction("doAction", { action: "feed" }, idB) as any;
    const dtB = performance.now() - t0B;
    assert.equal(feedB.state.character, "cookie");
    assert.ok(dtB < 50, `Pappa su B deve essere <50ms mentre chatNina su A aspetta 500ms! Misurato: ${dtB.toFixed(1)} ms`);

    // Ancora più forte: anche `doAction("feed")` sullo STESSO profilo A non resta in coda dietro all'LLM lento!
    const t0A = performance.now();
    const feedA = await backend.executeAction("doAction", { action: "feed" }, idA) as any;
    const dtA = performance.now() - t0A;
    assert.ok(dtA < 50, `Anche Pappa su A deve essere <50ms perché chatNina NON tiene il lock del profilo! Misurato: ${dtA.toFixed(1)} ms`);
    assert.ok(slowStillRunning, "Le due Pappe sono state servite mentre la chat da 500ms era ancora in volo");

    // Lost-update check: la risposta della chat lenta (che alla fine salva ricordi) deve applicarsi su riga FRESCA:
    // il pasto (`meals` / `satiety`) fatto durante l'attesa NON deve essere sovrascritto dal vecchio snapshot!
    const mealsBeforeChatEnds = (await getSt(backend, idA) as any).meals;
    const chatRes = await slowChatPromise;
    assert.ok(chatRes.reply.length > 5);
    const stAAfter = await getSt(backend, idA) as any;
    assert.equal(stAAfter.meals, mealsBeforeChatEnds, "Il salvataggio dopo la chat lenta non deve cancellare pasti fatti nel frattempo (no lost-update)!");
    assert.ok(slowCounter >= 1);

    // Una seconda chat lenta attraversa un clearMemory: alla fine non deve resuscitare i ricordi cancellati.
    const clearChatPromise = backend.executeAction("chatNina", { message: "Ehi __LENTA_500__ ancora", history: [] }, idA) as Promise<any>;
    await new Promise((r) => setTimeout(r, 30));
    const cleared = await backend.executeAction("clearMemory", {}, idA) as any;
    assert.equal(cleared.state.brain.chatCount, 0, "clearMemory azzera il contatore delle chat");
    await clearChatPromise;
    const afterClear = await getSt(backend, idA) as any;
    assert.equal(afterClear.brain.chatCount, 0, "la chat lenta non ricrea il contatore dopo clearMemory");
    assert.deepEqual(afterClear.brain.facts, [], "la chat lenta non ricrea i fatti cancellati");
  } finally {
    backend.close();
    rmWorkspace(w.base);
  }
  console.log("✓ Integrazione concorrenza OK: chat 500 ms non blocca Pappa (<50 ms su B e su A), no lost-update, sessioni offline isolate");

  // ---------------------------------------------------------------------------------------------
  // 2. CSRF e protezioni HTTP reali su `middleware` (server su 127.0.0.1 porta effimera, mai 4173/5173!)
  // ---------------------------------------------------------------------------------------------
  const w3 = makeWorkspace("httpsec");
  const backend3 = createLocalBackend({ projectRoot: w3.proj, dbPath: w3.dbPath });
  const { server: httpServer, port } = await listenServer((req, res) => {
    void backend3.middleware(req, res, () => {
      res.statusCode = 404;
      res.end("not found");
    });
  });
  try {
    // a) GET /api/health funziona
    const health = await httpCall(port, { path: "/api/health" });
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);

    // b) POST /actions con `Sec-Fetch-Site: cross-site` → 403
    const crossSite = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: { "Content-Type": "application/json", "x-nina-client": "1", "Sec-Fetch-Site": "cross-site" },
      body: JSON.stringify({ action: "getState", args: {} }),
    });
    assert.equal(crossSite.status, 403, "Richiesta cross-site deve essere rifiutata con 403");

    // c) Simulazione form HTML cross-site: `Content-Type: text/plain` con JSON valido di `profileResetAll` e SENZA `x-nina-client`!
    //    Deve dare 403 (o 415) e lo stato DB deve restare INVARIATO!
    const pidBefore = (await backend3.executeAction("profileList", {}) as any).activeId;
    await backend3.executeAction("profileConfirmName", { id: pidBefore, name: "NomeSalvo" });
    const beforeReset = await getSt(backend3, pidBefore);
    const evilForm = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: { "Content-Type": "text/plain", "Origin": "https://sito-malvagio.example", "Sec-Fetch-Site": "cross-site" },
      body: JSON.stringify({ action: "profileResetAll", args: {} }),
    });
    assert.ok(evilForm.status === 403 || evilForm.status === 415, `Form cross-site text/plain deve fallire 403/415, dato ${evilForm.status}`);

    // Anche solo SENZA `x-nina-client` (anche con Origin e Sec-Fetch-Site assenti, es. navigazione vecchia): 403 e DB invariato!
    const noHeader = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ action: "profileResetAll", args: {} }),
    });
    assert.ok(noHeader.status === 403 || noHeader.status === 415, `POST text/plain senza x-nina-client deve essere 403/415, dato ${noHeader.status}`);
    const afterEvil = await getSt(backend3, pidBefore) as any;
    assert.equal(afterEvil.ownerName, "NomeSalvo", "Lo stato DB non deve essere toccato da richieste CSRF rifiutate");
    assert.deepEqual((await getSt(backend3, pidBefore) as any).petNames, (beforeReset as any).petNames);

    // Anche sulle rotte `/api/ai-*` il CSRF è attivo!
    const csrfAi = await httpCall(port, {
      method: "POST", path: "/api/ai-settings",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "free" }),
    });
    assert.equal(csrfAi.status, 403, "POST /api/ai-settings senza x-nina-client deve essere bloccato (403)");
    assert.equal(backend3.aiManager.loadStored().provider, "offline", "Il motore deve restare offline se una richiesta CSRF prova a cambiarlo");

    // d) Richiesta legittima del nostro client (`Content-Type: application/json` + `x-nina-client: 1`) → 200!
    //    Anche con `Host` stile proxy `.e2b.app` (la guardia CSRF controlla Origin coerente o localhost, mai vietare `.e2b.app` legittimo)!
    const okReq = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: { "Content-Type": "application/json", "x-nina-client": "1", "Host": "localhost" },
      body: JSON.stringify({ action: "getState", args: {} }),
    });
    assert.equal(okReq.status, 200, "Richiesta legittima con x-nina-client deve tornare 200");

    const e2bReq = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: {
        "Content-Type": "application/json", "x-nina-client": "1",
        "Host": "4391-abc123def456.sandbox.example.e2b.app",
        "Origin": "https://4391-abc123def456.sandbox.example.e2b.app",
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify({ action: "getState", args: {} }),
    });
    assert.equal(e2bReq.status, 200, `Richiesta con Host proxy .e2b.app deve essere accettata (stato ${e2bReq.status}: ${e2bReq.text.slice(0, 120)})`);

    // Origin sconosciuta `https://evil.example` CON `Sec-Fetch-Site` non cross-site (spoofing): bloccata da guardia Origin!
    const badOrigin = await httpCall(port, {
      method: "POST", path: "/actions",
      headers: {
        "Content-Type": "application/json", "x-nina-client": "1",
        "Host": "localhost", "Origin": "https://evil.example.com", "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify({ action: "getState", args: {} }),
    });
    assert.equal(badOrigin.status, 403, "Origin esterna non consentita deve dare 403");
  } finally {
    await closeServer(httpServer);
    backend3.close();
  }

  // ---------------------------------------------------------------------------------------------
  // 3. SSRF: IPv6 ULA `fc`/`fd` bloccati per provider online, metadata/IPv6 link-local sempre vietati, Ollama loopback OK.
  // ---------------------------------------------------------------------------------------------
  for (const prov of ["free", "gemini", "groq"] as const) {
    assert.throws(() => assertSafeAiUrl("https://[fc00::1234]/v1", prov), /locale|privato|non consentito|riservata/i, `${prov} non deve consentire IPv6 ULA fc00::/7`);
    assert.throws(() => assertSafeAiUrl("https://[fd12:3456:789a::1]/v1", prov), /locale|privato|non consentito|riservata/i, `${prov} non deve consentire IPv6 ULA fd00::/8`);
    assert.throws(() => assertSafeAiUrl("https://[fd::1]/v1", prov), undefined, `${prov} deve bloccare anche l'host che inizia per fd:`);
    assert.throws(() => assertSafeAiUrl("https://[::ffff:192.168.1.50]/v1", prov), undefined, `${prov} deve bloccare IPv4-mapped privato`);
  }
  for (const prov of ["offline", "free", "gemini", "groq", "ollama", "custom"] as const) {
    assert.throws(() => assertSafeAiUrl("http://169.254.169.254/latest/meta-data/", prov), /169\.254|link-local|riservata/i, `${prov}: metadata 169.254 SEMPRE vietato`);
    assert.throws(() => assertSafeAiUrl("http://[fe80::1]/v1", prov), /link-local|riservata|non consentito/i, `${prov}: link-local IPv6 fe80 SEMPRE vietato`);
  }
  // Preset `ollama` su `http://127.0.0.1:11434/v1` NON viene rifiutato come IP vietato!
  assert.doesNotThrow(() => assertSafeAiUrl("http://127.0.0.1:11434/v1", "ollama"));
  assert.doesNotThrow(() => assertSafeAiUrl("http://localhost:11434/v1", "ollama"));
  assert.throws(() => assertSafeAiUrl("http://192.168.1.50:11434/v1", "gemini"), undefined, "Gemini non può puntare a HTTP su IP privato LAN");
  console.log("✓ Integrazione SSRF/IP OK: ULA fc/fd bloccati online, 169.254 e fe80 sempre bloccati, Ollama loopback consentito");

  // ---------------------------------------------------------------------------------------------
  // 4. `redirect: "error"` su server temporaneo che risponde `302` → redirect NON seguito e chat ripiega sull'offline!
  //    + rate limit 30/min su `/api/ai-test` → 429!
  // ---------------------------------------------------------------------------------------------
  const w4 = makeWorkspace("ssrf-redirect");
  let hitRedirectDestination = 0;
  let redirectSourceHits = 0;
  const target = await listenServer((_req, res) => {
    hitRedirectDestination += 1;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: "NON DOVREBBE ARRIVARE", action: "nessuna" }) } }] }));
  });
  const source = await listenServer((_req, res) => {
    redirectSourceHits += 1;
    res.writeHead(302, { Location: `http://127.0.0.1:${target.port}/v1/chat/completions` });
    res.end("redirect to loopback internal endpoint");
  });

  const backend4 = createLocalBackend({ projectRoot: w4.proj, dbPath: w4.dbPath });
  const { server: srv4, port: port4 } = await listenServer((req, res) => {
    void backend4.middleware(req, res, () => { res.statusCode = 404; res.end(); });
  });
  try {
    // Salva provider `custom` puntando al server loopback che fa 302 (`custom` è consentito su loopback di casa/test!)
    const saveCustom = await httpCall(port4, {
      method: "POST", path: "/api/ai-settings",
      headers: { "Content-Type": "application/json", "x-nina-client": "1" },
      body: JSON.stringify({
        provider: "custom",
        baseUrl: `http://127.0.0.1:${source.port}/v1`,
        model: "test-redirect-model",
        apiKey: "sk-fake-key-for-local-test",
      }),
    });
    assert.equal(saveCustom.status, 200, `Salvataggio custom fallito: ${saveCustom.text}`);
    assert.ok(saveCustom.json.ok !== false, `Salvataggio custom deve essere ok: ${saveCustom.text}`);

    const chat = await httpCall(port4, {
      method: "POST", path: "/actions",
      headers: { "Content-Type": "application/json", "x-nina-client": "1" },
      body: JSON.stringify({ action: "chatNina", args: { message: "Ciao, come stai oggi?", history: [] } }),
    });
    assert.equal(chat.status, 200, `La chat deve rispondere 200 anche se il provider fallisce: ${chat.text}`);
    assert.equal(typeof chat.json.reply, "string");
    assert.ok(chat.json.reply.length >= 2, "Il cervello offline integrato deve comunque parlare al bambino!");
    assert.equal(chat.json.reply.includes("NON DOVREBBE ARRIVARE"), false, "La risposta del redirect non deve essere stata ricevuta");
    assert.ok(redirectSourceHits >= 1, "La fetch al server sorgente deve essere avvenuta almeno una volta");
    assert.equal(hitRedirectDestination, 0, "Il redirect 302 NON deve essere stato seguito (`redirect: \"error\"`)!");

    // Rate-limit: 30 richieste consentite su `/api/ai-test` (usa provider offline che non fa chiamate di rete!), la 31esima → 429!
    // Nota: rate limiter è condiviso su `aiManager` per IP `127.0.0.1`; facciamo un'istanza NUOVA per non dipendere da contatori precedenti!
  } finally {
    await closeServer(srv4);
    backend4.close();
    await closeServer(source.server);
    await closeServer(target.server);
    rmWorkspace(w4.base);
  }

  const w5 = makeWorkspace("ratelimit");
  const backend5 = createLocalBackend({ projectRoot: w5.proj, dbPath: w5.dbPath });
  const { server: srv5, port: port5 } = await listenServer((req, res) => {
    void backend5.middleware(req, res, () => { res.statusCode = 404; res.end(); });
  });
  try {
    let okCount = 0;
    let rateLimitedAt = -1;
    for (let i = 1; i <= 34; i++) {
      const r = await httpCall(port5, {
        method: "POST", path: "/api/ai-test",
        headers: { "Content-Type": "application/json", "x-nina-client": "1" },
        body: JSON.stringify({ provider: "offline" }),
      });
      if (r.status === 200) okCount += 1;
      else if (r.status === 429) { rateLimitedAt = i; break; }
    }
    assert.equal(okCount, 30, "Le prime 30 prove al minuto devono passare");
    assert.equal(rateLimitedAt, 31, `La 31esima richiesta deve ricevere HTTP 429 (ricevuto indice ${rateLimitedAt})`);
  } finally {
    await closeServer(srv5);
    backend5.close();
    rmWorkspace(w5.base);
  }
  console.log("✓ Integrazione HTTP 3E OK: CSRF 403 (incluso form text/plain JSON), .e2b.app ok, redirect 302 non seguito con fallback offline, rate-limit 31° → 429");
}


runSuite().then(() => process.exit(0)).catch((err) => {
  console.error("Integrazione concurrency-security FALLITA:", err);
  process.exit(1);
});
