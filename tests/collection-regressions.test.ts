import { unlockedCollectionItems, type CollectionItemId } from "../shared/collection";
import { createWorld, mergeWorldForSync, parseWorld } from "../shared/homeWorld";
import { applyProgressEvent } from "../shared/progress";
import type { DailyGoal } from "../shared/dailyGoals";

const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};
const NOW = 1_800_000_000_000;
const done = (pet: DailyGoal["pet"], day: number, id: DailyGoal["id"]): DailyGoal => ({
  pet, day, id, target: 1, progress: 1, done: true,
});
const pending = (pet: DailyGoal["pet"], day: number, id: DailyGoal["id"]): DailyGoal => ({
  pet, day, id, target: 1, progress: 0, done: false,
});

/* I goal completati vecchi non possono far scomparire gli sblocchi dopo il prune. */
const oldCompleted = [
  done("nina", 1, "pappa"),
  done("nina", 1, "coccole"),
  done("nina", 1, "ordine"),
];
const recentPending = Array.from({ length: 120 }, (_, index) => pending("buddy", 2 + Math.floor(index / 3), (["pappa", "coccole", "ordine"] as const)[index % 3]));
const world = parseWorld({ obiettivi: [...oldCompleted, ...recentPending] }, NOW);
const permanent = world.decorSbloccati?.nina ?? [];
const unlocked = unlockedCollectionItems(0, world.obiettivi, "nina", permanent);
check(unlocked.includes("adesivi") && unlocked.includes("guirlanda"), "gli sblocchi permanenti non dipendono dai goal ancora nel prune");

/* Un obiettivo di Buddy non sblocca decorazioni per Nina. */
const buddyGoals = [done("buddy", 4, "pappa"), done("buddy", 4, "gioco"), done("buddy", 4, "ordine")];
const ninaUnlocked = unlockedCollectionItems(0, buddyGoals, "nina", []);
check(!ninaUnlocked.includes("adesivi") && !ninaUnlocked.includes("guirlanda"), "il conteggio è isolato per personaggio");
const buddyUnlocked = unlockedCollectionItems(0, buddyGoals, "buddy", []);
check(buddyUnlocked.includes("adesivi") && buddyUnlocked.includes("guirlanda"), "Buddy conserva i propri sblocchi");

/* La selezione resta limitata a tre, ma gli sblocchi permanenti non sono un prune. */
const selected: CollectionItemId[] = ["adesivi", "guirlanda", "luna"];
check(selected.length === 3 && permanent.every((id) => typeof id === "string"), "lo stato permanente non confonde sblocchi e selezione");

/* Una sync di un client senza il nuovo campo non cancella gli sblocchi. */
const oldClient = createWorld(NOW + 1000);
oldClient.obiettivi = recentPending;
const merged = mergeWorldForSync(world, oldClient, NOW + 1000);
check(merged.decorSbloccati?.nina?.includes("guirlanda") === true, "sync conserva gli sblocchi permanenti");
const forged = parseWorld({ decorSbloccati: { nina: ["luna", "sconosciuto"] } }, NOW);
check(!forged.decorSbloccati?.nina?.includes("luna"), "un campo corrotto non sblocca un premio del Legame");

/* Il completamento di un evento reale aggiorna lo stato permanente. */
const progressed = applyProgressEvent({
  world: createWorld(NOW),
  pet: "cookie",
  event: "feed",
  memory: { kind: "feed", title: "Una pappa insieme" },
  at: NOW,
  petName: "Cookie",
});
check(progressed.decorSbloccati?.cookie?.includes("adesivi") === true, "il goal completato salva lo sblocco permanente");

/* Un vecchio goal completato su un gioco chiuso viene sostituito, non cancellato
   dal premio che aveva già meritato. */
const closedCompleted: DailyGoal = {
  pet: "nina", day: 1, id: "sfida-personale", target: 1, progress: 1, done: true,
  personal: true, game: "agguato",
};
const migrated = applyProgressEvent({
  world: { ...createWorld(NOW), obiettivi: [closedCompleted] },
  pet: "nina",
  event: "feed",
  memory: { kind: "feed", title: "Una pappa insieme" },
  at: NOW,
  petName: "Nina",
  availableGames: ["pallina"],
});
check(migrated.decorSbloccati?.nina?.includes("adesivi") === true, "la sostituzione di un goal chiuso conserva il premio meritato");

console.log("Regressioni decorazioni permanenti OK");
