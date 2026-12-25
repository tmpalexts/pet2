import { DEFAULT_GAME_DIFFICULTY, difficultyWindow, parseGameDifficulty } from "../shared/gameDifficulty";
import { createMemoryAlbum, MAX_MEMORY_ENTRIES, memoriesFor, parseMemoryAlbum, recordMemory } from "../shared/memoryAlbum";
import { advanceDailyGoals, completedGoalCount, ensureDailyGoals, goalDefinitions, parseDailyGoals } from "../shared/dailyGoals";
import { discoverFood, discoverGame, parsePreferences, preferenceSummary } from "../shared/personalPreferences";
import { isCollectionItem, toggleCollectionSelection, unlockedCollectionItems } from "../shared/collection";
import { autonomyWeight, environmentPhase } from "../shared/autonomy";
import { createWorld, mergeWorldForSync, parseWorld, withDifficulty } from "../shared/homeWorld";
import { startSession } from "../client/src/features/play/playSession";
import { createBrowserBackend } from "../client/src/demo/browserBackend";
import type { AnimalMind } from "../shared/animalMind";

const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};
const NOW = 1_800_000_000_000;

/* Difficoltà: il vecchio stato resta Normale e i livelli cambiano solo i parametri. */
check(DEFAULT_GAME_DIFFICULTY === "normale", "default difficoltà");
check(parseGameDifficulty("facile") === "tranquillo", "alias difficoltà");
check(parseGameDifficulty("sconosciuto") === "normale", "valore difficoltà non valido");
check(difficultyWindow("normale", 5) === 5, "normale conserva i tempi");
check(difficultyWindow("tranquillo", 5) > 5, "tranquillo allarga le finestre");
check(difficultyWindow("svelto", 5) < 5, "svelto riduce le finestre");
const normalSession = startSession("pallina", 390, 100);
const easySession = startSession("pallina", 390, 100, false, "tranquillo");
check(normalSession.difficulty === "normale" && normalSession.timer === 5, "sessione normale invariata");
check(easySession.timer > normalSession.timer, "difficoltà arriva alla sessione");
check(startSession("pallina", 390, 100).difficulty === "normale", "sessione legacy compatibile");

/* Album: eventi reali, deduplica per personaggio e tetto di salvataggio. */
let album = createMemoryAlbum();
album = recordMemory(album, { pet: "nina", kind: "feed", at: NOW, title: "Prima pappa", key: "feed-nina" });
album = recordMemory(album, { pet: "nina", kind: "feed", at: NOW + 1, title: "Duplica", key: "feed-nina" });
check(album.entries.length === 1 && album.entries[0]?.title === "Prima pappa", "album deduplica la stessa chiave");
album = recordMemory(album, { pet: "buddy", kind: "feed", at: NOW + 2, title: "Pappa Buddy", key: "feed-nina" });
check(album.entries.length === 2 && memoriesFor(album, "buddy").length === 1, "chiavi diverse per personaggio");
const beforeOrdinaryMemories = album.entries.length;
album = recordMemory(album, { pet: "nina", kind: "feed", at: NOW + 10, title: "Pappa reale" });
album = recordMemory(album, { pet: "nina", kind: "feed", at: NOW + 11, title: "Altra pappa reale" });
check(album.entries.length === beforeOrdinaryMemories + 2, "momenti reali senza chiave restano distinti");
const longKey = "chiave-".repeat(30);
album = recordMemory(album, { pet: "nina", kind: "repair", at: NOW + 12, title: "Casa", key: longKey });
const afterLongKey = album.entries.length;
album = recordMemory(album, { pet: "nina", kind: "repair", at: NOW + 13, title: "Duplica", key: longKey });
check(album.entries.length === afterLongKey, "chiave lunga normalizzata prima della deduplica");
check(recordMemory(album, { pet: "nina", kind: "sleep", at: Number.NaN, title: "Finto" }).entries.length === album.entries.length, "nessun evento senza data reale");
for (let i = 0; i < MAX_MEMORY_ENTRIES + 5; i++) {
  album = recordMemory(album, { pet: "nina", kind: "cuddle", at: NOW + 100 + i, title: `Coccola ${i}` });
}
check(album.entries.length === MAX_MEMORY_ENTRIES, "album limitato");
check(parseMemoryAlbum("non-json").entries.length === 0, "album JSON rotto tolerante");
check(parseMemoryAlbum({ entries: [{ pet: "nina", kind: "feed", at: NOW, title: "x", game: "percorsi" }] }).entries[0]?.game === "nascondino", "album migra ID gioco legacy");

/* Preferenze: scoperte solo dopo un evento, senza penalità. */
const unknown = parsePreferences(undefined, "nina");
check(!unknown.foodKnown && !unknown.gameKnown, "preferenze inizialmente sconosciute");
const fed = discoverFood(unknown, "nina");
check(fed.foodKnown && preferenceSummary(fed, "nina").food !== "ancora da scoprire", "cibo scoperto dopo pappa");
const played = discoverGame(fed, "nina", "farfalla");
check(played.gameKnown && played.game === "farfalla", "gioco preferito scoperto dopo vittoria");
check(!discoverGame(undefined, "buddy", "capricciosa").gameKnown, "gioco non compatibile non viene inventato");

/* Obiettivi: gli altri personaggi e i giorni restano, i giochi specifici contano. */
let goals = ensureDailyGoals(undefined, "nina", 4);
goals = ensureDailyGoals(goals, "buddy", 4);
check(goals.some((g) => g.pet === "nina") && goals.some((g) => g.pet === "buddy"), "obiettivi di altri personaggi conservati");
const personal = goalDefinitions("nina", 4).find((g) => g.personal)!;
const wrongGame = personal.game === "agguato" ? "farfalla" : "agguato";
let advanced = advanceDailyGoals(goals, "nina", 4, "game_win", wrongGame);
check(advanced.goals.find((g) => g.pet === "nina" && g.id === "sfida-personale")?.progress === 0, "sfida non avanza con altro gioco");
advanced = advanceDailyGoals(advanced.goals, "nina", 4, "game_win", personal.game);
advanced = advanceDailyGoals(advanced.goals, "nina", 4, "game_win", personal.game);
advanced = advanceDailyGoals(advanced.goals, "nina", 4, "game_win", personal.game);
check(advanced.completed.some((g) => g.id === "sfida-personale"), "sfida personale completata");
advanced = advanceDailyGoals(advanced.goals, "nina", 4, "repair");
check(advanced.goals.find((g) => g.pet === "nina" && g.id === "ordine")?.done === true, "ordine avanza con repair");
check(parseDailyGoals("rotto").length === 0, "obiettivi JSON rotto toleranti");
const corruptGoal = parseDailyGoals([{ pet: "nina", id: "ordine", day: 4, target: 1, progress: 0, done: true }]);
check(corruptGoal[0]?.done === false && completedGoalCount(corruptGoal) === 0, "un salvataggio corrotto non inventa traguardi");

/* Collezione: solo oggetti estetici sbloccati, massimo tre selezionati. */
const unlocked = unlockedCollectionItems(0, advanced.goals);
check(unlocked.includes("adesivi"), "obiettivo sblocca adesivi");
const selected = toggleCollectionSelection(undefined, "adesivi", unlocked, "nina");
check(selected.length === 1 && isCollectionItem(selected[0]), "selezione estetica valida");
check(toggleCollectionSelection(selected, "luna", unlocked, "nina").length === 1, "oggetto bloccato non selezionabile");

/* Autonomia: il ciclo cambia i pesi e la ripetizione riduce la scelta. */
check(environmentPhase(7) === "mattina" && environmentPhase(23) === "notte", "fasi ambientali");
check(autonomyWeight("cookie", "explore", "giorno") > autonomyWeight("nina", "explore", "giorno"), "autonomia distinta per personaggio");
check(autonomyWeight("nina", "nap", "notte") > autonomyWeight("nina", "nap", "giorno"), "ciclo ambientale influisce");
check(autonomyWeight("nina", "explore", "giorno", ["explore"]) < autonomyWeight("nina", "explore", "giorno"), "anti-ripetizione");

/* Sync: una casa vecchia non cancella i nuovi dati salvati. */
let saved = createWorld(NOW);
saved = withDifficulty(saved, "nina", "svelto");
saved = { ...saved, album: recordMemory(saved.album, { pet: "nina", kind: "return", at: NOW, title: "Ritorno", key: "return" }) };
saved = { ...saved, preferenze: { nina: discoverFood(undefined, "nina") } };
saved = { ...saved, obiettivi: advanced.goals };
const oldIncoming = createWorld(NOW + 1000);
const merged = mergeWorldForSync(saved, oldIncoming, NOW + 1000);
check(merged.difficolta?.nina === "svelto", "sync conserva difficoltà");
check(merged.album?.entries.some((e) => e.key === "return"), "sync conserva album");
check(merged.preferenze?.nina?.foodKnown === true, "sync conserva preferenze");
check((merged.obiettivi?.length ?? 0) >= (saved.obiettivi?.length ?? 0), "sync conserva obiettivi");
const legacy = parseWorld({ objects: [], messes: [] }, NOW);
check(legacy.difficolta && legacy.album && legacy.preferenze && legacy.obiettivi && legacy.decorScelti, "vecchio mondo riceve defaults");

/* Sync end-to-end con le stesse Actions del backend: una copia vecchia non
   cancella i nuovi campi, ma una sync nuova può aggiornarli. */
{
  const storage = new Map<string, string>();
  const backend = createBrowserBackend({
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => { storage.set(key, value); },
  });
  const run = <T>(name: string, args: unknown = {}, tab?: string) => backend.executeAction(name, args, tab) as Promise<T>;
  const { activeId } = await run<{ activeId: string }>("profileList");
  await run("profileConfirmName", { id: activeId, name: "Test" }, activeId);
  const initial = await run<{ state: { mind?: AnimalMind } }>("getState", {}, activeId);
  const mind = initial.state.mind;
  if (!mind) throw new Error("backend: manca la mente iniziale");
  const syncAt = Math.max(Date.now(), mind.ultimaVisitaMs || 0) + 1000;
  let syncWorld = withDifficulty(createWorld(syncAt), "nina", "svelto");
  syncWorld = {
    ...syncWorld,
    album: recordMemory(syncWorld.album, { pet: "nina", kind: "return", at: syncAt, title: "Ritorno sync", key: "return:sync" }),
    preferenze: { nina: discoverFood(undefined, "nina") },
    obiettivi: ensureDailyGoals(undefined, "nina", 1),
    decorScelti: { nina: ["luna" as const] },
  };
  await run("animalSync", { mind: { ...mind, ultimaVisitaMs: syncAt, mondo: syncWorld } }, activeId);
  await run("animalSync", { mind: { ...mind, ultimaVisitaMs: syncAt + 1000, mondo: createWorld(syncAt + 1000) } }, activeId);
  const after = await run<{ state: { mind?: AnimalMind } }>("getState", {}, activeId);
  const world = after.state.mind?.mondo;
  check(world?.difficolta?.nina === "svelto", "backend sync conserva difficoltà");
  check(world?.album?.entries.some((entry) => entry.key === "return:sync"), "backend sync conserva album");
  check(world?.preferenze?.nina?.foodKnown === true, "backend sync conserva preferenze");
  check((world?.obiettivi?.length ?? 0) >= 3, "backend sync conserva obiettivi");
  check(world?.decorScelti?.nina?.includes("luna") === true, "backend sync conserva decorazioni");
}

console.log("progress, ricordi, obiettivi e persistenza OK");
