// Multiprofilo senza swap e con fonte di verità UNICA (Lotto 3B e 3C):
// - Ogni profilo ha la SUA riga in `pet_profile_state` identificata da `profile_id` (PK): statistiche, nomi pet,
//   tratti, specie, dimensione, `brain_json` e Legame (`bond_json`) vivono lì e in nessun altro posto!
// - `user_profiles` contiene SOLO anagrafica (`id`, `name`), date e `chat_json` (cronologia chat di quel profilo).
//   Le colonne legacy `state_json` / `brain_json` restano fisicamente in tabella (migrazione `ts-0001`) ma NON vengono
//   più usate come fonte di verità né aggiornate a ogni azione: niente doppie scritture divergenti!
// - La vecchia `pet_state.id=1` non viene MAI scritta da `profiles.ts` né caricata/scaricata: resta solo il
//   backup storico intatto lasciato dalla migrazione `0009` + `ts-0002`.
// - NIENTE DDL o ALTER TABLE qui dentro (tutto fatto dal runner unico `server/migrations.ts` all'avvio).
// - NIENTE cambio del motore AI (`resetEngineToFree` eliminato ovunque!).

import crypto from "node:crypto";
import type Database from "better-sqlite3";
import { eq, sql } from "drizzle-orm";
import * as schema from "./src/schema";
import { freshPetProfileFields } from "./src/domain/petDefaults";
import { isRecoveryState } from "./recovery";

export interface ProfileSummary {
  id: string;
  name: string;
  character: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChatEntry {
  role: "user" | "nina";
  text: string;
  viaDuck?: boolean;
}

interface UserProfileRow {
  id: string;
  name: string;
  chat_json: string;
  created_at: number;
  updated_at: number;
}

// Tipo minimale per il `db` Drizzle passato da `local-backend.ts`.
type DrizzleDb = {
  select: (...args: any[]) => any;
  insert: (...args: any[]) => any;
  update: (...args: any[]) => any;
  delete: (...args: any[]) => any;
  transaction: <T>(fn: (tx: any) => T) => T;
};

export interface ProfilesStoreDeps {
  sqlite: Database.Database;
  db: DrizzleDb;
  freshPetStateFor: (profileId: string) => Promise<unknown>;
  clearOfflineSession?: (profileId: string) => void;
}

export function cleanPersonName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 30);
}

export function cleanChat(value: unknown): ChatEntry[] {
  if (!Array.isArray(value)) return [];
  const out: ChatEntry[] = [];
  for (const item of value.slice(-60)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { role?: unknown; text?: unknown; viaDuck?: unknown };
    if (rec.role !== "user" && rec.role !== "nina") continue;
    if (typeof rec.text !== "string") continue;
    const text = rec.text.trim().slice(0, 1500);
    if (!text) continue;
    out.push({ role: rec.role, text, ...(rec.viaDuck === true ? { viaDuck: true } : {}) });
  }
  return out;
}

function parseChat(json: string | undefined | null): ChatEntry[] {
  if (!json) return [];
  try {
    return cleanChat(JSON.parse(json));
  } catch {
    return [];
  }
}

export function createProfilesStore(deps: ProfilesStoreDeps) {
  const { sqlite, db } = deps;

  const allUserRows = (): UserProfileRow[] =>
    db.select({
      id: schema.userProfiles.id,
      name: schema.userProfiles.name,
      chat_json: schema.userProfiles.chatJson,
      created_at: schema.userProfiles.createdAt,
      updated_at: schema.userProfiles.updatedAt,
    }).from(schema.userProfiles).orderBy(sql`${schema.userProfiles.createdAt} ASC`, sql`rowid ASC`).all();

  const getUserRow = (id: string): UserProfileRow | undefined =>
    allUserRows().find((r) => r.id === id);

  const getKv = sqlite.prepare("SELECT v FROM profile_kv WHERE k = ?");
  const setKv = sqlite.prepare(
    "INSERT INTO profile_kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
  );

  function newId(): string {
    return `p_${crypto.randomBytes(8).toString("hex")}`;
  }

  function activeId(): string {
    const kv = getKv.get("active_profile_id") as { v: string } | undefined;
    const candidate = kv?.v || "";
    const rows = allUserRows();
    if (candidate && rows.some((r) => r.id === candidate)) return candidate;
    const first = rows[0];
    if (first) {
      setKv.run("active_profile_id", first.id);
      return first.id;
    }
    return "";
  }

  function insertPetProfileRow(profileId: string, fields: Omit<ReturnType<typeof freshPetProfileFields>, never>): void {
    db.insert(schema.petProfileState).values({
      profileId,
      ...fields,
    }).onConflictDoNothing().run();
  }

  function ensurePetProfileRow(profileId: string): void {
    const found = db.select({ profileId: schema.petProfileState.profileId })
      .from(schema.petProfileState)
      .where(eq(schema.petProfileState.profileId, profileId))
      .limit(1).all();
    if (found.length) return;
    const u = getUserRow(profileId);
    const name = u?.name?.trim() || null;
    insertPetProfileRow(profileId, freshPetProfileFields(new Date(), { ownerName: name }));
  }

  // Crea il profilo iniziale solo se non esiste ancora alcun profilo (`user_profiles` vuota).
  // NON legge e NON scrive mai la tabella storica `pet_state` né `state_json`: l'importazione
  // one-shot dalla vecchia `pet_state` avviene SOLO nello step versionato `ts-0002` di `server/migrations.ts`.
  function ensureInitialProfile(): void {
    const rows = allUserRows();
    if (rows.length > 0) {
      for (const r of rows) ensurePetProfileRow(r.id);
      activeId();
      return;
    }
    const now = new Date();
    const nowMs = now.getTime();
    const id = newId();
    const fresh = freshPetProfileFields(now, {});
    db.transaction((tx) => {
      tx.insert(schema.userProfiles).values({
        id,
        name: "",
        stateJson: "{}",
        brainJson: "{}",
        chatJson: "[]",
        createdAt: nowMs,
        updatedAt: nowMs,
      }).run();
      tx.insert(schema.petProfileState).values({
        profileId: id,
        ...fresh,
      }).run();
    });
    setKv.run("active_profile_id", id);
  }

  function summarize(): { profiles: ProfileSummary[]; activeId: string; needsName: boolean } {
    ensureInitialProfile();
    const act = activeId();
    const rows = allUserRows();
    const petStates = db.select({
      profileId: schema.petProfileState.profileId,
      character: schema.petProfileState.character,
      ownerName: schema.petProfileState.ownerName,
    }).from(schema.petProfileState).all() as { profileId: string; character: string; ownerName: string | null }[];
    const petById = new Map(petStates.map((p) => [p.profileId, p]));
    const list = rows.map((r) => {
      const p = petById.get(r.id);
      const name = (p?.ownerName && p.ownerName.trim()) || r.name.trim();
      const ch = p?.character === "buddy" || p?.character === "cookie" ? p.character : "nina";
      return { id: r.id, name, character: ch, createdAt: r.created_at, updatedAt: r.updated_at };
    });
    const actRow = list.find((x) => x.id === act);
    return {
      profiles: list,
      activeId: act,
      needsName: !actRow || actRow.name.trim().length === 0,
    };
  }

  function hasProfile(id: unknown): id is string {
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return false;
    return db.select({ id: schema.userProfiles.id }).from(schema.userProfiles).where(eq(schema.userProfiles.id, id)).limit(1).all().length > 0;
  }

  function loadChat(profileId: string): ChatEntry[] {
    if (!hasProfile(profileId)) return [];
    const r = db.select({ c: schema.userProfiles.chatJson })
      .from(schema.userProfiles)
      .where(eq(schema.userProfiles.id, profileId))
      .limit(1).all()[0];
    return parseChat(r?.c);
  }

  function saveChat(targetId: unknown, chatRaw: unknown) {
    const id = typeof targetId === "string" && hasProfile(targetId) ? targetId : activeId();
    if (id && hasProfile(id)) {
      db.update(schema.userProfiles)
        .set({ chatJson: JSON.stringify(cleanChat(chatRaw)), updatedAt: Date.now() })
        .where(eq(schema.userProfiles.id, id))
        .run();
    }
    return { ok: true, chat: id ? loadChat(id) : [] };
  }

  function setProfileName(targetId: unknown, nameRaw: unknown) {
    const name = cleanPersonName(nameRaw);
    if (!name) {
      throw Object.assign(new Error("Scrivi il tuo nome per continuare."), { statusCode: 400 });
    }
    const id = typeof targetId === "string" && hasProfile(targetId) ? targetId : activeId();
    if (!hasProfile(id)) {
      throw Object.assign(new Error("Profilo non trovato."), { statusCode: 400 });
    }
    ensurePetProfileRow(id);
    db.transaction((tx) => {
      tx.update(schema.userProfiles)
        .set({ name, updatedAt: Date.now() })
        .where(eq(schema.userProfiles.id, id))
        .run();
      tx.update(schema.petProfileState)
        .set({ ownerName: name, updatedAt: new Date() })
        .where(eq(schema.petProfileState.profileId, id))
        .run();
    });
    return summarize();
  }

  async function stateOfProfile(targetId: unknown): Promise<unknown> {
    ensureInitialProfile();
    const pid = hasProfile(targetId) ? targetId : activeId();
    if (!pid) return null;
    ensurePetProfileRow(pid);
    return await deps.freshPetStateFor(pid);
  }

  async function switchProfileIsolated(targetId: unknown) {
    ensureInitialProfile();
    if (!hasProfile(targetId)) {
      throw Object.assign(new Error("Profilo non trovato."), { statusCode: 400 });
    }
    const tid = String(targetId);
    const state = await stateOfProfile(tid);
    const sum = summarize();
    const meta = sum.profiles.find((p) => p.id === tid);
    return {
      profiles: sum.profiles,
      activeId: tid,
      needsName: !(meta && meta.name.trim()),
      chat: loadChat(tid),
      state,
      stateProfileId: tid,
    };
  }

  async function createProfileIsolated(nameRaw: unknown) {
    ensureInitialProfile();
    const name = cleanPersonName(nameRaw);
    if (!name) {
      throw Object.assign(new Error("Scrivi il nome della persona per il nuovo profilo."), { statusCode: 400 });
    }
    const now = new Date();
    const nowMs = now.getTime();
    const id = newId();
    const fields = freshPetProfileFields(now, {
      ownerName: name,
      character: "nina",
      bunnyName: "Cookie",
      catName: "Nina",
      dogName: "Buddy",
      emotionRing: false,
    });
    db.transaction((tx) => {
      tx.insert(schema.userProfiles).values({
        id,
        name,
        stateJson: "{}",
        brainJson: "{}",
        chatJson: "[]",
        createdAt: nowMs,
        updatedAt: nowMs,
      }).run();
      tx.insert(schema.petProfileState).values({ profileId: id, ...fields }).run();
    });
    const state = await stateOfProfile(id);
    const sum = summarize();
    return {
      profiles: sum.profiles,
      activeId: id,
      needsName: false,
      chat: [] as ChatEntry[],
      state,
      stateProfileId: id,
      newProfileId: id,
    };
  }

  async function renameProfileIsolated(targetId: unknown, nameRaw: unknown) {
    ensureInitialProfile();
    if (!hasProfile(targetId)) {
      throw Object.assign(new Error("Profilo non trovato."), { statusCode: 400 });
    }
    const tid = String(targetId);
    setProfileName(tid, nameRaw);
    const state = await stateOfProfile(tid);
    const sum = summarize();
    return { profiles: sum.profiles, activeId: tid, needsName: false, chat: loadChat(tid), state, stateProfileId: tid };
  }

  function deleteProfile(targetId: unknown) {
    ensureInitialProfile();
    if (typeof targetId !== "string" || !hasProfile(targetId)) {
      throw Object.assign(new Error("Profilo non trovato."), { statusCode: 400 });
    }
    const rows = allUserRows();
    if (rows.length <= 1) {
      throw Object.assign(new Error("Deve restare almeno un profilo: per azzerarlo usa «Ricomincia da capo»."), { statusCode: 400 });
    }
    const wasServerActive = activeId() === targetId;
    db.transaction((tx) => {
      tx.delete(schema.petProfileState).where(eq(schema.petProfileState.profileId, targetId)).run();
      tx.delete(schema.userProfiles).where(eq(schema.userProfiles.id, targetId)).run();
    });
    deps.clearOfflineSession?.(targetId);
    if (wasServerActive) {
      const next = allUserRows()[0];
      if (next) setKv.run("active_profile_id", next.id);
    }
    const sum = summarize();
    return { ...sum, chat: loadChat(sum.activeId) };
  }

  async function resetProfileIsolated(targetId: unknown) {
    ensureInitialProfile();
    const pid = hasProfile(targetId) ? targetId : activeId();
    const now = new Date();
    const current = await stateOfProfile(pid);
    if (isRecoveryState(current, now)) {
      const sum = summarize();
      const meta = sum.profiles.find((p) => p.id === pid);
      return {
        ...sum,
        activeId: pid,
        needsName: !meta || !meta.name.trim(),
        state: current,
        chat: loadChat(pid),
        stateProfileId: pid,
      };
    }
    const previousMind = (current as { mind?: import("../shared/animalMind").AnimalMind } | null)?.mind;
    const fields = freshPetProfileFields(now, {
      ownerName: null,
      character: "nina",
      bunnyName: "Cookie",
      catName: "Nina",
      dogName: "Buddy",
      emotionRing: false,
    }, previousMind);
    db.transaction((tx) => {
      const existing = tx.select({ profileId: schema.petProfileState.profileId })
        .from(schema.petProfileState)
        .where(eq(schema.petProfileState.profileId, pid))
        .limit(1).all();
      if (existing.length) {
        tx.update(schema.petProfileState).set(fields).where(eq(schema.petProfileState.profileId, pid)).run();
      } else {
        tx.insert(schema.petProfileState).values({ profileId: pid, ...fields }).run();
      }
      tx.update(schema.userProfiles)
        .set({ name: "", chatJson: "[]", updatedAt: now.getTime() })
        .where(eq(schema.userProfiles.id, pid))
        .run();
    });
    // Pulisce SOLO la sessione RAM di questo profilo; NON tocca il motore AI né i ricordi degli altri profili!
    deps.clearOfflineSession?.(pid);
    const st = await stateOfProfile(pid);
    const sum = summarize();
    return {
      ...sum,
      activeId: pid,
      needsName: true,
      state: st,
      chat: [] as ChatEntry[],
      stateProfileId: pid,
    };
  }

  // Funzione secondaria lasciata per compatibilità interna ma BONIFICATA: nessun `resetEngineToFree()`.
  async function resetCurrentProfileForFreshStart() {
    ensureInitialProfile();
    const act = activeId();
    return resetProfileIsolated(act);
  }

  // Compatibilità di firma: NON tocca più `active_profile_id` né `pet_state` (ogni scheda manda il suo `x-nina-profile-id`).
  async function runForProfile<T>(_targetProfileId: unknown, fn: () => Promise<T>): Promise<T> {
    return await fn();
  }

  return {
    ensureInitialProfile,
    summarize,
    activeId,
    hasProfile,
    loadChat,
    saveChat,
    setProfileName,
    stateOfProfile,
    switchProfileIsolated,
    createProfileIsolated,
    renameProfileIsolated,
    deleteProfile,
    resetProfileIsolated,
    resetCurrentProfileForFreshStart,
    runForProfile,
  };
}

export type ProfilesStore = ReturnType<typeof createProfilesStore>;
