// I fumetti: dove si mettono e quanto restano. Puro: solo numeri, nessun DOM.

export interface Box { x: number; y: number; w: number; h: number }
export type BubbleSide = "sopra" | "destra" | "sinistra" | "sotto";

/** Distanza dal bordo dello schermo e dal peluche. */
const EDGE = 8, GAP = 18;
/** Quanto conviene restare dal lato in cui si è già, in pixel quadrati: evita che il fumetto saltelli. */
const STAY = 900;

function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Angolo in alto a sinistra del fumetto. Di norma sta sopra la testa; se lì ci sono la scheda, i pulsanti o il riquadro
 * del gioco (`avoid`) si sposta di lato, accanto al peluche o sotto: dove copre meno. Non esce mai dallo schermo.
 */
export function placeBubble(o: { stage: { w: number; h: number }; size: { w: number; h: number }; pet: Box; avoid: readonly Box[]; prev?: BubbleSide | null }): { x: number; y: number; side: BubbleSide } {
  const { stage, size, pet, avoid } = o;
  const maxX = Math.max(EDGE, stage.w - size.w - EDGE), maxY = Math.max(EDGE, stage.h - size.h - EDGE);
  const mid = pet.x + pet.w / 2, up = pet.y - GAP - size.h, beside = pet.y + pet.h * 0.3 - size.h / 2;
  /* sopra resta agganciato al peluche: può scorrere di lato solo finché gli sta ancora sulla testa */
  const reach = (size.w + pet.w) / 2;
  const slides = avoid.flatMap((b) => [b.x + b.w + EDGE, b.x - EDGE - size.w]).filter((x) => x >= EDGE && x <= maxX && Math.abs(x + size.w / 2 - mid) < reach);
  const spots: { side: BubbleSide; x: number; y: number; cost: number }[] = [
    { side: "sopra", x: mid - size.w / 2, y: up, cost: 0 },
    ...slides.map((x) => ({ side: "sopra" as const, x, y: up, cost: 60 + Math.abs(x + size.w / 2 - mid) })),
    { side: "destra", x: pet.x + pet.w + GAP / 2, y: beside, cost: 400 },
    { side: "sinistra", x: pet.x - GAP / 2 - size.w, y: beside, cost: 401 },
    { side: "sotto", x: mid - size.w / 2, y: pet.y + pet.h + GAP / 2, cost: 700 },
  ];
  /* Su uno schermo basso le posizioni intorno al peluche possono tutte essere
     occupate (guida, tunnel, dock). Proviamo anche i lati liberi dei riquadri:
     così un fumetto non finisce per coprire il tunnel per manca di alternative. */
  spots.push(...avoid.flatMap((b): { side: BubbleSide; x: number; y: number; cost: number }[] => [
    { side: "destra", x: b.x + b.w + EDGE, y: b.y, cost: 450 },
    { side: "sinistra", x: b.x - EDGE - size.w, y: b.y, cost: 451 },
    { side: "sopra", x: b.x, y: b.y - EDGE - size.h, cost: 452 },
    { side: "sotto", x: b.x, y: b.y + b.h + EDGE, cost: 453 },
  ]).filter((s) => s.x >= EDGE && s.x <= maxX && s.y >= EDGE && s.y <= maxY));
  let best = spots[0]!, least = Infinity;
  for (const s of spots) {
    s.x = Math.min(maxX, Math.max(EDGE, s.x)); s.y = Math.min(maxY, Math.max(EDGE, s.y));
    const box = { x: s.x, y: s.y, w: size.w, h: size.h };
    const cost = s.cost - (s.side === o.prev ? STAY : 0) + overlap(box, pet) * 2 + avoid.reduce((sum, b) => sum + overlap(box, b), 0) * 3;
    if (cost < least) { least = cost; best = s; }
  }
  return { x: best.x, y: best.y, side: best.side };
}

/** Quanto resta un fumetto: almeno il tempo chiesto, e mai meno di quanto serve a un bambino per leggerlo. */
export function bubbleMs(text: string, asked: number): number {
  return Math.max(asked, Math.min(9000, 900 + text.length * 60));
}

/**
 * Dove sta il riquadro del gioco: fra la scheda (`card`, a sinistra) e i pulsanti (`buttons`, a destra) se c'è posto,
 * altrimenti sotto a tutti e due.
 */
export function topPanel(stageW: number, card: { right: number; bottom: number }, buttons: { left: number; bottom: number }, want: number): { left: number; width: number; top: number } {
  const lo = card.right + 12, hi = buttons.left - 12;
  if (hi - lo >= Math.min(want, 300)) {
    const width = Math.min(want, hi - lo);
    /* al centro dello schermo se ci sta, se no al centro dello spazio libero */
    const left = Math.min(hi - width, Math.max(lo, stageW / 2 - width / 2));
    return { left, width, top: 10 };
  }
  const width = Math.min(want, stageW - 24);
  return { left: (stageW - width) / 2, width, top: Math.max(card.bottom, buttons.bottom) + 8 };
}
