// Regali del Legame che servono a qualcosa: effetto e attesa, tocco nella stanza, uso fino in fondo nel motore, portafortuna.
import assert from "node:assert/strict";
import { applyGiftUse, usefulGift, GIFT_USES, GIFT_PURPOSE } from "../shared/roomGifts";
import { giftRects, hitGift } from "../client/src/features/bond/decorSpots";
import { canTriggerRoomHotspot, decideRoomIntentProgress, makeRoomIntent } from "../client/src/features/room/roomLogic";
import { groundYFor } from "../client/src/engine/roomLayout";
import { startSession, stepSession, VITE_MAX, type SessionEvent } from "../client/src/features/play/playSession";
import { sessionLine } from "../client/src/features/play/sessionLines";

// 1. Effetto: riempie il bisogno giusto, non supera 100, rispetta l'attesa, non si blocca se l'orologio torna indietro
{
  const base = { satiety: 50, happiness: 50, energy: 40, altro: "resta" };
  const c = applyGiftUse(base, "cushion", 0, 1_000_000);
  assert.ok(c.applied && Math.abs(c.stats.happiness - 64.7) < 0.1 && c.stats.energy === 44 && c.stats.satiety === 50 && c.stats.altro === "resta", "cuscino: Cuore +15 partendo da metà, il resto non si tocca");
  const r = applyGiftUse(base, "rest", 0, 1_000_000);
  assert.ok(r.applied && Math.abs(r.stats.energy - 68.2) < 0.1, "angolino: Energia +28 partendo da 40");
  const top = applyGiftUse({ ...base, energy: 90 }, "rest", 0, 1).stats.energy;
  assert.ok(top > 94 && top < 100, "già riposato: il riposino vale poco");
  const early = applyGiftUse(base, "rest", 1_000_000, 1_000_000 + 60_000);
  assert.ok(!early.applied && early.stats === base && early.waitMs === GIFT_USES.rest.cooldownMs - 60_000, "durante l'attesa non cambia niente e non toglie niente");
  assert.ok(applyGiftUse(base, "rest", 1_000_000, 1_000_000 + GIFT_USES.rest.cooldownMs).applied, "finita l'attesa funziona di nuovo");
  assert.ok(applyGiftUse(base, "rest", 9_000_000, 1_000_000).applied, "orologio tornato indietro: non resta bloccato");
  for (const g of ["cushion", "toy", "rest"] as const) assert.ok(GIFT_PURPOSE[g].does.length > 20, `${g}: dice a cosa serve`);
}

// 2. La stanza suggerisce il regalo utile, solo se è sbloccato
{
  const calm = { anger: 0, happiness: 80, energy: 80, sleeping: false };
  assert.equal(usefulGift(calm, ["cushion", "rest"]), null);
  assert.equal(usefulGift({ ...calm, anger: 40, energy: 10 }, ["cushion", "rest"]), "cushion", "arrabbiato: prima la pace");
  assert.equal(usefulGift({ ...calm, energy: 30 }, ["cushion", "rest"]), "rest");
  assert.equal(usefulGift({ ...calm, energy: 30 }, ["cushion"]), null, "l'angolino non sbloccato non si suggerisce");
  assert.equal(usefulGift({ ...calm, anger: 40, sleeping: true }, ["cushion"]), null, "se dorme non si disturba");
}

// 3. Tocco: si prende il regalo giusto, il corpo del peluche ha la precedenza, i bloccati non rispondono
for (const [device, W, H, wide, petW] of [["telefono", 390, 844, false, 86], ["PC", 1440, 900, true, 160]] as const) {
  const gY = groundYFor(W, H, wide);
  const rects = giftRects(W, H, wide, gY);
  assert.deepEqual(rects.map((r) => [r.gift, r.level]), [["cushion", 2], ["rest", 1]].sort((a, b) => rects.findIndex((r) => r.gift === a[0]) - rects.findIndex((r) => r.gift === b[0])), `${device}: angolino sulla panca bassa, cuscino su quella alta`);
  for (const r of rects) {
    const cy = r.y + r.h / 2;
    assert.ok(r.x > 0 && r.x + r.w < W && r.seat > 4 && r.seat < r.h, `${device} ${r.gift}: dentro la scena, seduta sopra il pavimento (${r.seat.toFixed(0)} px)`);
    assert.ok(r.w >= 44 && r.h + 18 >= 44, `${device} ${r.gift}: bersaglio comodo (${r.w.toFixed(0)}×${(r.h + 18).toFixed(0)})`);
    assert.equal(hitGift(r.cx, cy, rects, ["cushion", "rest"])?.gift, r.gift, `${device}: tocco su ${r.gift}`);
    assert.equal(hitGift(r.cx, cy, rects, []), null, `${device} ${r.gift}: bloccato non risponde`);
    assert.equal(hitGift(r.cx, cy, rects, ["cushion", "rest"], { x: r.cx, y: r.y + r.h - r.seat, w: petW, h: petW }), null, `${device} ${r.gift}: se sopra c'è il peluche, il tocco è per lui`);
    /* anche con il peluche seduto in mezzo al tappeto resta un punto libero da toccare */
    let free = 0;
    for (let x = r.x; x <= r.x + r.w; x += 2) if (hitGift(x, cy, rects, [r.gift], { x: W / 2, y: gY, w: petW, h: petW })) free += 2;
    assert.ok(free >= 40, `${device} ${r.gift}: raggiungibile con il peluche al centro (${free} px)`);
  }
}

// 4. Ci arriva camminando e poi lo usa; non parte mentre dorme, mangia, gioca o sta già riposando
{
  const cushion = makeRoomIntent("giftCushion", 120, 390, 0);
  assert.equal(decideRoomIntentProgress(cushion, { x: 300, mode: "walk", sleeping: false }, 100).kind, "keep_walking");
  assert.equal(decideRoomIntentProgress(cushion, { x: 122, mode: "walk", sleeping: false }, 100).kind, "start_cushion");
  assert.equal(decideRoomIntentProgress(makeRoomIntent("giftRest", 200, 390, 0), { x: 200, mode: "walk", sleeping: false }, 100).kind, "start_nap");
  const high = makeRoomIntent("giftCushion", 220, 390, 0, 2);
  assert.equal(decideRoomIntentProgress(high, { x: 220, mode: "walk", sleeping: false, level: 0 }, 100).kind, "keep_walking", "sotto il cuscino non è sul cuscino");
  assert.equal(decideRoomIntentProgress(high, { x: 220, mode: "walk", sleeping: false, level: -1 }, 100).kind, "keep_walking", "in volo non è ancora arrivato");
  assert.equal(decideRoomIntentProgress(high, { x: 220, mode: "walk", sleeping: false, level: 2 }, 100).kind, "start_cushion");
  const ok = { sleeping: false, inGame: false, mustGiveName: false, modalOpen: false, mode: "sit", onPet: false };
  assert.ok(canTriggerRoomHotspot(ok));
  for (const mode of ["nap", "session", "eat", "held"]) assert.ok(!canTriggerRoomHotspot({ ...ok, mode }), `non parte in ${mode}`);
}

// 5. Portafortuna: il primo cuore perso torna, uno solo per partita
{
  const play = (lucky: boolean) => {
    let sess = startSession("riporto", 390, 195, lucky);
    let petX = 195;
    const events: SessionEvent[] = [];
    const hearts: number[] = [];
    for (let i = 0; i < 75 * 30 && sess.phase !== "done"; i++) {
      if (sess.phase === "throw" && i % 20 === 0) sess.tap = { x: 60, h: 4 }; // lancia, ma non la riprende mai
      const tick = stepSession(sess, 1 / 30, 390, petX, 1, { min: 58, max: 332 }, { petW: 86, pointer: { x: 60 + (i % 3), h: 4, age: 0 } });
      sess = tick.sess;
      events.push(...tick.events);
      if (tick.events.includes("miss")) hearts.push(sess.vite);
      petX += Math.sign(tick.targetX - petX) * Math.min(Math.abs(tick.targetX - petX), tick.speed / 30);
    }
    return { sess, events, hearts };
  };
  const plain = play(false), lucky = play(true);
  assert.deepEqual(plain.hearts, [2, 1, 0], "senza portafortuna: tre errori e si perde");
  assert.deepEqual(lucky.hearts, [VITE_MAX, 2, 1, 0], "con il portafortuna: il primo errore non costa cuori");
  assert.equal(lucky.events.filter((e) => e === "saved").length, 1, "salva una volta sola");
  assert.equal(lucky.sess.scudo, false);
  assert.ok(sessionLine("riporto", "saved", lucky.sess), "lo dice a chi gioca");
  assert.equal(startSession("bagno", 390, 195, true).scudo, undefined, "in bagno niente portafortuna");
}
console.log("✓ Test regali del Legame OK: effetto e attesa, suggerimento, tocco su telefono e PC, arrivo, portafortuna.");
