/** «Come si gioca»: due figure per ogni gioco, finché il gioco non si conosce. */
import assert from "node:assert/strict";
import { GUIDE, needsGuide, rememberGuide } from "../client/src/features/play/guide";
import { EMPTY_RECORDS } from "../client/src/features/play/gameRecords";
import { GAME_IDS } from "../shared/gameCatalog";

assert.deepEqual(Object.keys(GUIDE).sort(), [...GAME_IDS].sort());
assert.ok(GUIDE.riporto.every((step) => step.props?.some((prop) => prop.kind === "star") || step.pet.pose === "starMouth"), "riporto: la guida mostra la stella, non la pallina");
assert.ok(GUIDE.pallina.every((step) => (step.props ?? []).every((prop) => prop.kind !== "star") && step.pet.pose !== "starMouth"), "pallina: la guida non usa la stella di Riporto");
assert.equal(GUIDE.nascondino[0].pet.pose, "hidden", "nascondino: la prima figura mostra il tunnel vuoto, senza il peluche");
assert.equal(GUIDE.nascondino[0].hand, undefined, "nascondino: la prima figura non invita a toccare il tunnel");
assert.equal(GUIDE.nascondino[1].pet.pose, "peek", "nascondino: la seconda figura usa il muso incorporato");
for (const id of GAME_IDS) {
  assert.equal(GUIDE[id].length, 2);
  for (const s of GUIDE[id]) {
    assert.ok(s.caption.length > 0 && s.caption.length <= 22, `${id}: «${s.caption}» sta in poco spazio`);
    /* in larghezze del peluche: la figura ne mostra circa 1,45 per lato */
    for (const p of [s.pet, ...(s.props ?? []), ...(s.hand ? [s.hand] : [])]) assert.ok(Math.abs(p.x) <= 1.2, `${id}: «${s.caption}» esce dalla figura`);
  }
  assert.ok(GUIDE[id].some((s) => s.hand), `${id}: dice che cosa fare con il dito`);
}

const m = new Map<string, string>();
const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", store));
rememberGuide("agguato", "anna", store);
rememberGuide("agguato", "anna", store);
assert.ok(!needsGuide("agguato", EMPTY_RECORDS, "anna", store));
assert.ok(needsGuide("corda", EMPTY_RECORDS, "anna", store), "un gioco alla volta");
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "bruno", store), "ogni profilo impara per sé");
assert.ok(!needsGuide("farfalla", { ...EMPTY_RECORDS, stelle: { farfalla: 2 } }, "anna", store), "chi ha già vinto lo conosce");
/* corda e zampe bagnate sono giochi rifatti: le figure nuove si vedono una volta anche a chi aveva vinto quelli di prima */
m.set("nina-come-si-gioca-v1", JSON.stringify({ carla: ["corda", "acqua", "agguato"] }));
for (const id of ["corda", "acqua"] as const) {
  const won = { ...EMPTY_RECORDS, stelle: { [id]: 3 } };
  assert.ok(needsGuide(id, won, "carla", store), id);
  rememberGuide(id, "carla", store);
  assert.ok(!needsGuide(id, won, "carla", store), id);
}
assert.ok(!needsGuide("agguato", EMPTY_RECORDS, "carla", store));
/* la vecchia guida a Percorsi non nasconde le figure del nuovo Nascondino */
m.set("nina-come-si-gioca-v1", JSON.stringify({ carla: ["percorsi"] }));
const oldWin = { ...EMPTY_RECORDS, stelle: { nascondino: 3 } };
assert.ok(needsGuide("nascondino", oldWin, "carla", store), "il vecchio salvataggio non conta come nuova guida vista");
rememberGuide("nascondino", "carla", store);
assert.ok(!needsGuide("nascondino", oldWin, "carla", store), "dopo la nuova guida resta registrata");
/* la revisione fotografica si mostra una volta anche a chi aveva visto la versione precedente */
m.set("nina-come-si-gioca-v1", JSON.stringify({ carla: ["nascondino-4"] }));
assert.ok(needsGuide("nascondino", oldWin, "carla", store), "la nuova guida non è nascosta dalla revisione precedente");
rememberGuide("nascondino", "carla", store);
assert.ok(!needsGuide("nascondino", oldWin, "carla", store), "la guida a tre fori resta registrata");
/* anche la nuova guida di Riporto mostra la stella una volta a chi conosceva la versione con la palla */
m.set("nina-come-si-gioca-v1", JSON.stringify({ carla: ["riporto"] }));
const oldRiportoWin = { ...EMPTY_RECORDS, stelle: { riporto: 3 } };
assert.ok(needsGuide("riporto", oldRiportoWin, "carla", store), "la guida con la stella non è nascosta dal vecchio salvataggio");
rememberGuide("riporto", "carla", store);
assert.ok(!needsGuide("riporto", oldRiportoWin, "carla", store), "la guida con la stella resta registrata");
/* memoria rovinata o bloccata: le figure si vedono e nessuno si ferma */
for (const bad of ["{non json", "[]", "null", '{"anna":"agguato"}', '{"anna":[1,"nonEsiste"]}']) {
  const s = { getItem: () => bad, setItem: () => { throw new Error("pieno"); } };
  assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", s), bad);
  rememberGuide("agguato", "anna", s);
}
assert.ok(needsGuide("agguato", EMPTY_RECORDS, "anna", null));
console.log("✓ Come si gioca OK");
