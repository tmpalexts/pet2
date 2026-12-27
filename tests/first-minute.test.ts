import assert from "node:assert/strict";
import { firstMinuteResult } from "../client/src/features/onboarding/firstMinuteResult";

const stopped = firstMinuteResult(0, true, false, "Nina");
assert.match(stopped.text, /Hai fermato la partita/);
assert.doesNotMatch(stopped.text, /record/);
const loss = firstMinuteResult(0, false, false, "Nina");
assert.match(loss.text, /le stelle arrivano quando vinci/);
assert.doesNotMatch(loss.text, /record/);
const win = firstMinuteResult(2, false, true, "Nina");
assert.match(win.text, /2 stelle/);
assert.match(win.text, /risultato è nei record/);
assert.match(firstMinuteResult(1, false, false, "Nina").text, /1 stella\./);
assert.doesNotMatch(firstMinuteResult(1, false, false, "Nina").text, /record/);
console.log("✓ Primo minuto: uscita, partita senza vittoria e record comunicati correttamente");
