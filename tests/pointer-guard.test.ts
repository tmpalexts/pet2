// Test della regola multi-touch: la scena segue un dito alla volta.
import assert from "node:assert/strict";
import { acceptsPointerDown } from "../client/src/features/scene/pointerGuard";

const held = { id: 7, down: true };

assert.equal(acceptsPointerDown(null, 1, true), true, "nessun dito attivo: il primo tocco passa");
assert.equal(acceptsPointerDown(null, 8, false), true, "un dito fermo su un pulsante non blocca il tocco sulla scena");
assert.equal(acceptsPointerDown(held, 8, false), false, "secondo dito mentre tieni il peluche: ignorato");
assert.equal(acceptsPointerDown(held, 7, false), true, "lo stesso dito è sempre accettato");
assert.equal(acceptsPointerDown({ id: 7, down: false }, 8, false), true, "dito non premuto: non blocca");
assert.equal(acceptsPointerDown(held, 9, true), true, "rilascio perso: un nuovo tocco primario riprende il controllo");

console.log("✓ Test multi-touch OK: secondo dito ignorato, rilascio perso recuperato.");
