import assert from "node:assert/strict";
import { togetherIdea } from "../client/src/features/play/togetherIdea";
import { goalDefinitions, type DailyGoal } from "../shared/dailyGoals";
for (const pet of ["nina", "buddy", "cookie"] as const) {
  const goals: DailyGoal[] = goalDefinitions(pet, 1).map((g) => ({ id: g.id, pet, day: 1, target: g.target, progress: 0, done: false }));
  assert.equal(togetherIdea(goals)?.action, { nina: "cuddle", buddy: "play", cookie: "feed" }[pet]);
  assert.equal(togetherIdea(goals.map((g) => ({ ...g, done: true }))), null);
}
assert.equal(togetherIdea([]), null);
console.log("✓ Un'idea per oggi: facoltativa, basata su obiettivi reali");
const normal = { satiety: 70, happiness: 70, energy: 70, boredom: 0, sleeping: false, unavailable: false, gamesBlocked: false };
assert.equal(togetherIdea([], { ...normal, satiety: 20 })?.action, "feed");
assert.equal(togetherIdea([], { ...normal, energy: 20 })?.action, "sleep");
assert.equal(togetherIdea([], { ...normal, boredom: 80 })?.action, "play");
assert.equal(togetherIdea([], { ...normal, happiness: 20 })?.action, "cuddle");
assert.equal(togetherIdea([], { ...normal, boredom: 80, gamesBlocked: true }), null);
assert.equal(togetherIdea([], { ...normal, satiety: 20, sleeping: true }), null);
assert.equal(togetherIdea([], { ...normal, satiety: 20, unavailable: true }), null);
const cookieGoal: DailyGoal[] = [{ id: "pappa", pet: "cookie", day: 1, progress: 0, target: 1, done: false }];
assert.equal(togetherIdea(cookieGoal, { ...normal, satiety: 100 }), null, "non propone una pappa rifiutata perché già sazio");
