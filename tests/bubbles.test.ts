// I fumetti: mai fuori dallo schermo, mai sopra il peluche, la scheda, i pulsanti o il riquadro del gioco; durata in base al testo.
import assert from "node:assert/strict";
import { bubbleMs, placeBubble, topPanel, type Box, type BubbleSide } from "../client/src/features/scene/bubbles";

const meet = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;

/* le cinque misure del piano: scheda, pulsanti e barra in basso come stanno davvero sullo schermo */
const SCREENS = [
  { w: 320, h: 640, card: { x: 12, y: 10, w: 244, h: 69 }, buttons: { x: 264, y: 10, w: 44, h: 96 }, nav: { x: 12, y: 560, w: 296, h: 70 }, pet: 66 },
  { w: 390, h: 844, card: { x: 12, y: 10, w: 262, h: 69 }, buttons: { x: 282, y: 10, w: 96, h: 44 }, nav: { x: 12, y: 760, w: 366, h: 74 }, pet: 80 },
  { w: 844, h: 390, card: { x: 12, y: 10, w: 304, h: 69 }, buttons: { x: 736, y: 10, w: 96, h: 44 }, nav: { x: 202, y: 306, w: 440, h: 74 }, pet: 66 },
  { w: 1280, h: 800, card: { x: 12, y: 10, w: 304, h: 69 }, buttons: { x: 1172, y: 10, w: 96, h: 44 }, nav: { x: 420, y: 716, w: 440, h: 74 }, pet: 110 },
  { w: 1920, h: 1080, card: { x: 12, y: 10, w: 304, h: 69 }, buttons: { x: 1812, y: 10, w: 96, h: 44 }, nav: { x: 740, y: 996, w: 440, h: 74 }, pet: 130 },
];

let cases = 0;
for (const s of SCREENS) for (const game of [false, true]) {
  const buttonsEdge = { left: s.buttons.x, bottom: s.buttons.y + s.buttons.h };
  const p = topPanel(s.w, { right: s.card.x + s.card.w, bottom: s.card.y + s.card.h }, buttonsEdge, 400);
  const panel: Box = { x: p.left, y: p.top, w: p.width, h: 104 };
  assert.ok(panel.x >= 0 && panel.x + panel.w <= s.w, `${s.w}: riquadro del gioco dentro lo schermo`);
  assert.ok(!meet(panel, s.card) && !meet(panel, s.buttons), `${s.w}: riquadro del gioco lontano da scheda e pulsanti`);
  const avoid = [s.card, s.buttons, s.nav, ...(game ? [panel] : [])];
  const free = Math.max(s.card.y + s.card.h, s.buttons.y + s.buttons.h, game ? panel.y + panel.h : 0);
  for (const size of [{ w: 70, h: 38 }, { w: Math.min(s.w * 0.84, 272), h: 96 }]) {
    /* testa del peluche: dal ripiano più alto (c'è posto per un fumetto sopra o accanto) fino a terra */
    for (let y = Math.max(free + 8, s.h * 0.3); y <= s.nav.y - s.pet; y += 12) {
      let prev: BubbleSide | null = null;
      for (let x = 8; x + s.pet <= s.w - 8; x += 6) {
        const pet: Box = { x, y, w: s.pet, h: s.pet };
        const at = placeBubble({ stage: s, size, pet, avoid, prev });
        const box: Box = { x: at.x, y: at.y, ...size };
        const where = `${s.w}x${s.h}${game ? " gioco" : ""} fumetto ${size.w} peluche ${x},${Math.round(y)} → ${at.side} ${Math.round(at.x)},${Math.round(at.y)}`;
        assert.ok(at.x >= 8 && at.y >= 8 && at.x + size.w <= s.w - 7.9 && at.y + size.h <= s.h - 7.9, `mai fuori: ${where}`);
        const room = y - 18 - size.h >= free; /* sopra la testa c'è posto: allora non copre niente */
        if (room) assert.ok(!meet(box, pet) && !avoid.some((b) => meet(box, b)), `non copre niente: ${where}`);
        prev = at.side; cases++;
      }
    }
  }
}
assert.ok(cases > 5_000, "provate davvero tante posizioni");

/* Fermo nello stesso punto non saltella: dato il lato di prima, resta lì. */
{
  const s = SCREENS[1]!, pet: Box = { x: 150, y: 420, w: 80, h: 80 }, size = { w: 272, h: 96 };
  const first = placeBubble({ stage: s, size, pet, avoid: [s.card, s.buttons, s.nav] });
  assert.equal(first.side, "sopra", "di norma sta sopra la testa");
  for (let i = 0; i < 20; i++) assert.equal(placeBubble({ stage: s, size, pet: { ...pet, x: pet.x + (i % 2), y: pet.y + (i % 3) }, avoid: [s.card, s.buttons, s.nav], prev: first.side }).side, "sopra");
}

/* Sul ripiano alto del telefono in orizzontale sopra non c'è posto: si mette accanto e non copre né la scheda né il peluche. */
{
  const s = SCREENS[2]!, pet: Box = { x: 230, y: 92, w: 66, h: 66 }, size = { w: 272, h: 96 };
  const at = placeBubble({ stage: s, size, pet, avoid: [s.card, s.buttons, s.nav] });
  assert.ok(at.side !== "sopra" && !meet({ x: at.x, y: at.y, ...size }, s.card) && !meet({ x: at.x, y: at.y, ...size }, pet));
}

/* In orizzontale basso il fumetto usa il lato libero del tunnel, non lo copre. */
{
  const tunnel: Box = { x: 465.9, y: 145.8, w: 216, h: 90.9 };
  const avoid: Box[] = [
    { x: 222, y: 10, w: 400, h: 126 },
    tunnel,
    { x: 12, y: 9.6, w: 147.6, h: 32.7 },
    { x: 736, y: 9.6, w: 96, h: 44 },
    { x: 202, y: 274.8, w: 440, h: 74 },
  ];
  const size = { w: 272, h: 55.875 }, pet: Box = { x: 545, y: 104, w: 58, h: 130 };
  const at = placeBubble({ stage: { w: 844, h: 360 }, size, pet, avoid });
  assert.ok(!meet({ x: at.x, y: at.y, ...size }, tunnel), "il fumetto non copre il tunnel negli schermi bassi");
}

/* Durata: mai meno del richiesto, più lunga con il testo, mai infinita. */
assert.equal(bubbleMs("Miao!", 3800), 3800);
assert.ok(bubbleMs("x".repeat(90), 3000) > bubbleMs("x".repeat(50), 3000), "un testo lungo resta di più");
assert.equal(bubbleMs("x".repeat(500), 3000), 9000);
assert.equal(bubbleMs("Ciao", 12_000), 12_000, "se chi parla chiede di più, si rispetta");

console.log(`bubbles OK (${cases} posizioni)`);
