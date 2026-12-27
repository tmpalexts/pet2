import { ensureDailyGoals, goalDefinitions, advanceDailyGoals, goalDefinitionForGoal } from "../shared/dailyGoals";
import { gameLabel, type PetId } from "../shared/gameCatalog";
import { openGames } from "../shared/gameUnlocks";

const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};
const pets: readonly PetId[] = ["nina", "buddy", "cookie"];

/* Per 30 giorni la sfida non può chiedere un gioco ancora chiuso. */
for (const pet of pets) {
  const initialOpen = openGames(pet, 0);
  for (let day = 1; day <= 30; day += 1) {
    const goals = ensureDailyGoals(undefined, pet, day, initialOpen);
    const personal = goals.find((goal) => goal.personal);
    check(personal?.game === "pallina", `${pet}, giorno ${day}: senza preferiti aperti si usa Pallina`);
    const definitions = goalDefinitions(pet, day, initialOpen);
    check(definitions.every((definition) => !definition.game || initialOpen.includes(definition.game)), `${pet}, giorno ${day}: solo giochi aperti`);
  }
  const allOpen = openGames(pet, 150);
  const allGoals = ensureDailyGoals(undefined, pet, 4, allOpen);
  const personal = allGoals.find((goal) => goal.personal);
  check(Boolean(personal?.game && allOpen.includes(personal.game)), `${pet}: la sfida usa un gioco aperto`);
  check(Boolean(personal?.game && goalDefinitions(pet, 4, allOpen).find((definition) => definition.personal)?.title.includes(gameLabel(personal.game))), `${pet}: il titolo usa il nome leggibile`);
}

/* Un goal già salvato conserva il gioco fintanto che è aperto. */
let saved = ensureDailyGoals(undefined, "nina", 4, ["pallina"]);
saved = saved.map((goal) => goal.personal
  ? { ...goal, game: "agguato" as const, progress: 2, done: false }
  : goal);
const repaired = ensureDailyGoals(saved, "nina", 4, ["pallina"]);
const repairedPersonal = repaired.find((goal) => goal.personal);
check(repairedPersonal?.game === "pallina" && repairedPersonal.progress === 0, "un goal su un gioco chiuso viene sostituito e riparte da zero");
const stable = ensureDailyGoals(repaired, "nina", 4, ["pallina", "farfalla"]);
check(stable.find((goal) => goal.personal)?.game === "pallina", "il gioco salvato non viene ricalcolato a ogni lettura");

/* L'avanzamento legge il gioco salvato, non il preferito ricalcolato. */
const wrong = advanceDailyGoals(stable, "nina", 4, "game_win", "farfalla", ["pallina", "farfalla"]);
check(wrong.goals.find((goal) => goal.personal)?.progress === 0, "una vittoria di altro gioco non avanza la sfida salvata");
const right = advanceDailyGoals(wrong.goals, "nina", 4, "game_win", "pallina", ["pallina", "farfalla"]);
check(right.goals.find((goal) => goal.personal)?.progress === 1, "la vittoria del gioco salvato avanza la sfida");

/* Un gioco diverso dal preferito resta valido se è aperto: non va ricalcolato. */
const allOpenForNina = openGames("nina", 150);
const chosen = goalDefinitions("nina", 4, allOpenForNina).find((definition) => definition.personal)!;
const alternate = allOpenForNina.find((game) => game !== chosen.game)!;
let savedAlternate = ensureDailyGoals(undefined, "nina", 4, allOpenForNina).map((goal) => goal.personal
  ? { ...goal, game: alternate }
  : goal);
savedAlternate = ensureDailyGoals(savedAlternate, "nina", 4, allOpenForNina);
const savedGoal = savedAlternate.find((goal) => goal.personal)!;
check(savedGoal.game === alternate, "una sfida salvata e ancora aperta conserva il proprio gioco");
check(goalDefinitionForGoal("nina", 4, savedGoal, allOpenForNina)?.title.includes(gameLabel(alternate)), "il pannello mostra il gioco salvato");
const wrongForSaved = advanceDailyGoals(savedAlternate, "nina", 4, "game_win", chosen.game, allOpenForNina);
check(wrongForSaved.goals.find((goal) => goal.personal)?.progress === 0, "il preferito ricalcolato non avanza una sfida diversa");
const rightForSaved = advanceDailyGoals(wrongForSaved.goals, "nina", 4, "game_win", alternate, allOpenForNina);
check(rightForSaved.goals.find((goal) => goal.personal)?.progress === 1, "il gioco salvato avanza la propria sfida");

console.log("Regressioni obiettivi facoltativi OK");

const roomGoals = ensureDailyGoals(undefined, "buddy", 1, ["pallina"]);
const visited = advanceDailyGoals(roomGoals, "buddy", 1, "room_visit", undefined, ["pallina"]);
check(visited.goals.find((goal) => goal.id === "ordine")?.done === true, "la visita effettiva alla stanza completa l'obiettivo anche senza disordine");
const repairedRoom = advanceDailyGoals(roomGoals, "buddy", 1, "repair", undefined, ["pallina"]);
check(repairedRoom.goals.find((goal) => goal.id === "ordine")?.done === true, "riparare continua a completare l'obiettivo salvato");
