import { useEffect, useState } from "react";
import { ambientStyleAtDate, type AmbientStyle } from "../../engine/ambientCycle";

/** Overlay statico: cambia al massimo una volta al minuto e solo al cambio di fase.
 * Non usa transizioni, quindi resta stabile anche con «riduci movimento». */
export function AmbientCycle({ wide, sleeping = false, onPhaseChange }: { wide: boolean; sleeping?: boolean; onPhaseChange?: (phase: AmbientStyle["phase"]) => void }) {
  const [style, setStyle] = useState<AmbientStyle>(() => ambientStyleAtDate(new Date()));

  useEffect(() => {
    const update = () => {
      const next = ambientStyleAtDate(new Date());
      setStyle((current) => current.phase === next.phase ? current : next);
      onPhaseChange?.(next.phase);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [onPhaseChange]);

  const night = style.phase === "notte";
  const windowPosition = wide ? "86% 24%" : "76% 25%";
  return (
    <div
      data-testid="ambient-cycle"
      data-phase={style.phase}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[9] overflow-hidden"
    >
      <div className="absolute inset-0" style={{ backgroundColor: style.color, opacity: style.opacity }} />
      <div
        data-testid="ambient-window-glow"
        className="absolute inset-0"
        style={{ background: `radial-gradient(ellipse at ${windowPosition}, ${style.windowGlow} 0%, transparent 48%)` }}
      />
      {night && !sleeping && (
        <div
          data-testid="ambient-moon"
          className="absolute rounded-full"
          style={{
            right: wide ? "12%" : "10%",
            top: wide ? "15%" : "17%",
            width: "clamp(28px, 6vmin, 54px)",
            aspectRatio: "1",
            background: "radial-gradient(circle at 35% 35%, #fff4c7 0%, #e5d79b 58%, rgba(229,215,155,0) 72%)",
            opacity: 0.72,
          }}
        />
      )}
    </div>
  );
}
