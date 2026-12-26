import { spriteTintForPhase } from "../client/src/engine/spriteTint";

let passed = 0;
let failed = 0;
function assert(condition: unknown, message: string): asserts condition {
  if (condition) passed += 1;
  else { failed += 1; console.error("✗ " + message); }
}

const day = spriteTintForPhase("giorno");
assert(day.a === 0, "a giorno il peluche non recibe una tinta aggiuntiva");
assert(spriteTintForPhase("mattina").a > 0, "il mattino ha una leggera tinta calda");
assert(spriteTintForPhase("sera").a > spriteTintForPhase("mattina").a, "la sera e' piu' warm del mattino");
assert(spriteTintForPhase("notte").a > spriteTintForPhase("sera").a, "la notte resta piu' scura della sera");
for (const phase of ["mattina", "giorno", "sera", "notte"] as const) {
  const tint = spriteTintForPhase(phase);
  assert(tint.r >= 0 && tint.r <= 255 && tint.g >= 0 && tint.g <= 255 && tint.b >= 0 && tint.b <= 255, `${phase}: colore valido`);
  assert(tint.a >= 0 && tint.a <= 0.25, `${phase}: tinta limitata, niente velo pesante`);
}
const mutable = spriteTintForPhase("notte");
mutable.a = 0;
assert(spriteTintForPhase("notte").a > 0, "ogni lettura restituisce un valore indipendente");

console.log(`Test tinta sprite: ${passed} asserzioni superate, ${failed} fallite.`);
if (failed > 0) process.exit(1);
