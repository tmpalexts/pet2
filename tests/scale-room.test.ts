// Test unitari puri per Lotto 1A (taglia adattiva) e Lotto 1B (geometria stanza wide/portrait).
import { computeBasePetWidth, computePetWidth, gameContactScale, isWideStage } from "../client/src/engine/scale";
import {
  groundYFor,
  projectRoomPoint,
  computeRoomHotspotRects,
  hitTestRoomHotspots,
  ROOM_WIDE_IMAGE,
} from "../client/src/engine/roomLayout";
import { moodFromStats, moodLabelIt } from "../shared/mood";

let passed = 0;
let failed = 0;
function assert(cond: unknown, msg: string): asserts cond {
  if (cond) passed += 1;
  else { failed += 1; console.error("✗ " + msg); }
}

// 1) Telefono verticale: peluche al 27% della larghezza, limiti nominali 84..130 px.
// I contatti seguono la stessa crescita della v21, invece di restare a scala 1.
for (const [w, h] of [[320, 700], [390, 844], [375, 812], [430, 932], [834, 1112]] as const) {
  const expectedBase = Math.max(84, Math.min(130, w * 0.27));
  const legacyBase = Math.max(68, Math.min(102, w * 0.22));
  assert(Math.abs(computeBasePetWidth(w, h) - expectedBase) < 1e-9, `base telefono 27% con limiti a ${w}x${h}`);
  assert(Math.abs(computePetWidth(w, h, 1.35) - expectedBase * 1.35) < 1e-9, `sizeScale telefono a ${w}x${h}`);
  assert(!isWideStage(w, h), `portrait non e' wide a ${w}x${h}`);
  assert(groundYFor(w, h, false) === h - 140, `groundY portrait invariato a ${w}x${h}`);
  assert(Math.abs(gameContactScale(w, h, 1) - expectedBase / legacyBase) < 1e-9, `gameContactScale segue il peluche a ${w}x${h}`);
  assert(Math.abs(gameContactScale(w, h, 1.35) - expectedBase * 1.35 / legacyBase) < 1e-9, `contatti e sizeScale sono coerenti a ${w}x${h}`);
}

// 2) Taglia wide obiettivo: 1440x900 intorno a ninaW 144 (~164 px drawH seduta) e crescita vs v21 (>1,35x)
const w1440 = computeBasePetWidth(1440, 900);
assert(w1440 >= 138 && w1440 <= 155, `base PC 1440x900 in fascia 138..155 (${w1440})`);
assert(w1440 / 102 >= 1.35, "crescita PC rispetto al vecchio ninaW=102 almeno 1,35x");
const w1366 = computeBasePetWidth(1366, 768);
assert(w1366 > 115 && w1366 < 136, `base laptop 1366x768 intorno a 123 (${w1366})`);

// 3) Monotonia e tetto sensato sui monitor molto grandi
for (const [w, h] of [[1112, 834], [1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [2560, 1600], [3840, 2160]] as const) {
  const b = computeBasePetWidth(w, h);
  assert(b >= 110 && b <= 206, `taglia wide nella fascia sensata 110..206 a ${w}x${h} (valore: ${b})`);
}
// Monotonia rigorosa a pari H che cresce
let lastW = 0;
for (let ww = 1200; ww <= 3840; ww += 60) {
  const b = computeBasePetWidth(ww, 1080);
  assert(b >= lastW - 1e-9, `monotonia in W a H=1080 (${ww}: ${b} >= ${lastW})`);
  lastW = b;
}
assert(computePetWidth(1440, 900, 0.7) < computePetWidth(1440, 900, 1) && computePetWidth(1440, 900, 1) < computePetWidth(1440, 900, 1.35), "sizeScale aumenta sempre la taglia");
assert(isWideStage(1440, 900) && isWideStage(1366, 768) && !isWideStage(834, 1112) && !isWideStage(390, 844), "soglia wide coerente col brief");

// 4) Matematica object-cover: testata su casi noti e simmetria del punto centrale
const pr1 = projectRoomPoint(0.5, 0.5, 1440, 900, true);
assert(Math.abs(pr1.x - 720) < 1e-6 && Math.abs(pr1.y - 450) < 1e-6, "centro immagine wide sul centro schermo a 16:10");
assert(Math.abs(pr1.dispW - 1440) < 1e-6 && Math.abs(pr1.dispH - 900) < 1e-6, "nessun crop quando ratio container = ratio immagine 16:10");
// Su 1366x768 (piu' panoramico di 16:10) il crop e' verticale, non orizzontale
const prLap = projectRoomPoint(0, 0, 1366, 768, true);
assert(Math.abs(prLap.ox) < 1e-6 && prLap.oy < 0 && prLap.dispH > 768, "su 16:9 crop verticale centrato, larghezza esatta");
// Telefono portrait: centro immagine (0.5, fy) cade a x = W/2 esatto
const prMob = projectRoomPoint(0.5, 0.5, 390, 844, false);
assert(Math.abs(prMob.x - 195) < 1e-6, "centro orizzontale stanza portrait a x=W/2 sul telefono");
assert(prMob.oy === 0 && Math.abs(prMob.dispH - 844) < 1e-6, "su 390x844 stanza portrait ha crop solo orizzontale come in v21");

// 5) groundY wide dentro il tappeto proiettato e comodamente sopra il dock
for (const [w, h] of [[1440, 900], [1366, 768], [1920, 1080], [2560, 1600], [1112, 834]] as const) {
  const gy = groundYFor(w, h, true);
  const rugTop = projectRoomPoint(0.51, 0.71, w, h, true).y;
  const rugBot = projectRoomPoint(0.51, 0.975, w, h, true).y;
  assert(gy >= rugTop && gy <= rugBot, `groundY ${gy} dentro il tappeto dipinto [${Math.round(rugTop)}, ${Math.round(rugBot)}] a ${w}x${h}`);
  assert(gy <= h - 132, `groundY ${gy} almeno 132 px sopra il bordo inferiore (lontano dal dock) a ${w}x${h}`);
  assert(gy > h * 0.55, "groundY resta nella meta' bassa della stanza");
}
assert(ROOM_WIDE_IMAGE.width / ROOM_WIDE_IMAGE.height === 1.6, "immagine wide rapporto 16:10 esatto");

// 6) Hotspot stanza: centri clic sullo schermo, non sovrapposti alla zona header e dentro groundY, attivi in hitTest
for (const [w, h, wide] of [[1440, 900, true], [1366, 768, true], [1920, 1080, true], [390, 844, false], [320, 700, false]] as const) {
  const rects = computeRoomHotspotRects(w, h, wide);
  assert(rects.length === (wide ? 3 : 2), `hotspot stanza a ${w}x${h}: in verticale i cuscini a terra non ci sono`);
  for (const r of rects) {
    assert(r.x >= 0 && r.x + r.w <= w, `hotspot ${r.id} orizzontale dentro schermo (${r.x}..${r.x + r.w}) a ${w}`);
    assert(r.y >= 110 && r.cy <= groundYFor(w, h, wide) + 12, `hotspot ${r.id} tra header e suolo (${r.y}..${r.y + r.h}) a ${w}x${h}`);
    assert(hitTestRoomHotspots(r.cx, r.cy, rects) === r.id, `centro hotspot ${r.id} colpisce proprio ${r.id} a ${w}x${h}`);
    assert(r.walkX >= 50 && r.walkX <= w - 50, `walkX ${r.id} non vicinissimo ai bordi estremi`);
  }
  assert(hitTestRoomHotspots(w / 2, 5, rects) === null, `toccando sopra la testata in alto (y=5) non scatta hotspot a ${w}`);
}
// Sulla wide PC i centri corrispondono davvero agli oggetti dipinti (finestra dx, cuscini sx, coperte sotto la panca alta)
const hw = computeRoomHotspotRects(1440, 900, true);
const cWin = hw.find((r) => r.id === "window")!;
const cCus = hw.find((r) => r.id === "cushions")!;
const cBas = hw.find((r) => r.id === "basket")!;
assert(cCus.cx < 300 && cWin.cx > 1100 && cBas.cx > 1000 && cBas.cx < 1130, `posizioni wide oggetti reali: cuscini ${cCus.cx}, finestra ${cWin.cx}, coperte ${cBas.cx}`);

// 7) Umore a parole condiviso gentile e coerente coi pavimenti di assenza (35, 55, 42 -> MAI triste/affamata!)
assert(moodFromStats({ satiety: 35, happiness: 55, energy: 42, sleeping: false }) === "serena", "ai pavimenti di assenza l'umore e' serena, mai crudo");
assert(moodLabelIt("affamata", false) === "Vorrebbe la pappa" && !moodLabelIt("affamata", false).includes("%"), "etichetta appetito morbida");
assert(moodLabelIt("felice", true) === "Felicissimo" && moodLabelIt("felice", false) === "Felicissima", "concordanza genere nell'umore");
assert(moodFromStats({ satiety: 80, happiness: 80, energy: 80, sleeping: true }) === "dorme", "dormendo l'umore e' dorme");

console.log(`Test scala/stanza/umore: ${passed} asserzioni superate, ${failed} fallite.`);
if (failed > 0) process.exit(1);
