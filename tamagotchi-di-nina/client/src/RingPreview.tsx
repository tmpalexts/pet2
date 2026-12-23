import { useEffect, useRef, useState } from "react";
import { drawPetRings, resolveRingStyle, RING_STYLES, type RingStyleId } from "./rings";

function RingThumb({
  id,
  img,
  emotion,
  satiety,
  happiness,
  energy,
  foodIcon,
  selected,
  onSelect,
}: {
  id: RingStyleId;
  img: HTMLImageElement | null;
  emotion: string;
  satiety: number;
  happiness: number;
  energy: number;
  foodIcon: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let last = -1000;
    const render = (now: number) => {
      if (now - last < 50) return; // ~20 fps nelle miniature: fluido e leggerissimo
      last = now;
      const canvas = ref.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Coordinate logiche identiche alle dimensioni CSS (168x138): niente miniature dimezzate!
      const cw = 168;
      const ch = 138;
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      // Tappeto morbido di fondo per simulare la scena del gioco
      const grad = ctx.createRadialGradient(cw / 2, ch / 2, 8, cw / 2, ch / 2, cw / 2);
      grad.addColorStop(0, "rgba(255,241,246,0.8)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);

      let dw = 58;
      let dh = 64;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const ar = img.naturalWidth / img.naturalHeight;
        dh = 64;
        dw = dh * ar;
        if (dw > 80) {
          dw = 80;
          dh = dw / ar;
        }
      }

      drawPetRings({
        ctx,
        cx: cw / 2,
        cy: ch / 2 + 2,
        w: dw,
        h: dh,
        now,
        emotion,
        emotionSince: now - 2000,
        intensity: 0.75,
        satiety,
        happiness,
        energy,
        style: id,
        glow: 1.05,
        particles: true,
        badge: true,
        showRing: true,
        foodIcon,
        reducedMotion: false,
      });

      // Disegniamo il peluche sopra gli archi esterni (gli archi vanno dietro/bordo, come nel gioco)
      if (img && img.naturalWidth > 0) {
        ctx.save();
        ctx.drawImage(img, cw / 2 - dw / 2, ch / 2 + 2 - dh / 2, dw, dh);
        ctx.restore();
      }
      // Ridisegniamo solo il badge sopra al pet
      drawPetRings({
        ctx,
        cx: cw / 2,
        cy: ch / 2 + 2,
        w: dw,
        h: dh,
        now,
        emotion,
        emotionSince: now - 2000,
        intensity: 0.75,
        satiety,
        happiness,
        energy,
        style: id,
        glow: 1,
        particles: false,
        badge: true,
        showRing: false,
        foodIcon,
        reducedMotion: false,
      });
    };
    // Ciclo di disegno: la miniatura si anima (throttle 20 fps dentro render) e si ferma allo smontaggio.
    let raf = 0;
    const loop = (now: number) => {
      render(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id, img, emotion, satiety, happiness, energy, foodIcon]);

  const meta = RING_STYLES.find((s) => s.id === id)!;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Scegli stile cerchio: ${meta.name}`}
      aria-pressed={selected}
      className={`group flex flex-col items-center rounded-2xl border-2 p-1.5 text-center transition ${
        selected
          ? "border-pink-500 bg-pink-50/90 shadow-md ring-2 ring-pink-200"
          : "border-pink-100 bg-white/80 hover:border-pink-300 hover:bg-pink-50/50"
      }`}
    >
      <div className="relative flex h-[138px] w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-pink-50/70 to-white/40">
        <canvas ref={ref} width={168} height={138} style={{ width: 168, height: 138 }} className="pointer-events-none block" />
      </div>
      <span className={`mt-1 inline-flex w-full items-center justify-center gap-1 text-[11.5px] font-bold leading-normal ${selected ? "text-pink-700" : "text-neutral-700"}`}>
        <span aria-hidden="true" className="inline-block shrink-0 text-[13px] leading-none">{meta.emoji}</span>
        <span className="leading-tight">{meta.name}</span>
      </span>
    </button>
  );
}

export default function RingStylePicker({
  value,
  onChange,
  petImgSrc,
  emotion,
  satiety,
  happiness,
  energy,
  foodIcon,
  petName,
}: {
  value: RingStyleId;
  onChange: (id: RingStyleId) => void;
  petImgSrc: string;
  emotion: string;
  satiety: number;
  happiness: number;
  energy: number;
  foodIcon: string;
  petName?: string;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const im = new Image();
    im.onload = () => {
      if (!cancelled) setImg(im);
    };
    im.src = petImgSrc;
    return () => {
      cancelled = true;
    };
  }, [petImgSrc]);

  const current = RING_STYLES.find((s) => s.id === value) || RING_STYLES[0]!;

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-pink-900">Scegli lo stile del cerchio</span>
        <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-pink-700">Salvato su questo PC</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {RING_STYLES.map((s) => (
          <RingThumb
            key={s.id}
            id={s.id}
            img={img}
            emotion={emotion}
            satiety={satiety}
            happiness={happiness}
            energy={energy}
            foodIcon={foodIcon}
            selected={value === s.id}
            onSelect={() => onChange(s.id)}
          />
        ))}
      </div>
      <div className="mt-2.5 rounded-xl bg-pink-50/80 px-3 py-2 text-[11.5px] leading-snug text-pink-900/85">
        <b className="font-bold text-pink-800">{current.emoji} {current.name}:</b> {current.desc}{" "}
        {value === "auto" && (() => { const active = RING_STYLES.find((x) => x.id === resolveRingStyle("auto")); return active ? <>In questo periodo sta usando: <b>{active.emoji} {active.name}</b>. </> : null; })()}
        L'anteprima mostra lo stile con l'umore attuale{petName ? ` di ${petName}` : " del tuo peluche"}. L'interruttore in alto accende o spegne il cerchio colorato:{" "}
        <b>anche da spento restano sempre visibili il distintivo dell'emozione sul canvas, la scritta dell'umore e i valori di Sazietà, Felicità ed Energia in alto</b>.
      </div>
    </div>
  );
}
