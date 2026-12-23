// La corda del gioco «Corda»: una catenella di punti con la gravità, tenuta da un capo o da tutti e due.
// La lunghezza non cambia mai, quindi il disegno si piega ma non si stira. Puro: niente DOM, niente orologio.

export interface Pt { x: number; y: number }
export interface Rope { p: Pt[]; prev: Pt[]; /** capo in bocca e capo in mano, quando sono tenuti */ a: Pt | null; b: Pt | null }
export interface RopePins {
  /** dove lo tiene il peluche */
  mouth: Pt | null;
  /** dove lo tieni tu */
  hand: Pt | null;
  /** quota del pavimento (y cresce verso il basso) */
  floor: number;
  /** lunghezza totale */
  len: number;
}

/** Misure in larghezze del peluche: lunghezza e altezza del disegno (`corda.webp`, 760×163). */
export const ROPE_LEN = 1.5;
export const ROPE_THICK = (ROPE_LEN * 163) / 760;
const LINKS = 14;
/* si tiene appena dentro ai due capi: di qua c'è la frangia */
const BITE = 1, GRIP = LINKS - 1;
/** Da qui in poi la corda è fuori dalla bocca: la frangia resta fra i denti. */
export const BITE_AT = BITE / LINKS;
const STEP = 1 / 120;
/* distanza minima fra una maglia e la seconda dopo di lei: 2 = dritta */
const STIFF = 1.86;
/* e fra una maglia e la sesta dopo di lei: fa curve larghe e non si arrotola ad anello */
const ARC = 6, ARC_MIN = 4.6;

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const toward = (from: Pt, to: Pt, max: number): Pt => {
  const d = dist(from, to);
  return d <= max || d === 0 ? { ...to } : { x: from.x + ((to.x - from.x) * max) / d, y: from.y + ((to.y - from.y) * max) / d };
};

/** Appesa alla mano, con il resto appoggiato a terra. */
export function createRope(hand: Pt, len: number, floor: number): Rope {
  const seg = len / LINKS;
  const p = Array.from({ length: LINKS + 1 }, (_, i): Pt => {
    const down = hand.y + (LINKS - i) * seg;
    return { x: hand.x + Math.max(0, down - floor) + Math.sin(i / 3) * seg * 0.3, y: Math.min(floor, down) }; /* mai dritta come un palo: cederebbe verso l'alto */
  });
  measure(p, seg, null, hand);
  return { p, prev: p.map((q) => ({ ...q })), a: null, b: { ...hand } };
}

/** Riporta ogni maglia alla sua misura partendo dal capo tenuto; se sono due, l'ultima passata parte dalla bocca. */
function measure(p: Pt[], seg: number, a: Pt | null, b: Pt | null): void {
  const link = (i: number, from: number) => {
    const q = p[i]!, o = p[from]!, d = dist(q, o) || 1e-6;
    p[i] = { x: o.x + ((q.x - o.x) * seg) / d, y: o.y + ((q.y - o.y) * seg) / d };
  };
  const last = p.length - 1;
  const from = (at: number, pin: Pt | null) => {
    if (pin) p[at] = { ...pin };
    for (let i = at + 1; i <= last; i++) link(i, i - 1);
    for (let i = at - 1; i >= 0; i--) link(i, i + 1);
  };
  const back = () => from(GRIP, b), forth = () => from(BITE, a);
  if (a && b) for (let k = 0; k < 6; k++) { back(); forth(); }
  else if (a) forth();
  else back();
}

/** Tiene insieme le maglie dividendo la correzione fra le due vicine; il cordone è grosso e non si piega a gomito. */
function relax(p: Pt[], seg: number, a: Pt | null, b: Pt | null, floor: number): void {
  const held = (i: number) => (i === BITE && a !== null) || (i === GRIP && b !== null);
  const pull = (i: number, j: number, want: number, k: number) => {
    const q = p[i]!, o = p[j]!, d = dist(q, o) || 1e-6;
    const wi = held(i) ? 0 : 1, wj = held(j) ? 0 : 1;
    if (wi + wj === 0) return;
    const f = ((d - want) / d) * k / (wi + wj), dx = (o.x - q.x) * f, dy = (o.y - q.y) * f;
    p[i] = { x: q.x + dx * wi, y: q.y + dy * wi };
    p[j] = { x: o.x - dx * wj, y: o.y - dy * wj };
  };
  for (let k = 0; k < 14; k++) {
    if (a) p[BITE] = { ...a };
    if (b) p[GRIP] = { ...b };
    for (let i = 0; i < p.length - 1; i++) pull(i, i + 1, seg, 1);
    for (let i = 0; i < p.length - 2; i++) if (dist(p[i]!, p[i + 2]!) < seg * STIFF) pull(i, i + 2, seg * STIFF, 0.5);
    for (let i = 0; i < p.length - ARC; i++) if (dist(p[i]!, p[i + ARC]!) < seg * ARC_MIN) pull(i, i + ARC, seg * ARC_MIN, 0.25);
    for (const q of p) if (q.y > floor) q.y = floor;
  }
}

export function stepRope(r: Rope, dt: number, { mouth, hand, floor, len }: RopePins): Rope {
  const seg = len / LINKS;
  /* il telefono è stato girato o il peluche è cambiato di taglia: si ricomincia */
  if (Math.abs(dist(r.p[0]!, r.p[1]!) - seg) > seg * 0.2) return createRope(hand ?? r.p[LINKS]!, len, floor);
  const n = Math.max(1, Math.min(8, Math.round(dt / STEP)));
  const p = r.p.map((q) => ({ ...q })), prev = r.prev.map((q) => ({ ...q }));
  let a = r.a, b = r.b;
  const reach = len * 9 * STEP; /* un capo afferrato arriva in un attimo, senza teletrasporto */
  for (let k = 0; k < n; k++) {
    a = mouth ? toward(a ?? p[BITE]!, mouth, reach) : null;
    b = hand ? toward(b ?? p[GRIP]!, hand, reach) : null;
    /* più lontano di così la corda non arriva: resta tesa verso la mano */
    if (a && b) b = toward(a, b, seg * (GRIP - BITE) * 0.995);
    for (let i = 0; i < p.length; i++) {
      const q = p[i]!, o = prev[i]!, low = q.y >= floor - 0.5;
      const vx = (q.x - o.x) * (low ? 0.8 : 0.985), vy = (q.y - o.y) * 0.985;
      prev[i] = { ...q };
      p[i] = { x: q.x + vx, y: Math.min(floor, q.y + vy + len * 15 * STEP * STEP) };
    }
    relax(p, seg, a, b, floor);
  }
  measure(p, seg, a, b);
  return { p, prev, a, b };
}

export const ropeLength = (r: Rope): number => r.p.slice(1).reduce((s, q, i) => s + dist(q, r.p[i]!), 0);

/** Curva morbida per i punti, a passi uguali: dove va ogni fettina del disegno e come è girata. */
export function ropeSlices(r: Rope, n: number): (Pt & { rot: number })[] {
  const p = r.p, last = p.length - 1;
  const at = (u: number): Pt => {
    const f = Math.min(last - 1e-6, Math.max(0, u * last)), i = Math.floor(f), t = f - i;
    const [q0, q1, q2, q3] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(last, i + 2)]!];
    const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
    return { x: c(q0.x, q1.x, q2.x, q3.x), y: c(q0.y, q1.y, q2.y, q3.y) };
  };
  return Array.from({ length: n }, (_, i) => {
    const m = at((i + 0.5) / n), a = at(i / n), b = at((i + 1) / n);
    return { ...m, rot: Math.atan2(b.y - a.y, b.x - a.x) };
  });
}

/** La foto della corda a fettine, ognuna girata lungo la curva: grandezza sempre uguale, niente stiramenti. */
export function drawRope(ctx: CanvasRenderingContext2D, img: HTMLImageElement, shadow: CanvasImageSource, r: Rope, len: number, groundY: number, bitten: boolean): void {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (iw <= 0) return;
  const xs = r.p.map((q) => q.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const high = groundY - Math.max(...r.p.map((q) => q.y));
  const w = Math.max(len * 0.3, x1 - x0 + len * 0.12), alpha = ctx.globalAlpha;
  ctx.globalAlpha = 0.55 * Math.max(0.25, 1 - high / len);
  ctx.drawImage(shadow, (x0 + x1 - w) / 2, groundY - len * 0.035, w, len * 0.09);
  ctx.globalAlpha = alpha;
  const n = 56, k = len / iw, step = iw / n, lap = 1.5 / k;
  ropeSlices(r, n).forEach((q, i) => {
    if (bitten && (i + 0.5) / n < BITE_AT) return;
    const sx = Math.max(0, i * step - lap), sw = Math.min(iw, (i + 1) * step + lap) - sx;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(q.rot);
    ctx.drawImage(img, sx, 0, sw, ih, (sx - (i + 0.5) * step) * k, (-ih / 2) * k, sw * k, ih * k);
    ctx.restore();
  });
}
