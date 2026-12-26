/**
 * Integrazione SQLite (Lotti 3A, 3B, 3C, 4A): DB vuoto, fixture legacy con colonne mancanti e senza `lifts`,
 * backfill una tantum, `pet_state`/`state_json` mai più fonti di verità, isolamento di 2 profili in parallelo,
 * conservazione Legame in `clearMemory`/`resetPet`, isolamento di `profileResetAll`, `brain` JSON robusto,
 * characterization di `applyActionPure` e backup WAL-safe. Windows-safe (`os.tmpdir` + `path.join`).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { createLocalBackend, runMigrations } from "../../server/local-backend";
import { backupDatabaseWalSafe } from "../../server/migrations";
import { applyActionPure } from "../../server/src/domain/applyActionPure";
import { freshPetProfileFields } from "../../server/src/domain/petDefaults";
import { toStatePure } from "../../server/src/domain/petStateView";

const REPO_ROOT = process.env.NINA_TEST_REPO_ROOT || path.resolve(__dirname, "..", "..");
const REPO_DRIZZLE = path.join(REPO_ROOT, "drizzle");

function makeWorkspace(name: string) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), `nina-it-${name}-`));
  const proj = path.join(base, "proj");
  const drizzleDir = path.join(proj, "drizzle");
  const dataDir = path.join(proj, "db");
  fs.mkdirSync(drizzleDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  for (const f of fs.readdirSync(REPO_DRIZZLE)) {
    if (f.endsWith(".sql")) fs.copyFileSync(path.join(REPO_DRIZZLE, f), path.join(drizzleDir, f));
  }
  // Default offline obbligatorio nei test: scritto PRIMA dell'avvio nella cartella di `dbPath`.
  fs.writeFileSync(path.join(dataDir, "ai-settings.json"), JSON.stringify({
    provider: "offline", model: "", baseUrl: "", apiKey: "", updatedAt: Date.now(),
  }));
  return { base, proj, drizzleDir, dataDir, dbPath: path.join(dataDir, "nina.sqlite") };
}

function rmWorkspace(base: string) {
  try { fs.rmSync(base, { recursive: true, force: true, maxRetries: 6, retryDelay: 100 }); } catch { /* best effort */ }
}


async function getSt(backend: { executeAction: (a: string, args?: unknown, pid?: string) => Promise<unknown> }, pid?: string): Promise<any> {
  const call = backend.executeAction;
  const res = (await call.call(backend, "getState", {}, pid)) as { state?: unknown };
  return (res && typeof res === "object" && res.state !== undefined ? res.state : res) as any;
}

function colNames(db: Database.Database, table: string): string[] {
  return (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((r) => r.name);
}

async function runSuite() {
  // ---------------------------------------------------------------------------------------------
  // 1. DB vuoto: `runMigrations` crea tutto da `drizzle/*.sql` e registra le migrazioni, default offline.
  // ---------------------------------------------------------------------------------------------
  {
    const w = makeWorkspace("empty");
    try {
      const sqlite = new Database(w.dbPath);
      runMigrations(sqlite, w.drizzleDir);
      const tables = (sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((t) => t.name);
      for (const t of ["pet_state", "user_profiles", "profile_kv", "pet_profile_state", "_nina_local_migrations"]) {
        assert.ok(tables.includes(t), `Tabella mancante su DB vuoto: ${t}`);
      }
      assert.ok(colNames(sqlite, "pet_profile_state").includes("bond_json"));
      const applied = (sqlite.prepare("SELECT name FROM _nina_local_migrations").all() as { name: string }[]).map((r) => r.name);
      for (const m of ["0001_initial.sql", "0008_user_profiles.sql", "0009_profile_pet_state.sql", "ts-0001-user-profiles-columns", "ts-0002-backfill-pet-profile-state"]) {
        assert.ok(applied.includes(m), `Migrazione non registrata: ${m}`);
      }
      // Senza ai-settings.json il motore predefinito è l'AI gratuita online.
      fs.rmSync(path.join(w.dataDir, "ai-settings.json"), { force: true });
      sqlite.close();

      const backend = createLocalBackend({ projectRoot: w.proj, dbPath: w.dbPath });
      try {
        const st = (await getSt(backend, undefined)) as { satiety: number; happiness: number; energy: number; character: string };
        assert.equal(st.satiety, 58);
        assert.equal(st.happiness, 60);
        assert.equal(st.energy, 72);
        assert.equal(st.character, "nina");
        assert.equal(backend.aiManager.loadStored().provider, "free", "Nuova installazione: AI gratuita online di default");
        // Chi ha già scelto resta dov'è; un file rovinato non manda online chi era offline.
        const aiFile = path.join(w.dataDir, "ai-settings.json");
        fs.writeFileSync(aiFile, JSON.stringify({ provider: "offline" }));
        assert.equal(backend.aiManager.loadStored().provider, "offline", "Scelta offline già salvata: va rispettata");
        fs.writeFileSync(aiFile, "{ rovinato");
        const warnings: string[] = [];
        const originalWarn = console.warn;
        console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(" ")); };
        try {
          assert.equal(backend.aiManager.loadStored().provider, "offline", "File illeggibile: si resta offline, mai online a sorpresa");
        } finally {
          console.warn = originalWarn;
        }
        assert.equal(warnings.length, 1, "Il file corrotto deve generare un solo avviso di fallback");
        assert.match(warnings[0]!, /^\[nina-ai\] Impossibile leggere la scelta del motore AI, uso configurazione sicura predefinita:/);
        fs.writeFileSync(aiFile, JSON.stringify({ provider: "sconosciuto" }));
        assert.equal(backend.aiManager.loadStored().provider, "offline", "Motore sconosciuto: si resta offline");
      } finally {
        backend.close();
      }
    } finally {
      rmWorkspace(w.base);
    }
  }
  console.log("✓ Integrazione 1 OK: DB vuoto da drizzle/*.sql, bond_json presente, AI gratuita di default, scelta offline rispettata");

  // ---------------------------------------------------------------------------------------------
  // 2. Fixture legacy con `user_profiles` incompleta e `pet_state` SENZA `lifts`/`taps`/`cat_name` (solo 0001..0006):
  //    righe e nomi conservati, nessun crash su colonne mancanti, backfill una tantum, poi `pet_state`/`state_json` mai più letti/scritti!
  // ---------------------------------------------------------------------------------------------
  {
    const w = makeWorkspace("legacy");
    try {
      const sqlite = new Database(w.dbPath);
      // Schema storico realistico di `pet_state` che NON ha la colonna `lifts` (né `taps`/`cat_name`):
      sqlite.exec(`CREATE TABLE pet_state (
        id INTEGER PRIMARY KEY,
        satiety REAL NOT NULL DEFAULT 70,
        happiness REAL NOT NULL DEFAULT 75,
        energy REAL NOT NULL DEFAULT 80,
        sleeping INTEGER NOT NULL DEFAULT 0,
        meals INTEGER NOT NULL DEFAULT 0,
        cuddles INTEGER NOT NULL DEFAULT 0,
        plays INTEGER NOT NULL DEFAULT 0,
        sleeps INTEGER NOT NULL DEFAULT 0,
        owner_name TEXT,
        trait_giocosa REAL DEFAULT 50,
        trait_coccolona REAL DEFAULT 50,
        trait_curiosa REAL DEFAULT 50,
        trait_pigra REAL DEFAULT 50,
        trait_dispettosa REAL DEFAULT 50,
        trait_arrabbiata REAL DEFAULT 35,
        size_scale REAL DEFAULT 1,
        character TEXT DEFAULT 'nina',
        bunny_name TEXT DEFAULT 'Cookie',
        emotion_ring INTEGER DEFAULT 0,
        brain_json TEXT DEFAULT '{}',
        created_at INTEGER DEFAULT 0,
        updated_at INTEGER DEFAULT 0
      )`);
      const pc = colNames(sqlite, "pet_state");
      assert.ok(!pc.includes("lifts") && !pc.includes("taps") && !pc.includes("cat_name"), "La fixture legacy deve non avere lifts/taps/cat_name su pet_state");
      sqlite.prepare(`INSERT INTO pet_state (id, satiety, happiness, energy, sleeping, meals, cuddles, plays, sleeps, owner_name, character, created_at, updated_at) VALUES (1, 63.7, 82.4, 77.2, 0, 4, 2, 3, 1, 'Anna', 'buddy', ?, ?)`).run(Date.now(), Date.now());

      // `user_profiles` preesistente SENZA `state_json`, `brain_json`, `chat_json` e righe già presenti!
      sqlite.exec(`CREATE TABLE user_profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '')`);
      sqlite.exec(`INSERT INTO user_profiles (id, name) VALUES ('p-anna', 'Anna'), ('p-bruno', 'Bruno')`);
      sqlite.exec(`CREATE TABLE profile_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
      sqlite.exec(`INSERT INTO profile_kv (k, v) VALUES ('active_profile_id', 'p-anna')`);
      sqlite.close();

      const backend = createLocalBackend({ projectRoot: w.proj, dbPath: w.dbPath });
      const raw = new Database(w.dbPath);
      try {
        // Colonne mancanti aggiunte via PRAGMA/ALTER, righe e nomi preservati!
        const ucols = colNames(raw, "user_profiles");
        for (const c of ["state_json", "brain_json", "chat_json", "created_at", "updated_at"]) assert.ok(ucols.includes(c), `Colonna mancante ${c}`);
        const up = raw.prepare("SELECT id, name FROM user_profiles ORDER BY id").all() as { id: string; name: string }[];
        assert.deepEqual(up, [{ id: "p-anna", name: "Anna" }, { id: "p-bruno", name: "Bruno" }], "Righe e nomi iniziali preservati dopo migrazioni");

        // `pet_state` non ha guadagnato `lifts` (non viene toccata) e non è stata droppata!
        assert.deepEqual(colNames(raw, "pet_state"), pc, "`pet_state` legacy non va alterata/droppata");

        // Backfill ha creato `pet_profile_state` per entrambi i profili (`p-anna` eredita valori reali con decimali da pet_state!)
        const sAnna = await getSt(backend, "p-anna") as { satiety: number; character: string };
        const sBruno = await getSt(backend, "p-bruno") as { satiety: number; character: string };
        const dbSatAnna = (raw.prepare("SELECT satiety FROM pet_profile_state WHERE profile_id = 'p-anna'").get() as { satiety: number }).satiety;
        assert.ok(Math.abs(dbSatAnna - 63.7) < 0.2, `Decimale DB da pet_state atteso ~63.7, trovato ${dbSatAnna}`);
        assert.ok(Math.abs(sAnna.satiety - Math.round(dbSatAnna)) <= 1, `Stato DTO coerente col decimale DB (${sAnna.satiety} vs ${dbSatAnna})`);
        assert.equal(sAnna.character, "buddy", "Il profilo attivo storico conserva character buddy");
        assert.equal(sBruno.character, "nina");

        // Cambiamo ORA pet_state (99, cookie) e user_profiles.state_json di p-bruno (satiety 5): NON devono più influenzare nessuno!
        raw.exec(`UPDATE pet_state SET satiety = 99, character = 'cookie' WHERE id = 1`);
        raw.exec(`UPDATE user_profiles SET state_json = '{"satiety":5,"character":"cookie"}' WHERE id = 'p-bruno'`);
        runMigrations(raw, w.drizzleDir); // seconda esecuzione idempotente: nessun nuovo backfill

        const sAnna2 = await getSt(backend, "p-anna") as { satiety: number; character: string };
        const sBruno2 = await getSt(backend, "p-bruno") as { satiety: number };
        assert.ok(Math.abs(sAnna2.satiety - sAnna.satiety) <= 1 && sAnna2.character === "buddy", "pet_state non deve più influenzare lo stato dopo backfill");
        assert.ok(Math.abs(sBruno2.satiety - sBruno.satiety) < 0.2, "state_json non deve più influenzare lo stato dopo backfill");

        // Azione `doAction("feed")` su p-anna NON scrive né pet_state né state_json!
        const beforePs = raw.prepare("SELECT satiety, character FROM pet_state WHERE id = 1").get();
        const beforeSj = (raw.prepare("SELECT state_json FROM user_profiles WHERE id = 'p-bruno'").get() as { state_json: string }).state_json;
        await backend.executeAction("doAction", { action: "feed" }, "p-anna");
        assert.deepEqual(raw.prepare("SELECT satiety, character FROM pet_state WHERE id = 1").get(), beforePs, "pet_state non deve essere scritta dalle azioni");
        assert.equal((raw.prepare("SELECT state_json FROM user_profiles WHERE id = 'p-bruno'").get() as { state_json: string }).state_json, beforeSj, "state_json non deve essere usato come doppia fonte");

        // ---------------------------------------------------------------------------------------------
        // 3. Nella stessa istanza live: 2 profili isolati in parallelo, Legame conservato da clearMemory/resetPet,
        //    `profileResetAll` azzera SOLO target e non il motore AI, `brain` JSON robusto!
        // ---------------------------------------------------------------------------------------------
        // p-anna diventa Buddy (cookie → buddy), p-bruno Cookie con nome personalizzato!
        await backend.executeAction("chooseCharacter", { character: "buddy" }, "p-anna");
        await backend.executeAction("setPetName", { character: "buddy", name: "Birillo" }, "p-anna");
        await backend.executeAction("chooseCharacter", { character: "cookie" }, "p-bruno");
        await backend.executeAction("setPetName", { character: "cookie", name: "Ciccio" }, "p-bruno");

        const aActions = Array.from({ length: 15 }, (_, i) => backend.executeAction("doAction", { action: i % 2 === 0 ? "cuddle" : "tap" }, "p-anna"));
        const bActions = Array.from({ length: 12 }, (_, i) => backend.executeAction("doAction", { action: i % 3 === 0 ? "play" : "cuddle" }, "p-bruno"));
        await Promise.all([...aActions, ...bActions]);

        const stA = await getSt(backend, "p-anna") as any;
        const stB = await getSt(backend, "p-bruno") as any;
        assert.equal(stA.character, "buddy");
        assert.equal(stA.petNames.buddy, "Birillo");
        assert.equal(stB.character, "cookie");
        assert.equal(stB.petNames.cookie, "Ciccio");
        assert.ok(stA.cuddles > 0 && stB.plays >= 12 || stB.plays > 0);
        assert.equal(stB.bond.buddy.points, 0, "Il Legame di buddy di A non deve finire su B");

        // Aiutiamo A ad avere punti Legame via completeGame e a salvare un ricordo via brainJson/DB
        const cg = await backend.executeAction("completeGame", {}, "p-anna") as any;
        assert.equal(cg.state.bond.buddy.points, stA.bond.buddy.points + 8, "completeGame deve dare bonus Legame al personaggio attivo (buddy)");
        // Venti punti al giorno: finiti quelli, vincere fa salire il Cuore ma il Legame aspetta domani
        assert.ok(cg.state.bond.buddy.points === 20 && cg.state.bond.buddy.dayFull && !cg.state.bond.cookie.dayFull);
        const late = await backend.executeAction("gameReward", { game: "sfida", stars: 3 }, "p-anna") as any;
        assert.ok(late.gained === 0 && late.capReached && late.state.bond.buddy.points === 20 && /^Cuore \+/.test(late.change), `tetto del giorno: ${late.change}`);
        const bond = JSON.parse((raw.prepare("SELECT bond_json FROM pet_profile_state WHERE profile_id = 'p-anna'").get() as { bond_json: string }).bond_json);
        raw.prepare("UPDATE pet_profile_state SET bond_json = ? WHERE profile_id = 'p-anna'").run(JSON.stringify({ ...bond, oggi: { ...bond.oggi, giorno: "2020-01-01" }, lastByReason: {} }));
        // Premio dei giochi a punti: vale in base alle stelle, non si raddoppia col doppio invio, stelle inventate rifiutate
        const prize = await backend.executeAction("gameReward", { game: "sfida", stars: 3 }, "p-anna") as any;
        assert.equal(prize.gained, 12, "tre stelle: 12 di Legame");
        assert.equal(prize.state.bond.buddy.points, cg.state.bond.buddy.points + 12);
        const twice = await backend.executeAction("gameReward", { game: "sfida", stars: 3 }, "p-anna") as any;
        assert.equal(twice.gained, 0, "secondo invio immediato: nessun premio doppio");
        await assert.rejects(async () => backend.executeAction("gameReward", { game: "sfida", stars: 50 }, "p-anna"));
        const bondBefore = twice.state.bond.buddy.points;
        // Regali del Legame: servono davvero, con l'attesa contata dal server; quelli bloccati e quelli di un altro profilo non funzionano
        raw.prepare("UPDATE pet_profile_state SET happiness = 40, energy = 50, sleeping = 0 WHERE profile_id = ?").run("p-anna");
        const soft = await backend.executeAction("useGift", { gift: "cushion" }, "p-anna") as any;
        assert.ok(soft.applied && soft.state.happiness > 56 && soft.state.happiness < 60, `cuscino: Cuore da 40 a 58 circa (${soft.state.happiness})`);
        assert.equal(soft.state.bond.buddy.points, bondBefore, "usare un regalo non consuma il Legame");
        const again = await backend.executeAction("useGift", { gift: "cushion" }, "p-anna") as any;
        assert.ok(!again.applied && again.waitMs > 50_000 && again.state.happiness <= soft.state.happiness, "secondo uso immediato: nessun effetto e nessuna perdita");
        const locked = await backend.executeAction("useGift", { gift: "rest" }, "p-anna") as any;
        assert.ok(!locked.applied && Math.abs(locked.state.energy - again.state.energy) < 1, "angolino non ancora sbloccato: non dà energia");
        const other = await backend.executeAction("useGift", { gift: "cushion" }, "p-bruno") as any;
        assert.equal(other.applied, false, "il cuscino di A non si usa su B");
        await assert.rejects(async () => backend.executeAction("useGift", { gift: "toy" }, "p-anna"));
        raw.prepare("UPDATE pet_profile_state SET brain_json = ? WHERE profile_id = ?")
          .run(JSON.stringify({ visits: 5, facts: ["Clelia adora i pasticcini"], counts: { feed: 2 }, hourCounts: {} }), "p-anna");

        // `clearMemory` dimentica i fatti (brain.facts vuoto) ma NON il Legame!
        const cm = await backend.executeAction("clearMemory", {}, "p-anna") as any;
        assert.deepEqual(cm.state.brain.facts, []);
        assert.equal(cm.state.bond.buddy.points, bondBefore, "`clearMemory` non deve cancellare il Legame!");

        // `resetPet` conserva specie, nomi, tratti, Legame (e per v22 anche ricordi brainJson, verificato sul codice di resetPet)
        await backend.executeAction("setCharacter", { giocosa: 77, coccolona: 61, curiosa: 44, pigra: 30, dispettosa: 22, arrabbiata: 15, sizeScale: 1.15 }, "p-anna");
        const rp = await backend.executeAction("resetPet", {}, "p-anna") as any;
        assert.equal(rp.state.character, "buddy");
        assert.equal(rp.state.petNames.buddy, "Birillo");
        assert.equal(rp.state.traits.giocosa, 77);
        assert.equal(rp.state.sizeScale, 1.15);
        assert.equal(rp.state.bond.buddy.points, bondBefore);

        // `brain` JSON corrotto di tipi non produce NaN né crash: getState e doAction continuano a funzionare!
        raw.prepare("UPDATE pet_profile_state SET brain_json = ? WHERE profile_id = ?")
          .run(JSON.stringify({ visits: "tante", facts: "non-array", counts: { feed: "miao" }, hourCounts: "boh", favorite: 123, lastSeenAt: null }), "p-anna");
        const brSt = await backend.executeAction("doAction", { action: "cuddle" }, "p-anna") as any;
        assert.ok(Number.isFinite(brSt.state.brain.visits) && Array.isArray(brSt.state.brain.facts) && Number.isFinite(brSt.state.brain.chatCount));

        // `profileResetAll` sul target p-anna: `needsName: true`, specie `nina`, nomi default, Legame azzerato SOLO per p-anna!
        const aiBefore = fs.readFileSync(path.join(w.dataDir, "ai-settings.json"), "utf8");
        const psBeforeReset = raw.prepare("SELECT * FROM pet_state WHERE id = 1").get();
        const brunoBefore = await getSt(backend, "p-bruno") as any;

        const rr = await backend.executeAction("profileResetAll", {}, "p-anna") as any;
        assert.equal(rr.needsName, true);
        assert.equal(rr.state.character, "nina");
        assert.equal(rr.state.petNames.nina, "Nina");
        assert.equal(rr.state.petNames.buddy, "Buddy");
        assert.equal(rr.state.petNames.cookie, "Cookie");
        assert.equal(rr.state.bond.nina.points, 0);
        assert.equal(rr.state.bond.buddy.points, 0);
        assert.equal(rr.state.ownerName, null);

        const brunoAfter = await getSt(backend, "p-bruno") as any;
        assert.equal(brunoAfter.character, "cookie");
        assert.equal(brunoAfter.petNames.cookie, "Ciccio");
        assert.equal(brunoAfter.cuddles, brunoBefore.cuddles, "profileResetAll non deve toccare i contatori di B");
        assert.equal(fs.readFileSync(path.join(w.dataDir, "ai-settings.json"), "utf8"), aiBefore, "profileResetAll non deve cambiare il motore AI");
        assert.deepEqual(raw.prepare("SELECT * FROM pet_state WHERE id = 1").get(), psBeforeReset, "profileResetAll non tocca la legacy pet_state");
      } finally {
        try { raw.close(); } catch { /* ok */ }
        backend.close();
      }
    } finally {
      rmWorkspace(w.base);
    }
  }
  console.log("✓ Integrazione 2 OK: legacy colonne mancanti/senza lifts, backfill una tantum, isolamento profili, Legame e reset separati");

  // ---------------------------------------------------------------------------------------------
  // 4. Characterization `applyActionPure` (valori fissi catturati sul comportamento originale!) + `backupDatabaseWalSafe`.
  // ---------------------------------------------------------------------------------------------
  {
    const base: Parameters<typeof applyActionPure>[0] = {
      ...freshPetProfileFields(new Date("2026-05-01T10:00:00.000Z"), { ownerName: "Clelia", character: "cookie", catName: "Nina", dogName: "Buddy", bunnyName: "Carota" }),
      profileId: "p-test",
    };
    const now = new Date("2026-05-01T10:05:00.000Z");

    const feed = applyActionPure(base, "feed", now);
    assert.equal(feed.kind, "feed");
    const whole = (...v: number[]) => v.map((x) => Math.round(x));
    assert.deepEqual(whole(feed.next.satiety, feed.next.happiness, feed.next.energy, feed.next.meals), [76, 63, 75, 1]);
    assert.equal(feed.next.traitPigra, 50.6);
    assert.equal(feed.next.bunnyName, "Carota");
    assert.match(feed.message, /Clelia|verdura|pappa|gnam|carota|mangi/i);
    const stFeed = toStatePure(feed.next, now);
    assert.equal(stFeed.petNames.cookie, "Carota");
    assert.equal(stFeed.bond.cookie.points, 4);
    // Immutabilità della riga originale!
    assert.equal(base.meals, 0);
    assert.equal(base.satiety, 58);

    const cuddle = applyActionPure(base, "cuddle", now);
    assert.deepEqual(whole(cuddle.next.satiety, cuddle.next.happiness, cuddle.next.energy, cuddle.next.cuddles), [58, 68, 73, 1]);
    assert.equal(cuddle.message, "Testatina per te, Clelia.");
    assert.equal(cuddle.next.bondJson.includes("cookie"), true);

    const play = applyActionPure(base, "play", now);
    assert.deepEqual(whole(play.next.satiety, play.next.happiness, play.next.energy, play.next.plays), [50, 67, 65, 1]);

    const slp = applyActionPure(base, "sleep", now);
    assert.equal(slp.next.sleeping, true);
    assert.equal(slp.next.sleeps, 1);
    assert.equal(slp.kind, "sleep");

    assert.equal(applyActionPure(base, "wake", now).kind, "blocked");
    assert.equal(applyActionPure(base, "wake", now).message, "Sono già sveglio, Clelia! Naso che freme!");
    assert.equal(applyActionPure({ ...base, sleeping: true }, "feed", now).kind, "blocked");
    assert.equal(applyActionPure({ ...base, energy: 5 }, "play", now).kind, "blocked");
    assert.deepEqual(whole(applyActionPure(base, "tap", now).next.happiness, applyActionPure(base, "tap", now).next.taps), [61, 1]);

    // Backup SQLite WAL-safe (dati ancora nel file -wal non checkpointati!)
    const w = makeWorkspace("wal");
    const srcDb = new Database(w.dbPath);
    srcDb.pragma("journal_mode = WAL");
    try {
      srcDb.exec("CREATE TABLE ricordi (id INTEGER PRIMARY KEY, testo TEXT NOT NULL)");
      for (let i = 1; i <= 40; i++) srcDb.prepare("INSERT INTO ricordi (id, testo) VALUES (?, ?)").run(i, `ricordo-${i}`);
      const destPath = path.join(w.base, "backups", "copia-wal.sqlite");
      const outPath = await backupDatabaseWalSafe(srcDb, destPath);
      assert.equal(outPath, destPath);
      const bkp = new Database(outPath, { readonly: true });
      try {
        const cnt = (bkp.prepare("SELECT COUNT(*) AS c FROM ricordi").get() as { c: number }).c;
        assert.equal(cnt, 40, "Il backup WAL-safe deve contenere anche le righe non ancora checkpointate!");
      } finally { bkp.close(); }
    } finally {
      srcDb.close();
      rmWorkspace(w.base);
    }
  }
  console.log("✓ Integrazione 3 OK: characterization applyActionPure e backup WAL-safe");
}

runSuite().then(() => process.exit(0)).catch((err) => {
  console.error("Integrazione db-profiles FALLITA:", err);
  process.exit(1);
});
