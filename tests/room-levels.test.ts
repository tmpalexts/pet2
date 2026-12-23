// La stanza su tre piani: misure sensate su ogni schermo, oggetti e regali appoggiati e raggiungibili, tocchi al piano giusto.
import assert from "node:assert/strict";
import { footY, giftSpots, hitLevel, hopAt, landingLevel, levelOf, makeHop, objectPlaces, roomLevels, routeStep, seaSeatX } from "../client/src/engine/roomLevels";
import { groundYFor } from "../client/src/engine/roomLayout";
import { computePetWidth } from "../client/src/engine/scale";
import { giftRects } from "../client/src/features/bond/decorSpots";
import { WORLD_OBJECT_SIZE } from "../shared/homeWorld";

const SCREENS = [[320, 568, false], [360, 740, false], [390, 844, false], [430, 932, false], [768, 1024, false], [1024, 768, true], [1366, 768, true], [1440, 900, true], [1920, 1080, true],
  /* finestre basse e telefono girato: si taglia il soffitto del dipinto, non i mobili */
  [844, 390, true], [932, 430, true], [1024, 560, true], [1280, 600, true], [1366, 650, true], [1440, 600, true], [1920, 700, true]] as const;

for (const [W, H, wide] of SCREENS) {
  const at = `${W}x${H}`;
  const petW = computePetWidth(W, H), gY = groundYFor(W, H, wide);
  const levels = roomLevels(W, H, wide, petW);
  assert.equal(levels.length, 2, `${at}: due panche`);
  const [low, high] = levels as [typeof levels[0], typeof levels[0]];
  assert.ok(low.y0 < gY - 39 && high.y1 < Math.max(low.y0, low.y1) - 10, `${at}: tappeto, panca bassa, panca alta`);
  assert.ok(high.y0 > petW * 1.5, `${at}: sulla panca alta il peluche ci sta tutto`);
  for (const l of levels) {
    assert.ok(l.x0 >= 0 && l.x1 <= W && l.min <= l.max && l.min >= l.x0 && l.max <= l.x1 && l.depth < 1, `${at}: panca ${l.id} dentro lo schermo`);
    const mid = (l.x0 + l.x1) / 2;
    assert.equal(hitLevel(mid, footY(l, mid, gY) + 4, levels)?.id, l.id, `${at}: tocco sulla panca ${l.id}`);
    assert.equal(landingLevel(levels, mid, footY(l, mid, gY) - 5, footY(l, mid, gY) + 2)?.id, l.id, `${at}: cadendo si posa sulla panca ${l.id}`);
  }
  assert.equal(hitLevel(W / 2, gY, levels), null, `${at}: il tappeto resta tappeto`);

  /* tazza e vaso: appoggiati, dentro la scena anche da rovesciati, senza coprire i regali */
  const places = objectPlaces(W, gY, petW, levels, wide);
  const gifts = giftRects(W, H, wide, gY, petW);
  assert.equal(giftSpots(W, gY, petW, levels, wide)?.length, gifts.length);
  for (const p of places) {
    const l = levelOf(levels, p.level)!, size = WORLD_OBJECT_SIZE[p.id], half = (size.w * petW * p.scale) / 2;
    assert.ok(p.x - half >= l.x0 - 1 && p.x + half <= l.x1 + 1, `${at}: ${p.id} tutto sulla panca`);
    assert.ok(Math.abs(p.y - footY(l, p.x, gY)) < 1, `${at}: ${p.id} appoggiato`);
    const fallenTo = p.pivot + p.dir * size.h * petW;
    assert.ok(Math.min(p.pivot, fallenTo) >= 0 && Math.max(p.pivot, fallenTo) <= W, `${at}: ${p.id} rovesciato resta in scena`);
    for (const g of gifts) if (g.level === p.level) assert.ok(p.x + half <= g.x + 6 || p.x - half >= g.x + g.w - 6, `${at}: ${p.id} e regalo ${g.gift} non si coprono`);
  }
  const sea = seaSeatX(levels, wide)!;
  assert.ok(sea >= high.min && sea <= high.max && sea < places[1]!.x, `${at}: posto per guardare il mare`);

  /* da ogni punto si arriva a ogni piano in al massimo due balzi, e la strada resta sulle panche */
  for (const goal of [{ level: 0, x: W * 0.4 }, { level: 1, x: (low.min + low.max) / 2 }, { level: 2, x: sea }] as const)
    for (const from of [0, 1, 2] as const) for (const x of [0.1, 0.5, 0.9]) {
      const here = levelOf(levels, from);
      let lv: 0 | 1 | 2 = from, px = here ? here.min + (here.max - here.min) * x : W * x, hops = 0;
      for (let i = 0; i < 6; i++) {
        const leg = routeStep(levels, lv, px, goal, petW, W);
        const on = levelOf(levels, lv);
        if (on) assert.ok(leg.walkTo >= on.min - 0.01 && leg.walkTo <= on.max + 0.01, `${at}: cammina sulla panca`);
        px = leg.walkTo;
        if (!leg.hop) break;
        const h = makeHop(levels, px, footY(on, px, gY), leg.hop.to, leg.hop.x, gY, false);
        h.t = h.dur;
        const end = hopAt(h);
        assert.ok(Math.abs(end.y - footY(levelOf(levels, leg.hop.to), end.x, gY)) < 0.5, `${at}: il balzo finisce con le zampe a posto`);
        assert.ok(Math.abs(h.x1 - h.x0) <= petW * 2.4, `${at}: balzo credibile (${Math.abs(h.x1 - h.x0).toFixed(0)} px, piano ${lv}→${leg.hop.to})`);
        lv = leg.hop.to; px = end.x; hops++;
      }
      assert.ok(lv === goal.level && hops <= 2, `${at}: da ${from} a ${goal.level} (${hops} balzi)`);
    }
}

/* schermo minuscolo: non c'è spazio per le panche, tutto resta sul tappeto */
{
  const W = 667, H = 340, petW = computePetWidth(W, H), gY = groundYFor(W, H, true);
  assert.deepEqual(roomLevels(W, H, true, petW), []);
  assert.ok(objectPlaces(W, gY, petW, [], true).every((p) => p.level === 0 && p.y === gY));
  assert.ok(giftRects(W, H, true, gY, petW).every((g) => g.level === 0));
  assert.equal(seaSeatX([], true), null);
  assert.equal(routeStep([], 0, 100, { level: 2, x: 300 }, petW, W).hop, null, "senza panche non salta da nessuna parte");
}
console.log("✓ Test stanza su tre piani OK: misure, oggetti, regali, tocchi, percorsi.");
