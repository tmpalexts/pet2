// Anteprima delle pose (`pose.html`): una alla volta, in sequenza, sovrapposte, sulla linea dei piedi e alla scala del gioco.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHARACTERS, REST_MISSING, restFrameOf, type CharacterDef, type CharacterId } from "../App";
import { computePetWidth } from "../engine/scale";
import { newRest, restPose } from "../engine/restPose";
import type { FrameDef } from "../engine/types";
import { clipsOf, poseName, posesOf, type Clip } from "./clips";
import { drawPose, gapUnderFeet, poseBox, poseImage } from "./drawPose";

const BACKS = [
  { id: "crema", label: "Crema", css: "#f6e4d3" },
  { id: "bianco", label: "Bianco", css: "#ffffff" },
  { id: "scuro", label: "Scuro", css: "#2b2330" },
  { id: "verde", label: "Verde", css: "#2fbf5b" },
  { id: "magenta", label: "Magenta", css: "#d61f8d" },
] as const;
const SIZES = [
  { id: "telefono", label: "Telefono", petW: computePetWidth(390, 844) },
  { id: "computer", label: "Computer", petW: computePetWidth(1440, 900) },
  { id: "grande", label: "Ingrandita", petW: 300 },
] as const;
const SPEEDS = [1, 0.5, 0.25] as const;
/** larghezza della tela, in larghezze del peluche */
const STAGE_W = 1.75;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

function Choice<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: readonly { id: T; label: string }[]; onPick: (v: T) => void }): ReactNode {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${o.id === value ? "bg-pink-600 text-white" : "bg-white text-[#33202e]"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** La linea piena è il pavimento, quella tratteggiata l'asse del petto. */
function Stage({ pet, petW, back, pose, over, clip, speed, playing, onFrame }: {
  pet: CharacterDef; petW: number; back: string; pose: FrameDef; over: FrameDef | null;
  clip: Clip | null; speed: number; playing: boolean; onFrame: (d: FrameDef) => void;
}): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null);
  const report = useRef(onFrame);
  report.current = onFrame;
  const W = Math.max(260, petW * STAGE_W), H = Math.max(210, petW * 1.55);
  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    let raf = 0, t = 0, last = performance.now(), shown: FrameDef | null = null;
    const rest = newRest(0);
    const total = clip?.steps.reduce((a, [, ms]) => a + ms, 0) ?? 0;
    const frameAt = (): FrameDef => {
      if (!clip) return pose;
      if (clip.rest) return restFrameOf(pet.frames, restPose(rest, { now: t, rng: rand, style: clip.rest, missing: REST_MISSING[pet.id], gaze: null, touched: false, reduced: false }));
      let k = t % total;
      for (const [d, ms] of clip.steps) { if (k < ms) return d; k -= ms; }
      return pose;
    };
    const paint = () => {
      const d = frameAt(), x = W / 2, y = H - 24;
      if (d !== shown) { shown = d; report.current(d); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = back; g.fillRect(0, 0, W, H);
      g.strokeStyle = back === BACKS[2].css ? "#ffffff" : "#33202e"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke();
      g.setLineDash([3, 5]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.setLineDash([]);
      const base = poseImage(pet.frames.idle[0]!.src, repaint);
      if (!base) return;
      const layers: [FrameDef, number][] = over ? [[over, 1], [d, 0.55]] : [[d, 1]];
      for (const [def, alpha] of layers) {
        const img = poseImage(def.src, repaint);
        if (img) drawPose(g, img, poseBox(pet, def, img, base.naturalWidth, petW), x, y, alpha);
      }
    };
    const repaint = () => { if (canvas.isConnected) paint(); };
    const tick = (now: number) => { t += Math.min(100, now - last) * speed; last = now; paint(); raf = requestAnimationFrame(tick); };
    paint();
    if (clip && playing) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pet, petW, back, pose, over, clip, speed, playing, W, H]);
  return <canvas ref={ref} data-testid="pose-stage" role="img" aria-label={`Posa ${poseName(pose.src)} di ${pet.name}`} style={{ width: W, height: H }} className="max-w-none rounded-2xl" />;
}

function Facts({ pet, def, uses }: { pet: CharacterDef; def: FrameDef; uses: string[] }): ReactNode {
  const [, again] = useState(0);
  const img = poseImage(def.src, () => again((n) => n + 1)), base = poseImage(pet.frames.idle[0]!.src, () => again((n) => n + 1));
  const facts = useMemo(() => {
    if (!img || !base) return null;
    const b = poseBox(pet, def, img, base.naturalWidth, 100), n = poseBox(pet, pet.frames.idle[0]!, base, base.naturalWidth, 100);
    return { size: `${img.naturalWidth} × ${img.naturalHeight}`, tall: Math.round((((b.foot - b.sy) * b.scale) / ((n.foot - n.sy) * n.scale)) * 100), gap: pet.frames.meal.includes(def) || def === pet.frames.drink ? 0 : gapUnderFeet(img, b) };
  }, [pet, def, img, base]);
  return (
    <p className="min-h-12 text-sm" data-testid="pose-facts">
      <b>{poseName(def.src)}</b>
      {facts && <> · {facts.size} px · alta il {facts.tall}% della posa neutra · {facts.gap <= 1 ? "piedi sulla linea" : `piedi ${facts.gap} px sopra la linea`}</>}
      {uses.length > 0 && <><br />Usata in: {uses.join(", ")}</>}
    </p>
  );
}

export function PosePage(): ReactNode {
  const [id, setId] = useState<CharacterId>("buddy");
  const [clipId, setClipId] = useState<string | null>("riposo");
  const [picked, setPicked] = useState<FrameDef | null>(null);
  const [shown, setShown] = useState<FrameDef | null>(null);
  const [overSrc, setOverSrc] = useState("");
  const [back, setBack] = useState<(typeof BACKS)[number]["id"]>("crema");
  const [size, setSize] = useState<(typeof SIZES)[number]["id"]>("grande");
  const [speed, setSpeed] = useState<number>(1);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [room, setRoom] = useState(() => window.innerWidth);
  useEffect(() => {
    const fit = () => setRoom(window.innerWidth);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const pet = CHARACTERS[id];
  const clips = useMemo(() => clipsOf(pet.frames), [pet]);
  const poses = useMemo(() => posesOf(pet.frames), [pet]);
  const base = pet.frames.idle[0]!;
  const pose = picked ?? base;
  const clip = clips.find((c) => c.id === clipId) ?? null;
  const now = clip ? shown ?? base : pose;
  const css = BACKS.find((b) => b.id === back)!.css, petW = Math.min(SIZES.find((s) => s.id === size)!.petW, (room - 32) / STAGE_W);
  const change = (next: CharacterId) => { setId(next); setPicked(null); setShown(null); setOverSrc(""); setClipId("riposo"); };
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-5 p-4 text-[#33202e]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Pose di {pet.name}</h1>
        <Choice label="Peluche" value={id} options={Object.values(CHARACTERS).map((c) => ({ id: c.id, label: c.name }))} onPick={change} />
      </header>
      <section className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="flex shrink-0 flex-col gap-2 lg:max-w-[525px]">
          <Stage pet={pet} petW={petW} back={css} pose={pose} over={poses.find((p) => p.def.src === overSrc)?.def ?? null} clip={clip} speed={speed} playing={playing} onFrame={setShown} />
          <Facts pet={pet} def={now} uses={poses.find((p) => p.def.src === now.src)?.uses ?? []} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Choice label="Animazione" value={clipId ?? ""} options={clips} onPick={(c) => { setClipId(c); setPicked(null); }} />
          <div className="flex flex-wrap items-end gap-4">
            <button type="button" disabled={!clip} onClick={() => setPlaying((p) => !p)} className="min-h-11 min-w-24 rounded-full bg-[#33202e] px-5 text-sm font-bold text-white disabled:opacity-40">{playing ? "Ferma" : "Avvia"}</button>
            <Choice label="Velocità" value={speed} options={SPEEDS.map((s) => ({ id: s as number, label: `${s}×`.replace(".", ",") }))} onPick={setSpeed} />
          </div>
          <Choice label="Sfondo" value={back} options={BACKS} onPick={setBack} />
          <Choice label="Grandezza" value={size} options={SIZES} onPick={setSize} />
          <label className="flex flex-col gap-1 text-sm font-bold">Sovrapponi a
            <select value={overSrc} onChange={(e) => setOverSrc(e.target.value)} className="min-h-11 max-w-xs rounded-xl bg-white px-3 text-base font-normal">
              <option value="">Nessuna</option>
              {poses.map((p) => <option key={p.def.src} value={p.def.src}>{poseName(p.def.src)}: {p.uses.join(", ")}</option>)}
            </select>
          </label>
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-lg font-extrabold">Tutte le immagini usate ({poses.length})</h2>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
          {poses.map((p) => (
            <li key={p.def.src}>
              <button type="button" aria-pressed={!clip && pose.src === p.def.src} onClick={() => { setPicked(p.def); setClipId(null); }}
                className="flex h-full w-full flex-col items-center gap-1 rounded-2xl p-2 text-center text-xs aria-pressed:outline-3 aria-pressed:outline-pink-600" style={{ background: css, color: back === "scuro" || back === "magenta" ? "#fff" : "#33202e" }}>
                <img src={p.def.src} alt="" loading="lazy" className="h-28 w-full object-contain object-bottom" />
                <b>{poseName(p.def.src)}</b>
                <span>{p.uses.join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
