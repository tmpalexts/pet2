// Motore professionale degli anelli emozionali e dei bisogni (v16).
// Disegnato su canvas 2D a 60 fps: usa sprite di alone luminoso pre-renderizzati
// in cache (niente shadowBlur costoso a ogni frame) e particelle procedurali
// deterministiche (zero allocazioni per fotogramma).

export type RingStyleId =
  | "emotion" | "aura" | "needs" | "bond" | "sleep" | "combo"
  | "auto"
  | "natale" | "capodanno" | "halloween" | "pasqua" | "sanvalentino"
  | "primavera" | "estate" | "autunno" | "inverno";

export type ConcreteRingStyleId = Exclude<RingStyleId, "auto">;

export const RING_STYLES: { id: RingStyleId; name: string; desc: string; emoji: string }[] = [
  { id: "emotion", name: "Aura Emozione", desc: "Anello brillante del colore dell'umore, scie luminose e piccole particelle che si muovono.", emoji: "🌈" },
  { id: "aura", name: "Alone Morbido", desc: "Una nuvoletta di luce soffusa attorno al corpo, senza linee dure: delicata e rilassante.", emoji: "🫧" },
  { id: "needs", name: "Anelli dei Bisogni", desc: "Tre archi concentrici per Sazietà, Felicità ed Energia che si riempiono come i quadranti di un orologio.", emoji: "📊" },
  { id: "bond", name: "Cerchio del Legame", desc: "Doppio anello oro e rosa con battito cardiaco e cuoricini che orbitano attorno al pet.", emoji: "💞" },
  { id: "sleep", name: "Sogni Notturni", desc: "Alone indaco e viola con mezzelune e stelline che brillano piano, perfetto anche per la nanna.", emoji: "🌙" },
  { id: "combo", name: "Emozione + Bisogni", desc: "Combina l'aura emotiva esterna con i tre archi sottili dei bisogni più vicini al pet.", emoji: "✨" },
  { id: "auto", name: "Automatico (Stagioni & Feste)", desc: "Sceglie da solo il cerchio giusto seguendo il periodo dell'anno e le festività: Natale, Capodanno, San Valentino, Pasqua, Halloween e le quattro stagioni.", emoji: "🗓️" },
  { id: "natale", name: "Natale Magico", desc: "Ghirlanda verde e rossa con palline di Natale, abeti in miniatura e fiocchi di neve che brillano attorno al pet.", emoji: "🎄" },
  { id: "capodanno", name: "Capodanno & Fuochi", desc: "Anello dorato e viola festoso con fuochi d'artificio, coriandoli brillanti e scintille dorate.", emoji: "🎆" },
  { id: "halloween", name: "Halloween Notte", desc: "Lucine arancio e viola con zucche sorridenti, fantasmini simpatici e piccole stelle magiche.", emoji: "🎃" },
  { id: "pasqua", name: "Pasqua Primaverile", desc: "Pastelli rosa, celeste e giallo con uova decorate, tulipani e fiori delicati che orbitano piano.", emoji: "🐣" },
  { id: "sanvalentino", name: "San Valentino", desc: "Anello cuore rosa corallo con cuoricini romantici, scintille dolci e un alone caldo e affettuoso.", emoji: "💘" },
  { id: "primavera", name: "Primavera in Fiore", desc: "Anello verde tenero e rosa ciliegia con fiorellini a cinque petali che sbocciano in cerchio.", emoji: "🌸" },
  { id: "estate", name: "Sole d'Estate", desc: "Giallo sole, turchese del mare e piccole stelle marine per un'estate luminosa e allegra.", emoji: "☀️" },
  { id: "autunno", name: "Foglie d'Autunno", desc: "Toni ambra, arancio e terracotta con foglioline che danzano dolcemente nella brezza.", emoji: "🍂" },
  { id: "inverno", name: "Inverno Cristallino", desc: "Azzurro ghiaccio, argento e bianco con fiocchi di neve di cristallo che turbinano leggeri.", emoji: "❄️" },
];

/* Domenica di Pasqua (algoritmo gregoriano di Meeus/Jones/Butcher): tutto in orario locale, senza dipendenze. */
export function easterSundayOf(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = marzo, 4 = aprile
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/* Quale tema concreto usa la modalità Automatico per la data indicata (default: oggi). */
export function autoThemeForDate(date: Date = new Date()): ConcreteRingStyleId {
  const y = date.getFullYear();
  const m = date.getMonth() + 1; // 1..12
  const d = date.getDate();
  if (m === 12 && d >= 28) return "capodanno";
  if (m === 1 && d <= 6) return "capodanno";
  if (m === 12 && d <= 27) return "natale";
  // Pasqua: dalla domenica 14 giorni prima fino a 3 giorni dopo la domenica di Pasqua
  const easter = easterSundayOf(y);
  const startPasqua = new Date(y, easter.getMonth(), easter.getDate() - 14).getTime();
  const endPasqua = new Date(y, easter.getMonth(), easter.getDate() + 4).getTime();
  const nowMs = new Date(y, m - 1, d, 12).getTime();
  if (nowMs >= startPasqua && nowMs < endPasqua) return "pasqua";
  if (m === 2 && d >= 8 && d <= 14) return "sanvalentino";
  if ((m === 10 && d >= 24) || (m === 11 && d === 1)) return "halloween";
  if ((m === 3 && d >= 20) || m === 4 || m === 5 || (m === 6 && d <= 20)) return "primavera";
  if ((m === 6 && d >= 21) || m === 7 || m === 8 || (m === 9 && d <= 21)) return "estate";
  if ((m === 9 && d >= 22) || m === 10 || (m === 11 && d >= 2)) return "autunno";
  return "inverno";
}

export function resolveRingStyle(style: RingStyleId, date?: Date): ConcreteRingStyleId {
  return style === "auto" ? autoThemeForDate(date || new Date()) : style;
}

export function isRingStyleId(value: unknown): value is RingStyleId {
  return typeof value === "string" && RING_STYLES.some((s) => s.id === value);
}

export interface RingDrawOptions {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  w: number;
  h: number;
  now: number;
  emotion: string;
  emotionSince: number;
  intensity: number;      // 0..1 emozione
  satiety: number;        // 0..100 (valori già smussati dal chiamante)
  happiness: number;      // 0..100
  energy: number;         // 0..100
  style: RingStyleId;
  date?: Date;             // data per la risoluzione dello stile "auto" (default: oggi)
  glow: number;           // 0.5..1.6 intensità alone
  particles: boolean;
  badge: boolean;
  showRing: boolean;
  foodIcon: string;
  reducedMotion: boolean;
}

const PALETTE: Record<string, { ring: string; ring2: string; icon: string; dash: number[]; speed: number }> = {
  arrabbiata: { ring: "#e11d48", ring2: "#fb923c", icon: "💢", dash: [], speed: 90 },
  amore: { ring: "#ec4899", ring2: "#f9a8d4", icon: "💗", dash: [], speed: 26 },
  felice: { ring: "#f59e0b", ring2: "#fde047", icon: "✨", dash: [14, 7], speed: 44 },
  triste: { ring: "#475569", ring2: "#60a5fa", icon: "💧", dash: [6, 8], speed: 14 },
  spaventata: { ring: "#7c3aed", ring2: "#c4b5fd", icon: "💦", dash: [3, 6], speed: 110 },
  annoiata: { ring: "#64748b", ring2: "#cbd5e1", icon: "🥱", dash: [5, 9], speed: 10 },
  affamata: { ring: "#ea580c", ring2: "#fbbf24", icon: "🐟", dash: [10, 6], speed: 52 },
  assonnata: { ring: "#4f46e5", ring2: "#a5b4fc", icon: "💤", dash: [12, 8], speed: 10 },
  serena: { ring: "#10b981", ring2: "#6ee7b7", icon: "🐾", dash: [], speed: 18 },
  dorme: { ring: "#6366f1", ring2: "#c7d2fe", icon: "🌙", dash: [2, 7], speed: 7 },
};

function pal(emotion: string) {
  return PALETTE[emotion] || PALETTE.serena!;
}

/* ---------- sprite di alone luminoso cached ---------- */
const glowCache = new Map<string, HTMLCanvasElement>();
function glowSprite(color: string): HTMLCanvasElement {
  const hit = glowCache.get(color);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 192;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(96, 96, 14, 96, 96, 96);
    grad.addColorStop(0, hexToRgba(color, 0.0));
    grad.addColorStop(0.42, hexToRgba(color, 0.06));
    grad.addColorStop(0.68, hexToRgba(color, 0.32));
    grad.addColorStop(0.84, hexToRgba(color, 0.16));
    grad.addColorStop(1, hexToRgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 192, 192);
  }
  glowCache.set(color, c);
  return c;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((x) => x + x).join("") : clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/* ---------- piccoli disegni vettoriali (cuore, stella, luna) ---------- */
function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.36);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.3, x - s * 0.56, y - s * 1.05, x, y - s * 0.46);
  ctx.bezierCurveTo(x + s * 0.56, y - s * 1.05, x + s * 1.1, y - s * 0.3, x, y + s * 0.36);
  ctx.closePath();
}

function star4Path(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
}

function moonPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.42);
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 0.32, Math.PI * 1.72, false);
  ctx.bezierCurveTo(r * 0.42, r * 0.58, r * 0.42, -r * 0.62, Math.cos(Math.PI * 0.32) * r, Math.sin(Math.PI * 0.32) * r);
  ctx.closePath();
  ctx.restore();
}

function drawSoftHalo(ctx: CanvasRenderingContext2D, color: string, cx: number, cy: number, rx: number, ry: number, alpha: number) {
  const sprite = glowSprite(color);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.restore();
}

function drawMotesOnEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  tSec: number,
  speed: number,
  color: string,
  radius: number,
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = (i * 2.39996) % (Math.PI * 2);
    const a = seed + tSec * speed * (i % 2 === 0 ? 1 : -0.75);
    const wob = 1 + Math.sin(tSec * 1.7 + i * 1.9) * 0.06;
    const x = cx + Math.cos(a) * rx * wob;
    const y = cy + Math.sin(a) * ry * wob;
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(tSec * 2.4 + i * 2.1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.85 + 0.3 * Math.cos(tSec * 3 + i)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- singoli stili ---------- */

function drawEmotionStyle(o: RingDrawOptions, outer: boolean) {
  const { ctx, now } = o;
  const t = now / 1000;
  const meta = pal(o.emotion);
  const breathe = o.reducedMotion ? 1 : 1 + Math.sin(t * (o.emotion === "arrabbiata" ? 7 : 2.4)) * (0.02 + o.intensity * 0.03);
  const baseRx = o.w * (outer ? 0.52 : 0.48) + (outer ? 15 : 10);
  const baseRy = o.h * (outer ? 0.5 : 0.46) + (outer ? 14 : 10);
  const rx = baseRx * breathe;
  const ry = baseRy * breathe;

  drawSoftHalo(ctx, meta.ring, o.cx, o.cy, rx * 1.45, ry * 1.38, (0.55 + o.intensity * 0.45) * o.glow);

  ctx.save();
  ctx.lineCap = "round";
  // Anello esterno con gradiente che ruota lentamente attorno all'ellisse
  const ang = o.reducedMotion ? 0 : t * 0.55;
  const gx = Math.cos(ang) * rx;
  const gy = Math.sin(ang) * ry;
  const grad = ctx.createLinearGradient(o.cx - gx, o.cy - gy, o.cx + gx, o.cy + gy);
  grad.addColorStop(0, meta.ring2);
  grad.addColorStop(0.5, meta.ring);
  grad.addColorStop(1, meta.ring2);

  // Sottile alone bianco di separazione: fa risaltare i colori sulla stanza chiara
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 6.5 + o.intensity * 2;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = o.emotion === "serena" ? 0.8 : 0.96;
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3 + o.intensity * 2.2;
  ctx.setLineDash(meta.dash);
  ctx.lineDashOffset = o.reducedMotion ? 0 : -(t * meta.speed * 0.45);
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Anello interno sottile a tratto pieno, leggermente contro-rotante in scala
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = meta.ring2;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx - 4.5, ry - 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Indicatore di intensità emotiva: arco luminoso superiore
  if (o.intensity > 0.08) {
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = meta.ring;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, rx + 5, ry + 5, 0, -Math.PI / 2 - Math.PI * o.intensity, -Math.PI / 2);
    ctx.stroke();
  }

  // Piccole particelle specifiche dell'emozione lungo l'orbita
  if (o.particles && !o.reducedMotion) {
    if (o.emotion === "amore") {
      for (let i = 0; i < 4; i++) {
        const a = t * 0.65 + i * (Math.PI / 2);
        const px = o.cx + Math.cos(a) * (rx + 4);
        const py = o.cy + Math.sin(a) * (ry + 4);
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3 + i);
        ctx.fillStyle = i % 2 === 0 ? "#ec4899" : "#f43f5e";
        heartPath(ctx, px, py, 4.4);
        ctx.fill();
      }
    } else if (o.emotion === "felice") {
      for (let i = 0; i < 6; i++) {
        const a = -t * 0.9 + (i * Math.PI * 2) / 6;
        const px = o.cx + Math.cos(a) * (rx + 3);
        const py = o.cy + Math.sin(a) * (ry + 3);
        ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 4 + i));
        ctx.fillStyle = "#f59e0b";
        star4Path(ctx, px, py, 4.2);
        ctx.fill();
      }
    } else if (o.emotion === "dorme" || o.emotion === "assonnata") {
      drawMotesOnEllipse(ctx, o.cx, o.cy, rx + 3, ry + 3, 5, t, 0.35, meta.ring2, 2.6);
    } else {
      drawMotesOnEllipse(ctx, o.cx, o.cy, rx + 3, ry + 3, 5, t, meta.speed / 90, meta.ring2, 2.5);
    }
  }
  ctx.restore();
}

function drawAuraStyle(o: RingDrawOptions) {
  const { ctx, now } = o;
  const t = now / 1000;
  const meta = pal(o.emotion);
  const pulse = o.reducedMotion ? 1 : 1 + Math.sin(t * 1.8) * 0.045;
  const rx = (o.w * 0.62 + 22) * pulse;
  const ry = (o.h * 0.58 + 20) * pulse;

  drawSoftHalo(ctx, meta.ring, o.cx, o.cy, rx * 1.55, ry * 1.48, 0.95 * o.glow);
  drawSoftHalo(ctx, meta.ring2, o.cx, o.cy - 3, rx * 1.15, ry * 1.12, 0.75 * o.glow);

  // Filo di luce iridescente molto sottile e sfumato
  ctx.save();
  ctx.strokeStyle = meta.ring2;
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 10]);
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.55;
  ctx.lineDashOffset = o.reducedMotion ? 0 : -t * 18;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (o.particles) {
    drawMotesOnEllipse(ctx, o.cx, o.cy, rx * 0.9, ry * 0.9, 7, o.reducedMotion ? 0 : t, 0.28, meta.ring, 2.8);
  }
}

function drawNeedsArcs(o: RingDrawOptions, inner: boolean) {
  const { ctx, now } = o;
  const t = now / 1000;
  const baseRx = o.w * 0.5 + (inner ? 12 : 20);
  const baseRy = o.h * 0.5 + (inner ? 12 : 20);
  const tracks: { value: number; color: string; color2: string; icon: string }[] = [
    { value: Math.max(0, Math.min(100, o.satiety)), color: "#f59e0b", color2: "#fbbf24", icon: o.foodIcon },
    { value: Math.max(0, Math.min(100, o.happiness)), color: "#ec4899", color2: "#f472b6", icon: "♥" },
    { value: Math.max(0, Math.min(100, o.energy)), color: "#10b981", color2: "#34d399", icon: "⚡" },
  ];

  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i]!;
    const rx = baseRx + i * 9;
    const ry = baseRy + i * 8.5;
    // Alone leggero del colore
    ctx.globalAlpha = 0.14 * o.glow;
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Binario di fondo
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "rgba(255,255,255,0.72)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Arco valore: parte dall'alto in senso orario
    const frac = Math.max(0.012, Math.min(1, tr.value / 100));
    const a0 = -Math.PI / 2 + i * 0.12;
    const a1 = a0 + Math.PI * 2 * frac;
    const grad = ctx.createLinearGradient(o.cx - rx, o.cy - ry, o.cx + rx, o.cy + ry);
    grad.addColorStop(0, tr.color2);
    grad.addColorStop(1, tr.color);
    ctx.globalAlpha = 0.97;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.ellipse(o.cx, o.cy, rx, ry, 0, a0, a1);
    ctx.stroke();

    // Pallino brillante alla punta dell'arco
    const px = o.cx + Math.cos(a1) * rx;
    const py = o.cy + Math.sin(a1) * ry;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tr.color;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Etichette tondine dei tre valori sotto l'anello, ordinate e non sovrapposte
  const legendY = o.cy + baseRy + (inner ? 14 : 24) + (o.reducedMotion ? 0 : Math.sin(t * 1.6) * 0.8);
  const gap = 34;
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i]!;
    const lx = o.cx + (i - 1) * gap;
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.arc(lx, legendY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = tr.color;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawMiniIcon(ctx, tr.icon, lx, legendY, 15);
  }
  ctx.restore();
}

function drawBondStyle(o: RingDrawOptions) {
  const { ctx, now } = o;
  const t = now / 1000;
  // Battito cardiaco: due picchi ravvicinati ogni 1.55s
  const beatPhase = (t % 1.55) / 1.55;
  const beat = o.reducedMotion ? 0
    : Math.exp(-Math.pow((beatPhase - 0.12) / 0.05, 2)) * 0.06 +
      Math.exp(-Math.pow((beatPhase - 0.26) / 0.06, 2)) * 0.04;
  const rx = (o.w * 0.52 + 16) * (1 + beat);
  const ry = (o.h * 0.5 + 15) * (1 + beat);

  drawSoftHalo(ctx, "#f43f5e", o.cx, o.cy, rx * 1.42, ry * 1.4, (0.65 + (o.happiness / 100) * 0.35) * o.glow);

  ctx.save();
  ctx.lineCap = "round";
  // Doppio anello oro + rosa che scorre in direzioni opposte
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = "#f43f5e";
  ctx.lineWidth = 3.6;
  ctx.setLineDash([18, 9]);
  ctx.lineDashOffset = o.reducedMotion ? 0 : -t * 28;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 14]);
  ctx.lineDashOffset = o.reducedMotion ? 0 : t * 34;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx + 7, ry + 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (o.particles) {
    // Cuoricini che si staccano dolcemente dall'anello e salgono (solo con animazioni non ridotte)
    const n = 5;
    for (let i = 0; i < n; i++) {
      const life = o.reducedMotion ? 0.5 : ((t * 0.34 + i / n) % 1);
      const angle = i * (Math.PI * 2 / n) + t * 0.25;
      const sx = o.cx + Math.cos(angle) * rx * (0.85 + life * 0.3);
      const sy = o.cy + Math.sin(angle) * ry * 0.7 - life * 44;
      ctx.globalAlpha = Math.sin(life * Math.PI) * 0.85;
      ctx.fillStyle = i % 2 === 0 ? "#f43f5e" : "#ec4899";
      heartPath(ctx, sx, sy, 4 + life * 3);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSleepStyle(o: RingDrawOptions) {
  const { ctx, now } = o;
  const t = now / 1000;
  const rx = o.w * 0.54 + 18;
  const ry = o.h * 0.52 + 16;

  drawSoftHalo(ctx, "#4f46e5", o.cx, o.cy, rx * 1.55, ry * 1.5, 0.95 * o.glow);
  drawSoftHalo(ctx, "#a78bfa", o.cx, o.cy, rx * 1.12, ry * 1.1, 0.55 * o.glow);

  ctx.save();
  ctx.lineCap = "round";
  const grad = ctx.createLinearGradient(o.cx - rx, o.cy - ry, o.cx + rx, o.cy + ry);
  grad.addColorStop(0, "#c7d2fe");
  grad.addColorStop(0.5, "#818cf8");
  grad.addColorStop(1, "#e9d5ff");

  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Mezzelune che orbitano lentissime
  for (let i = 0; i < 2; i++) {
    const a = (o.reducedMotion ? i * Math.PI : t * 0.24 + i * Math.PI);
    const mx = o.cx + Math.cos(a) * (rx + 4);
    const my = o.cy + Math.sin(a) * (ry + 4);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#fde68a";
    moonPath(ctx, mx, my, 8);
    ctx.fill();
  }

  if (o.particles) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 - (o.reducedMotion ? 0 : t * 0.16);
      const px = o.cx + Math.cos(a) * (rx - 5);
      const py = o.cy + Math.sin(a) * (ry - 5);
      ctx.globalAlpha = 0.3 + 0.65 * Math.abs(Math.sin(t * 1.9 + i * 1.4));
      ctx.fillStyle = "#fffbeb";
      star4Path(ctx, px, py, 3.6 + (i % 2));
      ctx.fill();
    }
  }
  ctx.restore();
}

/* Icone vettoriali nitide per i badge dell'anello (niente emoji di sistema sfocate) */
function drawMiniIcon(ctx: CanvasRenderingContext2D, icon: string, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const lg = (c0: string, c1: string, y0 = 2, y1 = 22) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    return g;
  };

  if (icon === "🐟") {
    ctx.fillStyle = "#fb923c";
    ctx.strokeStyle = "#9a3412";
    ctx.lineWidth = 1.3;
    const tail = new Path2D("M15.2 12 L20.8 7.2 Q19.4 12 20.8 16.8 Z");
    ctx.fill(tail); ctx.stroke(tail);
    ctx.fillStyle = lg("#fed7aa", "#f97316");
    const body = new Path2D("M2.2 12 C5.4 6.2 12.8 6.2 16.6 12 C12.8 17.8 5.4 17.8 2.2 12 Z");
    ctx.fill(body); ctx.stroke(body);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(6.2, 10.7, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "🦴") {
    ctx.translate(12, 12); ctx.rotate(-0.42);
    ctx.fillStyle = lg("#fffbeb", "#f59e0b", -5, 6);
    ctx.beginPath();
    ctx.rect(-6, -2.2, 12, 4.4);
    for (const [cx, cy] of [[-6, -2.5], [-6, 2.5], [6, -2.5], [6, 2.5]]) {
      ctx.moveTo(cx + 3, cy); ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath(); ctx.ellipse(0, -1.2, 4, 0.85, 0, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "🥕") {
    ctx.translate(12, 12); ctx.rotate(-0.45);
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.ellipse(-2.8, -8, 2.1, 3.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(0, -8.6, 2, 3.4, 0, 0, Math.PI * 2);
    ctx.ellipse(2.8, -8, 2.1, 3.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lg("#fdba74", "#ea580c", -5, 10);
    ctx.strokeStyle = "#c2410c";
    ctx.lineWidth = 1.1;
    const cbody = new Path2D("M-4.2 -4.5 C-4.8 -1 -2.6 5.5 -0.6 10.2 C-0.2 11.1 0.3 11.1 0.7 10.2 C2.6 5.5 4.8 -1 4.2 -4.5 C3.2 -6 -3.2 -6 -4.2 -4.5 Z");
    ctx.fill(cbody); ctx.stroke(cbody);
  } else if (icon === "♥" || icon === "💗") {
    ctx.fillStyle = lg("#fda4af", "#e11d48", 4, 21);
    const h = new Path2D("M12 21C3.6 14.8 2.2 10.8 4.8 7.2C7 4.4 10.6 5.1 12 8C13.4 5.1 17 4.4 19.2 7.2C21.8 10.8 20.4 14.8 12 21Z");
    ctx.fill(h);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath(); ctx.ellipse(8, 9, 2.4, 1.5, -0.45, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "⚡") {
    ctx.fillStyle = lg("#fef08a", "#f59e0b", 2, 22);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1;
    const b = new Path2D("M13.6 2.4L5.2 13.4H11L9.6 21.6L18.8 10H12.8L13.6 2.4Z");
    ctx.fill(b); ctx.stroke(b);
  } else if (icon === "💢") {
    ctx.translate(12, 12);
    ctx.strokeStyle = "#e11d48";
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-8.5, -3.8);
      ctx.bezierCurveTo(-8.5, -6.5, -6.2, -8.5, -3.4, -8.5);
      ctx.stroke();
      ctx.restore();
    }
  } else if (icon === "✨") {
    ctx.fillStyle = lg("#fef9c3", "#f59e0b", 2, 20);
    const st = new Path2D("M10.5 2C12 8.2 13.8 10 20 11.5C13.8 13 12 14.8 10.5 21C9 14.8 7.2 13 1 11.5C7.2 10 9 8.2 10.5 2Z");
    ctx.fill(st);
    ctx.fillStyle = "#f59e0b";
    ctx.fill(new Path2D("M19.5 2L20.4 4.3L22.8 5.2L20.4 6.1L19.5 8.5L18.6 6.1L16.2 5.2L18.6 4.3Z"));
  } else if (icon === "💧" || icon === "💦") {
    const drop = new Path2D("M0 -9.5C4.6 -3.6 7.5 -0.5 7.5 3.4A7.5 7.5 0 0 1 -7.5 3.4C-7.5 -0.5 -4.6 -3.6 0 -9.5Z");
    ctx.fillStyle = lg("#bae6fd", "#0284c7", 3, 27);
    if (icon === "💧") {
      ctx.save();
      ctx.translate(12, 14.5);
      ctx.fill(drop);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath(); ctx.ellipse(-3, 2, 1.4, 2.8, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(8.5, 15); ctx.scale(0.78, 0.78); ctx.fill(drop); ctx.restore();
      ctx.save(); ctx.translate(17, 10); ctx.scale(0.65, 0.65); ctx.fill(drop); ctx.restore();
    }
  } else if (icon === "🥱" || icon === "💤") {
    ctx.save(); ctx.translate(-2.5, 2.5);
    ctx.fillStyle = lg("#e0e7ff", "#6366f1", 4, 21);
    ctx.fill(new Path2D("M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"));
    ctx.restore();
    ctx.strokeStyle = "#4f46e5";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(13.5, 4); ctx.lineTo(20.5, 4); ctx.lineTo(13.5, 11.5); ctx.lineTo(20.5, 11.5);
    ctx.stroke();
  } else if (icon === "🌙") {
    ctx.fillStyle = lg("#e0e7ff", "#818cf8", 4, 21);
    ctx.fill(new Path2D("M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"));
  } else if (icon === "🐾") {
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.ellipse(12, 16.5, 5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(5.2, 11, 2, 2.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(9.6, 7, 2.1, 2.6, -0.1, 0, Math.PI * 2);
    ctx.ellipse(14.4, 7, 2.1, 2.6, 0.1, 0, Math.PI * 2);
    ctx.ellipse(18.8, 11, 2, 2.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = lg("#fde68a", "#f59e0b");
    ctx.fill(new Path2D("M12 3L14 10L21 12L14 14L12 21L10 14L3 12L10 10Z"));
  }
  ctx.restore();
}

function drawBadge(o: RingDrawOptions, ringAnchorRx: number) {
  const { ctx, now } = o;
  const meta = pal(o.emotion);
  const since = (now - o.emotionSince) / 1000;
  const pop = !o.reducedMotion && since >= 0 && since < 0.45 ? 1 + Math.sin((since / 0.45) * Math.PI) * 0.24 : 1;
  const r = 13 * pop;
  const bx = o.cx + ringAnchorRx - 2;
  const by = o.cy - o.h * 0.44 - 6 + (o.reducedMotion ? 0 : Math.sin(now / 460) * 1.6);
  ctx.save();
  // ombra morbida
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = "#3b1030";
  ctx.beginPath();
  ctx.arc(bx, by + 2.5, r + 1, 0, Math.PI * 2);
  ctx.fill();
  // alone bianco di contorno
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(255,255,255,0.98)";
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = meta.ring;
  ctx.stroke();
  // puntino di luce in alto a sinistra
  ctx.fillStyle = hexToRgba(meta.ring2, 0.6);
  ctx.beginPath();
  ctx.arc(bx - r * 0.35, by - r * 0.4, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  drawMiniIcon(ctx, o.emotion === "affamata" ? o.foodIcon : meta.icon, bx, by, 16.5 * pop);
  ctx.restore();
}


/* ---------- Stili festivi e stagionali: tutto vettoriale, orbita esterna, mai sul muso ---------- */

type ThemePalette = { ring: string; ring2: string; halo: string };

const THEME_PALETTE: Record<ConcreteRingStyleId, ThemePalette> = {
  emotion: { ring: "#10b981", ring2: "#6ee7b7", halo: "#10b981" },
  aura: { ring: "#10b981", ring2: "#6ee7b7", halo: "#10b981" },
  needs: { ring: "#10b981", ring2: "#6ee7b7", halo: "#10b981" },
  bond: { ring: "#f43f5e", ring2: "#f59e0b", halo: "#f43f5e" },
  sleep: { ring: "#818cf8", ring2: "#c7d2fe", halo: "#6366f1" },
  combo: { ring: "#10b981", ring2: "#6ee7b7", halo: "#10b981" },
  natale: { ring: "#15803d", ring2: "#dc2626", halo: "#ef4444" },
  capodanno: { ring: "#f59e0b", ring2: "#7c3aed", halo: "#a855f7" },
  halloween: { ring: "#ea580c", ring2: "#9333ea", halo: "#f97316" },
  pasqua: { ring: "#f472b6", ring2: "#38bdf8", halo: "#f9a8d4" },
  sanvalentino: { ring: "#e11d48", ring2: "#fb7185", halo: "#f43f5e" },
  primavera: { ring: "#ec4899", ring2: "#4ade80", halo: "#f472b6" },
  estate: { ring: "#f59e0b", ring2: "#06b6d4", halo: "#fbbf24" },
  autunno: { ring: "#ea580c", ring2: "#b45309", halo: "#d97706" },
  inverno: { ring: "#0ea5e9", ring2: "#a5f3fc", halo: "#38bdf8" },
};

function drawSnowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMiniTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#92400e";
  ctx.fillRect(-s * 0.16, s * 0.45, s * 0.32, s * 0.3);
  ctx.fillStyle = "#15803d";
  for (let i = 0; i < 2; i++) {
    const yy = -s * 0.1 + i * s * 0.34;
    const half = s * (0.48 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, yy - s * 0.62);
    ctx.lineTo(half, yy + s * 0.3);
    ctx.lineTo(-half, yy + s * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#fbbf24";
  star4Path(ctx, 0, -s * 0.76, s * 0.25);
  ctx.fill();
  ctx.restore();
}

function drawBauble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.68, 0.4, 2.2);
  ctx.stroke();
  ctx.fillStyle = "#fcd34d";
  ctx.fillRect(x - r * 0.3, y - r - 2, r * 0.6, 2.6);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFirework(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = "#fef08a";
  star4Path(ctx, 0, 0, r * 0.42);
  ctx.fill();
  ctx.restore();
}

function drawPumpkin(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#4d7c0f";
  ctx.fillRect(-1.5, -s * 1.05, 3, s * 0.45);
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.ellipse(-s * 0.32, 0, s * 0.55, s * 0.72, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.32, 0, s * 0.55, s * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ea580c";
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.52, s * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#451a03";
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * 0.12); ctx.lineTo(-s * 0.14, -s * 0.12); ctx.lineTo(-s * 0.24, -s * 0.3); ctx.closePath();
  ctx.moveTo(s * 0.14, -s * 0.12); ctx.lineTo(s * 0.34, -s * 0.12); ctx.lineTo(s * 0.24, -s * 0.3); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, s * 0.14, s * 0.32, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawGhost(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -s * 0.15, s * 0.62, Math.PI, 0);
  ctx.lineTo(s * 0.62, s * 0.58);
  ctx.quadraticCurveTo(s * 0.32, s * 0.32, s * 0.15, s * 0.6);
  ctx.quadraticCurveTo(0, s * 0.35, -s * 0.2, s * 0.6);
  ctx.quadraticCurveTo(-s * 0.4, s * 0.34, -s * 0.62, s * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4c1d95";
  ctx.beginPath();
  ctx.ellipse(-s * 0.2, -s * 0.2, 1.6, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.2, -s * 0.2, 1.6, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEgg(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.75, -s * 0.85, s * 0.85, s * 0.55, 0, s * 0.85);
  ctx.bezierCurveTo(-s * 0.85, s * 0.55, -s * 0.75, -s * 0.85, 0, -s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, 0);
  ctx.lineTo(-s * 0.25, -s * 0.2);
  ctx.lineTo(0, s * 0.05);
  ctx.lineTo(s * 0.25, -s * 0.2);
  ctx.lineTo(s * 0.55, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFlower5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, center: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
    ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
    ctx.stroke();
  }
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarfish(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 1.05, -s * 0.15, 0, s * 0.85);
  ctx.quadraticCurveTo(-s * 1.05, -s * 0.15, 0, -s);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,53,15,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.6);
  ctx.lineTo(0, s * 1.05);
  ctx.stroke();
  ctx.restore();
}

function drawThemedStyle(o: RingDrawOptions, theme: ConcreteRingStyleId) {
  const { ctx, now } = o;
  const t = now / 1000;
  const palT = THEME_PALETTE[theme] || THEME_PALETTE.emotion;
  const pulse = o.reducedMotion ? 1 : 1 + Math.sin(t * 2.0) * 0.022;
  const rx = (o.w * 0.58 + 20) * pulse;
  const ry = (o.h * 0.5 + 18) * pulse;

  drawSoftHalo(ctx, palT.halo, o.cx, o.cy, rx * 1.48, ry * 1.45, 0.78 * o.glow);
  drawSoftHalo(ctx, palT.ring2, o.cx, o.cy, rx * 1.1, ry * 1.1, 0.42 * o.glow);

  ctx.save();
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = "rgba(255,255,255,0.88)";
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = palT.ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = palT.ring2;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([3, 11]);
  ctx.lineDashOffset = o.reducedMotion ? 0 : -(t * 16);
  ctx.beginPath();
  ctx.ellipse(o.cx, o.cy, rx + 4, ry + 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Ornamenti solo sull'ellisse esterna (lontani da muso e corpo, che resta sempre pieno e leggibile).
  const count = 8;
  const baseSpin = o.reducedMotion ? 0 : t * (theme === "autunno" || theme === "inverno" ? 0.26 : 0.2);
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count + baseSpin;
    const wob = o.reducedMotion ? 0 : Math.sin(t * 1.5 + i * 1.7) * 2.5;
    const px = o.cx + Math.cos(a) * (rx + 4 + wob);
    const py = o.cy + Math.sin(a) * (ry + 4 + wob);
    ctx.save();
    ctx.globalAlpha = 0.94;
    if (theme === "natale") {
      if (i % 4 === 0) drawMiniTree(ctx, px, py, 10);
      else if (i % 2 === 0) drawSnowflake(ctx, px, py, 6.2, o.reducedMotion ? 0 : t * 0.8 + i);
      else drawBauble(ctx, px, py, 5.2, i % 4 === 1 ? "#dc2626" : "#fbbf24");
    } else if (theme === "capodanno") {
      if (i % 2 === 0) drawFirework(ctx, px, py, 8.5, i % 4 === 0 ? "#f59e0b" : "#a855f7", o.reducedMotion ? 0 : t + i);
      else {
        ctx.fillStyle = i % 3 === 0 ? "#f43f5e" : "#fbbf24";
        star4Path(ctx, px, py, 5.5 + Math.sin(t * 4 + i) * 1.3);
        ctx.fill();
      }
    } else if (theme === "halloween") {
      if (i % 3 === 0) drawPumpkin(ctx, px, py, 7.2);
      else if (i % 3 === 1) drawGhost(ctx, px, py, 7.2);
      else {
        ctx.fillStyle = "#c084fc";
        star4Path(ctx, px, py, 5.2);
        ctx.fill();
      }
    } else if (theme === "pasqua") {
      if (i % 2 === 0) drawEgg(ctx, px, py, 6.5, ["#f9a8d4", "#7dd3fc", "#fde047", "#c4b5fd"][i % 4] || "#f9a8d4");
      else drawFlower5(ctx, px, py, 5.6, "#fda4af", "#facc15");
    } else if (theme === "sanvalentino") {
      ctx.fillStyle = i % 2 === 0 ? "#e11d48" : "#fb7185";
      heartPath(ctx, px, py, 5.4 + (o.reducedMotion ? 0 : Math.sin(t * 3.2 + i) * 1.1));
      ctx.fill();
    } else if (theme === "primavera") {
      if (i % 3 === 0) drawLeaf(ctx, px, py, 5.6, "#4ade80", i);
      else drawFlower5(ctx, px, py, 5.8, i % 3 === 1 ? "#f9a8d4" : "#fbcfe8", "#facc15");
    } else if (theme === "estate") {
      if (i % 2 === 0) drawSun(ctx, px, py, 6.4);
      else drawStarfish(ctx, px, py, 6.5, i % 4 === 1 ? "#fb7185" : "#06b6d4");
    } else if (theme === "autunno") {
      drawLeaf(ctx, px, py, 6.2, ["#ea580c", "#d97706", "#b45309", "#dc2626"][i % 4] || "#ea580c", o.reducedMotion ? i : t * 1.2 + i * 2);
    } else if (theme === "inverno") {
      drawSnowflake(ctx, px, py, 6.8, o.reducedMotion ? 0 : t * 0.45 + i);
    }
    ctx.restore();
  }
}

export function drawPetRings(o: RingDrawOptions): void {
  const concrete = resolveRingStyle(o.style, o.date);
  const isBase = o.style === "emotion" || o.style === "aura" || o.style === "needs" || o.style === "bond" || o.style === "sleep" || o.style === "combo";
  const ringRx = concrete === "needs" || concrete === "combo"
    ? o.w * 0.5 + (concrete === "needs" ? 44 : 40)
    : concrete === "aura" ? o.w * 0.62 + 22
    : !isBase ? o.w * 0.58 + 24
    : o.w * 0.52 + 18;

  if (o.showRing) {
    switch (concrete) {
      case "emotion": drawEmotionStyle(o, true); break;
      case "aura": drawAuraStyle(o); break;
      case "needs": drawNeedsArcs(o, false); break;
      case "bond": drawBondStyle(o); break;
      case "sleep": drawSleepStyle(o); break;
      case "combo": {
        drawEmotionStyle(o, true);
        drawNeedsArcs({ ...o, w: o.w * 0.88, h: o.h * 0.9 }, true);
        break;
      }
      case "natale":
      case "capodanno":
      case "halloween":
      case "pasqua":
      case "sanvalentino":
      case "primavera":
      case "estate":
      case "autunno":
      case "inverno":
        drawThemedStyle(o, concrete);
        break;
    }
  }

  if (o.badge && !(o.showRing && concrete === "needs")) {
    drawBadge(o, ringRx * 0.82);
  }
}
