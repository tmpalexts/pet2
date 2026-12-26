import { applyVisit, createMind, parseMind, resetDayMind, serializeMind } from "../shared/animalMind";

const check = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};
const NOW = 1_800_000_000_000;
const HOUR = 60 * 60 * 1000;

/* 0 significa «mai": il primo avvio non è un ritorno. */
const fresh = createMind(NOW);
check(fresh.ultimaVisitaMs === 0, "il primo avvio non ha una visita precedente");
const firstVisit = applyVisit(fresh, NOW, 10);
check(firstVisit.ultimaVisitaMs === NOW, "applyVisit registra la prima visita reale");
const returned = parseMind(serializeMind(firstVisit), NOW + HOUR);
check(returned.ultimaVisitaMs === NOW, "la visita precedente sopravvive al salvataggio");
const reset = resetDayMind(firstVisit, NOW + 2 * HOUR);
check(reset.ultimaVisitaMs === 0, "un reset non viene confuso con un ritorno");
const legacy = parseMind({ noia: 20 }, NOW);
check(legacy.ultimaVisitaMs === 0, "un salvataggio senza visita non inventa un ritorno");

console.log("Regressioni primo saluto OK");
