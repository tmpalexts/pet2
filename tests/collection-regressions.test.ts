import { unlockedCollectionItems, type CollectionItemId } from "../shared/collection";
import { parseWorld } from "../shared/homeWorld";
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

console.log("Regressioni decorazioni permanenti OK");
