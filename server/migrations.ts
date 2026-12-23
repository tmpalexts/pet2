// Runner UNICO delle migrazioni locali (Lotti 3B e 3C):
// - Esegue i file `drizzle/*.sql` in ordine alfabetico (0001…0009, …) senza modificare mai 0001–0008.
// - Esegue dopo i file SQL una lista ordinata di step TypeScript UFFICIALI, ciascuno in transazione atomica
//   e registrato per nome nella STESSA tabella `_nina_local_migrations` (idempotente, come i file SQL).
// - Gli step TS svolgono le due operazioni che SQLite SQL statico non può fare con garanzie perfette:
//   1) `PRAGMA table_info` + `ALTER TABLE ... ADD COLUMN` solo se mancano davvero (`ts-0001-user-profiles-columns`);
//   2) backfill intelligente di `pet_profile_state` da `pet_state` (profilo attivo, con decimali e date vere)
//      e da `user_profiles.state_json` (altri profili, conservando tratti, nomi, personaggi Buddy/Cookie e date reali).
// - La vecchia tabella `pet_state` resta INTATTA sul disco (storico/backup automatico di rollback, mai droppata).

import fs from "node:fs";
import path from "node:path";
import type Database from "better-sqlite3";
import { freshPetProfileFields, normalizeLegacyPetFields, sanitizeFields } from "./src/domain/petDefaults";

interface TsMigrationStep {
  name: string;
  run(sqlite: Database.Database, now: Date): void;
}

function hasTable(sqlite: Database.Database, name: string): boolean {
  const r = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
  return Boolean(r);
}

function tableColumns(sqlite: Database.Database, table: string): string[] {
  if (!hasTable(sqlite, table)) return [];
  return (sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
}

export const TS_MIGRATION_STEPS: readonly TsMigrationStep[] = [
  {
    name: "ts-0001-user-profiles-columns",
    run(sqlite) {
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          state_json TEXT NOT NULL DEFAULT '{}',
          brain_json TEXT NOT NULL DEFAULT '{}',
          chat_json TEXT NOT NULL DEFAULT '[]',
          created_at INTEGER NOT NULL DEFAULT 0,
          updated_at INTEGER NOT NULL DEFAULT 0
        );
      `);
      sqlite.exec(`CREATE TABLE IF NOT EXISTS profile_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
      const cols = tableColumns(sqlite, "user_profiles");
      const addIfMissing = (col: string, ddl: string) => {
        if (!cols.includes(col)) sqlite.exec(`ALTER TABLE user_profiles ADD COLUMN ${ddl}`);
      };
      addIfMissing("name", "name TEXT NOT NULL DEFAULT ''");
      addIfMissing("state_json", "state_json TEXT NOT NULL DEFAULT '{}'");
      addIfMissing("brain_json", "brain_json TEXT NOT NULL DEFAULT '{}'");
      addIfMissing("chat_json", "chat_json TEXT NOT NULL DEFAULT '[]'");
      addIfMissing("created_at", "created_at INTEGER NOT NULL DEFAULT 0");
      addIfMissing("updated_at", "updated_at INTEGER NOT NULL DEFAULT 0");
    },
  },
  {
    name: "ts-0002-backfill-pet-profile-state",
    run(sqlite, now) {
      if (!hasTable(sqlite, "pet_profile_state")) return;
      if (!hasTable(sqlite, "user_profiles")) return;

      type URow = {
        id: string;
        name: string | null;
        state_json: string | null;
        brain_json: string | null;
        chat_json: string | null;
        created_at: number | null;
        updated_at: number | null;
      };

      let profiles = sqlite
        .prepare("SELECT id, name, state_json, brain_json, chat_json, created_at, updated_at FROM user_profiles ORDER BY created_at ASC, rowid ASC")
        .all() as URow[];

      const legacyPetRow = hasTable(sqlite, "pet_state")
        ? (sqlite.prepare("SELECT * FROM pet_state WHERE id = 1").get() as Record<string, unknown> | undefined)
        : undefined;

      // Upgrade diretto da una versione che aveva SOLO `pet_state` (ancora nessuna riga in `user_profiles`):
      // creiamo qui — solo in questo step di migrazione, una volta sola — il primo profilo che conserva
      // esattamente i dati reali di `pet_state` (tratti, nomi per specie, personaggio, ricordi). Dopo il `run`,
      // `ts-0002` è marcato come applicato e `profiles.ts` non guarderà mai più a `pet_state`.
      if (profiles.length === 0 && legacyPetRow && (legacyPetRow.id === 1 || legacyPetRow.id === "1")) {
        const nowMs = now.getTime();
        const legacyName = typeof legacyPetRow.owner_name === "string" ? legacyPetRow.owner_name.trim() : "";
        const firstId = "migrated-" + nowMs.toString(36);
        sqlite.prepare(
          "INSERT INTO user_profiles (id, name, state_json, brain_json, chat_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING"
        ).run(firstId, legacyName, JSON.stringify(legacyPetRow), String(legacyPetRow.brain_json || "{}"), "[]", nowMs, nowMs);
        sqlite.prepare("INSERT OR REPLACE INTO profile_kv (k, v) VALUES ('active_profile_id', ?)").run(firstId);
        profiles = sqlite
          .prepare("SELECT id, name, state_json, brain_json, chat_json, created_at, updated_at FROM user_profiles ORDER BY created_at ASC, rowid ASC")
          .all() as URow[];
      }

      let activeKvId = "";
      if (hasTable(sqlite, "profile_kv")) {
        const kv = sqlite.prepare("SELECT v FROM profile_kv WHERE k = 'active_profile_id'").get() as { v?: string } | undefined;
        if (kv?.v) activeKvId = kv.v;
      }

      // Un solo profilo può ereditare la riga condivisa storica `pet_state.id=1`:
      // quello indicato da `profile_kv.active_profile_id` (o, in mancanza, il profilo attivo più recente).
      let mainProfileId = "";
      if (activeKvId && profiles.some((p) => p.id === activeKvId)) {
        mainProfileId = activeKvId;
      } else if (profiles.length === 1) {
        mainProfileId = profiles[0]!.id;
      } else if (profiles.length > 1) {
        const sortedByActivity = [...profiles].sort((a, b) => (b.updated_at ?? 0) - (a.updated_at ?? 0));
        mainProfileId = sortedByActivity[0]!.id;
      }

      const existsStmt = sqlite.prepare("SELECT profile_id FROM pet_profile_state WHERE profile_id = ?");
      const insertStmt = sqlite.prepare(`
        INSERT INTO pet_profile_state (
          profile_id, satiety, happiness, energy, sleeping, meals, cuddles, plays, sleeps, owner_name,
          trait_giocosa, trait_coccolona, trait_curiosa, trait_pigra, trait_dispettosa, trait_arrabbiata,
          size_scale, character, bunny_name, cat_name, dog_name, brain_json, emotion_ring, lifts, taps, bond_json,
          created_at, updated_at
        ) VALUES (
          @profileId, @satiety, @happiness, @energy, @sleeping, @meals, @cuddles, @plays, @sleeps, @ownerName,
          @traitGiocosa, @traitCoccolona, @traitCuriosa, @traitPigra, @traitDispettosa, @traitArrabbiata,
          @sizeScale, @character, @bunnyName, @catName, @dogName, @brainJson, @emotionRing, @lifts, @taps, @bondJson,
          @createdAtMs, @updatedAtMs
        )
      `);

      const insertClean = (profileId: string, fields: ReturnType<typeof freshPetProfileFields>) => {
        const clean = sanitizeFields(fields, now);
        insertStmt.run({
          profileId,
          satiety: clean.satiety,
          happiness: clean.happiness,
          energy: clean.energy,
          sleeping: clean.sleeping ? 1 : 0,
          meals: clean.meals,
          cuddles: clean.cuddles,
          plays: clean.plays,
          sleeps: clean.sleeps,
          ownerName: clean.ownerName,
          traitGiocosa: clean.traitGiocosa,
          traitCoccolona: clean.traitCoccolona,
          traitCuriosa: clean.traitCuriosa,
          traitPigra: clean.traitPigra,
          traitDispettosa: clean.traitDispettosa,
          traitArrabbiata: clean.traitArrabbiata,
          sizeScale: clean.sizeScale,
          character: clean.character,
          bunnyName: clean.bunnyName,
          catName: clean.catName,
          dogName: clean.dogName,
          brainJson: clean.brainJson,
          emotionRing: clean.emotionRing ? 1 : 0,
          lifts: clean.lifts,
          taps: clean.taps,
          bondJson: typeof (clean as Record<string, unknown>).bondJson === "string" ? String((clean as Record<string, unknown>).bondJson) : "{}",
          createdAtMs: clean.createdAt.getTime(),
          updatedAtMs: clean.updatedAt.getTime(),
        });
      };

      for (const p of profiles) {
        if (existsStmt.get(p.id)) continue;
        let parsedState: Record<string, unknown> | null = null;
        try {
          const obj = JSON.parse(p.state_json || "{}");
          if (obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).length > 0) {
            parsedState = obj as Record<string, unknown>;
          }
        } catch { /* state_json rotto: usiamo default + brain_json della riga profilo */ }

        const profName = (p.name || "").trim();
        const brainForProfile = p.brain_json && p.brain_json.trim() ? p.brain_json : "{}";
        const stOwner = parsedState && typeof parsedState.ownerName === "string" ? parsedState.ownerName.trim() : "";

        if (p.id === mainProfileId && legacyPetRow) {
          // Per il profilo attivo storico usiamo i valori REALI più freschi (decimali non arrotondati e updated_at corretto)
          // di `pet_state`, A MENO che `pet_state` contenga evidentemente il nome/personaggio di un ALTRO profilo.
          const legacyOwner = typeof legacyPetRow.owner_name === "string" ? legacyPetRow.owner_name.trim() : "";
          const matchesProfile = !stOwner || !legacyOwner || stOwner.toLowerCase() === legacyOwner.toLowerCase() || legacyOwner.toLowerCase() === profName.toLowerCase();
          if (matchesProfile) {
            const fields = normalizeLegacyPetFields(legacyPetRow, now, {
              fallbackOwnerName: stOwner || profName || null,
              fallbackBrainJson: brainForProfile,
            });
            // ownerName del profilo vince sempre per quel profilo (mai quello di un altro):
            insertClean(p.id, {
              ...fields,
              ownerName: stOwner || profName || legacyOwner || null,
              brainJson: legacyPetRow.brain_json ? String(legacyPetRow.brain_json) : brainForProfile,
            });
            continue;
          }
        }

        // Per tutti gli altri profili (o se pet_state non gli appartiene): i campi dal loro snapshot `state_json`
        // e i ricordi dal loro `brain_json` di riga profilo — mai i ricordi del profilo attivo!
        const fields = normalizeLegacyPetFields(parsedState, now, {
          fallbackOwnerName: stOwner || profName || null,
          fallbackBrainJson: brainForProfile,
          fallbackCharacter: "nina",
        });
        const tsBase = p.updated_at && p.updated_at > 0 ? new Date(p.updated_at) : fields.updatedAt;
        insertClean(p.id, {
          ...fields,
          brainJson: brainForProfile,
          // Conserva il vero `updatedAt` dell'ultimo snapshot se più recente/assente, così `hoursAway` resta vero:
          updatedAt: parsedState?.updatedAt ? fields.updatedAt : tsBase,
          createdAt: parsedState?.createdAt ? fields.createdAt : (p.created_at && p.created_at > 0 ? new Date(p.created_at) : fields.createdAt),
        });
      }
    },
  },
  {
    name: "ts-0003-pet-mind-column",
    run(sqlite) {
      // v22: colonna dedicata della mente animale (bisogni interiori, irritazione, fiducia, abitudini).
      if (!hasTable(sqlite, "pet_profile_state")) return;
      const cols = tableColumns(sqlite, "pet_profile_state");
      if (!cols.includes("mind_json")) {
        sqlite.exec("ALTER TABLE pet_profile_state ADD COLUMN mind_json TEXT NOT NULL DEFAULT '{}'");
      }
    },
  },
];

export function runMigrations(
  sqlite: Database.Database,
  migrationsDir: string,
  opts?: { backupDir?: string },
): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _nina_local_migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `);
  const appliedStmt = sqlite.prepare("SELECT name FROM _nina_local_migrations WHERE name = ?");
  const recordStmt = sqlite.prepare("INSERT INTO _nina_local_migrations (name, applied_at) VALUES (?, ?)");

  // Backup consistente (VACUUM INTO, fuori da qualunque transazione) PRIMA di migrare un salvataggio
  // reale pre-v22 verso la nuova tabella per profilo. Mai per database nuovi di zecca o `:memory:`.
  const hasLegacyData = hasTable(sqlite, "pet_state") &&
    (sqlite.prepare("SELECT id FROM pet_state LIMIT 1").get() !== undefined);
  const willMigrateLegacy = !appliedStmt.get("0009_profile_pet_state.sql") || !appliedStmt.get("ts-0002-backfill-pet-profile-state");
  if (opts?.backupDir && hasLegacyData && willMigrateLegacy && sqlite.name && sqlite.name !== ":memory:") {
    try {
      fs.mkdirSync(opts.backupDir, { recursive: true });
      const dest = path.join(opts.backupDir, `nina-pre-v22-${Date.now()}.sqlite`);
      sqlite.prepare("VACUUM INTO ?").run(dest);
    } catch (err) {
      console.warn("[nina-migrations] backup pre-migrazione non riuscito, continuo in sicurezza transazionale:", (err as Error)?.message || err);
    }
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  // `pet_state` (legacy) è l'unica tabella che i vecchi file `0001`–`0007` creano/droppano/modificano.
  // Se esiste GIÀ sul disco (es. salvataggio v21 che usa già `user_profiles` ma ha un registro
  // `_nina_local_migrations` diverso/incompleto), NON eseguiamo mai quei DROP/ALTER inutili e pericolosi:
  // li segniamo come applicati; la tabella `pet_state` resta intatta com'è e `0008`/`0009`/`ts-*` sono
  // tutte idempotenti (`CREATE TABLE IF NOT EXISTS` + `PRAGMA table_info` prima di ogni `ADD COLUMN`).
  const legacyTableAlreadyThere = hasTable(sqlite, "pet_state");

  for (const file of files) {
    if (appliedStmt.get(file)) continue;
    const applyOne = sqlite.transaction(() => {
      if (legacyTableAlreadyThere && /^000[1-7]_/.test(file)) {
        recordStmt.run(file, Date.now());
        return;
      }
      const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      const statements = sqlText
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) sqlite.exec(stmt);
      recordStmt.run(file, Date.now());
    });
    applyOne();
  }

  for (const step of TS_MIGRATION_STEPS) {
    if (appliedStmt.get(step.name)) continue;
    const applyTs = sqlite.transaction(() => {
      step.run(sqlite, new Date());
      recordStmt.run(step.name, Date.now());
    });
    applyTs();
  }
}


/**
 * Backup consistente via API nativa `better-sqlite3` `.backup()` (WAL-safe: include anche le
 * transazioni presenti nel file `-wal` non ancora checkpointate nel file principale `.sqlite`).
 * Ritorna il percorso del file creato. Va sempre puntato a una cartella esterna (es. in `/tmp` nei test).
 */
export async function backupDatabaseWalSafe(sqlite: Database.Database, destPath: string): Promise<string> {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  await sqlite.backup(destPath);
  return destPath;
}
