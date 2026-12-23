// Test della regola dello sguardo: la direzione vista sullo schermo segue il dito anche da specchiato.
import assert from "node:assert/strict";
import { gazeIdleIndex } from "../client/src/features/scene/gaze";

/* direzione vista sullo schermo: la posa 4 guarda a destra, ma si inverte se il disegno è specchiato */
const seenRight = (index: 4 | 5, face: number) => (index === 4) === (face >= 0);

for (const face of [1, 0.8, -0.8, -1]) {
  assert.equal(seenRight(gazeIdleIndex(300, 100, face), face), true, `face ${face}: punto a destra, sguardo a destra`);
  assert.equal(seenRight(gazeIdleIndex(20, 100, face), face), false, `face ${face}: punto a sinistra, sguardo a sinistra`);
}

console.log("✓ Test sguardo OK: segue il dito anche quando il peluche è specchiato.");
