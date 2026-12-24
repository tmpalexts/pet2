// Ponte di esecuzione locale per il backend del Tamagotchi di Nina (Lotti 2D, 3B–3F, 4A):
// - Persistenza per profilo su `pet_profile_state` tramite `PetRepository` (niente più righe `pet_state` condivise, nessuno swap!).
// - Runner unico delle migrazioni (`server/migrations.ts`: SQL 0001…0009 + step TS transazionali in `_nina_local_migrations`).
// - Lock brevi per `profileId` SOLO attorno alle operazioni DB veloci; `chatNina` attende l'LLM FUORI dal lock,
//   così Pappa/Coccole di un profilo non aspettano MAI una chat lenta (né sul proprio profilo né su un altro).
// - Azioni profilo definite in `server/src/profileActions.ts` con validazione Zod di `request` e `response`.
// - Protezione CSRF (header custom `x-nina-client: 1` + controllo `Sec-Fetch-Site`/`Origin`) applicata PRIMA di `aiManager.handleHttp`.
// - Cervello chat tramite `ChatProvider` (`ChatRequestDto` tipizzato) e sessioni offline in RAM separate per `profileId`.

import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import type { Ctx } from "./src/domain/actionKit";
import { Actions, getPetStateSnapshot } from "./src/actions";
import { ProfileActions } from "./src/profileActions";
import * as schema from "./src/schema";
import { createLocalInference, clearOfflineSession } from "./local-inference";
import { createLocalChatProvider } from "./local-inference";
import { createAiManager } from "./ai-settings";
import { createProfilesStore } from "./profiles";
import { runMigrations } from "./migrations";
import { createPetRepository } from "./pet-repository";

export { runMigrations } from "./migrations";
export { clearOfflineSession } from "./local-inference";

export interface LocalBackendOptions {
  projectRoot: string;
  dbPath?: string;
  /** Opzionale: provider chat iniettabile (usato nei test di concorrenza per simulare una chat lenta); default = provider locale offline/online. */
  chatProvider?: ChatProviderLike;
}

interface ChatProviderLike {
  complete(input: import("./src/domain/chatTypes").ChatRequestDto): Promise<import("./src/domain/chatTypes").ChatReplyDto>;
}

interface ActionDefLike {
  request: { parse(value: unknown): any };
  response: { parse(value: unknown): any };
  handler: (ctx: any, args: any) => unknown | Promise<unknown>;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Content-Length", Buffer.byteLength(payload));
  res.end(payload);
}

async function readJsonBody(req: IncomingMessage, limitBytes = 1_500_000): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > limitBytes) {
      throw Object.assign(new Error("Corpo della richiesta troppo grande"), { statusCode: 413 });
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return {};
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("JSON non valido"), { statusCode: 400 });
  }
}

const actionsMap = Actions as unknown as Record<string, ActionDefLike>;
const profileActionsMap = ProfileActions as unknown as Record<string, ActionDefLike>;
const PROFILE_ACTION_NAMES = new Set(Object.keys(ProfileActions));

/**
 * Guardia anti-CSRF per le mutazioni su `/actions` e `/api/ai-*`.
 * Richiede l'header personalizzato `x-nina-client: 1` (che una `<form>` HTML cross-site non può mai inviare,
 * neppure con `Content-Type: text/plain` contenente JSON valido!), rifiuta `Sec-Fetch-Site: cross-site`
 * e controlla l'header `Origin` se presente. Non invia MAI header `Access-Control-Allow-Origin` permissivi.
 */
export function checkCsrfForMutations(req: IncomingMessage, pathname: string): { ok: true } | { ok: false; status: number; message: string } {
  const method = (req.method || "GET").toUpperCase();
  const isMutating = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  if (!isMutating) return { ok: true };

  const isTarget = pathname === "/actions" || pathname.endsWith("/actions") || pathname.startsWith("/api/ai-");
  if (!isTarget) return { ok: true };

  const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (secFetchSite === "cross-site") {
    return { ok: false, status: 403, message: "Richiesta cross-site non consentita." };
  }

  if (req.headers["x-nina-client"] !== "1") {
    return { ok: false, status: 403, message: "Operazione non autorizzata: header client mancante." };
  }

  const originRaw = req.headers["origin"];
  if (typeof originRaw === "string" && originRaw.trim()) {
    try {
      const ou = new URL(originRaw);
      const reqHost = String(req.headers.host || "").toLowerCase();
      const sameHost = Boolean(reqHost) && ou.host.toLowerCase() === reqHost;
      const localOrigin = ou.hostname === "localhost" || ou.hostname === "127.0.0.1" || ou.hostname.endsWith(".localhost");
      const arenaOrigin = ou.hostname.endsWith(".e2b.app");
      if (!sameHost && !localOrigin && !arenaOrigin) {
        return { ok: false, status: 403, message: "Origine della richiesta non consentita." };
      }
    } catch {
      return { ok: false, status: 403, message: "Origin non valido." };
    }
  }
  return { ok: true };
}

export function createLocalBackend(options: LocalBackendOptions) {
  const dataDir = path.join(options.projectRoot, "local-data");
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = options.dbPath || process.env.NINA_DB_PATH || path.join(dataDir, "nina.sqlite");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  const candidatesMigrationsDir = [
    path.join(options.projectRoot, "drizzle"),
    path.resolve(__dirname, "..", "drizzle"),
    path.resolve(__dirname, "drizzle"),
    path.resolve(process.cwd(), "drizzle"),
  ];
  const migrationsDir = candidatesMigrationsDir.find(
    (d) => fs.existsSync(d) && fs.readdirSync(d).some((f) => f.endsWith(".sql")),
  ) || candidatesMigrationsDir[0];
  runMigrations(sqlite, migrationsDir, { backupDir: path.join(path.dirname(dbPath), "backups") });

  const db = drizzle(sqlite, { schema });
  const petRepository = createPetRepository(db as unknown as Parameters<typeof createPetRepository>[0]);

  const aiManager = createAiManager({
    storageDir: path.dirname(dbPath),
    log: (msg) => console.warn("[nina-ai]", msg),
  });

  // ChatProvider (per `chatNina` via ChatRequestDto) + fallback legacy `inference.complete` per compatibilità.
  const chatProvider: ChatProviderLike = options.chatProvider ?? createLocalChatProvider({ aiManager, storageDir: path.dirname(dbPath) });
  const legacyInference = createLocalInference({ aiManager });

  // Sessioni RAM e archivio profili puliscono SOLO il profilo interessato, mai tutti!
  const profilesStore = createProfilesStore({
    sqlite,
    db: db as unknown as Parameters<typeof createProfilesStore>[0]["db"],
    freshPetStateFor: async (profileId: string) => {
      const miniCtx = {
        profileId,
        petRepository,
        db: () => db,
        invalidateQueries() { /* no-op */ },
        userActiveNow: false,
      } as unknown as Ctx;
      return await getPetStateSnapshot(miniCtx);
    },
    clearOfflineSession,
  });
  profilesStore.ensureInitialProfile();

  // Lock per profilo (`Map<profileId, Promise>`): avvolge SOLO azioni DB di pochi millisecondi, MAI l'attesa LLM!
  const profileLocks = new Map<string, Promise<unknown>>();
  function withProfileLock<T>(profileId: string, fn: () => Promise<T>): Promise<T> {
    const prev = profileLocks.get(profileId) || Promise.resolve();
    const run = prev.then(() => fn(), () => fn());
    const marker = run.then(() => undefined, () => undefined);
    profileLocks.set(profileId, marker);
    marker.then(() => {
      if (profileLocks.get(profileId) === marker) profileLocks.delete(profileId);
    });
    return run;
  }

  /** Acquisisce più code nello stesso ordine, così due operazioni che toccano profili diversi
      non possono deadlock. Le chat restano fuori: qui si serializzano solo le azioni brevi. */
  function withProfileLocks<T>(profileIds: readonly string[], fn: () => Promise<T>): Promise<T> {
    const ids = [...new Set(profileIds.filter(Boolean))].sort();
    const acquire = (index: number): Promise<T> => index >= ids.length
      ? fn()
      : withProfileLock(ids[index]!, () => acquire(index + 1));
    return acquire(0);
  }

  function makeRequestCtx(profileId: string, reqProfileId?: string): Ctx {
    const perRequestCtx: Ctx = {
      profileId,
      reqProfileId,
      petRepository,
      chatProvider,
      profilesStore,
      db: () => db,
      userActiveNow: true,
      invalidateQueries() {
        // Il client aggiorna TanStack Query con lo stato restituito dalla chiamata.
      },
      withProfileLock,
      inference: {
        complete: (prompt: string, options?: Record<string, unknown>) =>
          legacyInference(prompt, { ...(options || {}), profileId }),
      },
    };
    return perRequestCtx;
  }

  async function executeAction(actionName: string, rawArgs: unknown, reqProfileId?: string): Promise<unknown> {
    profilesStore.ensureInitialProfile();
    const reqPidValid = typeof reqProfileId === "string" && profilesStore.hasProfile(reqProfileId) ? reqProfileId : undefined;
    if (reqProfileId && !reqPidValid) {
      throw Object.assign(new Error("Il profilo di questa scheda non esiste più: riprova dal pannello profili."), { statusCode: 404 });
    }
    const fallbackActive = profilesStore.summarize().activeId;
    const useId = reqPidValid || fallbackActive || profilesStore.summarize().activeId;
    const reqCtx = makeRequestCtx(useId, reqPidValid);

    if (PROFILE_ACTION_NAMES.has(actionName)) {
      const pDef = profileActionsMap[actionName];
      if (!pDef) {
        throw Object.assign(new Error(`Azione profilo sconosciuta: ${actionName}`), { statusCode: 404 });
      }
      const parsedArgs = pDef.request.parse(rawArgs ?? {});
      const raw = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<string, unknown>;
      const targetId = typeof raw.id === "string" && profilesStore.hasProfile(raw.id) ? raw.id : "";
      /* profileResetAll privilegia l'header; includere entrambi gli ID copre anche delete/switch
         e impedisce a due chiamate di toccare la stessa riga in ordine diverso. */
      const rawOut = await withProfileLocks([useId, targetId], async () => pDef.handler(reqCtx, parsedArgs));
      return pDef.response.parse(rawOut);
    }

    const entry = actionsMap[actionName];
    if (!entry || typeof entry.handler !== "function") {
      throw Object.assign(new Error(`Azione sconosciuta: ${actionName}`), { statusCode: 404 });
    }

    const parsedArgs = entry.request.parse(rawArgs ?? {});
    // `chatNina` NON viene avvolta in un lock che la blocca mentre aspetta il modello!
    const rawResult = actionName === "chatNina"
      ? await entry.handler(reqCtx, parsedArgs)
      : await withProfileLock(useId, async () => entry.handler(reqCtx, parsedArgs));

    if (actionName === "clearMemory") {
      clearOfflineSession(useId);
    }
    return entry.response.parse(rawResult);
  }

  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url || "/";
    const pathname = rawUrl.split("?")[0] || "/";

    // 1) Sicurezza PRIMA di qualsiasi gestore (`aiManager.handleHttp` incluso!).
    const csrf = checkCsrfForMutations(req, pathname);
    if (!csrf.ok) {
      sendJson(res, csrf.status, { error: csrf.message });
      return;
    }

    try {
      const handledAi = await aiManager.handleHttp(req, res, pathname);
      if (handledAi) return;
    } catch (err) {
      console.error("[nina-ai] errore nelle rotte /api/ai-*:", (err as Error)?.message || err);
      if (!res.writableEnded) sendJson(res, 500, { ok: false, message: "Errore gestendo le impostazioni AI locali." });
      return;
    }

    const isActionRoute = req.method === "POST" && (pathname === "/actions" || pathname.endsWith("/actions"));
    const isHealthRoute = req.method === "GET" && pathname === "/api/health";

    if (!isActionRoute && !isHealthRoute) {
      next();
      return;
    }

    if (isHealthRoute) {
      sendJson(res, 200, { ok: true, runtime: "local-sqlite-drizzle", profiles: true });
      return;
    }

    const started = Date.now();
    let label = "?";
    try {
      const payload = (await readJsonBody(req)) as { action?: unknown; args?: unknown } | null;
      const actionName = typeof payload?.action === "string" ? payload.action : "";
      label = actionName || "?";
      if (!actionName) {
        sendJson(res, 400, { error: "Campo 'action' mancante nella richiesta." });
        return;
      }
      const rawPid = req.headers["x-nina-profile-id"];
      const reqProfileId = typeof rawPid === "string" ? rawPid : undefined;
      const result = await executeAction(actionName, payload?.args, reqProfileId);
      const ms = Date.now() - started;
      console.log(`[nina] ${label} OK (${ms} ms)`);
      sendJson(res, 200, result);
    } catch (err) {
      const anyErr = err as { statusCode?: number; name?: string; issues?: unknown[]; message?: string };
      const status = anyErr?.statusCode || (anyErr?.name === "ZodError" ? 400 : 500);
      const message =
        status === 400
          ? anyErr?.name === "ZodError"
            ? "Parametri non validi per l'azione richiesta."
            : anyErr?.message || "Richiesta non valida."
          : anyErr?.message || "Errore interno durante l'esecuzione dell'azione.";
      console.error(`[nina] ${label} ERRORE (${status}):`, anyErr?.name === "ZodError" ? anyErr.issues : err);
      if (!res.writableEnded) sendJson(res, status, { error: message });
    }
  };

  return {
    middleware,
    executeAction,
    profilesStore,
    petRepository,
    aiManager,
    withProfileLock,
    close() {
      try { sqlite.close(); } catch { /* già chiusa */ }
    },
  };
}
