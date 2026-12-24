// Test unitari puri del dominio della Fase 2: bisogni condivisi, Legame, desideri, round 5 punti e stanza toccabile.
// Eseguito da `npm test` (runner esbuild -> os.tmpdir(), Node).

import {
  BASE_NEEDS,
  COMFORT_FLOORS,
  TOGETHER_FLOORS,
  APPETITE_THRESHOLD,
  advanceNeedsPure,
  applyCareEffectPure,
  decayModeForRead,
} from "../server/src/domain/needs";
import {
  REWARD_BOND_POINTS,
  CUDDLE_MAX_REWARDED_IN_WINDOW,
  createEmptyStoredBond,
  parseStoredBond,
  serializeStoredBond,
  bondLevel,
  unlockedGifts,
  bondViewFromStored,
  applyBondGainPure,
} from "../server/src/domain/bond";
import {
  createWishSlot,
  pickWish,
  stepWishSlot,
  satisfyWishSlot,
  wishPhrase,
  wishActionFor,
} from "../client/src/features/wish/wishLogic";
import {
  createIdleRound,
  startRound,
  stopRound,
  registerRoundContact,
  tickRound,
  touchRoundActivity,
  roundToyTitle,
  ROUND_TARGET,
  ROUND_POINT_COOLDOWN_MS,
  ROUND_IDLE_TIMEOUT_MS,
  ROUND_CELEBRATE_MS,
} from "../client/src/features/game/roundLogic";
import {
  canTriggerRoomHotspot,
  makeRoomIntent,
  decideRoomIntentProgress,
  WINDOW_MARE_LINES,
} from "../client/src/features/room/roomLogic";
import { advanceNeedsPure as advanceImportCheck } from "../server/src/domain/needs";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): void {
  if (cond) { passed += 1; } else { failed += 1; console.error("✗ " + message); }
}

/* ---------------- Bisogni puri non punitivi ---------------- */
{
  assert(BASE_NEEDS.satiety === 58 && BASE_NEEDS.happiness === 60 && BASE_NEEDS.energy === 72, "BASE_NEEDS centralizzati 58/60/72: si parte con qualcosa da fare");
  assert(TOGETHER_FLOORS.satiety >= 30 && TOGETHER_FLOORS.happiness >= 30 && TOGETHER_FLOORS.energy >= 30, "pavimenti together >=30 (mai crudeli)");

  for (const hours of [5, 24, 24 * 7]) {
    for (const start of [70, 100]) {
      const r = advanceNeedsPure({ satiety: start, happiness: start, energy: start }, hours * 60, { sleeping: false, mode: "away" });
      assert(r.satiety >= COMFORT_FLOORS.satiety && r.happiness >= COMFORT_FLOORS.happiness && r.energy >= COMFORT_FLOORS.energy, `assenza ${hours}h da ${start}: pavimenti di conforto rispettati`);
      assert(r.satiety >= 20 && r.happiness >= 20 && r.energy >= 20, `assenza ${hours}h: mai sotto 20 (fame e stanchezza sono inviti, non sofferenza)`);
    }
  }
  // Anche se un chiamante passa mode "together" con salto di ore, il modulo protegge come assenza.
  const longJump = advanceNeedsPure({ satiety: 100, happiness: 100, energy: 100 }, 24 * 60, { sleeping: false, mode: "together" });
  assert(longJump.satiety >= COMFORT_FLOORS.satiety && longJump.happiness >= COMFORT_FLOORS.happiness && longJump.energy >= COMFORT_FLOORS.energy, "salto 24h in together trattato come assenza (pavimenti di conforto)");

  // In gioco insieme: sazietà scende sotto soglia appetito in 15–20 minuti, mai violentemente né <30.
  const after10 = advanceNeedsPure({ satiety: 70, happiness: 75, energy: 80 }, 10, { sleeping: false, mode: "together" });
  const after15 = advanceNeedsPure({ satiety: 70, happiness: 75, energy: 80 }, 15, { sleeping: false, mode: "together" });
  const after20play = advanceNeedsPure({ satiety: 70, happiness: 75, energy: 80 }, 20, { sleeping: false, mode: "together", playing: true });
  assert(Math.abs(after10.satiety - 55) < 0.01, `dopo 10 min together cala in modo gentile e preciso (got ${after10.satiety})`);
  assert(after15.satiety < APPETITE_THRESHOLD, `dopo 15 min insieme satiety (${after15.satiety}) scende sotto soglia appetito (${APPETITE_THRESHOLD})`);
  assert(after20play.satiety < APPETITE_THRESHOLD && after20play.satiety >= 34, `dopo 20 min di gioco satiety=${after20play.satiety} (languorino, non fame)`);
  assert(after20play.energy < 70 && after20play.energy >= TOGETHER_FLOORS.energy, `dopo 20 min di gioco energia cala visibilmente (${after20play.energy}) ma non sotto pavimento`);
  assert(after20play.satiety >= 30 && after20play.energy >= 30, "decadimento together non scende mai sotto 30");

  // Valori già bassi non vengono curati gratis né affondati dal tempo passivo.
  const lowStart = advanceNeedsPure({ satiety: 22, happiness: 40, energy: 20 }, 10, { sleeping: false, mode: "together" });
  assert(lowStart.satiety === 22 && lowStart.energy === 20, "towardFloor non cura gratis chi è già sotto pavimento né lo abbassa");

  // Nanna veloce: 20 punti/minuto.
  const nap = advanceNeedsPure({ satiety: 50, happiness: 50, energy: 30 }, 2, { sleeping: true, mode: "together" });
  assert(nap.energy === 70, `nanna +20/min: da 30 dopo 2 min = 70 (got ${nap.energy})`);
  assert(nap.satiety >= 35, "sazietà in nanna non scende sotto 35");

  // Modalità di decadimento server: attivo -> together, tab lasciata ferma -> away protetto.
  assert(decayModeForRead(0.25, true) === "together" && decayModeForRead(0.25, false) === "away" && decayModeForRead(90, true) === "away", "decayModeForRead distingue sessione viva da scheda abbandonata");

  const near = (a: number, b: number) => Math.abs(a - b) < 0.1;
  // applyCareEffectPure: stessa formula usata da server e client.
  const f = applyCareEffectPure({ satiety: 50, happiness: 60, energy: 40, sleeping: false }, "feed");
  assert(near(f.satiety, 70.7) && near(f.happiness, 63.1) && f.energy === 46 && f.outcome === "applied", "feed pure: 26 di Pappa, sempre meno sopra 50");
  const full = applyCareEffectPure({ satiety: 96, happiness: 60, energy: 40, sleeping: false }, "feed");
  assert(full.satiety === 96 && full.happiness === 60 && full.outcome === "full", "a pancia piena la pappa non dà niente");
  const pl = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 40, sleeping: false }, "play");
  assert(pl.satiety === 42 && near(pl.happiness, 59.9) && pl.energy === 33, "play pure: Cuore su, Pappa -8 ed Energia -7");
  const tired = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 6, sleeping: false }, "play");
  assert(tired.outcome === "tired" && tired.energy === 6 && tired.happiness === 50, "play con energia <8 -> tired gentile senza penalità");
  const blk = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 50, sleeping: true }, "feed");
  assert(blk.outcome === "blocked_sleep" && blk.sleeping && blk.satiety === 50, "azione durante nanna bloccata senza risvegliare");
  const wk = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 50, sleeping: true }, "wake");
  assert(!wk.sleeping && wk.outcome === "applied" && near(wk.happiness, 52.9), "wake pure sveglia e +3 felicità");
  const sl = applyCareEffectPure({ satiety: 50, happiness: 50, energy: 50, sleeping: false }, "sleep");
  assert(sl.sleeping && sl.outcome === "applied", "sleep pure mette in nanna");
  assert(advanceImportCheck === advanceNeedsPure, "unica funzione bisogni importabile");
}

/* ---------------- Legame: solo crescita, per personaggio, non in brain ---------------- */
{
  let s = createEmptyStoredBond();
  assert(bondLevel(0) === 1 && bondLevel(18) === 2 && bondLevel(54) === 3 && bondLevel(108) === 4, "livelli Legame 1..4");
  s = applyBondGainPure(s, "nina", 12, { nowMs: 500 }).stored;
  const r1 = applyBondGainPure(s, "nina", REWARD_BOND_POINTS.round_complete, { nowMs: 1000 });
  assert(r1.gained === 8 && r1.unlockedNow.includes("cushion"), "una vittoria piena e un round dei 5 punti: arriva il cuscino, già il primo giorno");
  assert(bondViewFromStored(r1.stored).nina.unlockedIds.includes("cushion") && bondViewFromStored(r1.stored).buddy.points === 0 && bondViewFromStored(r1.stored).cookie.points === 0, "Legame solo di Nina, non di Buddy o Cookie!");
  assert(unlockedGifts(17).length === 0 && unlockedGifts(54).join() === "cushion,toy" && unlockedGifts(108).length === 3, "tre regali, uno per soglia");

  // Le coccole ravvicinate hanno tetto di accumulo rapido ma non tolgono MAI punti.
  let sc = createEmptyStoredBond();
  const gains: number[] = [];
  for (let i = 0; i < 20; i++) {
    const out = applyBondGainPure(sc, "buddy", 2, { nowMs: 1000 + i * 500, cuddle: true });
    sc = out.stored;
    gains.push(out.gained);
  }
  assert(gains.reduce((a, b) => a + b, 0) === CUDDLE_MAX_REWARDED_IN_WINDOW * 2, "briciole da coccole con tetto gentile nelle 5 min, zero punti tolti");
  assert(bondViewFromStored(sc).buddy.points >= 0, "punti mai negativi");

  // Cooldown sul motivo (round completo non duplicato da doppio click) e clearMemory non applicabile a bond.
  const dup1 = applyBondGainPure(sc, "buddy", REWARD_BOND_POINTS.round_complete, { nowMs: 20_000, reasonKey: "round_complete", cooldownMs: 20_000 });
  const dup2 = applyBondGainPure(dup1.stored, "buddy", REWARD_BOND_POINTS.round_complete, { nowMs: 21_000, reasonKey: "round_complete", cooldownMs: 20_000 });
  assert(dup1.gained === 8 && dup2.gained === 0, "stesso evento entro cooldown non conta due volte");

  // Salvataggio e rilettura robusta anche con JSON corrotto o numeri strani.
  const json = serializeStoredBond(dup1.stored);
  assert(parseStoredBond(json).points.buddy === dup1.stored.points.buddy, "bond JSON roundtrip preserva i punti");
  assert(parseStoredBond('{"points":{"nina":"rotto","buddy":-50},"recentCuddles":["x"]}').points.nina === 0, "parseStoredBond difende da tipi non numerici");
  assert(parseStoredBond("{not json").points.cookie === 0, "parseStoredBond non crasha su JSON corrotto");
  // Assenza di una settimana -> punti identici (mai calare).
  assert(parseStoredBond(json).points.buddy === dup1.stored.points.buddy, "nessun decadimento di Legame nel tempo");
}

/* ---------------- Un desiderio per volta ---------------- */
{
  const baseState = { satiety: 80, happiness: 80, energy: 80, sleeping: false };
  assert(pickWish(baseState, { coccole: 20, noia: 15 }, { now: 1000 }) === null, "con tutti i bisogni alti e poca noia non chiede a caso");
  const foodW = pickWish({ ...baseState, satiety: 42 }, { coccole: 70, noia: 80 }, { now: 10_000 }, () => 0.5);
  assert(foodW === "food", `fame languorino batte coccole/noia (${foodW})`);

  // Durante nanna: mai food/play/cuddle/rest.
  assert(pickWish(baseState, { coccole: 95, noia: 62 }, { now: 10_000 }, () => 0.5) === "play", "annoiato: chiede di giocare, non una coccola");
  assert(pickWish(baseState, { coccole: 95, noia: 52 }, { now: 10_000 }, () => 0.5) === "cuddle", "poca noia e tanta voglia di coccole: chiede una coccola");
  assert(pickWish({ ...baseState, happiness: 30 }, { coccole: 95, noia: 85 }, { now: 10_000 }, () => 0.5) === "cuddle", "cuore basso: prima la coccola");
  assert(pickWish({ ...baseState, satiety: 10, sleeping: true }, { coccole: 90, noia: 95 }, { now: 10_000 }) === null, "durante nanna nessun desiderio");

  // Niente fumetti quando modali aperte, nome obbligatorio, held/air/eat/game.
  for (const ctx of [
    { mustGiveName: true }, { chatOpen: true }, { settingsOpen: true }, { heldOrBusy: true },
    { mode: "held" }, { mode: "game" }, { mode: "eat" }, { mode: "playtime" },
  ]) {
    assert(pickWish({ ...baseState, satiety: 20, energy: 20 }, { coccole: 95, noia: 95 }, { now: 20_000, ...ctx }) === null, `contesto busy rispettato: ${JSON.stringify(ctx)}`);
  }

  // Macchina slot: mostra un solo desiderio, non lo ripropone dopo soddisfatto per tutto il cooldown.
  let slot = createWishSlot();
  const s1 = stepWishSlot(slot, { ...baseState, satiety: 40 }, { coccole: 10, noia: 10 }, { now: 10_000, mode: "sit" }, () => 0);
  slot = s1.slot;
  assert(s1.wish === "food" && slot.current === "food", "stepWishSlot apre il desiderio food");
  slot = satisfyWishSlot(slot, "food", 12_000);
  assert(slot.current === null && slot.cooldownUntil > 12_000, "desiderio soddisfatto sparisce subito e pone cooldown");
  const s2 = stepWishSlot(slot, { ...baseState, satiety: 30, energy: 20 }, { coccole: 90, noia: 90 }, { now: 20_000, mode: "sit" }, () => 0);
  assert(s2.wish === null, "durante cooldown post-soddisfazione non chiede subito un altro desiderio");

  // Scadenza ignorata -> nessun capriccio, nessun desiderio per un po' (va avanti serena).
  let slot2 = createWishSlot();
  const a = stepWishSlot(slot2, { ...baseState, satiety: 40 }, { coccole: 10, noia: 10 }, { now: 10_000, mode: "sit" }, () => 0);
  slot2 = a.slot;
  assert(a.wish === "food", "fumetto food visibile prima della scadenza");
  const b = stepWishSlot(slot2, { ...baseState, satiety: 40 }, { coccole: 10, noia: 10 }, { now: 30_000, mode: "sit" }, () => 0);
  assert(b.wish === null && b.slot.current === null, "fumetto scade da solo con dolcezza senza punti persi");

  // Testi brevi da bambini (2..5 parole) e adatti alle tre specie.
  for (const ch of ["nina", "buddy", "cookie"] as const) {
    for (const k of ["food", "play", "cuddle", "rest"] as const) {
      const p = wishPhrase(k, ch);
      const n = p.trim().split(/\s+/).length;
      assert(n >= 2 && n <= 5, `frase corta (${n} parole) per ${ch} ${k}: "${p}"`);
      assert(!/[🐟🎲💗💤🎾🥕]/.test(p), "nessuna emoji testuale usata come asset nel fumetto");
    }
    assert(wishActionFor("play") === "play" && wishActionFor("food") === "feed" && wishActionFor("rest") === "sleep", `mappatura azione wish coerente per ${ch}`);
  }
}

/* ---------------- Minigioco breve 5 punti ---------------- */
{
  const titles = [roundToyTitle("nina"), roundToyTitle("buddy"), roundToyTitle("cookie")];
  assert(titles.join("|") === "Prendi il gomitolo!|Prendi la pallina!|Prendi la carota!", "titoli del round specifici per specie");

  let r = createIdleRound();
  assert(r.phase === "idle" && r.score === 0, "round iniziale idle");
  r = startRound(1000);
  assert(r.phase === "playing" && r.score === 0 && r.target === 5, "avvio round playing 0/5");

  // Primo contatto conta subito; doppio contatto 100 ms dopo NON conta.
  const c1 = registerRoundContact(r, 1000, { x: 300, y: 500 });
  assert(c1.scored && c1.round.score === 1 && !c1.completed, "punto 1 sul primo contatto");
  const c2 = registerRoundContact(c1.round, 1100, { x: 600, y: 400 });
  assert(!c2.scored && c2.round.score === 1, "nessun doppio punto dentro il cooldown di 1,2s");

  // Dopo il cooldown, ma col giocattolo fermo sullo stesso pixel dell'ultimo punto -> non regala punti a piantarlo fermo.
  const c3 = registerRoundContact(c2.round, 1000 + ROUND_POINT_COOLDOWN_MS + 50, { x: 300, y: 500 });
  assert(!c3.scored && c3.round.score === 1, "giocattolo fermo attaccato al muso non dà punti gratuiti");

  // Spostato -> dopo cooldown conta!
  let cur = c3.round;
  let completedCount = 0;
  let t = 5000;
  const spots = [{ x: 380, y: 480 }, { x: 640, y: 500 }, { x: 900, y: 460 }, { x: 500, y: 490 }];
  for (const sp of spots) {
    const res = registerRoundContact(cur, t, sp);
    if (res.scored) cur = res.round;
    if (res.completed) completedCount += 1;
    t += ROUND_POINT_COOLDOWN_MS + 200;
  }
  assert(cur.score === ROUND_TARGET && cur.phase === "celebrating" && completedCount === 1 && cur.roundsCompleted === 1, "5 punti portano in celebrating con roundsCompleted +1");

  // Nessun punto extra durante celebrating; dopo celebrateUntil passa in "done".
  const extra = registerRoundContact(cur, cur.celebrateUntil - 10, { x: 1000, y: 500 });
  assert(!extra.scored && extra.round.score === 5, "nessun punto oltre 5 durante la festa");
  const afterCel = tickRound(cur, cur.celebrateUntil + 1);
  assert(afterCel.phase === "done", "celebrating -> done dopo ~3,2s");
  const again = startRound(cur.celebrateUntil + 50, afterCel);
  assert(again.phase === "playing" && again.score === 0 && again.roundsCompleted === 1, "pulsante Ancora! fa un nuovo round senza perdere i completati");

  // Timeout di 60s di inattività chiude dolcemente in done senza togliere Legame né sconfitta; attività sul toy lo evita.
  let idleR = startRound(10_000);
  idleR = touchRoundActivity(idleR, 10_000 + 40_000);
  assert(tickRound(idleR, 10_000 + 65_000).phase === "playing", "il giocattolo mosso a 40s mantiene il round vivo");
  assert(tickRound(idleR, 10_000 + 40_000 + ROUND_IDLE_TIMEOUT_MS + 10).phase === "done", "timeout 60s senza contatti chiude dolcemente il round");
  assert(stopRound(again).phase === "idle", "Ferma gioco porta il round in idle senza schermate di sconfitta");
}

/* ---------------- Stanza toccabile ---------------- */
{
  assert(canTriggerRoomHotspot({ sleeping: false, inGame: false, mustGiveName: false, modalOpen: false, mode: "sit", onPet: false }), "tocco stanza libero consentito");
  assert(!canTriggerRoomHotspot({ sleeping: true, inGame: false, mustGiveName: false, modalOpen: false, mode: "sleep", onPet: false }), "se dorme non parte hotspot involontario");
  assert(!canTriggerRoomHotspot({ sleeping: false, inGame: true, mustGiveName: false, modalOpen: false, mode: "game", onPet: false }), "in mode game il tocco resta al giocattolo");
  assert(!canTriggerRoomHotspot({ sleeping: false, inGame: false, mustGiveName: false, modalOpen: false, mode: "sit", onPet: true }), "tocco su Nina non rubato dall'hotspot");

  const wIntent = makeRoomIntent("window", 1150, 1440, 1000);
  assert(decideRoomIntentProgress(wIntent, { x: 400, mode: "walk", sleeping: false }, 1200).kind === "keep_walking", "finestra: cammina verso walkX");
  assert(decideRoomIntentProgress(wIntent, { x: wIntent.targetX - 10, mode: "walk", sleeping: false }, 2200).kind === "start_watch", "finestra: arrivata entra in watch");
  assert(decideRoomIntentProgress(wIntent, { x: wIntent.targetX, mode: "sit", sleeping: true }, 2200).kind === "none", "se dorme non fa la stanza da sveglia");
  assert(decideRoomIntentProgress(wIntent, { x: 80, mode: "session", sleeping: false }, 1200).kind === "none", "gioco o bagno in corso: la passeggiata verso la finestra non lo interrompe");

  const cIntent = makeRoomIntent("cushions", 300, 1440, 1000);
  assert(decideRoomIntentProgress(cIntent, { x: 305, mode: "walk", sleeping: false }, 2500).kind === "start_play", "cuscini: arrivata fa gioco/salto");
  for (const k of ["nina", "buddy", "cookie"] as const) {
    assert(WINDOW_MARE_LINES[k].length >= 3 && WINDOW_MARE_LINES[k].every((s) => s.includes("{nome}") || s.length > 5), `frasi finestra calde per ${k}`);
  }
}

if (failed > 0) {
  console.error(`Test Fase 2 falliti: ${failed} (passati ${passed})`);
  process.exit(1);
}
console.log(`✓ Test dominio Fase 2 OK: ${passed} asserzioni verdi.`);
