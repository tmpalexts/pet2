// Demo online (GitHub Pages): lì non c'è un server, quindi le stesse azioni dell'app girano nel browser.
// Regole, premi, bisogni e chat integrata sono quelli veri (`server/src/actions.ts`, `server/offline-brain.ts`):
// cambia solo dove si salva, cioè nel `localStorage` di chi gioca. Entra nella build solo con `--mode demo`.
import { Actions, getPetStateSnapshot } from "../../../server/src/actions";
import { ProfileActions } from "../../../server/src/profileActions";
import type { Ctx } from "../../../server/src/domain/actionKit";
import { freshPetProfileFields, sanitizeFields, type PetRow } from "../../../server/src/domain/petDefaults";
import type { PetRepository } from "../../../server/src/domain/petRepositoryPort";
import { createBrowserAi } from "./browserAi";
import { clearOfflineSession, createLocalChatProvider } from "../../../server/local-inference-core";
import { cleanChat, cleanPersonName, type ChatEntry, type ProfilesStore } from "../../../server/profiles";
import { isRecoveryState } from "../../../server/recovery";

export const DEMO_STORAGE_KEY = "nina-demo-v1";

type KeyValue = Pick<Storage, "getItem" | "setItem">;
interface Person { id: string; name: string; chat: ChatEntry[]; createdAt: number; updatedAt: number }
interface Saved { active: string; people: Person[]; pets: Record<string, PetRow> }

const bad = (message: string) => Object.assign(new Error(message), { statusCode: 400 });
const newId = () => `p_${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")}`;

function revive(raw: string | null): Saved {
  const empty: Saved = { active: "", people: [], pets: {} };
  if (!raw) return empty;
  try {
    const d = JSON.parse(raw) as Partial<Saved>;
    if (!Array.isArray(d.people)) return empty;
    const people = d.people
      .filter((p) => p && typeof p.id === "string")
      .map((p) => ({ id: p.id, name: cleanPersonName(p.name), chat: cleanChat(p.chat), createdAt: Number(p.createdAt) || Date.now(), updatedAt: Number(p.updatedAt) || Date.now() }));
    const pets: Record<string, PetRow> = {};
    for (const p of people) {
      const r = d.pets?.[p.id];
      if (!r) continue;
      const day = (v: unknown) => { const t = new Date(v as string); return Number.isNaN(t.getTime()) ? new Date() : t; };
      const updatedAt = day(r.updatedAt);
      pets[p.id] = { ...sanitizeFields({ ...r, createdAt: day(r.createdAt), updatedAt }, updatedAt), profileId: p.id };
    }
    return { active: String(d.active ?? ""), people, pets };
  } catch {
    return empty;
  }
}

export function createBrowserBackend(storage: KeyValue | null, webOrigin = "https://tmpalexts.github.io") {
  /* se il browser blocca il salvataggio (navigazione privata, spazio finito) si gioca lo stesso, finché la pagina resta aperta */
  let memory: string | null = null;
  const read = (): Saved => {
    if (memory !== null) return revive(memory);
    try { return revive(storage?.getItem(DEMO_STORAGE_KEY) ?? null); } catch { return revive(null); }
  };
  const write = (d: Saved) => {
    const text = JSON.stringify(d);
    if (memory === null && storage) {
      try { storage.setItem(DEMO_STORAGE_KEY, text); return; } catch { /* da qui in poi solo in memoria */ }
    }
    memory = text;
  };
  /** Legge, modifica e risalva in un colpo solo: due schede aperte non si cancellano i dati a vicenda. */
  const change = <T>(fn: (d: Saved) => T): T => { const d = read(); const out = fn(d); write(d); return out; };

  const person = (d: Saved, id: unknown) => d.people.find((p) => p.id === id);
  const addPerson = (d: Saved, name: string, pet: Partial<PetRow> = {}) => {
    const now = new Date(), id = newId();
    d.people.push({ id, name, chat: [], createdAt: now.getTime(), updatedAt: now.getTime() });
    d.pets[id] = { ...freshPetProfileFields(now, { ownerName: name || null, ...pet }), profileId: id };
    return id;
  };

  function ensureInitialProfile(): void {
    const d = read();
    if (d.people.length && person(d, d.active) && d.people.every((p) => d.pets[p.id])) return;
    if (!d.people.length) addPerson(d, "");
    for (const p of d.people) d.pets[p.id] ??= { ...freshPetProfileFields(new Date(), { ownerName: p.name || null }), profileId: p.id };
    if (!person(d, d.active)) d.active = d.people[0]!.id;
    write(d);
  }

  const petRepository: PetRepository = {
    async load(profileId) {
      const found = read().pets[profileId];
      if (found) return found;
      return change((d) => (d.pets[profileId] = { ...freshPetProfileFields(new Date(), { ownerName: person(d, profileId)?.name || null }), profileId }));
    },
    async save(profileId, data) {
      change((d) => {
        d.pets[profileId] = { ...sanitizeFields(data, data.updatedAt || new Date()), profileId };
        const p = person(d, profileId), name = d.pets[profileId]!.ownerName ?? "";
        if (p && p.name !== name) { p.name = name; p.updatedAt = Date.now(); }
      });
    },
    loadForProfile: (id) => petRepository.load(id),
    saveForProfile: (id, data) => petRepository.save(id, data),
  };

  const ai = createBrowserAi(storage, webOrigin);
  const chatProvider = createLocalChatProvider({ aiManager: ai });

  function summarize() {
    ensureInitialProfile();
    const d = read();
    const profiles = d.people.map((p) => ({
      id: p.id, name: d.pets[p.id]?.ownerName?.trim() || p.name, character: d.pets[p.id]?.character ?? "nina", createdAt: p.createdAt, updatedAt: p.updatedAt,
    }));
    return { profiles, activeId: d.active, needsName: !profiles.find((p) => p.id === d.active)?.name.trim() };
  }
  const activeId = () => summarize().activeId;
  const hasProfile = (id: unknown): id is string => typeof id === "string" && Boolean(person(read(), id));
  const loadChat = (id: string) => person(read(), id)?.chat ?? [];
  const known = (id: unknown): string => { if (!hasProfile(id)) throw bad("Profilo non trovato."); return id; };
  const stateOfProfile = async (id: unknown) =>
    getPetStateSnapshot({ profileId: hasProfile(id) ? id : activeId(), petRepository, userActiveNow: false, invalidateQueries() { /* niente cache */ } } as Ctx);
  const bundle = async (id: string) => {
    const sum = summarize();
    return {
      profiles: sum.profiles, activeId: id, needsName: !sum.profiles.find((p) => p.id === id)?.name.trim(),
      chat: loadChat(id), state: await stateOfProfile(id), stateProfileId: id,
    };
  };

  const profilesStore: ProfilesStore = {
    ensureInitialProfile, summarize, activeId, hasProfile, loadChat, stateOfProfile,
    saveChat(target, chat) {
      const id = hasProfile(target) ? target : activeId();
      change((d) => { const p = person(d, id); if (p) { p.chat = cleanChat(chat); p.updatedAt = Date.now(); } });
      return { ok: true, chat: loadChat(id) };
    },
    setProfileName(target, raw) {
      const name = cleanPersonName(raw);
      if (!name) throw bad("Scrivi il tuo nome per continuare.");
      const id = hasProfile(target) ? target : activeId();
      change((d) => {
        const p = person(d, id)!;
        p.name = name; p.updatedAt = Date.now();
        d.pets[id] = { ...d.pets[id]!, ownerName: name, updatedAt: new Date() };
      });
      return summarize();
    },
    async switchProfileIsolated(target) { return bundle(known(target)); },
    async createProfileIsolated(raw) {
      const name = cleanPersonName(raw);
      if (!name) throw bad("Scrivi il nome della persona per il nuovo profilo.");
      ensureInitialProfile();
      const id = change((d) => addPerson(d, name));
      return { ...(await bundle(id)), newProfileId: id };
    },
    async renameProfileIsolated(target, raw) {
      const id = known(target);
      profilesStore.setProfileName(id, raw);
      return bundle(id);
    },
    deleteProfile(target) {
      const id = known(target);
      if (read().people.length <= 1) throw bad("Deve restare almeno un profilo: per azzerarlo usa «Ricomincia da capo».");
      change((d) => {
        d.people = d.people.filter((p) => p.id !== id);
        delete d.pets[id];
        if (d.active === id) d.active = d.people[0]!.id;
      });
      clearOfflineSession(id);
      const sum = summarize();
      return { ...sum, chat: loadChat(sum.activeId) };
    },
    async resetProfileIsolated(target) {
      const id = hasProfile(target) ? target : activeId();
      const current = await stateOfProfile(id);
      if (isRecoveryState(current, new Date())) return bundle(id);
      const previousMind = (current as { mind?: import("../../../shared/animalMind").AnimalMind } | null)?.mind;
      change((d) => {
        const p = person(d, id)!;
        p.name = ""; p.chat = []; p.updatedAt = Date.now();
        d.pets[id] = { ...freshPetProfileFields(new Date(), {}, previousMind), profileId: id };
      });
      clearOfflineSession(id);
      return bundle(id);
    },
    resetCurrentProfileForFreshStart: () => profilesStore.resetProfileIsolated(activeId()),
    runForProfile: (_id, fn) => fn(),
  };

  /* una mossa alla volta per profilo, come sul server; la chat non blocca le altre */
  const queues = new Map<string, Promise<unknown>>();
  const withProfileLock = <T>(id: string, fn: () => Promise<T>): Promise<T> => {
    const run = (queues.get(id) ?? Promise.resolve()).then(fn, fn);
    queues.set(id, run.then(() => undefined, () => undefined));
    return run;
  };
  const withProfileLocks = <T>(ids: readonly string[], fn: () => Promise<T>): Promise<T> => {
    const ordered = [...new Set(ids.filter(Boolean))].sort();
    const acquire = (index: number): Promise<T> => index >= ordered.length
      ? fn()
      : withProfileLock(ordered[index]!, () => acquire(index + 1));
    return acquire(0);
  };

  type AnyDef = { request: { parse(v: unknown): unknown }; response: { parse(v: unknown): unknown }; handler: (ctx: Ctx, args: never) => unknown };
  const actions = Actions as unknown as Record<string, AnyDef>;
  const profileActions = ProfileActions as unknown as Record<string, AnyDef>;

  async function executeAction(name: string, args: unknown, tabProfileId?: string): Promise<unknown> {
    const active = activeId();
    if (tabProfileId && !hasProfile(tabProfileId)) {
      throw Object.assign(new Error("Il profilo di questa scheda non esiste più."), { statusCode: 404 });
    }
    const reqProfileId = hasProfile(tabProfileId) ? tabProfileId : undefined;
    const profileId = reqProfileId ?? active;
    const ctx = { profileId, reqProfileId, petRepository, chatProvider, profilesStore, userActiveNow: true, withProfileLock, invalidateQueries() { /* niente cache */ } } as Ctx;
    const isProfile = Object.hasOwn(profileActions, name);
    if (!isProfile && !Object.hasOwn(actions, name)) throw Object.assign(new Error(`Azione sconosciuta: ${name}`), { statusCode: 404 });
    const def = (isProfile ? profileActions : actions)[name]!;
    const parsed = def.request.parse(args ?? {}) as never;
    const raw = (args && typeof args === "object" ? args : {}) as Record<string, unknown>;
    const targetId = typeof raw.id === "string" && hasProfile(raw.id) ? raw.id : "";
    const out = name === "chatNina"
      ? await def.handler(ctx, parsed)
      : isProfile
        ? await withProfileLocks([profileId, targetId], async () => def.handler(ctx, parsed))
        : await withProfileLock(profileId, async () => def.handler(ctx, parsed));
    if (name === "clearMemory") clearOfflineSession(profileId);
    return def.response.parse(out);
  }

  return { executeAction, ai };
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

/** Risponde alle chiamate che l'app farebbe al server; tutte le altre richieste passano come sempre. */
export function installBrowserBackend(): void {
  let storage: Storage | null = null;
  try { storage = window.localStorage; } catch { /* salvataggio bloccato dal browser */ }
  const backend = createBrowserBackend(storage, window.location.origin);
  const network = window.fetch.bind(window);

  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    if (url.origin !== window.location.origin) return network(input, init);
    if (url.pathname.startsWith("/api/ai-")) {
      const reply = await backend.ai.handleJson(init?.method ?? "GET", url.pathname, JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
      return json(reply.status, reply.body);
    }
    if (url.pathname !== "/actions") return network(input, init);
    try {
      const body = JSON.parse(String(init?.body ?? "{}")) as { action?: string; args?: unknown };
      const tab = new Headers(init?.headers).get("x-nina-profile-id") ?? undefined;
      return json(200, await backend.executeAction(String(body.action ?? ""), body.args, tab));
    } catch (err) {
      const e = err as { statusCode?: number; name?: string; message?: string };
      const status = e.statusCode ?? (e.name === "ZodError" ? 400 : 500);
      return json(status, { error: e.name === "ZodError" ? "Parametri non validi per l'azione richiesta." : e.message || "Qualcosa non ha funzionato." });
    }
  };
}
