// Riposo da svegli (`client/src/engine/restPose.ts`): due minuti fermi, per ogni personaggio, senza smorfie né occhi chiusi a lungo.
import assert from "node:assert/strict";

import { createRng } from "../client/src/engine/random";
import { BLINK_MS, newRest, restPose, WINK_GAP_MS, type RestInput, type RestPose, type RestStyle } from "../client/src/engine/restPose";

const MISSING: Record<string, ReadonlySet<RestPose>> = {
  nina: new Set<RestPose>(["wink"]), buddy: new Set<RestPose>(["smile"]), cookie: new Set<RestPose>(["wink", "right"]),
};
let checks = 0;
const ok = (cond: boolean, msg: string) => { checks++; assert.ok(cond, msg); };

interface Run { pose: RestPose; from: number; ms: number }
function rest(seed: number, over: Partial<RestInput> & { style?: RestStyle }, ms: number, dt = 1000 / 60): Run[] {
  const r = newRest(0), rng = createRng(seed), runs: Run[] = [];
  for (let now = 0; now < ms; now += dt) {
    const pose = restPose(r, { now, rng, style: "sit", missing: MISSING.nina!, gaze: null, touched: false, reduced: false, ...over });
    const last = runs.at(-1);
    if (last?.pose === pose) last.ms = now + dt - last.from; else runs.push({ pose, from: now, ms: dt });
  }
  return runs;
}
const share = (runs: Run[], pose: RestPose) => runs.filter((x) => x.pose === pose).reduce((a, x) => a + x.ms, 0) / runs.reduce((a, x) => a + x.ms, 0);

for (const [pet, missing] of Object.entries(MISSING)) {
  let winks = 0, minutes = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const runs = rest(seed, { missing }, 120_000);
    minutes += 2;
    ok(share(runs, "base") > 0.8, `${pet}: guarda davanti a occhi aperti quasi sempre (${share(runs, "base")})`);
    ok(runs.some((x) => x.pose === "closed"), `${pet}: in due minuti batte le palpebre`);
    for (const x of runs) {
      ok(!missing.has(x.pose), `${pet}: non fa «${x.pose}»`);
      if (x.pose === "closed" || x.pose === "half") ok(x.ms <= BLINK_MS, `${pet}: occhi chiusi ${x.ms} ms`);
      if (x.pose === "wink") { winks++; ok(x.ms <= 500, `${pet}: occhiolino ${x.ms} ms`); }
      if (x.pose === "left" || x.pose === "right") ok(x.ms >= 400 && x.ms <= 850, `${pet}: sguardo ${x.ms} ms`);
    }
    /* dopo ogni gesto torna alla posa neutra per almeno due secondi */
    runs.forEach((x, i) => { if (i > 0 && i < runs.length - 1 && x.pose === "base") ok(x.ms >= 1980, `${pet}: pausa ${x.ms} ms`); });
    const at = runs.filter((x) => x.pose === "wink").map((x) => x.from);
    at.forEach((t, i) => { if (i) ok(t - at[i - 1]! >= WINK_GAP_MS, `${pet}: occhiolini lontani`); });
  }
  if (pet === "buddy") ok(winks > 0 && winks / minutes < 0.5, `buddy: occhiolino raro (${winks} in ${minutes} minuti)`);
  else ok(winks === 0, `${pet}: nessun occhiolino`);
}

/* si guarda intorno: più sguardi, ma nessuna faccia in più */
{
  const runs = rest(3, { style: "watch" }, 120_000);
  ok(share(runs, "left") + share(runs, "right") > 0.1, "in «watch» gira la testa più spesso");
  ok(!runs.some((x) => x.pose === "smile"), "in «watch» non sorride da solo");
}

/* schermo lento: anche a 10 immagini al secondo gli occhi si riaprono */
for (let seed = 1; seed <= 10; seed++) for (const x of rest(seed, {}, 60_000, 100)) if (x.pose === "closed" || x.pose === "half") ok(x.ms <= 300, `a scatti: ${x.ms} ms`);

/* «riduci movimento»: solo battiti */
for (let seed = 1; seed <= 10; seed++) ok(rest(seed, { reduced: true, missing: MISSING.buddy! }, 120_000).every((x) => ["base", "half", "closed"].includes(x.pose)), "con movimento ridotto solo battiti");

/* il dito ferma subito il gesto e lo sguardo segue il dito */
{
  const r = newRest(0), rng = createRng(5);
  const step = (now: number, over: Partial<RestInput> = {}) => restPose(r, { now, rng, style: "sit", missing: MISSING.buddy!, gaze: null, touched: false, reduced: false, ...over });
  let now = 0;
  while (step(now) === "base") now += 16;
  ok(r.move !== null, "un gesto è in corso");
  ok(step(now + 16, { touched: true }) === "base", "toccato: torna subito a occhi aperti");
  for (let t = now + 32; t < now + 3000; t += 16) ok(step(t, { touched: true }) === "base", "finché è toccato nessun gesto");
  now += 3000;
  ok(step(now, { touched: true, gaze: 4 }) === "right" && step(now + 16, { gaze: 5 }) === "left", "segue il dito");
  ok(step(now + 32) !== "left", "poi smette di guardare lì");
  ok(step(now + 32 + BLINK_MS) === "base", "e torna alla posa neutra dopo un battito");
  /* ha dormito o giocato nel frattempo: riparte dalla posa neutra, non da un gesto rimasto a metà */
  r.move = "wink"; r.pose = "wink"; r.until = now + 90_000;
  ok(step(now + 60_000) === "base", "dopo un'altra animazione riparte a occhi aperti");
}

console.log(`Riposo: ${checks} controlli OK`);
